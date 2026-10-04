const fs = require('fs');

let loc = fs.readFileSync('src/locales.ts', 'utf8');
const newTrans = `
    columnLabel: { fa: 'ستون', en: 'Column', tr: 'Kolon', ar: 'العمود' },
    beamLabel: { fa: 'تیر', en: 'Beam', tr: 'Kiriş', ar: 'الجائز' },
    angleLabel: { fa: 'نبشی', en: 'Angle', tr: 'Köşebent', ar: 'الزاوية' },
    fasteningLabel: { fa: 'اتصال', en: 'Fastening', tr: 'Bağlama', ar: 'تثبيت' },
  };
`;
loc = loc.replace('};', newTrans);
fs.writeFileSync('src/locales.ts', loc, 'utf8');

let specs = fs.readFileSync('src/components/ConnectionSpecs.tsx', 'utf8');
specs = specs.replace('>Column<', '>{t(\'columnLabel\', lang)}<');
specs = specs.replace('>Beam<', '>{t(\'beamLabel\', lang)}<');
specs = specs.replace('>Angle<', '>{t(\'angleLabel\', lang)}<');
specs = specs.replace('>Fastening<', '>{t(\'fasteningLabel\', lang)}<');
fs.writeFileSync('src/components/ConnectionSpecs.tsx', specs, 'utf8');
