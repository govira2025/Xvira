import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Replace the opening tag
old_aside = '<aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 overflow-y-auto shrink-0 p-3 pb-10 min-h-0 custom-scrollbar">'
new_aside = '<aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 flex flex-col shrink-0">\n      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">'

content = content.replace(old_aside, new_aside)

# Find the closing tag of aside and insert a spacer and the closing div
content = content.replace('</aside>', '        <div className="h-20 shrink-0"></div>\n      </div>\n    </aside>')

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
