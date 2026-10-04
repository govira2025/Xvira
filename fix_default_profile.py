import re

with open('src/store.ts', 'r') as f:
    content = f.read()

# Make sure the default profile ID is explicitly set to one of the available ones.
# Previously it fell back to columnProfiles[0].id which is IPE 120, but the dropdown was set to 'IPE', so they mismatched if the first was Box.
# Wait, columnProfiles[0] is IPE 120.

old = "columnProfileId: columnProfiles.find(p => p.type === 'IPE')?.id || columnProfiles[0].id,"
new = "columnProfileId: 'ipe200',"
content = content.replace(old, new)

old_beam = "beamProfileId: beamProfiles.find(p => p.type === 'IPE')?.id || beamProfiles[0].id,"
new_beam = "beamProfileId: 'ipe200',"
content = content.replace(old_beam, new_beam)

old_angle = "angleProfileId: angleProfiles[0].id,"
new_angle = "angleProfileId: 'L100x100x10',"
content = content.replace(old_angle, new_angle)

with open('src/store.ts', 'w') as f:
    f.write(content)
