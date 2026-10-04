import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Replace the lucide-react import
old_import = "import { Download, Cpu, Settings, Save, FolderOpen, X, Check, Palette, Type, Trash2 } from 'lucide-react';"
new_import = "import { Download, Cpu, Settings, Save, FolderOpen, X, Check, Palette, Type, Trash2, CheckCircle2, BookOpen } from 'lucide-react';"

if old_import in content:
    content = content.replace(old_import, new_import)
else:
    # Fallback using regex just in case
    content = re.sub(r"import \{([^}]+)\} from 'lucide-react';", r"import {\1, CheckCircle2, BookOpen} from 'lucide-react';", content)

with open('src/App.tsx', 'w') as f:
    f.write(content)
