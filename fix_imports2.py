import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Just remove the exact string
content = content.replace("import { useAuth, UserButton, SignInButton } from '@clerk/clerk-react';", "")

# Check if Firebase is imported
if "from 'firebase/auth'" not in content:
    firebase_import = """import { auth, db } from './firebase';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';\n"""
    content = content.replace("import React,", firebase_import + "import React,")

with open('src/App.tsx', 'w') as f:
    f.write(content)
