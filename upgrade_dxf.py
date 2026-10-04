import re

with open('src/dxfExport.ts', 'r') as f:
    content = f.read()

# Make it support Moment connections
# By adding continuity plates and access holes if it's WUF-W

new_logic = """
  const startX = elevationX + col.h / 2;
  const startY = elevationY;

  if (input.connectionCategory === 'moment') {
    // Add Continuity Plates
    models.elevation.models.continuityPlates = {
      models: {
        topPlate: new makerjs.models.Rectangle(col.h, 20),
        bottomPlate: new makerjs.models.Rectangle(col.h, 20)
      },
      origin: [elevationX - col.h / 2, elevationY + beam.h / 2 - 10]
    };
    models.elevation.models.continuityPlates.models.bottomPlate.origin = [0, -beam.h + 20];
    
    // Add Weld Access Holes for WUF-W
    if (input.momentConnectionType === 'WUF-W') {
       models.elevation.models.accessHoleTop = {
         paths: {
           arc: new makerjs.paths.Arc([startX + 20, elevationY + beam.h / 2 - beam.tf - 20], 20, 90, 270)
         }
       };
       models.elevation.models.accessHoleBottom = {
         paths: {
           arc: new makerjs.paths.Arc([startX + 20, elevationY - beam.h / 2 + beam.tf + 20], 20, 90, 270)
         }
       };
    } else if (input.momentConnectionType === 'EndPlate') {
       // End plate rectangle
       models.elevation.models.endPlate = {
         models: {
           outline: new makerjs.models.Rectangle(25, beam.h + 100)
         },
         origin: [startX, elevationY - beam.h / 2 - 50]
       };
    }
  }
  else if (input.connectionFamily === 'double_angle') {
"""

content = content.replace("  const startX = elevationX + col.h / 2;\n  const startY = elevationY;\n\n  if (input.connectionFamily === 'double_angle') {", new_logic)

with open('src/dxfExport.ts', 'w') as f:
    f.write(content)
