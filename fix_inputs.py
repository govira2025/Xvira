import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace('className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}` disabled={appMode === "design"}}', 'className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}`} disabled={appMode === "design"}')

content = content.replace('className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}` disabled={appMode === "design"}}>', 'className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}`} disabled={appMode === "design"}>')

content = content.replace('className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}` disabled={appMode === "design"}} />', 'className={`${inputClass} ${appMode === "design" ? "opacity-50 cursor-not-allowed" : ""}`} disabled={appMode === "design"} />')

with open('src/App.tsx', 'w') as f:
    f.write(content)

