import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';
import {
  CELESTIAL_BODIES,
  CelestialBodyData,
  INTERIOR_LAYERS_BY_BODY,
  InteriorLayerSpec,
  SPACE_MISSIONS,
} from '../data/solarSystemData';
import { createPlanetTextures } from '../utils/proceduralTextures';

export type LayoutMode = 'orbit' | 'lineup';

export interface MissionTelemetry {
  missionId: string;
  progress: number;
  legLabelVi: string;
  distAU: number;
  speedKms: number;
}

interface SolarSystemCanvasProps {
  selectedId: string | null;
  layoutMode: LayoutMode;
  timeScale: number;
  isPaused: boolean;
  showOrbits: boolean;
  showLabels: boolean;
  showCutaway?: boolean;
  activeMissionId?: string | null;
  followMission?: boolean;
  cameraResetTrigger: number;
  onSelectBody: (id: string) => void;
  onHoverBody: (id: string | null) => void;
  onMissionTelemetry?: (telemetry: MissionTelemetry) => void;
}

interface ProjectedLabel {
  id: string;
  nameVi: string;
  nameEn: string;
  order: number;
  x: number;
  y: number;
  visible: boolean;
  accentColor: string;
}

interface BodyRig {
  data: CelestialBodyData;
  rootGroup: THREE.Group;
  tiltGroup: THREE.Group;
  surfaceMesh: THREE.Mesh;
  cutawayGroup: THREE.Group;
  cloudMesh?: THREE.Mesh;
  reticleMesh: THREE.Mesh;
  hitProxy: THREE.Mesh;
  moonPivots: { group: THREE.Group; speed: number }[];
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  orbitAngle: number;
  currentScale: number;
  orbitLine?: THREE.LineLoop;
}

// Module-scope scratch math objects to prevent GC churn in rAF loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetCtrlPos = new THREE.Vector3();
const _flareCamFwd = new THREE.Vector3();
const _flareToPlanet = new THREE.Vector3();
const _flareDirToSun = new THREE.Vector3();
const _probePos = new THREE.Vector3();
const _probeNextPos = new THREE.Vector3();
const _legStart = new THREE.Vector3();
const _legEnd = new THREE.Vector3();
const _legMid = new THREE.Vector3();
const _legSide = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function applyRadialRingUVs(geometry: THREE.RingGeometry, innerRadius: number, outerRadius: number) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerRadius) / Math.max(0.0001, outerRadius - innerRadius);
    const angle = (Math.atan2(v3.y, v3.x) + Math.PI) / (Math.PI * 2);
    uv.setXY(i, THREE.MathUtils.clamp(u, 0, 1), angle);
  }
  uv.needsUpdate = true;
}

function createFresnelAtmosphereMaterial(hexColor: string, intensity = 0.72, power = 3.2): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(hexColor) },
      intensity: { value: intensity },
      power: { value: power },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 glowColor;
      uniform float intensity;
      uniform float power;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), power);
        gl_FragColor = vec4(glowColor, fresnel * intensity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

function createSolarFlareCoreTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  // Soft golden-amber radial halo
  const halo = ctx.createRadialGradient(half, half, 0, half, half, half);
  halo.addColorStop(0, 'rgba(255, 255, 255, 1)');
  halo.addColorStop(0.08, 'rgba(255, 248, 224, 0.96)');
  halo.addColorStop(0.22, 'rgba(253, 211, 108, 0.52)');
  halo.addColorStop(0.48, 'rgba(245, 158, 11, 0.14)');
  halo.addColorStop(0.8, 'rgba(56, 189, 248, 0.03)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Subtle 6-point primary + secondary diffraction rays
  ctx.save();
  ctx.translate(half, half);
  ctx.globalCompositeOperation = 'lighter';
  const rayAngles = [0, Math.PI / 3, (Math.PI * 2) / 3, Math.PI / 6, Math.PI / 2, (Math.PI * 5) / 6];
  rayAngles.forEach((angle, idx) => {
    const isPrimary = idx < 3;
    const len = isPrimary ? half * 0.92 : half * 0.62;
    const thickness = isPrimary ? size * 0.016 : size * 0.009;
    ctx.save();
    ctx.rotate(angle);
    const rayGrad = ctx.createLinearGradient(-len, 0, len, 0);
    rayGrad.addColorStop(0, 'rgba(255, 224, 150, 0)');
    rayGrad.addColorStop(0.38, isPrimary ? 'rgba(255, 240, 195, 0.24)' : 'rgba(186, 230, 253, 0.14)');
    rayGrad.addColorStop(0.5, isPrimary ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 248, 225, 0.42)');
    rayGrad.addColorStop(0.62, isPrimary ? 'rgba(255, 240, 195, 0.24)' : 'rgba(186, 230, 253, 0.14)');
    rayGrad.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, len, thickness, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAnamorphicStreakTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.save();
  ctx.translate(half, half);

  // Outer cool cyan-gold horizontal atmospheric streak
  const outerGrad = ctx.createLinearGradient(-half, 0, half, 0);
  outerGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  outerGrad.addColorStop(0.22, 'rgba(96, 165, 250, 0.16)');
  outerGrad.addColorStop(0.42, 'rgba(253, 224, 130, 0.48)');
  outerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
  outerGrad.addColorStop(0.58, 'rgba(253, 224, 130, 0.48)');
  outerGrad.addColorStop(0.78, 'rgba(96, 165, 250, 0.16)');
  outerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');

  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, half * 0.96, size * 0.022, 0, 0, Math.PI * 2);
  ctx.fill();

  // Razor-thin hot optical core line
  ctx.beginPath();
  ctx.ellipse(0, 0, half * 0.72, size * 0.007, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createApertureRingTexture(size = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, half * 0.1, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  grad.addColorStop(0.58, 'rgba(147, 197, 253, 0.08)');
  grad.addColorStop(0.76, 'rgba(255, 244, 214, 0.34)');
  grad.addColorStop(0.86, 'rgba(251, 146, 60, 0.24)');
  grad.addColorStop(0.95, 'rgba(56, 189, 248, 0.12)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHexBokehTexture(size = 192): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const radius = half * 0.78;

  ctx.save();
  ctx.translate(half, half);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(0.72, 'rgba(224, 242, 254, 0.32)');
  grad.addColorStop(0.95, 'rgba(255, 255, 255, 0.55)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCutawayCrossSectionTexture(layers: InteriorLayerSpec[]): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, 0, size, size);

  const sortedOuterToInner = [...layers].sort((a, b) => b.radiusRatio - a.radiusRatio);
  sortedOuterToInner.forEach((layer, idx) => {
    const r = Math.max(8, layer.radiusRatio * half);
    const grad = ctx.createRadialGradient(half, half, r * 0.15, half, half, r);
    grad.addColorStop(0, layer.emissive || layer.color);
    grad.addColorStop(0.75, layer.color);
    grad.addColorStop(1, layer.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = idx === sortedOuterToInner.length - 1 ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.22)';
    ctx.lineWidth = idx === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.arc(half, half, Math.max(2, r - 1), 0, Math.PI * 2);
    ctx.stroke();

    if (r > 36) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 18; k++) {
        const ang = (k / 18) * Math.PI * 2 + idx * 0.35;
        ctx.beginPath();
        ctx.moveTo(half + Math.cos(ang) * (r * 0.65), half + Math.sin(ang) * (r * 0.65));
        ctx.lineTo(half + Math.cos(ang) * (r * 0.94), half + Math.sin(ang) * (r * 0.94));
        ctx.stroke();
      }
      ctx.restore();
    }
  });

  const coreHot = ctx.createRadialGradient(half, half, 0, half, half, half * 0.22);
  coreHot.addColorStop(0, 'rgba(255,255,255,0.95)');
  coreHot.addColorStop(0.55, 'rgba(254,240,138,0.45)');
  coreHot.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = coreHot;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.24, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpacecraftProbe(): {
  group: THREE.Group;
  thrusterMesh: THREE.Mesh;
  disposables: { geos: THREE.BufferGeometry[]; mats: THREE.Material[] };
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.26,
    metalness: 0.88,
  });
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.35,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x0f172a,
    roughness: 0.22,
    metalness: 0.72,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.4,
    metalness: 0.8,
  });
  const thrusterMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const busGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.36, 8);
  const bus = new THREE.Mesh(busGeo, goldMat);
  bus.rotation.x = Math.PI / 2;
  group.add(bus);

  const dishGeo = new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.36);
  const dish = new THREE.Mesh(dishGeo, dishMat);
  dish.position.set(0, 0.18, -0.05);
  dish.rotation.x = -Math.PI * 0.15;
  group.add(dish);

  const wingGeo = new THREE.BoxGeometry(1.38, 0.025, 0.28);
  const wings = new THREE.Mesh(wingGeo, solarMat);
  group.add(wings);

  const boomGeo = new THREE.CylinderGeometry(0.018, 0.024, 0.62, 8);
  const boom = new THREE.Mesh(boomGeo, titaniumMat);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0, 0.38);
  group.add(boom);

  const nozzleGeo = new THREE.CylinderGeometry(0.07, 0.11, 0.14, 12);
  const nozzle = new THREE.Mesh(nozzleGeo, titaniumMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 0, -0.22);
  group.add(nozzle);

  const plumeGeo = new THREE.ConeGeometry(0.11, 0.52, 14);
  plumeGeo.translate(0, -0.26, 0);
  plumeGeo.rotateX(Math.PI / 2);
  const thrusterMesh = new THREE.Mesh(plumeGeo, thrusterMat);
  thrusterMesh.position.set(0, 0, -0.28);
  group.add(thrusterMesh);

  geos.push(busGeo, dishGeo, wingGeo, boomGeo, nozzleGeo, plumeGeo);
  mats.push(goldMat, dishMat, solarMat, titaniumMat, thrusterMat);

  return { group, thrusterMesh, disposables: { geos, mats } };
}

// Compute ordered lineup X positions so planets sit neatly side by side without overlapping
function computeLineupPositions(): Map<string, number> {
  const map = new Map<string, number>();
  let cursor = -34;
  CELESTIAL_BODIES.forEach((b, idx) => {
    const r = b.lineupVisualRadius;
    const ringExtra = b.id === 'saturn' ? r * 1.15 : b.id === 'uranus' ? r * 0.4 : 0;
    if (idx === 0) {
      map.set(b.id, cursor);
      cursor += r + 5.0;
    } else {
      cursor += r + ringExtra;
      map.set(b.id, cursor);
      cursor += r + ringExtra + 2.6;
    }
  });
  return map;
}

const LINEUP_X = computeLineupPositions();

export const SolarSystemCanvas: React.FC<SolarSystemCanvasProps> = ({
  selectedId,
  layoutMode,
  timeScale,
  isPaused,
  showOrbits,
  showLabels,
  showCutaway = false,
  activeMissionId = null,
  followMission = false,
  cameraResetTrigger,
  onSelectBody,
  onHoverBody,
  onMissionTelemetry,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [hoveredIdState, setHoveredIdState] = useState<string | null>(null);

  // Sync mutable props to refs so WebGL mount never tears down
  const propsRef = useRef({
    selectedId,
    layoutMode,
    timeScale,
    isPaused,
    showOrbits,
    showLabels,
    showCutaway,
    activeMissionId,
    followMission,
    onSelectBody,
    onHoverBody,
    onMissionTelemetry,
  });
  propsRef.current = {
    selectedId,
    layoutMode,
    timeScale,
    isPaused,
    showOrbits,
    showLabels,
    showCutaway,
    activeMissionId,
    followMission,
    onSelectBody,
    onHoverBody,
    onMissionTelemetry,
  };

  const flightRef = useRef<{
    active: boolean;
    followId: string | null;
    offset: THREE.Vector3;
  }>({
    active: false,
    followId: null,
    offset: new THREE.Vector3(0, 22, 58),
  });

  // Trigger camera focus whenever selectedId, layoutMode, or cameraResetTrigger changes
  useEffect(() => {
    if (selectedId) {
      const body = CELESTIAL_BODIES.find((b) => b.id === selectedId);
      if (body) {
        const baseR = layoutMode === 'lineup' ? body.lineupVisualRadius : body.orbitVisualRadius;
        const ringPad = body.id === 'saturn' ? 2.1 : 1.0;
        const dist = Math.max(4.8, baseR * 3.8 * ringPad);
        flightRef.current.active = true;
        flightRef.current.followId = selectedId;
        flightRef.current.offset.set(dist * 0.65, dist * 0.42, dist * 0.92);
      }
    } else {
      flightRef.current.active = true;
      flightRef.current.followId = null;
      if (layoutMode === 'lineup') {
        flightRef.current.offset.set(4, 9, 48);
      } else {
        flightRef.current.offset.set(0, 32, 68);
      }
    }
  }, [selectedId, layoutMode, cameraResetTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Detect Software WebGL from GPU renderer string
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(0x03050c);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(0x03050c, 0.0014);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 950);
    camera.position.set(0, 32, 68);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 3. Studio Environment Reflection via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 4. Lighting Rig (Sun PointLight + Warm Key + Cool Hemisphere Fill)
    const sunPointLight = new THREE.PointLight(0xffedd5, 3.8, 220, 0.65);
    sunPointLight.position.set(0, 0, 0);
    scene.add(sunPointLight);

    const keyLight = new THREE.DirectionalLight(0xfff4d6, 1.35);
    keyLight.position.set(18, 36, 24);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 140;
      const d = 55;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x090d1c, 0.55);
    scene.add(hemiLight);

    // 5. Procedural Astrophotography Milky Way Sky Dome (Infinite-resolution 3D FBM Shader)
    const skyDomeGeo = new THREE.SphereGeometry(420, 48, 32);
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;

        float hash31(vec3 p) {
          p = fract(p * 0.1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
                mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
                mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        float fbm(vec3 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 5; i++) {
            v += a * noise3(p);
            p = p * 2.07 + vec3(13.1, 7.7, 19.3);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);

          // Tilt galactic plane diagonally across the background sky
          float tilt = 0.58;
          float ct = cos(tilt);
          float st = sin(tilt);
          vec3 gd = vec3(
            d.x * ct - d.y * st,
            d.x * st + d.y * ct,
            d.z
          );

          // Rotate azimuth slightly so galactic core frames behind the Solar System
          float az = -0.45;
          float ca = cos(az);
          float sa = sin(az);
          gd = vec3(gd.x * ca - gd.z * sa, gd.y, gd.x * sa + gd.z * ca);

          float lat = gd.y;
          float bandProfile = exp(-lat * lat * 11.5);
          float wideHalo = exp(-lat * lat * 2.8);

          // Galactic center bulge concentration toward -Z / +X quadrant
          float coreDir = clamp(dot(normalize(vec3(gd.x, gd.y * 0.6, gd.z)), normalize(vec3(0.18, 0.0, -0.98))), 0.0, 1.0);
          float coreBulge = pow(coreDir, 3.0) * exp(-lat * lat * 7.0);

          // Organic star-cloud structure & dark cosmic dust rifts
          float cloudFbm = fbm(gd * 4.2);
          float detailFbm = fbm(gd * 11.5 + vec3(2.4));
          float dustRiftRaw = fbm(gd * 6.4 + vec3(9.1, -3.2, 4.7));
          float centralRift = exp(-pow(lat + (cloudFbm - 0.5) * 0.14, 2.0) * 140.0);
          float dustOcclusion = smoothstep(0.42, 0.72, dustRiftRaw) * (0.45 + 0.55 * centralRift);

          // Deep nocturnal sky palette (matching Paranal Observatory astrophotography)
          vec3 skyBase = vec3(0.012, 0.018, 0.042);
          vec3 outerMist = vec3(0.055, 0.075, 0.135);
          vec3 starCloudCool = vec3(0.22, 0.25, 0.34);
          vec3 galacticCoreWarm = vec3(0.56, 0.45, 0.34);
          vec3 dustTint = vec3(0.014, 0.016, 0.028);

          vec3 col = skyBase;
          col += outerMist * wideHalo * (0.35 + 0.65 * cloudFbm);

          float bandIntensity = bandProfile * (0.38 + 0.85 * cloudFbm) * (0.75 + 0.45 * detailFbm);
          vec3 bandColor = mix(starCloudCool, galacticCoreWarm, clamp(coreBulge * 1.45 + 0.25, 0.0, 1.0));
          col += bandColor * bandIntensity * 0.48;
          col += galacticCoreWarm * coreBulge * 0.34;

          // Apply dark galactic dust lanes slicing through the bright center
          col = mix(col, dustTint, clamp(dustOcclusion * bandProfile * 0.88, 0.0, 0.85));

          // Subtle unresolved micro-starlight shimmer
          float micro = pow(noise3(gd * 68.0 + uTime * 0.01), 7.0) * bandProfile;
          col += vec3(0.85, 0.82, 0.76) * micro * 0.35;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);

    // 5a. Soft Pinpoint Star Sprite & Glow Particle Sprite Textures (procedural CanvasTextures)
    const starSpriteCanvas = document.createElement('canvas');
    starSpriteCanvas.width = 32;
    starSpriteCanvas.height = 32;
    const stCtx = starSpriteCanvas.getContext('2d')!;
    const stGrad = stCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
    stGrad.addColorStop(0, 'rgba(255,255,255,1)');
    stGrad.addColorStop(0.22, 'rgba(255,255,255,0.88)');
    stGrad.addColorStop(0.55, 'rgba(220,235,255,0.2)');
    stGrad.addColorStop(1, 'rgba(0,0,0,0)');
    stCtx.fillStyle = stGrad;
    stCtx.fillRect(0, 0, 32, 32);
    const starSpriteTex = new THREE.CanvasTexture(starSpriteCanvas);
    starSpriteTex.colorSpace = THREE.SRGBColorSpace;

    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 64;
    spriteCanvas.height = 64;
    const sCtx = spriteCanvas.getContext('2d')!;
    const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
    sGrad.addColorStop(0, 'rgba(255,255,255,1)');
    sGrad.addColorStop(0.28, 'rgba(224,242,254,0.85)');
    sGrad.addColorStop(0.65, 'rgba(56,189,248,0.22)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 64, 64);
    const particleSpriteTex = new THREE.CanvasTexture(spriteCanvas);
    particleSpriteTex.colorSpace = THREE.SRGBColorSpace;

    // 5b. Two-Tier Galactic Pinpoint Starfield (concentrated along tilted Milky Way band)
    const galacticTiltEuler = new THREE.Euler(0, 0.45, -0.58);
    const galacticQuat = new THREE.Quaternion().setFromEuler(galacticTiltEuler);
    const tmpStarVec = new THREE.Vector3();

    const starPalette = [
      new THREE.Color('#e2ecff'), // blue-white
      new THREE.Color('#ffffff'), // crisp ivory white
      new THREE.Color('#f7e8cb'), // warm galactic core gold
      new THREE.Color('#efd3b0'), // K-type amber
      new THREE.Color('#cde7ff'), // cool silver-cyan
    ];

    const starCount = 4400;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 175 + Math.random() * 195;
      const inBand = i < starCount * 0.7;
      const theta = Math.random() * Math.PI * 2;
      // Gaussian-like concentration near galactic equator when inBand
      const lat = inBand
        ? ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 0.65
        : Math.asin(2 * Math.random() - 1);

      tmpStarVec.set(
        r * Math.cos(lat) * Math.cos(theta),
        r * Math.sin(lat),
        r * Math.cos(lat) * Math.sin(theta),
      );
      tmpStarVec.applyQuaternion(galacticQuat);

      starPositions[i * 3] = tmpStarVec.x;
      starPositions[i * 3 + 1] = tmpStarVec.y;
      starPositions[i * 3 + 2] = tmpStarVec.z;

      const col = starPalette[i % starPalette.length];
      const brightness = inBand ? 0.4 + Math.random() * 0.6 : 0.35 + Math.random() * 0.55;
      starColors[i * 3] = col.r * brightness;
      starColors[i * 3 + 1] = col.g * brightness;
      starColors[i * 3 + 2] = col.b * brightness;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.95,
      map: starSpriteTex,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // Hero bright pinpoint stars (320 crisp luminous stars across the night sky)
    const heroStarCount = 320;
    const heroPositions = new Float32Array(heroStarCount * 3);
    const heroColors = new Float32Array(heroStarCount * 3);
    for (let i = 0; i < heroStarCount; i++) {
      const r = 165 + Math.random() * 175;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      heroPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      heroPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      heroPositions[i * 3 + 2] = r * Math.cos(phi);
      const col = starPalette[i % starPalette.length];
      const b = 0.78 + Math.random() * 0.22;
      heroColors[i * 3] = col.r * b;
      heroColors[i * 3 + 1] = col.g * b;
      heroColors[i * 3 + 2] = col.b * b;
    }
    const heroStarGeo = new THREE.BufferGeometry();
    heroStarGeo.setAttribute('position', new THREE.BufferAttribute(heroPositions, 3));
    heroStarGeo.setAttribute('color', new THREE.BufferAttribute(heroColors, 3));
    const heroStarMat = new THREE.PointsMaterial({
      size: 1.85,
      map: starSpriteTex,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const heroStarPoints = new THREE.Points(heroStarGeo, heroStarMat);
    scene.add(heroStarPoints);

    // 5c. Shooting Stars / Meteors Particle System (16 concurrent pooled slots)
    const METEOR_COUNT = 16;
    const meteorHeadPositions = new Float32Array(METEOR_COUNT * 3);
    const meteorHeadColors = new Float32Array(METEOR_COUNT * 3);
    const meteorTailPositions = new Float32Array(METEOR_COUNT * 2 * 3);
    const meteorTailColors = new Float32Array(METEOR_COUNT * 2 * 3);

    interface MeteorSlot {
      active: boolean;
      age: number;
      duration: number;
      cooldown: number;
      px: number;
      py: number;
      pz: number;
      vx: number;
      vy: number;
      vz: number;
      tailLen: number;
      cr: number;
      cg: number;
      cb: number;
    }

    const meteorPalette = [
      [0.85, 0.96, 1.0], // ice cyan-white
      [1.0, 0.98, 0.9], // warm white
      [0.99, 0.85, 0.55], // sodium gold meteor
      [0.68, 0.88, 1.0], // blue-white
    ];

    const meteorSlots: MeteorSlot[] = [];
    for (let i = 0; i < METEOR_COUNT; i++) {
      meteorSlots.push({
        active: false,
        age: 0,
        duration: 1,
        cooldown: 0.35 + i * 0.42 + Math.random() * 0.9,
        px: 9999,
        py: 9999,
        pz: 9999,
        vx: 0,
        vy: 0,
        vz: 0,
        tailLen: 6,
        cr: 1,
        cg: 1,
        cb: 1,
      });
      meteorHeadPositions[i * 3] = 9999;
      meteorHeadPositions[i * 3 + 1] = 9999;
      meteorHeadPositions[i * 3 + 2] = 9999;
    }

    const spawnMeteor = (slot: MeteorSlot) => {
      // Spawn on background celestial sphere (r = 92..145) with tangential streak velocity
      const r = 92 + Math.random() * 52;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const nx = Math.sin(phi) * Math.cos(theta);
      const ny = Math.sin(phi) * Math.sin(theta);
      const nz = Math.cos(phi);

      slot.px = nx * r;
      slot.py = ny * r;
      slot.pz = nz * r;

      // Random direction perpendicular-ish to radial vector for crisp across-sky streaks
      let tx = Math.random() - 0.5;
      let ty = (Math.random() - 0.5) * 0.7;
      let tz = Math.random() - 0.5;
      // Remove radial component (Gram-Schmidt) so streak glides tangentially across sky
      const dot = tx * nx + ty * ny + tz * nz;
      tx -= dot * nx;
      ty -= dot * ny;
      tz -= dot * nz;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      const speed = 42 + Math.random() * 38;
      slot.vx = (tx / tLen) * speed;
      slot.vy = (ty / tLen) * speed;
      slot.vz = (tz / tLen) * speed;

      slot.age = 0;
      slot.duration = 0.65 + Math.random() * 0.75;
      slot.tailLen = 0.14 + Math.random() * 0.12; // trail time span in seconds
      const col = meteorPalette[Math.floor(Math.random() * meteorPalette.length)];
      slot.cr = col[0];
      slot.cg = col[1];
      slot.cb = col[2];
      slot.active = true;
    };

    const meteorHeadGeo = new THREE.BufferGeometry();
    const meteorHeadPosAttr = new THREE.BufferAttribute(meteorHeadPositions, 3);
    meteorHeadPosAttr.setUsage(THREE.DynamicDrawUsage);
    const meteorHeadColAttr = new THREE.BufferAttribute(meteorHeadColors, 3);
    meteorHeadColAttr.setUsage(THREE.DynamicDrawUsage);
    meteorHeadGeo.setAttribute('position', meteorHeadPosAttr);
    meteorHeadGeo.setAttribute('color', meteorHeadColAttr);

    const meteorHeadMat = new THREE.PointsMaterial({
      size: 2.2,
      map: particleSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false,
    });
    const meteorHeads = new THREE.Points(meteorHeadGeo, meteorHeadMat);
    meteorHeads.frustumCulled = false;
    scene.add(meteorHeads);

    const meteorTailGeo = new THREE.BufferGeometry();
    const meteorTailPosAttr = new THREE.BufferAttribute(meteorTailPositions, 3);
    meteorTailPosAttr.setUsage(THREE.DynamicDrawUsage);
    const meteorTailColAttr = new THREE.BufferAttribute(meteorTailColors, 3);
    meteorTailColAttr.setUsage(THREE.DynamicDrawUsage);
    meteorTailGeo.setAttribute('position', meteorTailPosAttr);
    meteorTailGeo.setAttribute('color', meteorTailColAttr);

    const meteorTailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const meteorTails = new THREE.LineSegments(meteorTailGeo, meteorTailMat);
    meteorTails.frustumCulled = false;
    scene.add(meteorTails);

    // 5d. Cosmic Dust & Solar Wind Particles (220 gentle drifting motes)
    const DUST_COUNT = 220;
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustColors = new Float32Array(DUST_COUNT * 3);
    const dustMeta = new Float32Array(DUST_COUNT * 3); // radius, angle, speed
    for (let i = 0; i < DUST_COUNT; i++) {
      const rad = 7 + Math.random() * 68;
      const ang = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 11;
      dustMeta[i * 3] = rad;
      dustMeta[i * 3 + 1] = ang;
      dustMeta[i * 3 + 2] = 1.6 + Math.random() * 2.8; // outward solar wind speed
      dustPositions[i * 3] = Math.cos(ang) * rad;
      dustPositions[i * 3 + 1] = y;
      dustPositions[i * 3 + 2] = Math.sin(ang) * rad;
      const warm = i % 3 === 0;
      dustColors[i * 3] = warm ? 0.98 : 0.55;
      dustColors[i * 3 + 1] = warm ? 0.84 : 0.85;
      dustColors[i * 3 + 2] = warm ? 0.55 : 0.98;
    }
    const dustGeo = new THREE.BufferGeometry();
    const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
    dustPosAttr.setUsage(THREE.DynamicDrawUsage);
    dustGeo.setAttribute('position', dustPosAttr);
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.65,
      map: particleSpriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const solarDustPoints = new THREE.Points(dustGeo, dustMat);
    solarDustPoints.frustumCulled = false;
    scene.add(solarDustPoints);

    // 6. InstancedMesh Asteroid Belt (between Mars r=23.2 and Jupiter r=32.5)
    const asteroidCount = 420;
    const asteroidGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const asteroidMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.18,
    });
    const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, asteroidCount);
    const dummy = new THREE.Object3D();
    const aColor = new THREE.Color();
    for (let i = 0; i < asteroidCount; i++) {
      const angle = (i / asteroidCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const radius = 26.2 + Math.random() * 3.8;
      const y = (Math.random() - 0.5) * 1.4;
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const s = 0.45 + Math.random() * 1.25;
      dummy.scale.set(s, s * (0.7 + Math.random() * 0.5), s);
      dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, dummy.matrix);

      const shade = 0.45 + Math.random() * 0.35;
      aColor.setRGB(shade, shade * 0.94, shade * 0.86);
      asteroidBelt.setColorAt(i, aColor);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    if (asteroidBelt.instanceColor) asteroidBelt.instanceColor.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    // 7. Build Composite 3-12 Part Procedural Models for Sun & 8 Planets
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sharedSphereGeo = new THREE.SphereGeometry(1, 64, 48);
    const sharedCutShellGeo = new THREE.SphereGeometry(1, 48, 36, Math.PI, Math.PI * 1.5, 0, Math.PI);
    const sharedCutCapGeo = new THREE.CircleGeometry(0.997, 48, -Math.PI / 2, Math.PI);
    const sharedCutCoreGeo = new THREE.SphereGeometry(1, 28, 20);
    const sharedAtmoGeo = new THREE.SphereGeometry(1.055, 48, 32);
    const sharedCloudGeo = new THREE.SphereGeometry(1.022, 48, 32);
    const sharedMoonGeo = new THREE.SphereGeometry(1, 20, 16);
    const sharedReticleGeo = new THREE.RingGeometry(1.38, 1.46, 64);
    const sharedHitGeo = new THREE.SphereGeometry(1.55, 16, 12);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    const disposableTextures: THREE.Texture[] = [starSpriteTex, particleSpriteTex];
    const disposableGeometries: THREE.BufferGeometry[] = [
      skyDomeGeo,
      starGeo,
      heroStarGeo,
      meteorHeadGeo,
      meteorTailGeo,
      dustGeo,
      asteroidGeo,
      sharedSphereGeo,
      sharedCutShellGeo,
      sharedCutCapGeo,
      sharedCutCoreGeo,
      sharedAtmoGeo,
      sharedCloudGeo,
      sharedMoonGeo,
      sharedReticleGeo,
      sharedHitGeo,
    ];
    const disposableMaterials: THREE.Material[] = [
      skyDomeMat,
      starMat,
      heroStarMat,
      meteorHeadMat,
      meteorTailMat,
      dustMat,
      asteroidMat,
      sharedHitMat,
    ];

    const bodyRigs: BodyRig[] = [];
    const hitTargets: THREE.Object3D[] = [];

    CELESTIAL_BODIES.forEach((data) => {
      const rootGroup = new THREE.Group();
      const tiltGroup = new THREE.Group();
      tiltGroup.rotation.z = THREE.MathUtils.degToRad(data.axialTiltDeg);
      rootGroup.add(tiltGroup);

      const texSet = createPlanetTextures(data.id, maxAniso);
      disposableTextures.push(texSet.map);
      if (texSet.bumpMap) disposableTextures.push(texSet.bumpMap);
      if (texSet.roughnessMap) disposableTextures.push(texSet.roughnessMap);
      if (texSet.cloudMap) disposableTextures.push(texSet.cloudMap);
      if (texSet.ringMap) disposableTextures.push(texSet.ringMap);

      let surfaceMat: THREE.MeshStandardMaterial;
      if (data.id === 'sun') {
        surfaceMat = new THREE.MeshStandardMaterial({
          map: texSet.map,
          emissive: new THREE.Color('#f59e0b'),
          emissiveMap: texSet.map,
          emissiveIntensity: 1.65,
          roughness: 0.9,
          metalness: 0.0,
        });
      } else {
        surfaceMat = new THREE.MeshStandardMaterial({
          map: texSet.map,
          bumpMap: texSet.bumpMap,
          bumpScale: 0.035,
          roughnessMap: texSet.roughnessMap,
          roughness: data.type === 'terrestrial' ? 0.78 : 0.52,
          metalness: data.id === 'mercury' ? 0.14 : 0.04,
        });
      }
      disposableMaterials.push(surfaceMat);

      const surfaceMesh = new THREE.Mesh(sharedSphereGeo, surfaceMat);
      if (!isSoftwareGl && data.id !== 'sun') {
        surfaceMesh.castShadow = true;
        surfaceMesh.receiveShadow = true;
      }
      tiltGroup.add(surfaceMesh);

      // Part 1b: 3D Planetary Interior Cross-Section Cutaway Group (90° wedge + concentric endcaps + 3D inner core)
      const cutawayGroup = new THREE.Group();
      cutawayGroup.visible = false;
      const cutShellMesh = new THREE.Mesh(sharedCutShellGeo, surfaceMat);
      cutawayGroup.add(cutShellMesh);

      const interiorLayers = INTERIOR_LAYERS_BY_BODY[data.id] || INTERIOR_LAYERS_BY_BODY.earth;
      const cutCapTex = createCutawayCrossSectionTexture(interiorLayers);
      cutCapTex.anisotropy = maxAniso;
      disposableTextures.push(cutCapTex);

      const cutCapMat = new THREE.MeshStandardMaterial({
        map: cutCapTex,
        emissive: new THREE.Color('#ffffff'),
        emissiveMap: cutCapTex,
        emissiveIntensity: data.id === 'sun' ? 0.9 : 0.35,
        roughness: 0.55,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });
      disposableMaterials.push(cutCapMat);

      const cutCapA = new THREE.Mesh(sharedCutCapGeo, cutCapMat);
      const cutCapB = new THREE.Mesh(sharedCutCapGeo, cutCapMat);
      cutCapB.rotation.y = -Math.PI / 2;
      cutawayGroup.add(cutCapA, cutCapB);

      const innerCoreSpec = interiorLayers[0];
      const coreScale = THREE.MathUtils.clamp(innerCoreSpec.radiusRatio, 0.22, 0.44);
      const cutCoreMat = new THREE.MeshStandardMaterial({
        color: innerCoreSpec.color,
        emissive: new THREE.Color(innerCoreSpec.emissive || innerCoreSpec.color),
        emissiveIntensity: 1.35,
        roughness: 0.3,
        metalness: 0.2,
      });
      disposableMaterials.push(cutCoreMat);
      const cutCoreMesh = new THREE.Mesh(sharedCutCoreGeo, cutCoreMat);
      cutCoreMesh.scale.setScalar(coreScale);
      cutawayGroup.add(cutCoreMesh);
      tiltGroup.add(cutawayGroup);

      // Part 2: Atmospheric limb / Solar Corona shell
      const atmoColorMap: Record<string, string> = {
        sun: '#fbbf24',
        mercury: '#cbd5e1',
        venus: '#fde68a',
        earth: '#38bdf8',
        mars: '#fb923c',
        jupiter: '#fed7aa',
        saturn: '#fef08a',
        uranus: '#67e8f9',
        neptune: '#60a5fa',
      };
      const atmoMat = createFresnelAtmosphereMaterial(
        atmoColorMap[data.id] || data.accentColor,
        data.id === 'sun' ? 0.95 : data.id === 'mercury' ? 0.2 : 0.65,
        data.id === 'sun' ? 2.2 : 3.4,
      );
      disposableMaterials.push(atmoMat);
      const atmoMesh = new THREE.Mesh(sharedAtmoGeo, atmoMat);
      if (data.id === 'sun') {
        atmoMesh.scale.setScalar(1.16);
      }
      tiltGroup.add(atmoMesh);

      // Sun gets extra composite corona torus loops & outer flare shell
      let cloudMesh: THREE.Mesh | undefined;
      if (data.id === 'sun') {
        const outerCoronaMat = createFresnelAtmosphereMaterial('#ea580c', 0.45, 1.7);
        const flareTorusGeo = new THREE.TorusGeometry(1.14, 0.015, 12, 64);
        const flareTorusMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        disposableMaterials.push(outerCoronaMat, flareTorusMat);
        disposableGeometries.push(flareTorusGeo);

        const outerCorona = new THREE.Mesh(sharedAtmoGeo, outerCoronaMat);
        outerCorona.scale.setScalar(1.32);
        tiltGroup.add(outerCorona);

        const loop1 = new THREE.Mesh(flareTorusGeo, flareTorusMat);
        loop1.rotation.x = Math.PI * 0.38;
        tiltGroup.add(loop1);

        const loop2 = new THREE.Mesh(flareTorusGeo, flareTorusMat);
        loop2.rotation.y = Math.PI * 0.45;
        loop2.rotation.x = -Math.PI * 0.25;
        tiltGroup.add(loop2);
        cloudMesh = outerCorona;
      }

      // Part 3: Cloud / storm layer for planets with cloudMap
      if (texSet.cloudMap) {
        const cloudMat = new THREE.MeshStandardMaterial({
          map: texSet.cloudMap,
          transparent: true,
          opacity: data.id === 'venus' ? 0.85 : 0.72,
          roughness: 0.95,
          depthWrite: false,
        });
        disposableMaterials.push(cloudMat);
        cloudMesh = new THREE.Mesh(sharedCloudGeo, cloudMat);
        tiltGroup.add(cloudMesh);
      }

      // Part 4: Planetary Rings (Saturn, Uranus, subtle Jupiter dust ring)
      if (data.id === 'saturn' && texSet.ringMap) {
        const innerR = 1.28;
        const outerR = 2.38;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 96, 2);
        applyRadialRingUVs(ringGeo, innerR, outerR);
        const ringMat = new THREE.MeshStandardMaterial({
          map: texSet.ringMap,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.65,
          metalness: 0.08,
          depthWrite: false,
        });
        disposableGeometries.push(ringGeo);
        disposableMaterials.push(ringMat);
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        tiltGroup.add(ringMesh);
      } else if (data.id === 'uranus' && texSet.ringMap) {
        const innerR = 1.32;
        const outerR = 1.82;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 72, 1);
        applyRadialRingUVs(ringGeo, innerR, outerR);
        const ringMat = new THREE.MeshStandardMaterial({
          map: texSet.ringMap,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.7,
          depthWrite: false,
        });
        disposableGeometries.push(ringGeo);
        disposableMaterials.push(ringMat);
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        tiltGroup.add(ringMesh);
      } else if (data.id === 'jupiter') {
        const jRingGeo = new THREE.RingGeometry(1.24, 1.42, 64);
        const jRingMat = new THREE.MeshBasicMaterial({
          color: 0xd6b594,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        disposableGeometries.push(jRingGeo);
        disposableMaterials.push(jRingMat);
        const jRing = new THREE.Mesh(jRingGeo, jRingMat);
        jRing.rotation.x = -Math.PI / 2;
        tiltGroup.add(jRing);
      }

      // Part 5: Moons (with individual orbit pivots)
      const moonPivots: { group: THREE.Group; speed: number }[] = [];
      data.moons.forEach((m) => {
        const mPivot = new THREE.Group();
        mPivot.rotation.z = m.inclination;
        mPivot.rotation.y = Math.random() * Math.PI * 2;
        const mMat = new THREE.MeshStandardMaterial({
          color: m.color,
          roughness: 0.85,
          metalness: 0.05,
        });
        disposableMaterials.push(mMat);
        const mMesh = new THREE.Mesh(sharedMoonGeo, mMat);
        // Moon distance relative to normalized planet radius = 1
        const normDist = m.distance / data.orbitVisualRadius;
        const normRad = m.radius / data.orbitVisualRadius;
        mMesh.position.set(normDist, 0, 0);
        mMesh.scale.setScalar(normRad);
        mPivot.add(mMesh);
        rootGroup.add(mPivot);
        moonPivots.push({ group: mPivot, speed: m.speed });
      });

      // Part 6: Interactive hover/selection orbital reticle
      const reticleMat = new THREE.MeshBasicMaterial({
        color: data.accentColor,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      disposableMaterials.push(reticleMat);
      const reticleMesh = new THREE.Mesh(sharedReticleGeo, reticleMat);
      reticleMesh.rotation.x = -Math.PI / 2;
      rootGroup.add(reticleMesh);

      // Part 7: Invisible slightly oversized hit-proxy sphere for reliable raycasting (even on mobile touch)
      const hitProxy = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitProxy.layers.set(1);
      hitProxy.userData.bodyId = data.id;
      rootGroup.add(hitProxy);
      hitTargets.push(hitProxy);

      // Initial orbital position
      const startPos = new THREE.Vector3(
        Math.cos(data.initialAngle) * data.orbitSceneRadius,
        0,
        Math.sin(data.initialAngle) * data.orbitSceneRadius,
      );
      rootGroup.position.copy(startPos);
      rootGroup.scale.setScalar(data.orbitVisualRadius);
      scene.add(rootGroup);

      // Orbit path ring
      let orbitLine: THREE.LineLoop | undefined;
      if (data.orbitSceneRadius > 0) {
        const segs = 128;
        const pts: THREE.Vector3[] = [];
        const inc = THREE.MathUtils.degToRad(data.orbitInclinationDeg);
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const x = Math.cos(a) * data.orbitSceneRadius;
          const z = Math.sin(a) * data.orbitSceneRadius;
          const y = Math.sin(a) * data.orbitSceneRadius * Math.sin(inc) * 0.35;
          pts.push(new THREE.Vector3(x, y, z));
        }
        const orbitGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const orbitMat = new THREE.LineBasicMaterial({
          color: data.accentColor,
          transparent: true,
          opacity: 0.24,
        });
        disposableGeometries.push(orbitGeo);
        disposableMaterials.push(orbitMat);
        orbitLine = new THREE.LineLoop(orbitGeo, orbitMat);
        scene.add(orbitLine);
      }

      bodyRigs.push({
        data,
        rootGroup,
        tiltGroup,
        surfaceMesh,
        cutawayGroup,
        cloudMesh,
        reticleMesh,
        hitProxy,
        moonPivots,
        currentPos: startPos.clone(),
        targetPos: startPos.clone(),
        orbitAngle: data.initialAngle,
        currentScale: data.orbitVisualRadius,
        orbitLine,
      });
    });

    // 7b. Dynamic Solar Optical Lensflare (hardware occlusion + transit scatter reactivity)
    const flareCoreTex = createSolarFlareCoreTexture(512);
    const flareStreakTex = createAnamorphicStreakTexture(512);
    const flareRingTex = createApertureRingTexture(256);
    const flareHexTex = createHexBokehTexture(192);

    const sunLensflare = new Lensflare();
    const flareElements = {
      core: new LensflareElement(flareCoreTex, 360, 0, new THREE.Color(0xfff4d6)),
      streak: new LensflareElement(flareStreakTex, 440, 0, new THREE.Color(0xfef3c7)),
      innerHalo: new LensflareElement(flareRingTex, 118, 0.16, new THREE.Color(0xfdba74)),
      cyanHex: new LensflareElement(flareHexTex, 82, 0.38, new THREE.Color(0x7dd3fc)),
      indigoRing: new LensflareElement(flareRingTex, 136, 0.64, new THREE.Color(0x93c5fd)),
      amberGhost: new LensflareElement(flareHexTex, 58, 0.88, new THREE.Color(0xfbbf24)),
    };
    sunLensflare.addElement(flareElements.core);
    sunLensflare.addElement(flareElements.streak);
    sunLensflare.addElement(flareElements.innerHalo);
    sunLensflare.addElement(flareElements.cyanHex);
    sunLensflare.addElement(flareElements.indigoRing);
    sunLensflare.addElement(flareElements.amberGhost);
    sunLensflare.position.set(0, 0, 3.9);
    scene.add(sunLensflare);

    // 7c. 3D Space Mission Trajectory & Spacecraft Probe
    const { group: spacecraftGroup, thrusterMesh, disposables: probeDisp } = createSpacecraftProbe();
    spacecraftGroup.visible = false;
    scene.add(spacecraftGroup);
    disposableGeometries.push(...probeDisp.geos);
    disposableMaterials.push(...probeDisp.mats);

    const MISSION_SAMPLE_COUNT = 72;
    const missionLineCoords = new Float32Array(MISSION_SAMPLE_COUNT * 3);
    const missionLineGeo = new THREE.BufferGeometry();
    const missionLinePosAttr = new THREE.BufferAttribute(missionLineCoords, 3);
    missionLinePosAttr.setUsage(THREE.DynamicDrawUsage);
    missionLineGeo.setAttribute('position', missionLinePosAttr);
    const missionLineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const missionTrajectoryLine = new THREE.Line(missionLineGeo, missionLineMat);
    missionTrajectoryLine.frustumCulled = false;
    missionTrajectoryLine.visible = false;
    scene.add(missionTrajectoryLine);
    disposableGeometries.push(missionLineGeo);
    disposableMaterials.push(missionLineMat);

    // Pre-allocated spline waypoint pool (max 8 waypoints)
    const waypointVecPool: THREE.Vector3[] = Array.from({ length: 16 }, () => new THREE.Vector3());
    let prevMissionId: string | null = null;
    let missionProgress = 0;
    let missionTelemetryAcc = 0;

    // 8. OrbitControls with exponential damping
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.6;
    controls.maxDistance = 170;
    controls.maxPolarAngle = Math.PI * 0.88;
    controls.minPolarAngle = Math.PI * 0.08;
    controls.target.set(0, 0, 0);

    controls.addEventListener('start', () => {
      // Immediately yield camera control to user when dragging/zooming
      flightRef.current.active = false;
    });

    // 9. Raycasting (Hover zoom + Click/Touch selection)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let localHoveredId: string | null = null;
    let lastRaycastTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickBody = (): string | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.bodyId as string) || null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastRaycastTime < 45) return;
      lastRaycastTime = now;
      updateNdc(e.clientX, e.clientY);
      const hitId = pickBody();
      if (hitId !== localHoveredId) {
        localHoveredId = hitId;
        setHoveredIdState(hitId);
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        propsRef.current.onHoverBody(hitId);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 8) return; // Dragged camera, not a click
      updateNdc(e.clientX, e.clientY);
      const hitId = pickBody();
      if (hitId) {
        propsRef.current.onSelectBody(hitId);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 10. Resize Handler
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

    // 11. Animation Loop (with software WebGL afterDraw pacing)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let labelTickAccumulator = 0;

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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const {
        selectedId: curSelected,
        layoutMode: curMode,
        timeScale: curSpeed,
        isPaused: paused,
        showOrbits: orbitsVisible,
        showLabels: labelsVisible,
      } = propsRef.current;

      const simDt = paused ? 0 : dt * curSpeed;
      const dampLambda = 1 - Math.exp(-7.5 * dt);

      // Gentle cosmic starfield & Milky Way dome drift
      skyDomeMat.uniforms.uTime.value += dt;
      skyDome.rotation.y += dt * 0.0018;
      starPoints.rotation.y += dt * 0.0022;
      heroStarPoints.rotation.y += dt * 0.0028;

      // Update Shooting Stars Particle System (zero GC)
      for (let i = 0; i < METEOR_COUNT; i++) {
        const slot = meteorSlots[i];
        const i3 = i * 3;
        const i6 = i * 6;
        if (!slot.active) {
          slot.cooldown -= dt;
          if (slot.cooldown <= 0) {
            spawnMeteor(slot);
          } else {
            meteorHeadColors[i3] = 0;
            meteorHeadColors[i3 + 1] = 0;
            meteorHeadColors[i3 + 2] = 0;
            meteorTailColors[i6] = 0;
            meteorTailColors[i6 + 1] = 0;
            meteorTailColors[i6 + 2] = 0;
            meteorTailColors[i6 + 3] = 0;
            meteorTailColors[i6 + 4] = 0;
            meteorTailColors[i6 + 5] = 0;
          }
          continue;
        }

        slot.age += dt;
        if (slot.age >= slot.duration) {
          slot.active = false;
          slot.cooldown = 0.8 + Math.random() * 2.8;
          meteorHeadPositions[i3] = 9999;
          meteorHeadPositions[i3 + 1] = 9999;
          meteorHeadPositions[i3 + 2] = 9999;
          meteorTailPositions[i6] = 9999;
          meteorTailPositions[i6 + 1] = 9999;
          meteorTailPositions[i6 + 2] = 9999;
          meteorTailPositions[i6 + 3] = 9999;
          meteorTailPositions[i6 + 4] = 9999;
          meteorTailPositions[i6 + 5] = 9999;
          continue;
        }

        slot.px += slot.vx * dt;
        slot.py += slot.vy * dt;
        slot.pz += slot.vz * dt;

        // Smooth fade-in and fade-out envelope
        const tNorm = slot.age / slot.duration;
        const env = Math.sin(tNorm * Math.PI);
        const tailFade = Math.min(1, slot.age / slot.tailLen);

        meteorHeadPositions[i3] = slot.px;
        meteorHeadPositions[i3 + 1] = slot.py;
        meteorHeadPositions[i3 + 2] = slot.pz;
        meteorHeadColors[i3] = slot.cr * env;
        meteorHeadColors[i3 + 1] = slot.cg * env;
        meteorHeadColors[i3 + 2] = slot.cb * env;

        // Line segment: vertex 0 = bright head, vertex 1 = faded tail
        meteorTailPositions[i6] = slot.px;
        meteorTailPositions[i6 + 1] = slot.py;
        meteorTailPositions[i6 + 2] = slot.pz;
        meteorTailPositions[i6 + 3] = slot.px - slot.vx * slot.tailLen * tailFade;
        meteorTailPositions[i6 + 4] = slot.py - slot.vy * slot.tailLen * tailFade;
        meteorTailPositions[i6 + 5] = slot.pz - slot.vz * slot.tailLen * tailFade;

        meteorTailColors[i6] = slot.cr * env;
        meteorTailColors[i6 + 1] = slot.cg * env;
        meteorTailColors[i6 + 2] = slot.cb * env;
        meteorTailColors[i6 + 3] = 0;
        meteorTailColors[i6 + 4] = 0;
        meteorTailColors[i6 + 5] = 0;
      }
      meteorHeadPosAttr.needsUpdate = true;
      meteorHeadColAttr.needsUpdate = true;
      meteorTailPosAttr.needsUpdate = true;
      meteorTailColAttr.needsUpdate = true;

      // Update Cosmic Dust / Solar Wind particles
      if (!paused) {
        for (let i = 0; i < DUST_COUNT; i++) {
          let rad = dustMeta[i * 3] + dustMeta[i * 3 + 2] * dt * (0.6 + curSpeed * 0.3);
          const ang = dustMeta[i * 3 + 1] + dt * 0.035;
          if (rad > 76) rad = 6.5;
          dustMeta[i * 3] = rad;
          dustMeta[i * 3 + 1] = ang;
          dustPositions[i * 3] = Math.cos(ang) * rad;
          dustPositions[i * 3 + 2] = Math.sin(ang) * rad;
        }
        dustPosAttr.needsUpdate = true;
      }
      solarDustPoints.visible = curMode === 'orbit';

      // Asteroid belt rotation & visibility in lineup mode
      if (!paused) {
        asteroidBelt.rotation.y += simDt * 0.045;
      }
      const targetBeltScale = curMode === 'orbit' ? 1 : 0.0001;
      asteroidBelt.scale.y = THREE.MathUtils.lerp(asteroidBelt.scale.y, targetBeltScale, dampLambda);
      asteroidBelt.visible = asteroidBelt.scale.y > 0.02;

      // Update each celestial body
      let focusedRig: BodyRig | undefined;
      for (let i = 0; i < bodyRigs.length; i++) {
        const rig = bodyRigs[i];
        const d = rig.data;
        if (d.id === curSelected) focusedRig = rig;

        // Orbital motion
        if (d.orbitSceneRadius > 0 && curMode === 'orbit') {
          rig.orbitAngle += d.orbitalAngularSpeed * simDt;
        }

        // Spin & clouds vs 3D Cross-Section Cutaway mode
        const cutawayActive = Boolean(propsRef.current.showCutaway && curSelected === d.id);
        rig.surfaceMesh.visible = !cutawayActive;
        rig.cutawayGroup.visible = cutawayActive;
        if (cutawayActive) {
          // Gently face the 90° cutaway wedge toward the viewer while keeping subtle motion
          rig.cutawayGroup.rotation.y = 0.28 + Math.sin(clock.elapsedTime * 0.45) * 0.14;
        } else {
          rig.surfaceMesh.rotation.y += d.spinSpeed * (paused ? 0.08 : curSpeed) * dt;
        }
        if (rig.cloudMesh) {
          rig.cloudMesh.visible = !cutawayActive || d.id === 'sun';
          rig.cloudMesh.rotation.y += d.spinSpeed * 1.28 * (paused ? 0.08 : curSpeed) * dt;
        }

        // Moons
        for (let m = 0; m < rig.moonPivots.length; m++) {
          const mp = rig.moonPivots[m];
          mp.group.visible = curMode === 'orbit' || curSelected === d.id;
          mp.group.rotation.y += mp.speed * (paused ? 0.15 : Math.max(0.5, curSpeed)) * dt;
        }

        // Target position based on Orbit vs Ordered Scale Lineup mode
        if (curMode === 'lineup') {
          rig.targetPos.set(LINEUP_X.get(d.id) ?? 0, 0, 0);
        } else {
          const inc = THREE.MathUtils.degToRad(d.orbitInclinationDeg);
          rig.targetPos.set(
            Math.cos(rig.orbitAngle) * d.orbitSceneRadius,
            Math.sin(rig.orbitAngle) * d.orbitSceneRadius * Math.sin(inc) * 0.35,
            Math.sin(rig.orbitAngle) * d.orbitSceneRadius,
          );
        }

        // Track delta movement if camera is following this body
        _vec3A.copy(rig.currentPos);
        rig.currentPos.lerp(rig.targetPos, dampLambda);
        rig.rootGroup.position.copy(rig.currentPos);

        if (curSelected === d.id && !flightRef.current.active && !propsRef.current.followMission) {
          // Gently keep orbit controls centered on moving selected planet
          _vec3B.subVectors(rig.currentPos, _vec3A);
          camera.position.add(_vec3B);
          controls.target.add(_vec3B);
        }

        // Hover zoom & scale mode transition
        const baseScale = curMode === 'lineup' ? d.lineupVisualRadius : d.orbitVisualRadius;
        const isHovered = localHoveredId === d.id;
        const isSelected = curSelected === d.id;
        const hoverMult = isHovered ? 1.24 : isSelected ? 1.12 : 1.0;
        rig.currentScale = THREE.MathUtils.damp(rig.currentScale, baseScale * hoverMult, 8.5, dt);
        rig.rootGroup.scale.setScalar(rig.currentScale);

        // Reticle opacity & spin
        const retMat = rig.reticleMesh.material as THREE.MeshBasicMaterial;
        const targetOp = isSelected ? 0.85 : isHovered ? 0.58 : 0.0;
        retMat.opacity = THREE.MathUtils.damp(retMat.opacity, targetOp, 10, dt);
        rig.reticleMesh.visible = retMat.opacity > 0.02;
        rig.reticleMesh.rotation.z += dt * 0.65;

        // Orbit path visibility
        if (rig.orbitLine) {
          rig.orbitLine.visible = orbitsVisible && curMode === 'orbit';
          const oMat = rig.orbitLine.material as THREE.LineBasicMaterial;
          oMat.opacity = isSelected || isHovered ? 0.68 : 0.22;
        }
      }

      // 3D Space Mission Trajectory & Spacecraft Probe simulation
      const curMissionId = propsRef.current.activeMissionId || null;
      const curMission = curMissionId ? SPACE_MISSIONS.find((m) => m.id === curMissionId) || null : null;
      if (curMissionId !== prevMissionId) {
        prevMissionId = curMissionId;
        missionProgress = 0;
      }

      if (curMission && curMode === 'orbit') {
        missionTrajectoryLine.visible = true;
        spacecraftGroup.visible = true;
        missionLineMat.color.set(curMission.accentColor);

        if (!paused) {
          missionProgress = (missionProgress + dt * 0.095 * Math.max(0.5, curSpeed)) % 1.0;
        }

        // Build arched interplanetary transfer control points between waypoints (zero-GC)
        const wpIds = curMission.waypoints;
        let ptCount = 0;
        for (let w = 0; w < wpIds.length - 1; w++) {
          const startRig = bodyRigs.find((r) => r.data.id === wpIds[w]);
          const endRig = bodyRigs.find((r) => r.data.id === wpIds[w + 1]);
          if (!startRig || !endRig) continue;

          _legStart.copy(startRig.currentPos);
          _legEnd.copy(endRig.currentPos);
          // Offset endpoint slightly outside planetary radius so probe doesn't clip inside planet core
          _legMid.subVectors(_legEnd, _legStart);
          const legLen = _legMid.length() || 1;
          _legMid.divideScalar(legLen);
          if (w === 0) {
            _legStart.addScaledVector(_legMid, startRig.currentScale * 1.35);
          }
          if (w === wpIds.length - 2) {
            _legEnd.addScaledVector(_legMid, -endRig.currentScale * 1.45);
          }

          if (ptCount === 0 && ptCount < waypointVecPool.length) {
            waypointVecPool[ptCount++].copy(_legStart);
          }

          // Compute arched transfer midpoint curving out around the Sun + gently lifted on Y
          _legMid.addVectors(_legStart, _legEnd).multiplyScalar(0.5);
          _legSide.subVectors(_legEnd, _legStart).cross(_upAxis).normalize();
          const archSweep = Math.min(8.5, legLen * 0.24);
          _legMid.addScaledVector(_legSide, archSweep);
          _legMid.y += 1.8 + Math.min(3.2, legLen * 0.08);
          if (ptCount < waypointVecPool.length) {
            waypointVecPool[ptCount++].copy(_legMid);
          }
          if (ptCount < waypointVecPool.length) {
            waypointVecPool[ptCount++].copy(_legEnd);
          }
        }

        if (ptCount >= 2) {
          // Sample quadratic/catmull smooth spline onto preallocated missionLineCoords
          const activePts = waypointVecPool.slice(0, ptCount);
          const tempCurve = new THREE.CatmullRomCurve3(activePts, false, 'centripetal', 0.4);
          for (let s = 0; s < MISSION_SAMPLE_COUNT; s++) {
            const u = s / (MISSION_SAMPLE_COUNT - 1);
            tempCurve.getPoint(u, _probePos);
            missionLineCoords[s * 3] = _probePos.x;
            missionLineCoords[s * 3 + 1] = _probePos.y;
            missionLineCoords[s * 3 + 2] = _probePos.z;
          }
          missionLinePosAttr.needsUpdate = true;

          // Place spacecraft along trajectory
          tempCurve.getPoint(missionProgress, _probePos);
          tempCurve.getPoint(Math.min(1, missionProgress + 0.012), _probeNextPos);
          spacecraftGroup.position.copy(_probePos);
          spacecraftGroup.lookAt(_probeNextPos);
          thrusterMesh.scale.setScalar(0.85 + 0.25 * Math.sin(clock.elapsedTime * 22));

          // Follow camera if user enabled "Theo tàu"
          if (propsRef.current.followMission) {
            flightRef.current.active = false;
            const followLambda = 1 - Math.exp(-5.0 * dt);
            controls.target.lerp(_probePos, followLambda);
            _vec3B.set(4.5, 3.2, 6.2);
            _targetCamPos.copy(_probePos).add(_vec3B);
            camera.position.lerp(_targetCamPos, followLambda);
          }

          // Throttled telemetry notification to React HUD (~10Hz)
          missionTelemetryAcc += dt;
          if (missionTelemetryAcc > 0.1) {
            missionTelemetryAcc = 0;
            const totalLegs = Math.max(1, wpIds.length - 1);
            const legIdx = Math.min(totalLegs - 1, Math.floor(missionProgress * totalLegs));
            const fromBody = CELESTIAL_BODIES.find((b) => b.id === wpIds[legIdx]);
            const toBody = CELESTIAL_BODIES.find((b) => b.id === wpIds[legIdx + 1]);
            const sunDistScene = _probePos.length();
            const approxAU = Number((sunDistScene / 18.2).toFixed(2));
            propsRef.current.onMissionTelemetry?.({
              missionId: curMission.id,
              progress: missionProgress,
              legLabelVi: `${fromBody?.nameVi || 'Trái Đất'} → ${toBody?.nameVi || ''}`,
              distAU: approxAU,
              speedKms: Number((curMission.cruiseSpeedKms * (0.88 + 0.24 * Math.sin(missionProgress * Math.PI))).toFixed(1)),
            });
          }
        }
      } else {
        missionTrajectoryLine.visible = false;
        spacecraftGroup.visible = false;
      }

      // Smooth damped camera flight when selecting/resetting
      if (flightRef.current.active && !propsRef.current.followMission) {
        if (focusedRig && flightRef.current.followId === focusedRig.data.id) {
          _targetCtrlPos.copy(focusedRig.currentPos);
        } else {
          _targetCtrlPos.set(curMode === 'lineup' ? 4 : 0, 0, 0);
        }
        _targetCamPos.copy(_targetCtrlPos).add(flightRef.current.offset);

        const camLambda = 1 - Math.exp(-4.8 * dt);
        controls.target.lerp(_targetCtrlPos, camLambda);
        camera.position.lerp(_targetCamPos, camLambda);

        if (camera.position.distanceTo(_targetCamPos) < 0.08 && controls.target.distanceTo(_targetCtrlPos) < 0.05) {
          flightRef.current.active = false;
        }
      }

      controls.update();

      // Dynamic Sun Lensflare update (positions just outside camera-facing solar limb so Sun doesn't self-occlude,
      // while orbiting planets genuinely eclipse/scatter the optical flare & ghosts)
      const sunRig = bodyRigs[0];
      if (sunRig) {
        _flareDirToSun.subVectors(sunRig.currentPos, camera.position);
        const camDistToSun = _flareDirToSun.length() || 1;
        _flareDirToSun.divideScalar(camDistToSun);

        // Place lens flare emitter right in front of Sun's camera-facing surface
        sunLensflare.position
          .copy(sunRig.currentPos)
          .addScaledVector(_flareDirToSun, -sunRig.currentScale * 1.03);

        // View alignment (stronger when facing the Sun, gentle peripheral falloff)
        camera.getWorldDirection(_flareCamFwd);
        const viewAlign = THREE.MathUtils.clamp(_flareCamFwd.dot(_flareDirToSun), 0, 1);
        const angleFactor = 0.25 + 0.75 * Math.pow(viewAlign, 1.35);

        // Planetary limb transit / grazing diamond-ring scatter boost (zero-GC)
        let limbScatter = 1.0;
        let transitFade = 1.0;
        for (let i = 1; i < bodyRigs.length; i++) {
          const pRig = bodyRigs[i];
          _flareToPlanet.subVectors(pRig.currentPos, camera.position);
          const proj = _flareToPlanet.dot(_flareDirToSun);
          if (proj > 0 && proj < camDistToSun - sunRig.currentScale * 0.4) {
            const perpSq = Math.max(0, _flareToPlanet.lengthSq() - proj * proj);
            const perpDist = Math.sqrt(perpSq);
            const pRad = Math.max(0.2, pRig.currentScale * (pRig.data.id === 'saturn' ? 1.4 : 1.0));
            const ratio = perpDist / pRad;
            if (ratio < 1.0) {
              transitFade = Math.min(transitFade, THREE.MathUtils.smoothstep(ratio, 0.35, 1.0) * 0.75 + 0.25);
            } else if (ratio < 1.75) {
              const graze = Math.sin(((ratio - 1.0) / 0.75) * Math.PI);
              limbScatter = Math.max(limbScatter, 1.0 + graze * 0.26);
            }
          }
        }

        // Responsive viewport & distance scaling (softens when inspecting Sun close-up so granulation stays sharp)
        const vpH = container?.clientHeight || window.innerHeight;
        const vpScale = THREE.MathUtils.clamp(vpH / 840, 0.58, 1.18);
        const sunInspectAtten = curSelected === 'sun' ? 0.54 : 1.0;
        const distFactor = THREE.MathUtils.clamp(58 / Math.max(12, camDistToSun), 0.7, 1.38);
        const elapsed = clock.elapsedTime;
        const pulse = 1.0 + 0.045 * Math.sin(elapsed * 2.1) + 0.025 * Math.sin(elapsed * 3.7);
        const totalGain = angleFactor * transitFade * limbScatter * sunInspectAtten;

        flareElements.core.size = 365 * vpScale * distFactor * pulse;
        flareElements.streak.size = 450 * vpScale * (0.9 + 0.2 * viewAlign) * (1.0 + 0.07 * Math.sin(elapsed * 2.8));
        flareElements.innerHalo.size = 115 * vpScale * (0.85 + 0.25 * limbScatter);
        flareElements.cyanHex.size = 80 * vpScale;
        flareElements.indigoRing.size = 132 * vpScale;
        flareElements.amberGhost.size = 56 * vpScale;

        flareElements.core.color.setRGB(1.0 * totalGain, 0.95 * totalGain, 0.84 * totalGain);
        flareElements.streak.color.setRGB(
          0.99 * totalGain * (0.85 + 0.2 * limbScatter),
          0.92 * totalGain,
          0.74 * totalGain,
        );
        flareElements.innerHalo.color.setRGB(0.98 * totalGain, 0.72 * totalGain, 0.45 * totalGain);
        flareElements.cyanHex.color.setRGB(0.45 * totalGain, 0.82 * totalGain, 0.98 * totalGain);
        flareElements.indigoRing.color.setRGB(0.56 * totalGain, 0.74 * totalGain, 0.98 * totalGain);
        flareElements.amberGhost.color.setRGB(0.96 * totalGain, 0.74 * totalGain, 0.16 * totalGain);

        sunLensflare.visible = totalGain > 0.03;
      }

      renderer.render(scene, camera);

      // Update projected DOM labels at ~24Hz for smooth crisp badges without heavy React churn
      labelTickAccumulator += dt;
      if (labelTickAccumulator > 0.042) {
        labelTickAccumulator = 0;
        if (labelsVisible) {
          const w = container?.clientWidth || window.innerWidth;
          const h = container?.clientHeight || window.innerHeight;
          const nextLabels: ProjectedLabel[] = [];
          for (let i = 0; i < bodyRigs.length; i++) {
            const rig = bodyRigs[i];
            _projVec.copy(rig.currentPos);
            _projVec.y += rig.currentScale * (rig.data.id === 'saturn' ? 1.55 : 1.35);
            _projVec.project(camera);
            const inFront = _projVec.z >= -1 && _projVec.z <= 1;
            const sx = ((_projVec.x + 1) * 0.5) * w;
            const sy = ((-_projVec.y + 1) * 0.5) * h;
            nextLabels.push({
              id: rig.data.id,
              nameVi: rig.data.nameVi,
              nameEn: rig.data.nameEn,
              order: rig.data.order,
              x: sx,
              y: sy,
              visible: inFront && sx > -60 && sx < w + 60 && sy > 50 && sy < h - 40,
              accentColor: rig.data.accentColor,
            });
          }
          setLabels(nextLabels);
        } else {
          setLabels([]);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      sunLensflare.dispose();
      envTex.dispose();
      disposableTextures.forEach((t) => t.dispose());
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const hoveredBody = hoveredIdState
    ? CELESTIAL_BODIES.find((b) => b.id === hoveredIdState)
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#050814]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full touch-none" aria-label="Mô hình 3D Hệ Mặt Trời" />

      {/* Projected Planet Name Tags (semantic DOM overlay, pointer-events-none except clickable pill button) */}
      {showLabels && !contextLost && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {labels.map((lbl) => {
            if (!lbl.visible) return null;
            const isActive = selectedId === lbl.id || hoveredIdState === lbl.id;
            return (
              <button
                key={lbl.id}
                type="button"
                onClick={() => onSelectBody(lbl.id)}
                style={{
                  transform: `translate3d(${lbl.x.toFixed(1)}px, ${lbl.y.toFixed(1)}px, 0) translate(-50%, -100%)`,
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap border ${
                  isActive
                    ? 'bg-[#0b1326] text-white border-cyan-400/70 shadow-lg'
                    : 'bg-[#080e1d]/85 text-slate-200 border-slate-700/70 hover:border-cyan-400/60 hover:text-white'
                }`}
              >
                <span className="font-mono-tabular text-[11px] text-slate-400 mr-1.5">
                  {lbl.order === 0 ? '★' : `0${lbl.order}`}
                </span>
                <span>{lbl.nameVi}</span>
                <span className="text-slate-400 ml-1 hidden sm:inline">· {lbl.nameEn}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle Hover Callout (Bottom-left above dock, no backdrop-filter over WebGL) */}
      {hoveredBody && !selectedId && (
        <div className="pointer-events-none absolute top-20 left-4 sm:left-6 z-20 max-w-xs bg-[#0a1020]/95 border border-slate-700/80 rounded-xl px-4 py-3 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-white">
              {hoveredBody.nameVi} · {hoveredBody.nameEn}
            </span>
            <span className="font-mono-tabular text-xs text-cyan-300">
              {hoveredBody.order === 0 ? 'Trung tâm' : `${hoveredBody.distanceAU} AU`}
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{hoveredBody.taglineVi}</p>
          <p className="text-[11px] text-cyan-400 mt-1.5 font-medium">
            Nhấp vào hành tinh để xem chi tiết NASA →
          </p>
        </div>
      )}

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060913] p-6">
          <div className="max-w-md text-center bg-[#0c1324] border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white">Đang khôi phục khung hình 3D</h2>
            <p className="text-sm text-slate-300 mt-2">
              Trình duyệt tạm thời giải phóng ngữ cảnh WebGL. Bạn vẫn có thể chọn các hành tinh ở thanh điều khiển bên dưới để xem toàn bộ dữ liệu khoa học NASA.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
