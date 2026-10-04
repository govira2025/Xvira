import re

with open('src/main.tsx', 'r') as f:
    content = f.read()

content = content.replace("import { ClerkProvider } from '@clerk/clerk-react';", "")
content = content.replace("const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;", "")
content = content.replace("if (!PUBLISHABLE_KEY) {", "if (false) {")
content = content.replace("<ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl=\"/\">", "")
content = content.replace("</ClerkProvider>", "")

with open('src/main.tsx', 'w') as f:
    f.write(content)
