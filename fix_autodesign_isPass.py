import re

with open('src/autodesign.ts', 'r') as f:
    content = f.read()

# Replace:
#            if (result.isPass) {
#              return { ... }
#            }
# With check for maxUtilization logic:
# Because calculator.ts returns:
#   isPass: isPass,
#   utilization: maxUtilization,
#
# But wait, looking at the image:
# Control: failed (ratio 1.79)
# The image shows "protrusion check" NG, "weld size limits" NG.
# So max utilization is 1.79.
# This means autodesign failed to find ANY configuration that passes.
# Why?
# "Nirooye boreshi (kN): 100"
# "Moqavemat nahayi: 360 MPa"
# "IPE 120"
# For an IPE 120, h = 120, tf = 6.3, tw = 4.4.
# The clear web height is h - 2*tf - 2*radius = 120 - 12.6 - 14 = ~93mm.
# The spacing code says: spacingY = max(3*db, 40). If db=12 -> 40.
# edgeDist = max(1.5*db, 25). If db=12 -> 25.
# Required length for 1 row: 2*25 = 50mm.
# Required length for 2 rows: 40 + 2*25 = 90mm.
# maxAllowedLength is beamProfile.h - 2 * beamProfile.tf - 10 = 120 - 12.6 - 10 = 97.4mm.
# So it should be able to fit 2 rows of M12 bolts.

# BUT wait, the image says:
# "Angle shear capacity OK"
# "Weld size limits NG"
# "Protrusion check NG"
# "Weld back length OK"
# "Weld capacity to beam web NG"

# The issue is we return `bestConfig` (which has the min utilization) if NO configuration passes.
# BUT we only test ONE parameter space: bolted OR welded, based on current UI.
# In the image, we are looking at a WELDED connection! (No bolts).
# Let's check welded autodesign loop.
