import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Make sure useAuth from @clerk/clerk-react is imported
if "useAuth" not in content:
    content = content.replace("import React,", "import React, { useEffect, useState, useRef } from 'react';\nimport { useAuth, UserButton, SignInButton, SignUpButton } from '@clerk/clerk-react';\n")

if "UserButton" not in content:
    # Add UserButton to header next to settings
    header_controls = """          <div className="flex items-center gap-2">
            {!isSignedIn ? (
                <div className="flex gap-2">
                   <SignInButton mode="modal">
                       <button className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-medium hover:bg-slate-700">Sign In</button>
                   </SignInButton>
                </div>
            ) : (
                <UserButton />
            )}
            <button """
    content = content.replace("""          <div className="flex gap-2">\n            <button """, header_controls)

with open('src/App.tsx', 'w') as f:
    f.write(content)
