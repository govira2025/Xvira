import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ConnectionCategory, ConnectionFamily, ConnectionType, FasteningMethod, DesignMethod } from '../../types';

export type StructuralBehaviorType = 'SHEAR' | 'MOMENT' | 'SEMI_RIGID' | 'PINNED' | 'AXIAL';

export interface ConnectionStoreState {
  // Current active inputs
  topology: 'beam_to_column' | 'beam_to_beam' | 'column_base' | 'bracing_gusset' | 'member_splice';
  behavior: StructuralBehaviorType;
  detailingType: string;
  
  // Forces
  Mu: number; // Design bending moment (kN.m)
  Vu: number; // Design shear force (kN)
  Pu: number; // Design axial force (kN)

  // Standard legacy properties for compatibility
  connectionCategory: ConnectionCategory;
  connectionType: ConnectionType;
  connectionFamily: ConnectionFamily;
  momentForce: number;
  shearForce: number;
  axialForce: number;

  // Actions
  setTopology: (topology: 'beam_to_column' | 'beam_to_beam' | 'column_base' | 'bracing_gusset' | 'member_splice') => void;
  setBehavior: (newBehavior: StructuralBehaviorType) => void;
  setDetailingType: (detailingType: string) => void;
  setForces: (forces: { Mu?: number; Vu?: number; Pu?: number }) => void;
  resetGhostMoments: () => void;
}

export const useConnectionStore = create<ConnectionStoreState>()(
  persist(
    (set, get) => ({
      topology: 'beam_to_column',
      behavior: 'SHEAR',
      detailingType: 'double_angle',
      Mu: 0,
      Vu: 100,
      Pu: 0,

      connectionCategory: 'shear',
      connectionType: 'beam-column',
      connectionFamily: 'double_angle',
      momentForce: 0,
      shearForce: 100,
      axialForce: 0,

      setTopology: (topology) => {
        set((state) => {
          let connectionType: ConnectionType = 'beam-column';
          let connectionCategory: ConnectionCategory = state.connectionCategory;
          let newBehavior = state.behavior;

          if (topology === 'beam_to_column') {
            connectionType = 'beam-column';
            connectionCategory = newBehavior === 'MOMENT' ? 'moment' : 'shear';
          } else if (topology === 'beam_to_beam') {
            connectionType = 'beam-beam';
            connectionCategory = newBehavior === 'MOMENT' ? 'moment' : 'shear';
          } else if (topology === 'column_base') {
            connectionType = 'column-base';
            connectionCategory = 'base_plate';
          } else if (topology === 'bracing_gusset') {
            connectionType = 'beam-column';
            connectionCategory = 'bracing_gusset';
            newBehavior = 'AXIAL';
          } else if (topology === 'member_splice') {
            connectionType = 'beam-beam';
            connectionCategory = newBehavior === 'MOMENT' ? 'moment' : 'shear';
          }

          const isShear = newBehavior === 'SHEAR' || newBehavior === 'PINNED';
          const cleanMu = isShear ? 0 : state.Mu;

          return {
            topology,
            connectionType,
            connectionCategory,
            behavior: newBehavior,
            Mu: cleanMu,
            momentForce: cleanMu,
          };
        });
      },

      setBehavior: (newBehavior) => {
        set((state) => {
          const isShear = newBehavior === 'SHEAR' || newBehavior === 'PINNED';
          // Ghost Moment Bug Fix: When behavior is SHEAR or PINNED, Mu is strictly zeroed
          const updatedMu = isShear ? 0 : (state.Mu || 0);

          let connectionCategory: ConnectionCategory = state.connectionCategory;
          if (state.topology === 'column_base') {
            connectionCategory = 'base_plate';
          } else if (state.topology === 'bracing_gusset') {
            connectionCategory = 'bracing_gusset';
          } else {
            connectionCategory = isShear ? 'shear' : 'moment';
          }

          return {
            behavior: newBehavior,
            connectionCategory,
            Mu: updatedMu,
            momentForce: updatedMu,
          };
        });
      },

      setDetailingType: (detailingType) => {
        set({ detailingType });
      },

      setForces: ({ Mu, Vu, Pu }) => {
        set((state) => {
          const isShear = state.behavior === 'SHEAR' || state.behavior === 'PINNED';
          // Force Mu to 0 if shear behavior
          const effectiveMu = isShear ? 0 : (Mu !== undefined ? Mu : state.Mu);
          return {
            Mu: effectiveMu,
            momentForce: effectiveMu,
            ...(Vu !== undefined ? { Vu, shearForce: Vu } : {}),
            ...(Pu !== undefined ? { Pu, axialForce: Pu } : {}),
          };
        });
      },

      resetGhostMoments: () => {
        set((state) => {
          if (state.behavior === 'SHEAR' || state.behavior === 'PINNED' || state.connectionCategory === 'shear') {
            return { Mu: 0, momentForce: 0 };
          }
          return {};
        });
      },
    }),
    {
      name: 'xvira_connection_taxonomy_store',
    }
  )
);
