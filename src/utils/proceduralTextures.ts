import * as THREE from 'three';

export interface PlanetTextureSet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

// Deterministic pseudo-random helper for crisp reproducible surface noise
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(canvas: HTMLCanvasElement, maxAnisotropy: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  // Linear NoColorSpace for bump / roughness data textures
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createPlanetTextures(id: string, maxAnisotropy: number): PlanetTextureSet {
  const W = 1024;
  const H = 512;

  if (id === 'sun') {
    const [c, ctx] = makeCanvas(W, H);
    const rand = seededRandom(101);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, '#fbbf24');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Solar granulation cells & active sunspots
    for (let i = 0; i < 1800; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 4 + rand() * 26;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const bright = rand() > 0.25;
      g.addColorStop(0, bright ? 'rgba(254, 240, 138, 0.55)' : 'rgba(180, 60, 10, 0.45)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return { map: finalizeColorTexture(c, maxAnisotropy) };
  }

  if (id === 'mercury') {
    const [c, ctx] = makeCanvas(W, H);
    const [b, bctx] = makeCanvas(W, H);
    const rand = seededRandom(202);

    ctx.fillStyle = '#8b8d94';
    ctx.fillRect(0, 0, W, H);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, W, H);

    // Regolith patches
    for (let i = 0; i < 600; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const r = 8 + rand() * 42;
      const shade = Math.floor(105 + rand() * 60);
      ctx.fillStyle = `rgba(${shade},${shade},${shade + 4},0.22)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Impact craters with bright rims & dark bowls
    for (let i = 0; i < 240; i++) {
      const x = rand() * W;
      const y = 30 + rand() * (H - 60);
      const r = 3 + rand() * 22;
      ctx.fillStyle = 'rgba(72, 75, 84, 0.55)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 214, 224, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      bctx.fillStyle = 'rgba(40,40,40,0.7)';
      bctx.beginPath();
      bctx.arc(x, y, r * 0.85, 0, Math.PI * 2);
      bctx.fill();
      bctx.strokeStyle = 'rgba(220,220,220,0.7)';
      bctx.lineWidth = 1.5;
      bctx.stroke();
    }

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      bumpMap: finalizeDataTexture(b, maxAnisotropy),
    };
  }

  if (id === 'venus') {
    const [c, ctx] = makeCanvas(W, H);
    const [cl, clctx] = makeCanvas(W, H);
    const rand = seededRandom(303);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#b47b38');
    grad.addColorStop(0.5, '#e6b86a');
    grad.addColorStop(1, '#a96f2e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Thick sulfuric cloud bands (chevron-like streaks)
    for (let i = 0; i < 160; i++) {
      const y = rand() * H;
      const h = 4 + rand() * 22;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(253, 230, 138, 0.16)' : 'rgba(146, 64, 14, 0.14)';
      ctx.fillRect(0, y, W, h);
    }

    clctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 240; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const rx = 40 + rand() * 140;
      const ry = 8 + rand() * 18;
      clctx.fillStyle = 'rgba(254, 243, 199, 0.18)';
      clctx.beginPath();
      clctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      clctx.fill();
    }

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      cloudMap: finalizeColorTexture(cl, maxAnisotropy),
    };
  }

  if (id === 'earth') {
    const [c, ctx] = makeCanvas(W, H);
    const [b, bctx] = makeCanvas(W, H);
    const [r, rctx] = makeCanvas(W, H);
    const [cl, clctx] = makeCanvas(W, H);
    const rand = seededRandom(404);

    // Deep oceans
    const ocean = ctx.createLinearGradient(0, 0, 0, H);
    ocean.addColorStop(0, '#1e40af');
    ocean.addColorStop(0.5, '#0369a1');
    ocean.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, W, H);

    bctx.fillStyle = '#606060';
    bctx.fillRect(0, 0, W, H);
    // Oceans smooth (low roughness = dark), continents matte (bright)
    rctx.fillStyle = '#383838';
    rctx.fillRect(0, 0, W, H);

    // Stylized realistic continent clusters
    const continents = [
      { cx: 230, cy: 170, count: 28, spreadX: 90, spreadY: 75 }, // North America
      { cx: 295, cy: 330, count: 22, spreadX: 55, spreadY: 85 }, // South America
      { cx: 520, cy: 165, count: 24, spreadX: 75, spreadY: 50 }, // Europe
      { cx: 535, cy: 280, count: 28, spreadX: 70, spreadY: 85 }, // Africa
      { cx: 700, cy: 175, count: 44, spreadX: 140, spreadY: 80 }, // Asia
      { cx: 790, cy: 350, count: 16, spreadX: 50, spreadY: 38 }, // Australia
    ];

    continents.forEach((cont) => {
      for (let i = 0; i < cont.count; i++) {
        const px = cont.cx + (rand() - 0.5) * cont.spreadX * 1.6;
        const py = cont.cy + (rand() - 0.5) * cont.spreadY * 1.4;
        const rad = 14 + rand() * 34;
        const desert = Math.abs(py - H * 0.42) < 48 && rand() > 0.45;
        ctx.fillStyle = desert ? '#b49a67' : rand() > 0.3 ? '#2f855a' : '#276749';
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();

        bctx.fillStyle = '#b8b8b8';
        bctx.beginPath();
        bctx.arc(px, py, rad * 0.9, 0, Math.PI * 2);
        bctx.fill();

        rctx.fillStyle = '#d4d4d4';
        rctx.beginPath();
        rctx.arc(px, py, rad, 0, Math.PI * 2);
        rctx.fill();
      }
    });

    // Polar ice caps
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, W, 32);
    ctx.fillRect(0, H - 36, W, 36);

    // Clouds layer
    clctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 320; i++) {
      const x = rand() * W;
      const y = 20 + rand() * (H - 40);
      const rx = 18 + rand() * 78;
      const ry = 6 + rand() * 18;
      clctx.fillStyle = `rgba(255, 255, 255, ${0.22 + rand() * 0.42})`;
      clctx.beginPath();
      clctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
      clctx.fill();
    }

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      bumpMap: finalizeDataTexture(b, maxAnisotropy),
      roughnessMap: finalizeDataTexture(r, maxAnisotropy),
      cloudMap: finalizeColorTexture(cl, maxAnisotropy),
    };
  }

  if (id === 'mars') {
    const [c, ctx] = makeCanvas(W, H);
    const [b, bctx] = makeCanvas(W, H);
    const rand = seededRandom(505);

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#c25934');
    grad.addColorStop(0.5, '#d96b3b');
    grad.addColorStop(1, '#9e3f22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, W, H);

    // Basalt dark plains (Syrtis Major style) & dusty highlands
    for (let i = 0; i < 380; i++) {
      const x = rand() * W;
      const y = 30 + rand() * (H - 60);
      const r = 10 + rand() * 48;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 42, 22, 0.34)' : 'rgba(234, 138, 86, 0.25)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bctx.fillStyle = rand() > 0.5 ? 'rgba(55,55,55,0.4)' : 'rgba(180,180,180,0.4)';
      bctx.beginPath();
      bctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      bctx.fill();
    }

    // Valles Marineris canyon scar
    ctx.strokeStyle = 'rgba(84, 28, 15, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(W * 0.36, H * 0.52);
    ctx.bezierCurveTo(W * 0.45, H * 0.5, W * 0.54, H * 0.55, W * 0.63, H * 0.53);
    ctx.stroke();

    // Polar CO2 & water ice caps
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, 22);
    ctx.fillRect(0, H - 22, W, 22);

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      bumpMap: finalizeDataTexture(b, maxAnisotropy),
    };
  }

  if (id === 'jupiter') {
    const [c, ctx] = makeCanvas(W, H);
    const rand = seededRandom(606);

    const bands = [
      '#7c5e47', '#d8c3a5', '#b9825a', '#eadbc8', '#9e623f',
      '#d9b58f', '#c27e53', '#efe3d2', '#9d6a49', '#d2b494', '#7a5943',
    ];
    const bandH = H / bands.length;
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, W, bandH + 2);
    });

    // Turbulent eddies & zonal shear waves
    for (let i = 0; i < 420; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const rx = 25 + rand() * 110;
      const ry = 3 + rand() * 9;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 244, 230, 0.16)' : 'rgba(120, 58, 28, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Great Red Spot
    const grsX = W * 0.62;
    const grsY = H * 0.64;
    const grs = ctx.createRadialGradient(grsX, grsY, 4, grsX, grsY, 48);
    grs.addColorStop(0, '#c2410c');
    grs.addColorStop(0.65, '#ea580c');
    grs.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = grs;
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, 52, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    return { map: finalizeColorTexture(c, maxAnisotropy) };
  }

  if (id === 'saturn') {
    const [c, ctx] = makeCanvas(W, H);
    const rand = seededRandom(707);

    const bands = [
      '#a89060', '#e8d7ae', '#cbb482', '#f1e3bf', '#bfa471',
      '#e5d2a4', '#cab17d', '#eddcb5', '#9c8356',
    ];
    const bandH = H / bands.length;
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, W, bandH + 2);
    });
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 250, 230, 0.12)' : 'rgba(130, 100, 50, 0.1)';
      ctx.fillRect(0, rand() * H, W, 2 + rand() * 7);
    }

    // Radial ring texture (u = radial distance from inner to outer ring)
    const [rc, rctx] = makeCanvas(1024, 32);
    const rrand = seededRandom(708);
    for (let x = 0; x < 1024; x++) {
      const t = x / 1024;
      // Cassini division gap around t = 0.62..0.67, Encke gap around 0.86
      let alpha = 0.85;
      if (t < 0.08 || t > 0.96) alpha = 0.0;
      else if (t < 0.2) alpha = 0.25 + rrand() * 0.15; // C-ring faint
      else if (t > 0.61 && t < 0.67) alpha = 0.06; // Cassini Division
      else if (t > 0.85 && t < 0.87) alpha = 0.12; // Encke Gap
      else alpha = 0.55 + Math.sin(t * 95) * 0.2 + rrand() * 0.2;

      const warm = Math.floor(205 + rrand() * 40);
      const mid = Math.floor(185 + rrand() * 35);
      const cool = Math.floor(150 + rrand() * 30);
      rctx.fillStyle = `rgba(${warm}, ${mid}, ${cool}, ${Math.max(0, Math.min(1, alpha))})`;
      rctx.fillRect(x, 0, 1, 32);
    }

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      ringMap: finalizeColorTexture(rc, maxAnisotropy),
    };
  }

  if (id === 'uranus') {
    const [c, ctx] = makeCanvas(W, H);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#5eead4');
    grad.addColorStop(0.5, '#67e8f9');
    grad.addColorStop(1, '#22d3ee');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle methane haze banding
    for (let y = 0; y < H; y += 16) {
      ctx.fillStyle = y % 32 === 0 ? 'rgba(207, 250, 254, 0.14)' : 'rgba(8, 145, 178, 0.1)';
      ctx.fillRect(0, y, W, 10);
    }

    // Subtle thin dark-ice rings
    const [rc, rctx] = makeCanvas(512, 16);
    for (let x = 0; x < 512; x++) {
      const t = x / 512;
      const ringBand = (t > 0.25 && t < 0.31) || (t > 0.48 && t < 0.53) || (t > 0.72 && t < 0.79);
      rctx.fillStyle = ringBand ? 'rgba(165, 243, 252, 0.36)' : 'rgba(165, 243, 252, 0.02)';
      rctx.fillRect(x, 0, 1, 16);
    }

    return {
      map: finalizeColorTexture(c, maxAnisotropy),
      ringMap: finalizeColorTexture(rc, maxAnisotropy),
    };
  }

  // Neptune
  const [c, ctx] = makeCanvas(W, H);
  const rand = seededRandom(909);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d4ed8');
  grad.addColorStop(0.5, '#2563eb');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  for (let i = 0; i < 110; i++) {
    const x = rand() * W;
    const y = rand() * H;
    ctx.fillStyle = rand() > 0.65 ? 'rgba(191, 219, 254, 0.3)' : 'rgba(30, 58, 138, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 36 + rand() * 90, 4 + rand() * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Great Dark Spot
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.ellipse(W * 0.42, H * 0.58, 38, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  return { map: finalizeColorTexture(c, maxAnisotropy) };
}
