import { Profile, DesignCode } from '../../../types';
import { aiscWProfiles } from './aiscProfiles';
import { gostProfiles } from './gostProfiles';
import { ismbProfiles } from './isProfiles';

export { aiscWProfiles } from './aiscProfiles';
export { gostProfiles } from './gostProfiles';
export { ismbProfiles } from './isProfiles';

/**
 * Returns the recommended profile types/families for a given design code or region
 */
export function getRecommendedProfileTypes(code?: DesignCode): string[] {
  const c = String(code || '').toUpperCase();
  
  if (c.includes('BCP') || c.includes('PAKISTAN')) {
    // Pakistan: W-shapes and ISMB are prevalent, along with European sections
    return ['W', 'ISMB', 'IPE', '2IPE', 'IPB', 'Box', 'Pipe'];
  }
  if (c.includes('QCS') || c.includes('OMAN') || c.includes('GULF') || c.includes('QATAR')) {
    // Qatar / Oman / Gulf: AISC W-shapes and European sections
    return ['W', 'IPE', '2IPE', 'IPB', 'Box', 'Pipe'];
  }
  if (c.includes('CYTHYE') || c.includes('TURKEY') || c.includes('TURKISH')) {
    // Turkey: European IPE/IPB + W-shapes + Box
    return ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe'];
  }
  if (c.includes('SNIP') || c.includes('GOST') || c.includes('CENTRAL') || c.includes('SP RK') || c.includes('KAZAKHSTAN')) {
    // Central Asia: GOST standards
    return ['GOST-B', 'GOST-Sh', 'GOST-K', 'IPE', 'IPB', 'Box', 'Pipe'];
  }
  if (c.includes('ECP') || c.includes('EGYPT')) {
    // Egypt: European + American
    return ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe'];
  }
  if (c.includes('AISC') || c.includes('US')) {
    // USA / North America
    return ['W', 'IPE', 'IPB', 'Box', 'Pipe'];
  }
  if (c.includes('INBC') || c.includes('IRAN')) {
    // Iran: IPE, 2IPE, 3IPE, IPB, Box, Pipe, 2UNP
    return ['IPE', '2IPE', '3IPE', 'IPB', 'Box', 'Pipe', '2UNP', '2UPE', 'W'];
  }

  // Default international selection
  return ['IPE', '2IPE', 'IPB', 'W', 'Box', 'Pipe', 'GOST-B', 'GOST-Sh', 'GOST-K', 'ISMB'];
}

/**
 * International profiles collection including AISC, GOST, ISMB
 */
export const internationalProfiles: Profile[] = [
  ...aiscWProfiles,
  ...gostProfiles,
  ...ismbProfiles
];
