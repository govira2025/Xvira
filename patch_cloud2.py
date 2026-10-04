import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

old_save = """  const saveProject = async () => {
    const calcInput: CalcInput = {
      appMode, connectionCategory, momentConnectionType, momentForce, designCode, designMethod, shearForceMode,
      seismicSystem, axialForce,
      connectionType, connectionFamily, fasteningMethod, 
      columnProfile: { ...columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0], ...colBuiltUp, type: colType as any },
      beamProfile: { ...beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0], ...beamBuiltUp, type: beamType as any },
      angleProfile: angleProfiles.find(p => p.id === angleProfileId),
      plateProfile: plateProfiles.find(p => p.id === plateProfileId),
      material: materials.find(m => m.id === materialId)!,
      bolt: bolts.find(b => b.id === boltId),
      electrode: electrodes.find(e => e.id === electrodeId),
      boltRows, boltCols, weldSize, weldLength, shearForce,
      spacingMode, boltSpacing, edgeDistance, gage: undefined, threadsCondition,
      beamCopeType, copeDetails
    };

    if (isSignedIn) {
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
    }

    const newProject: SavedProject = {
      id: Date.now().toString(),
      name: `Project ${savedProjects.length + 1} - ${columnProfiles.find(p => p.id === columnProfileId)?.name} / ${beamProfiles.find(p => p.id === beamProfileId)?.name}`,
      date: new Date().toLocaleDateString(),
      input: calcInput
    };
    const updated = [newProject, ...savedProjects];
    setSavedProjects(updated);
    localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
  };"""

new_save = """  const saveProject = async () => {
    const calcInput: CalcInput = {
      appMode, connectionCategory, momentConnectionType, momentForce, designCode, designMethod, shearForceMode,
      seismicSystem, axialForce,
      connectionType, connectionFamily, fasteningMethod, 
      columnProfile: { ...columnProfiles.find(p => p.id === columnProfileId) || columnProfiles[0], ...colBuiltUp, type: colType as any },
      beamProfile: { ...beamProfiles.find(p => p.id === beamProfileId) || beamProfiles[0], ...beamBuiltUp, type: beamType as any },
      angleProfile: angleProfiles.find(p => p.id === angleProfileId),
      plateProfile: plateProfiles.find(p => p.id === plateProfileId),
      material: materials.find(m => m.id === materialId)!,
      bolt: bolts.find(b => b.id === boltId),
      electrode: electrodes.find(e => e.id === electrodeId),
      boltRows, boltCols, weldSize, weldLength, shearForce,
      spacingMode, boltSpacing, edgeDistance, gage: undefined, threadsCondition,
      beamCopeType, copeDetails
    };
    
    const name = `Project ${savedProjects.length + 1} - ${columnProfiles.find(p => p.id === columnProfileId)?.name} / ${beamProfiles.find(p => p.id === beamProfileId)?.name}`;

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
    }

    const newProject: SavedProject = {
      id: Date.now().toString(),
      name,
      date: new Date().toLocaleDateString(),
      input: calcInput
    };
    const updated = [newProject, ...savedProjects];
    setSavedProjects(updated);
    localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
  };"""

content = content.replace(old_save, new_save)

old_del = """  const deleteProject = async (id: string) => {
    if (isSignedIn) {
       try {
         const token = await getToken();
         await fetch(`/api/projects/${id}`, {
           method: 'DELETE',
           headers: { 'Authorization': `Bearer ${token}` }
         });
         setSavedProjects(savedProjects.filter(p => p.id !== id));
       } catch (e) {
         console.error('Failed to delete', e);
       }
    } else {
      const updated = savedProjects.filter(p => p.id !== id);
      setSavedProjects(updated);
      localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
    }
  };"""

new_del = """  const deleteProject = async (id: string) => {
    if (user) {
       try {
         await deleteDoc(doc(db, 'projects', id));
         setSavedProjects(savedProjects.filter(p => p.id !== id));
       } catch (e) {
         console.error('Failed to delete', e);
       }
    } else {
      const updated = savedProjects.filter(p => p.id !== id);
      setSavedProjects(updated);
      localStorage.setItem('steeljoint_projects', JSON.stringify(updated));
    }
  };"""
content = content.replace(old_del, new_del)

with open('src/App.tsx', 'w') as f:
    f.write(content)
