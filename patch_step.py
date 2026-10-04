import re

with open('src/components/CalculationReport.tsx', 'r') as f:
    content = f.read()

content = content.replace('{step.title}', '{applyCode(step.title)}')
content = content.replace('{step.description}', '{applyCode(step.description)}')
content = content.replace('{step.codeReference}', '{applyCode(step.codeReference)}')

with open('src/components/CalculationReport.tsx', 'w') as f:
    f.write(content)

