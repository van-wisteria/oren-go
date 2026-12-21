import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameOverlays, JoystickVisual, LobbyDrawer, RunSummary } from './components/GameOverlays';
import { CAT_LIST_3D, INITIAL_META_3D, getUpgradeCost3D, rollGachaCat3D } from './game3d/data';
import { OrenGame3DEngine } from './game3d/engine';
import { sound3D } from './game3d/sound';
import {
  AdRewardType,
  CatId,
  FloatingDamageEvent,
  GameMode,
  HudSnapshot,
  Lang,
  MetaProgress,
  WeaponId,
} from './game3d/types';

const STORAGE_KEY = 'oren_go_3d_meta_v1';

function loadInitialMeta(): MetaProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_META_3D;
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    return {
      ...INITIAL_META_3D,
      ...parsed,
      ownedCats: { ...INITIAL_META_3D.ownedCats, ...(parsed.ownedCats || {}) },
      upgrades: { ...INITIAL_META_3D.upgrades, ...(parsed.upgrades || {}) },
    };
  } catch {
    return INITIAL_META_3D;
  }
}

const DEFAULT_HUD: HudSnapshot = {
  hp: 115,
  maxHp: 115,
  shield: 0,
  xp: 0,
  xpNeeded: 20,
  level: 1,
  elapsed: 0,
  kills: 0,
  fishRun: 0,
  gemsRun: 0,
  rollCooldownPct: 0,
  zoomiesPct: 0,
  zoomiesActive: false,
  bossActive: false,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 1,
  bossWarning: false,
  weapons: { tuna_spit: 1, yarn_orbit: 1 },
  waveNumber: 1,
};

export function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<OrenGame3DEngine | null>(null);

  const [meta, setMeta] = useState<MetaProgress>(loadInitialMeta);
  const [previewCatId, setPreviewCatId] = useState<CatId>(() => loadInitialMeta().selectedCat);
  const [lang, setLang] = useState<Lang>('id');
  const [muted, setMuted] = useState(false);
  const [mode, setMode] = useState<GameMode>('LOBBY');
  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);
  const [activeDrawer, setActiveDrawer] = useState<LobbyDrawer>(null);
  const [levelUpOptions, setLevelUpOptions] = useState<WeaponId[]>([]);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [pendingAd, setPendingAd] = useState<AdRewardType | null>(null);
  const [gachaReveal, setGachaReveal] = useState<{ catIds: CatId[]; isNewFlags: boolean[] } | null>(
    null
  );

  // Cute floating pink hearts when petting the cat in Lobby (no cringe text!)
  const [petHearts, setPetHearts] = useState<number[]>([]);
  const nextHeartId = useRef(1);

  // Projected 3D floating damage popups during combat
  const [floatingDamages, setFloatingDamages] = useState<FloatingDamageEvent[]>([]);

  // Virtual Joystick state & pointer tracking
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const [joystick, setJoystick] = useState<JoystickVisual>({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });

  const metaRef = useRef(meta);
  metaRef.current = meta;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // ignore quota errors
    }
    engineRef.current?.syncMeta(meta);
  }, [meta]);

  // Mutable callback refs so Three.js mounts ONCE
  const onHudUpdateRef = useRef<(snap: HudSnapshot) => void>(() => {});
  const onLevelUpRef = useRef<(opts: WeaponId[]) => void>(() => {});
  const onPlayerDownRef = useRef<
    (
      canRevive: boolean,
      summary: { elapsed: number; kills: number; fishRun: number; gemsRun: number; level: number }
    ) => void
  >(() => {});
  const onDamagePopupRef = useRef<(ev: FloatingDamageEvent) => void>(() => {});

  const bankRunLoot = useCallback(
    (summary: { elapsed: number; kills: number; fishRun: number; gemsRun: number; level: number }) => {
      const prevBest = metaRef.current.bestTimeSec;
      const isNewBestTime = summary.elapsed > prevBest && summary.elapsed >= 5;
      setMeta((prev) => ({
        ...prev,
        fishCoins: prev.fishCoins + summary.fishRun,
        catnipGems: prev.catnipGems + summary.gemsRun,
        bestTimeSec: Math.max(prev.bestTimeSec, Math.floor(summary.elapsed)),
        bestKills: Math.max(prev.bestKills, summary.kills),
      }));
      setRunSummary({
        ...summary,
        isNewBestTime,
        doubled: false,
      });
    },
    []
  );

  const lastDownSummaryRef = useRef<{
    elapsed: number;
    kills: number;
    fishRun: number;
    gemsRun: number;
    level: number;
  } | null>(null);

  onHudUpdateRef.current = (snap: HudSnapshot) => {
    setHud(snap);
  };

  onLevelUpRef.current = (opts: WeaponId[]) => {
    setLevelUpOptions(opts);
    setMode('LEVEL_UP');
    joyPointerId.current = null;
    engineRef.current?.setJoystick(0, 0);
    setJoystick((j) => (j.active ? { ...j, active: false } : j));
  };

  onPlayerDownRef.current = (canRevive, summary) => {
    lastDownSummaryRef.current = summary;
    joyPointerId.current = null;
    engineRef.current?.setJoystick(0, 0);
    setJoystick((j) => (j.active ? { ...j, active: false } : j));
    if (canRevive) {
      setMode('REVIVE_PROMPT');
    } else {
      engineRef.current?.finalizeDefeat();
      bankRunLoot(summary);
      setMode('RUN_END');
    }
  };

  onDamagePopupRef.current = (ev: FloatingDamageEvent) => {
    setFloatingDamages((prev) => [...prev.slice(-11), ev]);
    window.setTimeout(() => {
      setFloatingDamages((prev) => prev.filter((item) => item.id !== ev.id));
    }, 620);
  };

  // Mount Three.js 3D Engine ONCE
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;
    const engine = new OrenGame3DEngine(mount, metaRef.current, {
      onHudUpdate: (s) => onHudUpdateRef.current(s),
      onLevelUp: (opts) => onLevelUpRef.current(opts),
      onPlayerDown: (canRevive, summary) => onPlayerDownRef.current(canRevive, summary),
      onDamagePopup: (ev) => onDamagePopupRef.current(ev),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Unlock cozy lobby BGM cleanly on first click/tap anywhere
  useEffect(() => {
    const unlock = () => {
      sound3D.unlockAndStartMusic();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Pointer Virtual Joystick on canvas layer during PLAYING
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'PLAYING' || joyPointerId.current !== null) return;
    joyPointerId.current = e.pointerId;
    joyOrigin.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setJoystick({
      active: true,
      originX: e.clientX,
      originY: e.clientY,
      knobX: 0,
      knobY: 0,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'PLAYING' || joyPointerId.current !== e.pointerId) return;
    const maxR = 46;
    const dx = e.clientX - joyOrigin.current.x;
    const dy = e.clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    const nx = dist > 6 ? kx / maxR : 0;
    const nz = dist > 6 ? ky / maxR : 0;
    engineRef.current?.setJoystick(nx, nz);
    setJoystick({
      active: true,
      originX: joyOrigin.current.x,
      originY: joyOrigin.current.y,
      knobX: kx,
      knobY: ky,
    });
  };

  const releaseJoystick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    engineRef.current?.setJoystick(0, 0);
    setJoystick((j) => ({ ...j, active: false }));
  };

  // Pet the 3D cat in the Lobby: purr + happy ^ω^ eyes + floating pink hearts!
  const handlePokeCat = () => {
    engineRef.current?.pokeLobbyCat();
    const id = nextHeartId.current++;
    setPetHearts((prev) => [...prev.slice(-4), id]);
    window.setTimeout(() => {
      setPetHearts((prev) => prev.filter((h) => h !== id));
    }, 950);
  };

  const handleSelectCat = (catId: CatId) => {
    if ((meta.ownedCats[catId] || 0) <= 0) return;
    setPreviewCatId(catId);
    setMeta((prev) => ({ ...prev, selectedCat: catId }));
    engineRef.current?.setPreviewCat(catId);
  };

  // `< >` now cycles ALL 4 cats live on the 3D stage (equipping owned ones, previewing locked ones!)
  const handleCyclePreviewCat = (dir: -1 | 1) => {
    sound3D.unlockAndStartMusic();
    const idx = CAT_LIST_3D.findIndex((c) => c.id === previewCatId);
    const next = CAT_LIST_3D[(idx + dir + CAT_LIST_3D.length) % CAT_LIST_3D.length];
    setPreviewCatId(next.id);
    if ((meta.ownedCats[next.id] || 0) > 0) {
      setMeta((prev) => ({ ...prev, selectedCat: next.id }));
    }
    engineRef.current?.setPreviewCat(next.id);
  };

  const handleStartRun = () => {
    setActiveDrawer(null);
    setRunSummary(null);
    setFloatingDamages([]);
    setPreviewCatId(meta.selectedCat);
    setMode('PLAYING');
    engineRef.current?.startRun();
  };

  const handleReturnToLobby = () => {
    joyPointerId.current = null;
    engineRef.current?.setJoystick(0, 0);
    setJoystick((j) => ({ ...j, active: false }));
    setRunSummary(null);
    setFloatingDamages([]);
    setPreviewCatId(meta.selectedCat);
    setMode('LOBBY');
    engineRef.current?.returnToLobby(meta.selectedCat);
  };

  const handlePickWeapon = (id: WeaponId) => {
    engineRef.current?.applyWeaponUpgrade(id);
    setMode('PLAYING');
  };

  const applyAdReward = useCallback(
    (reward: AdRewardType) => {
      setMeta((prev) => ({ ...prev, totalAdsWatched: prev.totalAdsWatched + 1 }));

      if (reward === 'revive') {
        engineRef.current?.revivePlayer();
        setMode('PLAYING');
      } else if (reward === 'reroll') {
        const nextOpts = engineRef.current?.drawLevelUpOptions(levelUpOptions) || levelUpOptions;
        setLevelUpOptions(nextOpts);
        sound3D.coin();
      } else if (reward === 'double_loot') {
        if (runSummary && !runSummary.doubled) {
          setMeta((prev) => ({ ...prev, fishCoins: prev.fishCoins + runSummary.fishRun }));
          setRunSummary((prev) => (prev ? { ...prev, doubled: true } : prev));
          sound3D.victory();
        }
      } else if (reward === 'free_gems') {
        setMeta((prev) => ({ ...prev, catnipGems: prev.catnipGems + 40 }));
        sound3D.coin();
      }
    },
    [levelUpOptions, runSummary]
  );

  const handleRequestAd = (reward: AdRewardType) => {
    if (meta.vipPassActive) {
      applyAdReward(reward);
    } else {
      setPendingAd(reward);
    }
  };

  const handleCompleteAd = (reward: AdRewardType) => {
    setPendingAd(null);
    applyAdReward(reward);
  };

  const handleDeclineRevive = () => {
    engineRef.current?.finalizeDefeat();
    if (lastDownSummaryRef.current) {
      bankRunLoot(lastDownSummaryRef.current);
    }
    setMode('RUN_END');
  };

  const handleBuyUpgrade = (key: 'dmg' | 'hp' | 'speed' | 'magnet') => {
    const lv = meta.upgrades[key];
    if (lv >= 10) return;
    const cost = getUpgradeCost3D(lv);
    if (meta.fishCoins < cost) return;
    sound3D.coin();
    setMeta((prev) => ({
      ...prev,
      fishCoins: prev.fishCoins - cost,
      upgrades: { ...prev.upgrades, [key]: prev.upgrades[key] + 1 },
    }));
  };

  const handlePullGacha = (count: 1 | 3) => {
    const cost = count === 1 ? 80 : 210;
    if (meta.catnipGems < cost) return;

    const pulled: CatId[] = [];
    const isNewFlags: boolean[] = [];
    const nextOwned = { ...meta.ownedCats };

    for (let i = 0; i < count; i++) {
      const cid = rollGachaCat3D();
      const wasZero = (nextOwned[cid] || 0) === 0;
      nextOwned[cid] = (nextOwned[cid] || 0) + 1;
      pulled.push(cid);
      isNewFlags.push(wasZero);
    }

    const bestPull = pulled[pulled.length - 1];
    const hasRare = pulled.some((c) => c === 'mewek' || c === 'sigma');
    sound3D.gachaReveal(hasRare);
    setMeta((prev) => ({
      ...prev,
      catnipGems: prev.catnipGems - cost,
      ownedCats: nextOwned,
      selectedCat: bestPull,
    }));
    setPreviewCatId(bestPull);
    engineRef.current?.setPreviewCat(bestPull);
    setGachaReveal({ catIds: pulled, isNewFlags });
  };

  const handleBuyVip = () => {
    if (meta.vipPassActive) return;
    sound3D.victory();
    setMeta((prev) => ({
      ...prev,
      vipPassActive: true,
      catnipGems: prev.catnipGems + 150,
    }));
  };

  const handleBuyStarter = () => {
    if (meta.starterPackBought) return;
    sound3D.gachaReveal(true);
    setMeta((prev) => ({
      ...prev,
      starterPackBought: true,
      catnipGems: prev.catnipGems + 250,
      fishCoins: prev.fishCoins + 400,
      ownedCats: { ...prev.ownedCats, mewek: Math.max(1, (prev.ownedCats.mewek || 0) + 1) },
      selectedCat: 'mewek',
    }));
    setPreviewCatId('mewek');
    engineRef.current?.setPreviewCat('mewek');
  };

  const handleBuyGemPack = () => {
    sound3D.coin();
    setMeta((prev) => ({ ...prev, catnipGems: prev.catnipGems + 300 }));
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sound3D.setMuted(next);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#F8C78E] select-none">
      {/* Full-Screen 3D Cozy Golden Hour Courtyard */}
      <div
        ref={canvasMountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseJoystick}
        onPointerCancel={releaseJoystick}
        className="fixed inset-0 z-0 h-full w-full touch-none"
      />

      {/* Glossy Game-Native Overlays & HUD */}
      <GameOverlays
        mode={mode}
        lang={lang}
        muted={muted}
        meta={meta}
        previewCatId={previewCatId}
        hud={hud}
        activeDrawer={activeDrawer}
        levelUpOptions={levelUpOptions}
        runSummary={runSummary}
        pendingAd={pendingAd}
        gachaReveal={gachaReveal}
        petHearts={petHearts}
        floatingDamages={floatingDamages}
        joystick={joystick}
        onToggleLang={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
        onToggleMute={handleToggleMute}
        onSetDrawer={setActiveDrawer}
        onPokeCat={handlePokeCat}
        onSelectCat={handleSelectCat}
        onCyclePreviewCat={handleCyclePreviewCat}
        onStartRun={handleStartRun}
        onReturnToLobby={handleReturnToLobby}
        onTriggerRoll={() => engineRef.current?.triggerRoll()}
        onPickWeapon={handlePickWeapon}
        onRequestAd={handleRequestAd}
        onCompleteAd={handleCompleteAd}
        onCancelAd={() => setPendingAd(null)}
        onDeclineRevive={handleDeclineRevive}
        onBuyUpgrade={handleBuyUpgrade}
        onPullGacha={handlePullGacha}
        onCloseGachaReveal={() => setGachaReveal(null)}
        onBuyVip={handleBuyVip}
        onBuyStarter={handleBuyStarter}
        onBuyGemPack={handleBuyGemPack}
      />
    </div>
  );
}

export default App;
