const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

// 1. Add import for ProfileDropdown and Moon/Sun icons
if (!code.includes("import ProfileDropdown")) {
  code = code.replace("import { Cpu,", "import { Cpu, Moon, Sun,");
  code = code.replace("import CalculationReport", "import ProfileDropdown from './components/ProfileDropdown';\nimport CalculationReport");
}

// 2. Add darkMode state
if (!code.includes("const [isDarkMode")) {
  code = code.replace("const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);", 
    "const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);\n  const [isDarkMode, setIsDarkMode] = useState(false);\n  useEffect(() => {\n    if (isDarkMode) document.documentElement.classList.add('dark');\n    else document.documentElement.classList.remove('dark');\n  }, [isDarkMode]);");
}

// 3. Add Dark Mode toggle in header
const headerTarget = `<button onClick={() => setShowSettings(true)} className="p-1.5 bg-white text-slate-500 rounded-md border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm">`;
const headerReplace = `<button onClick={() => setIsDarkMode(!isDarkMode)} className="p-1.5 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm">
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button onClick={() => setShowSettings(true)} className="p-1.5 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-sm">`;
code = code.replace(headerTarget, headerReplace);

// 4. Update the layout classes for Dark Mode support (body, panels)
code = code.replace(`className="h-screen flex flex-col bg-slate-50/50 text-slate-900 font-sans overflow-hidden"`, 
                    `className="h-screen flex flex-col bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden transition-colors"`);

code = code.replace(`className="h-16 bg-white flex items-center justify-between px-6 border-b border-slate-200 shrink-0 shadow-sm z-20"`, 
                    `className="h-16 bg-white dark:bg-slate-900 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 shrink-0 shadow-sm z-20 transition-colors"`);

code = code.replace(`className="w-80 bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 shadow-sm"`, 
                    `className="w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 shadow-sm transition-colors"`);

code = code.replace(`className="w-80 bg-white border-l border-slate-200 flex flex-col shrink-0"`, 
                    `className="w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-colors"`);

// 5. Replace column select
const colSelectTarget = `<select 
                        value={columnProfileId} 
                        onChange={(e) => setColumnProfileId(e.target.value)}
                        className={inputClass}
                        dir="ltr"
                      >
                        {colProfiles.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>`;
const colSelectReplace = `<ProfileDropdown value={columnProfileId} onChange={setColumnProfileId} options={colProfiles} />`;
code = code.replace(colSelectTarget, colSelectReplace);

// 6. Replace beam select
const beamSelectTarget = `<select 
                      value={beamProfileId} 
                      onChange={(e) => setBeamProfileId(e.target.value)}
                      className={inputClass}
                      dir="ltr"
                    >
                      {beamProfiles.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>`;
const beamSelectReplace = `<ProfileDropdown value={beamProfileId} onChange={setBeamProfileId} options={beamProfiles} />`;
code = code.replace(beamSelectTarget, beamSelectReplace);

// 7. Replace angle select
const angleSelectTarget = `<select 
                        value={angleProfileId} 
                        onChange={(e) => setAngleProfileId(e.target.value)}
                        className={\`\${inputClass} \${appMode === 'design' ? 'opacity-50 cursor-not-allowed' : ''}\`}
                        dir="ltr"
                        disabled={appMode === 'design'}
                      >
                        {angleProfiles.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>`;
const angleSelectReplace = `<ProfileDropdown value={angleProfileId} onChange={setAngleProfileId} options={angleProfiles} disabled={appMode === 'design'} />`;
code = code.replace(angleSelectTarget, angleSelectReplace);

// 8. Replace plate select
const plateSelectTarget = `<select 
                      value={plateProfileId} 
                      onChange={(e) => setPlateProfileId(e.target.value)}
                      className={inputClass}
                      dir="ltr"
                    >
                      {plateProfiles.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>`;
const plateSelectReplace = `<ProfileDropdown value={plateProfileId} onChange={setPlateProfileId} options={plateProfiles} />`;
code = code.replace(plateSelectTarget, plateSelectReplace);

// 9. Also fix inputClass to have dark mode variations
const inputClassTarget = `const inputClass = 'w-full border border-slate-200 rounded-md p-2 text-sm bg-white text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:border-slate-800 focus:ring-slate-800 transition-all duration-200';`;
const inputClassReplace = `const inputClass = 'w-full border border-slate-200 dark:border-slate-700 rounded-md p-2 text-sm bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:border-slate-800 dark:focus:border-slate-400 focus:ring-slate-800 dark:focus:ring-slate-400 transition-all duration-200';`;
code = code.replace(inputClassTarget, inputClassReplace);

const sectionContainerTarget = `const sectionContainerClass = 'p-5 border-b border-slate-200/60 bg-white/50';`;
const sectionContainerReplace = `const sectionContainerClass = 'p-5 border-b border-slate-200/60 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50';`;
code = code.replace(sectionContainerTarget, sectionContainerReplace);

fs.writeFileSync('src/App.tsx', code);
