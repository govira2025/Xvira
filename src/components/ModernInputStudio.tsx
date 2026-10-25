import React, { useState, useEffect, useMemo } from 'react';
import { useAppStore } from '../store';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';
import { t } from '../locales';
import { 
  columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts, electrodes 
} from '../data';
import type { ConnectionFamily, ConnectionType } from '../types';
import { 
  Building2, Layers, Zap, Wrench, Shield, ShieldAlert, CheckCircle2, Play, Sparkles, SlidersHorizontal, ChevronRight,
  Box, Ruler, Plus, Trash2, AlertCircle, FileSpreadsheet, Building, Globe,
  ArrowLeftRight, CheckSquare, Square, Eye, Sliders, ToggleLeft, ToggleRight,
  Calculator, Compass, Check
} from 'lucide-react';
import { 
  suggestGussetDimensions, 
  calculateBraceAngleFromBay, 
  type GussetDimensionsSuggestion 
} from '../core/calculations/gussetAutoSizing';
import { CustomProfileEditor } from './CustomProfileEditor';
import { Step1ConnectionType } from './Step1ConnectionType';
import { Step4BoltedEndPlate } from './Step4BoltedEndPlate';
import { WizardStepper } from './WizardStepper';
import { FormInput } from './FormInput';
import { CompositeSectionRenderer } from '../core/cad/compositeSectionRenderer';
import { GEOMETRY_CONSTRAINTS, validateDesignLoads } from '../utils/validationRules';
import { DESIGN_CODES, getDesignCodeDefinition } from '../core/database/ConnectionDesignCodes';
import { getRecommendedProfileTypes } from '../core/database/profiles';
import { getMaterialsForDesignCode } from '../core/database/materials';
import { 
  getRecommendedAngle, 
  getRecommendedPlate, 
  getRecommendedBasePlate, 
  getRecommendedGussetPlate,
  getPreEngineeredConnection 
} from '../core/calculations/autoSectionSelector';
import { calculateOptimalBraceFilletWeld, checkSeismicClearance2tg } from '../core/calculations/gussetAutoSizing';
import { AutoSelectionStatusBanner } from './common/AutoSelectionStatusBanner';
import { SectionHelpButton } from './common/SectionHelpButton';
import { UnitSelectorField } from './common/UnitSelectorField';
import { 
  ForceUnit, 
  MomentUnit, 
  toCanonicalForce, 
  fromCanonicalForce, 
  toCanonicalMoment, 
  fromCanonicalMoment 
} from '../utils/engineeringUnits';

interface ModernInputStudioProps {
  onRunAction: (action: 'check' | 'design') => void;
  isCalculating?: boolean;
}

export const ModernInputStudio: React.FC<ModernInputStudioProps> = ({ onRunAction, isCalculating }) => {
  const {
    lang, designCode, setDesignCode, designMethod, setDesignMethod,
    connectionCategory, setConnectionCategory, connectionType, setConnectionType,
    momentConnectionType, setMomentConnectionType, seismicSystem, setSeismicSystem,
    connectionFamily, setConnectionFamily, colCategory, setColCategory, colType, setColType,
    columnProfileId, setColumnProfileId, colBuiltUp, setColBuiltUp,
    colCompositeConfig, setColCompositeConfig,
    beamCategory, setBeamCategory, beamType, setBeamType, beamProfileId, setBeamProfileId, beamBuiltUp, setBeamBuiltUp,
    beamCompositeConfig, setBeamCompositeConfig,
    beamCopeType, setBeamCopeType, copeDetails, setCopeDetails,
    angleCategory, setAngleCategory, angleProfileId, setAngleProfileId, angleCustom, setAngleCustom,
    plateCategory, setPlateCategory, plateProfileId, setPlateProfileId, plateCustom, setPlateCustom,
    materialId, setMaterialId, fasteningMethod, setFasteningMethod,
    boltStandard, setBoltStandard, boltGrade, setBoltGrade, boltDiameter, setBoltDiameter,
    boltRows, setBoltRows, boltCols, setBoltCols, spacingMode, setSpacingMode,
    boltSpacing, setBoltSpacing, edgeDistance, setEdgeDistance, weldSize, setWeldSize,
    weldLength, setWeldLength, threadsCondition, setThreadsCondition, shearForceMode, setShearForceMode,
    shearForce, setShearForce, axialForce, setAxialForce, momentForce, setMomentForce,
    basePlateLoadingType, setBasePlateLoadingType,
    basePlateConcreteFc, setBasePlateConcreteFc,
    basePlatePedestalB, setBasePlatePedestalB,
    basePlatePedestalN, setBasePlatePedestalN,
    basePlateGroutThickness, setBasePlateGroutThickness,
    basePlateB, setBasePlateB,
    basePlateN, setBasePlateN,
    basePlateTp, setBasePlateTp,
    anchorBoltGrade, setAnchorBoltGrade,
    anchorBoltDiameter, setAnchorBoltDiameter,
    anchorBoltCount, setAnchorBoltCount,
    anchorEdgeDistance, setAnchorEdgeDistance,
    anchorSpacingX, setAnchorSpacingX,
    anchorSpacingY, setAnchorSpacingY,
    basePlateMomentY, setBasePlateMomentY,
    basePlateWeldSize, setBasePlateWeldSize,
    electrodeId, setElectrodeId,
    bracingJointLocation, setBracingJointLocation,
    bracingArrangement, setBracingArrangement,
    braceSectionType, setBraceSectionType,
    braceProfileName, setBraceProfileName,
    braceWidth, setBraceWidth,
    braceHeight, setBraceHeight,
    braceThickness, setBraceThickness,
    braceAngle, setBraceAngle,
    braceTensionForce, setBraceTensionForce,
    braceCompressionForce, setBraceCompressionForce,
    chevronType, setChevronType,
    braceAngleLeft, setBraceAngleLeft,
    braceAngleRight, setBraceAngleRight,
    braceTensionForceLeft, setBraceTensionForceLeft,
    braceCompressionForceLeft, setBraceCompressionForceLeft,
    braceTensionForceRight, setBraceTensionForceRight,
    braceCompressionForceRight, setBraceCompressionForceRight,
    ebfLinkLength, setEbfLinkLength,
    ebfLinkType, setEbfLinkType,
    ebfStiffenerCount, setEbfStiffenerCount,
    ebfStiffenerThickness, setEbfStiffenerThickness,
    ebfStiffenerSpacing, setEbfStiffenerSpacing,
    xBracePlateLength, setXBracePlateLength,
    xBracePlateWidth, setXBracePlateWidth,
    gussetThickness, setGussetThickness,
    gussetBeamLength, setGussetBeamLength,
    gussetColumnLength, setGussetColumnLength,
    gussetFreeEdgeLength, setGussetFreeEdgeLength,
    gussetBasePlateWeldSize, setGussetBasePlateWeldSize,
    braceFasteningMethod, setBraceFasteningMethod,
    braceWeldSize, setBraceWeldSize,
    braceWeldLength, setBraceWeldLength,
    braceBoltDiameter, setBraceBoltDiameter,
    braceBoltGrade, setBraceBoltGrade,
    braceBoltRows, setBraceBoltRows,
    braceBoltCols, setBraceBoltCols,
    gussetBeamWeldSize, setGussetBeamWeldSize,
    gussetColumnWeldSize, setGussetColumnWeldSize,
    spliceType, setSpliceType,
    spliceDetailingType, setSpliceDetailingType,
    upperColCategory, setUpperColCategory,
    upperColType, setUpperColType,
    upperColumnProfileId, setUpperColumnProfileId,
    upperColBuiltUp, setUpperColBuiltUp,
    flangePlateThickness, setFlangePlateThickness,
    flangePlateWidth, setFlangePlateWidth,
    flangePlateLength, setFlangePlateLength,
    flangeBoltGrade, setFlangeBoltGrade,
    flangeBoltDiameter, setFlangeBoltDiameter,
    flangeBoltRows, setFlangeBoltRows,
    flangeBoltCols, setFlangeBoltCols,
    webPlateThickness, setWebPlateThickness,
    webPlateHeight, setWebPlateHeight,
    webPlateLength, setWebPlateLength,
    webBoltGrade, setWebBoltGrade,
    webBoltDiameter, setWebBoltDiameter,
    webBoltRows, setWebBoltRows,
    webBoltCols, setWebBoltCols,
    ratHoleRadius, setRatHoleRadius,
    ratHoleLength, setRatHoleLength,
    useLoadCombinations, setUseLoadCombinations, loadCombinations, addLoadCombination, removeLoadCombination,
    setShowEtabsModal, setShowProjectModal,
    currentWizardStep, setCurrentWizardStep,
    isAutoSelecting, autoSelectSummary, autoConfigureConnectingElement
  } = useAppStore();

  const [newComboName, setNewComboName] = useState('');
  const [newComboShear, setNewComboShear] = useState(100);
  const [newComboMoment, setNewComboMoment] = useState(0);
  const [newComboAxial, setNewComboAxial] = useState(0);

  const handleAddNewCombo = () => {
    const name = newComboName.trim() || `Combo ${loadCombinations.length + 1}`;
    addLoadCombination({
      id: crypto.randomUUID(),
      name,
      shear: Number(newComboShear) || 0,
      moment: Number(newComboMoment) || 0,
      axial: Number(newComboAxial) || 0
    });
    setNewComboName('');
  };

  const activeStep = (currentWizardStep as 1 | 2 | 3 | 4) || 1;
  const setActiveStep = (step: 1 | 2 | 3 | 4) => setCurrentWizardStep(step);

  const boltStandards = Array.from(new Set(bolts.map(b => b.standard)));
  const activeStandard = boltStandards.includes(boltStandard) ? boltStandard : (boltStandards[0] || 'EN 14399-4');
  const boltGrades = Array.from(new Set(bolts.filter(b => b.standard === activeStandard).map(b => b.grade)));
  const activeGrade = boltGrades.includes(boltGrade) ? boltGrade : (boltGrades[0] || '10.9');
  const boltDiameters = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === activeGrade).map(b => b.diameter)));

  const selectedCol = columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0];
  const selectedBeam = beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0];
  const selectedUpperCol = columnProfiles.find(p => p.id === upperColumnProfileId) || columnProfiles[0];
  const selectedMaterial = materials.find(m => m.id === materialId) || materials[0];

  // Depth calculation for filler/shim plates (AISC Section J5)
  const lowerDepth = colCategory === 'built-up' ? (colBuiltUp.h || 260) : (selectedCol?.h || 260);
  const upperDepth = upperColCategory === 'built-up' ? (upperColBuiltUp.h || 220) : (selectedUpperCol?.h || 220);
  const deltaDepth = Math.max(0, lowerDepth - upperDepth);
  const fillerThickness = deltaDepth > 0 ? (deltaDepth / 2) : 0;
  const isShear = connectionCategory === 'shear' || (connectionCategory === 'base_plate' && basePlateLoadingType === 'pure_axial');
  const isAngleFamily = connectionFamily === 'double_angle' || connectionFamily === 'seated' || connectionFamily === 'top_seat_angle' || !connectionFamily;

  const [isAutoSelectEnabled, setIsAutoSelectEnabled] = useState(true);

  // Selected Unit State for User-Friendly Multi-Unit Conversion
  const [forceUnit, setForceUnit] = useState<ForceUnit>('kN');
  const [momentUnit, setMomentUnit] = useState<MomentUnit>('kNm');
  const [axialUnit, setAxialUnit] = useState<ForceUnit>('kN');

  // -------------------------------------------------------------------------
  // Bracing Bay Geometry Helper & Gusset Auto-Sizing States
  // -------------------------------------------------------------------------
  const [showBayAngleHelper, setShowBayAngleHelper] = useState(false);
  const [bayWidthM, setBayWidthM] = useState<number>(5.0);
  const [storyHeightM, setStoryHeightM] = useState<number>(3.2);
  const [bayBracingType, setBayBracingType] = useState<'diagonal' | 'chevron_8' | 'chevron_7' | 'x_brace'>('diagonal');
  const [lastGussetSuggestion, setLastGussetSuggestion] = useState<GussetDimensionsSuggestion | null>(null);
  const [showGussetSuggestionDetail, setShowGussetSuggestionDetail] = useState(false);

  // Dynamic calculation of brace angle from bay geometry
  const computedBayAngle = useMemo(() => {
    return calculateBraceAngleFromBay(bayWidthM, storyHeightM, bayBracingType);
  }, [bayWidthM, storyHeightM, bayBracingType]);

  // Live Automated Fillet Weld Optimization for Gusset Plate
  const liveGussetWeldOpt = React.useMemo(() => {
    if (connectionCategory !== 'bracing_gusset') return null;
    return calculateOptimalBraceFilletWeld({
      braceSectionType,
      braceProfileName,
      braceWidth,
      braceHeight,
      braceThickness,
      gussetThickness,
      gussetBeamLength,
      gussetColumnLength,
      braceAngle,
      Pu: Math.max(
        Number(braceTensionForce) || 0,
        Math.abs(Number(braceCompressionForce) || 0),
        Number(axialForce) || 350
      )
    });
  }, [
    connectionCategory, braceSectionType, braceProfileName, braceWidth, braceHeight,
    braceThickness, gussetThickness, gussetBeamLength, gussetColumnLength, braceAngle,
    braceTensionForce, braceCompressionForce, axialForce
  ]);

  // Live Seismic Fold Line Clearance Check (2 * tg)
  const liveSeismicClearance = React.useMemo(() => {
    if (connectionCategory !== 'bracing_gusset') return null;
    return checkSeismicClearance2tg(gussetThickness, undefined, gussetBeamLength, gussetColumnLength);
  }, [connectionCategory, gussetThickness, gussetBeamLength, gussetColumnLength]);

  // Handler for smart standard Gusset auto-fitting based on AISC DG-29 (UFM)
  const handleAutoFitGusset = () => {
    const rawPu = Math.max(
      Number(braceTensionForce) || 0,
      Math.abs(Number(braceCompressionForce) || 0),
      Number(axialForce) || 350
    );
    const suggestion = suggestGussetDimensions({
      braceSectionType,
      braceProfileName,
      braceWidth,
      braceHeight,
      braceThickness,
      beamDepth: selectedBeam?.h || 300,
      colDepth: selectedCol?.h || 300,
      thetaDeg: braceAngle,
      Pu: rawPu,
      fasteningMethod: braceFasteningMethod,
      weldSize: braceWeldSize
    });

    setGussetThickness(suggestion.gussetThickness);
    setGussetBeamLength(suggestion.gussetBeamLength);
    setGussetColumnLength(suggestion.gussetColumnLength);
    setGussetFreeEdgeLength(suggestion.gussetFreeEdgeLength);
    setLastGussetSuggestion(suggestion);
    setShowGussetSuggestionDetail(true);
  };

  // =========================================================================
  // 1. Reactive Sync for Base Plate: Automatically recalculates B, N, tp, Bp, Np on column change
  // =========================================================================
  useEffect(() => {
    if (!isAutoSelectEnabled) return;
    if (connectionCategory === 'base_plate' || connectionType === 'column-base') {
      const curCol = colCategory === 'standard'
        ? columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0]
        : { 
            h: Number(colBuiltUp.h) || 260, 
            depth: Number(colBuiltUp.h) || 260, 
            b: Number(colBuiltUp.b) || 260, 
            flangeWidth: Number(colBuiltUp.b) || 260, 
            tw: Number(colBuiltUp.tw) || 10, 
            tf: Number(colBuiltUp.tf) || 12, 
            name: colBuiltUp.name || 'Built-up' 
          };

      if (curCol) {
        const rec = getRecommendedBasePlate(curCol);
        setBasePlateB(rec.B);
        setBasePlateN(rec.N);
        setBasePlateTp(rec.tp);
        setBasePlatePedestalB(rec.Bp);
        setBasePlatePedestalN(rec.Np);
        setAnchorBoltDiameter(rec.anchorDiameter);
        useProjectConnectionsStore.getState().updateConnectionInputs({
          basePlateB: rec.B,
          basePlateN: rec.N,
          basePlateTp: rec.tp,
          basePlatePedestalB: rec.Bp,
          basePlatePedestalN: rec.Np,
          anchorBoltDiameter: rec.anchorDiameter,
        });
      }
    }
  }, [
    columnProfileId, 
    colBuiltUp.h, 
    colBuiltUp.b, 
    colCategory, 
    connectionCategory, 
    connectionType, 
    isAutoSelectEnabled
  ]);

  // =========================================================================
  // 2. Reactive Sync for Bracing Gusset: Automatically recalculates Lgb, Lgc, tg on brace or theta change
  // =========================================================================
  useEffect(() => {
    if (!isAutoSelectEnabled) return;
    if (connectionCategory === 'bracing_gusset') {
      const recGusset = getRecommendedGussetPlate({
        profileName: braceProfileName,
        sectionType: braceSectionType,
        height: braceHeight,
        width: braceWidth,
        thickness: braceThickness
      }, braceAngle);

      setGussetBeamLength(recGusset.Lgb);
      setGussetColumnLength(recGusset.Lgc);
      setGussetThickness(recGusset.tg);
      useProjectConnectionsStore.getState().updateConnectionInputs({
        gussetBeamLength: recGusset.Lgb,
        gussetColumnLength: recGusset.Lgc,
        gussetThickness: recGusset.tg,
        gussetFreeEdgeLength: recGusset.Lfg
      });
    }
  }, [
    braceProfileName, 
    braceSectionType, 
    braceAngle, 
    braceHeight, 
    braceWidth, 
    braceThickness,
    connectionCategory, 
    isAutoSelectEnabled
  ]);

  // =========================================================================
  // 3. Reactive Sync for Beam-to-Column: Considers beam height and column flange width
  // =========================================================================
  useEffect(() => {
    if (!isAutoSelectEnabled) return;
    if (connectionCategory !== 'base_plate' && connectionCategory !== 'bracing_gusset') {
      const curBeam = beamCategory === 'standard' 
        ? beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0] 
        : { 
            h: Number(beamBuiltUp.h) || 200, 
            depth: Number(beamBuiltUp.h) || 200, 
            b: Number(beamBuiltUp.b) || 100, 
            tw: Number(beamBuiltUp.tw) || 6, 
            tf: Number(beamBuiltUp.tf) || 8.5, 
            r: 12, 
            name: beamBuiltUp.name || 'Built-up' 
          };

      const curCol = colCategory === 'standard'
        ? columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0]
        : { 
            h: Number(colBuiltUp.h) || 260, 
            depth: Number(colBuiltUp.h) || 260, 
            b: Number(colBuiltUp.b) || 260, 
            flangeWidth: Number(colBuiltUp.b) || 260, 
            tw: Number(colBuiltUp.tw) || 10, 
            tf: Number(colBuiltUp.tf) || 12 
          };
      
      if (curBeam) {
        // Trigger synchronized store auto-configuration
        autoConfigureConnectingElement();
      }
    }
  }, [
    beamProfileId, 
    beamBuiltUp.h, 
    beamBuiltUp.tw, 
    beamBuiltUp.tf, 
    columnProfileId,
    colBuiltUp.h,
    colBuiltUp.b,
    shearForce,
    axialForce,
    momentForce,
    fasteningMethod,
    boltGrade,
    boltStandard,
    selectedMaterial?.fy,
    isAutoSelectEnabled, 
    isAngleFamily, 
    connectionFamily, 
    connectionCategory,
    boltDiameter
  ]);

  const inputClass = "w-full text-xs font-semibold industrial-inset text-[#333333] dark:text-slate-100 rounded-lg py-2.5 px-3 transition-all outline-none";
  const labelClass = "block text-[11px] font-bold tracking-wider text-[#444444] dark:text-slate-300 mb-1.5";

  return (
    <div className="w-full industrial-plate rounded-2xl overflow-hidden flex flex-col border border-[#b8bdc7] dark:border-slate-800">
      {/* Studio Header & Stepper Tabs - Industrial Neumorphism */}
      <div className="bg-gradient-to-r from-[#282d36] via-[#1f232b] to-[#171a20] text-white p-3.5 sm:p-5 md:p-6 border-b-2 border-[#d6b659] shadow-md">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-[#d6b659] tracking-wider font-bold">
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span className="truncate">{t('engineeringStudio', lang)}</span>
            </div>
            <h2 className="text-base sm:text-lg md:text-xl font-extrabold mt-1 text-white tracking-tight flex items-center gap-2 studio-header-title">
              <span className="truncate">{t('connectionParameters', lang)}</span>
              <span className="text-[10px] font-mono text-[#F4E2A6] bg-[#d6b659]/20 border border-[#d6b659]/40 px-2 py-0.5 rounded shrink-0">
                AISC & EN
              </span>
            </h2>
          </div>

          {/* Quick Step Indicators - Tactile Beveled Stepper */}
          <div className="w-full xl:w-auto shrink-0 max-w-full overflow-x-auto no-scrollbar py-0.5">
            <WizardStepper activeStep={activeStep} setActiveStep={setActiveStep} lang={lang} />
          </div>
        </div>
      </div>

      {/* Step Content Area */}
      <div className="p-5 md:p-8 bg-slate-50/50 dark:bg-slate-950/40 min-h-[380px] space-y-4">
        {/* Live Auto Selection Status Notification */}
        <AutoSelectionStatusBanner
          isConfiguring={isAutoSelecting}
          selectedSummary={autoSelectSummary}
          lang={lang}
          className="max-w-6xl mx-auto shadow-sm"
        />
        {/* STEP 1: Code, Method & Connection Type */}
        {activeStep === 1 && (
          <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-200">
            <Step1ConnectionType
              lang={lang}
              connectionType={connectionType}
              setConnectionType={setConnectionType}
              connectionCategory={connectionCategory}
              setConnectionCategory={setConnectionCategory}
              connectionFamily={connectionFamily}
              setConnectionFamily={setConnectionFamily}
              momentConnectionType={momentConnectionType}
              setMomentConnectionType={setMomentConnectionType}
              basePlateLoadingType={basePlateLoadingType}
              setBasePlateLoadingType={setBasePlateLoadingType}
              bracingArrangement={bracingArrangement}
              setBracingArrangement={setBracingArrangement}
              braceFasteningMethod={braceFasteningMethod}
              setBraceFasteningMethod={setBraceFasteningMethod}
              fasteningMethod={fasteningMethod}
              setFasteningMethod={setFasteningMethod}
              momentForce={momentForce}
              setMomentForce={setMomentForce}
              spliceType={spliceType}
              setSpliceType={setSpliceType}
              spliceDetailingType={spliceDetailingType}
              setSpliceDetailingType={setSpliceDetailingType}
              designCode={designCode}
              setDesignCode={setDesignCode}
              designMethod={designMethod}
              setDesignMethod={setDesignMethod}
              onDesignCodeChange={(newCode) => {
                setDesignCode(newCode as any);
                const def = getDesignCodeDefinition(newCode);
                if (def) {
                  if (!def.supportedProfiles.includes(colType as any)) {
                    setColType(def.defaultProfileType);
                    const firstCol = columnProfiles.find(p => p.type === def.defaultProfileType);
                    if (firstCol) setColumnProfileId(firstCol.id);
                  }
                  if (!def.supportedProfiles.includes(beamType as any)) {
                    setBeamType(def.defaultProfileType);
                    const firstBeam = beamProfiles.find(p => p.type === def.defaultProfileType);
                    if (firstBeam) setBeamProfileId(firstBeam.id);
                  }
                  if (def.defaultMaterialId) {
                    setMaterialId(def.defaultMaterialId);
                  }
                }
              }}
              inputClass={inputClass}
              labelClass={labelClass}
            />
          </div>
        )}

        {/* STEP 2: Members & Geometry */}
        {activeStep === 2 && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
            {/* Regional Steel Market Context Banner */}
            {(() => {
              const codeDef = getDesignCodeDefinition(designCode);
              return (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/30 text-xs shadow-2xs">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl shrink-0">{codeDef.flag}</span>
                    <div>
                      <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                        <span>{t('activeMarket', lang)}: {lang === 'fa' ? codeDef.countryFa : codeDef.countryEn}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300">
                          {codeDef.codeTitle}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {t('recommendedProfiles', lang)}: <span className="font-semibold text-slate-800 dark:text-slate-200">{codeDef.supportedProfiles.join(' • ')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white/70 dark:bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                      AISC 360 / SI Conversion
                    </div>
                    <SectionHelpButton sectionKey="step2_profiles" lang={lang} variant="pill" />
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 gap-6">
              {/* Card 1: Column / Primary Girder / Lower Member Profile */}
              {connectionCategory === 'bracing_gusset' && bracingJointLocation === 'beam_midspan_chevron' ? (
                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-5 rounded-xl border border-emerald-300 dark:border-emerald-800 shadow-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-600 text-white shadow-sm">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                        {lang === 'fa' ? 'اتصال مهاربندی وسط دهانه تیر (شورون ۸ و ۷ - Chevron Apex - AISC DG-29)' : 'Beam Mid-Span Chevron Connection (AISC DG-29)'}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {lang === 'fa' 
                          ? 'ستون از این گره حذف گردیده و لچکی ذوزنقه‌ای مستقیماً به بال شاه‌تیر زیرین/بالایی متصل می‌شود.' 
                          : 'Column member is omitted for mid-span chevron apex; trapezoidal gusset is welded directly to beam flange.'}
                      </p>
                    </div>
                  </div>
                  <span className="text-2xs font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 border border-emerald-300 dark:border-emerald-700">
                    NO COLUMN
                  </span>
                </div>
              ) : connectionCategory === 'bracing_gusset' && bracingJointLocation === 'x_cross_center' ? (
                <div className="bg-blue-50/50 dark:bg-blue-950/20 p-5 rounded-xl border border-blue-300 dark:border-blue-800 shadow-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-600 text-white shadow-sm">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-blue-900 dark:text-blue-200">
                        {lang === 'fa' ? 'گره تقاطع مرکزی مهاربند ضربدری (X-Bracing Center Node)' : 'X-Bracing Center Node Connection'}
                      </h4>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        {lang === 'fa' 
                          ? 'تیر و ستون در این نقطه حذف گردیده و دو مهاربند متقاطع بر روی ورق اتصال مرکزی مونتاژ می‌شوند.' 
                          : 'Framing beam & column omitted; intersecting diagonal braces connect via central cross gusset plate.'}
                      </p>
                    </div>
                  </div>
                  <span className="text-2xs font-mono font-bold px-2.5 py-1 rounded-md bg-blue-200 dark:bg-blue-900 text-blue-900 dark:text-blue-100 border border-blue-300 dark:border-blue-700">
                    MEMBER-TO-MEMBER
                  </span>
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                      <Building2 className="w-4 h-4 text-amber-600" />
                      <span>
                        {connectionType === 'beam-beam'
                          ? (lang === 'fa' ? 'شاه‌تیر باربر اصلی (Primary Girder)' : 'Primary Girder Section')
                          : connectionCategory === 'member_splice'
                          ? (spliceType === 'column_splice'
                              ? (lang === 'fa' ? 'ستون پایینی (Lower Column Section)' : 'Lower Column Section')
                              : (lang === 'fa' ? 'مقطع تیر پیوسته وصله‌شونده (Spliced Beam Section)' : 'Spliced Beam Section'))
                          : t('columnSection', lang)}
                      </span>
                    </div>
                  {/* Category toggle: Standard vs Built-up */}
                  <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => setColCategory('standard')}
                      className={`px-3 py-1 rounded-md font-bold transition-all ${
                        colCategory === 'standard'
                          ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {t('standardStahl', lang)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setColCategory('built-up')}
                      className={`px-3 py-1 rounded-md font-bold transition-all ${
                        colCategory === 'built-up'
                          ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                      }`}
                    >
                      {t('customBuiltUpBox', lang)}
                    </button>
                  </div>
                </div>

                {colCategory === 'standard' ? (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <select
                        value={colType}
                        onChange={(e) => {
                          setColType(e.target.value);
                          const first = columnProfiles.find(p => p.type === e.target.value);
                          if (first) setColumnProfileId(first.id);
                        }}
                        className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                      >
                        {(() => {
                          const codeDef = getDesignCodeDefinition(designCode);
                          const recommended = getRecommendedProfileTypes(designCode);
                          const allColTypes = Array.from(new Set(columnProfiles.map(p => p.type)));
                          const sortedColTypes = [
                            ...allColTypes.filter(t => recommended.includes(t)),
                            ...allColTypes.filter(t => !recommended.includes(t))
                          ];
                          return sortedColTypes.map(type => {
                            const isRec = codeDef.supportedProfiles.includes(type as any);
                            return (
                              <option key={type} value={type}>
                                {isRec ? '★ ' : ''}{type} {isRec ? `(${t('recommendedTag', lang)})` : ''}
                              </option>
                            );
                          });
                        })()}
                      </select>
                      <select
                        value={columnProfileId}
                        onChange={(e) => setColumnProfileId(e.target.value)}
                        className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                      >
                        {columnProfiles.filter(p => p.type === colType).map(p => (
                          <option key={p.id} value={p.id}>
                            {p.name} (H={p.h}, B={p.b}, tw={p.tw}{p.weight ? `, ${p.weight} kg/m` : ''})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <CustomProfileEditor
                    target="column"
                    value={colBuiltUp}
                    onChange={setColBuiltUp}
                    lang={lang}
                  />
                )}

                {/* Composite Section Detailing (2IPE / 3IPE) */}
                {(() => {
                  const activeCol = colCategory === 'standard' 
                    ? (columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0])
                    : { id: 'col-built-up', name: colBuiltUp.name || 'BOX', type: (colBuiltUp.shape || 'Box') as any, h: colBuiltUp.h, b: colBuiltUp.b, tw: colBuiltUp.tw, tf: colBuiltUp.tf };
                  const isCol2IPE = (activeCol.type || '').toUpperCase() === '2IPE' || activeCol.name.toUpperCase().startsWith('2IPE');
                  const isCol3IPE = (activeCol.type || '').toUpperCase() === '3IPE' || activeCol.name.toUpperCase().startsWith('3IPE');
                  
                  if (!isCol2IPE && !isCol3IPE) return null;

                  return (
                    <div className="mt-4 p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-4">
                      <div className="flex items-center justify-between border-b border-indigo-200/60 dark:border-indigo-800/60 pb-2.5">
                        <div className="flex items-center gap-2 text-indigo-900 dark:text-indigo-200 font-extrabold text-xs">
                          <Sliders className="w-4 h-4 text-indigo-600" />
                          <span>
                            {lang === 'fa' 
                              ? `تنظیمات هندسی و کارگاهی مقطع مرکب (${activeCol.name})` 
                              : `Composite Built-up Detailing (${activeCol.name})`}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-600/10 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 font-bold">
                          {isCol2IPE ? 'DOUBLE IPE' : 'TRIPLE IPE'}
                        </span>
                      </div>

                      {/* 2IPE Arrangement: Touching vs With Gap */}
                      {isCol2IPE && (
                        <div className="space-y-3">
                          <label className={labelClass}>
                            {lang === 'fa' ? 'وضعیت قرارگیری دو تیرآهن 2IPE:' : '2IPE Profile Arrangement:'}
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setColCompositeConfig({ arrangement: 'touching' })}
                              className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition ${
                                (colCompositeConfig.arrangement || 'touching') === 'touching'
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              <span>{lang === 'fa' ? 'به هم چسبیده (Touching)' : 'Touching'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setColCompositeConfig({ arrangement: 'spaced' })}
                              className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-2 transition ${
                                colCompositeConfig.arrangement === 'spaced'
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>{lang === 'fa' ? 'با فاصله آزاد (With Gap)' : 'With Gap'}</span>
                            </button>
                          </div>

                          {colCompositeConfig.arrangement === 'spaced' && (
                            <div className="p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-100 dark:border-indigo-900/60 space-y-2">
                              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                                <span>{lang === 'fa' ? 'فاصله آزاد بین دو مقطع (gap):' : 'Free Clear Gap between Flanges:'}</span>
                                <span className="font-mono text-indigo-600 dark:text-indigo-400 font-extrabold">
                                  {colCompositeConfig.gap ?? 100} mm
                                </span>
                              </div>
                              <input
                                type="range"
                                min={50}
                                max={300}
                                step={5}
                                value={colCompositeConfig.gap ?? 100}
                                onChange={(e) => setColCompositeConfig({ gap: Number(e.target.value) })}
                                className="w-full accent-indigo-600 cursor-pointer"
                              />
                              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                                <span>50 mm</span>
                                <div className="flex gap-1.5">
                                  {[50, 80, 100, 120, 150, 200].map(preset => (
                                    <button
                                      key={preset}
                                      type="button"
                                      onClick={() => setColCompositeConfig({ gap: preset })}
                                      className={`px-1.5 py-0.5 rounded border text-[9px] ${
                                        (colCompositeConfig.gap ?? 100) === preset
                                          ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                                          : 'bg-slate-100 dark:bg-slate-700 hover:bg-slate-200'
                                      }`}
                                    >
                                      {preset}
                                    </button>
                                  ))}
                                </div>
                                <span>300 mm</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Cover Plates Toggle & Inputs */}
                      <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/50 space-y-3">
                        <label 
                          className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200"
                          onClick={() => setColCompositeConfig({ hasCoverPlates: !colCompositeConfig.hasCoverPlates })}
                        >
                          {colCompositeConfig.hasCoverPlates ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400" />
                          )}
                          <span>
                            {lang === 'fa' 
                              ? 'دارای ورق تقویتی سراسری بال (Cover Plates)' 
                              : 'Reinforced with Flange Cover Plates'}
                          </span>
                        </label>

                        {colCompositeConfig.hasCoverPlates && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white dark:bg-slate-800 rounded-lg border border-indigo-100 dark:border-indigo-900/60">
                            <FormInput
                              label={lang === 'fa' ? 'عرض ورق تقویتی (b_cp)' : 'Cover Plate Width (b_cp)'}
                              unit="mm"
                              min={100}
                              max={1000}
                              value={colCompositeConfig.coverPlateWidth ?? (isCol3IPE ? activeCol.b + 30 : activeCol.b + 20)}
                              onChange={(val) => setColCompositeConfig({ coverPlateWidth: val })}
                              lang={lang}
                            />
                            <FormInput
                              label={lang === 'fa' ? 'ضخامت ورق تقویتی (t_cp)' : 'Cover Plate Thickness (t_cp)'}
                              unit="mm"
                              min={6}
                              max={50}
                              value={colCompositeConfig.coverPlateThickness ?? 12}
                              onChange={(val) => setColCompositeConfig({ coverPlateThickness: val })}
                              lang={lang}
                            />
                          </div>
                        )}
                      </div>

                      {/* Live Vector CAD Cross-Section Preview Inset */}
                      <div className="pt-2 border-t border-indigo-200/50 dark:border-indigo-800/50">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5 text-indigo-500" />
                            {lang === 'fa' ? 'پیش‌نمایش پارامتریک وکتور دوبعدی:' : 'Parametric 2D Vector CAD Preview:'}
                          </span>
                          <span className="text-[10px] font-mono text-indigo-700 dark:text-indigo-400 font-bold">
                            {colCompositeConfig.hasCoverPlates ? '+ Cover Plates' : ''} {colCompositeConfig.arrangement === 'spaced' ? `(gap=${colCompositeConfig.gap ?? 100}mm)` : ''}
                          </span>
                        </div>
                        <div className="h-44 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center p-2 relative">
                          <svg width="100%" height="100%" viewBox="-250 -180 500 360" preserveAspectRatio="xMidYMid meet">
                            <CompositeSectionRenderer
                              profile={{ ...activeCol, compositeConfig: colCompositeConfig }}
                              config={colCompositeConfig}
                              cx={0}
                              cy={0}
                              scale={0.7}
                              color="#38bdf8"
                              stroke="#0284c7"
                              plateColor="#6366f1"
                              plateStroke="#4f46e5"
                              showCenterlines={true}
                              showDimensions={true}
                              showWelds={true}
                            />
                          </svg>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className={labelClass}>{t('material', lang)}</label>
                  <select
                    value={materialId}
                    onChange={(e) => setMaterialId(e.target.value)}
                    className={inputClass}
                  >
                    {(() => {
                      const regionalMats = getMaterialsForDesignCode(designCode);
                      const combined = Array.from(new Map([...regionalMats, ...materials].map(m => [m.id, m])).values());
                      return combined.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.name} {m.standard ? `[${m.standard}]` : ''} (Fy = {m.fy} MPa, Fu = {m.fu} MPa)
                        </option>
                      ));
                    })()}
                  </select>
                </div>
              </div>
            )}

              {/* Base Plate & Concrete Support OR Beam / Upper Column Profile Card */}
              {connectionCategory === 'base_plate' || (connectionCategory === 'bracing_gusset' && bracingJointLocation === 'base_plate_corner') ? (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 text-slate-800 dark:text-slate-200 font-bold text-sm">
                    <Box className="w-4 h-4 text-amber-600" />
                    <span>
                      {connectionCategory === 'bracing_gusset' 
                        ? (lang === 'fa' ? 'صفحه ستون و فونداسیون متصل به گاست‌پلیت (Base Plate & Foundation)' : 'Column Base Plate & Foundation Interface') 
                        : t('concreteSupportAndPlate', lang)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>{t('concreteStrengthFc', lang)}</label>
                      <select
                        value={basePlateConcreteFc}
                        onChange={(e) => setBasePlateConcreteFc(Number(e.target.value))}
                        className={inputClass}
                      >
                        <option value={20}>C20 (f'c = 20 MPa)</option>
                        <option value={25}>C25 (f'c = 25 MPa)</option>
                        <option value={30}>C30 (f'c = 30 MPa)</option>
                        <option value={35}>C35 (f'c = 35 MPa)</option>
                        <option value={40}>C40 (f'c = 40 MPa)</option>
                        <option value={50}>C50 (f'c = 50 MPa)</option>
                      </select>
                    </div>
                    <FormInput
                      label={lang === 'fa' ? 'عرض پدستال Bp' : 'Pedestal Width Bp'}
                      unit="mm"
                      min={150}
                      max={4000}
                      value={basePlatePedestalB}
                      onChange={(val) => setBasePlatePedestalB(val)}
                      lang={lang}
                    />
                    <FormInput
                      label={lang === 'fa' ? 'طول پدستال Np' : 'Pedestal Length Np'}
                      unit="mm"
                      min={150}
                      max={4000}
                      value={basePlatePedestalN}
                      onChange={(val) => setBasePlatePedestalN(val)}
                      lang={lang}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <FormInput
                      label={t('basePlateB', lang)}
                      unit="mm"
                      min={100}
                      max={3000}
                      value={basePlateB}
                      onChange={(val) => setBasePlateB(val)}
                      lang={lang}
                    />
                    <FormInput
                      label={t('basePlateN', lang)}
                      unit="mm"
                      min={100}
                      max={3000}
                      value={basePlateN}
                      onChange={(val) => setBasePlateN(val)}
                      lang={lang}
                    />
                    <FormInput
                      label={t('basePlateTp', lang)}
                      unit="mm"
                      min={GEOMETRY_CONSTRAINTS.plateThickness.min}
                      max={GEOMETRY_CONSTRAINTS.plateThickness.max}
                      value={basePlateTp}
                      onChange={(val) => setBasePlateTp(val)}
                      lang={lang}
                    />
                    <FormInput
                      label={t('groutThickness', lang)}
                      unit="mm"
                      min={10}
                      max={100}
                      value={basePlateGroutThickness}
                      onChange={(val) => setBasePlateGroutThickness(val)}
                      lang={lang}
                    />
                  </div>
                </div>
              ) : connectionCategory === 'member_splice' && spliceType === 'column_splice' ? (
                /* Column Splice: Upper Column Card + Filler Plate Calculation */
                <div className="space-y-6">
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                        <Building2 className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'ستون بالایی (Upper Column Section)' : 'Upper Column Section'}</span>
                      </div>
                      {/* Category toggle: Standard vs Built-up */}
                      <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
                        <button
                          type="button"
                          onClick={() => setUpperColCategory('standard')}
                          className={`px-3 py-1 rounded-md font-bold transition-all ${
                            upperColCategory === 'standard'
                              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                          }`}
                        >
                          {t('standardStahl', lang)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setUpperColCategory('built-up')}
                          className={`px-3 py-1 rounded-md font-bold transition-all ${
                            upperColCategory === 'built-up'
                              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                          }`}
                        >
                          {t('customBuiltUpBox', lang)}
                        </button>
                      </div>
                    </div>

                    {upperColCategory === 'standard' ? (
                      <div className="space-y-4">
                        <div className="flex gap-2">
                          <select
                            value={upperColType}
                            onChange={(e) => {
                              setUpperColType(e.target.value);
                              const first = columnProfiles.find(p => p.type === e.target.value);
                              if (first) setUpperColumnProfileId(first.id);
                            }}
                            className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                          >
                            {(() => {
                              const codeDef = getDesignCodeDefinition(designCode);
                              const recommended = getRecommendedProfileTypes(designCode);
                              const allColTypes = Array.from(new Set(columnProfiles.map(p => p.type)));
                              const sortedColTypes = [
                                ...allColTypes.filter(t => recommended.includes(t)),
                                ...allColTypes.filter(t => !recommended.includes(t))
                              ];
                              return sortedColTypes.map(type => {
                                const isRec = codeDef.supportedProfiles.includes(type as any);
                                return (
                                  <option key={type} value={type}>
                                    {isRec ? '★ ' : ''}{type} {isRec ? `(${t('recommendedTag', lang)})` : ''}
                                  </option>
                                );
                              });
                            })()}
                          </select>
                          <select
                            value={upperColumnProfileId}
                            onChange={(e) => setUpperColumnProfileId(e.target.value)}
                            className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                          >
                            {columnProfiles.filter(p => p.type === upperColType).map(p => (
                              <option key={p.id} value={p.id}>
                                {p.name} (H={p.h}, B={p.b}, tw={p.tw}{p.weight ? `, ${p.weight} kg/m` : ''})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : (
                      <CustomProfileEditor
                        target="column"
                        value={upperColBuiltUp}
                        onChange={setUpperColBuiltUp}
                        lang={lang}
                      />
                    )}
                  </div>

                  {/* Filler Plate / Shim Analysis Banner (AISC 360 Section J5) */}
                  <div className={`p-4 rounded-xl border ${
                    deltaDepth > 0 
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-950 dark:text-amber-200' 
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-xs flex items-center gap-1.5">
                        <Ruler className="w-4 h-4" />
                        {lang === 'fa' ? 'محاسبه خودکار ورق‌های پرکننده (Filler / Shim Plates - AISC 360 Section J5)' : 'Automatic Filler Plate Analysis (AISC 360 Section J5)'}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/60 dark:bg-slate-800 border">
                        {deltaDepth > 0 ? (lang === 'fa' ? 'پرکننده الزامی' : 'Filler Required') : (lang === 'fa' ? 'هم‌ارتفاع' : 'Flush Depth')}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">{lang === 'fa' ? 'ارتفاع ستون پایینی:' : 'Lower Column Depth:'}</span>
                        <span className="font-mono font-bold">{lowerDepth} mm</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">{lang === 'fa' ? 'ارتفاع ستون بالایی:' : 'Upper Column Depth:'}</span>
                        <span className="font-mono font-bold">{upperDepth} mm</span>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block text-[10px]">{lang === 'fa' ? 'ضخامت ورق پرکننده (هر سمت):' : 'Filler Plate Thickness (each):'}</span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {deltaDepth > 0 ? `${fillerThickness.toFixed(1)} mm` : '0 mm'}
                        </span>
                      </div>
                    </div>
                    <div className="text-[11px] mt-2.5 pt-2 border-t border-slate-200/50 dark:border-slate-700/50">
                      {deltaDepth > 0 ? (
                        lang === 'fa'
                          ? `اختلاف عمق ${deltaDepth} میلی‌متر است. طبق بند J5 آیین‌نامه، ورق‌های پرکننده با ضخامت ${fillerThickness.toFixed(1)} میلی‌متر در هر سمت بال ستون تعبیه شده و در محاسبات مقاومت برشی پیچ‌ها لحاظ می‌گردد.`
                          : `Depth offset is ${deltaDepth} mm. Per AISC 360 Section J5, ${fillerThickness.toFixed(1)} mm filler plates are positioned on each flange with required bolt shear adjustments.`
                      ) : (
                        lang === 'fa'
                          ? 'مقاطع ستون بالا و پایین دارای ارتفاع یکسان بوده و نیازی به ورق پرکننده (Filler Plate) نمی‌باشد.'
                          : 'Upper and lower column depths are identical; no filler plates required.'
                      )}
                    </div>
                  </div>
                </div>
              ) : (connectionCategory === 'bracing_gusset' && (bracingJointLocation === 'base_plate_corner' || bracingJointLocation === 'x_cross_center')) ? null : (
                /* Beam Profile Card (Secondary Beam for beam-to-beam, Beam for beam-to-column) */
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <span>
                        {connectionType === 'beam-beam'
                          ? (lang === 'fa' ? 'تیر فرعی متصل‌شونده (Secondary Beam)' : 'Secondary Beam Section')
                          : connectionCategory === 'bracing_gusset' && bracingJointLocation === 'beam_midspan_chevron'
                          ? (lang === 'fa' ? 'شاه‌تیر باربر شورون (Chevron Framing Girder)' : 'Chevron Framing Girder')
                          : connectionCategory === 'bracing_gusset' && bracingJointLocation === 'ebf_link'
                          ? (lang === 'fa' ? 'تیر پیوند و دهانه مهاربند واگرا (EBF Link Beam)' : 'EBF Link Beam')
                          : t('beamSection', lang)}
                      </span>
                    </div>
                    {/* Category toggle: Standard vs Built-up */}
                    <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setBeamCategory('standard')}
                        className={`px-3 py-1 rounded-md font-bold transition-all ${
                          beamCategory === 'standard'
                            ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                      >
                        {t('standardStahl', lang)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBeamCategory('built-up')}
                        className={`px-3 py-1 rounded-md font-bold transition-all ${
                          beamCategory === 'built-up'
                            ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                        }`}
                      >
                        {t('customPlateGirder', lang)}
                      </button>
                    </div>
                  </div>

                  {beamCategory === 'standard' ? (
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <select
                          value={beamType}
                          onChange={(e) => {
                            setBeamType(e.target.value);
                            const first = beamProfiles.find(p => p.type === e.target.value);
                            if (first) setBeamProfileId(first.id);
                          }}
                          className="w-1/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                        >
                          {(() => {
                            const codeDef = getDesignCodeDefinition(designCode);
                            const recommended = getRecommendedProfileTypes(designCode);
                            const allBeamTypes = Array.from(new Set(beamProfiles.map(p => p.type)));
                            const sortedBeamTypes = [
                              ...allBeamTypes.filter(t => recommended.includes(t)),
                              ...allBeamTypes.filter(t => !recommended.includes(t))
                            ];
                            return sortedBeamTypes.map(type => {
                              const isRec = codeDef.supportedProfiles.includes(type as any);
                              return (
                                <option key={type} value={type}>
                                  {isRec ? '★ ' : ''}{type} {isRec ? `(${t('recommendedTag', lang)})` : ''}
                                </option>
                              );
                            });
                          })()}
                        </select>
                        <select
                          value={beamProfileId}
                          onChange={(e) => setBeamProfileId(e.target.value)}
                          className="w-2/3 text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-lg p-2"
                        >
                          {beamProfiles.filter(p => p.type === beamType).map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name} (H={p.h}, B={p.b}, tw={p.tw}{p.weight ? `, ${p.weight} kg/m` : ''})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <CustomProfileEditor
                      target="beam"
                      value={beamBuiltUp}
                      onChange={setBeamBuiltUp}
                      lang={lang}
                    />
                  )}

                  {/* Cope Cut Section for Beam-to-Beam or Shear Connections */}
                  {(connectionType === 'beam-beam' || connectionCategory === 'shear') && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className={labelClass}>
                          {lang === 'fa' ? 'برش بال تیر فرعی (Beam Flange Cope)' : t('beamCope', lang)}
                        </label>
                        {connectionType === 'beam-beam' && (
                          <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono">
                            {lang === 'fa' ? 'هم‌ترازسازی با بال شاه‌تیر' : 'Clear Girder Flange'}
                          </span>
                        )}
                      </div>
                      <select
                        value={beamCopeType}
                        onChange={(e) => setBeamCopeType(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="none">{t('none', lang)}</option>
                        <option value="top">{t('topFlangeOnly', lang)}</option>
                        <option value="bottom">{t('bottomFlangeOnly', lang)}</option>
                        <option value="both">{t('bothFlanges', lang)}</option>
                      </select>

                      {beamCopeType !== 'none' && (
                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className={labelClass}>
                              {lang === 'fa' ? 'طول برش بال c (mm)' : 'Cope Length c (mm)'}
                            </label>
                            <input
                              type="number"
                              min={10}
                              max={300}
                              value={copeDetails?.length || 50}
                              onChange={(e) => setCopeDetails({ ...copeDetails, length: Number(e.target.value) })}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>
                              {lang === 'fa' ? 'عمق برش بال dc (mm)' : 'Cope Depth dc (mm)'}
                            </label>
                            <input
                              type="number"
                              min={5}
                              max={200}
                              value={copeDetails?.depth || 30}
                              onChange={(e) => setCopeDetails({ ...copeDetails, depth: Number(e.target.value) })}
                              className={inputClass}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Bracing Member & Gusset Plate Geometry Card */}
              {connectionCategory === 'bracing_gusset' && (
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 text-slate-800 dark:text-slate-200 font-bold text-sm">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>{lang === 'fa' ? 'عضو مهاربند و هندسه ورق لچکی (Brace & Gusset Geometry)' : 'Brace Member & Gusset Geometry'}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'نوع مقطع بادبند' : 'Brace Section Type'}</label>
                      <select
                        value={braceSectionType}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setBraceSectionType(val);
                          if (val === '2UNP') {
                            setBraceProfileName('2UNP 160');
                            setBraceWidth(130);
                            setBraceHeight(160);
                            setBraceThickness(8.5);
                          } else if (val === 'HSS') {
                            setBraceProfileName('BOX 140x140x8');
                            setBraceWidth(140);
                            setBraceHeight(140);
                            setBraceThickness(8);
                          } else if (val === '2L') {
                            setBraceProfileName('2L 100x100x10');
                            setBraceWidth(210);
                            setBraceHeight(100);
                            setBraceThickness(10);
                          } else {
                            setBraceProfileName('IPE 180');
                            setBraceWidth(91);
                            setBraceHeight(180);
                            setBraceThickness(5.3);
                          }
                        }}
                        className={inputClass}
                      >
                        <option value="2UNP">{lang === 'fa' ? 'ناودانی دوبل (2UNP)' : 'Double Channel (2UNP)'}</option>
                        <option value="HSS">{lang === 'fa' ? 'قوطی / باکس (HSS / Box)' : 'HSS / Box Tube'}</option>
                        <option value="2L">{lang === 'fa' ? 'نبشی دوبل (2L)' : 'Double Angle (2L)'}</option>
                        <option value="IPE">{lang === 'fa' ? 'تیرآهن بال‌موازی (IPE)' : 'I-Shape (IPE)'}</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'نام مقطع بادبند' : 'Brace Profile Name'}</label>
                      <select
                        value={braceProfileName}
                        onChange={(e) => {
                          const name = e.target.value;
                          setBraceProfileName(name);
                          if (name === '2UNP 140') { setBraceWidth(120); setBraceHeight(140); setBraceThickness(7); }
                          else if (name === '2UNP 160') { setBraceWidth(130); setBraceHeight(160); setBraceThickness(8.5); }
                          else if (name === '2UNP 180') { setBraceWidth(140); setBraceHeight(180); setBraceThickness(9); }
                          else if (name === '2UNP 200') { setBraceWidth(150); setBraceHeight(200); setBraceThickness(10); }
                          else if (name === '2UNP 220') { setBraceWidth(160); setBraceHeight(220); setBraceThickness(11); }
                          else if (name === 'BOX 120x120x6') { setBraceWidth(120); setBraceHeight(120); setBraceThickness(6); }
                          else if (name === 'BOX 140x140x8') { setBraceWidth(140); setBraceHeight(140); setBraceThickness(8); }
                          else if (name === 'BOX 160x160x10') { setBraceWidth(160); setBraceHeight(160); setBraceThickness(10); }
                          else if (name === 'BOX 180x180x12') { setBraceWidth(180); setBraceHeight(180); setBraceThickness(12); }
                          else if (name === '2L 90x90x9') { setBraceWidth(190); setBraceHeight(90); setBraceThickness(9); }
                          else if (name === '2L 100x100x10') { setBraceWidth(210); setBraceHeight(100); setBraceThickness(10); }
                          else if (name === '2L 120x120x12') { setBraceWidth(250); setBraceHeight(120); setBraceThickness(12); }
                          else if (name === 'IPE 160') { setBraceWidth(82); setBraceHeight(160); setBraceThickness(5); }
                          else if (name === 'IPE 180') { setBraceWidth(91); setBraceHeight(180); setBraceThickness(5.3); }
                          else if (name === 'IPE 200') { setBraceWidth(100); setBraceHeight(200); setBraceThickness(5.6); }
                        }}
                        className={inputClass}
                      >
                        {braceSectionType === '2UNP' && (
                          <>
                            <option value="2UNP 140">2UNP 140</option>
                            <option value="2UNP 160">2UNP 160</option>
                            <option value="2UNP 180">2UNP 180</option>
                            <option value="2UNP 200">2UNP 200</option>
                            <option value="2UNP 220">2UNP 220</option>
                          </>
                        )}
                        {braceSectionType === 'HSS' && (
                          <>
                            <option value="BOX 120x120x6">BOX 120x120x6</option>
                            <option value="BOX 140x140x8">BOX 140x140x8</option>
                            <option value="BOX 160x160x10">BOX 160x160x10</option>
                            <option value="BOX 180x180x12">BOX 180x180x12</option>
                          </>
                        )}
                        {braceSectionType === '2L' && (
                          <>
                            <option value="2L 90x90x9">2L 90x90x9</option>
                            <option value="2L 100x100x10">2L 100x100x10</option>
                            <option value="2L 120x120x12">2L 120x120x12</option>
                          </>
                        )}
                        {braceSectionType === 'IPE' && (
                          <>
                            <option value="IPE 160">IPE 160</option>
                            <option value="IPE 180">IPE 180</option>
                            <option value="IPE 200">IPE 200</option>
                          </>
                        )}
                      </select>
                    </div>

                    {bracingJointLocation === 'beam_midspan_chevron' ? (
                      <>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'تیپ آرایش شورون' : 'Chevron Type'}</label>
                          <select
                            value={chevronType || 'inverted_v'}
                            onChange={(e) => setChevronType(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="inverted_v">{lang === 'fa' ? 'شورون ۸ (Inverted-V / Chevron)' : 'Inverted-V (Chevron 8)'}</option>
                            <option value="v_brace">{lang === 'fa' ? 'شورون ۷ (V-Brace)' : 'V-Brace (Chevron 7)'}</option>
                          </select>
                        </div>

                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'زاویه بادبند چپ θ1 (درجه)' : 'Left Brace Angle θ1 (deg)'}</label>
                          <div className="relative">
                            <input
                              type="number"
                              min={20}
                              max={75}
                              step={0.5}
                              value={braceAngleLeft ?? braceAngle}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setBraceAngleLeft(val);
                                setBraceAngle(val);
                              }}
                              className={inputClass}
                            />
                            <span className="absolute end-3 top-2.5 text-xs font-bold text-slate-400">°</span>
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'زاویه بادبند راست θ2 (درجه)' : 'Right Brace Angle θ2 (deg)'}</label>
                          <div className="relative">
                            <input
                              type="number"
                              min={20}
                              max={75}
                              step={0.5}
                              value={braceAngleRight ?? braceAngle}
                              onChange={(e) => setBraceAngleRight(Number(e.target.value))}
                              className={inputClass}
                            />
                            <span className="absolute end-3 top-2.5 text-xs font-bold text-slate-400">°</span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={labelClass}>{lang === 'fa' ? 'زاویه شیب بادبند θ (درجه)' : 'Brace Angle θ (deg)'}</label>
                          <button
                            type="button"
                            onClick={() => setShowBayAngleHelper(prev => !prev)}
                            className={`flex items-center gap-1 px-2 py-0.5 text-2xs font-semibold rounded-md border transition-all ${
                              showBayAngleHelper
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-700 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                            }`}
                            title={lang === 'fa' ? 'محاسبه زاویه از روی طول دهانه و ارتفاع طبقه' : 'Calculate angle from bay width & story height'}
                          >
                            <Calculator className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                            <span>{lang === 'fa' ? 'محاسبه از دهانه (Geometry Helper)' : 'Geometry Helper'}</span>
                          </button>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            min={20}
                            max={75}
                            step={0.5}
                            value={braceAngle}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setBraceAngle(val);
                              setBraceAngleLeft(val);
                              setBraceAngleRight(val);
                            }}
                            className={inputClass}
                          />
                          <span className="absolute end-3 top-2.5 text-xs font-bold text-slate-400">°</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 1.1. Interactive Bay Geometry Helper Panel */}
                  {showBayAngleHelper && (
                    <div className="p-3.5 bg-amber-500/10 dark:bg-amber-950/20 border border-amber-400/40 dark:border-amber-700/50 rounded-xl space-y-3 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                          <Compass className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span>{lang === 'fa' ? 'محاسبه خودکار زاویه شیب بادبند از ابعاد دهانه' : 'Automatic Angle Calculation from Bay Dimensions'}</span>
                        </div>
                        <span className="text-2xs bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 px-2 py-0.5 rounded-full font-mono font-bold">
                          θ = {computedBayAngle.angleDeg}°
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-2xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {lang === 'fa' ? 'طول دهانه قاب L (متر)' : 'Bay Width L (m)'}
                          </label>
                          <input
                            type="number"
                            step={0.1}
                            min={1.0}
                            max={20.0}
                            value={bayWidthM}
                            onChange={(e) => {
                              const val = Math.max(0.5, Number(e.target.value));
                              setBayWidthM(val);
                              const res = calculateBraceAngleFromBay(val, storyHeightM, bayBracingType);
                              setBraceAngle(res.angleDeg);
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-2xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {lang === 'fa' ? 'ارتفاع طبقه H (متر)' : 'Story Height H (m)'}
                          </label>
                          <input
                            type="number"
                            step={0.1}
                            min={1.0}
                            max={10.0}
                            value={storyHeightM}
                            onChange={(e) => {
                              const val = Math.max(0.5, Number(e.target.value));
                              setStoryHeightM(val);
                              const res = calculateBraceAngleFromBay(bayWidthM, val, bayBracingType);
                              setBraceAngle(res.angleDeg);
                            }}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-2xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            {lang === 'fa' ? 'تیپ آرایش بادبند' : 'Bracing Arrangement'}
                          </label>
                          <select
                            value={bayBracingType}
                            onChange={(e) => {
                              const val = e.target.value as any;
                              setBayBracingType(val);
                              const res = calculateBraceAngleFromBay(bayWidthM, storyHeightM, val);
                              setBraceAngle(res.angleDeg);
                            }}
                            className={inputClass}
                          >
                            <option value="diagonal">{lang === 'fa' ? 'قطری ساده (Single Diagonal)' : 'Single Diagonal'}</option>
                            <option value="chevron_8">{lang === 'fa' ? 'شورون ۸ (Inverted-V)' : 'Chevron 8 (Inverted-V)'}</option>
                            <option value="chevron_7">{lang === 'fa' ? 'شورون ۷ (V-Brace)' : 'Chevron 7 (V-Brace)'}</option>
                            <option value="x_brace">{lang === 'fa' ? 'ضربدری X (X-Bracing)' : 'X-Bracing'}</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 text-2xs text-amber-900 dark:text-amber-200 border-t border-amber-300/40 dark:border-amber-700/40 flex-wrap gap-2">
                        <span className="font-mono bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded border border-amber-300/50 dark:border-amber-800">
                          {computedBayAngle.formula}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          {lang === 'fa' ? 'مقدار θ در اینپوت اصلی به صورت خودکار اعمال شد' : 'Synced automatically into θ input'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 2. Gusset Auto-Sizing Engine & Standard Dimensions */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <Ruler className="w-4 h-4 text-emerald-600" />
                        <span>{lang === 'fa' ? 'ابعاد و ضخامت ورق لچکی (Gusset Geometry)' : 'Gusset Plate Geometry & Thickness'}</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAutoFitGusset}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-all hover:scale-102 active:scale-95"
                        title={lang === 'fa' ? 'محاسبه خودکار و استاندارد ضخامت tg، طول‌های Lgb و Lgc و یال آزاد Lfg بر مبنای AISC DG-29 (روش UFM)' : 'Auto-Fit standard gusset plate dimensions using AISC DG-29 (UFM)'}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                        <span>{lang === 'fa' ? 'ابعاد پیشنهادی استاندارد (Auto-Fit)' : 'Auto-Fit AISC DG-29'}</span>
                      </button>
                    </div>

                    {/* Gusset Suggestion Details Callout */}
                    {lastGussetSuggestion && showGussetSuggestionDetail && (
                      <div className="p-3 bg-emerald-500/10 dark:bg-emerald-950/20 border border-emerald-400/40 rounded-xl space-y-2 text-xs animate-in fade-in duration-200">
                        <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            {lang === 'fa' ? 'ابعاد استاندارد لچکی با موفقیت محاسبه و اعمال شد (AISC DG-29):' : 'Standard Gusset Dimensions Applied per AISC DG-29:'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setShowGussetSuggestionDetail(false)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-2xs p-1"
                          >
                            ✕
                          </button>
                        </div>
                        <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {lang === 'fa' ? lastGussetSuggestion.explanationFa : lastGussetSuggestion.explanationEn}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-2xs text-slate-700 dark:text-slate-300">
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/80">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'ضخامت گاست' : 'Plate Thickness'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">tg = {lastGussetSuggestion.gussetThickness} mm</div>
                          </div>
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/80">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول روی تیر (UFM)' : 'Beam Interface'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">Lgb = {lastGussetSuggestion.gussetBeamLength} mm</div>
                          </div>
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/80">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول روی ستون (UFM)' : 'Column Interface'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">Lgc = {lastGussetSuggestion.gussetColumnLength} mm</div>
                          </div>
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/80">
                            <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول یال آزاد (هندسی)' : 'Free Edge (Closed)'}</div>
                            <div className="font-bold text-slate-800 dark:text-slate-100">Lfg = {lastGussetSuggestion.gussetFreeEdgeLength} mm</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={labelClass}>{lang === 'fa' ? 'ضخامت لچکی tg (mm)' : 'Gusset Thick tg (mm)'}</label>
                          <span className="text-3xs text-slate-400 font-mono">≥10mm</span>
                        </div>
                        <select
                          value={gussetThickness}
                          onChange={(e) => setGussetThickness(Number(e.target.value))}
                          className={inputClass}
                        >
                          <option value={8}>8 mm</option>
                          <option value={10}>10 mm</option>
                          <option value={12}>12 mm</option>
                          <option value={15}>15 mm</option>
                          <option value={18}>18 mm</option>
                          <option value={20}>20 mm</option>
                          <option value={25}>25 mm</option>
                          <option value={30}>30 mm</option>
                        </select>
                      </div>

                      {/* Beam Interface length Lgb (or Base Plate length for Base Plate Corner) */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={labelClass}>
                            {bracingJointLocation === 'base_plate_corner'
                              ? (lang === 'fa' ? 'طول روی صفحه ستون Lgbp (mm)' : 'Base Plate Contact (mm)')
                              : (lang === 'fa' ? 'طول روی تیر Lgb (mm)' : 'Beam Length Lgb (mm)')}
                          </label>
                          <span className="text-3xs text-slate-400 font-mono">
                            {bracingJointLocation === 'base_plate_corner' ? 'Base' : 'UFM: α'}
                          </span>
                        </div>
                        <input
                          type="number"
                          step={10}
                          value={gussetBeamLength}
                          onChange={(e) => setGussetBeamLength(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>

                      {/* Column Interface length Lgc */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={labelClass}>{lang === 'fa' ? 'طول روی ستون Lgc (mm)' : 'Col Length Lgc (mm)'}</label>
                          <span className="text-3xs text-slate-400 font-mono">
                            {bracingJointLocation === 'beam_midspan_chevron' ? 'N/A' : 'UFM: β'}
                          </span>
                        </div>
                        <input
                          type="number"
                          step={10}
                          disabled={bracingJointLocation === 'beam_midspan_chevron'}
                          value={bracingJointLocation === 'beam_midspan_chevron' ? 0 : gussetColumnLength}
                          onChange={(e) => setGussetColumnLength(Number(e.target.value))}
                          className={`${inputClass} ${bracingJointLocation === 'beam_midspan_chevron' ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''}`}
                        />
                      </div>

                      {/* Free Edge length Lfg or Base Plate weld size */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className={labelClass}>
                            {bracingJointLocation === 'base_plate_corner'
                              ? (lang === 'fa' ? 'بعد جوش به بیس‌پلیت (mm)' : 'Base Plate Weld (mm)')
                              : (lang === 'fa' ? 'طول یال آزاد Lfg (mm)' : 'Free Edge Lfg (mm)')}
                          </label>
                          <span className="text-3xs text-slate-400 font-mono">{lang === 'fa' ? 'محاسباتی' : 'Calc'}</span>
                        </div>
                        {bracingJointLocation === 'base_plate_corner' ? (
                          <input
                            type="number"
                            step={1}
                            min={4}
                            max={25}
                            value={gussetBasePlateWeldSize || 8}
                            onChange={(e) => setGussetBasePlateWeldSize(Number(e.target.value))}
                            className={inputClass}
                          />
                        ) : (
                          <input
                            type="number"
                            step={5}
                            value={gussetFreeEdgeLength}
                            onChange={(e) => setGussetFreeEdgeLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        )}
                      </div>
                    </div>

                    {/* AISC 341-16 / 341-22 Seismic Fold Line Clearance (2 * tg) Visual Guide */}
                    {liveSeismicClearance && (
                      <div className={`p-4 rounded-xl border transition-all ${
                        liveSeismicClearance.isCompliant
                          ? 'bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-400/40'
                          : 'bg-rose-500/10 dark:bg-rose-950/20 border-rose-500/50'
                      }`}>
                        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200/50 dark:border-slate-800/80">
                          <div className="flex items-center gap-2 font-bold text-xs">
                            <Shield className={`w-4 h-4 ${liveSeismicClearance.isCompliant ? 'text-emerald-500' : 'text-rose-500'}`} />
                            <span className={liveSeismicClearance.isCompliant ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'}>
                              {lang === 'fa' 
                                ? 'راهنمای لرزه‌ای فاصله آزاد خط لولا (AISC 341 Seismic Fold Line - 2tg)' 
                                : 'AISC 341 Seismic Fold Line Clearance (2tg)'}
                            </span>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-2xs font-bold font-mono ${
                            liveSeismicClearance.isCompliant
                              ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700'
                              : 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 animate-pulse'
                          }`}>
                            {liveSeismicClearance.isCompliant ? '✓ PASS: 2tg Compliant' : '⚠️ VIOLATION: < 2tg'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 font-mono text-xs">
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'حداقل فاصله آزاد لرزه‌ای' : 'Required Clearance'}</span>
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              2tg = {liveSeismicClearance.seismicClearanceRequired} mm
                            </span>
                          </div>
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'فاصله آزاد تقریبی تا گوشه' : 'Estimated Setback'}</span>
                            <span className={`font-bold ${liveSeismicClearance.isCompliant ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                              d = {liveSeismicClearance.seismicClearanceActual} mm
                            </span>
                          </div>
                          <div className="bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <span className="text-slate-400 text-3xs block">{lang === 'fa' ? 'ضابطه آیین‌نامه' : 'Code Standard'}</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              AISC 341-16 Sec. F2.6b
                            </span>
                          </div>
                        </div>

                        <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed pt-2">
                          {lang === 'fa' ? liveSeismicClearance.explanationFa : liveSeismicClearance.explanationEn}
                        </p>
                      </div>
                    )}

                    {/* A. Chevron Mid-Span Unbalance Force Alert & Callout */}
                    {bracingJointLocation === 'beam_midspan_chevron' && (
                      <div className="p-3.5 bg-emerald-500/10 dark:bg-emerald-950/20 border border-emerald-400/40 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between text-emerald-800 dark:text-emerald-300 font-bold flex-wrap gap-2">
                          <span className="flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-emerald-600" />
                            {lang === 'fa' ? 'نیروی نامتعادل قائم زلزله در وسط دهانه (AISC 341-16 / AISC DG-29 Ch. 4):' : 'Seismic Chevron Unbalance Force (AISC 341 / DG-29):'}
                          </span>
                          <span className="font-mono text-2xs px-2.5 py-1 rounded bg-emerald-200/90 dark:bg-emerald-900 text-emerald-950 dark:text-emerald-100 font-bold">
                            V_unb = {Math.abs(1.1 * Math.max(braceTensionForceLeft || 350, braceTensionForceRight || 350) * Math.sin(((braceAngleLeft || braceAngle || 45) * Math.PI)/180) - 0.3 * Math.max(braceCompressionForceLeft || 420, braceCompressionForceRight || 420) * Math.sin(((braceAngleRight || braceAngle || 45) * Math.PI)/180)).toFixed(1)} kN
                          </span>
                        </div>
                        <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {lang === 'fa' 
                            ? 'مطابق AISC 341 بند F2.3، در اتصالات شورون شاه‌تیر باید برای نیروی نامتعادل ناشی از تسلیم بادبند کششی (Pt = 1.1 Ry Fy Ag) و ۳۰٪ مقاومت کمانشی پس‌ازکمانش بادبند فشاری طراحی گردد.' 
                            : 'Per AISC 341 Sec. F2.3, the chevron framing beam is designed for post-buckling unbalanced vertical force V_unb with Pt at expected tensile yield and Pc at 0.30 Pn.'}
                        </p>
                      </div>
                    )}

                    {/* B. Base Plate Corner Uplift & Direct Force Transfer Alert */}
                    {bracingJointLocation === 'base_plate_corner' && (
                      <div className="p-3.5 bg-amber-500/10 dark:bg-amber-950/20 border border-amber-400/40 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between text-amber-900 dark:text-amber-200 font-bold flex-wrap gap-2">
                          <span className="flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 text-amber-600" />
                            {lang === 'fa' ? 'انتقال مؤلفه‌های نیروی بادبند به صفحه ستون و انکربولت‌ها (Base Plate Corner):' : 'Vertical Component Transfer to Base Plate & Anchors:'}
                          </span>
                          <span className="font-mono text-2xs px-2.5 py-1 rounded bg-amber-200/90 dark:bg-amber-900 text-amber-950 dark:text-amber-100 font-bold">
                            Pv = {(Math.max(braceTensionForce || 350, braceCompressionForce || 420) * Math.sin((braceAngle * Math.PI)/180)).toFixed(1)} kN (Uplift)
                          </span>
                        </div>
                        <p className="text-2xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {lang === 'fa'
                            ? 'مؤلفه قائم کششی بادبند مستقیماً باعث کشش انکربولت‌های سمت کششی بیس‌پلیت شده و مؤلفه فشاری تنش لهیدگی بتن فونداسیون را تشدید می‌کند.'
                            : 'Vertical tension component directly induces uplift demand on tension anchor bolts, while compressive component augments concrete bearing pressure.'}
                        </p>
                      </div>
                    )}

                    {/* C. EBF Link Parameters & Web Stiffeners */}
                    {bracingJointLocation === 'ebf_link' && (
                      <div className="p-4 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-3">
                        <div className="flex items-center justify-between border-b border-indigo-200/60 dark:border-indigo-800/60 pb-2 flex-wrap gap-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 dark:text-indigo-200">
                            <Zap className="w-4 h-4 text-indigo-600" />
                            <span>{lang === 'fa' ? 'پارامترهای تیر پیوند مهاربند واگرا (AISC 341-16 Sec. F3 EBF Link):' : 'EBF Seismic Link Parameters (AISC 341-16 Sec. F3):'}</span>
                          </div>
                          {(() => {
                            const db = selectedBeam?.h || 300;
                            const tf = (selectedBeam as any)?.tf || 10.7;
                            const tw = selectedBeam?.tw || 7.1;
                            const bf = selectedBeam?.b || 150;
                            const Aw = (db - 2 * tf) * tw;
                            const Vp = (0.60 * 240 * Aw) / 1000;
                            const Zx = (bf * tf * (db - tf) + tw * Math.pow(db - 2 * tf, 2) / 4) / 1000;
                            const Mp = (240 * Zx * 1000) / 1e6;
                            const eVal = ebfLinkLength || 700;
                            const ratio = eVal / Math.max(1, ((Mp / Math.max(1, Vp)) * 1000));
                            const isShear = ratio <= 1.6;
                            const isFlexural = ratio >= 2.6;
                            return (
                              <span className={`text-2xs font-mono font-bold px-2 py-0.5 rounded-full ${
                                isShear ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                                isFlexural ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' :
                                'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                              }`}>
                                {isShear ? (lang === 'fa' ? 'پیوند برشی (Shear Link: γp ≤ 0.08 rad)' : 'Shear Link (e ≤ 1.6 Mp/Vp)') :
                                 isFlexural ? (lang === 'fa' ? 'پیوند خمشی (Flexural Link: γp ≤ 0.02 rad)' : 'Flexural Link (e ≥ 2.6 Mp/Vp)') :
                                 (lang === 'fa' ? 'پیوند میانی (Intermediate)' : 'Intermediate Link')}
                              </span>
                            );
                          })()}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'طول تیر پیوند e (mm)' : 'Link Length e (mm)'}</label>
                            <input
                              type="number"
                              step={50}
                              min={200}
                              max={2500}
                              value={ebfLinkLength || 700}
                              onChange={(e) => setEbfLinkLength(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'تعداد سخت‌کننده‌های جان' : 'Web Stiffeners Count'}</label>
                            <input
                              type="number"
                              min={1}
                              max={8}
                              value={ebfStiffenerCount || 2}
                              onChange={(e) => setEbfStiffenerCount(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'ضخامت سخت‌کننده ts (mm)' : 'Stiffener Thick ts (mm)'}</label>
                            <input
                              type="number"
                              min={6}
                              max={30}
                              value={ebfStiffenerThickness || 10}
                              onChange={(e) => setEbfStiffenerThickness(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'فاصله سخت‌کننده‌ها s (mm)' : 'Stiffener Spacing s (mm)'}</label>
                            <input
                              type="number"
                              step={10}
                              min={50}
                              max={1000}
                              value={ebfStiffenerSpacing || 180}
                              onChange={(e) => setEbfStiffenerSpacing(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300">
                          {lang === 'fa'
                            ? 'ضوابط لرزه‌ای AISC 341-16 (بند F3): دوران پلاستیک پیوند برشی مجاز γp ≤ 0.08 rad و پیوند خمشی γp ≤ 0.02 rad می‌باشد. سخت‌کننده‌ها از کمانش برشی جان تیر پیوند پیش از جاری شدن پلاستیک جلوگیری می‌کنند.'
                            : 'AISC 341-16 Section F3: Plastic rotation capacity is 0.08 rad for shear links and 0.02 rad for flexural links. Web stiffeners prevent shear web buckling before full plastic dissipation.'}
                        </div>
                      </div>
                    )}

                    {/* D. X-Bracing Center Cross Plate Card */}
                    {bracingJointLocation === 'x_cross_center' && (
                      <div className="p-4 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl space-y-3">
                        <div className="flex items-center justify-between border-b border-blue-200/60 dark:border-blue-800/60 pb-2">
                          <span className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-2">
                            <Layers className="w-4 h-4 text-blue-600" />
                            {lang === 'fa' ? 'ابعاد ورق اتصال مرکزی ضربدری (X-Brace Center Plate):' : 'X-Brace Center Plate Dimensions:'}
                          </span>
                          <span className="text-2xs font-mono font-bold px-2 py-0.5 rounded bg-blue-200/80 dark:bg-blue-900/60 text-blue-900 dark:text-blue-200">
                            CROSS PLATE
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'طول ورق مرکزی L (mm)' : 'Center Plate Length L (mm)'}</label>
                            <input
                              type="number"
                              step={20}
                              min={200}
                              max={1500}
                              value={xBracePlateLength || 600}
                              onChange={(e) => setXBracePlateLength(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>{lang === 'fa' ? 'عرض ورق مرکزی W (mm)' : 'Center Plate Width W (mm)'}</label>
                            <input
                              type="number"
                              step={20}
                              min={200}
                              max={1500}
                              value={xBracePlateWidth || 600}
                              onChange={(e) => setXBracePlateWidth(Number(e.target.value))}
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Loads & Demand Forces */}
        {activeStep === 3 && (
          <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                  <Zap className="w-5 h-5 text-amber-500" />
                  <span>{t('appliedForcesDemand', lang)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <SectionHelpButton sectionKey="step3_loads" lang={lang} variant="pill" />
                  <button
                    type="button"
                    onClick={() => setShowEtabsModal(true)}
                    className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-xl bg-slate-900 dark:bg-slate-800 text-white hover:border-[#d6b659] border border-slate-700 shadow-sm transition-all hover:scale-102 active:scale-95"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#d6b659]" />
                    <span>{lang === 'fa' ? 'وارد کردن بارهای طراحی از ETABS / اکسل' : 'Import Loads from ETABS / Excel'}</span>
                  </button>
                </div>
              </div>

              {/* Quick Callout for ETABS Import */}
              <div 
                onClick={() => setShowEtabsModal(true)}
                className="bg-linear-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 rounded-xl p-3 flex items-center justify-between cursor-pointer hover:border-amber-500/60 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {lang === 'fa' ? 'ورود مستقیم از جدول بارهای تیر در ETABS' : 'Direct Import from ETABS Element Forces - Beam'}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'fa' 
                        ? 'پیست مستقیم از اکسل یا فایل xlsx، استخراج خودکار بحرانی‌ترین ترکیب بار (P, V2, M3)' 
                        : 'Paste clipboard or upload .xlsx, auto-detect governing load envelope (P, V2, M3)'}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-lg bg-amber-500/15 shrink-0">
                  {lang === 'fa' ? 'کلیک جهت ورود' : 'Open Importer'}
                </span>
              </div>

              {connectionCategory === 'bracing_gusset' ? (
                <div className="space-y-4">
                  {bracingJointLocation === 'beam_midspan_chevron' ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-emerald-600" />
                          {lang === 'fa' ? 'نیروهای مستقل دو عضو مهاربند شورون (Dual Brace Design Forces):' : 'Dual Chevron Brace Design Demands:'}
                        </span>
                        <span className="text-2xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          AISC DG-29 CH. 4
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Left Brace Tension */}
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                          <label className="text-2xs font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
                            {lang === 'fa' ? 'کشش بادبند چپ Pu1,t' : 'Left Brace Tension Pu1,t'}
                          </label>
                          <div className="relative mt-1">
                            <input
                              type="number"
                              value={braceTensionForceLeft ?? braceTensionForce}
                              onChange={(e) => setBraceTensionForceLeft(Number(e.target.value))}
                              className="w-full text-sm font-bold p-2 pe-8 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-slate-900 dark:text-white"
                            />
                            <span className="absolute end-2.5 top-2 text-2xs font-bold text-slate-400">kN</span>
                          </div>
                        </div>

                        {/* Left Brace Compression */}
                        <div className="bg-amber-50/50 dark:bg-amber-950/20 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60">
                          <label className="text-2xs font-bold text-amber-800 dark:text-amber-300 block mb-1">
                            {lang === 'fa' ? 'فشار بادبند چپ Pu1,c' : 'Left Brace Comp Pu1,c'}
                          </label>
                          <div className="relative mt-1">
                            <input
                              type="number"
                              value={braceCompressionForceLeft ?? braceCompressionForce}
                              onChange={(e) => setBraceCompressionForceLeft(Number(e.target.value))}
                              className="w-full text-sm font-bold p-2 pe-8 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-900 dark:text-white"
                            />
                            <span className="absolute end-2.5 top-2 text-2xs font-bold text-slate-400">kN</span>
                          </div>
                        </div>

                        {/* Right Brace Tension */}
                        <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                          <label className="text-2xs font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
                            {lang === 'fa' ? 'کشش بادبند راست Pu2,t' : 'Right Brace Tension Pu2,t'}
                          </label>
                          <div className="relative mt-1">
                            <input
                              type="number"
                              value={braceTensionForceRight ?? braceTensionForce}
                              onChange={(e) => setBraceTensionForceRight(Number(e.target.value))}
                              className="w-full text-sm font-bold p-2 pe-8 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-slate-900 dark:text-white"
                            />
                            <span className="absolute end-2.5 top-2 text-2xs font-bold text-slate-400">kN</span>
                          </div>
                        </div>

                        {/* Right Brace Compression */}
                        <div className="bg-amber-50/50 dark:bg-amber-950/20 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60">
                          <label className="text-2xs font-bold text-amber-800 dark:text-amber-300 block mb-1">
                            {lang === 'fa' ? 'فشار بادبند راست Pu2,c' : 'Right Brace Comp Pu2,c'}
                          </label>
                          <div className="relative mt-1">
                            <input
                              type="number"
                              value={braceCompressionForceRight ?? braceCompressionForce}
                              onChange={(e) => setBraceCompressionForceRight(Number(e.target.value))}
                              className="w-full text-sm font-bold p-2 pe-8 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-900 dark:text-white"
                            />
                            <span className="absolute end-2.5 top-2 text-2xs font-bold text-slate-400">kN</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Tension Force */}
                      <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                        <label className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block mb-1">
                          {lang === 'fa' ? 'نیروی کششی طراحی بادبند Pu,tension' : 'Brace Tension Demand Pu,t'}
                        </label>
                        <div className="relative mt-2">
                          <input
                            type="number"
                            value={braceTensionForce}
                            onChange={(e) => setBraceTensionForce(Number(e.target.value))}
                            className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-slate-900 dark:text-white"
                          />
                          <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          {lang === 'fa' ? 'کنترل‌های تسلیم ویتمور و گسیختگی برشی/کششی' : 'Governs Whitmore & block shear checks'}
                        </span>
                      </div>

                      {/* Compression Force */}
                      <div className="bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-800/60">
                        <label className="text-xs font-bold text-amber-800 dark:text-amber-300 block mb-1">
                          {lang === 'fa' ? 'نیروی فشاری طراحی بادبند Pu,comp' : 'Brace Compression Demand Pu,c'}
                        </label>
                        <div className="relative mt-2">
                          <input
                            type="number"
                            value={braceCompressionForce}
                            onChange={(e) => setBraceCompressionForce(Number(e.target.value))}
                            className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-slate-900 dark:text-white"
                          />
                          <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN</span>
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          {lang === 'fa' ? 'کنترل کمانش فشاری ورق لچکی (Thornton)' : 'Governs Thornton gusset buckling check'}
                        </span>
                      </div>

                      {/* Angle */}
                      <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                          {lang === 'fa' ? 'زاویه شیب نسبت به افق θ' : 'Brace Inclination Angle θ'}
                        </label>
                        <div className="relative mt-2">
                          <input
                            type="number"
                            value={braceAngle}
                            onChange={(e) => setBraceAngle(Number(e.target.value))}
                            className="w-full text-base font-bold p-2.5 pe-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                          />
                          <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">deg</span>
                        </div>
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          {lang === 'fa' ? 'زاویه استاندارد مابین ۲۵ الی ۶۵ درجه' : 'Typical range between 25° and 65°'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Engineering Callout */}
                  <div className="p-3.5 bg-slate-100 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                    <Zap className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {lang === 'fa' ? 'توزیع نیروها به روش فرمول‌های یکنواخت (UFM - AISC DG 29):' : 'Uniform Force Method (UFM - AISC DG 29):'}
                      </span>
                      <p className="mt-1 leading-relaxed">
                        {lang === 'fa' 
                          ? 'نیروهای ناشی از بادبند بدون اعمال لنگر خمشی ثانویه به فصل‌مشترک‌های تیر و ستون منتقل می‌شوند. توزیع خودکار نیروهای قائم (Vb, Vc) و افقی (Hb, Hc) مطابق تعادل هندسی محاسبه می‌گردد.'
                          : 'Brace forces are partitioned without secondary moments at beam and column interfaces. Equilibrium forces (Vb, Vc, Hb, Hc) are automatically calculated based on geometry.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Shear Force with Multi-Unit Selector */}
                  <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
                    shearForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                  }`}>
                    <UnitSelectorField
                      label={t('shearDemandVu', lang)}
                      value={Number(fromCanonicalForce(shearForce, forceUnit).toFixed(2))}
                      selectedUnit={forceUnit}
                      onValueChange={(val) => {
                        const canonical = toCanonicalForce(val, forceUnit);
                        setShearForce(Number(canonical.toFixed(2)));
                      }}
                      onUnitChange={(unit) => setForceUnit(unit as ForceUnit)}
                      type="force"
                      lang={lang}
                    />
                    {shearForce < 0 ? (
                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                        {lang === 'fa' ? 'نیروی برشی نباید منفی باشد (مقدار ≥ 0)' : 'Shear force cannot be negative'}
                      </span>
                    ) : (
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5">
                        <span>{t('verticalShearSub', lang)}</span>
                        {forceUnit !== 'kN' && (
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                            ≈ {shearForce} kN
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Moment Force with Multi-Unit Selector */}
                  <div className={`bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border transition-colors ${
                    !isShear && momentForce < 0 ? 'border-rose-400 dark:border-rose-600 bg-rose-50/20' : 'border-slate-200 dark:border-slate-700'
                  }`}>
                    {isShear ? (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                            {t('momentDemandMu', lang)}
                          </label>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
                            {lang === 'fa' ? 'غیرفعال (Mu = 0)' : 'Locked (Mu = 0)'}
                          </span>
                        </div>
                        <input
                          type="text"
                          disabled
                          value="0 kN·m"
                          className="w-full text-base font-bold p-2.5 bg-slate-150 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-400 cursor-not-allowed"
                        />
                        <span className="text-[10px] text-slate-500 mt-1 block">
                          {lang === 'fa' ? 'در اتصال مفصلی/برشی، لنگر خمشی صفر است.' : 'In shear/simple connections, moment is 0.'}
                        </span>
                      </div>
                    ) : (
                      <>
                        <UnitSelectorField
                          label={connectionCategory === 'base_plate' 
                            ? (lang === 'fa' ? 'لنگر خمشی محور قوی Mux' : 'Major Moment Mux') 
                            : t('momentDemandMu', lang)}
                          value={Number(fromCanonicalMoment(momentForce, momentUnit).toFixed(2))}
                          selectedUnit={momentUnit}
                          onValueChange={(val) => {
                            const canonical = toCanonicalMoment(val, momentUnit);
                            setMomentForce(Number(canonical.toFixed(2)));
                          }}
                          onUnitChange={(unit) => setMomentUnit(unit as MomentUnit)}
                          type="moment"
                          lang={lang}
                        />
                        {momentForce < 0 ? (
                          <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold mt-1 block">
                            {lang === 'fa' ? 'لنگر خمشی نباید منفی باشد' : 'Moment cannot be negative'}
                          </span>
                        ) : (
                          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5">
                            <span>{t('momentAtColFace', lang)}</span>
                            {momentUnit !== 'kNm' && (
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                                ≈ {momentForce} kN·m
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Axial Force with Multi-Unit Selector */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <UnitSelectorField
                      label={connectionCategory === 'base_plate'
                        ? (lang === 'fa' ? 'نیروی محوری طراحی Pu (+ فشار / - کشش)' : 'Axial Demand Pu (+Comp / -Tension)')
                        : t('axialDemandPu', lang)}
                      value={Number(fromCanonicalForce(axialForce, axialUnit).toFixed(2))}
                      selectedUnit={axialUnit}
                      onValueChange={(val) => {
                        const canonical = toCanonicalForce(val, axialUnit);
                        setAxialForce(Number(canonical.toFixed(2)));
                      }}
                      onUnitChange={(unit) => setAxialUnit(unit as ForceUnit)}
                      type="force"
                      lang={lang}
                    />
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5">
                      <span>
                        {connectionCategory === 'base_plate'
                          ? (lang === 'fa' ? 'بار فشاری یا آپلیفت وارده از ستون' : 'Axial column load or uplift')
                          : t('axialSub', lang)}
                      </span>
                      {axialUnit !== 'kN' && (
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          ≈ {axialForce} kN
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Minor Axis Moment for Base Plate */}
                  {connectionCategory === 'base_plate' && basePlateLoadingType === 'axial_moment' && (
                    <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        {lang === 'fa' ? 'لنگر خمشی محور ضعیف Muy' : 'Minor Moment Muy'}
                      </label>
                      <div className="relative mt-2">
                        <input
                          type="number"
                          value={basePlateMomentY}
                          onChange={(e) => setBasePlateMomentY(Number(e.target.value))}
                          className="w-full text-base font-bold p-2.5 pe-14 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                        />
                        <span className="absolute end-3 top-3 text-xs font-bold text-slate-400">kN.m</span>
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        {lang === 'fa' ? 'خمش دو محوره صفحه ستون' : 'Biaxial bending around minor axis'}
                      </span>
                    </div>
                  )}

                  {/* Zero Loads Warning Banner */}
                  {((Number(shearForce) || 0) === 0 && (connectionCategory === 'shear' ? true : (Number(momentForce) || 0) === 0) && (Number(axialForce) || 0) === 0) && (
                    <div className="col-span-full p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 rounded-xl flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span className="font-semibold">
                        {lang === 'fa' 
                          ? 'بارگذاری طراحی وارد نشده است (حداقل یک بار غیر صفر برای Vu، Mu یا Pu وارد کنید).' 
                          : 'Design loads not specified. Please enter at least one non-zero load (Vu, Mu, or Pu).'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Multi-Load Combination Envelope Section */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {lang === 'fa' ? 'پوش بارگذاری و تحلیل چندگانه (Load Envelope)' : 'Load Combinations Envelope Analysis'}
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        {lang === 'fa' ? 'محاسبه همزمان چندین ترکیب بار و استخراج حالت حاکم بر طراحی' : 'Evaluate multiple simultaneous load cases & identify governing envelope'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUseLoadCombinations(!useLoadCombinations)}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                      useLoadCombinations
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {useLoadCombinations ? (lang === 'fa' ? 'پوش بارها فعال' : 'Envelope Enabled') : (lang === 'fa' ? 'حالت تک بار' : 'Single Load Mode')}
                  </button>
                </div>

                {useLoadCombinations && (
                  <div className="space-y-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {loadCombinations.map((combo) => (
                        <div
                          key={combo.id}
                          className="flex items-center justify-between p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{combo.name}</span>
                            <div className="text-[11px] font-mono text-slate-500 flex gap-3 mt-0.5">
                              <span>Vu: {combo.shear} kN</span>
                              {connectionCategory === 'moment' && <span>Mu: {combo.moment} kN.m</span>}
                              <span>Pu: {combo.axial} kN</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeLoadCombination(combo.id)}
                            className="text-slate-400 hover:text-rose-500 p-1.5 rounded transition-colors"
                            title={lang === 'fa' ? 'حذف ترکیب' : 'Delete'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Add combination form */}
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        {lang === 'fa' ? 'افزودن ترکیب بار جدید' : 'Add New Load Combination'}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input
                          type="text"
                          placeholder={lang === 'fa' ? 'نام (مثال: 1.2D+1.6L)' : 'Combo Name'}
                          value={newComboName}
                          onChange={e => setNewComboName(e.target.value)}
                          className="text-xs px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                        <div className="relative">
                          <input
                            type="number"
                            placeholder="Vu"
                            value={newComboShear}
                            onChange={e => setNewComboShear(Number(e.target.value))}
                            className="w-full text-xs px-2 py-1.5 pe-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                          <span className="absolute end-2 top-2 text-[10px] text-slate-400">kN</span>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            placeholder="Mu"
                            value={newComboMoment}
                            onChange={e => setNewComboMoment(Number(e.target.value))}
                            disabled={connectionCategory === 'shear'}
                            className="w-full text-xs px-2 py-1.5 pe-10 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono disabled:opacity-40"
                          />
                          <span className="absolute end-2 top-2 text-[9px] text-slate-400">kN.m</span>
                        </div>
                        <div className="relative">
                          <input
                            type="number"
                            placeholder="Pu"
                            value={newComboAxial}
                            onChange={e => setNewComboAxial(Number(e.target.value))}
                            className="w-full text-xs px-2 py-1.5 pe-7 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                          />
                          <span className="absolute end-2 top-2 text-[10px] text-slate-400">kN</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleAddNewCombo}
                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'fa' ? 'افزودن به پوش بارها' : 'Add to Load Combinations'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Fasteners, Welds & Plates */}
        {activeStep === 4 && (
          <div className="max-w-4xl mx-auto space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-xs sm:text-sm">
                <Wrench className="w-4 h-4 text-amber-500" />
                <span>{t('fastenersWeldsPlates', lang)}</span>
              </div>
              <SectionHelpButton sectionKey="step4_detailing" lang={lang} variant="pill" />
            </div>
            {((connectionCategory === 'moment' && momentConnectionType === 'EndPlate') || connectionFamily === 'end_plate') ? (
              <Step4BoltedEndPlate lang={lang} inputClass={inputClass} labelClass={labelClass} />
            ) : connectionCategory === 'base_plate' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Anchor Bolts Card */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                    <Wrench className="w-4 h-4 text-amber-600" />
                    <span>{t('anchorBoltsConfig', lang)}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={labelClass}>{t('anchorGrade', lang)}</label>
                      <select
                        value={anchorBoltGrade}
                        onChange={(e) => setAnchorBoltGrade(e.target.value as any)}
                        className={inputClass}
                      >
                        <option value="A36">A36</option>
                        <option value="A307">A307</option>
                        <option value="Grade 36">Gr 36</option>
                        <option value="Grade 55">Gr 55</option>
                        <option value="Grade 105">Gr 105</option>
                        <option value="A325">A325</option>
                        <option value="8.8">8.8</option>
                        <option value="10.9">10.9</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>{t('anchorDiameter', lang)}</label>
                      <select
                        value={anchorBoltDiameter}
                        onChange={(e) => setAnchorBoltDiameter(Number(e.target.value))}
                        className={inputClass}
                      >
                        <option value={16}>M16</option>
                        <option value={20}>M20</option>
                        <option value={22}>M22</option>
                        <option value={24}>M24</option>
                        <option value={27}>M27</option>
                        <option value={30}>M30</option>
                        <option value={36}>M36</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>{t('anchorCount', lang)}</label>
                      <select
                        value={anchorBoltCount}
                        onChange={(e) => setAnchorBoltCount(Number(e.target.value) as any)}
                        className={inputClass}
                      >
                        <option value={4}>4 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                        <option value={6}>6 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                        <option value={8}>8 {lang === 'fa' ? 'عدد' : 'Bolts'}</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className={labelClass}>{t('anchorEdgeDistance', lang)}</label>
                      <input
                        type="number"
                        value={anchorEdgeDistance}
                        onChange={(e) => setAnchorEdgeDistance(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t('anchorSpacingX', lang)}</label>
                      <input
                        type="number"
                        value={anchorSpacingX}
                        onChange={(e) => setAnchorSpacingX(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{t('anchorSpacingY', lang)}</label>
                      <input
                        type="number"
                        value={anchorSpacingY}
                        onChange={(e) => setAnchorSpacingY(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                {/* Column to Base Plate Welding Card */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>{t('basePlateWeldsAndMat', lang)}</span>
                  </div>

                  <div>
                    <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                    <select
                      value={electrodeId}
                      onChange={(e) => setElectrodeId(e.target.value)}
                      className={inputClass}
                    >
                      {electrodes.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} (FEXX = {e.fu} MPa)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>{t('colBaseWeldSize', lang)}</label>
                      <input
                        type="number"
                        min="3"
                        max="30"
                        value={basePlateWeldSize}
                        onChange={(e) => setBasePlateWeldSize(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'جنس صفحه ستون' : 'Base Plate Material'}</label>
                      <select
                        value={materialId}
                        onChange={(e) => setMaterialId(e.target.value)}
                        className={inputClass}
                      >
                        {materials.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (Fy = {m.fy} MPa)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ) : connectionCategory === 'bracing_gusset' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Brace to Gusset Fastening Card */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                      <Wrench className="w-4 h-4 text-emerald-600" />
                      <span>{lang === 'fa' ? 'اتصال مهاربند به گاست‌پلیت' : 'Brace to Gusset Connection'}</span>
                    </div>
                    <div className="inline-flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setBraceFasteningMethod('welded')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                          braceFasteningMethod === 'welded'
                            ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {lang === 'fa' ? 'جوشی' : 'Welded'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBraceFasteningMethod('bolted')}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                          braceFasteningMethod === 'bolted'
                            ? 'bg-white dark:bg-slate-900 text-emerald-600 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {lang === 'fa' ? 'پیچی' : 'Bolted'}
                      </button>
                    </div>
                  </div>

                  {braceFasteningMethod === 'welded' ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'بعد جوش گوشه aw (mm)' : 'Weld Size aw (mm)'}</label>
                          <input
                            type="number"
                            min={4}
                            max={20}
                            value={braceWeldSize}
                            onChange={(e) => setBraceWeldSize(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'طول خط جوش Lw (mm)' : 'Weld Length Lw (mm)'}</label>
                          <input
                            type="number"
                            step={10}
                            min={50}
                            max={600}
                            value={braceWeldLength}
                            onChange={(e) => setBraceWeldLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {/* Live Optimal Fillet Weld Sizing & Highlighting Card */}
                      {liveGussetWeldOpt && (
                        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
                          <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                              {lang === 'fa' ? 'محاسبه خودکار ابعاد بهینه جوش گوشه (AISC 360 & 341):' : 'Automated Optimal Fillet Weld Sizing (AISC):'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setBraceWeldSize(liveGussetWeldOpt.optimalWeldSize);
                                setBraceWeldLength(liveGussetWeldOpt.requiredWeldLength);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-2xs transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                              title={lang === 'fa' ? 'اعمال مستقیم بعد و طول جوش بهینه در مدل' : 'Apply optimal weld parameters'}
                            >
                              <Check className="w-3 h-3" />
                              <span>{lang === 'fa' ? 'اعمال ابعاد بهینه جوش' : 'Apply Optimal Weld'}</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-2xs">
                            <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-emerald-500/30">
                              <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'بعد بهینه جوش' : 'Optimal Weld Size'}</div>
                              <div className="font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                                aw = {liveGussetWeldOpt.optimalWeldSize} mm
                              </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                              <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول مورد نیاز' : 'Required Length'}</div>
                              <div className="font-bold text-slate-800 dark:text-slate-100">
                                Lw,req = {liveGussetWeldOpt.requiredWeldLength} mm
                              </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                              <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'طول لبه در دسترس' : 'Available Edge'}</div>
                              <div className={`font-bold ${braceWeldLength > liveGussetWeldOpt.availableEdgeLength ? 'text-rose-500' : 'text-slate-800 dark:text-slate-100'}`}>
                                Lavail = {liveGussetWeldOpt.availableEdgeLength} mm
                              </div>
                            </div>
                            <div className="bg-white dark:bg-slate-900/80 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                              <div className="text-slate-400 text-3xs">{lang === 'fa' ? 'محدوده مجاز AISC' : 'AISC Limits'}</div>
                              <div className="font-bold text-slate-800 dark:text-slate-100">
                                [{liveGussetWeldOpt.minWeldSize} - {liveGussetWeldOpt.maxWeldSize}] mm
                              </div>
                            </div>
                          </div>

                          <div className="text-3xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {lang === 'fa' ? liveGussetWeldOpt.explanationFa : liveGussetWeldOpt.explanationEn}
                          </div>

                          {/* Critical Visual Warning if Weld Length Exceeds Available Edge */}
                          {(braceWeldLength > liveGussetWeldOpt.availableEdgeLength || liveGussetWeldOpt.weldLengthExceeded) && (
                            <div className="p-3 bg-rose-500/15 border-2 border-rose-500 rounded-xl space-y-1.5 text-xs animate-pulse">
                              <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-300 font-bold">
                                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                                <span>{lang === 'fa' ? '⚠️ هشدار: طول جوش از طول لبه در دسترس فراتر رفته است!' : '⚠️ Warning: Weld length exceeds available gusset edge!'}</span>
                              </div>
                              <p className="text-2xs text-rose-800 dark:text-rose-200 leading-relaxed">
                                {lang === 'fa' 
                                  ? `طول خط جوش فعلی (${braceWeldLength} mm) از طول لبه موجود روی ورق گاست (${liveGussetWeldOpt.availableEdgeLength} mm) بزرگتر است. در صورت ساخت، خط جوش بیرون از ورق قرار گرفته و اتصال غیرقابل اجرا خواهد بود.` 
                                  : `Current weld length (${braceWeldLength} mm) exceeds available edge (${liveGussetWeldOpt.availableEdgeLength} mm).`}
                              </p>
                              <div className="text-3xs font-semibold text-rose-900 dark:text-rose-100">
                                💡 {lang === 'fa' ? 'راهکار: بعد جوش aw را ارتقا دهید تا طول مورد نیاز کاهش یابد، یا ابعاد ورق گاست (Lgb, Lgc) را افزایش دهید.' : 'Fix: Increase weld size aw to shorten required length, or enlarge gusset plate.'}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-lg text-[11px] text-slate-500 dark:text-slate-400">
                        {lang === 'fa' 
                          ? 'جوش‌ها به صورت خطوط متقارن در دو طرف ورق لچکی اجرا می‌شوند و ظرفیت برشی جوش و تسلیم و گسیختگی بلوکی مقطع بادبند را تعیین می‌کنند.'
                          : 'Welds are placed symmetrically on both sides of the gusset plate connecting the brace flanges/webs.'}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'قطر پیچ db' : 'Bolt Diameter'}</label>
                          <select
                            value={braceBoltDiameter}
                            onChange={(e) => setBraceBoltDiameter(Number(e.target.value))}
                            className={inputClass}
                          >
                            <option value={16}>M16 (16 mm)</option>
                            <option value={20}>M20 (20 mm)</option>
                            <option value={22}>M22 (22 mm)</option>
                            <option value={24}>M24 (24 mm)</option>
                            <option value={27}>M27 (27 mm)</option>
                            <option value={30}>M30 (30 mm)</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'رده پیچ' : 'Bolt Grade'}</label>
                          <select
                            value={braceBoltGrade}
                            onChange={(e) => setBraceBoltGrade(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="8.8">Grade 8.8 (Fnv=375 MPa)</option>
                            <option value="10.9">Grade 10.9 (Fnv=450 MPa)</option>
                            <option value="A325">AISC A325</option>
                            <option value="A490">AISC A490</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'تعداد ردیف‌ها (Rows)' : 'Bolt Rows'}</label>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            value={braceBoltRows}
                            onChange={(e) => setBraceBoltRows(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'تعداد ستون‌ها (Cols)' : 'Bolt Columns'}</label>
                          <input
                            type="number"
                            min={1}
                            max={4}
                            value={braceBoltCols}
                            onChange={(e) => setBraceBoltCols(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Gusset to Frame Welds Card */}
                <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <span>{lang === 'fa' ? 'جوش‌های لچکی به تیر و ستون' : 'Gusset to Frame Welds'}</span>
                  </div>

                  <div>
                    <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                    <select
                      value={electrodeId}
                      onChange={(e) => setElectrodeId(e.target.value)}
                      className={inputClass}
                    >
                      {electrodes.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} (FEXX = {e.fu} MPa)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'بعد جوش به تیر wgb (mm)' : 'Beam Weld wgb (mm)'}</label>
                      <input
                        type="number"
                        min={4}
                        max={25}
                        value={gussetBeamWeldSize}
                        onChange={(e) => setGussetBeamWeldSize(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>{lang === 'fa' ? 'بعد جوش به ستون wgc (mm)' : 'Col Weld wgc (mm)'}</label>
                      <input
                        type="number"
                        min={4}
                        max={25}
                        value={gussetColumnWeldSize}
                        onChange={(e) => setGussetColumnWeldSize(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-lg text-[11px] text-emerald-800 dark:text-emerald-300">
                    {lang === 'fa'
                      ? 'جوش‌ها در هر دو سمت ورق لچکی به صورت جوش گوشه ممتد طراحی و کنترل می‌شوند.'
                      : 'Double fillet welds are utilized on both sides of the gusset along beam and column contact lengths.'}
                  </div>
                </div>
              </div>
            ) : connectionCategory === 'member_splice' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {spliceDetailingType === 'bolted_cover_plates' && (
                  <>
                    {/* Flange Plates Card */}
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'ورق‌های اتصال بال (Flange Cover Plates)' : 'Flange Cover Plates & Bolts'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ضخامت tpf (mm)' : 'Thickness tpf (mm)'}</label>
                          <input
                            type="number"
                            min={6}
                            max={60}
                            value={flangePlateThickness}
                            onChange={(e) => setFlangePlateThickness(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'عرض bpf (mm)' : 'Width bpf (mm)'}</label>
                          <input
                            type="number"
                            min={60}
                            max={600}
                            value={flangePlateWidth}
                            onChange={(e) => setFlangePlateWidth(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'طول Lpf (mm)' : 'Length Lpf (mm)'}</label>
                          <input
                            type="number"
                            min={100}
                            max={1200}
                            value={flangePlateLength}
                            onChange={(e) => setFlangePlateLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'قطر پیچ بال' : 'Flange Bolt Dia'}</label>
                          <select
                            value={flangeBoltDiameter}
                            onChange={(e) => setFlangeBoltDiameter(Number(e.target.value))}
                            className={inputClass}
                          >
                            <option value={16}>M16 (16 mm)</option>
                            <option value={20}>M20 (20 mm)</option>
                            <option value={22}>M22 (22 mm)</option>
                            <option value={24}>M24 (24 mm)</option>
                            <option value={27}>M27 (27 mm)</option>
                            <option value={30}>M30 (30 mm)</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'رده پیچ بال' : 'Flange Bolt Grade'}</label>
                          <select
                            value={flangeBoltGrade}
                            onChange={(e) => setFlangeBoltGrade(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="8.8">Grade 8.8 (Fnv=375 MPa)</option>
                            <option value="10.9">Grade 10.9 (Fnv=450 MPa)</option>
                            <option value="A325">AISC A325</option>
                            <option value="A490">AISC A490</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ردیف‌های پیچ بال' : 'Flange Bolt Rows'}</label>
                          <input
                            type="number"
                            min={2}
                            max={16}
                            value={flangeBoltRows}
                            onChange={(e) => setFlangeBoltRows(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ستون‌های پیچ بال' : 'Flange Bolt Cols'}</label>
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={flangeBoltCols}
                            onChange={(e) => setFlangeBoltCols(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40 rounded-lg text-[11px] text-indigo-800 dark:text-indigo-300">
                        {lang === 'fa'
                          ? 'ورق‌های روکش بال برای انتقال لنگر خمشی طراحی شده و نیروی کششی/فشاری خالص بال‌ها را تحمل می‌کنند.'
                          : 'Flange cover plates carry the tensile and compressive force couples generated by bending moments.'}
                      </div>
                    </div>

                    {/* Web Plates Card */}
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'ورق‌های دوبل جان (Double Web Cover Plates)' : 'Double Web Splice Plates'}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ضخامت tpw (هر سمت)' : 'Thickness tpw (each)'}</label>
                          <input
                            type="number"
                            min={4}
                            max={40}
                            value={webPlateThickness}
                            onChange={(e) => setWebPlateThickness(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ارتفاع hpw (mm)' : 'Height hpw (mm)'}</label>
                          <input
                            type="number"
                            min={80}
                            max={1200}
                            value={webPlateHeight}
                            onChange={(e) => setWebPlateHeight(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'طول Lpw (mm)' : 'Length Lpw (mm)'}</label>
                          <input
                            type="number"
                            min={80}
                            max={800}
                            value={webPlateLength}
                            onChange={(e) => setWebPlateLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'قطر پیچ جان' : 'Web Bolt Dia'}</label>
                          <select
                            value={webBoltDiameter}
                            onChange={(e) => setWebBoltDiameter(Number(e.target.value))}
                            className={inputClass}
                          >
                            <option value={16}>M16 (16 mm)</option>
                            <option value={20}>M20 (20 mm)</option>
                            <option value={22}>M22 (22 mm)</option>
                            <option value={24}>M24 (24 mm)</option>
                            <option value={27}>M27 (27 mm)</option>
                            <option value={30}>M30 (30 mm)</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'رده پیچ جان' : 'Web Bolt Grade'}</label>
                          <select
                            value={webBoltGrade}
                            onChange={(e) => setWebBoltGrade(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="8.8">Grade 8.8 (Fnv=375 MPa)</option>
                            <option value="10.9">Grade 10.9 (Fnv=450 MPa)</option>
                            <option value="A325">AISC A325</option>
                            <option value="A490">AISC A490</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ردیف‌های پیچ جان' : 'Web Bolt Rows'}</label>
                          <input
                            type="number"
                            min={2}
                            max={16}
                            value={webBoltRows}
                            onChange={(e) => setWebBoltRows(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ستون‌های پیچ جان' : 'Web Bolt Cols'}</label>
                          <input
                            type="number"
                            min={1}
                            max={6}
                            value={webBoltCols}
                            onChange={(e) => setWebBoltCols(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-lg text-[11px] text-emerald-800 dark:text-emerald-300">
                        {lang === 'fa'
                          ? 'پیچ‌های جان با عبور از هر دو ورق و جان تیر/ستون در وضعیت برش دوگانه (Double Shear) عمل می‌کنند.'
                          : 'Web bolts pass through both splice plates and web, acting in double shear for superior shear capacity.'}
                      </div>
                    </div>
                  </>
                )}

                {spliceDetailingType === 'bolted_end_plate' && (
                  <>
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Box className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'ورق سرتیر و پیچ‌ها (End-Plate & Bolts)' : 'End-Plate Splice & Bolts'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ضخامت ورق سرتیر tp (mm)' : 'Plate Thickness tp (mm)'}</label>
                          <input
                            type="number"
                            min={10}
                            max={60}
                            value={flangePlateThickness}
                            onChange={(e) => setFlangePlateThickness(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'قطر پیچ' : 'Bolt Diameter'}</label>
                          <select
                            value={flangeBoltDiameter}
                            onChange={(e) => setFlangeBoltDiameter(Number(e.target.value))}
                            className={inputClass}
                          >
                            <option value={20}>M20</option>
                            <option value={24}>M24</option>
                            <option value={27}>M27</option>
                            <option value={30}>M30</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'ردیف‌های پیچ' : 'Bolt Rows'}</label>
                          <input
                            type="number"
                            min={2}
                            max={12}
                            value={flangeBoltRows}
                            onChange={(e) => setFlangeBoltRows(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'رده پیچ' : 'Bolt Grade'}</label>
                          <select
                            value={flangeBoltGrade}
                            onChange={(e) => setFlangeBoltGrade(e.target.value as any)}
                            className={inputClass}
                          >
                            <option value="10.9">10.9 (Pretensioned)</option>
                            <option value="A490">AISC A490</option>
                            <option value="8.8">8.8</option>
                            <option value="A325">A325</option>
                          </select>
                        </div>
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Wrench className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'جوش کارخانه‌ای ورق به عضو' : 'Shop Welds to Member'}</span>
                      </div>
                      <div>
                        <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                        <select
                          value={electrodeId}
                          onChange={(e) => setElectrodeId(e.target.value)}
                          className={inputClass}
                        >
                          {electrodes.map(el => (
                            <option key={el.id} value={el.id}>{el.name} (Fexx={el.fu} MPa)</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>{lang === 'fa' ? 'بعد جوش گوشه بال و جان w (mm)' : 'Fillet Weld Size w (mm)'}</label>
                        <input
                          type="number"
                          min={4}
                          max={25}
                          value={weldSize}
                          onChange={(e) => setWeldSize(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </>
                )}

                {spliceDetailingType === 'welded_cjp' && (
                  <>
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Zap className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'جوش شیاری نفوذی کامل (CJP Groove Welds)' : 'Complete Joint Penetration (CJP) Welds'}</span>
                      </div>
                      <div>
                        <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                        <select
                          value={electrodeId}
                          onChange={(e) => setElectrodeId(e.target.value)}
                          className={inputClass}
                        >
                          {electrodes.map(el => (
                            <option key={el.id} value={el.id}>{el.name} (Fexx={el.fu} MPa)</option>
                          ))}
                        </select>
                      </div>
                      <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40 rounded-lg text-[11px] text-indigo-800 dark:text-indigo-300">
                        {lang === 'fa'
                          ? 'جوش شیاری نفوذی کامل بر اساس AISC 360 Chapter J برای بال‌ها و جان با مقاومت معادل فلز پایه طراحی می‌شود.'
                          : 'CJP groove welds develop the full plastic moment and shear capacity of the connected cross sections per AISC 360-16.'}
                      </div>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm border-b border-slate-100 dark:border-slate-800 pb-3">
                        <Ruler className="w-4 h-4 text-indigo-600" />
                        <span>{lang === 'fa' ? 'سوراخ موشی / سوراخ دسترسی جوش (Weld Access Hole)' : 'Weld Access Hole (Rat Hole)'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'شعاع قوس R (mm)' : 'Radius R (mm)'}</label>
                          <input
                            type="number"
                            min={10}
                            max={35}
                            value={ratHoleRadius}
                            onChange={(e) => setRatHoleRadius(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>{lang === 'fa' ? 'طول برش L (mm)' : 'Length L (mm)'}</label>
                          <input
                            type="number"
                            min={25}
                            max={80}
                            value={ratHoleLength}
                            onChange={(e) => setRatHoleLength(Number(e.target.value))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                        {lang === 'fa'
                          ? 'ابعاد سوراخ موشی مطابق جدول 1-1 آیین‌نامه AISC 360-16 جهت تسهیل جوشکاری بال پایین و جلوگیری از تمرکز تنش کنترل می‌شود.'
                          : 'Weld access hole dimensions conform to AISC 360-16 Table 1-1 and AWS D1.1 standards.'}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Fastening Method */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                  <Wrench className="w-4 h-4 text-blue-600" />
                  <span>{t('fasteningMethod', lang)}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFasteningMethod('bolted')}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                      fasteningMethod === 'bolted'
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t('bolted', lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFasteningMethod('welded')}
                    className={`py-2 px-3 text-xs font-bold rounded-lg border transition-all ${
                      fasteningMethod === 'welded'
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {t('welded', lang)}
                  </button>
                </div>

                {fasteningMethod === 'bolted' ? (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className={labelClass}>{t('standardLabel', lang)}</label>
                        <select 
                          value={activeStandard} 
                          onChange={e => {
                            const newStd = e.target.value;
                            setBoltStandard(newStd);
                            const availGrades = Array.from(new Set(bolts.filter(b => b.standard === newStd).map(b => b.grade)));
                            const newGrade = availGrades[0] || '10.9';
                            setBoltGrade(newGrade);
                            const availDias = Array.from(new Set(bolts.filter(b => b.standard === newStd && b.grade === newGrade).map(b => b.diameter)));
                            if (availDias.length > 0 && !availDias.includes(boltDiameter)) {
                              setBoltDiameter(availDias[0]);
                            }
                          }} 
                          className={inputClass}
                        >
                          {boltStandards.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>{t('gradeLabel', lang)}</label>
                        <select 
                          value={activeGrade} 
                          onChange={e => {
                            const newG = e.target.value;
                            setBoltGrade(newG);
                            const availDias = Array.from(new Set(bolts.filter(b => b.standard === activeStandard && b.grade === newG).map(b => b.diameter)));
                            if (availDias.length > 0 && !availDias.includes(boltDiameter)) {
                              setBoltDiameter(availDias[0]);
                            }
                          }} 
                          className={inputClass}
                        >
                          {boltGrades.map((g: any) => <option key={g} value={g}>{g}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>{t('diameterLabel', lang)}</label>
                        <select value={boltDiameter} onChange={e => setBoltDiameter(Number(e.target.value))} className={inputClass}>
                          {boltDiameters.map(d => (
                            <option key={d} value={d}>
                              {activeStandard.startsWith('ASTM') ? `${d} mm (nom)` : `M${d}`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>{t('rowsWithUnit', lang)}</label>
                        <input
                          type="number"
                          min="2"
                          max="12"
                          value={boltRows}
                          onChange={e => setBoltRows(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{t('colsWithUnit', lang)}</label>
                        <input
                          type="number"
                          min="1"
                          max="3"
                          value={boltCols}
                          onChange={e => setBoltCols(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2">
                    <div>
                      <label className={labelClass}>{t('weldingElectrode', lang)}</label>
                      <select value={electrodeId} onChange={e => setElectrodeId(e.target.value)} className={inputClass}>
                        {electrodes.map(e => <option key={e.id} value={e.id}>{e.name} (FEXX: {e.fu} MPa)</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>{t('weldSize', lang)}</label>
                        <input
                          type="number"
                          min="3"
                          max="25"
                          value={weldSize}
                          onChange={e => setWeldSize(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>{t('weldLength', lang)}</label>
                        <input
                          type="number"
                          min="1"
                          value={weldLength}
                          onChange={e => setWeldLength(Number(e.target.value))}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 2: Plate / Angle Profile */}
              {(() => {
                const isAngleFamily = connectionFamily === 'double_angle' || connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
                const profileTitle = connectionFamily === 'top_seat_angle'
                  ? (lang === 'fa' ? 'مقطع نبشی نشیمن و روسری' : (lang === 'ar' ? 'مقطع زاوية الجلوس والرأسية' : 'Top & Seat Angle Section'))
                  : connectionFamily === 'seated'
                  ? (lang === 'fa' ? 'مقطع نبشی نشیمن' : (lang === 'ar' ? 'مقطع زاوية الجلوس' : 'Seat Angle Section'))
                  : isAngleFamily
                  ? t('angleSection', lang)
                  : t('plateSection', lang);

                return (
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-sm">
                        <Layers className="w-4 h-4 text-emerald-600" />
                        <span>{profileTitle}</span>
                      </div>
                      <div className="inline-flex rounded-lg p-1 bg-slate-100 dark:bg-slate-800 text-xs">
                        <button
                          type="button"
                          onClick={() => isAngleFamily ? setAngleCategory('standard') : setPlateCategory('standard')}
                          className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                            (isAngleFamily ? angleCategory : plateCategory) === 'standard'
                              ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {t('standardStahl', lang)}
                        </button>
                        <button
                          type="button"
                          onClick={() => isAngleFamily ? setAngleCategory('built-up') : setPlateCategory('built-up')}
                          className={`px-2.5 py-1 rounded-md font-bold transition-all ${
                            (isAngleFamily ? angleCategory : plateCategory) === 'built-up'
                              ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          📐 {t('customDimensionsTab', lang)}
                        </button>
                      </div>
                    </div>

                    {(() => {
                      const curBeam = beamCategory === 'standard' 
                        ? beamProfiles.find(b => b.id === beamProfileId) || beamProfiles[0] 
                        : { h: Number(beamBuiltUp.h) || 200, b: Number(beamBuiltUp.b) || 100, tw: Number(beamBuiltUp.tw) || 6, tf: Number(beamBuiltUp.tf) || 8.5, r: 12 };
                      const curCol = colCategory === 'standard'
                        ? columnProfiles.find(c => c.id === columnProfileId) || columnProfiles[0]
                        : { h: Number(colBuiltUp.h) || 260, b: Number(colBuiltUp.b) || 260, tw: Number(colBuiltUp.tw) || 10, tf: Number(colBuiltUp.tf) || 12 };
                      const recAngle = getRecommendedAngle(
                        curBeam, 
                        fasteningMethod === 'welded' ? 0 : (boltDiameter || 16), 
                        curCol,
                        { Vu: shearForce, Pu: axialForce },
                        {
                          connectionMethod: fasteningMethod === 'welded' ? 'WELDED' : 'BOLTED',
                          fasteningMethod,
                          boltGrade: boltGrade || '8.8',
                          boltStandard: boltStandard || 'ISO',
                          fy: selectedMaterial?.fy || 240,
                          fu: selectedMaterial?.fu || 370
                        }
                      );
                      const recPlate = getRecommendedPlate(
                        curBeam, 
                        fasteningMethod === 'welded' ? 0 : (boltDiameter || 16),
                        { Vu: shearForce, Pu: axialForce },
                        {
                          connectionMethod: fasteningMethod === 'welded' ? 'WELDED' : 'BOLTED',
                          fasteningMethod,
                          fy: selectedMaterial?.fy || 240,
                          fu: selectedMaterial?.fu || 370
                        }
                      );

                      return (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-emerald-500/30 text-xs shadow-xs">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                              <Zap className="w-3.5 h-3.5 text-amber-500" />
                              <span>{lang === 'fa' ? 'انتخاب خودکار مقطع (AISC Manual Part 10):' : 'AISC Part 10 Recommended Section:'}</span>
                            </div>
                            <div className="text-[11px] text-slate-700 dark:text-slate-300 font-mono">
                              {fasteningMethod === 'welded' ? (
                                isAngleFamily 
                                  ? `${recAngle.profileName} | ${lang === 'fa' ? 'اتصال جوشی کارگاهی' : 'Welded Joint'} (a = ${recAngle.weldSize || 6}mm, L = ${recAngle.weldLength || recAngle.length}mm - ${lang === 'fa' ? 'فاقد پیچ' : 'No Bolts'})`
                                  : `${recPlate.profileName} | ${lang === 'fa' ? 'اتصال جوشی کارگاهی' : 'Welded Joint'} (a = ${recPlate.weldSize || 6}mm, L = ${recPlate.weldLength || recPlate.length}mm - ${lang === 'fa' ? 'فاقد پیچ' : 'No Bolts'})`
                              ) : (
                                isAngleFamily 
                                  ? `${recAngle.profileName} | ${recAngle.recommendedRows} ${lang === 'fa' ? 'ردیف پیچ' : 'bolt rows'} (T = ${recAngle.T.toFixed(0)}mm, L = ${recAngle.length}mm)`
                                  : `${recPlate.profileName} | ${recPlate.recommendedRows} ${lang === 'fa' ? 'ردیف پیچ' : 'bolt rows'} (L = ${recPlate.length}mm)`
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setIsAutoSelectEnabled(!isAutoSelectEnabled)}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                isAutoSelectEnabled
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                              title={lang === 'fa' ? 'رصد واکنشی تغییرات مقطع تیر' : 'Live reactive auto-select'}
                            >
                              {isAutoSelectEnabled ? <ToggleRight className="w-3.5 h-3.5 text-emerald-200" /> : <ToggleLeft className="w-3.5 h-3.5 text-slate-400" />}
                              <span>{isAutoSelectEnabled ? (lang === 'fa' ? 'رصد خودکار: فعال' : 'Auto-Sync: ON') : (lang === 'fa' ? 'رصد خودکار: خاموش' : 'Auto-Sync: OFF')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isAngleFamily) {
                                  setAngleCategory('standard');
                                  setAngleProfileId(recAngle.matchedProfile.id);
                                  if (fasteningMethod === 'welded') {
                                    if (recAngle.weldSize) setWeldSize(recAngle.weldSize);
                                    if (recAngle.weldLength) setWeldLength(recAngle.weldLength);
                                    setBoltRows(0);
                                    setBoltCols(0);
                                  } else {
                                    setBoltRows(recAngle.recommendedRows);
                                  }
                                  useProjectConnectionsStore.getState().updateConnectionInputs({
                                    angleProfile: recAngle.profileName,
                                    angleProfileId: recAngle.matchedProfile.id,
                                    angleThickness: recAngle.thickness,
                                    angleLength: recAngle.length,
                                    boltRows: fasteningMethod === 'welded' ? 0 : recAngle.recommendedRows,
                                    boltCols: fasteningMethod === 'welded' ? 0 : 1,
                                    weldSize: recAngle.weldSize,
                                    weldLength: recAngle.weldLength
                                  });
                                } else {
                                  setPlateCategory('standard');
                                  setPlateProfileId(recPlate.matchedProfile.id);
                                  if (fasteningMethod === 'welded') {
                                    if (recPlate.weldSize) setWeldSize(recPlate.weldSize);
                                    if (recPlate.weldLength) setWeldLength(recPlate.weldLength);
                                    setBoltRows(0);
                                    setBoltCols(0);
                                  } else {
                                    setBoltRows(recPlate.recommendedRows);
                                  }
                                  useProjectConnectionsStore.getState().updateConnectionInputs({
                                    plateProfile: recPlate.profileName,
                                    plateProfileId: recPlate.matchedProfile.id,
                                    plateThickness: recPlate.thickness,
                                    plateLength: recPlate.length,
                                    boltRows: fasteningMethod === 'welded' ? 0 : recPlate.recommendedRows,
                                    boltCols: fasteningMethod === 'welded' ? 0 : 1,
                                    weldSize: recPlate.weldSize,
                                    weldLength: recPlate.weldLength
                                  });
                                }
                              }}
                              className="px-3 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-amber-300 rounded-lg font-bold text-[11px] shadow-sm transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-amber-300" />
                              <span>{lang === 'fa' ? 'اعمال دستی' : 'Apply'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {isAngleFamily ? (
                      angleCategory === 'standard' ? (
                        <div>
                          <label className={labelClass}>{profileTitle}</label>
                          <select
                            value={angleProfileId}
                            onChange={e => setAngleProfileId(e.target.value)}
                            className={inputClass}
                          >
                            {angleProfiles.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.h}x{p.b}x{p.tw})</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <CustomProfileEditor
                          target="angle"
                          value={angleCustom}
                          onChange={setAngleCustom}
                          lang={lang}
                        />
                      )
                    ) : (
                      plateCategory === 'standard' ? (
                        <div>
                          <label className={labelClass}>{t('plateSection', lang)}</label>
                          <select
                            value={plateProfileId}
                            onChange={e => setPlateProfileId(e.target.value)}
                            className={inputClass}
                          >
                            {plateProfiles.map(p => (
                              <option key={p.id} value={p.id}>{p.name} (t = {p.tw}mm, L = {p.h}mm)</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <CustomProfileEditor
                          target="plate"
                          value={plateCustom}
                          onChange={setPlateCustom}
                          lang={lang}
                        />
                      )
                    )}

                    <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-lg border border-blue-100 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-200 space-y-1">
                      <p className="font-bold">{t('practicalNote', lang)}</p>
                      <p className="text-[11px] leading-relaxed opacity-90">
                        {t('autoDesignNoteBody', lang)} ({shearForce} kN)
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
            )}
          </div>
        )}
      </div>

      {/* Action Footer Bar - Tactile Steel Plate */}
      <div className="bg-[#e4e8ef] dark:bg-slate-900 p-4 md:p-6 border-t border-[#b8bdc7] dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-inner">
        {/* Step Navigation Controls */}
        <div className="flex items-center gap-2">
          {activeStep > 1 && (
            <button
              type="button"
              onClick={() => setActiveStep((activeStep - 1) as any)}
              className="px-4 py-2.5 text-xs font-bold btn-tactile-steel rounded-xl"
            >
              {t('prevStep', lang)}
            </button>
          )}
          {activeStep < 4 && (
            <button
              type="button"
              onClick={() => setActiveStep((activeStep + 1) as any)}
              className="px-4 py-2.5 text-xs font-bold btn-tactile-steel rounded-xl text-[#333333]"
            >
              {t('nextStep', lang)}
            </button>
          )}
        </div>

        {/* Primary Action Buttons: Check vs Design */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Button 1: Check Connection (Tactile Metallic Steel) */}
          <button
            type="button"
            onClick={() => onRunAction('check')}
            disabled={isCalculating}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold btn-tactile-steel cursor-pointer"
          >
            <Play className="w-4 h-4 text-[#707070] fill-current" />
            <span>{t('checkConnectionBtn', lang)}</span>
          </button>

          {/* Button 2: Auto Design Connection (Tactile Rich Gold) */}
          <button
            type="button"
            onClick={() => onRunAction('design')}
            disabled={isCalculating}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-bold btn-tactile-gold cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#8C7326]" />
            <span>{t('autoDesignBtn', lang)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
