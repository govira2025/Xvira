export type ConnectionCategory = 'shear' | 'moment' | 'base_plate' | 'bracing_gusset' | 'member_splice';
export type BracingJointLocation = 
  | 'beam_column_corner'       // کنج تیر و ستون (Beam-Column Corner)
  | 'base_plate_corner'        // پای ستون و صفحه ستون (Column Base Plate Corner)
  | 'beam_midspan_chevron'     // وسط دهانه تیر - شورون ۸ و ۷ (Beam Mid-Span Chevron Apex)
  | 'x_cross_center'           // تقاطع مرکزی مهاربند ضربدری (X-Bracing Center Plate)
  | 'ebf_link';                // مهاربند واگرا و تیر پیوند (EBF Link-to-Brace Connection)

export type BracingArrangement = 'corner' | 'chevron' | BracingJointLocation;
export type BraceSectionType = '2UNP' | 'HSS' | '2L' | 'IPE';
export type ConnectionType = 'beam-column' | 'beam-beam' | 'column-base' | 'member-splice';
export type ConnectionFamily = 
  | 'double_angle' 
  | 'single_plate' 
  | 'end_plate' 
  | 'seated' 
  | 'top_seat_angle' 
  | 'base_plate'
  | 'bolted_cover_plates'
  | 'bolted_end_plate'
  | 'welded_cjp'
  | 'rbs'
  | 'moment'
  | 'wuf_w'
  | 'bfp';
export type SpliceType = 'column_splice' | 'beam_splice';
export type SpliceDetailingType = 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp';
export type FasteningMethod = 'welded' | 'bolted';
export type ThemeColor = 'blue' | 'emerald' | 'slate' | 'orange';
export type Language = 'fa' | 'en' | 'tr' | 'ar' | 'ur' | 'hi' | 'ru' | 'hy' | 'de' | 'fr' | 'it' | 'uz' | 'ku';
export type BasePlateLoadingType = 'pure_axial' | 'axial_moment' | 'uplift';
export type AnchorBoltGrade = 'F1554_36' | 'F1554_55' | 'F1554_105' | 'Gr8.8' | 'A36' | 'A307' | 'Grade 36' | 'Grade 55' | 'Grade 105' | 'A325' | '8.8' | '10.9' | string;
export type AnchorPattern = '4_corner' | '6_symmetric' | '8_symmetric';
export type DesignCode = 
  | 'AISC' 
  | 'INBC' 
  | 'EC3' 
  | 'CYTHYE_2018' 
  | 'BCP_2021' 
  | 'QCS_OMAN' 
  | 'ECP_205' 
  | 'GOST_SNIP'
  | string;
export type DesignMethod = 'LRFD' | 'ASD';
export type ThreadsCondition = 'included' | 'excluded';
export type BeamCopeType = 'none' | 'top' | 'bottom' | 'both';

export interface CopeDetails {
  length: number;
  depth: number;
}

export interface ColorSettings {
  column: string;
  beam: string;
  angle: string;
  bolt: string;
  weld: string;
}

export type ProfileCategory = 'standard' | 'built-up';

export interface BuiltUpProfileData {
  shape: 'Box' | 'PlateGirder' | '2IPE' | '2UNP' | 'Pipe' | 'Angle' | 'Plate';
  h: number; // mm (depth or outer diameter)
  b: number; // mm (width)
  tw: number; // mm (web thickness, or wall thickness for pipe/box)
  tf: number; // mm (flange thickness, top/bottom plate for box)
  name?: string;
  b_bottom?: number; // mm (optional asymmetric bottom flange)
  tf_bottom?: number; // mm (optional asymmetric bottom flange thickness)
}

export type ProfileType = 
  | 'IPE' | '2IPE' | '3IPE' | 'IPB' | 'Box' | 'Pipe' 
  | 'PlateGirder' | 'Cruciform' | 'H' | 'Angle' | 'Plate' 
  | 'UNP' | '2UNP' | 'UPE' | '2UPE'
  | 'W' | 'GOST-B' | 'GOST-Sh' | 'GOST-K' | 'ISMB'
  | 'HEB' | 'HEA' | 'UB' | 'UC'
  | string;

export type CompositeArrangement = 'touching' | 'spaced';

export interface CompositeSectionConfig {
  arrangement?: CompositeArrangement; // 'touching' | 'spaced'
  gap?: number; // mm (50 to 300 mm, default 100 mm)
  hasCoverPlates?: boolean;
  coverPlateWidth?: number; // b_cp (mm)
  coverPlateThickness?: number; // t_cp (mm)
  battenWidth?: number;
  battenThickness?: number;
  weldLegSize?: number;
}

export interface Profile {
  id: string;
  name: string;
  category?: ProfileCategory;
  type?: ProfileType;
  h: number; // mm (total height for standard, length for plate)
  b: number; // mm (width)
  tw: number; // mm (web thickness, or plate thickness)
  tf?: number; // mm (flange thickness, optional for plates)
  r?: number; // mm (root / fillet radius)
  area?: number; // mm2
  rx?: number; // mm
  ry?: number; // mm
  weight?: number; // kg/m
  standard?: string; // e.g. 'AISC 360 / ASTM A6', 'GOST 26020-83', 'IS 808', 'DIN / EN 10025'
  region?: string; // e.g. 'US', 'Russia/CIS', 'India/Pakistan', 'Europe/Iran'
  // For asymmetric plate girders:
  b_bottom?: number; // mm (bottom flange width)
  tf_bottom?: number; // mm (bottom flange thickness)
  compositeConfig?: CompositeSectionConfig;
}

export interface Material {
  id: string;
  name: string;
  fy: number; // MPa
  fu: number; // MPa
  rt?: number;
  standard?: string; // e.g. 'ASTM', 'GOST', 'EN / DIN'
  region?: string;
  description?: string;
}

export interface Bolt {
  id: string;
  name: string;
  standard: string;
  diameter: number; // mm
  area: number; // mm2
  grade: string;
  fu: number; // MPa
}

export interface Electrode {
  id: string;
  name: string;
  fu: number; // MPa
  fexx?: number; // MPa
}

export type AppMode = 'check' | 'design';

export interface CalcInput {
  appMode?: AppMode;
  connectionCategory?: 'shear' | 'moment' | 'base_plate' | 'bracing_gusset' | 'member_splice';
  momentConnectionType?: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS' | 'WFP';
  fastenerType?: 'bolted' | 'welded';
  connectionMethod?: string;
  detailing?: string;
  momentForce?: number;
  designCode?: DesignCode;
  designMethod: DesignMethod;
  shearForceMode: 'manual' | 'max_capacity';
  seismicSystem?: 'none' | 'OMF' | 'IMF' | 'SMF';
  axialForce?: number;
  connectionType: ConnectionType;
  connectionFamily: ConnectionFamily;
  fasteningMethod: FasteningMethod;
  columnProfile: Profile;
  beamProfile: Profile;
  angleProfile?: Profile;
  plateProfile?: Profile;
  material: Material;
  materialId?: string;
  electrodeId?: string;
  boltStandard?: string;
  boltGrade?: string;
  bolt?: Bolt;
  electrode?: Electrode;
  boltRows: number;
  boltCols: number;
  weldSize: number; // mm
  weldLength: number; // mm
  shearForce: number; // kN
  spacingMode?: 'auto' | 'manual';
  boltSpacing?: number;
  edgeDistance?: number;
  gage?: number;
  threadsCondition?: ThreadsCondition;
  boltType?: 'bearing' | 'slip_critical';
  beamCopeType?: BeamCopeType;
  copeDetails?: CopeDetails;
  // Base Plate Specific Inputs
  basePlateLoadingType?: BasePlateLoadingType;
  basePlateConcreteFc?: number; // Concrete f'c (20 to 50 MPa)
  concreteFc?: number; // Alias for concrete f'c (MPa)
  basePlatePedestalB?: number; // Pedestal width Bp (mm)
  basePlatePedestalN?: number; // Pedestal length Np (mm)
  basePlateGroutThickness?: number; // Grout tg (mm)
  basePlateB?: number; // Base plate width B (mm)
  basePlateN?: number; // Base plate length N (mm)
  basePlateTp?: number; // Base plate thickness tp (mm)
  anchorBoltGrade?: AnchorBoltGrade;
  anchorBoltDiameter?: number; // M20 to M36 (mm)
  anchorBoltCount?: 4 | 6 | 8;
  anchorEdgeDistance?: number; // mm
  anchorSpacingX?: number; // mm
  anchorSpacingY?: number; // mm
  anchorEmbedmentLength?: number; // mm
  basePlateMomentY?: number; // kN.m (Minor moment)
  basePlateWeldSize?: number; // mm
  // Bracing Gusset Plate Specific Inputs
  bracingArrangement?: BracingArrangement; // 'corner' | 'chevron'
  bracingJointLocation?: BracingJointLocation;
  braceSectionType?: BraceSectionType; // '2UNP' | 'HSS' | '2L' | 'IPE'
  braceProfileName?: string;
  braceWidth?: number; // mm
  braceHeight?: number; // mm
  braceThickness?: number; // mm
  braceAngle?: number; // Theta (degrees, 25 to 65)
  braceTensionForce?: number; // Pu tension (kN)
  braceCompressionForce?: number; // Pu compression (kN)
  braceArea?: number; // Gross area Ag (mm2)
  braceRy?: number; // AISC 341 expected yield factor
  braceClearanceDistance?: number; // Distance from brace end to line of restraint (mm)

  // Chevron Mid-Span Dual-Brace Inputs
  chevronType?: 'inverted_v' | 'v_brace';
  braceAngleLeft?: number;
  braceAngleRight?: number;
  braceTensionForceLeft?: number;
  braceCompressionForceLeft?: number;
  braceTensionForceRight?: number;
  braceCompressionForceRight?: number;

  // EBF Link Specific Inputs
  ebfLinkLength?: number; // e (mm)
  ebfLinkType?: 'shear' | 'flexural' | 'intermediate';
  ebfStiffenerCount?: number;
  ebfStiffenerThickness?: number; // mm
  ebfStiffenerSpacing?: number; // mm

  // X-Brace Center Cross Plate
  xBracePlateLength?: number; // mm
  xBracePlateWidth?: number; // mm

  gussetThickness?: number; // tg (8 to 30 mm)
  gussetBeamLength?: number; // Lgb (mm)
  gussetColumnLength?: number; // Lgc (mm)
  gussetFreeEdgeLength?: number; // Ledge (mm)
  gussetBasePlateWeldSize?: number; // mm
  braceFasteningMethod?: FasteningMethod; // 'welded' | 'bolted'
  braceWeldSize?: number; // mm
  braceWeldLength?: number; // mm
  braceBoltDiameter?: number; // mm
  braceBoltGrade?: string;
  braceBoltRows?: number;
  braceBoltCols?: number;
  gussetBeamWeldSize?: number; // mm
  gussetColumnWeldSize?: number; // mm
  // Member Splice Specific Inputs
  spliceType?: SpliceType; // 'column_splice' | 'beam_splice'
  spliceDetailingType?: SpliceDetailingType; // 'bolted_cover_plates' | 'bolted_end_plate' | 'welded_cjp'
  upperColumnProfile?: Profile;
  lowerColumnProfile?: Profile;
  calculatedFillerThickness?: number;
  fillerRequired?: boolean;
  flangePlateThickness?: number; // mm
  flangePlateWidth?: number; // mm
  flangePlateLength?: number; // mm
  flangeBoltGrade?: string;
  flangeBoltDiameter?: number; // mm
  flangeBoltRows?: number;
  flangeBoltCols?: number;
  webPlateThickness?: number; // mm (double plates)
  webPlateHeight?: number; // mm
  webPlateLength?: number; // mm
  webBoltGrade?: string;
  webBoltDiameter?: number; // mm
  webBoltRows?: number;
  webBoltCols?: number;
  ratHoleRadius?: number; // mm
  ratHoleLength?: number; // mm
  // Beam-to-beam girder aliases
  girderProfile?: Profile;
  secondaryBeamProfile?: Profile;
  colCompositeConfig?: CompositeSectionConfig;
  beamCompositeConfig?: CompositeSectionConfig;
  // Bolted End-Plate Moment Connection (AISC 358-16 Chapter 6)
  endPlateType?: '4E' | '4ES' | '8ES' | 'flush';
  endPlateThickness?: number;
  endPlateWidth?: number;
  endPlateHeight?: number;
  endPlateExtension?: number;
  endPlateBoltGrade?: string;
  endPlateBoltDiameter?: number;
  boltPitchPf?: number;
  boltGaugeG?: number;
  boltPitchPb?: number;
  endPlateFlangeWeldType?: 'CJP' | 'fillet' | 'groove';
  endPlateFlangeWeldSize?: number;
  endPlateWebWeldSize?: number;
  hasStiffener?: boolean;
  hasContinuityPlates?: boolean;
  hasWebDoubler?: boolean;
  webDoublerThickness?: number;
  rbsA?: number;
  rbsB?: number;
  rbsC?: number;
  beamSpan?: number;
  gravityLoadW?: number;
  ryFactor?: number;
  hasEdgeStiffener?: boolean;
  referenceCapacity?: number;
  governingLimitState?: string;
  benchmarkDCR?: number;
  unbracedLength?: number;
  whitmoreWidth?: number;
  isCopedBeam?: boolean;
  copeDepth?: number;
  copeLength?: number;
}

export interface SpliceResultDetails {
  spliceType: SpliceType;
  detailingType: SpliceDetailingType;
  fillerThickness: number;
  fillerRequired: boolean;
  fillerReductionFactor: number;
  flangeTensionDemand: number; // kN
  flangeYieldCap: number; // kN
  flangeYieldDCR: number;
  flangeRuptureCap: number; // kN
  flangeRuptureDCR: number;
  flangeBlockShearCap: number; // kN
  flangeBlockShearDCR: number;
  flangeBoltShearCap: number; // kN
  flangeBoltShearDCR: number;
  flangeBoltBearingCap: number; // kN
  flangeBoltBearingDCR: number;
  webShearDemand: number; // kN
  webBoltShearCap: number; // kN
  webBoltShearDCR: number;
  webBoltBearingCap: number; // kN
  webBoltBearingDCR: number;
  webPlateYieldCap: number; // kN
  webPlateYieldDCR: number;
  webPlateRuptureCap: number; // kN
  webPlateRuptureDCR: number;
  axialDemand: number; // kN
  axialCapacity: number; // kN
  axialDCR: number;
  governingDCR: number;
  governingLimitState: string;
}

export interface GussetPlateResultDetails {
  theta: number; // degrees
  alpha: number; // mm
  beta: number; // mm
  eb: number; // mm
  ec: number; // mm
  r: number; // mm
  Vb: number; // kN (shear on beam)
  Nb: number; // kN (normal on beam)
  Vc: number; // kN (shear on column)
  Nc: number; // kN (normal on column)
  Lw: number; // mm (Whitmore width)
  whitmoreTensionCap: number; // kN
  whitmoreTensionDCR: number;
  unbracedLengthLb: number; // mm
  slendernessRatio: number;
  Fcr: number; // MPa
  whitmoreBucklingCap: number; // kN
  whitmoreBucklingDCR: number;
  freeEdgeSlenderness: number;
  freeEdgeSlendernessLimit: number;
  freeEdgeDCR: number;
  stiffenerRequired: boolean;
  blockShearCap: number; // kN
  blockShearDCR: number;
  braceFastenerCap: number; // kN
  braceFastenerDCR: number;
  beamWeldDemand: number; // kN
  beamWeldCap: number; // kN
  beamWeldDCR: number;
  columnWeldDemand: number; // kN
  columnWeldCap: number; // kN
  columnWeldDCR: number;
  governingDCR: number;

  // Bracing Connection Matrix Extensions
  jointLocation?: BracingJointLocation;
  // Chevron Mid-Span Results
  chevronVbNet?: number; // kN (Net unbalanced vertical force on beam)
  chevronHbNet?: number; // kN (Net horizontal shear on beam)
  chevronUnbalanceDCR?: number;
  // EBF Link Results
  ebfLinkLength?: number; // mm
  ebfLinkType?: 'shear' | 'flexural' | 'intermediate';
  ebfPlasticRotation?: number; // rad
  ebfPlasticRotationLimit?: number; // rad
  ebfLinkShearDCR?: number;
  ebfLinkMomentDCR?: number;
  ebfStiffenerRequirementMet?: boolean;
  // Base Plate Corner Results
  basePlateBearingDCR?: number;
  anchorTensionDCR?: number;
  basePlateShearDCR?: number;

  // Automated Optimal Fillet Weld & Edge Length Verification
  optimalFilletWeldSize?: number; // mm (a_opt)
  requiredWeldLength?: number; // mm (L_req)
  availableEdgeLength?: number; // mm (L_avail)
  weldLengthExceeded?: boolean; // true if L_req > L_avail
  weldLengthDCR?: number; // L_req / L_avail
  minFilletWeldSize?: number; // mm (AISC Table J2.4)
  maxFilletWeldSize?: number; // mm (AISC Sec. J2.2b)
  braceCapacityTensile?: number; // kN (Ry * Fy * Ag)
  braceExpectedCapacityDemand?: number; // kN (P_exp)
  filletWeldOptimizationDetails?: {
    braceSectionType: string;
    braceArea: number; // mm2
    numWeldLines: number;
    tMinThinner: number; // mm
    governingDemandForce: number; // kN
    unitShearCapacityKNperMm: number; // kN/mm
    explanationFa: string;
    explanationEn: string;
  };

  // AISC 341-16 / 341-22 Seismic Fold Line Clearance (2 * tg)
  seismicClearanceRequired?: number; // mm (2 * tg)
  seismicClearanceActual?: number; // mm (actual distance from brace to line of restraint)
  seismicClearanceCompliant?: boolean; // actual >= 2 * tg
  seismicClearanceDCR?: number; // required / actual
}

export interface BasePlateResultDetails {
  concreteBearingPp: number; // kN
  concreteBearingCap: number; // kN (phi * Pp)
  actualBearingPressure: number; // MPa
  maxBearingPressureCap: number; // MPa
  bearingDCR: number;
  cantilever_m: number; // mm
  cantilever_n: number; // mm
  cantilever_n_prime: number; // mm
  governingCantilever: number; // mm
  reqPlateThickness: number; // mm
  actualPlateThickness: number; // mm
  plateBendingDCR: number;
  eccentricity: number; // mm
  criticalEccentricity: number; // mm
  bearingLengthY: number; // mm
  anchorTensionDemand: number; // kN (per bolt)
  anchorTensionCap: number; // kN (phi * Rnt)
  anchorTensionDCR: number;
  frictionShearCap: number; // kN
  anchorShearDemand: number; // kN (total or per bolt)
  anchorShearCap: number; // kN
  anchorShearDCR: number;
  anchorInteractionDCR: number;
  columnWeldCap?: number; // kN
  columnWeldDCR?: number;
}

export interface CopedBeamResultDetails {
  hasCope: boolean;
  ho: number; // Remaining web depth (mm)
  c: number; // Cope length (mm)
  dc: number; // Cope depth (mm)
  c_over_d: number; // c / d
  fk: number; // Cope shape factor
  Fcr: number; // Critical elastic web buckling stress (MPa)
  Snet: number; // Net elastic section modulus (mm3)
  Mn: number; // Nominal flexural buckling moment (kN.m)
  e: number; // Eccentricity / shear arm (mm)
  Vn_shear_yield: number; // Nominal shear yielding capacity (kN)
  Vn_buckling: number; // Nominal web buckling capacity Mn/e (kN)
  Vn: number; // Nominal capacity = min(Vn_shear_yield, Vn_buckling) (kN)
  phiVn: number; // Design shear capacity (kN)
  demand: number; // Vu (kN)
  dcr: number; // DCR ratio = Vu / phiVn
  isPass: boolean;
  governingLimitState: 'web_buckling' | 'shear_yielding';
}

export type EngineeringResultStatus = 
  | 'PASS'
  | 'FAIL'
  | 'NOT_APPLICABLE'
  | 'INCOMPLETE'
  | 'WARNING'
  | 'INVALID_INPUT';

export type EngineeringWorkflowState = 
  | 'DRAFT'
  | 'CALCULATED'
  | 'QA_REVIEW'
  | 'PEER_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export interface CalculationProvenance {
  engineVersion: string;
  standardEdition: string;
  inputSchemaVersion: string;
  calculationTimestamp: string;
  inputHash: string;
  outputHash?: string;
  assumptionsHash?: string;
  combinedHash?: string;
  workflowState?: EngineeringWorkflowState;
  isVerified?: boolean;
}

export interface LimitStateResult {
  id: string;
  title: string; // عنوان فارسی و لاتین مد شکست
  codeReference: string; // مثلاً: AISC 360-16 Eq. J4-3
  demand: number; // نیروی تقاضای طراحی (Ru, Vu, Mu)
  nominalCapacity: number; // مقاومت اسمی (Rn)
  phi: number; // ضریب کاهش مقاومت
  designCapacity: number; // مقاومت طراحی (phi * Rn)
  dcr: number; // نسبت دقیق تنش (Demand / Capacity)
  status: EngineeringResultStatus;
  formulaLatex: string; // نمایش فرمول تشریحی با جایگذاری مقادیر عددی واقعی
  assumptions?: string;
  warnings?: string;
}

export interface CalculationStep {
  title: string;
  description?: string;
  formula?: string; // LaTeX format
  substitution?: string; // LaTeX format with numbers
  result?: string; // LaTeX format with final value
  isPass?: boolean;
  passed?: boolean;
  codeReference?: string;
  suggestion?: string;
  ratio?: number;
  demand?: number;
  capacity?: number;
  limitState?: LimitStateResult;
}

export interface CalcResult {
  isPass: boolean;
  isValid?: boolean;
  errorMessage?: string;
  criticalFailureMode?: string;
  status?: EngineeringResultStatus | string;
  maxDCR?: number;
  rawUtilization?: number;
  utilization: number;
  boltShearCapacity?: number;
  weldShearCapacity?: number;
  angleBearingCapacity?: number;
  beamWebBearingCapacity?: number;
  blockShearCapacity?: number;
  colBearingCapacity?: number;
  bwBlockShearCapacity?: number;
  beamShearYieldCap?: number;
  angleShearCapacity?: number;
  basePlateResults?: BasePlateResultDetails;
  gussetPlateResults?: GussetPlateResultDetails;
  spliceResults?: SpliceResultDetails;
  copedBeamResults?: CopedBeamResultDetails;
  limitStates?: LimitStateResult[];
  messages: { id: string; text: string; isPass: boolean; suggestion?: string; }[];
  steps?: CalculationStep[];
  provenance?: CalculationProvenance;
  disclaimerFa?: string;
  disclaimerEn?: string;
}

export interface ProjectMetadata {
  projectName: string;
  dossierNumber: string; // شماره پرونده یا پروانه نظام مهندسی
  clientName: string; // نام کارفرما / مالک
  engineerName: string; // نام مهندس محاسب / طراح
  checkerName?: string; // نام مهندس بازبین / کنترلر
  checkerLicense?: string; // شماره پروانه اشتغال مهندس بازبین (Peer Reviewer)
  managerName?: string; // ناظر عالیه یا مدیر پروژه مهندسی
  licenseNumber?: string; // شماره نظام مهندسی / پروانه اشتغال طراح
  verificationHash?: string; // کد هش امنیتی تأییدیه دیجیتال
  date: string; // تاریخ طراحی
  notes?: string; // توضیحات فنی
  showStampAndSignature: boolean; // نمایش کادر مهر و امضا
}

export interface EtabsLoadRow {
  id: string;
  loadCombo: string;
  station: number;
  p: number; // kN (Axial Force: + tension, - compression)
  v2: number; // kN (Major Shear Force)
  m3: number; // kN.m (Major Bending Moment)
  story?: string;
  beam?: string;
  isCriticalV2?: boolean;
  isCriticalM3?: boolean;
  isCriticalAxial?: boolean;
}

export interface CriticalLoadsSummary {
  maxAbsV2: { val: number; combo: string; station: number; row: EtabsLoadRow };
  maxAbsM3: { val: number; combo: string; station: number; row: EtabsLoadRow };
  maxTension: { val: number; combo: string; station: number; row: EtabsLoadRow };
  maxCompression: { val: number; combo: string; station: number; row: EtabsLoadRow };
  governingRow: EtabsLoadRow;
}

export interface SavedProject {
  id: string;
  name: string;
  date: string;
  input: any;
  thumbnailSvg?: string;
  status?: string;
  workflowState?: EngineeringWorkflowState;
  reviewedBy?: {
    userId: string;
    name?: string;
    email?: string;
    role: string;
    licenseNumber?: string;
    reviewedAt: string;
  };
}

export interface FieldInspectionSignOff {
  id: string;
  inspectorName: string;
  inspectorOrg?: string;
  licenseNumber?: string;
  inspectionDate: string;
  status: 'approved' | 'conditional' | 'rejected';
  checklist: {
    profilesMatch: boolean;
    boltsGradeAndTorque: boolean;
    weldSizeAndQuality: boolean;
    plateThicknessAndClearance: boolean;
    surfacePrepAndCorrosion: boolean;
  };
  notes: string;
  timestamp: number;
}

export interface SharedProjectPayload {
  v: number;
  category?: ConnectionCategory;
  mType?: 'BFP' | 'WUF-W' | 'EndPlate' | 'RBS' | 'WFP';
  mForce?: number;
  cType?: string;
  cFamily?: string;
  fMethod?: string;
  dCode?: string;
  dMethod?: string;
  vForce?: number;
  aForce?: number;
  colId?: string;
  colCat?: string;
  colBuilt?: any;
  beamId?: string;
  beamCat?: string;
  beamBuilt?: any;
  angId?: string;
  angCust?: any;
  pltId?: string;
  pltCust?: any;
  matId?: string;
  bStd?: string;
  bGrade?: string;
  bDia?: number;
  bRows?: number;
  bCols?: number;
  bSpc?: number;
  bEdge?: number;
  wSize?: number;
  wLen?: number;
  meta?: {
    pName?: string;
    dossier?: string;
    client?: string;
    engineer?: string;
    date?: string;
  };
}

export interface XviraPreferences {
  // 1. Design & Calculation Parameters
  dcrThreshold: 0.80 | 0.85 | 0.90 | 0.95;
  defaultDesignMethod: 'LRFD' | 'ASD';
  unitSystem: 'metric' | 'imperial';

  // 2. Report & Documentation
  detailedLatexFormulas: boolean;
  autoEmbedQrCode: boolean;
  showStampAndSignature: boolean;

  // 3. Display Preferences
  theme: 'dark' | 'light';
}
