import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fix the fixed height constraint which might cause scrolling issues
content = content.replace('h-[700px] shrink-0', 'min-h-[700px] flex-1 shrink-0')
# Update the main container to ensure proper flex behavior
content = content.replace('<main className="flex-1 overflow-y-auto bg-slate-200 p-4 md:p-6 space-y-6">', '<main className="flex-1 overflow-y-auto bg-slate-100 p-4 md:p-6 space-y-6 flex flex-col">')


with open('src/App.tsx', 'w') as f:
    f.write(content)
