import * as THREE from 'three';

export type MonsterKind = 'stalker' | 'wraith' | 'titan';

export interface MonsterRig {
  id: number;
  kind: MonsterKind;
  nameVi: string;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  limbs: THREE.Object3D[];
  ringMesh?: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
  bodyMats: THREE.MeshStandardMaterial[];
  x: number;
  y: number;
  z: number;
  hp: number;
  maxHp: number;
  speed: number;
  hitRadius: number;
  hoverOffset: number;
  fireCooldown: number;
  meleeCooldown: number;
  flashTimer: number;
  strafeSign: number;
  phaseOffset: number;
  points: number;
  alive: boolean;
}

export interface MonsterSpawnDef {
  kind: MonsterKind;
  nameVi: string;
  maxHp: number;
  speed: number;
  hitRadius: number;
  hoverOffset: number;
  points: number;
  angleRad: number;
  distance: number;
}

export interface BlasterRig {
  group: THREE.Group;
  muzzleFlash: THREE.Mesh;
  coreCoilMat: THREE.MeshStandardMaterial;
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] };
}

export function createWaveSpawnDefs(wave: number): MonsterSpawnDef[] {
  const defs: MonsterSpawnDef[] = [];
  const baseCount = wave === 1 ? 3 : wave === 2 ? 5 : 5 + Math.min(3, wave - 3);

  for (let i = 0; i < baseCount; i++) {
    // Spread spawns across a wide forward arc (-110 deg to +110 deg around -Z) so player spots incoming threats
    const frac = baseCount === 1 ? 0.5 : i / (baseCount - 1);
    const angleRad = -Math.PI * 0.5 + (frac - 0.5) * Math.PI * 1.35 + (Math.random() - 0.5) * 0.22;
    const distance = 26 + (i % 3) * 5 + Math.random() * 4;

    if (wave >= 3 && i === Math.floor(baseCount / 2)) {
      defs.push({
        kind: 'titan',
        nameVi: 'Khổng Lồ Tinh Thể',
        maxHp: 180 + (wave - 3) * 45,
        speed: 3.15 + Math.min(1.1, (wave - 3) * 0.2),
        hitRadius: 2.15,
        hoverOffset: 0,
        points: 350,
        angleRad,
        distance: 32,
      });
    } else if (wave >= 2 && i % 2 === 1) {
      defs.push({
        kind: 'wraith',
        nameVi: 'Sứa Bão Từ',
        maxHp: 75 + (wave - 2) * 20,
        speed: 4.1 + Math.min(1.2, (wave - 2) * 0.25),
        hitRadius: 1.55,
        hoverOffset: 2.45,
        points: 180,
        angleRad,
        distance,
      });
    } else {
      defs.push({
        kind: 'stalker',
        nameVi: 'Nhện Đá Ngoại Hành Tinh',
        maxHp: 60 + (wave - 1) * 18,
        speed: 4.7 + Math.min(1.5, (wave - 1) * 0.3),
        hitRadius: 1.5,
        hoverOffset: 0,
        points: 120,
        angleRad,
        distance,
      });
    }
  }

  return defs;
}

export function createMonsterRig(
  id: number,
  def: MonsterSpawnDef,
  armorTintHex: string,
): {
  rig: MonsterRig;
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] };
} {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const bodyMats: THREE.MeshStandardMaterial[] = [];
  const limbs: THREE.Object3D[] = [];

  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(armorTintHex).lerp(new THREE.Color('#1e293b'), 0.45),
    roughness: 0.78,
    metalness: 0.22,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.82,
  });
  const glowHex = def.kind === 'titan' ? 0xf59e0b : def.kind === 'wraith' ? 0xa855f7 : 0xef4444;
  const coreMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.3,
  });
  mats.push(armorMat, chassisMat, coreMat);
  bodyMats.push(armorMat, chassisMat);

  let coreMesh: THREE.Mesh;
  let ringMesh: THREE.Mesh | undefined;
  let hpBarY = 2.45;

  if (def.kind === 'stalker') {
    // 1. Armored Carapace Shell
    const shellGeo = new THREE.CylinderGeometry(0.62, 0.92, 0.56, 6);
    const shell = new THREE.Mesh(shellGeo, armorMat);
    shell.position.y = 0.96;
    group.add(shell);

    // 2. Metallic Chassis Base
    const bellyGeo = new THREE.SphereGeometry(0.68, 16, 12);
    bellyGeo.scale(1.15, 0.58, 1.2);
    const belly = new THREE.Mesh(bellyGeo, chassisMat);
    belly.position.y = 0.78;
    group.add(belly);

    // 3. Glowing Cyclops Sensor Eye Core
    const eyeGeo = new THREE.SphereGeometry(0.28, 16, 12);
    coreMesh = new THREE.Mesh(eyeGeo, coreMat);
    coreMesh.position.set(0, 0.96, 0.68);
    group.add(coreMesh);

    const visorRimGeo = new THREE.TorusGeometry(0.32, 0.055, 8, 20);
    const visorRim = new THREE.Mesh(visorRimGeo, chassisMat);
    visorRim.position.set(0, 0.96, 0.66);
    group.add(visorRim);

    // 4. Twin Front Mandibles
    const mandibleGeo = new THREE.ConeGeometry(0.11, 0.58, 6);
    for (let s = -1; s <= 1; s += 2) {
      const m = new THREE.Mesh(mandibleGeo, chassisMat);
      m.position.set(s * 0.42, 0.65, 0.84);
      m.rotation.x = Math.PI * 0.45;
      m.rotation.z = -s * 0.25;
      group.add(m);
    }

    // 5. 4 Articulated Grounded Spider Legs
    const upperLegGeo = new THREE.BoxGeometry(0.16, 0.75, 0.16);
    const lowerLegGeo = new THREE.ConeGeometry(0.11, 0.72, 6);
    const legAngles = [0.65, 2.35, -0.65, -2.35];
    for (let i = 0; i < legAngles.length; i++) {
      const a = legAngles[i];
      const legPivot = new THREE.Group();
      legPivot.position.set(Math.sin(a) * 0.62, 0.75, Math.cos(a) * 0.62);
      legPivot.rotation.y = a;

      const uLeg = new THREE.Mesh(upperLegGeo, armorMat);
      uLeg.position.set(0, 0.08, 0.34);
      uLeg.rotation.x = Math.PI * 0.35;
      legPivot.add(uLeg);

      const lLeg = new THREE.Mesh(lowerLegGeo, chassisMat);
      lLeg.position.set(0, -0.36, 0.62);
      lLeg.rotation.x = Math.PI;
      legPivot.add(lLeg);

      group.add(legPivot);
      limbs.push(legPivot);
    }

    geos.push(shellGeo, bellyGeo, eyeGeo, visorRimGeo, mandibleGeo, upperLegGeo, lowerLegGeo);
    hpBarY = 2.05;
  } else if (def.kind === 'wraith') {
    // 1. Floating Armored Dome Bell
    const bellGeo = new THREE.SphereGeometry(0.95, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const bell = new THREE.Mesh(bellGeo, armorMat);
    bell.position.y = 0.2;
    group.add(bell);

    // 2. Inner Glowing Plasma Nucleus
    const nucGeo = new THREE.OctahedronGeometry(0.45, 0);
    coreMesh = new THREE.Mesh(nucGeo, coreMat);
    coreMesh.position.y = 0.15;
    group.add(coreMesh);

    // 3. Tilted Energy Stabilizer Ring
    const ringGeo = new THREE.TorusGeometry(1.18, 0.07, 8, 28);
    ringMesh = new THREE.Mesh(ringGeo, coreMat);
    ringMesh.rotation.x = Math.PI * 0.42;
    ringMesh.position.y = 0.2;
    group.add(ringMesh);

    // 4. 4 Undulating Tentacles beneath dome
    const tentacleGeo = new THREE.CylinderGeometry(0.08, 0.02, 1.35, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const tPivot = new THREE.Group();
      tPivot.position.set(Math.cos(a) * 0.48, -0.05, Math.sin(a) * 0.48);
      const tMesh = new THREE.Mesh(tentacleGeo, chassisMat);
      tMesh.position.y = -0.68;
      tPivot.add(tMesh);
      group.add(tPivot);
      limbs.push(tPivot);
    }

    geos.push(bellGeo, nucGeo, ringGeo, tentacleGeo);
    hpBarY = 1.85;
  } else {
    // TITAN BOSS: Heavy 10-part Crystal Titan grounded at y=0
    // 1. Massive Basalt Torso
    const torsoGeo = new THREE.DodecahedronGeometry(0.95, 0);
    torsoGeo.scale(1.15, 1.2, 0.85);
    const torso = new THREE.Mesh(torsoGeo, armorMat);
    torso.position.y = 2.05;
    group.add(torso);

    // 2. Glowing Fusion Chest Reactor Core
    const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, 2.1, 0.72);
    group.add(coreMesh);

    const frameGeo = new THREE.TorusGeometry(0.48, 0.08, 8, 20);
    const frame = new THREE.Mesh(frameGeo, chassisMat);
    frame.position.set(0, 2.1, 0.68);
    group.add(frame);

    // 3. Horned Armored Head & Dual Eyes
    const headGeo = new THREE.BoxGeometry(0.75, 0.62, 0.68);
    const head = new THREE.Mesh(headGeo, chassisMat);
    head.position.y = 3.25;
    group.add(head);

    const hornGeo = new THREE.ConeGeometry(0.14, 0.58, 6);
    for (let s = -1; s <= 1; s += 2) {
      const horn = new THREE.Mesh(hornGeo, coreMat);
      horn.position.set(s * 0.42, 3.65, 0);
      horn.rotation.z = -s * 0.32;
      group.add(horn);
    }

    // 4. Twin Heavy Arms with Spiked Fists
    const armGeo = new THREE.BoxGeometry(0.42, 1.35, 0.42);
    const fistGeo = new THREE.DodecahedronGeometry(0.32, 0);
    for (let s = -1; s <= 1; s += 2) {
      const armPivot = new THREE.Group();
      armPivot.position.set(s * 1.25, 2.55, 0);
      const arm = new THREE.Mesh(armGeo, armorMat);
      arm.position.y = -0.58;
      armPivot.add(arm);
      const fist = new THREE.Mesh(fistGeo, chassisMat);
      fist.position.y = -1.28;
      armPivot.add(fist);
      group.add(armPivot);
      limbs.push(armPivot);
    }

    // 5. Twin Heavy Grounded Legs (bottom-center flush at y=0)
    const legGeo = new THREE.CylinderGeometry(0.28, 0.34, 1.15, 8);
    for (let s = -1; s <= 1; s += 2) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s * 0.52, 1.15, 0);
      const leg = new THREE.Mesh(legGeo, chassisMat);
      leg.position.y = -0.57;
      legPivot.add(leg);
      group.add(legPivot);
      limbs.push(legPivot);
    }

    // 6. Floating Crystal Halo
    const haloGeo = new THREE.TorusGeometry(0.82, 0.06, 6, 18);
    ringMesh = new THREE.Mesh(haloGeo, coreMat);
    ringMesh.position.y = 3.95;
    ringMesh.rotation.x = Math.PI / 2;
    group.add(ringMesh);

    geos.push(torsoGeo, coreGeo, frameGeo, headGeo, hornGeo, armGeo, fistGeo, legGeo, haloGeo);
    hpBarY = 4.45;
  }

  // Overhead 3D Health Bar (billboarded each tick toward camera)
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.y = hpBarY;
  const barWidth = def.kind === 'titan' ? 2.2 : 1.45;
  const bgGeo = new THREE.PlaneGeometry(barWidth + 0.08, 0.19);
  const bgMat = new THREE.MeshBasicMaterial({
    color: 0x040711,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  const bgMesh = new THREE.Mesh(bgGeo, bgMat);
  hpBarGroup.add(bgMesh);

  const fillGeo = new THREE.PlaneGeometry(barWidth, 0.11);
  // Shift fill geometry so left edge stays pinned when scaling X
  fillGeo.translate(barWidth * 0.5, 0, 0);
  const hpFillMat = new THREE.MeshBasicMaterial({
    color: glowHex,
    side: THREE.DoubleSide,
  });
  const hpFillMesh = new THREE.Mesh(fillGeo, hpFillMat);
  hpFillMesh.position.set(-barWidth * 0.5, 0, 0.01);
  hpBarGroup.add(hpFillMesh);
  group.add(hpBarGroup);

  geos.push(bgGeo, fillGeo);
  mats.push(bgMat, hpFillMat);

  const x = Math.cos(def.angleRad) * def.distance;
  const z = Math.sin(def.angleRad) * def.distance;

  return {
    rig: {
      id,
      kind: def.kind,
      nameVi: def.nameVi,
      group,
      coreMesh,
      limbs,
      ringMesh,
      hpBarGroup,
      hpFillMesh,
      hpFillMat,
      bodyMats,
      x,
      y: 0,
      z,
      hp: def.maxHp,
      maxHp: def.maxHp,
      speed: def.speed,
      hitRadius: def.hitRadius,
      hoverOffset: def.hoverOffset,
      fireCooldown: 1.4 + Math.random() * 1.8,
      meleeCooldown: 0,
      flashTimer: 0,
      strafeSign: id % 2 === 0 ? 1 : -1,
      phaseOffset: id * 1.37,
      points: def.points,
      alive: true,
    },
    disposables: { geos, mats },
  };
}

export function createFirstPersonBlaster(): BlasterRig {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.38,
    metalness: 0.55,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.25,
    metalness: 0.88,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.9,
  });
  const coreCoilMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color('#06b6d4'),
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 1. Main Receiver Hull
  const bodyGeo = new THREE.BoxGeometry(0.11, 0.13, 0.44);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0, 0);
  group.add(body);

  // 2. Dark Titanium Barrel Shroud
  const barrelGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.36, 12);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, darkMetalMat);
  barrel.position.set(0, 0.02, -0.34);
  group.add(barrel);

  // 3. Glowing Plasma Energy Core Tube along top rail
  const coilGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10);
  coilGeo.rotateX(Math.PI / 2);
  const coil = new THREE.Mesh(coilGeo, coreCoilMat);
  coil.position.set(0, 0.072, -0.14);
  group.add(coil);

  // 4. Gold Anodized Muzzle Accelerator Ring
  const muzzleRingGeo = new THREE.TorusGeometry(0.044, 0.011, 8, 18);
  const muzzleRing = new THREE.Mesh(muzzleRingGeo, goldTrimMat);
  muzzleRing.position.set(0, 0.02, -0.51);
  group.add(muzzleRing);

  // 5. Sight Fin
  const sightGeo = new THREE.BoxGeometry(0.014, 0.04, 0.05);
  const sight = new THREE.Mesh(sightGeo, darkMetalMat);
  sight.position.set(0, 0.088, -0.02);
  group.add(sight);

  // 6. Muzzle Flash Burst
  const flashGeo = new THREE.SphereGeometry(0.11, 10, 8);
  flashGeo.scale(1, 1, 2.2);
  const muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlash.position.set(0, 0.02, -0.62);
  group.add(muzzleFlash);

  geos.push(bodyGeo, barrelGeo, coilGeo, muzzleRingGeo, sightGeo, flashGeo);
  mats.push(bodyMat, darkMetalMat, goldTrimMat, coreCoilMat, flashMat);

  return {
    group,
    muzzleFlash,
    coreCoilMat,
    disposables: { geos, mats },
  };
}
