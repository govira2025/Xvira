const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

// fix header language selector
const oldLangBtn = `<button 
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              className="px-3 py-1 text-xs rounded border border-slate-700 hover:bg-slate-700 transition-colors uppercase font-bold"
            >
              {lang === 'fa' ? 'EN' : 'FA'}
            </button>`;

const newLangDropdown = `<select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="px-2 py-1 text-xs rounded border border-slate-700 bg-transparent hover:bg-slate-700 transition-colors uppercase font-bold outline-none cursor-pointer"
            >
              <option className="bg-slate-800 text-white" value="en">EN</option>
              <option className="bg-slate-800 text-white" value="fa">FA</option>
              <option className="bg-slate-800 text-white" value="tr">TR</option>
              <option className="bg-slate-800 text-white" value="ar">AR</option>
            </select>`;

content = content.replace(oldLangBtn, newLangDropdown);

// fix Settings
content = content.replace('UI Settings', '{t(\'settings\', lang)}');
content = content.replace('Theme Color', '{t(\'theme\', lang)}');
content = content.replace('Apply & Close', '{t(\'applyClose\', lang)}');
content = content.replace('Report', '{t(\'report\', lang)}'); // in the header download report btn maybe

fs.writeFileSync('src/App.tsx', content, 'utf8');
