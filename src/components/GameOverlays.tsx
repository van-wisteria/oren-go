import React, { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Cat,
  ChevronLeft,
  ChevronRight,
  Crown,
  Gift,
  Home,
  Lock,
  Magnet,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { CATS_3D, CAT_LIST_3D, WEAPONS_3D, getUpgradeCost3D, t } from '../game3d/data';
import {
  AdRewardType,
  CatId,
  FloatingDamageEvent,
  GameMode,
  HudSnapshot,
  Lang,
  MetaProgress,
  Rarity,
  WeaponId,
} from '../game3d/types';
import {
  CatBadgeIcon,
  CatnipGemIcon,
  FishCoinIcon,
  HeartIcon,
  MysteryBoxIcon,
  PawIcon,
  WeaponIcon,
  ZoomiesFlameIcon,
} from './GameIcons';

export type LobbyDrawer = 'cats' | 'upgrades' | 'shop' | null;

export interface RunSummary {
  elapsed: number;
  kills: number;
  fishRun: number;
  gemsRun: number;
  level: number;
  isNewBestTime: boolean;
  doubled: boolean;
}

export interface JoystickVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

interface GameOverlaysProps {
  mode: GameMode;
  lang: Lang;
  muted: boolean;
  meta: MetaProgress;
  previewCatId: CatId;
  hud: HudSnapshot;
  activeDrawer: LobbyDrawer;
  levelUpOptions: WeaponId[];
  runSummary: RunSummary | null;
  pendingAd: AdRewardType | null;
  gachaReveal: { catIds: CatId[]; isNewFlags: boolean[] } | null;
  petHearts: number[];
  floatingDamages: FloatingDamageEvent[];
  joystick: JoystickVisual;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onSetDrawer: (drawer: LobbyDrawer) => void;
  onPokeCat: () => void;
  onSelectCat: (catId: CatId) => void;
  onCyclePreviewCat: (dir: -1 | 1) => void;
  onStartRun: () => void;
  onReturnToLobby: () => void;
  onTriggerRoll: () => void;
  onPickWeapon: (id: WeaponId) => void;
  onRequestAd: (reward: AdRewardType) => void;
  onCompleteAd: (reward: AdRewardType) => void;
  onCancelAd: () => void;
  onDeclineRevive: () => void;
  onBuyUpgrade: (key: 'dmg' | 'hp' | 'speed' | 'magnet') => void;
  onPullGacha: (count: 1 | 3) => void;
  onCloseGachaReveal: () => void;
  onBuyVip: () => void;
  onBuyStarter: () => void;
  onBuyGemPack: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const RARITY_STYLES: Record<Rarity, { bg: string; label: { id: string; en: string } }> = {
  common: { bg: '#64748B', label: { id: 'BIASA', en: 'COMMON' } },
  rare: { bg: '#0EA5E9', label: { id: 'LANGKA', en: 'RARE' } },
  epic: { bg: '#EC4899', label: { id: 'EPIK', en: 'EPIC' } },
  legendary: { bg: '#EAB308', label: { id: 'LEGENDA', en: 'LEGENDARY' } },
};

const AD_SPONSORS: Record<
  AdRewardType,
  { brand: string; line: { id: string; en: string }; rewardLabel: { id: string; en: string } }
> = {
  revive: {
    brand: 'KARDUS EXPRESS™',
    line: {
      id: 'Kardus ekstra empuk untuk tidur siang 18 jam sehari!',
      en: 'Extra-cozy corrugated boxes for 18-hour sunny naps!',
    },
    rewardLabel: { id: 'BANGKIT (NYAWA KE-9)', en: '9TH LIFE REVIVE' },
  },
  reroll: {
    brand: 'IKAN ASIN TURBO™',
    line: {
      id: 'Renyah gurih, bikin lari sore di teras makin ngebut!',
      en: 'Crunchy golden tuna fuel for unstoppable zoomies!',
    },
    rewardLabel: { id: 'ACAK ULANG SKILL', en: 'REROLL SKILLS' },
  },
  double_loot: {
    brand: 'WARUNG KOIN IKAN™',
    line: {
      id: 'Gandakan seluruh koin ikan hasil ronde barusan!',
      en: 'Double your entire fish coin haul from this run!',
    },
    rewardLabel: { id: '2x KOIN IKAN', en: '2X FISH COINS' },
  },
  free_gems: {
    brand: 'CATNIP KEBUN SORE™',
    line: {
      id: 'Daun catnip organik pilihan kucing komplek!',
      en: 'Organic golden-hour catnip crystals for gacha!',
    },
    rewardLabel: { id: '+40 GEM CATNIP', en: '+40 CATNIP GEMS' },
  },
};

export const GameOverlays: React.FC<GameOverlaysProps> = ({
  mode,
  lang,
  muted,
  meta,
  previewCatId,
  hud,
  activeDrawer,
  levelUpOptions,
  runSummary,
  pendingAd,
  gachaReveal,
  petHearts,
  floatingDamages,
  joystick,
  onToggleLang,
  onToggleMute,
  onSetDrawer,
  onPokeCat,
  onSelectCat,
  onCyclePreviewCat,
  onStartRun,
  onReturnToLobby,
  onTriggerRoll,
  onPickWeapon,
  onRequestAd,
  onCompleteAd,
  onCancelAd,
  onDeclineRevive,
  onBuyUpgrade,
  onPullGacha,
  onCloseGachaReveal,
  onBuyVip,
  onBuyStarter,
  onBuyGemPack,
}) => {
  const previewCat = CATS_3D[previewCatId];
  const previewStars = meta.ownedCats[previewCatId] || 0;
  const previewUnlocked = previewStars > 0;

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / 80) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpNeeded)) * 100));
  const zoomiesPct = Math.max(0, Math.min(100, hud.zoomiesPct * 100));
  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const rollReady = hud.rollCooldownPct <= 0.01;

  const activeWeaponEntries = (Object.entries(hud.weapons) as [WeaponId, number][]).filter(
    ([, lv]) => lv > 0
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between overflow-hidden">
      {/* ==================== FLOATING 3D DAMAGE NUMBERS ==================== */}
      {mode === 'PLAYING' && floatingDamages.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {floatingDamages.map((d) => (
            <div
              key={d.id}
              className={`anim-dmg-pop font-display text-game-sm fixed whitespace-nowrap ${
                d.kind === 'crit'
                  ? 'text-2xl text-[#FFE047]'
                  : d.kind === 'heal'
                  ? 'text-xl text-[#4ADE80]'
                  : d.kind === 'crate'
                  ? 'text-2xl text-[#7DD3FC]'
                  : 'text-lg text-white'
              }`}
              style={{
                left: `${d.x * 100}%`,
                top: `${d.y * 100}%`,
              }}
            >
              {d.text}
            </div>
          ))}
        </div>
      )}

      {/* ==================== LOBBY TOP BAR ==================== */}
      {mode === 'LOBBY' && (
        <div className="flex items-start justify-between p-3 sm:p-5">
          {/* Top-Left Game Title & Best Record */}
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <h1 className="font-display text-game-title text-4xl tracking-wide text-[#FFE055] sm:text-5xl">
                OREN GO!
              </h1>
              <span className="toy-btn toy-rose rounded-xl px-2.5 py-0.5 font-display text-xs text-white sm:text-sm">
                3D
              </span>
            </div>
            {meta.bestTimeSec > 0 && (
              <div className="toy-chip inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold text-[#4A2B16]">
                <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
                <span>{lang === 'id' ? 'REKOR' : 'BEST'}</span>
                <span className="text-[#C2410C]">{formatTime(meta.bestTimeSec)}</span>
                <span className="opacity-30">|</span>
                <span className="text-[#DC2626]">{meta.bestKills} KO</span>
              </div>
            )}
          </div>

          {/* Top-Right Glossy Currency Chips + Lang + Audio */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
            <div className="toy-chip flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-base text-[#4A2B16]">
              <FishCoinIcon className="h-5 w-5" />
              <span>{meta.fishCoins}</span>
            </div>
            <div className="toy-chip flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-base text-[#0369A1]">
              <CatnipGemIcon className="h-5 w-5" />
              <span>{meta.catnipGems}</span>
            </div>
            {meta.vipPassActive && (
              <div className="toy-btn toy-amber flex items-center gap-1 rounded-full px-3 py-1.5 font-display text-xs text-white">
                <Crown className="h-3.5 w-3.5" />
                <span className="text-game-sm">VIP</span>
              </div>
            )}
            <button
              type="button"
              onClick={onToggleLang}
              className="toy-btn toy-cream cursor-pointer rounded-xl px-3 py-1.5 font-display text-xs text-[#4A2B16]"
              aria-label="Toggle Language"
            >
              {lang === 'id' ? 'ID' : 'EN'}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="toy-btn toy-cream flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#4A2B16]"
              aria-label="Toggle Sound"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}

      {/* ==================== LOBBY CENTER STAGE (100% OPEN 3D SHOWCASE!) ==================== */}
      {mode === 'LOBBY' && !activeDrawer && (
        <div className="relative flex flex-1 items-center justify-between px-3 sm:px-8">
          {/* Left Cat Stage Switcher — cycles ALL 4 cats live in 3D! */}
          <button
            type="button"
            onClick={() => onCyclePreviewCat(-1)}
            className="toy-btn toy-cream pointer-events-auto flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[#4A2B16] sm:h-14 sm:w-14"
            aria-label="Previous Cat"
            title={lang === 'id' ? 'Lihat kucing lain' : 'Preview previous cat'}
          >
            <ChevronLeft className="h-7 w-7 stroke-[3]" />
          </button>

          {/* Invisible Interactive Petting Zone over the 3D Cat (floats warm hearts, zero AI quotes!) */}
          <button
            type="button"
            onClick={onPokeCat}
            className="pointer-events-auto relative flex h-56 w-56 cursor-pointer items-center justify-center bg-transparent focus:outline-none sm:h-72 sm:w-72"
            aria-label="Pet Cat"
          >
            {petHearts.map((hid, idx) => (
              <div
                key={hid}
                className="anim-heart-float pointer-events-none absolute top-4"
                style={{ left: `${44 + ((idx * 17) % 24)}%` }}
              >
                <HeartIcon className="h-8 w-8 drop-shadow" />
              </div>
            ))}
          </button>

          {/* Right Cat Stage Switcher */}
          <button
            type="button"
            onClick={() => onCyclePreviewCat(1)}
            className="toy-btn toy-cream pointer-events-auto flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[#4A2B16] sm:h-14 sm:w-14"
            aria-label="Next Cat"
            title={lang === 'id' ? 'Lihat kucing lain' : 'Preview next cat'}
          >
            <ChevronRight className="h-7 w-7 stroke-[3]" />
          </button>
        </div>
      )}

      {/* ==================== LOBBY BOTTOM DOCK ==================== */}
      {mode === 'LOBBY' && (
        <div className="flex flex-col items-center gap-2.5 px-3 pb-4 sm:pb-6">
          {/* Compact Cat Showcase Nameplate */}
          {!activeDrawer && (
            <div className="pointer-events-auto flex max-w-md flex-col items-center text-center">
              <div className="flex items-center gap-2">
                <span
                  className="rounded-lg border-2 border-[#42200D] px-2 py-0.5 font-display text-[11px] text-white shadow-sm"
                  style={{ backgroundColor: RARITY_STYLES[previewCat.rarity].bg }}
                >
                  {t(RARITY_STYLES[previewCat.rarity].label, lang)}
                </span>
                <span className="font-display text-game-title text-2xl text-white sm:text-3xl">
                  {t(previewCat.name, lang)}
                </span>
                {previewUnlocked ? (
                  <span className="font-display text-game-sm text-lg text-[#FFE047]">
                    {'★'.repeat(Math.min(5, previewStars))}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#42200D] bg-[#475569] px-2 py-0.5 font-display text-xs text-white">
                    <Lock className="h-3 w-3" />
                    {lang === 'id' ? 'TERKUNCI' : 'LOCKED'}
                  </span>
                )}
              </div>
              <p className="toy-chip mt-1.5 rounded-2xl px-3.5 py-1.5 text-xs font-extrabold text-[#4A2B16] sm:text-sm">
                {t(previewCat.perk, lang)}
              </p>
              {/* Small Stage Indicator Dots (4 cats) */}
              <div className="mt-2 flex items-center gap-1.5">
                {CAT_LIST_3D.map((c) => {
                  const isCurrent = c.id === previewCatId;
                  const owned = (meta.ownedCats[c.id] || 0) > 0;
                  return (
                    <span
                      key={c.id}
                      className={`h-2 rounded-full border border-[#42200D] transition-all ${
                        isCurrent
                          ? 'w-6 bg-[#FFE047]'
                          : owned
                          ? 'w-2 bg-[#FFF9EE]'
                          : 'w-2 bg-[#64748B]/70'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Glossy Toy Bottom Dock */}
          <div className="pointer-events-auto flex w-full max-w-xl items-center justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => onSetDrawer(activeDrawer === 'cats' ? null : 'cats')}
              className={`toy-btn flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-2.5 font-display text-xs sm:text-sm ${
                activeDrawer === 'cats' ? 'toy-sky text-white' : 'toy-cream text-[#4A2B16]'
              }`}
            >
              <Cat className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className={activeDrawer === 'cats' ? 'text-game-sm' : ''}>
                {lang === 'id' ? 'KUCING' : 'CATS'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSetDrawer(activeDrawer === 'upgrades' ? null : 'upgrades')}
              className={`toy-btn flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-2.5 font-display text-xs sm:text-sm ${
                activeDrawer === 'upgrades' ? 'toy-emerald text-white' : 'toy-cream text-[#4A2B16]'
              }`}
            >
              <ArrowUpCircle className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className={activeDrawer === 'upgrades' ? 'text-game-sm' : ''}>UPGRADE</span>
            </button>

            <button
              type="button"
              onClick={() => onSetDrawer(activeDrawer === 'shop' ? null : 'shop')}
              className={`toy-btn flex flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 py-2.5 font-display text-xs sm:text-sm ${
                activeDrawer === 'shop' ? 'toy-pink text-white' : 'toy-cream text-[#4A2B16]'
              }`}
            >
              <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
              <span className={activeDrawer === 'shop' ? 'text-game-sm' : ''}>
                {lang === 'id' ? 'TOKO' : 'SHOP'}
              </span>
            </button>

            {/* Primary Giant Play Button (or Unlock in Gacha when previewing a locked cat!) */}
            {previewUnlocked || activeDrawer ? (
              <button
                type="button"
                onClick={onStartRun}
                className="toy-btn toy-amber flex flex-[1.65] cursor-pointer items-center justify-center gap-2 py-3.5 font-display text-xl text-white sm:text-2xl"
              >
                <Play className="h-6 w-6 fill-white stroke-[#5C2706] stroke-[2.2]" />
                <span className="text-game-sm">{lang === 'id' ? 'MAIN!' : 'PLAY!'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSetDrawer('cats')}
                className="toy-btn toy-pink flex flex-[1.65] cursor-pointer items-center justify-center gap-2 py-3.5 font-display text-lg text-white sm:text-xl"
              >
                <Gift className="h-5 w-5" />
                <span className="text-game-sm">
                  {lang === 'id' ? 'BUKA GACHA!' : 'UNLOCK CAT!'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== LOBBY DRAWERS (CATS+GACHA / UPGRADES / SHOP) ==================== */}
      {mode === 'LOBBY' && activeDrawer && (
        <div className="toy-panel anim-pop-bounce pointer-events-auto fixed inset-x-0 bottom-20 z-20 mx-auto max-h-[70vh] w-[94%] max-w-xl overflow-y-auto rounded-3xl p-4 sm:bottom-24 sm:p-5">
          <div className="mb-3 flex items-center justify-between border-b-2 border-[#E2CFAF] pb-2.5">
            <div className="flex items-center gap-2">
              {activeDrawer === 'cats' && <PawIcon className="h-7 w-7" />}
              {activeDrawer === 'upgrades' && <ArrowUpCircle className="h-7 w-7 text-[#16A34A]" />}
              {activeDrawer === 'shop' && <ShoppingBag className="h-7 w-7 text-[#EC4899]" />}
              <h2 className="font-display text-xl text-[#4A2B16] sm:text-2xl">
                {activeDrawer === 'cats' &&
                  (lang === 'id' ? 'Kucing & Gacha Kardus' : 'Cats & Cardboard Gacha')}
                {activeDrawer === 'upgrades' &&
                  (lang === 'id' ? 'Upgrade Permanen' : 'Permanent Upgrades')}
                {activeDrawer === 'shop' &&
                  (lang === 'id' ? 'Toko, VIP & Gem Gratis' : 'Shop, VIP & Free Gems')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onSetDrawer(null)}
              className="toy-btn toy-rose flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-white"
              aria-label="Close Drawer"
            >
              <X className="h-5 w-5 stroke-[3]" />
            </button>
          </div>

          {/* ----- CATS & MYSTERY CARDBOARD BOX GACHA ----- */}
          {activeDrawer === 'cats' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {CAT_LIST_3D.map((cat) => {
                  const stars = meta.ownedCats[cat.id] || 0;
                  const unlocked = stars > 0;
                  const equipped = meta.selectedCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && onSelectCat(cat.id)}
                      className={`toy-btn flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl p-3 text-left ${
                        equipped ? 'toy-amber text-[#4A2B16]' : 'toy-cream text-[#4A2B16]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CatBadgeIcon catId={cat.id} className="h-10 w-10 shrink-0" />
                          <span className="font-display text-base text-[#4A2B16]">
                            {t(cat.name, lang)}
                          </span>
                        </div>
                        <span
                          className="rounded-lg border-2 border-[#42200D] px-2 py-0.5 font-display text-[11px] text-white"
                          style={{ backgroundColor: RARITY_STYLES[cat.rarity].bg }}
                        >
                          {unlocked ? `★${stars}` : lang === 'id' ? 'KUNCI' : 'LOCK'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#5C3D24]">{t(cat.perk, lang)}</p>
                      <div className="mt-0.5 flex w-full items-center justify-between text-[11px] font-extrabold text-[#6B4B30]">
                        <span>
                          HP {cat.baseHp} · ATK {cat.baseDamage} · SPD {cat.baseSpeed}
                        </span>
                        {equipped && (
                          <span className="font-display text-[#7C2D12]">
                            {lang === 'id' ? 'DIPAKAI' : 'ACTIVE'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Mystery Cardboard Box Gacha Section */}
              <div className="rounded-2xl border-[2.5px] border-[#8A5A2B] bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A] p-3.5 shadow-inner">
                <div className="flex items-center gap-3">
                  <MysteryBoxIcon className="h-12 w-12 shrink-0" />
                  <div>
                    <h3 className="font-display text-lg text-[#4A2B16]">
                      {lang === 'id' ? 'Gacha Kardus Misteri' : 'Mystery Cardboard Box'}
                    </h3>
                    <p className="text-xs font-bold text-[#6B4423]">
                      {lang === 'id'
                        ? 'Buka kucing baru atau naikkan bintang (+14% HP & ATK per ★!)'
                        : 'Unlock new 3D cats or boost stars (+14% HP & ATK per ★!)'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={meta.catnipGems < 80}
                    onClick={() => onPullGacha(1)}
                    className="toy-btn toy-sky flex cursor-pointer items-center justify-center gap-1.5 py-2.5 font-display text-sm text-white"
                  >
                    <CatnipGemIcon className="h-4 w-4" />
                    <span className="text-game-sm">1x — 80</span>
                  </button>
                  <button
                    type="button"
                    disabled={meta.catnipGems < 210}
                    onClick={() => onPullGacha(3)}
                    className="toy-btn toy-pink flex cursor-pointer items-center justify-center gap-1.5 py-2.5 font-display text-sm text-white"
                  >
                    <CatnipGemIcon className="h-4 w-4" />
                    <span className="text-game-sm">3x — 210</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ----- PERMANENT UPGRADES ----- */}
          {activeDrawer === 'upgrades' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  {
                    key: 'dmg' as const,
                    icon: <Swords className="h-5 w-5 text-[#DC2626]" />,
                    title: { id: 'Cakar Maut', en: 'Claw Power' },
                    bonus: { id: '+4 Damage dasar', en: '+4 Base Damage' },
                  },
                  {
                    key: 'hp' as const,
                    icon: <HeartIcon className="h-5 w-5" />,
                    title: { id: 'Perut Gendut', en: 'Chonky Belly' },
                    bonus: { id: '+22 Max HP', en: '+22 Max HP' },
                  },
                  {
                    key: 'speed' as const,
                    icon: <Wind className="h-5 w-5 text-[#16A34A]" />,
                    title: { id: 'Kaki Zoomies', en: 'Zoomies Paws' },
                    bonus: { id: '+0.35 Kecepatan', en: '+0.35 Move Speed' },
                  },
                  {
                    key: 'magnet' as const,
                    icon: <Magnet className="h-5 w-5 text-[#7C3AED]" />,
                    title: { id: 'Sedot Biskuit', en: 'Treat Magnet' },
                    bonus: { id: '+0.65m Radius Sedot', en: '+0.65m Pull Radius' },
                  },
                ] as const
              ).map((u) => {
                const lv = meta.upgrades[u.key];
                const maxed = lv >= 10;
                const cost = getUpgradeCost3D(lv);
                const canAfford = !maxed && meta.fishCoins >= cost;
                return (
                  <div
                    key={u.key}
                    className="flex flex-col justify-between gap-2 rounded-2xl border-[2.5px] border-[#C9A882] bg-[#FFFDF8] p-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {u.icon}
                        <div>
                          <div className="font-display text-sm text-[#4A2B16]">
                            {t(u.title, lang)}
                          </div>
                          <div className="text-xs font-bold text-[#7C5A3C]">
                            {t(u.bonus, lang)}
                          </div>
                        </div>
                      </div>
                      <span className="rounded-lg bg-[#FEF3C7] px-2 py-0.5 text-xs font-black text-[#92400E]">
                        Lv.{lv}/10
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyUpgrade(u.key)}
                      className="toy-btn toy-emerald flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 font-display text-sm text-white"
                    >
                      {maxed ? (
                        <span className="text-game-sm">MAX!</span>
                      ) : (
                        <>
                          <FishCoinIcon className="h-4 w-4" />
                          <span className="text-game-sm">{cost}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ----- SHOP, VIP & FREE GEMS ----- */}
          {activeDrawer === 'shop' && (
            <div className="flex flex-col gap-3">
              {/* VIP Pass */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border-[2.5px] border-[#C27D18] bg-gradient-to-b from-[#FEF9C3] to-[#FDE047] p-3.5 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-1.5 font-display text-base text-[#4A2B16]">
                    <Crown className="h-5 w-5 text-[#B45309]" />
                    <span>{lang === 'id' ? 'VIP Bebas Iklan' : 'VIP Ad-Free Pass'}</span>
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-[#6B4423]">
                    {lang === 'id'
                      ? 'Revive, Reroll, 2x Ikan & Gem Gratis langsung instan tanpa tunggu + bonus 150 Gem!'
                      : 'Instant Revive, Reroll, 2x Loot & Free Gems with zero ad wait + 150 Gem bonus!'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={meta.vipPassActive}
                  onClick={onBuyVip}
                  className={`toy-btn shrink-0 cursor-pointer px-4 py-2.5 font-display text-sm text-white ${
                    meta.vipPassActive ? 'toy-emerald' : 'toy-amber'
                  }`}
                >
                  <span className="text-game-sm">
                    {meta.vipPassActive ? (lang === 'id' ? 'AKTIF' : 'ACTIVE') : '$3.99 (Demo)'}
                  </span>
                </button>
              </div>

              {/* Starter Pack */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border-[2.5px] border-[#BE185D] bg-gradient-to-b from-[#FCE7F3] to-[#FBCFE8] p-3.5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2.5">
                  <CatBadgeIcon catId="mewek" className="h-11 w-11 shrink-0" />
                  <div>
                    <div className="font-display text-base text-[#4A2B16]">
                      {lang === 'id' ? 'Paket Pemula Mewek' : 'Crycat Starter Bundle'}
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-[#831843]">
                      {lang === 'id'
                        ? 'Langsung buka Mewek Kardus + 250 Gem + 400 Koin Ikan!'
                        : 'Instantly unlocks Crycat Knight + 250 Gems + 400 Fish Coins!'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={meta.starterPackBought}
                  onClick={onBuyStarter}
                  className="toy-btn toy-pink shrink-0 cursor-pointer px-4 py-2.5 font-display text-sm text-white"
                >
                  <span className="text-game-sm">
                    {meta.starterPackBought
                      ? lang === 'id'
                        ? 'DIMILIKI'
                        : 'OWNED'
                      : '$0.99 (Demo)'}
                  </span>
                </button>
              </div>

              {/* Free Gems Rewarded Ad + Mega Gem Pouch */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onRequestAd('free_gems')}
                  className="toy-btn toy-sky flex cursor-pointer items-center justify-between p-3 text-left text-white"
                >
                  <div className="flex items-center gap-2">
                    <CatnipGemIcon className="h-7 w-7 shrink-0" />
                    <div>
                      <div className="font-display text-sm text-game-sm">
                        +40 {lang === 'id' ? 'Gem Gratis' : 'Free Gems'}
                      </div>
                      <div className="text-[11px] font-extrabold text-[#E0F2FE]">
                        {meta.vipPassActive
                          ? lang === 'id'
                            ? 'Klaim Instan VIP!'
                            : 'VIP Instant!'
                          : lang === 'id'
                          ? 'Iklan 3 Detik'
                          : '3s Rewarded Ad'}
                      </div>
                    </div>
                  </div>
                  <Tv className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={onBuyGemPack}
                  className="toy-btn toy-emerald flex cursor-pointer items-center justify-between p-3 text-left text-white"
                >
                  <div className="flex items-center gap-2">
                    <CatnipGemIcon className="h-7 w-7 shrink-0" />
                    <div>
                      <div className="font-display text-sm text-game-sm">
                        +300 {lang === 'id' ? 'Kantong Gem' : 'Gem Pouch'}
                      </div>
                      <div className="text-[11px] font-extrabold text-[#DCFCE7]">
                        $1.99 (Demo Top-Up)
                      </div>
                    </div>
                  </div>
                  <Sparkles className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== PLAYING HUD ==================== */}
      {mode === 'PLAYING' && (
        <>
          <div className="flex items-start justify-between gap-2 p-2.5 sm:p-4">
            {/* Top-Left HP, Shield, Zoomies Fever Bar, Kills, Fish & Custom Weapon Icons */}
            <div className="flex w-44 flex-col gap-1.5 sm:w-56">
              {/* HP Bar */}
              <div className="relative h-6 overflow-hidden rounded-full border-[2.5px] border-[#5C2706] bg-[#3A1D12] shadow-[0_3px_0_rgba(66,32,13,0.45)]">
                <div
                  className="h-full bg-gradient-to-b from-[#FF6B6B] to-[#DC2626] transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-between px-2.5 text-xs font-black text-white">
                  <HeartIcon className="h-4 w-4" />
                  <span className="text-game-sm">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
              </div>

              {/* Optional Shield Bar */}
              {hud.shield > 0 && (
                <div className="relative h-4 overflow-hidden rounded-full border-2 border-[#083D63] bg-[#0F2942]">
                  <div
                    className="h-full bg-gradient-to-b from-[#7DD3FC] to-[#0284C7] transition-all duration-100"
                    style={{ width: `${shieldPct}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-between px-2 text-[10px] font-black text-white">
                    <Shield className="h-3 w-3" />
                    <span>{hud.shield}</span>
                  </div>
                </div>
              )}

              {/* Zoomies Fever Meter */}
              <div className="relative h-4.5 overflow-hidden rounded-full border-2 border-[#5C2706] bg-[#3B2314]">
                <div
                  className={`h-full transition-all duration-100 ${
                    hud.zoomiesActive
                      ? 'bg-gradient-to-r from-[#FACC15] via-[#FB923C] to-[#F472B6]'
                      : 'bg-gradient-to-r from-[#F59E0B] to-[#FDE047]'
                  }`}
                  style={{ width: `${zoomiesPct}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-between px-2 font-display text-[10px] tracking-wider text-white">
                  <span className="flex items-center gap-0.5 text-game-sm">
                    <ZoomiesFlameIcon className="h-3.5 w-3.5" />
                    {hud.zoomiesActive ? 'HYPER ZOOMIES!' : 'ZOOMIES'}
                  </span>
                  <span className="text-game-sm">{Math.round(zoomiesPct)}%</span>
                </div>
              </div>

              {/* Kills & Fish Chips */}
              <div className="flex items-center gap-1.5">
                <div className="toy-chip flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black text-[#4A2B16]">
                  <Swords className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>{hud.kills}</span>
                </div>
                <div className="toy-chip flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black text-[#B45309]">
                  <FishCoinIcon className="h-4 w-4" />
                  <span>{hud.fishRun}</span>
                </div>
              </div>

              {/* Custom Vector Active Weapons Strip */}
              <div className="flex flex-wrap gap-1">
                {activeWeaponEntries.map(([wId, lv]) => (
                  <div
                    key={wId}
                    className="toy-chip flex items-center gap-1 rounded-xl px-1.5 py-0.5 text-[11px] font-black text-[#4A2B16]"
                  >
                    <WeaponIcon id={wId} className="h-4 w-4" />
                    <span>{lv}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top-Center Level + XP Bar + Survival Timer + Boss Bar */}
            <div className="flex flex-1 flex-col items-center gap-1.5 px-1">
              <div className="flex w-full max-w-md items-center gap-2">
                <span className="toy-btn toy-amber rounded-xl px-2.5 py-0.5 font-display text-xs text-white sm:text-sm">
                  <span className="text-game-sm">LV.{hud.level}</span>
                </span>
                <div className="relative h-5 flex-1 overflow-hidden rounded-full border-[2.5px] border-[#083D63] bg-[#1E293B] shadow-[0_3px_0_rgba(8,61,99,0.5)]">
                  <div
                    className="h-full bg-gradient-to-b from-[#7DD3FC] to-[#0EA5E9] transition-all duration-100"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>

              <div className="font-display text-game-title text-2xl tracking-wider text-white sm:text-3xl">
                {formatTime(hud.elapsed)}
              </div>

              {/* Boss Warning Banner */}
              {hud.bossWarning && (
                <div className="toy-btn toy-rose anim-pop-bounce px-4 py-1.5 font-display text-xs text-white sm:text-sm">
                  <span className="text-game-sm">
                    {lang === 'id'
                      ? 'AWAS! RAJA VACUUM DATANG!'
                      : 'WARNING! THE DUST KING APPROACHES!'}
                  </span>
                </div>
              )}

              {/* Active Boss HP Bar */}
              {hud.bossActive && hud.bossName && (
                <div className="w-full max-w-sm rounded-2xl border-[2.5px] border-[#570A0A] bg-[#2D1014] p-2 shadow-lg">
                  <div className="mb-1 flex items-center justify-between px-1 font-display text-xs text-[#FCA5A5]">
                    <span className="flex items-center gap-1">
                      <Crown className="h-3.5 w-3.5 text-[#FACC15]" />
                      {t(hud.bossName, lang)}
                    </span>
                    <span className="text-white">
                      {hud.bossHp}/{hud.bossMaxHp}
                    </span>
                  </div>
                  <div className="h-3.5 overflow-hidden rounded-full border border-[#570A0A] bg-[#160608]">
                    <div
                      className="h-full bg-gradient-to-b from-[#FF6B6B] to-[#DC2626] transition-all duration-100"
                      style={{ width: `${bossPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right Mute & Lobby Home */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                className="toy-btn toy-cream flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#4A2B16]"
                aria-label="Toggle Sound"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="toy-btn toy-cream flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#4A2B16]"
                aria-label="Return to Lobby"
              >
                <Home className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Bottom Controls: Virtual Joystick Hint + Giant Glossy Roll Button */}
          <div className="flex items-end justify-between p-4 sm:p-6">
            <div className="toy-chip rounded-full px-3.5 py-1.5 font-display text-xs text-[#4A2B16]">
              {lang === 'id' ? 'WASD / Geser Layar' : 'WASD / Drag Screen'}
            </div>

            {/* Tactile Circular Zoomies Roll Button */}
            <button
              type="button"
              onClick={onTriggerRoll}
              disabled={!rollReady}
              className={`toy-btn pointer-events-auto relative flex h-20 w-20 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-full font-display text-white sm:h-24 sm:w-24 ${
                rollReady ? 'toy-amber' : 'toy-cream'
              }`}
            >
              {!rollReady && (
                <div
                  className="absolute inset-x-0 bottom-0 bg-[#4A2B16]/45"
                  style={{ height: `${Math.round(hud.rollCooldownPct * 100)}%` }}
                />
              )}
              <span className="text-game-sm relative z-10 text-lg sm:text-xl">
                {lang === 'id' ? 'GULING!' : 'ROLL!'}
              </span>
              <span className="relative z-10 mt-0.5 rounded-full bg-[#4A2B16]/80 px-2 py-0.5 text-[10px] font-black text-[#FFE047]">
                SPACE
              </span>
            </button>
          </div>

          {/* Live Touch/Mouse Virtual Joystick Visual */}
          {joystick.active && (
            <div
              className="pointer-events-none fixed z-10 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#6B492C] bg-[#FFF9EE]/45"
              style={{ left: joystick.originX, top: joystick.originY }}
            >
              <div
                className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#5C2706] bg-gradient-to-b from-[#FFD24D] to-[#F57C14]"
                style={{
                  transform: `translate(calc(-50% + ${joystick.knobX}px), calc(-50% + ${joystick.knobY}px))`,
                }}
              />
            </div>
          )}
        </>
      )}

      {/* ==================== LEVEL UP MODAL ==================== */}
      {mode === 'LEVEL_UP' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1F120A]/65 p-4">
          <div className="toy-panel anim-pop-bounce flex w-full max-w-2xl flex-col items-center rounded-3xl p-5 sm:p-6">
            <h2 className="font-display text-game-title text-3xl text-[#FFE047] sm:text-4xl">
              {lang === 'id' ? 'NAIK LEVEL!' : 'LEVEL UP!'}
            </h2>
            <p className="mt-1 text-sm font-extrabold text-[#6B4423]">
              {lang === 'id'
                ? 'Pilih 1 jurus baru untuk memperkuat kucingmu!'
                : 'Choose 1 new 3D weapon or power-up!'}
            </p>

            <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
              {levelUpOptions.map((wId) => {
                const w = WEAPONS_3D[wId];
                const curLv = hud.weapons[wId] || 0;
                return (
                  <button
                    key={wId}
                    type="button"
                    onClick={() => onPickWeapon(wId)}
                    className="toy-btn toy-cream flex cursor-pointer flex-col items-center rounded-2xl p-3.5 text-center"
                  >
                    <div
                      className="flex h-16 w-16 items-center justify-center rounded-2xl border-[2.5px] border-[#5C2706] shadow-md"
                      style={{ backgroundColor: w.accent }}
                    >
                      <WeaponIcon id={wId} className="h-11 w-11" />
                    </div>
                    <div className="mt-2.5 font-display text-base text-[#4A2B16]">
                      {t(w.name, lang)}
                    </div>
                    <span className="mt-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-black text-[#B45309]">
                      {curLv === 0
                        ? lang === 'id'
                          ? 'BARU!'
                          : 'NEW!'
                        : `Lv.${curLv} → Lv.${curLv + 1}`}
                    </span>
                    <p className="mt-2 text-xs font-bold leading-snug text-[#5C3D24]">
                      {t(w.desc, lang)}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onRequestAd('reroll')}
              className="toy-btn toy-sky mt-4 flex cursor-pointer items-center gap-2 px-5 py-2.5 font-display text-sm text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="text-game-sm">
                {meta.vipPassActive
                  ? lang === 'id'
                    ? 'ACAK ULANG (VIP INSTAN)'
                    : 'REROLL (VIP INSTANT)'
                  : lang === 'id'
                  ? 'ACAK ULANG (IKLAN 3s)'
                  : 'REROLL (3s AD)'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== REVIVE PROMPT MODAL ==================== */}
      {mode === 'REVIVE_PROMPT' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1F120A]/70 p-4">
          <div className="toy-panel anim-pop-bounce flex w-full max-w-md flex-col items-center rounded-3xl p-6 text-center">
            <CatBadgeIcon catId={meta.selectedCat} className="h-16 w-16" />
            <h2 className="font-display text-game-title mt-2 text-3xl text-[#FFE047]">
              {lang === 'id' ? 'NYAWA KE-9!' : '9TH LIFE REVIVE!'}
            </h2>
            <p className="mt-2 text-sm font-bold text-[#5C3D24]">
              {lang === 'id'
                ? 'Bangkit dengan 75% HP + Tameng Gelembung + Gelombang Kejut!'
                : 'Revive with 75% HP + Bubble Shield + Knockback Shockwave!'}
            </p>
            <button
              type="button"
              onClick={() => onRequestAd('revive')}
              className="toy-btn toy-emerald mt-5 flex w-full cursor-pointer items-center justify-center gap-2 py-3.5 font-display text-lg text-white"
            >
              <Tv className="h-5 w-5" />
              <span className="text-game-sm">
                {meta.vipPassActive
                  ? lang === 'id'
                    ? 'BANGKIT INSTAN (VIP)!'
                    : 'INSTANT REVIVE (VIP)!'
                  : lang === 'id'
                  ? 'BANGKIT (IKLAN 3s)!'
                  : 'REVIVE (3s AD)!'}
              </span>
            </button>
            <button
              type="button"
              onClick={onDeclineRevive}
              className="toy-btn toy-cream mt-3 w-full cursor-pointer py-2.5 font-display text-sm text-[#5C3D24]"
            >
              {lang === 'id' ? 'Akhiri Ronde' : 'End Run'}
            </button>
          </div>
        </div>
      )}

      {/* ==================== RUN END SUMMARY MODAL ==================== */}
      {mode === 'RUN_END' && runSummary && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1F120A]/70 p-4">
          <div className="toy-panel anim-pop-bounce flex w-full max-w-md flex-col items-center rounded-3xl p-6 text-center">
            {runSummary.isNewBestTime && (
              <span className="toy-btn toy-amber mb-2 flex items-center gap-1 rounded-full px-3 py-0.5 font-display text-xs text-white">
                <Trophy className="h-3.5 w-3.5" />
                <span className="text-game-sm">
                  {lang === 'id' ? 'REKOR BARU!' : 'NEW RECORD!'}
                </span>
              </span>
            )}
            <h2 className="font-display text-game-title text-3xl text-[#FFE047]">
              {lang === 'id' ? 'RONDE SELESAI!' : 'RUN COMPLETE!'}
            </h2>

            <div className="mt-4 grid w-full grid-cols-3 gap-2">
              <div className="toy-chip rounded-2xl p-2.5">
                <div className="text-[11px] font-black text-[#7C5A3C]">
                  {lang === 'id' ? 'WAKTU' : 'TIME'}
                </div>
                <div className="font-display text-xl text-[#4A2B16]">
                  {formatTime(runSummary.elapsed)}
                </div>
              </div>
              <div className="toy-chip rounded-2xl p-2.5">
                <div className="text-[11px] font-black text-[#7C5A3C]">KO</div>
                <div className="font-display text-xl text-[#DC2626]">{runSummary.kills}</div>
              </div>
              <div className="toy-chip rounded-2xl p-2.5">
                <div className="text-[11px] font-black text-[#7C5A3C]">LEVEL</div>
                <div className="font-display text-xl text-[#0284C7]">{runSummary.level}</div>
              </div>
            </div>

            {/* Loot Earned */}
            <div className="mt-3 flex w-full items-center justify-center gap-6 rounded-2xl border-2 border-[#C9A882] bg-[#FEF3C7] py-3 font-display text-xl text-[#4A2B16]">
              <span className="flex items-center gap-1.5">
                <FishCoinIcon className="h-6 w-6" />+
                {runSummary.doubled ? runSummary.fishRun * 2 : runSummary.fishRun}
              </span>
              <span className="flex items-center gap-1.5 text-[#0369A1]">
                <CatnipGemIcon className="h-6 w-6" />+{runSummary.gemsRun}
              </span>
            </div>

            {!runSummary.doubled && runSummary.fishRun > 0 && (
              <button
                type="button"
                onClick={() => onRequestAd('double_loot')}
                className="toy-btn toy-sky mt-3.5 flex w-full cursor-pointer items-center justify-center gap-2 py-3 font-display text-base text-white"
              >
                <Sparkles className="h-5 w-5" />
                <span className="text-game-sm">
                  {meta.vipPassActive
                    ? lang === 'id'
                      ? 'KLAIM 2x KOIN IKAN (VIP)!'
                      : 'CLAIM 2X FISH COINS (VIP)!'
                    : lang === 'id'
                    ? '2x KOIN IKAN (IKLAN 3s)!'
                    : '2X FISH COINS (3s AD)!'}
                </span>
              </button>
            )}

            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onReturnToLobby}
                className="toy-btn toy-cream flex cursor-pointer items-center justify-center gap-1.5 py-3 font-display text-base text-[#4A2B16]"
              >
                <Home className="h-5 w-5" />
                <span>LOBBY</span>
              </button>
              <button
                type="button"
                onClick={onStartRun}
                className="toy-btn toy-amber flex cursor-pointer items-center justify-center gap-1.5 py-3 font-display text-base text-white"
              >
                <Play className="h-5 w-5 fill-white stroke-[#5C2706] stroke-[2]" />
                <span className="text-game-sm">
                  {lang === 'id' ? 'MAIN LAGI!' : 'PLAY AGAIN!'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GACHA REVEAL MODAL ==================== */}
      {gachaReveal && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#1F120A]/75 p-4">
          <div className="toy-panel anim-pop-bounce flex w-full max-w-lg flex-col items-center rounded-3xl p-6 text-center">
            <MysteryBoxIcon className="h-14 w-14" />
            <h2 className="font-display text-game-title mt-1 text-3xl text-[#FFE047]">
              {lang === 'id' ? 'KARDUS TERBUKA!' : 'BOX OPENED!'}
            </h2>
            <div
              className={`mt-4 grid w-full gap-3 ${
                gachaReveal.catIds.length > 1 ? 'grid-cols-3' : 'max-w-xs grid-cols-1'
              }`}
            >
              {gachaReveal.catIds.map((cid, idx) => {
                const c = CATS_3D[cid];
                const isNew = gachaReveal.isNewFlags[idx];
                return (
                  <div
                    key={`${cid}-${idx}`}
                    className="toy-chip flex flex-col items-center rounded-2xl p-3"
                  >
                    <CatBadgeIcon catId={cid} className="h-16 w-16" />
                    <div className="mt-1.5 font-display text-sm text-[#4A2B16]">
                      {t(c.name, lang)}
                    </div>
                    <span
                      className="mt-1 rounded-full border-2 border-[#42200D] px-2.5 py-0.5 font-display text-[10px] text-white"
                      style={{ backgroundColor: isNew ? '#16A34A' : '#F59E0B' }}
                    >
                      {isNew ? (lang === 'id' ? 'BARU!' : 'NEW!') : '+1 ★ STAR!'}
                    </span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onCloseGachaReveal}
              className="toy-btn toy-amber mt-5 w-full max-w-xs cursor-pointer py-3 font-display text-lg text-white"
            >
              <span className="text-game-sm">{lang === 'id' ? 'KEREN!' : 'AWESOME!'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== SIMULATED 3-SECOND REWARDED AD MODAL ==================== */}
      {pendingAd && (
        <RewardedAdOverlay
          rewardType={pendingAd}
          lang={lang}
          onComplete={() => onCompleteAd(pendingAd)}
          onCancel={onCancelAd}
        />
      )}
    </div>
  );
};

interface RewardedAdOverlayProps {
  rewardType: AdRewardType;
  lang: Lang;
  onComplete: () => void;
  onCancel: () => void;
}

const RewardedAdOverlay: React.FC<RewardedAdOverlayProps> = ({
  rewardType,
  lang,
  onComplete,
  onCancel,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(3);
  const sponsor = AD_SPONSORS[rewardType];

  useEffect(() => {
    setSecondsLeft(3);
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [rewardType]);

  const progressPct = ((3 - secondsLeft) / 3) * 100;

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#140D09]/80 p-4">
      <div className="anim-pop-bounce flex w-full max-w-md flex-col items-center rounded-3xl border-[3px] border-[#6B492C] bg-[#221A2E] p-6 text-center text-white shadow-2xl">
        <div className="flex w-full items-center justify-between text-xs font-extrabold text-[#94A3B8]">
          <span>SPONSORED DEMO AD</span>
          {secondsLeft > 0 ? (
            <span className="text-[#FFE047]">{secondsLeft}s</span>
          ) : (
            <span className="text-[#4ADE80]">READY</span>
          )}
        </div>

        <div className="toy-btn toy-amber mt-4 flex h-24 w-24 items-center justify-center rounded-3xl">
          <MysteryBoxIcon className="h-16 w-16" />
        </div>

        <h3 className="font-display mt-4 text-2xl text-[#FFE047]">{sponsor.brand}</h3>
        <p className="mt-1.5 text-sm font-bold text-[#E2E8F0]">{t(sponsor.line, lang)}</p>

        <div className="mt-5 h-3.5 w-full overflow-hidden rounded-full border-2 border-[#4A2B16] bg-[#0F172A]">
          <div
            className="h-full bg-gradient-to-r from-[#4ADE80] to-[#22C55E] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-5 flex w-full gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="toy-btn toy-cream flex-1 cursor-pointer py-2.5 font-display text-sm text-[#4A2B16]"
          >
            {lang === 'id' ? 'Batal' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={onComplete}
            className="toy-btn toy-emerald flex-[2] cursor-pointer py-2.5 font-display text-base text-white"
          >
            <span className="text-game-sm">
              {secondsLeft > 0
                ? `${lang === 'id' ? 'Tunggu' : 'Wait'} ${secondsLeft}s...`
                : `${lang === 'id' ? 'KLAIM' : 'CLAIM'}: ${t(sponsor.rewardLabel, lang)}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
