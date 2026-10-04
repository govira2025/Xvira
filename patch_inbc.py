import re

# 1. Update types.ts
with open('src/types.ts', 'r') as f:
    content = f.read()

if "export type DesignCode" not in content:
    content = content.replace("export type DesignMethod", "export type DesignCode = 'AISC' | 'INBC';\nexport type DesignMethod")

with open('src/types.ts', 'w') as f:
    f.write(content)

# 2. Update store.ts
with open('src/store.ts', 'r') as f:
    store = f.read()

if "designCode:" not in store:
    store = store.replace("designMethod: DesignMethod;", "designCode: DesignCode; setDesignCode: (v: DesignCode) => void;\n  designMethod: DesignMethod;")
    store = store.replace("designMethod: 'LRFD',", "designCode: 'AISC',\n  setDesignCode: (v) => set({ designCode: v }),\n  designMethod: 'LRFD',")

with open('src/store.ts', 'w') as f:
    f.write(store)

# 3. Update data.ts
with open('src/data.ts', 'r') as f:
    data = f.read()

st_materials = """
  { id: 'st37', name: 'ST37 (S235)', fy: 235, fu: 360, ry: 1.5, rt: 1.2 },
  { id: 'st44', name: 'ST44 (S275)', fy: 275, fu: 430, ry: 1.5, rt: 1.2 },
  { id: 'st52', name: 'ST52 (S355)', fy: 355, fu: 490, ry: 1.1, rt: 1.1 },
"""
if "ST37" not in data:
    data = data.replace("export const materials: Material[] = [", "export const materials: Material[] = [" + st_materials)

with open('src/data.ts', 'w') as f:
    f.write(data)

