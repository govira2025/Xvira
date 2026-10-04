const fs = require('fs');
let content = fs.readFileSync('src/locales.ts', 'utf8');

const newTrans = `
    fontFamily: { fa: 'فونت', en: 'Font Family', tr: 'Yazı Tipi', ar: 'خط' },
  };
`;
content = content.replace('};', newTrans);
fs.writeFileSync('src/locales.ts', content, 'utf8');

