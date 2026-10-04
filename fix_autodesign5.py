import re

with open('src/autodesign.ts', 'r') as f:
    content = f.read()

replacement = """
        const maxAllowedLength = baseInput.beamProfile.h - 2 * baseInput.beamProfile.tf - 10;
        const profileLength = profile.h;
        const maxLength = Math.min(maxAllowedLength, profileLength);
        
        const protrusionB = isAngle ? (2 * profile.b + baseInput.beamProfile.tw) : profile.tw;
        const maxProtrusion = baseInput.columnProfile.b;
        if (protrusionB > maxProtrusion) continue;

        const t_thinner = isAngle ? Math.min(profile.tf, baseInput.beamProfile.tw) : Math.min(profile.tw, baseInput.beamProfile.tw);
        const a_max = t_thinner < 6 ? t_thinner : t_thinner - 1.5;

        for (let wSize = 4; wSize <= 16; wSize += 2) {
          if (wSize > a_max) continue;
          
          for (let wLength = 30; wLength <= maxLength; wLength += 10) {
"""

# We need to replace the inner loops in welded design properly
content = re.sub(r'      for \(let wSize = 4; wSize <= 16; wSize \+= 2\) \{\s+const maxAllowedLength = baseInput\.beamProfile\.h - 2 \* baseInput\.beamProfile\.tf - 10;\s+const profileLength = profile\.h;\s+const maxLength = Math\.min\(maxAllowedLength, profileLength\);\s+const protrusionB = isAngle \? \(2 \* profile\.b \+ baseInput\.beamProfile\.tw\) : profile\.tw;\s+const maxProtrusion = baseInput\.columnProfile\.b;\s+if \(protrusionB > maxProtrusion\) continue;\s+for \(let wLength = 30; wLength <= maxLength; wLength \+= 10\) \{', replacement, content)

with open('src/autodesign.ts', 'w') as f:
    f.write(content)

