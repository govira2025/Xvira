import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace header
old_header = """          <h1 className="text-lg font-bold tracking-tight uppercase">
            {t('appTitle', lang)} <span className="text-blue-400 font-normal text-sm">v3.5</span>
          </h1>"""
new_header = """          <h1 className="text-xl font-bold tracking-tight uppercase flex items-center">
            <span style={{color: '#2F4F4F'}}>X</span><span style={{color: '#caa14c'}}>vira</span>
            <span className="text-blue-400 font-normal text-xs ml-2">v3.5</span>
          </h1>"""
content = content.replace(old_header, new_header)

# Replace footer Project
content = content.replace("Project: SteelJoint-C14-V2", "Project: Xvira-C14-V2")

with open('src/App.tsx', 'w') as f:
    f.write(content)
