import re

with open('src/types.ts', 'r') as f:
    content = f.read()

if "designCode?: DesignCode" not in content:
    content = content.replace("designMethod: DesignMethod;", "designCode?: DesignCode;\n  designMethod: DesignMethod;")

with open('src/types.ts', 'w') as f:
    f.write(content)

with open('src/App.tsx', 'r') as f:
    app = f.read()

# Update the useAppStore to pull designCode
if "designCode, setDesignCode" not in app:
    app = app.replace("designMethod, setDesignMethod", "designCode, setDesignCode, designMethod, setDesignMethod")

# When constructing the input object
app = app.replace("designMethod,", "designCode,\n      designMethod,")

# When loading a project
app = app.replace("if (project.input.designMethod)", "if (project.input.designCode) setDesignCode(project.input.designCode);\n    if (project.input.designMethod)")

with open('src/App.tsx', 'w') as f:
    f.write(app)

