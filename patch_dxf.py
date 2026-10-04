import re

with open('src/dxfExport.ts', 'r') as f:
    content = f.read()

# Let's improve the DXF generation to show side view, top view, and dimensions.
# But for now let's just make it a bit more detailed.

new_content = """
import makerjs from 'makerjs';
import { CalcInput, CalculationResult } from './types';

export const generateDXF = (input: CalcInput, result: CalculationResult) => {
  const models: makerjs.IModelMap = {};

  const col = input.columnProfile;
  const beam = input.beamProfile;
  
  // Side View (Elevation)
  const elevationX = 0;
  const elevationY = 0;
  
  models.elevation = {
    models: {
      column: {
        paths: {
          leftFlange: new makerjs.paths.Line([elevationX - col.h / 2, elevationY - 300], [elevationX - col.h / 2, elevationY + 300]),
          rightFlange: new makerjs.paths.Line([elevationX + col.h / 2, elevationY - 300], [elevationX + col.h / 2, elevationY + 300]),
          webLeft: new makerjs.paths.Line([elevationX - col.tw / 2, elevationY - 300], [elevationX - col.tw / 2, elevationY + 300]),
          webRight: new makerjs.paths.Line([elevationX + col.tw / 2, elevationY - 300], [elevationX + col.tw / 2, elevationY + 300])
        }
      },
      beam: {
        paths: {
          topFlange: new makerjs.paths.Line([elevationX + col.h / 2, elevationY + beam.h / 2], [elevationX + col.h / 2 + 500, elevationY + beam.h / 2]),
          bottomFlange: new makerjs.paths.Line([elevationX + col.h / 2, elevationY - beam.h / 2], [elevationX + col.h / 2 + 500, elevationY - beam.h / 2]),
          webTop: new makerjs.paths.Line([elevationX + col.h / 2 + 10, elevationY + beam.h / 2 - beam.tf], [elevationX + col.h / 2 + 500, elevationY + beam.h / 2 - beam.tf]),
          webBottom: new makerjs.paths.Line([elevationX + col.h / 2 + 10, elevationY - beam.h / 2 + beam.tf], [elevationX + col.h / 2 + 500, elevationY - beam.h / 2 + beam.tf])
        }
      }
    }
  };

  const startX = elevationX + col.h / 2;
  const startY = elevationY;

  if (input.connectionFamily === 'double_angle') {
    const angle = input.angleProfile;
    const aHeight = angle.h;
    
    models.elevation.models.angle = {
      models: {
        outline: new makerjs.models.Rectangle(angle.b, aHeight)
      },
      origin: [startX, startY - aHeight / 2]
    };
    
    // Add Bolts
    if (input.fasteningMethod === 'bolted' && input.boltRows && input.boltCols) {
      const boltsModel: makerjs.IModelMap = {};
      const spacingY = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * input.bolt.diameter, 40);
      const edgeDistY = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * input.bolt.diameter, 25);
      
      const firstBoltY = startY + aHeight / 2 - edgeDistY;
      const boltX = startX + angle.b / 2;

      let boltId = 0;
      for (let r = 0; r < input.boltRows; r++) {
        for (let c = 0; c < input.boltCols; c++) {
          const by = firstBoltY - (r * spacingY);
          const bx = boltX + (c * 50); // Hardcoded col spacing for now
          
          boltsModel[`bolt_${boltId}`] = {
            paths: {
              circle: new makerjs.paths.Circle([bx, by], input.bolt.diameter / 2),
              crossH: new makerjs.paths.Line([bx - 10, by], [bx + 10, by]),
              crossV: new makerjs.paths.Line([bx, by - 10], [bx, by + 10])
            }
          };
          boltId++;
        }
      }
      models.elevation.models.bolts = { models: boltsModel };
    }
  } else {
    // Single Plate
    const plate = input.plateProfile;
    const pHeight = plate.h;
    
    models.elevation.models.plate = {
      models: {
        outline: new makerjs.models.Rectangle(plate.b, pHeight) // Assuming plate.b is used as width in DXF for representation
      },
      origin: [startX, startY - pHeight / 2]
    };
  }

  const documentModel: makerjs.IModel = {
    models: models,
    units: makerjs.unitType.Millimeter
  };

  return makerjs.exporter.toDXF(documentModel);
};
"""

with open('src/dxfExport.ts', 'w') as f:
    f.write(new_content)

