import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

# I see in CalculationReport:
# <Connection2D input={input} />
# I need to change it to:
# <Connection2D input={input} lang={lang} colors={useAppStore(state => state.colors)} />
# Let's import useAppStore if it's not there.

if "import { useAppStore }" not in content:
    content = content.replace("import React", "import { useAppStore } from '../store';\nimport React")

content = content.replace("<Connection2D input={input} />", "<Connection2D input={input} lang={lang} colors={useAppStore(state => state.colors)} />")

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)

