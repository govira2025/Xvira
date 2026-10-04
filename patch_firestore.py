import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Add Firestore imports
firestore_imports = """import { db } from './firebase';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc, serverTimestamp, orderBy } from 'firebase/firestore';"""
content = content.replace("import { auth } from './firebase';", firestore_imports + "\nimport { auth } from './firebase';")

# Replace loadProjects logic
old_load = """  const loadProjects = async () => {
    if (!isSignedIn) return;
    try {
      const token = await getToken();
      // Placeholder for actual API call
      // const res = await fetch('/api/projects', { headers: { Authorization: `Bearer ${token}` } });
      // const data = await res.json();
      // setSavedProjects(data);
      // For now, load from localStorage if available
      const local = localStorage.getItem('steeljoint_projects');
      if (local) setSavedProjects(JSON.parse(local));
    } catch (e) {
      console.error('Failed to load projects', e);
    }
  };"""

new_load = """  const loadProjects = async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'projects'), where('userId', '==', user.uid), orderBy('updatedAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const projects: SavedProject[] = [];
      querySnapshot.forEach((doc) => {
        projects.push(doc.data() as SavedProject);
      });
      setSavedProjects(projects);
    } catch (e: any) {
      console.error('Failed to load projects', e);
      if (e.message.includes('offline')) alert('Network error. Offline.');
    }
  };"""

content = content.replace(old_load, new_load)

# Replace saveProject logic
old_save = """  const handleSaveProject = async () => {
    if (!isSignedIn) {
      alert(t('loginToSave', lang));
      return;
    }
    const name = prompt(t('projectName', lang));
    if (!name) return;

    try {
      const token = await getToken();
      const projectData = { name, input: calcInput };
      
      // Placeholder for actual API call
      // await fetch('/api/projects', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      //   body: JSON.stringify(projectData)
      // });
      
      // Fallback to local storage for demo
      const newProj: SavedProject = { id: Date.now().toString(), name, date: new Date().toLocaleDateString(), input: calcInput };
      const updated = [newProj, ...savedProjects];
      setSavedProjects(updated);
      localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
      
      alert(t('savedSuccess', lang));
    } catch (e) {
      console.error('Failed to save', e);
      alert(t('errorSaving', lang));
    }
  };"""

new_save = """  const handleSaveProject = async () => {
    if (!user) {
      alert(t('loginToSave', lang));
      return;
    }
    const name = prompt(t('projectName', lang));
    if (!name) return;

    try {
      const projectId = crypto.randomUUID();
      const projectData = {
        userId: user.uid,
        name,
        input: JSON.stringify(calcInput),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      await setDoc(doc(db, 'projects', projectId), projectData);
      
      alert(t('savedSuccess', lang));
      loadProjects();
    } catch (e) {
      console.error('Failed to save', e);
      alert(t('errorSaving', lang));
    }
  };"""
content = content.replace(old_save, new_save)

old_load_handle = """  const handleLoadProject = (project: SavedProject) => {
    // Populate store
    if (project.input.appMode) setAppMode(project.input.appMode);
    if (project.input.connectionCategory) setConnectionCategory(project.input.connectionCategory);"""

new_load_handle = """  const handleLoadProject = (project: SavedProject) => {
    const input = typeof project.input === 'string' ? JSON.parse(project.input) : project.input;
    const proj = { ...project, input };
    // Populate store
    if (proj.input.appMode) setAppMode(proj.input.appMode);
    if (proj.input.connectionCategory) setConnectionCategory(proj.input.connectionCategory);"""
content = content.replace(old_load_handle, new_load_handle)
# I have to do a regex replace to catch all `project.input` inside `handleLoadProject`
content = re.sub(r'project\.input\.', 'proj.input.', content)

with open('src/App.tsx', 'w') as f:
    f.write(content)

