import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

if "import { calculateMomentConnection }" not in content:
    content = content.replace("import { calculateConnection } from './calculator';", "import { calculateConnection } from './calculator';\nimport { calculateMomentConnection } from './calculator_moment';")

results_code = """
  const results = useMemo(() => {
    if (connectionCategory === 'moment') {
       return calculateMomentConnection({
          connectionType: momentConnectionType,
          columnProfile: columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0],
          beamProfile: beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0],
          moment: momentForce,
          shear: shearForce,
          axial: axialForce,
          designMethod: designMethod,
          isSeismic: false,
          materialYield: Number(materials.find(m => m.id === materialId)?.fy) || 345,
          materialUltimate: Number(materials.find(m => m.id === materialId)?.fu) || 450
       }, lang);
    }
    return calculateConnection(calcInput, lang);
  }, [calcInput, lang, connectionCategory, momentConnectionType, momentForce, shearForce, axialForce, designMethod, columnProfileId, beamProfileId, materialId]);
"""

content = re.sub(
    r'const results = useMemo\(\(\) => calculateConnection\(calcInput, lang\), \[calcInput, lang\]\);',
    results_code.strip(),
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
