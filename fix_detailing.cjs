const fs = require('fs');
let loc = fs.readFileSync('src/locales.ts', 'utf8');

const newTrans = `
    elevationView: { fa: 'نمای جانبی (Elevation)', en: 'Elevation View (Side)', tr: 'Görünüş (Yan)', ar: 'عرض الارتفاع (جانبي)' },
    planView: { fa: 'نمای بالا (Plan)', en: 'Plan View (Top)', tr: 'Plan Görünüşü (Üst)', ar: 'عرض الخطة (من أعلى)' },
    weldText: { fa: 'جوش', en: 'Weld', tr: 'Kaynak', ar: 'لحام' },
  };
`;
loc = loc.replace('};', newTrans);
fs.writeFileSync('src/locales.ts', loc, 'utf8');

let content = fs.readFileSync('src/components/ConnectionDetailing.tsx', 'utf8');
content = content.replace('Elevation View (Side)', '{t(\'elevationView\', lang)}');
content = content.replace('Plan View (Top)', '{t(\'planView\', lang)}');
content = content.replace('Weld {input.weldSize}mm', '{t(\'weldText\', lang)} {input.weldSize}mm');

// Need to import t?
if(!content.includes("import { t } from '../locales'")) {
    content = content.replace("import React from 'react';", "import React from 'react';\nimport { t } from '../locales';");
}

fs.writeFileSync('src/components/ConnectionDetailing.tsx', content, 'utf8');
