import * as THREE from 'three';
import { CATS_3D } from './data';
import { CatId } from './types';

// ============================================================================
// PROCEDURAL PAINTED CANVAS TEXTURES (SRGBColorSpace + Anisotropy)
// ============================================================================

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(46, 24, 10, 0.42)');
  grad.addColorStop(0.58, 'rgba(46, 24, 10, 0.22)');
  grad.addColorStop(1, 'rgba(46, 24, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createWarmGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 224, 130, 0.45)');
  grad.addColorStop(0.45, 'rgba(255, 196, 86, 0.18)');
  grad.addColorStop(1, 'rgba(255, 180, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const furTexCache: Partial<Record<CatId, THREE.CanvasTexture>> = {};

export function createCatFurTexture(catId: CatId): THREE.CanvasTexture {
  if (furTexCache[catId]) return furTexCache[catId]!;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const def = CATS_3D[catId];
  const baseColor = '#' + def.coatHex.toString(16).padStart(6, '0');
  const stripeColor = '#' + def.stripeHex.toString(16).padStart(6, '0');
  const bellyColor = '#' + def.bellyHex.toString(16).padStart(6, '0');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Soft plush fur brush strokes
  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 5 + Math.random() * 10;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(50,25,10,0.06)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 3, y + len);
    ctx.stroke();
  }

  if (catId === 'oren') {
    // Organic mackerel tabby stripes
    ctx.fillStyle = stripeColor;
    ctx.globalAlpha = 0.52;
    for (let i = 0; i < 6; i++) {
      const y = 26 + i * 38;
      ctx.beginPath();
      ctx.ellipse(size * 0.5, y, size * 0.42, 9 + (i % 2) * 3, (i % 2 === 0 ? 1 : -1) * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    // Forehead "M" warm tiger accent
    ctx.globalAlpha = 0.65;
    ctx.fillRect(size * 0.46, 0, size * 0.08, 42);
    ctx.globalAlpha = 1;
  } else if (catId === 'mochi') {
    // Subtle cloud-soft cream mottling & faint pastel blush
    ctx.fillStyle = '#FFE4E6';
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(size * 0.25, size * 0.5, 34, 0, Math.PI * 2);
    ctx.arc(size * 0.75, size * 0.5, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (catId === 'mewek') {
    // Calico / Siamese cozy saddle patches
    ctx.fillStyle = stripeColor;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(size * 0.3, size * 0.36, 48, 34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(size * 0.74, size * 0.65, 44, 32, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (catId === 'sigma') {
    // Crisp tuxedo white chest V-bib subtly baked in
    ctx.fillStyle = bellyColor;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(0, 0, size, 28);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  furTexCache[catId] = tex;
  return tex;
}

export function createGoldenCourtyardTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Warm terracotta grout base
  ctx.fillStyle = '#C9A882';
  ctx.fillRect(0, 0, size, size);

  const palette = ['#F4DFC2', '#EED3AE', '#F7E7CE', '#E7C69E', '#F0D8B8'];
  const rows = 8;
  const cols = 8;
  const tw = size / cols;
  const th = size / rows;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (tw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * tw + offset + 3;
      const y = r * th + 3;
      const w = tw - 6;
      const h = th - 6;
      ctx.fillStyle = palette[(r * 7 + col * 3 + 11) % palette.length];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();

      // Sunlit top bevel highlight on each stone
      ctx.fillStyle = 'rgba(255, 250, 238, 0.36)';
      ctx.fillRect(x + 4, y + 2, w - 8, 4);
      // Warm bottom edge shade
      ctx.fillStyle = 'rgba(130, 82, 42, 0.16)';
      ctx.fillRect(x + 4, y + h - 5, w - 8, 3);

      // Occasional tiny warm stone speckles
      ctx.fillStyle = 'rgba(120, 78, 40, 0.11)';
      ctx.beginPath();
      ctx.arc(x + ((r * 19 + col * 13) % 36) + 8, y + ((r * 11 + col * 23) % 36) + 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle cozy moss tufts in a few joints
  ctx.fillStyle = 'rgba(116, 158, 72, 0.35)';
  for (let i = 0; i < 16; i++) {
    const mx = ((i * 89) % size);
    const my = ((i * 137) % size);
    ctx.beginPath();
    ctx.arc(mx, my, 4 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createPawMedallionTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Outer ornamental terracotta ring
  ctx.fillStyle = '#E09D65';
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F7E7CE';
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.fill();

  // Dotted mosaic border
  ctx.fillStyle = '#D97B48';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute stylized inlaid stone cat paw in center
  ctx.fillStyle = '#E2A06B';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 18, 36, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [-36, -16],
    [-13, -32],
    [13, -32],
    [36, -16],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(cx + tx, cy + ty, 13, 16, tx * 0.008, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createMeadowGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#73A952';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = i % 3 === 0 ? '#86BC5B' : i % 3 === 1 ? '#5F9342' : '#A4C763';
    ctx.fillRect(x, y, 2.5, 8 + Math.random() * 6);
  }
  // Tiny sunlit golden wildflowers
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FFF7ED';
    ctx.beginPath();
    ctx.arc(Math.random() * size, Math.random() * size, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createWoodPlankTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#B87B4B';
  ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(72, 38, 16, 0.14)' : 'rgba(255, 224, 180, 0.1)';
    ctx.fillRect(0, y, 256, 2.5);
  }
  ctx.fillStyle = 'rgba(66, 36, 14, 0.35)';
  ctx.fillRect(0, 42, 256, 2);
  ctx.fillRect(0, 86, 256, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createAwningStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#E85D4A' : '#FFF7E8';
    ctx.fillRect(i * sw, 0, sw, 256);
    // Subtle woven fabric line
    ctx.fillStyle = 'rgba(80,30,15,0.08)';
    ctx.fillRect(i * sw, 0, 2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCardboardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#C99559';
  ctx.fillRect(0, 0, 256, 256);

  // Corrugated kraft grain
  ctx.fillStyle = 'rgba(92, 54, 22, 0.12)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  // Packing tape across center
  ctx.fillStyle = 'rgba(246, 224, 178, 0.72)';
  ctx.fillRect(0, 108, 256, 36);
  ctx.fillStyle = 'rgba(138, 92, 46, 0.25)';
  ctx.fillRect(0, 125, 256, 2);

  // Cute cat-parcel paw stamp
  ctx.fillStyle = '#6B421D';
  ctx.beginPath();
  ctx.ellipse(202, 206, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [[-12, -10], [-4, -15], [4, -15], [12, -10]]) {
    ctx.beginPath();
    ctx.arc(202 + dx, 206 + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border crease
  ctx.strokeStyle = '#8B5A2B';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 248);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createYarnTexture(hex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#' + hex.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  for (let i = -128; i < 256; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(30,10,15,0.22)';
  ctx.lineWidth = 3;
  for (let i = -128; i < 256; i += 18) {
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// TRUE "NGUCING!" SCULPTED 3D CHONKY CAT RIG
// ============================================================================

export interface CatRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  tailSegments: THREE.Group[];
  paws: THREE.Group[]; // [FL, FR, BL, BR]
  openEyes: THREE.Group;
  happyEyes: THREE.Group;
  shieldBubble: THREE.Mesh;
  zoomiesAura: THREE.Mesh;
  hitMats: THREE.MeshStandardMaterial[];
  shadowMesh: THREE.Mesh;
}

export function createChonkyCatMesh(
  catId: CatId,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean
): CatRig {
  const def = CATS_3D[catId];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const furTex = createCatFurTexture(catId);
  const coatMat = new THREE.MeshStandardMaterial({
    map: furTex,
    roughness: 0.72,
    metalness: 0.02,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: def.bellyHex,
    roughness: 0.82,
    metalness: 0.0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentHex,
    roughness: 0.45,
    metalness: 0.08,
  });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xff9eb5,
    roughness: 0.55,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x221814,
    roughness: 0.25,
    metalness: 0.1,
  });
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: catId === 'sigma' ? 0xf5f5f4 : 0x473325,
    roughness: 0.5,
  });

  const hitMats = [coatMat, bellyMat];

  // Ground contact shadow (elongated along cat's body)
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.45),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);

  // --- 1. HORIZONTAL ELONGATED CHONKY CAT TORSO (NOT a round sphere!) ---
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), coatMat);
  torso.scale.set(0.92, 0.82, 1.24);
  torso.position.set(0, 0.66, -0.06);
  torso.castShadow = castShadow;
  bodyPivot.add(torso);

  // Soft fluffy chest ruff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), bellyMat);
  chest.scale.set(0.92, 0.88, 0.78);
  chest.position.set(0, 0.64, 0.56);
  chest.castShadow = castShadow;
  bodyPivot.add(chest);

  // Plump cream underbelly patch
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), bellyMat);
  belly.scale.set(0.84, 0.58, 1.05);
  belly.position.set(0, 0.45, -0.02);
  bodyPivot.add(belly);

  // Round feline haunches (back hips)
  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), coatMat);
    haunch.scale.set(0.75, 0.92, 1.08);
    haunch.position.set(side * 0.36, 0.54, -0.52);
    haunch.castShadow = castShadow;
    bodyPivot.add(haunch);
  }

  // --- 2. ARTICULATED FELINE HEAD ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.08, 0.56);
  bodyPivot.add(headGroup);

  // Sculpted wide-cheek feline cranium
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), coatMat);
  cranium.scale.set(1.12, 0.94, 0.96);
  cranium.castShadow = castShadow;
  headGroup.add(cranium);

  // Chubby cheek puffs on lower sides
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), catId === 'sigma' ? bellyMat : coatMat);
    cheek.scale.set(1.15, 0.85, 0.88);
    cheek.position.set(side * 0.34, -0.1, 0.24);
    headGroup.add(cheek);
  }

  // Dual Plump ":3" Muzzle Pads (signature cute cat silhouette!)
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), bellyMat);
    pad.scale.set(1.08, 0.85, 0.92);
    pad.position.set(side * 0.125, -0.1, 0.44);
    headGroup.add(pad);
  }
  // Tiny chin puff
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bellyMat);
  chin.position.set(0, -0.22, 0.39);
  headGroup.add(chin);

  // Glossy Inverted-Triangle Pink Cat Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.085, 3), pinkMat);
  nose.rotation.x = Math.PI * 0.55;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -0.015, 0.55);
  headGroup.add(nose);

  // 6 Fine Cat Whiskers (3 per cheek)
  const whiskerGeo = new THREE.CylinderGeometry(0.009, 0.005, 0.34, 5);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(whiskerGeo, whiskerMat);
      w.position.set(side * 0.35, -0.06 - (i - 1) * 0.055, 0.43);
      w.rotation.z = side * (Math.PI / 2 + (i - 1) * 0.18);
      w.rotation.y = side * -0.22;
      headGroup.add(w);
    }
  }

  // --- Articulated Pointed Cat Ears with Recessed Pink Inner Shells ---
  const buildEar = (side: -1 | 1): THREE.Group => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.35, 0.38, -0.02);
    earGroup.rotation.z = side * -0.28;
    earGroup.rotation.x = 0.1;

    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), coatMat);
    earOuter.scale.set(1.05, 1, 0.62);
    earOuter.rotation.y = Math.PI / 4;
    earOuter.position.y = 0.14;
    earOuter.castShadow = castShadow;
    earGroup.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), pinkMat);
    earInner.scale.set(1.0, 1, 0.45);
    earInner.rotation.y = Math.PI / 4;
    earInner.position.set(0, 0.11, 0.065);
    earGroup.add(earInner);
    return earGroup;
  };
  const leftEar = buildEar(-1);
  const rightEar = buildEar(1);
  headGroup.add(leftEar, rightEar);

  // --- Expressive Feline Eyes (Open Glossy + Happy "^ ^" Squint) ---
  const openEyes = new THREE.Group();
  headGroup.add(openEyes);

  const irisColor =
    catId === 'oren' ? 0xd97706 : catId === 'mochi' ? 0x0284c7 : catId === 'mewek' ? 0x6366f1 : 0xfacc15;
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.18, metalness: 0.05 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    // Colored iris ring
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), irisMat);
    iris.scale.set(1.0, 1.08, 0.55);
    iris.position.set(side * 0.23, 0.08, 0.43);
    openEyes.add(iris);

    // Big glossy black pupil (cute huge cat eyes!)
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), darkMat);
    pupil.scale.set(0.95, 1.05, 0.55);
    pupil.position.set(side * 0.23, 0.08, 0.465);
    openEyes.add(pupil);

    // Double sparkle highlights
    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glintMat);
    glint1.position.set(side * 0.23 + 0.035, 0.125, 0.505);
    openEyes.add(glint1);

    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), glintMat);
    glint2.position.set(side * 0.23 - 0.03, 0.04, 0.502);
    openEyes.add(glint2);
  }

  // Happy squinted "^ ^" arcs shown when petted/purring in Lobby!
  const happyEyes = new THREE.Group();
  happyEyes.visible = false;
  headGroup.add(happyEyes);
  const arcGeo = new THREE.TorusGeometry(0.105, 0.028, 8, 14, Math.PI);
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(arcGeo, darkMat);
    arc.position.set(side * 0.23, 0.05, 0.47);
    happyEyes.add(arc);
  }

  // --- 3. 4 ARTICULATED PAWS WITH PINK TOE BEANS ---
  const pawPositions: [number, number, number][] = [
    [-0.31, 0.28, 0.42],  // FL
    [0.31, 0.28, 0.42],   // FR
    [-0.34, 0.28, -0.48], // BL
    [0.34, 0.28, -0.48],  // BR
  ];
  const paws: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y, z] = pawPositions[i];
    const legGroup = new THREE.Group();
    legGroup.position.set(x, y, z);

    // Upper stubby chonky leg
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.16, 6, 10), coatMat);
    leg.position.y = -0.05;
    leg.castShadow = castShadow;
    legGroup.add(leg);

    // White "sock" paw tip
    const sock = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), bellyMat);
    sock.scale.set(1.0, 0.72, 1.18);
    sock.position.set(0, -0.17, 0.04);
    legGroup.add(sock);

    // Tiny pink toe-bean pad underneath!
    const bean = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), pinkMat);
    bean.scale.set(1.1, 0.35, 1.1);
    bean.position.set(0, -0.26, 0.04);
    legGroup.add(bean);

    bodyPivot.add(legGroup);
    paws.push(legGroup);
  }

  // --- 4. 3-SEGMENT ARTICULATED LIVING S-CURVE TAIL ---
  const tailSegments: THREE.Group[] = [];
  let parentTail: THREE.Object3D = bodyPivot;
  const segSpecs: { pos: [number, number, number]; r: number; len: number; rotX: number }[] = [
    { pos: [0, 0.72, -0.82], r: 0.115, len: 0.36, rotX: -0.65 },
    { pos: [0, 0.34, 0], r: 0.102, len: 0.36, rotX: 0.35 },
    { pos: [0, 0.34, 0], r: 0.092, len: 0.32, rotX: 0.38 },
  ];
  segSpecs.forEach((sp, idx) => {
    const g = new THREE.Group();
    g.position.set(...sp.pos);
    g.rotation.x = sp.rotX;
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(sp.r, sp.len, 6, 10),
      idx === 2 && catId !== 'oren' ? bellyMat : coatMat
    );
    mesh.position.y = sp.len * 0.5;
    mesh.castShadow = castShadow;
    g.add(mesh);
    parentTail.add(g);
    tailSegments.push(g);
    parentTail = g;
  });

  // --- 5. SIGNATURE DETAILED CAT ACCESSORIES ---
  if (catId === 'oren') {
    // Cozy red neckerchief bandana + gleaming brass jingle bell!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 10, 22), accentMat);
    collar.rotation.x = Math.PI / 2 + 0.25;
    collar.position.set(0, 0.85, 0.45);
    bodyPivot.add(collar);

    const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.3, 4), accentMat);
    triangle.rotation.x = Math.PI + 0.15;
    triangle.rotation.y = Math.PI / 4;
    triangle.position.set(0, 0.68, 0.84);
    bodyPivot.add(triangle);

    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.8 })
    );
    bell.position.set(0, 0.72, 0.88);
    bodyPivot.add(bell);
  } else if (catId === 'mochi') {
    // Pastel sky collar + tiny gold fish charm + gentle floating "?"
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.06, 10, 22), accentMat);
    collar.rotation.x = Math.PI / 2 + 0.25;
    collar.position.set(0, 0.85, 0.45);
    bodyPivot.add(collar);

    const qGroup = new THREE.Group();
    qGroup.position.set(0.48, 0.68, 0.05);
    const qMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    });
    const qHook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 16, Math.PI * 1.45), qMat);
    qHook.position.y = 0.16;
    qHook.rotation.z = -0.35;
    qGroup.add(qHook);
    const qDot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), qMat);
    qGroup.add(qDot);
    headGroup.add(qGroup);
  } else if (catId === 'mewek') {
    // Glossy sky teardrops + strapped corrugated cardboard knight shield!
    const tearMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
    });
    for (const side of [-1, 1]) {
      const tear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), tearMat);
      tear.scale.set(0.85, 1.35, 0.75);
      tear.position.set(side * 0.27, -0.05, 0.48);
      headGroup.add(tear);
    }
    const shieldMat = new THREE.MeshStandardMaterial({
      map: createCardboardTexture(),
      roughness: 0.88,
    });
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.64, 0.56), shieldMat);
    shield.position.set(-0.68, 0.68, 0.08);
    shield.rotation.z = 0.14;
    shield.castShadow = castShadow;
    bodyPivot.add(shield);

    // Cute pink ear ribbon bow
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.075, 0.025, 24, 6, 2, 3), accentMat);
    bow.position.set(0.08, 0.28, 0.06);
    rightEar.add(bow);
  } else if (catId === 'sigma') {
    // Sleek angled aviator shades with gold rims + crisp red bowtie!
    const shadeMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1, metalness: 0.65 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.85 });
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), shadeMat);
      lens.position.set(side * 0.2, 0.09, 0.52);
      lens.rotation.z = side * -0.07;
      headGroup.add(lens);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.055), goldMat);
      rim.position.set(side * 0.2, 0.16, 0.52);
      rim.rotation.z = side * -0.07;
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), goldMat);
    bridge.position.set(0, 0.12, 0.525);
    headGroup.add(bridge);

    const bowMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 });
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), bowMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.1, 0.72, 0.88);
    const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), bowMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.1, 0.72, 0.88);
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), goldMat);
    bowKnot.position.set(0, 0.72, 0.89);
    bodyPivot.add(bowL, bowR, bowKnot);
  }

  // Translucent Bubble Shield (visible when shield > 0)
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 20, 16),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.28,
      roughness: 0.1,
    })
  );
  shieldBubble.position.set(0, 0.76, 0.05);
  shieldBubble.visible = false;
  root.add(shieldBubble);

  // Golden Zoomies Fever Ground Ring (visible during Hyper Zoomies!)
  const zoomiesAura = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.38, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  zoomiesAura.rotation.x = -Math.PI / 2;
  zoomiesAura.position.y = 0.07;
  zoomiesAura.visible = false;
  root.add(zoomiesAura);

  return {
    root,
    bodyPivot,
    headGroup,
    leftEar,
    rightEar,
    tailSegments,
    paws,
    openEyes,
    happyEyes,
    shieldBubble,
    zoomiesAura,
    hitMats,
    shadowMesh,
  };
}

// ============================================================================
// MINI-KITTEN FOLLOWER (Chubby Tiny Feline)
// ============================================================================

export function createMiniKittenMesh(coatHex: number, shadowTex: THREE.CanvasTexture): {
  root: THREE.Group;
  body: THREE.Group;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.82),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const mat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.7 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.8 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff9eb5, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.25 });

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), mat);
  torso.scale.set(0.95, 0.82, 1.18);
  torso.position.set(0, 0.24, -0.02);
  body.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), mat);
  head.scale.set(1.08, 0.95, 0.95);
  head.position.set(0, 0.44, 0.2);
  body.add(head);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.19, 4), mat);
    ear.position.set(side * 0.14, 0.62, 0.18);
    ear.rotation.z = side * -0.25;
    body.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), darkMat);
    eye.position.set(side * 0.09, 0.46, 0.41);
    body.add(eye);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), creamMat);
    paw.position.set(side * 0.12, 0.07, 0.16);
    body.add(paw);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), pinkMat);
  nose.position.set(0, 0.41, 0.43);
  body.add(nose);

  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 4, 8), mat);
  tail.position.set(0, 0.34, -0.32);
  tail.rotation.x = -0.5;
  body.add(tail);

  return { root, body };
}

// ============================================================================
// 3D FISH PROJECTILE & WOVEN YARN BALL & BREAKABLE GOLDEN TUNA CRATE
// ============================================================================

export function createTunaProjectileMesh(): THREE.Group {
  const g = new THREE.Group();
  const fishMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.25,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.2,
    roughness: 0.4,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), fishMat);
  body.scale.set(0.65, 0.82, 1.55);
  g.add(body);

  const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.28, 3), finMat);
  tailFin.rotation.x = Math.PI / 2;
  tailFin.scale.set(0.35, 1, 1);
  tailFin.position.set(0, 0, -0.38);
  g.add(tailFin);

  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 3), finMat);
  dorsal.scale.set(0.35, 1, 1);
  dorsal.position.set(0, 0.18, -0.02);
  g.add(dorsal);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
    eye.position.set(side * 0.11, 0.04, 0.18);
    g.add(eye);
  }
  return g;
}

export function createBreakableCrateMesh(
  cardboardTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  g.add(shadow);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.82, 0.95),
    new THREE.MeshStandardMaterial({ map: cardboardTex, roughness: 0.85 })
  );
  box.position.y = 0.42;
  box.castShadow = castShadow;
  g.add(box);

  // Golden cross ribbon + bow on top so players spot breakable loot instantly!
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.3,
  });
  const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.85, 0.16), ribbonMat);
  ribA.position.y = 0.42;
  const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.99), ribbonMat);
  ribB.position.y = 0.42;
  const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.045, 24, 6, 2, 3), ribbonMat);
  bow.position.y = 0.92;
  g.add(ribA, ribB, bow);

  // Subtle glowing ground halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  g.add(halo);

  return g;
}

// ============================================================================
// DETAILED CHARACTERFUL 3D ENEMIES
// ============================================================================

export interface EnemyRig {
  root: THREE.Group;
  body: THREE.Group;
  hitMats: THREE.MeshStandardMaterial[];
  wings?: THREE.Mesh[];
  crown?: THREE.Object3D;
  hose?: THREE.Group;
}

export function createEnemyMesh(
  kind: 'rat' | 'dog' | 'roach' | 'vacuum_boss',
  shadowTex: THREE.CanvasTexture,
  castShadow: boolean
): EnemyRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const hitMats: THREE.MeshStandardMaterial[] = [];

  const shadowSize =
    kind === 'vacuum_boss' ? 4.4 : kind === 'dog' ? 1.85 : kind === 'roach' ? 1.15 : 1.25;
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowSize, shadowSize),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  if (kind === 'rat') {
    // Cheeky Alley Rat with pointed snout, big pink-lined ears, red rogue bandana & long pink tail
    const fur = new THREE.MeshStandardMaterial({ color: 0x71717a, roughness: 0.82 });
    const belly = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, roughness: 0.85 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.55 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25 });
    hitMats.push(fur);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), fur);
    torso.scale.set(0.85, 0.78, 1.32);
    torso.position.set(0, 0.32, -0.05);
    torso.castShadow = castShadow;
    body.add(torso);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), belly);
    chest.position.set(0, 0.24, 0.1);
    body.add(chest);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 10), fur);
    snout.rotation.x = Math.PI / 2 + 0.12;
    snout.position.set(0, 0.34, 0.48);
    body.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), pink);
    nose.position.set(0, 0.32, 0.7);
    body.add(nose);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 14), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.33, 0.22);
    body.add(scarf);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), fur);
      ear.rotation.x = Math.PI / 2;
      ear.rotation.z = side * 0.25;
      ear.position.set(side * 0.22, 0.55, 0.22);
      body.add(ear);

      const earIn = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 10), pink);
      earIn.rotation.x = Math.PI / 2;
      earIn.rotation.z = side * 0.25;
      earIn.position.set(side * 0.22, 0.55, 0.235);
      body.add(earIn);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), dark);
      eye.position.set(side * 0.13, 0.42, 0.44);
      body.add(eye);
    }

    // Long curved pink rat tail
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 6, 14, Math.PI * 0.9), pink);
    tail.rotation.y = Math.PI / 2;
    tail.rotation.z = 0.4;
    tail.position.set(0, 0.24, -0.58);
    body.add(tail);

    return { root, body, hitMats };
  }

  if (kind === 'roach') {
    // Glossy Flying Cockroach with rapid-buzzing translucent wings & sweeping antennae
    const shell = new THREE.MeshStandardMaterial({ color: 0x5c240c, roughness: 0.24, metalness: 0.28 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.2,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c0d07, roughness: 0.4 });
    hitMats.push(shell);

    const carapace = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.44, 6, 12), shell);
    carapace.rotation.x = Math.PI / 2;
    carapace.scale.set(1.1, 1, 0.58);
    carapace.position.set(0, 0.48, 0);
    carapace.castShadow = castShadow;
    body.add(carapace);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), dark);
    head.position.set(0, 0.46, 0.36);
    body.add(head);

    const wings: THREE.Mesh[] = [];
    const antGeo = new THREE.CylinderGeometry(0.012, 0.008, 0.46, 5);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.24), wingMat);
      wing.position.set(side * 0.28, 0.62, -0.02);
      wing.rotation.x = -Math.PI / 2 + 0.2;
      wing.rotation.y = side * -0.25;
      body.add(wing);
      wings.push(wing);

      const ant = new THREE.Mesh(antGeo, dark);
      ant.position.set(side * 0.12, 0.56, 0.56);
      ant.rotation.x = 1.05;
      ant.rotation.z = side * -0.45;
      body.add(ant);
    }
    return { root, body, hitMats, wings };
  }

  if (kind === 'dog') {
    // Grumpy Neighborhood Bulldog with floppy ears, underbite tusks & spiked red leather collar
    const fur = new THREE.MeshStandardMaterial({ color: 0x9a5b32, roughness: 0.8 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.78 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const studMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.22, metalness: 0.85 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x181412, roughness: 0.25 });
    hitMats.push(fur);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.64, 1.12), fur);
    torso.position.set(0, 0.58, -0.05);
    torso.castShadow = castShadow;
    body.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.58, 0.62), fur);
    head.position.set(0, 0.94, 0.52);
    head.castShadow = castShadow;
    body.add(head);

    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.24), snoutMat);
    muzzle.position.set(0, 0.82, 0.86);
    body.add(muzzle);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), dark);
    nose.position.set(0, 0.91, 0.98);
    body.add(nose);

    // Cute grumpy underbite tusks & angry brows
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 5), whiteMat);
      tusk.position.set(side * 0.13, 0.77, 0.95);
      body.add(tusk);

      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.24), snoutMat);
      ear.position.set(side * 0.38, 0.98, 0.48);
      ear.rotation.z = side * -0.18;
      body.add(ear);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), dark);
      eye.position.set(side * 0.18, 1.02, 0.83);
      body.add(eye);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), snoutMat);
      brow.position.set(side * 0.18, 1.1, 0.84);
      brow.rotation.z = side * -0.35;
      body.add(brow);
    }

    // Spiked collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 8, 16), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.78, 0.34);
    body.add(collar);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 5), studMat);
      stud.position.set(Math.cos(a) * 0.42, 0.78, 0.34 + Math.sin(a) * 0.42);
      stud.rotation.z = -a - Math.PI / 2;
      body.add(stud);
    }

    // 4 Sturdy Legs
    for (const [lx, lz] of [[-0.28, 0.34], [0.28, 0.34], [-0.28, -0.44], [0.28, -0.44]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.4, 8), fur);
      leg.position.set(lx, 0.2, lz);
      body.add(leg);
    }
    return { root, body, hitMats };
  }

  // --- BOSS: RAJA VACUUM (Towering Crimson Chrome Canister + Flexible Hose + Crown) ---
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.28, metalness: 0.45 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const eyeGlow = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.82 });
  hitMats.push(crimsonMat);

  // Chunky wheeled base + side bumpers
  const chassis = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.55, 0.56, 20), rubberMat);
  chassis.position.y = 0.42;
  chassis.castShadow = castShadow;
  body.add(chassis);

  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.26, 16), rubberMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.48, 0.45, -0.2);
    body.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.29, 12), chromeMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(side * 1.48, 0.45, -0.2);
    body.add(hub);
  }

  // Glossy crimson canister body + metallic chrome bands
  const canister = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 1.75, 22), crimsonMat);
  canister.position.y = 1.48;
  canister.castShadow = castShadow;
  body.add(canister);

  const chromeRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.08, 10, 24), chromeMat);
  chromeRing.rotation.x = Math.PI / 2;
  chromeRing.position.y = 1.9;
  body.add(chromeRing);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), chromeMat);
  dome.position.y = 2.34;
  dome.castShadow = castShadow;
  body.add(dome);

  // Angry glowing headlight eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), eyeGlow);
    eye.position.set(side * 0.48, 1.85, 1.12);
    body.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.22), rubberMat);
    brow.position.set(side * 0.48, 2.12, 1.14);
    brow.rotation.z = side * -0.32;
    body.add(brow);
  }

  // Articulated Ribbed Suction Hose + Wide Floor Nozzle in front!
  const hose = new THREE.Group();
  hose.position.set(0, 1.25, 1.18);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 14), i % 2 === 0 ? rubberMat : chromeMat);
    ring.position.set(0, -i * 0.15, i * 0.22);
    ring.rotation.x = 0.55;
    hose.add(ring);
  }
  const nozzle = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.46), chromeMat);
  nozzle.position.set(0, -0.96, 1.38);
  hose.add(nozzle);
  body.add(hose);

  // Spinning Jeweled Golden Crown on top!
  const crown = new THREE.Group();
  crown.position.y = 3.62;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 0.34, 8), goldMat);
  crown.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 4), goldMat);
    spike.position.set(Math.cos(a) * 0.48, 0.32, Math.sin(a) * 0.48);
    crown.add(spike);
  }
  body.add(crown);

  return { root, body, hitMats, crown, hose };
}

// ============================================================================
// COZY GOLDEN HOUR COURTYARD DIORAMA & MICRO-DETAILED PROPS
// ============================================================================

export interface AnimatedWorldProp {
  obj: THREE.Object3D;
  kind: 'sway' | 'sign' | 'petal';
  phase: number;
  baseY?: number;
  speed?: number;
}

export interface WorldHandle {
  group: THREE.Group;
  animatedProps: AnimatedWorldProp[];
}

export function createArenaWorld(
  arenaRadius: number,
  maxAniso: number,
  castShadow: boolean
): WorldHandle {
  const group = new THREE.Group();
  const animatedProps: AnimatedWorldProp[] = [];

  const woodTex = createWoodPlankTexture();
  const awningTex = createAwningStripeTexture();
  const cardboardTex = createCardboardTexture();
  const warmGlowTex = createWarmGlowTexture();

  // Shared high-craft materials
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.45, metalness: 0.65 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xc9643b, roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.95 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.88 });
  const lampGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfff4c2,
    emissive: 0xffb347,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // --- 1. SEAMLESS GOLDEN MEADOW + WARM TERRACOTTA COURTYARD ---
  const meadow = new THREE.Mesh(
    new THREE.CircleGeometry(140, 48),
    new THREE.MeshStandardMaterial({ map: createMeadowGrassTexture(maxAniso), roughness: 0.94 })
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.05;
  meadow.receiveShadow = true;
  group.add(meadow);

  const courtyard = new THREE.Mesh(
    new THREE.CircleGeometry(arenaRadius + 0.5, 56),
    new THREE.MeshStandardMaterial({ map: createGoldenCourtyardTexture(maxAniso), roughness: 0.86 })
  );
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = 0.0;
  courtyard.receiveShadow = true;
  group.add(courtyard);

  // Central Inlaid Stone Paw Medallion (right under the Lobby cat!)
  const medallion = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 36),
    new THREE.MeshStandardMaterial({
      map: createPawMedallionTexture(maxAniso),
      roughness: 0.82,
      transparent: true,
    })
  );
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.y = 0.012;
  medallion.receiveShadow = true;
  group.add(medallion);

  // Bevelled Stone Curb Border around Courtyard
  const curb = new THREE.Mesh(
    new THREE.TorusGeometry(arenaRadius + 0.55, 0.34, 10, 64),
    stoneMat
  );
  curb.rotation.x = Math.PI / 2;
  curb.position.y = 0.14;
  curb.receiveShadow = true;
  group.add(curb);

  // --- 2. WOODEN PICKET GARDEN FENCE WITH STONE PILLARS ---
  const fenceR = arenaRadius + 1.35;
  const fenceCount = 36;
  const postGeo = new THREE.BoxGeometry(0.18, 1.05, 0.14);
  const railGeo = new THREE.BoxGeometry(2.3, 0.11, 0.09);

  for (let i = 0; i < fenceCount; i++) {
    // Leave open scenic entrance gap near the Cat Café at north-west
    if (i === 26 || i === 27 || i === 28) continue;
    const a = (i / fenceCount) * Math.PI * 2;
    const x = Math.cos(a) * fenceR;
    const z = Math.sin(a) * fenceR;

    const seg = new THREE.Group();
    seg.position.set(x, 0, z);
    seg.rotation.y = -a + Math.PI / 2;

    if (i % 4 === 0) {
      // Sculpted stone pillar with cap!
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.35, 0.56), stoneMat);
      pillar.position.y = 0.67;
      pillar.castShadow = castShadow;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), terracottaMat);
      cap.position.y = 1.4;
      seg.add(pillar, cap);
    } else {
      for (const px of [-0.55, 0, 0.55]) {
        const picket = new THREE.Mesh(postGeo, creamWallMat);
        picket.position.set(px, 0.52, 0);
        picket.castShadow = castShadow;
        seg.add(picket);
      }
    }
    const rTop = new THREE.Mesh(railGeo, woodMat);
    rTop.position.set(0, 0.82, 0);
    const rBot = new THREE.Mesh(railGeo, woodMat);
    rBot.position.set(0, 0.34, 0);
    seg.add(rTop, rBot);
    group.add(seg);
  }

  // --- 3. HERO LANDMARK: COZY NEIGHBORHOOD CAT CAFÉ / WARUNG KUCING ---
  const cafe = new THREE.Group();
  cafe.position.set(-8.5, 0, -arenaRadius - 2.2);
  cafe.rotation.y = 0.32;

  // Main plaster wall + warm wood wainscot base
  const cafeBody = new THREE.Mesh(new THREE.BoxGeometry(7.6, 4.2, 4.4), creamWallMat);
  cafeBody.position.y = 2.1;
  cafeBody.castShadow = castShadow;
  cafe.add(cafeBody);

  const cafeBase = new THREE.Mesh(new THREE.BoxGeometry(7.72, 1.25, 4.52), woodMat);
  cafeBase.position.y = 0.62;
  cafe.add(cafeBase);

  // Pitched Terracotta Shingle Roof + overhang trim
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 4), terracottaMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.18, 1, 0.82);
  roof.position.y = 5.2;
  roof.castShadow = castShadow;
  cafe.add(roof);

  // Warm Glowing Café Window + Wood Mullions
  const windowGlow = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.45, 0.14), lampGlassMat);
  windowGlow.position.set(-0.8, 2.25, 2.2);
  cafe.add(windowGlow);
  for (const mx of [-2.48, -0.8, 0.88]) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.2), darkWoodMat);
    mullion.position.set(mx, 2.25, 2.22);
    cafe.add(mullion);
  }

  // Outdoor Wooden Serving Counter + Ceramic Milk Bowls & Fish Tins!
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.85), woodMat);
  counter.position.set(-0.8, 1.38, 2.55);
  cafe.add(counter);

  const bowlMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 });
  const milkMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  for (const bx of [-1.7, -0.3]) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.16, 12), bowlMat);
    bowl.position.set(bx, 1.52, 2.6);
    const milk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12), milkMat);
    milk.position.set(bx, 1.59, 2.6);
    cafe.add(bowl, milk);
  }

  // Striped Fabric Awning with Scalloped Valance
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 0.16, 2.2),
    new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.85 })
  );
  awning.position.set(0, 3.35, 3.05);
  awning.rotation.x = 0.26;
  awning.castShadow = castShadow;
  cafe.add(awning);

  // Hanging Warm Paper Lanterns under Awning
  for (const lx of [-2.4, 0, 2.4]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 5), ironMat);
    cord.position.set(lx, 2.95, 3.85);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lampGlassMat);
    lantern.scale.set(1, 1.25, 1);
    lantern.position.set(lx, 2.65, 3.85);
    cafe.add(cord, lantern);
  }

  // Swinging Hanging Wooden Fish-Sign on Side Iron Bracket!
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), ironMat);
  bracket.position.set(4.3, 3.15, 1.4);
  cafe.add(bracket);
  const signPivot = new THREE.Group();
  signPivot.position.set(4.65, 3.1, 1.4);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 0.08), woodMat);
  signBoard.position.y = -0.36;
  const signFish = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf58529, roughness: 0.4 })
  );
  signFish.scale.set(1.4, 0.75, 0.35);
  signFish.position.set(0, -0.36, 0.05);
  signPivot.add(signBoard, signFish);
  cafe.add(signPivot);
  animatedProps.push({ obj: signPivot, kind: 'sign', phase: 0.4 });

  group.add(cafe);

  // --- 4. DETAILED SLATTED WOOD & CAST-IRON PARK BENCHES (4 around courtyard) ---
  const benchAngles = [0.62, 2.18, 3.72, 5.42];
  const cushionColors = [0xf59e0b, 0xec4899, 0x38bdf8, 0xef4444];
  benchAngles.forEach((a, idx) => {
    const bench = new THREE.Group();
    const r = arenaRadius - 0.65;
    bench.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    bench.rotation.y = -a - Math.PI / 2;

    // 3 Separate Seat Slats + 2 Backrest Slats (real craftsmanship, not 1 block!)
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.22), woodMat);
      slat.position.set(0, 0.52, -0.24 + s * 0.25);
      slat.castShadow = castShadow;
      bench.add(slat);
    }
    for (let b = 0; b < 2; b++) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.08), woodMat);
      back.position.set(0, 0.84 + b * 0.26, -0.36 - b * 0.04);
      back.rotation.x = -0.15;
      back.castShadow = castShadow;
      bench.add(back);
    }
    // Cast-iron legs & curved armrests
    for (const side of [-1.05, 1.05]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), ironMat);
      legF.position.set(side, 0.26, 0.24);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.16, 0.1), ironMat);
      legB.position.set(side, 0.58, -0.34);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.68), ironMat);
      arm.position.set(side, 0.72, -0.04);
      bench.add(legF, legB, arm);
    }
    // Cozy knitted cat cushion resting on one end of the bench
    const cushion = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.38, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: cushionColors[idx % cushionColors.length], roughness: 0.9 })
    );
    cushion.position.set(0.62, 0.62, 0.02);
    bench.add(cushion);

    group.add(bench);
  });

  // --- 5. ORNATE GOLDEN-HOUR STREET LAMPS (6 around perimeter with warm glow pools) ---
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.28;
    const r = arenaRadius + 0.85;
    const lamp = new THREE.Group();
    lamp.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    lamp.rotation.y = -a + Math.PI;

    // Stepped cast-iron plinth + fluted shaft
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.65, 8), ironMat);
    plinth.position.y = 0.32;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 3.8, 10), ironMat);
    pole.position.y = 2.4;
    pole.castShadow = castShadow;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.09, 0.09), ironMat);
    arm.position.set(0.38, 4.25, 0);

    // 4-Pane Lantern Housing + Glowing Glass + Finial Roof
    const housingBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 6), ironMat);
    housingBase.position.set(0.75, 3.68, 0);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.44, 6), lampGlassMat);
    glass.position.set(0.75, 3.96, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 6), ironMat);
    cap.position.set(0.75, 4.3, 0);

    // Warm golden pool of light painted gently on the courtyard tiles beneath!
    const glowPool = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({
        map: warmGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glowPool.rotation.x = -Math.PI / 2;
    glowPool.position.set(0.9, 0.025, 0);

    lamp.add(plinth, pole, arm, housingBase, glass, cap, glowPool);
    group.add(lamp);
  }

  // --- 6. DETAILED TERRACOTTA FLOWER PLANTERS (Rolled rim + soil + layered leaves + swaying blooms!) ---
  const flowerColors = [0xfef08a, 0xff7a90, 0xfb923c, 0xc084fc];
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x4d8b31, roughness: 0.78 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x70ab42, roughness: 0.76 });

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.12;
    const r = arenaRadius + (i % 2 === 0 ? -0.15 : 0.75);
    const planter = new THREE.Group();
    planter.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);

    // Tapered glazed terracotta pot + thick rolled rim collar + recessed soil
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 0.62, 14), terracottaMat);
    pot.position.y = 0.31;
    pot.castShadow = castShadow;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 8, 16), terracottaMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.61;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 12), soilMat);
    soil.position.y = 0.56;
    planter.add(pot, rim, soil);

    // Swaying Foliage Crown (arching blades + multi-petal flowers)
    const foliage = new THREE.Group();
    foliage.position.y = 0.58;
    for (let l = 0; l < 6; l++) {
      const la = (l / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), l % 2 === 0 ? leafMatA : leafMatB);
      leaf.scale.set(0.65, 0.32, 1.45);
      leaf.position.set(Math.cos(la) * 0.28, 0.12 + (l % 2) * 0.08, Math.sin(la) * 0.28);
      leaf.rotation.y = -la;
      leaf.rotation.x = -0.3;
      foliage.add(leaf);
    }
    // 3 Detailed Multi-Petal Blossoms on thin stems
    const blossomMat = new THREE.MeshStandardMaterial({
      color: flowerColors[i % flowerColors.length],
      roughness: 0.55,
    });
    const centerMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
    for (let f = 0; f < 3; f++) {
      const fa = f * 2.1 + i;
      const fx = Math.cos(fa) * 0.19;
      const fz = Math.sin(fa) * 0.19;
      const fh = 0.34 + f * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, fh, 5), leafMatA);
      stem.position.set(fx, fh * 0.5, fz);
      foliage.add(stem);

      const bloom = new THREE.Group();
      bloom.position.set(fx, fh, fz);
      const center = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), centerMat);
      bloom.add(center);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), blossomMat);
        petal.scale.set(1.1, 0.38, 0.75);
        petal.position.set(Math.cos(pa) * 0.1, 0, Math.sin(pa) * 0.1);
        petal.rotation.y = -pa;
        bloom.add(petal);
      }
      foliage.add(bloom);
    }

    planter.add(foliage);
    animatedProps.push({ obj: foliage, kind: 'sway', phase: i * 0.9 });
    group.add(planter);
  }

  // --- 7. STACKED CARDBOARD CAT FORTS (Outside Rim Storytelling Props) ---
  const fortAngles = [1.45, 4.72];
  const boxMat = new THREE.MeshStandardMaterial({ map: cardboardTex, roughness: 0.88 });
  const doorwayMat = new THREE.MeshStandardMaterial({ color: 0x2a180d, roughness: 0.95 });
  for (const fa of fortAngles) {
    const fort = new THREE.Group();
    const r = arenaRadius + 2.4;
    fort.position.set(Math.cos(fa) * r, 0, Math.sin(fa) * r);
    fort.rotation.y = -fa - Math.PI / 2;

    const bigBox = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 1.55), boxMat);
    bigBox.position.y = 0.68;
    bigBox.castShadow = castShadow;
    const archDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12, 1, false, 0, Math.PI), doorwayMat);
    archDoor.rotation.z = Math.PI / 2;
    archDoor.rotation.y = Math.PI / 2;
    archDoor.position.set(0, 0.44, 0.76);
    const topBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 1.05), boxMat);
    topBox.position.set(0.22, 1.78, -0.08);
    topBox.rotation.y = 0.24;
    topBox.castShadow = castShadow;
    fort.add(bigBox, archDoor, topBox);
    group.add(fort);
  }

  // --- 8. GOLDEN-HOUR MULTI-CANOPY TREES & COZY SUNSET COTTAGES ---
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.9 });
  const canopySunMat = new THREE.MeshStandardMaterial({ color: 0x89b848, roughness: 0.84 });
  const canopyMidMat = new THREE.MeshStandardMaterial({ color: 0x5d943c, roughness: 0.86 });
  const canopyWarmMat = new THREE.MeshStandardMaterial({ color: 0xd99b38, roughness: 0.84 }); // autumn-golden accent trees!

  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.14;
    const dist = arenaRadius + 5.4 + (i % 3) * 3.8;
    const tree = new THREE.Group();
    tree.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    const sc = 0.95 + (i % 3) * 0.26;
    tree.scale.setScalar(sc);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 2.7, 8), trunkMat);
    trunk.position.y = 1.35;
    trunk.castShadow = castShadow;
    tree.add(trunk);

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 3.0;
    const mainMat = i % 4 === 0 ? canopyWarmMat : canopySunMat;
    const puffs: [number, number, number, number, THREE.Material][] = [
      [0, 0.4, 0, 1.65, mainMat],
      [-0.95, -0.15, 0.45, 1.2, canopyMidMat],
      [0.95, -0.1, -0.35, 1.25, mainMat],
      [0.15, 1.25, 0.1, 1.1, mainMat],
    ];
    for (const [px, py, pz, pr, pm] of puffs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), pm);
      puff.position.set(px, py, pz);
      puff.castShadow = castShadow;
      crownGroup.add(puff);
    }
    tree.add(crownGroup);
    animatedProps.push({ obj: crownGroup, kind: 'sway', phase: i * 1.1 });
    group.add(tree);
  }

  // Cozy Sunset Cottages on the Horizon (Warm lit windows, terracotta roofs & chimneys)
  const roofPalette = [0xc95b3c, 0xd97736, 0x4b778d, 0xb8524b];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.45;
    const dist = arenaRadius + 13.5;
    const house = new THREE.Group();
    house.position.set(Math.cos(a) * dist, 0, Math.sin(a) * dist);
    house.lookAt(0, 0, 0);

    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.6, 5.4), creamWallMat);
    walls.position.y = 2.3;
    const hRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.4, 2.8, 4),
      new THREE.MeshStandardMaterial({ color: roofPalette[i % roofPalette.length], roughness: 0.78 })
    );
    hRoof.rotation.y = Math.PI / 4;
    hRoof.position.y = 5.95;
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.9, 0.85), terracottaMat);
    chimney.position.set(1.6, 5.7, -0.6);

    // Warm golden glowing evening windows
    for (const wx of [-1.5, 1.5]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.14), lampGlassMat);
      win.position.set(wx, 2.65, 2.72);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 0.3), darkWoodMat);
      sill.position.set(wx, 1.98, 2.76);
      house.add(win, sill);
    }
    house.add(walls, hRoof, chimney);
    group.add(house);
  }

  // --- 9. DRIFTING GOLDEN-HOUR PETALS & WARM SUN MOTES ---
  const petalGeo = new THREE.PlaneGeometry(0.24, 0.16);
  const petalMats = [
    new THREE.MeshBasicMaterial({ color: 0xffe4b5, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }),
    new THREE.MeshBasicMaterial({ color: 0xffc8d6, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
  ];
  for (let i = 0; i < 36; i++) {
    const petal = new THREE.Mesh(petalGeo, petalMats[i % petalMats.length]);
    const pr = Math.random() * (arenaRadius + 2);
    const pa = Math.random() * Math.PI * 2;
    const py = 1.4 + Math.random() * 5.2;
    petal.position.set(Math.cos(pa) * pr, py, Math.sin(pa) * pr);
    group.add(petal);
    animatedProps.push({
      obj: petal,
      kind: 'petal',
      phase: Math.random() * Math.PI * 2,
      baseY: py,
      speed: 0.45 + Math.random() * 0.55,
    });
  }

  return { group, animatedProps };
}
