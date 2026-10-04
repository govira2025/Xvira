import re
with open('src/locales.ts', 'r') as f:
    content = f.read()

content = content.replace("SteelJoint Pro", "Xvira")

with open('src/locales.ts', 'w') as f:
    f.write(content)
