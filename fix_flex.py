with open('src/App.tsx', 'r') as f:
    content = f.read()

# Make sure main has min-h-0
if 'main className="flex flex-1 overflow-hidden min-h-0"' not in content:
    content = content.replace('main className="flex flex-1 overflow-hidden"', 'main className="flex flex-1 overflow-hidden min-h-0"')

with open('src/App.tsx', 'w') as f:
    f.write(content)
