import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CATS_3D, WEAPONS_3D } from './data';
import {
  AnimatedWorldProp,
  CatRig,
  createArenaWorld,
  createBreakableCrateMesh,
  createCardboardTexture,
  createChonkyCatMesh,
  createContactShadowTexture,
  createEnemyMesh,
  createMiniKittenMesh,
  createTunaProjectileMesh,
  createYarnTexture,
  EnemyRig,
} from './models';
import { sound3D } from './sound';
import {
  CatId,
  FloatingDamageEvent,
  GameMode,
  HudSnapshot,
  MetaProgress,
  WeaponId,
} from './types';

const ARENA_RADIUS = 25;

// Pre-allocated scratch vectors (Zero GC inside render loop!)
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

interface EnemyEntity {
  id: number;
  kind: 'rat' | 'dog' | 'roach' | 'vacuum_boss';
  rig: EnemyRig;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  radius: number;
  hitFlash: number;
  squashTimer: number;
  walkPhase: number;
  bossChargeState?: 'chase' | 'telegraph' | 'lunge';
  bossTimer?: number;
  bossTargetX?: number;
  bossTargetZ?: number;
  telegraphRing?: THREE.Mesh;
}

interface CrateEntity {
  mesh: THREE.Group;
  x: number;
  z: number;
  hp: number;
  phase: number;
}

interface ProjectileEntity {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  pierce: number;
  trailCd: number;
}

interface PickupEntity {
  kind: 'xp' | 'fish' | 'gem' | 'heart';
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vy: number;
  z: number;
  value: number;
  magnetized: boolean;
}

interface FallingBoxEntity {
  mesh: THREE.Mesh;
  shadowRing: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  damage: number;
  radius: number;
}

interface ShockRingEntity {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface LightningEntity {
  group: THREE.Group;
  age: number;
}

interface ParticleEntity {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
}

interface KittenEntity {
  root: THREE.Group;
  body: THREE.Group;
  x: number;
  z: number;
  attackCd: number;
  phase: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onLevelUp: (options: WeaponId[]) => void;
  onPlayerDown: (
    canRevive: boolean,
    summary: { elapsed: number; kills: number; fishRun: number; gemsRun: number; level: number }
  ) => void;
  onDamagePopup: (ev: FloatingDamageEvent) => void;
}

export class OrenGame3DEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private shadowTex: THREE.CanvasTexture;
  private cardboardTex: THREE.CanvasTexture;
  private worldProps: AnimatedWorldProp[] = [];

  private frameId = 0;
  private disposed = false;
  private lastNow = performance.now();
  private hudThrottle = 0;
  private worldClock = 0;
  private nextPopupId = 1;
  private popupBudget = 0;

  // Game Mode & Meta
  private mode: GameMode = 'LOBBY';
  private meta: MetaProgress;
  private activeCatId: CatId;

  // Player state
  private catRig!: CatRig;
  private px = 0;
  private pz = 0;
  private facingAngle = 0;
  private walkPhase = 0;
  private blinkTimer = 2.4;
  private earTwitchTimer = 3.1;
  private petHappyTimer = 0;
  private hp = 115;
  private maxHp = 115;
  private shield = 0;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private reviveUsed = false;

  // Roll / Zoomies Dash & Fever Mode
  private rollTimer = 0;
  private rollCooldown = 0;
  private rollMaxCooldown = 2.5;
  private rollDirX = 0;
  private rollDirZ = 1;
  private zoomiesMeter = 0; // 0..100
  private zoomiesTimer = 0; // >0 = Hyper Zoomies active!
  private zoomiesTrailCd = 0;

  // Progression within run
  private xp = 0;
  private xpNeeded = 20;
  private level = 1;
  private elapsed = 0;
  private kills = 0;
  private fishRun = 0;
  private gemsRun = 0;
  private weapons: Partial<Record<WeaponId, number>> = { tuna_spit: 1, yarn_orbit: 1 };

  // Spawners & Timers
  private nextEnemyId = 1;
  private spawnTimer = 0;
  private crateTimer = 8;
  private spitTimer = 0;
  private boxTimer = 0;
  private thunderTimer = 0;
  private nextBossAt = 45;
  private bossWarnTimer = 0;
  private bossWaveCount = 0;
  private yarnAngle = 0;
  private yarnHitCooldowns = new Map<number, number>();
  private shakeIntensity = 0;

  // Entities
  private enemies: EnemyEntity[] = [];
  private crates: CrateEntity[] = [];
  private projectiles: ProjectileEntity[] = [];
  private pickups: PickupEntity[] = [];
  private fallingBoxes: FallingBoxEntity[] = [];
  private shockRings: ShockRingEntity[] = [];
  private lightnings: LightningEntity[] = [];
  private particles: ParticleEntity[] = [];
  private yarnMeshes: THREE.Mesh[] = [];
  private kittens: KittenEntity[] = [];

  // Shared Reusable Geometries & Materials
  private yarnGeo = new THREE.SphereGeometry(0.42, 16, 14);
  private pickupGeo = new THREE.OctahedronGeometry(0.27, 0);
  private coinGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12);
  private particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
  private boxDropGeo = new THREE.BoxGeometry(1.75, 1.5, 1.75);

  // Input state
  private keys = new Set<string>();
  private joyX = 0;
  private joyZ = 0;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;

  constructor(container: HTMLElement, initialMeta: MetaProgress, callbacks: EngineCallbacks) {
    this.container = container;
    this.meta = initialMeta;
    this.activeCatId = initialMeta.selectedCat;
    this.callbacks = callbacks;

    // Detect software WebGL cleanly
    this.isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      const ren = dbg && gl ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      this.isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(ren);
    } catch {
      this.isSoftwareGl = false;
    }

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isSoftwareGl ? 1 : 2));
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Golden Hour Cozy Scene + Sunset Horizon Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf8cf9b);
    this.scene.fog = new THREE.Fog(0xf6c58b, 38, 96);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      43,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.5,
      160
    );
    this.camera.position.set(0, 2.75, 5.6);
    this.camera.lookAt(0, 0.85, 0);

    // Golden Hour 3-Point Outdoor Lighting Rig (Warm Sunset Key + Cool Lavender Rim)
    const hemi = new THREE.HemisphereLight(0xffe5c2, 0x9c6a49, 0.98);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffe0a3, 1.75);
    this.keyLight.position.set(16, 20, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    const sd = 22;
    this.keyLight.shadow.camera.left = -sd;
    this.keyLight.shadow.camera.right = sd;
    this.keyLight.shadow.camera.top = sd;
    this.keyLight.shadow.camera.bottom = -sd;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 65;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    const rimLight = new THREE.DirectionalLight(0xa5b4fc, 0.58);
    rimLight.position.set(-15, 11, -16);
    this.scene.add(rimLight);

    // Build Cozy Golden Hour Courtyard Diorama
    this.shadowTex = createContactShadowTexture();
    this.cardboardTex = createCardboardTexture();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const world = createArenaWorld(ARENA_RADIUS, maxAniso, !this.isSoftwareGl);
    this.scene.add(world.group);
    this.worldProps = world.animatedProps;

    // Build initial hero cat
    this.mountHeroCat(this.activeCatId);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    this.boundKeyDown = (e) => {
      const code = e.code;
      this.keys.add(code);
      if (
        this.mode === 'PLAYING' &&
        (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight')
      ) {
        e.preventDefault();
        this.triggerRoll();
      }
    };
    this.boundKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this.boundResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = Math.max(1, this.container.clientHeight || window.innerHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);

    this.lastNow = performance.now();
    this.scheduleNextFrame();
  }

  private mountHeroCat(catId: CatId) {
    if (this.catRig) {
      this.scene.remove(this.catRig.root);
    }
    this.activeCatId = catId;
    this.catRig = createChonkyCatMesh(catId, this.shadowTex, !this.isSoftwareGl);
    this.catRig.root.position.set(this.px, 0, this.pz);
    this.catRig.root.rotation.y = this.facingAngle;
    this.scene.add(this.catRig.root);
  }

  public syncMeta(meta: MetaProgress) {
    this.meta = meta;
  }

  // Lets Lobby `< >` preview ANY cat (including locked ones!) live on the 3D stage
  public setPreviewCat(catId: CatId) {
    if (this.mode !== 'LOBBY') return;
    if (catId !== this.activeCatId) {
      this.mountHeroCat(catId);
    }
    this.petHappyTimer = 0.85;
    sound3D.meow(catId === 'mewek' ? 1.2 : catId === 'sigma' ? 0.84 : 1.02);
    this.spawnParticles(this.px, 1.15, this.pz, 0xfef08a, 7);
  }

  // Natural affectionate feline petting reaction (NO cringe text!)
  public pokeLobbyCat() {
    if (this.mode !== 'LOBBY') return;
    sound3D.unlockAndStartMusic();
    this.petHappyTimer = 1.25;
    sound3D.purr();
    sound3D.meow(this.activeCatId === 'mewek' ? 1.22 : this.activeCatId === 'sigma' ? 0.82 : 1.02);
    this.spawnParticles(this.px, 1.35, this.pz, 0xff8bc8, 6);
    this.spawnParticles(this.px, 1.2, this.pz, 0xfef08a, 4);
  }

  public setJoystick(nx: number, nz: number) {
    this.joyX = nx;
    this.joyZ = nz;
  }

  public startRun() {
    sound3D.unlockAndStartMusic();
    this.clearArenaEntities();
    this.mountHeroCat(this.meta.selectedCat);

    const cat = CATS_3D[this.meta.selectedCat];
    const stars = Math.max(1, this.meta.ownedCats[this.meta.selectedCat] || 1);
    const starMult = 1 + (stars - 1) * 0.14;

    this.px = 0;
    this.pz = 0;
    this.facingAngle = 0;
    this.maxHp = Math.round((cat.baseHp + this.meta.upgrades.hp * 22) * starMult);
    this.hp = this.maxHp;
    this.shield = this.meta.selectedCat === 'mewek' ? 35 : 0;
    this.invulnTimer = 0.8;
    this.hitFlashTimer = 0;
    this.reviveUsed = false;
    this.petHappyTimer = 0;

    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.zoomiesMeter = 0;
    this.zoomiesTimer = 0;

    this.xp = 0;
    this.xpNeeded = 20;
    this.level = 1;
    this.elapsed = 0;
    this.kills = 0;
    this.fishRun = 0;
    this.gemsRun = 0;
    this.weapons = { tuna_spit: 1, yarn_orbit: 1 };
    this.syncYarnMeshes();
    this.syncKittenSquad();

    this.spawnTimer = 0.5;
    this.crateTimer = 6.5;
    this.spitTimer = 0.25;
    this.boxTimer = 2.0;
    this.thunderTimer = 1.6;
    this.nextBossAt = 45;
    this.bossWarnTimer = 0;
    this.bossWaveCount = 0;

    // Seed 2 breakable Golden Tuna Crates immediately so courtyard feels interactive!
    this.spawnBreakableCrate();
    this.spawnBreakableCrate();

    this.mode = 'PLAYING';
    sound3D.setMusicMode('battle');
    sound3D.meow();
    this.emitHud();
  }

  public returnToLobby(previewCatId?: CatId) {
    this.clearArenaEntities();
    this.px = 0;
    this.pz = 0;
    this.facingAngle = 0;
    this.zoomiesTimer = 0;
    this.zoomiesMeter = 0;
    const targetCat = previewCatId || this.meta.selectedCat;
    if (targetCat !== this.activeCatId) {
      this.mountHeroCat(targetCat);
    }
    this.catRig.root.position.set(0, 0, 0);
    this.catRig.root.rotation.y = 0;
    this.catRig.bodyPivot.rotation.set(0, 0, 0);
    this.catRig.bodyPivot.position.set(0, 0, 0);
    this.catRig.bodyPivot.scale.set(1, 1, 1);
    this.catRig.shieldBubble.visible = false;
    this.catRig.zoomiesAura.visible = false;
    this.mode = 'LOBBY';
    sound3D.setMusicMode('lobby');
    this.emitHud();
  }

  public triggerRoll() {
    if (this.mode !== 'PLAYING' || this.rollCooldown > 0 || this.rollTimer > 0) return;

    const zoomLv = this.weapons.zoomies_boost || 0;
    this.rollMaxCooldown = Math.max(1.2, 2.45 - zoomLv * 0.28);
    this.rollCooldown = this.zoomiesTimer > 0 ? this.rollMaxCooldown * 0.55 : this.rollMaxCooldown;
    this.rollTimer = 0.42;
    this.invulnTimer = Math.max(this.invulnTimer, 0.55);

    let dx = this.joyX;
    let dz = this.joyZ;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    const len = Math.hypot(dx, dz);
    if (len > 0.1) {
      this.rollDirX = dx / len;
      this.rollDirZ = dz / len;
      this.facingAngle = Math.atan2(this.rollDirX, this.rollDirZ);
    } else {
      this.rollDirX = Math.sin(this.facingAngle);
      this.rollDirZ = Math.cos(this.facingAngle);
    }

    sound3D.roll();
    this.spawnParticles(this.px, 0.45, this.pz, 0xfff8eb, 9);

    const cat = CATS_3D[this.activeCatId];
    if (cat.rollBonus === 'shockwave') {
      this.spawnShockRing(this.px, this.pz, 0xff8c32, 4.6);
      this.damageEnemiesInRadius(this.px, this.pz, 4.6, this.getHeroDamage() * 1.5, 9.5, true);
    } else if (cat.rollBonus === 'magnet') {
      this.spawnShockRing(this.px, this.pz, 0x38bdf8, 5.8);
      for (const p of this.pickups) {
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 13) p.magnetized = true;
      }
    } else if (cat.rollBonus === 'shield') {
      this.shield = Math.min(80, this.shield + 28);
      this.hp = Math.min(this.maxHp, this.hp + 12);
      this.emitDamagePopup(this.px, 1.5, this.pz, '+12 HP', 'heal');
      this.spawnShockRing(this.px, this.pz, 0x38bdf8, 3.4);
    } else if (cat.rollBonus === 'laser') {
      this.spawnShockRing(this.px, this.pz, 0xfacc15, 3.6);
      for (let i = 0; i < 4; i++) {
        const a = this.facingAngle + (i * Math.PI) / 2;
        this.spawnProjectile(Math.sin(a), Math.cos(a), this.getHeroDamage() * 1.4, 2);
      }
    }
  }

  public applyWeaponUpgrade(id: WeaponId) {
    const nextLv = Math.min(WEAPONS_3D[id].maxLevel, (this.weapons[id] || 0) + 1);
    this.weapons[id] = nextLv;

    if (id === 'chonky_heart') {
      this.maxHp += 35;
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.emitDamagePopup(this.px, 1.5, this.pz, '+45 HP', 'heal');
    } else if (id === 'yarn_orbit') {
      this.syncYarnMeshes();
    } else if (id === 'mini_kittens') {
      this.syncKittenSquad();
    }

    sound3D.meow(1.12);
    this.spawnShockRing(this.px, this.pz, 0xfacc15, 4.2);
    this.mode = 'PLAYING';
    this.lastNow = performance.now();
    this.emitHud();
  }

  public revivePlayer() {
    this.reviveUsed = true;
    this.hp = Math.round(this.maxHp * 0.75);
    this.shield = Math.max(this.shield, 45);
    this.invulnTimer = 2.0;
    this.spawnShockRing(this.px, this.pz, 0xfacc15, 8.0);
    this.damageEnemiesInRadius(this.px, this.pz, 8.0, this.getHeroDamage() * 2.4, 15, true);
    sound3D.victory();
    this.mode = 'PLAYING';
    this.lastNow = performance.now();
    this.emitHud();
  }

  public finalizeDefeat() {
    this.mode = 'RUN_END';
    sound3D.setMusicMode('lobby');
    sound3D.defeat();
    this.emitHud();
  }

  public drawLevelUpOptions(exclude: WeaponId[] = []): WeaponId[] {
    const available = (Object.keys(WEAPONS_3D) as WeaponId[]).filter(
      (id) => (this.weapons[id] || 0) < WEAPONS_3D[id].maxLevel && !exclude.includes(id)
    );
    const pool =
      available.length >= 3
        ? available
        : (Object.keys(WEAPONS_3D) as WeaponId[]).filter(
            (id) => (this.weapons[id] || 0) < WEAPONS_3D[id].maxLevel
          );
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  private getHeroDamage(): number {
    const cat = CATS_3D[this.activeCatId];
    const stars = Math.max(1, this.meta.ownedCats[this.activeCatId] || 1);
    const starMult = 1 + (stars - 1) * 0.14;
    const feverMult = this.zoomiesTimer > 0 ? 1.35 : 1;
    return Math.round((cat.baseDamage + this.meta.upgrades.dmg * 4) * starMult * feverMult);
  }

  private getMoveSpeed(): number {
    const cat = CATS_3D[this.activeCatId];
    const zoomLv = this.weapons.zoomies_boost || 0;
    const feverMult = this.zoomiesTimer > 0 ? 1.32 : 1;
    return (cat.baseSpeed + this.meta.upgrades.speed * 0.35) * (1 + zoomLv * 0.12) * feverMult;
  }

  private getMagnetRadius(): number {
    const base = this.activeCatId === 'mochi' ? 5.4 : 3.6;
    const magLv = this.weapons.fish_magnet || 0;
    return base + this.meta.upgrades.magnet * 0.65 + magLv * 1.5;
  }

  private addZoomiesCharge(amount: number) {
    if (this.zoomiesTimer > 0) return;
    this.zoomiesMeter = Math.min(100, this.zoomiesMeter + amount);
    if (this.zoomiesMeter >= 100) {
      this.zoomiesTimer = 6.2;
      this.zoomiesMeter = 100;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.4);
      sound3D.zoomiesStart();
      sound3D.setMusicMode('fever');
      this.spawnShockRing(this.px, this.pz, 0xfacc15, 6.2);
      this.spawnParticles(this.px, 1.0, this.pz, 0xfacc15, 16);
      this.emitDamagePopup(this.px, 1.9, this.pz, 'ZOOMIES!!', 'crit');
    }
  }

  private emitDamagePopup(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    kind: FloatingDamageEvent['kind']
  ) {
    if (this.popupBudget <= 0 && kind === 'normal') return;
    if (kind === 'normal') this.popupBudget--;
    _projVec.set(wx, wy, wz).project(this.camera);
    if (_projVec.z > 1) return;
    const sx = (_projVec.x * 0.5 + 0.5);
    const sy = (-_projVec.y * 0.5 + 0.5);
    if (sx < 0.04 || sx > 0.96 || sy < 0.06 || sy > 0.92) return;
    this.callbacks.onDamagePopup({
      id: this.nextPopupId++,
      x: sx,
      y: sy,
      text,
      kind,
    });
  }

  private syncYarnMeshes() {
    for (const m of this.yarnMeshes) this.scene.remove(m);
    this.yarnMeshes = [];
    const lv = this.weapons.yarn_orbit || 0;
    if (lv <= 0) return;
    const count = 1 + lv;
    const colors = [0xec4899, 0x38bdf8, 0xfacc15, 0x4ade80, 0xa855f7, 0xfb923c];
    for (let i = 0; i < count; i++) {
      const hex = colors[i % colors.length];
      const m = new THREE.Mesh(
        this.yarnGeo,
        new THREE.MeshStandardMaterial({
          map: createYarnTexture(hex),
          roughness: 0.78,
          metalness: 0.02,
        })
      );
      m.castShadow = !this.isSoftwareGl;
      this.scene.add(m);
      this.yarnMeshes.push(m);
    }
  }

  private syncKittenSquad() {
    const lv = this.weapons.mini_kittens || 0;
    const palette = [0xf59e0b, 0xf5f5f4, 0xf472b6, 0x38bdf8, 0x334155];
    while (this.kittens.length < lv) {
      const idx = this.kittens.length;
      const rig = createMiniKittenMesh(palette[idx % palette.length], this.shadowTex);
      rig.root.position.set(this.px - 1.2 - idx * 0.6, 0, this.pz - 1.0);
      this.scene.add(rig.root);
      this.kittens.push({
        root: rig.root,
        body: rig.body,
        x: rig.root.position.x,
        z: rig.root.position.z,
        attackCd: 0.2,
        phase: idx * 1.4,
      });
    }
  }

  private clearArenaEntities() {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      if (e.telegraphRing) this.scene.remove(e.telegraphRing);
    }
    this.enemies = [];
    for (const c of this.crates) this.scene.remove(c.mesh);
    this.crates = [];
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    for (const k of this.pickups) this.scene.remove(k.mesh);
    this.pickups = [];
    for (const b of this.fallingBoxes) {
      this.scene.remove(b.mesh);
      this.scene.remove(b.shadowRing);
    }
    this.fallingBoxes = [];
    for (const r of this.shockRings) this.scene.remove(r.mesh);
    this.shockRings = [];
    for (const l of this.lightnings) this.scene.remove(l.group);
    this.lightnings = [];
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];
    for (const y of this.yarnMeshes) this.scene.remove(y);
    this.yarnMeshes = [];
    for (const kt of this.kittens) this.scene.remove(kt.root);
    this.kittens = [];
    this.yarnHitCooldowns.clear();
  }

  // ==================== LOOP & PACING ====================

  private scheduleNextFrame() {
    if (this.disposed) return;
    const step = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
      this.lastNow = now;
      this.tick(dt);
      this.renderer.render(this.scene, this.camera);
      this.scheduleNextFrame();
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(step, 33) as unknown as number;
    } else {
      this.frameId = window.requestAnimationFrame(step);
    }
  }

  private tick(dt: number) {
    this.worldClock += dt;
    this.popupBudget = Math.min(4, this.popupBudget + dt * 9);

    // Always animate cozy Golden Hour breeze (planters, trees, café fish sign, petals)
    this.updateLivingWorld(dt);

    if (this.mode === 'LOBBY') {
      this.updateLobby(dt);
      return;
    }

    if (this.mode !== 'PLAYING') {
      this.updateEffects(dt);
      return;
    }

    this.elapsed += dt;
    this.updateZoomies(dt);
    this.updatePlayer(dt);
    this.updateSpawners(dt);
    this.updateWeapons(dt);
    this.updateProjectiles(dt);
    this.updateCrates(dt);
    this.updateKittens(dt);
    this.updateEnemies(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
    this.updateCombatCamera(dt);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.08) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private updateLivingWorld(dt: number) {
    const t = this.worldClock;
    for (const p of this.worldProps) {
      if (p.kind === 'sway') {
        p.obj.rotation.z = Math.sin(t * 1.65 + p.phase) * 0.055;
        p.obj.rotation.x = Math.cos(t * 1.2 + p.phase) * 0.035;
      } else if (p.kind === 'sign') {
        p.obj.rotation.z = Math.sin(t * 2.1 + p.phase) * 0.14;
      } else if (p.kind === 'petal') {
        const sp = p.speed || 0.6;
        p.obj.position.y -= dt * sp * 0.55;
        p.obj.position.x += Math.sin(t * 1.4 + p.phase) * dt * 0.7;
        p.obj.position.z += Math.cos(t * 1.1 + p.phase) * dt * 0.45;
        p.obj.rotation.x += dt * 1.4;
        p.obj.rotation.y += dt * 1.1;
        if (p.obj.position.y < 0.25) {
          p.obj.position.y = 5.5 + (p.phase % 2.5);
        }
      }
    }
  }

  private updateLobby(dt: number) {
    const t = this.worldClock;

    // Gentle sunlit showcase orbit focusing on the sculpted cat on the stone paw medallion
    const orbitAngle = Math.sin(t * 0.32) * 0.42;
    const camDist = 5.25;
    _camTargetPos.set(Math.sin(orbitAngle) * camDist, 2.35, Math.cos(orbitAngle) * camDist);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-dt * 4));
    _camLookTarget.set(0, 0.85, 0.15);
    this.camera.lookAt(_camLookTarget);

    // Keep sunlight centered on the cat
    this.keyLight.position.set(14, 20, 14);
    this.keyLight.target.position.set(0, 0, 0);

    // Natural Feline Idle Breathing + Tail Wave + Ear Flick + Petting Purr!
    if (this.petHappyTimer > 0) {
      this.petHappyTimer = Math.max(0, this.petHappyTimer - dt);
      const p = this.petHappyTimer / 1.25;
      // Happy ^ω^ eyes!
      this.catRig.openEyes.visible = false;
      this.catRig.happyEyes.visible = true;
      // Affectionate head nuzzle tilt & playful cozy hop
      this.catRig.headGroup.rotation.z = Math.sin(t * 11) * 0.18;
      this.catRig.headGroup.rotation.x = -0.14;
      const hop = p > 0.7 ? Math.sin(((p - 0.7) / 0.3) * Math.PI) * 0.38 : 0;
      this.catRig.bodyPivot.position.y = hop;
      this.catRig.bodyPivot.scale.set(
        1 + Math.sin(t * 14) * 0.05,
        1 - Math.sin(t * 14) * 0.04,
        1 + Math.sin(t * 14) * 0.04
      );
      // Fast happy upright tail wag
      this.animateTail(t * 2.4, 0.22);
    } else {
      this.catRig.happyEyes.visible = false;
      this.catRig.openEyes.visible = true;
      this.catRig.bodyPivot.position.y = 0;
      const breath = Math.sin(t * 2.4) * 0.025;
      this.catRig.bodyPivot.scale.set(1 + breath, 1 - breath * 0.7, 1 + breath * 0.6);
      this.catRig.headGroup.rotation.z = Math.sin(t * 0.9) * 0.07;
      this.catRig.headGroup.rotation.x = Math.sin(t * 1.4) * 0.04;
      this.animateTail(t, 0.14);
    }

    // Rest 4 paws gently on the warm sunlit medallion
    for (const paw of this.catRig.paws) {
      paw.rotation.x = THREE.MathUtils.damp(paw.rotation.x, 0, 10, dt);
    }

    this.animateBlinkAndEars(dt);
    this.updateEffects(dt);
  }

  private animateTail(t: number, amp: number) {
    const segs = this.catRig.tailSegments;
    if (segs.length >= 3) {
      segs[0].rotation.z = Math.sin(t * 2.6) * amp;
      segs[1].rotation.z = Math.sin(t * 2.6 - 0.7) * amp * 1.35;
      segs[2].rotation.z = Math.sin(t * 2.6 - 1.4) * amp * 1.75;
    }
  }

  private animateBlinkAndEars(dt: number) {
    // Natural feline blink
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.4 + Math.random() * 2.8;
    }
    const blinking = this.blinkTimer < 0.11;
    this.catRig.openEyes.scale.y = blinking ? 0.1 : 1;

    // Independent cute ear twitch!
    this.earTwitchTimer -= dt;
    if (this.earTwitchTimer <= 0) {
      this.earTwitchTimer = 2.0 + Math.random() * 3.2;
    }
    const twitching = this.earTwitchTimer < 0.16;
    const twitchOffset = twitching ? Math.sin((this.earTwitchTimer / 0.16) * Math.PI) * 0.34 : 0;
    this.catRig.leftEar.rotation.z = 0.28 + twitchOffset;
    this.catRig.rightEar.rotation.z = -0.28 - (twitching && this.worldClock % 2 > 1 ? twitchOffset : 0);
  }

  private updateZoomies(dt: number) {
    if (this.zoomiesTimer > 0) {
      this.zoomiesTimer = Math.max(0, this.zoomiesTimer - dt);
      this.zoomiesMeter = (this.zoomiesTimer / 6.2) * 100;
      this.catRig.zoomiesAura.visible = true;
      this.catRig.zoomiesAura.rotation.z += dt * 4.5;
      const sc = 1 + Math.sin(this.worldClock * 16) * 0.1;
      this.catRig.zoomiesAura.scale.set(sc, sc, 1);

      this.zoomiesTrailCd -= dt;
      if (this.zoomiesTrailCd <= 0) {
        this.zoomiesTrailCd = 0.08;
        this.spawnParticles(this.px, 0.3, this.pz, 0xfacc15, 2);
      }

      if (this.zoomiesTimer <= 0) {
        this.catRig.zoomiesAura.visible = false;
        const bossAlive = this.enemies.some((e) => e.kind === 'vacuum_boss');
        sound3D.setMusicMode(bossAlive ? 'boss' : 'battle');
      }
    } else {
      this.catRig.zoomiesAura.visible = false;
    }
  }

  private updatePlayer(dt: number) {
    if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const flash = this.hitFlashTimer > 0 ? 0.55 : 0;
      for (const m of this.catRig.hitMats) {
        m.emissive.setHex(0xff3b3b);
        m.emissiveIntensity = flash;
      }
    }

    this.catRig.happyEyes.visible = false;
    this.catRig.openEyes.visible = true;
    this.catRig.shieldBubble.visible = this.shield > 0;
    if (this.shield > 0) {
      this.catRig.shieldBubble.rotation.y += dt * 1.4;
    }

    const speed = this.getMoveSpeed();
    let moving = false;

    if (this.rollTimer > 0) {
      // Energetic Zoomies Belly-Flop Somersault!
      this.rollTimer = Math.max(0, this.rollTimer - dt);
      const rollSpeed = speed * 2.25;
      this.px += this.rollDirX * rollSpeed * dt;
      this.pz += this.rollDirZ * rollSpeed * dt;
      const progress = 1 - this.rollTimer / 0.42;
      this.catRig.bodyPivot.rotation.x = progress * Math.PI * 2;
      this.catRig.bodyPivot.position.y = Math.sin(progress * Math.PI) * 0.72;
      this.catRig.bodyPivot.scale.set(1.1, 0.88, 1.1);
      moving = true;

      // Rolling directly into crates smashes them open!
      for (let i = this.crates.length - 1; i >= 0; i--) {
        const c = this.crates[i];
        if (Math.hypot(c.x - this.px, c.z - this.pz) < 1.5) {
          this.smashCrate(i);
        }
      }
    } else {
      this.catRig.bodyPivot.rotation.x = THREE.MathUtils.damp(
        this.catRig.bodyPivot.rotation.x,
        0,
        14,
        dt
      );
      let dx = this.joyX;
      let dz = this.joyZ;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dz -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dz += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
      const len = Math.hypot(dx, dz);

      if (len > 0.08) {
        const nx = dx / Math.max(1, len);
        const nz = dz / Math.max(1, len);
        this.px += nx * speed * dt;
        this.pz += nz * speed * dt;
        const targetAngle = Math.atan2(nx, nz);
        let diff = targetAngle - this.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingAngle += diff * (1 - Math.exp(-dt * 15));
        moving = true;
      }

      if (moving) {
        // AUTHENTIC 4-PAW DIAGONAL CAT TROT & GALLOP (not random hopping!)
        const gaitSpeed = this.zoomiesTimer > 0 ? 19 : 14.5;
        this.walkPhase += dt * gaitSpeed;
        const stride = Math.sin(this.walkPhase);
        const lift = Math.abs(Math.sin(this.walkPhase));

        // Subtle feline gallop spine pitch & low fluid stride
        this.catRig.bodyPivot.position.y = lift * 0.14;
        this.catRig.bodyPivot.rotation.x = Math.cos(this.walkPhase) * 0.09;
        this.catRig.bodyPivot.rotation.z = stride * 0.06;
        this.catRig.bodyPivot.scale.set(
          1 - lift * 0.04,
          1 + lift * 0.04,
          1 + lift * 0.06
        );

        // Diagonal paw trot: [FL & BR] move together opposite [FR & BL]
        this.catRig.paws[0].rotation.x = stride * 0.72;
        this.catRig.paws[3].rotation.x = stride * 0.72;
        this.catRig.paws[1].rotation.x = -stride * 0.72;
        this.catRig.paws[2].rotation.x = -stride * 0.72;

        // Keep feline head focused smoothly forward
        this.catRig.headGroup.rotation.x = -Math.cos(this.walkPhase) * 0.06;
        this.catRig.headGroup.rotation.z = -stride * 0.04;
        this.animateTail(this.worldClock * 1.9, 0.24);
      } else {
        // Smooth calm settle when standing still
        this.catRig.bodyPivot.position.y = THREE.MathUtils.damp(
          this.catRig.bodyPivot.position.y,
          0,
          14,
          dt
        );
        this.catRig.bodyPivot.rotation.z = THREE.MathUtils.damp(
          this.catRig.bodyPivot.rotation.z,
          0,
          12,
          dt
        );
        const breath = Math.sin(this.worldClock * 3) * 0.025;
        this.catRig.bodyPivot.scale.set(1 + breath, 1 - breath, 1);
        for (const p of this.catRig.paws) {
          p.rotation.x = THREE.MathUtils.damp(p.rotation.x, 0, 12, dt);
        }
        this.animateTail(this.worldClock, 0.14);
      }
    }

    // Clamp cleanly inside cozy courtyard rim
    const maxR = ARENA_RADIUS - 1.25;
    const dist = Math.hypot(this.px, this.pz);
    if (dist > maxR) {
      this.px = (this.px / dist) * maxR;
      this.pz = (this.pz / dist) * maxR;
    }

    this.catRig.root.position.set(this.px, 0, this.pz);
    this.catRig.root.rotation.y = this.facingAngle;
    this.animateBlinkAndEars(dt);
  }

  private updateCombatCamera(dt: number) {
    let sx = 0;
    let sz = 0;
    if (this.shakeIntensity > 0.005) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sz = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.6);
    }
    _camTargetPos.set(this.px + sx, 13.8, this.pz + 11.4 + sz);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-dt * 8));
    _camLookTarget.set(this.px, 0.7, this.pz - 0.8);
    this.camera.lookAt(_camLookTarget);

    this.keyLight.position.set(this.px + 15, 21, this.pz + 14);
    this.keyLight.target.position.set(this.px, 0, this.pz);
  }

  // ==================== SPAWNERS & BREAKABLE CRATES ====================

  private spawnBreakableCrate() {
    if (this.crates.length >= 3) return;
    const a = Math.random() * Math.PI * 2;
    const r = 6 + Math.random() * (ARENA_RADIUS - 9);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const mesh = createBreakableCrateMesh(this.cardboardTex, this.shadowTex, !this.isSoftwareGl);
    mesh.position.set(x, 0, z);
    this.scene.add(mesh);
    this.crates.push({ mesh, x, z, hp: 35, phase: Math.random() * Math.PI * 2 });
  }

  private smashCrate(idx: number) {
    const c = this.crates[idx];
    this.scene.remove(c.mesh);
    this.crates.splice(idx, 1);

    sound3D.crateBreak();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.25);
    this.spawnShockRing(c.x, c.z, 0xfacc15, 3.8);
    this.spawnParticles(c.x, 0.7, c.z, 0xd4a373, 10);
    this.spawnParticles(c.x, 0.8, c.z, 0xfacc15, 8);

    const roll = Math.random();
    if (roll < 0.42) {
      // MEGA MAGNET! Pulls every pickup across the entire courtyard!
      for (const p of this.pickups) p.magnetized = true;
      this.spawnShockRing(c.x, c.z, 0x38bdf8, 8.5);
      this.emitDamagePopup(c.x, 1.5, c.z, 'MEGA MAGNET!', 'crate');
    } else if (roll < 0.76) {
      // GOLDEN FISH STASH!
      const bonus = 24;
      this.fishRun += bonus;
      this.spawnPickup('fish', c.x + 0.5, c.z, 6);
      this.spawnPickup('fish', c.x - 0.5, c.z + 0.4, 6);
      this.spawnPickup('gem', c.x, c.z - 0.4, 4);
      this.emitDamagePopup(c.x, 1.5, c.z, `+${bonus} FISH!`, 'crate');
    } else {
      // FULL CREAM MILK HEAL!
      this.hp = Math.min(this.maxHp, this.hp + 45);
      this.emitDamagePopup(c.x, 1.5, c.z, '+45 HP!', 'heal');
    }
  }

  private updateCrates(dt: number) {
    this.crateTimer -= dt;
    if (this.crateTimer <= 0) {
      this.crateTimer = 15;
      this.spawnBreakableCrate();
    }
    for (const c of this.crates) {
      c.phase += dt * 3;
      c.mesh.rotation.y = Math.sin(c.phase * 0.5) * 0.2;
      c.mesh.position.y = Math.abs(Math.sin(c.phase)) * 0.08;
    }
  }

  private updateSpawners(dt: number) {
    if (this.bossWarnTimer > 0) {
      this.bossWarnTimer -= dt;
      if (this.bossWarnTimer <= 0) {
        this.spawnBoss();
      }
    } else if (this.elapsed >= this.nextBossAt) {
      this.nextBossAt += 60;
      this.bossWarnTimer = 2.6;
      sound3D.bossAlarm();
    }

    const maxEnemies = this.isSoftwareGl ? 24 : 44;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < maxEnemies) {
      const waveRate = Math.max(0.32, 1.15 - this.elapsed * 0.008);
      this.spawnTimer = waveRate;
      const batch = this.elapsed > 40 ? 2 : 1;
      for (let i = 0; i < batch; i++) {
        this.spawnRegularEnemy();
      }
    }
  }

  private spawnRegularEnemy() {
    const r = Math.random();
    let kind: 'rat' | 'dog' | 'roach' = 'rat';
    if (this.elapsed > 25 && r < 0.26) kind = 'dog';
    else if (this.elapsed > 10 && r < 0.58) kind = 'roach';

    const angle = Math.random() * Math.PI * 2;
    const dist = 13 + Math.random() * 6;
    let x = this.px + Math.cos(angle) * dist;
    let z = this.pz + Math.sin(angle) * dist;
    const clamped = Math.hypot(x, z);
    if (clamped > ARENA_RADIUS - 1.5) {
      x = (x / clamped) * (ARENA_RADIUS - 1.5);
      z = (z / clamped) * (ARENA_RADIUS - 1.5);
    }

    const scaleMult = 1 + this.elapsed * 0.018;
    const rig = createEnemyMesh(kind, this.shadowTex, !this.isSoftwareGl);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const hpBase = kind === 'dog' ? 68 : kind === 'roach' ? 24 : 36;
    const speedBase = kind === 'roach' ? 5.1 : kind === 'dog' ? 3.2 : 3.9;
    const dmgBase = kind === 'dog' ? 17 : kind === 'roach' ? 9 : 12;
    const rad = kind === 'dog' ? 0.92 : 0.6;

    this.enemies.push({
      id: this.nextEnemyId++,
      kind,
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      hp: Math.round(hpBase * scaleMult),
      maxHp: Math.round(hpBase * scaleMult),
      speed: speedBase + Math.min(1.6, this.elapsed * 0.01),
      damage: dmgBase,
      radius: rad,
      hitFlash: 0,
      squashTimer: 0,
      walkPhase: Math.random() * 6,
    });
  }

  private spawnBoss() {
    this.bossWaveCount++;
    const angle = Math.random() * Math.PI * 2;
    const x = Math.cos(angle) * 14;
    const z = Math.sin(angle) * 14;
    const rig = createEnemyMesh('vacuum_boss', this.shadowTex, !this.isSoftwareGl);
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);

    const telegraphRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.7, 28),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    telegraphRing.rotation.x = -Math.PI / 2;
    telegraphRing.position.y = 0.06;
    telegraphRing.visible = false;
    this.scene.add(telegraphRing);

    const maxHp = Math.round(520 * (1 + (this.bossWaveCount - 1) * 0.65));
    this.enemies.push({
      id: this.nextEnemyId++,
      kind: 'vacuum_boss',
      rig,
      x,
      z,
      vx: 0,
      vz: 0,
      hp: maxHp,
      maxHp,
      speed: 3.1,
      damage: 24,
      radius: 1.75,
      hitFlash: 0,
      squashTimer: 0,
      walkPhase: 0,
      bossChargeState: 'chase',
      bossTimer: 3.5,
      telegraphRing,
    });

    if (this.zoomiesTimer <= 0) sound3D.setMusicMode('boss');
    this.shakeIntensity = 0.55;
    this.spawnShockRing(x, z, 0xef4444, 6.2);
  }

  // ==================== REAL-TIME 3D WEAPONS ====================

  private updateWeapons(dt: number) {
    const dmg = this.getHeroDamage();
    const feverCadence = this.zoomiesTimer > 0 ? 1.65 : 1;

    // 1. Turbo Tuna Spit (Sculpted 3D Fish!)
    const spitLv = this.weapons.tuna_spit || 1;
    this.spitTimer -= dt * feverCadence;
    if (this.spitTimer <= 0) {
      const target = this.findNearestTarget(this.px, this.pz, 18);
      if (target) {
        this.spitTimer = Math.max(0.22, 0.68 - spitLv * 0.08);
        const baseAngle = Math.atan2(target.x - this.px, target.z - this.pz);
        const count = spitLv >= 5 ? 3 : spitLv >= 3 ? 2 : 1;
        const spread = 0.22;
        for (let i = 0; i < count; i++) {
          const offset = (i - (count - 1) / 2) * spread;
          const a = baseAngle + offset;
          this.spawnProjectile(
            Math.sin(a),
            Math.cos(a),
            dmg * (0.88 + spitLv * 0.16),
            spitLv >= 4 ? 2 : 1
          );
        }
        sound3D.spit();
      } else {
        this.spitTimer = 0.14;
      }
    }

    // 2. Spinning Woven Yarn Balls
    const yarnLv = this.weapons.yarn_orbit || 0;
    if (yarnLv > 0 && this.yarnMeshes.length > 0) {
      this.yarnAngle += dt * (2.9 + yarnLv * 0.45) * (this.zoomiesTimer > 0 ? 1.45 : 1);
      const orbitR = 2.45 + yarnLv * 0.14;
      for (const [eid, cd] of this.yarnHitCooldowns.entries()) {
        if (cd - dt <= 0) this.yarnHitCooldowns.delete(eid);
        else this.yarnHitCooldowns.set(eid, cd - dt);
      }

      for (let i = 0; i < this.yarnMeshes.length; i++) {
        const a = this.yarnAngle + (i / this.yarnMeshes.length) * Math.PI * 2;
        const yx = this.px + Math.cos(a) * orbitR;
        const yz = this.pz + Math.sin(a) * orbitR;
        const mesh = this.yarnMeshes[i];
        mesh.position.set(yx, 0.68 + Math.sin(this.worldClock * 6 + i) * 0.08, yz);
        mesh.rotation.x += dt * 7;
        mesh.rotation.y += dt * 5;

        // Check enemy hits
        for (let j = this.enemies.length - 1; j >= 0; j--) {
          const e = this.enemies[j];
          if (this.yarnHitCooldowns.has(e.id)) continue;
          if (Math.hypot(e.x - yx, e.z - yz) < e.radius + 0.56) {
            this.yarnHitCooldowns.set(e.id, 0.34);
            this.damageEnemy(e, dmg * (0.8 + yarnLv * 0.2), e.x - this.px, e.z - this.pz, 6.2, false);
            sound3D.bonk();
          }
        }
        // Check crate hits
        for (let c = this.crates.length - 1; c >= 0; c--) {
          if (Math.hypot(this.crates[c].x - yx, this.crates[c].z - yz) < 1.05) {
            this.smashCrate(c);
          }
        }
      }
    }

    // 3. Cardboard Box Slam
    const boxLv = this.weapons.cardboard_drop || 0;
    if (boxLv > 0) {
      this.boxTimer -= dt * feverCadence;
      if (this.boxTimer <= 0 && this.enemies.length > 0) {
        this.boxTimer = Math.max(1.5, 3.6 - boxLv * 0.38);
        const drops = boxLv >= 4 ? 2 : 1;
        for (let i = 0; i < drops; i++) {
          const pick = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          if (!pick) continue;
          this.spawnFallingBox(pick.x, pick.z, dmg * (1.85 + boxLv * 0.45), 3.3 + boxLv * 0.3);
        }
      }
    }

    // 4. Thunder Meow (Jagged Multi-Segment Sky Lightning!)
    const thunderLv = this.weapons.thunder_meow || 0;
    if (thunderLv > 0) {
      this.thunderTimer -= dt * feverCadence;
      if (this.thunderTimer <= 0 && this.enemies.length > 0) {
        this.thunderTimer = Math.max(0.75, 2.2 - thunderLv * 0.26);
        const strikes = thunderLv >= 5 ? 3 : thunderLv >= 3 ? 2 : 1;
        for (let i = 0; i < strikes; i++) {
          const near = this.enemies.filter((e) => Math.hypot(e.x - this.px, e.z - this.pz) < 14);
          const pick = near[Math.floor(Math.random() * near.length)];
          if (!pick) continue;
          this.spawnLightningBolt(pick.x, pick.z);
          this.damageEnemiesInRadius(pick.x, pick.z, 2.5, dmg * (1.55 + thunderLv * 0.36), 4.8, true);
          sound3D.zap();
        }
      }
    }
  }

  private findNearestTarget(x: number, z: number, maxRange: number): { x: number; z: number } | null {
    let best: { x: number; z: number } | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) {
      for (const c of this.crates) {
        const d = Math.hypot(c.x - x, c.z - z);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
    }
    return best;
  }

  private findNearestEnemy(x: number, z: number, maxRange: number): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.z - z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private spawnProjectile(dirX: number, dirZ: number, damage: number, pierce: number) {
    const mesh = createTunaProjectileMesh();
    mesh.position.set(this.px, 0.72, this.pz);
    mesh.rotation.y = Math.atan2(dirX, dirZ);
    this.scene.add(mesh);

    const speed = 17.2;
    this.projectiles.push({
      mesh,
      x: this.px,
      y: 0.72,
      z: this.pz,
      vx: dirX * speed,
      vz: dirZ * speed,
      damage,
      life: 1.5,
      pierce,
      trailCd: 0.04,
    });
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y + Math.sin(p.life * 22) * 0.08, p.z);
      p.mesh.rotation.z += dt * 7;

      // Subtle sparkling trail
      p.trailCd -= dt;
      if (p.trailCd <= 0) {
        p.trailCd = 0.06;
        this.spawnParticles(p.x, p.y, p.z, 0x7dd3fc, 1);
      }

      let hitDone = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(e.x - p.x, e.z - p.z) < e.radius + 0.5) {
          this.damageEnemy(e, p.damage, p.vx, p.vz, 3.6, false);
          this.spawnParticles(p.x, 0.7, p.z, 0xfef08a, 4);
          p.pierce--;
          if (p.pierce <= 0) {
            hitDone = true;
            break;
          }
        }
      }

      // Check breakable crate hit
      if (!hitDone) {
        for (let c = this.crates.length - 1; c >= 0; c--) {
          if (Math.hypot(this.crates[c].x - p.x, this.crates[c].z - p.z) < 0.95) {
            this.crates[c].hp -= p.damage;
            this.spawnParticles(p.x, 0.6, p.z, 0xfacc15, 4);
            if (this.crates[c].hp <= 0) {
              this.smashCrate(c);
            }
            hitDone = true;
            break;
          }
        }
      }

      if (hitDone || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateKittens(dt: number) {
    const dmg = this.getHeroDamage() * (0.72 + (this.weapons.mini_kittens || 1) * 0.16);
    for (let i = 0; i < this.kittens.length; i++) {
      const k = this.kittens[i];
      k.attackCd = Math.max(0, k.attackCd - dt);
      k.phase += dt * 12;

      const foe = this.findNearestEnemy(k.x, k.z, 7.2);
      let tx = this.px - Math.sin(this.facingAngle) * (1.7 + i * 0.75) + Math.cos(i * 1.9) * 0.9;
      let tz = this.pz - Math.cos(this.facingAngle) * (1.7 + i * 0.75) + Math.sin(i * 1.9) * 0.9;
      let speed = this.getMoveSpeed() * 1.08;

      if (foe) {
        tx = foe.x;
        tz = foe.z;
        speed = this.getMoveSpeed() * 1.38;
      }

      const dx = tx - k.x;
      const dz = tz - k.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.35) {
        k.x += (dx / dist) * speed * dt;
        k.z += (dz / dist) * speed * dt;
        k.root.rotation.y = Math.atan2(dx, dz);
        k.body.position.y = Math.abs(Math.sin(k.phase)) * 0.18;
      } else {
        k.body.position.y = 0;
      }
      k.root.position.set(k.x, 0, k.z);

      if (foe && dist < foe.radius + 0.65 && k.attackCd <= 0) {
        k.attackCd = 0.52;
        this.damageEnemy(foe, dmg, dx, dz, 4.5, false);
        sound3D.bonk();
        this.spawnParticles(foe.x, 0.55, foe.z, 0xfef08a, 4);
      }
    }
  }

  private spawnFallingBox(x: number, z: number, damage: number, radius: number) {
    const mesh = new THREE.Mesh(
      this.boxDropGeo,
      new THREE.MeshStandardMaterial({ map: this.cardboardTex, roughness: 0.85 })
    );
    mesh.position.set(x, 12, z);
    mesh.castShadow = !this.isSoftwareGl;
    this.scene.add(mesh);

    const shadowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.3, radius, 26),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    shadowRing.rotation.x = -Math.PI / 2;
    shadowRing.position.set(x, 0.05, z);
    this.scene.add(shadowRing);

    this.fallingBoxes.push({ mesh, shadowRing, x, y: 12, z, damage, radius });
  }

  private spawnLightningBolt(x: number, z: number) {
    const group = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Multi-segment jagged zig-zag sky bolt!
    let cx = x;
    let cz = z;
    for (let s = 0; s < 5; s++) {
      const y1 = 10 - s * 2;
      const y2 = y1 - 2;
      const nx = s === 4 ? x : x + (Math.random() - 0.5) * 1.1;
      const nz = s === 4 ? z : z + (Math.random() - 0.5) * 1.1;
      const segLen = Math.hypot(nx - cx, y2 - y1, nz - cz);
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, segLen, 6), mat);
      bolt.position.set((cx + nx) / 2, (y1 + y2) / 2, (cz + nz) / 2);
      bolt.lookAt(nx, y2, nz);
      bolt.rotateX(Math.PI / 2);
      group.add(bolt);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, segLen, 5), coreMat);
      core.position.copy(bolt.position);
      core.rotation.copy(bolt.rotation);
      group.add(core);
      cx = nx;
      cz = nz;
    }

    this.scene.add(group);
    this.lightnings.push({ group, age: 0 });
    this.spawnShockRing(x, z, 0x38bdf8, 2.7);
    this.spawnParticles(x, 0.6, z, 0x7dd3fc, 8);
  }

  // ==================== ENEMIES & COMBAT ====================

  private updateEnemies(dt: number) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];

      if (e.hitFlash > 0) {
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        const fi = e.hitFlash > 0 ? 0.72 : 0;
        for (const m of e.rig.hitMats) {
          m.emissive.setHex(0xffffff);
          m.emissiveIntensity = fi;
        }
      }

      // Crunchy squash-and-stretch on impact!
      if (e.squashTimer > 0) {
        e.squashTimer = Math.max(0, e.squashTimer - dt);
        const sq = e.squashTimer / 0.14;
        e.rig.body.scale.set(1 + sq * 0.24, 1 - sq * 0.26, 1 + sq * 0.24);
      } else {
        e.rig.body.scale.set(1, 1, 1);
      }

      // Enemy-specific lively animations (buzzing roach wings, boss spinning crown & hose wave)
      if (e.rig.wings) {
        const buzz = Math.sin(this.worldClock * 42 + e.id) * 0.55;
        e.rig.wings[0].rotation.z = buzz;
        e.rig.wings[1].rotation.z = -buzz;
      }
      if (e.rig.crown) {
        e.rig.crown.rotation.y += dt * 2.2;
      }
      if (e.rig.hose) {
        e.rig.hose.rotation.y = Math.sin(this.worldClock * 5) * 0.28;
      }

      const dx = this.px - e.x;
      const dz = this.pz - e.z;
      const dist = Math.max(0.001, Math.hypot(dx, dz));

      if (e.kind === 'vacuum_boss') {
        e.bossTimer = (e.bossTimer ?? 3) - dt;
        if (e.bossChargeState === 'chase') {
          e.x += (dx / dist) * e.speed * dt;
          e.z += (dz / dist) * e.speed * dt;
          e.rig.root.rotation.y = Math.atan2(dx, dz);
          if (e.bossTimer <= 0) {
            e.bossChargeState = 'telegraph';
            e.bossTimer = 1.05;
            e.bossTargetX = this.px;
            e.bossTargetZ = this.pz;
            if (e.telegraphRing) {
              e.telegraphRing.position.set(this.px, 0.06, this.pz);
              e.telegraphRing.visible = true;
            }
          }
        } else if (e.bossChargeState === 'telegraph') {
          if (e.telegraphRing) {
            const pulse = 0.88 + Math.sin(this.worldClock * 18) * 0.14;
            e.telegraphRing.scale.set(pulse, pulse, 1);
          }
          if (e.bossTimer <= 0) {
            e.bossChargeState = 'lunge';
            e.bossTimer = 0.55;
            const lx = (e.bossTargetX ?? this.px) - e.x;
            const lz = (e.bossTargetZ ?? this.pz) - e.z;
            const lDist = Math.max(0.01, Math.hypot(lx, lz));
            e.vx = (lx / lDist) * 16.5;
            e.vz = (lz / lDist) * 16.5;
            e.rig.root.rotation.y = Math.atan2(lx, lz);
            if (e.telegraphRing) e.telegraphRing.visible = false;
            sound3D.roll();
          }
        } else if (e.bossChargeState === 'lunge') {
          e.x += e.vx * dt;
          e.z += e.vz * dt;
          if (e.bossTimer <= 0) {
            e.bossChargeState = 'chase';
            e.bossTimer = 3.2;
            e.vx = 0;
            e.vz = 0;
            this.spawnShockRing(e.x, e.z, 0xef4444, 4.4);
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
          }
        }
      } else {
        e.vx *= Math.exp(-dt * 8);
        e.vz *= Math.exp(-dt * 8);
        e.x += ((dx / dist) * e.speed + e.vx) * dt;
        e.z += ((dz / dist) * e.speed + e.vz) * dt;
        e.rig.root.rotation.y = Math.atan2(dx, dz);
      }

      // Soft separation
      for (let j = i - 1; j >= 0 && j >= i - 6; j--) {
        const o = this.enemies[j];
        const sx = e.x - o.x;
        const sz = e.z - o.z;
        const sd = Math.hypot(sx, sz);
        const minD = e.radius + o.radius;
        if (sd > 0.001 && sd < minD) {
          const push = (minD - sd) * 0.35;
          e.x += (sx / sd) * push;
          e.z += (sz / sd) * push;
        }
      }

      const dClamp = Math.hypot(e.x, e.z);
      if (dClamp > ARENA_RADIUS - 0.8) {
        e.x = (e.x / dClamp) * (ARENA_RADIUS - 0.8);
        e.z = (e.z / dClamp) * (ARENA_RADIUS - 0.8);
      }

      e.walkPhase += dt * (e.kind === 'roach' ? 16 : 9.5);
      e.rig.root.position.set(e.x, 0, e.z);
      e.rig.body.position.y = Math.abs(Math.sin(e.walkPhase)) * (e.kind === 'vacuum_boss' ? 0.12 : 0.14);

      if (this.invulnTimer <= 0 && Math.hypot(e.x - this.px, e.z - this.pz) < e.radius + 0.65) {
        this.damagePlayer(e.damage);
      }
    }
  }

  private damageEnemiesInRadius(
    cx: number,
    cz: number,
    radius: number,
    damage: number,
    knockback: number,
    isCrit: boolean
  ) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const dx = e.x - cx;
      const dz = e.z - cz;
      if (Math.hypot(dx, dz) <= radius + e.radius) {
        this.damageEnemy(e, damage, dx, dz, knockback, isCrit);
      }
    }
    // Also smash any crates caught in shockwaves / lightning / box slams!
    for (let c = this.crates.length - 1; c >= 0; c--) {
      if (Math.hypot(this.crates[c].x - cx, this.crates[c].z - cz) <= radius + 0.8) {
        this.smashCrate(c);
      }
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    damage: number,
    kx: number,
    kz: number,
    knockback: number,
    isCrit: boolean
  ) {
    const finalDmg = Math.max(1, Math.round(damage));
    e.hp -= finalDmg;
    e.hitFlash = 0.11;
    e.squashTimer = 0.14;

    const kLen = Math.max(0.01, Math.hypot(kx, kz));
    const kbMult = e.kind === 'vacuum_boss' ? 0.1 : 1;
    e.vx += (kx / kLen) * knockback * kbMult;
    e.vz += (kz / kLen) * knockback * kbMult;

    this.emitDamagePopup(
      e.x + (Math.random() - 0.5) * 0.4,
      e.kind === 'vacuum_boss' ? 2.8 : 1.25,
      e.z,
      isCrit ? `${finalDmg}!` : String(finalDmg),
      isCrit ? 'crit' : 'normal'
    );

    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);
      this.scene.remove(e.rig.root);
      if (e.telegraphRing) this.scene.remove(e.telegraphRing);

      this.kills++;
      this.addZoomiesCharge(e.kind === 'vacuum_boss' ? 50 : e.kind === 'dog' ? 7 : 3.5);
      sound3D.pop();
      this.spawnParticles(e.x, 0.7, e.z, e.kind === 'vacuum_boss' ? 0xfacc15 : 0xffedd5, e.kind === 'vacuum_boss' ? 20 : 7);

      if (e.kind === 'vacuum_boss') {
        this.shakeIntensity = 0.65;
        this.spawnShockRing(e.x, e.z, 0xfacc15, 7.2);
        sound3D.victory();
        if (this.zoomiesTimer <= 0) sound3D.setMusicMode('battle');
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          this.spawnPickup('fish', e.x + Math.cos(a) * 1.4, e.z + Math.sin(a) * 1.4, 8);
        }
        this.spawnPickup('gem', e.x, e.z, 12);
        this.spawnPickup('heart', e.x + 0.7, e.z, 35);
      } else {
        this.spawnPickup('xp', e.x, e.z, e.kind === 'dog' ? 14 : 7);
        if (Math.random() < 0.34) this.spawnPickup('fish', e.x + 0.35, e.z, 3);
        if (Math.random() < 0.045) this.spawnPickup('heart', e.x - 0.3, e.z, 25);
        if (Math.random() < 0.025) this.spawnPickup('gem', e.x, e.z + 0.3, 2);
      }
    }
  }

  private damagePlayer(amount: number) {
    this.invulnTimer = 0.65;
    this.hitFlashTimer = 0.22;
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.38);
    sound3D.hurt();

    let rem = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, rem);
      this.shield -= absorbed;
      rem -= absorbed;
    }
    this.hp = Math.max(0, this.hp - rem);
    this.emitHud();

    if (this.hp <= 0) {
      this.mode = 'REVIVE_PROMPT';
      this.callbacks.onPlayerDown(!this.reviveUsed, {
        elapsed: this.elapsed,
        kills: this.kills,
        fishRun: this.fishRun,
        gemsRun: this.gemsRun,
        level: this.level,
      });
    }
  }

  // ==================== PICKUPS & EFFECTS ====================

  private spawnPickup(kind: PickupEntity['kind'], x: number, z: number, value: number) {
    const color =
      kind === 'xp'
        ? 0x38bdf8
        : kind === 'fish'
        ? 0xfacc15
        : kind === 'gem'
        ? 0xc084fc
        : 0xef4444;
    const mesh = new THREE.Mesh(
      kind === 'fish' ? this.coinGeo : this.pickupGeo,
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.32,
        roughness: 0.22,
        metalness: kind === 'fish' ? 0.55 : 0.15,
      })
    );
    mesh.position.set(x, 0.5, z);
    this.scene.add(mesh);

    this.pickups.push({
      kind,
      mesh,
      x,
      y: 0.5,
      vy: 3.4,
      z,
      value,
      magnetized: false,
    });
  }

  private updatePickups(dt: number) {
    const magR = this.getMagnetRadius();
    const coinMult = 1 + (this.weapons.fish_magnet || 0) * 0.2;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (p.y > 0.36 || p.vy > 0) {
        p.vy -= 12 * dt;
        p.y = Math.max(0.36, p.y + p.vy * dt);
      }

      const dx = this.px - p.x;
      const dz = this.pz - p.z;
      const dist = Math.hypot(dx, dz);

      if (dist < magR) p.magnetized = true;
      if (p.magnetized && dist > 0.01) {
        const pull = 15.5;
        p.x += (dx / dist) * pull * dt;
        p.z += (dz / dist) * pull * dt;
      }

      p.mesh.position.set(p.x, p.y + Math.sin(this.worldClock * 5 + i) * 0.08, p.z);
      p.mesh.rotation.y += dt * 3.5;

      if (dist < 0.95) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);

        if (p.kind === 'xp') {
          this.xp += p.value;
          this.addZoomiesCharge(2.8);
          sound3D.xpDing();
          if (this.xp >= this.xpNeeded) {
            this.xp -= this.xpNeeded;
            this.level++;
            this.xpNeeded = Math.round(this.xpNeeded * 1.32 + 12);
            sound3D.levelUp();
            this.mode = 'LEVEL_UP';
            this.emitHud();
            const opts = this.drawLevelUpOptions();
            if (opts.length > 0) {
              this.callbacks.onLevelUp(opts);
            } else {
              this.hp = Math.min(this.maxHp, this.hp + 30);
              this.mode = 'PLAYING';
            }
            return;
          }
        } else if (p.kind === 'fish') {
          this.fishRun += Math.round(p.value * coinMult);
          sound3D.coin();
        } else if (p.kind === 'gem') {
          this.gemsRun += p.value;
          sound3D.coin();
        } else if (p.kind === 'heart') {
          this.hp = Math.min(this.maxHp, this.hp + p.value);
          this.emitDamagePopup(this.px, 1.5, this.pz, `+${p.value} HP`, 'heal');
          sound3D.coin();
        }
      }
    }
  }

  private spawnShockRing(x: number, z: number, colorHex: number, maxScale: number) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.0, 26),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.07, z);
    mesh.scale.set(0.25, 0.25, 1);
    this.scene.add(mesh);
    this.shockRings.push({ mesh, age: 0, maxAge: 0.36, maxScale });
  }

  private spawnParticles(x: number, y: number, z: number, colorHex: number, count: number) {
    const cap = this.isSoftwareGl ? 32 : 72;
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= cap) break;
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const sp = 2.0 + Math.random() * 4.5;
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * sp,
        vy: 2.5 + Math.random() * 4.0,
        vz: Math.sin(a) * sp,
        age: 0,
        maxAge: 0.32 + Math.random() * 0.24,
      });
    }
  }

  private updateEffects(dt: number) {
    // Falling Cardboard Boxes
    for (let i = this.fallingBoxes.length - 1; i >= 0; i--) {
      const b = this.fallingBoxes[i];
      b.y -= 28 * dt;
      b.mesh.position.y = Math.max(0.75, b.y);
      b.mesh.rotation.y += dt * 4.2;
      const shrink = Math.max(0.35, b.y / 12);
      b.shadowRing.scale.set(shrink, shrink, 1);

      if (b.y <= 0.75) {
        this.scene.remove(b.mesh);
        this.scene.remove(b.shadowRing);
        this.fallingBoxes.splice(i, 1);
        sound3D.boxSlam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.32);
        this.spawnShockRing(b.x, b.z, 0xf59e0b, b.radius);
        this.spawnParticles(b.x, 0.7, b.z, 0xd4a373, 12);
        this.damageEnemiesInRadius(b.x, b.z, b.radius, b.damage, 8.8, true);
      }
    }

    // Shock Rings
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.age += dt;
      const p = r.age / r.maxAge;
      const sc = 0.25 + p * r.maxScale;
      r.mesh.scale.set(sc, sc, 1);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.88 * (1 - p));
      if (r.age >= r.maxAge) {
        this.scene.remove(r.mesh);
        this.shockRings.splice(i, 1);
      }
    }

    // Jagged Lightning Bolts
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      const l = this.lightnings[i];
      l.age += dt;
      l.group.scale.x = Math.max(0.1, 1 - l.age * 4.5);
      l.group.scale.z = l.group.scale.x;
      if (l.age >= 0.22) {
        this.scene.remove(l.group);
        this.lightnings.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      pt.vy -= 12 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.1, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      const s = Math.max(0.01, 1 - pt.age / pt.maxAge);
      pt.mesh.scale.setScalar(s);
      if (pt.age >= pt.maxAge) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private emitHud() {
    const boss = this.enemies.find((e) => e.kind === 'vacuum_boss');
    this.callbacks.onHudUpdate({
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      shield: Math.ceil(this.shield),
      xp: this.xp,
      xpNeeded: this.xpNeeded,
      level: this.level,
      elapsed: this.elapsed,
      kills: this.kills,
      fishRun: this.fishRun,
      gemsRun: this.gemsRun,
      rollCooldownPct: this.rollMaxCooldown > 0 ? this.rollCooldown / this.rollMaxCooldown : 0,
      zoomiesPct: this.zoomiesMeter / 100,
      zoomiesActive: this.zoomiesTimer > 0,
      bossActive: Boolean(boss),
      bossName: boss ? { id: 'RAJA VACUUM', en: 'THE DUST KING' } : null,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossWarning: this.bossWarnTimer > 0,
      weapons: { ...this.weapons },
      waveNumber: 1 + Math.floor(this.elapsed / 25),
    });
  }

  public dispose() {
    this.disposed = true;
    sound3D.setMusicMode('off');
    if (this.isSoftwareGl) window.clearTimeout(this.frameId);
    else window.cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    this.clearArenaEntities();
    this.renderer.dispose();
  }
}
