import re

with open('src/components/Sidebar.tsx', 'r') as f:
    sidebar = f.read()

sidebar = sidebar.replace(
    '<aside className="w-80 bg-slate-50/50 dark:bg-slate-950/50 border-e border-slate-200 dark:border-slate-800 flex flex-col shrink-0">',
    '<aside className="w-full h-full bg-slate-50/50 dark:bg-slate-950/50 flex flex-col shrink-0">'
)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(sidebar)

with open('src/App.tsx', 'r') as f:
    app = f.read()

# Fix logo direction
app = app.replace(
    '<div className="flex items-center gap-4">\n          <div className="w-10 h-10 rounded',
    '<div className="flex items-center gap-4" dir="ltr">\n          <div className="w-10 h-10 rounded'
)

# Fix Row 1 Height
app = app.replace(
    '<div className="flex flex-col xl:flex-row gap-6 min-h-[700px] flex-1 shrink-0">',
    '<div className="flex flex-col xl:flex-row gap-6 h-[600px] xl:h-[680px] shrink-0">'
)

# Fix Sidebar width wrapper
app = app.replace(
    '<div className="w-full xl:w-[320px] shrink-0 bg-white shadow-sm border border-slate-300 rounded-xl overflow-hidden flex flex-col">',
    '<div className="w-full xl:w-[350px] shrink-0 bg-white shadow-sm border border-slate-300 rounded-xl overflow-hidden flex flex-col">'
)

with open('src/App.tsx', 'w') as f:
    f.write(app)

