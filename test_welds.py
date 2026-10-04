import re

# In welded design, what if maxLength < 30?
# maxAllowedLength for IPE 120 is 120 - 2*6.3 - 10 = 97.4.
# maxLength for L100x100x10 is min(97.4, 100) = 97.4.
# Loop is for (let wLength = 30; wLength <= maxLength; wLength += 10)
# This will test wLength = 30, 40, 50, 60, 70, 80, 90.

# But protrusion check in calculator.ts for Welded double angle:
# The angle leg on the beam web is B.
# protrusionB = angle.b.
# maxProtrusion = beamProfile.b / 2 (or something similar).
