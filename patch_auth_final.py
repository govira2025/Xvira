import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# I see my previous `patch_cloud.py` missed some parts because of formatting or indentations.
# Let's cleanly replace the data loading block:

old_load = """    const loadFromCloud = async () => {
      if (isSignedIn) {
        try {
          const token = await getToken();
          const res = await fetch('/api/projects', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          setSavedProjects(data);
        } catch (e) {
          console.log('Failed to fetch projects');
        }
      }
    };
    loadFromCloud();"""

new_load = """    const loadFromCloud = async () => {
      if (user) {
        try {
          const q = query(collection(db, 'projects'), where('userId', '==', user.uid), orderBy('updatedAt', 'desc'));
          const querySnapshot = await getDocs(q);
          const projects: SavedProject[] = [];
          querySnapshot.forEach((doc) => {
            projects.push(doc.data() as SavedProject);
          });
          setSavedProjects(projects);
        } catch (e) {
          console.error('Failed to fetch projects', e);
        }
      } else {
        setSavedProjects([]);
      }
    };
    loadFromCloud();"""
if old_load in content:
    content = content.replace(old_load, new_load)
else:
    # use regex
    content = re.sub(r'const loadFromCloud = async \(\) => \{.*?loadFromCloud\(\);', new_load, content, flags=re.DOTALL)


# Fix saveProject
old_save_block = """    if (isSignedIn) {
       try {
         const token = await getToken();
         const res = await fetch('/api/projects', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
           body: JSON.stringify({ name: `Project ${savedProjects.length + 1}`, input: calcInput })
         });
         const saved = await res.json();
         const mappedProject: SavedProject = { id: saved.id, name: saved.name, date: new Date(saved.createdAt).toLocaleDateString(), input: saved.input };
         setSavedProjects([mappedProject, ...savedProjects]);
         return;
       } catch (err) {
         console.error('Failed to save to cloud', err);
       }
    }"""
new_save_block = """    const name = `Project ${savedProjects.length + 1} - ${columnProfiles.find(p => p.id === columnProfileId)?.name} / ${beamProfiles.find(p => p.id === beamProfileId)?.name}`;
    if (user) {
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
         
         const mappedProject: SavedProject = { id: projectId, name, date: new Date().toLocaleDateString(), input: calcInput };
         setSavedProjects([mappedProject, ...savedProjects]);
         return;
       } catch (err) {
         console.error('Failed to save to cloud', err);
         alert("Error saving to cloud database. Please check permissions.");
       }
    } else {
       alert(t('signIn', lang) + " to save projects in cloud.");
    }"""
content = re.sub(r'if \(isSignedIn\) \{\s*try \{\s*const token = await getToken\(\).*?console\.error\(\'Failed to save to cloud\', err\);\s*\}\s*\}', new_save_block, content, flags=re.DOTALL)


# Fix deleteProject
old_delete_block = """    if (isSignedIn) {
      try {
        const token = await getToken();
        const res = await fetch(`/api/projects/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
           setSavedProjects(savedProjects.filter(p => p.id !== id));
        }
      } catch (e) {
        console.error('Failed to delete', e);
      }
    } else {"""
new_delete_block = """    if (user) {
       try {
         await deleteDoc(doc(db, 'projects', id));
         setSavedProjects(savedProjects.filter(p => p.id !== id));
       } catch (e) {
         console.error('Failed to delete', e);
       }
    } else {"""
content = re.sub(r'if \(isSignedIn\) \{\s*try \{\s*const token = await getToken\(\).*?console\.error\(\'Failed to delete\', e\);\s*\}\s*\} else \{', new_delete_block, content, flags=re.DOTALL)

# Fix `proj.` references
content = re.sub(r'proj\.input\.', 'project.input.', content)

with open('src/App.tsx', 'w') as f:
    f.write(content)

