import re

with open('src/store.ts', 'r') as f:
    content = f.read()

# Add persist import
if 'import { persist }' not in content:
    content = content.replace("import { create } from 'zustand';", "import { create } from 'zustand';\nimport { persist } from 'zustand/middleware';")

# Add DesignCode to types import
content = re.sub(r"ThemeColor \} from './types';", "ThemeColor, DesignCode } from './types';", content)

# Wrap the create call with persist
# create<AppState>((set) => ({ ... })) -> create<AppState>()(persist((set) => ({ ... }), { name: 'steeljoint-storage' }))
if 'persist(' not in content:
    content = re.sub(r'create<AppState>\(\(set\) => \(\{', 'create<AppState>()(persist((set) => ({', content)
    # The last `}));` is the end of the store.
    content = re.sub(r'\}\)\);\s*$', '}), { name: "steeljoint-storage" }));\n', content)

with open('src/store.ts', 'w') as f:
    f.write(content)

