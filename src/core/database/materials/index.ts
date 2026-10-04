import { Material, DesignCode } from '../../../types';
import { astmMaterials } from './astmMaterials';
import { gostMaterials } from './gostMaterials';
import { europeanMaterials } from './europeanMaterials';

export { astmMaterials } from './astmMaterials';
export { gostMaterials } from './gostMaterials';
export { europeanMaterials } from './europeanMaterials';

/**
 * Unified catalog of all structural steel materials
 */
export const allMaterials: Material[] = [
  ...europeanMaterials,
  ...astmMaterials,
  ...gostMaterials
];

/**
 * Returns prioritized materials based on the selected design code
 */
export function getMaterialsForDesignCode(code?: DesignCode): Material[] {
  const c = String(code || '').toUpperCase();

  if (c.includes('AISC') || c.includes('US')) {
    return [...astmMaterials, ...europeanMaterials, ...gostMaterials];
  }
  if (c.includes('BCP') || c.includes('PAKISTAN')) {
    return [
      ...astmMaterials,
      ...europeanMaterials.filter(m => ['s275', 's355'].includes(m.id)),
      ...gostMaterials
    ];
  }
  if (c.includes('QCS') || c.includes('OMAN') || c.includes('GULF') || c.includes('QATAR')) {
    return [
      ...astmMaterials,
      ...europeanMaterials.filter(m => ['s275', 's355'].includes(m.id))
    ];
  }
  if (c.includes('CYTHYE') || c.includes('TURKEY')) {
    return [
      ...europeanMaterials.filter(m => m.id.startsWith('s')),
      ...astmMaterials,
      ...europeanMaterials.filter(m => m.id.startsWith('st'))
    ];
  }
  if (c.includes('SNIP') || c.includes('GOST') || c.includes('SP RK') || c.includes('CENTRAL')) {
    return [
      ...gostMaterials,
      ...europeanMaterials,
      ...astmMaterials
    ];
  }
  if (c.includes('INBC') || c.includes('IRAN')) {
    return [
      ...europeanMaterials.filter(m => m.id.startsWith('st')),
      ...astmMaterials,
      ...europeanMaterials.filter(m => m.id.startsWith('s')),
      ...gostMaterials
    ];
  }

  return allMaterials;
}
