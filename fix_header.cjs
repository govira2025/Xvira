const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const targetStr = `<header className="h-14 bg-slate-900 text-white flex items-center justify-between px-6 border-b border-slate-700 shrink-0">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-1.5 rounded">
            <Cpu className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-lg font-bold tracking-tight uppercase">
            SteelJoint Pro <span className="text-slate-400 text-sm font-normal ml-2">v3.5</span>
          </h1>
        </div>
        <div className="flex items-center gap-6 text-xs text-slate-300 font-mono tracking-widest uppercase">
          <div className="hidden md:block">{t('designMethod', lang)} {designMethod} | {t('standards', lang)}</div>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang(lang === 'en' ? 'fa' : 'en')} className="px-2 py-1 bg-slate-800 rounded hover:bg-slate-700 transition-colors font-bold">
              {lang === 'en' ? 'FA' : 'EN'}
            </button>
            <button onClick={handleImportClick} className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 rounded border border-slate-700 hover:bg-slate-700 transition-colors uppercase font-bold">
              <Upload className="w-3.5 h-3.5" /> Load
            </button>
            <button onClick={saveCurrentProject} className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 text-white rounded hover:bg-emerald-500 transition-colors uppercase font-bold">
              <Save className="w-3.5 h-3.5" /> Save
            </button>
            <button onClick={() => setShowSettings(true)} className="p-1.5 bg-slate-800 rounded hover:bg-slate-700 transition-colors">
              <Settings className="w-4 h-4" />
            </button>
            <button 
              onClick={() => {
                setViewTab('report');
                setTimeout(() => window.print(), 500);
              }}
              className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-500 transition-colors uppercase font-bold"
            >
              <Printer className="w-3.5 h-3.5" /> Report
            </button>
          </div>
        </div>
      </header>`;

const replaceStr = `<header className="h-16 bg-white flex items-center justify-between px-6 border-b border-slate-200 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 p-2 rounded-lg shadow-sm">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            SteelJoint <span className="font-light text-slate-500">Pro</span>
            <span className="text-blue-600 text-[10px] font-bold ml-2 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100 align-text-top">v3.5</span>
          </h1>
        </div>
        <div className="flex items-center gap-5 text-[11px] text-slate-500 font-bold tracking-widest uppercase">
          <div className="hidden md:flex items-center gap-2 opacity-70">
            <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
            {t('designMethod', lang)} {designMethod} / {t('standards', lang)}
          </div>
          <div className="w-px h-6 bg-slate-200 mx-2 hidden md:block"></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setLang(lang === 'en' ? 'fa' : 'en')} className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 transition-colors font-extrabold tracking-widest border border-slate-200 shadow-sm">
              {lang === 'en' ? 'FA' : 'EN'}
            </button>
            <button onClick={handleImportClick} className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors uppercase font-bold shadow-sm">
              <FolderOpen className="w-3.5 h-3.5 text-blue-600" /> {lang === 'en' ? 'Load' : 'بارگذاری'}
            </button>
            <button onClick={saveCurrentProject} className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-slate-700 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors uppercase font-bold shadow-sm">
              <Save className="w-3.5 h-3.5 text-emerald-600" /> {lang === 'en' ? 'Save' : 'ذخیره'}
            </button>
            <button onClick={() => setShowSettings(true)} className="p-1.5 bg-white text-slate-500 rounded-md border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">
              <Settings className="w-4 h-4" />
            </button>
            <button 
              onClick={() => {
                setViewTab('report');
                setTimeout(() => window.print(), 500);
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 transition-colors uppercase font-bold shadow-sm ml-2"
            >
              <Printer className="w-3.5 h-3.5 text-slate-300" /> {lang === 'en' ? 'Report' : 'گزارش'}
            </button>
          </div>
        </div>
      </header>`;

code = code.replace(targetStr, replaceStr);
fs.writeFileSync('src/App.tsx', code);
