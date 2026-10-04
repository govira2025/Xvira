import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add Clerk SignInButton to header
header_auth = """
          <div className="flex gap-2">
            {!isSignedIn ? (
                <SignInButton mode="modal">
                    <button className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-medium hover:bg-slate-700">Sign In</button>
                </SignInButton>
            ) : (
                <UserButton afterSignOutUrl="/"/>
            )}
            <button 
"""

content = content.replace("""
          <div className="flex gap-2">
            <UserButton />
            <button 
""", header_auth)

# Add SignInButton import
if "SignInButton" not in content:
    content = content.replace("useAuth, UserButton", "useAuth, UserButton, SignInButton")

with open('src/App.tsx', 'w') as f:
    f.write(content)
