const fs = require('fs');
let content = fs.readFileSync('src/locales.ts', 'utf8');

const newTrans = `
    thickness: { fa: 'ضخامت (mm)', en: 'Thick (mm)', tr: 'Kalınlık (mm)', ar: 'السمك (مم)' },
    webThickness: { fa: 'ضخامت جان (mm)', en: 'Web thick (mm)', tr: 'Gövde Kalınlığı (mm)', ar: 'سمك الشبكة (مم)' },
    flangeThickness: { fa: 'ضخامت بال (mm)', en: 'Flange thick (mm)', tr: 'Başlık Kalınlığı (mm)', ar: 'سمك الشفة (مم)' },
    flangeWidth: { fa: 'عرض بال (mm)', en: 'Flange width (mm)', tr: 'Başlık Genişliği (mm)', ar: 'عرض الشفة (مم)' },
  };
`;
content = content.replace('};', newTrans);
fs.writeFileSync('src/locales.ts', content, 'utf8');

let app = fs.readFileSync('src/App.tsx', 'utf8');
app = app.replaceAll('Web thick (mm)', '{t(\'webThickness\', lang)}');
app = app.replaceAll('Flange thick (mm)', '{t(\'flangeThickness\', lang)}');
app = app.replaceAll('Flange width (mm)', '{t(\'flangeWidth\', lang)}');
app = app.replaceAll('Thick (mm)', '{t(\'thickness\', lang)}');

// Also font family
app = app.replaceAll('Font Family', '{t(\'fontFamily\', lang)}');
fs.writeFileSync('src/App.tsx', app, 'utf8');
