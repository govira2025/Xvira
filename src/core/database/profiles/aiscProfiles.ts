import { Profile } from '../../../types';

/**
 * AISC W-Shapes (AISC 360-16 / ASTM A6 / AISC Steel Construction Manual 15th/16th Ed.)
 * Accurate metric SI conversions from decimal inch dimensions:
 * H (depth d), B (flange width bf), tw (web thickness), tf (flange thickness), r (root fillet radius), Wt (kg/m)
 */
export const aiscWProfiles: Profile[] = [
  {
    id: 'w8x24',
    name: 'W8x24 (W200x35.9)',
    type: 'W',
    h: 201.4,
    b: 165.0,
    tw: 6.2,
    tf: 10.2,
    r: 10.2,
    weight: 35.9,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w10x33',
    name: 'W10x33 (W250x49.1)',
    type: 'W',
    h: 247.1,
    b: 202.2,
    tw: 7.4,
    tf: 11.0,
    r: 11.4,
    weight: 49.1,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w10x49',
    name: 'W10x49 (W250x73)',
    type: 'W',
    h: 253.5,
    b: 254.0,
    tw: 8.6,
    tf: 14.2,
    r: 11.4,
    weight: 73.0,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w12x40',
    name: 'W12x40 (W310x60)',
    type: 'W',
    h: 303.3,
    b: 203.3,
    tw: 7.5,
    tf: 13.1,
    r: 12.7,
    weight: 59.5,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w12x65',
    name: 'W12x65 (W310x97)',
    type: 'W',
    h: 307.8,
    b: 304.8,
    tw: 9.9,
    tf: 15.4,
    r: 12.7,
    weight: 96.7,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w14x68',
    name: 'W14x68 (W360x101)',
    type: 'W',
    h: 356.6,
    b: 254.8,
    tw: 10.5,
    tf: 18.3,
    r: 15.2,
    weight: 101.2,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w14x90',
    name: 'W14x90 (W360x134)',
    type: 'W',
    h: 356.1,
    b: 368.8,
    tw: 11.2,
    tf: 18.0,
    r: 15.2,
    weight: 133.9,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w16x26',
    name: 'W16x26 (W410x38.8)',
    type: 'W',
    h: 398.5,
    b: 139.7,
    tw: 6.4,
    tf: 8.8,
    r: 10.2,
    weight: 38.7,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w18x35',
    name: 'W18x35 (W460x52)',
    type: 'W',
    h: 449.6,
    b: 152.4,
    tw: 7.6,
    tf: 10.8,
    r: 11.4,
    weight: 52.1,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w21x44',
    name: 'W21x44 (W530x66)',
    type: 'W',
    h: 524.8,
    b: 165.1,
    tw: 8.9,
    tf: 11.4,
    r: 12.7,
    weight: 65.5,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w24x68',
    name: 'W24x68 (W610x101)',
    type: 'W',
    h: 602.7,
    b: 227.7,
    tw: 10.5,
    tf: 14.9,
    r: 14.0,
    weight: 101.2,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  },
  {
    id: 'w30x90',
    name: 'W30x90 (W760x134)',
    type: 'W',
    h: 750.1,
    b: 264.2,
    tw: 11.9,
    tf: 15.5,
    r: 16.5,
    weight: 133.9,
    standard: 'AISC 360 / ASTM A6',
    region: 'North America / Gulf'
  }
];
