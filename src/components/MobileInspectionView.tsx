import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { 
  CalcInput, CalcResult, Language, FieldInspectionSignOff, ProjectMetadata 
} from '../types';
import { 
  CheckCircle2, AlertTriangle, XCircle, Share2, ZoomIn, ZoomOut, 
  RotateCcw, SlidersHorizontal, ShieldCheck, ClipboardCheck, 
  Building2, Layers, Sparkles, UserCheck, Calendar, ArrowRight,
  Maximize2, Minimize2, Copy, Check, FileText, Smartphone, ExternalLink,
  ChevronDown, ChevronUp, Info, Wrench, Shield
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { t } from '../locales';

interface Props {
  input: CalcInput;
  result?: CalcResult | null;
  lang: Language;
  metadata?: ProjectMetadata;
  onExitInspection: () => void;
}

export function MobileInspectionView({
  input,
  result,
  lang,
  metadata,
  onExitInspection
}: Props) {
  const [activeTab, setActiveTab] = useState<'checklist' | 'drawing' | 'signoff'>('checklist');
  const [showShareModal, setShowShareModal] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Inspector Sign-Off state
  const [inspectorName, setInspectorName] = useState(() => localStorage.getItem('xvira_inspector_name') || '');
  const [licenseNo, setLicenseNo] = useState(() => localStorage.getItem('xvira_inspector_license') || '');
  const [inspectorOrg, setInspectorOrg] = useState(() => localStorage.getItem('xvira_inspector_org') || '');
  const [status, setStatus] = useState<'approved' | 'conditional' | 'rejected'>('approved');
  const [notes, setNotes] = useState('');
  const [checks, setChecks] = useState({
    profilesMatch: true,
    boltsGradeAndTorque: true,
    weldSizeAndQuality: true,
    plateThicknessAndClearance: true,
    surfacePrepAndCorrosion: true
  });
  const [savedSignOff, setSavedSignOff] = useState<FieldInspectionSignOff | null>(null);
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  // Load existing sign-off from localStorage
  const storageKey = useMemo(() => {
    return `xvira_inspect_${metadata?.dossierNumber || 'default'}_${input.columnProfile?.id}_${input.beamProfile?.id}`;
  }, [metadata?.dossierNumber, input.columnProfile?.id, input.beamProfile?.id]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed: FieldInspectionSignOff = JSON.parse(stored);
        setSavedSignOff(parsed);
        setInspectorName(parsed.inspectorName || '');
        setLicenseNo(parsed.licenseNumber || '');
        setInspectorOrg(parsed.inspectorOrg || '');
        setStatus(parsed.status);
        setNotes(parsed.notes || '');
        if (parsed.checklist) setChecks(parsed.checklist);
      }
    } catch (e) {
      console.error(e);
    }
  }, [storageKey]);

  // Touch Zoom & Pan State for 2D Schematic
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isFullScreenDrawing, setIsFullScreenDrawing] = useState(false);
  const drawingContainerRef = useRef<HTMLDivElement>(null);
  const touchStartDistRef = useRef<number | null>(null);
  const touchStartPanRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      touchStartDistRef.current = dist;
    } else if (e.touches.length === 1) {
      touchStartPanRef.current = {
        x: e.touches[0].clientX - pan.x,
        y: e.touches[0].clientY - pan.y
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchStartDistRef.current) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const factor = dist / touchStartDistRef.current;
      setScale(prev => Math.min(3.5, Math.max(0.6, prev * factor)));
      touchStartDistRef.current = dist;
    } else if (e.touches.length === 1 && touchStartPanRef.current) {
      setPan({
        x: e.touches[0].clientX - touchStartPanRef.current.x,
        y: e.touches[0].clientY - touchStartPanRef.current.y
      });
    }
  };

  const handleTouchEnd = () => {
    touchStartDistRef.current = null;
    touchStartPanRef.current = null;
  };

  const resetTransform = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  // Dimensions & Details Calculations
  const { 
    columnProfile, beamProfile, angleProfile, plateProfile, connectionFamily, 
    bolt, fasteningMethod, boltCols, boltRows, spacingMode, boltSpacing, edgeDistance, 
    weldSize, weldLength, connectionCategory, momentConnectionType, momentForce, 
    shearForce, axialForce, material 
  } = input;

  const isMoment = connectionCategory === 'moment';
  const isDoubleAngle = connectionFamily === 'double_angle';
  const isEndPlate = connectionFamily === 'end_plate';
  const isAngle = isDoubleAngle || connectionFamily === 'seated' || connectionFamily === 'top_seat_angle';
  const connProfile = (isAngle ? angleProfile : plateProfile) || angleProfile || plateProfile;

  const s = spacingMode === 'manual' && boltSpacing ? boltSpacing : (bolt ? Math.max(3 * bolt.diameter, 40) : 50);
  const Le = spacingMode === 'manual' && edgeDistance ? edgeDistance : (bolt ? Math.max(1.5 * bolt.diameter, 25) : 30);
  const totalBoltCount = boltRows * boltCols * (isDoubleAngle ? 2 : 1);

  // Handle Sign-off Save
  const handleSaveSignOff = () => {
    if (!inspectorName.trim()) {
      alert(lang === 'fa' ? 'لطفاً نام مهندس ناظر را وارد نمایید.' : 'Please enter inspector name.');
      return;
    }

    const record: FieldInspectionSignOff = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      inspectorName: inspectorName.trim(),
      inspectorOrg: inspectorOrg.trim(),
      licenseNumber: licenseNo.trim(),
      inspectionDate: new Date().toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      status,
      checklist: checks,
      notes: notes.trim(),
      timestamp: Date.now()
    };

    localStorage.setItem('xvira_inspector_name', inspectorName.trim());
    localStorage.setItem('xvira_inspector_license', licenseNo.trim());
    localStorage.setItem('xvira_inspector_org', inspectorOrg.trim());
    localStorage.setItem(storageKey, JSON.stringify(record));

    setSavedSignOff(record);
    setSaveSuccessNotice(true);
    setTimeout(() => setSaveSuccessNotice(false), 3500);
  };

  const liveUrl = typeof window !== 'undefined' ? window.location.href : '';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(liveUrl).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans pb-12 selection:bg-[#d6b659] selection:text-slate-950" dir={lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Mobile Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#8C7326] via-[#d6b659] to-[#F4E2A6] p-1 flex items-center justify-center shadow-md">
              <ShieldCheck className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-sm tracking-tight text-white">Xvira PRO</span>
                <span className="text-[9px] font-mono font-bold bg-[#d6b659]/20 text-[#d6b659] border border-[#d6b659]/30 px-1.5 py-0.2 rounded">
                  FIELD
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">
                {lang === 'fa' ? 'نظارت کارگاهی و انطباق سنجی سازه' : 'Field Verification & Sign-off'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowShareModal(true)}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
              title={lang === 'fa' ? 'اشتراک‌گذاری و QR Code' : 'Share QR Code'}
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={onExitInspection}
              className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#d6b659] hover:bg-[#c4a54c] text-slate-950 transition-all shadow-sm"
              title={lang === 'fa' ? 'ورود به استودیوی طراحی کامل' : 'Open Full Studio'}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{lang === 'fa' ? 'استودیوی کامل' : 'Full Studio'}</span>
            </button>
          </div>
        </div>

        {/* Project & Connection Quick Info Bar */}
        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-2 truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-bold text-slate-200 truncate">
              {columnProfile?.name || 'Col'} <span className="text-slate-500">×</span> {beamProfile?.name || 'Beam'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
              {metadata?.dossierNumber || 'XVIRA-FIELD'}
            </span>
            {result && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                result.isPass ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}>
                {result.isPass ? (lang === 'fa' ? 'تایید محاسباتی' : 'PASS') : (lang === 'fa' ? 'نیاز به بازنگری' : 'CHECK')} ({result.utilization.toFixed(2)})
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Navigation Tabs (Mobile bottom/top segment) */}
      <div className="px-4 pt-3 pb-1">
        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('checklist')}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'checklist' 
                ? 'bg-gradient-to-r from-[#d6b659] to-[#c4a54c] text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'ابعاد کلیدی' : 'Dimensions'}</span>
          </button>

          <button
            onClick={() => setActiveTab('drawing')}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'drawing' 
                ? 'bg-gradient-to-r from-[#d6b659] to-[#c4a54c] text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'نقشه لمسی ۲D' : '2D Schematic'}</span>
          </button>

          <button
            onClick={() => setActiveTab('signoff')}
            className={`flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              activeTab === 'signoff' 
                ? 'bg-gradient-to-r from-[#d6b659] to-[#c4a54c] text-slate-950 shadow-md' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{lang === 'fa' ? 'تایید ناظر' : 'Sign-Off'}</span>
            {savedSignOff && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-3 space-y-4 max-w-lg mx-auto w-full">
        {/* ================= TAB 1: KEY DIMENSIONAL CHECKLIST ================= */}
        {activeTab === 'checklist' && (
          <div className="space-y-3.5 animate-fadeIn">
            {/* Quick Status Banner */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  {lang === 'fa' ? 'نوع اتصال و آیین‌نامه' : 'Connection & Standard'}
                </div>
                <div className="text-xs font-bold text-white mt-0.5">
                  {isMoment ? `گیردار (${momentConnectionType})` : `برشی (${connectionFamily})`} 
                  <span className="text-slate-500 mx-1.5">•</span> 
                  {input.designCode === 'INBC' ? 'مبحث ۱۰ مقررات ملی' : 'AISC 360-16'}
                </div>
              </div>
              <div className="text-end">
                <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  {lang === 'fa' ? 'روش طراحی' : 'Design Method'}
                </div>
                <div className="text-xs font-mono font-bold text-[#d6b659] mt-0.5">
                  {input.designMethod}
                </div>
              </div>
            </div>

            {/* 1. Profiles Card */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <Building2 className="w-4 h-4 text-[#d6b659]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                  {lang === 'fa' ? '۱. مقاطع تیر و ستون (Profiles)' : '1. Beam & Column Profiles'}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-slate-400 block">{lang === 'fa' ? 'مقطع ستون:' : 'Column Profile:'}</span>
                  <span className="text-xs font-black text-white block mt-0.5">{columnProfile?.name}</span>
                  <span className="text-[10px] font-mono text-slate-400 block mt-1">
                    {columnProfile?.h} × {columnProfile?.b} × {columnProfile?.tw}{columnProfile?.tf ? ` × ${columnProfile.tf}` : ''} mm
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
                  <span className="text-[10px] font-bold text-slate-400 block">{lang === 'fa' ? 'مقطع تیر:' : 'Beam Profile:'}</span>
                  <span className="text-xs font-black text-white block mt-0.5">{beamProfile?.name}</span>
                  <span className="text-[10px] font-mono text-slate-400 block mt-1">
                    {beamProfile?.h} × {beamProfile?.b} × {beamProfile?.tw}{beamProfile?.tf ? ` × ${beamProfile.tf}` : ''} mm
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1">
                <span>{lang === 'fa' ? 'جنس فولاد مصرفی:' : 'Steel Material:'}</span>
                <span className="font-bold text-slate-200 font-mono">
                  {material?.name || 'ST37'} (Fy = {material?.fy || 240} MPa)
                </span>
              </div>
            </div>

            {/* 2. Fasteners & Connection Part Card */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <Wrench className="w-4 h-4 text-[#d6b659]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                  {lang === 'fa' ? '۲. قطعه اتصال و پیچ‌ها (Fasteners & Plate)' : '2. Connection Parts & Fasteners'}
                </h3>
              </div>

              {/* Part Details */}
              <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-medium">
                    {isAngle ? (lang === 'fa' ? 'نبشی اتصال:' : 'Angle Profile:') : (lang === 'fa' ? 'ورق اتصال:' : 'Plate:')}
                  </span>
                  <span className="font-bold text-white">{connProfile?.name || 'L 100x100x10'}</span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>{lang === 'fa' ? 'ابعاد و ضخامت قطعه:' : 'Dimensions & Thickness:'}</span>
                  <span className="font-mono text-slate-200 font-bold">
                    {connProfile?.h} × {connProfile?.b} × t={connProfile?.tw} mm
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>{lang === 'fa' ? 'طول اتصال:' : 'Connection Length:'}</span>
                  <span className="font-mono text-[#d6b659] font-bold">
                    L = {Math.round(weldLength || (boltRows * s + 2 * Le))} mm
                  </span>
                </div>
              </div>

              {/* Bolt Details */}
              {fasteningMethod !== 'welded' && bolt && (
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="p-2 bg-slate-950/40 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">{lang === 'fa' ? 'قطر و گرید پیچ:' : 'Bolt Dia & Grade:'}</span>
                    <span className="font-bold text-white font-mono mt-0.5 block">
                      M{bolt.diameter} (Grade {bolt.grade})
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      {bolt.standard}
                    </span>
                  </div>

                  <div className="p-2 bg-slate-950/40 rounded border border-slate-800">
                    <span className="text-[10px] text-slate-400 block">{lang === 'fa' ? 'آرایش پیچ‌ها:' : 'Bolt Layout:'}</span>
                    <span className="font-bold text-white font-mono mt-0.5 block">
                      {boltRows} rows × {boltCols} col ({totalBoltCount} پیچ)
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      s = {Math.round(s)} mm | Le = {Math.round(Le)} mm
                    </span>
                  </div>
                </div>
              )}

              {/* Weld Details */}
              {(fasteningMethod === 'welded' || weldSize > 0) && (
                <div className="p-2 bg-slate-950/40 rounded border border-slate-800 text-xs flex justify-between items-center">
                  <span className="text-slate-400">{lang === 'fa' ? 'بُعد ساق و طول جوش:' : 'Weld Size & Length:'}</span>
                  <span className="font-mono font-bold text-rose-400">
                    aw = {weldSize} mm | Lw = {weldLength} mm (E70XX)
                  </span>
                </div>
              )}
            </div>

            {/* 3. Applied Loads Card */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <Shield className="w-4 h-4 text-[#d6b659]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                  {lang === 'fa' ? '۳. بارهای طراحی کنترل‌شده (Design Demands)' : '3. Design Demands'}
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-bold">{lang === 'fa' ? 'برش Vu' : 'Shear Vu'}</span>
                  <span className="text-xs font-mono font-black text-amber-400 mt-0.5 block">{shearForce} kN</span>
                </div>
                <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-bold">{lang === 'fa' ? 'محوری Pu' : 'Axial Pu'}</span>
                  <span className="text-xs font-mono font-black text-blue-400 mt-0.5 block">{axialForce} kN</span>
                </div>
                <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-bold">{lang === 'fa' ? 'لنگر Mu' : 'Moment Mu'}</span>
                  <span className="text-xs font-mono font-black text-emerald-400 mt-0.5 block">{momentForce} kN.m</span>
                </div>
              </div>
            </div>

            {/* Quick Action Button to Sign-off */}
            <button
              onClick={() => setActiveTab('signoff')}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#d6b659] to-[#b59948] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform"
            >
              <UserCheck className="w-4 h-4" />
              <span>{lang === 'fa' ? 'ثبت و تاییدیه نظارت کارگاهی' : 'Proceed to Field Sign-off'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        )}

        {/* ================= TAB 2: TOUCH-OPTIMIZED 2D SCHEMATIC ================= */}
        {activeTab === 'drawing' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#d6b659]" />
                <span>{lang === 'fa' ? 'بزرگ‌نمایی با دو انگشت (Pinch to Zoom) یا کلیدها' : 'Pinch with 2 fingers to zoom or use buttons'}</span>
              </span>
              <span className="font-mono text-[11px] text-slate-300 font-bold">
                {Math.round(scale * 100)}%
              </span>
            </div>

            {/* Canvas Viewport Container */}
            <div 
              ref={drawingContainerRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className={`relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden touch-none select-none shadow-inner flex items-center justify-center ${
                isFullScreenDrawing ? 'fixed inset-0 z-50 rounded-none bg-slate-950' : 'h-[380px]'
              }`}
            >
              {/* Overlay Controls */}
              <div className="absolute top-3 end-3 flex flex-col gap-1.5 z-20 bg-slate-950/80 p-1 rounded-xl border border-slate-800 shadow-md backdrop-blur-xs">
                <button
                  onClick={() => setScale(s => Math.min(3.5, s + 0.25))}
                  className="p-2 text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg active:scale-95"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setScale(s => Math.max(0.5, s - 0.25))}
                  className="p-2 text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg active:scale-95"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={resetTransform}
                  className="p-2 text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg active:scale-95"
                  title="Reset View"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsFullScreenDrawing(!isFullScreenDrawing)}
                  className="p-2 text-slate-200 hover:text-white hover:bg-slate-800 rounded-lg active:scale-95"
                  title="Toggle Fullscreen"
                >
                  {isFullScreenDrawing ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>

              {/* Grid Background Pattern */}
              <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none">
                <defs>
                  <pattern id="grid-inspect" width="30" height="30" patternUnits="userSpaceOnUse">
                    <path d="M 30 0 L 0 0 0 30" fill="none" stroke="currentColor" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid-inspect)" />
              </svg>

              {/* Scalable & Pannable SVG */}
              <div 
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
                  transformOrigin: 'center center',
                  transition: touchStartDistRef.current ? 'none' : 'transform 0.1s ease-out'
                }}
                className="w-[700px] h-[400px] flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing"
              >
                <svg viewBox="0 0 800 450" className="w-full h-full">
                  {/* Column element */}
                  <rect x="120" y="30" width="120" height="390" fill="#1e293b" stroke="#475569" strokeWidth="2" rx="3" />
                  <text x="180" y="60" fill="#94a3b8" fontSize="12" fontWeight="bold" textAnchor="middle">{columnProfile?.name}</text>
                  
                  {/* Beam element */}
                  <rect x="240" y="110" width="400" height="230" fill="#0f766e" stroke="#14b8a6" strokeWidth="2" rx="2" />
                  <text x="440" y="150" fill="#ccfbf1" fontSize="13" fontWeight="bold" textAnchor="middle">{beamProfile?.name}</text>
                  <text x="440" y="175" fill="#99f6e4" fontSize="11" textAnchor="middle">h = {beamProfile?.h} mm</text>

                  {/* Beam Top & Bottom Flanges */}
                  <rect x="240" y="110" width="400" height="14" fill="#115e59" />
                  <rect x="240" y="326" width="400" height="14" fill="#115e59" />

                  {/* Connection Part (Angle or Plate) */}
                  <rect 
                    x="240" 
                    y="145" 
                    width="65" 
                    height="160" 
                    fill="#ca8a04" 
                    stroke="#eab308" 
                    strokeWidth="2" 
                    rx="3" 
                  />
                  <text x="272" y="165" fill="#fef08a" fontSize="10" fontWeight="bold" textAnchor="middle">
                    {connProfile?.name?.split(' ')[0] || 'PL'}
                  </text>

                  {/* Bolts Rows & Cols */}
                  {Array.from({ length: Math.min(6, Math.max(1, boltRows)) }).map((_, rIdx) => {
                    const boltY = 175 + rIdx * (110 / Math.max(1, boltRows - 1 || 1));
                    return (
                      <g key={`bolt-r-${rIdx}`}>
                        {/* Bolt on web */}
                        <circle cx="272" cy={boltY} r="7" fill="#0f172a" stroke="#f8fafc" strokeWidth="2" />
                        <line x1="267" y1={boltY} x2="277" y2={boltY} stroke="#f8fafc" strokeWidth="1.5" />
                        <line x1="272" y1={boltY - 5} x2="272" y2={boltY + 5} stroke="#f8fafc" strokeWidth="1.5" />
                      </g>
                    );
                  })}

                  {/* Welds representation */}
                  {(fasteningMethod === 'welded' || weldSize > 0) && (
                    <line x1="240" y1="145" x2="240" y2="305" stroke="#ef4444" strokeWidth="6" strokeDasharray="6,4" strokeLinecap="round" />
                  )}

                  {/* Dimension Callouts */}
                  {/* Distance Le */}
                  <line x1="315" y1="145" x2="315" y2="175" stroke="#ef4444" strokeWidth="1.5" />
                  <line x1="310" y1="145" x2="320" y2="145" stroke="#ef4444" strokeWidth="1.5" />
                  <line x1="310" y1="175" x2="320" y2="175" stroke="#ef4444" strokeWidth="1.5" />
                  <text x="325" y="162" fill="#f87171" fontSize="11" fontWeight="bold" dominantBaseline="middle">Le = {Le} mm</text>

                  {/* Spacing s */}
                  {boltRows > 1 && (
                    <>
                      <line x1="315" y1="175" x2="315" y2={175 + (110 / (boltRows - 1))} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1="310" y1={175 + (110 / (boltRows - 1))} x2="320" y2={175 + (110 / (boltRows - 1))} stroke="#38bdf8" strokeWidth="1.5" />
                      <text x="325" y={175 + (55 / (boltRows - 1))} fill="#38bdf8" fontSize="11" fontWeight="bold" dominantBaseline="middle">s = {Math.round(s)} mm</text>
                    </>
                  )}

                  {/* Connection Plate Height Callout */}
                  <line x1="225" y1="145" x2="225" y2="305" stroke="#eab308" strokeWidth="1.5" />
                  <line x1="220" y1="145" x2="230" y2="145" stroke="#eab308" strokeWidth="1.5" />
                  <line x1="220" y1="305" x2="230" y2="305" stroke="#eab308" strokeWidth="1.5" />
                  <text x="215" y="225" fill="#facc15" fontSize="11" fontWeight="bold" textAnchor="end" dominantBaseline="middle">L = 160 mm</text>
                </svg>
              </div>
            </div>

            {/* Quick Dimension Card summary */}
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-[11px] grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block">{lang === 'fa' ? 'فاصله لبه تا اولین پیچ:' : 'Edge distance Le:'}</span>
                <span className="font-bold text-slate-200 font-mono">{Le} mm</span>
              </div>
              <div>
                <span className="text-slate-400 block">{lang === 'fa' ? 'فاصله گام بین پیچ‌ها:' : 'Bolt pitch spacing s:'}</span>
                <span className="font-bold text-slate-200 font-mono">{Math.round(s)} mm</span>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: INSPECTOR SIGN-OFF & VERIFICATION ================= */}
        {activeTab === 'signoff' && (
          <div className="space-y-4 animate-fadeIn">
            {saveSuccessNotice && (
              <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {lang === 'fa' 
                    ? 'صورت‌جلسه تاییدیه نظارت کارگاهی با موفقیت ثبت و ذخیره شد.' 
                    : 'Field inspection sign-off record successfully saved.'}
                </span>
              </div>
            )}

            {/* Existing Stored Sign-off Badge */}
            {savedSignOff && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">{lang === 'fa' ? 'آخرین وضعیت تاییدیه:' : 'Last Inspection Status:'}</span>
                  <span className={`font-black uppercase mt-0.5 inline-block ${
                    savedSignOff.status === 'approved' ? 'text-emerald-400' :
                    savedSignOff.status === 'conditional' ? 'text-amber-400' : 'text-rose-400'
                  }`}>
                    {savedSignOff.status === 'approved' ? (lang === 'fa' ? 'تایید نهایی و بدون نقص' : 'APPROVED') :
                     savedSignOff.status === 'conditional' ? (lang === 'fa' ? 'تایید مشروط با اصلاحات' : 'CONDITIONAL') :
                     (lang === 'fa' ? 'رد شده و عدم انطباق' : 'REJECTED')}
                  </span>
                </div>
                <div className="text-end">
                  <span className="text-[10px] text-slate-400 block">{savedSignOff.inspectorName}</span>
                  <span className="text-[10px] font-mono text-slate-500">{savedSignOff.inspectionDate}</span>
                </div>
              </div>
            )}

            {/* Inspection Checklist Form */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                <ShieldCheck className="w-4 h-4 text-[#d6b659]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-200">
                  {lang === 'fa' ? 'چک‌لیست کنترل فیزیکی کارگاه' : 'Physical Verification Checklist'}
                </h3>
              </div>

              {/* Checklist Items */}
              <div className="space-y-2.5 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800/80">
                  <input
                    type="checkbox"
                    checked={checks.profilesMatch}
                    onChange={e => setChecks({ ...checks, profilesMatch: e.target.checked })}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 text-[#d6b659] focus:ring-[#d6b659] accent-[#d6b659]"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {lang === 'fa' ? 'تطابق مقاطع تیر و ستون' : 'Profiles Dimensional Verification'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      {columnProfile?.name} و {beamProfile?.name} با نقشه‌های مصوب سازه همخوانی دارد.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800/80">
                  <input
                    type="checkbox"
                    checked={checks.boltsGradeAndTorque}
                    onChange={e => setChecks({ ...checks, boltsGradeAndTorque: e.target.checked })}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 text-[#d6b659] focus:ring-[#d6b659] accent-[#d6b659]"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {lang === 'fa' ? 'کنترل رده و سفت‌کردن پیچ‌ها (Torque / Snug)' : 'Bolt Grade & Tightening Verification'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      قطر M{bolt?.diameter} گرید {bolt?.grade} و سفت‌کردن کامل با واشر فنری/ساده تایید است.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800/80">
                  <input
                    type="checkbox"
                    checked={checks.weldSizeAndQuality}
                    onChange={e => setChecks({ ...checks, weldSizeAndQuality: e.target.checked })}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 text-[#d6b659] focus:ring-[#d6b659] accent-[#d6b659]"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {lang === 'fa' ? 'کیفیت و بعد خط جوش' : 'Weld Size & Visual Quality'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      بعد ساق جوش ({weldSize} mm) و سلامت خط جوش (عدم بریدگی لبه و تخلخل) تایید است.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800/80">
                  <input
                    type="checkbox"
                    checked={checks.plateThicknessAndClearance}
                    onChange={e => setChecks({ ...checks, plateThicknessAndClearance: e.target.checked })}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 text-[#d6b659] focus:ring-[#d6b659] accent-[#d6b659]"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {lang === 'fa' ? 'ضخامت ورق و فواصل سوراخ‌ها' : 'Plate Thickness & Hole Spacing'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      ضخامت ({connProfile?.tw} mm) و فواصل گام و لبه (Le={Le}, s={Math.round(s)}) تایید است.
                    </span>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer p-2 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800/80">
                  <input
                    type="checkbox"
                    checked={checks.surfacePrepAndCorrosion}
                    onChange={e => setChecks({ ...checks, surfacePrepAndCorrosion: e.target.checked })}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 text-[#d6b659] focus:ring-[#d6b659] accent-[#d6b659]"
                  />
                  <div>
                    <span className="font-bold text-slate-200 block">
                      {lang === 'fa' ? 'آماده‌سازی سطوح و ضدزنگ' : 'Surface Preparation & Anti-Corrosion'}
                    </span>
                    <span className="text-[10px] text-slate-400 block">
                      تمیزی سطوح تماس و پوشش ضدزنگ پس از عملیات اتصال تایید است.
                    </span>
                  </div>
                </label>
              </div>

              {/* Status Selector */}
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  {lang === 'fa' ? 'وضعیت نهایی تاییدیه مهندس ناظر:' : 'Final Inspection Decision:'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setStatus('approved')}
                    className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-all flex flex-col items-center gap-1 ${
                      status === 'approved'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{lang === 'fa' ? 'تایید کامل' : 'Approved'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatus('conditional')}
                    className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-all flex flex-col items-center gap-1 ${
                      status === 'conditional'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-400 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>{lang === 'fa' ? 'تایید مشروط' : 'Conditional'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStatus('rejected')}
                    className={`py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-all flex flex-col items-center gap-1 ${
                      status === 'rejected'
                        ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-sm'
                        : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <XCircle className="w-4 h-4 text-rose-400" />
                    <span>{lang === 'fa' ? 'مردود / اصلاح' : 'Rejected'}</span>
                  </button>
                </div>
              </div>

              {/* Inspector Identity Inputs */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
                <div>
                  <label className="text-[10px] text-slate-400 block font-bold mb-1">
                    {lang === 'fa' ? 'نام و نام خانوادگی ناظر:' : 'Inspector Name:'}
                  </label>
                  <input
                    type="text"
                    value={inspectorName}
                    onChange={e => setInspectorName(e.target.value)}
                    placeholder={lang === 'fa' ? 'مثال: مهندس رضوانی' : 'Eng. Smith'}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#d6b659]"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-400 block font-bold mb-1">
                    {lang === 'fa' ? 'شماره پروانه / نظام مهندسی:' : 'License Number:'}
                  </label>
                  <input
                    type="text"
                    value={licenseNo}
                    onChange={e => setLicenseNo(e.target.value)}
                    placeholder="10-1403-XX"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#d6b659]"
                  />
                </div>
              </div>

              {/* Remarks / Field Order */}
              <div className="pt-1">
                <label className="text-[10px] text-slate-400 block font-bold mb-1">
                  {lang === 'fa' ? 'دستورکار کارگاهی یا توضیحات نظارت:' : 'Inspection Notes / Field Remarks:'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder={lang === 'fa' ? 'توضیحات و دستورات به اکیپ مونتاژ و جوشکاری...' : 'Notes to erection/welding crew...'}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-[#d6b659] resize-none"
                />
              </div>

              {/* Submit / Sign-off Button */}
              <button
                type="button"
                onClick={handleSaveSignOff}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#d6b659] via-[#c4a54c] to-[#8C7326] text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform"
              >
                <Check className="w-4 h-4" />
                <span>{lang === 'fa' ? 'ثبت رسمی صورت‌جلسه نظارت' : 'Save Formal Sign-off Record'}</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Share / QR Code Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <QRCodeSVG value={liveUrl} size={24} fgColor="#d6b659" bgColor="transparent" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  {lang === 'fa' ? 'اشتراک‌گذاری نظارت زنده کارگاهی' : 'Live Field Share & QR'}
                </h3>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            {/* QR Code Container */}
            <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl shadow-inner">
              <QRCodeSVG 
                value={liveUrl} 
                size={180} 
                level="M" 
                fgColor="#0f172a" 
                bgColor="#ffffff" 
              />
              <span className="text-[10px] text-slate-600 font-mono font-bold mt-2">
                {metadata?.dossierNumber || 'XVIRA-FIELD-VERIFY'}
              </span>
            </div>

            <p className="text-[11px] text-slate-400 text-center leading-relaxed">
              {lang === 'fa' 
                ? 'با اسکن این QR Code با گوشی همراه، سرپرست کارگاه یا مهندس ناظر می‌تواند مستقیماً مشخصات اتصال و نقشه ۲بعدی را مشاهده و تایید کند.'
                : 'Scanning this QR code on a smartphone allows site engineers and erectors to view connection specs and sign off instantly.'}
            </p>

            <div className="space-y-2">
              <button
                onClick={handleCopyLink}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{isCopied ? (lang === 'fa' ? 'لینک کپی شد!' : 'Copied!') : (lang === 'fa' ? 'کپی لینک نظارت زنده' : 'Copy Direct Link')}</span>
              </button>

              <button
                onClick={() => setShowShareModal(false)}
                className="w-full py-2 rounded-xl bg-[#d6b659] text-slate-950 text-xs font-bold"
              >
                {lang === 'fa' ? 'بستن' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
