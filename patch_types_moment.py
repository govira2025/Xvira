import re

with open('src/types_moment.ts', 'r') as f:
    content = f.read()

if "designCode:" not in content:
    content = content.replace("designMethod:", "designCode: 'AISC' | 'INBC';\n  designMethod:")

with open('src/types_moment.ts', 'w') as f:
    f.write(content)

