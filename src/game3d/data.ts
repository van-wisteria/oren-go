import { Bilingual, CatDef, CatId, Lang, MetaProgress, WeaponDef, WeaponId } from './types';

export function t(b: Bilingual, lang: Lang): string {
  return b[lang];
}

export const CATS_3D: Record<CatId, CatDef> = {
  oren: {
    id: 'oren',
    rarity: 'common',
    name: { id: 'Oren Gendut', en: 'Chonky Orange' },
    tagline: { id: 'Si Penguasa Teras Sore', en: 'Golden Hour Terrace Boss' },
    perk: {
      id: 'Guling Perut memicu Gelombang Kejut yang mementalkan musuh!',
      en: 'Belly Roll unleashes a shockwave that knocks foes back!',
    },
    coatHex: 0xf48c2c,
    bellyHex: 0xfff3de,
    stripeHex: 0xc45112,
    accentHex: 0xe63946,
    uiColor: '#F58529',
    baseHp: 115,
    baseSpeed: 7.5,
    baseDamage: 22,
    rollBonus: 'shockwave',
  },
  mochi: {
    id: 'mochi',
    rarity: 'rare',
    name: { id: 'Mochi "Hah?!"', en: '"Huh?" Mochi' },
    tagline: { id: 'Putih Empuk Hoki Dewa', en: 'Plush Cloud & Pure Luck' },
    perk: {
      id: 'Radius sedot XP +45% & Guling Perut langsung menyedot biskuit sekitar!',
      en: '+45% XP pull radius & Belly Roll vacuums nearby treats!',
    },
    coatHex: 0xf7f5f2,
    bellyHex: 0xffffff,
    stripeHex: 0xd6d3d1,
    accentHex: 0x38bdf8,
    uiColor: '#38BDF8',
    baseHp: 108,
    baseSpeed: 8.0,
    baseDamage: 20,
    rollBonus: 'magnet',
  },
  mewek: {
    id: 'mewek',
    rarity: 'epic',
    name: { id: 'Mewek Kardus', en: 'Crycat Knight' },
    tagline: { id: 'Ksatria Kardus Berhati Lembut', en: 'Cardboard Shield Tank' },
    perk: {
      id: 'Guling Perut memberi Tameng Gelembung + memulihkan 12 HP!',
      en: 'Belly Roll grants a Bubble Shield + restores 12 HP!',
    },
    coatHex: 0xf7dfc4,
    bellyHex: 0xfffbf5,
    stripeHex: 0x6b3e26,
    accentHex: 0xec4899,
    uiColor: '#EC4899',
    baseHp: 145,
    baseSpeed: 7.2,
    baseDamage: 19,
    rollBonus: 'shield',
  },
  sigma: {
    id: 'sigma',
    rarity: 'legendary',
    name: { id: 'Tuxedo Sigma', en: 'Side-Eye Boss' },
    tagline: { id: 'Kacamata Hitam, Gaya Maksimal', en: 'Shades On, Zero Chill' },
    perk: {
      id: 'Damage +25% & Guling Perut menembakkan 4 Ikan Crit ke segala arah!',
      en: '+25% Damage & Belly Roll fires a 4-way Crit burst!',
    },
    coatHex: 0x26262e,
    bellyHex: 0xfafaf9,
    stripeHex: 0x15151a,
    accentHex: 0xfacc15,
    uiColor: '#F5B818',
    baseHp: 128,
    baseSpeed: 7.9,
    baseDamage: 28,
    rollBonus: 'laser',
  },
};

export const CAT_LIST_3D: CatDef[] = [
  CATS_3D.oren,
  CATS_3D.mochi,
  CATS_3D.mewek,
  CATS_3D.sigma,
];

export const WEAPONS_3D: Record<WeaponId, WeaponDef> = {
  tuna_spit: {
    id: 'tuna_spit',
    maxLevel: 5,
    accent: '#F58529',
    name: { id: 'Tembakan Ikan Asin', en: 'Turbo Tuna Spit' },
    desc: {
      id: 'Melempar ikan asin 3D membal ke musuh terdekat. Tambah jumlah & laju tiap level!',
      en: 'Fires bouncy 3D fish at nearest foes. Increases volley count & speed each level!',
    },
  },
  yarn_orbit: {
    id: 'yarn_orbit',
    maxLevel: 5,
    accent: '#EC4899',
    name: { id: 'Bola Benang Muter', en: 'Spinning Yarn Balls' },
    desc: {
      id: 'Gulungan benang rajut berputar mengelilingi badanmu dengan jejak cahaya!',
      en: 'Woven yarn balls orbit your cat with glowing trails, bonking foes on contact!',
    },
  },
  mini_kittens: {
    id: 'mini_kittens',
    maxLevel: 5,
    accent: '#F59E0B',
    name: { id: 'Pasukan Anak Kucing', en: 'Mini-Kitten Squad' },
    desc: {
      id: 'Anak kucing kecil berlari mengekor & menerjang musuh yang mendekat!',
      en: 'Tiny chubby kittens trot behind you and pounce onto nearby enemies!',
    },
  },
  cardboard_drop: {
    id: 'cardboard_drop',
    maxLevel: 5,
    accent: '#B45309',
    name: { id: 'Hujan Kardus Geprek', en: 'Cardboard Box Slam' },
    desc: {
      id: 'Menjatuhkan kardus raksasa dari langit dengan gelombang debu area luas!',
      en: 'Slams giant taped cardboard boxes from above with a booming dust shockwave!',
    },
  },
  thunder_meow: {
    id: 'thunder_meow',
    maxLevel: 5,
    accent: '#0EA5E9',
    name: { id: 'Meong Halilintar', en: 'Thunder Meow' },
    desc: {
      id: 'Menyambar musuh acak dengan kilat petir bercabang & bekas gosong di ubin!',
      en: 'Strikes nearby foes with jagged sky lightning & scorched tile rings!',
    },
  },
  zoomies_boost: {
    id: 'zoomies_boost',
    maxLevel: 4,
    accent: '#22C55E',
    name: { id: 'Zoomies Jam 3 Pagi', en: '3AM Zoomies' },
    desc: {
      id: '+12% Kecepatan lari & Cooldown Guling Perut jauh lebih singkat!',
      en: '+12% Move Speed & much faster Belly Roll recharge!',
    },
  },
  chonky_heart: {
    id: 'chonky_heart',
    maxLevel: 4,
    accent: '#EF4444',
    name: { id: 'Perut Tambah Gendut', en: 'Extra Chonky HP' },
    desc: {
      id: '+35 Max HP & langsung pulihkan 45 HP sekarang juga!',
      en: '+35 Max HP and immediately restores 45 HP!',
    },
  },
  fish_magnet: {
    id: 'fish_magnet',
    maxLevel: 4,
    accent: '#8B5CF6',
    name: { id: 'Magnet Biskuit Ikan', en: 'Tuna Magnet' },
    desc: {
      id: 'Sedot gem XP & Koin Ikan dari jauh + bonus 20% Koin Ikan!',
      en: 'Pull XP treats & Fish Coins from afar + 20% bonus Fish Coins!',
    },
  },
};

export const WEAPON_LIST_3D: WeaponDef[] = Object.values(WEAPONS_3D);

export const INITIAL_META_3D: MetaProgress = {
  fishCoins: 120,
  catnipGems: 140,
  selectedCat: 'oren',
  ownedCats: {
    oren: 1,
    mochi: 0,
    mewek: 0,
    sigma: 0,
  },
  upgrades: {
    dmg: 0,
    hp: 0,
    speed: 0,
    magnet: 0,
  },
  bestTimeSec: 0,
  bestKills: 0,
  vipPassActive: false,
  starterPackBought: false,
  totalAdsWatched: 0,
};

export function getUpgradeCost3D(level: number): number {
  return Math.round(50 * Math.pow(1.45, level));
}

export function rollGachaCat3D(): CatId {
  const r = Math.random();
  if (r < 0.16) return 'sigma';
  if (r < 0.40) return 'mewek';
  if (r < 0.72) return 'mochi';
  return 'oren';
}
