with open('src/components/Sidebar.tsx', 'r') as f:
    content = f.read()

# Replace colType options
col_old = """                <select value={colType} onChange={(e) => { setColType(e.target.value); setColumnProfileId(columnProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  <option value="HEB">HEB</option>
                  <option value="HEA">HEA</option>
                  <option value="IPE">IPE</option>
                  <option value="W">W</option>
                </select>"""
col_new = """                <select value={colType} onChange={(e) => { setColType(e.target.value); setColumnProfileId(columnProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  {Array.from(new Set(columnProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>"""

content = content.replace(col_old, col_new)

# Replace beamType options
beam_old = """                <select value={beamType} onChange={(e) => { setBeamType(e.target.value); setBeamProfileId(beamProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  <option value="IPE">IPE</option>
                  <option value="INP">INP</option>
                  <option value="HEB">HEB</option>
                  <option value="W">W</option>
                </select>"""
beam_new = """                <select value={beamType} onChange={(e) => { setBeamType(e.target.value); setBeamProfileId(beamProfiles.filter(p=>p.type===e.target.value)[0]?.id); }} className={inputClass}>
                  {Array.from(new Set(beamProfiles.map(p => p.type))).map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>"""

content = content.replace(beam_old, beam_new)

with open('src/components/Sidebar.tsx', 'w') as f:
    f.write(content)
