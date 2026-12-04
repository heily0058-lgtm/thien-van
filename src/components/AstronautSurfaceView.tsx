import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  Flame,
  Footprints,
  LocateFixed,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  CELESTIAL_BODIES,
  PlanetSurfaceProfile,
  SURFACE_EVA_PROFILES,
  SurfaceSampleSpec,
} from '../data/solarSystemData';
import { createPlanetTextures } from '../utils/proceduralTextures';
import { cosmicAudio } from '../utils/soundEffects';
import {
  createFirstPersonBlaster,
  createMonsterRig,
  createWaveSpawnDefs,
  MonsterRig,
} from '../utils/evaCombatEntities';

interface AstronautSurfaceViewProps {
  bodyId: string;
  onChangeBody: (id: string) => void;
  onBackToOrbit: (id: string) => void;
}

interface CompassMarker {
  id: string;
  label: string;
  angleDiffDeg: number;
  distanceM: number;
  collected: boolean;
  isHome?: boolean;
  isEnemy?: boolean;
}

type CombatStatus = 'fighting' | 'wave-clear-delay' | 'victory' | 'defeat' | 'peaceful';

interface EvaHudState {
  headingDeg: number;
  altitudeM: number;
  speedMs: number;
  jetpackFuel: number;
  grounded: boolean;
  nearestSample: { spec: SurfaceSampleSpec; dist: number } | null;
  compassMarkers: CompassMarker[];
  combatEnabled: boolean;
  combatStatus: CombatStatus;
  wave: number;
  suitShield: number;
  kills: number;
  score: number;
  enemiesRemaining: number;
  hitFlash: boolean;
  hurtFlash: boolean;
  waveToastVi: string | null;
}

const EYE_HEIGHT = 1.72;
const ARENA_RADIUS = 54;
const MAX_PLAYER_BOLTS = 14;
const MAX_ENEMY_ORBS = 12;
const MAX_SPARKS = 72;

// Module-scope scratch vectors for zero GC in tick()
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _aimPoint = new THREE.Vector3();
const _boltMove = new THREE.Vector3();
const _camPosScratch = new THREE.Vector3();

function pseudoHash2D(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function getTerrainHeight(x: number, z: number, profile: PlanetSurfaceProfile): number {
  if (profile.environmentType !== 'solid-surface') {
    // Sky-deck / solar shield central platform + radial walkways toward sample stations
    const r = Math.hypot(x, z);
    if (r < 9.2) return 0;
    for (let i = 0; i < profile.samples.length; i++) {
      const s = profile.samples[i];
      const dToSample = Math.hypot(x - s.x, z - s.z);
      if (dToSample < 4.5) return 0;
      // Check distance from point (x, z) to radial bridge segment (0,0)->(s.x,s.z)
      const segLenSq = s.x * s.x + s.z * s.z || 1;
      const t = THREE.MathUtils.clamp((x * s.x + z * s.z) / segLenSq, 0, 1);
      const projX = t * s.x;
      const projZ = t * s.z;
      if (Math.hypot(x - projX, z - projZ) < 2.2) return 0;
    }
    return -5.5;
  }

  const r = Math.hypot(x, z);
  // Keep flat landing pad around lander & spawn
  const padBlend = THREE.MathUtils.smoothstep(r, 6.5, 13.5);
  const rough = profile.terrainRoughness;

  let h =
    Math.sin(x * 0.085) * Math.cos(z * 0.075) * 1.45 * rough +
    Math.sin(x * 0.21 + 1.1) * Math.sin(z * 0.19 - 0.6) * 0.55 * rough +
    Math.cos((x + z) * 0.42) * 0.18 * rough;

  // Add deterministic craters for cratered rocky worlds
  if (profile.craterDensity > 0) {
    const craters = [
      { cx: 14, cz: -10, cr: 5.5, depth: 1.2 },
      { cx: -16, cz: 14, cr: 7.2, depth: 1.5 },
      { cx: 26, cz: 18, cr: 8.0, depth: 1.7 },
      { cx: -26, cz: -24, cr: 6.5, depth: 1.3 },
      { cx: 4, cz: -29, cr: 7.0, depth: 1.4 },
    ];
    for (let i = 0; i < craters.length; i++) {
      const c = craters[i];
      const dist = Math.hypot(x - c.cx, z - c.cz) / c.cr;
      if (dist < 1.35) {
        const bowl = Math.max(0, 1 - dist * dist);
        const rim = Math.exp(-Math.pow((dist - 0.96) * 5.2, 2)) * 0.42;
        h += (-bowl * c.depth + rim) * profile.craterDensity;
      }
    }
  }

  // Keep sample podiums gently level so beacons sit cleanly
  for (let i = 0; i < profile.samples.length; i++) {
    const s = profile.samples[i];
    const sd = Math.hypot(x - s.x, z - s.z);
    if (sd < 3.5) {
      h *= THREE.MathUtils.smoothstep(sd, 1.5, 3.5);
    }
  }

  return h * padBlend;
}

function createLanderBaseCamp(accentHex: string): {
  group: THREE.Group;
  dishPivot: THREE.Group;
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] };
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.86,
  });
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.35,
  });
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.5,
    metalness: 0.78,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.22,
    metalness: 0.72,
  });
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) });

  // 1. Octagonal Descent Stage
  const baseGeo = new THREE.CylinderGeometry(1.35, 1.5, 0.95, 8);
  const base = new THREE.Mesh(baseGeo, goldMat);
  base.position.y = 1.15;
  group.add(base);

  // 2. Pressurized Crew Cabin Dome
  const cabinGeo = new THREE.CylinderGeometry(0.95, 1.15, 1.2, 12);
  const cabin = new THREE.Mesh(cabinGeo, hullMat);
  cabin.position.y = 2.15;
  group.add(cabin);

  // 3. 4 Angled Landing Legs + Circular Footpads (grounded at y=0)
  const legGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.55, 8);
  const padGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.12, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * 1.65;
    const lz = Math.sin(a) * 1.65;
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx * 0.82, 0.72, lz * 0.82);
    leg.lookAt(lx * 1.2, 0, lz * 1.2);
    leg.rotateX(Math.PI / 2);
    group.add(leg);

    const pad = new THREE.Mesh(padGeo, legMat);
    pad.position.set(lx * 1.15, 0.06, lz * 1.15);
    group.add(pad);
  }

  // 4. Twin Solar Panels
  const panelGeo = new THREE.BoxGeometry(4.4, 0.06, 0.9);
  const panels = new THREE.Mesh(panelGeo, solarMat);
  panels.position.set(0, 2.1, 0);
  panels.rotation.x = 0.24;
  group.add(panels);

  // 5. Rotating Parabolic Comms Dish
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 2.85, 0);
  const mastGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.8, 8);
  const mast = new THREE.Mesh(mastGeo, legMat);
  mast.position.y = 0.35;
  dishPivot.add(mast);

  const dishGeo = new THREE.SphereGeometry(0.65, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.35);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const dish = new THREE.Mesh(dishGeo, dishMat);
  dish.position.set(0, 0.82, 0.12);
  dish.rotation.x = Math.PI * 0.35;
  dishPivot.add(dish);

  // 6. Top Beacon Tip
  const tipGeo = new THREE.SphereGeometry(0.11, 12, 12);
  const tip = new THREE.Mesh(tipGeo, beaconMat);
  tip.position.set(0, 1.05, 0);
  dishPivot.add(tip);

  group.add(dishPivot);

  geos.push(baseGeo, cabinGeo, legGeo, padGeo, panelGeo, mastGeo, dishGeo, tipGeo);
  mats.push(goldMat, hullMat, legMat, solarMat, dishMat, beaconMat);

  return { group, dishPivot, disposables: { geos, mats } };
}

export const AstronautSurfaceView: React.FC<AstronautSurfaceViewProps> = ({
  bodyId,
  onChangeBody,
  onBackToOrbit,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const body = useMemo(
    () => CELESTIAL_BODIES.find((b) => b.id === bodyId) || CELESTIAL_BODIES[4], // default Mars if invalid
    [bodyId],
  );
  const profile = useMemo(
    () => SURFACE_EVA_PROFILES[body.id] || SURFACE_EVA_PROFILES.mars,
    [body.id],
  );

  const [collectedIds, setCollectedIds] = useState<string[]>([]);
  const [discoveredSample, setDiscoveredSample] = useState<SurfaceSampleSpec | null>(null);
  const [audioOn, setAudioOn] = useState<boolean>(() => cosmicAudio.isEnabled());
  const [hud, setHud] = useState<EvaHudState>({
    headingDeg: 0,
    altitudeM: 0,
    speedMs: 0,
    jetpackFuel: 100,
    grounded: true,
    nearestSample: null,
    compassMarkers: [],
    combatEnabled: true,
    combatStatus: 'fighting',
    wave: 1,
    suitShield: 100,
    kills: 0,
    score: 0,
    enemiesRemaining: 3,
    hitFlash: false,
    hurtFlash: false,
    waveToastVi: 'Đợt 1 · Cảnh báo: Phát hiện quái vật ngoài hành tinh!',
  });

  // Reset collected list for current planet view cleanly when bodyId changes
  useEffect(() => {
    setCollectedIds([]);
    setDiscoveredSample(null);
  }, [body.id]);

  // Input & combat control refs so WebGL effect mounts strictly per bodyId without React churn
  const inputRef = useRef({
    forward: 0,
    strafe: 0,
    turn: 0,
    jumpJet: false,
    interactPressed: false,
    firePressed: false,
    fireHeld: false,
    resetTrigger: 0,
    combatEnabled: true,
    restartCombatTrigger: 0,
    continueEndlessTrigger: 0,
    syncCombatModeTrigger: 0,
  });

  const collectedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    collectedRef.current = new Set(collectedIds);
  }, [collectedIds]);

  const handleCollectAction = (sample: SurfaceSampleSpec) => {
    if (collectedRef.current.has(sample.id)) return;
    collectedRef.current.add(sample.id);
    setCollectedIds((prev) => (prev.includes(sample.id) ? prev : [...prev, sample.id]));
    setDiscoveredSample(sample);
    cosmicAudio.playSampleScan();
  };

  const handleToggleCombatMode = () => {
    inputRef.current.combatEnabled = !inputRef.current.combatEnabled;
    inputRef.current.syncCombatModeTrigger += 1;
  };

  const handleRestartCombat = () => {
    inputRef.current.combatEnabled = true;
    inputRef.current.restartCombatTrigger += 1;
  };

  const handleContinueEndless = () => {
    inputRef.current.combatEnabled = true;
    inputRef.current.continueEndlessTrigger += 1;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    const fogColor = new THREE.Color(profile.fogHex);
    scene.background = fogColor;
    scene.fog = new THREE.FogExp2(profile.fogHex, profile.fogDensity);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(68, width / height, 0.1, 480);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Environment Map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const disposables: {
      geos: THREE.BufferGeometry[];
      mats: THREE.Material[];
      texs: THREE.Texture[];
    } = { geos: [], mats: [], texs: [] };

    // Lighting (Warm Solar Directional Key + Cool Atmospheric Hemisphere Fill)
    const sunDir = new THREE.Vector3(0.45, 0.42, -0.78).normalize();
    const keyLight = new THREE.DirectionalLight(0xfff1d6, body.id === 'neptune' || body.id === 'uranus' ? 1.35 : 2.1);
    keyLight.position.copy(sunDir).multiplyScalar(80);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      const d = 48;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(profile.skyHorizonHex, profile.groundPrimaryHex, 0.78);
    scene.add(hemiLight);

    // 1. Atmospheric Sky Dome Shader
    const skyGeo = new THREE.SphereGeometry(260, 40, 28);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(profile.skyTopHex) },
        horizonColor: { value: new THREE.Color(profile.skyHorizonHex) },
        sunDirection: { value: sunDir },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDirection;
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, topColor, pow(h, 0.55));
          float sunDot = max(0.0, dot(normalize(vDir), sunDirection));
          col += vec3(1.0, 0.85, 0.55) * pow(sunDot, 16.0) * 0.25;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    disposables.geos.push(skyGeo);
    disposables.mats.push(skyMat);

    // 2. Pinpoint Stars on Upper Sky (more visible on airless/thin worlds)
    const starOpacity =
      body.id === 'mercury' || body.id === 'saturn'
        ? 0.92
        : body.id === 'mars' || body.id === 'uranus' || body.id === 'neptune'
          ? 0.65
          : body.id === 'sun'
            ? 0.5
            : 0.2;
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 190 + pseudoHash2D(i, 1) * 45;
      const theta = pseudoHash2D(i, 2) * Math.PI * 2;
      const y = 0.05 + pseudoHash2D(i, 3) * 0.95;
      const horiz = Math.sqrt(Math.max(0, 1 - y * y));
      starPos[i * 3] = Math.cos(theta) * horiz * r;
      starPos[i * 3 + 1] = y * r;
      starPos[i * 3 + 2] = Math.sin(theta) * horiz * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2ecff,
      size: 0.72,
      transparent: true,
      opacity: starOpacity,
      depthWrite: false,
      fog: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);
    disposables.geos.push(starGeo);
    disposables.mats.push(starMat);

    // 3. Distant Sun Disc & Corona Halo in the Sky
    const sunSkyPos = sunDir.clone().multiplyScalar(210);
    const sunDiscGeo = new THREE.SphereGeometry(profile.sunVisualSize, 24, 16);
    const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.copy(sunSkyPos);
    scene.add(sunDisc);

    const sunHaloGeo = new THREE.SphereGeometry(profile.sunVisualSize * 1.48, 24, 16);
    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.copy(sunSkyPos);
    scene.add(sunHalo);
    disposables.geos.push(sunDiscGeo, sunHaloGeo);
    disposables.mats.push(sunDiscMat, sunHaloMat);

    // 4. Giant Rings across the Sky on Saturn / Uranus!
    if (body.id === 'saturn' || body.id === 'uranus') {
      const texSet = createPlanetTextures(body.id, renderer.capabilities.getMaxAnisotropy());
      if (texSet.ringMap) disposables.texs.push(texSet.ringMap);
      disposables.texs.push(texSet.map);
      if (texSet.bumpMap) disposables.texs.push(texSet.bumpMap);
      if (texSet.roughnessMap) disposables.texs.push(texSet.roughnessMap);
      if (texSet.cloudMap) disposables.texs.push(texSet.cloudMap);

      const inner = 115;
      const outer = 195;
      const skyRingGeo = new THREE.RingGeometry(inner, outer, 128, 2);
      const posAttr = skyRingGeo.attributes.position;
      const uvAttr = skyRingGeo.attributes.uv;
      const v3 = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i++) {
        v3.fromBufferAttribute(posAttr, i);
        const rad = v3.length();
        const u = (rad - inner) / (outer - inner);
        const ang = (Math.atan2(v3.y, v3.x) + Math.PI) / (Math.PI * 2);
        uvAttr.setXY(i, THREE.MathUtils.clamp(u, 0, 1), ang);
      }
      uvAttr.needsUpdate = true;
      const skyRingMat = new THREE.MeshBasicMaterial({
        map: texSet.ringMap || null,
        color: body.id === 'saturn' ? 0xfef3c7 : 0x67e8f9,
        transparent: true,
        opacity: body.id === 'saturn' ? 0.82 : 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      });
      const skyRing = new THREE.Mesh(skyRingGeo, skyRingMat);
      skyRing.position.set(-20, -18, -35);
      skyRing.rotation.x = Math.PI * 0.42;
      skyRing.rotation.y = body.id === 'uranus' ? Math.PI * 0.46 : 0.25;
      scene.add(skyRing);
      disposables.geos.push(skyRingGeo);
      disposables.mats.push(skyRingMat);
    }

    // 5. Planet Moons in the Sky
    const skyMoonMeshes: { mesh: THREE.Mesh; baseAngle: number; speed: number; elev: number }[] = [];
    body.moons.forEach((m, idx) => {
      const mGeo = new THREE.SphereGeometry(Math.max(2.2, m.radius * 18), 24, 18);
      const mMat = new THREE.MeshStandardMaterial({
        color: m.color,
        roughness: 0.78,
        metalness: 0.05,
        fog: false,
      });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      const baseAngle = -1.2 + idx * 0.9;
      const elev = 32 + idx * 14;
      mMesh.position.set(Math.cos(baseAngle) * 165, elev, Math.sin(baseAngle) * 165);
      scene.add(mMesh);
      skyMoonMeshes.push({ mesh: mMesh, baseAngle, speed: m.speed * 0.02, elev });
      disposables.geos.push(mGeo);
      disposables.mats.push(mMat);
    });

    // 6. Terrain or Aerostat Research Sky-Deck
    if (profile.environmentType === 'solid-surface') {
      const terrainGeo = new THREE.PlaneGeometry(150, 150, 96, 96);
      terrainGeo.rotateX(-Math.PI / 2);
      const pos = terrainGeo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cA = new THREE.Color(profile.groundPrimaryHex);
      const cB = new THREE.Color(profile.groundSecondaryHex);
      const cTmp = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const vy = getTerrainHeight(vx, vz, profile);
        pos.setY(i, vy);
        const blend = THREE.MathUtils.clamp((vy + 1.5) / 4.2, 0, 1);
        cTmp.copy(cA).lerp(cB, blend);
        const grain = 0.88 + pseudoHash2D(Math.round(vx * 2), Math.round(vz * 2)) * 0.24;
        colors[i * 3] = cTmp.r * grain;
        colors[i * 3 + 1] = cTmp.g * grain;
        colors[i * 3 + 2] = cTmp.b * grain;
      }
      terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      terrainGeo.computeVertexNormals();

      const terrainMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.9,
        metalness: 0.06,
      });
      const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
      terrainMesh.receiveShadow = !isSoftwareGl;
      scene.add(terrainMesh);
      disposables.geos.push(terrainGeo);
      disposables.mats.push(terrainMat);

      // Scatter instanced surface boulders / basalt rocks around outer hills
      const rockCount = 90;
      const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
      const rockMat = new THREE.MeshStandardMaterial({
        color: profile.groundSecondaryHex,
        roughness: 0.88,
        metalness: 0.12,
      });
      const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
      const rDummy = new THREE.Object3D();
      for (let i = 0; i < rockCount; i++) {
        const ang = pseudoHash2D(i, 11) * Math.PI * 2;
        const rad = 11 + pseudoHash2D(i, 12) * 38;
        const rx = Math.cos(ang) * rad;
        const rz = Math.sin(ang) * rad;
        const ry = getTerrainHeight(rx, rz, profile);
        const s = 0.4 + pseudoHash2D(i, 13) * 1.65;
        rDummy.position.set(rx, ry + s * 0.22, rz);
        rDummy.rotation.set(pseudoHash2D(i, 14) * 3, pseudoHash2D(i, 15) * 3, 0);
        rDummy.scale.set(s, s * 0.72, s);
        rDummy.updateMatrix();
        rockInst.setMatrixAt(i, rDummy.matrix);
      }
      rockInst.instanceMatrix.needsUpdate = true;
      rockInst.computeBoundingSphere();
      scene.add(rockInst);
      disposables.geos.push(rockGeo);
      disposables.mats.push(rockMat);
    } else {
      // Cloud Aerostat / Solar Shield Deck + Animated Cloud Sea beneath
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.42,
        metalness: 0.78,
      });
      const deckTrimMat = new THREE.MeshStandardMaterial({
        color: body.accentColor,
        emissive: new THREE.Color(body.accentColor),
        emissiveIntensity: 0.45,
        roughness: 0.35,
        metalness: 0.6,
      });
      disposables.mats.push(deckMat, deckTrimMat);

      const mainPadGeo = new THREE.CylinderGeometry(9.2, 8.4, 0.6, 24);
      const mainPad = new THREE.Mesh(mainPadGeo, deckMat);
      mainPad.position.y = -0.3;
      scene.add(mainPad);
      disposables.geos.push(mainPadGeo);

      const trimRingGeo = new THREE.TorusGeometry(9.1, 0.1, 8, 48);
      const trimRing = new THREE.Mesh(trimRingGeo, deckTrimMat);
      trimRing.rotation.x = Math.PI / 2;
      trimRing.position.y = 0.02;
      scene.add(trimRing);
      disposables.geos.push(trimRingGeo);

      profile.samples.forEach((s) => {
        const len = Math.hypot(s.x, s.z);
        const bridgeGeo = new THREE.BoxGeometry(3.6, 0.32, len);
        const bridge = new THREE.Mesh(bridgeGeo, deckMat);
        bridge.position.set(s.x * 0.5, -0.16, s.z * 0.5);
        bridge.lookAt(s.x, -0.16, s.z);
        scene.add(bridge);

        const stationGeo = new THREE.CylinderGeometry(4.4, 4.0, 0.5, 16);
        const station = new THREE.Mesh(stationGeo, deckMat);
        station.position.set(s.x, -0.25, s.z);
        scene.add(station);

        const stTrimGeo = new THREE.TorusGeometry(4.35, 0.08, 8, 32);
        const stTrim = new THREE.Mesh(stTrimGeo, deckTrimMat);
        stTrim.rotation.x = Math.PI / 2;
        stTrim.position.set(s.x, 0.02, s.z);
        scene.add(stTrim);

        disposables.geos.push(bridgeGeo, stationGeo, stTrimGeo);
      });

      // Billowing cloud/plasma sea below at y = -8
      const seaGeo = new THREE.PlaneGeometry(240, 240, 48, 48);
      seaGeo.rotateX(-Math.PI / 2);
      const seaPos = seaGeo.attributes.position;
      for (let i = 0; i < seaPos.count; i++) {
        const vx = seaPos.getX(i);
        const vz = seaPos.getZ(i);
        seaPos.setY(i, Math.sin(vx * 0.07) * Math.cos(vz * 0.07) * 1.6);
      }
      seaGeo.computeVertexNormals();
      const seaMat = new THREE.MeshStandardMaterial({
        color: profile.groundPrimaryHex,
        emissive: new THREE.Color(body.id === 'sun' ? '#ea580c' : profile.groundSecondaryHex),
        emissiveIntensity: body.id === 'sun' ? 0.65 : 0.16,
        roughness: 0.85,
      });
      const seaMesh = new THREE.Mesh(seaGeo, seaMat);
      seaMesh.position.y = -8;
      scene.add(seaMesh);
      disposables.geos.push(seaGeo);
      disposables.mats.push(seaMat);
    }

    // 7. 3D NASA Lander Base Camp (grounded flush at (0, groundH, -5.5))
    const { group: landerGroup, dishPivot, disposables: landerDisp } = createLanderBaseCamp(body.accentColor);
    landerGroup.position.set(0, getTerrainHeight(0, -5.5, profile), -5.5);
    scene.add(landerGroup);
    disposables.geos.push(...landerDisp.geos);
    disposables.mats.push(...landerDisp.mats);

    // 8. 3 Interactive Field Sample Beacons
    interface SampleBeaconRig {
      spec: SurfaceSampleSpec;
      group: THREE.Group;
      coreMesh: THREE.Mesh;
      beamMesh: THREE.Mesh;
      coreMat: THREE.MeshStandardMaterial;
      beamMat: THREE.MeshBasicMaterial;
    }
    const sampleRigs: SampleBeaconRig[] = [];
    const tripodGeo = new THREE.CylinderGeometry(0.18, 0.42, 0.45, 6);
    const coreGeo = new THREE.OctahedronGeometry(0.38, 0);
    const beamGeo = new THREE.CylinderGeometry(0.06, 0.24, 14, 12, 1, true);
    const tripodMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.78 });
    disposables.geos.push(tripodGeo, coreGeo, beamGeo);
    disposables.mats.push(tripodMat);

    profile.samples.forEach((s) => {
      const sGroup = new THREE.Group();
      const sy = getTerrainHeight(s.x, s.z, profile);
      sGroup.position.set(s.x, sy, s.z);

      const tripod = new THREE.Mesh(tripodGeo, tripodMat);
      tripod.position.y = 0.22;
      sGroup.add(tripod);

      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 0.95,
        roughness: 0.25,
        metalness: 0.65,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.y = 1.25;
      sGroup.add(coreMesh);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 7.4;
      sGroup.add(beamMesh);

      scene.add(sGroup);
      disposables.mats.push(coreMat, beamMat);
      sampleRigs.push({ spec: s, group: sGroup, coreMesh, beamMesh, coreMat, beamMat });
    });

    // 9. Atmospheric Dust / Crystal Particles
    let dustMesh: THREE.Points | null = null;
    const DUST_COUNT = 240;
    const dustCoords = new Float32Array(DUST_COUNT * 3);
    if (profile.atmosphericParticleHex) {
      for (let i = 0; i < DUST_COUNT; i++) {
        dustCoords[i * 3] = (pseudoHash2D(i, 21) - 0.5) * 90;
        dustCoords[i * 3 + 1] = pseudoHash2D(i, 22) * 16;
        dustCoords[i * 3 + 2] = (pseudoHash2D(i, 23) - 0.5) * 90;
      }
      const dGeo = new THREE.BufferGeometry();
      const dAttr = new THREE.BufferAttribute(dustCoords, 3);
      dAttr.setUsage(THREE.DynamicDrawUsage);
      dGeo.setAttribute('position', dAttr);
      const dMat = new THREE.PointsMaterial({
        color: profile.atmosphericParticleHex,
        size: 0.16,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      });
      dustMesh = new THREE.Points(dGeo, dMat);
      scene.add(dustMesh);
      disposables.geos.push(dGeo);
      disposables.mats.push(dMat);
    }

    // 10. First-Person Plasma Blaster + Pooled Projectiles + Pooled Explosion Sparks + Monster Wave System
    const blaster = createFirstPersonBlaster();
    blaster.group.position.set(0.32, -0.27, -0.52);
    camera.add(blaster.group);
    disposables.geos.push(...blaster.disposables.geos);
    disposables.mats.push(...blaster.disposables.mats);

    interface ProjectileSlot {
      active: boolean;
      mesh: THREE.Mesh;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      life: number;
    }

    const playerBoltGeo = new THREE.CylinderGeometry(0.055, 0.055, 1.35, 8);
    playerBoltGeo.rotateX(Math.PI / 2);
    const playerBoltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const playerBolts: ProjectileSlot[] = [];
    for (let i = 0; i < MAX_PLAYER_BOLTS; i++) {
      const m = new THREE.Mesh(playerBoltGeo, playerBoltMat);
      m.visible = false;
      scene.add(m);
      playerBolts.push({ active: false, mesh: m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    disposables.geos.push(playerBoltGeo);
    disposables.mats.push(playerBoltMat);

    const enemyOrbGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const enemyOrbMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const enemyOrbs: ProjectileSlot[] = [];
    for (let i = 0; i < MAX_ENEMY_ORBS; i++) {
      const m = new THREE.Mesh(enemyOrbGeo, enemyOrbMat);
      m.visible = false;
      scene.add(m);
      enemyOrbs.push({ active: false, mesh: m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    }
    disposables.geos.push(enemyOrbGeo);
    disposables.mats.push(enemyOrbMat);

    // Pooled Explosion / Impact Sparks
    const sparkCoords = new Float32Array(MAX_SPARKS * 3);
    const sparkVel = new Float32Array(MAX_SPARKS * 3);
    const sparkLife = new Float32Array(MAX_SPARKS);
    for (let i = 0; i < MAX_SPARKS; i++) {
      sparkCoords[i * 3 + 1] = -999;
      sparkLife[i] = 0;
    }
    const sparkGeo = new THREE.BufferGeometry();
    const sparkAttr = new THREE.BufferAttribute(sparkCoords, 3);
    sparkAttr.setUsage(THREE.DynamicDrawUsage);
    sparkGeo.setAttribute('position', sparkAttr);
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.42,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);
    disposables.geos.push(sparkGeo);
    disposables.mats.push(sparkMat);

    let sparkCursor = 0;
    function spawnSparkBurst(x: number, y: number, z: number, count: number, speedMult = 1) {
      for (let i = 0; i < count; i++) {
        const idx = sparkCursor % MAX_SPARKS;
        sparkCursor += 1;
        sparkCoords[idx * 3] = x;
        sparkCoords[idx * 3 + 1] = y;
        sparkCoords[idx * 3 + 2] = z;
        const a = Math.random() * Math.PI * 2;
        const up = 0.25 + Math.random() * 0.9;
        const spd = (4 + Math.random() * 8) * speedMult;
        sparkVel[idx * 3] = Math.cos(a) * spd;
        sparkVel[idx * 3 + 1] = up * spd;
        sparkVel[idx * 3 + 2] = Math.sin(a) * spd;
        sparkLife[idx] = 0.42 + Math.random() * 0.25;
      }
    }

    // Monster wave management
    const activeMonsters: { rig: MonsterRig; geos: THREE.BufferGeometry[]; mats: THREE.Material[] }[] = [];
    let nextMonsterUid = 1;
    let combatWave = 1;
    let suitShield = 100;
    let combatScore = 0;
    let combatKills = 0;
    let combatStatus: CombatStatus = inputRef.current.combatEnabled ? 'fighting' : 'peaceful';
    let waveDelayTimer = 0;
    let waveToastTimer = 2.6;
    let waveToastVi: string | null = inputRef.current.combatEnabled
      ? 'Đợt 1 · Phát hiện quái vật ngoài hành tinh!'
      : null;

    function clearAllMonstersAndProjectiles() {
      for (let i = 0; i < activeMonsters.length; i++) {
        const m = activeMonsters[i];
        scene.remove(m.rig.group);
        m.geos.forEach((g) => g.dispose());
        m.mats.forEach((mat) => mat.dispose());
      }
      activeMonsters.length = 0;
      for (let i = 0; i < playerBolts.length; i++) {
        playerBolts[i].active = false;
        playerBolts[i].mesh.visible = false;
      }
      for (let i = 0; i < enemyOrbs.length; i++) {
        enemyOrbs[i].active = false;
        enemyOrbs[i].mesh.visible = false;
      }
    }

    function spawnWave(waveNum: number) {
      clearAllMonstersAndProjectiles();
      const defs = createWaveSpawnDefs(waveNum);
      for (let i = 0; i < defs.length; i++) {
        const created = createMonsterRig(nextMonsterUid++, defs[i], profile.groundSecondaryHex);
        const groundY = getTerrainHeight(created.rig.x, created.rig.z, profile);
        created.rig.y = Math.max(0, groundY) + created.rig.hoverOffset;
        created.rig.group.position.set(created.rig.x, created.rig.y, created.rig.z);
        scene.add(created.rig.group);
        activeMonsters.push({
          rig: created.rig,
          geos: created.disposables.geos,
          mats: created.disposables.mats,
        });
      }
      waveToastVi =
        waveNum === 3
          ? 'Đợt 3 (Boss) · Cảnh báo Khổng Lồ Tinh Thể!'
          : `Đợt ${waveNum} · ${defs.length} quái vật đang tiến vào khu vực!`;
      waveToastTimer = 2.8;
    }

    if (inputRef.current.combatEnabled) {
      spawnWave(1);
    }

    // 11. Player First-Person Physics & Look/Move Input Handlers
    let px = 0;
    let pz = 5.0;
    let py = getTerrainHeight(px, pz, profile) + EYE_HEIGHT;
    let vy = 0;
    let grounded = true;
    let yaw = 0; // 0 looks toward -Z (Lander & Sun)
    let pitch = 0.04;
    let jetpackFuel = 100;
    let walkPhase = 0;
    let hudAcc = 0;
    let blasterCooldown = 0;
    let blasterRecoil = 0;
    let muzzleFlashTimer = 0;
    let hitFlashTimer = 0;
    let hurtFlashTimer = 0;

    const keys = {
      w: false,
      s: false,
      a: false,
      d: false,
      up: false,
      down: false,
      left: false,
      right: false,
      space: false,
      fire: false,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.code) {
        case 'KeyW':
          keys.w = true;
          break;
        case 'KeyS':
          keys.s = true;
          break;
        case 'KeyA':
          keys.a = true;
          break;
        case 'KeyD':
          keys.d = true;
          break;
        case 'ArrowUp':
          keys.up = true;
          break;
        case 'ArrowDown':
          keys.down = true;
          break;
        case 'ArrowLeft':
          keys.left = true;
          break;
        case 'ArrowRight':
          keys.right = true;
          break;
        case 'Space':
          e.preventDefault();
          keys.space = true;
          break;
        case 'KeyJ':
        case 'Enter':
          keys.fire = true;
          break;
        case 'KeyE':
        case 'KeyF':
          inputRef.current.interactPressed = true;
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
          keys.w = false;
          break;
        case 'KeyS':
          keys.s = false;
          break;
        case 'KeyA':
          keys.a = false;
          break;
        case 'KeyD':
          keys.d = false;
          break;
        case 'ArrowUp':
          keys.up = false;
          break;
        case 'ArrowDown':
          keys.down = false;
          break;
        case 'ArrowLeft':
          keys.left = false;
          break;
        case 'ArrowRight':
          keys.right = false;
          break;
        case 'Space':
          keys.space = false;
          break;
        case 'KeyJ':
        case 'Enter':
          keys.fire = false;
          break;
      }
    };

    let draggingLook = false;
    let movedSinceDown = false;
    let downX = 0;
    let downY = 0;
    let lastLookX = 0;
    let lastLookY = 0;
    let activePointerId: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (document.pointerLockElement === renderer.domElement) {
        if (e.button === 0) {
          inputRef.current.firePressed = true;
          inputRef.current.fireHeld = true;
        }
        return;
      }
      draggingLook = true;
      movedSinceDown = false;
      activePointerId = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      lastLookX = e.clientX;
      lastLookY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * 0.0024;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -1.25, 1.25);
        return;
      }
      if (!draggingLook || e.pointerId !== activePointerId) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) {
        movedSinceDown = true;
      }
      const dx = e.clientX - lastLookX;
      const dy = e.clientY - lastLookY;
      lastLookX = e.clientX;
      lastLookY = e.clientY;
      yaw -= dx * 0.0042;
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.0036, -1.25, 1.25);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (document.pointerLockElement === renderer.domElement) {
        inputRef.current.fireHeld = false;
        return;
      }
      if (e.pointerId === activePointerId) {
        if (!movedSinceDown && e.button === 0) {
          inputRef.current.firePressed = true;
        }
        draggingLook = false;
        activePointerId = null;
      }
    };

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      setIsPointerLocked(locked);
      if (!locked) {
        inputRef.current.fireHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let lastResetCount = inputRef.current.resetTrigger;
    let lastSyncCombatTrigger = inputRef.current.syncCombatModeTrigger;
    let lastRestartCombatTrigger = inputRef.current.restartCombatTrigger;
    let lastContinueEndlessTrigger = inputRef.current.continueEndlessTrigger;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function firePlayerPlasmaBolt() {
      let slot: ProjectileSlot | null = null;
      for (let i = 0; i < playerBolts.length; i++) {
        if (!playerBolts[i].active) {
          slot = playerBolts[i];
          break;
        }
      }
      if (!slot) {
        slot = playerBolts[0];
      }

      // Compute exact aim point along camera center ray and shoot from blaster muzzle to aim point
      camera.getWorldDirection(_aimDir);
      _aimPoint.copy(camera.position).addScaledVector(_aimDir, 42);
      blaster.muzzleFlash.getWorldPosition(_muzzleWorld);
      _boltMove.copy(_aimPoint).sub(_muzzleWorld).normalize();

      const boltSpeed = 70;
      slot.active = true;
      slot.x = _muzzleWorld.x;
      slot.y = _muzzleWorld.y;
      slot.z = _muzzleWorld.z;
      slot.vx = _boltMove.x * boltSpeed;
      slot.vy = _boltMove.y * boltSpeed;
      slot.vz = _boltMove.z * boltSpeed;
      slot.life = 1.15;

      slot.mesh.position.set(slot.x, slot.y, slot.z);
      slot.mesh.lookAt(_aimPoint);
      slot.mesh.visible = true;

      blasterRecoil = 0.085;
      muzzleFlashTimer = 0.07;
      blasterCooldown = 0.21;
      cosmicAudio.playLaserShot();
    }

    function spawnEnemyOrb(rig: MonsterRig, targetX: number, targetY: number, targetZ: number) {
      let slot: ProjectileSlot | null = null;
      for (let i = 0; i < enemyOrbs.length; i++) {
        if (!enemyOrbs[i].active) {
          slot = enemyOrbs[i];
          break;
        }
      }
      if (!slot) return;

      const sx = rig.x;
      const sy = rig.y + 0.3;
      const sz = rig.z;
      _boltMove.set(targetX - sx, targetY - 0.25 - sy, targetZ - sz).normalize();
      const orbSpeed = 12.5;
      slot.active = true;
      slot.x = sx;
      slot.y = sy;
      slot.z = sz;
      slot.vx = _boltMove.x * orbSpeed;
      slot.vy = _boltMove.y * orbSpeed;
      slot.vz = _boltMove.z * orbSpeed;
      slot.life = 4.2;
      slot.mesh.position.set(sx, sy, sz);
      slot.mesh.visible = true;
    }

    function damagePlayer(amount: number) {
      if (combatStatus !== 'fighting') return;
      suitShield = Math.max(0, suitShield - amount);
      hurtFlashTimer = 0.24;
      cosmicAudio.playPlayerHurt();
      if (suitShield <= 0) {
        combatStatus = 'defeat';
        clearAllMonstersAndProjectiles();
        waveToastVi = null;
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.elapsedTime;

      // Sync external UI combat buttons cleanly
      if (inputRef.current.syncCombatModeTrigger !== lastSyncCombatTrigger) {
        lastSyncCombatTrigger = inputRef.current.syncCombatModeTrigger;
        if (inputRef.current.combatEnabled) {
          combatWave = 1;
          suitShield = 100;
          combatScore = 0;
          combatKills = 0;
          combatStatus = 'fighting';
          spawnWave(1);
        } else {
          combatStatus = 'peaceful';
          clearAllMonstersAndProjectiles();
          waveToastVi = null;
        }
      }

      if (inputRef.current.restartCombatTrigger !== lastRestartCombatTrigger) {
        lastRestartCombatTrigger = inputRef.current.restartCombatTrigger;
        px = 0;
        pz = 5.0;
        py = getTerrainHeight(px, pz, profile) + EYE_HEIGHT;
        vy = 0;
        combatWave = 1;
        suitShield = 100;
        combatScore = 0;
        combatKills = 0;
        combatStatus = 'fighting';
        spawnWave(1);
      }

      if (inputRef.current.continueEndlessTrigger !== lastContinueEndlessTrigger) {
        lastContinueEndlessTrigger = inputRef.current.continueEndlessTrigger;
        combatWave += 1;
        suitShield = Math.min(100, suitShield + 40);
        combatStatus = 'fighting';
        spawnWave(combatWave);
      }

      // Handle spawn reset button
      if (inputRef.current.resetTrigger !== lastResetCount) {
        lastResetCount = inputRef.current.resetTrigger;
        px = 0;
        pz = 5.0;
        py = getTerrainHeight(px, pz, profile) + EYE_HEIGHT;
        vy = 0;
        yaw = 0;
        pitch = 0.04;
        jetpackFuel = 100;
      }

      // Keyboard turn (Left/Right arrows)
      const turnInput = (keys.left ? 1 : 0) - (keys.right ? 1 : 0) + inputRef.current.turn;
      yaw += turnInput * 1.9 * dt;

      // Forward & Strafe Movement relative to yaw
      const fwdInput = (keys.w || keys.up ? 1 : 0) - (keys.s || keys.down ? 1 : 0) + inputRef.current.forward;
      const strafeInput = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + inputRef.current.strafe;

      _fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw));

      const moveLen = Math.hypot(fwdInput, strafeInput);
      const walkSpeed = body.gravityMs2 > 18 ? 6.5 : body.gravityMs2 < 5 ? 9.0 : 7.8;
      const actualMoveSpeed = moveLen > 0.05 ? walkSpeed : 0;

      if (moveLen > 0.05 && combatStatus !== 'defeat') {
        const nf = fwdInput / Math.max(1, moveLen);
        const ns = strafeInput / Math.max(1, moveLen);
        const nextX = px + (_fwd.x * nf + _right.x * ns) * walkSpeed * dt;
        const nextZ = pz + (_fwd.z * nf + _right.z * ns) * walkSpeed * dt;
        const distFromCenter = Math.hypot(nextX, nextZ);
        if (distFromCenter < ARENA_RADIUS) {
          px = nextX;
          pz = nextZ;
        } else {
          const clampScale = ARENA_RADIUS / distFromCenter;
          px = nextX * clampScale;
          pz = nextZ * clampScale;
        }
        if (grounded) {
          walkPhase += dt * 9.5;
        }
      }

      // Real Planetary Gravity + EVA Thruster Jetpack Physics
      const gSim = THREE.MathUtils.clamp(body.gravityMs2, 2.5, 25);
      const wantJumpOrBoost = (keys.space || inputRef.current.jumpJet) && combatStatus !== 'defeat';

      if (grounded && wantJumpOrBoost) {
        vy = 6.8;
        grounded = false;
        cosmicAudio.playJetpackBurst();
      } else if (!grounded && wantJumpOrBoost && jetpackFuel > 1) {
        const jetAccel = Math.max(14, gSim * 1.38);
        vy += jetAccel * dt;
        vy = Math.min(vy, 9.5);
        jetpackFuel = Math.max(0, jetpackFuel - dt * 26);
      }

      vy -= gSim * dt;
      py += vy * dt;

      const floorY = getTerrainHeight(px, pz, profile) + EYE_HEIGHT;
      if (py <= floorY) {
        py = floorY;
        vy = 0;
        grounded = true;
        jetpackFuel = Math.min(100, jetpackFuel + dt * 32);
      } else {
        grounded = false;
      }

      // First-person Astronaut Visor Head-bobbing
      const bobY = grounded && moveLen > 0.05 ? Math.sin(walkPhase) * 0.055 : 0;
      const bobX = grounded && moveLen > 0.05 ? Math.cos(walkPhase * 0.5) * 0.03 : 0;

      camera.position.set(px + _right.x * bobX, py + bobY, pz + _right.z * bobX);
      _lookTarget.set(
        camera.position.x - Math.sin(yaw) * Math.cos(pitch),
        camera.position.y + Math.sin(pitch),
        camera.position.z - Math.cos(yaw) * Math.cos(pitch),
      );
      camera.lookAt(_lookTarget);
      camera.updateMatrixWorld();

      // Animate First-Person Plasma Blaster (visible when combat mode is active)
      blaster.group.visible = inputRef.current.combatEnabled && combatStatus !== 'defeat';
      blasterCooldown = Math.max(0, blasterCooldown - dt);
      blasterRecoil = THREE.MathUtils.damp(blasterRecoil, 0, 14, dt);
      muzzleFlashTimer = Math.max(0, muzzleFlashTimer - dt);
      hitFlashTimer = Math.max(0, hitFlashTimer - dt);
      hurtFlashTimer = Math.max(0, hurtFlashTimer - dt);

      blaster.group.position.set(
        0.31 + Math.sin(walkPhase * 0.5) * (actualMoveSpeed > 0 ? 0.012 : 0.002),
        -0.26 + Math.abs(Math.cos(walkPhase)) * (actualMoveSpeed > 0 ? 0.01 : 0.002) + blasterRecoil * 0.2,
        -0.52 + blasterRecoil,
      );
      blaster.group.rotation.x = blasterRecoil * 1.4;

      const flashMat = blaster.muzzleFlash.material as THREE.MeshBasicMaterial;
      flashMat.opacity = muzzleFlashTimer > 0 ? muzzleFlashTimer / 0.07 : 0;

      // Fire Blaster Input
      const wantsFire =
        inputRef.current.firePressed || inputRef.current.fireHeld || keys.fire;
      inputRef.current.firePressed = false;
      if (
        wantsFire &&
        inputRef.current.combatEnabled &&
        combatStatus !== 'defeat' &&
        blasterCooldown <= 0
      ) {
        firePlayerPlasmaBolt();
      }

      // Wave Transition & Toast Timer
      if (waveToastTimer > 0) {
        waveToastTimer = Math.max(0, waveToastTimer - dt);
        if (waveToastTimer === 0) {
          waveToastVi = null;
        }
      }
      if (combatStatus === 'wave-clear-delay') {
        waveDelayTimer -= dt;
        if (waveDelayTimer <= 0) {
          combatWave += 1;
          suitShield = Math.min(100, suitShield + 25);
          combatStatus = 'fighting';
          spawnWave(combatWave);
        }
      }

      // Update Monster AI, Animation & Player Projectile Collisions
      _camPosScratch.copy(camera.position);

      for (let i = activeMonsters.length - 1; i >= 0; i--) {
        const entry = activeMonsters[i];
        if (!entry) continue;
        const rig = entry.rig;
        if (!rig.alive) continue;

        const dx = px - rig.x;
        const dz = pz - rig.z;
        const distToPlayer = Math.hypot(dx, dz) || 0.001;

        // Movement: Stalkers & Titans close in with subtle strafe; Wraiths keep 9..16m firing distance
        const desiredDist = rig.kind === 'wraith' ? 11.5 : 1.7;
        const dirX = dx / distToPlayer;
        const dirZ = dz / distToPlayer;
        const perpX = -dirZ * rig.strafeSign;
        const perpZ = dirX * rig.strafeSign;

        const radialMove = distToPlayer > desiredDist ? 1 : distToPlayer < desiredDist - 2.5 ? -0.6 : 0;
        const strafeMix = rig.kind === 'wraith' ? 0.65 : 0.28;
        rig.x += (dirX * radialMove + perpX * strafeMix) * rig.speed * dt;
        rig.z += (dirZ * radialMove + perpZ * strafeMix) * rig.speed * dt;

        // Clamp monster inside arena
        const mr = Math.hypot(rig.x, rig.z);
        if (mr > ARENA_RADIUS - 1.5) {
          const clampM = (ARENA_RADIUS - 1.5) / mr;
          rig.x *= clampM;
          rig.z *= clampM;
        }

        const groundY = Math.max(0, getTerrainHeight(rig.x, rig.z, profile));
        if (rig.kind === 'wraith') {
          rig.y = groundY + rig.hoverOffset + Math.sin(elapsed * 2.5 + rig.phaseOffset) * 0.42;
        } else {
          rig.y = groundY;
        }

        rig.group.position.set(rig.x, rig.y, rig.z);
        rig.group.rotation.y = Math.atan2(dx, dz);

        // Limb & core animations
        rig.coreMesh.rotation.y += dt * 2.2;
        if (rig.ringMesh) {
          rig.ringMesh.rotation.z += dt * 1.8;
        }
        for (let l = 0; l < rig.limbs.length; l++) {
          rig.limbs[l].rotation.x = Math.sin(elapsed * 6.5 + rig.phaseOffset + l * 1.4) * 0.28;
        }

        // Damage flash recovery
        if (rig.flashTimer > 0) {
          rig.flashTimer = Math.max(0, rig.flashTimer - dt);
          for (let bm = 0; bm < rig.bodyMats.length; bm++) {
            rig.bodyMats[bm].emissive.setHex(rig.flashTimer > 0 ? 0xffffff : 0x000000);
            rig.bodyMats[bm].emissiveIntensity = rig.flashTimer > 0 ? 0.55 : 0;
          }
        }

        // Billboard HP bar toward camera
        rig.hpBarGroup.lookAt(_camPosScratch);

        // Monster Attacks
        rig.meleeCooldown = Math.max(0, rig.meleeCooldown - dt);
        rig.fireCooldown = Math.max(0, rig.fireCooldown - dt);

        if (rig.kind !== 'wraith' && distToPlayer < 2.55 && rig.meleeCooldown <= 0) {
          rig.meleeCooldown = 1.35;
          damagePlayer(rig.kind === 'titan' ? 18 : 12);
          if (combatStatus !== 'fighting') break;
        }

        if (rig.kind === 'wraith' && distToPlayer < 36 && rig.fireCooldown <= 0) {
          rig.fireCooldown = 2.6 + Math.random() * 0.9;
          spawnEnemyOrb(rig, px, py, pz);
        }
      }

      // Advance Player Plasma Bolts & Check Hit
      for (let b = 0; b < playerBolts.length; b++) {
        const bolt = playerBolts[b];
        if (!bolt.active) continue;
        bolt.life -= dt;
        if (bolt.life <= 0) {
          bolt.active = false;
          bolt.mesh.visible = false;
          continue;
        }

        // Step bolt and check hit against monsters
        const nextX = bolt.x + bolt.vx * dt;
        const nextY = bolt.y + bolt.vy * dt;
        const nextZ = bolt.z + bolt.vz * dt;
        const midX = (bolt.x + nextX) * 0.5;
        const midY = (bolt.y + nextY) * 0.5;
        const midZ = (bolt.z + nextZ) * 0.5;
        bolt.x = nextX;
        bolt.y = nextY;
        bolt.z = nextZ;
        bolt.mesh.position.set(bolt.x, bolt.y, bolt.z);

        let hitMonsterIndex = -1;
        for (let m = activeMonsters.length - 1; m >= 0; m--) {
          const rig = activeMonsters[m].rig;
          if (!rig.alive) continue;
          const centerY = rig.y + (rig.kind === 'titan' ? 2.0 : rig.kind === 'wraith' ? 0.15 : 0.9);
          const dEnd = Math.hypot(bolt.x - rig.x, bolt.y - centerY, bolt.z - rig.z);
          const dMid = Math.hypot(midX - rig.x, midY - centerY, midZ - rig.z);
          if (Math.min(dEnd, dMid) <= rig.hitRadius) {
            hitMonsterIndex = m;
            break;
          }
        }

        if (hitMonsterIndex >= 0) {
          bolt.active = false;
          bolt.mesh.visible = false;
          const hitEntry = activeMonsters[hitMonsterIndex];
          const hitRig = hitEntry.rig;
          hitRig.hp -= 25;
          hitRig.flashTimer = 0.14;
          hitFlashTimer = 0.14;
          spawnSparkBurst(bolt.x, bolt.y, bolt.z, 8, 0.85);

          if (hitRig.hp <= 0) {
            hitRig.alive = false;
            combatKills += 1;
            combatScore += hitRig.points;
            spawnSparkBurst(hitRig.x, hitRig.y + 1.0, hitRig.z, 22, 1.35);
            cosmicAudio.playMonsterExplode();

            scene.remove(hitRig.group);
            hitEntry.geos.forEach((g) => g.dispose());
            hitEntry.mats.forEach((mat) => mat.dispose());
            activeMonsters.splice(hitMonsterIndex, 1);
          } else {
            const hpRatio = THREE.MathUtils.clamp(hitRig.hp / hitRig.maxHp, 0, 1);
            hitRig.hpFillMesh.scale.x = hpRatio;
            cosmicAudio.playMonsterHit();
          }
        } else if (bolt.y < getTerrainHeight(bolt.x, bolt.z, profile)) {
          bolt.active = false;
          bolt.mesh.visible = false;
          spawnSparkBurst(bolt.x, bolt.y + 0.1, bolt.z, 5, 0.55);
        }
      }

      // Check Wave Completion
      if (combatStatus === 'fighting' && activeMonsters.length === 0) {
        cosmicAudio.playWaveClear();
        if (combatWave === 3) {
          combatStatus = 'victory';
          waveToastVi = null;
        } else {
          combatStatus = 'wave-clear-delay';
          waveDelayTimer = 2.2;
          waveToastVi = `Đã quét sạch Đợt ${combatWave}! Sắp sang Đợt ${combatWave + 1} (+25% Giáp)...`;
          waveToastTimer = 2.2;
        }
      }

      // Advance Enemy Plasma Orbs
      for (let e = 0; e < enemyOrbs.length; e++) {
        const orb = enemyOrbs[e];
        if (!orb.active) continue;
        orb.life -= dt;
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        orb.z += orb.vz * dt;
        orb.mesh.position.set(orb.x, orb.y, orb.z);

        const distToCam = Math.hypot(orb.x - px, orb.y - (py - 0.35), orb.z - pz);
        if (distToCam < 1.15) {
          orb.active = false;
          orb.mesh.visible = false;
          damagePlayer(14);
          continue;
        }
        if (orb.life <= 0 || orb.y < getTerrainHeight(orb.x, orb.z, profile)) {
          orb.active = false;
          orb.mesh.visible = false;
        }
      }

      // Advance Pooled Explosion Sparks
      let sparksDirty = false;
      for (let s = 0; s < MAX_SPARKS; s++) {
        if (sparkLife[s] > 0) {
          sparkLife[s] = Math.max(0, sparkLife[s] - dt);
          sparkVel[s * 3 + 1] -= 9.5 * dt;
          sparkCoords[s * 3] += sparkVel[s * 3] * dt;
          sparkCoords[s * 3 + 1] += sparkVel[s * 3 + 1] * dt;
          sparkCoords[s * 3 + 2] += sparkVel[s * 3 + 2] * dt;
          if (sparkLife[s] === 0) {
            sparkCoords[s * 3 + 1] = -999;
          }
          sparksDirty = true;
        }
      }
      if (sparksDirty) {
        sparkAttr.needsUpdate = true;
      }

      // Animate Lander dish, sky moons, sample beacons, and atmospheric dust
      dishPivot.rotation.y = Math.sin(elapsed * 0.4) * 0.75;
      for (let m = 0; m < skyMoonMeshes.length; m++) {
        const sm = skyMoonMeshes[m];
        const a = sm.baseAngle + elapsed * sm.speed;
        sm.mesh.position.set(Math.cos(a) * 165, sm.elev, Math.sin(a) * 165);
      }

      if (dustMesh) {
        const posAttr = dustMesh.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < DUST_COUNT; i++) {
          let dx = dustCoords[i * 3] + dt * (body.id === 'neptune' ? 9.5 : 2.6);
          if (dx > 45) dx = -45;
          dustCoords[i * 3] = dx;
        }
        posAttr.needsUpdate = true;
      }

      // Check Sample Proximity & Animation
      let closestUncollected: { spec: SurfaceSampleSpec; dist: number } | null = null;
      for (let i = 0; i < sampleRigs.length; i++) {
        const rig = sampleRigs[i];
        const isDone = collectedRef.current.has(rig.spec.id);
        rig.coreMesh.rotation.y += dt * (isDone ? 0.6 : 1.9);
        rig.coreMesh.position.y = 1.25 + Math.sin(elapsed * 2.4 + i) * 0.14;

        if (isDone) {
          rig.coreMat.color.setHex(0x10b981);
          rig.coreMat.emissive.setHex(0x059669);
          rig.beamMat.color.setHex(0x10b981);
          rig.beamMat.opacity = 0.14;
        } else {
          const dist = Math.hypot(px - rig.spec.x, pz - rig.spec.z);
          if (!closestUncollected || dist < closestUncollected.dist) {
            closestUncollected = { spec: rig.spec, dist };
          }
          if (dist < 3.6 || (inputRef.current.interactPressed && dist < 7.2)) {
            handleCollectAction(rig.spec);
          }
        }
      }
      inputRef.current.interactPressed = false;

      renderer.render(scene, camera);

      // Update Helmet Visor HUD at ~14Hz to avoid React render churn
      hudAcc += dt;
      if (hudAcc > 0.07) {
        hudAcc = 0;
        const headingDeg = (((-yaw * 180) / Math.PI) % 360 + 360) % 360;
        const enemyMarkers: CompassMarker[] = activeMonsters.map((entry) => ({
          id: `enemy-${entry.rig.id}`,
          label: entry.rig.nameVi,
          angleDiffDeg: normalizeAngleDeg(Math.atan2(-(entry.rig.x - px), -(entry.rig.z - pz)) - yaw),
          distanceM: Math.round(Math.hypot(entry.rig.x - px, entry.rig.z - pz)),
          collected: false,
          isEnemy: true,
        }));

        const markers: CompassMarker[] = [
          {
            id: 'lander',
            label: 'Trạm đổ bộ',
            angleDiffDeg: normalizeAngleDeg(Math.atan2(-(0 - px), -(-5.5 - pz)) - yaw),
            distanceM: Math.round(Math.hypot(px, pz + 5.5)),
            collected: true,
            isHome: true,
          },
          ...profile.samples.map((s) => ({
            id: s.id,
            label: s.nameVi,
            angleDiffDeg: normalizeAngleDeg(Math.atan2(-(s.x - px), -(s.z - pz)) - yaw),
            distanceM: Math.round(Math.hypot(s.x - px, s.z - pz)),
            collected: collectedRef.current.has(s.id),
          })),
          ...enemyMarkers,
        ];

        setHud({
          headingDeg: Math.round(headingDeg),
          altitudeM: Math.max(0, Number((py - EYE_HEIGHT).toFixed(1))),
          speedMs: Number(actualMoveSpeed.toFixed(1)),
          jetpackFuel: Math.round(jetpackFuel),
          grounded,
          nearestSample: closestUncollected,
          compassMarkers: markers,
          combatEnabled: inputRef.current.combatEnabled,
          combatStatus,
          wave: combatWave,
          suitShield: Math.round(suitShield),
          kills: combatKills,
          score: combatScore,
          enemiesRemaining: activeMonsters.length,
          hitFlash: hitFlashTimer > 0,
          hurtFlash: hurtFlashTimer > 0,
          waveToastVi,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      clearAllMonstersAndProjectiles();
      envTex.dispose();
      disposables.texs.forEach((t) => t.dispose());
      disposables.geos.forEach((g) => g.dispose());
      disposables.mats.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [body.id, profile]);

  return (
    <main className="relative w-screen h-screen pt-16 overflow-hidden bg-[#03050c] select-none">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
        aria-label={`Góc nhìn phi hành gia trên ${body.nameVi}`}
      />

      {/* Astronaut Suit Helmet Visor Frame (SVG perimeter curvature, zero backdrop-filter over WebGL) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 top-16 w-full h-[calc(100vh-4rem)] z-10"
        viewBox="0 0 1440 840"
        preserveAspectRatio="none"
      >
        <defs>
          <radialGradient id="visor-vignette" cx="50%" cy="48%" r="64%">
            <stop offset="72%" stopColor="rgba(4, 8, 18, 0)" />
            <stop offset="92%" stopColor="rgba(7, 13, 28, 0.45)" />
            <stop offset="100%" stopColor="rgba(3, 6, 14, 0.96)" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="1440" height="840" fill="url(#visor-vignette)" />
        {/* Outer Helmet Inner Rim Bezel */}
        <path
          d="M 0,0 L 1440,0 L 1440,840 L 0,840 Z M 72,34 Q 720,12 1368,34 Q 1412,420 1368,804 Q 720,828 72,804 Q 28,420 72,34 Z"
          fill="#060a14"
          fillOpacity="0.92"
          fillRule="evenodd"
        />
        {/* Subtle Gold-Titanium Optical Visor Gasket Line */}
        <path
          d="M 76,38 Q 720,16 1364,38 Q 1406,420 1364,800 Q 720,824 76,800 Q 34,420 76,38 Z"
          fill="none"
          stroke="rgba(251, 191, 36, 0.28)"
          strokeWidth="2.5"
        />
        <path
          d="M 92,50 Q 720,30 1348,50"
          fill="none"
          stroke="rgba(56, 189, 248, 0.2)"
          strokeWidth="1.2"
        />
      </svg>

      {/* Damage Red Visor Edge Flash */}
      {hud.hurtFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 top-16 z-10 border-[14px] border-red-500/45 bg-red-600/12"
        />
      )}

      {/* Subtle Center Visor Aim Crosshair with Hit Confirmation */}
      <div className="pointer-events-none fixed inset-0 top-16 flex items-center justify-center z-10">
        <div className="relative flex items-center justify-center">
          <Crosshair
            className={`w-6 h-6 transition-transform duration-75 ${
              hud.hitFlash ? 'text-amber-300 scale-125' : 'text-cyan-300/50'
            }`}
            strokeWidth={hud.hitFlash ? 2 : 1.25}
          />
          {hud.hitFlash && (
            <span className="absolute w-9 h-9 rounded-full border border-amber-300/75" />
          )}
        </div>
      </div>

      {/* Top Helmet Visor HUD Bar (Real Planetary Data, Shield & Compass Radar) */}
      <div className="pointer-events-none fixed top-20 left-4 right-4 z-20 flex flex-col items-center gap-2">
        <div className="w-full max-w-[1200px] flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#070d1d]/92 border border-slate-700/80 shadow-xl">
          {/* Left: Planet & Gravity Status */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onBackToOrbit(body.id)}
              className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0d162e] border border-slate-700 text-xs font-medium text-slate-200 hover:border-cyan-400 hover:text-white cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quỹ đạo 3D</span>
            </button>

            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {body.nameVi} · g ={' '}
                <span className="font-mono-tabular text-cyan-300">{body.gravityMs2} m/s²</span>
              </div>
              <div className="text-[11px] text-slate-300 truncate">{profile.suitStatusVi}</div>
            </div>
          </div>

          {/* Center: Compass Bearing & Enemy + Sample Radar Strip */}
          <div className="hidden lg:flex items-center gap-2 bg-[#040812] border border-slate-800 rounded-xl px-3 py-1.5 min-w-[320px] justify-between">
            <span className="font-mono-tabular text-xs text-cyan-300">HDG {hud.headingDeg}°</span>
            <div className="flex items-center gap-2.5 text-[11px] max-w-[260px] overflow-hidden">
              {hud.compassMarkers.slice(0, 7).map((m) => {
                const inView = Math.abs(m.angleDiffDeg) < 42;
                return (
                  <span
                    key={m.id}
                    className={`font-mono-tabular whitespace-nowrap ${
                      m.isEnemy
                        ? inView
                          ? 'text-rose-400 font-semibold'
                          : 'text-rose-500/80'
                        : m.isHome
                          ? 'text-slate-400'
                          : m.collected
                            ? 'text-emerald-400'
                            : inView
                              ? 'text-amber-300 font-semibold'
                              : 'text-slate-400'
                    }`}
                    title={m.label}
                  >
                    {m.isEnemy ? '▲' : m.isHome ? '⌂' : m.collected ? '✓' : '◆'} {m.distanceM}m
                  </span>
                );
              })}
            </div>
          </div>

          {/* Right: Shield, Combat Wave/Score, Jetpack & Samples */}
          <div className="flex items-center gap-3.5 text-xs shrink-0">
            {hud.combatEnabled && (
              <>
                <div className="flex items-center gap-1.5" title="Giáp Năng lượng Phi hành gia">
                  <Shield className="w-3.5 h-3.5 text-emerald-400" />
                  <div className="w-16 h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.suitShield > 50
                          ? 'bg-emerald-400'
                          : hud.suitShield > 25
                            ? 'bg-amber-400'
                            : 'bg-rose-500'
                      }`}
                      style={{ width: `${hud.suitShield}%` }}
                    />
                  </div>
                  <span className="font-mono-tabular text-slate-200">{hud.suitShield}%</span>
                </div>

                <div className="font-mono-tabular text-rose-300 font-semibold">
                  Đợt {hud.wave} · Quái: {hud.enemiesRemaining}
                </div>

                <div className="hidden sm:block font-mono-tabular text-amber-300 font-semibold">
                  Điểm: {hud.score}
                </div>
              </>
            )}

            <div className="hidden md:flex items-center gap-1.5" title="Nhiên liệu Jetpack">
              <Flame className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-mono-tabular text-slate-300">{hud.jetpackFuel}%</span>
            </div>

            <div className="font-mono-tabular text-emerald-300 font-semibold">
              Mẫu: {collectedIds.length}/{profile.samples.length}
            </div>
          </div>
        </div>

        {/* Transient Wave / Combat Toast */}
        {hud.waveToastVi && (
          <div className="px-4 py-1.5 rounded-xl bg-[#090f22]/92 border border-rose-500/45 text-xs font-semibold text-rose-200 shadow-lg">
            {hud.waveToastVi}
          </div>
        )}

        {/* Proximity Sample Collect Prompt */}
        {hud.nearestSample && hud.nearestSample.dist < 7.2 && (
          <button
            type="button"
            onClick={() => handleCollectAction(hud.nearestSample!.spec)}
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-950 font-semibold text-xs shadow-lg hover:bg-amber-300 cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
            <span>
              Nhấn F hoặc bấm để thu thập: {hud.nearestSample.spec.nameVi} ({hud.nearestSample.dist.toFixed(1)}m)
            </span>
          </button>
        )}
      </div>

      {/* Wave 3 Combat Victory Overlay */}
      {hud.combatEnabled && hud.combatStatus === 'victory' && (
        <div className="fixed inset-0 top-16 z-30 flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto max-w-md w-full rounded-2xl bg-[#081024]/96 border border-amber-400/60 p-6 text-center shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-amber-300">Chiến thắng trên {body.nameVi}</div>
              <h2 className="font-display text-xl font-bold text-white mt-1">
                Đã quét sạch Quái vật Ngoại hành tinh!
              </h2>
              <p className="text-xs text-slate-300 mt-1.5">
                Tiêu diệt {hud.kills} quái vật · Đạt {hud.score} điểm · Thu thập {collectedIds.length}/{profile.samples.length} mẫu vật.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleContinueEndless}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Chiến đấu Đợt 4 (Nâng cao)
              </button>
              <button
                type="button"
                onClick={handleRestartCombat}
                className="px-4 py-2 rounded-xl bg-[#0e172d] border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium cursor-pointer"
              >
                Chơi lại từ Đợt 1
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Suit Shield Depleted Defeat Overlay */}
      {hud.combatEnabled && hud.combatStatus === 'defeat' && (
        <div className="fixed inset-0 top-16 z-30 flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto max-w-md w-full rounded-2xl bg-[#160912]/96 border border-rose-500/60 p-6 text-center shadow-2xl space-y-4">
            <div className="text-xs font-semibold text-rose-300">Cảnh báo An toàn EVA</div>
            <h2 className="font-display text-xl font-bold text-white">
              Giáp Năng lượng đã cạn!
            </h2>
            <p className="text-xs text-slate-300">
              Bạn đã hạ gục {hud.kills} quái vật và đạt {hud.score} điểm trước khi bộ đồ tự kích hoạt hồi quy về trạm đổ bộ.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleRestartCombat}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold cursor-pointer"
              >
                Hồi phục Giáp &amp; Chiến đấu lại
              </button>
              <button
                type="button"
                onClick={handleToggleCombatMode}
                className="px-4 py-2 rounded-xl bg-[#0e172d] border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                Chuyển sang Thám hiểm Hòa bình
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collected Sample Scientific Discovery Toast */}
      {discoveredSample && (
        <div className="fixed bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 w-[min(460px,92vw)] rounded-2xl bg-[#091226]/96 border border-emerald-500/60 p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>Đã thu thập mẫu · {discoveredSample.typeVi}</span>
              </div>
              <h3 className="text-sm font-bold text-white">{discoveredSample.nameVi}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{discoveredSample.factVi}</p>
            </div>
            <button
              type="button"
              onClick={() => setDiscoveredSample(null)}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800/80 cursor-pointer shrink-0"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Left Virtual Movement Pad (Touch & Mouse accessible) */}
      <div className="fixed bottom-24 left-4 sm:left-8 z-20 grid grid-cols-3 gap-1.5 w-32 sm:w-36">
        <div />
        <button
          type="button"
          aria-label="Tiến lên"
          onPointerDown={() => (inputRef.current.forward = 1)}
          onPointerUp={() => (inputRef.current.forward = 0)}
          onPointerLeave={() => (inputRef.current.forward = 0)}
          className="h-10 rounded-lg bg-[#091124]/90 border border-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 font-semibold text-xs flex items-center justify-center touch-none cursor-pointer"
        >
          W / ▲
        </button>
        <div />
        <button
          type="button"
          aria-label="Sang trái"
          onPointerDown={() => (inputRef.current.strafe = -1)}
          onPointerUp={() => (inputRef.current.strafe = 0)}
          onPointerLeave={() => (inputRef.current.strafe = 0)}
          className="h-10 rounded-lg bg-[#091124]/90 border border-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 font-semibold text-xs flex items-center justify-center touch-none cursor-pointer"
        >
          A / ◀
        </button>
        <button
          type="button"
          aria-label="Lùi lại"
          onPointerDown={() => (inputRef.current.forward = -1)}
          onPointerUp={() => (inputRef.current.forward = 0)}
          onPointerLeave={() => (inputRef.current.forward = 0)}
          className="h-10 rounded-lg bg-[#091124]/90 border border-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 font-semibold text-xs flex items-center justify-center touch-none cursor-pointer"
        >
          S / ▼
        </button>
        <button
          type="button"
          aria-label="Sang phải"
          onPointerDown={() => (inputRef.current.strafe = 1)}
          onPointerUp={() => (inputRef.current.strafe = 0)}
          onPointerLeave={() => (inputRef.current.strafe = 0)}
          className="h-10 rounded-lg bg-[#091124]/90 border border-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 font-semibold text-xs flex items-center justify-center touch-none cursor-pointer"
        >
          D / ▶
        </button>
      </div>

      {/* Right Plasma Fire & EVA Jetpack Thruster Buttons */}
      <div className="fixed bottom-24 right-4 sm:right-8 z-20 flex flex-col items-end gap-2">
        <div className="hidden sm:block text-[11px] text-slate-300 bg-[#080e1d]/90 border border-slate-800 rounded-lg px-2.5 py-1">
          Bấm / J để bắn Plasma · Kéo để xoay · Giữ Space bay Jetpack
        </div>
        <div className="flex items-center gap-2">
          {hud.combatEnabled && (
            <button
              type="button"
              onPointerDown={() => {
                inputRef.current.firePressed = true;
                inputRef.current.fireHeld = true;
              }}
              onPointerUp={() => (inputRef.current.fireHeld = false)}
              onPointerLeave={() => (inputRef.current.fireHeld = false)}
              className="inline-flex items-center gap-1.5 px-4 h-12 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-semibold text-xs shadow-lg active:bg-rose-300 touch-none cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>BẮN PLASMA</span>
            </button>
          )}
          <button
            type="button"
            onPointerDown={() => (inputRef.current.jumpJet = true)}
            onPointerUp={() => (inputRef.current.jumpJet = false)}
            onPointerLeave={() => (inputRef.current.jumpJet = false)}
            className="inline-flex items-center gap-1.5 px-4 h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs shadow-lg active:bg-cyan-300 touch-none cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Nhảy / Jetpack</span>
          </button>
        </div>
      </div>

      {/* Bottom Planet Switcher & Suit Utility Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(1040px,95vw)] rounded-2xl bg-[#080f20]/94 border border-slate-700/80 px-3 py-2 shadow-2xl flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CELESTIAL_BODIES.map((b) => {
            const active = b.id === body.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onChangeBody(b.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-[#0e172d] text-slate-200 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: b.accentColor }} />
                <span>{b.nameVi}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleCombatMode}
            title="Bật hoặc tắt chế độ chiến đấu diệt quái vật"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
              hud.combatEnabled
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                : 'bg-[#0e172d] border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{hud.combatEnabled ? 'Chiến đấu: BẬT' : 'Hòa bình'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const canvas = mountRef.current?.querySelector('canvas');
              if (canvas && document.pointerLockElement !== canvas) {
                try {
                  canvas.requestPointerLock?.();
                } catch {
                  // Pointer lock may be blocked in strict sandboxed iframes; drag-to-look always works
                }
              } else {
                document.exitPointerLock?.();
              }
            }}
            className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
              isPointerLocked
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#0e172d] border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" />
            <span>{isPointerLocked ? 'Đang khóa (ESC)' : 'Khóa chuột FPS'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAudioOn(cosmicAudio.toggle())}
            aria-label={audioOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer ${
              audioOn
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                : 'bg-[#0e172d] border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            {audioOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              inputRef.current.resetTrigger += 1;
            }}
            title="Về trạm đổ bộ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0e172d] border border-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Trạm đổ bộ</span>
          </button>
        </div>
      </div>

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#04060d] p-6">
          <div className="max-w-md text-center bg-[#0c1324] border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white">Đang khôi phục góc nhìn Phi hành gia</h2>
            <p className="text-sm text-slate-300 mt-2">
              Trình duyệt tạm thời giải phóng ngữ cảnh WebGL. Bạn có thể chuyển sang hành tinh khác ở thanh bên dưới hoặc quay lại Quỹ đạo 3D.
            </p>
          </div>
        </div>
      )}
    </main>
  );
};

function normalizeAngleDeg(rad: number): number {
  let deg = (rad * 180) / Math.PI;
  while (deg > 180) deg -= 360;
  while (deg < -180) deg += 360;
  return Math.round(deg);
}
