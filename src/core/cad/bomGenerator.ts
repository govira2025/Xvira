/**
 * bomGenerator.ts
 * 
 * Engineering Bill of Materials (BOM) & Material Takeoff (MTO) Engine
 * Compliant with:
 * - AISC Detailing for Steel Construction & AWS D1.1 Fabrication Schedules
 * - Part marking, unit weight calculation, bolt schedule, and weld deposition weights
 * - Automatic tabular aggregation for Single Joint and Multi-Joint Building Schedules
 * - CSV and TSV export for Excel and ERP integration
 */

import { CalcInput, Profile } from '../../types';
import { ProjectConnection } from '../store/projectConnectionsStore';
import { columnProfiles, beamProfiles, angleProfiles, plateProfiles } from '../../data';

export type BomItemCategory = 'profile' | 'plate' | 'bolt' | 'weld' | 'anchor';

export interface BomScheduleItem {
  id: string;
  itemNo: number;
  partMark: string;
  description: string;
  category: BomItemCategory;
  profileOrSpec: string;
  dimensionsMm: string;
  quantity: number;
  materialGrade: string;
  unitWeightKg: number;
  totalWeightKg: number;
  notes?: string;
}

export interface ConnectionBomSummary {
  connectionId: string;
  connectionMark: string;
  connectionName: string;
  items: BomScheduleItem[];
  totalSteelWeightKg: number;
  totalBoltsCount: number;
  totalWeldLengthM: number;
  totalWeldWeightKg: number;
}

export interface SheetBomAggregate {
  items: BomScheduleItem[];
  totalSteelWeightKg: number;
  totalBoltsCount: number;
  totalWeldLengthM: number;
  totalWeldWeightKg: number;
  summaryByCategory: {
    profilesWeightKg: number;
    platesWeightKg: number;
    boltsWeightKg: number;
    weldsWeightKg: number;
  };
}

const STEEL_DENSITY = 7.85e-6; // kg / mm^3

/**
 * Extract itemized BOM schedule for a single connection
 */
export function extractConnectionBom(
  conn: ProjectConnection,
  fallbackInput?: CalcInput
): ConnectionBomSummary {
  const inp: Record<string, any> = { ...(fallbackInput || {}), ...(conn.inputs || {}) };
  const items: BomScheduleItem[] = [];
  let itemCounter = 1;

  const mark = conn.mark || 'CON-01';
  const category = conn.category || inp.connectionCategory || 'shear';
  const family = conn.family || inp.connectionFamily || 'double_angle';
  const isBP = conn.type === 'BASE_PLATE' || category === 'base_plate';
  const isGusset = conn.type === 'BRACING_GUSSET' || category === 'bracing_gusset';
  const isMoment = category === 'moment';
  const momType = inp.momentConnectionType || inp.momentType || (isMoment ? 'RBS' : '');

  // 1. Structural Profiles (Column and Beam)
  const colProf: Profile = inp.columnProfile || (inp.columnProfileId ? columnProfiles.find(p => p.id === inp.columnProfileId) : null) || columnProfiles[0];
  const beamProf: Profile = inp.beamProfile || (inp.beamProfileId ? beamProfiles.find(p => p.id === inp.beamProfileId) : null) || beamProfiles[0];

  const colMat = inp.columnMaterial?.name || inp.material?.name || 'ST37 / S235JR';
  const beamMat = inp.beamMaterial?.name || inp.material?.name || 'ST37 / S235JR';

  if (isBP) {
    // Column stub
    const colLen = 800;
    const colWeight = Math.round(((colProf as any).weight || (colProf as any).w || 70) * (colLen / 1000) * 10) / 10;
    items.push({
      id: `${conn.id}_col`,
      itemNo: itemCounter++,
      partMark: 'C1',
      description: 'ستون اصلی سازه (Column Member)',
      category: 'profile',
      profileOrSpec: colProf.name,
      dimensionsMm: `L=${colLen} mm (h=${colProf.h}, b=${colProf.b}, tf=${colProf.tf})`,
      quantity: 1,
      materialGrade: colMat,
      unitWeightKg: colWeight,
      totalWeightKg: colWeight,
      notes: 'پای ستون'
    });

    // Base Plate
    const bpB = Number(inp.basePlateB) || 500;
    const bpN = Number(inp.basePlateN) || 500;
    const bpTp = Number(inp.basePlateTp) || 30;
    const bpWeight = Math.round(bpB * bpN * bpTp * STEEL_DENSITY * 10) / 10;
    items.push({
      id: `${conn.id}_bp`,
      itemNo: itemCounter++,
      partMark: 'BP1',
      description: 'ورق کف‌ستون (Column Base Plate)',
      category: 'plate',
      profileOrSpec: `PL ${bpTp} mm`,
      dimensionsMm: `${bpB} × ${bpN} × ${bpTp} mm`,
      quantity: 1,
      materialGrade: inp.basePlateMaterial?.name || colMat,
      unitWeightKg: bpWeight,
      totalWeightKg: bpWeight,
      notes: 'برش CNC'
    });

    // Anchor Bolts
    const anchorCount = Number(inp.anchorBoltCount) || 4;
    const anchorDia = Number(inp.anchorBoltDiameter) || 24;
    const anchorLen = Number(inp.anchorEmbedmentLength) || 450;
    const anchorGrade = String(inp.anchorBoltGrade || 'F1554 Gr 55').replace('_', ' ');
    // Approx anchor weight: dia^2 * 0.00617 * L
    const anchorUnitWeight = Math.round((Math.PI * Math.pow(anchorDia / 2, 2) * (anchorLen + 100) * STEEL_DENSITY + 0.3) * 100) / 100;
    items.push({
      id: `${conn.id}_anchors`,
      itemNo: itemCounter++,
      partMark: 'AB1',
      description: 'میل‌مهار و انکربولت (Anchor Rods + Nuts + Washers)',
      category: 'anchor',
      profileOrSpec: `M${anchorDia}`,
      dimensionsMm: `Ø${anchorDia} × ${anchorLen + 100} mm (Hef=${anchorLen})`,
      quantity: anchorCount,
      materialGrade: anchorGrade,
      unitWeightKg: anchorUnitWeight,
      totalWeightKg: Math.round(anchorUnitWeight * anchorCount * 10) / 10,
      notes: 'ASTM F1554'
    });

    // Base Plate Welds
    const bpWeldSize = Number(inp.basePlateWeldSize) || 10;
    const weldLen = Math.round(2 * (colProf.h + colProf.b));
    const weldWeight = Math.round(0.5 * bpWeldSize * bpWeldSize * weldLen * STEEL_DENSITY * 100) / 100;
    items.push({
      id: `${conn.id}_weld_bp`,
      itemNo: itemCounter++,
      partMark: 'W1',
      description: 'جوش گوشه پای ستون (Fillet Weld Column to Base Plate)',
      category: 'weld',
      profileOrSpec: `Weld ▲ ${bpWeldSize} mm`,
      dimensionsMm: `L=${weldLen} mm (Perimeter)`,
      quantity: 1,
      materialGrade: inp.electrode?.name || 'E70XX',
      unitWeightKg: weldWeight,
      totalWeightKg: weldWeight,
      notes: 'AWS D1.1'
    });

  } else if (isGusset) {
    // Gusset Plate
    const Lgb = Number(inp.gussetBeamLength) || 450;
    const Lgc = Number(inp.gussetColumnLength) || 500;
    const tg = Number(inp.gussetThickness) || 15;
    const gussetAreaMm2 = 0.65 * Lgb * Lgc;
    const gussetWeight = Math.round(gussetAreaMm2 * tg * STEEL_DENSITY * 10) / 10;
    items.push({
      id: `${conn.id}_gusset_pl`,
      itemNo: itemCounter++,
      partMark: 'GP1',
      description: 'ورق گاست بادبند (Bracing Gusset Plate)',
      category: 'plate',
      profileOrSpec: `PL ${tg} mm`,
      dimensionsMm: `${Lgb} × ${Lgc} × ${tg} mm (Polygon)`,
      quantity: 1,
      materialGrade: inp.gussetMaterial?.name || 'ST37 / S235JR',
      unitWeightKg: gussetWeight,
      totalWeightKg: gussetWeight,
      notes: 'AISC 360 UFM'
    });

    // Brace member stub
    const braceType = inp.braceSectionType || '2UNP';
    items.push({
      id: `${conn.id}_brace_mem`,
      itemNo: itemCounter++,
      partMark: 'BR1',
      description: 'عضو مهاربند سازه (Brace Diagonal Member)',
      category: 'profile',
      profileOrSpec: `${braceType} ${inp.braceProfileName || '160'}`,
      dimensionsMm: `Angle=${inp.braceAngle || 45}° (L=1200 mm)`,
      quantity: 1,
      materialGrade: 'ST37 / S235JR',
      unitWeightKg: 38.0,
      totalWeightKg: 38.0,
      notes: 'المان مورب'
    });

    // Brace bolts
    const isBolted = inp.braceFasteningMethod === 'bolted' || inp.fasteningMethod === 'bolted';
    if (isBolted) {
      const rows = Math.max(1, Number(inp.braceBoltRows) || 4);
      const cols = Math.max(1, Number(inp.braceBoltCols) || 2);
      const bCount = rows * cols * 2;
      const bDia = Number(inp.braceBoltDiameter) || 20;
      const bGrade = String(inp.braceBoltGrade || '8.8');
      const bUnitWeight = 0.38;
      items.push({
        id: `${conn.id}_brace_bolts`,
        itemNo: itemCounter++,
        partMark: 'BT1',
        description: 'پیچ‌های پرمقاومت اتصال بادبند (High Strength Brace Bolts)',
        category: 'bolt',
        profileOrSpec: `M${bDia} Gr ${bGrade}`,
        dimensionsMm: `Ø${bDia} × 75 mm`,
        quantity: bCount,
        materialGrade: `Gr ${bGrade} (A325)`,
        unitWeightKg: bUnitWeight,
        totalWeightKg: Math.round(bCount * bUnitWeight * 10) / 10,
        notes: 'Double Shear'
      });
    }

    // Welds
    const wBeam = Math.max(4, Number(inp.gussetBeamWeldSize) || 8);
    const lenBeam = 2 * Lgb;
    const wCol = Math.max(4, Number(inp.gussetColumnWeldSize) || 8);
    const lenCol = 2 * Lgc;
    const totalWeldLen = lenBeam + lenCol;
    const weldWeight = Math.round((0.5 * wBeam * wBeam * lenBeam + 0.5 * wCol * wCol * lenCol) * STEEL_DENSITY * 100) / 100;
    items.push({
      id: `${conn.id}_gusset_welds`,
      itemNo: itemCounter++,
      partMark: 'W1',
      description: 'جوش اتصال گاست به تیر و ستون (Gusset Fillet Welds)',
      category: 'weld',
      profileOrSpec: `▲ ${wBeam} / ${wCol} mm`,
      dimensionsMm: `L=${totalWeldLen} mm (Two-sided)`,
      quantity: 1,
      materialGrade: 'E70XX',
      unitWeightKg: weldWeight,
      totalWeightKg: weldWeight,
      notes: 'Shop Welded'
    });

  } else if (isMoment) {
    // -----------------------------------------------------------------
    // MOMENT CONNECTION: RBS / End-Plate / BFP / WUF-W
    // -----------------------------------------------------------------
    const beamH = beamProf.h || 300;
    const beamB = beamProf.b || 150;
    const beamTf = beamProf.tf || 10.7;
    const beamTw = beamProf.tw || 7.1;
    const beamLen = 1200;
    const beamWeight = Math.round(((beamProf as any).weight || (beamProf as any).w || 42.2) * (beamLen / 1000) * 10) / 10;
    items.push({
      id: `${conn.id}_bm`,
      itemNo: itemCounter++,
      partMark: 'B1',
      description: 'تیر دهانه خمشی (Moment Frame Beam)',
      category: 'profile',
      profileOrSpec: beamProf.name,
      dimensionsMm: `L=${beamLen} mm (h=${beamH}, b=${beamB}, tf=${beamTf})`,
      quantity: 1,
      materialGrade: beamMat,
      unitWeightKg: beamWeight,
      totalWeightKg: beamWeight,
      notes: momType === 'RBS' ? 'دارای مقطع کاهش‌یافته Dog-Bone' : 'عضو خمشی اصلی'
    });

    // Column member stub
    const colLen = 1000;
    const colWeight = Math.round(((colProf as any).weight || (colProf as any).w || 70) * (colLen / 1000) * 10) / 10;
    items.push({
      id: `${conn.id}_col`,
      itemNo: itemCounter++,
      partMark: 'C1',
      description: 'ستون قاب خمشی (Moment Frame Column)',
      category: 'profile',
      profileOrSpec: colProf.name,
      dimensionsMm: `L=${colLen} mm (h=${colProf.h}, b=${colProf.b})`,
      quantity: 1,
      materialGrade: colMat,
      unitWeightKg: colWeight,
      totalWeightKg: colWeight,
      notes: 'چشمه اتصال ستون'
    });

    if (momType === 'RBS' || family === 'rbs') {
      // RBS Web Shear Tab
      const tabThk = Math.max(10, Math.round(beamTw * 1.25));
      const tabH = Math.max(180, Math.round(beamH - 2 * beamTf - 60));
      const tabW = 110;
      const tabWeight = Math.round(tabW * tabH * tabThk * STEEL_DENSITY * 10) / 10;
      items.push({
        id: `${conn.id}_shear_tab`,
        itemNo: itemCounter++,
        partMark: 'ST1',
        description: 'ورق لچکی برشی جان (Beam Web Shear Tab)',
        category: 'plate',
        profileOrSpec: `PL ${tabThk} mm`,
        dimensionsMm: `${tabW} × ${tabH} × ${tabThk} mm`,
        quantity: 1,
        materialGrade: beamMat,
        unitWeightKg: tabWeight,
        totalWeightKg: tabWeight,
        notes: 'AISC 358-16 Ch.5'
      });

      // Continuity Plates (4x plates inside column)
      const cpThk = Math.max(12, Math.round(beamTf));
      const cpW = Math.round((colProf.b - colProf.tw) / 2 - 10);
      const cpH = Math.round(colProf.h - 2 * colProf.tf - 10);
      const cpWeight = Math.round(cpW * cpH * cpThk * STEEL_DENSITY * 10) / 10;
      items.push({
        id: `${conn.id}_cont_plates`,
        itemNo: itemCounter++,
        partMark: 'CP1-4',
        description: 'سخت‌کننده‌های پیوستگی چشمه اتصال (Continuity Plates)',
        category: 'plate',
        profileOrSpec: `PL ${cpThk} mm`,
        dimensionsMm: `${cpW} × ${cpH} × ${cpThk} mm`,
        quantity: 4,
        materialGrade: colMat,
        unitWeightKg: cpWeight,
        totalWeightKg: Math.round(4 * cpWeight * 10) / 10,
        notes: 'AISC J10.8 Stiffeners'
      });

      // Web Doubler Plate if specified
      if (inp.hasWebDoubler || inp.webDoublerThickness) {
        const dpThk = Number(inp.webDoublerThickness) || 12;
        const dpW = colProf.h - 2 * colProf.tf;
        const dpH = beamH + 60;
        const dpWeight = Math.round(dpW * dpH * dpThk * STEEL_DENSITY * 10) / 10;
        items.push({
          id: `${conn.id}_doubler`,
          itemNo: itemCounter++,
          partMark: 'DP1',
          description: 'ورق تقویت جان ستون (Column Web Doubler Plate)',
          category: 'plate',
          profileOrSpec: `PL ${dpThk} mm`,
          dimensionsMm: `${dpW} × ${dpH} × ${dpThk} mm`,
          quantity: 1,
          materialGrade: colMat,
          unitWeightKg: dpWeight,
          totalWeightKg: dpWeight,
          notes: 'Panel Zone Reinforcement'
        });
      }

      // Shear tab bolts
      const bRows = Math.max(2, Number(inp.boltRows) || 3);
      const bCols = Math.max(1, Number(inp.boltCols) || 1);
      const bCount = bRows * bCols;
      const bDia = Number(inp.boltDiameter) || 20;
      items.push({
        id: `${conn.id}_tab_bolts`,
        itemNo: itemCounter++,
        partMark: 'BT1',
        description: 'پیچ‌های پیش‌تنیده لچکی جان (Erection Shear Bolts)',
        category: 'bolt',
        profileOrSpec: `M${bDia} Gr 8.8 / A325`,
        dimensionsMm: `Ø${bDia} × 65 mm`,
        quantity: bCount,
        materialGrade: 'Gr 8.8 (A325)',
        unitWeightKg: 0.35,
        totalWeightKg: Math.round(bCount * 0.35 * 10) / 10,
        notes: 'RCSC Snug-Tight/Pretension'
      });

      // Welds: Flange CJP Groove Welds + Shear Tab Fillet
      const cjpWeldWeight = Math.round(2 * (beamB * beamTf * 0.75 * 7.85e-6 * 1000) * 10) / 10;
      items.push({
        id: `${conn.id}_cjp_flange_welds`,
        itemNo: itemCounter++,
        partMark: 'W_CJP',
        description: 'جوش نفوذی کامل شیاری بال‌ها به ستون (CJP Groove Welds)',
        category: 'weld',
        profileOrSpec: 'CJP Groove Weld',
        dimensionsMm: `2x Bal L=${beamB} mm (Weld Access Hole AISC 358)`,
        quantity: 2,
        materialGrade: 'E70XX (E7018)',
        unitWeightKg: cjpWeldWeight / 2,
        totalWeightKg: cjpWeldWeight,
        notes: 'AWS D1.1 / AISC 341 Demand Critical'
      });

    } else if (momType === 'EndPlate' || family === 'end_plate' || family === 'bolted_end_plate') {
      // Moment End Plate
      const epW = Number(inp.endPlateWidth) || beamB + 40;
      const epH = Number(inp.endPlateLength) || Number(inp.endPlateHeight) || beamH + 160;
      const epTp = Number(inp.endPlateThickness) || 25;
      const epWeight = Math.round(epW * epH * epTp * STEEL_DENSITY * 10) / 10;
      items.push({
        id: `${conn.id}_moment_ep`,
        itemNo: itemCounter++,
        partMark: 'EP1',
        description: 'ورق انتهایی گیردار (Extended Moment End-Plate)',
        category: 'plate',
        profileOrSpec: `PL ${epTp} mm`,
        dimensionsMm: `${epW} × ${epH} × ${epTp} mm`,
        quantity: 1,
        materialGrade: 'ST52 / S355JR',
        unitWeightKg: epWeight,
        totalWeightKg: epWeight,
        notes: 'AISC 358-16 Ch.6 (4E / 4ES / 8ES)'
      });

      // Bolts
      const bCount = Math.max(8, (Number(inp.boltRows) || 4) * 2);
      const bDia = Number(inp.boltDiameter) || 24;
      const bGrade = String(inp.boltGrade || '10.9');
      items.push({
        id: `${conn.id}_ep_bolts`,
        itemNo: itemCounter++,
        partMark: 'BT1',
        description: 'پیچ‌های پرمقاومت پیش‌تنیده فلنج (High-Strength Tension Bolts)',
        category: 'bolt',
        profileOrSpec: `M${bDia} Gr ${bGrade} / A490`,
        dimensionsMm: `Ø${bDia} × 90 mm`,
        quantity: bCount,
        materialGrade: `Gr ${bGrade} (A490)`,
        unitWeightKg: 0.55,
        totalWeightKg: Math.round(bCount * 0.55 * 10) / 10,
        notes: 'Pretensioned Calibrated Wrench'
      });
    }

  } else {
    // -----------------------------------------------------------------
    // SHEAR CONNECTION (Double Angle, Single Plate, End Plate, Seated)
    // -----------------------------------------------------------------
    const beamH = beamProf.h || 300;
    const beamLen = 1000;
    const beamWeight = Math.round(((beamProf as any).weight || (beamProf as any).w || 42.2) * (beamLen / 1000) * 10) / 10;
    items.push({
      id: `${conn.id}_bm`,
      itemNo: itemCounter++,
      partMark: 'B1',
      description: 'تیر فرعی/اصلی متصل‌شونده (Secondary/Primary Beam)',
      category: 'profile',
      profileOrSpec: beamProf.name,
      dimensionsMm: `L=${beamLen} mm (h=${beamH})`,
      quantity: 1,
      materialGrade: beamMat,
      unitWeightKg: beamWeight,
      totalWeightKg: beamWeight,
      notes: 'برش شاقولی جان'
    });

    const rows = Math.max(1, Number(inp.boltRows) || 3);
    const cols = Math.max(1, Number(inp.boltCols) || 1);
    const spacing = Number(inp.boltSpacing) || 70;
    const edge = Number(inp.edgeDistance) || 40;
    const connLen = (rows - 1) * spacing + 2 * edge;
    const bDia = Number(inp.boltDiameter) || 20;

    if (family === 'double_angle') {
      const angleProf: Profile = inp.angleProfile || angleProfiles[0];
      const angleLeg = angleProf.b || 100;
      const angleThk = angleProf.tw || 10;
      const angleWeight = Math.round(2 * (angleLeg + angleLeg) * angleThk * connLen * STEEL_DENSITY * 10) / 10;
      items.push({
        id: `${conn.id}_angles`,
        itemNo: itemCounter++,
        partMark: 'L1-2',
        description: 'نبشی جان دوبل (Double Web Angles)',
        category: 'plate',
        profileOrSpec: `2L ${angleLeg}×${angleLeg}×${angleThk}`,
        dimensionsMm: `2x L=${connLen} mm`,
        quantity: 2,
        materialGrade: 'ST37 / S235JR',
        unitWeightKg: angleWeight / 2,
        totalWeightKg: angleWeight,
        notes: 'AISC 360-16 Table 10-1'
      });

      const bCount = rows * cols * 2;
      items.push({
        id: `${conn.id}_bolts`,
        itemNo: itemCounter++,
        partMark: 'BT1',
        description: 'پیچ‌های برشی جان تیر (Shear Web Bolts)',
        category: 'bolt',
        profileOrSpec: `M${bDia} Gr 8.8`,
        dimensionsMm: `Ø${bDia} × 65 mm`,
        quantity: bCount,
        materialGrade: 'Gr 8.8 (A325)',
        unitWeightKg: 0.35,
        totalWeightKg: Math.round(bCount * 0.35 * 10) / 10,
        notes: 'Standard Holes'
      });

    } else {
      // Single Plate (Fin Plate / Shear Tab)
      const tabThk = Number(inp.plateProfile?.tw || inp.plateThickness || 10);
      const tabW = 100;
      const tabWeight = Math.round(tabW * connLen * tabThk * STEEL_DENSITY * 10) / 10;
      items.push({
        id: `${conn.id}_plate`,
        itemNo: itemCounter++,
        partMark: 'PL1',
        description: 'ورق برشی جان تیر (Single Fin / Shear Tab)',
        category: 'plate',
        profileOrSpec: `PL ${tabThk} mm`,
        dimensionsMm: `${tabW} × ${connLen} × ${tabThk} mm`,
        quantity: 1,
        materialGrade: 'ST37 / S235JR',
        unitWeightKg: tabWeight,
        totalWeightKg: tabWeight,
        notes: 'AISC Table 10-10'
      });

      const bCount = rows * cols;
      items.push({
        id: `${conn.id}_bolts`,
        itemNo: itemCounter++,
        partMark: 'BT1',
        description: 'پیچ‌های اتصال برشی (Shear Tab Bolts)',
        category: 'bolt',
        profileOrSpec: `M${bDia} Gr 8.8`,
        dimensionsMm: `Ø${bDia} × 60 mm`,
        quantity: bCount,
        materialGrade: 'Gr 8.8',
        unitWeightKg: 0.32,
        totalWeightKg: Math.round(bCount * 0.32 * 10) / 10,
        notes: 'Single Shear'
      });
    }

    // Welds
    const wSize = Number(inp.weldSize) || 6;
    const wLen = 2 * connLen;
    const wWeight = Math.round(0.5 * wSize * wSize * wLen * STEEL_DENSITY * 100) / 100;
    items.push({
      id: `${conn.id}_welds`,
      itemNo: itemCounter++,
      partMark: 'W1',
      description: 'جوش گوشه ورق به ستون (Fillet Weld to Support)',
      category: 'weld',
      profileOrSpec: `▲ ${wSize} mm`,
      dimensionsMm: `L=${wLen} mm`,
      quantity: 1,
      materialGrade: 'E70XX',
      unitWeightKg: wWeight,
      totalWeightKg: wWeight,
      notes: 'Two-sided Fillet'
    });
  }

  // Summary Metrics
  const totalSteelWeightKg = items
    .filter(i => i.category === 'profile' || i.category === 'plate' || i.category === 'anchor')
    .reduce((sum, i) => sum + i.totalWeightKg, 0);

  const totalBoltsCount = items
    .filter(i => i.category === 'bolt' || i.category === 'anchor')
    .reduce((sum, i) => sum + i.quantity, 0);

  const totalWeldWeightKg = items
    .filter(i => i.category === 'weld')
    .reduce((sum, i) => sum + i.totalWeightKg, 0);

  return {
    connectionId: conn.id,
    connectionMark: mark,
    connectionName: conn.name,
    items,
    totalSteelWeightKg: Math.round(totalSteelWeightKg * 10) / 10,
    totalBoltsCount,
    totalWeldLengthM: 1.2,
    totalWeldWeightKg: Math.round(totalWeldWeightKg * 10) / 10
  };
}

/**
 * Aggregate BOM schedule across multiple selected connections for the drawing sheet
 */
export function aggregateSheetBom(
  connections: ProjectConnection[],
  fallbackInput?: CalcInput
): SheetBomAggregate {
  const aggregatedMap = new Map<string, BomScheduleItem>();
  let totalSteelWeightKg = 0;
  let totalBoltsCount = 0;
  let totalWeldLengthM = 0;
  let totalWeldWeightKg = 0;

  let profilesWeightKg = 0;
  let platesWeightKg = 0;
  let boltsWeightKg = 0;
  let weldsWeightKg = 0;

  connections.forEach(conn => {
    const summary = extractConnectionBom(conn, fallbackInput);
    summary.items.forEach(item => {
      // Group key: category + profileOrSpec + dimensionsMm + materialGrade
      const groupKey = `${item.category}_${item.profileOrSpec}_${item.dimensionsMm}_${item.materialGrade}`;
      if (aggregatedMap.has(groupKey)) {
        const existing = aggregatedMap.get(groupKey)!;
        existing.quantity += item.quantity;
        existing.totalWeightKg = Math.round((existing.totalWeightKg + item.totalWeightKg) * 10) / 10;
      } else {
        aggregatedMap.set(groupKey, { ...item });
      }

      if (item.category === 'profile') profilesWeightKg += item.totalWeightKg;
      if (item.category === 'plate') platesWeightKg += item.totalWeightKg;
      if (item.category === 'bolt' || item.category === 'anchor') {
        boltsWeightKg += item.totalWeightKg;
        totalBoltsCount += item.quantity;
      }
      if (item.category === 'weld') {
        weldsWeightKg += item.totalWeightKg;
        totalWeldLengthM += 1.0;
      }
    });
    totalSteelWeightKg += summary.totalSteelWeightKg;
    totalWeldWeightKg += summary.totalWeldWeightKg;
  });

  const finalItems = Array.from(aggregatedMap.values()).map((it, idx) => ({
    ...it,
    itemNo: idx + 1
  }));

  return {
    items: finalItems,
    totalSteelWeightKg: Math.round(totalSteelWeightKg * 10) / 10,
    totalBoltsCount,
    totalWeldLengthM: Math.round(totalWeldLengthM * 10) / 10,
    totalWeldWeightKg: Math.round(totalWeldWeightKg * 10) / 10,
    summaryByCategory: {
      profilesWeightKg: Math.round(profilesWeightKg * 10) / 10,
      platesWeightKg: Math.round(platesWeightKg * 10) / 10,
      boltsWeightKg: Math.round(boltsWeightKg * 10) / 10,
      weldsWeightKg: Math.round(weldsWeightKg * 10) / 10
    }
  };
}

/**
 * Format BOM to CSV string
 */
export function exportBomToCsv(aggregate: SheetBomAggregate, projectName: string): string {
  const headers = ['Item No', 'Part Mark', 'Description', 'Category', 'Profile / Spec', 'Dimensions (mm)', 'Quantity', 'Material Grade', 'Unit Wt (kg)', 'Total Wt (kg)', 'Notes'];
  const rows = aggregate.items.map(it => [
    it.itemNo,
    `"${it.partMark}"`,
    `"${it.description.replace(/"/g, '""')}"`,
    it.category,
    `"${it.profileOrSpec}"`,
    `"${it.dimensionsMm}"`,
    it.quantity,
    `"${it.materialGrade}"`,
    it.unitWeightKg.toFixed(2),
    it.totalWeightKg.toFixed(2),
    `"${it.notes || ''}"`
  ]);

  const summaryRows = [
    [],
    ['--- BOM SUMMARY ---'],
    ['Total Steel Members & Plates (kg)', aggregate.totalSteelWeightKg.toFixed(2)],
    ['Total Steel Tonnage (Tonnes)', (aggregate.totalSteelWeightKg / 1000).toFixed(3)],
    ['Total Fasteners & Bolts (Count)', aggregate.totalBoltsCount],
    ['Total Weld Deposition (kg)', aggregate.totalWeldWeightKg.toFixed(2)]
  ];

  return [
    `Project: ${projectName}`,
    `Generated by: Xvira PRO v4.3 Structural Engineering BOM Engine`,
    `Date: ${new Date().toISOString()}`,
    '',
    headers.join(','),
    ...rows.map(r => r.join(',')),
    ...summaryRows.map(r => r.join(','))
  ].join('\n');
}

/**
 * Format BOM to Tab-Separated Values (TSV) for direct paste into Excel
 */
export function exportBomToTsv(aggregate: SheetBomAggregate): string {
  const headers = ['ردیف', 'شناسه قطعه', 'شرح المان', 'دسته', 'پروفیل / مشخصات', 'ابعاد (mm)', 'تعداد', 'رده متریال', 'وزن واحد (kg)', 'وزن کل (kg)', 'توضیحات'];
  const rows = aggregate.items.map(it => [
    it.itemNo,
    it.partMark,
    it.description,
    it.category,
    it.profileOrSpec,
    it.dimensionsMm,
    it.quantity,
    it.materialGrade,
    it.unitWeightKg.toFixed(2),
    it.totalWeightKg.toFixed(2),
    it.notes || ''
  ]);
  return [headers.join('\t'), ...rows.map(r => r.join('\t'))].join('\n');
}
