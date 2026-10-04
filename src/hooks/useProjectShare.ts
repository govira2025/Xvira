import { useState, useEffect, useCallback, useMemo } from 'react';
import { CalcInput, ProjectMetadata } from '../types';
import { useAppStore } from '../store';
import { 
  generateFieldInspectionUrl, 
  checkCurrentUrlForInspection,
  decodeProjectFromCompressedString 
} from '../utils/projectShare';

export function useProjectShare(currentInput?: CalcInput) {
  const [isCopied, setIsCopied] = useState(false);
  const [isInspectionMode, setIsInspectionMode] = useState(false);
  const [inspectedMetadata, setInspectedMetadata] = useState<Partial<ProjectMetadata> | null>(null);

  const {
    projectMetadata,
    setProjectMetadata,
    setConnectionCategory,
    setMomentConnectionType,
    setMomentForce,
    setConnectionType,
    setConnectionFamily,
    setFasteningMethod,
    setDesignCode,
    setDesignMethod,
    setShearForce,
    setAxialForce,
    setColumnProfileId,
    setColCategory,
    setColBuiltUp,
    setBeamProfileId,
    setBeamCategory,
    setBeamBuiltUp,
    setAngleProfileId,
    setAngleCustom,
    setPlateProfileId,
    setPlateCustom,
    setMaterialId,
    setBoltStandard,
    setBoltGrade,
    setBoltDiameter,
    setBoltRows,
    setBoltCols,
    setBoltSpacing,
    setEdgeDistance,
    setWeldSize,
    setWeldLength
  } = useAppStore();

  // Inspect URL on mount
  useEffect(() => {
    const inspection = checkCurrentUrlForInspection();
    if (inspection.isInspect) {
      setIsInspectionMode(true);
      if (inspection.partialInput) {
        applyStateToStore(inspection.partialInput, inspection.metadata);
      }
      if (inspection.metadata) {
        setInspectedMetadata(inspection.metadata);
      }
    }
  }, []);

  const applyStateToStore = useCallback((p: any, meta?: Partial<ProjectMetadata>) => {
    if (!p) return;
    if (p.connectionCategory) setConnectionCategory(p.connectionCategory);
    if (p.momentConnectionType) setMomentConnectionType(p.momentConnectionType);
    if (p.momentForce !== undefined) setMomentForce(p.momentForce);
    if (p.connectionType) setConnectionType(p.connectionType);
    if (p.connectionFamily) setConnectionFamily(p.connectionFamily);
    if (p.fasteningMethod) setFasteningMethod(p.fasteningMethod);
    if (p.designCode) setDesignCode(p.designCode);
    if (p.designMethod) setDesignMethod(p.designMethod);
    if (p.shearForce !== undefined) setShearForce(p.shearForce);
    if (p.axialForce !== undefined) setAxialForce(p.axialForce);
    if (p.columnProfileId) setColumnProfileId(p.columnProfileId);
    if (p.colCategory) setColCategory(p.colCategory);
    if (p.colBuiltUp) setColBuiltUp(p.colBuiltUp);
    if (p.beamProfileId) setBeamProfileId(p.beamProfileId);
    if (p.beamCategory) setBeamCategory(p.beamCategory);
    if (p.beamBuiltUp) setBeamBuiltUp(p.beamBuiltUp);
    if (p.angleProfileId) setAngleProfileId(p.angleProfileId);
    if (p.angleCustom) setAngleCustom(p.angleCustom);
    if (p.plateProfileId) setPlateProfileId(p.plateProfileId);
    if (p.plateCustom) setPlateCustom(p.plateCustom);
    if (p.materialId) setMaterialId(p.materialId);
    if (p.boltStandard) setBoltStandard(p.boltStandard);
    if (p.boltGrade) setBoltGrade(p.boltGrade);
    if (p.boltDiameter !== undefined) setBoltDiameter(p.boltDiameter);
    if (p.boltRows !== undefined) setBoltRows(p.boltRows);
    if (p.boltCols !== undefined) setBoltCols(p.boltCols);
    if (p.boltSpacing !== undefined) setBoltSpacing(p.boltSpacing);
    if (p.edgeDistance !== undefined) setEdgeDistance(p.edgeDistance);
    if (p.weldSize !== undefined) setWeldSize(p.weldSize);
    if (p.weldLength !== undefined) setWeldLength(p.weldLength);
    if (meta) {
      setProjectMetadata(meta);
    }
  }, [
    setConnectionCategory, setMomentConnectionType, setMomentForce,
    setConnectionType, setConnectionFamily, setFasteningMethod,
    setDesignCode, setDesignMethod, setShearForce, setAxialForce,
    setColumnProfileId, setColCategory, setColBuiltUp,
    setBeamProfileId, setBeamCategory, setBeamBuiltUp,
    setAngleProfileId, setAngleCustom, setPlateProfileId, setPlateCustom,
    setMaterialId, setBoltStandard, setBoltGrade, setBoltDiameter,
    setBoltRows, setBoltCols, setBoltSpacing, setEdgeDistance,
    setWeldSize, setWeldLength, setProjectMetadata
  ]);

  // Compute share URL for the active connection
  const shareUrl = useMemo(() => {
    if (!currentInput) return '';
    return generateFieldInspectionUrl(currentInput, projectMetadata);
  }, [currentInput, projectMetadata]);

  // Copy to clipboard
  const copyShareUrl = useCallback(async () => {
    if (!shareUrl) return false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareUrl;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
      return true;
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
      return false;
    }
  }, [shareUrl]);

  // Exit inspection mode and clean URL parameter
  const exitInspectionMode = useCallback(() => {
    setIsInspectionMode(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('inspect');
      window.history.replaceState({}, '', url.pathname);
    }
  }, []);

  return {
    shareUrl,
    isCopied,
    copyShareUrl,
    isInspectionMode,
    setIsInspectionMode,
    exitInspectionMode,
    inspectedMetadata,
    applyStateToStore
  };
}
