import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import WebGL from 'three/examples/jsm/capabilities/WebGL.js';
import { CalcInput, Profile, ColorSettings, Language } from '../types';
import { RotateCcw, Compass, Play, Pause, Eye } from 'lucide-react';
import { ExplodedViewControls } from './results/ExplodedViewControls';
import { ExplodedLayerDiagram } from './results/ExplodedLayerDiagram';
import {
  calculateTargetExplodedPos,
  calculateSineAssemblyFactor,
} from '../core/3d/explodedTransforms';
import { buildColumn3D } from '../core/3d/columnGeometryBuilder';
import { useAppStore } from '../store';

export interface Connection3DProps {
  input: CalcInput;
  colors: ColorSettings;
  onSwitchTo2D?: () => void;
  lang?: Language;
}

// Registry item for smooth 60fps lerping
interface ExplodedRegistryItem {
  object: THREE.Object3D;
  basePos: THREE.Vector3;
  direction: THREE.Vector3;
  distanceFactor: number;
}

// Check whether WebGL is safely supported before instantiating renderer
function isWebGLAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (WebGL && typeof WebGL.isWebGL2Available === 'function' && WebGL.isWebGL2Available()) {
      return true;
    }
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

// Helper to create a steel box mesh with MeshPhongMaterial and crisp edge contours
function createSteelBox(
  w: number,
  h: number,
  d: number,
  color: string,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  opacity: number = 1
): THREE.Group {
  const group = new THREE.Group();
  const width = Math.max(2, w || 10);
  const height = Math.max(2, h || 10);
  const depth = Math.max(2, d || 10);

  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshPhongMaterial({
    color: new THREE.Color(color || '#475569'),
    specular: new THREE.Color(0x334155),
    shininess: 30,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  // Distinct dark edge contours
  const edgesGeo = new THREE.EdgesGeometry(geo, 15);
  const edgesMat = new THREE.LineBasicMaterial({ color: 0x0f172a, linewidth: 1.5 });
  const wire = new THREE.LineSegments(edgesGeo, edgesMat);
  group.add(wire);

  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.set(rot[0], rot[1], rot[2]);
  return group;
}

// Helper to create a realistic bolt with hex head, shank, and nut
function createBolt(
  pos: [number, number, number],
  rot: [number, number, number],
  grip: number,
  diam: number = 20,
  color: string = '#d97706'
): THREE.Group {
  const group = new THREE.Group();
  const headR = Math.max(diam * 0.85, 10);
  const headH = Math.max(diam * 0.6, 6);
  const shankL = Math.max(grip + headH * 1.5, 20);

  const boltMat = new THREE.MeshPhongMaterial({
    color: new THREE.Color(color || '#d97706'),
    specular: new THREE.Color(0x94a3b8),
    shininess: 60,
  });

  // Shank
  const shankGeo = new THREE.CylinderGeometry(diam / 2, diam / 2, shankL, 16);
  const shankMesh = new THREE.Mesh(shankGeo, boltMat);
  group.add(shankMesh);

  // Hex Head
  const hexHeadGeo = new THREE.CylinderGeometry(headR, headR, headH, 6);
  const headMesh = new THREE.Mesh(hexHeadGeo, boltMat);
  headMesh.position.y = grip / 2 + headH / 2;
  group.add(headMesh);

  // Hex Nut
  const hexNutGeo = new THREE.CylinderGeometry(headR, headR, headH, 6);
  const nutMesh = new THREE.Mesh(hexNutGeo, boltMat);
  nutMesh.position.y = -(grip / 2 + headH / 2);
  group.add(nutMesh);

  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.set(rot[0], rot[1], rot[2]);
  return group;
}

// Build column assembly group using dedicated parametric builder
function buildColumn(
  profile?: Profile,
  length: number = 2400,
  color: string = '#1e293b',
  registerPart?: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  let compConfig = profile?.compositeConfig;
  if (!compConfig) {
    try {
      compConfig = useAppStore.getState().colCompositeConfig;
    } catch {
      // ignore
    }
  }

  return buildColumn3D(profile, {
    length,
    color,
    coverPlateColor: '#64748b',
    battenColor: '#475569',
    registerPart,
    compositeConfig: compConfig,
  });
}

// Build primary beam (for beam-beam)
function buildMainBeam(profile?: Profile, length: number = 2000, color: string = '#1e293b'): THREE.Group {
  const group = new THREE.Group();
  const p = profile || { h: 300, b: 150, tw: 7.1, tf: 10.7, type: 'I-Section' };
  const h = Math.max(50, p.h || 300);
  const b = Math.max(50, p.b || 150);
  const tw = Math.max(2, p.tw || 7.1);
  const tf = Math.max(2, p.tf || 10.7);

  if (p.type === 'Pipe') {
    const radius = h / 2;
    const cylGeo = new THREE.CylinderGeometry(radius, radius, length, 32);
    const cylMat = new THREE.MeshPhongMaterial({ color: new THREE.Color(color), specular: 0x334155, shininess: 30 });
    const cylMesh = new THREE.Mesh(cylGeo, cylMat);
    cylMesh.rotation.x = Math.PI / 2;
    group.add(cylMesh);
    return group;
  }

  // Web
  group.add(createSteelBox(tw, h - 2 * tf, length, color, [0, 0, 0]));
  // Top Flange
  group.add(createSteelBox(b, tf, length, color, [0, h / 2 - tf / 2, 0]));
  // Bottom Flange
  group.add(createSteelBox(b, tf, length, color, [0, -h / 2 + tf / 2, 0]));
  return group;
}

// Build secondary connected beam (supports standard I-section and RBS Dogbone cut)
function buildSecondaryBeam(
  profile?: Profile,
  length: number = 1300,
  startX: number = 150,
  color: string = '#0f766e',
  input?: CalcInput
): THREE.Group {
  const group = new THREE.Group();
  const p = profile || { h: 270, b: 135, tw: 6.6, tf: 10.2, type: 'I-Section' };
  const h = Math.max(50, p.h || 270);
  const b = Math.max(50, p.b || 135);
  const tw = Math.max(2, p.tw || 6.6);
  const tf = Math.max(2, p.tf || 10.2);

  const isRBS = (input?.connectionCategory === 'moment' && input?.momentConnectionType === 'RBS') ||
                input?.connectionFamily === 'rbs' ||
                (input as any)?.momentConnectionType === 'RBS';

  if (isRBS) {
    // RBS (Reduced Beam Section / Dogbone) Geometry per AISC 358-16 Chapter 5
    const rbsA = Number(input?.rbsA) > 0 ? Number(input?.rbsA) : Math.round(0.60 * b);
    const rbsB = Number(input?.rbsB) > 0 ? Number(input?.rbsB) : Math.round(0.75 * h);
    const rbsC = Number(input?.rbsC) > 0 ? Number(input?.rbsC) : Math.round(0.20 * b);
    const R = Math.round((4 * Math.pow(rbsC, 2) + Math.pow(rbsB, 2)) / (8 * Math.max(rbsC, 1)));

    // Web
    const webLen = length;
    const webCx = startX + webLen / 2;
    group.add(createSteelBox(webLen, h - 2 * tf, tw, color, [webCx, 0, 0]));

    // Build RBS Flange with Circular Cutout (Top & Bottom Flanges)
    const buildRBSFlange = (flangeY: number) => {
      const flGroup = new THREE.Group();

      // 1. Zone before cut: from startX to startX + rbsA
      const preLen = rbsA;
      flGroup.add(createSteelBox(preLen, tf, b, color, [startX + preLen / 2, flangeY, 0]));

      // 2. RBS Cutout zone: segmented circular reduction (16 smooth slices)
      const numSlices = 16;
      const sliceDx = rbsB / numSlices;
      const halfB = rbsB / 2;

      for (let i = 0; i < numSlices; i++) {
        const xLocal = (i + 0.5) * sliceDx;
        const distFromMid = Math.abs(xLocal - halfB);
        // Circular equation: y = R - sqrt(R^2 - x^2)
        const radSq = R * R;
        const distSq = distFromMid * distFromMid;
        const cutDepth = distSq < radSq ? Math.min(rbsC, R - Math.sqrt(radSq - distSq)) : rbsC;
        const reducedWidth = Math.max(tw * 2, b - 2 * cutDepth);

        const sliceCenterX = startX + rbsA + xLocal;
        flGroup.add(createSteelBox(sliceDx + 0.5, tf, reducedWidth, color, [sliceCenterX, flangeY, 0]));
      }

      // 3. Zone after cut: from startX + rbsA + rbsB to end of beam
      const postStartX = startX + rbsA + rbsB;
      const postLen = Math.max(10, (startX + length) - postStartX);
      flGroup.add(createSteelBox(postLen, tf, b, color, [postStartX + postLen / 2, flangeY, 0]));

      return flGroup;
    };

    // Top Flange
    group.add(buildRBSFlange(h / 2 - tf / 2));
    // Bottom Flange
    group.add(buildRBSFlange(-h / 2 + tf / 2));

    return group;
  }

  const cx = startX + length / 2;
  // Standard Web
  group.add(createSteelBox(length, h - 2 * tf, tw, color, [cx, 0, 0]));
  // Top Flange
  group.add(createSteelBox(length, tf, b, color, [cx, h / 2 - tf / 2, 0]));
  // Bottom Flange
  group.add(createSteelBox(length, tf, b, color, [cx, -h / 2 + tf / 2, 0]));
  return group;
}

// Build moment connection detailing
function buildMomentDetails(
  input: CalcInput,
  startX: number,
  colors: ColorSettings,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();
  const col = input.columnProfile || { h: 300, b: 300, tw: 10, tf: 15 };
  const beam = input.beamProfile || { h: 300, b: 150, tw: 7.1, tf: 10.7 };
  const colH = Math.max(50, col.h || 300);
  const colTw = Math.max(2, col.tw || 10);
  const colTf = Math.max(2, col.tf || 15);
  const beamH = Math.max(50, beam.h || 300);
  const beamB = Math.max(50, beam.b || 150);
  const beamTw = Math.max(2, beam.tw || 7.1);
  const beamTf = Math.max(2, beam.tf || 10.7);

  const topFlangeY = beamH / 2;
  const botFlangeY = -beamH / 2;

  const continuityPlateThick = Math.max(beamTf, 12);
  const continuityPlateWidth = Math.max(10, colH - 2 * colTf);
  const continuityPlateDepth = Math.max(10, ((col.b || 300) - colTw) / 2);

  const isWufw = input.momentConnectionType === 'WUF-W';
  const isEndPlate = input.momentConnectionType === 'EndPlate' || input.connectionFamily === 'end_plate';
  const isStiffened = input.momentConnectionType === 'EndPlate';
  const isRBS = input.momentConnectionType === 'RBS' || input.connectionFamily === 'rbs';

  // Continuity plates (Top: +Y, Bottom: -Y)
  const topCpGroup = new THREE.Group();
  topCpGroup.add(createSteelBox(continuityPlateWidth, continuityPlateThick, continuityPlateDepth, colors.angle, [0, topFlangeY, continuityPlateDepth / 2 + colTw / 2]));
  topCpGroup.add(createSteelBox(continuityPlateWidth, continuityPlateThick, continuityPlateDepth, colors.angle, [0, topFlangeY, -(continuityPlateDepth / 2 + colTw / 2)]));
  root.add(topCpGroup);
  registerPart(topCpGroup, new THREE.Vector3(0, 1, 0), 55);

  const botCpGroup = new THREE.Group();
  botCpGroup.add(createSteelBox(continuityPlateWidth, continuityPlateThick, continuityPlateDepth, colors.angle, [0, botFlangeY, continuityPlateDepth / 2 + colTw / 2]));
  botCpGroup.add(createSteelBox(continuityPlateWidth, continuityPlateThick, continuityPlateDepth, colors.angle, [0, botFlangeY, -(continuityPlateDepth / 2 + colTw / 2)]));
  root.add(botCpGroup);
  registerPart(botCpGroup, new THREE.Vector3(0, -1, 0), 55);

  // Column Panel Zone Web Doubler Plate (if hasWebDoubler or panel zone requires it)
  const hasDoubler = Boolean(input.hasWebDoubler || (input as any).hasWebDoubler);
  if (hasDoubler) {
    const doublerThk = Number((input as any).webDoublerThickness || input.webDoublerThickness || 12);
    const doublerH = Math.max(40, beamH - continuityPlateThick);
    const doublerW = Math.max(10, colH - 2 * colTf - 4);
    const doublerGroup = new THREE.Group();
    // Front web doubler plate
    doublerGroup.add(createSteelBox(doublerW, doublerH, doublerThk, '#64748b', [0, 0, colTw / 2 + doublerThk / 2]));
    // Perimeter welding
    doublerGroup.add(createSteelBox(doublerW, 6, 6, colors.weld, [0, doublerH / 2, colTw / 2 + doublerThk + 3]));
    doublerGroup.add(createSteelBox(doublerW, 6, 6, colors.weld, [0, -doublerH / 2, colTw / 2 + doublerThk + 3]));
    root.add(doublerGroup);
    registerPart(doublerGroup, new THREE.Vector3(0, 0, 1), 60);
  }

  // RBS Seismic Detailing: CJP Flange Welds + Web Shear Tab + Backing Bars
  if (isRBS) {
    const rbsWeldGroup = new THREE.Group();
    // 1. CJP Groove Welds connecting beam flanges to column flange
    rbsWeldGroup.add(createSteelBox(14, beamTf * 1.15, beamB, colors.weld, [startX + 7, topFlangeY, 0]));
    rbsWeldGroup.add(createSteelBox(14, beamTf * 1.15, beamB, colors.weld, [startX + 7, botFlangeY, 0]));

    // 2. Steel Backing Bars
    rbsWeldGroup.add(createSteelBox(6, 6, beamB, '#475569', [startX + 14, topFlangeY - beamTf / 2 - 3, 0]));
    rbsWeldGroup.add(createSteelBox(6, 6, beamB, '#475569', [startX + 14, botFlangeY + beamTf / 2 + 3, 0]));

    // 3. Beam Web Shear Tab Plate (Bolted Web Shear Connection per AISC 358)
    const tabH = Math.max(60, beamH - 2 * beamTf - 50);
    const tabW = 90;
    const tabThk = 10;
    const tabGroup = new THREE.Group();
    // Shear plate on one side of beam web
    tabGroup.add(createSteelBox(tabW, tabH, tabThk, colors.angle, [startX + tabW / 2 + 5, 0, beamTw / 2 + tabThk / 2]));
    // Weld connecting shear tab to column face
    tabGroup.add(createSteelBox(6, tabH, 8, colors.weld, [startX + 3, 0, beamTw / 2 + tabThk / 2]));

    // 3 to 4 High-Strength Bolts penetrating shear tab & beam web
    const boltRows = Math.min(5, Math.max(2, Math.floor(tabH / 65)));
    const boltPitch = (tabH - 40) / Math.max(1, boltRows - 1);
    const boltStartY = ((boltRows - 1) * boltPitch) / 2;
    for (let r = 0; r < boltRows; r++) {
      const bY = boltStartY - r * boltPitch;
      const bX = startX + tabW / 2 + 10;
      // Bolt cylinder
      const boltGeo = new THREE.CylinderGeometry(8, 8, tabThk + beamTw + 16, 12);
      const boltMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
      const boltMesh = new THREE.Mesh(boltGeo, boltMat);
      boltMesh.rotation.x = Math.PI / 2;
      boltMesh.position.set(bX, bY, 0);
      tabGroup.add(boltMesh);
      // Bolt Head (hex cap)
      tabGroup.add(createSteelBox(16, 16, 5, '#334155', [bX, bY, beamTw / 2 + tabThk + 4]));
      // Bolt Nut
      tabGroup.add(createSteelBox(16, 16, 5, '#334155', [bX, bY, -(beamTw / 2 + 4)]));
    }

    root.add(rbsWeldGroup);
    root.add(tabGroup);
    registerPart(rbsWeldGroup, new THREE.Vector3(1, 0, 0), 45);
    registerPart(tabGroup, new THREE.Vector3(0, 0, 1), 50);
  }

  // Flange & Web Welds for WUF-W (100% Welded Connection - Zero Bolts)
  if (isWufw) {
    const weldsGroup = new THREE.Group();
    weldsGroup.add(createSteelBox(15, beamTf * 1.2, beamB, colors.weld, [startX + 7.5, topFlangeY, 0]));
    weldsGroup.add(createSteelBox(15, beamTf * 1.2, beamB, colors.weld, [startX + 7.5, botFlangeY, 0]));
    const webClearH = Math.max(40, beamH - 2 * beamTf - 30);
    weldsGroup.add(createSteelBox(10, webClearH, beamTw + 6, colors.weld, [startX + 5, 0, 0]));
    root.add(weldsGroup);
    registerPart(weldsGroup, new THREE.Vector3(1, 0, 0), 75);
  }

  // Moment End Plate
  if (isEndPlate) {
    const endPlateGroup = new THREE.Group();
    endPlateGroup.add(createSteelBox(25, beamH + 180, beamB + 40, colors.angle, [startX + 12.5, 0, 0]));
    if (isStiffened) {
      endPlateGroup.add(createSteelBox(90, 80, 12, colors.angle, [startX + 55, topFlangeY + 45, 0]));
      endPlateGroup.add(createSteelBox(90, 80, 12, colors.angle, [startX + 55, botFlangeY - 45, 0]));
    }
    root.add(endPlateGroup);
    registerPart(endPlateGroup, new THREE.Vector3(1, 0, 0), 75);
  }

  // Bolted Flange Plate (BFP) Moment Connection
  const isBFP = input.momentConnectionType === 'BFP';
  if (isBFP) {
    const bfpGroup = new THREE.Group();
    const tfp = Math.max(12, Math.round(beamTf * 1.2));
    const bfp = beamB;
    const lfp = Math.max(350, Math.round(beamH * 0.9));

    // Top Flange Splice Plate
    bfpGroup.add(createSteelBox(lfp, tfp, bfp, colors.angle, [startX + lfp / 2, topFlangeY + tfp / 2, 0]));
    // Bottom Flange Splice Plate
    bfpGroup.add(createSteelBox(lfp, tfp, bfp, colors.angle, [startX + lfp / 2, botFlangeY - tfp / 2, 0]));

    // CJP Welds connecting plates to column face
    bfpGroup.add(createSteelBox(14, tfp, bfp, colors.weld, [startX + 7, topFlangeY + tfp / 2, 0]));
    bfpGroup.add(createSteelBox(14, tfp, bfp, colors.weld, [startX + 7, botFlangeY - tfp / 2, 0]));

    // Web Shear Tab Plate
    const tabH = Math.max(60, beamH - 2 * beamTf - 50);
    const tabW = 90;
    const tabThk = 10;
    bfpGroup.add(createSteelBox(tabW, tabH, tabThk, colors.angle, [startX + tabW / 2 + 5, 0, beamTw / 2 + tabThk / 2]));
    bfpGroup.add(createSteelBox(6, tabH, 8, colors.weld, [startX + 3, 0, beamTw / 2 + tabThk / 2]));

    // Flange Fasteners (2 rows along each plate)
    const boltCols = 4;
    const boltGauge = Math.max(50, beamB - 60);
    for (let c = 0; c < boltCols; c++) {
      const bx = startX + 90 + c * 65;
      [-boltGauge / 2, boltGauge / 2].forEach(bz => {
        // Top bolt cylinder
        const bTop = new THREE.Mesh(
          new THREE.CylinderGeometry(7, 7, tfp + beamTf + 16, 10),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
        );
        bTop.position.set(bx, topFlangeY, bz);
        bfpGroup.add(bTop);
        // Top hex head
        bfpGroup.add(createSteelBox(15, 5, 15, '#334155', [bx, topFlangeY + tfp + 2.5, bz]));

        // Bottom bolt cylinder
        const bBot = new THREE.Mesh(
          new THREE.CylinderGeometry(7, 7, tfp + beamTf + 16, 10),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
        );
        bBot.position.set(bx, botFlangeY, bz);
        bfpGroup.add(bBot);
        // Bottom hex head
        bfpGroup.add(createSteelBox(15, 5, 15, '#334155', [bx, botFlangeY - tfp - 2.5, bz]));
      });
    }

    root.add(bfpGroup);
    registerPart(bfpGroup, new THREE.Vector3(1, 0, 0), 65);
  }

  return root;
}

// Build cleats, angles, or end plates
function buildCleats(
  input: CalcInput,
  startX: number,
  color: string,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();
  const isDoubleAngle = input.connectionFamily === 'double_angle';
  const isEndPlate = input.connectionFamily === 'end_plate';
  const isSeat = input.connectionFamily === 'seated' || input.connectionFamily === 'top_seat_angle';
  const isTopSeat = input.connectionFamily === 'top_seat_angle';

  const connProfile = ((isDoubleAngle || isSeat) ? input.angleProfile : input.plateProfile)
    || input.angleProfile
    || input.plateProfile
    || { h: 120, b: 80, tw: 10, tf: 10, name: 'L 120x80x10' };

  const ah = Math.max(30, connProfile?.h || 120);
  const ab = Math.max(30, connProfile?.b || 80);
  const at = Math.max(3, connProfile?.tw || 10);
  const beamTw = Math.max(2, input.beamProfile?.tw || 7.1);
  const beamH = Math.max(50, input.beamProfile?.h || 300);

  if (isSeat) {
    const seatLength = Math.min(input.columnProfile?.b || 200, Math.max(input.beamProfile?.b || 120, 140));
    // Bottom Seat Angle (-Y)
    const bottomSeat = new THREE.Group();
    bottomSeat.add(createSteelBox(ab, at, seatLength, color, [startX + ab / 2, -beamH / 2 - at / 2, 0]));
    bottomSeat.add(createSteelBox(at, ah, seatLength, color, [startX + at / 2, -beamH / 2 - ah / 2, 0]));
    root.add(bottomSeat);
    registerPart(bottomSeat, new THREE.Vector3(0, -1, 0), 90);

    if (isTopSeat) {
      // Top Seat Angle (+Y)
      const topSeat = new THREE.Group();
      topSeat.add(createSteelBox(ab, at, seatLength, color, [startX + ab / 2, beamH / 2 + at / 2, 0]));
      topSeat.add(createSteelBox(at, ah, seatLength, color, [startX + at / 2, beamH / 2 + ah / 2, 0]));
      root.add(topSeat);
      registerPart(topSeat, new THREE.Vector3(0, 1, 0), 90);
    }
    return root;
  }

  const isWelded = input.fastenerType === 'welded' || 
    input.fasteningMethod === 'welded' || 
    (input as any).connectionMethod === 'welded' ||
    input.detailing === 'WUF-W' ||
    input.detailing === 'WFP';

  const d_beam = Math.max(50, input.beamProfile?.h || 300);
  const tf_beam = Math.max(2, input.beamProfile?.tf || 10);
  const r_beam = Number(input.beamProfile?.r || 12);
  const T_beam = Math.max(80, d_beam - 2 * (tf_beam + r_beam));
  const L_min = Math.round(Math.max(0.65 * T_beam, 100) / 5) * 5;
  const L_max = Math.max(L_min, T_beam - 10);

  let length: number;
  if (isWelded) {
    const userL = Number(input.weldLength || (input as any).angleLength || 0);
    length = userL >= 60 ? Math.min(L_max, Math.max(L_min, userL)) : L_min;
  } else {
    const diam = input.bolt?.diameter || 20;
    const spacingY = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * diam, 40);
    const edgeDist = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * diam, 25);
    const calculatedLength = (Math.max(1, input.boltRows || 2) - 1) * spacingY + 2 * edgeDist;
    length = Math.min(calculatedLength, L_max);
  }

  if (!isDoubleAngle) {
    if (isEndPlate) {
      const endPlateGroup = new THREE.Group();
      endPlateGroup.add(createSteelBox(at, length, ah, color, [startX + at / 2, 0, 0]));
      root.add(endPlateGroup);
      registerPart(endPlateGroup, new THREE.Vector3(1, 0, 0), 75);
      return root;
    }
    // Single Plate (Fin plate / Shear tab) -> moves +Z
    const finPlateGroup = new THREE.Group();
    finPlateGroup.add(createSteelBox(ah, length, at, color, [startX + ah / 2, 0, beamTw / 2 + at / 2]));
    root.add(finPlateGroup);
    registerPart(finPlateGroup, new THREE.Vector3(0, 0, 1), 85);
    return root;
  }

  // True L-Shape Double Angle: Left angle (+Z) and Right angle (-Z)
  // Each angle consists of two orthogonal legs:
  // 1. Web Leg (ab x length x at) flat against the beam web
  // 2. Column Leg (at x length x ah) flat against the column face
  const leftAngle = new THREE.Group();
  leftAngle.add(createSteelBox(ab, length, at, color, [startX + ab / 2, 0, (beamTw / 2 + at / 2)]));
  leftAngle.add(createSteelBox(at, length, ah, color, [startX + at / 2, 0, (beamTw / 2 + ah / 2)]));
  root.add(leftAngle);
  registerPart(leftAngle, new THREE.Vector3(0, 0, 1), 85);

  const rightAngle = new THREE.Group();
  rightAngle.add(createSteelBox(ab, length, at, color, [startX + ab / 2, 0, -(beamTw / 2 + at / 2)]));
  rightAngle.add(createSteelBox(at, length, ah, color, [startX + at / 2, 0, -(beamTw / 2 + ah / 2)]));
  root.add(rightAngle);
  registerPart(rightAngle, new THREE.Vector3(0, 0, -1), 85);

  return root;
}

// Build fasteners (bolts or welds)
function buildFasteners(
  input: CalcInput,
  startX: number,
  colors: ColorSettings,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();
  const isDoubleAngle = input.connectionFamily === 'double_angle';
  const isEndPlate = input.connectionFamily === 'end_plate';
  const isSeat = input.connectionFamily === 'seated' || input.connectionFamily === 'top_seat_angle';
  const isTopSeat = input.connectionFamily === 'top_seat_angle';
  const isSinglePlate = !isDoubleAngle && !isEndPlate && !isSeat;

  const connProfile = ((isDoubleAngle || isSeat) ? input.angleProfile : input.plateProfile)
    || input.angleProfile
    || input.plateProfile
    || { h: 120, b: 80, tw: 10, tf: 10, name: 'Default' };

  const ah = Math.max(30, connProfile?.h || 120);
  const ab = Math.max(30, connProfile?.b || 80);
  const at = Math.max(3, connProfile?.tw || 10);
  const beamTw = Math.max(2, input.beamProfile?.tw || 7.1);
  const beamH = Math.max(50, input.beamProfile?.h || 300);
  const colTf = Math.max(2, input.columnProfile?.tf || 15);
  const diam = input.bolt?.diameter || 20;

  if (isSeat) {
    const seatLength = Math.min(input.columnProfile?.b || 200, Math.max(input.beamProfile?.b || 120, 140));
    const wSize = Math.max(3, input.weldSize || 6);

    if (input.fasteningMethod === 'welded') {
      const weldGroup = new THREE.Group();
      weldGroup.add(createSteelBox(wSize, ah, wSize, colors.weld, [startX + wSize / 2, -beamH / 2 - ah / 2, seatLength / 2]));
      weldGroup.add(createSteelBox(wSize, ah, wSize, colors.weld, [startX + wSize / 2, -beamH / 2 - ah / 2, -seatLength / 2]));
      weldGroup.add(createSteelBox(wSize, wSize, Math.min(input.beamProfile?.b || 120, seatLength), colors.weld, [startX + ab - wSize / 2, -beamH / 2 - at - wSize / 2, 0]));
      if (isTopSeat) {
        weldGroup.add(createSteelBox(wSize, ah, wSize, colors.weld, [startX + wSize / 2, beamH / 2 + ah / 2, seatLength / 2]));
        weldGroup.add(createSteelBox(wSize, ah, wSize, colors.weld, [startX + wSize / 2, beamH / 2 + ah / 2, -seatLength / 2]));
        weldGroup.add(createSteelBox(wSize, wSize, Math.min(input.beamProfile?.b || 120, seatLength), colors.weld, [startX + ab - wSize / 2, beamH / 2 + at + wSize / 2, 0]));
      }
      root.add(weldGroup);
      registerPart(weldGroup, new THREE.Vector3(0, -1, 0), 120);
      return root;
    } else {
      const supportGrip = colTf + at;
      const boltX = startX + (at - colTf) / 2;
      const boltsLeft = new THREE.Group();
      const boltsRight = new THREE.Group();
      for (let r = 0; r < Math.min(input.boltRows || 2, 2); r++) {
        const y = -beamH / 2 - 25 - r * 45;
        boltsLeft.add(createBolt([boltX, y, seatLength / 4], [0, 0, Math.PI / 2], supportGrip, diam, colors.bolt));
        boltsRight.add(createBolt([boltX, y, -seatLength / 4], [0, 0, Math.PI / 2], supportGrip, diam, colors.bolt));
      }
      root.add(boltsLeft);
      registerPart(boltsLeft, new THREE.Vector3(0, 0, 1), 170);
      root.add(boltsRight);
      registerPart(boltsRight, new THREE.Vector3(0, 0, -1), 170);
      return root;
    }
  }

  const isWelded = input.fastenerType === 'welded' || 
    input.fasteningMethod === 'welded' || 
    (input as any).connectionMethod === 'welded' ||
    input.detailing === 'WUF-W' ||
    input.detailing === 'WFP';

  const d_beam = Math.max(50, input.beamProfile?.h || 300);
  const tf_beam = Math.max(2, input.beamProfile?.tf || 10);
  const r_beam = Number(input.beamProfile?.r || 12);
  const T_beam = Math.max(80, d_beam - 2 * (tf_beam + r_beam));
  const L_min = Math.round(Math.max(0.65 * T_beam, 100) / 5) * 5;
  const L_max = Math.max(L_min, T_beam - 10);

  const spacingY = input.spacingMode === 'manual' && input.boltSpacing ? input.boltSpacing : Math.max(3 * diam, 40);
  const edgeDist = input.spacingMode === 'manual' && input.edgeDistance ? input.edgeDistance : Math.max(1.5 * diam, 25);
  const calculatedLength = (Math.max(1, input.boltRows || 2) - 1) * spacingY + 2 * edgeDist;

  let length: number;
  if (isWelded) {
    const userL = Number(input.weldLength || (input as any).angleLength || 0);
    length = userL >= 60 ? Math.min(L_max, Math.max(L_min, userL)) : L_min;
  } else {
    length = Math.min(calculatedLength, L_max);
  }

  if (isWelded) {
    const wSize = Math.max(3, input.weldSize || 6);
    const weldGroup = new THREE.Group();

    if (isDoubleAngle) {
      // Right Angle (+Z):
      // 1. Column leg vertical weld along the heel/toe at startX
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + wSize / 2, 0, beamTw / 2 + ah - wSize / 2]));
      // 2. Web leg vertical weld along toe at startX + ab
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + ab - wSize / 2, 0, beamTw / 2 + at + wSize / 2]));
      // 3. Web leg top horizontal weld at +length/2
      weldGroup.add(createSteelBox(Math.max(10, ab - at), wSize, wSize, colors.weld, [startX + at + (ab - at) / 2, length / 2 - wSize / 2, beamTw / 2 + at + wSize / 2]));
      // 4. Web leg bottom horizontal weld at -length/2
      weldGroup.add(createSteelBox(Math.max(10, ab - at), wSize, wSize, colors.weld, [startX + at + (ab - at) / 2, -length / 2 + wSize / 2, beamTw / 2 + at + wSize / 2]));

      // Left Angle (-Z):
      // 1. Column leg vertical weld
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + wSize / 2, 0, -(beamTw / 2 + ah - wSize / 2)]));
      // 2. Web leg vertical weld
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + ab - wSize / 2, 0, -(beamTw / 2 + at + wSize / 2)]));
      // 3. Web leg top horizontal weld
      weldGroup.add(createSteelBox(Math.max(10, ab - at), wSize, wSize, colors.weld, [startX + at + (ab - at) / 2, length / 2 - wSize / 2, -(beamTw / 2 + at + wSize / 2)]));
      // 4. Web leg bottom horizontal weld
      weldGroup.add(createSteelBox(Math.max(10, ab - at), wSize, wSize, colors.weld, [startX + at + (ab - at) / 2, -length / 2 + wSize / 2, -(beamTw / 2 + at + wSize / 2)]));
    } else if (isEndPlate) {
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + at + wSize / 2, 0, beamTw / 2 + wSize / 2]));
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + at + wSize / 2, 0, -(beamTw / 2 + wSize / 2)]));
    } else {
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + wSize / 2, 0, beamTw / 2 + at + wSize / 2]));
      weldGroup.add(createSteelBox(wSize, length, wSize, colors.weld, [startX + ah - wSize / 2, 0, beamTw / 2 + at + wSize / 2]));
      weldGroup.add(createSteelBox(ah, wSize, wSize, colors.weld, [startX + ah / 2, length / 2 - wSize / 2, beamTw / 2 + at + wSize / 2]));
      weldGroup.add(createSteelBox(ah, wSize, wSize, colors.weld, [startX + ah / 2, -length / 2 + wSize / 2, beamTw / 2 + at + wSize / 2]));
    }

    root.add(weldGroup);
    registerPart(weldGroup, new THREE.Vector3(0.5, 0, 0.5), 50);
    return root;
  }

  const rows = input.boltRows || 3;
  const cols = input.boltCols || 1;
  let actualSpacingY = spacingY;
  if (calculatedLength > length && rows > 1) {
    actualSpacingY = (length - 2 * Math.max(edgeDist, 20)) / (rows - 1);
  }
  const startY = -((rows - 1) * actualSpacingY) / 2;

  const boltsSupportLeft = new THREE.Group();
  const boltsSupportRight = new THREE.Group();
  const boltsBeamWeb = new THREE.Group();

  for (let r = 0; r < rows; r++) {
    const y = startY + r * actualSpacingY;

    // Support side bolts
    if (isDoubleAngle || isEndPlate) {
      const supportGrip = colTf + at;
      const supportBoltX = startX + (at - colTf) / 2;
      const supportGauge = isEndPlate ? Math.max(ah / 3, diam * 1.5) : (beamTw / 2 + Math.max(ah / 2, 40));
      boltsSupportLeft.add(createBolt([supportBoltX, y, supportGauge], [0, 0, Math.PI / 2], supportGrip, diam, colors.bolt));
      boltsSupportRight.add(createBolt([supportBoltX, y, -supportGauge], [0, 0, Math.PI / 2], supportGrip, diam, colors.bolt));
    }

    // Beam side bolts
    if (isDoubleAngle || isSinglePlate) {
      const beamGrip = isSinglePlate ? (beamTw + at) : (beamTw + 2 * at);
      let spacingX = Math.max(3 * diam, 50);
      let startOffset = isSinglePlate ? (ah / 2) : (at + (ab - at) / 2);
      if (cols > 1) {
        startOffset = isSinglePlate ? edgeDist : (at + edgeDist);
        spacingX = isSinglePlate ? ((ah - 2 * edgeDist) / (cols - 1)) : ((ab - at - 2 * edgeDist) / (cols - 1));
      }

      for (let c = 0; c < cols; c++) {
        const bx = startX + startOffset + c * spacingX;
        const bz = isSinglePlate ? (at / 2) : 0;
        boltsBeamWeb.add(createBolt([bx, y, bz], [Math.PI / 2, 0, 0], beamGrip, diam, colors.bolt));
      }
    }
  }

  if (boltsSupportLeft.children.length > 0) {
    root.add(boltsSupportLeft);
    registerPart(boltsSupportLeft, new THREE.Vector3(0, 0, 1), 170);
  }
  if (boltsSupportRight.children.length > 0) {
    root.add(boltsSupportRight);
    registerPart(boltsSupportRight, new THREE.Vector3(0, 0, -1), 170);
  }
  if (boltsBeamWeb.children.length > 0) {
    root.add(boltsBeamWeb);
    registerPart(boltsBeamWeb, new THREE.Vector3(0, 0, 1), 160);
  }

  return root;
}

// Build Base Plate 3D Assembly (Column-Base) with multi-layered exploded parts
function buildBasePlateAssembly(
  input: CalcInput,
  colors: ColorSettings,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();

  const Bp = Math.max(400, input.basePlatePedestalB || 600);
  const Np = Math.max(400, input.basePlatePedestalN || 600);
  const B = Math.max(250, input.basePlateB || 450);
  const N = Math.max(250, input.basePlateN || 450);
  const tp = Math.max(10, input.basePlateTp || 25);
  const tg = Math.max(15, input.basePlateGroutThickness || 30);
  const anchorD = input.anchorBoltDiameter || 24;
  const count = input.anchorBoltCount || 4;

  // 1. Foundation Pedestal (Stationary [0, 0, 0])
  const pedestalGroup = new THREE.Group();
  const pedDepth = 350;
  const pedMesh = createSteelBox(B, pedDepth, N, '#1e293b', [0, -pedDepth / 2 - tg, 0]);
  pedestalGroup.add(pedMesh);
  root.add(pedestalGroup);
  registerPart(pedestalGroup, new THREE.Vector3(0, 0, 0), 0);

  // 2. Grout Layer (+Y: 35mm)
  const groutGroup = new THREE.Group();
  const groutMesh = createSteelBox(B * 0.95, tg, N * 0.95, '#64748b', [0, -tg / 2, 0]);
  groutGroup.add(groutMesh);
  root.add(groutGroup);
  registerPart(groutGroup, new THREE.Vector3(0, 1, 0), 35);

  // 3. Steel Base Plate (+Y: 120mm)
  const plateGroup = new THREE.Group();
  const plateMesh = createSteelBox(B, tp, N, colors.angle || '#f59e0b', [0, tp / 2, 0]);
  plateGroup.add(plateMesh);
  root.add(plateGroup);
  registerPart(plateGroup, new THREE.Vector3(0, 1, 0), 120);

  // 4. Column Stub (+Y: 240mm)
  const colGroup = new THREE.Group();
  const colHeight = 1200;
  const colMesh = buildColumn(input.columnProfile, colHeight, colors.column || '#1e293b', registerPart);
  colMesh.position.set(0, tp + colHeight / 2, 0);
  colGroup.add(colMesh);
  root.add(colGroup);
  registerPart(colGroup, new THREE.Vector3(0, 1, 0), 240);

  // Base Plate Fillet Welds (+Y: 180mm)
  const weldSize = input.basePlateWeldSize || 8;
  const weldGroup = new THREE.Group();
  const colH = Math.max(50, input.columnProfile?.h || 300);
  const rawColB = Math.max(50, input.columnProfile?.b || 300);
  const compCfg = input.columnProfile?.compositeConfig;
  const gap = (compCfg?.arrangement === 'spaced') ? (compCfg.gap ?? 100) : 0;
  const colB = rawColB + gap;
  weldGroup.add(createSteelBox(colH + 2 * weldSize, weldSize, weldSize, colors.weld, [0, tp + weldSize / 2, colB / 2 + weldSize / 2]));
  weldGroup.add(createSteelBox(colH + 2 * weldSize, weldSize, weldSize, colors.weld, [0, tp + weldSize / 2, -colB / 2 - weldSize / 2]));
  root.add(weldGroup);
  registerPart(weldGroup, new THREE.Vector3(0, 1, 0), 180);

  // 5. Anchor Bolts, Washers, and Nuts
  const boltsGroup = new THREE.Group();
  const washersGroup = new THREE.Group();
  const nutsGroup = new THREE.Group();

  const edgeDist = Math.max(45, input.anchorEdgeDistance || 55);
  const spanX = (B - 2 * edgeDist) / 2;
  const spanZ = (N - 2 * edgeDist) / 2;

  const boltCoords: [number, number][] = [
    [-spanX, -spanZ],
    [spanX, -spanZ],
    [-spanX, spanZ],
    [spanX, spanZ],
  ];

  if (count >= 6) {
    boltCoords.push([-spanX, 0], [spanX, 0]);
  }
  if (count >= 8) {
    boltCoords.push([0, -spanZ], [0, spanZ]);
  }

  const boltGrip = tp + tg + 150;
  boltCoords.forEach(([bx, bz]) => {
    // Bolt shank
    const shank = createSteelBox(anchorD, boltGrip, anchorD, colors.bolt || '#d97706', [bx, -tg - 40, bz]);
    boltsGroup.add(shank);

    // Washer
    const washer = createSteelBox(anchorD * 1.8, 6, anchorD * 1.8, '#cbd5e1', [bx, tp + 3, bz]);
    washersGroup.add(washer);

    // Heavy Hex Nut
    const nut = createSteelBox(anchorD * 1.6, anchorD * 0.8, anchorD * 1.6, colors.bolt || '#d97706', [bx, tp + 6 + (anchorD * 0.8) / 2, bz]);
    nutsGroup.add(nut);
  });

  root.add(boltsGroup);
  registerPart(boltsGroup, new THREE.Vector3(0, 1, 0), 70);

  root.add(washersGroup);
  registerPart(washersGroup, new THREE.Vector3(0, 1, 0), 280);

  root.add(nutsGroup);
  registerPart(nutsGroup, new THREE.Vector3(0, 1, 0), 350);

  return root;
}

// Build Bracing Gusset Plate 3D Assembly with vector explosion
function buildBracingGussetAssembly(
  input: CalcInput,
  colors: ColorSettings,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();
  const colH = Math.max(50, input.columnProfile?.h || 300);
  const beamH = Math.max(50, input.beamProfile?.h || 300);
  const connX = colH / 2;

  // 1. Column (Stationary)
  const colGroup = new THREE.Group();
  colGroup.add(buildColumn(input.columnProfile, 2400, colors.column, registerPart));
  root.add(colGroup);
  registerPart(colGroup, new THREE.Vector3(0, 0, 0), 0);

  // 2. Beam (Displaced +X)
  const beamGroup = new THREE.Group();
  beamGroup.add(buildSecondaryBeam(input.beamProfile, 1800, connX, colors.beam));
  root.add(beamGroup);
  registerPart(beamGroup, new THREE.Vector3(1, 0, 0), 130);

  // 3. Gusset Plate (Displaced perpendicular out-of-plane +Z)
  const Lgb = Math.max(300, input.gussetBeamLength || 500);
  const Lgc = Math.max(300, input.gussetColumnLength || 500);
  const tg = Math.max(8, input.gussetThickness || 15);
  const thetaDeg = input.braceAngle || 45;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const beamBotY = -beamH / 2;
  const plateCenterX = connX + Lgb / 2;
  const plateCenterY = beamBotY - Lgc / 2;

  const gussetGroup = new THREE.Group();
  gussetGroup.add(createSteelBox(Lgb, Lgc, tg, colors.angle || '#f59e0b', [plateCenterX, plateCenterY, 0]));

  // Interface Welds
  const wgb = input.gussetBeamWeldSize || 8;
  const wgc = input.gussetColumnWeldSize || 8;
  gussetGroup.add(createSteelBox(Lgb, wgb, tg + 2 * wgb, colors.weld, [plateCenterX, beamBotY - wgb / 2, 0]));
  gussetGroup.add(createSteelBox(wgc, Lgc, tg + 2 * wgc, colors.weld, [connX + wgc / 2, plateCenterY, 0]));
  root.add(gussetGroup);
  registerPart(gussetGroup, new THREE.Vector3(0, 0, 1), 90);

  // 4. Diagonal Brace Member (Displaced along incline angle theta)
  const braceW = Math.max(80, input.braceWidth || 160);
  const braceH = Math.max(60, input.braceHeight || 160);
  const braceLen = 1400;
  const braceGroup = new THREE.Group();
  braceGroup.add(createSteelBox(braceLen, braceH, braceW, colors.beam || '#64748b', [braceLen / 2, 0, 0]));

  const braceStartDist = 180;
  const braceOriginX = connX + braceStartDist * Math.cos(thetaRad);
  const braceOriginY = beamBotY - braceStartDist * Math.sin(thetaRad);
  braceGroup.position.set(braceOriginX, braceOriginY, 0);
  braceGroup.rotation.z = -thetaRad;
  root.add(braceGroup);

  const braceExplodeDir = new THREE.Vector3(Math.cos(thetaRad), -Math.sin(thetaRad), 0).normalize();
  registerPart(braceGroup, braceExplodeDir, 200);

  // 5. Fastening (Weld strips or Bolts on Gusset-to-Brace) -> Displaced +Z
  const fastenersGroup = new THREE.Group();
  if (input.braceFasteningMethod === 'bolted') {
    const diam = input.braceBoltDiameter || 20;
    const rows = input.braceBoltRows || 4;
    for (let r = 0; r < rows; r++) {
      const bDist = braceStartDist + 50 + r * 65;
      const bx = connX + bDist * Math.cos(thetaRad);
      const by = beamBotY - bDist * Math.sin(thetaRad);
      fastenersGroup.add(createBolt([bx, by, 0], [0, 0, 0], tg + 30, diam, colors.bolt));
    }
  } else {
    const wSize = input.braceWeldSize || 8;
    const wLen = input.braceWeldLength || 250;
    const wg = new THREE.Group();
    wg.position.set(connX + braceStartDist * Math.cos(thetaRad), beamBotY - braceStartDist * Math.sin(thetaRad), 0);
    wg.rotation.z = -thetaRad;
    const w1 = createSteelBox(wLen, wSize, wSize, colors.weld, [wLen / 2, braceH / 2 + wSize / 2, tg / 2 + wSize / 2]);
    const w2 = createSteelBox(wLen, wSize, wSize, colors.weld, [wLen / 2, -braceH / 2 - wSize / 2, tg / 2 + wSize / 2]);
    wg.add(w1);
    wg.add(w2);
    fastenersGroup.add(wg);
  }
  root.add(fastenersGroup);
  registerPart(fastenersGroup, new THREE.Vector3(0, 0, 1), 160);

  return root;
}

// Build Member Splice 3D Assembly (Column Splice & Beam Splice)
function buildSpliceAssembly(
  input: CalcInput,
  colors: ColorSettings,
  registerPart: (obj: THREE.Object3D, dir: THREE.Vector3, dist: number) => void
): THREE.Group {
  const root = new THREE.Group();
  const detailingType = input.spliceDetailingType || 'bolted_cover_plates';
  const isWeldedCjp = detailingType === 'welded_cjp';
  const isEndPlate = detailingType === 'bolted_end_plate';
  const isBoltedCover = !isWeldedCjp && !isEndPlate;

  // Profiles
  const lowerProfile: Profile = input.lowerColumnProfile || input.columnProfile || { id: 'col-lower', type: 'HEB', h: 260, b: 260, tw: 10, tf: 17.5, name: 'HEB 260' };
  const upperProfile: Profile = input.upperColumnProfile || { id: 'col-upper', type: 'HEB', h: 220, b: 220, tw: 9.5, tf: 16, name: 'HEB 220' };

  const dLower = Math.max(80, lowerProfile.h || 260);
  const bfLower = Math.max(80, lowerProfile.b || 260);
  const tfLower = Math.max(6, lowerProfile.tf || 17.5);

  const dUpper = Math.max(80, upperProfile.h || 220);
  const bfUpper = Math.max(80, upperProfile.b || 220);
  const tfUpper = Math.max(6, upperProfile.tf || 16);
  const twUpper = Math.max(4, upperProfile.tw || 9.5);

  const memberLength = 1100;
  const jointGap = isWeldedCjp ? 6 : 10; // mm

  // 1. Lower Member (Stationary, Y < 0)
  const lowerGroup = new THREE.Group();
  const lowerMesh = buildColumn(lowerProfile, memberLength, colors.column || '#334155', registerPart);
  lowerMesh.position.set(0, -memberLength / 2 - jointGap / 2, 0);
  lowerGroup.add(lowerMesh);
  root.add(lowerGroup);
  registerPart(lowerGroup, new THREE.Vector3(0, 0, 0), 0);

  // 2. Upper Member (Exploded +Y: 180mm)
  const upperGroup = new THREE.Group();
  const upperMesh = buildColumn(upperProfile, memberLength, colors.column || '#475569', registerPart);
  upperMesh.position.set(0, memberLength / 2 + jointGap / 2, 0);
  upperGroup.add(upperMesh);
  root.add(upperGroup);
  registerPart(upperGroup, new THREE.Vector3(0, 1, 0), 180);

  if (isWeldedCjp) {
    // -------------------------------------------------------------
    // WELDED CJP SPLICE: CJP Groove Welds, Weld Access Holes, Backing Bars (ZERO BOLTS!)
    // -------------------------------------------------------------
    const weldGroup = new THREE.Group();
    const wWidthFlange = Math.min(bfLower, bfUpper);
    const weldColor = colors.weld || '#f59e0b';

    const xFlange1 = dUpper / 2 - tfUpper / 2;
    const xFlange2 = -(dUpper / 2 - tfUpper / 2);

    // Front Flange CJP Groove Weld
    weldGroup.add(createSteelBox(tfUpper, jointGap, wWidthFlange, weldColor, [xFlange1, 0, 0]));
    // Rear Flange CJP Groove Weld
    weldGroup.add(createSteelBox(tfUpper, jointGap, wWidthFlange, weldColor, [xFlange2, 0, 0]));

    // Web CJP Groove Weld (between rat holes)
    const ratR = Number(input.ratHoleRadius) || 20;
    const webClearH = Math.max(20, dUpper - 2 * tfUpper - 2 * ratR);
    weldGroup.add(createSteelBox(twUpper, jointGap, webClearH, weldColor, [0, 0, 0]));

    // Backing Bars (تسمه پشتبند فولادی): 25mm x 6mm steel strips behind groove welds
    const backingBarThick = 6;
    const backingBarWidth = 25;
    const backingGroup = new THREE.Group();
    const backingColor = '#94a3b8';
    backingGroup.add(createSteelBox(backingBarWidth, backingBarThick, wWidthFlange, backingColor, [xFlange1 - tfUpper / 2 - backingBarWidth / 2, -jointGap / 2 - backingBarThick / 2, 0]));
    backingGroup.add(createSteelBox(backingBarWidth, backingBarThick, wWidthFlange, backingColor, [xFlange2 + tfUpper / 2 + backingBarWidth / 2, -jointGap / 2 - backingBarThick / 2, 0]));

    root.add(weldGroup);
    registerPart(weldGroup, new THREE.Vector3(1, 0, 0), 80);

    root.add(backingGroup);
    registerPart(backingGroup, new THREE.Vector3(-1, 0, 0), 60);

    // Weld Access Holes (سوراخ موشی) indicator plates
    const ratHoleLen = Number(input.ratHoleLength) || 40;
    const ratHoleGroup = new THREE.Group();
    const ratColor = '#10b981'; // emerald indicator
    ratHoleGroup.add(createSteelBox(ratR, ratHoleLen, twUpper * 1.5, ratColor, [xFlange1 - tfUpper / 2 - ratR / 2, jointGap / 2 + ratHoleLen / 2, 0]));
    ratHoleGroup.add(createSteelBox(ratR, ratHoleLen, twUpper * 1.5, ratColor, [xFlange2 + tfUpper / 2 + ratR / 2, jointGap / 2 + ratHoleLen / 2, 0]));
    root.add(ratHoleGroup);
    registerPart(ratHoleGroup, new THREE.Vector3(0, 1, 0), 120);

  } else if (isBoltedCover) {
    // -------------------------------------------------------------
    // BOLTED COVER PLATES: Flange Plates, Web Plates, High-Strength Bolts
    // -------------------------------------------------------------
    const tpf = Math.max(6, Number(input.flangePlateThickness) || 15);
    const bpf = Math.max(80, Number(input.flangePlateWidth) || Math.min(bfLower, bfUpper));
    const Lpf = Math.max(200, Number(input.flangePlateLength) || 450);

    const tpw = Math.max(6, Number(input.webPlateThickness) || 10);
    const hpw = Math.max(80, Number(input.webPlateHeight) || Math.min(dUpper - 2 * tfUpper - 20, 220));
    const Lpw = Math.max(150, Number(input.webPlateLength) || 260);

    const plateColor = colors.angle || '#d97706';

    const xFlange1 = dUpper / 2 + tpf / 2;
    const xFlange2 = -dUpper / 2 - tpf / 2;

    const flangePlatesGroup1 = new THREE.Group();
    flangePlatesGroup1.add(createSteelBox(tpf, Lpf, bpf, plateColor, [xFlange1, 0, 0]));
    root.add(flangePlatesGroup1);
    registerPart(flangePlatesGroup1, new THREE.Vector3(1, 0, 0), 90);

    const flangePlatesGroup2 = new THREE.Group();
    flangePlatesGroup2.add(createSteelBox(tpf, Lpf, bpf, plateColor, [xFlange2, 0, 0]));
    root.add(flangePlatesGroup2);
    registerPart(flangePlatesGroup2, new THREE.Vector3(-1, 0, 0), 90);

    const zWeb1 = twUpper / 2 + tpw / 2;
    const zWeb2 = -twUpper / 2 - tpw / 2;

    const webPlatesGroup1 = new THREE.Group();
    webPlatesGroup1.add(createSteelBox(hpw, Lpw, tpw, plateColor, [0, 0, zWeb1]));
    root.add(webPlatesGroup1);
    registerPart(webPlatesGroup1, new THREE.Vector3(0, 0, 1), 90);

    const webPlatesGroup2 = new THREE.Group();
    webPlatesGroup2.add(createSteelBox(hpw, Lpw, tpw, plateColor, [0, 0, zWeb2]));
    root.add(webPlatesGroup2);
    registerPart(webPlatesGroup2, new THREE.Vector3(0, 0, -1), 90);

    // Bolts
    const boltsGroup = new THREE.Group();
    const dbFlange = Number(input.flangeBoltDiameter) || 20;
    const fRows = Math.max(2, Number(input.flangeBoltRows) || 4);
    const fCols = Math.max(1, Number(input.flangeBoltCols) || 2);
    const fSpacing = Math.max(60, dbFlange * 3);
    const fGrip = tfUpper + tpf + 25;

    for (const signY of [-1, 1]) {
      for (let r = 0; r < fRows; r++) {
        const y = signY * (jointGap / 2 + 40 + r * fSpacing);
        for (let c = 0; c < fCols; c++) {
          const z = fCols > 1 ? (-bpf / 4 + c * (bpf / 2)) : 0;
          boltsGroup.add(createBolt([xFlange1, y, z], [0, 0, Math.PI / 2], fGrip, dbFlange, colors.bolt));
          boltsGroup.add(createBolt([xFlange2, y, z], [0, 0, Math.PI / 2], fGrip, dbFlange, colors.bolt));
        }
      }
    }

    const dbWeb = Number(input.webBoltDiameter) || 16;
    const wRows = Math.max(2, Number(input.webBoltRows) || 3);
    const wCols = Math.max(1, Number(input.webBoltCols) || 2);
    const wSpacing = Math.max(50, dbWeb * 3);
    const wGrip = twUpper + 2 * tpw + 25;

    for (const signY of [-1, 1]) {
      for (let r = 0; r < wRows; r++) {
        const y = signY * (jointGap / 2 + 35 + r * wSpacing);
        for (let c = 0; c < wCols; c++) {
          const x = wCols > 1 ? (-hpw / 4 + c * (hpw / 2)) : 0;
          boltsGroup.add(createBolt([x, y, 0], [Math.PI / 2, 0, 0], wGrip, dbWeb, colors.bolt));
        }
      }
    }

    root.add(boltsGroup);
    registerPart(boltsGroup, new THREE.Vector3(0, 0, 1), 160);
  }

  return root;
}

// Error Boundary wrapper to guard against any Three.js / WebGL runtime failure
interface ErrorBoundaryProps {
  children: React.ReactNode;
  onSwitchTo2D?: () => void;
  input: CalcInput;
  colors: ColorSettings;
  lang?: Language;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class Connection3DErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.warn('Connection3D caught WebGL error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col h-full bg-slate-900 rounded-xl overflow-hidden border border-slate-800">
          <ExplodedLayerDiagram
            input={this.props.input}
            colors={this.props.colors}
            lang={this.props.lang}
            explodedFactor={0.5}
          />
          <div className="p-4 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>{this.props.lang === 'fa' ? 'رندرینگ در حالت Fallback دوبعدی فعال است.' : 'Active in 2D Fallback Mode.'}</span>
            {this.props.onSwitchTo2D && (
              <button
                onClick={this.props.onSwitchTo2D}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition cursor-pointer"
              >
                <span>{this.props.lang === 'fa' ? 'مشاهده نقشه دوبعدی (2D / CAD)' : 'Open 2D Drafting CAD'}</span>
              </button>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function Connection3DInner({ input, colors, onSwitchTo2D, lang = 'fa' }: Connection3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const assemblyGroupRef = useRef<THREE.Group | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Exploded registry items for 60fps lerp
  const explodedPartsRef = useRef<ExplodedRegistryItem[]>([]);

  // Exploded factor states
  const [explodedPercent, setExplodedPercent] = useState<number>(0);
  const explodedFactorRef = useRef<number>(0);
  explodedFactorRef.current = explodedPercent / 100;

  // Auto-assembly animation state
  const [isAutoAnimating, setIsAutoAnimating] = useState<boolean>(false);
  const isAutoAnimatingRef = useRef<boolean>(false);
  isAutoAnimatingRef.current = isAutoAnimating;
  const autoAnimateStartTimeRef = useRef<number>(0);

  const [webGlSupported, setWebGlSupported] = useState<boolean>(() => isWebGLAvailable());
  const [isRotating, setIsRotating] = useState(false);
  const isRotatingRef = useRef(false);
  isRotatingRef.current = isRotating;

  // Handle slider change from UI
  const handleSliderChange = (percent: number) => {
    setIsAutoAnimating(false);
    setExplodedPercent(percent);
    explodedFactorRef.current = percent / 100;
  };

  // Toggle Auto-Assembly Sine Animation
  const handleToggleAutoAnimate = () => {
    setIsAutoAnimating((prev) => {
      const next = !prev;
      if (next) {
        autoAnimateStartTimeRef.current = performance.now() - (explodedFactorRef.current * 4000);
      }
      return next;
    });
  };

  // Initialize Three.js directly on the visible canvas
  useEffect(() => {
    if (!isWebGLAvailable()) {
      setWebGlSupported(false);
      return;
    }

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 650;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      rendererRef.current = renderer;
    } catch (error) {
      console.warn('WebGL Context Error:', error);
      setWebGlSupported(false);
      return;
    }

    // Context loss listener
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      console.warn('WebGL Context Lost');
      setWebGlSupported(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e293b); // Slate 800
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(40, w / h, 10, 25000);
    camera.position.set(1400, 800, 1500);
    camera.lookAt(250, 0, 0);
    cameraRef.current = camera;

    // 3. Illumination
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.2);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(2000, 3000, 2500);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x94a3b8, 1.4);
    fillLight.position.set(-2000, 1500, -2000);
    scene.add(fillLight);

    const bottomLight = new THREE.DirectionalLight(0xcfd8dc, 1.0);
    bottomLight.position.set(0, -2000, 0);
    scene.add(bottomLight);

    // 4. Grid
    const grid = new THREE.GridHelper(4000, 40, 0x64748b, 0x334155);
    grid.position.y = -1250;
    scene.add(grid);

    // 5. Assembly Group placeholder
    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);
    assemblyGroupRef.current = assemblyGroup;

    // 6. OrbitControls
    try {
      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.target.set(250, 0, 0);
      controls.minDistance = 200;
      controls.maxDistance = 8000;
      controls.update();
      controlsRef.current = controls;
    } catch (e) {
      console.warn('OrbitControls initialization error:', e);
    }

    // 7. Continuous 60fps Render Loop with Smooth Lerping
    let isRunning = true;
    let lastUiSyncTime = 0;

    const renderLoop = (timestamp: number) => {
      if (!isRunning) return;
      animFrameIdRef.current = requestAnimationFrame(renderLoop);

      // A. Auto-Assembly Sine Easing Calculation
      if (isAutoAnimatingRef.current) {
        const elapsed = timestamp - autoAnimateStartTimeRef.current;
        const sineFactor = calculateSineAssemblyFactor(elapsed, 4000);
        explodedFactorRef.current = sineFactor;

        // Throttled UI state sync for slider display (every 60ms)
        if (timestamp - lastUiSyncTime > 60) {
          lastUiSyncTime = timestamp;
          setExplodedPercent(Math.round(sineFactor * 100));
        }
      }

      // B. 60fps Lerping for all Exploded Scene Parts
      const currentFactor = explodedFactorRef.current;
      const parts = explodedPartsRef.current;
      for (let i = 0; i < parts.length; i++) {
        const item = parts[i];
        const targetPos = calculateTargetExplodedPos(item.basePos, item.direction, item.distanceFactor, currentFactor);
        item.object.position.lerp(targetPos, 0.12);
      }

      // C. 360 Auto-Rotation
      if (isRotatingRef.current && assemblyGroupRef.current) {
        assemblyGroupRef.current.rotation.y += 0.006;
      }

      if (controlsRef.current) {
        controlsRef.current.update();
      }
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(renderLoop);

    // 8. Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const newW = container.clientWidth || 800;
      const newH = container.clientHeight || 650;
      if (newW > 0 && newH > 0) {
        cameraRef.current.aspect = newW / newH;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(newW, newH, false);
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    const timer = setTimeout(handleResize, 50);

    return () => {
      isRunning = false;
      clearTimeout(timer);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      resizeObserver.disconnect();
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      if (controlsRef.current) {
        controlsRef.current.dispose();
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, []);

  // Rebuild 3D assembly whenever input or colors change
  useEffect(() => {
    if (!webGlSupported) return;
    const assemblyGroup = assemblyGroupRef.current;
    if (!assemblyGroup) return;

    // Clean old children and exploded registry
    while (assemblyGroup.children.length > 0) {
      const child = assemblyGroup.children[0];
      assemblyGroup.remove(child);
    }
    explodedPartsRef.current = [];

    // Helper to register parts into the smooth 60fps explosion loop
    const registerPart = (object: THREE.Object3D, direction: THREE.Vector3, distanceFactor: number) => {
      explodedPartsRef.current.push({
        object,
        basePos: object.position.clone(),
        direction,
        distanceFactor,
      });
    };

    // 1. Column-Base (Base Plate) Mode
    if (input.connectionCategory === 'base_plate') {
      const bpAssembly = buildBasePlateAssembly(input, colors, registerPart);
      assemblyGroup.add(bpAssembly);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 200, 0);
        controlsRef.current.update();
      }
      return;
    }

    // 2. Bracing Gusset Plate 3D Mode
    if (input.connectionCategory === 'bracing_gusset') {
      const gussetAssembly = buildBracingGussetAssembly(input, colors, registerPart);
      assemblyGroup.add(gussetAssembly);
      if (controlsRef.current) {
        controlsRef.current.target.set(200, -100, 0);
        controlsRef.current.update();
      }
      return;
    }

    // 3. Member Splice 3D Mode (Column Splice & Beam Splice)
    if (input.connectionCategory === 'member_splice') {
      const spliceAssembly = buildSpliceAssembly(input, colors, registerPart);
      assemblyGroup.add(spliceAssembly);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, 0, 0);
        controlsRef.current.update();
      }
      return;
    }

    // 4. Standard Beam-to-Column / Beam-to-Beam Mode
    const isBeamBeam = input.connectionType === 'beam-beam';
    const supportH = Math.max(50, input.columnProfile?.h || 300);
    const supportTw = Math.max(2, input.columnProfile?.tw || 10);
    const compConfig = input.columnProfile?.compositeConfig || useAppStore.getState().colCompositeConfig;
    const hasCp = compConfig?.hasCoverPlates && (compConfig?.coverPlateThickness || 0) > 0;
    const cpThick = hasCp ? (compConfig?.coverPlateThickness || 12) : 0;
    const connX = isBeamBeam ? supportTw / 2 : (supportH / 2 + cpThick);

    const subGroup = new THREE.Group();
    subGroup.position.set(-connX, 0, 0);

    // Column or Main Beam (Stationary)
    const colGroup = new THREE.Group();
    if (isBeamBeam) {
      colGroup.add(buildMainBeam(input.columnProfile, 2000, colors.column));
    } else {
      colGroup.add(buildColumn(input.columnProfile, 2400, colors.column, registerPart));
    }
    subGroup.add(colGroup);
    registerPart(colGroup, new THREE.Vector3(0, 0, 0), 0);

    // Secondary Beam (Displaces +X)
    const beamGroup = new THREE.Group();
    beamGroup.add(buildSecondaryBeam(input.beamProfile, 1300, connX, colors.beam, input));
    subGroup.add(beamGroup);
    registerPart(beamGroup, new THREE.Vector3(1, 0, 0), 160);

    // Moment Detailing
    if (input.connectionCategory === 'moment') {
      subGroup.add(buildMomentDetails(input, connX, colors, registerPart));
    }

    // Cleats / Angles / End Plate (skip for fully direct welded moment connections like WUF-W and RBS)
    const isDirectWeldedMoment = input.connectionCategory === 'moment' && (input.momentConnectionType === 'WUF-W' || input.momentConnectionType === 'RBS');
    if (!isDirectWeldedMoment) {
      subGroup.add(buildCleats(input, connX, colors.angle, registerPart));
    }

    // Fasteners (Bolts / Welds) (skip for direct welded connections where welds are already built in buildMomentDetails)
    if (!isDirectWeldedMoment) {
      subGroup.add(buildFasteners(input, connX, colors, registerPart));
    }

    assemblyGroup.add(subGroup);

    if (controlsRef.current) {
      controlsRef.current.target.set(250, 0, 0);
      controlsRef.current.update();
    }
  }, [input, colors, webGlSupported]);

  // View Presets
  const setCameraView = (mode: 'iso' | 'top' | 'front' | 'side') => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (assemblyGroupRef.current) {
      assemblyGroupRef.current.rotation.y = 0;
    }
    setIsRotating(false);

    if (mode === 'iso') {
      controls.object.position.set(1400, 800, 1500);
      controls.target.set(input.connectionCategory === 'base_plate' ? 0 : 250, input.connectionCategory === 'base_plate' ? 200 : 0, 0);
    } else if (mode === 'top') {
      controls.object.position.set(0, 2500, 0.01);
      controls.target.set(input.connectionCategory === 'base_plate' ? 0 : 250, input.connectionCategory === 'base_plate' ? 200 : 0, 0);
    } else if (mode === 'front') {
      controls.object.position.set(0, input.connectionCategory === 'base_plate' ? 200 : 0, 2500);
      controls.target.set(input.connectionCategory === 'base_plate' ? 0 : 250, input.connectionCategory === 'base_plate' ? 200 : 0, 0);
    } else if (mode === 'side') {
      controls.object.position.set(2800, input.connectionCategory === 'base_plate' ? 200 : 0, 0);
      controls.target.set(input.connectionCategory === 'base_plate' ? 0 : 250, input.connectionCategory === 'base_plate' ? 200 : 0, 0);
    }
    controls.update();
  };

  // Fallback View when WebGL is unavailable: Renders Exploded Layer Diagram with controls
  if (!webGlSupported) {
    return (
      <div className="flex flex-col h-full bg-slate-900 rounded-xl overflow-hidden border border-slate-800">
        <div className="p-3 bg-slate-950/90 border-b border-slate-800">
          <ExplodedViewControls
            explodedPercent={explodedPercent}
            onChangeExplodedPercent={handleSliderChange}
            isAutoAnimating={isAutoAnimating}
            onToggleAutoAnimate={handleToggleAutoAnimate}
            lang={lang}
          />
        </div>
        <div className="flex-1 overflow-auto">
          <ExplodedLayerDiagram
            input={input}
            colors={colors}
            lang={lang}
            explodedFactor={explodedPercent / 100}
          />
        </div>
        <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>{lang === 'fa' ? 'شتاب‌دهنده گرافیکی WebGL فعال نیست؛ نمایش دیاگرام انفجاری لایه‌ای دوبعدی.' : 'WebGL hardware unavailable; viewing 2D exploded layer diagram.'}</span>
          <div className="flex items-center gap-2">
            {onSwitchTo2D && (
              <button
                onClick={onSwitchTo2D}
                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition cursor-pointer"
              >
                <span>{lang === 'fa' ? 'مشاهده نقشه 2D / CAD' : 'Open 2D Drafting'}</span>
              </button>
            )}
            <button
              onClick={() => setWebGlSupported(true)}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition border border-slate-700 cursor-pointer"
            >
              <span>{lang === 'fa' ? 'تلاش مجدد 3D' : 'Retry 3D'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[650px] bg-slate-800 rounded-xl overflow-hidden shadow-inner select-none flex flex-col"
    >
      {/* 1. Exploded View Controls Toolbar floating at top */}
      <div className="absolute top-3 left-3 right-3 z-20 pointer-events-none">
        <div className="pointer-events-auto max-w-4xl mx-auto">
          <ExplodedViewControls
            explodedPercent={explodedPercent}
            onChangeExplodedPercent={handleSliderChange}
            isAutoAnimating={isAutoAnimating}
            onToggleAutoAnimate={handleToggleAutoAnimate}
            lang={lang}
          />
        </div>
      </div>

      {/* 2. 3D Viewport Navigation & Camera Controls Overlay */}
      <div className="absolute top-22 left-3 z-10 flex items-center gap-1.5 bg-slate-950/85 backdrop-blur-md p-1.5 rounded-lg border border-slate-700/60 shadow-lg text-xs" dir="ltr">
        <button
          onClick={() => setCameraView('iso')}
          className="px-2.5 py-1 text-slate-200 hover:text-white hover:bg-slate-800 rounded font-medium transition flex items-center gap-1.5"
          title="Isometric View"
        >
          <Compass className="w-3.5 h-3.5 text-amber-400" />
          <span>ISO</span>
        </button>
        <button
          onClick={() => setCameraView('top')}
          className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded font-medium transition"
          title="Top View (Plan)"
        >
          Top
        </button>
        <button
          onClick={() => setCameraView('front')}
          className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded font-medium transition"
          title="Front Elevation"
        >
          Front
        </button>
        <button
          onClick={() => setCameraView('side')}
          className="px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-800 rounded font-medium transition"
          title="Side Profile"
        >
          Side
        </button>
        <div className="w-[1px] h-4 bg-slate-700 mx-1" />
        <button
          onClick={() => setIsRotating(prev => !prev)}
          className={`px-2 py-1 rounded text-xs transition flex items-center gap-1 ${
            isRotating ? 'bg-amber-600 text-white font-bold' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Toggle 360° Auto-Rotation"
        >
          {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>360°</span>
        </button>
        <button
          onClick={() => setCameraView('iso')}
          className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition"
          title="Reset Camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3. Structural Components Legend Badge */}
      <div className="absolute top-22 right-3 z-10 hidden sm:flex items-center gap-3 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/60 shadow-lg text-[11px] text-slate-300 font-medium">
        {input.connectionCategory === 'base_plate' ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: '#1e293b' }} />
              <span>پدستال بتنی</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.angle }} />
              <span>صفحه ستون</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.column }} />
              <span>ستون</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.bolt }} />
              <span>انکربولت و مهره</span>
            </div>
          </>
        ) : input.connectionCategory === 'bracing_gusset' ? (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.column }} />
              <span>ستون</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.beam }} />
              <span>تیر</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.angle }} />
              <span>گاست‌پلیت</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.beam }} />
              <span>مهاربند</span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.column }} />
              <span>ستون</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.beam }} />
              <span>تیر</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.angle }} />
              <span>نبشی/ورق</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs border border-white/20" style={{ backgroundColor: colors.bolt }} />
              <span>پیچ‌ها</span>
            </div>
          </>
        )}
      </div>

      {/* 4. Interactive Helper Footer Tip */}
      <div className="absolute bottom-3 right-3 z-10 text-[11px] text-slate-300 bg-slate-950/80 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-800 shadow flex items-center gap-2">
        <Eye className="w-3.5 h-3.5 text-amber-400" />
        <span>چپ‌کلیک: چرخش زاویه</span>
        <span className="w-1 h-1 rounded-full bg-slate-500 inline-block opacity-60" />
        <span>راست‌کلیک: جابجایی</span>
        <span className="w-1 h-1 rounded-full bg-slate-500 inline-block opacity-60" />
        <span>اسکرول: بزرگ‌نمایی</span>
      </div>

      {/* 5. Directly Mounted WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing outline-none"
      />
    </div>
  );
}

export default function Connection3D(props: Connection3DProps) {
  return (
    <Connection3DErrorBoundary
      onSwitchTo2D={props.onSwitchTo2D}
      input={props.input}
      colors={props.colors}
      lang={props.lang}
    >
      <Connection3DInner {...props} />
    </Connection3DErrorBoundary>
  );
}
