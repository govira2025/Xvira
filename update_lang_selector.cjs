const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

const target = `<button 
              onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')}
              className="px-3 py-1 text-xs rounded border border-slate-700 hover:bg-slate-700 transition-colors uppercase font-bold"
            >
              {lang === 'fa' ? 'EN' : 'FA'}
            </button>`;

const replacement = `<select
              value={lang}
              onChange={(e) => setLang(e.target.value as any)}
              className="px-2 py-1 text-xs rounded border border-slate-700 bg-transparent hover:bg-slate-700 transition-colors uppercase font-bold outline-none cursor-pointer"
            >
              <option className="bg-slate-800 text-white" value="en">EN</option>
              <option className="bg-slate-800 text-white" value="fa">FA</option>
              <option className="bg-slate-800 text-white" value="tr">TR</option>
              <option className="bg-slate-800 text-white" value="ar">AR</option>
            </select>`;

content = content.replace(target, replacement);

fs.writeFileSync('src/App.tsx', content, 'utf8');
