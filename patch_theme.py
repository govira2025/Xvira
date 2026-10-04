import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace hardcoded blue classes with dynamic ones based on themeColor
# First, insert a helper function near the top of the component or outside.

helper = """
const getThemeClasses = (themeColor: string, isActive: boolean) => {
  if (!isActive) return 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 opacity-70 hover:opacity-100';
  switch (themeColor) {
    case 'slate': return 'bg-slate-100 dark:bg-slate-800/80 border-slate-300 dark:border-slate-500 text-slate-800 dark:text-slate-200';
    case 'emerald': return 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-500/50 text-emerald-700 dark:text-emerald-300';
    case 'orange': return 'bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-500/50 text-orange-700 dark:text-orange-300';
    case 'blue':
    default: return 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-500/50 text-blue-700 dark:text-blue-300';
  }
};

const getPrimaryButtonClasses = (themeColor: string) => {
  switch (themeColor) {
    case 'slate': return 'bg-slate-700 hover:bg-slate-600 text-white';
    case 'emerald': return 'bg-emerald-600 hover:bg-emerald-500 text-white';
    case 'orange': return 'bg-orange-600 hover:bg-orange-500 text-white';
    case 'blue':
    default: return 'bg-blue-600 hover:bg-blue-500 text-white';
  }
};

const getPrimaryBadgeClasses = (themeColor: string) => {
  switch (themeColor) {
    case 'slate': return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700';
    case 'emerald': return 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-900/70';
    case 'orange': return 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 hover:bg-orange-200 dark:hover:bg-orange-900/70';
    case 'blue':
    default: return 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/70';
  }
};
"""

if "const getThemeClasses =" not in content:
    content = content.replace("export default function App() {", helper + "\nexport default function App() {")


# Now replace all specific toggle buttons
toggles_to_replace = [
    (r"`py-1\.5 text-xs font-medium rounded border \$\{designMethod === 'LRFD' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designMethod === 'LRFD')}`"),
    (r"`py-1\.5 text-xs font-medium rounded border \$\{designMethod === 'ASD' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, designMethod === 'ASD')}`"),
    (r"`py-1\.5 text-xs font-medium rounded border \$\{fasteningMethod === 'bolted' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, fasteningMethod === 'bolted')}`"),
    (r"`py-1\.5 text-xs font-medium rounded border \$\{fasteningMethod === 'welded' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, fasteningMethod === 'welded')}`"),
    (r"`py-1\.5 text-xs font-medium rounded border \$\{shearForceMode === 'manual' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'manual')}`"),
    (r"`py-1\.5 text-xs font-medium rounded border \$\{shearForceMode === 'max_capacity' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 opacity-70 hover:opacity-100'\}`", 
     r"`py-1.5 text-xs font-medium rounded border ${getThemeClasses(themeColor, shearForceMode === 'max_capacity')}`"),
    (r"`py-1 text-\[10px\] font-medium rounded border \$\{colCategory === 'standard' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'\}`", 
     r"`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'standard')}`"),
    (r"`py-1 text-\[10px\] font-medium rounded border \$\{colCategory === 'built-up' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'\}`", 
     r"`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, colCategory === 'built-up')}`"),
    (r"`py-1 text-\[10px\] font-medium rounded border \$\{beamCategory === 'standard' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'\}`", 
     r"`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'standard')}`"),
    (r"`py-1 text-\[10px\] font-medium rounded border \$\{beamCategory === 'built-up' \? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'\}`", 
     r"`py-1 text-[10px] font-medium rounded border ${getThemeClasses(themeColor, beamCategory === 'built-up')}`"),
    
    # Progress bar
    (r"`h-full \$\{ratio > 1 \? 'bg-red-500' : \(ratio > 0\.8 \? 'bg-amber-500' : 'bg-blue-500'\)\}`", 
     r"`h-full ${ratio > 1 ? 'bg-red-500 dark:bg-red-600' : (ratio > 0.8 ? 'bg-amber-500 dark:bg-amber-600' : (themeColor === 'emerald' ? 'bg-emerald-500' : themeColor === 'orange' ? 'bg-orange-500' : themeColor === 'slate' ? 'bg-slate-500' : 'bg-blue-500'))}`"),
    
    # Header Icon background
    (r'className="bg-blue-600 p-1\.5 rounded"', r'className={`${getPrimaryButtonClasses(themeColor)} p-1.5 rounded`}'),
    
    # Buttons
    (r'className="bg-blue-600 px-3 py-1 text-xs rounded hover:bg-blue-500 font-bold uppercase flex items-center gap-2"', r'className={`${getPrimaryButtonClasses(themeColor)} px-3 py-1 text-xs rounded font-bold uppercase flex items-center gap-2`}'),
    (r'className="text-xs font-bold uppercase bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"', r'className={`text-xs font-bold uppercase px-2 py-1 rounded ${getPrimaryBadgeClasses(themeColor)}`}'),
    (r'className="bg-blue-100 text-blue-700 px-3 py-1 rounded text-xs font-bold uppercase hover:bg-blue-200"', r'className={`px-3 py-1 rounded text-xs font-bold uppercase ${getPrimaryBadgeClasses(themeColor)}`}'),
]

for old, new in toggles_to_replace:
    content = re.sub(old, new, content)

with open('src/App.tsx', 'w') as f:
    f.write(content)

