import re

with open('src/data.ts', 'r') as f:
    code = f.read()

# Replace the specific syntax issue
code = code.replace("];\n  { id: 'unp140'", ",\n  { id: 'unp140'")

with open('src/data.ts', 'w') as f:
    f.write(code)
