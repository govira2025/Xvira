import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

import_str = "import ConnectionDetailing from './ConnectionDetailing';"
if import_str in content and "import Connection2D" not in content:
    content = content.replace(import_str, import_str + "\nimport Connection2D from './Connection2D';")

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)

