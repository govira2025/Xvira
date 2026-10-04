with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Fix imports
content = content.replace("boltStandards, boltGrades, boltDiameters,", "bolts,")

# Add generation of bolt options inside the component
gen_code = """  const {
"""
replacement = """  const boltStandards = Array.from(new Set(bolts.map(b => b.standard)));
  const boltGrades = Array.from(new Set(bolts.filter(b => b.standard === boltStandard).map(b => b.grade)));
  const boltDiameters = Array.from(new Set(bolts.filter(b => b.standard === boltStandard && b.grade === boltGrade).map(b => b.diameter)));

  const {"""

content = content.replace(gen_code, replacement)

# Replace the incorrect boltGrades mapping
content = content.replace("{boltGrades[boltStandard as keyof typeof boltGrades].map(g => <option key={g} value={g}>{g}</option>)}", "{boltGrades.map((g: any) => <option key={g} value={g}>{g}</option>)}")

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
