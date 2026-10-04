import * as THREE from 'three';
import { Profile, CompositeSectionConfig } from '../../types';

export interface Column3DBuilderOptions {
  length?: number;
  color?: string;
  coverPlateColor?: string;
  battenColor?: string;
  weldColor?: string;
  registerPart?: (object: THREE.Object3D, direction: THREE.Vector3, distanceFactor: number) => void;
  compositeConfig?: CompositeSectionConfig;
}

/**
 * Creates a pristine 3D steel box plate/flange with distinct dark edge contours.
 */
export function createSteelPartBox(
  w: number,
  h: number,
  d: number,
  color: string,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  options: {
    shininess?: number;
    specular?: number;
    wireColor?: number;
    opacity?: number;
  } = {}
): THREE.Group {
  const group = new THREE.Group();
  const width = Math.max(1, w || 10);
  const height = Math.max(1, h || 10);
  const depth = Math.max(1, d || 10);

  const geo = new THREE.BoxGeometry(width, height, depth);
  const mat = new THREE.MeshPhongMaterial({
    color: new THREE.Color(color || '#334155'),
    specular: new THREE.Color(options.specular ?? 0x475569),
    shininess: options.shininess ?? 35,
    transparent: (options.opacity ?? 1) < 1,
    opacity: options.opacity ?? 1,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Distinct dark edge contours for CAD/3D technical drawing feel
  const edgesGeo = new THREE.EdgesGeometry(geo, 15);
  const edgesMat = new THREE.LineBasicMaterial({
    color: options.wireColor ?? 0x0f172a,
    linewidth: 1.5,
  });
  const wire = new THREE.LineSegments(edgesGeo, edgesMat);
  group.add(wire);

  group.position.set(pos[0], pos[1], pos[2]);
  group.rotation.set(rot[0], rot[1], rot[2]);
  return group;
}

/**
 * Builds a single standard I-Section profile running along the Y axis.
 * Depth (h) is along X axis, flange width (b) is along Z axis.
 */
export function buildSingleISection(
  h: number,
  b: number,
  tw: number,
  tf: number,
  length: number,
  color: string,
  offsetZ: number = 0
): THREE.Group {
  const group = new THREE.Group();
  group.position.z = offsetZ;

  const clearWebHeight = Math.max(2, h - 2 * tf);

  // Web plate (along X, centered at origin)
  group.add(createSteelPartBox(clearWebHeight, length, tw, color, [0, 0, 0]));

  // Top Flange (+X)
  group.add(createSteelPartBox(tf, length, b, color, [h / 2 - tf / 2, 0, 0]));

  // Bottom Flange (-X)
  group.add(createSteelPartBox(tf, length, b, color, [-h / 2 + tf / 2, 0, 0]));

  return group;
}

/**
 * Builds a single Channel (UNP/UPE) section along the Y axis.
 */
export function buildSingleChannel(
  h: number,
  b: number,
  tw: number,
  tf: number,
  length: number,
  color: string,
  offsetZ: number = 0,
  faceOutward: boolean = true
): THREE.Group {
  const group = new THREE.Group();
  group.position.z = offsetZ;

  const clearWebH = Math.max(2, h - 2 * tf);
  const sign = faceOutward ? 1 : -1;
  const webZ = -sign * (b / 2 - tw / 2);
  const flangeZ = 0;

  // Web
  group.add(createSteelPartBox(clearWebH, length, tw, color, [0, 0, webZ]));

  // Flanges extending towards +Z or -Z
  group.add(createSteelPartBox(tf, length, b, color, [h / 2 - tf / 2, 0, flangeZ]));
  group.add(createSteelPartBox(tf, length, b, color, [-h / 2 + tf / 2, 0, flangeZ]));

  return group;
}

/**
 * Parametric 3D Column Geometry Builder for Xvira PRO.
 * Accurately models built-up composite sections (2IPE, 3IPE, Box, 2UNP)
 * with precise physical gap spacing, continuous cover plates, batten plates,
 * and seamless integration with the 3D Exploded View engine.
 */
export function buildColumn3D(
  profile?: Profile,
  options: Column3DBuilderOptions = {}
): THREE.Group {
  const root = new THREE.Group();

  const p: Partial<Profile> = profile || { 
    id: 'default-col', 
    name: 'IPE 300', 
    h: 300, 
    b: 300, 
    tw: 10, 
    tf: 15, 
    type: 'I-Section' 
  };
  const length = options.length ?? 2400;
  const bodyColor = options.color || '#1e293b';
  const coverPlateColor = options.coverPlateColor || '#64748b'; // Industrial metallic steel
  const battenColor = options.battenColor || '#475569';
  const weldColor = options.weldColor || '#ef4444';
  const registerPart = options.registerPart;

  const config = options.compositeConfig || p.compositeConfig || {};

  const h = Math.max(50, p.h || 300);
  const totalB = Math.max(50, p.b || 300);
  const tw = Math.max(2, p.tw || 10);
  const tf = Math.max(2, p.tf || 15);

  const type = String(p.type || '').toUpperCase();
  const name = String(p.name || '').toUpperCase();

  const is2IPE = type === '2IPE' || name.startsWith('2IPE');
  const is3IPE = type === '3IPE' || name.startsWith('3IPE');
  const is2UNP = type === '2UNP' || name.startsWith('2UNP');
  const is2UPE = type === '2UPE' || name.startsWith('2UPE');
  const isBox = type === 'BOX' || name.startsWith('BOX');
  const isPipe = type === 'PIPE' || name.startsWith('PIPE') || name.startsWith('HSS');

  // =========================================================================
  // 1. 2IPE COMPOSITE COLUMN (Touching, Spaced with Gap, & Cover Plates)
  // =========================================================================
  if (is2IPE) {
    const bf = totalB > 200 ? totalB / 2 : (totalB >= 100 ? totalB / 2 : totalB);
    const twSingle = tw > 8 ? tw / 2 : tw;
    const arrangement = config.arrangement || 'touching';
    const gap = arrangement === 'spaced' ? Math.max(10, Math.min(500, config.gap ?? 100)) : 0;

    // Profile positions
    // Touching: Z1 = -bf / 2, Z2 = +bf / 2
    // Spaced: Z1 = -(gap / 2 + bf / 2), Z2 = +(gap / 2 + bf / 2)
    const z1 = -(gap / 2 + bf / 2);
    const z2 = +(gap / 2 + bf / 2);

    // Left IPE (Profile 1)
    const ipeLeftGroup = new THREE.Group();
    const ipeLeft = buildSingleISection(h, bf, twSingle, tf, length, bodyColor, 0);
    ipeLeftGroup.position.z = z1;
    ipeLeftGroup.add(ipeLeft);
    root.add(ipeLeftGroup);

    // Right IPE (Profile 2)
    const ipeRightGroup = new THREE.Group();
    const ipeRight = buildSingleISection(h, bf, twSingle, tf, length, bodyColor, 0);
    ipeRightGroup.position.z = z2;
    ipeRightGroup.add(ipeRight);
    root.add(ipeRightGroup);

    // Exploded View support for separating the two IPE cores
    if (registerPart) {
      registerPart(ipeLeftGroup, new THREE.Vector3(0, 0, -1), 25);
      registerPart(ipeRightGroup, new THREE.Vector3(0, 0, 1), 25);
    }

    // Batten Plates (تسمه‌ها یا قیدهای موازی) if spaced and gap > 0
    if (gap > 0 && arrangement === 'spaced') {
      const battenW = Math.max(10, config.battenWidth || 100);
      const battenT = Math.max(6, config.battenThickness || 10);
      const battenLengthZ = gap + 2 * Math.min(bf * 0.4, 40);
      const battenSpacing = 500; // mm
      const numBattens = Math.max(2, Math.floor(length / battenSpacing));
      const startY = -((numBattens - 1) * battenSpacing) / 2;

      const battensGroup = new THREE.Group();
      for (let i = 0; i < numBattens; i++) {
        const yPos = startY + i * battenSpacing;
        // Top flange batten
        battensGroup.add(
          createSteelPartBox(battenT, battenW, battenLengthZ, battenColor, [
            h / 2 + battenT / 2,
            yPos,
            0,
          ])
        );
        // Bottom flange batten
        battensGroup.add(
          createSteelPartBox(battenT, battenW, battenLengthZ, battenColor, [
            -h / 2 - battenT / 2,
            yPos,
            0,
          ])
        );
      }
      root.add(battensGroup);
      if (registerPart) {
        registerPart(battensGroup, new THREE.Vector3(0, 1, 0), 40);
      }
    }

    // Cover Plates (ورق‌های تقویتی سراسری بال)
    const hasCoverPlates = Boolean(
      config.hasCoverPlates ?? (config.coverPlateThickness && config.coverPlateThickness > 0)
    );

    if (hasCoverPlates) {
      const bcp = Math.max(
        bf * 2,
        config.coverPlateWidth || (arrangement === 'spaced' ? 2 * bf + gap + 20 : 2 * bf + 20)
      );
      const tcp = Math.max(4, config.coverPlateThickness || 12);

      // Top Cover Plate (+X)
      const topCoverPlateGroup = new THREE.Group();
      const topPlateMesh = createSteelPartBox(
        tcp,
        length,
        bcp,
        coverPlateColor,
        [h / 2 + tcp / 2, 0, 0],
        [0, 0, 0],
        { shininess: 50, specular: 0x94a3b8 }
      );
      topCoverPlateGroup.add(topPlateMesh);

      // Schematic weld lines connecting cover plate to IPE flanges
      const wSize = Math.max(4, config.weldLegSize || 6);
      const w1 = createSteelPartBox(wSize, length, wSize, weldColor, [
        h / 2 + wSize / 2,
        0,
        z1 - bf / 2 + wSize / 2,
      ]);
      const w2 = createSteelPartBox(wSize, length, wSize, weldColor, [
        h / 2 + wSize / 2,
        0,
        z2 + bf / 2 - wSize / 2,
      ]);
      topCoverPlateGroup.add(w1);
      topCoverPlateGroup.add(w2);

      root.add(topCoverPlateGroup);

      // Bottom Cover Plate (-X)
      const botCoverPlateGroup = new THREE.Group();
      const botPlateMesh = createSteelPartBox(
        tcp,
        length,
        bcp,
        coverPlateColor,
        [-h / 2 - tcp / 2, 0, 0],
        [0, 0, 0],
        { shininess: 50, specular: 0x94a3b8 }
      );
      botCoverPlateGroup.add(botPlateMesh);

      const w3 = createSteelPartBox(wSize, length, wSize, weldColor, [
        -h / 2 - wSize / 2,
        0,
        z1 - bf / 2 + wSize / 2,
      ]);
      const w4 = createSteelPartBox(wSize, length, wSize, weldColor, [
        -h / 2 - wSize / 2,
        0,
        z2 + bf / 2 - wSize / 2,
      ]);
      botCoverPlateGroup.add(w3);
      botCoverPlateGroup.add(w4);

      root.add(botCoverPlateGroup);

      // Explosive separation for cover plates in 3D Exploded View mode:
      // Top lifts off in +X with smooth vertical +Y glide
      // Bottom lifts off in -X with smooth vertical -Y glide
      if (registerPart) {
        registerPart(topCoverPlateGroup, new THREE.Vector3(1, 0.45, 0), 85);
        registerPart(botCoverPlateGroup, new THREE.Vector3(-1, -0.45, 0), 85);
      }
    }

    return root;
  }

  // =========================================================================
  // 2. 3IPE COMPOSITE COLUMN (3 Profiles Side-by-Side with Cover Plates)
  // =========================================================================
  if (is3IPE) {
    const bf = totalB / 3;
    const twSingle = tw / 3;

    // Profile 1 (Left)
    const ipeLeft = buildSingleISection(h, bf, twSingle, tf, length, bodyColor, -bf);
    root.add(ipeLeft);

    // Profile 2 (Center)
    const ipeCenter = buildSingleISection(h, bf, twSingle, tf, length, bodyColor, 0);
    root.add(ipeCenter);

    // Profile 3 (Right)
    const ipeRight = buildSingleISection(h, bf, twSingle, tf, length, bodyColor, bf);
    root.add(ipeRight);

    if (registerPart) {
      registerPart(ipeLeft, new THREE.Vector3(0, 0, -1), 35);
      registerPart(ipeCenter, new THREE.Vector3(0, 0, 0), 0);
      registerPart(ipeRight, new THREE.Vector3(0, 0, 1), 35);
    }

    // Cover Plates for 3IPE
    const bcp = Math.max(bf * 3 + 20, config.coverPlateWidth || bf * 3 + 40);
    const tcp = Math.max(6, config.coverPlateThickness || 15);

    const topCp = new THREE.Group();
    topCp.add(
      createSteelPartBox(
        tcp,
        length,
        bcp,
        coverPlateColor,
        [h / 2 + tcp / 2, 0, 0],
        [0, 0, 0],
        { shininess: 50, specular: 0x94a3b8 }
      )
    );
    root.add(topCp);

    const botCp = new THREE.Group();
    botCp.add(
      createSteelPartBox(
        tcp,
        length,
        bcp,
        coverPlateColor,
        [-h / 2 - tcp / 2, 0, 0],
        [0, 0, 0],
        { shininess: 50, specular: 0x94a3b8 }
      )
    );
    root.add(botCp);

    if (registerPart) {
      registerPart(topCp, new THREE.Vector3(1, 0.45, 0), 85);
      registerPart(botCp, new THREE.Vector3(-1, -0.45, 0), 85);
    }

    return root;
  }

  // =========================================================================
  // 3. WELDED BOX SECTION (Two Web Plates + Two Flange Plates with internal void)
  // =========================================================================
  if (isBox) {
    const clearH = Math.max(2, h - 2 * tf);

    // Flange Plates (+X and -X)
    const topFlange = createSteelPartBox(tf, length, totalB, bodyColor, [h / 2 - tf / 2, 0, 0]);
    const botFlange = createSteelPartBox(tf, length, totalB, bodyColor, [-h / 2 + tf / 2, 0, 0]);
    root.add(topFlange);
    root.add(botFlange);

    // Web Plates (+Z and -Z)
    const rightWeb = createSteelPartBox(clearH, length, tw, bodyColor, [0, 0, totalB / 2 - tw / 2]);
    const leftWeb = createSteelPartBox(clearH, length, tw, bodyColor, [0, 0, -totalB / 2 + tw / 2]);
    root.add(rightWeb);
    root.add(leftWeb);

    if (registerPart) {
      registerPart(topFlange, new THREE.Vector3(1, 0, 0), 40);
      registerPart(botFlange, new THREE.Vector3(-1, 0, 0), 40);
      registerPart(rightWeb, new THREE.Vector3(0, 0, 1), 40);
      registerPart(leftWeb, new THREE.Vector3(0, 0, -1), 40);
    }

    return root;
  }

  // =========================================================================
  // 4. CIRCULAR HOLLOW PIPE SECTION
  // =========================================================================
  if (isPipe) {
    const radius = h / 2;
    const cylGeo = new THREE.CylinderGeometry(radius, radius, length, 32);
    const cylMat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(bodyColor),
      specular: 0x475569,
      shininess: 40,
    });
    const cylMesh = new THREE.Mesh(cylGeo, cylMat);
    root.add(cylMesh);
    return root;
  }

  // =========================================================================
  // 5. 2UNP / 2UPE DOUBLE CHANNEL SECTIONS
  // =========================================================================
  if (is2UNP || is2UPE) {
    const channelB = totalB / 2;
    const gap = config.gap ?? 40;
    const z1 = -(gap / 2 + channelB / 2);
    const z2 = +(gap / 2 + channelB / 2);

    const ch1 = buildSingleChannel(h, channelB, tw, tf, length, bodyColor, z1, false);
    const ch2 = buildSingleChannel(h, channelB, tw, tf, length, bodyColor, z2, true);
    root.add(ch1);
    root.add(ch2);

    if (registerPart) {
      registerPart(ch1, new THREE.Vector3(0, 0, -1), 30);
      registerPart(ch2, new THREE.Vector3(0, 0, 1), 30);
    }
    return root;
  }

  // =========================================================================
  // 6. STANDARD SINGLE I-SECTION (IPE, IPB, HEB, HEA, W, UB, UC)
  // =========================================================================
  const standardI = buildSingleISection(h, totalB, tw, tf, length, bodyColor, 0);
  root.add(standardI);

  return root;
}
