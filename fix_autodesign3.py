import re

with open('src/autodesign.ts', 'r') as f:
    content = f.read()

# Add a constraint to skip profiles that fail the protrusion check in autodesign.ts
# For double angle, protrusionB = 2 * profile.b + baseInput.beamProfile.tw. maxProtrusion = baseInput.columnProfile.b.
# For single plate, protrusionB = profile.tw. maxProtrusion = baseInput.columnProfile.b.

replacement = """
            const minWidthForBolt = bolt.diameter * 2.5; 
            const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
            const maxProtrusion = baseInput.columnProfile.b;
            if (protrusionB > maxProtrusion) continue;

            if (isAngle) {
"""
content = content.replace("const minWidthForBolt = bolt.diameter * 2.5; \n            if (isAngle) {", replacement)

# Do the same for welded design
replacement2 = """
        const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
        const profileLength = profile.h;
        const maxLength = Math.min(maxAllowedLength, profileLength);
        
        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = baseInput.columnProfile.b;
        if (protrusionB > maxProtrusion) continue;
"""
content = content.replace("""        const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
        const profileLength = profile.h;
        const maxLength = Math.min(maxAllowedLength, profileLength);""", replacement2)

with open('src/autodesign.ts', 'w') as f:
    f.write(content)

