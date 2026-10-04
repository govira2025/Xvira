import re
with open('metadata.json', 'r') as f:
    content = f.read()

content = content.replace("SteelJoint Pro", "Xvira")

with open('metadata.json', 'w') as f:
    f.write(content)
