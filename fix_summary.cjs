const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const targetRegex = /<div className=\{`border rounded p-4 \$\{results.isPass \? 'bg-slate-900 text-white border-slate-800' : 'bg-red-900 text-white border-red-800'\}`\}>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g;

const replaceStr = `<div className={\`border rounded-2xl p-6 shadow-sm relative overflow-hidden transition-all duration-300 \${results.isPass ? 'bg-white border-emerald-200 shadow-emerald-100/50' : 'bg-white border-rose-200 shadow-rose-100/50'}\`}>
              {/* Background Glow */}
              <div className={\`absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-20 \${results.isPass ? 'bg-emerald-500' : 'bg-rose-500'}\`}></div>
              
              <h3 className="text-[11px] font-bold text-slate-500 uppercase mb-4 tracking-widest relative z-10">Design Summary</h3>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <div className={\`text-5xl font-bold font-mono tracking-tight \${results.isPass ? 'text-emerald-600' : 'text-rose-600'}\`}>
                    {results.utilization.toFixed(2)}
                  </div>
                  <div className="text-[11px] uppercase font-bold text-slate-400 tracking-widest mt-2">
                    {t('utilizationRatio', lang)}
                  </div>
                </div>
                
                {/* Custom Ring Progress */}
                <div className="w-20 h-20 relative flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" className="stroke-slate-100" strokeWidth="3"></circle>
                    <circle 
                      cx="18" cy="18" r="15" fill="none" 
                      className={\`\${results.isPass ? 'stroke-emerald-500' : 'stroke-rose-500'} transition-all duration-1000 ease-out\`}
                      strokeWidth="3" 
                      strokeDasharray={\`\${Math.min(results.utilization * 100, 100)}, 100\`} 
                      strokeLinecap="round"
                    ></circle>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {results.isPass ? <Check className="w-6 h-6 text-emerald-500" /> : <X className="w-6 h-6 text-rose-500" />}
                  </div>
                </div>
              </div>
            </div>`;

code = code.replace(targetRegex, replaceStr);
fs.writeFileSync('src/App.tsx', code);
