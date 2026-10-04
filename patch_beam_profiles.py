import re

with open('src/data.ts', 'r') as f:
    content = f.read()

# Replace beamProfiles filtering
old_filter = "export const beamProfiles = profiles.filter(p => ['IPE', '2IPE', 'PlateGirder', 'UNP', '2UNP', 'UPE', '2UPE'].includes(p.type));"
new_filter = "export const beamProfiles = profiles.filter(p => ['IPE', '2IPE'].includes(p.type));"
content = content.replace(old_filter, new_filter)

with open('src/data.ts', 'w') as f:
    f.write(content)
