const fs = require('fs');
let code = fs.readFileSync('src/components/Connection3D.tsx', 'utf-8');

const newFasteners3D = `
const Fasteners3D = ({ input, startX, colors }: { input: CalcInput, startX: number, colors: ColorSettings }) => {
  const isBeamBeam = input.connectionType === "beam-beam";
  const isDoubleAngle = input.connectionFamily === 'double_angle';
  const isEndPlate = input.connectionFamily === 'end_plate';
  const isSinglePlate = !isDoubleAngle && !isEndPlate;
  const connProfile = isDoubleAngle ? input.angleProfile! : input.plateProfile!;
  const ah = connProfile.h;
  const ab = connProfile.b;
  const at = connProfile.tw;
  const beamTw = input.beamProfile.tw;
  
  const diam = input.bolt?.diameter || 20; 
  const spacingY = input.spacingMode === "manual" && input.boltSpacing ? input.boltSpacing : Math.max(3 * diam, 40);
  const edgeDist = input.spacingMode === "manual" && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * diam, 25);
  const calculatedLength = (Math.max(1, input.boltRows) - 1) * spacingY + 2 * edgeDist;
  
  const clearWebDepth = input.beamProfile.h - 2 * input.beamProfile.tf - 20;
  const length = Math.min(calculatedLength, clearWebDepth);
  
  if (input.fasteningMethod === 'welded') {
    const wSize = input.weldSize;
    return (
      <group>
         <SteelBox args={[wSize, length, wSize]} color={colors.weld} position={[startX, 0, beamTw/2 + ah + wSize/2]} />
         {(!isDoubleAngle && !isEndPlate) ? null : <SteelBox args={[wSize, length, wSize]} color={colors.weld} position={[startX, 0, -(beamTw/2 + (isEndPlate ? ab/2 : ah) + wSize/2)]} />}
         
         {/* Beam welds */}
         <SteelBox args={[wSize, length, wSize]} color={colors.weld} position={[startX + ab + wSize/2, 0, beamTw/2 + at]} />
         {(!isDoubleAngle && !isEndPlate) ? null : <SteelBox args={[wSize, length, wSize]} color={colors.weld} position={[startX + (isEndPlate ? at : ab) + wSize/2, 0, -(beamTw/2 + at)]} />}
      </group>
    );
  }

  let actualSpacingY = spacingY;
  if (calculatedLength > length && input.boltRows > 1) {
    actualSpacingY = (length - 2 * Math.max(edgeDist, 20)) / (input.boltRows - 1);
  }
  const startY = -((input.boltRows - 1) * actualSpacingY) / 2;
  const bolts = [];
  
  for (let r = 0; r < input.boltRows; r++) {
    const y = startY + r * actualSpacingY;
    
    // Support side bolts (along X axis) - Only for Double Angle & End Plate
    if (isDoubleAngle || isEndPlate) {
      const supportGrip = input.columnProfile.tf + (isEndPlate ? at : at);
      const supportBoltX = startX + (at - input.columnProfile.tf) / 2;
      
      let supportGauge = isEndPlate ? ah / 4 : ah / 2; 
      let availableWidth = 10000;
      if (!isBeamBeam) {
        availableWidth = (input.columnProfile.b / 2) - (beamTw / 2);
      }
      const maxGauge = availableWidth - (diam * 0.8);
      if (supportGauge > maxGauge) {
        supportGauge = Math.max(diam * 1.0, maxGauge);
      }
      const boltZ = isEndPlate ? supportGauge : (beamTw / 2 + supportGauge);
      
      bolts.push(<Bolt key={\`s1_\${r}\`} position={[supportBoltX, y, boltZ]} rotation={[0, 0, Math.PI/2]} grip={supportGrip} diam={diam} color={colors.bolt} />);
      bolts.push(<Bolt key={\`s2_\${r}\`} position={[supportBoltX, y, -boltZ]} rotation={[0, 0, Math.PI/2]} grip={supportGrip} diam={diam} color={colors.bolt} />);
    }

    // Beam side bolts (along Z axis) - Only for Double Angle & Single Plate
    if (isDoubleAngle || isSinglePlate) {
      let beamGrip = beamTw + 2 * at; // Double angle
      if (isSinglePlate) beamGrip = beamTw + at;
      
      let spacingX = 0;
      let startOffset = 0;
      
      if (isDoubleAngle) {
        spacingX = (ab - at - edgeDist) / Math.max(1, input.boltCols);
        startOffset = at + (ab - at) / 2;
        if (input.boltCols > 1) {
           startOffset = at + edgeDist;
           spacingX = (ab - at - 2*edgeDist) / (input.boltCols - 1);
        }
      } else { // Single plate
        spacingX = (ah - 2*edgeDist) / Math.max(1, input.boltCols - 1);
        startOffset = ah / 2;
        if (input.boltCols > 1) {
           startOffset = edgeDist;
        }
      }

      for (let c = 0; c < input.boltCols; c++) {
        const bx = startX + startOffset + c * spacingX; 
        const bz = isSinglePlate ? (beamTw / 2 + at / 2) : 0;
        bolts.push(<Bolt key={\`b_\${r}_\${c}\`} position={[bx, y, bz]} rotation={[Math.PI/2, 0, 0]} grip={beamGrip} diam={diam} color={colors.bolt} />);
      }
    }
  }
  return <group>{bolts}</group>;
};
`;

const startIndex = code.indexOf('const Fasteners3D = ({ input, startX, colors }:');
const endIndex = code.indexOf('export default function Connection3D');
code = code.substring(0, startIndex) + newFasteners3D + '\n' + code.substring(endIndex);

fs.writeFileSync('src/components/Connection3D.tsx', code);
