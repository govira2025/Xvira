import re

with open('src/App.tsx', 'r') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}`}' in line and 'dir="ltr"' in lines[i+1] and 'className=' in lines[i+2]:
        lines[i] = '' # clear the first className line

with open('src/App.tsx', 'w') as f:
    f.writelines(lines)

