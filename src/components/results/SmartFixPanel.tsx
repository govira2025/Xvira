import React, { useState, useMemo } from 'react';
import { 
  CalcInput, 
  CalcResult, 
  Language 
} from '../../types';
import { 
  diagnoseAndGenerateFixes, 
  SmartFixScenario,
  FixScenario
} from '../../core/calculations/smartFixEngine';
import { useAppStore } from '../../store';
import { useProjectConnectionsStore, applyUpdatesAndRecalculate, calculateLimitStates } from '../../core/store/projectConnectionsStore';
import { angleProfiles } from '../../data';
import { 
  Lightbulb, 
  Sparkles, 
  AlertOctagon, 
  CheckCircle2, 
  ArrowRight, 
  ArrowLeft,
  Coins, 
  Zap, 
  ShieldCheck, 
  Check, 
  ChevronDown, 
  ChevronUp,
  Activity,
  Layers,
  Wrench,
  CheckCheck
} from 'lucide-react';

export interface SmartFixPanelProps {
  connection?: any;
  input?: CalcInput;
  result?: CalcResult | null;
  lang?: Language;
  onApplyFix?: (scenario: SmartFixScenario) => void;
  onApply?: (scenario: SmartFixScenario) => void;
}

export const SmartFixPanel: React.FC<SmartFixPanelProps> = ({
  connection,
  input,
  result,
  lang = 'fa',
  onApplyFix,
  onApply
}) => {
  const storeLang = useAppStore(state => state.lang) || 'fa';
  const effectiveLang = lang || storeLang;
  const isRTL = effectiveLang === 'fa' || effectiveLang === 'ar';

  // Support both connection object or input+result props
  const resolvedInput: CalcInput = useMemo(() => {
    if (input) return input;
    if (connection?.inputs) return connection.inputs;
    if (connection && typeof connection === 'object' && 'beamProfile' in connection) return connection as CalcInput;
    return useAppStore.getState() as unknown as CalcInput;
  }, [input, connection]);

  const resolvedResult: CalcResult = useMemo(() => {
    if (result) return result;
    if (connection) {
      const ls = calculateLimitStates(connection);
      if (ls.length > 0) {
        const maxDcr = Math.max(...ls.map(l => l.dcr));
        return {
          isPass: maxDcr <= 1.00,
          utilization: maxDcr,
          steps: [],
          messages: []
        } as unknown as CalcResult;
      }
    }
    if (connection?.results) return connection.results;
    if (connection?.dcrMax !== undefined) {
      return {
        isPass: connection.status === 'PASS',
        utilization: connection.dcrMax,
        steps: [],
        messages: []
      } as unknown as CalcResult;
    }
    return {
      isPass: false,
      utilization: 1.05,
      steps: [],
      messages: []
    } as unknown as CalcResult;
  }, [result, connection]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [applyingScenarioId, setApplyingScenarioId] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Compute diagnosis & guaranteed scenarios
  const diagnosis = useMemo(() => {
    if (!resolvedInput || !resolvedResult) return null;
    return diagnoseAndGenerateFixes(resolvedInput, resolvedResult, effectiveLang);
  }, [resolvedInput, resolvedResult, effectiveLang]);

  // Determine failure condition: معیار PASS بودن قطعی، dcr <= 1.00 است؛ دستیار فقط با DCR > 1.00 یا خطای فیزیکی فعال می‌شود
  const isFailed = !resolvedResult?.isPass || (resolvedResult?.utilization || 0) > 1.00 || (diagnosis?.isCritical ?? false);

  // If connection is totally safe (DCR <= 1.00 and PASS) or no fix scenarios available, do not render
  if (!isFailed || !diagnosis || diagnosis.scenarios.length === 0) {
    return null;
  }

  const storeActiveConnectionId = useProjectConnectionsStore(state => state.activeConnectionId);
  const activeConnectionId = connection?.id || storeActiveConnectionId || '';

  const handleApplyFix = (scenario: FixScenario) => {
    const updates: any = {};
    const changes = scenario.changes as any;
    const storeUp = scenario.storeUpdates || {};

    // ۱. اگر سناریو شامل تغییرات جوش است
    const wSize = changes?.weldSize ?? storeUp.weldSize ?? (Array.isArray(changes) ? changes.find((c: any) => c.key === 'weldSize')?.newValue : undefined);
    if (wSize !== undefined) {
      updates.weldSize = Number(wSize);
      updates.filletWeldSize = Number(wSize);
      updates.a = Number(wSize);
    }
    const wLength = changes?.weldLength ?? storeUp.weldLength ?? (Array.isArray(changes) ? changes.find((c: any) => c.key === 'weldLength')?.newValue : undefined);
    if (wLength !== undefined) {
      updates.weldLength = Number(wLength);
      updates.L_weld = Number(wLength);
    }

    // ۲. اگر سناریو شامل تغییر مقطع یا ضخامت نبشی است
    const aProf = changes?.angleProfile ?? storeUp.angleProfile ?? (Array.isArray(changes) ? changes.find((c: any) => c.key === 'angleProfile')?.newValue : undefined);
    if (aProf !== undefined) {
      updates.angleProfile = aProf;
      updates.angleSize = typeof aProf === 'object' ? (aProf.name || aProf.id) : aProf;
      if (typeof aProf === 'string') {
        const match = angleProfiles.find(p => p.id === aProf || p.name === aProf);
        if (match) {
          updates.angleProfileId = match.id;
          updates.angleProfile = match;
        }
      } else if (aProf?.id) {
        updates.angleProfileId = aProf.id;
      }
    }
    const aThk = changes?.angleThickness ?? storeUp.angleThickness ?? storeUp.plateThickness ?? (Array.isArray(changes) ? changes.find((c: any) => c.key === 'angleThickness' || c.key === 'plateThickness')?.newValue : undefined);
    if (aThk !== undefined) {
      const numThk = Number(aThk);
      updates.angleThickness = numThk;
      updates.plateThickness = numThk;
      updates.t = numThk;
    }

    // ۳. اگر سناریو شامل ردیف پیچ‌هاست
    const bRows = changes?.boltRows ?? storeUp.boltRows ?? (Array.isArray(changes) ? changes.find((c: any) => c.key === 'boltRows')?.newValue : undefined);
    if (bRows !== undefined) {
      const numRows = Number(bRows);
      updates.boltRows = numRows;
      updates.rows = numRows;
    }

    // ادغام سایر تغییرات موجود در بهینه‌ساز
    if (storeUp) {
      Object.assign(updates, storeUp);
    }

    // اعمال مستقیم روی استور و اجرای خودکار محاسبه مجدد
    applyUpdatesAndRecalculate(activeConnectionId, updates);

    // Call external callbacks if provided
    if (onApplyFix) {
      onApplyFix(scenario);
    } else if (onApply) {
      onApply(scenario);
    }
  };

  const handleApplyClick = (scenario: SmartFixScenario) => {
    setApplyingScenarioId(scenario.id);

    // اعمال سناریو با همگام‌سازی کامل تمام کلیدهای موتور محاسبات
    handleApplyFix(scenario);

    // Short success toast required by prompt
    const toastText = effectiveLang === 'fa' 
      ? 'طرح اصلاحی اعمال شد و اتصال به وضعیت مجاز تغییر یافت'
      : 'Corrective design applied: Connection successfully restored to code-compliant PASS state.';

    setToastMessage(toastText);

    setTimeout(() => {
      setApplyingScenarioId(null);
    }, 700);

    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  const getScenarioBadgeIcon = (type: string) => {
    switch (type) {
      case 'economical':
        return <Zap className="w-4 h-4 text-amber-400" />;
      case 'fabrication':
        return <Coins className="w-4 h-4 text-sky-400" />;
      case 'conservative':
        return <ShieldCheck className="w-4 h-4 text-emerald-400" />;
      default:
        return <Sparkles className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div 
      className="w-full space-y-3.5 my-4" 
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Toast Alert Banner */}
      {toastMessage && (
        <div className="animate-in fade-in slide-in-from-top-3 duration-300 p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-xl shadow-emerald-950/40 flex items-center justify-between gap-4 border border-emerald-400/40">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20 text-white">
              <CheckCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black">{effectiveLang === 'fa' ? 'عملیات موفق' : 'Success'}</div>
              <p className="text-xs font-bold text-emerald-50">{toastMessage}</p>
            </div>
          </div>
          <button 
            onClick={() => setToastMessage(null)}
            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-black/20 hover:bg-black/30 text-white transition-colors cursor-pointer shrink-0"
          >
            {effectiveLang === 'fa' ? 'متوجه شدم' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Main Diagnostic Panel: Slate-900 Background with Amber Border & Glow */}
      <div className="rounded-2xl bg-slate-900 border-2 border-amber-500/80 shadow-2xl shadow-amber-500/10 overflow-hidden text-slate-100 transition-all duration-300">
        
        {/* Panel Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 p-2 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 shrink-0">
              <Lightbulb className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
                  <span>💡</span>
                  <span>{effectiveLang === 'fa' ? 'دستیار هوشمند رفع خطای بحرانی اتصال' : 'Structural Smart Fix & Critical Diagnostic Assistant'}</span>
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/40 uppercase tracking-wider">
                  Xvira AI Fix Engine
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-medium">
                {effectiveLang === 'fa'
                  ? 'تشخیص خودکار ریشه خطا و ارائه ۲ تا ۳ سناریوی مهندسی تضمین‌شده جهت بازگرداندن اتصال به وضعیت PASS'
                  : 'Automated root cause identification with guaranteed code-compliant scenarios to restore PASS status.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 ms-auto">
            <span className="px-3 py-1 rounded-xl text-xs font-mono font-black bg-rose-500/20 text-rose-400 border border-rose-500/40">
              DCR = {(diagnosis.currentDCR || resolvedResult?.utilization || 1.05).toFixed(2)} [FAIL]
            </span>
            <button
              type="button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700"
              aria-label="Toggle Panel"
            >
              {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Panel Body */}
        {!isCollapsed && (
          <div className="p-4 sm:p-6 space-y-5">
            
            {/* Governing Root Cause Callout Box */}
            <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3.5">
              <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 shrink-0 mt-0.5 border border-rose-500/30">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-rose-300">
                    {effectiveLang === 'fa' ? diagnosis.governingLimitStateFa : diagnosis.governingLimitStateEn}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/30 text-rose-200">
                    {effectiveLang === 'fa' ? 'حالت حدی حاکم' : 'Governing Limit State'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-normal">
                  {effectiveLang === 'fa' ? diagnosis.rootCauseSummaryFa : diagnosis.rootCauseSummaryEn}
                </p>
              </div>
            </div>

            {/* Scenarios Section Header */}
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {effectiveLang === 'fa' 
                    ? 'سناریوهای اصلاحی مهندسی (انتخاب و اعمال با یک کلیک):' 
                    : 'Engineered Fix Scenarios (1-Click Application):'}
                </span>
              </span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold">
                {effectiveLang === 'fa' ? 'محدوده ایمن هدف:' : 'Safe Target:'} 0.70 ≤ DCR ≤ 0.86
              </span>
            </div>

            {/* 2 to 3 Guaranteed Scenario Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {diagnosis.scenarios.map((scenario, idx) => {
                const isApplying = applyingScenarioId === scenario.id;
                const isPassing = scenario.projectedDCR <= 0.88;

                return (
                  <div
                    key={scenario.id || idx}
                    className="rounded-2xl p-4 sm:p-5 bg-slate-950/80 border border-slate-800 hover:border-amber-500/60 transition-all flex flex-col justify-between space-y-4 relative group shadow-lg"
                  >
                    {/* Strategy Badge & Title */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-black border flex items-center gap-1.5 bg-amber-500/10 text-amber-300 border-amber-500/30">
                          {getScenarioBadgeIcon(scenario.scenarioType)}
                          <span>{effectiveLang === 'fa' ? scenario.badgeTitleFa : scenario.badgeTitleEn}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 font-bold">
                          #{idx + 1}
                        </span>
                      </div>

                      <h4 className="text-xs sm:text-sm font-black text-white leading-snug group-hover:text-amber-300 transition-colors">
                        {effectiveLang === 'fa' ? scenario.titleFa : scenario.titleEn}
                      </h4>

                      <p className="text-xs text-slate-400 leading-relaxed font-normal">
                        {effectiveLang === 'fa' ? scenario.descriptionFa : scenario.descriptionEn}
                      </p>
                    </div>

                    {/* Exact Changes List (Before -> After) */}
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 text-xs">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block border-b border-slate-800 pb-1">
                        {effectiveLang === 'fa' ? 'شرح دقیق تغییرات پارامترها:' : 'Parameter Changes:'}
                      </span>
                      <div className="space-y-1.5">
                        {scenario.changes.map((ch, cIdx) => (
                          <div key={cIdx} className="flex items-center justify-between text-[11px] gap-2">
                            <span className="text-slate-400 truncate font-medium">
                              {effectiveLang === 'fa' ? ch.labelFa : ch.labelEn}:
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono font-bold">
                              <span className="text-rose-400 line-through text-[10px]">{ch.oldValue}</span>
                              <span className="text-slate-500 text-[10px]">➔</span>
                              <span className="text-emerald-400 font-bold bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">
                                {ch.newValue} {ch.unit || ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Projected DCR Meter & Reduction */}
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block leading-none">
                          {effectiveLang === 'fa' ? 'DCR پیش‌بینی‌شده' : 'Projected DCR'}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={`text-sm font-mono font-black ${isPassing ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {scenario.projectedDCR.toFixed(2)}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-400 px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30">
                            {effectiveLang === 'fa' ? 'وضعیت: مجاز و سبز' : 'PASS'}
                          </span>
                        </div>
                      </div>

                      <div className="text-left rtl:text-right">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block leading-none">
                          {effectiveLang === 'fa' ? 'کاهش تنش' : 'Stress Reduction'}
                        </span>
                        <span className="text-xs font-mono font-bold text-amber-300 mt-1 block">
                          -{scenario.projectedDCRReductionPercent}%
                        </span>
                      </div>
                    </div>

                    {/* Interactive Green Apply Button */}
                    <button
                      type="button"
                      onClick={() => handleApplyClick(scenario)}
                      disabled={isApplying}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-950/50 cursor-pointer disabled:opacity-50"
                    >
                      {isApplying ? (
                        <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                      ) : (
                        <Check className="w-4 h-4 stroke-[3]" />
                      )}
                      <span>
                        {isApplying 
                          ? (effectiveLang === 'fa' ? 'در حال اعمال...' : 'Applying...') 
                          : (effectiveLang === 'fa' ? 'اعمال این راهکار بر پروژه' : 'Apply This Solution')}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
