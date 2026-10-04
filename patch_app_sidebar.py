import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add import
import_stmt = "import { Sidebar } from './components/Sidebar';\n"
if "import { Sidebar }" not in content:
    content = content.replace("import CalculationReport", import_stmt + "import CalculationReport")

# Find aside block
start_tag = '<aside className="w-80'
end_tag = '</aside>'

start_idx = content.find(start_tag)
end_idx = content.find(end_tag, start_idx) + len(end_tag)

if start_idx != -1 and end_idx != -1:
    content = content[:start_idx] + "<Sidebar />" + content[end_idx:]

with open('src/App.tsx', 'w') as f:
    f.write(content)
