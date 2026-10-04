import re

with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

old_beam_options = """                  <option value="IPE">IPE</option>
                  <option value="HEB">HEB</option>
                  <option value="W">W</option>"""

new_beam_options = """                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => {
                    let label = type;
                    if (lang === 'fa' || lang === 'ar') {
                      if (type === 'Box') label = 'قوطی';
                      if (type === 'Pipe') label = 'لوله';
                      if (type === 'Angle') label = 'نبشی';
                    }
                    return <option key={type} value={type}>{label}</option>;
                  })}"""

content = content.replace(old_beam_options, new_beam_options)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
