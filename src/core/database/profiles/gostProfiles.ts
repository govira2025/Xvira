import { Profile } from '../../../types';

/**
 * GOST 26020-83 / GOST 8239-89 Structural Steel Profiles
 * Commonly utilized in Central Asia (Kazakhstan, Uzbekistan, Turkmenistan, etc.) and Eastern Europe
 * Series:
 * - B (Б): Normal I-beams (Балки нормальные)
 * - Sh (Ш): Wide-flange beams (Балки широкополочные)
 * - K (К): Column sections (Колонные двутавры)
 */
export const gostProfiles: Profile[] = [
  // Type B - Normal I-Beams (GOST 26020-83)
  {
    id: 'gost_20b1',
    name: 'ГОСТ 20Б1 (20B1)',
    type: 'GOST-B',
    h: 200.0,
    b: 100.0,
    tw: 5.6,
    tf: 8.5,
    r: 9.0,
    weight: 22.4,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },
  {
    id: 'gost_25b1',
    name: 'ГОСТ 25Б1 (25B1)',
    type: 'GOST-B',
    h: 248.0,
    b: 124.0,
    tw: 5.0,
    tf: 8.0,
    r: 9.5,
    weight: 25.7,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },
  {
    id: 'gost_30b1',
    name: 'ГОСТ 30Б1 (30B1)',
    type: 'GOST-B',
    h: 296.0,
    b: 140.0,
    tw: 5.8,
    tf: 9.0,
    r: 11.0,
    weight: 32.9,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },

  // Type Sh - Wide Flange Beams (GOST 26020-83)
  {
    id: 'gost_30sh1',
    name: 'ГОСТ 30Ш1 (30Sh1)',
    type: 'GOST-Sh',
    h: 294.0,
    b: 200.0,
    tw: 8.0,
    tf: 12.0,
    r: 15.0,
    weight: 53.6,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },
  {
    id: 'gost_35sh2',
    name: 'ГОСТ 35Ш2 (35Sh2)',
    type: 'GOST-Sh',
    h: 340.0,
    b: 250.0,
    tw: 9.0,
    tf: 14.0,
    r: 16.0,
    weight: 79.7,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },

  // Type K - Column Sections (GOST 26020-83)
  {
    id: 'gost_20k1',
    name: 'ГОСТ 20К1 (20K1)',
    type: 'GOST-K',
    h: 195.0,
    b: 200.0,
    tw: 6.5,
    tf: 10.0,
    r: 13.0,
    weight: 41.4,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  },
  {
    id: 'gost_30k2',
    name: 'ГОСТ 30К2 (30K2)',
    type: 'GOST-K',
    h: 300.0,
    b: 300.0,
    tw: 10.0,
    tf: 15.0,
    r: 18.0,
    weight: 94.4,
    standard: 'GOST 26020-83',
    region: 'Central Asia / CIS'
  }
];
