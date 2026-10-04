import re

with open('src/autodesign.ts', 'r') as f:
    content = f.read()

# Fix the plate check
# Original:
#            if (isAngle) {
#              if (profile.b < minWidthForBolt || profile.h < minWidthForBolt) continue;
#            } else {
#              if (profile.b < minWidthForBolt) continue;
#            }
new_check = """
            if (isAngle) {
              if (profile.b < minWidthForBolt || profile.h < minWidthForBolt) continue;
            } else {
              // For a plate, 'b' is just its thickness (e.g. 10mm). 
              // The plate's width is determined by bolt columns + edge distances, 
              // so we don't constrain the profile itself except for its height.
              if (profile.h < minWidthForBolt) continue;
            }
"""
content = re.sub(r'if \(isAngle\) \{\s+if \(profile\.b < minWidthForBolt \|\| profile\.h < minWidthForBolt\) continue;\s+\} else \{\s+if \(profile\.b < minWidthForBolt\) continue;\s+\}', new_check.strip(), content)

with open('src/autodesign.ts', 'w') as f:
    f.write(content)

