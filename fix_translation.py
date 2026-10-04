with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Replace colType
col_old = """                  {Array.from(new Set(columnProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}"""
col_new = """                  {Array.from(new Set(columnProfiles.map(p => p.type))).map(type => {
                    let label = type;
                    if (lang === 'fa' || lang === 'ar') {
                      if (type === 'Box') label = 'قوطی';
                      if (type === 'Pipe') label = 'لوله';
                      if (type === 'Angle') label = 'نبشی';
                    }
                    return <option key={type} value={type}>{label}</option>;
                  })}"""

content = content.replace(col_old, col_new)

# Replace beamType
beam_old = """                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}"""
beam_new = """                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => {
                    let label = type;
                    if (lang === 'fa' || lang === 'ar') {
                      if (type === 'Box') label = 'قوطی';
                      if (type === 'Pipe') label = 'لوله';
                      if (type === 'Angle') label = 'نبشی';
                    }
                    return <option key={type} value={type}>{label}</option>;
                  })}"""

content = content.replace(beam_old, beam_new)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
