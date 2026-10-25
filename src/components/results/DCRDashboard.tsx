import React from 'react';
import { SmartFixPanel, SmartFixPanelProps } from './SmartFixPanel';
import { CalcInput, CalcResult, Language } from '../../types';
import { SmartFixScenario } from '../../core/calculations/smartFixEngine';
import { CheckCircle2, AlertOctagon, TrendingDown, ArrowRight } from 'lucide-react';
import { calculateLimitStates } from '../../core/store/projectConnectionsStore';

export interface DCRDashboardProps {
  connection?: any;
  activeConnection?: any;
  input?: CalcInput;
  result?: CalcResult | null;
  lang?: Language;
  onApplyFix?: (scenario: SmartFixScenario) => void;
  onApply?: (scenario: SmartFixScenario) => void;
}

export const DCRDashboard: React.FC<DCRDashboardProps> = ({
  connection,
  activeConnection,
  input,
  result,
  lang = 'fa',
  onApplyFix,
  onApply
}) => {
  const currentConnection = activeConnection || connection || input;
  const currentResult = result || connection?.results || activeConnection?.results;
  
  // Single Source of Truth: derive max DCR and failure state directly from limitStates
  const activeLimitStates = (currentResult?.limitStates && Array.isArray(currentResult.limitStates) && currentResult.limitStates.length > 0)
    ? currentResult.limitStates
    : calculateLimitStates(currentConnection || { inputs: input, results: currentResult });
  
  const maxDcr = activeLimitStates.length > 0
    ? Math.max(...activeLimitStates.map(ls => (typeof ls.dcr === 'number' && !isNaN(ls.dcr)) ? ls.dcr : 0))
    : (currentResult?.utilization ?? (currentConnection?.dcrMax ?? 0));
  
  const hasFailedLs = activeLimitStates.some(ls => ls.status === 'FAIL' || ls.dcr > 1.00);
  const currentDCR = Number(maxDcr.toFixed(4));
  const isFailed = currentDCR > 1.00 || hasFailedLs || (currentResult ? !currentResult.isPass : currentConnection?.status === 'FAIL');

  const handleApply = onApplyFix || onApply || (() => {});

  return (
    <div className="w-full space-y-6">
      {/* 
        DIRECT INJECTION POINT:
        Render SmartFixPanel at the top of the DCR view whenever status is FAIL or DCR > 1.00
      */}
      {isFailed && (
        <SmartFixPanel 
          connection={currentConnection} 
          input={input}
          result={currentResult}
          lang={lang}
          onApplyFix={handleApply} 
        />
      )}

      {/* DCR Summary Banner */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${isFailed ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
            {isFailed ? <AlertOctagon className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {lang === 'fa' ? 'وضعیت تنش کلی اتصال (DCR Utilization)' : 'Overall Connection Demand/Capacity Ratio'}
            </h4>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'fa' ? 'حالت حدی حاکم بر طراحی بر اساس AISC 360-16 / مبحث دهم' : 'Governing AISC Limit State Evaluation'}
            </span>
          </div>
        </div>

        <div className="text-right rtl:text-left">
          <span className={`text-base font-mono font-black ${isFailed ? 'text-rose-500' : 'text-emerald-500'}`}>
            DCR: {currentDCR.toFixed(2)}
          </span>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {isFailed ? (lang === 'fa' ? 'بحرانی / نیازمند اصلاح' : 'CRITICAL') : (lang === 'fa' ? 'مجاز و ایمن' : 'CODE PASS')}
          </span>
        </div>
      </div>

      {/* Coped Beam Web Buckling (AISC J4.5) Control Card */}
      {currentResult?.copedBeamResults?.hasCope && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/5 via-white to-amber-500/10 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-850 border border-amber-300 dark:border-amber-700/60 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-200 dark:border-amber-800/60 pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300">
                <TrendingDown className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{lang === 'fa' ? 'کمانش موضعی جان تیر کُپ‌شده (Coped Beam Web Buckling - AISC J4.5)' : 'Coped Beam Web Buckling (AISC J4.5)'}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                    currentResult.copedBeamResults.isPass 
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                  }`}>
                    {currentResult.copedBeamResults.isPass ? (lang === 'fa' ? 'قبول (PASS)' : 'PASS') : (lang === 'fa' ? 'مردود (FAIL)' : 'FAIL')}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {lang === 'fa' 
                    ? `کنترل کمانش الاستیک جان باقیمانده (ho = ${currentResult.copedBeamResults.ho.toFixed(0)}mm) تحت لنگر خروج از مرکزیت e = ${currentResult.copedBeamResults.e.toFixed(0)}mm`
                    : `Remaining web (ho = ${currentResult.copedBeamResults.ho.toFixed(0)}mm) under reaction eccentricity e = ${currentResult.copedBeamResults.e.toFixed(0)}mm`}
                </p>
              </div>
            </div>

            <div className="text-right rtl:text-left flex items-center gap-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">{lang === 'fa' ? 'نسبت تنش DCR' : 'DCR Ratio'}</span>
                <span className={`text-lg font-mono font-black ${currentResult.copedBeamResults.isPass ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {currentResult.copedBeamResults.dcr.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{lang === 'fa' ? 'تقاضای برشی (Vu)' : 'Shear Demand (Vu)'}</span>
              <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
                {currentResult.copedBeamResults.demand.toFixed(1)} kN
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{lang === 'fa' ? 'ظرفیت طراحی (ϕVn)' : 'Design Cap (phi*Vn)'}</span>
              <div className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                {currentResult.copedBeamResults.phiVn.toFixed(1)} kN
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{lang === 'fa' ? 'تنش بحرانی Fcr' : 'Critical Stress Fcr'}</span>
              <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                {currentResult.copedBeamResults.Fcr.toFixed(1)} MPa
              </div>
              <div className="font-mono text-[10px] text-slate-500">
                fk = {currentResult.copedBeamResults.fk.toFixed(2)} (c/d={currentResult.copedBeamResults.c_over_d.toFixed(2)})
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{lang === 'fa' ? 'لنگر بحرانی Mn' : 'Nominal Moment Mn'}</span>
              <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                {currentResult.copedBeamResults.Mn.toFixed(2)} kN.m
              </div>
              <div className="font-mono text-[10px] text-slate-500">
                Snet = {currentResult.copedBeamResults.Snet.toFixed(0)} mm³
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AISC 360-16 / INBC Part 10 Limit States White-Box Evaluation Table */}
      {currentResult?.limitStates && currentResult.limitStates.length > 0 && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{lang === 'fa' ? 'جدول مدهای گسیختگی و کنترل‌های آیین‌نامه‌ای (AISC 360-16 / مبحث ۱۰)' : 'AISC 360-16 / INBC 10 Limit States White-Box Checks'}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'fa' 
                  ? 'محاسبه مستقیم مقاومت‌های اسمی و ضرایب کاهش مقاومت (phi) با فرمول دقیق مکانیک محاسباتی' 
                  : 'Direct mechanical evaluation of nominal and design capacities (DCR = Demand / (phi * Capacity))'}
              </p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {currentResult.limitStates.length} {lang === 'fa' ? 'کنترل فعال' : 'Checks'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left rtl:text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-2.5 px-3">{lang === 'fa' ? 'عنوان کنترل / مد شکست' : 'Limit State / Mode'}</th>
                  <th className="py-2.5 px-2">{lang === 'fa' ? 'مرجع آیین‌نامه' : 'Code Ref'}</th>
                  <th className="py-2.5 px-2 text-center">{lang === 'fa' ? 'تقاضا' : 'Demand'}</th>
                  <th className="py-2.5 px-2 text-center">{lang === 'fa' ? 'مقاومت اسمی (Rn)' : 'Nominal (Rn)'}</th>
                  <th className="py-2.5 px-2 text-center">{lang === 'fa' ? 'ضریب (ϕ)' : 'Factor (phi)'}</th>
                  <th className="py-2.5 px-2 text-center">{lang === 'fa' ? 'مقاومت طراحی (ϕRn)' : 'Design (phi*Rn)'}</th>
                  <th className="py-2.5 px-2 text-center">DCR</th>
                  <th className="py-2.5 px-3 text-center">{lang === 'fa' ? 'وضعیت' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                {currentResult.limitStates.map(ls => {
                  const isPass = ls.status === 'PASS';
                  return (
                    <tr key={ls.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-2.5 px-3 font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {ls.title}
                        {ls.formulaLatex && (
                          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 font-normal">
                            {ls.formulaLatex}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-slate-500 text-[11px] font-sans whitespace-nowrap">
                        {ls.codeReference}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-700 dark:text-slate-300">
                        {ls.demand}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-700 dark:text-slate-300">
                        {ls.nominalCapacity}
                      </td>
                      <td className="py-2.5 px-2 text-center text-slate-500">
                        {ls.phi.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-slate-800 dark:text-slate-100">
                        {ls.designCapacity}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          isPass 
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' 
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                        }`}>
                          {ls.dcr.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPass 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' 
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300'
                        }`}>
                          {isPass ? (lang === 'fa' ? 'مجاز' : 'PASS') : (lang === 'fa' ? 'مردود' : 'FAIL')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DCRDashboard;
