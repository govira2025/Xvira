import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# I will find the exact start and end of the <main> block
main_start = content.find('<main className="flex flex-1 overflow-hidden min-h-0">')
main_end = content.find('</main>') + len('</main>')

if main_start == -1 or main_end == -1:
    print("Could not find main block")
    exit(1)

old_main = content[main_start:main_end]

# Before creating the new main, let's extract the Applied Loads table so we don't have to rewrite it.
# Actually, I can just write it from scratch using the same variables. It's safer.

new_main = """<main className="flex-1 overflow-y-auto bg-slate-200 p-4 md:p-6 space-y-6">
        
        {/* ROW 1: Inputs & Visualizations */}
        <div className="flex flex-col xl:flex-row gap-6 h-[700px] shrink-0">
          {/* Inputs */}
          <div className="w-full xl:w-[320px] shrink-0 bg-white shadow-sm border border-slate-300 rounded-xl overflow-hidden flex flex-col">
            <Sidebar />
          </div>

          {/* Visualization Stage */}
          <section className="flex-1 bg-white rounded-xl shadow-sm border border-slate-300 relative overflow-hidden flex flex-col">
            <div className="absolute top-4 start-4 z-20 flex bg-white/90 backdrop-blur rounded-lg shadow-sm border border-slate-300 overflow-hidden">
              <button 
                onClick={() => setViewTab('3d')}
                className={`px-4 py-2 text-sm font-medium transition-colors ${viewTab === '3d' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {t('view3d', lang)}
              </button>
              <button 
                onClick={() => setViewTab('2d')}
                className={`px-4 py-2 text-sm font-medium transition-colors ${viewTab === '2d' ? 'bg-slate-800 text-white border-s border-slate-700' : 'text-slate-600 hover:bg-slate-50 border-s border-slate-200'}`}
              >
                {t('view2d', lang)}
              </button>
            </div>

            <div className="flex-1 w-full relative">
              {viewTab !== '2d' && (
                <div className="absolute top-4 end-4 bg-white/80 backdrop-blur shadow-sm rounded-lg p-2 flex gap-4 text-[10px] uppercase font-bold border border-slate-300 z-10">
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{backgroundColor: colors.column}}></span> {t('columnSection', lang)}</div>
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{backgroundColor: colors.beam}}></span> {t('beamSection', lang)}</div>
                  <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{backgroundColor: colors.angle}}></span> {connectionFamily === 'double_angle' ? t('angleSection', lang) : t('plate', lang)}</div>
                </div>
              )}
              
              {viewTab === '2d' ? (
                <Connection2D input={calcInput} colors={colors} lang={lang} />
              ) : (
                <Suspense fallback={<div className="flex items-center justify-center h-full text-sm font-mono text-slate-400">{t('loading3d', lang)}</div>}>
                  <Connection3D input={calcInput} colors={colors} />
                </Suspense>
              )}
            </div>
          </section>
        </div>

        {/* ROW 2: Calculation Control */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden flex flex-col xl:flex-row">
          
          {/* Summary & Applied Loads */}
          <div className="w-full xl:w-1/3 bg-slate-50 border-b xl:border-b-0 xl:border-e border-slate-200 p-6 flex flex-col gap-8 shrink-0">
            {/* Design Summary Ring */}
            <div className={`border rounded-2xl p-6 shadow-sm relative overflow-hidden transition-all duration-300 ${results.isPass ? 'bg-white border-emerald-200 shadow-emerald-100/50' : 'bg-white border-rose-200 shadow-rose-100/50'}`}>
              <div className={`absolute -top-12 -end-12 w-32 h-32 rounded-full blur-3xl opacity-20 ${results.isPass ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
              
              <h3 className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-4 tracking-widest relative z-10">{t('designSummary', lang)}</h3>
              <div className="flex items-center justify-between relative z-10">
                <div>
                  <div className={`text-5xl font-bold font-mono tracking-tight ${results.isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {results.utilization.toFixed(2)}
                  </div>
                  <div className="text-[11px] uppercase font-bold text-slate-400 tracking-widest mt-2">
                    {t('utilizationRatio', lang)}
                  </div>
                </div>
                
                <div className="w-20 h-20 relative flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
                    <circle cx="18" cy="18" r="15" fill="none" className="stroke-slate-100" strokeWidth="3"></circle>
                    <circle 
                      cx="18" cy="18" r="15" fill="none" 
                      className={`${results.isPass ? 'stroke-emerald-500' : 'stroke-rose-500'} transition-all duration-1000 ease-out`}
                      strokeWidth="3" 
                      strokeDasharray={`${Math.min(results.utilization * 100, 100)}, 100`} 
                      strokeLinecap="round"
                    ></circle>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {results.isPass ? <Check className="w-6 h-6 text-emerald-500" /> : <X className="w-6 h-6 text-rose-500" />}
                  </div>
                </div>
              </div>
            </div>

            {/* Applied Loads Table */}
            <div>
              <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-3 tracking-wider">{t('appliedLoads', lang)}</h3>
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-2 text-slate-500">{t('shearForce', lang)}</td>
                    <td className="py-2 font-mono text-end font-medium">{shearForce} kN</td>
                  </tr>
                  {connectionCategory === 'moment' && (
                  <tr className="border-b border-slate-200">
                    <td className="py-2 text-slate-500">{t('momentForce', lang)}</td>
                    <td className="py-2 font-mono text-end font-medium">{momentForce} kN.m</td>
                  </tr>
                  )}
                  <tr className="border-b border-slate-200">
                    <td className="py-2 text-slate-500">{t('materialFu', lang)}</td>
                    <td className="py-2 font-mono text-end font-medium">{materials.find(m => m.id === materialId)?.fu} MPa</td>
                  </tr>
                  {fasteningMethod === 'bolted' ? (
                    <tr className="border-b border-slate-200">
                      <td className="py-2 text-slate-500">{t('boltSpec', lang)}</td>
                      <td className="py-2 font-mono text-end font-medium">{boltStandard} Gr {boltGrade}</td>
                    </tr>
                  ) : (
                    <tr className="border-b border-slate-200">
                      <td className="py-2 text-slate-500">{t('electrodeSpec', lang)}</td>
                      <td className="py-2 font-mono text-end font-medium">{electrodes.find(e => e.id === electrodeId)?.name}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Design Checks List */}
          <div className="flex-1 p-6 flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-blue-500" />
                {t('results', lang)}
              </h2>
              {results.isPass ? (
                <span className="text-[11px] bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-bold uppercase border border-emerald-200 tracking-widest">{t('passed', lang)}</span>
              ) : (
                <span className="text-[11px] bg-rose-100 text-rose-700 px-3 py-1 rounded-full font-bold uppercase border border-rose-200 tracking-widest">{t('failed', lang)}</span>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              {results.messages.map((msg, idx) => {
                const capacityStr = msg.text.match(/phi\*Rn = ([\d.]+) kN/)?.[1] || "0";
                const capacity = parseFloat(capacityStr);
                const vuStr = msg.text.match(/Vu = ([\d.]+) kN/)?.[1] || shearForce.toString();
                const vu = parseFloat(vuStr);
                const ratio = capacity > 0 ? (vu / capacity) : 0;
                const ratioPercent = Math.min(ratio * 100, 100);
                
                const titleMap: Record<string, string> = {
                  max_shear: 'Maximum Beam Web Shear',
                  protrusion: 'Angle Protrusion Check',
                  angle_shear_yield: 'Angle Shear Yielding',
                  geom: 'Geometric Checks',
                  bolt_shear: 'Bolt Shear Capacity',
                  angle_bearing: 'Angle Bearing Capacity',
                  beam_bearing: 'Beam Web Bearing Capacity',
                  col_bearing: 'Column Flange Bearing',
                  block_shear: 'Angle Block Shear',
                  bw_block_shear: 'Beam Web Block Shear',
                  weld_size_limits: 'Weld Size Limits',
                  weld_base_metal: 'Weld Base Metal Check',
                  weld_beam_stress: 'Weld Stress (Beam Web)',
                  weld_col_stress: 'Weld Stress (Column)',
                  weld_return: 'Weld End Returns'
                };
                const title_en = titleMap[msg.id] || msg.id;
                const titleMapFa: Record<string, string> = {
                  max_shear: 'حداکثر برش جان تیر',
                  protrusion: 'کنترل بیرون زدگی',
                  angle_shear_yield: 'ظرفیت برشی نبشی',
                  geom: 'کنترل های هندسی',
                  bolt_shear: 'ظرفیت برشی پیچ ها',
                  angle_bearing: 'ظرفیت اتکایی نبشی',
                  beam_bearing: 'ظرفیت اتکایی جان تیر',
                  col_bearing: 'ظرفیت اتکایی بال ستون',
                  block_shear: 'ظرفیت بلوک برشی نبشی',
                  bw_block_shear: 'ظرفیت بلوک برشی جان تیر',
                  weld_size_limits: 'محدودیت بعد جوش',
                  weld_base_metal: 'کنترل فلز پایه',
                  weld_beam_stress: 'تنش جوش به جان تیر',
                  weld_col_stress: 'تنش جوش به ستون',
                  weld_return: 'طول برگشت جوش'
                };
                const title_fa = titleMapFa[msg.id] || title_en;
                const title = lang === 'fa' ? title_fa : title_en;
                
                return (
                  <div key={idx} className="space-y-2 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between text-xs items-center">
                      <span className="text-slate-700 font-medium">{title}</span>
                      <span className="font-mono font-bold text-slate-800">{capacity.toFixed(1)} kN</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className={`h-full ${ratio > 1 ? 'bg-rose-500' : (ratio > 0.8 ? 'bg-amber-500' : 'bg-emerald-500')}`} style={{ width: `${ratioPercent}%` }}></div>
                    </div>
                    <div className="flex justify-between items-center text-[10px]">
                      <span className={`uppercase font-bold ${msg.isPass ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {msg.isPass ? 'OK' : 'FAIL'}
                      </span>
                      <span className="text-slate-400 font-mono tracking-wider" dir="ltr">
                        UR: {ratio.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ROW 3: Calculation Report & DXF */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-slate-500" />
              {t('calculationLog', lang)}
            </h2>
            <button 
              onClick={handleDownloadDXF}
              className="px-4 py-2 text-xs font-bold transition-colors bg-blue-600 text-white hover:bg-blue-700 rounded flex items-center gap-2 uppercase tracking-widest shadow-sm"
            >
              <Download className="w-4 h-4" /> Download DXF
            </button>
          </div>
          <div className="p-4 md:p-8 overflow-x-auto">
            <CalculationReport result={results} input={calcInput} lang={lang} />
          </div>
        </div>

      </main>"""

content = content.replace(old_main, new_main)

# Make sure BookOpen and CheckCircle2 are imported
if "BookOpen" not in content:
    content = content.replace("import { Download, Check, X, FileDown, Layers, FileCode2, History, Settings, LogOut, Trash2 } from 'lucide-react';", "import { Download, Check, X, FileDown, Layers, FileCode2, History, Settings, LogOut, Trash2, CheckCircle2, BookOpen } from 'lucide-react';")

with open('src/App.tsx', 'w') as f:
    f.write(content)

print("Replaced main block")
