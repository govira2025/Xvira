import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

# Fix loadProject regex issue
content = content.replace("setConnectionType(proj.input.connectionType);", "setConnectionType(project.input.connectionType);")
content = re.sub(r'proj\.input\.', 'project.input.', content)

# Remove old loadFromCloud and handleLoad logic that used Clerk, replace with Firebase
old_load_cloud = """    const loadFromCloud = async () => {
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

new_load_cloud = """    const loadFromCloud = async () => {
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

content = content.replace(old_load_cloud, new_load_cloud)

# Let's fix the save project. I need to find the saveProject function.
# Wait, let's grep for 'saveProject' or 'save'
