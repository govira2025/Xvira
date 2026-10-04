import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fields to disable
targets = [
    r'(<select\s+value=\{boltStandard\}\s+onChange=\{[\s\S]*?className=\{)inputClass(\})',
    r'(<select\s+value=\{boltGrade\}\s+onChange=\{[\s\S]*?className=\{)inputClass(\})',
]

replacement = r'\1`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}` disabled={appMode === "design" || (boltStandard === "EN14399-4" && "\1" === "<select value={boltGrade}")}\2'

for target in targets:
    # Just do simple replace for these two
    pass

