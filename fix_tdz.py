import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Extract the lines to move
lines_to_move = """  const boltStandards = Array.from(new Set(bolts.map(b => b.standard)));
  const boltGrades = Array.from(new Set(bolts.filter(b => b.standard === boltStandard).map(b => b.grade)));
  const boltDiameters = Array.from(new Set(bolts.filter(b => b.standard === boltStandard && b.grade === boltGrade).map(b => b.diameter)));"""

# Remove them from the current location
content = content.replace(lines_to_move + "\n\n  const {\n", "  const {\n")
content = content.replace(lines_to_move + "\n  const {\n", "  const {\n")

# Insert them after useAppStore();
target = "} = useAppStore();"
replacement = target + "\n\n" + lines_to_move

content = content.replace(target, replacement)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
