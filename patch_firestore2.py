import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fix the side-effects of proj.input. regex
content = content.replace("const input = typeof proj.input === 'string' ? JSON.parse(proj.input) : proj.input;", "const input = typeof project.input === 'string' ? JSON.parse(project.input) : project.input;")
# Oops, the regex was global. Let me just undo the global replace.
