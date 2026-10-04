import re

ipe_sizes = [120, 140, 160, 180, 200, 220, 240, 270, 300, 330]
ipe_props = {
    120: (120, 64, 4.4, 6.3),
    140: (140, 73, 4.7, 6.9),
    160: (160, 82, 5.0, 7.4),
    180: (180, 91, 5.3, 8.0),
    200: (200, 100, 5.6, 8.5),
    220: (220, 110, 5.9, 9.2),
    240: (240, 120, 6.2, 9.8),
    270: (270, 135, 6.6, 10.2),
    300: (300, 150, 7.1, 10.7),
    330: (330, 160, 7.5, 11.5)
}

ipb_sizes = [100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340, 360, 400, 450, 500]
ipb_props = {
    100: (100, 100, 6, 10),
    120: (120, 120, 6.5, 11),
    140: (140, 140, 7, 12),
    160: (160, 160, 8, 13),
    180: (180, 180, 8.5, 14),
    200: (200, 200, 9, 15),
    220: (220, 220, 9.5, 16),
    240: (240, 240, 10, 17),
    260: (260, 260, 10, 17.5),
    280: (280, 280, 10.5, 18),
    300: (300, 300, 11, 19),
    320: (320, 300, 11.5, 20.5),
    340: (340, 300, 12, 21.5),
    360: (360, 300, 12.5, 22.5),
    400: (400, 300, 13.5, 24),
    450: (450, 300, 14, 26),
    500: (500, 300, 14.5, 28)
}

boxes_raw = """
100 X 4
100 X 5
100 X 6.3
120 X 4.5
120 X 5.6
120 X 6.3
140 X 5.6
140 X 7.1
140 X 8.8
160 X 6.3
160 X 8
160 X 10
180 X 6.3
180 X 8
180 X 10
200 X 6.3
200 X 8
200 X 10
220 X 6.3
220 X 8
220 X 10
260 X 7.1
260 X 8.8
260 X 11
280 X 8
280 X 10
280 X 12.5
320 X 10
320 X 12.5
320 X 16
360 X 10
360 X 12.5
360 X 16
400 X 12.5
400 X 16
400 X 20
"""

pipes_raw = """
21.3 X 2
21.3 X 2.6
21.3 X 3.2
26.9 X 2
26.9 X 2.6
26.9 X 3.2
33.7 X 2.6
33.7 X 3.2
33.7 X 4
42.4 X 2.6
42.4 X 3.2
42.4 X 4
48.3 X 2.6
48.3 X 3.2
48.3 X 4
60.3 X 2.9
60.3 X 3.6
60.3 X 4
60.3 X 5
76.1 X 2.9
76.1 X 3.6
76.1 X 4
76.1 X 5
88.9 X 3.2
88.9 X 3.6
88.9 X 4
88.9 X 5
88.9 X 6.3
101.6 X 3.6
101.6 X 4.5
101.6 X 5.6
101.6 X 7.1
108 X 3.6
108 X 4.5
108 X 5.6
114.3 X 3.6
114.3 X 4.5
114.3 X 5.6
114.3 X 7.1
133 X 4
133 X 5.6
133 X 6.3
139.7 X 4
139.7 X 5.6
139.7 X 6.3
139.7 X 7.1
159 X 4.5
159 X 5.6
159 X 6.3
168.3 X 4.5
168.3 X 5.6
168.3 X 6.3
168.3 X 7.1
168.3 X 8.8
193.7 X 4.5
193.7 X 5
193.7 X 5.4
193.7 X 6.3
193.7 X 7.1
193.7 X 8
193.7 X 8.8
219.1 X 4.5
219.1 X 5
219.1 X 5.9
219.1 X 6.3
219.1 X 7.1
219.1 X 8.8
219.1 X 10
244.5 X 6.3
244.5 X 8
244.5 X 10
244.5 X 11
273 X 5
273 X 5.6
273 X 6.3
273 X 7.1
273 X 8.8
273 X 11
323.9 X 5
323.9 X 5.6
323.9 X 6.3
323.9 X 7.1
323.9 X 8.8
323.9 X 11
355.6 X 8
355.6 X 10
355.6 X 12.5
406.4 X 8.8
406.4 X 11
406.4 X 14.2
457.2 X 10
457.2 X 14.2
457.2 X 17.5
"""

angles_eq_raw = """
60 X 6
70 X 6
70 X 7
75 X 7
75 X 8
80 X 8
80 X 10
90 X 8
90 X 9
90 X 11
100 X 10
100 X 12
110 X 10
110 X 12
120 X 11
120 X 12
130 X 12
130 X 14
140 X 13
140 X 15
150 X 15
160 X 15
160 X 17
180 X 16
180 X 18
180 X 20
200 X 18
200 X 20
"""

angles_ueq_raw = """
60 X 40 X 6
65 X 50 X 5
65 X 50 X 7
75 X 50 X 5
75 X 50 X 7
75 X 55 X 5
75 X 55 X 7
80 X 65 X 8
80 X 65 X 10
90 X 60 X 6
90 X 60 X 8
100 X 65 X 9
100 X 65 X 11
100 X 75 X 7
100 X 75 X 9
100 X 75 X 11
120 X 80 X 8
120 X 80 X 10
120 X 80 X 12
130 X 65 X 10
130 X 65 X 12
130 X 75 X 10
130 X 75 X 12
130 X 90 X 10
130 X 90 X 12
150 X 75 X 11
150 X 90 X 10
150 X 90 X 12
150 X 100 X 10
150 X 100 X 12
160 X 80 X 12
180 X 90 X 12
180 X 90 X 14
200 X 100 X 10
200 X 100 X 12
250 X 90 X 14
"""

columns = []
beams = []

# IPE
for size in ipe_sizes:
    h, b, tw, tf = ipe_props[size]
    name = f"IPE {size}"
    pid = f"ipe{size}"
    obj = f"  {{ id: '{pid}', name: '{name}', type: 'IPE', h: {h}, b: {b}, tw: {tw}, tf: {tf} }},"
    columns.append(obj)
    beams.append(obj)

# 2IPE
for size in ipe_sizes:
    h, b, tw, tf = ipe_props[size]
    name = f"2IPE {size}"
    pid = f"2ipe{size}"
    # 2IPE: h is same, b is double, tw is double
    obj = f"  {{ id: '{pid}', name: '{name}', type: '2IPE', h: {h}, b: {b*2}, tw: {tw*2}, tf: {tf} }},"
    columns.append(obj)
    beams.append(obj)

# 3IPE
for size in ipe_sizes:
    h, b, tw, tf = ipe_props[size]
    name = f"3IPE {size}"
    pid = f"3ipe{size}"
    # 3IPE: h is same, b is triple, tw is triple
    obj = f"  {{ id: '{pid}', name: '{name}', type: '3IPE', h: {h}, b: {b*3}, tw: {tw*3}, tf: {tf} }},"
    columns.append(obj)
    beams.append(obj)

# IPB
for size in ipb_sizes:
    h, b, tw, tf = ipb_props[size]
    name = f"IPB {size}"
    pid = f"ipb{size}"
    obj = f"  {{ id: '{pid}', name: '{name}', type: 'IPB', h: {h}, b: {b}, tw: {tw}, tf: {tf} }},"
    columns.append(obj)
    # Beams usually can be IPB too
    beams.append(obj)

# Box (قوطی)
for line in boxes_raw.strip().split('\n'):
    parts = line.split('X')
    if len(parts) == 2:
        d = float(parts[0].strip())
        t = float(parts[1].strip())
        name = f"Box {d}X{t}"
        pid = f"box{int(d)}x{t}".replace('.','_')
        obj = f"  {{ id: '{pid}', name: '{name}', type: 'Box', h: {d}, b: {d}, tw: {t}, tf: {t} }},"
        columns.append(obj)

# Pipe (لوله)
for line in pipes_raw.strip().split('\n'):
    parts = line.split('X')
    if len(parts) == 2:
        d = float(parts[0].strip())
        t = float(parts[1].strip())
        name = f"Pipe {d}X{t}"
        pid = f"pipe{d}x{t}".replace('.','_')
        obj = f"  {{ id: '{pid}', name: '{name}', type: 'Pipe', h: {d}, b: {d}, tw: {t}, tf: {t} }},"
        columns.append(obj)

angles = []
# Equal Angles
for line in angles_eq_raw.strip().split('\n'):
    parts = line.split('X')
    if len(parts) == 2:
        d = float(parts[0].strip())
        t = float(parts[1].strip())
        name = f"L{int(d)}x{int(d)}x{t}"
        pid = f"L{int(d)}x{int(d)}x{t}".replace('.','_')
        obj = f"  {{ id: '{pid}', name: '{name}', type: 'Angle', h: {d}, b: {d}, tw: {t}, tf: {t} }},"
        angles.append(obj)

# Unequal Angles
for line in angles_ueq_raw.strip().split('\n'):
    parts = line.split('X')
    if len(parts) == 3:
        h = float(parts[0].strip())
        b = float(parts[1].strip())
        t = float(parts[2].strip())
        name = f"L{int(h)}x{int(b)}x{t}"
        pid = f"L{int(h)}x{int(b)}x{t}".replace('.','_')
        obj = f"  {{ id: '{pid}', name: '{name}', type: 'Angle', h: {h}, b: {b}, tw: {t}, tf: {t} }},"
        angles.append(obj)

with open('src/data.ts', 'r') as f:
    orig_data = f.read()

# Replace columnProfiles
import re
new_columns = "export const columnProfiles: Profile[] = [\n" + "\n".join(columns) + "\n];\n"
new_beams = "export const beamProfiles: Profile[] = [\n" + "\n".join(beams) + "\n];\n"
new_angles = "export const angleProfiles: Profile[] = [\n" + "\n".join(angles) + "\n];\n"

orig_data = re.sub(r'export const columnProfiles: Profile\[\] = \[.*?\];', new_columns, orig_data, flags=re.DOTALL)
orig_data = re.sub(r'export const beamProfiles: Profile\[\] = \[.*?\];', new_beams, orig_data, flags=re.DOTALL)
orig_data = re.sub(r'export const angleProfiles: Profile\[\] = \[.*?\];', new_angles, orig_data, flags=re.DOTALL)

with open('src/data.ts', 'w') as f:
    f.write(orig_data)

