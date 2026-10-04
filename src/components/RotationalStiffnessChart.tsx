import React, { useState, useMemo } from 'react';
import { CalcInput, CalcResult, Language } from '../types';
import { 
  calculateJointRotationalStiffness, 
  RotationalStiffnessAnalysis 
} from '../utils/stiffnessCalculator';
import { 
  Compass, Info, Sliders, Layers, CheckCircle2, 
  AlertTriangle, ShieldCheck, ArrowUpRight, Activity,
  Scale, TrendingDown, ArrowDownUp, Zap, HelpCircle, Check
} from 'lucide-react';
import { useProjectConnectionsStore } from '../core/store/projectConnectionsStore';

export interface RotationalStiffnessChartProps {
  input: CalcInput;
  lang?: Language;
  onBeamSpanChange?: (span: number) => void;
  result?: CalcResult | null;
  activeConnection?: any;
  topology?: string;
}

export const RotationalStiffnessChart: React.FC<RotationalStiffnessChartProps> = ({
  input,
  lang = 'fa',
  onBeamSpanChange,
  result,
  activeConnection,
  topology
}) => {
  const isFa = lang === 'fa' || lang === 'ar';

  // Resilient resolution of active connection & topology:
  // 1. Explicit props: topology, activeConnection?.type
  // 2. Project store active connection: useProjectConnectionsStore
  // 3. input properties: connectionCategory, connectionType, (input as any).topology
  const activeConn = activeConnection || useProjectConnectionsStore.getState().getActiveConnection?.();
  const resolvedTopology = (
    topology || 
    activeConn?.type || 
    (input as any).topology || 
    ''
  ).toUpperCase();

  const resolvedCategory = input.connectionCategory || activeConn?.category || '';
  const resolvedType = (input.connectionType || '').toLowerCase();

  // Topology Classification
  const isGusset = 
    resolvedTopology === 'BRACING_GUSSET' || 
    resolvedTopology === 'GUSSET' || 
    resolvedCategory === 'bracing_gusset' ||
    (input as any).type === 'BRACING_GUSSET';

  const isBasePlate = 
    !isGusset && (
      resolvedTopology === 'BASE_PLATE' || 
      resolvedTopology === 'COLUMN_BASE' || 
      resolvedCategory === 'base_plate' || 
      resolvedType === 'column-base' ||
      (input as any).type === 'BASE_PLATE'
    );

  const isBeamConnection = !isGusset && !isBasePlate;

  const isMoment = isBeamConnection && (
    resolvedCategory === 'moment' ||
    Boolean(input.momentConnectionType) ||
    Number(input.momentForce || 0) > 0 ||
    input.connectionFamily === 'end_plate' ||
    input.connectionFamily === 'bolted_end_plate'
  );

  const isShear = isBeamConnection && !isMoment;

  // =========================================================================
  // TOPOLOGY 1: BRACING GUSSET PLATE (مهاربند لچکی - رفتار محوری خالص)
  // =========================================================================
  if (isGusset) {
    const gussetRes = result?.gussetPlateResults;
    const Pu_t = Number(input.braceTensionForce ?? (input as any).axialForce ?? 350);
    const Pu_c = Number(input.braceCompressionForce ?? 280);
    const braceAngle = Number(input.braceAngle ?? 45);
    const braceName = input.braceProfileName || '2UNP 160';
    const tg = Number(input.gussetThickness ?? 15);

    // Capacities from calculation engine or standard formulations
    const phi = 0.90;
    const Fy_brace = Number(input.material?.fy || 240);
    const Fy_gusset = Number(input.material?.fy || 240);

    // Approximate brace area if profile not directly available
    const Ag_brace = Math.max(1200, (Pu_t / (0.9 * Fy_brace)) * 1000 * 1.25);
    const Pnt_member = (Fy_brace * Ag_brace * phi) / 1000; // kN

    const Lw = Number(gussetRes?.Lw ?? 280);
    const whitmoreCapTension = Number(
      gussetRes?.whitmoreTensionCap ?? (0.9 * Fy_gusset * Lw * tg) / 1000
    );
    const whitmoreDcrTension = Number(
      gussetRes?.whitmoreTensionDCR ?? (whitmoreCapTension > 0 ? Pu_t / whitmoreCapTension : 0.65)
    );

    const Lb = Number(gussetRes?.unbracedLengthLb ?? 320);
    const slenderness = Number(gussetRes?.slendernessRatio ?? 65);
    const Fcr = Number(gussetRes?.Fcr ?? 195);
    const whitmoreCapBuckling = Number(
      gussetRes?.whitmoreBucklingCap ?? (0.9 * Fcr * Lw * tg) / 1000
    );
    const whitmoreDcrBuckling = Number(
      gussetRes?.whitmoreBucklingDCR ?? (whitmoreCapBuckling > 0 ? Pu_c / whitmoreCapBuckling : 0.72)
    );

    const freeEdgeSlenderness = Number(gussetRes?.freeEdgeSlenderness ?? 22);
    const stiffenerRequired = Boolean(gussetRes?.stiffenerRequired ?? false);

    // Relative bar widths for graphical comparison
    const maxTensionScale = Math.max(Pu_t, whitmoreCapTension, Pnt_member, 1) * 1.15;
    const maxCompScale = Math.max(Pu_c, whitmoreCapBuckling, 1) * 1.15;

    return (
      <div className="w-full space-y-6 animate-in fade-in duration-300">
        {/* Top Banner: Context-Aware Engineering Notice */}
        <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-slate-900 to-slate-950 border border-emerald-500/30 shadow-lg text-white space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                <ArrowDownUp className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    {isFa ? 'تحلیل رفتار محوری مهاربند (Axial Demand-Capacity Behavior)' : 'Axial Demand-Capacity Behavior'}
                  </span>
                  <span className="text-xs font-mono text-emerald-400 font-semibold">
                    {braceName} ({braceAngle}°) | tg = {tg} mm
                  </span>
                </div>
                <h3 className="text-base font-black text-white mt-1">
                  {isFa ? 'تحلیل رفتار محوری مهاربند (Axial Demand-Capacity Behavior)' : 'Brace & Gusset Plate Axial Behavior'}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                {isFa ? 'مفصل محوری خالص (M = 0)' : 'Axial Truss Hinge (M = 0)'}
              </span>
            </div>
          </div>

          {/* Mandatory Structural Engineering Guidance Callout */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>{isFa ? 'یادداشت مهندسی سازه:' : 'Structural Engineering Note:'}</strong>{' '}
              {isFa
                ? 'اتصالات مهاربندی به صورت مفصل محوری مدل می‌شوند و انتقال لنگر خمشی ندارند. نیروهای محوری کششی و فشاری از طریق برش و کشش در مقطع ویتمور به ورق لچکی وارد شده و بر اساس روش توزیع یکنواخت (AISC DG 29 UFM) بدون ایجاد لنگر ثانویه به تیر و ستون منتقل می‌گردند.'
                : 'Bracing connections are modeled as axial truss hinges and do not transfer bending moments. Tension and compression forces transfer through the Whitmore section per the Uniform Force Method (AISC DG 29 UFM) without secondary flexural actions.'}
            </p>
          </div>
        </div>

        {/* Graphical Comparative Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Card 1: Tension Demand vs Whitmore Tension Yield Capacity */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {isFa ? 'کشش طراحی در برابر ظرفیت تسلیم ویتمور (Tension vs ϕPnt)' : 'Design Tension vs Whitmore Yield (Pu,t vs ϕPnt)'}
                </h4>
              </div>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                whitmoreDcrTension <= 1.0 
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' 
                  : 'bg-rose-500/10 text-rose-600 border border-rose-500/30'
              }`}>
                DCR = {whitmoreDcrTension.toFixed(2)} ({whitmoreDcrTension <= 1.0 ? 'PASS' : 'FAIL'})
              </span>
            </div>

            {/* Tension Bars */}
            <div className="space-y-3.5 text-xs">
              <div>
                <div className="flex justify-between font-mono mb-1 text-[11px]">
                  <span className="text-slate-500 font-medium">{isFa ? 'کشش طراحی (Pu,t):' : 'Design Tension Demand (Pu,t):'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{Pu_t.toFixed(1)} kN</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-sky-500 to-blue-600 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (Pu_t / maxTensionScale) * 100)}%` }} 
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1 text-[11px]">
                  <span className="text-slate-500 font-medium">{isFa ? 'ظرفیت تسلیم مقطع ویتمور (ϕPnt):' : 'Whitmore Section Capacity (ϕPnt):'}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{whitmoreCapTension.toFixed(1)} kN</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (whitmoreCapTension / maxTensionScale) * 100)}%` }} 
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1 text-[11px]">
                  <span className="text-slate-500 font-medium">{isFa ? 'ظرفیت تسلیم بدنه عضو مهاربند:' : 'Brace Member Gross Yield:'}</span>
                  <span className="font-bold text-slate-600 dark:text-slate-300">{Pnt_member.toFixed(1)} kN</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-slate-400 dark:bg-slate-600 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (Pnt_member / maxTensionScale) * 100)}%` }} 
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800 flex justify-between">
              <span>{isFa ? 'عرض موثر ویتمور (Lw):' : 'Whitmore Width (Lw):'} <strong className="font-mono text-slate-700 dark:text-slate-300">{Lw.toFixed(0)} mm</strong></span>
              <span>{isFa ? 'زاویه گسترش تنش:' : 'Spread Angle:'} <strong className="font-mono text-slate-700 dark:text-slate-300">30°</strong></span>
            </div>
          </div>

          {/* Card 2: Compression Demand vs Whitmore / Thornton Buckling Capacity */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  {isFa ? 'فشار طراحی در برابر ظرفیت کمانش تورنتون (Pu,c vs ϕPnc)' : 'Design Compression vs Thornton Buckling (Pu,c vs ϕPnc)'}
                </h4>
              </div>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                whitmoreDcrBuckling <= 1.0 
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' 
                  : 'bg-rose-500/10 text-rose-600 border border-rose-500/30'
              }`}>
                DCR = {whitmoreDcrBuckling.toFixed(2)} ({whitmoreDcrBuckling <= 1.0 ? 'PASS' : 'FAIL'})
              </span>
            </div>

            {/* Compression Bars */}
            <div className="space-y-3.5 text-xs">
              <div>
                <div className="flex justify-between font-mono mb-1 text-[11px]">
                  <span className="text-slate-500 font-medium">{isFa ? 'فشار طراحی (Pu,c):' : 'Design Compression (Pu,c):'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">{Pu_c.toFixed(1)} kN</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (Pu_c / maxCompScale) * 100)}%` }} 
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between font-mono mb-1 text-[11px]">
                  <span className="text-slate-500 font-medium">{isFa ? 'ظرفیت کمانش لچکی تورنتون (ϕPnc):' : 'Thornton Buckling Cap (ϕPnc):'}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{whitmoreCapBuckling.toFixed(1)} kN</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min(100, (whitmoreCapBuckling / maxCompScale) * 100)}%` }} 
                  />
                </div>
              </div>
            </div>

            {/* Buckling Parameters */}
            <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs border-t border-slate-100 dark:border-slate-800">
              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80">
                <span className="text-[10px] text-slate-400 block">{isFa ? 'طول آزاد (Lb)' : 'Unbraced (Lb)'}</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{Lb.toFixed(0)} mm</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80">
                <span className="text-[10px] text-slate-400 block">{isFa ? 'ضریب لاغری (λ)' : 'Slenderness (λ)'}</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{slenderness.toFixed(1)}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80">
                <span className="text-[10px] text-slate-400 block">{isFa ? 'تنش بحرانی (Fcr)' : 'Critical (Fcr)'}</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{Fcr.toFixed(0)} MPa</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Metrics Panel */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>{isFa ? 'کنترل‌های تکمیلی لچکی و تعادل تکیه‌گاهی (AISC DG 29 UFM)' : 'Gusset Plate Verification & UFM Interface Forces'}</span>
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {isFa ? 'لاغری لبه آزاد (Ledge/tg)' : 'Free Edge Slenderness'}
              </span>
              <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                λ = {freeEdgeSlenderness.toFixed(1)}
              </div>
              <div className="text-[10px] font-semibold text-slate-500">
                {stiffenerRequired ? (isFa ? 'نیازمند سخت‌کننده' : 'Stiffener Req') : (isFa ? 'بدون نیاز به سخت‌کننده' : 'No Stiffener Req')}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {isFa ? 'نیروهای اتصال به تیر' : 'Beam Interface Forces'}
              </span>
              <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                Vb = {gussetRes?.Vb?.toFixed(1) ?? '--'} kN
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                Nb = {gussetRes?.Nb?.toFixed(1) ?? '--'} kN
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {isFa ? 'نیروهای اتصال به ستون' : 'Column Interface Forces'}
              </span>
              <div className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                Vc = {gussetRes?.Vc?.toFixed(1) ?? '--'} kN
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                Nc = {gussetRes?.Nc?.toFixed(1) ?? '--'} kN
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                {isFa ? 'ظرفیت اتصالات مهاربند' : 'Brace Fasteners Cap'}
              </span>
              <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                ϕRn = {gussetRes?.braceFastenerCap?.toFixed(1) ?? '--'} kN
              </div>
              <div className="font-mono text-[11px] text-slate-500">
                DCR = {gussetRes?.braceFastenerDCR?.toFixed(2) ?? '--'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // TOPOLOGY 2: BASE PLATE (کف‌ستون - مفصلی یا گیردار بر اساس EC3 Part 1-8 §6.4.2)
  // =========================================================================
  if (isBasePlate) {
    const isPinnedBase = input.basePlateLoadingType === 'pure_axial' || (!input.momentForce && !input.basePlateMomentY);
    const bpB = Number(input.basePlateB || 500);
    const bpN = Number(input.basePlateN || 500);
    const bpTp = Number(input.basePlateTp || 30);
    const fc = Number(input.basePlateConcreteFc || 25);
    const groutThk = Number(input.basePlateGroutThickness || 30);
    const anchorCount = Number(input.anchorBoltCount || 4);
    const da = Number(input.anchorBoltDiameter || 24);
    const col = input.columnProfile || { h: 300, b: 300, tw: 10, tf: 15 };

    // Eurocode 3 Component Method for Base Plate Rotational Stiffness (Section 6.4.2)
    const E = 210000; // MPa
    const Ec = 9500 * Math.pow(fc + 8, 1/3); // MPa (EC2)

    // Lever arm z between compression centroid and tension bolts line
    const sy = Number(input.anchorSpacingY || (bpN - 120));
    const z = Math.max(100, (sy / 2) + (col.h / 2 - (col.tf || 15) / 2)); // mm

    // Component k13: Concrete in compression & grout
    const Aeff = Math.min(bpB * bpN, (col.b + 4 * bpTp) * (col.h + 4 * bpTp));
    const k13 = (Ec / E) * (Math.sqrt(Aeff) / 1.275);

    // Component k15: Base plate in bending under compression
    const m_cant = Math.max(10, (bpN - 0.95 * col.h) / 2);
    const leff_c = Math.min(bpB, col.b + 2 * bpTp);
    const k15 = (0.85 * leff_c * Math.pow(bpTp, 3)) / Math.pow(m_cant, 3);

    // Component k16: Anchor bolts in tension
    const numTensionAnchors = Math.max(2, anchorCount / 2);
    const As_bolt = (Math.PI * Math.pow(da, 2)) / 4;
    const Lb_anchor = Math.max(150, (Number(input.anchorEmbedmentLength) || 400) * 0.5 + groutThk + bpTp + 8 * da);
    const k16 = 1.6 * ((numTensionAnchors * As_bolt) / Lb_anchor);

    // Component k15t: Base plate in bending under tension
    const mx_tension = Math.max(10, (sy - col.h) / 2);
    const k15t = (0.85 * bpB * Math.pow(bpTp, 3)) / Math.pow(Math.max(15, mx_tension), 3);

    // Sum of flexibilities
    const sumFlexibility = (1 / Math.max(0.1, k13)) + (1 / Math.max(0.1, k15)) + (1 / Math.max(0.1, k16)) + (1 / Math.max(0.1, k15t));
    const Sj_ini = isPinnedBase ? 0 : Math.round((E * Math.pow(z, 2)) / sumFlexibility / 1e6); // kN.m/rad

    // Column flexural rigidity EIc / Lc (assumed 4m column height)
    const Lc = 4000; // mm
    const Ic = (col.b * Math.pow(col.h, 3)) / 12; // mm4
    const EIc_over_Lc = (E * Ic) / Lc / 1e6; // kN.m
    const Sj_rigid_limit = Math.round(30 * EIc_over_Lc);
    const Sj_pinned_limit = Math.round(0.5 * EIc_over_Lc);

    const baseClassification = isPinnedBase
      ? 'pinned'
      : (Sj_ini >= Sj_rigid_limit ? 'rigid' : (Sj_ini <= Sj_pinned_limit ? 'pinned' : 'semi-rigid'));

    return (
      <div className="w-full space-y-6 animate-in fade-in duration-300">
        {/* Top Banner */}
        <div className={`p-5 rounded-2xl border shadow-lg space-y-3 ${
          isPinnedBase
            ? 'bg-gradient-to-r from-sky-500/10 via-slate-900 to-slate-950 border-sky-500/30'
            : 'bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-950 border-amber-500/30'
        } text-white`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className={`p-3 rounded-xl shrink-0 ${isPinnedBase ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                <Compass className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                    isPinnedBase 
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' 
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {isPinnedBase ? (isFa ? 'کف‌ستون مفصلی (Nominally Pinned)' : 'Nominally Pinned Base Plate') : (isFa ? 'کف‌ستون گیردار / نیمه‌صلب (EC3 §6.4.2)' : 'Moment Base Plate (EC3 §6.4.2)')}
                  </span>
                  <span className="text-xs font-mono text-slate-300">
                    PL {bpB}x{bpN}x{bpTp} mm | {anchorCount}xM{da}
                  </span>
                </div>
                <h3 className="text-base font-black text-white mt-1">
                  {isPinnedBase
                    ? (isFa ? 'تحلیل صلبیت دورانی و تکیه‌گاهی کف‌ستون مفصلی' : 'Pinned Column Base Rotational Boundary')
                    : (isFa ? 'سختی دورانی الاستیک کف‌ستون به روش اجزا (EC3 Part 1-8 §6.4.2)' : 'Elastic Rotational Stiffness of Column Base (EC3 §6.4.2)')}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              <div className="text-right rtl:text-left">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">{isFa ? 'سختی دورانی اولیه (Sj,ini)' : 'Initial Stiffness'}</span>
                <span className="text-base font-mono font-black text-emerald-400">
                  {isPinnedBase ? '0.0' : Sj_ini.toLocaleString()} kN.m/rad
                </span>
              </div>
            </div>
          </div>

          {/* Explanation Callout */}
          <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>{isFa ? 'ضابطه آیین‌نامه‌ای تکیه‌گاه:' : 'Code Provision:'}</strong>{' '}
              {isPinnedBase
                ? (isFa
                    ? 'این کف‌ستون به عنوان تکیه‌گاه مفصلی با صلبیت دورانی صفر (Sj ≈ 0) فرض می‌شود. آرایش میل‌مهارها در پیرامون جان ستون اجازه تغییرشکل دورانی بدون انتقال لنگر خمشی به پی را فراهم می‌آورد.'
                    : 'This base plate is designed as an ideal pinned support with zero rotational restraint (Sj ≈ 0). Anchor bolts placed near column web permit rotational flexibility without inducing foundation moments.')
                : (isFa
                    ? `بر اساس ضوابط Eurocode 3 Part 1-8 (بخش ۶.۴.۲)، سختی دورانی کف‌ستون از مشارکت خمش صفحه ستون، کشش میل‌مهارها و اتکای بتن محاسبه شده است (Sj,ini = ${Sj_ini.toLocaleString()} kN.m/rad). مرز صلب کامل: ${Sj_rigid_limit.toLocaleString()} kN.m/rad.`
                    : `Per Eurocode 3 Part 1-8 Section 6.4.2, column base rotational stiffness is derived from base plate bending, anchor elongation, and concrete compression (Sj,ini = ${Sj_ini.toLocaleString()} kN.m/rad). Rigid threshold: ${Sj_rigid_limit.toLocaleString()} kN.m/rad.`)}
            </p>
          </div>
        </div>

        {/* Component Stiffness Breakdown Table (If Moment Base) OR Bearing Grid (If Pinned) */}
        {!isPinnedBase ? (
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-500" />
              <span>{isFa ? 'ضرایب سختی اجزای کف‌ستون (Eurocode 3 Component Method §6.4.2)' : 'Base Plate Component Stiffness Table (EC3 §6.4.2)'}</span>
            </h4>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800 text-[11px] uppercase">
                    <th className="pb-2 text-start">{isFa ? 'کد جزء' : 'Code'}</th>
                    <th className="pb-2 text-start">{isFa ? 'نام جزء' : 'Component'}</th>
                    <th className="pb-2 text-end">{isFa ? 'ضریب سختی ki (mm)' : 'Stiffness ki'}</th>
                    <th className="pb-2 text-end">{isFa ? 'انعطاف‌پذیری ۱/ki' : 'Flexibility 1/ki'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                  <tr>
                    <td className="py-2.5 font-bold text-blue-600">k13</td>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">{isFa ? 'بتن فونداسیون و ملات گروت در فشار' : 'Concrete block & grout in compression'}</td>
                    <td className="py-2.5 text-end font-bold">{k13.toFixed(2)}</td>
                    <td className="py-2.5 text-end text-slate-500">{(1/k13).toFixed(4)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-blue-600">k15</td>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">{isFa ? 'صفحه ستون در خمش سمت فشار' : 'Base plate in bending (compression)'}</td>
                    <td className="py-2.5 text-end font-bold">{k15.toFixed(2)}</td>
                    <td className="py-2.5 text-end text-slate-500">{(1/k15).toFixed(4)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-blue-600">k16</td>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">{isFa ? 'میل‌مهارها در کشش' : 'Anchor bolts in tension'}</td>
                    <td className="py-2.5 text-end font-bold">{k16.toFixed(2)}</td>
                    <td className="py-2.5 text-end text-slate-500">{(1/k16).toFixed(4)}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 font-bold text-blue-600">k15,t</td>
                    <td className="py-2.5 font-sans text-slate-700 dark:text-slate-300">{isFa ? 'صفحه ستون در خمش سمت کشش' : 'Base plate in bending (tension)'}</td>
                    <td className="py-2.5 text-end font-bold">{k15t.toFixed(2)}</td>
                    <td className="py-2.5 text-end text-slate-500">{(1/k15t).toFixed(4)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-[11px] text-slate-500 space-y-1">
              <div>
                <strong>{isFa ? 'بازوی لنگر موثر z:' : 'Effective lever arm z:'}</strong> <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{z.toFixed(0)} mm</span>
              </div>
              <div>
                <strong>{isFa ? 'طبقه‌بندی صلبیت تکیه‌گاه:' : 'Classification:'}</strong>{' '}
                <span className={`font-bold ${baseClassification === 'rigid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {baseClassification === 'rigid' ? (isFa ? 'صلب کامل (Rigid Base)' : 'Rigid Base') : (isFa ? 'نیمه‌صلب (Semi-Rigid Base)' : 'Semi-Rigid Base')}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{isFa ? 'تنش اتکایی بتن' : 'Concrete Bearing'}</span>
              <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
                {result?.basePlateResults?.actualBearingPressure?.toFixed(2) ?? '--'} MPa
              </div>
              <div className="text-[11px] text-slate-500">
                DCR = {result?.basePlateResults?.bearingDCR?.toFixed(2) ?? '--'}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{isFa ? 'ضخامت مورد نیاز' : 'Required Thickness'}</span>
              <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {result?.basePlateResults?.reqPlateThickness?.toFixed(1) ?? '--'} mm
              </div>
              <div className="text-[11px] text-slate-500">
                {isFa ? `موجود: ${bpTp} mm` : `Actual: ${bpTp} mm`}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{isFa ? 'کشش میل‌مهارها' : 'Anchor Tension'}</span>
              <div className="font-mono text-sm font-bold text-slate-800 dark:text-slate-100">
                {result?.basePlateResults?.anchorTensionDemand?.toFixed(1) ?? '0.0'} kN
              </div>
              <div className="text-[11px] text-slate-500">
                ϕRnt = {result?.basePlateResults?.anchorTensionCap?.toFixed(1) ?? '--'} kN
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">{isFa ? 'صلبیت دورانی' : 'Rotational Rigidity'}</span>
              <div className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
                0% (Ideal Hinge)
              </div>
              <div className="text-[11px] text-slate-500">
                {isFa ? 'مفصل تکیه‌گاهی آزاد' : 'Free End Rotation'}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // TOPOLOGY 3: BEAM CONNECTIONS (BEAM-TO-COLUMN & BEAM-TO-BEAM)
  // MOMENT / SEMI-RIGID OR NOMINALLY PINNED (SHEAR)
  // =========================================================================
  const [beamSpan, setBeamSpan] = useState<number>(6000); // 6.0m standard
  const [frameType, setFrameType] = useState<'unbraced' | 'braced'>('unbraced');
  const [curveMode, setCurveMode] = useState<'nonlinear' | 'trilinear'>('nonlinear');
  const [showShading, setShowShading] = useState<boolean>(true);
  const [showComponentTable, setShowComponentTable] = useState<boolean>(false);
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; theta: number; m: number } | null>(null);

  // Compute Analysis via Component Method
  const analysis: RotationalStiffnessAnalysis = useMemo(() => {
    return calculateJointRotationalStiffness(input, {
      beamSpanLength: beamSpan,
      frameType
    });
  }, [input, beamSpan, frameType]);

  // SVG Dimension & Coordinate Transformations
  const svgWidth = 740;
  const svgHeight = 440;
  const padding = { top: 35, right: 40, bottom: 55, left: 75 };
  const graphWidth = svgWidth - padding.left - padding.right;
  const graphHeight = svgHeight - padding.top - padding.bottom;

  // Max range for plotting
  const maxTheta = analysis.theta_max_plot;
  const maxM = analysis.m_max_plot;

  // Mapping functions from engineering units to SVG pixels
  const toSvgX = (theta: number): number => {
    return padding.left + (Math.min(Math.max(theta, 0), maxTheta) / maxTheta) * graphWidth;
  };

  const toSvgY = (m: number): number => {
    return padding.top + graphHeight - (Math.min(Math.max(m, 0), maxM) / maxM) * graphHeight;
  };

  const fromSvgX = (svgX: number): number => {
    const clampedX = Math.min(Math.max(svgX - padding.left, 0), graphWidth);
    return (clampedX / graphWidth) * maxTheta;
  };

  // Generate Path for Non-linear Curve
  const nonLinearPathD = useMemo(() => {
    if (!analysis.curvePoints || analysis.curvePoints.length === 0) return '';
    return analysis.curvePoints.reduce((acc, pt, idx) => {
      const x = toSvgX(pt.theta);
      const y = toSvgY(pt.m);
      return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
    }, '');
  }, [analysis.curvePoints, maxTheta, maxM]);

  // Generate Path for Tri-linear Model
  const triLinearPathD = useMemo(() => {
    const pts = analysis.triLinearPoints;
    const p0 = `${toSvgX(pts.origin.theta)} ${toSvgY(pts.origin.m)}`;
    const p1 = `${toSvgX(pts.elasticLimit.theta)} ${toSvgY(pts.elasticLimit.m)}`;
    const p2 = `${toSvgX(pts.plasticYield.theta)} ${toSvgY(pts.plasticYield.m)}`;
    const p3 = `${toSvgX(pts.ultimatePlateau.theta)} ${toSvgY(pts.ultimatePlateau.m)}`;
    const p4 = pts.strainHardening 
      ? ` L ${toSvgX(pts.strainHardening.theta)} ${toSvgY(pts.strainHardening.m)}`
      : '';
    return `M ${p0} L ${p1} L ${p2} L ${p3}${p4}`;
  }, [analysis.triLinearPoints, maxTheta, maxM]);

  // Rigid Boundary Ray
  const rigidLinePt2 = useMemo(() => {
    const s_mrad = analysis.s_j_rigid_boundary / 1000;
    const thetaAtMaxM = maxM / s_mrad;
    if (thetaAtMaxM <= maxTheta) {
      return { theta: thetaAtMaxM, m: maxM };
    }
    return { theta: maxTheta, m: maxTheta * s_mrad };
  }, [analysis.s_j_rigid_boundary, maxM, maxTheta]);

  // Pinned Boundary Ray
  const pinnedLinePt2 = useMemo(() => {
    const s_mrad = analysis.s_j_pinned_boundary / 1000;
    const mAtMaxTheta = maxTheta * s_mrad;
    if (mAtMaxTheta <= maxM) {
      return { theta: maxTheta, m: mAtMaxTheta };
    }
    return { theta: maxM / s_mrad, m: maxM };
  }, [analysis.s_j_pinned_boundary, maxM, maxTheta]);

  // Working Point coordinates
  const wpX = toSvgX(analysis.workingPoint.theta_u);
  const wpY = toSvgY(analysis.workingPoint.m_u);

  // SVG Shaded Polygons for Classification Zones
  const rigidZonePath = useMemo(() => {
    const p0 = `${toSvgX(0)} ${toSvgY(0)}`;
    const pTopLeft = `${padding.left} ${padding.top}`;
    const pTopCut = `${toSvgX(rigidLinePt2.theta)} ${toSvgY(rigidLinePt2.m)}`;
    return `M ${p0} L ${pTopLeft} L ${pTopCut} Z`;
  }, [rigidLinePt2, maxTheta, maxM]);

  const semiRigidZonePath = useMemo(() => {
    const p0 = `${toSvgX(0)} ${toSvgY(0)}`;
    const pRigid = `${toSvgX(rigidLinePt2.theta)} ${toSvgY(rigidLinePt2.m)}`;
    const pTopRight = `${padding.left + graphWidth} ${padding.top}`;
    const pPinned = `${toSvgX(pinnedLinePt2.theta)} ${toSvgY(pinnedLinePt2.m)}`;
    if (rigidLinePt2.m >= maxM && pinnedLinePt2.theta >= maxTheta) {
      return `M ${p0} L ${pRigid} L ${pTopRight} L ${pPinned} Z`;
    }
    return `M ${p0} L ${pRigid} L ${pPinned} Z`;
  }, [rigidLinePt2, pinnedLinePt2, maxTheta, maxM]);

  const pinnedZonePath = useMemo(() => {
    const p0 = `${toSvgX(0)} ${toSvgY(0)}`;
    const pPinned = `${toSvgX(pinnedLinePt2.theta)} ${toSvgY(pinnedLinePt2.m)}`;
    const pBottomRight = `${padding.left + graphWidth} ${padding.top + graphHeight}`;
    return `M ${p0} L ${pPinned} L ${pBottomRight} Z`;
  }, [pinnedLinePt2, maxTheta, maxM]);

  // Grid Ticks
  const xTicks = useMemo(() => {
    const count = 6;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(Number(((i / count) * maxTheta).toFixed(1)));
    }
    return ticks;
  }, [maxTheta]);

  const yTicks = useMemo(() => {
    const count = 5;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(Number(((i / count) * maxM).toFixed(0)));
    }
    return ticks;
  }, [maxM]);

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * svgWidth;
    if (mouseX >= padding.left && mouseX <= padding.left + graphWidth) {
      const th = fromSvgX(mouseX);
      const pts = analysis.curvePoints;
      let closest = pts[0];
      let minDiff = Math.abs(pts[0].theta - th);
      for (let i = 1; i < pts.length; i++) {
        const diff = Math.abs(pts[i].theta - th);
        if (diff < minDiff) {
          minDiff = diff;
          closest = pts[i];
        }
      }
      setHoveredPoint({
        x: toSvgX(closest.theta),
        y: toSvgY(closest.m),
        theta: closest.theta,
        m: closest.m
      });
    }
  };

  const handleSvgMouseLeave = () => {
    setHoveredPoint(null);
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-300">
      {/* Top Banner: Context-Aware Status Header & Fixity Meter */}
      <div className={`p-5 rounded-2xl border transition-all ${
        isShear
          ? 'bg-gradient-to-r from-sky-500/10 via-slate-900 to-slate-950 border-sky-400/40 text-white'
          : analysis.classification === 'rigid' 
            ? 'bg-gradient-to-r from-emerald-500/10 via-slate-900 to-slate-950 border-emerald-400/40 text-white' 
            : 'bg-gradient-to-r from-amber-500/10 via-slate-900 to-slate-950 border-amber-400/40 text-white'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Classification & Header */}
          <div className="flex items-start gap-4">
            <div className={`p-3 rounded-2xl shrink-0 ${
              isShear
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                : analysis.classification === 'rigid'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
            }`}>
              <Activity className="w-7 h-7" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={`text-xs font-bold px-3 py-0.5 rounded-full ${
                  isShear
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                    : analysis.classification === 'rigid'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}>
                  {isShear
                    ? (isFa ? 'اتصال مفصلی با گیرداری ناچیز (کمتر از ۱۰٪ - Nominally Pinned)' : 'Nominally Pinned Connection (Rigidity < 10%)')
                    : (isFa ? analysis.statusTitleFa : analysis.statusTitleEn)}
                </span>
                <span className="text-xs font-mono text-slate-300">
                  Eurocode 3 / INBC Part 10 (Component Method)
                </span>
              </div>

              <h3 className="text-lg font-black text-white">
                {isShear
                  ? (isFa ? 'سختی دورانی اتصال مفصلی تیر (Nominally Pinned)' : 'Rotational Restraint of Pinned Beam Connection')
                  : (isFa ? 'منحنی لنگر-دوران و طبقه‌بندی سختی اتصال تیر-ستون' : 'Joint Moment-Rotation (M-θ) Curve & Stiffness Classification')}
              </h3>

              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                {isShear
                  ? (isFa
                      ? 'این اتصال بر اساس رفتار برشی خالص طراحی شده است. دوران آزاد تکیه‌گاهی تیر با سختی دورانی ناچیز (کمتر از ۰.۵·EIb/Lb) تامین شده و از ایجاد لنگرهای خمشی ثانویه در اتصال جلوگیری می‌شود.'
                      : 'Designed as a nominally pinned connection. Ample rotational capacity allows beam end deflection with negligible moment restraint (< 0.5*EIb/Lb).')
                  : (isFa
                      ? 'بر اساس Eurocode 3 و مبحث دهم، رفتار واقعی اتصال بر اساس سختی اولیه چشمه اتصال، ورق‌ها، پیچ‌ها و جوش‌ها مدلسازی شده است.'
                      : 'Actual joint flexural stiffness is evaluated using Eurocode 3 Part 1-8 Component Method accounting for column web panel, plates, bolts, and welds.')}
              </p>
            </div>
          </div>

          {/* Key Rigidity Numbers */}
          <div className="flex items-center gap-4 bg-slate-900/80 p-3.5 rounded-xl border border-slate-800 self-end lg:self-center">
            <div className="text-right rtl:text-left">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">{isFa ? 'سختی دورانی اولیه (Sj,ini)' : 'Initial Stiffness'}</span>
              <span className="text-base font-mono font-black text-emerald-400">
                {analysis.s_j_ini.toLocaleString()} <span className="text-xs font-normal text-slate-400">kN.m/rad</span>
              </span>
            </div>
            <div className="h-8 border-l border-slate-700" />
            <div className="text-right rtl:text-left">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">{isFa ? 'ظرفیت خمشی اتصال (Mj,Rd)' : 'Moment Resistance'}</span>
              <span className="text-base font-mono font-black text-amber-400">
                {analysis.m_j_rd.toFixed(1)} <span className="text-xs font-normal text-slate-400">kN.m</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chart Area & Interactive Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left/Main Column: Vector SVG M-Theta Chart */}
        <div className="lg:col-span-3 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                {isFa ? 'نمودار لنگر-دوران لولایی اتصال (M-θ Diagram)' : 'Joint Moment-Rotation Diagram (M-θ)'}
              </h4>
              {isShear && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                  {isFa ? 'ناحیه مفصلی (Pinned Zone)' : 'Nominally Pinned'}
                </span>
              )}
            </div>

            {/* Display Options */}
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setCurveMode('nonlinear')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  curveMode === 'nonlinear'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'غیرخطی (Richard-Abbott)' : 'Non-linear'}
              </button>
              <button
                type="button"
                onClick={() => setCurveMode('trilinear')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  curveMode === 'trilinear'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {isFa ? 'سه‌خطی (Tri-linear EC3)' : 'Tri-linear'}
              </button>
            </div>
          </div>

          {/* SVG Diagram Canvas */}
          <div className="w-full overflow-x-auto relative flex justify-center bg-slate-950 rounded-xl p-2 select-none">
            <svg 
              width={svgWidth} 
              height={svgHeight} 
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="font-mono text-[11px]"
              onMouseMove={handleSvgMouseMove}
              onMouseLeave={handleSvgMouseLeave}
            >
              <defs>
                <linearGradient id="curveGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="60%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>

              {/* Classification Zone Shading */}
              {showShading && (
                <g id="classification-zones" opacity={0.35}>
                  <path d={rigidZonePath} fill="#10b981" />
                  <path d={semiRigidZonePath} fill="#f59e0b" />
                  <path d={pinnedZonePath} fill="#0ea5e9" />
                </g>
              )}

              {/* Grid Lines */}
              <g id="grid-lines" stroke="#1e293b" strokeWidth="1">
                {xTicks.map((t, idx) => (
                  <line 
                    key={`x-grid-${idx}`} 
                    x1={toSvgX(t)} 
                    y1={padding.top} 
                    x2={toSvgX(t)} 
                    y2={padding.top + graphHeight} 
                    strokeDasharray="4 4"
                  />
                ))}
                {yTicks.map((m, idx) => (
                  <line 
                    key={`y-grid-${idx}`} 
                    x1={padding.left} 
                    y1={toSvgY(m)} 
                    x2={padding.left + graphWidth} 
                    y2={toSvgY(m)} 
                    strokeDasharray="4 4"
                  />
                ))}
              </g>

              {/* Boundary Rays: Rigid & Pinned */}
              <g id="boundary-rays">
                {/* Rigid boundary ray */}
                <line 
                  x1={toSvgX(0)} 
                  y1={toSvgY(0)} 
                  x2={toSvgX(rigidLinePt2.theta)} 
                  y2={toSvgY(rigidLinePt2.m)} 
                  stroke="#10b981" 
                  strokeWidth="2" 
                  strokeDasharray="6 3"
                />
                <text 
                  x={toSvgX(rigidLinePt2.theta) - 10} 
                  y={toSvgY(rigidLinePt2.m) - 10} 
                  fill="#34d399" 
                  fontWeight="bold" 
                  fontSize="10"
                >
                  {isFa ? 'مرز صلب (Rigid Boundary)' : 'Rigid Boundary'}
                </text>

                {/* Pinned boundary ray */}
                <line 
                  x1={toSvgX(0)} 
                  y1={toSvgY(0)} 
                  x2={toSvgX(pinnedLinePt2.theta)} 
                  y2={toSvgY(pinnedLinePt2.m)} 
                  stroke="#38bdf8" 
                  strokeWidth="2" 
                  strokeDasharray="6 3"
                />
                <text 
                  x={toSvgX(pinnedLinePt2.theta) - 20} 
                  y={toSvgY(pinnedLinePt2.m) - 8} 
                  fill="#7dd3fc" 
                  fontWeight="bold" 
                  fontSize="10"
                >
                  {isFa ? 'مرز مفصلی (Pinned Boundary)' : 'Pinned Boundary'}
                </text>
              </g>

              {/* Axes */}
              <line 
                x1={padding.left} 
                y1={padding.top + graphHeight} 
                x2={padding.left + graphWidth} 
                y2={padding.top + graphHeight} 
                stroke="#64748b" 
                strokeWidth="2" 
              />
              <line 
                x1={padding.left} 
                y1={padding.top} 
                x2={padding.left} 
                y2={padding.top + graphHeight} 
                stroke="#64748b" 
                strokeWidth="2" 
              />

              {/* Axis Labels */}
              <text 
                x={padding.left + graphWidth / 2} 
                y={svgHeight - 12} 
                fill="#94a3b8" 
                textAnchor="middle" 
                fontSize="11" 
                fontWeight="bold"
              >
                {isFa ? 'دوران اتصال θ (mrad - میلی‌رادیان)' : 'Joint Rotation θ (mrad)'}
              </text>
              <text 
                x={18} 
                y={padding.top + graphHeight / 2} 
                fill="#94a3b8" 
                textAnchor="middle" 
                fontSize="11" 
                fontWeight="bold" 
                transform={`rotate(-90 18 ${padding.top + graphHeight / 2})`}
              >
                {isFa ? 'لنگر خمشی M (kN.m)' : 'Bending Moment M (kN.m)'}
              </text>

              {/* Ticks values */}
              {xTicks.map((t, idx) => (
                <text 
                  key={`xt-${idx}`} 
                  x={toSvgX(t)} 
                  y={padding.top + graphHeight + 18} 
                  fill="#94a3b8" 
                  textAnchor="middle" 
                  fontSize="10"
                >
                  {t}
                </text>
              ))}
              {yTicks.map((m, idx) => (
                <text 
                  key={`yt-${idx}`} 
                  x={padding.left - 10} 
                  y={toSvgY(m) + 4} 
                  fill="#94a3b8" 
                  textAnchor="end" 
                  fontSize="10"
                >
                  {m}
                </text>
              ))}

              {/* The M-Theta Curve */}
              {curveMode === 'nonlinear' ? (
                <path 
                  d={nonLinearPathD} 
                  fill="none" 
                  stroke="url(#curveGradient)" 
                  strokeWidth="3.5" 
                  strokeLinecap="round"
                />
              ) : (
                <path 
                  d={triLinearPathD} 
                  fill="none" 
                  stroke="#38bdf8" 
                  strokeWidth="3" 
                  strokeLinecap="round"
                />
              )}

              {/* Design Capacity Line Mj,Rd */}
              <line 
                x1={padding.left} 
                y1={toSvgY(analysis.m_j_rd)} 
                x2={padding.left + graphWidth} 
                y2={toSvgY(analysis.m_j_rd)} 
                stroke="#f59e0b" 
                strokeWidth="1.5" 
                strokeDasharray="5 3"
              />
              <text 
                x={padding.left + graphWidth - 10} 
                y={toSvgY(analysis.m_j_rd) - 6} 
                fill="#fbbf24" 
                textAnchor="end" 
                fontSize="10" 
                fontWeight="bold"
              >
                Mj,Rd = {analysis.m_j_rd.toFixed(1)} kN.m
              </text>

              {/* Working Point Indicator (if moment > 0) */}
              {analysis.workingPoint.m_u > 0 && (
                <g id="working-point">
                  <circle cx={wpX} cy={wpY} r={6} fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
                  <text x={wpX + 10} y={wpY - 10} fill="#f87171" fontSize="10" fontWeight="bold">
                    Mu = {analysis.workingPoint.m_u.toFixed(1)} kN.m
                  </text>
                </g>
              )}

              {/* Interactive Hover Point */}
              {hoveredPoint && (
                <g id="hovered-point">
                  <circle cx={hoveredPoint.x} cy={hoveredPoint.y} r={5} fill="#ffffff" stroke="#3b82f6" strokeWidth="2.5" />
                  <rect 
                    x={hoveredPoint.x + 10} 
                    y={hoveredPoint.y - 35} 
                    width={110} 
                    height={30} 
                    rx={4} 
                    fill="#0f172a" 
                    stroke="#3b82f6" 
                    strokeWidth="1" 
                  />
                  <text x={hoveredPoint.x + 15} y={hoveredPoint.y - 20} fill="#ffffff" fontSize="9.5" fontWeight="bold">
                    M: {hoveredPoint.m.toFixed(1)} kN.m
                  </text>
                  <text x={hoveredPoint.x + 15} y={hoveredPoint.y - 8} fill="#94a3b8" fontSize="9">
                    θ: {hoveredPoint.theta.toFixed(2)} mrad
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Right Column: Sensitivity Controls & Classification Parameters */}
        <div className="space-y-4">
          {/* Sensitivity Sliders: Beam Span & Frame Type */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 text-xs">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>{isFa ? 'تحلیل حساسیت طول دهانه (Lb)' : 'Beam Span Sensitivity'}</span>
            </h4>

            {/* Beam Span Slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono">
                <span className="text-slate-500">{isFa ? 'طول دهانه تیر (Lb):' : 'Span (Lb):'}</span>
                <span className="font-bold text-blue-600">{(beamSpan / 1000).toFixed(1)} m</span>
              </div>
              <input 
                type="range" 
                min={3000} 
                max={12000} 
                step={500} 
                value={beamSpan} 
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setBeamSpan(val);
                  if (onBeamSpanChange) onBeamSpanChange(val);
                }}
                className="w-full accent-blue-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                <span>3.0 m</span>
                <span>6.0 m</span>
                <span>12.0 m</span>
              </div>
            </div>

            {/* Frame Lateral Bracing Status */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 block">{isFa ? 'سیستم مهاربندی جانبی قاب:' : 'Lateral Frame System:'}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFrameType('unbraced')}
                  className={`p-2 rounded-xl text-center font-bold transition-all cursor-pointer ${
                    frameType === 'unbraced'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'قاب خمشی (Unbraced)' : 'Unbraced (25·EI/L)'}
                </button>
                <button
                  type="button"
                  onClick={() => setFrameType('braced')}
                  className={`p-2 rounded-xl text-center font-bold transition-all cursor-pointer ${
                    frameType === 'braced'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isFa ? 'قاب مهاربندی (Braced)' : 'Braced (8·EI/L)'}
                </button>
              </div>
            </div>
          </div>

          {/* Classification Boundaries Summary Box */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 text-xs">
            <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{isFa ? 'مرزهای سختی Eurocode 3' : 'EC3 Classification Boundaries'}</span>
            </h4>

            <div className="space-y-2 font-mono text-[11px]">
              <div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
                <span>{isFa ? 'مرز صلب (Sj,rigid):' : 'Rigid Limit:'}</span>
                <span className="font-bold">{analysis.s_j_rigid_boundary.toLocaleString()} kN.m/rad</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-lg bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300">
                <span>{isFa ? 'مرز مفصلی (Sj,pinned):' : 'Pinned Limit:'}</span>
                <span className="font-bold">{analysis.s_j_pinned_boundary.toLocaleString()} kN.m/rad</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowComponentTable(!showComponentTable)}
              className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>{showComponentTable ? (isFa ? 'بستن جدول اجزا' : 'Hide Components') : (isFa ? 'مشاهده ضرایب سختی اجزا' : 'View Components Table')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Component Stiffness Breakdown Table */}
      {showComponentTable && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>{isFa ? 'تفکیک ضرایب سختی و انعطاف‌پذیری اجزای اتصال (EC3 Part 1-8 Table 6.11)' : 'Component Stiffness Breakdown (EC3 Table 6.11)'}</span>
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800 text-[11px] uppercase">
                  <th className="pb-2 text-start">{isFa ? 'کد جزء' : 'Code'}</th>
                  <th className="pb-2 text-start">{isFa ? 'عنوان جزء فعال' : 'Component Name'}</th>
                  <th className="pb-2 text-start">{isFa ? 'مشخصات / فرمولاسیون' : 'Details'}</th>
                  <th className="pb-2 text-end">{isFa ? 'ضریب سختی ki (mm)' : 'Stiffness ki (mm)'}</th>
                  <th className="pb-2 text-end">{isFa ? 'انعطاف‌پذیری ۱/ki' : 'Flexibility 1/ki'}</th>
                  <th className="pb-2 text-end">{isFa ? 'سهم در تغییرشکل' : 'Deformation Share'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-sans">
                {analysis.components.map((c, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-2.5 font-mono font-bold text-blue-600">{c.code}</td>
                    <td className="py-2.5 font-bold text-slate-800 dark:text-slate-200">
                      {isFa ? c.nameFa : c.nameEn}
                    </td>
                    <td className="py-2.5 font-mono text-slate-500 text-[11px]">{c.description}</td>
                    <td className="py-2.5 font-mono font-bold text-end text-slate-900 dark:text-white">
                      {c.value.toFixed(2)}
                    </td>
                    <td className="py-2.5 font-mono text-end text-slate-500">
                      {c.flexibility.toFixed(4)}
                    </td>
                    <td className="py-2.5 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.min(c.percentage, 100)}%` }}
                          />
                        </div>
                        <span className="font-mono font-bold text-[11px] text-slate-700 dark:text-slate-300 w-10 text-end">
                          {c.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-[11px] text-slate-500 space-y-1">
            <div>
              <strong>{isFa ? 'فرمول محاسبه سختی دورانی اولیه:' : 'Initial Stiffness Formulation:'}</strong>{' '}
              <code className="font-mono text-blue-700 dark:text-blue-300">
                S_j,ini = (E · z²) / Σ(1 / ki) = {analysis.s_j_ini.toLocaleString()} kN.m/rad
              </code>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RotationalStiffnessChart;
