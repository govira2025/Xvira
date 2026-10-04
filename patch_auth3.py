import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Remove Clerk imports
content = re.sub(r"import\s*\{\s*SignInButton,\s*UserButton,\s*useAuth\s*\}\s*from\s*'@clerk/clerk-react';\n?", "", content)

# Import Firebase Auth
firebase_import = """import { auth } from './firebase';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';"""
content = content.replace("import { motion } from 'framer-motion';", "import { motion } from 'framer-motion';\n" + firebase_import)

# Replace useAuth hook
content = content.replace("const { getToken, isSignedIn } = useAuth();", """  const [user, setUser] = useState<User | null>(null);
  const isSignedIn = !!user;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = () => {
    const provider = new GoogleAuthProvider();
    signInWithPopup(auth, provider).catch(console.error);
  };
""")

# Replace SignInButton and UserButton
clerk_signin_old = """                <SignInButton mode="modal">
                    <button className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-bold uppercase tracking-wider hover:bg-slate-700">{t('signIn', lang)}</button>
                </SignInButton>"""
clerk_signin_new = """                <button onClick={handleSignIn} className="px-3 py-1 bg-slate-800 text-white rounded text-xs font-bold uppercase tracking-wider hover:bg-slate-700">{t('signIn', lang)}</button>"""
content = content.replace(clerk_signin_old, clerk_signin_new)

clerk_user_old = """                <UserButton afterSignOutUrl="/"/>"""
clerk_user_new = """                <button onClick={() => signOut(auth)} className="px-3 py-1 bg-rose-600 text-white rounded text-xs font-bold uppercase tracking-wider hover:bg-rose-500">Sign Out</button>"""
content = content.replace(clerk_user_old, clerk_user_new)

with open('src/App.tsx', 'w') as f:
    f.write(content)
