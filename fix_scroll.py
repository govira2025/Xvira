with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

old_aside = '<aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shrink-0 p-3">'
new_aside = '<aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 flex flex-col overflow-y-auto shrink-0 p-3 h-full min-h-0 custom-scrollbar">'

content = content.replace(old_aside, new_aside)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
