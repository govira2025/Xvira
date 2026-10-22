/**
 * provenanceGenerator.ts
 *
 * Produces cryptographic deterministic provenance records for calculation results.
 * Employs FIPS-compliant SHA-256 digests over inputs, outputs, assumptions,
 * engine versions, and structural standard editions.
 *
 * Guarantees zero false verification (`isVerified: false` until formally audited).
 */

import { CalcInput, CalculationProvenance, CalcResult, EngineeringWorkflowState } from '../../types';
import { ENGINEERING_DISCLAIMER } from '../contracts/limitState';
import { computeSha256 } from '../../utils/cryptoHash';

export const CURRENT_ENGINE_VERSION = 'XVIRA-Core-v4.3.0';
export const CURRENT_INPUT_SCHEMA_VERSION = '2.0.0';
export const DEFAULT_ASSUMPTIONS_SPEC = 'Standard LRFD/ASD design per AISC 360-16 / AISC 358-16 / INBC Part 10 (1401)';

/**
 * Extracts and sanitizes critical calculation input fields for reproducible hashing
 */
export function sanitizeInputForHashing(input: CalcInput): Record<string, any> {
  return {
    category: input.connectionCategory || null,
    type: input.connectionType || null,
    family: input.connectionFamily || null,
    method: input.designMethod || null,
    code: input.designCode || null,
    seismicSystem: input.seismicSystem || null,
    forces: {
      V: input.shearForce ?? null,
      M: input.momentForce ?? null,
      P: input.axialForce ?? null,
      Tu: input.braceTensionForce ?? null,
      Pu: input.braceCompressionForce ?? null
    },
    beam: {
      h: input.beamProfile?.h ?? null,
      b: input.beamProfile?.b ?? null,
      tw: input.beamProfile?.tw ?? null,
      tf: input.beamProfile?.tf ?? null
    },
    column: {
      h: input.columnProfile?.h ?? null,
      b: input.columnProfile?.b ?? null,
      tw: input.columnProfile?.tw ?? null,
      tf: input.columnProfile?.tf ?? null
    },
    material: {
      fy: input.material?.fy ?? null,
      fu: input.material?.fu ?? null
    },
    fasteners: {
      method: input.fasteningMethod ?? null,
      boltDia: input.bolt?.diameter ?? null,
      boltGrade: (input.boltGrade || input.bolt?.grade) ?? null,
      rows: input.boltRows ?? null,
      cols: input.boltCols ?? null,
      weldSize: input.weldSize ?? null
    },
    geometry: {
      gussetThickness: input.gussetThickness ?? null,
      basePlateThickness: input.plateProfile?.tf ?? null,
      spliceType: input.spliceType ?? null
    }
  };
}

/**
 * Extracts summary output values for cryptographic output hashing
 */
export function sanitizeOutputForHashing(result?: CalcResult | null): Record<string, any> | null {
  if (!result) return null;
  return {
    isPass: result.isPass,
    status: result.status,
    utilization: result.utilization,
    governingLimitState: result.criticalFailureMode || null,
    limitStatesCount: result.limitStates?.length || 0,
    limitStatesSummary: (result.limitStates || []).map(ls => ({
      id: ls.id,
      dcr: Number(ls.dcr.toFixed(4)),
      status: ls.status,
      codeRef: ls.codeReference
    }))
  };
}

/**
 * Generates an end-to-end cryptographic provenance record.
 * Uses SHA-256 across inputs, outputs, assumptions, engine version, and standard edition.
 */
export function generateCalculationProvenance(
  input: CalcInput,
  standardEdition: string = 'AISC 360-16 / INBC Part 10 (1401)',
  result?: CalcResult | null,
  workflowState: EngineeringWorkflowState = 'CALCULATED',
  assumptions: string = DEFAULT_ASSUMPTIONS_SPEC
): CalculationProvenance {
  const sanitizedInput = sanitizeInputForHashing(input);
  const inputHash = computeSha256(sanitizedInput);

  const assumptionsPayload = {
    assumptions,
    engineVersion: CURRENT_ENGINE_VERSION,
    standardEdition,
    schemaVersion: CURRENT_INPUT_SCHEMA_VERSION
  };
  const assumptionsHash = computeSha256(assumptionsPayload);

  const sanitizedOutput = sanitizeOutputForHashing(result);
  const outputHash = sanitizedOutput ? computeSha256(sanitizedOutput) : undefined;

  // Composite multi-parameter digest (Input + Output + Engine + Standard + Schema)
  const combinedPayload = {
    inputHash,
    outputHash: outputHash || 'UNCOMPUTED',
    assumptionsHash,
    engineVersion: CURRENT_ENGINE_VERSION,
    standardEdition,
    inputSchemaVersion: CURRENT_INPUT_SCHEMA_VERSION,
    workflowState
  };
  const combinedHash = computeSha256(combinedPayload);

  // isVerified MUST NEVER be hardcoded to true!
  // Only explicitly APPROVED calculations from peer review with valid passing DCR are verified.
  const rawDcr = (result as any)?.rawUtilization ?? result?.utilization;
  const isVerified = workflowState === 'APPROVED' &&
    result?.isPass === true &&
    typeof rawDcr === 'number' &&
    Number.isFinite(rawDcr) &&
    rawDcr <= 1.0;

  return {
    engineVersion: CURRENT_ENGINE_VERSION,
    standardEdition,
    inputSchemaVersion: CURRENT_INPUT_SCHEMA_VERSION,
    calculationTimestamp: new Date().toISOString(),
    inputHash,
    outputHash,
    assumptionsHash,
    combinedHash,
    workflowState,
    isVerified
  };
}

export { ENGINEERING_DISCLAIMER };
