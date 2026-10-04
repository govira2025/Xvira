const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf8');
app = app.replace("{t('electrodeSpec', lang)},", "Electrode,");
fs.writeFileSync('src/App.tsx', app, 'utf8');
