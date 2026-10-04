import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

content = content.replace("let label = type;", "let label: string = type;")

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)

