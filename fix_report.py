import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

# Replace absolute inset-0
content = content.replace('className="absolute inset-0 overflow-y-auto bg-white flex flex-col"', 'className="w-full bg-white flex flex-col"')

# Also remove the sticky top header of the report since we now have a header in App.tsx
# Or keep it but it won't be sticky to the top of the viewport unless it's relative to window
# Let's just remove absolute inset-0

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)
