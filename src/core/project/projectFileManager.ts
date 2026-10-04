import { ProjectMetadata, Language } from '../../types';
import { ProjectConnection, computeConnectionMTO, useProjectConnectionsStore, Project } from '../store/projectConnectionsStore';
import { useAppStore, defaultProjectMetadata } from '../../store';
import { useUndoRedoStore } from '../history/useUndoRedoStore';

export interface XviraProjectPayload {
  app: string;
  version: string;
  exportedAt: string;
  projectInfo: {
    projectName: string;
    engineerName: string;
    designCode: string;
    notes: string;
  };
  connections: ProjectConnection[];
  activeConnectionId: string;
}

export interface XviraValidationResult {
  isValid: boolean;
  error?: string;
  data?: XviraProjectPayload;
}

/**
 * Validates the parsed or raw content of an uploaded .xvira project file.
 * Returns isValid: false with a localized error message without throwing console errors.
 */
export function validateXviraFileContent(
  rawTextOrObj: string | Record<string, any>,
  lang: Language = 'fa'
): XviraValidationResult {
  const isFa = lang === 'fa' || lang === 'ar';

  let parsed: any = null;
  if (typeof rawTextOrObj === 'string') {
    try {
      parsed = JSON.parse(rawTextOrObj);
    } catch {
      return {
        isValid: false,
        error: isFa
          ? 'ساختار فایل نامعتبر است: داده‌های فایل به عنوان یک سند معتبر JSON قابل خواندن نیستند.'
          : 'Invalid file format: Could not parse content as valid JSON.'
      };
    }
  } else {
    parsed = rawTextOrObj;
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      isValid: false,
      error: isFa
        ? 'فایل فاقد ساختار پروژه است.'
        : 'File lacks valid project data structure.'
    };
  }

  // 1. Validate 'app' signature
  const appSignature = String(parsed.app || '');
  if (!appSignature.toLowerCase().includes('xvira')) {
    return {
      isValid: false,
      error: isFa
        ? 'این فایل متعلق به نرم‌افزار Xvira PRO نیست (امضای اعتبارسنجی app مفقود یا نامعتبر است).'
        : 'Invalid project file: Missing or invalid "app" signature (expected Xvira PRO).'
    };
  }

  // 2. Validate 'connections' array
  if (!Array.isArray(parsed.connections)) {
    return {
      isValid: false,
      error: isFa
        ? 'بخش اتصالات پروژه (فیلد connections) یافت نشد یا آرایه نیست.'
        : 'Invalid project structure: "connections" field is missing or not an array.'
    };
  }

  if (parsed.connections.length === 0) {
    return {
      isValid: false,
      error: isFa
        ? 'فایل پروژه فاقد هرگونه اتصال تعریف‌شده است.'
        : 'Project file contains no defined connections.'
    };
  }

  // 3. Validate connection items
  for (let i = 0; i < parsed.connections.length; i++) {
    const conn = parsed.connections[i];
    if (!conn || typeof conn !== 'object') {
      return {
        isValid: false,
        error: isFa
          ? `اتصال ردیف ${i + 1} مخدوش یا خالی است.`
          : `Connection item #${i + 1} is corrupted or empty.`
      };
    }
    if (!conn.id && !conn.mark) {
      return {
        isValid: false,
        error: isFa
          ? `اتصال ردیف ${i + 1} فاقد شناسه معتبر است.`
          : `Connection item #${i + 1} is missing a valid identifier.`
      };
    }
    if (!conn.inputs || typeof conn.inputs !== 'object') {
      return {
        isValid: false,
        error: isFa
          ? `پارامترهای فنی اتصال «${conn.name || conn.mark || i + 1}» موجود نیست.`
          : `Connection "${conn.name || conn.mark || i + 1}" lacks required technical inputs.`
      };
    }
  }

  // Clean and conform data
  const normalizedData: XviraProjectPayload = {
    app: parsed.app || 'Xvira PRO',
    version: parsed.version || '4.2',
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    projectInfo: {
      projectName: parsed.projectInfo?.projectName || 'پروژه سازه فولادی',
      engineerName: parsed.projectInfo?.engineerName || '',
      designCode: parsed.projectInfo?.designCode || 'AISC 360-16',
      notes: parsed.projectInfo?.notes || ''
    },
    connections: parsed.connections.map((c: any, index: number) => {
      const id = c.id || `conn-import-${Date.now()}-${index}`;
      const mark = c.mark || `CON-${String(index + 1).padStart(2, '0')}`;
      const name = c.name || `اتصال ${mark}`;
      const inputs = { ...(c.inputs || {}) };
      return {
        ...c,
        id,
        mark,
        name,
        inputs,
        mto: c.mto || computeConnectionMTO(inputs)
      };
    }),
    activeConnectionId: parsed.activeConnectionId || parsed.connections[0].id
  };

  return {
    isValid: true,
    data: normalizedData
  };
}

/**
 * Builds the standard Xvira PRO project payload from current application stores.
 */
export function buildCurrentProjectPayload(customProjectName?: string): XviraProjectPayload {
  const { projectMetadata, designCode } = useAppStore.getState();
  const { connections, activeConnectionId } = useProjectConnectionsStore.getState();
  const safeProjectName = (customProjectName || projectMetadata?.projectName || 'Xvira_Project').trim();

  return {
    app: 'Xvira PRO',
    version: '4.2',
    exportedAt: new Date().toISOString(),
    projectInfo: {
      projectName: safeProjectName,
      engineerName: projectMetadata?.engineerName || '',
      designCode: designCode || 'AISC 360-16',
      notes: projectMetadata?.notes || ''
    },
    connections: connections.map(conn => ({
      ...conn,
      inputs: { ...(conn.inputs || {}) }
    })),
    activeConnectionId: activeConnectionId || (connections[0]?.id ?? '')
  };
}

/**
 * Packages current application state and downloads as a `.xvira` file.
 */
export function exportProjectToXviraFile(
  projectMetadata: ProjectMetadata,
  connections: ProjectConnection[],
  activeConnectionId: string,
  designCode: string = 'AISC 360-16'
): void {
  const payload = buildCurrentProjectPayload(projectMetadata?.projectName);
  const cleanFilename = `${payload.projectInfo.projectName.replace(/[/\\?%*:|"<>]/g, '_')}_${new Date().toISOString().slice(0, 10)}.xvira`;

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = cleanFilename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  const lang = useAppStore.getState().lang || 'fa';
  const successMsg = lang === 'fa'
    ? `فایل پروژه «${cleanFilename}» با موفقیت ذخیره و بارگیری شد.`
    : `Project file "${cleanFilename}" exported successfully.`;
  useAppStore.getState().showToast?.(successMsg, 'success');
}

/**
 * Applies a validated .xvira project payload into the store,
 * updating projectConnectionsStore, useAppStore, and history stack.
 */
export function applyImportedXviraProject(
  payload: XviraProjectPayload,
  lang: Language = 'fa'
): void {
  const isFa = lang === 'fa' || lang === 'ar';
  const { connections, activeConnectionId, projectInfo } = payload;

  const targetActiveId = connections.some(c => c.id === activeConnectionId)
    ? activeConnectionId
    : connections[0].id;
  const activeConn = connections.find(c => c.id === targetActiveId) || connections[0];

  const metadata: ProjectMetadata = {
    ...defaultProjectMetadata,
    projectName: projectInfo.projectName || 'پروژه بارگذاری شده',
    engineerName: projectInfo.engineerName || '',
    date: new Date().toISOString().slice(0, 10),
    notes: projectInfo.notes || ''
  };

  const newProjectId = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const newProject: Project = {
    id: newProjectId,
    name: metadata.projectName,
    metadata,
    currency: 'IRR',
    connections,
    activeConnectionId: targetActiveId,
    createdAt: payload.exportedAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const store = useProjectConnectionsStore.getState();
  const updatedProjects = [newProject, ...store.projects.filter(p => p.id !== newProjectId)];

  store.batchSetConnections(connections, true);
  useProjectConnectionsStore.setState({
    projects: updatedProjects,
    activeProjectId: newProjectId,
    connections,
    activeConnectionId: targetActiveId
  });

  // Update AppStore
  const appStore = useAppStore.getState();
  if (appStore.setProjectMetadata) {
    appStore.setProjectMetadata(metadata);
  }
  if (projectInfo.designCode) {
    appStore.setDesignCode?.(projectInfo.designCode as any);
  }
  if (activeConn && activeConn.inputs) {
    useAppStore.setState(state => ({
      ...state,
      ...activeConn.inputs
    }));
  }

  // Initialize Undo/Redo history stack with active connection
  useUndoRedoStore.getState().initialize(targetActiveId, activeConn.inputs);

  // Switch to Input Studio or appropriate stage
  appStore.setWorkflowStage?.('input');

  const successMsg = isFa
    ? `پروژه «${metadata.projectName}» با موفقیت بارگذاری شد (${connections.length} اتصال فعال).`
    : `Project "${metadata.projectName}" loaded successfully (${connections.length} connections).`;
  appStore.showToast?.(successMsg, 'success');
}

/**
 * Reads a File object (from file picker or drag-and-drop),
 * validates it, and loads the project.
 */
export async function readAndApplyXviraFile(
  file: File,
  lang: Language = 'fa'
): Promise<{ success: boolean; error?: string }> {
  const isFa = lang === 'fa' || lang === 'ar';

  if (!file) {
    return { success: false, error: isFa ? 'هیچ فایلی انتخاب نشده است.' : 'No file selected.' };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const validation = validateXviraFileContent(content, lang);

        if (!validation.isValid || !validation.data) {
          const err = validation.error || (isFa ? 'فایل نامعتبر است.' : 'Invalid file.');
          useAppStore.getState().showToast?.(err, 'warning');
          resolve({ success: false, error: err });
          return;
        }

        applyImportedXviraProject(validation.data, lang);
        resolve({ success: true });
      } catch (e: any) {
        const err = isFa ? 'خطای ناشناخته در پردازش فایل.' : 'Unexpected error parsing file.';
        useAppStore.getState().showToast?.(err, 'warning');
        resolve({ success: false, error: err });
      }
    };

    reader.onerror = () => {
      const err = isFa ? 'خطا در بارگذاری فیزیکی فایل.' : 'File read error.';
      useAppStore.getState().showToast?.(err, 'warning');
      resolve({ success: false, error: err });
    };

    reader.readAsText(file);
  });
}
