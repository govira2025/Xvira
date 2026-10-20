/**
 * teklaMacroGenerator.ts
 * 
 * Production-Grade Tekla Structures Open API (C#) Macro Generator
 * Generates ready-to-run Tekla Structures C# scripts (.cs) that model
 * 3D structural steel connections (plates, stiffeners, bolt arrays, and shop/field welds).
 * 
 * Compatible with Tekla Structures 2018 through 2025+
 */

import { CalcInput, ProjectMetadata } from '../../types';
import { beamProfiles, columnProfiles } from '../../data';

export interface TeklaMacroOptions {
  interactivePicker?: boolean;
  unitSystem?: 'metric' | 'imperial';
  includeWeldPreparation?: boolean;
  includeStiffeners?: boolean;
  partPrefix?: string;
}

/**
 * Generates a full, compilable C# script targeting Tekla Structures Open API
 */
export function generateTeklaMacro(
  connection: any,
  metadata?: ProjectMetadata,
  options?: TeklaMacroOptions
): string {
  // Normalize connection inputs whether passed from store state or projectConnectionsStore item
  const inp: CalcInput & Record<string, any> = connection?.inputs 
    ? { ...connection, ...connection.inputs } 
    : { ...connection };

  const prjName = metadata?.projectName || inp.projectName || 'XVIRA-PROJECT';
  const engineer = metadata?.engineerName || inp.engineerName || 'Structural Engineer';
  const designCode = inp.designCode || 'AISC 360-16 / AISC 358';
  const connCategory = inp.connectionCategory || (inp.momentForce ? 'moment' : 'shear');
  const connFamily = inp.connectionFamily || 'double_angle';
  const momentType = inp.momentConnectionType || 'EndPlate';
  const connName = inp.name || inp.connectionName || (
    connCategory === 'moment' 
      ? `Moment_${momentType}` 
      : connCategory === 'base_plate' 
      ? 'Column_Base_Plate' 
      : `Shear_${connFamily}`
  );

  const isMoment = connCategory === 'moment' || Boolean(inp.momentForce && Number(inp.momentForce) > 0);
  const isRBS = (isMoment && (momentType === 'RBS' || inp.momentConnectionType === 'RBS')) || connFamily === 'rbs';
  const isWUFW = isMoment && (momentType === 'WUF-W' || inp.momentConnectionType === 'WUF-W');
  const isBFP = isMoment && (momentType === 'BFP' || inp.momentConnectionType === 'BFP');
  const isMomentEndPlate = ((isMoment && momentType === 'EndPlate') || connFamily === 'end_plate') && !isRBS && !isWUFW && !isBFP;
  const isBasePlate = connCategory === 'base_plate';
  const isGusset = connCategory === 'bracing_gusset';
  const isSplice = connCategory === 'member_splice';
  const isDoubleAngle = connFamily === 'double_angle';
  const isSinglePlate = connFamily === 'single_plate';
  const isSeat = connFamily === 'seated' || connFamily === 'top_seat_angle';

  // RBS Cutout parameters (AISC 358-16 Chapter 5)
  const rbsA = Number(inp.rbsA) || Math.round(0.6 * (Number(inp.beamProfile?.b) || 150));
  const rbsB = Number(inp.rbsB) || Math.round(0.75 * (Number(inp.beamProfile?.h) || 300));
  const rbsC = Number(inp.rbsC) || Math.round(0.2 * (Number(inp.beamProfile?.b) || 150));
  const rbsR = Math.round((4 * rbsC * rbsC + rbsB * rbsB) / (8 * rbsC));

  // Stiffeners and Doublers
  const hasContinuityPlates = Boolean(inp.hasContinuityPlates ?? true);
  const hasWebDoubler = Boolean(inp.hasWebDoubler || (inp.webDoublerThickness && Number(inp.webDoublerThickness) > 0));
  const webDoublerThickness = Number(inp.webDoublerThickness || 12);
  const continuityPlateThickness = Number(inp.continuityPlateThickness || Math.max(Number(inp.beamProfile?.tf) || 12, 12));

  // Extract Beam and Column geometry
  const beamProf = typeof inp.beamProfile === 'object' && inp.beamProfile?.h
    ? inp.beamProfile
    : beamProfiles.find(b => b.id === inp.beamProfileId) || { h: 300, b: 150, tw: 7.1, tf: 10.7, name: 'IPE300' };

  const colProf = typeof inp.columnProfile === 'object' && inp.columnProfile?.h
    ? inp.columnProfile
    : columnProfiles.find(c => c.id === inp.columnProfileId) || { h: 300, b: 300, tw: 11, tf: 19, name: 'HEA300' };

  const beamH = Number(beamProf.h) || 300;
  const beamB = Number(beamProf.b) || 150;
  const beamTf = Number((beamProf as any).tf) || 10.7;
  const beamTw = Number(beamProf.tw) || 7.1;

  const colH = Number(colProf.h) || 300;
  const colB = Number(colProf.b) || 300;
  const colTf = Number((colProf as any).tf) || 19;
  const colTw = Number(colProf.tw) || 11;

  // Material grade for Tekla
  const matName = String(inp.material?.name || inp.materialId || 'St37-2')
    .toUpperCase()
    .replace('GRADE ', 'Gr')
    .replace('A36', 'A36')
    .replace('ST37', 'St37-2')
    .replace('ST52', 'St52-3');

  // Bolts
  const boltDia = Number(inp.endPlateBoltDiameter || inp.boltDiameter || inp.bolt?.diameter || 24);
  const boltGrade = String(inp.endPlateBoltGrade || inp.boltGrade || 'A325')
    .replace('8.8', '8.8X')
    .replace('10.9', '10.9X')
    .replace('A325', 'A325N')
    .replace('A490', 'A490N');

  const boltRows = Math.max(1, Number(inp.boltRows) || (isMomentEndPlate ? 4 : 3));
  const boltCols = Math.max(1, Number(inp.boltCols) || 2);
  const pitch = Number(inp.boltPitchPf || inp.boltSpacing || 70);
  const gauge = Number(inp.boltGaugeG || inp.gage || 100);
  const edgeDist = Number(inp.endPlateExtension || inp.edgeDistance || 40);

  // Welds
  const flangeWeldSize = Number(inp.endPlateFlangeWeldSize || inp.weldSize || 12);
  const webWeldSize = Number(inp.endPlateWebWeldSize || inp.weldSize || 8);
  const isCJP = inp.endPlateFlangeWeldType === 'CJP';

  // End-plate geometry
  const epType = inp.endPlateType || '4E';
  const epThickness = Number(inp.endPlateThickness || 25);
  const epWidth = Number(inp.endPlateWidth || Math.max(beamB + 50, 200));
  const epExtension = Number(inp.endPlateExtension || (epType === 'flush' ? 15 : 60));
  const epHeight = Number(inp.endPlateHeight || (beamH + 2 * epExtension));

  const timestamp = new Date().toISOString();

  // =========================================================================
  // GENERATE C# SOURCE CODE
  // =========================================================================
  return `/*
================================================================================
* TEKLA STRUCTURES OPEN API C# MACRO SCRIPT (.cs)
* Generated by Xvira PRO Connection Design Engine (Version 4.3)
* Project:      ${prjName}
* Engineer:     ${engineer}
* Design Code:  ${designCode}
* Connection:   ${connName} (${connCategory.toUpperCase()})
* Date:         ${timestamp}
* Standard:     Tekla.Structures.Model / Tekla.Structures.Geometry3d
================================================================================
* INSTRUCTIONS FOR TEKLA STRUCTURES:
* 1. Copy this file into your Tekla Model's 'macros/modeling' folder:
*    e.g. C:\\TeklaStructuresModels\\[YourModel]\\macros\\modeling\\Xvira_${connName.replace(/\\s+/g, '_')}.cs
* 2. In Tekla Structures, open the 'Applications & Components' catalog (Ctrl + F).
* 3. Type 'Macros' and double-click the script to execute.
* 4. Follow the interactive prompts to pick the Column and Beam parts.
================================================================================
*/

using System;
using System.Collections;
using System.Collections.Generic;
using Tekla.Structures;
using Tekla.Structures.Geometry3d;
using Tekla.Structures.Model;
using Tekla.Structures.Model.UI;
using Tekla.Structures.Model.Operations;

#if !MACRO
namespace XviraTeklaMacro
{
    public class Program
    {
        public static void Main(string[] args)
        {
            XviraConnectionMacro.Execute();
        }
    }
}
#endif

namespace Tekla.Technology.Aki.Scripting
{
    public class Script
    {
        public static void Run(Tekla.Technology.Aki.Scripting.AkiScript run)
        {
            XviraConnectionMacro.Execute();
        }
    }
}

public static class XviraConnectionMacro
{
    public static void Execute()
    {
        Model model = new Model();
        if (!model.GetConnectionStatus())
        {
            Operation.ShowMessage("خطا: نرم‌افزار Tekla Structures در حال اجرا نیست یا مدلی باز نشده است!\\nTekla Structures model is not active.");
            return;
        }

        try
        {
            Picker picker = new Picker();

            // 1. Prompt user to pick column and beam parts interactively
            Operation.ShowMessage("Xvira PRO: لطفاً ابتدا ستون و سپس تیر را در مدل انتخاب فرمایید.\\nPlease pick Column, then Beam.");
            
            ModelObject columnObj = picker.PickObject(Picker.PickObjectEnum.PICK_ONE_PART, "۱. ستون را انتخاب فرمایید / 1. Pick Column Part:");
            ModelObject beamObj = picker.PickObject(Picker.PickObjectEnum.PICK_ONE_PART, "۲. تیر را انتخاب فرمایید / 2. Pick Beam Part:");

            Part column = columnObj as Part;
            Part beam = beamObj as Part;

            if (column == null || beam == null)
            {
                Operation.ShowMessage("خطا: قطعات انتخاب‌شده معتبر نیستند.\\nInvalid column or beam selection.");
                return;
            }

            // 2. Setup WorkPlane aligned with beam end closest to column
            WorkPlaneHandler workPlaneHandler = model.GetWorkPlaneHandler();
            TransformationPlane originalPlane = workPlaneHandler.GetCurrentTransformationPlane();

            ArrayList beamCenterLine = beam.GetCenterLine(false);
            if (beamCenterLine == null || beamCenterLine.Count < 2)
            {
                Operation.ShowMessage("خطا در محاسبه خط آکس تیر.\\nFailed to retrieve beam centerline.");
                return;
            }

            Point pt1 = beamCenterLine[0] as Point;
            Point pt2 = beamCenterLine[beamCenterLine.Count - 1] as Point;

            // Determine closest end of beam to column origin
            Point colOrigin = column.GetCoordinateSystem().Origin;
            double dist1 = Distance.PointToPoint(pt1, colOrigin);
            double dist2 = Distance.PointToPoint(pt2, colOrigin);

            Point connectionPoint = dist1 < dist2 ? pt1 : pt2;
            Vector beamVector = dist1 < dist2 
                ? new Vector(pt2.X - pt1.X, pt2.Y - pt1.Y, pt2.Z - pt1.Z)
                : new Vector(pt1.X - pt2.X, pt1.Y - pt2.Y, pt1.Z - pt2.Z);
            beamVector.Normalize();

            CoordinateSystem beamCS = beam.GetCoordinateSystem();
            Vector zAxis = beamCS.AxisZ;
            Vector yAxis = Vector.Cross(beamVector, zAxis);
            if (yAxis.GetLength() < 0.001) yAxis = beamCS.AxisY;
            yAxis.Normalize();

            // Establish Local WorkPlane at connection face
            TransformationPlane localPlane = new TransformationPlane(connectionPoint, yAxis, zAxis);
            workPlaneHandler.SetCurrentTransformationPlane(localPlane);

            // =========================================================================
            // 3. MODEL CONNECTION COMPONENTS ACCORDING TO XVIRA PRO SPECIFICATION
            // =========================================================================
${generateConnectionSpecificCode(inp, {
  isRBS,
  isWUFW,
  isBFP,
  isMomentEndPlate,
  isBasePlate,
  isGusset,
  isSplice,
  isDoubleAngle,
  isSinglePlate,
  isSeat,
  beamH,
  beamB,
  beamTf,
  beamTw,
  colH,
  colB,
  colTf,
  colTw,
  matName,
  boltDia,
  boltGrade,
  boltRows,
  boltCols,
  pitch,
  gauge,
  edgeDist,
  flangeWeldSize,
  webWeldSize,
  isCJP,
  epType,
  epThickness,
  epWidth,
  epExtension,
  epHeight,
  connName,
  rbsA,
  rbsB,
  rbsC,
  rbsR,
  hasContinuityPlates,
  hasWebDoubler,
  webDoublerThickness,
  continuityPlateThickness
})}

            // 4. Restore original coordinate system & commit changes to Tekla Database
            workPlaneHandler.SetCurrentTransformationPlane(originalPlane);
            model.CommitChanges();

            Operation.ShowMessage("اتصال ${connName} با موفقیت در محیط تکلا ترسیم شد!\\nConnection created successfully in Tekla Structures!");
        }
        catch (Exception ex)
        {
            Operation.ShowMessage("خطا در ایجاد اتصال تکلا:\\n" + ex.Message + "\\n" + ex.StackTrace);
        }
    }
}
`;
}

/**
 * Generates the specific Tekla C# code for the active connection type
 */
function generateConnectionSpecificCode(inp: any, p: any): string {
  if (p.isRBS) {
    return generateRBSMomentCode(inp, p);
  } else if (p.isWUFW) {
    return generateWUFWCode(inp, p);
  } else if (p.isBFP) {
    return generateBFPCode(inp, p);
  } else if (p.isMomentEndPlate) {
    return generateMomentEndPlateCode(inp, p);
  } else if (p.isBasePlate) {
    return generateBasePlateCode(inp, p);
  } else if (p.isGusset) {
    return generateGussetCode(inp, p);
  } else if (p.isSplice) {
    return generateSpliceCode(inp, p);
  } else if (p.isSinglePlate) {
    return generateSingleShearPlateCode(inp, p);
  } else {
    // Default: Double Angle or Seated Connection
    return generateDoubleAngleCode(inp, p);
  }
}

/**
 * Reduced Beam Section (RBS / Dog-Bone) Moment Connection (AISC 358-16 Chapter 5 & AISC 341-16)
 */
function generateRBSMomentCode(inp: any, p: any): string {
  const tabThk = Math.max(10, Math.round(p.beamTw * 1.25));
  const tabWidth = 110.0;
  const tabHeight = Math.max(120, Math.round(p.beamH - 2 * p.beamTf - 60));
  const tabBoltsRows = Math.max(2, Math.min(6, Math.floor((p.beamH - 2 * p.beamTf - 60) / 75)));
  const weldSizeCol = Math.max(6, Math.round(p.beamTw));
  const cpThk = p.continuityPlateThickness || Math.max(p.beamTf, 12);
  const cpW = p.colH - 2 * p.colTf - 6;
  const cpD = (p.colB - p.colTw) / 2.0 - 6;

  return `
            // =============================================================
            // AISC 358-16 CHAPTER 5: REDUCED BEAM SECTION (RBS) DOG-BONE
            // =============================================================

            // -------------------------------------------------------------
            // A. CJP GROOVE WELDS: BEAM FLANGES TO COLUMN FLANGE (AWS D1.8)
            // -------------------------------------------------------------
            Weld topFlangeWeld = new Weld();
            topFlangeWeld.MainObject = column;
            topFlangeWeld.SecondaryObject = beam;
            topFlangeWeld.ShopWeld = false; // Field CJP Weld
            topFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            topFlangeWeld.SizeAbove = ${p.beamTf.toFixed(1)};
            topFlangeWeld.Insert();

            Weld botFlangeWeld = new Weld();
            botFlangeWeld.MainObject = column;
            botFlangeWeld.SecondaryObject = beam;
            botFlangeWeld.ShopWeld = false;
            botFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            botFlangeWeld.SizeAbove = ${p.beamTf.toFixed(1)};
            botFlangeWeld.Insert();

            // Steel Backing Bars
            double backingThk = 10.0;
            double backingW = 30.0;
            Beam topBacking = new Beam();
            topBacking.Name = "BACKING_BAR";
            topBacking.Profile.ProfileString = $"PL{backingThk}*{backingW}";
            topBacking.Material.MaterialString = "${p.matName}";
            topBacking.Class = "99";
            topBacking.StartPoint = new Point(0, -${(p.beamB / 2).toFixed(1)}, ${(p.beamH / 2 - p.beamTf).toFixed(1)});
            topBacking.EndPoint = new Point(0, ${(p.beamB / 2).toFixed(1)}, ${(p.beamH / 2 - p.beamTf).toFixed(1)});
            topBacking.Position.Plane = Position.PlaneEnum.RIGHT;
            topBacking.Insert();

            Beam botBacking = new Beam();
            botBacking.Name = "BACKING_BAR";
            botBacking.Profile.ProfileString = $"PL{backingThk}*{backingW}";
            botBacking.Material.MaterialString = "${p.matName}";
            botBacking.Class = "99";
            botBacking.StartPoint = new Point(0, -${(p.beamB / 2).toFixed(1)}, ${(-p.beamH / 2 + p.beamTf).toFixed(1)});
            botBacking.EndPoint = new Point(0, ${(p.beamB / 2).toFixed(1)}, ${(-p.beamH / 2 + p.beamTf).toFixed(1)});
            botBacking.Position.Plane = Position.PlaneEnum.RIGHT;
            botBacking.Insert();

            // -------------------------------------------------------------
            // B. RBS DOG-BONE FLANGE CUTS: CIRCULAR ARC CUTS VIA BOOLEAN PART
            // Cutout Parameters: a = ${p.rbsA}mm, b = ${p.rbsB}mm, c = ${p.rbsC}mm, R = ${p.rbsR}mm
            // -------------------------------------------------------------
            double rbsA = ${p.rbsA.toFixed(1)};
            double rbsB = ${p.rbsB.toFixed(1)};
            double rbsC = ${p.rbsC.toFixed(1)};
            double beamB = ${p.beamB.toFixed(1)};
            double beamH = ${p.beamH.toFixed(1)};
            double beamTf = ${p.beamTf.toFixed(1)};

            // Helper to apply BooleanPart dogbone cut on beam flange
            Action<double, double> applyRBSCut = (double zLevel, double sideSign) =>
            {
                ContourPlate cutter = new ContourPlate();
                cutter.Name = "RBS_CUTTER";
                cutter.Profile.ProfileString = $"PL{beamTf + 30}*{rbsC + 80}";
                cutter.Material.MaterialString = "Antimaterial";
                cutter.Class = BooleanPart.BooleanOperativeClassName;
                cutter.Position.Depth = Position.DepthEnum.MIDDLE;

                double yOuter = sideSign * (beamB / 2.0 + 40.0);
                double yStart = sideSign * (beamB / 2.0);
                double yApex = sideSign * (beamB / 2.0 - rbsC);

                cutter.AddContourPoint(new ContourPoint(new Point(rbsA, yOuter, zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA, yStart, zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA + rbsB * 0.25, sideSign * (beamB / 2.0 - rbsC * 0.75), zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA + rbsB * 0.50, yApex, zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA + rbsB * 0.75, sideSign * (beamB / 2.0 - rbsC * 0.75), zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA + rbsB, yStart, zLevel), null));
                cutter.AddContourPoint(new ContourPoint(new Point(rbsA + rbsB, yOuter, zLevel), null));

                if (cutter.Insert())
                {
                    BooleanPart booleanCut = new BooleanPart();
                    booleanCut.Father = beam;
                    booleanCut.SetOperativePart(cutter);
                    booleanCut.Type = BooleanPart.BooleanTypeEnum.BOOLEAN_CUT;
                    booleanCut.Insert();
                    cutter.Delete();
                }
            };

            // Apply Cuts to Top Flange (Left & Right)
            applyRBSCut(beamH / 2.0, 1.0);
            applyRBSCut(beamH / 2.0, -1.0);

            // Apply Cuts to Bottom Flange (Left & Right)
            applyRBSCut(-beamH / 2.0, 1.0);
            applyRBSCut(-beamH / 2.0, -1.0);

            // -------------------------------------------------------------
            // C. BEAM WEB SHEAR TAB PLATE & BOLT ARRAY (AISC 358-16 SEC 5.6)
            // -------------------------------------------------------------
            double tabThk = ${tabThk.toFixed(1)};
            double tabWidth = ${tabWidth.toFixed(1)};
            double tabHeight = ${tabHeight.toFixed(1)};
            double tabZMin = -tabHeight / 2.0;
            double tabZMax = tabHeight / 2.0;

            ContourPlate shearTab = new ContourPlate();
            shearTab.Name = "WEB_SHEAR_TAB";
            shearTab.Profile.ProfileString = $"PL{tabThk}*{tabHeight}";
            shearTab.Material.MaterialString = "${p.matName}";
            shearTab.Class = "3"; // Green in Tekla
            shearTab.Position.Depth = Position.DepthEnum.FRONT;

            shearTab.AddContourPoint(new ContourPoint(new Point(10.0, ${p.beamTw.toFixed(1)} / 2.0, tabZMin), null));
            shearTab.AddContourPoint(new ContourPoint(new Point(10.0 + tabWidth, ${p.beamTw.toFixed(1)} / 2.0, tabZMin), null));
            shearTab.AddContourPoint(new ContourPoint(new Point(10.0 + tabWidth, ${p.beamTw.toFixed(1)} / 2.0, tabZMax), null));
            shearTab.AddContourPoint(new ContourPoint(new Point(10.0, ${p.beamTw.toFixed(1)} / 2.0, tabZMax), null));
            shearTab.Insert();

            // Field High-Strength Bolt Array
            BoltArray tabBolts = new BoltArray();
            tabBolts.PartToBeBolted = shearTab;
            tabBolts.PartToBoltTo = beam;

            int boltRows = ${tabBoltsRows};
            double boltPitch = (tabHeight - 60.0) / Math.Max(1, boltRows - 1);
            double firstBoltZ = tabZMax - 30.0;

            tabBolts.FirstPosition = new Point(55.0, ${p.beamTw.toFixed(1)} / 2.0, firstBoltZ);
            tabBolts.SecondPosition = new Point(55.0, ${p.beamTw.toFixed(1)} / 2.0, firstBoltZ - 100.0);
            tabBolts.BoltSize = ${p.boltDia.toFixed(1)};
            tabBolts.BoltStandard = "${p.boltGrade}";
            tabBolts.CutLength = 100.0;
            tabBolts.Bolt = true;
            tabBolts.Washer1 = true;
            tabBolts.Nut1 = true;

            for (int r = 1; r < boltRows; r++)
            {
                tabBolts.AddBoltDistX(boltPitch);
            }
            tabBolts.Insert();

            // Fillet Weld of Shear Tab to Column Flange
            Weld tabColWeld = new Weld();
            tabColWeld.MainObject = column;
            tabColWeld.SecondaryObject = shearTab;
            tabColWeld.ShopWeld = false;
            tabColWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            tabColWeld.SizeAbove = ${weldSizeCol.toFixed(1)};
            tabColWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            tabColWeld.SizeBelow = ${weldSizeCol.toFixed(1)};
            tabColWeld.Insert();

            ${p.hasContinuityPlates ? `
            // -------------------------------------------------------------
            // D. COLUMN CONTINUITY PLATES (AISC 360-16 J10.1 - J10.3)
            // -------------------------------------------------------------
            double cpThk = ${cpThk.toFixed(1)};
            double cpW = ${cpW.toFixed(1)};
            double cpD = ${cpD.toFixed(1)};

            Action<double, double> createContinuityPlate = (double zPos, double sideSign) =>
            {
                ContourPlate cp = new ContourPlate();
                cp.Name = "CONTINUITY_PLATE";
                cp.Profile.ProfileString = $"PL{cpThk}*{cpW}";
                cp.Material.MaterialString = "${p.matName}";
                cp.Class = "7"; // Magenta
                cp.Position.Depth = Position.DepthEnum.MIDDLE;

                double yInner = sideSign * (${p.colTw.toFixed(1)} / 2.0 + 2.0);
                double yOuter = sideSign * (${p.colTw.toFixed(1)} / 2.0 + cpD);

                cp.AddContourPoint(new ContourPoint(new Point(-${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yInner, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yInner, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yOuter, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(-${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yOuter, zPos), null));
                
                if (cp.Insert())
                {
                    Weld cpWeld = new Weld();
                    cpWeld.MainObject = column;
                    cpWeld.SecondaryObject = cp;
                    cpWeld.ShopWeld = true;
                    cpWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
                    cpWeld.SizeAbove = Math.Max(6.0, cpThk * 0.7);
                    cpWeld.AroundWeld = true;
                    cpWeld.Insert();
                }
            };

            // Top Continuity Plates (aligned with beam top flange)
            createContinuityPlate(beamH / 2.0, 1.0);
            createContinuityPlate(beamH / 2.0, -1.0);

            // Bottom Continuity Plates (aligned with beam bottom flange)
            createContinuityPlate(-beamH / 2.0, 1.0);
            createContinuityPlate(-beamH / 2.0, -1.0);
            ` : '// Continuity plates not required per calculations'}

            ${p.hasWebDoubler ? `
            // -------------------------------------------------------------
            // E. COLUMN PANEL ZONE WEB DOUBLER PLATE (AISC 360-16 J10.6)
            // -------------------------------------------------------------
            double dpThk = ${p.webDoublerThickness.toFixed(1)};
            double dpHeight = beamH - 20.0;
            double dpWidth = ${(p.colH - 2 * p.colTf - 10).toFixed(1)};

            ContourPlate doubler = new ContourPlate();
            doubler.Name = "WEB_DOUBLER";
            doubler.Profile.ProfileString = $"PL{dpThk}*{dpWidth}";
            doubler.Material.MaterialString = "${p.matName}";
            doubler.Class = "6"; // Orange
            doubler.Position.Depth = Position.DepthEnum.FRONT;

            double xMin = -dpWidth / 2.0;
            double xMax = dpWidth / 2.0;
            double zMin = -dpHeight / 2.0;
            double zMax = dpHeight / 2.0;
            double yPos = ${p.colTw.toFixed(1)} / 2.0;

            doubler.AddContourPoint(new ContourPoint(new Point(xMin, yPos, zMin), null));
            doubler.AddContourPoint(new ContourPoint(new Point(xMax, yPos, zMin), null));
            doubler.AddContourPoint(new ContourPoint(new Point(xMax, yPos, zMax), null));
            doubler.AddContourPoint(new ContourPoint(new Point(xMin, yPos, zMax), null));

            if (doubler.Insert())
            {
                Weld dWeld = new Weld();
                dWeld.MainObject = column;
                dWeld.SecondaryObject = doubler;
                dWeld.ShopWeld = true;
                dWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
                dWeld.SizeAbove = dpThk;
                dWeld.AroundWeld = true;
                dWeld.Insert();
            }
            ` : '// No column panel zone doubler plate required per calculations'}
  `;
}

/**
 * Welded Unreinforced Flange - Welded Web (WUF-W) Connection (AISC 358-16 Chapter 8)
 */
function generateWUFWCode(inp: any, p: any): string {
  const weldSizeFlange = p.beamTf;
  const weldSizeWeb = Math.max(6, Math.round(p.beamTw));
  const cpThk = p.continuityPlateThickness || Math.max(p.beamTf, 12);
  const cpW = p.colH - 2 * p.colTf - 6;
  const cpD = (p.colB - p.colTw) / 2.0 - 6;

  return `
            // =============================================================
            // AISC 358-16 CHAPTER 8: WUF-W ALL-WELDED MOMENT CONNECTION
            // =============================================================

            // 1. Top Flange CJP Groove Weld to Column Face
            Weld topCjp = new Weld();
            topCjp.MainObject = column;
            topCjp.SecondaryObject = beam;
            topCjp.ShopWeld = false;
            topCjp.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            topCjp.SizeAbove = ${weldSizeFlange.toFixed(1)};
            topCjp.Insert();

            // 2. Bottom Flange CJP Groove Weld to Column Face
            Weld botCjp = new Weld();
            botCjp.MainObject = column;
            botCjp.SecondaryObject = beam;
            botCjp.ShopWeld = false;
            botCjp.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            botCjp.SizeAbove = ${weldSizeFlange.toFixed(1)};
            botCjp.Insert();

            // 3. Beam Web Full-Penetration / Heavy Fillet Weld
            Weld webWeld = new Weld();
            webWeld.MainObject = column;
            webWeld.SecondaryObject = beam;
            webWeld.ShopWeld = false;
            webWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            webWeld.SizeAbove = ${weldSizeWeb.toFixed(1)};
            webWeld.Insert();

            ${p.hasContinuityPlates ? `
            // 4. Column Continuity Plates
            double cpThk = ${cpThk.toFixed(1)};
            double cpW = ${cpW.toFixed(1)};
            double cpD = ${cpD.toFixed(1)};
            Action<double, double> createContinuityPlate = (double zPos, double sideSign) =>
            {
                ContourPlate cp = new ContourPlate();
                cp.Name = "CONTINUITY_PLATE";
                cp.Profile.ProfileString = $"PL{cpThk}*{cpW}";
                cp.Material.MaterialString = "${p.matName}";
                cp.Class = "7";
                cp.Position.Depth = Position.DepthEnum.MIDDLE;

                double yInner = sideSign * (${p.colTw.toFixed(1)} / 2.0 + 2.0);
                double yOuter = sideSign * (${p.colTw.toFixed(1)} / 2.0 + cpD);

                cp.AddContourPoint(new ContourPoint(new Point(-${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yInner, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yInner, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yOuter, zPos), null));
                cp.AddContourPoint(new ContourPoint(new Point(-${(p.colH / 2 - p.colTf - 3).toFixed(1)}, yOuter, zPos), null));
                cp.Insert();
            };
            createContinuityPlate(${p.beamH.toFixed(1)} / 2.0, 1.0);
            createContinuityPlate(${p.beamH.toFixed(1)} / 2.0, -1.0);
            createContinuityPlate(-${p.beamH.toFixed(1)} / 2.0, 1.0);
            createContinuityPlate(-${p.beamH.toFixed(1)} / 2.0, -1.0);
            ` : '// Continuity plates not required'}
  `;
}

/**
 * Bolted Flange Plate (BFP) Moment Connection (AISC 358-16 Chapter 7)
 */
function generateBFPCode(inp: any, p: any): string {
  const tfp = Math.max(12, Math.round(p.beamTf * 1.2));
  const bfp = p.beamB;
  const lfp = Math.max(350, Math.round(p.beamH * 0.9));
  const tabThk = Math.max(10, Math.round(p.beamTw * 1.25));
  const tabHeight = Math.max(120, Math.round(p.beamH - 2 * p.beamTf - 60));

  return `
            // =============================================================
            // AISC 358-16 CHAPTER 7: BOLTED FLANGE PLATE (BFP) CONNECTION
            // =============================================================
            double tfp = ${tfp.toFixed(1)};
            double bfp = ${bfp.toFixed(1)};
            double lfp = ${lfp.toFixed(1)};
            double beamH = ${p.beamH.toFixed(1)};

            // 1. Top Flange Splice Plate
            ContourPlate topPl = new ContourPlate();
            topPl.Name = "TOP_FLANGE_PLATE";
            topPl.Profile.ProfileString = $"PL{tfp}*{bfp}";
            topPl.Material.MaterialString = "${p.matName}";
            topPl.Class = "4";
            topPl.Position.Depth = Position.DepthEnum.FRONT;
            topPl.AddContourPoint(new ContourPoint(new Point(0, -bfp / 2.0, beamH / 2.0 + tfp), null));
            topPl.AddContourPoint(new ContourPoint(new Point(lfp, -bfp / 2.0, beamH / 2.0 + tfp), null));
            topPl.AddContourPoint(new ContourPoint(new Point(lfp, bfp / 2.0, beamH / 2.0 + tfp), null));
            topPl.AddContourPoint(new ContourPoint(new Point(0, bfp / 2.0, beamH / 2.0 + tfp), null));
            topPl.Insert();

            // 2. Bottom Flange Splice Plate
            ContourPlate botPl = new ContourPlate();
            botPl.Name = "BOT_FLANGE_PLATE";
            botPl.Profile.ProfileString = $"PL{tfp}*{bfp}";
            botPl.Material.MaterialString = "${p.matName}";
            botPl.Class = "4";
            botPl.Position.Depth = Position.DepthEnum.BACK;
            botPl.AddContourPoint(new ContourPoint(new Point(0, -bfp / 2.0, -beamH / 2.0 - tfp), null));
            botPl.AddContourPoint(new ContourPoint(new Point(lfp, -bfp / 2.0, -beamH / 2.0 - tfp), null));
            botPl.AddContourPoint(new ContourPoint(new Point(lfp, bfp / 2.0, -beamH / 2.0 - tfp), null));
            botPl.AddContourPoint(new ContourPoint(new Point(0, bfp / 2.0, -beamH / 2.0 - tfp), null));
            botPl.Insert();

            // 3. Welds connecting Flange Plates to Column Face
            Weld topPlWeld = new Weld();
            topPlWeld.MainObject = column;
            topPlWeld.SecondaryObject = topPl;
            topPlWeld.ShopWeld = false;
            topPlWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            topPlWeld.SizeAbove = tfp;
            topPlWeld.Insert();

            Weld botPlWeld = new Weld();
            botPlWeld.MainObject = column;
            botPlWeld.SecondaryObject = botPl;
            botPlWeld.ShopWeld = false;
            botPlWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
            botPlWeld.SizeAbove = tfp;
            botPlWeld.Insert();

            // 4. Bolt Arrays through Flange Plates and Beam Flanges
            BoltArray topFlangeBolts = new BoltArray();
            topFlangeBolts.PartToBeBolted = topPl;
            topFlangeBolts.PartToBoltTo = beam;
            topFlangeBolts.FirstPosition = new Point(90.0, -${(p.gauge / 2).toFixed(1)}, beamH / 2.0);
            topFlangeBolts.SecondPosition = new Point(lfp - 40.0, -${(p.gauge / 2).toFixed(1)}, beamH / 2.0);
            topFlangeBolts.BoltSize = ${p.boltDia.toFixed(1)};
            topFlangeBolts.BoltStandard = "${p.boltGrade}";
            topFlangeBolts.CutLength = 120.0;
            topFlangeBolts.AddBoltDistY(${p.gauge.toFixed(1)});
            topFlangeBolts.Insert();
  `;
}

/**
 * Bolted Moment End-Plate (AISC 358 - 4E, 4ES, 8ES, Flush)
 */
function generateMomentEndPlateCode(inp: any, p: any): string {
  const isStiffened = p.epType === '4ES' || p.epType === '8ES';
  const stiffenerThickness = Math.max(10, Math.round(p.beamTw * 1.5));
  const stiffenerHeight = p.epExtension > 0 ? p.epExtension : 60;
  const stiffenerLength = Math.min(150, Math.round(p.beamH * 0.4));

  return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: BOLTED MOMENT END-PLATE (PL${p.epThickness}x${p.epWidth}x${p.epHeight})
            // -------------------------------------------------------------
            double tp = ${p.epThickness.toFixed(1)};
            double bp = ${p.epWidth.toFixed(1)};
            double hp = ${p.epHeight.toFixed(1)};
            double pExt = ${p.epExtension.toFixed(1)};
            double beamH = ${p.beamH.toFixed(1)};

            double yMin = -bp / 2.0;
            double yMax = bp / 2.0;
            double zBottom = -(beamH / 2.0 + pExt);
            double zTop = beamH / 2.0 + pExt;

            ContourPlate endPlate = new ContourPlate();
            endPlate.Name = "MOMENT_END_PLATE";
            endPlate.Profile.ProfileString = $"PL{tp}*{bp}";
            endPlate.Material.MaterialString = "${p.matName}";
            endPlate.Class = "4"; // Cyan color in Tekla
            endPlate.Position.Depth = Position.DepthEnum.MIDDLE;

            // 4 Corner Contour Points
            endPlate.AddContourPoint(new ContourPoint(new Point(0, yMin, zBottom), null));
            endPlate.AddContourPoint(new ContourPoint(new Point(0, yMax, zBottom), null));
            endPlate.AddContourPoint(new ContourPoint(new Point(0, yMax, zTop), null));
            endPlate.AddContourPoint(new ContourPoint(new Point(0, yMin, zTop), null));

            if (!endPlate.Insert())
            {
                Operation.ShowMessage("هشدار: عدم ثبت ورق سرتیر در مدل تکلا.");
            }

            ${isStiffened ? `
            // -------------------------------------------------------------
            // B. FLANGE STIFFENERS (لچکی‌های تقویت بال AISC 358 4ES/8ES)
            // -------------------------------------------------------------
            double ts = ${stiffenerThickness.toFixed(1)};
            double sLen = ${stiffenerLength.toFixed(1)};
            double sH = ${stiffenerHeight.toFixed(1)};

            // Top Flange Stiffener
            ContourPlate topStiffener = new ContourPlate();
            topStiffener.Name = "FLANGE_STIFFENER";
            topStiffener.Profile.ProfileString = $"PL{ts}*{sH}";
            topStiffener.Material.MaterialString = "${p.matName}";
            topStiffener.Class = "6"; // Orange / Magenta
            topStiffener.Position.Depth = Position.DepthEnum.MIDDLE;

            double tfTop = beamH / 2.0;
            topStiffener.AddContourPoint(new ContourPoint(new Point(0, 0, tfTop), null));
            topStiffener.AddContourPoint(new ContourPoint(new Point(0, 0, tfTop + sH), null));
            topStiffener.AddContourPoint(new ContourPoint(new Point(sLen, 0, tfTop), null));
            topStiffener.Insert();

            // Bottom Flange Stiffener
            ContourPlate botStiffener = new ContourPlate();
            botStiffener.Name = "FLANGE_STIFFENER";
            botStiffener.Profile.ProfileString = $"PL{ts}*{sH}";
            botStiffener.Material.MaterialString = "${p.matName}";
            botStiffener.Class = "6";
            botStiffener.Position.Depth = Position.DepthEnum.MIDDLE;

            double tfBot = -beamH / 2.0;
            botStiffener.AddContourPoint(new ContourPoint(new Point(0, 0, tfBot), null));
            botStiffener.AddContourPoint(new ContourPoint(new Point(0, 0, tfBot - sH), null));
            botStiffener.AddContourPoint(new ContourPoint(new Point(sLen, 0, tfBot), null));
            botStiffener.Insert();
            ` : '// No extended stiffeners required for unstiffened end-plate'}

            // -------------------------------------------------------------
            // C. BOLT ARRAY: FIELD HIGH-STRENGTH BOLTS TO COLUMN FLANGE
            // -------------------------------------------------------------
            double boltDia = ${p.boltDia.toFixed(1)};
            double gauge = ${p.gauge.toFixed(1)};
            double pitch = ${p.pitch.toFixed(1)};
            int boltRows = ${p.boltRows};

            BoltArray endPlateBolts = new BoltArray();
            endPlateBolts.PartToBeBolted = endPlate;
            endPlateBolts.PartToBoltTo = column;

            // Start bolt group at top outer tension position
            double firstBoltZ = (beamH / 2.0) + (${p.epType === 'flush' ? '-35.0' : '45.0'});
            endPlateBolts.FirstPosition = new Point(0, -gauge / 2.0, firstBoltZ);
            endPlateBolts.SecondPosition = new Point(0, -gauge / 2.0, firstBoltZ - 100.0);

            endPlateBolts.BoltSize = boltDia;
            endPlateBolts.BoltStandard = "${p.boltGrade}";
            endPlateBolts.CutLength = 120.0;
            endPlateBolts.Bolt = true;
            endPlateBolts.Washer1 = true;
            endPlateBolts.Washer2 = false;
            endPlateBolts.Nut1 = true;
            endPlateBolts.Nut2 = true;

            // Setup bolt spacings (Add distances for X pitch and Y gauge)
            for (int r = 1; r < boltRows; r++)
            {
                endPlateBolts.AddBoltDistX(pitch);
            }
            endPlateBolts.AddBoltDistY(gauge);

            if (!endPlateBolts.Insert())
            {
                Operation.ShowMessage("هشدار: عدم ثبت آرایه پیچ‌ها در مدل تکلا.");
            }

            // -------------------------------------------------------------
            // D. SHOP WELDS: BEAM TO END-PLATE FABRICATION WELDS
            // -------------------------------------------------------------
            double wf = ${p.flangeWeldSize.toFixed(1)};
            double ww = ${p.webWeldSize.toFixed(1)};
            bool isCjp = ${p.isCJP ? 'true' : 'false'};

            // 1. Top Flange Weld
            Weld topFlangeWeld = new Weld();
            topFlangeWeld.MainObject = endPlate;
            topFlangeWeld.SecondaryObject = beam;
            topFlangeWeld.ShopWeld = true;
            if (isCjp)
            {
                topFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
                topFlangeWeld.SizeAbove = ${p.beamTf.toFixed(1)};
            }
            else
            {
                topFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
                topFlangeWeld.SizeAbove = wf;
                topFlangeWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
                topFlangeWeld.SizeBelow = wf;
            }
            topFlangeWeld.Insert();

            // 2. Bottom Flange Weld
            Weld botFlangeWeld = new Weld();
            botFlangeWeld.MainObject = endPlate;
            botFlangeWeld.SecondaryObject = beam;
            botFlangeWeld.ShopWeld = true;
            if (isCjp)
            {
                botFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_BEVEL_GROOVE_SINGLE_V;
                botFlangeWeld.SizeAbove = ${p.beamTf.toFixed(1)};
            }
            else
            {
                botFlangeWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
                botFlangeWeld.SizeAbove = wf;
                botFlangeWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
                botFlangeWeld.SizeBelow = wf;
            }
            botFlangeWeld.Insert();

            // 3. Web Double Fillet Weld
            Weld webFilletWeld = new Weld();
            webFilletWeld.MainObject = endPlate;
            webFilletWeld.SecondaryObject = beam;
            webFilletWeld.ShopWeld = true;
            webFilletWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            webFilletWeld.SizeAbove = ww;
            webFilletWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            webFilletWeld.SizeBelow = ww;
            webFilletWeld.Insert();
  `;
}

/**
 * Double Shear Angle Connection (AISC Manual Part 10)
 */
function generateDoubleAngleCode(inp: any, p: any): string {
  const angleProfile = inp.angleProfile || 'L100*100*10';
  const leg1 = 100;
  const leg2 = 100;
  const thick = 10;
  const angleLen = Math.max(120, (p.boltRows - 1) * p.pitch + 2 * p.edgeDist);

  return `
            // -------------------------------------------------------------
            // A. DOUBLE SHEAR ANGLES: 2x ${angleProfile} (L = ${angleLen}mm)
            // -------------------------------------------------------------
            double angleLength = ${angleLen.toFixed(1)};
            double beamTw = ${p.beamTw.toFixed(1)};

            // Angle 1: Left Side of Web
            Beam angle1 = new Beam();
            angle1.Name = "SHEAR_ANGLE";
            angle1.Profile.ProfileString = "${angleProfile}";
            angle1.Material.MaterialString = "${p.matName}";
            angle1.Class = "3"; // Green in Tekla
            angle1.StartPoint = new Point(0, -beamTw / 2.0, -angleLength / 2.0);
            angle1.EndPoint = new Point(0, -beamTw / 2.0, angleLength / 2.0);
            angle1.Position.Plane = Position.PlaneEnum.RIGHT;
            angle1.Position.Rotation = Position.RotationEnum.FRONT;
            angle1.Insert();

            // Angle 2: Right Side of Web
            Beam angle2 = new Beam();
            angle2.Name = "SHEAR_ANGLE";
            angle2.Profile.ProfileString = "${angleProfile}";
            angle2.Material.MaterialString = "${p.matName}";
            angle2.Class = "3";
            angle2.StartPoint = new Point(0, beamTw / 2.0, -angleLength / 2.0);
            angle2.EndPoint = new Point(0, beamTw / 2.0, angleLength / 2.0);
            angle2.Position.Plane = Position.PlaneEnum.LEFT;
            angle2.Position.Rotation = Position.RotationEnum.FRONT;
            angle2.Insert();

            // -------------------------------------------------------------
            // B. BOLTS: WEB BOLTS (DOUBLE SHEAR) & COLUMN FLANGE BOLTS
            // -------------------------------------------------------------
            double boltDia = ${p.boltDia.toFixed(1)};
            double pitch = ${p.pitch.toFixed(1)};
            int rows = ${p.boltRows};

            // 1. Web Fasteners (Connecting Angles to Beam Web)
            BoltArray webBolts = new BoltArray();
            webBolts.PartToBeBolted = beam;
            webBolts.PartToBoltTo = angle1;
            webBolts.AddOtherPartToBolt(angle2);

            webBolts.FirstPosition = new Point(50, 0, (rows - 1) * pitch / 2.0);
            webBolts.SecondPosition = new Point(50, 0, -(rows - 1) * pitch / 2.0);
            webBolts.BoltSize = boltDia;
            webBolts.BoltStandard = "${p.boltGrade}";
            webBolts.CutLength = 100.0;
            webBolts.Bolt = true;
            webBolts.Washer1 = true;
            webBolts.Nut1 = true;

            for (int r = 1; r < rows; r++)
            {
                webBolts.AddBoltDistX(pitch);
            }
            webBolts.Insert();

            // 2. Support Bolts (Connecting Angles to Column Flange)
            BoltArray colBolts = new BoltArray();
            colBolts.PartToBeBolted = angle1;
            colBolts.PartToBoltTo = column;
            colBolts.AddOtherPartToBolt(angle2);

            double gauge = ${p.gauge.toFixed(1)};
            colBolts.FirstPosition = new Point(0, -gauge / 2.0, (rows - 1) * pitch / 2.0);
            colBolts.SecondPosition = new Point(0, -gauge / 2.0, -(rows - 1) * pitch / 2.0);
            colBolts.BoltSize = boltDia;
            colBolts.BoltStandard = "${p.boltGrade}";
            colBolts.CutLength = 120.0;
            colBolts.Bolt = true;
            colBolts.Washer1 = true;
            colBolts.Nut1 = true;

            for (int r = 1; r < rows; r++)
            {
                colBolts.AddBoltDistX(pitch);
            }
            colBolts.AddBoltDistY(gauge);
            colBolts.Insert();
  `;
}

/**
 * Single Shear Plate (Fin Plate / Shear Tab)
 */
function generateSingleShearPlateCode(inp: any, p: any): string {
  const plateThick = Number(inp.plateThickness || 10);
  const plateLen = Math.max(120, (p.boltRows - 1) * p.pitch + 2 * p.edgeDist);
  const plateWidth = 100;

  return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: SINGLE SHEAR TAB (PL${plateThick}x${plateWidth}x${plateLen})
            // -------------------------------------------------------------
            double tp = ${plateThick.toFixed(1)};
            double bPlate = ${plateWidth.toFixed(1)};
            double hPlate = ${plateLen.toFixed(1)};

            ContourPlate shearPlate = new ContourPlate();
            shearPlate.Name = "SHEAR_TAB";
            shearPlate.Profile.ProfileString = $"PL{tp}*{bPlate}";
            shearPlate.Material.MaterialString = "${p.matName}";
            shearPlate.Class = "4";
            shearPlate.Position.Depth = Position.DepthEnum.MIDDLE;

            shearPlate.AddContourPoint(new ContourPoint(new Point(0, 0, -hPlate / 2.0), null));
            shearPlate.AddContourPoint(new ContourPoint(new Point(bPlate, 0, -hPlate / 2.0), null));
            shearPlate.AddContourPoint(new ContourPoint(new Point(bPlate, 0, hPlate / 2.0), null));
            shearPlate.AddContourPoint(new ContourPoint(new Point(0, 0, hPlate / 2.0), null));
            shearPlate.Insert();

            // -------------------------------------------------------------
            // B. WELD: SHOP FILLET WELD PLATE TO COLUMN
            // -------------------------------------------------------------
            Weld plateColWeld = new Weld();
            plateColWeld.MainObject = shearPlate;
            plateColWeld.SecondaryObject = column;
            plateColWeld.ShopWeld = true;
            plateColWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            plateColWeld.SizeAbove = ${p.webWeldSize.toFixed(1)};
            plateColWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            plateColWeld.SizeBelow = ${p.webWeldSize.toFixed(1)};
            plateColWeld.Insert();

            // -------------------------------------------------------------
            // C. BOLT ARRAY: FIELD BOLTS THROUGH BEAM WEB
            // -------------------------------------------------------------
            double boltDia = ${p.boltDia.toFixed(1)};
            double pitch = ${p.pitch.toFixed(1)};
            int rows = ${p.boltRows};

            BoltArray tabBolts = new BoltArray();
            tabBolts.PartToBeBolted = shearPlate;
            tabBolts.PartToBoltTo = beam;

            tabBolts.FirstPosition = new Point(50, 0, (rows - 1) * pitch / 2.0);
            tabBolts.SecondPosition = new Point(50, 0, -(rows - 1) * pitch / 2.0);
            tabBolts.BoltSize = boltDia;
            tabBolts.BoltStandard = "${p.boltGrade}";
            tabBolts.CutLength = 100.0;
            tabBolts.Bolt = true;
            tabBolts.Washer1 = true;
            tabBolts.Nut1 = true;

            for (int r = 1; r < rows; r++)
            {
                tabBolts.AddBoltDistX(pitch);
            }
            tabBolts.Insert();
  `;
}

/**
 * Base Plate and Anchor Rods
 */
function generateBasePlateCode(inp: any, p: any): string {
  const B = Number(inp.basePlateB || 500);
  const N = Number(inp.basePlateN || 500);
  const tp = Number(inp.basePlateTp || 30);
  const anchorDia = Number(inp.anchorBoltDiameter || 24);
  const count = Number(inp.anchorBoltCount || 4);
  const sx = Number(inp.anchorSpacingX || (B - 120));
  const sy = Number(inp.anchorSpacingY || (N - 120));

  return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: COLUMN BASE PLATE (PL${tp}x${B}x${N})
            // -------------------------------------------------------------
            double B = ${B.toFixed(1)};
            double N = ${N.toFixed(1)};
            double tp = ${tp.toFixed(1)};

            ContourPlate basePlate = new ContourPlate();
            basePlate.Name = "BASE_PLATE";
            basePlate.Profile.ProfileString = $"PL{tp}*{B}";
            basePlate.Material.MaterialString = "${p.matName}";
            basePlate.Class = "4"; // Cyan
            basePlate.Position.Depth = Position.DepthEnum.FRONT;

            basePlate.AddContourPoint(new ContourPoint(new Point(-B / 2.0, -N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(B / 2.0, -N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(B / 2.0, N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(-B / 2.0, N / 2.0, 0), null));
            basePlate.Insert();

            // -------------------------------------------------------------
            // B. ANCHOR BOLTS ARRAY
            // -------------------------------------------------------------
            double anchorDia = ${anchorDia.toFixed(1)};
            double sx = ${sx.toFixed(1)};
            double sy = ${sy.toFixed(1)};

            BoltArray anchorBolts = new BoltArray();
            anchorBolts.PartToBeBolted = basePlate;
            anchorBolts.PartToBoltTo = column;

            anchorBolts.FirstPosition = new Point(-sx / 2.0, -sy / 2.0, 0);
            anchorBolts.SecondPosition = new Point(-sx / 2.0, sy / 2.0, 0);
            anchorBolts.BoltSize = anchorDia;
            anchorBolts.BoltStandard = "A36";
            anchorBolts.CutLength = 500.0; // Anchor embedment
            anchorBolts.Bolt = true;
            anchorBolts.Washer1 = true;
            anchorBolts.Nut1 = true;
            anchorBolts.Nut2 = true;

            anchorBolts.AddBoltDistX(sy);
            anchorBolts.AddBoltDistY(sx);
            anchorBolts.Insert();

            // -------------------------------------------------------------
            // C. WELD: COLUMN BASE PERIMETER FILLET WELD
            // -------------------------------------------------------------
            Weld colBaseWeld = new Weld();
            colBaseWeld.MainObject = basePlate;
            colBaseWeld.SecondaryObject = column;
            colBaseWeld.ShopWeld = true;
            colBaseWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            colBaseWeld.SizeAbove = ${Number(inp.basePlateWeldSize || 10).toFixed(1)};
            colBaseWeld.AroundWeld = true; // All-around weld
            colBaseWeld.Insert();
  `;
}

/**
 * Bracing Gusset Plate
 */
function generateGussetCode(inp: any, p: any): string {
  const jointLoc = inp.bracingJointLocation || (inp.bracingArrangement === 'chevron' ? 'beam_midspan_chevron' : 'beam_column_corner');
  const tg = Number(inp.gussetThickness || 15);
  const Lb = Number(inp.gussetBeamLength || 450);
  const Lc = Number(inp.gussetColumnLength || 500);
  const braceProfile = inp.braceProfileName || '2UNP 160';
  const thetaDeg = Number(inp.braceAngle || 45);

  if (jointLoc === 'beam_midspan_chevron') {
    const theta1 = Number(inp.braceAngleLeft || thetaDeg);
    const theta2 = Number(inp.braceAngleRight || thetaDeg);
    const chevType = inp.chevronType || 'inverted_v';
    const sign = chevType === 'inverted_v' ? -1 : 1;

    return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: CHEVRON TRAPEZOIDAL GUSSET PLATE (AISC DG-29 CH. 4)
            // -------------------------------------------------------------
            double tg = ${tg.toFixed(1)};
            double Lb = ${Lb.toFixed(1)};
            double gussetHeight = 450.0;
            double topWidth = Lb * 0.45;

            ContourPlate chevGusset = new ContourPlate();
            chevGusset.Name = "CHEVRON_GUSSET";
            chevGusset.Profile.ProfileString = $"PL{tg}*{Math.Max(Lb, gussetHeight)}";
            chevGusset.Material.MaterialString = "${p.matName}";
            chevGusset.Class = "5"; // Yellow
            chevGusset.Position.Depth = Position.DepthEnum.MIDDLE;

            // Symmetrical trapezoidal contour at beam centerline
            chevGusset.AddContourPoint(new ContourPoint(new Point(-Lb / 2.0, 0, 0), null));
            chevGusset.AddContourPoint(new ContourPoint(new Point(Lb / 2.0, 0, 0), null));
            chevGusset.AddContourPoint(new ContourPoint(new Point(topWidth / 2.0, 0, ${sign} * gussetHeight), null));
            chevGusset.AddContourPoint(new ContourPoint(new Point(-topWidth / 2.0, 0, ${sign} * gussetHeight), null));
            chevGusset.Insert();

            // Continuous Shop Fillet Weld to Beam Bottom Flange
            Weld chevBeamWeld = new Weld();
            chevBeamWeld.MainObject = chevGusset;
            chevBeamWeld.SecondaryObject = beam;
            chevBeamWeld.ShopWeld = true;
            chevBeamWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            chevBeamWeld.SizeAbove = ${Number(inp.gussetBeamWeldSize || 8).toFixed(1)};
            chevBeamWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            chevBeamWeld.SizeBelow = ${Number(inp.gussetBeamWeldSize || 8).toFixed(1)};
            chevBeamWeld.Insert();

            // -------------------------------------------------------------
            // B. DUAL BRACE MEMBERS: LEFT BRACE (θ1=${theta1}°) & RIGHT BRACE (θ2=${theta2}°)
            // -------------------------------------------------------------
            double r1 = ${theta1} * Math.PI / 180.0;
            double r2 = ${theta2} * Math.PI / 180.0;
            double braceLen = 1200.0;

            // 1. Left Diagonal Brace
            Beam leftBrace = new Beam();
            leftBrace.Name = "CHEV_BRACE_LEFT";
            leftBrace.Profile.ProfileString = "${braceProfile}";
            leftBrace.Material.MaterialString = "${p.matName}";
            leftBrace.Class = "6"; // Orange
            leftBrace.StartPoint = new Point(-100.0, 0, ${sign} * (gussetHeight * 0.4));
            leftBrace.EndPoint = new Point(-100.0 - braceLen * Math.Cos(r1), 0, ${sign} * (gussetHeight * 0.4 + braceLen * Math.Sin(r1)));
            leftBrace.Insert();

            // 2. Right Diagonal Brace
            Beam rightBrace = new Beam();
            rightBrace.Name = "CHEV_BRACE_RIGHT";
            rightBrace.Profile.ProfileString = "${braceProfile}";
            rightBrace.Material.MaterialString = "${p.matName}";
            rightBrace.Class = "6"; // Orange
            rightBrace.StartPoint = new Point(100.0, 0, ${sign} * (gussetHeight * 0.4));
            rightBrace.EndPoint = new Point(100.0 + braceLen * Math.Cos(r2), 0, ${sign} * (gussetHeight * 0.4 + braceLen * Math.Sin(r2)));
            rightBrace.Insert();
    `;
  } else if (jointLoc === 'base_plate_corner') {
    const B = Number(inp.basePlateB || 500);
    const N = Number(inp.basePlateN || 500);
    const tp = Number(inp.basePlateTp || 30);
    const anchorDia = Number(inp.anchorBoltDiameter || 24);
    const sx = Number(inp.anchorSpacingX || (B - 120));
    const sy = Number(inp.anchorSpacingY || (N - 120));

    return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: COLUMN BASE PLATE (PL${tp}x${B}x${N})
            // -------------------------------------------------------------
            double B = ${B.toFixed(1)};
            double N = ${N.toFixed(1)};
            double tp = ${tp.toFixed(1)};

            ContourPlate basePlate = new ContourPlate();
            basePlate.Name = "BASE_PLATE";
            basePlate.Profile.ProfileString = $"PL{tp}*{B}";
            basePlate.Material.MaterialString = "${p.matName}";
            basePlate.Class = "4"; // Cyan
            basePlate.Position.Depth = Position.DepthEnum.FRONT;
            basePlate.AddContourPoint(new ContourPoint(new Point(-B / 2.0, -N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(B / 2.0, -N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(B / 2.0, N / 2.0, 0), null));
            basePlate.AddContourPoint(new ContourPoint(new Point(-B / 2.0, N / 2.0, 0), null));
            basePlate.Insert();

            // Anchor Bolts Array
            BoltArray anchorBolts = new BoltArray();
            anchorBolts.PartToBeBolted = basePlate;
            anchorBolts.PartToBoltTo = column;
            anchorBolts.FirstPosition = new Point(-${sx.toFixed(1)} / 2.0, -${sy.toFixed(1)} / 2.0, 0);
            anchorBolts.SecondPosition = new Point(-${sx.toFixed(1)} / 2.0, ${sy.toFixed(1)} / 2.0, 0);
            anchorBolts.BoltSize = ${anchorDia.toFixed(1)};
            anchorBolts.BoltStandard = "A36";
            anchorBolts.CutLength = 500.0;
            anchorBolts.Bolt = true;
            anchorBolts.Nut1 = true;
            anchorBolts.Insert();

            // -------------------------------------------------------------
            // B. GUSSET PLATE AT COLUMN BASE CORNER
            // -------------------------------------------------------------
            double tg = ${tg.toFixed(1)};
            double Lb = ${Lb.toFixed(1)};
            double Lc = ${Lc.toFixed(1)};

            ContourPlate baseGusset = new ContourPlate();
            baseGusset.Name = "BASE_GUSSET";
            baseGusset.Profile.ProfileString = $"PL{tg}*{Math.Max(Lb, Lc)}";
            baseGusset.Material.MaterialString = "${p.matName}";
            baseGusset.Class = "5"; // Yellow
            baseGusset.Position.Depth = Position.DepthEnum.MIDDLE;

            baseGusset.AddContourPoint(new ContourPoint(new Point(0, 0, tp), null));
            baseGusset.AddContourPoint(new ContourPoint(new Point(Lb, 0, tp), null));
            baseGusset.AddContourPoint(new ContourPoint(new Point(Lb * 0.75, 0, tp + Lc * 0.75), null));
            baseGusset.AddContourPoint(new ContourPoint(new Point(0, 0, tp + Lc), null));
            baseGusset.Insert();

            // Weld to Base Plate & Weld to Column
            Weld wBP = new Weld();
            wBP.MainObject = baseGusset;
            wBP.SecondaryObject = basePlate;
            wBP.ShopWeld = true;
            wBP.SizeAbove = ${Number(inp.gussetBasePlateWeldSize || 8).toFixed(1)};
            wBP.Insert();

            Weld wCol = new Weld();
            wCol.MainObject = baseGusset;
            wCol.SecondaryObject = column;
            wCol.ShopWeld = true;
            wCol.SizeAbove = ${Number(inp.gussetColumnWeldSize || 8).toFixed(1)};
            wCol.Insert();
    `;
  } else if (jointLoc === 'ebf_link') {
    const e_link = Number(inp.ebfLinkLength || 700);
    const n_stiff = Number(inp.ebfStiffenerCount || 2);
    const ts = Number(inp.ebfStiffenerThickness || 10);
    const s_stiff = Number(inp.ebfStiffenerSpacing || 180);

    return `
            // -------------------------------------------------------------
            // A. EBF LINK-TO-BRACE CONNECTION (AISC 341-16 SEC. F3)
            // -------------------------------------------------------------
            double eLink = ${e_link.toFixed(1)};
            double tg = ${tg.toFixed(1)};
            double Lb = ${Lb.toFixed(1)};
            double Lc = ${Lc.toFixed(1)};

            // Gusset Plate Welded at Outer Edge of Seismic Link
            ContourPlate ebfGusset = new ContourPlate();
            ebfGusset.Name = "EBF_GUSSET";
            ebfGusset.Profile.ProfileString = $"PL{tg}*{Math.Max(Lb, Lc)}";
            ebfGusset.Material.MaterialString = "${p.matName}";
            ebfGusset.Class = "5";
            ebfGusset.Position.Depth = Position.DepthEnum.MIDDLE;

            ebfGusset.AddContourPoint(new ContourPoint(new Point(eLink, 0, 0), null));
            ebfGusset.AddContourPoint(new ContourPoint(new Point(eLink + Lb, 0, 0), null));
            ebfGusset.AddContourPoint(new ContourPoint(new Point(eLink + Lb * 0.7, 0, -Lc * 0.7), null));
            ebfGusset.AddContourPoint(new ContourPoint(new Point(eLink, 0, -Lc), null));
            ebfGusset.Insert();

            // Link Web Stiffeners along eLink
            int stiffCount = ${n_stiff};
            double ts = ${ts.toFixed(1)};
            double sStiff = ${s_stiff.toFixed(1)};

            for (int i = 1; i <= stiffCount; i++)
            {
                double xPos = i * sStiff;
                if (xPos < eLink - 20)
                {
                    ContourPlate linkStiff = new ContourPlate();
                    linkStiff.Name = $"LINK_STIFFENER_{i}";
                    linkStiff.Profile.ProfileString = $"PL{ts}*120";
                    linkStiff.Material.MaterialString = "${p.matName}";
                    linkStiff.Class = "7"; // Purple
                    linkStiff.AddContourPoint(new ContourPoint(new Point(xPos, -60, -beamH / 2.0 + beamTf), null));
                    linkStiff.AddContourPoint(new ContourPoint(new Point(xPos, 60, -beamH / 2.0 + beamTf), null));
                    linkStiff.AddContourPoint(new ContourPoint(new Point(xPos, 60, beamH / 2.0 - beamTf), null));
                    linkStiff.AddContourPoint(new ContourPoint(new Point(xPos, -60, beamH / 2.0 - beamTf), null));
                    linkStiff.Insert();
                }
            }
    `;
  } else if (jointLoc === 'x_cross_center') {
    const Lx = Number(inp.xBracePlateLength || 600);
    const Wx = Number(inp.xBracePlateWidth || 600);

    return `
            // -------------------------------------------------------------
            // A. X-BRACING CENTER CROSS PLATE
            // -------------------------------------------------------------
            double tg = ${tg.toFixed(1)};
            double Lx = ${Lx.toFixed(1)};
            double Wx = ${Wx.toFixed(1)};

            ContourPlate crossPlate = new ContourPlate();
            crossPlate.Name = "X_CROSS_PLATE";
            crossPlate.Profile.ProfileString = $"PL{tg}*{Math.Max(Lx, Wx)}";
            crossPlate.Material.MaterialString = "${p.matName}";
            crossPlate.Class = "5"; // Yellow
            crossPlate.Position.Depth = Position.DepthEnum.MIDDLE;

            // Diamond/Rhombus or Chamfered Center Plate
            crossPlate.AddContourPoint(new ContourPoint(new Point(-Lx / 2.0, 0, 0), null));
            crossPlate.AddContourPoint(new ContourPoint(new Point(0, 0, Wx / 2.0), null));
            crossPlate.AddContourPoint(new ContourPoint(new Point(Lx / 2.0, 0, 0), null));
            crossPlate.AddContourPoint(new ContourPoint(new Point(0, 0, -Wx / 2.0), null));
            crossPlate.Insert();

            // Diagonal Through-Brace
            Beam brace1 = new Beam();
            brace1.Name = "X_BRACE_CONTINUOUS";
            brace1.Profile.ProfileString = "${braceProfile}";
            brace1.Material.MaterialString = "${p.matName}";
            brace1.Class = "6";
            brace1.StartPoint = new Point(-Lx * 1.5, 0, -Wx * 1.5);
            brace1.EndPoint = new Point(Lx * 1.5, 0, Wx * 1.5);
            brace1.Insert();
    `;
  } else {
    // Default: Corner Beam-Column Gusset Plate (UFM)
    return `
            // -------------------------------------------------------------
            // A. CONTOUR PLATE: BRACING CORNER GUSSET PLATE (tg = ${tg}mm)
            // -------------------------------------------------------------
            double tg = ${tg.toFixed(1)};
            double Lb = ${Lb.toFixed(1)};
            double Lc = ${Lc.toFixed(1)};

            ContourPlate gusset = new ContourPlate();
            gusset.Name = "GUSSET_PLATE";
            gusset.Profile.ProfileString = $"PL{tg}*{Math.Max(Lb, Lc)}";
            gusset.Material.MaterialString = "${p.matName}";
            gusset.Class = "5"; // Yellow
            gusset.Position.Depth = Position.DepthEnum.MIDDLE;

            gusset.AddContourPoint(new ContourPoint(new Point(0, 0, 0), null));
            gusset.AddContourPoint(new ContourPoint(new Point(Lb, 0, 0), null));
            gusset.AddContourPoint(new ContourPoint(new Point(Lb * 0.7, 0, -Lc * 0.7), null));
            gusset.AddContourPoint(new ContourPoint(new Point(0, 0, -Lc), null));
            gusset.Insert();

            // Welds to Beam and Column
            Weld gBeamWeld = new Weld();
            gBeamWeld.MainObject = gusset;
            gBeamWeld.SecondaryObject = beam;
            gBeamWeld.ShopWeld = true;
            gBeamWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            gBeamWeld.SizeAbove = ${Number(inp.gussetBeamWeldSize || 8).toFixed(1)};
            gBeamWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            gBeamWeld.SizeBelow = ${Number(inp.gussetBeamWeldSize || 8).toFixed(1)};
            gBeamWeld.Insert();

            Weld gColWeld = new Weld();
            gColWeld.MainObject = gusset;
            gColWeld.SecondaryObject = column;
            gColWeld.ShopWeld = true;
            gColWeld.TypeAbove = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            gColWeld.SizeAbove = ${Number(inp.gussetColumnWeldSize || 8).toFixed(1)};
            gColWeld.TypeBelow = Weld.WeldTypeEnum.WELD_TYPE_FILLET;
            gColWeld.SizeBelow = ${Number(inp.gussetColumnWeldSize || 8).toFixed(1)};
            gColWeld.Insert();
    `;
  }
}

/**
 * Member Splice
 */
function generateSpliceCode(inp: any, p: any): string {
  const tpf = Number(inp.flangePlateThickness || 15);
  const bpf = Number(inp.flangePlateWidth || 180);
  const lpf = Number(inp.flangePlateLength || 400);

  return `
            // -------------------------------------------------------------
            // A. MEMBER SPLICE: FLANGE COVER PLATES (PL${tpf}x${bpf}x${lpf})
            // -------------------------------------------------------------
            double tpf = ${tpf.toFixed(1)};
            double bpf = ${bpf.toFixed(1)};
            double lpf = ${lpf.toFixed(1)};

            ContourPlate topCover = new ContourPlate();
            topCover.Name = "FLANGE_SPLICE";
            topCover.Profile.ProfileString = $"PL{tpf}*{bpf}";
            topCover.Material.MaterialString = "${p.matName}";
            topCover.Class = "4";
            topCover.AddContourPoint(new ContourPoint(new Point(-lpf / 2.0, -bpf / 2.0, ${p.beamH.toFixed(1)} / 2.0), null));
            topCover.AddContourPoint(new ContourPoint(new Point(lpf / 2.0, -bpf / 2.0, ${p.beamH.toFixed(1)} / 2.0), null));
            topCover.AddContourPoint(new ContourPoint(new Point(lpf / 2.0, bpf / 2.0, ${p.beamH.toFixed(1)} / 2.0), null));
            topCover.AddContourPoint(new ContourPoint(new Point(-lpf / 2.0, bpf / 2.0, ${p.beamH.toFixed(1)} / 2.0), null));
            topCover.Insert();
  `;
}

/**
 * Browser download helper for .cs macro file
 */
export function downloadTeklaMacro(
  connection: any,
  metadata?: ProjectMetadata,
  filename?: string
): void {
  const csharpCode = generateTeklaMacro(connection, metadata);
  const blob = new Blob([csharpCode], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  const connId = connection?.id || connection?.inputs?.id || connection?.name || 'C1';
  const safeId = String(connId).replace(/[^a-zA-Z0-9_-]/g, '_');
  link.download = filename || `${safeId}_Tekla_Macro.cs`;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
