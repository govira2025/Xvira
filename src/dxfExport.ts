/**
 * dxfExport.ts
 * 
 * Standardized AutoCAD DXF Export Module for AZUvira PRO
 * Built strictly according to AutoCAD Release 2000 (AC1015) specification.
 * Fully compatible with AutoCAD, ZWCAD, and BricsCAD with:
 * - 8 Standardized Structural Layers with ACI Colors and Lineweights
 * - 1:1 Scale in Millimeters ($INSUNITS = 4)
 * - Multi-View Coordinated Layout (Elevation View, Plan/Section View, and MTO Schedule Table)
 * - Dimensions with closed filled arrowheads and 2.5mm text
 * - Clean BYLAYER color and linetype discipline
 */

import { CalcInput, CalcResult, ProjectMetadata } from './types';
import { generateProductionDxf, STANDARD_LAYERS } from './core/cad/dxfStandardEngine';

export { STANDARD_LAYERS };

export const generateDXF = (
  input: CalcInput,
  result?: CalcResult | null,
  metadata?: ProjectMetadata
): string => {
  return generateProductionDxf(input, result, metadata);
};

export default generateDXF;
