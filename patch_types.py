import re

with open('src/types.ts', 'r') as f:
    content = f.read()

if "ConnectionCategory" not in content:
    content = "export type ConnectionCategory = 'shear' | 'moment';\n" + content

with open('src/types.ts', 'w') as f:
    f.write(content)
