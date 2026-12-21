export type Lang = 'id' | 'en';

export type Bilingual = {
  id: string;
  en: string;
};

export type CatId = 'oren' | 'mochi' | 'mewek' | 'sigma';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export type WeaponId =
  | 'tuna_spit'
  | 'yarn_orbit'
  | 'mini_kittens'
  | 'cardboard_drop'
  | 'thunder_meow'
  | 'zoomies_boost'
  | 'chonky_heart'
  | 'fish_magnet';

export interface CatDef {
  id: CatId;
  rarity: Rarity;
  name: Bilingual;
  tagline: Bilingual;
  perk: Bilingual;
  coatHex: number;
  bellyHex: number;
  stripeHex: number;
  accentHex: number;
  uiColor: string;
  baseHp: number;
  baseSpeed: number;
  baseDamage: number;
  rollBonus: 'shockwave' | 'magnet' | 'shield' | 'laser';
}

export interface WeaponDef {
  id: WeaponId;
  maxLevel: number;
  accent: string;
  name: Bilingual;
  desc: Bilingual;
}

export type GameMode =
  | 'LOBBY'
  | 'PLAYING'
  | 'LEVEL_UP'
  | 'REVIVE_PROMPT'
  | 'RUN_END';

export interface FloatingDamageEvent {
  id: number;
  x: number; // normalized 0..1 screen X
  y: number; // normalized 0..1 screen Y
  text: string;
  kind: 'normal' | 'crit' | 'heal' | 'crate';
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  xp: number;
  xpNeeded: number;
  level: number;
  elapsed: number;
  kills: number;
  fishRun: number;
  gemsRun: number;
  rollCooldownPct: number; // 0 = ready, 1 = full cooldown
  zoomiesPct: number; // 0..1 fever meter
  zoomiesActive: boolean;
  bossActive: boolean;
  bossName: Bilingual | null;
  bossHp: number;
  bossMaxHp: number;
  bossWarning: boolean;
  weapons: Partial<Record<WeaponId, number>>;
  waveNumber: number;
}

export interface MetaProgress {
  fishCoins: number;
  catnipGems: number;
  selectedCat: CatId;
  ownedCats: Record<CatId, number>; // 0 = locked, 1+ = stars
  upgrades: {
    dmg: number;
    hp: number;
    speed: number;
    magnet: number;
  };
  bestTimeSec: number;
  bestKills: number;
  vipPassActive: boolean;
  starterPackBought: boolean;
  totalAdsWatched: number;
}

export type AdRewardType = 'revive' | 'reroll' | 'double_loot' | 'free_gems';
