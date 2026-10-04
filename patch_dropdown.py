import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Make sure EndPlate is a selectable option
# MomentConnectionType is probably 'BFP' | 'WUF-W'
# Check line 504 and 507
content = content.replace('<option value="WUF-W">WUF-W (Welded Unreinforced Flange)</option>', 
                          '<option value="WUF-W">WUF-W (Welded Unreinforced Flange)</option>\n                    <option value="EndPlate">Extended End-Plate (4-Bolt)</option>')

with open('src/App.tsx', 'w') as f:
    f.write(content)
