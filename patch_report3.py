import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

# Fix the hook call
content = content.replace("<Connection2D input={input} lang={lang} colors={useAppStore(state => state.colors)} />", "<Connection2D input={input} lang={lang} colors={colors} />")

if "const colors =" not in content:
    content = content.replace("const [expandedStep, setExpandedStep] = useState<number | null>(null);", "const [expandedStep, setExpandedStep] = useState<number | null>(null);\n  const colors = useAppStore(state => state.colors);")

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)

