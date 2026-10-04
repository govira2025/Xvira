import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

replacement = """
  const [autoDesignMsg, setAutoDesignMsg] = useState<{type: 'success' | 'warning' | 'error', text: string} | null>(null);
  const isDesigning = useRef(false);

  const handleAutoDesign = () => {
    if (isDesigning.current) return;
    isDesigning.current = true;
    
    const optimized = optimizeConnection(calcInput, angleFamily, lang);
    if (optimized) {
      if (optimized.switchedFamily) setConnectionFamily(optimized.switchedFamily);
      if (optimized.switchedFastening) setFasteningMethod(optimized.switchedFastening);
      
      const conf = optimized.config;
      if (conf.angleProfile) setAngleProfileId(conf.angleProfile.id);
      if (conf.plateProfile) setPlateProfileId(conf.plateProfile.id);
      if (conf.bolt) { setBoltStandard(conf.bolt.standard); setBoltGrade(conf.bolt.grade); setBoltDiameter(conf.bolt.diameter); }
      if (conf.boltRows) setBoltRows(conf.boltRows);
      if (conf.boltCols) setBoltCols(conf.boltCols);
      if (conf.weldSize) setWeldSize(conf.weldSize);
      if (conf.weldLength) setWeldLength(conf.weldLength);
      
      if (optimized.isPass) {
         if (optimized.switchedFamily || optimized.switchedFastening) {
            setAutoDesignMsg({type: 'warning', text: t('autoSwitched', lang)});
         } else {
            setAutoDesignMsg({type: 'success', text: t('autoSuccess', lang)});
         }
      } else {
         setAutoDesignMsg({type: 'error', text: t('autoFailed', lang)});
      }
    }
    
    setTimeout(() => { isDesigning.current = false; }, 100);
  };
"""

content = re.sub(
    r'const handleAutoDesign = \(\) => \{[\s\S]*?\}\s*;\s*',
    replacement,
    content
)

# We also need to add useRef and useState if not there
if "import React, { useState, useEffect, useMemo" in content:
    content = content.replace("import React, { useState, useEffect, useMemo", "import React, { useState, useEffect, useMemo, useRef")
elif "import React, { useState, useEffect, useRef, useMemo" not in content:
    content = content.replace("import React, { useState, useEffect", "import React, { useState, useEffect, useRef")

with open('src/App.tsx', 'w') as f:
    f.write(content)

