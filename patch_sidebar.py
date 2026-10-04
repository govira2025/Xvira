import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

content = content.replace("boltType, setBoltType, ", "")

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
