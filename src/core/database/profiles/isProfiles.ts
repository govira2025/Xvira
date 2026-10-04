import { Profile } from '../../../types';

/**
 * IS 808: 1989 (Indian Standard Medium Weight Beams - ISMB)
 * Widely used in South Asia (Pakistan, India, Bangladesh)
 */
export const ismbProfiles: Profile[] = [
  {
    id: 'ismb_200',
    name: 'ISMB 200',
    type: 'ISMB',
    h: 200.0,
    b: 100.0,
    tw: 5.7,
    tf: 10.8,
    r: 9.0,
    weight: 25.4,
    standard: 'IS 808:1989',
    region: 'South Asia / Pakistan'
  },
  {
    id: 'ismb_250',
    name: 'ISMB 250',
    type: 'ISMB',
    h: 250.0,
    b: 125.0,
    tw: 6.9,
    tf: 12.5,
    r: 10.0,
    weight: 37.3,
    standard: 'IS 808:1989',
    region: 'South Asia / Pakistan'
  },
  {
    id: 'ismb_300',
    name: 'ISMB 300',
    type: 'ISMB',
    h: 300.0,
    b: 140.0,
    tw: 7.5,
    tf: 13.1,
    r: 11.0,
    weight: 44.2,
    standard: 'IS 808:1989',
    region: 'South Asia / Pakistan'
  },
  {
    id: 'ismb_400',
    name: 'ISMB 400',
    type: 'ISMB',
    h: 400.0,
    b: 140.0,
    tw: 8.9,
    tf: 16.0,
    r: 14.0,
    weight: 61.6,
    standard: 'IS 808:1989',
    region: 'South Asia / Pakistan'
  }
];
