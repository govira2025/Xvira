import React from 'react';
import { 
  Layers, CheckCircle2, AlertTriangle, 
  Scale, Wrench, ShieldCheck, Sparkles, Paintbrush 
} from 'lucide-react';
import { useProjectConnectionsStore, TotalProjectMTO, calculateLimitStates } from '../../core/store/projectConnectionsStore';
import { Language } from '../../types';
import { t } from '../../locales';

interface ConnectionScheduleSheetProps {
  lang: Language;
}

export function ConnectionScheduleSheet({ lang }: ConnectionScheduleSheetProps) {
  const isRTL = lang === 'fa' || lang === 'ar';
  const { connections, getTotalMTO, getActiveProject } = useProjectConnectionsStore();
  const activeProject = getActiveProject();

  const totalMTO: TotalProjectMTO = getTotalMTO();

  if (!connections || connections.length === 0) {
    return null;
  }

  return (
    <div 
      className="bg-white rounded-xl border-2 border-slate-800 shadow-sm overflow-hidden mb-8 page-break-after" 
      dir={isRTL ? 'rtl' : 'ltr'}
      style={{ pageBreakInside: 'avoid' }}
    >
      {/* Schedule Sheet Header */}
      <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-amber-500">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/50 flex items-center justify-center text-amber-400">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-wide text-white">
                {lang === 'fa' ? `شیت تیپ‌بندی و متره اتصالات: ${activeProject?.name || 'پروژه جاری'}` : `Connection Schedule & MTO: ${activeProject?.name || 'Current Project'}`}
              </span>
              <span className="text-[10px] font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 px-1.5 py-0.5 rounded">
                MTO & Matrix
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              {lang === 'fa' 
                ? 'ماتریس مشخصات هندسی، ظرفیت باربری و احجام مصالح اتصالات سازه جهت پیوست مدارک مناقصه و کارگاه' 
                : 'Project-wide connection matrix, governing limit states, and material takeoff'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-end text-xs">
            <span className="text-slate-400 block text-[10px]">
              {lang === 'fa' ? 'تعداد اتصالات ثبت‌شده:' : 'Registered Joints:'}
            </span>
            <span className="font-extrabold text-amber-400 font-mono text-sm">
              {totalMTO.totalConnectionsCount} {lang === 'fa' ? 'تیپ' : 'Marks'}
            </span>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Total MTO Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* Total Steel Weight */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                {lang === 'fa' ? 'وزن کل فولاد اتصالات' : 'Total Steel Weight'}
              </span>
              <Scale className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-900">
              {totalMTO.totalSteelWeightKg.toLocaleString()} <span className="text-xs font-sans text-slate-500">{lang === 'fa' ? 'کیلوگرم' : 'kg'}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 font-mono">
              ≈ {totalMTO.totalSteelWeightTonnes} {lang === 'fa' ? 'تن فولاد ورق‌ها و نبشی‌ها' : 'Tonnes structural plates'}
            </div>
          </div>

          {/* Total Painting & Sandblasting Surface Area */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                {lang === 'fa' ? 'مساحت رنگ و سندبلاست' : 'Surface Area & Paint'}
              </span>
              <Paintbrush className="w-4 h-4 text-cyan-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-900">
              {(totalMTO.totalSurfaceAreaM2 || 0).toFixed(2)} <span className="text-xs font-sans text-slate-500">m²</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 font-mono">
              ≈ {(totalMTO.estimatedPaintLiters || Math.round((totalMTO.totalSurfaceAreaM2 || 0) / 5)).toFixed(1)} {lang === 'fa' ? 'لیتر رنگ مصرفی' : 'Liters paint'}
            </div>
          </div>

          {/* Total Bolts */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                {lang === 'fa' ? 'تعداد کل پیچ‌ها و میل‌مهارها' : 'Total Fasteners'}
              </span>
              <Wrench className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-900">
              {totalMTO.totalBoltsCount} <span className="text-xs font-sans text-slate-500">{lang === 'fa' ? 'عدد' : 'pcs'}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 truncate">
              {Object.values(totalMTO.boltsBySpec).slice(0, 2).map(b => `${b.count}× ${b.label}`).join(' | ') || (lang === 'fa' ? 'پیچ‌های پرمقاومت و انکربولت' : 'High strength bolts')}
            </div>
          </div>

          {/* Total Welds */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                {lang === 'fa' ? 'طول کل خطوط جوشکاری' : 'Total Weld Length'}
              </span>
              <Sparkles className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-extrabold font-mono text-slate-900">
              {totalMTO.totalWeldLengthMeters.toFixed(1)} <span className="text-xs font-sans text-slate-500">{lang === 'fa' ? 'متر' : 'meters'}</span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 font-mono">
              ≈ {Object.values(totalMTO.weldsBySize).reduce((acc, w) => acc + w.weightKg, 0).toFixed(1)} {lang === 'fa' ? 'کیلوگرم فلز جوش' : 'kg weld metal'}
            </div>
          </div>

          {/* Status & Governing DCR */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">
                {lang === 'fa' ? 'نرخ قبولی و DCR حاکم' : 'Pass Rate & Max DCR'}
              </span>
              <ShieldCheck className="w-4 h-4 text-purple-600" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-xl font-extrabold font-mono ${totalMTO.passRatePercent === 100 ? 'text-emerald-700' : 'text-amber-700'}`}>
                {totalMTO.passRatePercent}%
              </span>
              <span className="text-xs font-mono font-bold text-slate-600">
                (Max: {totalMTO.maxGoverningDCR})
              </span>
            </div>
            <div className="text-[10px] text-slate-500 mt-1 truncate">
              {totalMTO.failCount > 0 
                ? (lang === 'fa' ? `نیاز به اصلاح: ${totalMTO.failCount} اتصال` : `${totalMTO.failCount} joints need review`)
                : (lang === 'fa' ? 'تمامی اتصالات سازه مورد تایید هستند' : 'All joints fully verified')}
            </div>
          </div>
        </div>

        {/* Matrix Schedule Table */}
        <div className="border border-slate-300 rounded-xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3 text-center w-12 border-e border-slate-200">#</th>
                  <th className="py-2.5 px-3 text-start w-28 border-e border-slate-200">{lang === 'fa' ? 'شناسه تیپ' : 'Mark'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'نوع اتصال' : 'Type'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'مقطع ستون / پدستال' : 'Column / Pedestal'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'مقطع تیر متصل' : 'Connected Beam'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'ابعاد ورق / نبشی' : 'Plate / Angle'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'پیچ / میل‌مهار' : 'Fasteners'}</th>
                  <th className="py-2.5 px-3 text-start border-e border-slate-200">{lang === 'fa' ? 'مشخصات جوش' : 'Welds'}</th>
                  <th className="py-2.5 px-3 text-center w-20 border-e border-slate-200">{lang === 'fa' ? 'وزن (kg)' : 'Wt (kg)'}</th>
                  <th className="py-2.5 px-3 text-center w-20 border-e border-slate-200">{lang === 'fa' ? 'رنگ (m²)' : 'Paint (m²)'}</th>
                  <th className="py-2.5 px-3 text-center w-20 border-e border-slate-200">{lang === 'fa' ? 'DCR' : 'DCR'}</th>
                  <th className="py-2.5 px-3 text-center w-24">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                {connections.map((conn, idx) => {
                  const connLimitStates = calculateLimitStates(conn);
                  const maxDcr = connLimitStates.length > 0
                    ? Math.max(...connLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
                    : (conn.dcrMax || 0);
                  const hasFailedLs = connLimitStates.some(ls => ls.status === 'FAIL' || ls.dcr > 1.00);
                  const isPass = maxDcr <= 1.00 && !hasFailedLs && conn.status === 'PASS';
                  const dcrPct = Math.round(maxDcr * 100);

                  return (
                    <tr key={conn.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px] border-e border-slate-200">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[11px]">
                            {conn.mark}
                          </span>
                          <span className="text-[10px] text-slate-500 font-normal truncate max-w-[80px]" title={conn.name}>
                            {conn.mark === 'CON-01'
                              ? t('connection.beamWebShear', lang, conn.name)
                              : conn.mark === 'BP-01'
                              ? t('connection.columnBasePlate', lang, conn.name)
                              : conn.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-slate-700">
                        {conn.type === 'BASE_PLATE' 
                          ? t('actions.basePlate', lang, 'کف‌ستون و میل‌مهار')
                          : conn.category === 'moment' 
                          ? t('connection.momentBehavior', lang, 'گیردار')
                          : t('connection.shearBehavior', lang, 'مفصلی')}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 font-mono text-slate-900 font-bold">
                        {conn.columnProfileName || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 font-mono text-slate-800">
                        {conn.beamProfileName || (conn.pedestalDim ? `Ped: ${conn.pedestalDim}` : '—')}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-slate-700 text-[11px]">
                        {conn.plateOrAngleDesc || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-slate-700 text-[11px]">
                        {conn.boltDesc || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-slate-700 text-[11px]">
                        {conn.weldDesc || '—'}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-center font-mono font-bold text-slate-700">
                        {(conn.mto?.steelWeightKg || 0).toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-center font-mono font-bold text-cyan-800 text-[11px]">
                        {(conn.mto?.surfaceAreaM2 || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 border-e border-slate-200 text-center font-mono font-bold">
                        <span className={`px-1.5 py-0.5 rounded text-[11px] ${
                          maxDcr > 1.0 
                            ? 'bg-rose-100 text-rose-800' 
                            : maxDcr > 0.9 
                            ? 'bg-amber-100 text-amber-800' 
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {dcrPct}%
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {isPass ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              PASS
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              FAIL
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Material Takeoff Breakdown Details (Bolts & Welds) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Bolts Breakdown */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
            <h4 className="font-bold text-slate-800 mb-2.5 flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5 text-blue-600" />
              <span>{lang === 'fa' ? 'تفکیک سایز و رده مقاومتی پیچ‌ها و میل‌مهارها' : 'Fastener Schedule by Size & Grade'}</span>
            </h4>
            <div className="space-y-1.5">
              {Object.values(totalMTO.boltsBySpec).map((b, i) => (
                <div key={i} className="flex justify-between items-center py-1 border-b border-slate-200 last:border-0">
                  <span className="font-bold text-slate-700 font-mono text-[11px]">{b.label}</span>
                  <span className="font-extrabold text-blue-700 font-mono bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                    {b.count} {lang === 'fa' ? 'عدد' : 'pcs'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Welds Breakdown */}
          <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
            <h4 className="font-bold text-slate-800 mb-2.5 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>{lang === 'fa' ? 'تفکیک خطوط جوشکاری بر اساس بُعد ساق' : 'Weld Schedule by Leg Size'}</span>
            </h4>
            <div className="space-y-1.5">
              {Object.values(totalMTO.weldsBySize).map((w, i) => (
                <div key={i} className="flex justify-between items-center py-1 border-b border-slate-200 last:border-0">
                  <span className="font-bold text-slate-700 font-mono text-[11px]">
                    {lang === 'fa' ? `جوش گوشه بعد ${w.sizeMm} mm` : `Fillet Weld ${w.sizeMm} mm`}
                  </span>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="font-bold text-slate-900">{w.lengthMeters.toFixed(1)} m</span>
                    <span className="text-slate-400">|</span>
                    <span className="text-emerald-700 font-bold">≈ {w.weightKg.toFixed(1)} kg</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
