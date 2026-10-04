import fs from 'fs';

let content = fs.readFileSync('src/locales.ts', 'utf8');

const newTranslations = `
    shearConnection: { fa: 'برشی', en: 'Shear', tr: 'Kesme', ar: 'قص' },
    momentConnection: { fa: 'گیردار', en: 'Moment', tr: 'Moment', ar: 'عزم' },
    momentConnectionType: { fa: 'نوع اتصال گیردار', en: 'Moment Connection Type', tr: 'Moment Bağlantı Tipi', ar: 'نوع وصلة العزم' },
    endPlateMoment: { fa: 'گیردار فلنجی (End Plate)', en: 'End Plate Moment', tr: 'Uç Plakalı Moment', ar: 'عزم لوحة النهاية' },
    momentForce: { fa: 'لنگر (M_u)', en: 'Moment (M_u)', tr: 'Moment (M_u)', ar: 'عزم (M_u)' },
    passed: { fa: 'قبول', en: 'Passed', tr: 'Geçti', ar: 'نجاح' },
    failed: { fa: 'مردود', en: 'Failed', tr: 'Başarısız', ar: 'فشل' },
`;

// Insert the new translations before the last closing brace of the dictionary
content = content.replace('};', newTranslations + '  };');
fs.writeFileSync('src/locales.ts', content);
