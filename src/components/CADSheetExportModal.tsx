import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, Layers, FileCode2, CheckSquare, Square, Download, 
  CheckCircle2, Info, LayoutGrid, Check, Sparkles
} from 'lucide-react';
import { useProjectConnectionsStore, ProjectConnection } from '../core/store/projectConnectionsStore';
import { 
  SheetSize, DrawingScale, composeDXFSheet, SHEET_SIZES, SCALE_FACTORS 
} from '../core/cad/dxfSheetComposer';
import { useAppStore } from '../store';
import { CalcInput, Language } from '../types';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles, materials, bolts, electrodes } from '../data';
import { SectionHelpButton } from './common/SectionHelpButton';

interface CADSheetExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: Language;
  fallbackInput?: CalcInput;
}

const defaultFallbackInput: CalcInput = {
  connectionFamily: 'double_angle',
  connectionCategory: 'shear',
  connectionType: 'beam-column',
  fasteningMethod: 'bolted',
  columnProfile: columnProfiles[0],
  beamProfile: beamProfiles[0],
  angleProfile: angleProfiles[0],
  plateProfile: plateProfiles[0],
  material: materials[0],
  bolt: bolts[0],
  electrode: electrodes[0],
  shearForce: 100,
  shearForceMode: 'manual',
  boltRows: 3,
  boltCols: 1,
  boltSpacing: 70,
  edgeDistance: 40,
  weldSize: 6,
  weldLength: 200,
  designMethod: 'LRFD',
  spacingMode: 'auto'
};

export const CADSheetExportModal: React.FC<CADSheetExportModalProps> = ({
  isOpen,
  onClose,
  lang = 'fa',
  fallbackInput
}) => {
  const { connections, getActiveProject, getTotalMTO } = useProjectConnectionsStore();
  const projectMetadata = useAppStore(state => state.projectMetadata);
  const resolvedFallbackInput = fallbackInput || defaultFallbackInput;

  const activeProject = getActiveProject();
  const projectName = activeProject?.name || projectMetadata.projectName || 'Steel_Building_Project';

  // State
  const [selectedIds, setSelectedIds] = useState<string[]>(() => 
    connections.map(c => c.id)
  );
  const [sheetSize, setSheetSize] = useState<SheetSize>('A1');
  const [scale, setScale] = useState<DrawingScale>('1:10');
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Keep selectedIds in sync if connections change
  React.useEffect(() => {
    if (selectedIds.length === 0 && connections.length > 0) {
      setSelectedIds(connections.map(c => c.id));
    }
  }, [connections]);

  const allSelected = selectedIds.length === connections.length && connections.length > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(connections.map(c => c.id));
    }
  };

  const toggleConnection = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectedConnections: ProjectConnection[] = useMemo(() => {
    return connections.filter(c => selectedIds.includes(c.id));
  }, [connections, selectedIds]);

  const totalMTO = useMemo(() => {
    return getTotalMTO();
  }, [getTotalMTO, connections]);

  const handleExport = () => {
    if (selectedConnections.length === 0) return;

    setIsExporting(true);
    try {
      const dxfContent = composeDXFSheet({
        sheetSize,
        scale,
        selectedConnections,
        projectMetadata,
        projectName,
        totalMTO,
        fallbackInput: resolvedFallbackInput,
        lang
      });

      // Prepare filename: Project_[NAME]_Connections_Sheet.dxf
      const safeProjectName = projectName.replace(/[\\/:*?"<>|\s]+/g, '_');
      const filename = `Project_${safeProjectName}_Connections_Sheet_${sheetSize}.dxf`;

      // Trigger standard browser download
      const blob = new Blob([dxfContent], { type: 'application/dxf;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setExportSuccess(true);
      setTimeout(() => {
        setExportSuccess(false);
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Failed to export multi-connection CAD sheet:', err);
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]"
          dir={lang === 'fa' ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 flex items-center justify-between border-b border-indigo-900/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400 shadow-inner">
                <Layers className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-white flex items-center gap-2">
                  {lang === 'fa' ? 'صدور شیت تجمیعی اتصالات اتوکد (DXF Multi-Sheet)' : 'Multi-Connection CAD Sheet Layout Engine'}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                    Auto-Nesting
                  </span>
                </h3>
                <p className="text-xs text-slate-300">
                  {lang === 'fa'
                    ? `پروژه جاری: ${projectName} • تولید فایل DXF استاندارد با کادر و جدول مشخصات`
                    : `Project: ${projectName} • Produces official DXF plot sheet with border & title block`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <SectionHelpButton sectionKey="tekla_cad" lang={lang} variant="pill" />
              <button
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Modal Body */}
          <div className="p-6 space-y-6 overflow-y-auto flex-1">
            {/* Sheet Settings Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Sheet Size Selection */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="text-xs font-bold text-slate-700 block mb-2 flex items-center gap-1.5">
                  <LayoutGrid className="w-4 h-4 text-indigo-600" />
                  {lang === 'fa' ? 'سایز شیت نقشه اتوکد (Paper Size)' : 'AutoCAD Sheet Size'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['A1', 'A2', 'A0', 'A3'] as SheetSize[]).map(size => {
                    const isSel = sheetSize === size;
                    const meta = SHEET_SIZES[size];
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSheetSize(size)}
                        className={`p-2.5 rounded-lg border text-right transition-all flex flex-col ${
                          isSel
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-bold ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-mono text-sm">{size}</span>
                          {isSel && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {meta.width} × {meta.height} mm
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {SHEET_SIZES[sheetSize]?.desc}
                </p>
              </div>

              {/* Drawing Scale Selection */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="text-xs font-bold text-slate-700 block mb-2 flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4 text-indigo-600" />
                  {lang === 'fa' ? 'مقیاس دیتایل‌ها (Drawing Scale)' : 'Detail Drawing Scale'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['1:10', '1:20', '1:15', '1:25', '1:5'] as DrawingScale[]).map(sc => {
                    const isSel = scale === sc;
                    return (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => setScale(sc)}
                        className={`py-2 px-3 rounded-lg border text-center font-mono text-xs transition-all ${
                          isSel
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-bold ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {sc}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 p-2 bg-indigo-50/60 rounded border border-indigo-100 text-[11px] text-indigo-900 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                  <span>
                    {lang === 'fa'
                      ? 'مقیاس ۱:۱۰ برای خوانایی بهینه ابعاد و متن‌ها در شیت A1 توصیه می‌شود.'
                      : 'Scale 1:10 is recommended for standard A1 detailing legibility.'}
                  </span>
                </div>
              </div>
            </div>

            {/* Connection Checklist Section */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-800">
                    {lang === 'fa' ? 'انتخاب اتصالات جهت چیدمان در شیت' : 'Select Connections to Include'}
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                    {selectedConnections.length} / {connections.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {allSelected ? (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>{lang === 'fa' ? 'عدم انتخاب همه' : 'Deselect All'}</span>
                    </>
                  ) : (
                    <>
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>{lang === 'fa' ? 'انتخاب همه اتصالات' : 'Select All'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Connections List */}
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-56 overflow-y-auto bg-slate-50/50">
                {connections.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 text-xs">
                    {lang === 'fa' ? 'هیچ اتصالی در پروژه تعریف نشده است.' : 'No connections found in this project.'}
                  </div>
                ) : (
                  connections.map((conn, idx) => {
                    const isChecked = selectedIds.includes(conn.id);
                    return (
                      <div
                        key={conn.id}
                        onClick={() => toggleConnection(conn.id)}
                        className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                          isChecked ? 'bg-white hover:bg-indigo-50/30' : 'bg-slate-50/60 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}} // Controlled by parent div click
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                          />
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs bg-slate-800 text-white px-2 py-0.5 rounded">
                              {conn.mark || `CON-${String(idx + 1).padStart(2, '0')}`}
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-slate-800">{conn.name}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-2">
                                <span>{conn.columnProfileName || 'Column'}</span>
                                {conn.beamProfileName && <span>• {conn.beamProfileName}</span>}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            conn.status === 'PASS' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {conn.status} ({(conn.dcrMax || 0.65).toFixed(2)})
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Layout Overview Specs */}
            <div className="p-3.5 bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-800">
                  {lang === 'fa' ? 'ویژگی‌های شیت ترسیمی اتوکد:' : 'Drawing Sheet Properties:'}
                </span>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-slate-600">
                  <li>
                    {lang === 'fa' 
                      ? `کادر استاندارد مهندسی حاشیه ${sheetSize} به همراه مارجین شیرازه‌بندی ۲۵ میلی‌متری` 
                      : `Standard ${sheetSize} drawing frame with 25mm left binding border`}
                  </li>
                  <li>
                    {lang === 'fa' 
                      ? 'جدول مشخصات کامل پروژه (Title Block) در گوشه پایین سمت راست شامل نام پروژه، کارفرما و طراح' 
                      : 'Comprehensive Title Block at bottom-right containing project, client & designer metadata'}
                  </li>
                  <li>
                    {lang === 'fa' 
                      ? 'جدول خلاصه متره کل مصالح (وزن فولاد، پیچ‌ها و طول جوش‌ها) بالای جدول عنوان' 
                      : 'Summary MTO Table embedded directly above title block (Steel weight, welds, bolts)'}
                  </li>
                  <li>
                    {lang === 'fa' 
                      ? 'چیدمان شبکه‌ای منظم نقشه‌ها (Auto-Grid Nesting) در کادرهای مجزا همراه با حباب شماره و مقیاس' 
                      : 'Organized Auto-Grid Nesting with individual detail boxes, detail bubbles and subtitles'}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <div className="text-xs text-slate-500">
              {selectedConnections.length === 0 ? (
                <span className="text-red-600 font-medium">
                  {lang === 'fa' ? 'حداقل یک اتصال را انتخاب کنید' : 'Please select at least 1 connection'}
                </span>
              ) : (
                <span>
                  {lang === 'fa'
                    ? `آماده صدور ${selectedConnections.length} اتصال در شیت ${sheetSize} (مقیاس ${scale})`
                    : `Ready to export ${selectedConnections.length} connections on ${sheetSize} (${scale})`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition shadow-sm cursor-pointer"
              >
                {lang === 'fa' ? 'انصراف' : 'Cancel'}
              </button>

              <button
                type="button"
                disabled={selectedConnections.length === 0 || isExporting}
                onClick={handleExport}
                className={`px-5 py-2 text-xs font-bold rounded-xl transition shadow-md flex items-center gap-2 cursor-pointer ${
                  exportSuccess
                    ? 'bg-emerald-600 text-white'
                    : selectedConnections.length === 0 || isExporting
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 hover:from-amber-700 hover:to-amber-900 text-white shadow-amber-600/20'
                }`}
              >
                {exportSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-200 animate-pulse" />
                    <span>{lang === 'fa' ? 'فایل DXF با موفقیت صادر شد' : 'DXF Exported Successfully'}</span>
                  </>
                ) : isExporting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{lang === 'fa' ? 'در حال تولید شیت...' : 'Composing Sheet...'}</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>{lang === 'fa' ? 'صدور فایل DXF شیت یکپارچه' : 'Export Full DXF Sheet'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
