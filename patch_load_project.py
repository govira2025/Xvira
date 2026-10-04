import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add moment connection parameters to loadProject
old_load_logic = "if (project.input.appMode) setAppMode(project.input.appMode);"
new_load_logic = """if (project.input.appMode) setAppMode(project.input.appMode);
    if ((project.input as any).connectionCategory) setConnectionCategory((project.input as any).connectionCategory);
    if ((project.input as any).momentConnectionType) setMomentConnectionType((project.input as any).momentConnectionType);
    if ((project.input as any).momentForce !== undefined) setMomentForce((project.input as any).momentForce);
    if ((project.input as any).axialForce !== undefined) setAxialForce((project.input as any).axialForce);"""

content = content.replace(old_load_logic, new_load_logic)

with open('src/App.tsx', 'w') as f:
    f.write(content)

