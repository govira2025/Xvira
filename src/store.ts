import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AppMode, ColorSettings, ConnectionType, ConnectionFamily, FasteningMethod, DesignMethod, Language, ThemeColor, DesignCode, BuiltUpProfileData, Profile, ProjectMetadata, ConnectionCategory, BasePlateLoadingType, AnchorBoltGrade, BracingArrangement, BracingJointLocation, BraceSectionType, CompositeSectionConfig } from './types';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts } from './data';
import { LoadCombination, defaultLoadCombinations } from './loadCombinations';
import { UnitSystem } from './utils/unitConverter';
import { ForceUnit, MomentUnit, StressUnit, LengthUnit } from './utils/engineeringUnits';
import { getRecommendedAngle, getRecommendedPlate, getRecommendedBasePlate, getRecommendedGussetPlate } from './core/calculations/autoSectionSelector';

export const defaultProjectMetadata: ProjectMetadata = {
  projectName: 'پروژه سازه اسکلت فولادی ساختمانی',
  dossierNumber: 'ENG-1403-9821',
  clientName: 'شرکت مهندسی و ساختمانی توسعه پایدار',
  engineerName: 'مهندس محاسب سازه',
  checkerName: 'مهندس ناظر هماهنگ‌کننده',
  date: new Date().toLocaleDateString('fa-IR'),
  notes: 'طراحی اتصال بر اساس آیین‌نامه AISC 360-16 و مبحث دهم مقررات ملی ساختمان ایران',
  showStampAndSignature: true,
};

export const defaultSavedCustomProfiles: Profile[] = [
  { id: 'custom-box-300-12', name: 'BOX 300x300x12', category: 'built-up', type: 'Box', h: 300, b: 300, tw: 12, tf: 12 },
  { id: 'custom-box-400-15', name: 'BOX 400x400x15', category: 'built-up', type: 'Box', h: 400, b: 400, tw: 15, tf: 15 },
  { id: 'custom-box-350-10-15', name: 'BOX 350x350x10x15', category: 'built-up', type: 'Box', h: 350, b: 350, tw: 10, tf: 15 },
  { id: 'custom-pg-400-200-8-12', name: 'PG 400x200x8x12', category: 'built-up', type: 'PlateGirder', h: 400, b: 200, tw: 8, tf: 12 },
  { id: 'custom-pg-500-200-10-15', name: 'PG 500x200x10x15', category: 'built-up', type: 'PlateGirder', h: 500, b: 200, tw: 10, tf: 15 },
  { id: 'custom-2unp-200', name: '2UNP 200 (Boxed)', category: 'built-up', type: '2UNP', h: 200, b: 150, tw: 8.5, tf: 11.5 },
];

interface AppState {
  lang: Language; setLang: (v: Language) => void;
  themeColor: ThemeColor; setThemeColor: (v: ThemeColor) => void;
  fontFamily: string; setFontFamily: (v: string) => void;
  showSettings: boolean; setShowSettings: (v: boolean) => void;
  showLoadModal: boolean; setShowLoadModal: (v: boolean) => void;
  showProjectModal: boolean; setShowProjectModal: (v: boolean) => void;
  showEtabsModal: boolean; setShowEtabsModal: (v: boolean) => void;
  projectMetadata: ProjectMetadata; setProjectMetadata: (v: Partial<ProjectMetadata>) => void;
  viewTab: '3d' | '2d' | 'report'; setViewTab: (v: '3d' | '2d' | 'report') => void;
  
  appMode: AppMode; setAppMode: (v: AppMode) => void;
  connectionCategory: ConnectionCategory; setConnectionCategory: (v: ConnectionCategory) => void;
  momentConnectionType: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS'; setMomentConnectionType: (v: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS') => void;
  momentForce: number; setMomentForce: (v: number) => void;

  // Workflow & Viewport Navigation
  activeMainView: 'INPUTS' | 'RESULTS'; setActiveMainView: (v: 'INPUTS' | 'RESULTS') => void;
  workflowStage: 'input' | 'results'; setWorkflowStage: (v: 'input' | 'results') => void;
  currentWizardStep: 1 | 2 | 3 | 4; setCurrentWizardStep: (step: 1 | 2 | 3 | 4) => void;

  // Toast Notification System
  toastNotification: { message: string; type?: 'success' | 'info' | 'warning'; id: number } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'warning') => void;
  clearToast: () => void;

  // Base Plate State
  basePlateLoadingType: BasePlateLoadingType; setBasePlateLoadingType: (v: BasePlateLoadingType) => void;
  basePlateConcreteFc: number; setBasePlateConcreteFc: (v: number) => void;
  basePlatePedestalB: number; setBasePlatePedestalB: (v: number) => void;
  basePlatePedestalN: number; setBasePlatePedestalN: (v: number) => void;
  basePlateGroutThickness: number; setBasePlateGroutThickness: (v: number) => void;
  basePlateB: number; setBasePlateB: (v: number) => void;
  basePlateN: number; setBasePlateN: (v: number) => void;
  basePlateTp: number; setBasePlateTp: (v: number) => void;
  anchorBoltGrade: AnchorBoltGrade; setAnchorBoltGrade: (v: AnchorBoltGrade) => void;
  anchorBoltDiameter: number; setAnchorBoltDiameter: (v: number) => void;
  anchorBoltCount: 4 | 6 | 8; setAnchorBoltCount: (v: 4 | 6 | 8) => void;
  anchorEdgeDistance: number; setAnchorEdgeDistance: (v: number) => void;
  anchorSpacingX: number; setAnchorSpacingX: (v: number) => void;
  anchorSpacingY: number; setAnchorSpacingY: (v: number) => void;
  basePlateMomentY: number; setBasePlateMomentY: (v: number) => void;
  basePlateWeldSize: number; setBasePlateWeldSize: (v: number) => void;

  // Bracing Connection Matrix State
  bracingJointLocation: BracingJointLocation; setBracingJointLocation: (v: BracingJointLocation) => void;
  bracingArrangement: BracingArrangement; setBracingArrangement: (v: BracingArrangement) => void;
  braceSectionType: BraceSectionType; setBraceSectionType: (v: BraceSectionType) => void;
  braceProfileName: string; setBraceProfileName: (v: string) => void;
  braceWidth: number; setBraceWidth: (v: number) => void;
  braceHeight: number; setBraceHeight: (v: number) => void;
  braceThickness: number; setBraceThickness: (v: number) => void;
  braceAngle: number; setBraceAngle: (v: number) => void;
  braceTensionForce: number; setBraceTensionForce: (v: number) => void;
  braceCompressionForce: number; setBraceCompressionForce: (v: number) => void;

  // Chevron Mid-Span Dual-Brace Fields
  chevronType: 'inverted_v' | 'v_brace'; setChevronType: (v: 'inverted_v' | 'v_brace') => void;
  braceAngleLeft: number; setBraceAngleLeft: (v: number) => void;
  braceAngleRight: number; setBraceAngleRight: (v: number) => void;
  braceTensionForceLeft: number; setBraceTensionForceLeft: (v: number) => void;
  braceCompressionForceLeft: number; setBraceCompressionForceLeft: (v: number) => void;
  braceTensionForceRight: number; setBraceTensionForceRight: (v: number) => void;
  braceCompressionForceRight: number; setBraceCompressionForceRight: (v: number) => void;

  // EBF Link Fields
  ebfLinkLength: number; setEbfLinkLength: (v: number) => void;
  ebfLinkType: 'shear' | 'flexural' | 'intermediate'; setEbfLinkType: (v: 'shear' | 'flexural' | 'intermediate') => void;
  ebfStiffenerCount: number; setEbfStiffenerCount: (v: number) => void;
  ebfStiffenerThickness: number; setEbfStiffenerThickness: (v: number) => void;
  ebfStiffenerSpacing: number; setEbfStiffenerSpacing: (v: number) => void;

  // X-Brace Center Plate
  xBracePlateLength: number; setXBracePlateLength: (v: number) => void;
  xBracePlateWidth: number; setXBracePlateWidth: (v: number) => void;

  gussetThickness: number; setGussetThickness: (v: number) => void;
  gussetBeamLength: number; setGussetBeamLength: (v: number) => void;
  gussetColumnLength: number; setGussetColumnLength: (v: number) => void;
  gussetFreeEdgeLength: number; setGussetFreeEdgeLength: (v: number) => void;
  gussetBasePlateWeldSize: number; setGussetBasePlateWeldSize: (v: number) => void;
  braceFasteningMethod: FasteningMethod; setBraceFasteningMethod: (v: FasteningMethod) => void;
  braceWeldSize: number; setBraceWeldSize: (v: number) => void;
  braceWeldLength: number; setBraceWeldLength: (v: number) => void;
  braceBoltDiameter: number; setBraceBoltDiameter: (v: number) => void;
  braceBoltGrade: string; setBraceBoltGrade: (v: string) => void;
  braceBoltRows: number; setBraceBoltRows: (v: number) => void;
  braceBoltCols: number; setBraceBoltCols: (v: number) => void;
  gussetBeamWeldSize: number; setGussetBeamWeldSize: (v: number) => void;
  gussetColumnWeldSize: number; setGussetColumnWeldSize: (v: number) => void;

  // Member Splice State
  spliceType: 'column_splice' | 'beam_splice'; setSpliceType: (v: 'column_splice' | 'beam_splice') => void;
  spliceDetailingType: 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp'; setSpliceDetailingType: (v: 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp') => void;
  upperColCategory: 'standard' | 'built-up'; setUpperColCategory: (v: 'standard' | 'built-up') => void;
  upperColType: string; setUpperColType: (v: string) => void;
  upperColumnProfileId: string; setUpperColumnProfileId: (v: string) => void;
  upperColBuiltUp: BuiltUpProfileData; setUpperColBuiltUp: (v: BuiltUpProfileData) => void;
  flangePlateThickness: number; setFlangePlateThickness: (v: number) => void;
  flangePlateWidth: number; setFlangePlateWidth: (v: number) => void;
  flangePlateLength: number; setFlangePlateLength: (v: number) => void;
  flangeBoltGrade: string; setFlangeBoltGrade: (v: string) => void;
  flangeBoltDiameter: number; setFlangeBoltDiameter: (v: number) => void;
  flangeBoltRows: number; setFlangeBoltRows: (v: number) => void;
  flangeBoltCols: number; setFlangeBoltCols: (v: number) => void;
  webPlateThickness: number; setWebPlateThickness: (v: number) => void;
  webPlateHeight: number; setWebPlateHeight: (v: number) => void;
  webPlateLength: number; setWebPlateLength: (v: number) => void;
  webBoltGrade: string; setWebBoltGrade: (v: string) => void;
  webBoltDiameter: number; setWebBoltDiameter: (v: number) => void;
  webBoltRows: number; setWebBoltRows: (v: number) => void;
  webBoltCols: number; setWebBoltCols: (v: number) => void;
  ratHoleRadius: number; setRatHoleRadius: (v: number) => void;
  ratHoleLength: number; setRatHoleLength: (v: number) => void;

  // Bolted End-Plate State (AISC 358 Moment Connection)
  endPlateType: '4E' | '4ES' | '8ES' | 'flush'; setEndPlateType: (v: '4E' | '4ES' | '8ES' | 'flush') => void;
  endPlateThickness: number; setEndPlateThickness: (v: number) => void;
  endPlateWidth: number; setEndPlateWidth: (v: number) => void;
  endPlateHeight: number; setEndPlateHeight: (v: number) => void;
  endPlateExtension: number; setEndPlateExtension: (v: number) => void;
  endPlateBoltGrade: string; setEndPlateBoltGrade: (v: string) => void;
  endPlateBoltDiameter: number; setEndPlateBoltDiameter: (v: number) => void;
  boltPitchPf: number; setBoltPitchPf: (v: number) => void;
  boltGaugeG: number; setBoltGaugeG: (v: number) => void;
  boltPitchPb: number; setBoltPitchPb: (v: number) => void;
  endPlateFlangeWeldType: 'CJP' | 'fillet'; setEndPlateFlangeWeldType: (v: 'CJP' | 'fillet') => void;
  endPlateFlangeWeldSize: number; setEndPlateFlangeWeldSize: (v: number) => void;
  endPlateWebWeldSize: number; setEndPlateWebWeldSize: (v: number) => void;

  // RBS (Reduced Beam Section / Dog-Bone) State (AISC 358 Chapter 5)
  rbsA: number; setRbsA: (v: number) => void;
  rbsB: number; setRbsB: (v: number) => void;
  rbsC: number; setRbsC: (v: number) => void;
  rbsWebConnectionType: 'bolted_shear_tab' | 'welded_cjp'; setRbsWebConnectionType: (v: 'bolted_shear_tab' | 'welded_cjp') => void;
  hasContinuityPlates: boolean; setHasContinuityPlates: (v: boolean) => void;
  continuityPlateThickness: number; setContinuityPlateThickness: (v: number) => void;
  hasWebDoubler: boolean; setHasWebDoubler: (v: boolean) => void;
  webDoublerThickness: number; setWebDoublerThickness: (v: number) => void;

  connectionType: ConnectionType; setConnectionType: (v: ConnectionType) => void;
  connectionFamily: ConnectionFamily; setConnectionFamily: (v: ConnectionFamily) => void;
  fasteningMethod: FasteningMethod; setFasteningMethod: (v: FasteningMethod) => void;
  designCode: DesignCode; setDesignCode: (v: DesignCode) => void;
  designMethod: DesignMethod; setDesignMethod: (v: DesignMethod) => void;
  unitSystem: UnitSystem; setUnitSystem: (v: UnitSystem) => void;
  forceUnit: ForceUnit; setForceUnit: (v: ForceUnit) => void;
  momentUnit: MomentUnit; setMomentUnit: (v: MomentUnit) => void;
  stressUnit: StressUnit; setStressUnit: (v: StressUnit) => void;
  lengthUnit: LengthUnit; setLengthUnit: (v: LengthUnit) => void;
  
  shearForceMode: 'manual' | 'max_capacity'; setShearForceMode: (v: 'manual' | 'max_capacity') => void;
  shearForce: number; setShearForce: (v: number) => void;
  axialForce: number; setAxialForce: (v: number) => void;
  seismicSystem: 'none' | 'OMF' | 'IMF' | 'SMF'; setSeismicSystem: (v: 'none' | 'OMF' | 'IMF' | 'SMF') => void;

  useLoadCombinations: boolean; setUseLoadCombinations: (v: boolean) => void;
  loadCombinations: LoadCombination[]; setLoadCombinations: (v: LoadCombination[]) => void;
  addLoadCombination: (combo: LoadCombination) => void;
  removeLoadCombination: (id: string) => void;

  colCategory: 'standard' | 'built-up'; setColCategory: (v: 'standard' | 'built-up') => void;
  colFamily: string; setColFamily: (v: string) => void;
  colType: string; setColType: (v: string) => void;
  columnProfileId: string; setColumnProfileId: (v: string) => void;
  colBuiltUp: BuiltUpProfileData; setColBuiltUp: (v: BuiltUpProfileData) => void;
  colCompositeConfig: CompositeSectionConfig; setColCompositeConfig: (v: Partial<CompositeSectionConfig>) => void;

  beamCategory: 'standard' | 'built-up'; setBeamCategory: (v: 'standard' | 'built-up') => void;
  beamFamily: string; setBeamFamily: (v: string) => void;
  beamType: string; setBeamType: (v: string) => void;
  beamProfileId: string; setBeamProfileId: (v: string) => void;
  beamBuiltUp: BuiltUpProfileData; setBeamBuiltUp: (v: BuiltUpProfileData) => void;
  beamCompositeConfig: CompositeSectionConfig; setBeamCompositeConfig: (v: Partial<CompositeSectionConfig>) => void;

  angleCategory: 'standard' | 'built-up'; setAngleCategory: (v: 'standard' | 'built-up') => void;
  angleFamily: 'Equal' | 'Unequal'; setAngleFamily: (v: 'Equal' | 'Unequal') => void;
  angleProfileId: string; setAngleProfileId: (v: string) => void;
  angleCustom: { h: number; b: number; t: number; name?: string }; setAngleCustom: (v: { h: number; b: number; t: number; name?: string }) => void;

  plateCategory: 'standard' | 'built-up'; setPlateCategory: (v: 'standard' | 'built-up') => void;
  plateProfileId: string; setPlateProfileId: (v: string) => void;
  plateCustom: { h: number; b: number; t: number; name?: string }; setPlateCustom: (v: { h: number; b: number; t: number; name?: string }) => void;

  savedCustomProfiles: Profile[];
  saveCustomProfile: (profile: Profile) => void;
  deleteCustomProfile: (id: string) => void;
  
  materialId: string; setMaterialId: (v: string) => void;
  electrodeId: string; setElectrodeId: (v: string) => void;

  boltStandard: string; setBoltStandard: (v: string) => void;
  boltGrade: string; setBoltGrade: (v: string) => void;
  boltDiameter: number; setBoltDiameter: (v: number) => void;
  boltId: string; setBoltId: (v: string) => void;
  boltRows: number; setBoltRows: (v: number) => void;
  boltCols: number; setBoltCols: (v: number) => void;
  spacingMode: 'auto' | 'manual'; setSpacingMode: (v: 'auto' | 'manual') => void;
  boltSpacing: number; setBoltSpacing: (v: number) => void;
  edgeDistance: number; setEdgeDistance: (v: number) => void;
  weldSize: number; setWeldSize: (v: number) => void;
  weldLength: number; setWeldLength: (v: number) => void;
  colors: ColorSettings; setColors: (v: ColorSettings) => void;
  threadsCondition: any; setThreadsCondition: (v: any) => void;
  boltType: any; setBoltType: (v: any) => void;
  beamCopeType: any; setBeamCopeType: (v: any) => void;
  copeDetails: any; setCopeDetails: (v: any) => void;

  // Auto Selection State
  isAutoSelecting: boolean;
  autoSelectSummary: string;
  autoConfigureConnectingElement: () => void;
}

export const useAppStore = create<AppState>()(persist((set, get) => ({
  lang: (typeof window !== 'undefined' ? localStorage.getItem('steeljoint_lang') as Language : null) || 'fa',
  setLang: (v) => set({ lang: v }),
  
  themeColor: (typeof window !== 'undefined' ? localStorage.getItem('steeljoint_theme') as ThemeColor : null) || 'blue',
  setThemeColor: (v) => set({ themeColor: v }),
  
  fontFamily: (typeof window !== 'undefined' ? localStorage.getItem('steeljoint_font') : null) || 'sans',
  setFontFamily: (v) => set({ fontFamily: v }),
  
  showSettings: false, setShowSettings: (v) => set({ showSettings: v }),
  showLoadModal: false, setShowLoadModal: (v) => set({ showLoadModal: v }),
  showProjectModal: false, setShowProjectModal: (v) => set({ showProjectModal: v }),
  showEtabsModal: false, setShowEtabsModal: (v) => set({ showEtabsModal: v }),
  projectMetadata: defaultProjectMetadata,
  setProjectMetadata: (v) => set((s) => ({ projectMetadata: { ...s.projectMetadata, ...v } })),
  viewTab: '3d', setViewTab: (v) => set({ viewTab: v }),
  
  appMode: 'check', setAppMode: (v) => set({ appMode: v }),
  
  connectionCategory: 'shear', 
  setConnectionCategory: (v) => set(() => ({
    connectionCategory: v,
    ...(v === 'shear' ? { momentForce: 0 } : {})
  })),
  momentConnectionType: 'BFP', setMomentConnectionType: (v) => set({ momentConnectionType: v }),
  momentForce: 0, 
  setMomentForce: (v) => set((s) => ({
    momentForce: s.connectionCategory === 'shear' ? 0 : v
  })),
  
  // Base Plate Initial State
  basePlateLoadingType: 'axial_moment', setBasePlateLoadingType: (v) => set({ basePlateLoadingType: v }),
  basePlateConcreteFc: 30, setBasePlateConcreteFc: (v) => set({ basePlateConcreteFc: v }),
  basePlatePedestalB: 700, setBasePlatePedestalB: (v) => set({ basePlatePedestalB: v }),
  basePlatePedestalN: 700, setBasePlatePedestalN: (v) => set({ basePlatePedestalN: v }),
  basePlateGroutThickness: 30, setBasePlateGroutThickness: (v) => set({ basePlateGroutThickness: v }),
  basePlateB: 500, setBasePlateB: (v) => set({ basePlateB: v }),
  basePlateN: 500, setBasePlateN: (v) => set({ basePlateN: v }),
  basePlateTp: 30, setBasePlateTp: (v) => set({ basePlateTp: v }),
  anchorBoltGrade: 'F1554_55', setAnchorBoltGrade: (v) => set({ anchorBoltGrade: v }),
  anchorBoltDiameter: 24, setAnchorBoltDiameter: (v) => set({ anchorBoltDiameter: v }),
  anchorBoltCount: 4, setAnchorBoltCount: (v) => set({ anchorBoltCount: v }),
  anchorEdgeDistance: 60, setAnchorEdgeDistance: (v) => set({ anchorEdgeDistance: v }),
  anchorSpacingX: 380, setAnchorSpacingX: (v) => set({ anchorSpacingX: v }),
  anchorSpacingY: 380, setAnchorSpacingY: (v) => set({ anchorSpacingY: v }),
  basePlateMomentY: 0, setBasePlateMomentY: (v) => set({ basePlateMomentY: v }),
  basePlateWeldSize: 8, setBasePlateWeldSize: (v) => set({ basePlateWeldSize: v }),

  // Bracing Connection Matrix Initial State
  bracingJointLocation: 'beam_column_corner', setBracingJointLocation: (v) => set({ bracingJointLocation: v }),
  bracingArrangement: 'corner', setBracingArrangement: (v) => set({ bracingArrangement: v }),
  braceSectionType: '2UNP', setBraceSectionType: (v) => set({ braceSectionType: v }),
  braceProfileName: '2UNP 160', setBraceProfileName: (v) => set({ braceProfileName: v }),
  braceWidth: 160, setBraceWidth: (v) => set({ braceWidth: v }),
  braceHeight: 160, setBraceHeight: (v) => set({ braceHeight: v }),
  braceThickness: 10.5, setBraceThickness: (v) => set({ braceThickness: v }),
  braceAngle: 45, setBraceAngle: (v) => set({ braceAngle: v }),
  braceTensionForce: 350, setBraceTensionForce: (v) => set({ braceTensionForce: v }),
  braceCompressionForce: 420, setBraceCompressionForce: (v) => set({ braceCompressionForce: v }),

  // Chevron Mid-Span Dual-Brace Fields
  chevronType: 'inverted_v', setChevronType: (v) => set({ chevronType: v }),
  braceAngleLeft: 45, setBraceAngleLeft: (v) => set({ braceAngleLeft: v }),
  braceAngleRight: 45, setBraceAngleRight: (v) => set({ braceAngleRight: v }),
  braceTensionForceLeft: 350, setBraceTensionForceLeft: (v) => set({ braceTensionForceLeft: v }),
  braceCompressionForceLeft: 420, setBraceCompressionForceLeft: (v) => set({ braceCompressionForceLeft: v }),
  braceTensionForceRight: 350, setBraceTensionForceRight: (v) => set({ braceTensionForceRight: v }),
  braceCompressionForceRight: 420, setBraceCompressionForceRight: (v) => set({ braceCompressionForceRight: v }),

  // EBF Link Fields
  ebfLinkLength: 700, setEbfLinkLength: (v) => set({ ebfLinkLength: v }),
  ebfLinkType: 'shear', setEbfLinkType: (v) => set({ ebfLinkType: v }),
  ebfStiffenerCount: 2, setEbfStiffenerCount: (v) => set({ ebfStiffenerCount: v }),
  ebfStiffenerThickness: 12, setEbfStiffenerThickness: (v) => set({ ebfStiffenerThickness: v }),
  ebfStiffenerSpacing: 200, setEbfStiffenerSpacing: (v) => set({ ebfStiffenerSpacing: v }),

  // X-Brace Center Plate
  xBracePlateLength: 450, setXBracePlateLength: (v) => set({ xBracePlateLength: v }),
  xBracePlateWidth: 450, setXBracePlateWidth: (v) => set({ xBracePlateWidth: v }),

  gussetThickness: 15, setGussetThickness: (v) => set({ gussetThickness: v }),
  gussetBeamLength: 450, setGussetBeamLength: (v) => set({ gussetBeamLength: v }),
  gussetColumnLength: 500, setGussetColumnLength: (v) => set({ gussetColumnLength: v }),
  gussetFreeEdgeLength: 380, setGussetFreeEdgeLength: (v) => set({ gussetFreeEdgeLength: v }),
  gussetBasePlateWeldSize: 8, setGussetBasePlateWeldSize: (v) => set({ gussetBasePlateWeldSize: v }),
  braceFasteningMethod: 'welded', setBraceFasteningMethod: (v) => set({ braceFasteningMethod: v }),
  braceWeldSize: 8, setBraceWeldSize: (v) => set({ braceWeldSize: v }),
  braceWeldLength: 250, setBraceWeldLength: (v) => set({ braceWeldLength: v }),
  braceBoltDiameter: 20, setBraceBoltDiameter: (v) => set({ braceBoltDiameter: v }),
  braceBoltGrade: '8.8', setBraceBoltGrade: (v) => set({ braceBoltGrade: v }),
  braceBoltRows: 4, setBraceBoltRows: (v) => set({ braceBoltRows: v }),
  braceBoltCols: 2, setBraceBoltCols: (v) => set({ braceBoltCols: v }),
  gussetBeamWeldSize: 8, setGussetBeamWeldSize: (v) => set({ gussetBeamWeldSize: v }),
  gussetColumnWeldSize: 8, setGussetColumnWeldSize: (v) => set({ gussetColumnWeldSize: v }),

  // Member Splice Initial State
  spliceType: 'column_splice', setSpliceType: (v) => set({ spliceType: v }),
  spliceDetailingType: 'bolted_cover_plates', setSpliceDetailingType: (v) => set({ spliceDetailingType: v }),
  upperColCategory: 'standard', setUpperColCategory: (v) => set({ upperColCategory: v }),
  upperColType: 'IPE', setUpperColType: (v) => set({ upperColType: v }),
  upperColumnProfileId: 'ipe200', setUpperColumnProfileId: (v) => set({ upperColumnProfileId: v }),
  upperColBuiltUp: { shape: 'Box', h: 250, b: 250, tw: 10, tf: 10, name: 'BOX 250x250x10' }, setUpperColBuiltUp: (v) => set({ upperColBuiltUp: v }),
  flangePlateThickness: 15, setFlangePlateThickness: (v) => set({ flangePlateThickness: v }),
  flangePlateWidth: 180, setFlangePlateWidth: (v) => set({ flangePlateWidth: v }),
  flangePlateLength: 400, setFlangePlateLength: (v) => set({ flangePlateLength: v }),
  flangeBoltGrade: '8.8', setFlangeBoltGrade: (v) => set({ flangeBoltGrade: v }),
  flangeBoltDiameter: 20, setFlangeBoltDiameter: (v) => set({ flangeBoltDiameter: v }),
  flangeBoltRows: 4, setFlangeBoltRows: (v) => set({ flangeBoltRows: v }),
  flangeBoltCols: 2, setFlangeBoltCols: (v) => set({ flangeBoltCols: v }),
  webPlateThickness: 10, setWebPlateThickness: (v) => set({ webPlateThickness: v }),
  webPlateHeight: 220, setWebPlateHeight: (v) => set({ webPlateHeight: v }),
  webPlateLength: 200, setWebPlateLength: (v) => set({ webPlateLength: v }),
  webBoltGrade: '8.8', setWebBoltGrade: (v) => set({ webBoltGrade: v }),
  webBoltDiameter: 16, setWebBoltDiameter: (v) => set({ webBoltDiameter: v }),
  webBoltRows: 3, setWebBoltRows: (v) => set({ webBoltRows: v }),
  webBoltCols: 2, setWebBoltCols: (v) => set({ webBoltCols: v }),
  ratHoleRadius: 12, setRatHoleRadius: (v) => set({ ratHoleRadius: v }),
  ratHoleLength: 35, setRatHoleLength: (v) => set({ ratHoleLength: v }),

  // Bolted End-Plate Initial State (AISC 358 Moment Connection)
  endPlateType: '4E', setEndPlateType: (v) => set({ endPlateType: v }),
  endPlateThickness: 25, setEndPlateThickness: (v) => set({ endPlateThickness: v }),
  endPlateWidth: 250, setEndPlateWidth: (v) => set({ endPlateWidth: v }),
  endPlateHeight: 520, setEndPlateHeight: (v) => set({ endPlateHeight: v }),
  endPlateExtension: 60, setEndPlateExtension: (v) => set({ endPlateExtension: v }),
  endPlateBoltGrade: 'A325', setEndPlateBoltGrade: (v) => set({ endPlateBoltGrade: v }),
  endPlateBoltDiameter: 24, setEndPlateBoltDiameter: (v) => set({ endPlateBoltDiameter: v }),
  boltPitchPf: 50, setBoltPitchPf: (v) => set({ boltPitchPf: v }),
  boltGaugeG: 120, setBoltGaugeG: (v) => set({ boltGaugeG: v }),
  boltPitchPb: 80, setBoltPitchPb: (v) => set({ boltPitchPb: v }),
  endPlateFlangeWeldType: 'fillet', setEndPlateFlangeWeldType: (v) => set({ endPlateFlangeWeldType: v }),
  endPlateFlangeWeldSize: 12, setEndPlateFlangeWeldSize: (v) => set({ endPlateFlangeWeldSize: v }),
  endPlateWebWeldSize: 8, setEndPlateWebWeldSize: (v) => set({ endPlateWebWeldSize: v }),

  // RBS (Reduced Beam Section) Initial State
  rbsA: 110, setRbsA: (v) => set({ rbsA: v }),
  rbsB: 240, setRbsB: (v) => set({ rbsB: v }),
  rbsC: 35, setRbsC: (v) => set({ rbsC: v }),
  rbsWebConnectionType: 'bolted_shear_tab', setRbsWebConnectionType: (v) => set({ rbsWebConnectionType: v }),
  hasContinuityPlates: true, setHasContinuityPlates: (v) => set({ hasContinuityPlates: v }),
  continuityPlateThickness: 12, setContinuityPlateThickness: (v) => set({ continuityPlateThickness: v }),
  hasWebDoubler: false, setHasWebDoubler: (v) => set({ hasWebDoubler: v }),
  webDoublerThickness: 10, setWebDoublerThickness: (v) => set({ webDoublerThickness: v }),
  
  connectionType: 'beam-column', setConnectionType: (v) => set({ connectionType: v }),
  connectionFamily: 'double_angle', setConnectionFamily: (v) => set({ connectionFamily: v }),
  fasteningMethod: 'bolted', setFasteningMethod: (v) => set({ fasteningMethod: v }),
  designCode: 'AISC',
  setDesignCode: (v) => set({ designCode: v }),
  designMethod: 'LRFD', setDesignMethod: (v) => set({ designMethod: v }),
  unitSystem: (typeof window !== 'undefined' && (JSON.parse(localStorage.getItem('xvira-preferences') || '{}').unitSystem === 'imperial')) ? 'imperial' : 'metric',
  setUnitSystem: (v) => {
    set({ unitSystem: v });
    try {
      const raw = localStorage.getItem('xvira-preferences');
      const existing = raw ? JSON.parse(raw) : {};
      localStorage.setItem('xvira-preferences', JSON.stringify({ ...existing, unitSystem: v }));
    } catch (e) {
      console.warn(e);
    }
  },
  forceUnit: 'kN',
  setForceUnit: (v) => set({ forceUnit: v }),
  momentUnit: 'kNm',
  setMomentUnit: (v) => set({ momentUnit: v }),
  stressUnit: 'MPa',
  setStressUnit: (v) => set({ stressUnit: v }),
  lengthUnit: 'mm',
  setLengthUnit: (v) => set({ lengthUnit: v }),
  
  shearForceMode: 'manual', setShearForceMode: (v) => set({ shearForceMode: v }),
  shearForce: 100, setShearForce: (v) => set({ shearForce: v }),
  axialForce: 0, setAxialForce: (v) => set({ axialForce: v }),
  seismicSystem: 'none', setSeismicSystem: (v) => set({ seismicSystem: v }),

  useLoadCombinations: false,
  setUseLoadCombinations: (v) => set({ useLoadCombinations: v }),
  loadCombinations: defaultLoadCombinations,
  setLoadCombinations: (v) => set({ loadCombinations: v }),
  addLoadCombination: (combo) => set((s) => ({ loadCombinations: [...s.loadCombinations, combo] })),
  removeLoadCombination: (id) => set((s) => ({ loadCombinations: s.loadCombinations.filter(c => c.id !== id) })),

  colCategory: 'standard', setColCategory: (v) => set({ colCategory: v }),
  colFamily: 'IPE', setColFamily: (v) => set({ colFamily: v }),
  colType: 'IPE', setColType: (v) => set({ colType: v }),
  columnProfileId: 'ipe200',
  setColumnProfileId: (v) => set({ columnProfileId: v }),
  colBuiltUp: { shape: 'Box', h: 300, b: 300, tw: 12, tf: 12, name: 'BOX 300x300x12' }, setColBuiltUp: (v) => set({ colBuiltUp: v }),
  colCompositeConfig: {
    arrangement: 'touching',
    gap: 100,
    hasCoverPlates: false,
    coverPlateWidth: 300,
    coverPlateThickness: 12,
    battenWidth: 150,
    battenThickness: 10,
    weldLegSize: 6,
  },
  setColCompositeConfig: (v) => set((s) => ({ colCompositeConfig: { ...s.colCompositeConfig, ...v } })),

  beamCategory: 'standard', setBeamCategory: (v) => set({ beamCategory: v }),
  beamFamily: 'IPE', setBeamFamily: (v) => set({ beamFamily: v }),
  beamType: 'IPE', setBeamType: (v) => set({ beamType: v }),
  beamProfileId: 'ipe200',
  setBeamProfileId: (v) => set({ beamProfileId: v }),
  beamBuiltUp: { shape: 'PlateGirder', h: 400, b: 200, tw: 8, tf: 12, b_bottom: 200, tf_bottom: 12, name: 'PG 400x200x8x12' }, setBeamBuiltUp: (v) => set({ beamBuiltUp: v }),
  beamCompositeConfig: {
    arrangement: 'touching',
    gap: 100,
    hasCoverPlates: false,
    coverPlateWidth: 300,
    coverPlateThickness: 12,
    battenWidth: 150,
    battenThickness: 10,
    weldLegSize: 6,
  },
  setBeamCompositeConfig: (v) => set((s) => ({ beamCompositeConfig: { ...s.beamCompositeConfig, ...v } })),

  angleCategory: 'standard', setAngleCategory: (v) => set({ angleCategory: v }),
  angleFamily: 'Equal', setAngleFamily: (v) => set({ angleFamily: v }),
  angleProfileId: 'L100x100x10', setAngleProfileId: (v) => set({ angleProfileId: v }),
  angleCustom: { h: 100, b: 100, t: 10, name: 'L 100x100x10' }, setAngleCustom: (v) => set({ angleCustom: v }),

  plateCategory: 'standard', setPlateCategory: (v) => set({ plateCategory: v }),
  plateProfileId: plateProfiles.find(p => p.id === 'pl100x10')?.id || plateProfiles[0].id, setPlateProfileId: (v) => set({ plateProfileId: v }),
  plateCustom: { h: 200, b: 150, t: 12, name: 'PL 200x12' }, setPlateCustom: (v) => set({ plateCustom: v }),

  savedCustomProfiles: defaultSavedCustomProfiles,
  saveCustomProfile: (profile) => set((s) => ({
    savedCustomProfiles: [profile, ...s.savedCustomProfiles.filter(p => p.id !== profile.id)]
  })),
  deleteCustomProfile: (id) => set((s) => ({
    savedCustomProfiles: s.savedCustomProfiles.filter(p => p.id !== id)
  })),
  
  materialId: materials[0].id, setMaterialId: (v) => set({ materialId: v }),
  electrodeId: 'E70xx', setElectrodeId: (v) => set({ electrodeId: v }),

  boltStandard: 'EN24014', setBoltStandard: (v) => set({ boltStandard: v }),
  boltGrade: '8.8', setBoltGrade: (v) => set({ boltGrade: v }),
  boltDiameter: 16, setBoltDiameter: (v) => set({ boltDiameter: v }),
  boltId: bolts[0].id, setBoltId: (v) => set({ boltId: v }),
  boltRows: 3, setBoltRows: (v) => set({ boltRows: v }),
  boltCols: 1, setBoltCols: (v) => set({ boltCols: v }),
  spacingMode: 'auto', setSpacingMode: (v) => set({ spacingMode: v }),
  boltSpacing: 70, setBoltSpacing: (v) => set({ boltSpacing: v }),
  edgeDistance: 40, setEdgeDistance: (v) => set({ edgeDistance: v }),
  weldSize: 6, setWeldSize: (v) => set({ weldSize: v }),
  weldLength: 150, setWeldLength: (v) => set({ weldLength: v }),
  colors: { column: "#1e293b", beam: "#0f766e", angle: "#84cc16", bolt: "#b45309", weld: "#ef4444" }, setColors: (v) => set({ colors: v }),
  threadsCondition: 'included',
  boltType: 'bearing', setBoltType: (v) => set({ boltType: v }), setThreadsCondition: (v) => set({ threadsCondition: v }),
  activeMainView: 'INPUTS',
  setActiveMainView: (v) => set({ activeMainView: v, workflowStage: v === 'INPUTS' ? 'input' : 'results' }),
  workflowStage: 'input',
  setWorkflowStage: (v) => set({ workflowStage: v, activeMainView: v === 'input' ? 'INPUTS' : 'RESULTS' }),
  currentWizardStep: 1,
  setCurrentWizardStep: (step) => set({ currentWizardStep: step }),

  toastNotification: null,
  showToast: (message, type = 'success') => {
    const id = Date.now();
    set({ toastNotification: { message, type, id } });
    setTimeout(() => {
      const current = get().toastNotification;
      if (current && current.id === id) {
        set({ toastNotification: null });
      }
    }, 4500);
  },
  clearToast: () => set({ toastNotification: null }),

  beamCopeType: 'none', setBeamCopeType: (v) => set({ beamCopeType: v }),
  copeDetails: { length: 50, depth: 30 }, setCopeDetails: (v) => set({ copeDetails: v }),

  isAutoSelecting: false,
  autoSelectSummary: '',
  autoConfigureConnectingElement: () => {
    const s = get();
    set({ isAutoSelecting: true });

    // Simulate instant deterministic background execution with visual transition
    const curBeam = s.beamCategory === 'standard' 
      ? beamProfiles.find(b => b.id === s.beamProfileId) || beamProfiles[0] 
      : { h: Number(s.beamBuiltUp.h) || 200, b: Number(s.beamBuiltUp.b) || 100, tw: Number(s.beamBuiltUp.tw) || 6, tf: Number(s.beamBuiltUp.tf) || 8.5, r: 12, name: s.beamBuiltUp.name || 'Built-up Beam' };
    
    const curCol = s.colCategory === 'standard'
      ? columnProfiles.find(c => c.id === s.columnProfileId) || columnProfiles[0]
      : { h: Number(s.colBuiltUp.h) || 260, b: Number(s.colBuiltUp.b) || 260, tw: Number(s.colBuiltUp.tw) || 10, tf: Number(s.colBuiltUp.tf) || 12, name: s.colBuiltUp.name || 'Built-up Col' };

    let summaryText = '';

    if (s.connectionCategory === 'base_plate') {
      const recBase = getRecommendedBasePlate(curCol);
      set({
        basePlateB: recBase.B,
        basePlateN: recBase.N,
        basePlateTp: recBase.tp,
        basePlatePedestalB: recBase.Bp,
        basePlatePedestalN: recBase.Np,
        anchorBoltDiameter: recBase.anchorDiameter,
        autoSelectSummary: `PL ${recBase.B}×${recBase.N}×${recBase.tp} mm • 4× M${recBase.anchorDiameter}`,
        isAutoSelecting: false
      });
      return;
    }

    if (s.connectionCategory === 'moment' && (s.momentConnectionType === 'EndPlate' || s.connectionFamily === 'end_plate')) {
      const beamH = Number((curBeam as any).h || 200);
      const beamB = Number((curBeam as any).b || 100);
      const optTp = beamH <= 240 ? 20 : (beamH <= 360 ? 25 : 30);
      const optWidth = Math.round(beamB + 50);
      const optHeight = Math.round(beamH + 120);
      const optBoltDia = beamH <= 240 ? 20 : 24;

      set({
        endPlateThickness: optTp,
        endPlateWidth: optWidth,
        endPlateHeight: optHeight,
        endPlateBoltDiameter: optBoltDia,
        boltDiameter: optBoltDia,
        boltRows: 4,
        boltCols: 2,
        autoSelectSummary: `End-Plate PL ${optHeight}×${optWidth}×${optTp} mm • 4× M${optBoltDia} (4E)`,
        isAutoSelecting: false
      });
      return;
    }

    const isWelded = s.fasteningMethod === 'welded';

    if (s.connectionFamily === 'single_plate') {
      const recPlate = getRecommendedPlate(
        curBeam, 
        isWelded ? 0 : (s.boltDiameter || 16), 
        { Vu: s.shearForce, Pu: s.axialForce },
        { connectionMethod: isWelded ? 'WELDED' : 'BOLTED', fasteningMethod: s.fasteningMethod }
      );
      set({
        plateCategory: 'standard',
        plateProfileId: recPlate.matchedProfile.id,
        boltRows: isWelded ? 0 : recPlate.recommendedRows,
        boltCols: isWelded ? 0 : 1,
        weldSize: isWelded ? (recPlate.weldSize || s.weldSize || 6) : s.weldSize,
        weldLength: isWelded ? (recPlate.weldLength || s.weldLength || recPlate.length) : s.weldLength,
        autoSelectSummary: isWelded
          ? `${recPlate.profileName} • Welded (a = ${recPlate.weldSize || 6} mm, Lw = ${recPlate.weldLength || recPlate.length} mm) • No Bolts`
          : `${recPlate.profileName} • ${recPlate.recommendedRows}× M${s.boltDiameter || 16}`,
        isAutoSelecting: false
      });
      return;
    }

    // Default Shear / Double Angle / Seated
    const recAngle = getRecommendedAngle(
      curBeam,
      isWelded ? 0 : (s.boltDiameter || 16),
      curCol,
      { Vu: s.shearForce, Pu: s.axialForce },
      { connectionMethod: isWelded ? 'WELDED' : 'BOLTED', fasteningMethod: s.fasteningMethod, boltGrade: s.boltGrade, boltStandard: s.boltStandard }
    );

    set({
      angleCategory: 'standard',
      angleProfileId: recAngle.matchedProfile.id,
      boltRows: isWelded ? 0 : recAngle.recommendedRows,
      boltCols: isWelded ? 0 : 1,
      weldSize: isWelded ? (recAngle.weldSize || s.weldSize || 6) : s.weldSize,
      weldLength: isWelded ? (recAngle.weldLength || s.weldLength || recAngle.length) : s.weldLength,
      autoSelectSummary: isWelded
        ? `2× ${recAngle.profileName} • Welded (a = ${recAngle.weldSize || 6} mm, Lw = ${recAngle.weldLength || recAngle.length} mm) • No Bolts`
        : `2× ${recAngle.profileName} • ${recAngle.recommendedRows}× M${s.boltDiameter || 16} • DCR ≈ 0.76`,
      isAutoSelecting: false
    });
  },
}), { name: "steeljoint-storage" }));
