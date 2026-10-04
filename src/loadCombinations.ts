import { CalcInput, CalcResult, Language } from './types';
import { calculateConnection } from './calculator';

export interface LoadCombination {
  id: string;
  name: string;
  shear: number;  // kN
  moment: number; // kN.m
  axial: number;  // kN
  isSeismic?: boolean;
}

export interface EnvelopeResult {
  governingCombo: LoadCombination;
  governingUtilization: number;
  governingFailureMode: string;
  results: {
    combo: LoadCombination;
    result: CalcResult;
    utilization: number;
    governingStepTitle: string;
  }[];
}

export const defaultLoadCombinations: LoadCombination[] = [
  { id: 'combo-1', name: '1.4 D', shear: 65, moment: 25, axial: 0 },
  { id: 'combo-2', name: '1.2 D + 1.6 L (Gravity Governing)', shear: 140, moment: 55, axial: 10 },
  { id: 'combo-3', name: '1.2 D + 1.0 E + 0.5 L (Seismic X)', shear: 120, moment: 85, axial: 35, isSeismic: true },
  { id: 'combo-4', name: '0.9 D + 1.0 E (Uplift / Reversal)', shear: 95, moment: 78, axial: -25, isSeismic: true },
];

export function analyzeLoadEnvelope(
  baseInput: CalcInput,
  combinations: LoadCombination[],
  lang: Language = 'fa'
): EnvelopeResult {
  if (!combinations || combinations.length === 0) {
    const defaultCombo: LoadCombination = {
      id: 'single',
      name: 'Applied Force',
      shear: baseInput.shearForce,
      moment: baseInput.momentForce || 0,
      axial: baseInput.axialForce || 0,
    };
    const res = calculateConnection(baseInput, lang);
    const controllingTitle = res.steps && res.steps.length > 0 
      ? (res.steps.find(s => !s.isPass)?.title || res.steps[0].title) 
      : 'Max DCR';
    return {
      governingCombo: defaultCombo,
      governingUtilization: res.utilization,
      governingFailureMode: controllingTitle,
      results: [{
        combo: defaultCombo,
        result: res,
        utilization: res.utilization,
        governingStepTitle: controllingTitle,
      }],
    };
  }

  let governingCombo = combinations[0];
  let maxUtilization = -1;
  let governingFailureMode = 'N/A';

  const results = combinations.map((combo) => {
    const comboInput: CalcInput = {
      ...baseInput,
      shearForce: combo.shear,
      momentForce: combo.moment,
      axialForce: combo.axial,
    };

    const res = calculateConnection(comboInput, lang);
    const ur = res.utilization || 0;

    // Find the controlling step or message with highest ratio
    let controllingTitle = '';
    if (res.steps && res.steps.length > 0) {
      const failingStep = res.steps.find(s => !s.isPass);
      controllingTitle = failingStep ? failingStep.title : res.steps[0].title;
    } else if (res.messages && res.messages.length > 0) {
      controllingTitle = res.messages[0].text;
    } else {
      controllingTitle = 'Max DCR';
    }

    if (ur > maxUtilization) {
      maxUtilization = ur;
      governingCombo = combo;
      governingFailureMode = controllingTitle || 'Shear/Moment DCR';
    }

    return {
      combo,
      result: res,
      utilization: ur,
      governingStepTitle: controllingTitle || 'Standard Check',
    };
  });

  return {
    governingCombo,
    governingUtilization: Math.max(maxUtilization, 0),
    governingFailureMode,
    results,
  };
}
