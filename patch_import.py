import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("import React, { useState, useMemo, useEffect, Suspense }", "import React, { useState, useMemo, useEffect, Suspense, useRef }")

with open('src/App.tsx', 'w') as f:
    f.write(content)
