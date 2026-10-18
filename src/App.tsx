import { auth, db } from './firebase';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  fetchUserProjects, 
  saveUserProject, 
  deleteUserProject,
  UserProfile,
  TenantInfo,
  getStoredUser,
  getStoredTenant,
  logoutNeon,
  fetchCurrentAuth
} from './services/neonProjectsService';
import { NeonAuthModal } from './components/auth/NeonAuthModal';
import { TeamManagementModal } from './components/team/TeamManagementModal';
import { ProjectReviewModal } from './components/project/ProjectReviewModal';
import { CrmDossierModal } from './components/crm/CrmDossierModal';
import { InventoryManagementModal } from './components/inventory/InventoryManagementModal';
import { FabricationManagementModal } from './components/fabrication/FabricationManagementModal';
import { SiteInspectionManagementModal } from './components/inspection/SiteInspectionManagementModal';
import { SoftwareCatalogModal } from './components/catalog/SoftwareCatalogModal';
import { LandingHeroView } from './components/landing/LandingHeroView';
import { useAppStore } from "./store";
import { 
  Download, Settings, Save, FolderOpen, X, Check, Palette, Type, Trash2, 
  SlidersHorizontal, LayoutDashboard, Sparkles, CheckCircle2, AlertTriangle, ChevronRight, Moon, Sun,
  Building, FileSpreadsheet, Smartphone, QrCode, Coins
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  getActiveCurrency, 
  getCurrencyConfig, 
  CurrencyCode 
} from './core/currency/currencyManager';
import { 
  ConnectionFamily,
  CalcInput,
  ThemeColor,
  Profile,
  SavedProject
} from './types';
import { 
  columnProfiles, 
  beamProfiles, 
  angleProfiles, 
  plateProfiles,
  materials, 
  bolts,
  electrodes
} from './data';
import { t, isRtlLanguage } from './locales';
import { calculateConnectionUnified } from './core/calculations/connectionEngineFacade';
import { generateDXF } from './dxfExport';
import { optimizeConnection } from './autodesign';
import { analyzeLoadEnvelope, EnvelopeResult } from './loadCombinations';
import { ModernInputStudio } from './components/ModernInputStudio';
import { ModernResultsStudio } from './components/ModernResultsStudio';
import { XviraLogo } from './components/Logo';
import { AppHeader } from './components/AppHeader';
import { EtabsLoadImporter } from './components/EtabsLoadImporter';
import { ETABSBatchModal } from './components/etabs/ETABSBatchModal';
import { ProjectMetadataModal } from './components/ProjectMetadataModal';
import { useProjectShare } from './hooks/useProjectShare';
import { useTheme } from './hooks/useTheme';
import { MobileInspectionView } from './components/MobileInspectionView';
import { SettingsModal } from './components/SettingsModal';
import { useProjectConnectionsStore, ProjectConnection } from './core/store/projectConnectionsStore';
import { ConnectionSwitcherBar } from './components/schedule/ConnectionSwitcherBar';
import { ProjectScheduleModal } from './components/schedule/ProjectScheduleModal';
import { EngineeringCalculatorModal } from './components/tools/EngineeringCalculatorModal';
import { OptimizationDiffModal } from './components/OptimizationDiffModal';
import { useUndoRedoStore, setupUndoRedoSubscriber } from './core/history/useUndoRedoStore';
import { XviraDropZone } from './components/project/XviraDropZone';
import { DrivePickerModal } from './components/DrivePickerModal';
import { ProjectLoadModal } from './components/project/ProjectLoadModal';
import { generateConnectionThumbnailSvg } from './utils/projectThumbnailGenerator';
import { 
  signInWithGoogle, 
  signOutGoogle, 
  saveProjectToDrive,
  isAuthCancellation
} from './services/googleDriveService';
import { buildCurrentProjectPayload } from './core/project/projectFileManager';

export const getThemeClasses = (_themeColor?: string, isActive: boolean = false) => {
  if (!isActive) return 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 opacity-70 hover:opacity-100 hover:border-slate-300 dark:hover:border-slate-600';
  return 'bg-gradient-to-r from-[#F4E2A6] via-[#d6b659] to-[#A68832] text-slate-950 font-bold border-[#8C7326] shadow-sm';
};

export default function App() {
  const { 
    lang, setLang, themeColor, setThemeColor, fontFamily, setFontFamily, 
    showSettings, setShowSettings, showLoadModal, setShowLoadModal, 
    appMode, setAppMode, connectionType, setConnectionType, 
    connectionFamily, setConnectionFamily, fasteningMethod, setFasteningMethod, 
    designCode, setDesignCode, designMethod, setDesignMethod, unitSystem, setUnitSystem,
    shearForceMode, setShearForceMode, shearForce, setShearForce, 
    axialForce, setAxialForce, seismicSystem, setSeismicSystem, 
    colCategory, setColCategory, colFamily, setColFamily, colType, setColType, 
    columnProfileId, setColumnProfileId, colBuiltUp, setColBuiltUp, colCompositeConfig,
    beamCategory, setBeamCategory, beamFamily, setBeamFamily, beamType, setBeamType, 
    beamProfileId, setBeamProfileId, beamBuiltUp, setBeamBuiltUp, beamCompositeConfig, 
    angleCategory, setAngleCategory, angleFamily, setAngleFamily, angleProfileId, setAngleProfileId, angleCustom, setAngleCustom,
    plateCategory, setPlateCategory, plateProfileId, setPlateProfileId, plateCustom, setPlateCustom,
    materialId, setMaterialId, 
    electrodeId, setElectrodeId, boltStandard, setBoltStandard, 
    boltGrade, setBoltGrade, boltDiameter, setBoltDiameter, boltId, setBoltId, 
    boltRows, setBoltRows, boltCols, setBoltCols, spacingMode, setSpacingMode, 
    boltSpacing, setBoltSpacing, edgeDistance, setEdgeDistance, 
    weldSize, setWeldSize, weldLength, setWeldLength, threadsCondition,
    boltType, setThreadsCondition, beamCopeType, setBeamCopeType, 
    copeDetails, setCopeDetails, colors, setColors, 
    connectionCategory, setConnectionCategory, momentConnectionType, setMomentConnectionType, 
    momentForce, setMomentForce,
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
    endPlateType, setEndPlateType,
    endPlateThickness, setEndPlateThickness,
    endPlateWidth, setEndPlateWidth,
    endPlateHeight, setEndPlateHeight,
    endPlateExtension, setEndPlateExtension,
    endPlateBoltGrade, setEndPlateBoltGrade,
    endPlateBoltDiameter, setEndPlateBoltDiameter,
    boltPitchPf, setBoltPitchPf,
    boltGaugeG, setBoltGaugeG,
    boltPitchPb, setBoltPitchPb,
    endPlateFlangeWeldType, setEndPlateFlangeWeldType,
    endPlateFlangeWeldSize, setEndPlateFlangeWeldSize,
    endPlateWebWeldSize, setEndPlateWebWeldSize,
    useLoadCombinations, loadCombinations,
    projectMetadata, setProjectMetadata,
    showProjectModal, setShowProjectModal,
    showEtabsModal, setShowEtabsModal,
    workflowStage, setWorkflowStage,
    toastNotification, clearToast
  } = useAppStore();

  const [isCalculating, setIsCalculating] = useState(false);
  const [calculationCount, setCalculationCount] = useState(0);
  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(() => getActiveCurrency());
  const [showCalculatorModal, setShowCalculatorModal] = useState(false);
  const [showOptimizeDiffModal, setShowOptimizeDiffModal] = useState(false);

  useEffect(() => {
    const handleCurrency = (e: any) => {
      if (e.detail?.currency) setActiveCurrency(e.detail.currency);
    };
    window.addEventListener('xvira-currency-changed', handleCurrency);
    return () => window.removeEventListener('xvira-currency-changed', handleCurrency);
  }, []);

  const { 
    isScheduleModalOpen, 
    setScheduleModalOpen, 
    syncActiveConnection 
  } = useProjectConnectionsStore();

  // Undo / Redo Global Subscriber & Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z)
  useEffect(() => {
    const unsub = setupUndoRedoSubscriber();

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;
      if (!isCtrlOrCmd) return;

      if (e.key === 'z' || e.key === 'Z') {
        if (!e.shiftKey) {
          e.preventDefault();
          useUndoRedoStore.getState().undo();
        } else {
          e.preventDefault();
          useUndoRedoStore.getState().redo();
        }
      } else if (e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        useUndoRedoStore.getState().redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleConnectionSwitched = (conn: ProjectConnection) => {
    if (conn && conn.inputs) {
      useAppStore.setState((state) => ({
        ...state,
        ...conn.inputs
      }));
      setCalculationCount(prev => prev + 1);
      useUndoRedoStore.getState().initialize(conn.id, conn.inputs);
    }
  };

  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [neonUser, setNeonUser] = useState<UserProfile | null>(() => getStoredUser());
  const [neonTenant, setNeonTenant] = useState<TenantInfo | null>(() => getStoredTenant());
  const isSignedIn = !!neonUser;
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTriggerReason, setAuthTriggerReason] = useState<'save_project' | 'general'>('general');
  const [showDrivePickerModal, setShowDrivePickerModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [showCrmModal, setShowCrmModal] = useState(false);
  const [showInventoryModal, setShowInventoryModal] = useState(false);
  const [showFabricationModal, setShowFabricationModal] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [catalogInitialPage, setCatalogInitialPage] = useState<number>(1);
  const [activeMainView, setActiveMainView] = useState<'landing' | 'studio'>(() => {
    return localStorage.getItem('xvira_skip_landing') === 'true' ? 'studio' : 'landing';
  });
  const [reviewingProject, setReviewingProject] = useState<SavedProject | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isSavingToDrive, setIsSavingToDrive] = useState(false);

  // Validate or restore Neon active session on boot
  useEffect(() => {
    const verifyAuth = async () => {
      try {
        const authData = await fetchCurrentAuth();
        if (authData?.user) {
          setNeonUser(authData.user);
          setNeonTenant(authData.tenant || null);
        }
      } catch (e) {
        console.warn('Neon session check:', e);
      }
    };
    verifyAuth();
  }, []);

  const handleSignIn = () => {
    setAuthTriggerReason('general');
    setIsAuthModalOpen(true);
  };

  const handleSignOut = () => {
    logoutNeon();
    setNeonUser(null);
    setNeonTenant(null);
    const msg = lang === 'fa' ? 'از حساب کاربری خارج شدید.' : 'Signed out successfully.';
    useAppStore.getState().showToast?.(msg, 'info');
  };

  const handleAuthSuccess = async (authUser: UserProfile, authTenant: TenantInfo | null) => {
    setNeonUser(authUser);
    setNeonTenant(authTenant);
    const welcomeMsg = lang === 'fa' 
      ? `خوش آمدید ${authUser.name}، ورود به سامانه Xvira با موفقیت انجام شد.` 
      : `Welcome ${authUser.name}, successfully signed into Xvira.`;
    useAppStore.getState().showToast?.(welcomeMsg, 'success');

    // If login/registration was triggered by saving a project, complete the save immediately
    if (authTriggerReason === 'save_project') {
      const name = `Project ${savedProjects.length + 1} - ${columnProfiles.find(p => p.id === columnProfileId)?.name} / ${beamProfiles.find(p => p.id === beamProfileId)?.name}`;
      try {
        const thumbnailSvg = generateConnectionThumbnailSvg(calcInput);
        const saved = await saveUserProject(name, connectionType, calcInput, thumbnailSvg);
        setSavedProjects(prev => [saved, ...prev.filter(p => p.id !== saved.id)]);
        const msg = lang === 'fa' ? 'پروژه با موفقیت در دیتابیس نئون ذخیره شد.' : 'Project successfully saved to Neon database.';
        useAppStore.getState().showToast?.(msg, 'success');
      } catch (err) {
        console.error('Failed to save project after authentication:', err);
      }
    }
  };

  const handleSaveToGoogleDrive = async () => {
    try {
      setIsSavingToDrive(true);
      const payload = buildCurrentProjectPayload();
      const result = await saveProjectToDrive(payload);
      
      const successMsg = lang === 'fa'
        ? `پروژه «${result.fileName}» در پوشه Xvira PRO Projects گوگل‌درایو ذخیره شد.`
        : `Project "${result.fileName}" saved to Xvira PRO Projects folder in Google Drive.`;
      useAppStore.getState().showToast?.(successMsg, 'success');
    } catch (err: any) {
      if (isAuthCancellation(err) || err?.message?.includes('cancelled')) {
        return;
      }
      console.error('Save to Drive error:', err);
      const errorMsg = err?.message || (lang === 'fa' ? 'خطا در ذخیره پروژه در گوگل‌درایو' : 'Failed to save project to Google Drive');
      useAppStore.getState().showToast?.(errorMsg, 'warning');
    } finally {
      setIsSavingToDrive(false);
    }
  };

  const { isDarkMode, toggleTheme, setTheme } = useTheme();

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const projects = await fetchUserProjects();
        setSavedProjects(projects);
      } catch (e) {
        console.error('Failed to fetch projects from Neon / Local:', e);
      }
    };
    loadProjects();
  }, [isSignedIn]);

  const saveProject = async () => {
    // FREE-ACCESS RULE: Registration/login is only required when saving to Neon cloud
    if (!neonUser) {
      setAuthTriggerReason('save_project');
      setIsAuthModalOpen(true);
      return;
    }

    const name = `Project ${savedProjects.length + 1} - ${columnProfiles.find(p => p.id === columnProfileId)?.name} / ${beamProfiles.find(p => p.id === beamProfileId)?.name}`;
    try {
      const thumbnailSvg = generateConnectionThumbnailSvg(calcInput);
      const saved = await saveUserProject(name, connectionType, calcInput, thumbnailSvg);
      setSavedProjects(prev => [saved, ...prev.filter(p => p.id !== saved.id)]);
      const msg = lang === 'fa' ? 'پروژه با موفقیت در دیتابیس نئون ذخیره شد.' : 'Project successfully saved to Neon database.';
      useAppStore.getState().showToast?.(msg, 'success');
    } catch (err) {
      console.error('Failed to save project:', err);
      alert(t('errorParsing', lang));
    }
  };

  const exportProjects = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(savedProjects));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "steel_connections_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          for (const item of imported) {
            const inputData = item.input || item;
            const thumbnailSvg = item.thumbnailSvg || generateConnectionThumbnailSvg(inputData);
            await saveUserProject(item.name || 'Imported Project', inputData?.connectionType || 'beam-column', inputData, thumbnailSvg);
          }
          const all = await fetchUserProjects();
          setSavedProjects(all);
          alert(t('projectsImported', lang));
        }
      } catch (err) {
        alert(t('errorParsing', lang));
      }
    };
    reader.readAsText(file);
  };

  const deleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await deleteUserProject(id);
      setSavedProjects(prev => prev.filter(p => p.id !== id));
      const msg = lang === 'fa' ? 'پروژه حذف شد.' : 'Project deleted.';
      useAppStore.getState().showToast?.(msg, 'info');
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const loadProject = (project: SavedProject) => {
    setConnectionType(project.input.connectionType);
    if (project.input.connectionFamily) setConnectionFamily(project.input.connectionFamily as ConnectionFamily);
    setFasteningMethod(project.input.fasteningMethod);
    setBoltRows(project.input.boltRows);
    setBoltCols(project.input.boltCols);
    setWeldSize(project.input.weldSize);
    setWeldLength(project.input.weldLength);
    setShearForce(project.input.shearForce);
    setColumnProfileId(project.input.columnProfileId);
    setBeamProfileId(project.input.beamProfileId);
    setAngleProfileId(project.input.angleProfileId);
    if (project.input.plateProfileId) setPlateProfileId(project.input.plateProfileId);
    setMaterialId(project.input.materialId);
    setBoltId(project.input.boltId);
    if (project.input.boltStandard) setBoltStandard(project.input.boltStandard);
    if (project.input.boltGrade) setBoltGrade(project.input.boltGrade);
    if (project.input.boltDiameter) setBoltDiameter(project.input.boltDiameter);
    if (project.input.electrodeId) setElectrodeId(project.input.electrodeId);
    if (project.input.designCode) setDesignCode(project.input.designCode);
    if (project.input.designMethod) setDesignMethod(project.input.designMethod);
    if (project.input.shearForceMode) setShearForceMode(project.input.shearForceMode);
    if (project.input.appMode) setAppMode(project.input.appMode);
    if ((project.input as any).connectionCategory) setConnectionCategory((project.input as any).connectionCategory);
    if ((project.input as any).momentConnectionType) setMomentConnectionType((project.input as any).momentConnectionType);
    if ((project.input as any).momentForce !== undefined) setMomentForce((project.input as any).momentForce);
    if ((project.input as any).axialForce !== undefined) setAxialForce((project.input as any).axialForce);
    setShowLoadModal(false);
  };

  useEffect(() => {
    document.documentElement.dir = isRtlLanguage(lang) ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    // Industrial engineering standard steel fabrication colors
    setColors({ column: "#334155", beam: "#475569", angle: "#b45309", bolt: "#1e293b", weld: "#ef4444" });
  }, [setColors]);

  const calcInput = useMemo<CalcInput>(() => {
    const colProfile: Profile = {
      ...(colCategory === 'standard' 
        ? (columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0])
        : { 
            id: 'custom-col', 
            name: colBuiltUp.name || (colBuiltUp.shape === 'Box' ? `BOX ${colBuiltUp.h}x${colBuiltUp.b}x${colBuiltUp.tw}` : `PLG ${colBuiltUp.h}x${colBuiltUp.b}x${colBuiltUp.tw}x${colBuiltUp.tf}`), 
            type: (colBuiltUp.shape || 'Box') as any, 
            category: 'built-up' as const, 
            h: Number(colBuiltUp.h) || 300, 
            b: Number(colBuiltUp.b) || 300, 
            tw: Number(colBuiltUp.tw) || 12, 
            tf: Number(colBuiltUp.tf) || Number(colBuiltUp.tw) || 12 
          }),
      compositeConfig: colCompositeConfig
    };

    const bProfile: Profile = {
      ...(beamCategory === 'standard'
        ? (beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0])
        : { 
            id: 'custom-beam', 
            name: beamBuiltUp.name || (beamBuiltUp.shape === 'Box' ? `BOX ${beamBuiltUp.h}x${beamBuiltUp.b}x${beamBuiltUp.tw}` : `PG ${beamBuiltUp.h}x${beamBuiltUp.b}x${beamBuiltUp.tw}x${beamBuiltUp.tf}`), 
            type: (beamBuiltUp.shape || 'PlateGirder') as any, 
            category: 'built-up' as const, 
            h: Number(beamBuiltUp.h) || 300, 
            b: Number(beamBuiltUp.b) || 150, 
            tw: Number(beamBuiltUp.tw) || 8, 
            tf: Number(beamBuiltUp.tf) || 12, 
            b_bottom: Number(beamBuiltUp.b_bottom) || Number(beamBuiltUp.b) || 150, 
            tf_bottom: Number(beamBuiltUp.tf_bottom) || Number(beamBuiltUp.tf) || 12 
          }),
      compositeConfig: beamCompositeConfig
    };

    const angProfile = angleCategory === 'standard'
      ? (angleProfiles.find(p => p.id === angleProfileId) || angleProfiles[0])
      : {
          id: 'custom-angle',
          name: angleCustom.name || `L ${angleCustom.h}x${angleCustom.b}x${angleCustom.t}`,
          type: 'Angle' as const,
          category: 'built-up' as const,
          h: Number(angleCustom.h) || 100,
          b: Number(angleCustom.b) || 100,
          tw: Number(angleCustom.t) || 10,
          tf: Number(angleCustom.t) || 10
        };
    (angProfile as any).t = angProfile.tw;

    const pltProfile = plateCategory === 'standard'
      ? (plateProfiles.find(p => p.id === plateProfileId) || plateProfiles[0])
      : {
          id: 'custom-plate',
          name: plateCustom.name || `PL ${plateCustom.h}x${plateCustom.t}`,
          type: 'Plate' as const,
          category: 'built-up' as const,
          h: Number(plateCustom.h) || 200,
          b: Number(plateCustom.b) || Number(plateCustom.t) || 12,
          tw: Number(plateCustom.t) || 12,
          tf: Number(plateCustom.t) || 12
        };
    (pltProfile as any).t = pltProfile.tw;

    return {
      designCode,
      designMethod,
      shearForceMode,
      threadsCondition,
      beamCopeType,
      copeDetails,
      connectionType,
      connectionFamily,
      fasteningMethod,
      columnProfile: colProfile,
      beamProfile: bProfile,
      angleProfile: angProfile,
      plateProfile: pltProfile,
      material: materials.find(m => m.id === materialId) || materials[0],
      bolt: bolts.find(b => b.standard === boltStandard && b.grade === boltGrade && b.diameter === boltDiameter) || bolts.find(b => b.id === boltId) || bolts[0],
      electrode: electrodes.find(e => e.id === electrodeId) || electrodes[0],
      appMode,
      boltRows,
      boltCols,
      spacingMode,
      boltSpacing,
      edgeDistance,
      weldSize,
      weldLength,
      axialForce,
      seismicSystem,
      shearForce,
      momentForce,
      connectionCategory,
      momentConnectionType,
      basePlateLoadingType,
      basePlateConcreteFc,
      basePlatePedestalB,
      basePlatePedestalN,
      basePlateGroutThickness,
      basePlateB,
      basePlateN,
      basePlateTp,
      anchorBoltGrade,
      anchorBoltDiameter,
      anchorBoltCount,
      anchorEdgeDistance,
      anchorSpacingX,
      anchorSpacingY,
      basePlateMomentY,
      basePlateWeldSize,
      bracingJointLocation,
      bracingArrangement,
      braceSectionType,
      braceProfileName,
      braceWidth,
      braceHeight,
      braceThickness,
      braceAngle,
      braceTensionForce,
      braceCompressionForce,
      chevronType,
      braceAngleLeft,
      braceAngleRight,
      braceTensionForceLeft,
      braceCompressionForceLeft,
      braceTensionForceRight,
      braceCompressionForceRight,
      ebfLinkLength,
      ebfLinkType,
      ebfStiffenerCount,
      ebfStiffenerThickness,
      ebfStiffenerSpacing,
      xBracePlateLength,
      xBracePlateWidth,
      gussetThickness,
      gussetBeamLength,
      gussetColumnLength,
      gussetFreeEdgeLength,
      gussetBasePlateWeldSize,
      braceFasteningMethod,
      braceWeldSize,
      braceWeldLength,
      braceBoltDiameter,
      braceBoltGrade,
      braceBoltRows,
      braceBoltCols,
      gussetBeamWeldSize,
      gussetColumnWeldSize,
      spliceType,
      spliceDetailingType,
      upperColumnProfile: upperColCategory === 'built-up' 
        ? { ...upperColBuiltUp, id: 'upper-built-up', name: upperColBuiltUp.name || `BOX ${upperColBuiltUp.h}x${upperColBuiltUp.b}x${upperColBuiltUp.tw}`, category: 'built-up' as const, type: (upperColBuiltUp.shape || 'Box') as any } 
        : (columnProfiles.find(p => p.id === upperColumnProfileId) || columnProfiles[0]),
      lowerColumnProfile: colCategory === 'built-up' 
        ? { ...colBuiltUp, id: 'lower-built-up', name: colBuiltUp.name || `BOX ${colBuiltUp.h}x${colBuiltUp.b}x${colBuiltUp.tw}`, category: 'built-up' as const, type: (colBuiltUp.shape || 'Box') as any } 
        : (columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0]),
      flangePlateThickness,
      flangePlateWidth,
      flangePlateLength,
      flangeBoltGrade,
      flangeBoltDiameter,
      flangeBoltRows,
      flangeBoltCols,
      webPlateThickness,
      webPlateHeight,
      webPlateLength,
      webBoltGrade,
      webBoltDiameter,
      webBoltRows,
      webBoltCols,
      ratHoleRadius,
      ratHoleLength
    };
  }, [
    designCode, designMethod, shearForceMode, threadsCondition, beamCopeType, 
    copeDetails.length, copeDetails.depth, connectionType, connectionFamily, 
    fasteningMethod, colCategory, columnProfileId, colBuiltUp, colType, colCompositeConfig,
    beamCategory, beamProfileId, beamBuiltUp, beamType, beamCompositeConfig,
    angleCategory, angleProfileId, angleCustom, plateCategory, plateProfileId, plateCustom,
    materialId, boltStandard, boltGrade, boltDiameter, 
    boltId, electrodeId, boltRows, boltCols, spacingMode, boltSpacing, edgeDistance,
    weldSize, weldLength, shearForce, momentForce, appMode, axialForce, seismicSystem,
    connectionCategory, momentConnectionType,
    basePlateLoadingType, basePlateConcreteFc, basePlatePedestalB, basePlatePedestalN,
    basePlateGroutThickness, basePlateB, basePlateN, basePlateTp,
    anchorBoltGrade, anchorBoltDiameter, anchorBoltCount, anchorEdgeDistance,
    anchorSpacingX, anchorSpacingY, basePlateMomentY, basePlateWeldSize,
    bracingJointLocation, bracingArrangement, braceSectionType, braceProfileName, braceWidth, braceHeight,
    braceThickness, braceAngle, braceTensionForce, braceCompressionForce,
    chevronType, braceAngleLeft, braceAngleRight, braceTensionForceLeft, braceCompressionForceLeft,
    braceTensionForceRight, braceCompressionForceRight, ebfLinkLength, ebfLinkType, ebfStiffenerCount,
    ebfStiffenerThickness, ebfStiffenerSpacing, xBracePlateLength, xBracePlateWidth,
    gussetThickness, gussetBeamLength, gussetColumnLength, gussetFreeEdgeLength, gussetBasePlateWeldSize,
    braceFasteningMethod, braceWeldSize, braceWeldLength, braceBoltDiameter, braceBoltGrade, braceBoltRows,
    braceBoltCols, gussetBeamWeldSize, gussetColumnWeldSize,
    spliceType, spliceDetailingType, upperColCategory, upperColType, upperColumnProfileId,
    upperColBuiltUp, flangePlateThickness, flangePlateWidth, flangePlateLength,
    flangeBoltGrade, flangeBoltDiameter, flangeBoltRows, flangeBoltCols,
    webPlateThickness, webPlateHeight, webPlateLength, webBoltGrade, webBoltDiameter,
    webBoltRows, webBoltCols, ratHoleRadius, ratHoleLength
  ]);

  const envelopeAnalysis = useMemo<EnvelopeResult | null>(() => {
    if (!useLoadCombinations || connectionCategory === 'moment' || connectionCategory === 'base_plate' || connectionCategory === 'bracing_gusset' || connectionCategory === 'member_splice') return null;
    return analyzeLoadEnvelope(calcInput, loadCombinations, lang);
  }, [useLoadCombinations, connectionCategory, calcInput, loadCombinations, lang, calculationCount]);

  const results = useMemo(() => {
    if (useLoadCombinations && envelopeAnalysis && connectionCategory !== 'moment') {
      return envelopeAnalysis.results.find(r => r.combo.id === envelopeAnalysis.governingCombo.id)?.result 
        || calculateConnectionUnified(calcInput, lang);
    }

    return calculateConnectionUnified(calcInput, lang);
  }, [calcInput, lang, connectionCategory, momentConnectionType, momentForce, shearForce, axialForce, designCode,
      designMethod, materialId, calculationCount, useLoadCombinations, envelopeAnalysis,
      endPlateType, endPlateThickness, endPlateWidth, endPlateHeight, endPlateExtension, endPlateBoltGrade,
      endPlateBoltDiameter, boltPitchPf, boltGaugeG, boltPitchPb, endPlateFlangeWeldType, endPlateFlangeWeldSize, endPlateWebWeldSize, seismicSystem]);

  // Synchronize active connection in project schedule store
  useEffect(() => {
    if (results && calcInput) {
      syncActiveConnection(calcInput, results);
    }
  }, [results, calcInput, syncActiveConnection]);

  const isDesigning = useRef(false);

  const {
    shareUrl,
    isCopied,
    copyShareUrl,
    isInspectionMode,
    setIsInspectionMode,
    exitInspectionMode
  } = useProjectShare(calcInput);

  const handleDownloadDXF = () => {
    if (!results) return;
    try {
        const dxfString = generateDXF(calcInput, results, projectMetadata);
        const blob = new Blob([dxfString], { type: 'application/dxf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `connection_detail_${Date.now()}.dxf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("DXF Generation Error:", e);
        alert("Failed to generate DXF");
    }
  };

  const handleConfirmApplyOptimized = (conf: any) => {
    // 1. Commit pre-optimization state to Undo/Redo store
    const activeConnId = useProjectConnectionsStore.getState().activeConnectionId || 'default';
    useUndoRedoStore.getState().recordChange(activeConnId, calcInput, true);

    // 2. Apply optimized parameters to store
    if (conf.connectionFamily) setConnectionFamily(conf.connectionFamily);
    if (conf.fasteningMethod) setFasteningMethod(conf.fasteningMethod);
    if (conf.angleProfile) setAngleProfileId(conf.angleProfile.id);
    if (conf.plateProfile) setPlateProfileId(conf.plateProfile.id);
    if (conf.bolt) { 
      setBoltStandard(conf.bolt.standard); 
      setBoltGrade(conf.bolt.grade); 
      setBoltDiameter(conf.bolt.diameter); 
    }
    if (conf.boltRows !== undefined) setBoltRows(conf.boltRows);
    if (conf.boltCols !== undefined) setBoltCols(conf.boltCols);
    if (conf.weldSize !== undefined) setWeldSize(conf.weldSize);
    if (conf.weldLength !== undefined) setWeldLength(conf.weldLength);

    const store = useAppStore.getState();
    if (conf.endPlateThickness !== undefined && store.setEndPlateThickness) {
      store.setEndPlateThickness(conf.endPlateThickness);
    }
    if (conf.endPlateWidth !== undefined && store.setEndPlateWidth) {
      store.setEndPlateWidth(conf.endPlateWidth);
    }
    if (conf.endPlateHeight !== undefined && store.setEndPlateHeight) {
      store.setEndPlateHeight(conf.endPlateHeight);
    }
    if (conf.endPlateBoltDiameter !== undefined && store.setEndPlateBoltDiameter) {
      store.setEndPlateBoltDiameter(conf.endPlateBoltDiameter);
    }
    if (conf.endPlateBoltGrade !== undefined && store.setEndPlateBoltGrade) {
      store.setEndPlateBoltGrade(conf.endPlateBoltGrade);
    }
    if (conf.endPlateFlangeWeldSize !== undefined && store.setEndPlateFlangeWeldSize) {
      store.setEndPlateFlangeWeldSize(conf.endPlateFlangeWeldSize);
    }
    if (conf.endPlateWebWeldSize !== undefined && store.setEndPlateWebWeldSize) {
      store.setEndPlateWebWeldSize(conf.endPlateWebWeldSize);
    }

    // 3. Apply Bracing Gusset Plate parameters
    if (conf.gussetThickness !== undefined) setGussetThickness(conf.gussetThickness);
    if (conf.gussetBeamLength !== undefined) setGussetBeamLength(conf.gussetBeamLength);
    if (conf.gussetColumnLength !== undefined) setGussetColumnLength(conf.gussetColumnLength);
    if (conf.gussetFreeEdgeLength !== undefined) setGussetFreeEdgeLength(conf.gussetFreeEdgeLength);
    if (conf.gussetBeamWeldSize !== undefined) setGussetBeamWeldSize(conf.gussetBeamWeldSize);
    if (conf.gussetColumnWeldSize !== undefined) setGussetColumnWeldSize(conf.gussetColumnWeldSize);
    if (conf.gussetBasePlateWeldSize !== undefined) setGussetBasePlateWeldSize(conf.gussetBasePlateWeldSize);
    if (conf.braceWeldSize !== undefined) setBraceWeldSize(conf.braceWeldSize);
    if (conf.braceWeldLength !== undefined) setBraceWeldLength(conf.braceWeldLength);
    if (conf.braceBoltDiameter !== undefined) setBraceBoltDiameter(conf.braceBoltDiameter);
    if (conf.braceBoltGrade !== undefined) setBraceBoltGrade(conf.braceBoltGrade);
    if (conf.braceBoltRows !== undefined) setBraceBoltRows(conf.braceBoltRows);
    if (conf.braceBoltCols !== undefined) setBraceBoltCols(conf.braceBoltCols);
    if (conf.braceFasteningMethod !== undefined) setBraceFasteningMethod(conf.braceFasteningMethod);

    // 4. Apply Member Splice parameters
    if (conf.flangePlateThickness !== undefined) setFlangePlateThickness(conf.flangePlateThickness);
    if (conf.flangePlateWidth !== undefined) setFlangePlateWidth(conf.flangePlateWidth);
    if (conf.flangePlateLength !== undefined) setFlangePlateLength(conf.flangePlateLength);
    if (conf.flangeBoltGrade !== undefined) setFlangeBoltGrade(conf.flangeBoltGrade);
    if (conf.flangeBoltDiameter !== undefined) setFlangeBoltDiameter(conf.flangeBoltDiameter);
    if (conf.flangeBoltRows !== undefined) setFlangeBoltRows(conf.flangeBoltRows);
    if (conf.flangeBoltCols !== undefined) setFlangeBoltCols(conf.flangeBoltCols);
    if (conf.webPlateThickness !== undefined) setWebPlateThickness(conf.webPlateThickness);
    if (conf.webPlateHeight !== undefined) setWebPlateHeight(conf.webPlateHeight);
    if (conf.webPlateLength !== undefined) setWebPlateLength(conf.webPlateLength);
    if (conf.webBoltGrade !== undefined) setWebBoltGrade(conf.webBoltGrade);
    if (conf.webBoltDiameter !== undefined) setWebBoltDiameter(conf.webBoltDiameter);
    if (conf.webBoltRows !== undefined) setWebBoltRows(conf.webBoltRows);
    if (conf.webBoltCols !== undefined) setWebBoltCols(conf.webBoltCols);

    // Synchronize to Active Project Connection in schedule store
    if (activeConnId) {
      const activeConn = useProjectConnectionsStore.getState().connections.find(c => c.id === activeConnId);
      if (activeConn) {
        useProjectConnectionsStore.getState().updateConnection(activeConnId, {
          inputs: {
            ...activeConn.inputs,
            ...conf
          }
        });
      }
    }

    setAppMode('design');
    setCalculationCount(prev => prev + 1);
    
    // Seamless transition to Results Studio
    setTimeout(() => {
      setWorkflowStage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 150);
  };

  const handleRunAction = (action: 'check' | 'design') => {
    if (action === 'design') {
      // Intercept auto-design: open Before vs. After Diff Modal without altering store blindly
      setShowOptimizeDiffModal(true);
      return;
    }

    setIsCalculating(true);
    setAppMode('check');
    setCalculationCount(prev => prev + 1);
    
    // Seamless transition to Results Studio
    setTimeout(() => {
      setIsCalculating(false);
      setWorkflowStage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 150);
  };

  // Dedicated Mobile Inspection View Mode (e.g. accessed via QR code or header button)
  if (isInspectionMode) {
    return (
      <MobileInspectionView
        input={calcInput}
        result={results}
        lang={lang}
        metadata={projectMetadata}
        onExitInspection={exitInspectionMode}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200 flex flex-col font-sans">
      {/* Global Drag and Drop Zone for .xvira Project Files */}
      <XviraDropZone lang={lang} />

      {/* Redesigned 3-Section Header */}
      <AppHeader
        workflowStage={workflowStage}
        setWorkflowStage={setWorkflowStage}
        lang={lang}
        setLang={setLang}
        isDarkMode={isDarkMode}
        setIsDarkMode={(dark) => setTheme(dark ? 'dark' : 'light')}
        onToggleTheme={toggleTheme}
        user={neonUser}
        tenant={neonTenant}
        isSignedIn={isSignedIn}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onOpenTeamModal={() => setShowTeamModal(true)}
        onOpenCrmModal={() => setShowCrmModal(true)}
        onOpenInventoryModal={() => setShowInventoryModal(true)}
        onOpenFabricationModal={() => setShowFabricationModal(true)}
        onOpenInspectionModal={() => setShowInspectionModal(true)}
        onOpenCatalogModal={() => {
          setCatalogInitialPage(1);
          setShowCatalogModal(true);
        }}
        onOpenEtabsModal={() => setShowEtabsModal(true)}
        onOpenProjectModal={() => setShowProjectModal(true)}
        onOpenInspectionMode={() => setIsInspectionMode(true)}
        onSaveProject={saveProject}
        onOpenLoadModal={() => setShowLoadModal(true)}
        onOpenSettingsModal={() => setShowSettings(true)}
        onOpenScheduleModal={() => setScheduleModalOpen(true)}
        onOpenCalculatorModal={() => setShowCalculatorModal(true)}
        onSaveToGoogleDrive={handleSaveToGoogleDrive}
        onOpenDrivePickerModal={() => setShowDrivePickerModal(true)}
        isSavingToDrive={isSavingToDrive}
        activeMainView={activeMainView}
        setActiveMainView={setActiveMainView}
      />

      {/* Main Viewport: Landing Hero View or Design Studio */}
      {activeMainView === 'landing' ? (
        <LandingHeroView
          lang={lang}
          onEnterStudio={(preferredCategory) => {
            if (preferredCategory) {
              setConnectionCategory(preferredCategory);
            }
            setActiveMainView('studio');
            setWorkflowStage('input');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCatalog={(page = 1) => {
            setCatalogInitialPage(page);
            setShowCatalogModal(true);
          }}
          onOpenTeamModal={() => setShowTeamModal(true)}
          onOpenEtabsModal={() => setShowEtabsModal(true)}
        />
      ) : (
        /* Main Studio Viewport */
        <main className="flex-1 max-w-7xl w-full mx-auto p-2.5 sm:p-4 md:p-5 space-y-3 sm:space-y-3.5">
          {/* Multi-Connection Quick Switcher Bar */}
          <ConnectionSwitcherBar
            lang={lang}
            onOpenScheduleModal={() => setScheduleModalOpen(true)}
            onConnectionSwitched={handleConnectionSwitched}
          />

          {workflowStage === 'input' ? (
            <ModernInputStudio 
              onRunAction={handleRunAction} 
              isCalculating={isCalculating} 
            />
          ) : (
            <ModernResultsStudio
              result={results}
              input={calcInput}
              lang={lang}
              onModifyInputs={() => {
                setWorkflowStage('input');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onReCalculate={handleRunAction}
              isCalculating={isCalculating}
              envelopeResult={envelopeAnalysis}
            />
          )}
        </main>
      )}

      {/* Global Status Footer - Industrial Neumorphic bar */}
      <footer className="h-8 bg-[#e8ecf1] dark:bg-slate-900 border-t border-[#c8cdd6] dark:border-slate-800 flex items-center px-4 md:px-6 justify-between text-xs text-[#555555] dark:text-slate-400 shrink-0 shadow-inner">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#333333] dark:text-slate-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#d6b659] shadow-xs inline-block"></span>
            <span>Xvira PRO</span>
            <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 px-1 py-0.2 rounded leading-none">
              v4.3
            </span>
            <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-500 inline-block opacity-60" />
            <span>Steel Connection Design</span>
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-500 inline-block opacity-60" />
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {calcInput.columnProfile.name} / {calcInput.beamProfile.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* Active Project Currency Indicator / Selector */}
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-md border border-amber-500/20 transition-colors cursor-pointer"
            title={lang === 'fa' ? 'واحد پولی جاری پروژه - کلیک جهت تغییر ارز و نرخ‌ها' : 'Active Project Currency - Click to configure'}
          >
            <Coins className="w-3 h-3 text-amber-500" />
            <span>{getCurrencyConfig(activeCurrency).flag}</span>
            <span>{getCurrencyConfig(activeCurrency).symbol}</span>
            <span className="font-mono text-[10px]">({activeCurrency})</span>
          </button>

          <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-500 inline-block opacity-60" />

          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${results.isPass ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            <span>{results.isPass ? t('status.approved', lang) : t('status.needsReview', lang)}</span>
          </div>
          <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-500 inline-block opacity-60" />
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {unitSystem === 'imperial' ? t('status.unitImperial', lang) : t('status.unitMetric', lang)}
          </span>
        </div>
      </footer>

      {/* Engineering Settings Modal */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        lang={lang}
        currentDesignMethod={designMethod}
        onUpdateDesignMethod={setDesignMethod}
        showStampAndSignature={projectMetadata.showStampAndSignature}
        onUpdateStampAndSignature={(val) => setProjectMetadata({ showStampAndSignature: val })}
      />

      {/* Load Project Modal with SVG Vector Thumbnails & Visual Navigation */}
      <ProjectLoadModal
        isOpen={showLoadModal}
        onClose={() => setShowLoadModal(false)}
        projects={savedProjects}
        onLoadProject={loadProject}
        onDeleteProject={deleteProject}
        onImport={handleImport}
        onExport={exportProjects}
        lang={lang}
        userEmail={neonUser?.email}
        tenantName={neonTenant?.name}
        onOpenReviewModal={(p) => {
          setReviewingProject(p);
          setShowReviewModal(true);
        }}
      />

      {/* 4-Eyes Principle Peer Review & Digital Verification Stamp Modal */}
      <ProjectReviewModal
        isOpen={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
          setReviewingProject(null);
        }}
        project={reviewingProject}
        currentUser={neonUser}
        currentTenant={neonTenant}
        lang={lang}
        onProjectUpdated={(updated) => {
          setSavedProjects(prev => prev.map(p => p.id === updated.id ? updated : p));
          setReviewingProject(updated);
        }}
      />


      {/* ETABS Full Building Batch Importer & Auto-Typing Modal */}
      <ETABSBatchModal 
        isOpen={showEtabsModal} 
        onClose={() => setShowEtabsModal(false)}
        lang={lang}
        onOpenScheduleModal={() => setScheduleModalOpen(true)}
      />

      {/* Project Title Block & Engineering Metadata Modal */}
      <ProjectMetadataModal 
        isOpen={showProjectModal} 
        onClose={() => setShowProjectModal(false)} 
      />

      {/* Project-Wide Schedule & MTO Modal */}
      <ProjectScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        lang={lang}
        onSelectConnectionToEdit={(id) => {
          const conn = useProjectConnectionsStore.getState().connections.find(c => c.id === id);
          if (conn) {
            handleConnectionSwitched(conn);
            useAppStore.getState().setActiveMainView('INPUTS');
            useAppStore.getState().setCurrentWizardStep(1);
          }
        }}
      />

      {/* Engineering Calculator & Structural Unit Converter Modal */}
      <EngineeringCalculatorModal
        isOpen={showCalculatorModal}
        onClose={() => setShowCalculatorModal(false)}
        lang={lang}
      />

      {/* Automated Optimization Preview & Comparison Diff Modal */}
      <OptimizationDiffModal
        isOpen={showOptimizeDiffModal}
        onClose={() => setShowOptimizeDiffModal(false)}
        input={calcInput}
        lang={lang}
        onConfirmApply={handleConfirmApplyOptimized}
      />

      {/* Neon Auth Modal for Workspace Registration and Login */}
      <NeonAuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        lang={lang}
        triggerReason={authTriggerReason}
        onSuccess={handleAuthSuccess}
      />

      {/* Technical Office Team & Subordinates Management Modal */}
      <TeamManagementModal
        isOpen={showTeamModal}
        onClose={() => setShowTeamModal(false)}
        lang={lang}
        currentUser={neonUser}
        currentTenant={neonTenant}
        onTenantChange={(t) => setNeonTenant(t)}
      />

      {/* CRM Clients & Technical Dossiers Management Modal */}
      <CrmDossierModal
        isOpen={showCrmModal}
        onClose={() => setShowCrmModal(false)}
        lang={lang}
        currentUser={neonUser}
        currentTenant={neonTenant}
        onApplyDossierToProject={(dossier) => {
          setProjectMetadata({
            ...projectMetadata,
            projectName: dossier.title,
            dossierNumber: dossier.dossierNumber,
            clientName: dossier.client?.name || dossier.title,
          });
        }}
      />

      {/* Steel Workshop Inventory & Stock Management Modal */}
      <InventoryManagementModal
        isOpen={showInventoryModal}
        onClose={() => setShowInventoryModal(false)}
        lang={lang}
        currentUser={neonUser}
        currentTenant={neonTenant}
      />

      {/* Steel Fabrication Line & Financial Invoicing Modal */}
      <FabricationManagementModal
        isOpen={showFabricationModal}
        onClose={() => setShowFabricationModal(false)}
        lang={lang}
        currentUser={neonUser}
        currentTenant={neonTenant}
      />

      {/* Site Erection & QA/QC Quality Inspection Management Modal */}
      <SiteInspectionManagementModal
        isOpen={showInspectionModal}
        onClose={() => setShowInspectionModal(false)}
        lang={lang}
        currentUser={neonUser}
        currentTenant={neonTenant}
        onOpenMobileInspection={() => setIsInspectionMode(true)}
      />

      {/* Google Drive Cloud Projects Picker Modal */}
      <DrivePickerModal
        isOpen={showDrivePickerModal}
        onClose={() => setShowDrivePickerModal(false)}
        lang={lang}
        userEmail={neonUser?.email}
        onProjectLoaded={() => setCalculationCount(prev => prev + 1)}
      />

      {/* 24-Page Engineering Catalog & User Guide Modal */}
      <SoftwareCatalogModal
        isOpen={showCatalogModal}
        onClose={() => setShowCatalogModal(false)}
        lang={lang}
        initialPage={catalogInitialPage}
      />

      {/* Global Toast Notification */}
      <AnimatePresence>
        {toastNotification && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed top-20 start-1/2 -translate-x-1/2 z-[100] max-w-lg w-[92vw] sm:w-auto shadow-2xl rounded-2xl bg-slate-900/95 text-white border border-amber-500/50 backdrop-blur-md px-4 py-3 flex items-center gap-3 select-none"
            dir={isRtlLanguage(lang) ? 'rtl' : 'ltr'}
          >
            <div className={`p-2 rounded-xl shrink-0 ${
              toastNotification.type === 'warning'
                ? 'bg-amber-500/20 text-amber-400'
                : toastNotification.type === 'info'
                ? 'bg-sky-500/20 text-sky-400'
                : 'bg-emerald-500/20 text-emerald-400'
            }`}>
              {toastNotification.type === 'warning' ? (
                <AlertTriangle className="w-4 h-4" />
              ) : toastNotification.type === 'info' ? (
                <Sparkles className="w-4 h-4" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
            </div>

            <p className="text-xs font-semibold leading-relaxed flex-1 text-slate-100">
              {toastNotification.message}
            </p>

            <button
              onClick={clearToast}
              className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer shrink-0"
              aria-label="Dismiss Toast"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
