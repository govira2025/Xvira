import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Remove connectionFamily and fasteningMethod from dependencies of handleAutoDesign useEffect
old_deps = """
  }, [
    appMode, shearForce, designMethod, fasteningMethod, columnProfileId, beamProfileId, 
    threadsCondition, beamCopeType, copeDetails.length, copeDetails.depth,
    materialId, boltStandard, boltGrade, electrodeId, angleFamily, connectionFamily
  ]);
"""
new_deps = """
  }, [
    appMode, shearForce, designMethod, columnProfileId, beamProfileId, 
    threadsCondition, beamCopeType, copeDetails.length, copeDetails.depth,
    materialId, electrodeId, angleFamily
  ]);
"""
content = content.replace(old_deps.strip(), new_deps.strip())

# Where to put the autoDesignMsg?
# Near the DESIGN SUMMARY
banner_code = """
              <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
                DESIGN SUMMARY
              </div>
              
              {appMode === 'design' && autoDesignMsg && (
                <div className={`mb-4 p-3 rounded-md text-xs font-medium ${autoDesignMsg.type === 'success' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' : autoDesignMsg.type === 'warning' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-rose-100 text-rose-800 border border-rose-200'}`}>
                  {autoDesignMsg.text}
                </div>
              )}
"""

content = re.sub(
    r'<div className="text-\[10px\] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">\s*DESIGN SUMMARY\s*</div>',
    banner_code.strip(),
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)

