import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

# Add `const colors = useAppStore(state => state.colors);` inside the component
old_state = "const [isGenerating, setIsGenerating] = useState(false);"
new_state = """const [isGenerating, setIsGenerating] = useState(false);
  const colors = useAppStore(state => state.colors);"""

content = content.replace(old_state, new_state)

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)

