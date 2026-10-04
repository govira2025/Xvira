const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const targetStr = `  const labelClass = 'block text-[10px] text-slate-400 uppercase mb-1 font-bold tracking-wider';
  const inputClass = 'w-full border border-slate-300 rounded p-1.5 text-sm bg-white focus:outline-none focus:ring-1 focus:border-blue-500 focus:ring-blue-500';
  const sectionHeaderClass = 'text-xs font-bold text-slate-500 uppercase tracking-wider mb-3';
  const sectionContainerClass = 'p-4 border-b border-slate-100 bg-slate-50';`;

const replaceStr = `  const labelClass = 'block text-[10px] text-slate-500 uppercase mb-1.5 font-bold tracking-widest';
  const inputClass = 'w-full border border-slate-200 rounded-md p-2 text-sm bg-white text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:border-slate-800 focus:ring-slate-800 transition-all duration-200';
  const sectionHeaderClass = 'text-[11px] font-bold text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2';
  const sectionContainerClass = 'p-5 border-b border-slate-200/60 bg-white/50';`;

code = code.replace(targetStr, replaceStr);

code = code.replace(
  `className="h-screen flex flex-col bg-slate-50 text-slate-900 font-sans overflow-hidden"`,
  `className="h-screen flex flex-col bg-slate-50/50 text-slate-900 font-sans overflow-hidden"`
);

fs.writeFileSync('src/App.tsx', code);
