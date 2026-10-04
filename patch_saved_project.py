import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace `input: Omit<...` with `input: any;`
pattern = r"input: Omit<CalcInput, 'columnProfile' \| 'beamProfile' \| 'angleProfile' \| 'plateProfile' \| 'material' \| 'bolt' \| 'electrode'> & \{[^}]+\};"
content = re.sub(pattern, "input: any;", content)

with open('src/App.tsx', 'w') as f:
    f.write(content)

