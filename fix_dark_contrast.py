import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fix common dark mode contrast issues:
# e.g. text-slate-800 dark:text-slate-200 etc.

# Input labels
content = content.replace("text-slate-800 dark:text-slate-800", "text-slate-800 dark:text-slate-200")
content = content.replace("text-slate-500 uppercase", "text-slate-500 dark:text-slate-400 uppercase")
content = content.replace("text-[10px] font-bold text-slate-400 dark:text-slate-500", "text-[10px] font-bold text-slate-500 dark:text-slate-400")

# Section headers
content = content.replace("text-slate-800 uppercase", "text-slate-800 dark:text-slate-200 uppercase")

# Result text
content = content.replace("text-slate-700 dark:text-slate-300", "text-slate-700 dark:text-slate-200")
content = content.replace("text-slate-600 dark:text-slate-400", "text-slate-600 dark:text-slate-300")
content = content.replace("text-slate-800 font-bold", "text-slate-800 dark:text-slate-100 font-bold")

with open('src/App.tsx', 'w') as f:
    f.write(content)

