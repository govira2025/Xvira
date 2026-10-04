import re

with open('src/autodesign.ts', 'r') as f:
    content = f.read()

replacement = """
        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = baseInput.columnProfile.b;
        if (protrusionB > maxProtrusion) continue;

        const t_thinner = isAngle ? Math.min(profile.tf, baseInput.beamProfile.tw) : Math.min(profile.tw, baseInput.beamProfile.tw);
        const a_max = t_thinner < 6 ? t_thinner : t_thinner - 1.5;

        for (let wSize = 4; wSize <= 16; wSize += 2) {
          if (wSize > a_max) continue;
"""
content = content.replace("""        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = baseInput.columnProfile.b;
        if (protrusionB > maxProtrusion) continue;

        for (let wLength = 30; wLength <= maxLength; wLength += 10) {""", replacement)


with open('src/autodesign.ts', 'w') as f:
    f.write(content)

