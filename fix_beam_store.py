import re

with open('src/store.ts', 'r') as f:
    content = f.read()

# Make sure beamProfileId is correctly initialized, so it doesn't break if `beamProfiles[0]` is not available or mismatching
content = content.replace("beamType: 'IPE', setBeamType: (v) => set({ beamType: v }),", "beamType: 'IPE', setBeamType: (v) => set({ beamType: v }),")
# Let's just make sure there are no other places overriding this.
