import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

old_delete = """  const deleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (isSignedIn) {
      try {
        
        const res = await fetch(`/api/projects/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
           setSavedProjects(savedProjects.filter(p => p.id !== id));
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      const updated = savedProjects.filter(p => p.id !== id);
      setSavedProjects(updated);
      localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
    }
  };"""

new_delete = """  const deleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (user) {
      try {
        await deleteDoc(doc(db, 'projects', id));
        setSavedProjects(savedProjects.filter(p => p.id !== id));
      } catch (err) {
        console.error(err);
      }
    } else {
      const updated = savedProjects.filter(p => p.id !== id);
      setSavedProjects(updated);
      localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
    }
  };"""

content = content.replace(old_delete, new_delete)
if old_delete not in content:
    # try regex
    content = re.sub(r'const deleteProject = async.*?setItem.*?\}', new_delete, content, flags=re.DOTALL)

# Let's completely replace the function.

with open('src/App.tsx', 'w') as f:
    f.write(content)

