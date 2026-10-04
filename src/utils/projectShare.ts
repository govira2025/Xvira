import LZString from 'lz-string';
import { CalcInput, ProjectMetadata, SharedProjectPayload } from '../types';

/**
 * Serializes the structural connection inputs and project metadata into a compact JSON object.
 */
export function createSharedPayload(input: CalcInput, metadata?: ProjectMetadata): SharedProjectPayload {
  return {
    v: 1,
    category: input.connectionCategory || 'shear',
    mType: input.momentConnectionType,
    mForce: input.momentForce,
    cType: input.connectionType,
    cFamily: input.connectionFamily,
    fMethod: input.fasteningMethod,
    dCode: input.designCode,
    dMethod: input.designMethod,
    vForce: input.shearForce,
    aForce: input.axialForce,
    colId: input.columnProfile?.id,
    colCat: input.columnProfile?.category,
    colBuilt: input.columnProfile?.category === 'built-up' ? {
      shape: input.columnProfile.type,
      h: input.columnProfile.h,
      b: input.columnProfile.b,
      tw: input.columnProfile.tw,
      tf: input.columnProfile.tf,
      name: input.columnProfile.name
    } : undefined,
    beamId: input.beamProfile?.id,
    beamCat: input.beamProfile?.category,
    beamBuilt: input.beamProfile?.category === 'built-up' ? {
      shape: input.beamProfile.type,
      h: input.beamProfile.h,
      b: input.beamProfile.b,
      tw: input.beamProfile.tw,
      tf: input.beamProfile.tf,
      b_bottom: input.beamProfile.b_bottom,
      tf_bottom: input.beamProfile.tf_bottom,
      name: input.beamProfile.name
    } : undefined,
    angId: input.angleProfile?.id,
    angCust: input.angleProfile?.category === 'built-up' ? {
      h: input.angleProfile.h,
      b: input.angleProfile.b,
      t: input.angleProfile.tw,
      name: input.angleProfile.name
    } : undefined,
    pltId: input.plateProfile?.id,
    pltCust: input.plateProfile?.category === 'built-up' ? {
      h: input.plateProfile.h,
      b: input.plateProfile.b,
      t: input.plateProfile.tw,
      name: input.plateProfile.name
    } : undefined,
    matId: input.material?.id,
    bStd: input.bolt?.standard,
    bGrade: input.bolt?.grade,
    bDia: input.bolt?.diameter,
    bRows: input.boltRows,
    bCols: input.boltCols,
    bSpc: input.boltSpacing,
    bEdge: input.edgeDistance,
    wSize: input.weldSize,
    wLen: input.weldLength,
    meta: metadata ? {
      pName: metadata.projectName,
      dossier: metadata.dossierNumber,
      client: metadata.clientName,
      engineer: metadata.engineerName,
      date: metadata.date
    } : undefined
  };
}

/**
 * Compresses project data into an ultra-lightweight, URL-safe string.
 */
export function encodeProjectToCompressedString(input: CalcInput, metadata?: ProjectMetadata): string {
  try {
    const payload = createSharedPayload(input, metadata);
    const jsonString = JSON.stringify(payload);
    return LZString.compressToEncodedURIComponent(jsonString);
  } catch (err) {
    console.error('Failed to compress project state:', err);
    // Fallback to simple base64
    try {
      const payload = createSharedPayload(input, metadata);
      return encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(payload)))));
    } catch (e2) {
      return '';
    }
  }
}

/**
 * Decompresses and reconstructs project data from a URL parameter string.
 */
export function decodeProjectFromCompressedString(
  compressedStr: string
): { payload: SharedProjectPayload; partialInput: any; metadata?: Partial<ProjectMetadata> } | null {
  if (!compressedStr) return null;

  let jsonString: string | null = null;

  // 1. Try LZString decompress
  try {
    jsonString = LZString.decompressFromEncodedURIComponent(compressedStr);
  } catch (e) {
    jsonString = null;
  }

  // 2. Fallback if LZString returned empty or invalid
  if (!jsonString || !jsonString.trim().startsWith('{')) {
    try {
      // Try decodeURIComponent + atob
      const decodedUri = decodeURIComponent(compressedStr);
      if (decodedUri.trim().startsWith('{')) {
        jsonString = decodedUri;
      } else {
        const decodedB64 = decodeURIComponent(escape(atob(decodedUri)));
        if (decodedB64.trim().startsWith('{')) {
          jsonString = decodedB64;
        }
      }
    } catch (e2) {
      // keep null
    }
  }

  if (!jsonString) {
    console.warn('Could not decompress project string');
    return null;
  }

  try {
    const payload: SharedProjectPayload = JSON.parse(jsonString);

    const partialInput: any = {
      connectionCategory: payload.category || 'shear',
      momentConnectionType: payload.mType || 'BFP',
      momentForce: payload.mForce ?? 0,
      connectionType: payload.cType || 'beam-column',
      connectionFamily: payload.cFamily || 'double_angle',
      fasteningMethod: payload.fMethod || 'bolted',
      designCode: payload.dCode || 'AISC',
      designMethod: payload.dMethod || 'LRFD',
      shearForce: payload.vForce ?? 100,
      axialForce: payload.aForce ?? 0,
      columnProfileId: payload.colId || 'ipe200',
      colCategory: payload.colCat || 'standard',
      colBuiltUp: payload.colBuilt,
      beamProfileId: payload.beamId || 'ipe200',
      beamCategory: payload.beamCat || 'standard',
      beamBuiltUp: payload.beamBuilt,
      angleProfileId: payload.angId || 'L100x100x10',
      angleCustom: payload.angCust,
      plateProfileId: payload.pltId || 'pl100x10',
      plateCustom: payload.pltCust,
      materialId: payload.matId || 'st37',
      boltStandard: payload.bStd || 'EN24014',
      boltGrade: payload.bGrade || '8.8',
      boltDiameter: payload.bDia ?? 16,
      boltRows: payload.bRows ?? 3,
      boltCols: payload.bCols ?? 1,
      boltSpacing: payload.bSpc ?? 70,
      edgeDistance: payload.bEdge ?? 40,
      weldSize: payload.wSize ?? 6,
      weldLength: payload.wLen ?? 150
    };

    const metadata: Partial<ProjectMetadata> | undefined = payload.meta ? {
      projectName: payload.meta.pName,
      dossierNumber: payload.meta.dossier,
      clientName: payload.meta.client,
      engineerName: payload.meta.engineer,
      date: payload.meta.date
    } : undefined;

    return { payload, partialInput, metadata };
  } catch (err) {
    console.error('Error parsing decompressed project JSON:', err);
    return null;
  }
}

/**
 * Builds the full live field verification URL.
 */
export function generateFieldInspectionUrl(
  input: CalcInput,
  metadata?: ProjectMetadata,
  customOrigin?: string
): string {
  const compressed = encodeProjectToCompressedString(input, metadata);
  const origin = customOrigin || (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '');
  // Using query param ?inspect=... (or hash #inspect=...)
  return `${origin}?inspect=${compressed}`;
}

/**
 * Detects whether the current window URL has an inspection param.
 */
export function checkCurrentUrlForInspection(): {
  isInspect: boolean;
  encodedData: string | null;
  payload: SharedProjectPayload | null;
  partialInput: any | null;
  metadata?: Partial<ProjectMetadata>;
} {
  if (typeof window === 'undefined') {
    return { isInspect: false, encodedData: null, payload: null, partialInput: null };
  }

  const searchParams = new URLSearchParams(window.location.search);
  let inspectData = searchParams.get('inspect');

  if (!inspectData && window.location.hash) {
    const hash = window.location.hash.substring(1);
    const hashParams = new URLSearchParams(hash);
    inspectData = hashParams.get('inspect');
  }

  if (!inspectData) {
    return { isInspect: false, encodedData: null, payload: null, partialInput: null };
  }

  const result = decodeProjectFromCompressedString(inspectData);
  if (!result) {
    return { isInspect: true, encodedData: inspectData, payload: null, partialInput: null };
  }

  return {
    isInspect: true,
    encodedData: inspectData,
    payload: result.payload,
    partialInput: result.partialInput,
    metadata: result.metadata
  };
}
