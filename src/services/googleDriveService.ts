/**
 * Google Drive API Integration Service for Xvira PRO
 * Uses Google Identity Services (GIS) and Firebase Auth
 * Scope: https://www.googleapis.com/auth/drive.file
 */

import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { auth } from '../firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { XviraProjectPayload, validateXviraFileContent } from '../core/project/projectFileManager';

export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const APP_DRIVE_FOLDER_NAME = 'Xvira PRO Projects';

export interface DriveProjectFile {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
  connectionsCount?: number;
  projectName?: string;
}

export interface GoogleUserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

// In-memory access token cache (NEVER in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let cachedFolderId: string | null = null;
let isSigningIn = false;

// Firebase GoogleAuthProvider with drive.file scope
const googleProvider = new GoogleAuthProvider();
googleProvider.addScope(GOOGLE_DRIVE_SCOPE);
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Clear token on auth state change
onAuthStateChanged(auth, (user) => {
  if (!user) {
    cachedAccessToken = null;
    cachedFolderId = null;
  }
});

/**
 * Detects if an auth error was due to the user deliberately closing the popup or cancelling.
 */
export function isAuthCancellation(err: any): boolean {
  if (!err) return false;
  const code = typeof err.code === 'string' ? err.code : '';
  const message = typeof err.message === 'string' ? err.message : '';
  const str = String(err);
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/popup-blocked' ||
    message.includes('auth/popup-closed-by-user') ||
    message.includes('auth/cancelled-popup-request') ||
    message.includes('popup-closed-by-user') ||
    message.includes('cancelled-popup-request') ||
    message.includes('popup_closed_by_user') ||
    message.includes('access_denied') ||
    message.includes('Sign-in cancelled') ||
    str.includes('popup-closed-by-user')
  );
}

/**
 * Signs in with Google using Google Identity Services (GIS) Token Client or Firebase Auth.
 * Obtains an access token with 'https://www.googleapis.com/auth/drive.file' scope.
 * Returns null if the user cancelled or closed the popup.
 */
export async function signInWithGoogle(): Promise<{ user: User | GoogleUserProfile; accessToken: string } | null> {
  try {
    isSigningIn = true;

    // Check if GIS is available in window
    if (typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2 && (firebaseConfig as any).oAuthClientId) {
      try {
        const gisToken = await new Promise<string | null>((resolve, reject) => {
          try {
            const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
              client_id: (firebaseConfig as any).oAuthClientId,
              scope: GOOGLE_DRIVE_SCOPE,
              callback: (resp: any) => {
                if (resp && resp.access_token) {
                  resolve(resp.access_token);
                } else if (resp && (resp.error === 'popup_closed_by_user' || resp.error === 'access_denied')) {
                  console.info('Google GIS token prompt closed by user.');
                  resolve(null);
                } else if (resp && resp.error) {
                  reject(new Error(resp.error_description || resp.error));
                } else {
                  resolve(null);
                }
              },
              error_callback: (err: any) => {
                if (isAuthCancellation(err)) {
                  resolve(null);
                } else {
                  reject(err);
                }
              }
            });
            tokenClient.requestAccessToken({ prompt: 'select_account' });
          } catch (e) {
            if (isAuthCancellation(e)) {
              resolve(null);
            } else {
              reject(e);
            }
          }
        });

        if (gisToken) {
          cachedAccessToken = gisToken;

          // Fetch user info using the access token
          let userProfile: GoogleUserProfile = {
            uid: 'gis-user',
            displayName: 'Google User',
            email: null,
            photoURL: null
          };

          try {
            const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${gisToken}` }
            });
            if (userInfoRes.ok) {
              const uInfo = await userInfoRes.json();
              userProfile = {
                uid: uInfo.sub || 'gis-user',
                displayName: uInfo.name || uInfo.given_name || 'Google User',
                email: uInfo.email || null,
                photoURL: uInfo.picture || null
              };
            }
          } catch (e) {
            console.warn('Could not fetch user info from GIS token:', e);
          }

          // If Firebase auth current user is available, prefer it
          if (auth.currentUser) {
            return { user: auth.currentUser, accessToken: gisToken };
          }

          return { user: userProfile, accessToken: gisToken };
        } else if (gisToken === null) {
          return null;
        }
      } catch (gisError) {
        if (isAuthCancellation(gisError)) {
          console.info('GIS token request cancelled by user.');
          return null;
        }
        console.warn('GIS Token client fallback to Firebase Auth:', gisError);
      }
    }

    // Standard Firebase Auth Popup flow
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);

    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Drive OAuth access token.');
    }

    cachedAccessToken = credential.accessToken;
    return {
      user: result.user,
      accessToken: cachedAccessToken
    };
  } catch (error: any) {
    if (isAuthCancellation(error)) {
      console.info('Google Sign-In popup closed by user before completion.');
      return null;
    }
    console.error('Google Sign In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
}

/**
 * Gets currently cached access token or prompts user to sign in if missing.
 */
export async function getAccessToken(): Promise<string | null> {
  if (cachedAccessToken) {
    return cachedAccessToken;
  }

  // If user is already logged into Firebase Auth, re-prompt or acquire token
  if (auth.currentUser) {
    try {
      const res = await signInWithGoogle();
      return res?.accessToken ?? null;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Revokes OAuth access token and signs out from Google.
 */
export async function signOutGoogle(): Promise<void> {
  const token = cachedAccessToken;
  cachedAccessToken = null;
  cachedFolderId = null;

  // Revoke token via GIS if available
  if (token && typeof window !== 'undefined' && (window as any).google?.accounts?.oauth2?.revoke) {
    try {
      (window as any).google.accounts.oauth2.revoke(token, () => {
        // Token revoked
      });
    } catch (e) {
      console.warn('Error revoking GIS token:', e);
    }
  }

  await auth.signOut();
}

/**
 * Searches for 'Xvira PRO Projects' in the user's Google Drive root;
 * creates it if not found.
 */
export async function getOrCreateAppFolder(tokenParam?: string): Promise<string> {
  const token = tokenParam || (await getAccessToken());
  if (!token) {
    throw new Error('Authentication required: No valid Google OAuth access token.');
  }

  if (cachedFolderId) {
    return cachedFolderId;
  }

  // 1. Search for existing folder
  const query = `name = '${APP_DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&spaces=drive`;

  const searchRes = await fetch(searchUrl, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!searchRes.ok) {
    const err = await searchRes.text();
    throw new Error(`Failed to query Google Drive: ${searchRes.status} ${err}`);
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    cachedFolderId = searchData.files[0].id;
    return cachedFolderId;
  }

  // 2. Folder does not exist, create it in root
  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      name: APP_DRIVE_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder'
    })
  });

  if (!createRes.ok) {
    const err = await createRes.text();
    throw new Error(`Failed to create '${APP_DRIVE_FOLDER_NAME}' folder in Google Drive: ${err}`);
  }

  const newFolder = await createRes.json();
  cachedFolderId = newFolder.id;
  return cachedFolderId;
}

/**
 * Saves a project payload to the user's personal Google Drive inside 'Xvira PRO Projects'.
 * If a file with the same filename already exists, updates it; otherwise creates a new file.
 */
export async function saveProjectToDrive(
  projectData: XviraProjectPayload,
  customFilename?: string
): Promise<{ fileId: string; fileName: string; isUpdated: boolean }> {
  let token = await getAccessToken();
  if (!token) {
    const signResult = await signInWithGoogle();
    if (!signResult) {
      throw new Error('Sign-in cancelled by user');
    }
    token = signResult.accessToken;
  }

  const folderId = await getOrCreateAppFolder(token);

  const safeProjName = (projectData.projectInfo?.projectName || 'Xvira_Project').trim();
  const fileName = customFilename || `${safeProjName.replace(/[/\\?%*:|"<>]/g, '_')}.xvira`;
  const fileContent = JSON.stringify(projectData, null, 2);

  // Check if file already exists in the folder
  const checkQuery = `'${folderId}' in parents and name = '${fileName}' and trashed = false`;
  const checkUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(checkQuery)}&fields=files(id,name)`;
  const checkRes = await fetch(checkUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });

  let existingFileId: string | null = null;
  if (checkRes.ok) {
    const checkData = await checkRes.json();
    if (checkData.files && checkData.files.length > 0) {
      existingFileId = checkData.files[0].id;
    }
  }

  const metadata = {
    name: fileName,
    description: `Xvira PRO Structural Steel Connection Project (${projectData.connections.length} connections)`,
    properties: {
      app: 'Xvira PRO',
      connectionsCount: String(projectData.connections.length),
      projectName: safeProjName,
      lastModified: new Date().toISOString()
    }
  };

  const boundary = '-------314159265358979323846';
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(existingFileId ? metadata : { ...metadata, parents: [folderId] }) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    fileContent +
    closeDelimiter;

  if (existingFileId) {
    // Update existing file (PATCH)
    const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=multipart`;
    const updateRes = await fetch(updateUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    });

    if (!updateRes.ok) {
      const err = await updateRes.text();
      throw new Error(`Failed to update project file in Google Drive: ${err}`);
    }

    const updatedData = await updateRes.json();
    return {
      fileId: updatedData.id,
      fileName,
      isUpdated: true
    };
  } else {
    // Create new file (POST)
    const uploadUrl = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
    const uploadRes = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body: multipartRequestBody
    });

    if (!uploadRes.ok) {
      const err = await uploadRes.text();
      throw new Error(`Failed to create project file in Google Drive: ${err}`);
    }

    const createdData = await uploadRes.json();
    return {
      fileId: createdData.id,
      fileName,
      isUpdated: false
    };
  }
}

/**
 * Lists all project files (.xvira or JSON) stored in 'Xvira PRO Projects' folder.
 */
export async function listDriveProjects(): Promise<DriveProjectFile[]> {
  let token = await getAccessToken();
  if (!token) {
    return [];
  }

  const folderId = await getOrCreateAppFolder(token);

  const query = `'${folderId}' in parents and trashed = false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,modifiedTime,size,description,properties)&orderBy=modifiedTime desc`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error listing Google Drive projects: ${errText}`);
  }

  const data = await res.json();
  const rawFiles: any[] = data.files || [];

  return rawFiles.map(file => {
    const count = file.properties?.connectionsCount 
      ? parseInt(file.properties.connectionsCount, 10) 
      : undefined;
    const projName = file.properties?.projectName || file.name.replace(/\.xvira$/i, '');

    return {
      id: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime,
      size: file.size ? `${(parseInt(file.size, 10) / 1024).toFixed(1)} KB` : undefined,
      connectionsCount: count,
      projectName: projName
    };
  });
}

/**
 * Downloads a project file content from Google Drive by its file ID
 * and validates it against the Xvira project structure.
 */
export async function loadProjectFromDrive(fileId: string): Promise<XviraProjectPayload> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Authentication required: Please sign in with your Google account.');
  }

  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to download project from Google Drive: ${err}`);
  }

  const fileText = await res.text();
  const validation = validateXviraFileContent(fileText);

  if (!validation.isValid || !validation.data) {
    throw new Error(validation.error || 'The file downloaded from Google Drive is not a valid Xvira PRO project.');
  }

  return validation.data;
}

/**
 * Deletes a project file from Google Drive.
 */
export async function deleteProjectFromDrive(fileId: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Authentication required.');
  }

  const url = `https://www.googleapis.com/drive/v3/files/${fileId}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to delete file from Google Drive: ${err}`);
  }
}
