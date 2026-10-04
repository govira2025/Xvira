with open('src/App.tsx', 'r') as f:
    content = f.read()

old = '<aside className="w-80 bg-white border-s border-slate-200 dark:bg-slate-900 dark:border-slate-800 flex flex-col shrink-0">'
new = '<aside className="w-80 bg-white border-s border-slate-200 dark:bg-slate-900 dark:border-slate-800 flex flex-col shrink-0 min-h-0">'

content = content.replace(old, new)

with open('src/App.tsx', 'w') as f:
    f.write(content)
