import { create } from 'zustand';
import { useAppStore } from '../../store';
import { useProjectConnectionsStore } from '../store/projectConnectionsStore';

export interface ConnectionHistoryEntry {
  connectionId: string;
  inputs: Record<string, any>;
  timestamp: number;
}

export const TRACKED_INPUT_KEYS = [
  'connectionCategory', 'connectionType', 'connectionFamily', 'fasteningMethod',
  'designCode', 'designMethod', 'shearForceMode', 'shearForce', 'axialForce', 'momentForce',
  'colCategory', 'colFamily', 'colType', 'columnProfileId', 'colBuiltUp', 'colCompositeConfig',
  'beamCategory', 'beamFamily', 'beamType', 'beamProfileId', 'beamBuiltUp', 'beamCompositeConfig',
  'angleCategory', 'angleFamily', 'angleProfileId', 'angleCustom',
  'plateCategory', 'plateProfileId', 'plateCustom',
  'materialId', 'boltStandard', 'boltGrade', 'boltDiameter', 'boltId',
  'boltRows', 'boltCols', 'spacingMode', 'boltSpacing', 'edgeDistance',
  'weldSize', 'weldLength', 'threadsCondition', 'boltType',
  'beamCopeType', 'copeDetails',
  'momentConnectionType', 'seismicSystem',
  // Base Plate
  'basePlateLoadingType', 'basePlateConcreteFc', 'basePlatePedestalB', 'basePlatePedestalN',
  'basePlateGroutThickness', 'basePlateB', 'basePlateN', 'basePlateTp',
  'anchorBoltGrade', 'anchorBoltDiameter', 'anchorBoltCount', 'anchorEdgeDistance',
  'anchorSpacingX', 'anchorSpacingY', 'basePlateMomentY', 'basePlateWeldSize',
  // Bracing Gusset
  'bracingArrangement', 'braceSectionType', 'braceProfileName', 'braceWidth', 'braceHeight',
  'braceThickness', 'braceAngle', 'braceTensionForce', 'braceCompressionForce',
  'gussetThickness', 'gussetBeamLength', 'gussetColumnLength', 'gussetFreeEdgeLength',
  'braceFasteningMethod', 'braceWeldSize', 'braceWeldLength', 'braceBoltDiameter',
  'braceBoltGrade', 'braceBoltRows', 'braceBoltCols', 'gussetBeamWeldSize', 'gussetColumnWeldSize',
  // Splice
  'spliceType', 'spliceDetailingType', 'upperColCategory', 'upperColType',
  'upperColumnProfileId', 'upperColBuiltUp', 'flangePlateThickness', 'flangePlateWidth',
  'flangePlateLength', 'flangeBoltGrade', 'flangeBoltDiameter', 'flangeBoltRows', 'flangeBoltCols',
  'webPlateThickness', 'webPlateHeight', 'webPlateLength', 'webBoltGrade', 'webBoltDiameter',
  'webBoltRows', 'webBoltCols', 'ratHoleRadius', 'ratHoleLength'
] as const;

export function extractTrackedInputs(source: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const k of TRACKED_INPUT_KEYS) {
    if (source[k] !== undefined) {
      const val = source[k];
      if (typeof val === 'object' && val !== null) {
        result[k] = JSON.parse(JSON.stringify(val));
      } else {
        result[k] = val;
      }
    }
  }
  return result;
}

export function areInputsEqual(a: Record<string, any> | null, b: Record<string, any> | null): boolean {
  if (!a || !b) return a === b;
  for (const k of TRACKED_INPUT_KEYS) {
    const valA = a[k];
    const valB = b[k];
    if (valA === undefined && valB === undefined) continue;
    if (typeof valA === 'object' || typeof valB === 'object') {
      if (JSON.stringify(valA) !== JSON.stringify(valB)) return false;
    } else if (valA !== valB) {
      return false;
    }
  }
  return true;
}

export interface UndoRedoStore {
  past: ConnectionHistoryEntry[];
  present: ConnectionHistoryEntry | null;
  future: ConnectionHistoryEntry[];
  canUndo: boolean;
  canRedo: boolean;
  isApplying: boolean;

  initialize: (connectionId: string, initialInputs: Record<string, any>) => void;
  recordChange: (connectionId: string, rawInputs: Record<string, any>, immediate?: boolean) => void;
  undo: () => void;
  redo: () => void;
  clear: () => void;
}

// Module-level debounce timer and pending snapshot
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pendingBaseSnapshot: ConnectionHistoryEntry | null = null;

function applySnapshotToStores(snapshot: ConnectionHistoryEntry, isUndo: boolean) {
  // 1. Update live input state in useAppStore
  useAppStore.setState(state => ({
    ...state,
    ...snapshot.inputs
  }));

  // 2. Update active connection inputs in projectConnectionsStore
  useProjectConnectionsStore.getState().updateConnectionInputs(snapshot.inputs);

  // 3. User feedback
  const lang = useAppStore.getState().lang || 'fa';
  const msg = isUndo
    ? (lang === 'fa' ? 'واگرد انجام شد (Undo)' : 'Action undone')
    : (lang === 'fa' ? 'تکرار انجام شد (Redo)' : 'Action redone');
  useAppStore.getState().showToast?.(msg, 'info');
}

export const useUndoRedoStore = create<UndoRedoStore>((set, get) => ({
  past: [],
  present: null,
  future: [],
  canUndo: false,
  canRedo: false,
  isApplying: false,

  initialize: (connectionId: string, initialInputs: Record<string, any>) => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    pendingBaseSnapshot = null;

    const inputs = extractTrackedInputs(initialInputs);
    set({
      past: [],
      present: { connectionId, inputs, timestamp: Date.now() },
      future: [],
      canUndo: false,
      canRedo: false,
      isApplying: false
    });
  },

  recordChange: (connectionId: string, rawInputs: Record<string, any>, immediate: boolean = false) => {
    const { isApplying, present, past } = get();
    if (isApplying) return;

    const newInputs = extractTrackedInputs(rawInputs);

    // Initial state
    if (!present) {
      set({
        present: { connectionId, inputs: newInputs, timestamp: Date.now() },
        canUndo: past.length > 0,
        canRedo: false
      });
      return;
    }

    // Nothing changed
    if (present.connectionId === connectionId && areInputsEqual(present.inputs, newInputs)) {
      return;
    }

    // Active connection switched
    if (present.connectionId !== connectionId) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      pendingBaseSnapshot = null;
      set({
        past: [],
        present: { connectionId, inputs: newInputs, timestamp: Date.now() },
        future: [],
        canUndo: false,
        canRedo: false
      });
      return;
    }

    // Immediate commit (e.g. for discrete selection)
    if (immediate) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      const snapshotToPush = pendingBaseSnapshot || present;
      pendingBaseSnapshot = null;
      const newPast = [...past, snapshotToPush].slice(-20);
      set({
        past: newPast,
        present: { connectionId, inputs: newInputs, timestamp: Date.now() },
        future: [],
        canUndo: true,
        canRedo: false
      });
      return;
    }

    // Debounced recording for rapid typing / numerical sliders (500ms)
    if (!debounceTimer) {
      pendingBaseSnapshot = {
        connectionId: present.connectionId,
        inputs: { ...present.inputs },
        timestamp: present.timestamp
      };
    }

    if (debounceTimer) clearTimeout(debounceTimer);

    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      if (!pendingBaseSnapshot) return;

      const currentPast = get().past;
      const newPast = [...currentPast, pendingBaseSnapshot].slice(-20);
      set({
        past: newPast,
        present: { connectionId, inputs: newInputs, timestamp: Date.now() },
        future: [],
        canUndo: true,
        canRedo: false
      });
      pendingBaseSnapshot = null;
    }, 500);
  },

  undo: () => {
    // If a rapid change debounce timer is pending, the user wants to revert to baseSnapshot
    if (debounceTimer && pendingBaseSnapshot) {
      clearTimeout(debounceTimer);
      debounceTimer = null;

      const currentPresent = get().present;
      const targetSnapshot = pendingBaseSnapshot;
      pendingBaseSnapshot = null;

      const newFuture = currentPresent ? [currentPresent, ...get().future] : get().future;
      set({
        present: targetSnapshot,
        future: newFuture,
        canUndo: get().past.length > 0,
        canRedo: true,
        isApplying: true
      });

      applySnapshotToStores(targetSnapshot, true);
      setTimeout(() => set({ isApplying: false }), 50);
      return;
    }

    const { past, present, future } = get();
    if (past.length === 0) return;

    const previousSnapshot = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);
    const newFuture = present ? [present, ...future] : future;

    set({
      past: newPast,
      present: previousSnapshot,
      future: newFuture,
      canUndo: newPast.length > 0,
      canRedo: true,
      isApplying: true
    });

    applySnapshotToStores(previousSnapshot, true);
    setTimeout(() => set({ isApplying: false }), 50);
  },

  redo: () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
      pendingBaseSnapshot = null;
    }

    const { past, present, future } = get();
    if (future.length === 0) return;

    const nextSnapshot = future[0];
    const newFuture = future.slice(1);
    const newPast = present ? [...past, present].slice(-20) : past;

    set({
      past: newPast,
      present: nextSnapshot,
      future: newFuture,
      canUndo: true,
      canRedo: newFuture.length > 0,
      isApplying: true
    });

    applySnapshotToStores(nextSnapshot, false);
    setTimeout(() => set({ isApplying: false }), 50);
  },

  clear: () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    pendingBaseSnapshot = null;
    set({
      past: [],
      present: null,
      future: [],
      canUndo: false,
      canRedo: false,
      isApplying: false
    });
  }
}));

// Automatic subscriber to useAppStore
let isSubscribed = false;

export function setupUndoRedoSubscriber(): () => void {
  if (isSubscribed) {
    return () => {};
  }

  isSubscribed = true;

  // Initialize with initial active connection
  const initialInputs = extractTrackedInputs(useAppStore.getState());
  const activeConnId = useProjectConnectionsStore.getState().activeConnectionId || 'default';
  useUndoRedoStore.getState().initialize(activeConnId, initialInputs);

  const unsubscribe = useAppStore.subscribe((state) => {
    const { isApplying } = useUndoRedoStore.getState();
    if (isApplying) return;

    const activeId = useProjectConnectionsStore.getState().activeConnectionId || 'default';
    const tracked = extractTrackedInputs(state);
    useUndoRedoStore.getState().recordChange(activeId, tracked);
  });

  return () => {
    unsubscribe();
    isSubscribed = false;
  };
}
