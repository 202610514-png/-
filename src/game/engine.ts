import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AudioSystem,
  B0,
  B1,
  BASEP,
  CAMPS,
  CHAMPS,
  ChampDef,
  ChampId,
  DIFF,
  DiffCfg,
  DifficultyKey,
  DRAGON_DEFS,
  DRAGON_ELEMENTS,
  DragonElement,
  getChampSkin,
  ITEM_BY_ID,
  ITEMS,
  JUNGLE_PETS,
  JunglePetId,
  LANEOF,
  LD,
  LP,
  MAP_SCALE,
  MON,
  MonsterDef,
  MS,
  PATHS,
  PING_DEFS,
  PingKind,
  randomRuneProfile,
  runeBonus,
  RuneProfile,
  SPELLS,
  TC,
} from './types';
import {
  at,
  buildChampionModel,
  buildInhibitorModel,
  buildJunglePetModel,
  buildMinionModel,
  buildMonsterModel,
  buildPykePhantomMesh,
  buildTowerModel,
  buildYoneSpiritBody,
  ChampRig,
  JunglePetRig,
  MinionRig,
  mk,
  MonsterRig,
  setModelMaxAnisotropy,
  updateDragonElementVisual,
} from './models';
import {
  buildAkaliShroudMesh,
  buildAkaliShurikenMesh,
  buildAatroxChainZoneMesh,
  buildAatroxWMesh,
  buildDianaCrescentMesh,
  buildLeblancOrbMesh,
  buildLeblancPadMesh,
  buildLeblancTetherMesh,
  buildLeeSonicWaveMesh,
  buildLucianCullingBoltMesh,
  buildLucianWStarMesh,
  buildMordeRealmArena,
  buildPantheonSpearMesh,
  buildPykeHarpoonMesh,
  buildRecallEffectMesh,
  buildSylasChainMesh,
  buildTornadoMesh,
  buildViegoMistZoneMesh,
  buildViegoSoulMesh,
  buildViegoWProjectileMesh,
  buildBlitzRocketFistMesh,
  buildWindWallMesh,
  buildYoneGaleMesh,
  FX,
  SkillIndicatorSpec,
  SkillRangeOverlay,
} from './vfx';
import {
  BARON_PIT,
  buildCurvedRiverMeshes,
  buildSummonersRiftJungle,
  createRiftGroundTexture,
  DRAGON_PIT,
  getRiverCurveSamples,
  JUNGLE_PATHS,
  WALL_SPINES,
} from './mapBuilder';
import type {
  NetGameEvent,
  NetMatchSnapshot,
  NetPlayerInput,
  NetUnitSnap,
} from '../../shared/multiplayer';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const MAP_BOUND = Math.round(62 * MAP_SCALE);
const MM_SPAN = 140 * MAP_SCALE;

// Pre-allocated math helpers for zero-GC hot loops
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();

export interface HudSkillState {
  key: string;
  name: string;
  desc: string;
  level: number;
  maxLevel: number;
  canLearn: boolean;
  cd: number;
  cost: number;
  off: boolean;
  qStacks?: number;
  rReady?: boolean;
  wActive?: boolean;
  eActive?: boolean;
  eResetReady?: boolean;
  e2Ready?: boolean;
  stolenName?: string;
}

export interface HudSpellState {
  icon: string;
  name: string;
  cd: number;
}

export interface HudRosterEntry {
  team: number;
  roleIdx: number;
  champId: ChampDef['id'];
  skinIdx: number;
  champName: string;
  lvl: number;
  kills: number;
  deaths: number;
  assists: number;
  dmgToChamps: number;
  cs: number;
  gold: number;
  items: number[];
  spells: [number, number];
  petId: JunglePetId | null;
  petStacks: number;
  alive: boolean;
  deadT: number;
  isPlayer: boolean;
  playerName?: string;
}

export interface KillFeedEntry {
  id: number;
  time: number;
  killerTeam: number;
  killerId: ChampDef['id'];
  killerSkinIdx?: number;
  killerName: string;
  victimId: ChampDef['id'];
  victimSkinIdx?: number;
  victimName: string;
  victimTeam: number;
  assists: ChampDef['id'][];
  multiKill: number;
  bounty: number;
  isFirstBlood: boolean;
  isPlayerKill: boolean;
  isPlayerDeath: boolean;
}

export interface TowerBannerState {
  id: number;
  kind: 'tower' | 'inhib';
  destroyerTeam: number;
  destroyedTeam: number;
  killerId?: ChampDef['id'];
  killerName?: string;
}

export interface DragonBannerState {
  id: number;
  kind: 'spawn' | 'slay';
  element: DragonElement;
  killerTeam?: number;
  name: string;
  buffDesc: string;
  hex: string;
}

export interface DragonHudInfo {
  currentElement: DragonElement;
  alive: boolean;
  respawnIn: number;
  stacks: [number, number];
  elementsByTeam: [DragonElement[], DragonElement[]];
  banner: DragonBannerState | null;
}

export interface HudSnapshot {
  t: number;
  playerTeam: number;
  isSpectator: boolean;
  spectateTargetName?: string;
  score: [number, number];
  cs: number;
  kills: number;
  deaths: number;
  champId: ChampId;
  skinIdx: number;
  champName: string;
  passiveName: string;
  passiveDesc: string;
  passiveReady: boolean;
  passiveBadge: string;
  minionBanner: boolean;
  dragonInfo: DragonHudInfo;
  usesFlow: boolean;
  usesEnergy: boolean;
  usesNoMana: boolean;
  usesShield: boolean;
  usesGrit: boolean;
  lvl: number;
  skillPoints: number;
  hp: number;
  maxhp: number;
  shield: number;
  mp: number;
  maxmp: number;
  xp: number;
  xpNeed: number;
  ad: number;
  ap: number;
  armor: number;
  as: number;
  ms: number;
  crit: number;
  gold: number;
  items: number[];
  recall: number;
  deadT: number;
  alive: boolean;
  camLock: boolean;
  qStacks: number;
  qExpire: number;
  eStacks: number;
  rBuffT: number;
  eSpiritT: number;
  dianaPassive: number;
  dianaAsBuffT: number;
  pykeGreyHp: number;
  pykeWT: number;
  pykeRResetT: number;
  akaliPassiveT: number;
  akaliInShroud: boolean;
  akaliEMarkT: number;
  akaliR2T: number;
  mordeStacks: number;
  mordePassiveT: number;
  mordeWActiveT: number;
  mordeRealmT: number;
  mordeBonusStatsT: number;
  sylasPassive: number;
  sylasE2T: number;
  sylasStolenId: ChampId | null;
  sylasStolenName: string | null;
  sylasStolenT: number;
  junglePetId: JunglePetId | null;
  junglePetStacks: number;
  zacPassiveReady: boolean;
  zacPassiveCD: number;
  zacQ2T: number;
  zacECharging: boolean;
  zacEChargeRatio: number;
  zacRT: number;
  zacReviving: boolean;
  hecQStacks: number;
  hecWT: number;
  hecET: number;
  hecPassiveAd: number;
  dariusMightT: number;
  dariusWT: number;
  dariusRResetT: number;
  dariusPassiveAd: number;
  panthStacks: number;
  panthET: number;
  panthEmpWT: number;
  settQT: number;
  settQLeft: number;
  settWT: number;
  settGritPct: number;
  mfWT: number;
  mfRChannelT: number;
  mfStrutReady: boolean;
  lbStealthT: number;
  lbWPadT: number;
  lbRWPadT: number;
  lbLastSkill: 0 | 1 | 2;
  lbPassiveReady: boolean;
  lbPassiveCD: number;
  lucianPassiveT: number;
  lucianWMsT: number;
  lucianRChannelT: number;
  yiDoubleCount: number;
  yiQActiveT: number;
  yiWT: number;
  yiET: number;
  yiRT: number;
  leeFlurryLeft: number;
  leeQ2Ready: boolean;
  leeW2Ready: boolean;
  leeW2ActiveT: number;
  leeE2Ready: boolean;
  viegoInMist: boolean;
  viegoPossessT: number;
  viegoPossessName: string | null;
  viegoFreeRT: number;
  viegoWCharging: boolean;
  viegoWChargeRatio: number;
  blitzPassiveCD: number;
  blitzPassiveReady: boolean;
  blitzWT: number;
  blitzET: number;
  xinPassiveCount: number;
  xinQLeft: number;
  xinET: number;
  xinRT: number;
  blueBuffT: number;
  aatroxPassiveCD: number;
  aatroxPassiveReady: boolean;
  aatroxQStep: number;
  aatroxQT: number;
  aatroxRT: number;
  kaynForm: 'base' | 'shadow' | 'rhaast';
  kaynBlueOrbs: number;
  kaynRedOrbs: number;
  kaynReadyForm: 'shadow' | 'rhaast' | null;
  kaynAltUnlockT: number;
  kaynET: number;
  kaynEInWall: boolean;
  kaynRActiveT: number;
  kaynShadowPassiveT: number;
  matchEnding: {
    win: boolean;
    winTeam: number;
    phase: 'implode' | 'explode' | 'banner';
    showBanner: boolean;
  } | null;
  hasAirborneTarget: boolean;
  hasMoonlightTarget: boolean;
  hasExecuteTarget: boolean;
  skills: HudSkillState[];
  spells: HudSpellState[];
  roster: HudRosterEntry[];
  killFeed: KillFeedEntry[];
  killBanner: KillFeedEntry | null;
  towerBanner: TowerBannerState | null;
}

export interface EndStats {
  win: boolean;
  timeSec: number;
  kills: number;
  deaths: number;
  assists: number;
  dmgToChamps: number;
  cs: number;
  lvl: number;
  earned: number;
  playerTeam: number;
  score: [number, number];
  teamTurrets: [number, number];
  dragons: [number, number];
  roster: HudRosterEntry[];
}

interface TimerJob {
  t: number;
  fn: () => void;
}

interface FloatText {
  e: HTMLDivElement;
  p: THREE.Vector3;
  t: number;
}

interface ChampAnim {
  k:
    | 'slash'
    | 'q'
    | 'q3'
    | 'w'
    | 'e'
    | 'r'
    | 'garenR'
    | 'mordeQ'
    | 'mordeE'
    | 'sylasQ'
    | 'sylasW'
    | 'sylasE2'
    | 'sylasR'
    | 'voliQ'
    | 'voliW'
    | 'voliE'
    | 'voliR'
    | 'zacQ'
    | 'zacQSlam'
    | 'zacW'
    | 'zacE'
    | 'zacR'
    | 'hecQ'
    | 'hecW'
    | 'hecE'
    | 'hecR'
    | 'dariusQWindup'
    | 'dariusQ'
    | 'dariusW'
    | 'dariusE'
    | 'dariusR'
    | 'panthQCharge'
    | 'panthQThrust'
    | 'panthQThrow'
    | 'panthWLand'
    | 'panthESlam'
    | 'panthRCharge'
    | 'panthRLand'
    | 'settPunchL'
    | 'settPunchR'
    | 'settQClap'
    | 'settWBlast'
    | 'settE'
    | 'settRLift'
    | 'settRSlam'
    | 'settRLand'
    | 'mfShot'
    | 'mfQ'
    | 'mfE'
    | 'mfR'
    | 'lbCast'
    | 'lbW'
    | 'lbChain'
    | 'lucianShot'
    | 'lucianDouble'
    | 'lucianQ'
    | 'lucianW'
    | 'lucianE'
    | 'lucianR'
    | 'yiQ'
    | 'yiW'
    | 'yiE'
    | 'yiR'
    | 'leeAtk'
    | 'leeQ1'
    | 'leeQ2'
    | 'leeW1'
    | 'leeE1'
    | 'leeR'
    | 'viegoAtk'
    | 'viegoDouble'
    | 'viegoQ'
    | 'viegoW'
    | 'viegoE'
    | 'viegoR'
    | 'blitzAtk'
    | 'blitzQ'
    | 'blitzW'
    | 'blitzE'
    | 'blitzR'
    | 'xinSlash'
    | 'xinQ3'
    | 'xinW1'
    | 'xinW2'
    | 'xinE'
    | 'xinR'
    | 'aatroxAtk'
    | 'aatroxPassive'
    | 'aatroxQ1'
    | 'aatroxQ2'
    | 'aatroxQ3'
    | 'aatroxW'
    | 'aatroxE'
    | 'aatroxR'
    | 'kaynAtk'
    | 'kaynQDash'
    | 'kaynQSpin'
    | 'kaynW'
    | 'kaynR';
  t: number;
  d: number;
  combo?: number;
}

interface DashState {
  dir: THREE.Vector3;
  sp: number;
  left: number;
  totalDist?: number;
  dmg: number;
  kind:
    | 'yasuoE'
    | 'yoneQ3'
    | 'yoneE'
    | 'dianaE'
    | 'pykeE'
    | 'akaliE1'
    | 'akaliE2'
    | 'akaliR1'
    | 'akaliR2'
    | 'sylasW'
    | 'sylasE1'
    | 'sylasE2'
    | 'voliR'
    | 'zacE'
    | 'hecarimE'
    | 'hecarimR'
    | 'dariusR'
    | 'panthW'
    | 'lbW'
    | 'lbRW'
    | 'lucianE'
    | 'leeQ2'
    | 'leeW1'
    | 'viegoPossess'
    | 'viegoW'
    | 'xinE'
    | 'aatroxE'
    | 'kaynQ'
    | 'generic';
  from: THREE.Vector3;
  target?: Unit;
  targetPos?: THREE.Vector3;
  hitSet?: Set<Unit>;
  panthEmp?: boolean;
}

export class LevelSystem {
  static need(l: number) {
    return 180 + l * 100;
  }

  static add(c: Champion, x: number, eng: GameEngine) {
    if (eng.isGuest) return;
    if (c.lvl >= 18) return;
    c.xp += x;
    while (c.lvl < 18 && c.xp >= this.need(c.lvl)) {
      c.xp -= this.need(c.lvl);
      c.lvl++;
      c.sp++;
      c.recalc(false);
      if (c === eng.player) {
        eng.float(c.pos, 'LEVEL UP!', '#8ff');
        eng.audio.sfx('gold');
      }
    }
  }
}

export class ItemSystem {
  static sum(l: number[], x: Record<string, number> | null) {
    const s: Record<string, number> = {
      ad: 0, ar: 0, hp: 0, mp: 0, as: 0, ms: 0, ap: 0, mr: 0, cr: 0, ls: 0, cdr: 0,
    };
    l.forEach(i => {
      const it = ITEMS[i];
      if (!it) return;
      for (const k in s) {
        const val = (it as unknown as Record<string, number | undefined>)[k];
        if (val) s[k] += val;
      }
    });
    if (x) {
      for (const k in x) {
        if (k in s) s[k] += x[k];
      }
    }
    return s;
  }

  static getUpgradeInfo(inv: number[], itemIdx: number): {
    effectiveCost: number;
    ownedSlots: number[];
    ownedCountById: Record<string, number>;
    canFit: boolean;
  } {
    const target = ITEMS[itemIdx];
    if (!target) return { effectiveCost: 999999, ownedSlots: [], ownedCountById: {}, canFit: false };

    const usedSlots = new Set<number>();
    const ownedCountById: Record<string, number> = {};

    const consumeTree = (itemId: string, skipSelf = false): number => {
      const idx = ITEM_BY_ID[itemId];
      if (idx == null) return 0;
      const def = ITEMS[idx];
      if (!skipSelf) {
        for (let s = 0; s < inv.length; s++) {
          if (!usedSlots.has(s) && inv[s] === idx) {
            usedSlots.add(s);
            ownedCountById[itemId] = (ownedCountById[itemId] || 0) + 1;
            return def.c;
          }
        }
      }
      if (!def.recipe || !def.recipe.length) return 0;
      let sum = 0;
      for (const subId of def.recipe) {
        sum += consumeTree(subId, false);
      }
      return sum;
    };

    const discount = target.recipe?.length ? consumeTree(target.id, true) : 0;
    const effectiveCost = Math.max(0, target.c - discount);
    const ownedSlots = Array.from(usedSlots).sort((a, b) => a - b);
    const canFit = inv.length - ownedSlots.length < 6;
    return { effectiveCost, ownedSlots, ownedCountById, canFit };
  }

  static canBuy(c: Champion) {
    return c.items.length < 6 && c.gold >= 250;
  }

  static buy(
    c: Champion,
    i: number,
    audio?: AudioSystem,
  ): { ok: boolean; cost: number; consumed: number[]; reason?: 'pet_limit' | 'space' | 'gold' } {
    const it = ITEMS[i];
    if (!it) return { ok: false, cost: 0, consumed: [], reason: 'gold' };
    if (it.petId && c.items.some(idx => ITEMS[idx]?.petId)) {
      return { ok: false, cost: it.c, consumed: [], reason: 'pet_limit' };
    }
    const info = this.getUpgradeInfo(c.items, i);
    if (!info.canFit || c.gold < info.effectiveCost) {
      return { ok: false, cost: info.effectiveCost, consumed: [], reason: !info.canFit ? 'space' : 'gold' };
    }
    const consumed: number[] = [];
    // Remove owned component slots in descending index order so indices stay valid
    for (let k = info.ownedSlots.length - 1; k >= 0; k--) {
      const slot = info.ownedSlots[k];
      consumed.push(c.items[slot]);
      c.items.splice(slot, 1);
    }
    c.gold -= info.effectiveCost;
    c.items.push(i);
    c.recalc(false);
    audio?.sfx('gold');
    return { ok: true, cost: info.effectiveCost, consumed };
  }

  static sell(c: Champion, s: number) {
    if (s >= c.items.length) return;
    c.gold += ITEMS[c.items[s]].c * 0.7;
    c.items.splice(s, 1);
    c.recalc(false);
  }

  static readonly AI_BUILDS: Record<ChampId, string[]> = {
    yasuo: ['dorans_blade', 'berserkers', 'phantom_dancer', 'infinity_edge', 'immortal_shieldbow', 'bloodthirster', 'guardian_angel'],
    yone: ['dorans_blade', 'berserkers', 'bork', 'infinity_edge', 'immortal_shieldbow', 'deaths_dance', 'guardian_angel'],
    diana: ['dorans_ring', 'sorcerers_shoes', 'nashors', 'lich_bane', 'zhonyas', 'rabadons', 'shadowflame'],
    pyke: ['dorans_blade', 'swifties', 'youmuus', 'collector', 'deaths_dance', 'maw_of_malmortius', 'guardian_angel'],
    akali: ['dorans_ring', 'sorcerers_shoes', 'lich_bane', 'shadowflame', 'zhonyas', 'rabadons', 'void_staff'],
    mordekaiser: ['dorans_ring', 'plated_steelcaps', 'rylais', 'liandrys', 'zhonyas', 'spirit_visage', 'jaksho'],
    garen: ['dorans_blade', 'plated_steelcaps', 'trinity_force', 'phantom_dancer', 'deaths_dance', 'steraks_gage', 'black_cleaver'],
    sylas: ['dorans_ring', 'ionian_boots', 'ludens', 'lich_bane', 'zhonyas', 'rabadons', 'void_staff'],
    volibear: ['dorans_blade', 'plated_steelcaps', 'trinity_force', 'nashors', 'spirit_visage', 'jaksho', 'steraks_gage'],
    zac: ['dorans_shield', 'ionian_boots', 'sunfire_aegis', 'spirit_visage', 'jaksho', 'warmogs', 'thornmail'],
    hecarim: ['dorans_blade', 'swifties', 'trinity_force', 'spear_of_shojin', 'deaths_dance', 'steraks_gage', 'guardian_angel'],
    darius: ['dorans_blade', 'plated_steelcaps', 'trinity_force', 'steraks_gage', 'deaths_dance', 'spirit_visage', 'jaksho'],
    pantheon: ['dorans_blade', 'plated_steelcaps', 'youmuus', 'black_cleaver', 'sundered_sky', 'deaths_dance', 'guardian_angel'],
    sett: ['dorans_blade', 'plated_steelcaps', 'stridebreaker', 'black_cleaver', 'steraks_gage', 'warmogs', 'jaksho'],
    missfortune: ['dorans_blade', 'berserkers', 'collector', 'infinity_edge', 'bloodthirster', 'lord_dominiks', 'guardian_angel'],
    leblanc: ['dorans_ring', 'sorcerers_shoes', 'ludens', 'shadowflame', 'zhonyas', 'rabadons', 'void_staff'],
    lucian: ['dorans_blade', 'berserkers', 'collector', 'navori_flickerblade', 'infinity_edge', 'rapid_firecannon', 'lord_dominiks'],
    masteryi: ['pet_wolf', 'berserkers', 'bork', 'kraken_slayer', 'navori_flickerblade', 'infinity_edge', 'guardian_angel'],
    leesin: ['pet_wolf', 'plated_steelcaps', 'sundered_sky', 'black_cleaver', 'deaths_dance', 'steraks_gage', 'guardian_angel'],
    viego: ['pet_wolf', 'plated_steelcaps', 'kraken_slayer', 'trinity_force', 'bork', 'deaths_dance', 'guardian_angel'],
    blitzcrank: ['dorans_shield', 'swifties', 'frozen_heart', 'archangels', 'jaksho', 'thornmail', 'force_of_nature'],
    xinzhao: ['pet_wolf', 'plated_steelcaps', 'sundered_sky', 'trinity_force', 'deaths_dance', 'steraks_gage', 'guardian_angel'],
    aatrox: ['dorans_blade', 'plated_steelcaps', 'sundered_sky', 'black_cleaver', 'deaths_dance', 'steraks_gage', 'spirit_visage'],
    kayn: ['pet_wolf', 'ionian_boots', 'youmuus', 'black_cleaver', 'sundered_sky', 'deaths_dance', 'guardian_angel'],
  };

  private static tryBuyOrBuild(c: Champion, targetIdx: number): boolean {
    const info = this.getUpgradeInfo(c.items, targetIdx);
    if (!info.canFit && c.items.length >= 6) {
      const starterSlot = c.items.findIndex(idx => ITEMS[idx]?.t === 0);
      if (starterSlot >= 0) {
        this.sell(c, starterSlot);
      }
    }
    const freshInfo = this.getUpgradeInfo(c.items, targetIdx);
    if (freshInfo.canFit && freshInfo.effectiveCost <= c.gold) {
      return this.buy(c, targetIdx).ok;
    }

    const target = ITEMS[targetIdx];
    if (!target?.recipe?.length) return false;

    const candidates: number[] = [];
    const visit = (itemId: string, ownedUsed: Set<number>) => {
      const idx = ITEM_BY_ID[itemId];
      if (idx == null) return;
      const slot = c.items.findIndex((sIdx, si) => !ownedUsed.has(si) && sIdx === idx);
      if (slot >= 0) {
        ownedUsed.add(slot);
        return;
      }
      const subInfo = this.getUpgradeInfo(c.items, idx);
      if (subInfo.canFit && subInfo.effectiveCost <= c.gold) {
        candidates.push(idx);
      }
      const def = ITEMS[idx];
      if (def?.recipe?.length) {
        for (const subId of def.recipe) {
          visit(subId, ownedUsed);
        }
      }
    };
    const used = new Set<number>();
    for (const subId of target.recipe) {
      visit(subId, used);
    }
    candidates.sort((a, b) => ITEMS[b].c - ITEMS[a].c);
    for (const candIdx of candidates) {
      if (this.buy(c, candIdx).ok) return true;
    }
    return false;
  }

  static autoBuy(c: Champion) {
    const basePlan = this.AI_BUILDS[c.def.id] ?? this.AI_BUILDS.garen;
    const isJgl = c.roleIdx === 1 || c.spells.includes(8);
    const jglPetId =
      c.def.id === 'zac'
        ? 'pet_frog'
        : c.def.id === 'volibear' || c.def.id === 'pyke' || c.def.id === 'masteryi' || c.def.id === 'viego'
          ? 'pet_wolf'
          : 'pet_fox';
    const plan = isJgl ? [jglPetId, ...basePlan.slice(1)] : basePlan;
    const starterId = plan[0];
    const hasCompletedLegendary = c.items.some(idx => ITEMS[idx]?.t === 3);

    for (let step = 0; step < 8 && c.gold >= 250; step++) {
      let bought = false;
      for (const itemId of plan) {
        const idx = ITEM_BY_ID[itemId];
        if (idx == null) continue;
        // Skip re-buying starter once AI has progressed beyond early game
        if (itemId === starterId && (c.items.includes(idx) || c.items.length >= 2 || hasCompletedLegendary || c.lvl >= 5)) {
          continue;
        }
        // Only own 1 pair of boots
        if (ITEMS[idx].t === 4 && c.items.some(owned => ITEMS[owned]?.t === 4)) {
          continue;
        }
        if (c.items.includes(idx)) continue;

        if (this.tryBuyOrBuild(c, idx)) {
          bought = true;
          break;
        }
      }
      if (!bought) break;
    }
  }
}

export class Unit {
  eng: GameEngine;
  team: number;
  pos: THREE.Vector3;
  r: number;
  type: 'champ' | 'minion' | 'monster' | 'tower' | 'nexus';
  hb: number;
  alive = true;
  hp = 1;
  maxhp = 1;
  armor = 0;
  shield = 0;
  shT = 0;
  atkCD = 0;
  inBrush = false;
  swing = 0;
  ranged = false;
  ad = 0;
  as = 1;
  range = 1.5;
  ms = 3.5;
  msMul = 1;
  aggroT = -9;
  aggroOn: Unit | null = null;
  airborneT = 0;
  airbornePeak = 1.9;
  airborneDur = 1.0;
  stunT = 0;
  fearT = 0;
  fearFrom = new THREE.Vector3();
  igniteT = 0;
  slowT = 0;
  eMarkUntil: [number, number] = [-99, -99];
  moonlightUntil: [number, number] = [-99, -99];
  voliWMarkUntil: [number, number] = [-99, -99];
  dariusBleedStacks = 0;
  dariusBleedT = 0;
  dariusBleedSrc: Champion | null = null;
  dariusBleedTickT = 0;
  settGrabbedBy: Champion | null = null;
  lbSigilUntil = -99;
  lbSigilSrc: Champion | null = null;
  lbSigilIsMimic = false;
  lucianWMarkUntil = -99;
  lucianWMarkTeam = -1;
  revealedByTeam: [number, number] = [-99, -99];
  leeEMarkUntil: [number, number] = [-99, -99];
  leeCrippleUntil = -99;
  viegoMarkUntil: [number, number] = [-99, -99];
  xinChallengeUntil = -99;
  xinChallengeTeam = -1;
  lastDamagedT = -99;
  sd?: number;
  netId = '';
  netTargetPos: THREE.Vector3 | null = null;
  netTargetRotY: number | null = null;
  netVelX = 0;
  netVelZ = 0;
  netSnapAge = 0;
  mesh: THREE.Group;
  el: HTMLDivElement;

  constructor(eng: GameEngine, team: number, pos: THREE.Vector3, r: number, type: Unit['type'], hb: number) {
    this.eng = eng;
    this.team = team;
    this.pos = pos.clone();
    this.r = r;
    this.type = type;
    this.hb = hb;
    this.mesh = new THREE.Group();
    this.mesh.position.copy(pos);
    eng.scene.add(this.mesh);
    this.el = eng.createBar(this);
    eng.units.push(this);
  }

  seenBy(t: number): boolean {
    if (this.team === t) return true;
    if (this.type === 'tower' || this.type === 'nexus') return true;
    if ((t === 0 || t === 1) && this.revealedByTeam[t] > this.eng.t) return true;
    if (this instanceof Champion && this.def.id === 'pyke' && this.pykeWT > 0) {
      return this.eng.units.some(
        a => a.alive && a.team === t && a.pos.distanceTo(this.pos) < (a.type === 'tower' ? 11 : 5.5),
      );
    }
    if (this instanceof Champion && this.def.id === 'akali' && this.akaliInShroud && this.akaliRevealT <= 0) {
      return this.eng.units.some(
        a => a.alive && a.team === t && a.pos.distanceTo(this.pos) < (a.type === 'tower' ? 11 : 2.5),
      );
    }
    if (this instanceof Champion && this.def.id === 'viego' && this.viegoInMist && this.viegoRevealT <= 0) {
      return this.eng.units.some(
        a => a.alive && a.team === t && a.pos.distanceTo(this.pos) < (a.type === 'tower' ? 11 : 4.8),
      );
    }
    if (this instanceof Champion && this.def.id === 'leblanc' && this.lbStealthT > 0) {
      return this.eng.units.some(
        a => a.alive && a.team === t && a.pos.distanceTo(this.pos) < (a.type === 'tower' ? 11 : 2.5),
      );
    }
    if (this.inBrush) {
      return (
        this.eng.units.some(
          a => a.alive && a.team === t && Math.hypot(a.pos.x - this.pos.x, a.pos.z - this.pos.z) < 7.8,
        ) ||
        this.eng.wards.some(
          wd => !wd.dead && wd.team === t && Math.hypot(wd.pos.x - this.pos.x, wd.pos.z - this.pos.z) < 7.8,
        )
      );
    }
    // Fog of War vision radius check (allied champs, towers, nexus, minions, wards & Scuttle Crab shrines)
    for (const a of this.eng.units) {
      if (!a.alive || a.team !== t) continue;
      const vr = a.type === 'nexus' ? 24 : a.type === 'tower' ? 20 : a.type === 'champ' ? 19.5 : 12.5;
      const dx = a.pos.x - this.pos.x;
      const dz = a.pos.z - this.pos.z;
      if (dx * dx + dz * dz <= vr * vr) return true;
    }
    for (const wd of this.eng.wards) {
      if (!wd.dead && wd.team === t) {
        const dx = wd.pos.x - this.pos.x;
        const dz = wd.pos.z - this.pos.z;
        if (dx * dx + dz * dz <= 11.5 * 11.5) return true;
      }
    }
    for (const sh of this.eng.scuttleShrineVision) {
      if (sh.team === t && sh.until > this.eng.t) {
        const dx = sh.x - this.pos.x;
        const dz = sh.z - this.pos.z;
        if (dx * dx + dz * dz <= 14.5 * 14.5) return true;
      }
    }
    return false;
  }

  face(d: THREE.Vector3, dt = 0.12) {
    if (d.lengthSq() > 0.0001) {
      const target = Math.atan2(d.x, d.z);
      const cur = this.mesh.rotation.y;
      let diff = ((target - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      const alpha = Math.min(1, dt * 15);
      this.mesh.rotation.y = cur + diff * alpha;
    }
  }

  stun(dur = 1.0) {
    if (!this.alive || this.type === 'tower' || this.type === 'nexus') return;
    this.stunT = Math.max(this.stunT, dur);
    if (this.seenBy(this.eng.playerTeam)) {
      FX.ring(this.pos, 1.4, 0xfef08a, 0.35);
      this.eng.float(this.pos, '기절!', '#fde047');
    }
  }

  knockUp(dur = 1.0, peak = 2.0) {
    if (!this.alive || this.type === 'tower' || this.type === 'nexus') return;
    if (this.airborneT <= 0) {
      this.airborneDur = dur;
      this.airbornePeak = peak;
    } else {
      this.airborneDur = Math.max(this.airborneDur, dur);
      this.airbornePeak = Math.max(this.airbornePeak, peak);
    }
    this.airborneT = Math.max(this.airborneT, dur);
    if (this.seenBy(this.eng.playerTeam)) {
      FX.airborneBurst(this.pos);
      this.eng.float(this.pos, '에어본!', '#7dd3fc');
      this.eng.audio.sfx('airborne');
    }
  }

  fear(from: THREE.Vector3, dur = 1.25) {
    if (!this.alive || this.type === 'tower' || this.type === 'nexus') return;
    this.fearT = Math.max(this.fearT, dur);
    this.fearFrom.copy(from);
    if (this.seenBy(this.eng.playerTeam)) {
      FX.ring(this.pos, 1.5, 0x34d399, 0.38);
      this.eng.float(this.pos, '공포!', '#34d399');
    }
  }

  update(dt: number) {
    if (this.stunT > 0) {
      this.stunT = Math.max(0, this.stunT - dt);
    }
    if (this.fearT > 0) {
      this.fearT = Math.max(0, this.fearT - dt);
    }
    if (this.igniteT > 0) {
      this.igniteT = Math.max(0, this.igniteT - dt);
    }
    if (this.slowT > 0) {
      if (this instanceof Champion && this.yiRT > 0) this.slowT = 0;
      else this.slowT = Math.max(0, this.slowT - dt);
    }
    if (this.dariusBleedT > 0 && this.alive) {
      this.dariusBleedT -= dt;
      this.dariusBleedTickT -= dt;
      if (this.dariusBleedTickT <= 0) {
        this.dariusBleedTickT = 0.75;
        const src = this.dariusBleedSrc;
        if (src && this.dariusBleedStacks > 0) {
          const tickDmg = (7 + 2.2 * src.lvl + src.ad * 0.16) * this.dariusBleedStacks * 0.75;
          this.hit(tickDmg, src, false);
        }
      }
      if (this.dariusBleedT <= 0 || !this.alive) {
        this.dariusBleedT = 0;
        this.dariusBleedStacks = 0;
        this.dariusBleedSrc = null;
        this.dariusBleedTickT = 0;
      }
    }
    this.msMul = this.fearT > 0 ? 0.62 : this.leeCrippleUntil > this.eng.t ? 0.48 : this.slowT > 0 ? 0.72 : 1;
    if (this.airborneT > 0) {
      this.airborneT = Math.max(0, this.airborneT - dt);
      if (this.airborneT <= 0) {
        this.airborneDur = 1.0;
        this.airbornePeak = 1.9;
      }
    }
  }

  hit(raw: number, src: Unit | null, magic = false, armorPen = 0, isTrueDmg = false) {
    if (!this.alive || this.eng.isGuest) return;
    if (this instanceof Champion && (this.yiQActiveT > 0 || this.viegoPossessDashT > 0 || this.kaynRActiveT > 0)) return;
    if (this instanceof Champion && this.def.id === 'pantheon') {
      if (this.panthRAirborne) return;
      if (this.panthET > 0 && src && src !== this) {
        const dx = src.pos.x - this.pos.x;
        const dz = src.pos.z - this.pos.z;
        const dist = Math.hypot(dx, dz);
        const dot = dist > 0.05 ? (dx / dist) * this.panthEDir.x + (dz / dist) * this.panthEDir.z : 1;
        if (dist < 1.15 || dot >= -0.05) {
          if (this.panthBlockFxT <= 0 && this.seenBy(this.eng.playerTeam)) {
            this.panthBlockFxT = 0.24;
            FX.pantheonBlockSpark(this.pos, this.panthEYaw, this.rig.skinTrim ?? 0x38bdf8);
            this.eng.audio.sfx('panthBlock');
            this.eng.float(this.pos, '방패 방어!', '#7dd3fc');
          }
          return;
        }
      }
    }
    if (
      this instanceof Champion &&
      this.def.id === 'xinzhao' &&
      this.xinRT > 0 &&
      src &&
      src !== this &&
      src.type !== 'tower' &&
      src.type !== 'nexus' &&
      src.pos.distanceTo(this.pos) > 5.2
    ) {
      if (this.xinBlockFxT <= 0 && this.seenBy(this.eng.playerTeam)) {
        this.xinBlockFxT = 0.24;
        FX.xinDeflectSpark(this.pos, src.pos, this.rig.skinTrim ?? 0xfacc15);
        this.eng.audio.sfx('xinDeflect');
        this.eng.float(this.pos, '결계 방어!', '#fef08a');
      }
      return;
    }
    if (src && (src as Champion).exh > 0 && !isTrueDmg) raw *= 0.65;
    const effArmor = magic ? this.armor * 0.6 : this.armor * (1 - armorPen);
    let d = isTrueDmg ? raw : (raw * 100) / (100 + Math.max(0, effArmor));
    if (this instanceof Champion && this.yiWT > 0 && !isTrueDmg) {
      d *= this.yiWEarlyT > 0 ? 0.2 : 0.35;
    }

    // Turret Backdoor Reinforcement (55% damage reduction without nearby enemy minions)
    if (this.type === 'tower') {
      const hasEnemyMinion = this.eng.units.some(
        m => m.alive && m.type === 'minion' && m.team !== this.team && m.pos.distanceTo(this.pos) <= this.range + 2.0,
      );
      if (!hasEnemyMinion) d *= 0.45;
    }

    // Yasuo Passive Flow Shield trigger!
    if (this.type === 'champ') {
      const ch = this as unknown as Champion;
      if (ch.def.id === 'yasuo' && ch.mp >= 100 && src && src.type !== 'minion' && this.shield <= 0) {
        ch.mp = 0;
        ch.shield = 115 + ch.lvl * 28;
        ch.shT = 1.6;
        FX.ball(ch.pos, 2.1, 0x7dd3fc, 0.45);
        this.eng.float(ch.pos, '기류 보호막!', '#7dd3fc');
        this.eng.audio.sfx('w');
      }
    }

    if (this.shield > 0 && !isTrueDmg) {
      const a = Math.min(this.shield, d);
      this.shield -= a;
      d -= a;
    }
    if (d < 1) return;
    this.hp -= d;
    this.lastDamagedT = this.eng.t;

    if (src && src instanceof Champion && src.alive && this.team !== src.team) {
      if (this.type === 'champ') {
        src.dmgToChamps += d;
        if (src.def.id === 'kayn' && this instanceof Champion) {
          src.kaynLastChampDmgT = this.eng.t;
          if (src.kaynForm === 'shadow' && src.kaynShadowArmed) {
            src.kaynShadowArmed = false;
            src.kaynShadowPassiveT = 3.0;
          }
          if (src.kaynForm === 'base' && !src.kaynReadyForm) {
            const gain = Math.min(18, 6.5 + this.eng.t / 55);
            if (this.ranged) src.kaynBlueOrbs = Math.min(100, src.kaynBlueOrbs + gain);
            else src.kaynRedOrbs = Math.min(100, src.kaynRedOrbs + gain);
            if (src.kaynBlueOrbs + src.kaynRedOrbs >= 100) {
              src.kaynReadyForm = src.kaynBlueOrbs >= src.kaynRedOrbs ? 'shadow' : 'rhaast';
              src.kaynAltUnlockT = 12.0;
              if (src === this.eng.player) {
                this.eng.audio.sfx('kaynTransform');
                this.eng.float(
                  src.pos,
                  src.kaynReadyForm === 'shadow' ? '그림자 암살자 변신 가능!' : '라아스트 변신 가능!',
                  src.kaynReadyForm === 'shadow' ? '#38bdf8' : '#ef4444',
                );
              }
            }
          }
        }
      }
      if (src.leeW2ActiveT > 0 && this.type !== 'tower' && this.type !== 'nexus') {
        const vampRatio = (0.14 + 0.03 * (src.leeW2Lv - 1)) * (this.type === 'champ' ? 1 : 0.45);
        src.hp = Math.min(src.maxhp, src.hp + d * vampRatio);
      }
    }

    // Hecarim W (Spirit of Dread): heal Hecarim for 25% of damage nearby enemies take
    if (this.type !== 'tower' && this.type !== 'nexus') {
      for (const u of this.eng.units) {
        if (
          u instanceof Champion &&
          u.alive &&
          u.def.id === 'hecarim' &&
          u.hecWT > 0 &&
          u.team !== this.team &&
          u.pos.distanceTo(this.pos) <= 4.6 + this.r
        ) {
          const cap = this.type === 'champ' ? d * 0.25 : Math.min(28, d * 0.14);
          u.hp = Math.min(u.maxhp, u.hp + cap);
        }
      }
    }

    // Yone E Soul Unbound death-mark damage tracking, Pyke Grey Health & Mordekaiser W Soul Shield charge!
    if (!isTrueDmg && src && src.type === 'champ' && this.type === 'champ' && this.team !== src.team) {
      const yone = src as unknown as Champion;
      if (yone.def.id === 'yone' && yone.eSpiritT > 0) {
        yone.eMarked.set(this, (yone.eMarked.get(this) || 0) + d);
      }
    }
    if (src && src instanceof Champion && src.def.id === 'mordekaiser' && this.team !== src.team && src.mordeWActiveT <= 0) {
      const cap = Math.max(1, src.maxhp * 0.3);
      const gain = ((this.type === 'champ' ? 0.35 : 0.14) * d / cap) * 100;
      src.mp = Math.min(src.maxmp, src.mp + Math.min(28, gain));
    }
    if (this.type === 'champ' && src && src.team !== this.team) {
      const targetChamp = this as unknown as Champion;
      if (targetChamp.def.id === 'pyke' && src.type === 'champ') {
        targetChamp.pykeGreyHp = Math.min(targetChamp.maxhp * 0.6, targetChamp.pykeGreyHp + d * 0.42);
      } else if (targetChamp.def.id === 'mordekaiser' && targetChamp.mordeWActiveT <= 0) {
        const cap = Math.max(1, targetChamp.maxhp * 0.3);
        const gain = ((d * 0.15) / cap) * 100;
        targetChamp.mp = Math.min(targetChamp.maxmp, targetChamp.mp + Math.min(22, gain));
      } else if (targetChamp.def.id === 'sett') {
        targetChamp.mp = Math.min(targetChamp.maxmp, targetChamp.mp + d);
        targetChamp.settGritHoldT = 4.0;
      }
    }

    // Lucian W Ardent Blaze mark movement speed trigger when Lucian damages marked enemy
    if (
      src &&
      src instanceof Champion &&
      src.alive &&
      src.def.id === 'lucian' &&
      this.team !== src.team &&
      this.lucianWMarkUntil > this.eng.t
    ) {
      const wasReady = src.lucianWMsT <= 0.15;
      src.lucianWMsT = 1.6;
      if (wasReady && src.seenBy(this.eng.playerTeam)) {
        FX.lucianWMarkProc(src.pos, src.rig.skinAccent ?? 0x38bdf8);
      }
    }

    if (this.seenBy(this.eng.playerTeam)) {
      this.eng.float(
        this.pos,
        Math.round(d).toString(),
        isTrueDmg ? '#f8fafc' : this.team === this.eng.playerTeam ? '#ff7070' : magic ? '#7dd3fc' : '#ffffff',
      );
      this.eng.audio.sfx('hit');
    }
    if (src && src.type === 'champ' && this.type === 'champ') {
      src.aggroT = this.eng.t;
      src.aggroOn = this;
      if (src.team !== this.team) {
        (this as unknown as Champion).hitBy.set(src as unknown as Champion, this.eng.t);
      }
    }
    if (this.type === 'champ') {
      const ch = this as unknown as Champion;
      ch.cancelRecall();
      ch.tpT = 0;
    }
    if (this.hp <= 0) {
      if (this instanceof Champion && this.def.id === 'zac' && this.zacPassiveCD <= 0 && this.zacReviveT <= 0) {
        this.triggerZacPassiveSplit(src);
        return;
      }
      this.hp = 0;
      this.die(src);
      return;
    }

    // LeBlanc Mirror Image passive (< 40% HP: brief invisibility + controllable decoy clone)
    if (
      this instanceof Champion &&
      this.def.id === 'leblanc' &&
      this.alive &&
      this.hp > 0 &&
      this.hp <= this.maxhp * 0.4 &&
      this.lbPassiveCD <= 0
    ) {
      this.triggerLeblancMirrorImage(src);
    }

    // Blitzcrank Mana Barrier passive (<= 30% HP: mana-scaling shield for 10s, 60s CD)
    if (
      this instanceof Champion &&
      this.def.id === 'blitzcrank' &&
      this.alive &&
      this.hp > 0 &&
      this.hp <= this.maxhp * 0.3 &&
      this.blitzPassiveCD <= 0
    ) {
      const barrier = Math.max(120, this.mp * 0.35);
      this.shield = Math.max(this.shield, barrier);
      this.shT = Math.max(this.shT, 10.0);
      this.blitzPassiveCD = 60.0;
      if (this.seenBy(this.eng.playerTeam)) {
        FX.blitzManaBarrier(this.pos, this.rig.skinAccent ?? 0x38bdf8, this.rig.skinTrim ?? 0xa78bfa);
        this.eng.audio.sfx('blitzPassive');
        this.eng.float(this.pos, `마나 보호막 +${Math.round(barrier)}`, '#38bdf8');
      }
    }
  }

  die(s: Unit | null) {
    if (this.eng.isGuest) return;
    this.alive = false;
    this.airborneT = 0;
    this.stunT = 0;
    this.fearT = 0;
    this.dariusBleedStacks = 0;
    this.dariusBleedT = 0;
    this.dariusBleedSrc = null;
    this.dariusBleedTickT = 0;
    this.settGrabbedBy = null;
    this.mesh.visible = false;
    CombatSystem.reward(this, s, this.eng);
  }
}

export class Champion extends Unit {
  def: ChampDef;
  ai: boolean;
  playerName = '';
  netMoving = false;
  skinIdx = 0;
  undoStack: { k: 'b' | 's'; i: number; g: number; consumed?: number[] }[] = [];
  lvl = 1;
  xp = 0;
  items: number[] = [];
  gold = 500;
  earned = 0;
  kills = 0;
  deaths = 0;
  assists = 0;
  dmgToChamps = 0;
  cs = 0;
  cd: [number, number, number, number] = [0, 0, 0, 0];
  scd: [number, number] = [0, 0];
  spells: [number, number] = [0, 1];
  rb: Record<string, number> | null = null;
  exh = 0;
  gh = 0;
  tpT = 0;
  tpPos?: THREE.Vector3;
  msT = 0;
  qT = 0;
  qd = 0;
  spin = 0;
  stk = 0;
  spinD = 0;
  sil = 0;
  sp = 1;
  sl: [number, number, number, number] = [0, 0, 0, 0];
  maxmp = 0;
  mp = 0;
  cr = 0;
  ls = 0;
  cdr = 0;
  bonusAS = 0;
  moveT: THREE.Vector3 | null = null;
  atkT: Unit | null = null;
  amove = false;
  recall = 0;
  dash: DashState | null = null;
  deadT = 0;
  aiT = 1;
  retreat = false;
  diff!: DiffCfg;
  lane = 2;
  roleIdx = 2;
  hitBy = new Map<Champion, number>();
  killStreak = 0;
  multiKill = 0;
  multiKillT = 0;
  aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
  aiStrafeT = 1.4 + Math.random() * 1.5;
  aiProgTimer = 0;
  aiProgAnchor = new THREE.Vector3();
  aiNavGoal: THREE.Vector3 | null = null;
  aiNavT = 0;

  // Yasuo & Yone shared / hero-specific state
  combo = 0;
  qStacks = 0;
  qExpireT = 0;
  eStacks = 0;
  eExpireT = 0;
  eqPending = false;
  rActiveT = 0;
  rBuffT = 0;
  walkPhase = 0;

  // Yone-specific state
  yoneAtkStep = 0;
  eSpiritT = 0;
  eAnchor: THREE.Vector3 | null = null;
  eMarked = new Map<Unit, number>();
  eGhost: THREE.Group | null = null;
  eTether: THREE.Line | null = null;
  rChannelT = 0;

  // Diana-specific state
  ap = 0;
  dianaPassiveHits = 0;
  dianaAsBuffT = 0;
  dianaWT = 0;
  dianaWOrbsLeft: [boolean, boolean, boolean] = [false, false, false];
  dianaWOrbAngle = 0;
  dianaWRefreshed = false;

  // Pyke-specific state
  pykeGreyHp = 0;
  pykeWT = 0;
  pykeWRippleT = 0;
  pykeRResetT = 0;
  pykeStep = 0;
  pykeEPhantom: { pos: THREE.Vector3; t: number; dmg: number; mesh: THREE.Group } | null = null;

  // Akali-specific state
  akaliPassiveT = 0;
  akaliStep = 0;
  akaliInShroud = false;
  akaliRevealT = 0;
  akaliEMarkT = 0;
  akaliEMarkUnit: Unit | null = null;
  akaliEMarkShroud: AkaliShroudEntity | null = null;
  akaliR2T = 0;
  akaliRing: { pos: THREE.Vector3; t: number; mesh: THREE.Mesh } | null = null;

  // Mordekaiser-specific state
  mordeStacks = 0;
  mordeStackDecayT = 0;
  mordePassiveT = 0;
  mordePassiveTickT = 0;
  mordeStep = 0;
  mordeWActiveT = 0;
  mordeRealmT = 0;
  mordeRealmVictim: Champion | null = null;
  mordeRealmCenter: THREE.Vector3 | null = null;
  mordeStolenAd = 0;
  mordeStolenAp = 0;
  mordeStolenArmor = 0;
  mordeStolenHp = 0;
  mordeStolenAs = 0;
  mordeBonusStatsT = 0;
  mordeDrainedT = 0;

  // Sylas-specific state
  sylasPassiveStacks = 0;
  sylasPassiveT = 0;
  sylasStep = 0;
  sylasE2T = 0;
  sylasStolenId: ChampId | null = null;
  sylasStolenT = 0;

  // Volibear-specific state
  voliStacks = 0;
  voliStackT = 0;
  voliQT = 0;
  voliRT = 0;
  voliRBonusHp = 0;
  voliStep = 0;

  // Jungle Pet state (Jungler role / Smite only)
  petId: JunglePetId | null = null;
  petStacks = 0;
  petRig: JunglePetRig | null = null;
  petPos = new THREE.Vector3();
  petAttackCD = 0;
  petShieldCD = 0;
  petFoxMsT = 0;

  // Zac-specific state
  zacPassiveCD = 0;
  zacReviveT = 0;
  zacReviveCenter: THREE.Vector3 | null = null;
  zacReviveLastSrc: Unit | null = null;
  zacQTarget: Unit | null = null;
  zacQ2T = 0;
  zacQDir = new THREE.Vector3(0, 0, 1);
  zacECharging = false;
  zacEChargeT = 0;
  zacEChargeAim = new THREE.Vector3();
  zacRT = 0;
  zacRBounceCD = 0;
  zacBounceCount = 0;
  zacStep = 0;

  // Hecarim-specific state
  hecQStacks = 0;
  hecQExpireT = 0;
  hecWT = 0;
  hecWTickT = 0;
  hecET = 0;
  hecEElapsed = 0;
  hecStep = 0;
  hecBonusAd = 0;

  // Darius-specific state
  dariusMightT = 0;
  dariusQWindupT = 0;
  dariusWT = 0;
  dariusRResetT = 0;
  dariusStep = 0;

  // Pantheon-specific state (Mortal Will, Comet Spear hold, Empowered W burst, Aegis Assault, Grand Starfall)
  panthStacks = 0;
  panthQCharging = false;
  panthQChargeT = 0;
  panthQChargeAim = new THREE.Vector3();
  panthEmpWT = 0;
  panthEmpWLeft = 0;
  panthEmpWTickT = 0;
  panthEmpWTgt: Unit | null = null;
  panthET = 0;
  panthEElapsed = 0;
  panthETickT = 0;
  panthEFullCd = 14;
  panthEDir = new THREE.Vector3(0, 0, 1);
  panthEYaw = 0;
  panthEWasEmp = false;
  panthEMsT = 0;
  panthBlockFxT = 0;
  panthRPhase: null | 'charge' | 'ascend' | 'descend' = null;
  panthRT = 0;
  panthRAirborne = false;
  panthRStart = new THREE.Vector3();
  panthREnd = new THREE.Vector3();
  panthRLv = 1;
  panthStep = 0;

  // Sett-specific state (Pit Grit 1-2 punches, Knuckle Down Q, Haymaker W windup, Facebreaker E, Showstopper R)
  settPunchStep = 0;
  settPunchResetT = 0;
  settGritHoldT = 0;
  settQT = 0;
  settQLeft = 0;
  settQMsT = 0;
  settWT = 0;
  settWDir = new THREE.Vector3(0, 0, 1);
  settWYaw = 0;
  settWGritSpent = 0;
  settWLv = 1;
  settRPhase: null | 'lift' | 'slam' = null;
  settRT = 0;
  settRLv = 1;
  settRDir = new THREE.Vector3(0, 0, 1);
  settRYaw = 0;
  settRStart = new THREE.Vector3();
  settREnd = new THREE.Vector3();
  settRTarget: Champion | null = null;
  settRInitBonusHp = 0;

  // Miss Fortune-specific state (Love Tap, Double Up, Strut, Bullet Time)
  mfShotStep = 0;
  mfLastTarget: Unit | null = null;
  mfWT = 0;
  mfRChannelT = 0;
  mfRTickCD = 0;
  mfRTicksLeft = 0;
  mfRDir = new THREE.Vector3(0, 0, 1);
  mfRLv = 1;

  // LeBlanc-specific state (Mirror Image, Sigil, Distortion pads, Ethereal Chains, Mimic)
  lbPassiveCD = 0;
  lbStealthT = 0;
  lbLastSkill: 0 | 1 | 2 = 0;
  lbWPadT = 0;
  lbWFullCd = 0;
  lbWPadPos = new THREE.Vector3();
  lbWPadFx: ReturnType<typeof buildLeblancPadMesh> | null = null;
  lbRWPadT = 0;
  lbRWFullCd = 0;
  lbRWPadPos = new THREE.Vector3();
  lbRWPadFx: ReturnType<typeof buildLeblancPadMesh> | null = null;
  lbChain: { target: Unit; t: number; dmg: number; mimic: boolean; tether: ReturnType<typeof buildLeblancTetherMesh> } | null = null;

  // Lucian-specific state (Lightslinger double-shot, W Ardent Blaze MS burst, E dash, R mobile Culling)
  lucianShotStep = 0;
  lucianPassiveT = 0;
  lucianWMsT = 0;
  lucianRChannelT = 0;
  lucianRTickCD = 0;
  lucianRTicksLeft = 0;
  lucianRDir = new THREE.Vector3(0, 0, 1);
  lucianRLv = 1;

  // Master Yi-specific state (Double Strike, Alpha Strike Q untargetable, Meditate W, Wuju Style E, Highlander R)
  yiDoubleCount = 0;
  yiDoubleResetT = 0;
  yiQActiveT = 0;
  yiQStep = 0;
  yiWT = 0;
  yiWTickT = 0;
  yiWEarlyT = 0;
  yiET = 0;
  yiRT = 0;
  yiGhostCd = 0;
  yiStep = 0;

  // Lee Sin-specific state (Flurry passive, Q1/Q2 Sonic Wave, W1/W2 Safeguard, E1/E2 Tempest, R Dragon's Rage knockback)
  leeFlurryLeft = 0;
  leeFlurryT = 0;
  leeQMarkUnit: Unit | null = null;
  leeQMarkT = 0;
  leeQMarkLv = 1;
  leeW2T = 0;
  leeW2Lv = 1;
  leeW2ActiveT = 0;
  leeE2T = 0;
  leeE2Lv = 1;
  leePunchStep = 0;
  leeKickKnock: {
    dir: THREE.Vector3;
    sp: number;
    left: number;
    src: Champion;
    collDmg: number;
    hitSet: Set<Unit>;
  } | null = null;

  // Viego-specific state (Sovereign's Domination possession, Q Mist Mark 2-hit, W charge stun-lunge, E Mist camouflage, R Heartbreaker)
  viegoInMist = false;
  viegoRevealT = 0;
  viegoWCharging = false;
  viegoWChargeT = 0;
  viegoWChargeAim = new THREE.Vector3();
  viegoPossessT = 0;
  viegoPossessName: string | null = null;
  viegoPossessDashT = 0;
  viegoFreeRT = 0;
  viegoStep = 0;

  // Blitzcrank-specific state (Mana Barrier passive, W Overdrive & slow, E Power Fist, Q Rocket Grab flight)
  blitzPassiveCD = 0;
  blitzWT = 0;
  blitzWSlowT = 0;
  blitzET = 0;
  blitzPunchStep = 0;
  blitzQFlying = false;

  // Xin Zhao-specific state (Determination 3rd-hit heal/dmg, Q Three Talon Strike, E AS buff, R Crescent Guard barrier)
  xinPassiveCount = 0;
  xinQLeft = 0;
  xinQT = 0;
  xinET = 0;
  xinRT = 0;
  xinStep = 0;
  xinBlockFxT = 0;

  // Blue Buff (Crest of Insight)
  blueBuffT = 0;

  // Aatrox-specific state (Deathbringer Stance, 3-cast Q combo, Umbral Dash passive omnivamp, World Ender R)
  aatroxPassiveCD = 0;
  aatroxQStep = 0;
  aatroxQT = 0;
  aatroxRT = 0;
  aatroxStep = 0;

  // Kayn-specific state (The Darkin Scythe 2-form orb transformation, E wall-walking, R infestation)
  kaynForm: 'base' | 'shadow' | 'rhaast' = 'base';
  kaynBlueOrbs = 0;
  kaynRedOrbs = 0;
  kaynReadyForm: 'shadow' | 'rhaast' | null = null;
  kaynAltUnlockT = 0;
  kaynET = 0;
  kaynEWallHealed = false;
  kaynEInWall = false;
  kaynRActiveT = 0;
  kaynRRecastLock = 0;
  kaynRTarget: Champion | null = null;
  kaynShadowPassiveT = 0;
  kaynShadowArmed = false;
  kaynLastChampDmgT = -99;
  kaynStep = 0;

  rig!: ChampRig;
  an: ChampAnim | null = null;
  recallVfx: ReturnType<typeof buildRecallEffectMesh> | null = null;

  applyKaynShadowBonus(target: Unit, rawPhys: number) {
    if (this.def.id !== 'kayn' || this.kaynForm !== 'shadow' || !(target instanceof Champion) || !target.alive) return;
    if (this.kaynShadowArmed) {
      this.kaynShadowArmed = false;
      this.kaynShadowPassiveT = 3.0;
    }
    if (this.kaynShadowPassiveT > 0 && rawPhys > 0) {
      const ratio = 0.18 + (0.24 * (this.lvl - 1)) / 17;
      target.hit(rawPhys * ratio, this, true);
    }
  }

  applyKaynRhaastVamp(rawDmg: number, target: Unit) {
    if (this.def.id !== 'kayn' || this.kaynForm !== 'rhaast' || !this.alive) return;
    if (!(target instanceof Champion) || rawDmg <= 0) return;
    const ratio = 0.28 + (0.12 * (this.lvl - 1)) / 17;
    const heal = rawDmg * ratio;
    if (heal > 0) this.hp = Math.min(this.maxhp, this.hp + heal);
  }

  finishKaynR(aimDir?: THREE.Vector3) {
    if (this.kaynRActiveT <= 0 && !this.kaynRTarget) return;
    const tgt = this.kaynRTarget;
    this.kaynRActiveT = 0;
    this.kaynRRecastLock = 0;
    this.kaynRTarget = null;
    const exitDir = aimDir && aimDir.lengthSq() > 0.01
      ? aimDir.clone().setY(0).normalize()
      : V(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    if (tgt) {
      this.pos.copy(tgt.pos).addScaledVector(exitDir, 2.25);
    } else {
      this.pos.addScaledVector(exitDir, 1.5);
    }
    CombatSystem.resolveJumpLanding(this.pos, exitDir, this.r);
    this.face(exitDir);
    this.an = { k: 'kaynR', t: 0, d: 0.34 };
    FX.kaynRInfest(this.pos, true, exitDir, this.kaynForm, this.rig.skinAccent, this.rig.skinTrim);
    this.eng.audio.sfx('kaynRExit');
    if (this.kaynForm === 'shadow') {
      this.kaynShadowArmed = true;
      this.kaynShadowPassiveT = 3.0;
    }
    if (tgt && tgt.alive && tgt.team !== this.team && CombatSystem.ok(tgt)) {
      const lv = Math.max(1, this.sl[3]);
      const bonusAd = Math.max(0, this.ad - this.def.ad);
      let dm = 165 + 100 * lv + bonusAd * 1.65;
      if (this.kaynForm === 'rhaast') {
        const pctHp = 0.15 + 0.1 * (this.ad / 100);
        dm = Math.max(dm * 0.85, tgt.maxhp * pctHp + 90 * lv);
      }
      const prevHp = tgt.hp;
      tgt.hit(dm, this);
      this.applyKaynShadowBonus(tgt, dm);
      if (this.kaynForm === 'rhaast') {
        const dealt = Math.max(dm * 0.45, prevHp - Math.max(0, tgt.hp));
        const heal = dealt * 0.72;
        this.hp = Math.min(this.maxhp, this.hp + heal);
        if (this === this.eng.player) this.eng.float(this.pos, `+${Math.round(heal)}`, '#fca5a5');
      }
      FX.yasuoHitSparks(tgt.pos, true, this.kaynForm === 'shadow' ? 0x38bdf8 : 0xef4444);
    }
    if (this === this.eng.player) this.eng.cam.shake = Math.max(this.eng.cam.shake, 0.34);
  }

  aatroxHealAmp(): number {
    if (this.def.id !== 'aatrox' || this.aatroxRT <= 0) return 1;
    return 1 + 0.25 + 0.1 * Math.max(0, this.sl[3] - 1);
  }

  applyAatroxVamp(rawDmg: number, target: Unit) {
    if (this.def.id !== 'aatrox' || !this.alive || this.sl[2] <= 0) return;
    if (target.type === 'tower' || target.type === 'nexus' || rawDmg <= 0) return;
    const baseVamp = 0.16 + 0.02 * this.sl[2];
    const rBoost = this.aatroxRT > 0 ? 1.25 : 1;
    const targetMul = target instanceof Champion ? 1.0 : 0.45;
    const heal = rawDmg * baseVamp * rBoost * targetMul * this.aatroxHealAmp();
    if (heal > 0) this.hp = Math.min(this.maxhp, this.hp + heal);
  }

  reduceAatroxPassive(sec = 2.0) {
    if (this.def.id !== 'aatrox') return;
    this.aatroxPassiveCD = Math.max(0, this.aatroxPassiveCD - sec);
  }

  triggerLeeFlurry() {
    if (this.def.id !== 'leesin') return;
    this.leeFlurryLeft = 2;
    this.leeFlurryT = 3.5;
  }

  triggerXinDetermination(_target: Unit): number {
    if (this.def.id !== 'xinzhao') return 0;
    this.xinPassiveCount++;
    if (this.xinPassiveCount >= 3) {
      this.xinPassiveCount = 0;
      const heal = 18 + 3.5 * this.lvl + this.ad * 0.1 + this.ap * 0.55;
      this.hp = Math.min(this.maxhp, this.hp + heal);
      FX.xinHealBurst(this.pos, 0x4ade80);
      if (this.seenBy(this.eng.playerTeam)) this.eng.audio.sfx('xinHeal');
      if (this === this.eng.player) this.eng.float(this.pos, `+${Math.round(heal)}`, '#4ade80');
      return this.ad * (0.15 + 0.3 * ((this.lvl - 1) / 17));
    }
    return 0;
  }

  constructor(eng: GameEngine, team: number, def: ChampDef, ai: boolean, skinIdx = 0) {
    super(eng, team, BASEP[team], 0.72, 'champ', 2.9);
    this.def = def;
    this.ai = ai;
    this.skinIdx = skinIdx;
    this.ranged = !!def.ranged;
    this.recalc(true);
    this.rig = buildChampionModel(this.mesh, team, def.id, getChampSkin(def.id, skinIdx));
  }

  cleanupLeblancPad(isMimic: boolean) {
    if (isMimic) {
      if (this.lbRWPadFx) {
        this.eng.scene.remove(this.lbRWPadFx.group);
        this.lbRWPadFx = null;
      }
      this.lbRWPadT = 0;
    } else {
      if (this.lbWPadFx) {
        this.eng.scene.remove(this.lbWPadFx.group);
        this.lbWPadFx = null;
      }
      this.lbWPadT = 0;
    }
  }

  cleanupLeblancChain() {
    if (this.lbChain) {
      this.eng.scene.remove(this.lbChain.tether.group);
      this.lbChain = null;
    }
  }

  triggerLeblancMirrorImage(src: Unit | null) {
    this.lbPassiveCD = 45;
    this.lbStealthT = 0.9;
    FX.lbClonePoof(this.pos, this.rig.skinAccent ?? 0xe879f9);
    this.eng.audio.sfx('lbClone');
    if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
      this.eng.float(this.pos, '거울 환영!', '#e879f9');
    }
    const awayDir =
      src && src.alive
        ? this.pos.clone().sub(src.pos).setY(0).normalize()
        : new THREE.Vector3(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
    const decoyDir = new THREE.Vector3(-awayDir.z, 0, awayDir.x).addScaledVector(awayDir, 0.75).normalize();
    const spawnPos = this.pos.clone().addScaledVector(decoyDir, 0.9);
    CombatSystem.resolve(spawnPos, 0.65);
    new LeblancCloneEntity(this.eng, this, spawnPos, decoyDir);
  }

  cancelRecall() {
    this.recall = 0;
    if (this.recallVfx) {
      this.mesh.remove(this.recallVfx.group);
      this.recallVfx = null;
    }
  }

  pykeExecuteThreshold() {
    if (this.def.id !== 'pyke' || this.sl[3] < 1) return 0;
    return 220 + this.sl[3] * 115 + this.ad * 0.85;
  }

  addMordeStack(target: Unit) {
    if (this.def.id !== 'mordekaiser') return;
    if (target.type === 'tower' || target.type === 'nexus') return;
    this.mordeStackDecayT = 4.0;
    if (this.mordePassiveT > 0) {
      this.mordePassiveT = 4.0;
      return;
    }
    this.mordeStacks = Math.min(3, this.mordeStacks + 1);
    if (this.mordeStacks >= 3) {
      this.mordePassiveT = 4.0;
      this.mordePassiveTickT = 0.05;
      if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
        FX.ring(this.pos, 3.8, this.rig.skinAccent ?? 0x2dd4bf, 0.45);
        this.eng.float(this.pos, '암흑 탄생!', '#2dd4bf');
        this.eng.audio.sfx('mordeW');
      }
    }
  }

  endMordeRealm(keptKill: boolean) {
    const victim = this.mordeRealmVictim;
    this.mordeRealmT = 0;
    this.mordeRealmVictim = null;
    this.mordeRealmCenter = null;
    if (victim) {
      victim.mordeDrainedT = 0;
      victim.recalc(false);
    }
    this.eng.mordeArenas.forEach(a => {
      if (a.owner === this) a.expireNow();
    });
    if (keptKill) {
      this.mordeBonusStatsT = 30.0;
      this.recalc(false);
      if (this === this.eng.player) {
        this.eng.float(this.pos, '영혼 지배! 능력치 흡수 (30초)', '#5eead4');
        this.eng.audio.sfx('mordeWHeal');
      }
    } else if (this.mordeBonusStatsT <= 0) {
      this.mordeStolenAd = 0;
      this.mordeStolenAp = 0;
      this.mordeStolenArmor = 0;
      this.mordeStolenHp = 0;
      this.mordeStolenAs = 0;
      this.recalc(false);
    }
  }

  addVoliStack() {
    if (this.def.id !== 'volibear') return;
    this.voliStacks = Math.min(5, this.voliStacks + 1);
    this.voliStackT = 6.0;
  }

  activateDariusMight() {
    if (this.def.id !== 'darius') return;
    const wasActive = this.dariusMightT > 0;
    this.dariusMightT = 5.0;
    this.recalc(false);
    if (!wasActive && (this === this.eng.player || this.seenBy(this.eng.playerTeam))) {
      FX.dariusNoxianMight(this.pos, this.rig.skinAccent);
      this.eng.float(this.pos, '녹서스의 힘!', '#ef4444');
      this.eng.audio.sfx('dariusMight');
    }
  }

  applyDariusBleed(target: Unit, count = 1) {
    if (this.def.id !== 'darius' || !target.alive || target.type === 'tower' || target.type === 'nexus') return;
    if (this.dariusMightT > 0) {
      target.dariusBleedStacks = 5;
    } else {
      target.dariusBleedStacks = Math.min(5, target.dariusBleedStacks + count);
    }
    target.dariusBleedT = 5.0;
    target.dariusBleedSrc = this;
    if (target.dariusBleedTickT <= 0) target.dariusBleedTickT = 0.75;
    if (target instanceof Champion && target.dariusBleedStacks >= 5) {
      this.activateDariusMight();
    }
  }

  dariusArmorPen(): number {
    return this.def.id === 'darius' && this.sl[2] > 0 ? 0.1 + 0.05 * this.sl[2] : 0;
  }

  dariusRDamage(target: Unit, lv = Math.max(1, this.sl[3])): number {
    const base = 115 + 110 * lv + this.ad * 0.85;
    return base * (1 + target.dariusBleedStacks * 0.2);
  }

  addPanthStack(count = 1) {
    if (this.def.id !== 'pantheon') return;
    const prev = this.panthStacks;
    this.panthStacks = Math.min(5, this.panthStacks + count);
    if (prev < 5 && this.panthStacks >= 5 && (this === this.eng.player || this.seenBy(this.eng.playerTeam))) {
      FX.ring(this.pos, 2.1, this.rig.skinTrim ?? 0xfacc15, 0.36);
      this.eng.float(this.pos, '필멸자의 의지 완충!', '#facc15');
    }
  }

  consumePanthEmpowered(): boolean {
    if (this.def.id === 'pantheon' && this.panthStacks >= 5) {
      this.panthStacks = 0;
      return true;
    }
    return false;
  }

  panthArmorPen(): number {
    return this.def.id === 'pantheon' && this.sl[3] > 0 ? 0.1 * this.sl[3] : 0;
  }

  settBonusAd(): number {
    const it = ItemSystem.sum(this.items, this.rb);
    return it.ad + Math.max(0, this.ad - (this.def.ad + this.def.g[2] * (this.lvl - 1)));
  }

  settBonusHp(): number {
    const it = ItemSystem.sum(this.items, this.rb);
    return it.hp;
  }

  triggerZacPassiveSplit(lastSrc: Unit | null) {
    if (this.def.id !== 'zac' || this.zacPassiveCD > 0 || this.zacReviveT > 0) return;
    this.zacPassiveCD = 150;
    this.zacReviveT = 4.5;
    this.zacReviveCenter = this.pos.clone();
    this.zacReviveLastSrc = lastSrc;
    this.hp = Math.max(1, this.maxhp * 0.5);
    this.dash = null;
    this.cancelRecall();
    this.moveT = null;
    this.atkT = null;
    this.zacRT = 0;
    this.zacQ2T = 0;
    this.zacQTarget = null;
    this.mesh.visible = false;
    this.el.style.display = 'none';

    FX.zacWBurst(this.pos, 3.6, this.rig.skinAccent);
    this.eng.audio.sfx('zacW');
    this.eng.float(this.pos, '세포 분열!', '#4ade80');

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      const offset = V(Math.cos(a) * 3.8, 0, Math.sin(a) * 3.8);
      const sp = this.pos.clone().add(offset);
      CombatSystem.resolve(sp, 0.55);
      const blob = new ZacReviveBlob(this.eng, this, sp, this.zacReviveCenter);
      this.eng.zacReviveBlobs.push(blob);
    }
  }

  syncJunglePet() {
    const ownedPetIdx = this.items.find(idx => ITEMS[idx]?.petId);
    const wantedPet = ownedPetIdx != null ? ITEMS[ownedPetIdx].petId ?? null : null;
    if (wantedPet === this.petId && (!wantedPet || this.petRig)) return;
    if (this.petRig) {
      this.eng.scene.remove(this.petRig.group);
      this.petRig = null;
    }
    this.petId = wantedPet;
    if (wantedPet) {
      this.petPos.copy(this.pos);
      const rig = buildJunglePetModel(wantedPet);
      rig.group.position.copy(this.pos);
      this.eng.scene.add(rig.group);
      this.petRig = rig;
    }
  }

  recalc(init: boolean) {
    const d = this.def;
    const L = this.lvl - 1;
    const it = ItemSystem.sum(this.items, this.rb);
    const om = this.maxhp;
    const omp = this.maxmp;

    const mordeBuffed = this.mordeRealmT > 0 || this.mordeBonusStatsT > 0;
    const drainMul = this.mordeDrainedT > 0 ? 0.9 : 1;

    const teamDragons = this.eng.dragonTeamBuffs?.[this.team] ?? [];
    const infStacks = teamDragons.filter(e => e === 'infernal').length;
    const mtnStacks = teamDragons.filter(e => e === 'mountain').length;
    const hexStacks = teamDragons.filter(e => e === 'hextech').length;
    const chemStacks = teamDragons.filter(e => e === 'chemtech').length;

    const bonusHp = it.hp;
    const rawHp = (d.id === 'pyke' ? d.hp + d.g[0] * L : d.hp + d.g[0] * L + bonusHp) * drainMul;
    this.maxhp = rawHp + (mordeBuffed ? this.mordeStolenHp : 0) + (this.voliRT > 0 ? this.voliRBonusHp : 0);
    this.maxmp =
      d.id === 'yasuo'
        ? 100
        : d.usesGrit
          ? Math.round(this.maxhp * 0.5)
          : d.id === 'yone' || d.usesNoMana
            ? 0
            : d.id === 'akali'
              ? 200
              : d.usesShield
                ? 100
                : d.mp + d.g[1] * L + it.mp;
    // Pyke Passive: bonus HP -> AD; Hecarim Passive (Warpath): bonus MS -> AD; Darius Passive: Noxian Might bonus AD; Viego Possession bonus AD; Aatrox World Ender AD
    const dariusMightAd = d.id === 'darius' && this.dariusMightT > 0 ? 25 + 10 * this.lvl : 0;
    const viegoPossessAd = d.id === 'viego' && this.viegoPossessT > 0 ? 18 + 2.5 * this.lvl : 0;
    const aatroxRAdMul = d.id === 'aatrox' && this.aatroxRT > 0 ? 1 + (0.2 + 0.1 * Math.max(0, this.sl[3] - 1)) : 1;
    this.ad =
      ((d.ad + d.g[2] * L + it.ad + dariusMightAd + viegoPossessAd + (d.id === 'pyke' ? bonusHp / 14 : 0) + (d.id === 'hecarim' ? this.hecBonusAd : 0)) *
        drainMul +
        (mordeBuffed ? this.mordeStolenAd : 0)) *
      (1 + infStacks * 0.06) *
      aatroxRAdMul;
    this.ap = (it.ap * drainMul + (mordeBuffed ? this.mordeStolenAp : 0)) * (1 + infStacks * 0.06);
    this.armor =
      ((d.ar + d.g[3] * L + it.ar + (d.id === 'hecarim' && this.hecWT > 0 ? 18 + 3 * this.sl[1] : 0)) * drainMul +
        (mordeBuffed ? this.mordeStolenArmor : 0)) *
      (1 + mtnStacks * 0.08 + chemStacks * 0.06);
    this.bonusAS = d.g[4] * L + it.as + hexStacks * 0.07;
    this.as = Math.min(
      2.5,
      d.as *
        (1 +
          this.bonusAS +
          (this.dianaAsBuffT > 0 ? 0.25 + 0.02 * L : 0) +
          (d.id === 'volibear' ? this.voliStacks * 0.05 : 0) +
          (d.id === 'blitzcrank' && this.blitzWT > 0 ? 0.35 + 0.07 * Math.max(1, this.sl[1]) : 0)) *
        (mordeBuffed ? 1 + this.mordeStolenAs : 1) *
        drainMul,
    );
    this.ms = d.ms + 0.22 + it.ms * 0.85;
    // Yasuo & Yone passive: double critical strike chance (capped at 100%)
    this.cr = Math.min(1, d.usesFlow ? it.cr * 2 : it.cr);
    this.ls = it.ls;
    this.cdr = it.cdr + hexStacks * 8 + (this.blueBuffT > 0 ? 15 : 0);
    this.range = d.rg;

    if (init) {
      this.hp = this.maxhp;
      this.mp = d.usesFlow || d.usesShield || d.usesNoMana || d.usesGrit ? 0 : this.maxmp;
    } else {
      this.hp = Math.min(this.maxhp, this.hp + Math.max(0, this.maxhp - om));
      if (d.usesGrit) this.mp = Math.min(this.mp, this.maxmp);
      else if (!d.usesFlow && !d.usesShield && !d.usesNoMana) this.mp += this.maxmp - omp;
      this.syncJunglePet();
    }
  }

  cleanupAkaliRing() {
    if (this.akaliRing) {
      this.eng.scene.remove(this.akaliRing.mesh);
      this.akaliRing.mesh.geometry.dispose();
      (this.akaliRing.mesh.material as THREE.Material).dispose();
      this.akaliRing = null;
    }
  }

  spawnAkaliRing(center: THREE.Vector3) {
    if (this.def.id !== 'akali') return;
    this.cleanupAkaliRing();
    const ringMat = new THREE.MeshBasicMaterial({
      color: this.rig.skinAccent ?? 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(4.18, 4.52, 42), ringMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(center.x, 0.14, center.z);
    this.eng.scene.add(mesh);
    this.akaliRing = { pos: center.clone().setY(0), t: 4.0, mesh };
    if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
      FX.akaliMarkRing(center, this.rig.skinAccent);
    }
  }

  cleanupPykePhantom() {
    if (this.pykeEPhantom) {
      this.eng.scene.remove(this.pykeEPhantom.mesh);
      this.pykeEPhantom = null;
    }
  }

  cleanupYoneSpirit() {
    if (this.eGhost) {
      this.eng.scene.remove(this.eGhost);
      this.eGhost = null;
    }
    if (this.eTether) {
      this.eng.scene.remove(this.eTether);
      this.eTether.geometry.dispose();
      this.eTether = null;
    }
    this.eSpiritT = 0;
    this.eAnchor = null;
    this.eMarked.clear();
  }

  die(s: Unit | null) {
    this.dash = null;
    this.cancelRecall();
    this.spin = 0;
    this.eqPending = false;
    this.rActiveT = 0;
    this.rChannelT = 0;
    this.qStacks = 0;
    this.qExpireT = 0;
    this.eStacks = 0;
    this.eExpireT = 0;
    this.rBuffT = 0;
    this.dianaPassiveHits = 0;
    this.dianaAsBuffT = 0;
    this.dianaWT = 0;
    this.dianaWOrbsLeft = [false, false, false];
    this.dianaWRefreshed = false;
    this.pykeGreyHp = 0;
    this.pykeWT = 0;
    this.pykeRResetT = 0;
    this.akaliPassiveT = 0;
    this.akaliInShroud = false;
    this.akaliRevealT = 0;
    this.akaliEMarkT = 0;
    this.akaliEMarkUnit = null;
    this.akaliEMarkShroud = null;
    this.akaliR2T = 0;
    this.mordeStacks = 0;
    this.mordeStackDecayT = 0;
    this.mordePassiveT = 0;
    this.mordeWActiveT = 0;
    this.mordeBonusStatsT = 0;
    this.mordeDrainedT = 0;
    this.sylasPassiveStacks = 0;
    this.sylasPassiveT = 0;
    this.sylasE2T = 0;
    this.sylasStolenId = null;
    this.sylasStolenT = 0;
    this.voliStacks = 0;
    this.voliStackT = 0;
    this.voliQT = 0;
    this.voliRT = 0;
    this.voliRBonusHp = 0;
    this.zacQTarget = null;
    this.zacQ2T = 0;
    this.zacECharging = false;
    this.zacEChargeT = 0;
    this.zacRT = 0;
    this.zacRBounceCD = 0;
    this.zacReviveT = 0;
    this.zacReviveCenter = null;
    this.zacReviveLastSrc = null;
    this.hecQStacks = 0;
    this.hecQExpireT = 0;
    this.hecWT = 0;
    this.hecWTickT = 0;
    this.hecET = 0;
    this.hecEElapsed = 0;
    this.hecBonusAd = 0;
    this.dariusMightT = 0;
    this.dariusQWindupT = 0;
    this.dariusWT = 0;
    this.dariusRResetT = 0;
    this.dariusStep = 0;
    this.panthStacks = 0;
    this.panthQCharging = false;
    this.panthQChargeT = 0;
    this.panthEmpWT = 0;
    this.panthEmpWLeft = 0;
    this.panthEmpWTickT = 0;
    this.panthEmpWTgt = null;
    this.panthET = 0;
    this.panthEElapsed = 0;
    this.panthETickT = 0;
    this.panthEWasEmp = false;
    this.panthEMsT = 0;
    this.panthBlockFxT = 0;
    this.panthRPhase = null;
    this.panthRT = 0;
    this.panthRAirborne = false;
    this.panthRLv = 1;
    this.panthStep = 0;
    this.settPunchStep = 0;
    this.settPunchResetT = 0;
    this.settGritHoldT = 0;
    this.settQT = 0;
    this.settQLeft = 0;
    this.settQMsT = 0;
    this.settWT = 0;
    this.settWGritSpent = 0;
    this.settRPhase = null;
    this.settRT = 0;
    if (this.settRTarget) {
      if (this.settRTarget.settGrabbedBy === this) this.settRTarget.settGrabbedBy = null;
      this.settRTarget = null;
    }
    this.mfShotStep = 0;
    this.mfLastTarget = null;
    this.mfWT = 0;
    this.mfRChannelT = 0;
    this.mfRTickCD = 0;
    this.mfRTicksLeft = 0;
    this.lbStealthT = 0;
    this.cleanupLeblancPad(false);
    this.cleanupLeblancPad(true);
    this.cleanupLeblancChain();
    this.lucianShotStep = 0;
    this.lucianPassiveT = 0;
    this.lucianWMsT = 0;
    this.lucianRChannelT = 0;
    this.lucianRTickCD = 0;
    this.lucianRTicksLeft = 0;
    this.yiDoubleCount = 0;
    this.yiDoubleResetT = 0;
    this.yiQActiveT = 0;
    this.yiQStep = 0;
    this.yiWT = 0;
    this.yiWTickT = 0;
    this.yiWEarlyT = 0;
    this.yiET = 0;
    this.yiRT = 0;
    this.yiGhostCd = 0;
    this.yiStep = 0;
    this.leeFlurryLeft = 0;
    this.leeFlurryT = 0;
    this.leeQMarkUnit = null;
    this.leeQMarkT = 0;
    this.leeW2T = 0;
    this.leeW2ActiveT = 0;
    this.leeE2T = 0;
    this.leePunchStep = 0;
    this.leeKickKnock = null;
    this.viegoInMist = false;
    this.viegoRevealT = 0;
    this.viegoWCharging = false;
    this.viegoWChargeT = 0;
    this.viegoPossessT = 0;
    this.viegoPossessName = null;
    this.viegoPossessDashT = 0;
    this.viegoFreeRT = 0;
    this.viegoStep = 0;
    this.blitzWT = 0;
    this.blitzWSlowT = 0;
    this.blitzET = 0;
    this.blitzPunchStep = 0;
    this.blitzQFlying = false;
    this.xinPassiveCount = 0;
    this.xinQLeft = 0;
    this.xinQT = 0;
    this.xinET = 0;
    this.xinRT = 0;
    this.xinStep = 0;
    this.xinBlockFxT = 0;
    this.blueBuffT = 0;
    this.aatroxQStep = 0;
    this.aatroxQT = 0;
    this.aatroxRT = 0;
    this.aatroxStep = 0;
    this.kaynET = 0;
    this.kaynEWallHealed = false;
    this.kaynEInWall = false;
    this.kaynRActiveT = 0;
    this.kaynRRecastLock = 0;
    this.kaynRTarget = null;
    this.kaynShadowPassiveT = 0;
    this.kaynStep = 0;
    this.petAttackCD = 0;
    this.petShieldCD = 0;
    this.petFoxMsT = 0;
    this.eng.zacReviveBlobs.forEach(zb => {
      if (zb.owner === this && zb.alive) {
        zb.alive = false;
        zb.mesh.visible = false;
        zb.el.remove();
      }
    });
    if (this.petRig) this.petRig.group.visible = false;
    this.mesh.scale.setScalar(1);
    this.igniteT = 0;
    this.slowT = 0;
    if (this.mordeRealmT > 0) this.endMordeRealm(false);
    this.cleanupAkaliRing();
    if (this.rig.dianaWOrbs) {
      this.rig.dianaWOrbs.children.forEach(ch => {
        ch.visible = false;
      });
    }
    this.cleanupPykePhantom();
    this.cleanupYoneSpirit();
    if (this.rig.orb) this.rig.orb.rotation.y = 0;
    this.an = null;
    if (s instanceof Champion && s.def.id === 'mordekaiser' && s.mordeRealmT > 0 && s.mordeRealmVictim === this) {
      s.endMordeRealm(true);
    }
    super.die(s);
  }

  update(dt: number) {
    this.zacPassiveCD = Math.max(0, this.zacPassiveCD - dt);
    this.blitzPassiveCD = Math.max(0, this.blitzPassiveCD - dt);
    if (this.zacReviveT > 0) {
      this.zacReviveT -= dt;
      const aliveBlobs = this.eng.zacReviveBlobs.filter(b => b.owner === this && b.alive);
      if (aliveBlobs.length === 0) {
        this.zacReviveT = 0;
        this.die(this.zacReviveLastSrc);
        return;
      }
      if (this.zacReviveT <= 0) {
        this.zacReviveT = 0;
        const count = aliveBlobs.length;
        aliveBlobs.forEach(b => b.consumeReform());
        this.hp = Math.min(this.maxhp, this.maxhp * 0.125 * count);
        if (this.zacReviveCenter) this.pos.copy(this.zacReviveCenter);
        this.zacReviveCenter = null;
        this.zacReviveLastSrc = null;
        this.mesh.visible = this.seenBy(this.eng.playerTeam);
        FX.zacReviveReform(this.pos, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('zacRevive');
        this.eng.float(this.pos, `세포 재결합! (${count}/4)`, '#4ade80');
      } else {
        this.mesh.visible = false;
        return;
      }
    }

    super.update(dt);
    this.swing = Math.max(0, this.swing - dt);

    if (!this.alive) {
      if (this.petRig) this.petRig.group.visible = false;
      this.deadT -= dt;
      if (this.deadT <= 0) {
        this.alive = true;
        this.hp = this.maxhp;
        this.mp = this.def.usesFlow || this.def.usesShield || this.def.usesNoMana || this.def.usesGrit ? 0 : this.maxmp;
        this.pos.copy(BASEP[this.team]);
        this.moveT = this.atkT = null;
        this.retreat = false;
        this.hitBy.clear();
        if (this.petId) this.petPos.copy(this.pos);
        if (this.ai && this.gold >= 250) ItemSystem.autoBuy(this);
      }
      return;
    }

    if (this.multiKillT > 0) {
      this.multiKillT = Math.max(0, this.multiKillT - dt);
      if (this.multiKillT <= 0) this.multiKill = 0;
    }
    if ((this.aiStrafeT -= dt) <= 0) {
      this.aiStrafeDir *= -1;
      this.aiStrafeT = 1.4 + Math.random() * 1.6;
    }

    this.atkCD -= dt;
    this.cd = this.cd.map(x => Math.max(0, x - dt)) as [number, number, number, number];
    this.msT = Math.max(0, this.msT - dt);
    this.qT = Math.max(0, this.qT - dt);
    this.sil = Math.max(0, this.sil - dt);
    this.exh = Math.max(0, this.exh - dt);
    this.gh = Math.max(0, this.gh - dt);
    this.rBuffT = Math.max(0, this.rBuffT - dt);
    this.rChannelT = Math.max(0, this.rChannelT - dt);
    this.dianaAsBuffT = Math.max(0, this.dianaAsBuffT - dt);
    this.akaliPassiveT = Math.max(0, this.akaliPassiveT - dt);
    this.akaliRevealT = Math.max(0, this.akaliRevealT - dt);
    if (this.def.id === 'akali') {
      this.range = this.def.rg + (this.akaliPassiveT > 0 ? 1.65 : 0);
      this.akaliInShroud = this.eng.akaliShrouds.some(
        sh => !sh.dead && sh.team === this.team && sh.pos.distanceTo(this.pos) <= sh.radius,
      );
    } else {
      this.akaliInShroud = false;
    }
    this.scd = this.scd.map(x => Math.max(0, x - dt)) as [number, number];
    const mordeBuffed = this.mordeRealmT > 0 || this.mordeBonusStatsT > 0;
    const drainMul = this.mordeDrainedT > 0 ? 0.9 : 1;
    const mfWActive = this.def.id === 'missfortune' && this.mfWT > 0;
    const yiRAs = this.yiRT > 0 ? 0.28 + 0.14 * Math.max(1, this.sl[3]) : 0;
    const leeFlurryAs = this.def.id === 'leesin' && this.leeFlurryLeft > 0 && this.leeFlurryT > 0 ? 0.4 + 0.4 * ((this.lvl - 1) / 17) : 0;
    const viegoMistAs = this.def.id === 'viego' && this.viegoInMist && this.sl[2] > 0 ? 0.28 + 0.06 * this.sl[2] : 0;
    const viegoPossessAs = this.def.id === 'viego' && this.viegoPossessT > 0 ? 0.25 : 0;
    const blitzWAs = this.def.id === 'blitzcrank' && this.blitzWT > 0 ? 0.35 + 0.07 * Math.max(1, this.sl[1]) : 0;
    const xinEAs = this.def.id === 'xinzhao' && this.xinET > 0 ? 0.4 + 0.05 * Math.max(1, this.sl[2]) : 0;
    this.as = Math.min(
      2.5,
      this.def.as *
        (1 +
          this.bonusAS +
          (this.dianaAsBuffT > 0 ? 0.25 + 0.02 * (this.lvl - 1) : 0) +
          (this.def.id === 'volibear' ? this.voliStacks * 0.05 : 0) +
          (mfWActive ? 0.35 + 0.1 * Math.max(1, this.sl[1]) : 0) +
          yiRAs +
          leeFlurryAs +
          viegoMistAs +
          viegoPossessAs +
          blitzWAs +
          xinEAs) *
        (mordeBuffed ? 1 + this.mordeStolenAs : 1) *
        drainMul,
    );

    if (this.def.id === 'volibear') {
      this.voliQT = Math.max(0, this.voliQT - dt);
      if (this.voliStacks > 0) {
        this.voliStackT -= dt;
        if (this.voliStackT <= 0) this.voliStacks = 0;
      }
      if (this.voliRT > 0) {
        this.voliRT -= dt;
        if (this.voliRT <= 0) {
          this.voliRT = 0;
          this.voliRBonusHp = 0;
          this.recalc(false);
        }
      }
      const tgtScale = this.voliRT > 0 ? 1.28 : 1.0;
      if (Math.abs(this.mesh.scale.x - tgtScale) > 0.002) {
        this.mesh.scale.setScalar(THREE.MathUtils.lerp(this.mesh.scale.x, tgtScale, Math.min(1, dt * 8)));
      }
    }

    if (this.zacQ2T > 0) {
      this.zacQ2T = Math.max(0, this.zacQ2T - dt);
      if (this.zacQ2T <= 0 || !this.zacQTarget?.alive) {
        this.zacQ2T = 0;
        this.zacQTarget = null;
      }
    }
    if (this.zacRT > 0) {
      this.zacRT = Math.max(0, this.zacRT - dt);
      this.zacRBounceCD -= dt;
      if (this.zacRBounceCD <= 0) {
        this.zacRBounceCD = 0.72;
        this.zacBounceCount++;
        const lvR = Math.max(1, this.sl[3]);
        const rad = 3.6;
        const bounceDmg = 60 + 40 * lvR + this.ap * 0.42;
        FX.zacRBounce(this.pos, rad, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('zacR');
        let spawnedBlob = false;
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
          if (u.pos.distanceTo(this.pos) <= rad + u.r) {
            u.hit(bounceDmg, this, true);
            if (u.type !== 'tower' && u.type !== 'nexus') {
              const push = u.pos.clone().sub(this.pos).setY(0);
              if (push.lengthSq() > 0.001) {
                push.normalize();
                u.pos.addScaledVector(push, 0.9);
                CombatSystem.resolve(u.pos, u.r);
              }
              if (this.zacBounceCount === 1) u.knockUp(0.42, 1.05);
              if (!spawnedBlob && (u instanceof Champion || u instanceof Monster)) {
                spawnedBlob = true;
                this.eng.spawnZacBlob(this, u.pos);
              }
            }
          }
        });
      }
    }

    // Jungle Pet (Junglers ONLY)
    const inJungleOrRiver =
      Math.abs(this.pos.x + this.pos.z) < 22 * MAP_SCALE ||
      (Math.abs(this.pos.x) < 42 * MAP_SCALE &&
        Math.abs(this.pos.z) < 42 * MAP_SCALE &&
        Math.abs(this.pos.x - this.pos.z) > 14);
    if (this.petId && this.petRig) {
      this.petAttackCD = Math.max(0, this.petAttackCD - dt);
      this.petShieldCD = Math.max(0, this.petShieldCD - dt);
      this.petFoxMsT = Math.max(0, this.petFoxMsT - dt);
      if (this.petId === 'frog' && this.petShieldCD <= 0 && inJungleOrRiver && this.shield < 40) {
        const shAmt = 65 + 12 * this.lvl;
        this.shield += shAmt;
        this.shT = Math.max(this.shT, 3.5);
        this.petShieldCD = 14.0;
        FX.ring(this.pos, 1.9, 0x22c55e, 0.34);
      }

      const yaw = this.mesh.rotation.y + 2.35;
      const desiredX = this.pos.x + Math.sin(yaw) * 1.85;
      const desiredZ = this.pos.z + Math.cos(yaw) * 1.85;
      const dx = desiredX - this.petPos.x;
      const dz = desiredZ - this.petPos.z;
      this.petPos.x += dx * Math.min(1, dt * 6.5);
      this.petPos.z += dz * Math.min(1, dt * 6.5);
      this.petRig.group.position.set(this.petPos.x, 0, this.petPos.z);
      if (dx * dx + dz * dz > 0.002) {
        this.petRig.group.rotation.y = Math.atan2(dx, dz);
      } else {
        this.petRig.group.rotation.y = this.mesh.rotation.y;
      }
      const pScale = this.petStacks >= 40 ? 1.32 : this.petStacks >= 20 ? 1.16 : 1.0;
      this.petRig.group.scale.setScalar(pScale);
      this.petRig.body.position.y = 0.56 + Math.sin(this.eng.t * 4.5 + this.roleIdx) * 0.09;
      if (this.petRig.tail) this.petRig.tail.rotation.y = Math.sin(this.eng.t * 7.5) * 0.32;
      this.petRig.haloRing.rotation.z += dt * 1.8;
      this.petRig.group.visible = this.alive && this.zacReviveT <= 0 && this.seenBy(this.eng.playerTeam);
    }

    if (this.def.id === 'hecarim') {
      if (this.hecQStacks > 0) {
        this.hecQExpireT -= dt;
        if (this.hecQExpireT <= 0) this.hecQStacks = 0;
      }
      if (this.hecWT > 0) {
        this.hecWT -= dt;
        this.hecWTickT -= dt;
        if (this.hecWTickT <= 0) {
          this.hecWTickT = 0.5;
          const lvW = Math.max(1, this.sl[1]);
          const tickDmg = (18 + 10 * lvW + this.ap * 0.2) * 0.5;
          FX.hecWPulse(this.pos, 4.4, this.rig.skinAccent, this.rig.skinTrim);
          this.eng.units.forEach(u => {
            if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) <= 4.4 + u.r) {
              u.hit(tickDmg, this, true);
            }
          });
        }
        if (this.hecWT <= 0) {
          this.hecWT = 0;
          this.recalc(false);
        }
      }
      if (this.hecET > 0) {
        this.hecET -= dt;
        this.hecEElapsed += dt;
        if (this.hecET <= 0) {
          this.hecET = 0;
          this.hecEElapsed = 0;
        }
      }
    }

    if (this.def.id === 'darius') {
      if (this.dariusMightT > 0) {
        this.dariusMightT = Math.max(0, this.dariusMightT - dt);
        if (this.dariusMightT <= 0) this.recalc(false);
      }
      if (this.dariusWT > 0) {
        this.dariusWT = Math.max(0, this.dariusWT - dt);
      }
      if (this.dariusRResetT > 0) {
        this.dariusRResetT -= dt;
        if (this.dariusRResetT <= 0) {
          this.dariusRResetT = 0;
          const lvR = Math.max(1, this.sl[3]);
          const normR = ((this.def.cd[3] * (1 - 0.07 * (lvR - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[3] = Math.max(this.cd[3], normR);
        }
      }
      if (this.dariusQWindupT > 0) {
        this.dariusQWindupT -= dt;
        if (this.dariusQWindupT <= 0) {
          this.dariusQWindupT = 0;
          SkillSystem.executeDariusQ(this);
        }
      }
    }

    if (this.def.id === 'pantheon') {
      this.panthBlockFxT = Math.max(0, this.panthBlockFxT - dt);
      this.panthEMsT = Math.max(0, this.panthEMsT - dt);
      if (this.panthEmpWT > 0) {
        this.panthEmpWT = Math.max(0, this.panthEmpWT - dt);
      }

      if (this.panthQCharging) {
        const isLocal = this === this.eng.player;
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0 || this.panthET > 0 || this.panthRPhase !== null) {
          this.panthQCharging = false;
          this.panthQChargeT = 0;
          if (isLocal && this.eng.heldSkill === 0) {
            this.eng.heldSkill = null;
            this.eng.rangeOverlay?.hide();
          }
        } else {
          this.panthQChargeT += dt;
          const isLocal = this === this.eng.player;
          const aimPt = isLocal ? this.eng.ground() : this.panthQChargeAim;
          if (isLocal) this.panthQChargeAim.copy(aimPt);
          this.face(_v1.copy(aimPt).sub(this.pos).setY(0), dt * 2.5);
          if (!this.ai && !this.eng.isGuest && this.panthQChargeT >= 3.2) {
            this.panthQCharging = false;
            if (isLocal) {
              this.eng.heldSkill = null;
              this.eng.rangeOverlay?.hide();
            }
            SkillSystem.castPantheonQ(this, aimPt, this.panthQChargeT, this.eng);
          }
        }
      }

      if (this.panthEmpWLeft > 0) {
        this.panthEmpWTickT -= dt;
        if (this.panthEmpWTickT <= 0) {
          this.panthEmpWTickT = 0.085;
          this.panthEmpWLeft--;
          let tgt = this.panthEmpWTgt;
          if (!tgt || !tgt.alive || tgt.pos.distanceTo(this.pos) > this.range + tgt.r + 2.4) {
            tgt = CombatSystem.nearest(this, this.range + 2.2);
            this.panthEmpWTgt = tgt;
          }
          if (tgt && tgt.alive) {
            const hitIdx = 2 - this.panthEmpWLeft;
            const dHit = this.ad * 0.56;
            const arPen = this.panthArmorPen();
            this.face(_v1.copy(tgt.pos).sub(this.pos).setY(0), 1);
            tgt.hit(dHit, this, false, arPen);
            this.addPanthStack(1);
            if (this.ls) this.hp = Math.min(this.maxhp, this.hp + dHit * this.ls);
            FX.pantheonEmpWTriple(this.pos, this.mesh.rotation.y, hitIdx, this.rig.skinTrim ?? 0xfef08a, this.rig.skinAccent ?? 0xf59e0b);
            FX.yasuoHitSparks(tgt.pos, hitIdx === 2, this.rig.skinTrim ?? 0xfef08a);
            this.eng.audio.sfx('panthQThrust');
          } else {
            this.panthEmpWLeft = 0;
          }
        }
      }

      if (this.panthET > 0) {
        if (this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0) {
          this.panthET = 0;
          this.cd[2] = Math.max(this.cd[2], this.panthEFullCd);
        } else {
          this.panthET -= dt;
          this.panthEElapsed += dt;
          this.panthETickT -= dt;
          if (this.panthETickT <= 0 && this.panthET > 0) {
            this.panthETickT = 0.25;
            const lvE = Math.max(1, this.sl[2]);
            const jabDmg = 20 + 12 * lvE + this.ad * 0.42;
            const arPen = this.panthArmorPen();
            const jabRange = 4.9;
            const halfConeCos = Math.cos(0.68);
            FX.pantheonEJab(this.pos, this.panthEYaw, this.panthEWasEmp, this.rig.skinAccent, this.rig.skinTrim);
            this.eng.audio.sfx('panthE');
            this.eng.units.forEach(u => {
              if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
              const dx = u.pos.x - this.pos.x;
              const dz = u.pos.z - this.pos.z;
              const distU = Math.hypot(dx, dz);
              if (distU > jabRange + u.r) return;
              const dot = distU > 0.01 ? (dx / distU) * this.panthEDir.x + (dz / distU) * this.panthEDir.z : 1;
              if (dot >= halfConeCos || distU <= 1.45) {
                const dmgMul = u.type === 'minion' ? 0.55 : 1;
                u.hit(jabDmg * dmgMul, this, false, arPen);
              }
            });
          }
          if (this.panthET <= 0) {
            SkillSystem.executePanthESlam(this);
          }
        }
      }

      if (this.panthRPhase) {
        this.panthRT -= dt;
        this.moveT = null;
        this.atkT = null;
        this.amove = false;
        this.dash = null;
        if (this.panthRPhase === 'charge') {
          if (this.panthRT <= 0) {
            this.panthRPhase = 'ascend';
            this.panthRT = 0.52;
            this.panthRAirborne = true;
            FX.ring(this.pos, 3.0, this.rig.skinTrim ?? 0xfef08a, 0.4);
          }
        } else if (this.panthRPhase === 'ascend') {
          if (this.panthRT <= 0) {
            this.panthRPhase = 'descend';
            this.panthRT = 0.35;
            this.pos.copy(this.panthRStart);
            const dirR = _v1.copy(this.panthREnd).sub(this.panthRStart).setY(0);
            if (dirR.lengthSq() > 0.001) {
              this.mesh.rotation.y = Math.atan2(dirR.x, dirR.z);
            }
          }
        } else if (this.panthRPhase === 'descend') {
          const prog = Math.max(0, Math.min(1, 1 - this.panthRT / 0.35));
          this.pos.lerpVectors(this.panthRStart, this.panthREnd, prog);
          if (this.panthRT <= 0) {
            this.panthRPhase = null;
            this.panthRAirborne = false;
            this.pos.copy(this.panthREnd);
            const rDir = _v1.copy(this.panthREnd).sub(this.panthRStart).setY(0);
            if (rDir.lengthSq() < 0.001) rDir.set(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y));
            else rDir.normalize();
            CombatSystem.resolveJumpLanding(this.pos, rDir, this.r);
            this.mesh.rotation.y = Math.atan2(rDir.x, rDir.z);

            const lvR = Math.max(1, this.panthRLv);
            const rDmg = 240 + 155 * lvR + this.ap * 1.0 + this.ad * 0.65;
            FX.pantheonRImpact(this.panthRStart, this.pos, this.rig.skinAccent, this.rig.skinTrim);
            this.eng.audio.sfx('panthRLand');
            if (this === this.eng.player) this.eng.cam.shake = Math.max(this.eng.cam.shake, 0.56);
            this.an = { k: 'panthRLand', t: 0, d: 0.36 };
            this.panthStacks = 5;
            this.eng.float(this.pos, '거대 유성! 의지 5중첩!', '#facc15');

            const seg = _v2.copy(this.pos).sub(this.panthRStart).setY(0);
            const segLenSq = Math.max(0.1, seg.lengthSq());
            this.eng.units.forEach(u => {
              if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
              const toU = _v3.copy(u.pos).sub(this.panthRStart).setY(0);
              const tProj = Math.max(0, Math.min(1, (toU.x * seg.x + toU.z * seg.z) / segLenSq));
              const closestX = this.panthRStart.x + seg.x * tProj;
              const closestZ = this.panthRStart.z + seg.z * tProj;
              const perpDist = Math.hypot(u.pos.x - closestX, u.pos.z - closestZ);
              const endDist = u.pos.distanceTo(this.pos);
              if (perpDist <= 3.1 + u.r || endDist <= 4.7 + u.r) {
                const isCenter = endDist <= 4.7 + u.r;
                u.hit(isCenter ? rDmg : rDmg * 0.72, this, true);
                u.slowT = Math.max(u.slowT, 2.2);
              }
            });
          }
        }
      }
    }

    if (this.def.id === 'sett') {
      if (this.settPunchStep > 0) {
        this.settPunchResetT -= dt;
        if (this.settPunchResetT <= 0) {
          this.settPunchStep = 0;
          this.settPunchResetT = 0;
        }
      }
      if (this.settQT > 0) {
        this.settQT -= dt;
        if (this.settQT <= 0 || this.settQLeft <= 0) {
          this.settQT = 0;
          this.settQLeft = 0;
        }
      }
      this.settQMsT = Math.max(0, this.settQMsT - dt);
      if (this.mp > 0) {
        if (this.settGritHoldT > 0) {
          this.settGritHoldT = Math.max(0, this.settGritHoldT - dt);
        } else {
          this.mp = Math.max(0, this.mp - this.maxmp * 0.3 * dt);
        }
      }
      if (this.settWT > 0) {
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0) {
          this.settWT = 0;
        } else {
          this.moveT = null;
          this.atkT = null;
          this.amove = false;
          this.mesh.rotation.y = this.settWYaw;
          this.settWT -= dt;
          if (this.settWT <= 0) {
            this.settWT = 0;
            SkillSystem.executeSettW(this);
          }
        }
      }
      if (this.settRPhase) {
        this.moveT = null;
        this.atkT = null;
        this.amove = false;
        this.dash = null;
        this.settRT -= dt;
        const tgt = this.settRTarget;
        if (this.settRPhase === 'lift') {
          this.mesh.rotation.y = this.settRYaw;
          if (tgt && tgt.alive) {
            tgt.pos.copy(this.pos).addScaledVector(this.settRDir, 0.95);
            tgt.moveT = null;
            tgt.atkT = null;
            tgt.dash = null;
          }
          if (this.settRT <= 0) {
            this.settRPhase = 'slam';
            this.settRT = 0.58;
            this.settRStart.copy(this.pos);
            this.settREnd.copy(this.pos).addScaledVector(this.settRDir, 6.8);
            CombatSystem.resolveJumpLanding(this.settREnd, this.settRDir, this.r);
            this.an = { k: 'settRSlam', t: 0, d: 0.58 };
          }
        } else if (this.settRPhase === 'slam') {
          const p = Math.max(0, Math.min(1, 1 - this.settRT / 0.58));
          this.pos.lerpVectors(this.settRStart, this.settREnd, p);
          this.mesh.rotation.y = this.settRYaw;
          if (tgt && tgt.alive) {
            tgt.pos.copy(this.pos).addScaledVector(this.settRDir, 0.85 * (1 - p * 0.25));
            tgt.mesh.rotation.y = this.settRYaw + Math.PI;
          }
          if (this.settRT <= 0) {
            SkillSystem.executeSettRImpact(this);
          }
        }
      }
    }

    if (this.def.id === 'missfortune') {
      this.mfWT = Math.max(0, this.mfWT - dt);
      if (this.mfRChannelT > 0) {
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0 || this.dash) {
          this.mfRChannelT = 0;
          this.mfRTicksLeft = 0;
        } else {
          this.moveT = null;
          this.atkT = null;
          this.amove = false;
          this.face(this.mfRDir, 1);
          this.mfRChannelT = Math.max(0, this.mfRChannelT - dt);
          this.mfRTickCD -= dt;
          if (this.mfRTickCD <= 0 && this.mfRTicksLeft > 0) {
            this.mfRTickCD = 0.28;
            this.mfRTicksLeft--;
            SkillSystem.fireMfBulletTimeWave(this);
          }
          if (this.mfRChannelT <= 0) {
            this.mfRChannelT = 0;
            this.mfRTicksLeft = 0;
          }
        }
      }
    }

    if (this.def.id === 'leblanc') {
      this.lbPassiveCD = Math.max(0, this.lbPassiveCD - dt);
      this.lbStealthT = Math.max(0, this.lbStealthT - dt);
      if (this.lbWPadT > 0) {
        this.lbWPadT -= dt;
        if (this.lbWPadFx) {
          this.lbWPadFx.update(dt, Math.max(0, this.lbWPadT / 4.0));
        }
        if (this.lbWPadT <= 0) {
          this.cleanupLeblancPad(false);
          this.cd[1] = Math.max(0.5, this.lbWFullCd - 4.0);
        }
      }
      if (this.lbRWPadT > 0) {
        this.lbRWPadT -= dt;
        if (this.lbRWPadFx) {
          this.lbRWPadFx.update(dt, Math.max(0, this.lbRWPadT / 4.0));
        }
        if (this.lbRWPadT <= 0) {
          this.cleanupLeblancPad(true);
          this.cd[3] = Math.max(0.5, this.lbRWFullCd - 4.0);
        }
      }
      if (this.lbChain) {
        const ch = this.lbChain;
        const distC = ch.target.alive ? ch.target.pos.distanceTo(this.pos) : 999;
        if (!ch.target.alive || !this.alive || distC > 11.5) {
          this.cleanupLeblancChain();
        } else {
          ch.t -= dt;
          ch.tether.updatePos(this.pos, ch.target.pos, Math.max(0, ch.t / 1.5));
          if (ch.t <= 0) {
            const snapTarget = ch.target;
            const snapDmg = ch.dmg;
            const isMimic = ch.mimic;
            this.cleanupLeblancChain();
            snapTarget.hit(snapDmg, this, true);
            if (snapTarget.alive) snapTarget.stun(1.25);
            SkillSystem.triggerLeblancSigil(snapTarget, this, this.eng);
            FX.lbChainSnap(snapTarget.pos, this.rig.skinAccent ?? 0xe879f9, isMimic);
            this.eng.audio.sfx('lbESnap');
          }
        }
      }
    }

    if (this.def.id === 'lucian') {
      this.lucianPassiveT = Math.max(0, this.lucianPassiveT - dt);
      this.lucianWMsT = Math.max(0, this.lucianWMsT - dt);
      if (this.lucianRChannelT > 0) {
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0 || this.dash) {
          this.lucianRChannelT = 0;
          this.lucianRTicksLeft = 0;
        } else {
          this.atkT = null;
          this.amove = false;
          this.face(this.lucianRDir, 1);
          this.lucianRChannelT = Math.max(0, this.lucianRChannelT - dt);
          this.lucianRTickCD -= dt;
          if (this.lucianRTickCD <= 0 && this.lucianRTicksLeft > 0) {
            this.lucianRTickCD = 0.14;
            this.lucianRTicksLeft--;
            SkillSystem.fireLucianCullingBolt(this, this.lucianRTicksLeft % 2 === 0);
          }
          if (this.lucianRChannelT <= 0) {
            this.lucianRChannelT = 0;
            this.lucianRTicksLeft = 0;
          }
        }
      }
    }

    if (this.def.id === 'masteryi' || this.yiRT > 0 || this.yiWT > 0 || this.yiET > 0 || this.yiQActiveT > 0) {
      if (this.yiDoubleResetT > 0) {
        this.yiDoubleResetT = Math.max(0, this.yiDoubleResetT - dt);
        if (this.yiDoubleResetT <= 0) this.yiDoubleCount = 0;
      }
      if (this.yiQActiveT > 0) {
        this.yiQActiveT = Math.max(0, this.yiQActiveT - dt);
        this.slowT = 0;
      }
      if (this.yiWT > 0) {
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0 || this.moveT !== null || this.atkT !== null || this.amove || this.dash) {
          SkillSystem.endYiMeditate(this);
        } else {
          this.yiWT = Math.max(0, this.yiWT - dt);
          this.yiWEarlyT = Math.max(0, this.yiWEarlyT - dt);
          this.yiWTickT -= dt;
          if (this.yiWTickT <= 0) {
            this.yiWTickT = 0.4;
            const lvW = Math.max(1, this.sl[1]);
            const missRatio = Math.max(0, Math.min(1, 1 - this.hp / Math.max(1, this.maxhp)));
            const healPerSec = (30 + 22 * lvW + this.ap * 0.28) * (1 + missRatio);
            const heal = healPerSec * 0.4;
            this.hp = Math.min(this.maxhp, this.hp + heal);
            if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
              FX.yiMeditatePulse(this.pos, this.rig.skinAccent, this.rig.skinTrim);
              if (this === this.eng.player && heal >= 6) {
                this.eng.float(this.pos, `+${Math.round(heal)}`, '#34d399');
              }
            }
          }
          if (this.yiWT <= 0) {
            SkillSystem.endYiMeditate(this);
          }
        }
      }
      if (this.yiET > 0) {
        this.yiET = Math.max(0, this.yiET - dt);
      }
      if (this.yiRT > 0) {
        this.yiRT = Math.max(0, this.yiRT - dt);
        this.slowT = 0;
        this.yiGhostCd -= dt;
        if (this.yiGhostCd <= 0 && (this.moveT || this.atkT) && this.yiQActiveT <= 0) {
          this.yiGhostCd = 0.14;
          if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
            FX.yiHighlanderAfterimage(this.pos, this.mesh.rotation.y, this.rig.skinAccent, this.rig.skinTrim);
          }
        }
      }
    }

    if (this.def.id === 'leesin') {
      if (this.leeFlurryT > 0) {
        this.leeFlurryT = Math.max(0, this.leeFlurryT - dt);
        if (this.leeFlurryT <= 0) this.leeFlurryLeft = 0;
      }
      if (this.leeQMarkT > 0) {
        this.leeQMarkT = Math.max(0, this.leeQMarkT - dt);
        if (this.leeQMarkT <= 0 || !this.leeQMarkUnit || !this.leeQMarkUnit.alive) {
          this.leeQMarkT = 0;
          this.leeQMarkUnit = null;
          if (this.cd[0] <= 0.3 && this.sl[0] > 0) {
            const fullQ = (this.def.cd[0] * (1 - 0.075 * (this.sl[0] - 1)) * 100) / (100 + (this.cdr || 0));
            this.cd[0] = Math.max(this.cd[0], fullQ * 0.55);
          }
        }
      }
      if (this.leeW2T > 0) {
        this.leeW2T = Math.max(0, this.leeW2T - dt);
        if (this.leeW2T <= 0 && this.cd[1] <= 0.3 && this.sl[1] > 0) {
          const fullW = (this.def.cd[1] * (1 - 0.065 * (this.sl[1] - 1)) * 100) / (100 + (this.cdr || 0));
          this.cd[1] = Math.max(this.cd[1], fullW * 0.72);
        }
      }
      this.leeW2ActiveT = Math.max(0, this.leeW2ActiveT - dt);
      if (this.leeE2T > 0) {
        this.leeE2T = Math.max(0, this.leeE2T - dt);
        if (this.leeE2T <= 0 && this.cd[2] <= 0.3 && this.sl[2] > 0) {
          const fullE = (this.def.cd[2] * (1 - 0.06 * (this.sl[2] - 1)) * 100) / (100 + (this.cdr || 0));
          this.cd[2] = Math.max(this.cd[2], fullE * 0.68);
        }
      }
    }

    if (this.def.id === 'viego') {
      this.viegoRevealT = Math.max(0, this.viegoRevealT - dt);
      this.viegoPossessDashT = Math.max(0, this.viegoPossessDashT - dt);
      this.viegoFreeRT = Math.max(0, this.viegoFreeRT - dt);
      if (this.viegoPossessT > 0) {
        this.viegoPossessT = Math.max(0, this.viegoPossessT - dt);
        if (this.viegoPossessT <= 0) {
          this.viegoPossessName = null;
          this.viegoFreeRT = 0;
          this.recalc(false);
        }
      }
      this.viegoInMist = this.eng.viegoMistZones.some(
        mz => !mz.dead && mz.team === this.team && mz.pos.distanceTo(this.pos) <= mz.radius + 0.4,
      );
      if (this.viegoWCharging) {
        const isLocal = this === this.eng.player;
        if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0) {
          this.viegoWCharging = false;
          this.viegoWChargeT = 0;
          if (isLocal && this.eng.heldSkill === 1) {
            this.eng.heldSkill = null;
            this.eng.rangeOverlay?.hide();
          }
        } else {
          this.viegoWChargeT += dt;
          const aimPt = isLocal ? this.eng.ground() : this.viegoWChargeAim;
          if (isLocal) this.viegoWChargeAim.copy(aimPt);
          this.face(_v1.copy(aimPt).sub(this.pos).setY(0), dt * 2.5);
          if (!this.ai && !this.eng.isGuest && this.viegoWChargeT >= 2.8) {
            this.viegoWCharging = false;
            if (isLocal) {
              this.eng.heldSkill = null;
              this.eng.rangeOverlay?.hide();
            }
            SkillSystem.releaseViegoW(this, aimPt, this.viegoWChargeT, this.eng);
          }
        }
      }
      // Passive Sovereign's Domination: automatically possess nearby defeated enemy Wraith Soul!
      if (this.viegoPossessDashT <= 0 && !this.dash && !this.viegoWCharging && this.airborneT <= 0 && this.stunT <= 0 && this.fearT <= 0) {
        const nearSoul = this.eng.viegoSouls.find(
          s => !s.dead && s.ownerTeam === this.team && s.pos.distanceTo(this.pos) <= 2.35,
        );
        if (nearSoul) {
          this.eng.possessViegoSoul(this, nearSoul);
        }
      }
    } else {
      this.viegoInMist = false;
    }

    if (this.def.id === 'blitzcrank') {
      if (this.blitzWT > 0) {
        this.blitzWT = Math.max(0, this.blitzWT - dt);
        if (this.blitzWT <= 0) {
          this.blitzWSlowT = 1.25;
        }
      }
      this.blitzWSlowT = Math.max(0, this.blitzWSlowT - dt);
      this.blitzET = Math.max(0, this.blitzET - dt);
    }

    if (this.blueBuffT > 0) {
      this.blueBuffT -= dt;
      if (this.blueBuffT <= 0) {
        this.blueBuffT = 0;
        this.recalc(false);
      }
    }

    if (this.def.id === 'xinzhao') {
      if (this.xinQT > 0) {
        this.xinQT = Math.max(0, this.xinQT - dt);
        if (this.xinQT <= 0) this.xinQLeft = 0;
      }
      this.xinET = Math.max(0, this.xinET - dt);
      this.xinRT = Math.max(0, this.xinRT - dt);
      this.xinBlockFxT = Math.max(0, this.xinBlockFxT - dt);
    }

    if (this.def.id === 'aatrox') {
      this.aatroxPassiveCD = Math.max(0, this.aatroxPassiveCD - dt);
      this.range = this.def.rg + (this.aatroxPassiveCD <= 0 ? 0.6 : 0);
      if (this.aatroxQT > 0) {
        this.aatroxQT -= dt;
        if (this.aatroxQT <= 0) {
          this.aatroxQT = 0;
          if (this.aatroxQStep > 0) {
            this.aatroxQStep = 0;
            const lvQ = Math.max(1, this.sl[0]);
            this.cd[0] = (this.def.cd[0] * (1 - 0.08 * (lvQ - 1)) * 100) / (100 + (this.cdr || 0));
          }
        }
      }
      if (this.aatroxRT > 0) {
        this.aatroxRT -= dt;
        if (this.aatroxRT <= 0) {
          this.aatroxRT = 0;
          this.recalc(false);
        }
      }
      const aatScale = this.aatroxRT > 0 ? 1.24 : 1.0;
      if (Math.abs(this.mesh.scale.x - aatScale) > 0.002) {
        this.mesh.scale.setScalar(THREE.MathUtils.lerp(this.mesh.scale.x, aatScale, Math.min(1, dt * 8)));
      }
    }

    if (this.def.id === 'kayn') {
      if (this.kaynForm === 'base' && this.kaynReadyForm) {
        if (this.kaynAltUnlockT > 0) this.kaynAltUnlockT = Math.max(0, this.kaynAltUnlockT - dt);
        if (this.ai) {
          this.eng.transformKayn(this.kaynReadyForm, this);
        }
      }
      if (this.kaynForm === 'shadow') {
        if (!this.kaynShadowArmed && this.kaynShadowPassiveT <= 0 && this.eng.t - this.kaynLastChampDmgT >= 7.0 && this.eng.t - this.lastDamagedT >= 7.0) {
          this.kaynShadowArmed = true;
          this.kaynShadowPassiveT = 3.0;
        }
        if (!this.kaynShadowArmed && this.kaynShadowPassiveT > 0) {
          this.kaynShadowPassiveT = Math.max(0, this.kaynShadowPassiveT - dt);
        }
      }
      if (this.kaynET > 0) {
        const inWall = CombatSystem.hasCollision(this.pos, this.r);
        this.kaynEInWall = inWall;
        if (inWall) {
          if (!this.kaynEWallHealed) {
            this.kaynEWallHealed = true;
            const lvE = Math.max(1, this.sl[2]);
            const bonusAd = Math.max(0, this.ad - this.def.ad);
            const heal = 65 + 22 * lvE + bonusAd * 0.45;
            this.hp = Math.min(this.maxhp, this.hp + heal);
            FX.kaynEShadowAura(this.pos, this.kaynForm, this.rig.skinAccent);
            if (this === this.eng.player) this.eng.float(this.pos, `+${Math.round(heal)}`, this.kaynForm === 'shadow' ? '#7dd3fc' : '#fca5a5');
          }
        } else if (this.kaynEWallHealed && this.kaynET > 1.8) {
          this.kaynET = 1.8;
        }
        this.kaynET = Math.max(0, this.kaynET - dt);
        if (this.kaynET <= 0) {
          this.kaynET = 0;
          this.kaynEInWall = false;
          CombatSystem.resolveJumpLanding(
            this.pos,
            _v1.set(Math.sin(this.mesh.rotation.y), 0, Math.cos(this.mesh.rotation.y)),
            this.r,
          );
        }
      } else {
        this.kaynEInWall = false;
      }
      if (this.kaynRActiveT > 0) {
        this.kaynRRecastLock = Math.max(0, this.kaynRRecastLock - dt);
        this.kaynRActiveT -= dt;
        this.moveT = null;
        this.atkT = null;
        this.dash = null;
        if (this.kaynRTarget && this.kaynRTarget.alive) {
          this.pos.copy(this.kaynRTarget.pos);
        }
        if (this.kaynRActiveT <= 0 || !this.kaynRTarget || !this.kaynRTarget.alive) {
          this.finishKaynR();
        }
      }
      const kaynScale = this.kaynForm === 'rhaast' ? 1.12 : 1.0;
      if (Math.abs(this.mesh.scale.x - kaynScale) > 0.002) {
        this.mesh.scale.setScalar(THREE.MathUtils.lerp(this.mesh.scale.x, kaynScale, Math.min(1, dt * 8)));
      }
    }

    if (this.leeKickKnock) {
      const kk = this.leeKickKnock;
      const step = Math.min(kk.sp * dt, kk.left);
      this.pos.addScaledVector(kk.dir, step);
      CombatSystem.resolve(this.pos, this.r);
      kk.left -= step;
      this.eng.units.forEach(u => {
        if (!u.alive || u === this || u.team === kk.src.team || kk.hitSet.has(u) || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(this.pos) <= 1.9 + u.r) {
          kk.hitSet.add(u);
          u.hit(kk.collDmg, kk.src);
          u.knockUp(1.05, 2.25);
          FX.leeDragonCollision(u.pos, kk.src.rig.skinAccent ?? 0xf59e0b, kk.src.rig.skinTrim ?? 0xef4444);
          this.eng.audio.sfx('leeRHit');
        }
      });
      if (kk.left <= 0.05 || !this.alive) {
        this.leeKickKnock = null;
      }
    }

    const eSpeedMul = this.eSpiritT > 0 ? 1.15 + (1 - this.eSpiritT / 5.0) * 0.22 : 1;
    const pykeWSpd = this.pykeWT > 0 ? 1.38 : 1;
    const akaliSpd = (this.akaliInShroud ? 1.35 : 1) * (this.akaliPassiveT > 0 ? 1.28 : 1);
    const mordeSpd = this.mordePassiveT > 0 ? 1.1 : 1;
    const voliQSpd = this.voliQT > 0 ? 1.38 : 1;
    const zacRSpd = this.zacRT > 0 ? 1.35 : 1;
    const hecESpd = this.def.id === 'hecarim' && this.hecET > 0 ? 1.22 + 0.33 * Math.min(1, this.hecEElapsed / 3.0) : 1;
    const panthQSpd = this.def.id === 'pantheon' && this.panthQCharging && this.panthQChargeT > 0.2 ? 0.85 : 1;
    const panthESpd = this.def.id === 'pantheon' && this.panthET > 0 ? 0.82 : this.panthEMsT > 0 ? 1.45 : 1;
    const settQSpd = this.def.id === 'sett' && this.settQMsT > 0 ? 1.35 : 1;
    const mfStrutOn =
      this.def.id === 'missfortune' && this.sl[1] > 0 && (this.mfWT > 0 || this.eng.t - this.lastDamagedT >= 3.0);
    const mfSpd = mfStrutOn ? (this.mfWT > 0 ? 1.24 + 0.03 * this.sl[1] : 1.15) : 1;
    const lbStealthSpd = this.def.id === 'leblanc' && this.lbStealthT > 0 ? 1.2 : 1;
    const lucianWSpd = this.def.id === 'lucian' && this.lucianWMsT > 0 ? 1.42 : 1;
    const yiRSpd = this.yiRT > 0 ? 1.32 + 0.06 * Math.max(1, this.sl[3]) : 1;
    const viegoSpd =
      this.def.id === 'viego'
        ? (this.viegoWCharging ? 0.78 : 1) *
          (this.viegoInMist ? 1.24 + 0.025 * Math.max(1, this.sl[2]) : 1) *
          (this.viegoPossessT > 0 ? 1.16 : 1)
        : 1;
    const blitzWSpd =
      this.def.id === 'blitzcrank'
        ? this.blitzWT > 0
          ? 1 + 0.25 + 0.4 * (this.blitzWT / 5.0)
          : this.blitzWSlowT > 0
            ? 0.8
            : 1
        : 1;
    const petFoxSpd = this.petId === 'fox' ? (this.petFoxMsT > 0 ? 1.22 : inJungleOrRiver ? 1.12 : 1) : 1;
    const aatroxRSpd = this.def.id === 'aatrox' && this.aatroxRT > 0 ? 1 + 0.24 + 0.32 * Math.min(1, this.aatroxRT / 10.0) : 1;
    const kaynESpd = this.def.id === 'kayn' && this.kaynET > 0 ? (this.kaynForm === 'shadow' ? 1.65 : 1.42) : 1;
    const kaynSlowImmune = this.def.id === 'kayn' && this.kaynForm === 'shadow' && this.kaynET > 0;
    const slowMul =
      this.zacRT > 0 || this.yiRT > 0 || kaynSlowImmune
        ? 1
        : this.fearT > 0
          ? 0.62
          : this.leeCrippleUntil > this.eng.t
            ? 0.48
            : this.slowT > 0
              ? 0.72
              : 1;
    const teamDragons = this.eng.dragonTeamBuffs?.[this.team] ?? [];
    const cloudStacks = teamDragons.filter(e => e === 'cloud').length;
    const onShrine = this.eng.scuttleShrineVision.some(
      sh => sh.team === this.team && sh.until > this.eng.t && Math.hypot(sh.x - this.pos.x, sh.z - this.pos.z) <= 6.2,
    );
    this.msMul =
      (this.msT > 0 ? 1.35 : 1) *
      (this.gh > 0 ? 1.36 : 1) *
      (this.exh > 0 ? 0.65 : 1) *
      slowMul *
      eSpeedMul *
      pykeWSpd *
      akaliSpd *
      mordeSpd *
      voliQSpd *
      zacRSpd *
      hecESpd *
      panthQSpd *
      panthESpd *
      settQSpd *
      mfSpd *
      lbStealthSpd *
      lucianWSpd *
      yiRSpd *
      viegoSpd *
      blitzWSpd *
      petFoxSpd *
      aatroxRSpd *
      kaynESpd *
      (1 + cloudStacks * 0.06) *
      (onShrine ? 1.18 : 1);

    if (this.def.id === 'hecarim') {
      const bonusMs = Math.max(0, this.ms * this.msMul - this.def.ms);
      const nextWarpath = Math.round(bonusMs * 4.5);
      if (Math.abs(nextWarpath - this.hecBonusAd) >= 1) {
        this.hecBonusAd = nextWarpath;
        const itSum = ItemSystem.sum(this.items, this.rb);
        const L = this.lvl - 1;
        const infStacks = teamDragons.filter(e => e === 'infernal').length;
        const dm = this.mordeDrainedT > 0 ? 0.9 : 1;
        this.ad =
          ((this.def.ad + this.def.g[2] * L + itSum.ad + this.hecBonusAd) * dm +
            (mordeBuffed ? this.mordeStolenAd : 0)) *
          (1 + infStacks * 0.06);
      }
    }

    if (this.def.id === 'sylas') {
      if (this.sylasPassiveStacks > 0) {
        this.sylasPassiveT -= dt;
        if (this.sylasPassiveT <= 0) {
          this.sylasPassiveStacks = 0;
          this.sylasPassiveT = 0;
        }
      }
      if (this.sylasE2T > 0) {
        this.sylasE2T -= dt;
        if (this.sylasE2T <= 0) {
          this.sylasE2T = 0;
          const lvE = Math.max(1, this.sl[2]);
          const normE = ((this.def.cd[2] * (1 - 0.07 * (lvE - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[2] = Math.max(this.cd[2], normE);
        }
      }
      if (this.sylasStolenT > 0) {
        this.sylasStolenT -= dt;
        if (this.sylasStolenT <= 0) {
          this.sylasStolenT = 0;
          this.sylasStolenId = null;
          const lvR = Math.max(1, this.sl[3]);
          const normR = ((this.def.cd[3] * (1 - 0.07 * (lvR - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[3] = Math.max(this.cd[3], normR);
        }
      }
    }

    if (this.qStacks > 0) {
      this.qExpireT -= dt;
      if (this.qExpireT <= 0) this.qStacks = 0;
    }
    if (this.eStacks > 0) {
      this.eExpireT -= dt;
      if (this.eExpireT <= 0) this.eStacks = 0;
    }

    if (this.eSpiritT > 0) {
      this.eSpiritT -= dt;
      if (this.eTether && this.eAnchor) {
        const attr = this.eTether.geometry.getAttribute('position') as THREE.BufferAttribute;
        attr.setXYZ(0, this.eAnchor.x, 1.2, this.eAnchor.z);
        attr.setXYZ(1, this.pos.x, 1.2, this.pos.z);
        attr.needsUpdate = true;
      }
      if (this.eSpiritT <= 0) {
        SkillSystem.snapYoneE(this);
      }
    }

    if (this.tpT > 0) {
      if (this.moveT || this.atkT) {
        this.tpT = 0;
      } else if ((this.tpT -= dt) <= 0 && this.tpPos) {
        this.pos.copy(this.tpPos);
        CombatSystem.resolve(this.pos, this.r);
        FX.ball(this.pos, 3, 0xaa66ff, 0.6);
      }
    }

    if (this.spin > 0) {
      this.spin -= dt;
      this.stk -= dt;
      if (this.stk <= 0) {
        this.stk = 0.35;
        FX.garenSpinVortex(this.pos, 3.6, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('atk');
        this.eng.units.forEach(u => {
          if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) < 3.6 + u.r) {
            u.hit(this.spinD, this);
          }
        });
      }
    }

    // Diana W: Pale Cascade orbiting lunar orbs & detonation
    if (this.dianaWT > 0) {
      this.dianaWT -= dt;
      this.dianaWOrbAngle += dt * 4.6;
      const orbsGrp = this.rig.dianaWOrbs;
      if (this.dianaWT <= 0) {
        this.dianaWOrbsLeft = [false, false, false];
        if (orbsGrp) orbsGrp.children.forEach(ch => (ch.visible = false));
      } else if (orbsGrp) {
        const lv = Math.max(1, this.sl[1]);
        const orbDmg = 24 + 14 * lv + this.ap * 0.22;
        for (let idx = 0; idx < 3; idx++) {
          const orbChild = orbsGrp.children[idx];
          if (!orbChild) continue;
          const active = this.dianaWOrbsLeft[idx];
          orbChild.visible = active;
          if (!active) continue;
          const a = this.dianaWOrbAngle + (idx / 3) * Math.PI * 2;
          const ox = Math.cos(a) * 1.65;
          const oz = Math.sin(a) * 1.65;
          orbChild.position.set(ox, Math.sin(a * 2) * 0.14, oz);
          const worldOrb = _v4.set(this.pos.x + ox, 1.25, this.pos.z + oz);
          const hitTgt = this.eng.units.find(
            u =>
              u.alive &&
              u.team !== this.team &&
              CombatSystem.ok(u) &&
              u.type !== 'tower' &&
              u.type !== 'nexus' &&
              Math.hypot(u.pos.x - worldOrb.x, u.pos.z - worldOrb.z) < 1.35 + u.r,
          );
          if (hitTgt) {
            this.dianaWOrbsLeft[idx] = false;
            orbChild.visible = false;
            FX.dianaOrbBurst(worldOrb, this.rig.skinAccent);
            this.eng.audio.sfx('dianaOrb');
            this.eng.units.forEach(u => {
              if (
                u.alive &&
                u.team !== this.team &&
                CombatSystem.ok(u) &&
                Math.hypot(u.pos.x - worldOrb.x, u.pos.z - worldOrb.z) < 2.2 + u.r
              ) {
                u.hit(orbDmg, this, true);
              }
            });
            if (!this.dianaWRefreshed && this.dianaWOrbsLeft.every(v => !v)) {
              this.dianaWRefreshed = true;
              const bonusShield = 45 + 22 * lv + this.ap * 0.32;
              this.shield += bonusShield;
              this.shT = Math.max(this.shT, 3.5);
              FX.ball(this.pos, 2.0, this.rig.skinAccent ?? 0xc4b5fd, 0.35);
            }
          }
        }
      }
    }

    if (this.pykeWT > 0) {
      this.pykeWT = Math.max(0, this.pykeWT - dt);
      this.pykeWRippleT -= dt;
      if (this.pykeWRippleT <= 0) {
        this.pykeWRippleT = 0.42;
        if (this.seenBy(this.eng.playerTeam)) FX.pykeDiveRipple(this.pos, this.rig.skinAccent, this.rig.skinTrim);
      }
    }

    if (this.pykeRResetT > 0) {
      this.pykeRResetT -= dt;
      if (this.pykeRResetT <= 0) {
        this.pykeRResetT = 0;
        const lvR = Math.max(1, this.sl[3]);
        const normCD = ((this.def.cd[3] * (1 - 0.07 * (lvR - 1))) * 100) / (100 + (this.cdr || 0));
        this.cd[3] = Math.max(this.cd[3], normCD);
      }
    }

    if (this.pykeEPhantom) {
      this.pykeEPhantom.t -= dt;
      if (this.pykeEPhantom.t <= 0) {
        const ph = this.pykeEPhantom;
        const delta = this.pos.clone().sub(ph.pos).setY(0);
        const len = delta.length();
        const dir = len > 0.01 ? delta.clone().divideScalar(len) : new THREE.Vector3(0, 0, 1);
        const perp = new THREE.Vector3(-dir.z, 0, dir.x);
        let stunnedAny = false;
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
          const rel = u.pos.clone().sub(ph.pos);
          const fwd = rel.x * dir.x + rel.z * dir.z;
          const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
          if (fwd >= -0.9 && fwd <= len + 0.9 && lat <= 1.55 + u.r) {
            u.hit(ph.dmg, this);
            u.stun(1.15);
            stunnedAny = true;
          }
        });
        FX.pykePhantomReturn(ph.pos, this.pos, this.rig.skinAccent, this.rig.skinTrim);
        if (stunnedAny) this.eng.audio.sfx('pykeStun');
        this.cleanupPykePhantom();
      }
    }

    if (this.def.id === 'akali') {
      if (this.akaliRing) {
        this.akaliRing.t -= dt;
        const rMat = this.akaliRing.mesh.material as THREE.MeshBasicMaterial;
        rMat.opacity = Math.min(0.88, this.akaliRing.t * 0.44);
        if (this.pos.distanceTo(this.akaliRing.pos) >= 4.4) {
          this.cleanupAkaliRing();
          this.akaliPassiveT = 4.0;
          if (this === this.eng.player || this.seenBy(this.eng.playerTeam)) {
            FX.ring(this.pos, 2.3, this.rig.skinAccent ?? 0x34d399, 0.32);
            this.eng.float(this.pos, '암살자의 표식!', '#34d399');
            this.eng.audio.sfx('akaliPassive');
          }
        } else if (this.akaliRing.t <= 0) {
          this.cleanupAkaliRing();
        }
      }
      if (this.akaliEMarkT > 0) {
        this.akaliEMarkT -= dt;
        const lostUnit = this.akaliEMarkUnit && !this.akaliEMarkUnit.alive;
        const lostShroud = this.akaliEMarkShroud && this.akaliEMarkShroud.dead;
        if (this.akaliEMarkT <= 0 || lostUnit || lostShroud) {
          this.akaliEMarkT = 0;
          this.akaliEMarkUnit = null;
          this.akaliEMarkShroud = null;
          const lvE = Math.max(1, this.sl[2]);
          const normE = ((this.def.cd[2] * (1 - 0.07 * (lvE - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[2] = Math.max(this.cd[2], normE);
        }
      }
      if (this.akaliR2T > 0) {
        this.akaliR2T -= dt;
        if (this.akaliR2T <= 0) {
          this.akaliR2T = 0;
          const lvR = Math.max(1, this.sl[3]);
          const normR = ((this.def.cd[3] * (1 - 0.07 * (lvR - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[3] = Math.max(this.cd[3], normR);
        }
      }
    }

    if (this.shield > 0) {
      if (this.def.id === 'sett' && this.shT > 0) {
        this.shield = Math.max(0, this.shield - (this.shield / Math.max(0.25, this.shT)) * dt * 0.55);
      }
      if ((this.shT -= dt) <= 0) {
        this.shield = 0;
      }
    }
    this.rig.shieldMesh.visible = this.shield > 0;

    if (this.def.id === 'mordekaiser') {
      if (this.mordePassiveT > 0) {
        this.mordePassiveT -= dt;
        this.mordePassiveTickT -= dt;
        if (this.mordePassiveTickT <= 0) {
          this.mordePassiveTickT = 0.45;
          const tickDmg = (10 + 4 * this.lvl + this.ap * 0.18) * 0.45;
          this.eng.units.forEach(u => {
            if (
              u.alive &&
              u.team !== this.team &&
              CombatSystem.ok(u) &&
              u.type !== 'tower' &&
              u.type !== 'nexus' &&
              u.pos.distanceTo(this.pos) <= 3.8 + u.r
            ) {
              const pct = u.type === 'champ' ? u.maxhp * 0.014 : Math.min(25, u.maxhp * 0.01);
              u.hit(tickDmg + pct, this, true);
            }
          });
        }
        if (this.mordePassiveT <= 0) {
          this.mordePassiveT = 0;
          this.mordeStacks = 0;
        }
      } else if (this.mordeStacks > 0) {
        this.mordeStackDecayT -= dt;
        if (this.mordeStackDecayT <= 0) this.mordeStacks = 0;
      }

      if (this.mordeWActiveT > 0) {
        this.mordeWActiveT -= dt;
        if (this.mordeWActiveT <= 0 || this.shield <= 0) {
          this.mordeWActiveT = 0;
          const lvW = Math.max(1, this.sl[1]);
          const normW = ((this.def.cd[1] * (1 - 0.07 * (lvW - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[1] = Math.max(this.cd[1], normW);
        }
      }

      if (this.mordeBonusStatsT > 0) {
        this.mordeBonusStatsT -= dt;
        if (this.mordeBonusStatsT <= 0) {
          this.mordeBonusStatsT = 0;
          this.mordeStolenAd = 0;
          this.mordeStolenAp = 0;
          this.mordeStolenArmor = 0;
          this.mordeStolenHp = 0;
          this.mordeStolenAs = 0;
          this.recalc(false);
        }
      }
    }
    if (this.mordeDrainedT > 0) {
      this.mordeDrainedT -= dt;
      if (this.mordeDrainedT <= 0) {
        this.mordeDrainedT = 0;
        this.recalc(false);
      }
    }

    this.gold += 2 * dt;
    const bs = this.pos.distanceTo(BASEP[this.team]) < 9 ? 6 : 0;
    const garenPerseverance =
      this.def.id === 'garen' && this.aggroT < this.eng.t - 4 ? 1.5 + this.maxhp * 0.014 : 0;
    let pykeHealRate = 0;
    if (this.def.id === 'pyke' && this.pykeGreyHp > 0 && (this.pykeWT > 0 || this.aggroT < this.eng.t - 3.5)) {
      const rate = this.pykeWT > 0 ? 110 + this.lvl * 14 : 65 + this.lvl * 10;
      pykeHealRate = Math.min(this.pykeGreyHp / Math.max(0.001, dt), rate);
      this.pykeGreyHp = Math.max(0, this.pykeGreyHp - rate * dt);
    }
    const teamDragonsRegen = this.eng.dragonTeamBuffs?.[this.team] ?? [];
    const oceanStacks = teamDragonsRegen.filter(e => e === 'ocean').length;
    const chemHealMul = 1 + teamDragonsRegen.filter(e => e === 'chemtech').length * 0.06;
    const oceanRegen = oceanStacks > 0 ? Math.max(0, this.maxhp - this.hp) * 0.025 * oceanStacks : 0;

    const settRegen =
      this.def.id === 'sett' ? ((this.maxhp - this.hp) / Math.max(1, this.maxhp)) * (2.2 + this.lvl * 0.75) : 0;

    this.hp = Math.min(
      this.maxhp,
      this.hp + (1.5 + this.lvl * 0.4 + bs * this.maxhp * 0.02 + garenPerseverance + settRegen + pykeHealRate + oceanRegen) * chemHealMul * dt,
    );
    if (this.def.usesEnergy) {
      this.mp = Math.min(this.maxmp, this.mp + (18 + bs * 40 + (this.blueBuffT > 0 ? 14 : 0)) * dt);
    } else if (this.def.usesShield) {
      if (this.mp > 0 && this.mordeWActiveT <= 0 && this.aggroT < this.eng.t - 5.0) {
        this.mp = Math.max(0, this.mp - 4.5 * dt);
      }
    } else if (!this.def.usesFlow && !this.def.usesGrit && !this.def.usesNoMana) {
      const blueRegen = this.blueBuffT > 0 ? 8 + this.maxmp * 0.035 : 0;
      this.mp = Math.min(this.maxmp, this.mp + (2 + this.lvl * 0.3 + bs * this.maxmp * 0.02 + blueRegen) * dt);
    }

    if (this.recall <= 0 && this.recallVfx) {
      this.cancelRecall();
    }
    if (this.recall > 0) {
      if (this.dash || this.airborneT > 0 || this.stunT > 0 || this.moveT || this.atkT || this.amove) {
        this.cancelRecall();
      } else {
        this.recallVfx?.update(dt);
        if ((this.recall -= dt) <= 0) {
          this.cancelRecall();
          this.pos.copy(BASEP[this.team]);
          this.moveT = this.atkT = null;
          this.amove = false;
          FX.ball(this.pos, 3.4, 0x22d3ee, 0.72);
          FX.ring(this.pos, 4.2, 0x99f6e4, 0.65);
          this.eng.audio.sfx('recallDone');
        } else {
          this.animate(dt, false);
          return;
        }
      }
    }

    if (this.rActiveT > 0 || this.rChannelT > 0) {
      this.rActiveT = Math.max(0, this.rActiveT - dt);
      this.animate(dt, false);
      return;
    }

    if (this.zacECharging) {
      const isLocal = this === this.eng.player;
      if (!this.alive || this.airborneT > 0 || this.stunT > 0 || this.fearT > 0 || this.sil > 0 || this.zacReviveT > 0) {
        this.zacECharging = false;
        this.zacEChargeT = 0;
        if (isLocal && this.eng.heldSkill === 2) {
          this.eng.heldSkill = null;
          this.eng.rangeOverlay?.hide();
        }
      } else {
        this.zacEChargeT += dt;
        this.moveT = null;
        this.atkT = null;
        this.amove = false;
        const aimPt = isLocal ? this.eng.ground() : this.zacEChargeAim;
        if (isLocal) this.zacEChargeAim.copy(aimPt);
        this.face(_v1.copy(aimPt).sub(this.pos).setY(0), dt * 2.5);
        if (this.ai && this.zacEChargeT >= 0.55) {
          SkillSystem.launchZacE(this, this.zacEChargeAim);
        } else if (!this.ai && !this.eng.isGuest && this.zacEChargeT >= 3.5) {
          this.zacECharging = false;
          this.zacEChargeT = 0;
          if (isLocal) {
            this.eng.heldSkill = null;
            this.eng.rangeOverlay?.hide();
            this.eng.float(this.pos, '새총 취소', '#86efac');
          }
          const lvE = Math.max(1, this.sl[2]);
          const fullCd = ((this.def.cd[2] * (1 - 0.07 * (lvE - 1))) * 100) / (100 + (this.cdr || 0));
          this.cd[2] = fullCd * 0.45;
        }
      }
    }

    const prevX = this.pos.x;
    const prevZ = this.pos.z;

    if (this.panthRPhase !== null || this.settGrabbedBy !== null || this.settRPhase !== null || this.settWT > 0 || this.leeKickKnock !== null || this.kaynRActiveT > 0) {
      // Locked in Grand Starfall, Showstopper suplex grab, Haymaker windup, Dragon's Rage knockback, or Umbral Trespass
    } else if (this.dash) {
      this.doDash(dt);
    } else if (this.fearT > 0 && this.airborneT <= 0 && this.stunT <= 0) {
      const fleeDir = _v3.copy(this.pos).sub(this.fearFrom).setY(0);
      if (fleeDir.lengthSq() < 0.001) fleeDir.set(0, 0, 1);
      fleeDir.normalize();
      CombatSystem.move(this, _v4.copy(this.pos).addScaledVector(fleeDir, 3.0), dt);
    } else if (this.airborneT <= 0 && this.stunT <= 0 && !this.zacECharging) {
      this.orders(dt);
    }

    if (this.def.id === 'pantheon' && this.panthET > 0) {
      // Lock facing squarely toward Aegis Assault shield direction even when sidestepping/backpedaling
      this.mesh.rotation.y = this.panthEYaw;
    }

    // Clamp both duelists inside Death Realm Arena boundary!
    if (this.def.id === 'mordekaiser' && this.mordeRealmT > 0) {
      this.mordeRealmT -= dt;
      if (this.mordeRealmCenter) {
        const clampToArena = (u: Champion) => {
          const off = _v3.copy(u.pos).sub(this.mordeRealmCenter!).setY(0);
          const dist = off.length();
          if (dist > 10.1) {
            off.multiplyScalar(10.1 / dist);
            u.pos.copy(this.mordeRealmCenter!).add(off);
            if (u.moveT && u.moveT.distanceTo(this.mordeRealmCenter!) > 10.1) {
              u.moveT = u.pos.clone();
            }
          }
        };
        clampToArena(this);
        if (this.mordeRealmVictim && this.mordeRealmVictim.alive) {
          clampToArena(this.mordeRealmVictim);
        }
      }
      if (this.mordeRealmT <= 0 || !this.mordeRealmVictim || !this.mordeRealmVictim.alive) {
        this.endMordeRealm(false);
      }
    }

    const moved = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ);
    if (this.def.id === 'yasuo' && moved > 0.001) {
      this.mp = Math.min(100, this.mp + moved * 4.5);
    }

    this.netMoving = moved > 0.01;
    this.animate(dt, this.netMoving);
  }

  animate(dt: number, moving: boolean) {
    const r = this.rig;
    const a = this.an;
    const t = this.eng.t;

    // High-craft 3D skin accessories & emissive pulse animations
    if (r.skinWings && r.skinWings.length === 2) {
      const flare = this.dash || this.rActiveT > 0 || a ? 0.24 : 0;
      const flutter = Math.sin(t * 3.1) * 0.08 + flare;
      r.skinWings[0].rotation.y = 0.28 + flutter;
      r.skinWings[1].rotation.y = -0.28 - flutter;
    }
    if (r.skinSpinGroup) {
      r.skinSpinGroup.rotation.z += dt * 1.45;
    }
    if (r.skinOrbital) {
      r.skinOrbital.rotation.y += dt * 2.15;
      r.skinOrbital.position.y = Math.sin(t * 2.6) * 0.07;
    }
    if (r.skinAuraRing) {
      r.skinAuraRing.rotation.z -= dt * 0.65;
    }
    if (r.skinEmissiveMats && r.skinEmissiveMats.length) {
      const pulse = 1.45 + Math.sin(t * 4.5) * 0.25;
      for (const em of r.skinEmissiveMats) {
        em.emissiveIntensity = pulse;
      }
    }

    // Grabbed upside-down victim pose during Sett's Showstopper (R)!
    if (this.settGrabbedBy && this.settGrabbedBy.settRPhase) {
      if (this.settGrabbedBy.settRPhase === 'slam') {
        r.torso.position.y = 1.65;
        r.torso.rotation.set(Math.PI * 0.92, 0, Math.sin(t * 18) * 0.16);
        if (r.leftLeg) r.leftLeg.rotation.x = 0.45 + Math.sin(t * 18) * 0.35;
        if (r.rightLeg) r.rightLeg.rotation.x = -0.35 - Math.sin(t * 18) * 0.35;
        r.orb.rotation.set(-0.6, 0, -0.75);
        if (r.leftArm) r.leftArm.rotation.set(-0.6, 0, 0.75);
      } else {
        r.torso.position.y = 1.32;
        r.torso.rotation.set(-0.42, 0, 0);
      }
      return;
    }

    // Stationary LoL-style Recall channeling pose (calm levitating/meditative weapon poise)
    if (this.recall > 0) {
      const p = 1 - Math.max(0, Math.min(1, this.recall / 8));
      if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, 0.14, 0.18);
      if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, -0.14, 0.18);
      const hover = 0.08 * Math.sin(t * 3.0) + Math.min(0.32, p * 0.38);
      const baseTorsoY =
        r.kind === 'mordekaiser'
          ? 0
          : r.kind === 'garen'
            ? 1.18
            : r.kind === 'volibear'
              ? 1.15
              : r.kind === 'akali'
                ? 1.05
                : 1.12;
      r.torso.position.y = THREE.MathUtils.lerp(r.torso.position.y, baseTorsoY + hover, 0.15);
      r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, -0.1, 0.14);
      r.torso.rotation.y = Math.sin(t * 1.4) * 0.16;
      r.orb.rotation.y = THREE.MathUtils.lerp(r.orb.rotation.y, 0.25 * Math.sin(t * 2), 0.15);
      r.hand.rotation.set(
        THREE.MathUtils.lerp(r.hand.rotation.x, -0.85, 0.14),
        THREE.MathUtils.lerp(r.hand.rotation.y, 0.25, 0.14),
        THREE.MathUtils.lerp(r.hand.rotation.z, -0.55, 0.14),
      );
      if (r.leftArm) {
        r.leftArm.rotation.set(
          THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.65, 0.14),
          0,
          THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.55, 0.14),
        );
      }
      if (r.leftHand) {
        r.leftHand.rotation.set(
          THREE.MathUtils.lerp(r.leftHand.rotation.x, -0.65, 0.14),
          0,
          THREE.MathUtils.lerp(r.leftHand.rotation.z, 0.55, 0.14),
        );
      }
      if (r.scarfTails) r.scarfTails.rotation.x = 0.32 + Math.sin(t * 7.5) * 0.14;
      if (r.ponytail) r.ponytail.rotation.x = 0.22 + Math.sin(t * 6.5) * 0.12;
      return;
    }

    if (r.kind === 'volibear') {
      const stormFull = this.voliStacks >= 5 || this.voliRT > 0;
      const qActive = this.voliQT > 0;
      if (r.voliClawGlowMats) {
        r.voliClawGlowMats.forEach(cm => {
          cm.emissiveIntensity = stormFull || qActive ? 1.55 + Math.sin(t * 14) * 0.35 : 0.75 + this.voliStacks * 0.12;
        });
      }
      if (r.q3Aura) {
        r.q3Aura.visible = stormFull;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 6.5;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = (moving ? 0.24 : 0.06) + Math.sin(t * 5.2) * 0.1;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (qActive ? 12.2 : 7.6);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * (qActive ? 0.62 : 0.44);
        if (r.rightLeg) r.rightLeg.rotation.x = -s * (qActive ? 0.62 : 0.44);
        r.torso.position.y = (qActive ? 0.96 : 1.16) + Math.abs(s) * (qActive ? 0.08 : 0.055);
        r.torso.rotation.z = c * (qActive ? 0.04 : 0.065);
        if (r.headGroup) {
          r.headGroup.rotation.y = -s * 0.06;
          r.headGroup.rotation.x = qActive ? -0.32 + Math.abs(c) * 0.06 : 0.05;
        }
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, 0, 0.2);
        if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, 0, 0.2);
        r.torso.position.y = THREE.MathUtils.lerp(r.torso.position.y, qActive ? 1.02 : 1.15, 0.18) + Math.sin(t * 2.2) * 0.025;
        r.torso.rotation.z = THREE.MathUtils.lerp(r.torso.rotation.z, 0, 0.18);
        if (r.headGroup) {
          r.headGroup.rotation.y = THREE.MathUtils.lerp(r.headGroup.rotation.y, 0, 0.18);
          r.headGroup.rotation.x = THREE.MathUtils.lerp(r.headGroup.rotation.x, qActive ? -0.18 : 0, 0.18);
        }
      }

      if (this.dash && this.dash.kind === 'voliR') {
        const arc = Math.sin((1 - Math.min(1, this.dash.left / 8.8)) * Math.PI);
        r.torso.position.y = 1.15 + arc * 1.85;
        r.torso.rotation.x = -0.25;
        r.orb.rotation.set(-2.0, 0, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(-2.0, 0, 0.35);
        return;
      }

      if (!a) {
        if (qActive && moving) {
          // Quadrupedal lightning bear sprint!
          const s = Math.sin(this.walkPhase);
          const c = Math.cos(this.walkPhase);
          r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, 0.46, 0.22);
          r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, s * 0.08, 0.2);
          r.orb.rotation.set(-0.78 + s * 0.56, 0, -0.16);
          if (r.leftArm) r.leftArm.rotation.set(-0.78 - s * 0.56, 0, 0.16);
          r.hand.rotation.x = -0.25 + c * 0.18;
          if (r.leftHand) r.leftHand.rotation.x = -0.25 - c * 0.18;
        } else if (moving) {
          // Natural heavy bipedal bear stride with opposing arm swing & elbow flex
          const s = Math.sin(this.walkPhase);
          const c = Math.cos(this.walkPhase);
          r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, 0.11, 0.18);
          r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, s * 0.12, 0.18);
          r.orb.rotation.set(s * 0.48 - 0.12, 0, -0.12);
          if (r.leftArm) r.leftArm.rotation.set(-s * 0.48 - 0.12, 0, 0.12);
          r.hand.rotation.x = -0.32 - Math.max(0, -s) * 0.24 + c * 0.05;
          if (r.leftHand) r.leftHand.rotation.x = -0.32 - Math.max(0, s) * 0.24 - c * 0.05;
        } else {
          r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, qActive ? 0.28 : 0.06, 0.18);
          r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0, 0.18);
          const breathe = Math.sin(t * 2.2) * 0.04;
          r.orb.rotation.set(
            THREE.MathUtils.lerp(r.orb.rotation.x, -0.12 + breathe, 0.18),
            THREE.MathUtils.lerp(r.orb.rotation.y, 0, 0.18),
            THREE.MathUtils.lerp(r.orb.rotation.z, -0.1, 0.18),
          );
          if (r.leftArm) {
            r.leftArm.rotation.set(
              THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.12 - breathe, 0.18),
              0,
              THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.1, 0.18),
            );
          }
          r.hand.rotation.x = THREE.MathUtils.lerp(r.hand.rotation.x, -0.22, 0.18);
          if (r.leftHand) r.leftHand.rotation.x = THREE.MathUtils.lerp(r.leftHand.rotation.x, -0.22, 0.18);
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const rightSwipe = (a.combo || 0) % 2 === 0;
        if (rightSwipe) {
          r.torso.rotation.y = THREE.MathUtils.lerp(-0.45, 0.55, p);
          r.orb.rotation.set(-1.35 * Math.sin(p * Math.PI), 0.35, -0.55);
        } else {
          r.torso.rotation.y = THREE.MathUtils.lerp(0.45, -0.55, p);
          if (r.leftArm) r.leftArm.rotation.set(-1.35 * Math.sin(p * Math.PI), -0.35, 0.55);
        }
      } else if (a.k === 'voliQ' || a.k === 'voliW') {
        r.torso.rotation.x = 0.42 * Math.sin(p * Math.PI);
        r.orb.rotation.set(-1.85 * Math.sin(p * Math.PI), 0, -0.25);
        if (r.leftArm) r.leftArm.rotation.set(-1.85 * Math.sin(p * Math.PI), 0, 0.25);
      } else if (a.k === 'voliE' || a.k === 'voliR') {
        r.torso.rotation.x = -0.22 * Math.sin(p * Math.PI);
        r.orb.rotation.set(-2.1 * Math.sin(p * Math.PI), 0, -0.5);
        if (r.leftArm) r.leftArm.rotation.set(-2.1 * Math.sin(p * Math.PI), 0, 0.5);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'zac') {
      const rActive = this.zacRT > 0;
      if (r.q3Aura) {
        r.q3Aura.visible = rActive || this.zacQ2T > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (rActive ? 8.5 : 4.2);
      }
      if (r.zacCore) {
        r.zacCore.rotation.y += dt * 1.4;
      }
      if (r.zacHeadTendril) {
        r.zacHeadTendril.rotation.x = Math.sin(t * 4.5 + this.walkPhase) * (moving ? 0.26 : 0.1);
        r.zacHeadTendril.rotation.z = Math.cos(t * 3.8) * 0.12;
      }

      if (this.zacECharging) {
        const k = Math.min(1, this.zacEChargeT / 1.15);
        r.torso.position.y = 1.05 - k * 0.24;
        r.torso.scale.set(1.16 + k * 0.16, 0.86 - k * 0.22, 1.16 + k * 0.16);
        r.torso.rotation.x = -0.34 * k;
        r.orb.rotation.set(1.35 * k, 0, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(1.35 * k, 0, 0.35);
        return;
      }

      if (this.dash && this.dash.kind === 'zacE') {
        const total = this.dash.totalDist || 10;
        const p = Math.max(0, Math.min(1, 1 - this.dash.left / Math.max(0.1, total)));
        const arc = Math.sin(p * Math.PI);
        r.torso.position.y = 1.05 + arc * 6.0;
        r.torso.scale.set(0.76, 1.44, 0.76);
        r.torso.rotation.x = 0.58 - p * 0.78;
        r.orb.rotation.set(-2.2, 0, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(-2.2, 0, 0.35);
        return;
      }

      if (rActive) {
        const bouncePhase = (0.72 - Math.max(0, this.zacRBounceCD)) / 0.72;
        const lift = Math.sin(bouncePhase * Math.PI) * 1.8;
        const squash = lift < 0.25 ? 1.28 : 0.86;
        r.torso.position.y = 1.05 + lift;
        r.torso.scale.set(squash, 1 / Math.max(0.75, squash * 0.9), squash);
        r.orb.rotation.set(-1.3, 0, -0.65);
        if (r.leftArm) r.leftArm.rotation.set(-1.3, 0, 0.65);
        return;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 9.5;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.54;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.54;
        const jiggle = Math.abs(s) * 0.08;
        r.torso.position.y = 1.05 + Math.abs(s) * 0.1;
        r.torso.scale.set(1 + jiggle * 0.8, 1 - jiggle * 0.6, 1 + jiggle * 0.8);
        r.torso.rotation.x = 0.12;
        r.torso.rotation.z = Math.cos(this.walkPhase) * 0.06;
        if (!a) {
          r.orb.rotation.set(s * 0.45 - 0.15, 0, -0.14);
          if (r.leftArm) r.leftArm.rotation.set(-s * 0.45 - 0.15, 0, 0.14);
        }
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        const breathe = Math.sin(t * 3.1) * 0.05;
        r.torso.position.y = 1.05 + breathe * 0.4;
        r.torso.scale.set(1 + breathe, 1 - breathe * 0.8, 1 + breathe);
        r.torso.rotation.x *= 0.82;
        r.torso.rotation.z *= 0.82;
        if (!a) {
          r.orb.rotation.set(THREE.MathUtils.lerp(r.orb.rotation.x, -0.12, 0.18), 0, -0.12);
          if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.12, 0.18), 0, 0.12);
        }
      }

      if (a) {
        a.t += dt;
        const p = Math.min(1, a.t / a.d);
        if (a.k === 'slash' || a.k === 'zacQ') {
          const right = (a.combo || 0) % 2 === 0 || a.k === 'zacQ';
          if (right) {
            r.torso.rotation.y = THREE.MathUtils.lerp(-0.38, 0.45, p);
            r.orb.rotation.set(-1.55 * Math.sin(p * Math.PI), 0.25, -0.35);
          } else {
            r.torso.rotation.y = THREE.MathUtils.lerp(0.38, -0.45, p);
            if (r.leftArm) r.leftArm.rotation.set(-1.55 * Math.sin(p * Math.PI), -0.25, 0.35);
          }
        } else if (a.k === 'zacQSlam') {
          r.torso.rotation.x = 0.35 * Math.sin(p * Math.PI);
          r.orb.rotation.set(-1.7 * Math.sin(p * Math.PI), -0.45, -0.3);
          if (r.leftArm) r.leftArm.rotation.set(-1.7 * Math.sin(p * Math.PI), 0.45, 0.3);
        } else if (a.k === 'zacW') {
          const burst = 1 + Math.sin(p * Math.PI) * 0.42;
          r.torso.scale.set(burst, 1.32 - Math.sin(p * Math.PI) * 0.25, burst);
        }
        if (p >= 1) {
          this.an = null;
          r.torso.rotation.y = 0;
        }
      }
      return;
    }

    if (r.kind === 'hecarim') {
      const charging = this.hecET > 0 || (this.dash && (this.dash.kind === 'hecarimE' || this.dash.kind === 'hecarimR'));
      if (r.q3Aura) {
        r.q3Aura.visible = this.hecQStacks > 0 || this.hecWT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (4 + this.hecQStacks * 2.5);
      }
      if (r.hecEFlame) {
        r.hecEFlame.visible = !!charging;
      }
      if (r.bladeMat) {
        r.bladeMat.emissiveIntensity = charging ? 1.45 : this.hecQStacks >= 2 ? 1.1 : 0.65;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 6.0) * (moving || charging ? 0.28 : 0.08);
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving || charging ? 0.45 : 0.1) + Math.sin(t * 7.5) * 0.14;
      }

      if (moving || this.dash) {
        this.walkPhase += dt * (charging ? 16 : 11.5);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        // 4-legged warhorse gallop gait!
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.62;
        if (r.rightLeg) r.rightLeg.rotation.x = -c * 0.62;
        if (r.backLeftLeg) r.backLeftLeg.rotation.x = -s * 0.58;
        if (r.backRightLeg) r.backRightLeg.rotation.x = c * 0.58;
        r.torso.position.y = 1.18 + Math.abs(s) * (charging ? 0.14 : 0.08);
        r.torso.rotation.x = (charging ? 0.22 : 0.1) + c * 0.05;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.backLeftLeg) r.backLeftLeg.rotation.x *= 0.82;
        if (r.backRightLeg) r.backRightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.18 + Math.sin(t * 2.6) * 0.03;
        r.torso.rotation.x *= 0.84;
      }

      if (this.dash && (this.dash.kind === 'hecarimE' || this.dash.kind === 'hecarimR')) {
        r.torso.rotation.x = 0.34;
        r.orb.rotation.set(-1.35, -0.2, -0.15);
        r.hand.rotation.set(-0.4, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.75, 0.25, 0.3);
        return;
      }

      if (!a) {
        r.torso.rotation.y *= 0.82;
        r.orb.rotation.set(charging ? -0.95 : -0.2, 0, -0.15);
        r.hand.rotation.set(charging ? -0.35 : 0, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, 0.25, 0.2), 0, 0.14);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'hecQ') {
        r.torso.rotation.y = THREE.MathUtils.lerp(-Math.PI, Math.PI, p);
        r.orb.rotation.set(-0.55, 0, -1.25);
        r.hand.rotation.set(0.3, 0, -0.6);
      } else if (a.k === 'hecW') {
        r.orb.rotation.set(-1.6 * Math.sin(p * Math.PI), 0, -0.4);
        if (r.leftArm) r.leftArm.rotation.set(-1.6 * Math.sin(p * Math.PI), 0, 0.4);
      } else if (a.k === 'slash' || a.k === 'hecE') {
        const right = (a.combo || 0) % 2 === 0;
        r.torso.rotation.y = THREE.MathUtils.lerp(right ? -0.5 : 0.5, right ? 0.5 : -0.5, p);
        r.orb.rotation.set(-1.55 * Math.sin(p * Math.PI), right ? 0.45 : -0.45, -0.3);
        r.hand.rotation.set(-0.65 * Math.sin(p * Math.PI), 0, -0.25);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'sylas') {
      const hasPassive = this.sylasPassiveStacks > 0;
      if (r.q3Aura) {
        r.q3Aura.visible = hasPassive;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (4 + this.sylasPassiveStacks * 2.2);
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 4.6 + (moving ? 2 : 0)) * (moving ? 0.2 : 0.08);
      }
      if (r.chains) {
        r.chains.forEach((ch, idx) => {
          ch.rotation.x = (moving ? 0.28 : 0.08) + Math.sin(t * 5.2 + idx * 1.4) * (moving ? 0.22 : 0.07);
          ch.rotation.z = Math.cos(t * 3.8 + idx) * 0.08;
        });
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 10.5;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.52;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.52;
        r.torso.position.y = 1.12 + Math.abs(s) * 0.055;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.12 + Math.sin(t * 2.5) * 0.025;
      }

      if (this.dash && (this.dash.kind === 'sylasW' || this.dash.kind === 'sylasE1' || this.dash.kind === 'sylasE2')) {
        r.torso.rotation.x = 0.36;
        r.orb.rotation.set(-0.9, 0, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(-0.9, 0, 0.35);
        return;
      }

      r.torso.rotation.x *= 0.82;
      if (!a) {
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, 0, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.y, 0, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.z, 0, 0.2),
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, 0, 0.2),
            THREE.MathUtils.lerp(r.leftArm.rotation.y, 0, 0.2),
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0, 0.2),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const rightTurn = (a.combo || 0) % 2 === 0;
        if (hasPassive) {
          r.torso.rotation.y = p * Math.PI * 2;
          r.orb.rotation.set(-0.4, 0, -1.2);
          if (r.leftArm) r.leftArm.rotation.set(-0.4, 0, 1.2);
        } else if (rightTurn) {
          r.torso.rotation.y = THREE.MathUtils.lerp(-0.5, 0.6, p);
          r.orb.rotation.set(-1.35 * Math.sin(p * Math.PI), 0.3, -0.45);
        } else {
          r.torso.rotation.y = THREE.MathUtils.lerp(0.5, -0.6, p);
          if (r.leftArm) r.leftArm.rotation.set(-1.35 * Math.sin(p * Math.PI), -0.3, 0.45);
        }
      } else if (a.k === 'sylasQ') {
        r.torso.rotation.x = 0.25 * Math.sin(p * Math.PI);
        r.orb.rotation.set(-1.75 * Math.sin(p * Math.PI), -0.35, -0.5);
        if (r.leftArm) r.leftArm.rotation.set(-1.75 * Math.sin(p * Math.PI), 0.35, 0.5);
      } else if (a.k === 'sylasW' || a.k === 'sylasE2') {
        r.torso.rotation.x = 0.32 * Math.sin(p * Math.PI);
        r.orb.rotation.set(-1.55 * Math.sin(p * Math.PI), 0, -0.3);
        if (r.leftArm) r.leftArm.rotation.set(-1.55 * Math.sin(p * Math.PI), 0, 0.3);
      } else if (a.k === 'sylasR') {
        r.torso.rotation.x = -0.22 * Math.sin(p * Math.PI);
        r.orb.rotation.set(-1.9 * Math.sin(p * Math.PI), 0, -0.65);
        if (r.leftArm) r.leftArm.rotation.set(-1.9 * Math.sin(p * Math.PI), 0, 0.65);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'mordekaiser') {
      const passiveOn = this.mordePassiveT > 0;
      const realmOn = this.mordeRealmT > 0;
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null
            ? passiveOn || realmOn
              ? (r.skinTrim ?? r.skinAccent)
              : r.skinAccent
            : passiveOn || realmOn
              ? 0x5eead4
              : 0x0d9488,
        );
        r.bladeMat.emissiveIntensity = passiveOn
          ? 1.35 + Math.sin(t * 10) * 0.28
          : realmOn
            ? 1.15
            : r.skinAccent != null
              ? 0.68
              : 0.42;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = passiveOn;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 5.2;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.34 : 0.08) + Math.sin(t * 4.2) * 0.08;
      }

      if (moving) {
        this.walkPhase += dt * 7.8;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.42;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.42;
        if (r.leftArm && !a) r.leftArm.rotation.x = -s * 0.28;
        r.torso.position.y = Math.abs(s) * 0.045;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = Math.sin(t * 2.0) * 0.018;
      }

      if (!a) {
        r.torso.rotation.x *= 0.82;
        r.torso.rotation.y *= 0.82;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.2),
        );
        if (r.leftArm && !moving) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, 0, 0.2),
            0,
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0, 0.2),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const dir = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.y = THREE.MathUtils.lerp(-0.55 * dir, 0.65 * dir, p);
        r.hand.rotation.set(-0.6 + 1.45 * p, dir * 0.5, -0.55 * dir);
      } else if (a.k === 'mordeQ') {
        if (p < 0.36) {
          const lift = p / 0.36;
          r.torso.rotation.x = -0.22 * lift;
          r.hand.rotation.set(-2.25 * lift, 0, -0.15);
          if (r.leftArm) r.leftArm.rotation.set(-1.35 * lift, 0, 0.25);
        } else {
          const slam = (p - 0.36) / 0.64;
          r.torso.rotation.x = THREE.MathUtils.lerp(-0.22, 0.38, slam);
          r.hand.rotation.set(THREE.MathUtils.lerp(-2.25, 0.68, slam), 0, -0.1);
          if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-1.35, 0.25, slam), 0, 0.2);
        }
      } else if (a.k === 'mordeE') {
        r.torso.rotation.y = p < 0.5 ? -0.35 : 0.35;
        if (r.leftArm) {
          r.leftArm.rotation.set(p < 0.45 ? -1.6 * (p / 0.45) : THREE.MathUtils.lerp(-1.6, 0.45, (p - 0.45) / 0.55), 0, 0.2);
        }
      } else if (a.k === 'w' || a.k === 'r') {
        r.torso.rotation.x = -0.18 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.45 * Math.sin(p * Math.PI), 0, -0.4);
        if (r.leftArm) r.leftArm.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, 0.4);
      }
      if (p >= 1) this.an = null;
      return;
    }

    if (r.kind === 'pantheon') {
      const mortalFull = this.panthStacks >= 5;
      const eActive = this.panthET > 0;
      const empWReady = this.panthEmpWT > 0;
      const qCharge = this.panthQCharging && this.panthQChargeT > 0.14;

      if (r.q3Aura) {
        r.q3Aura.visible = mortalFull;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 4.8;
      }
      if (r.panthEShieldWall) {
        r.panthEShieldWall.visible = eActive;
        if (eActive) {
          r.panthEShieldWall.position.z = 1.36 + Math.sin(t * 22) * 0.04;
        }
      }
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null
            ? mortalFull || empWReady || qCharge
              ? (r.skinTrim ?? r.skinAccent)
              : r.skinAccent
            : mortalFull || qCharge
              ? 0xfacc15
              : empWReady
                ? 0x38bdf8
                : 0xd97706,
        );
        r.bladeMat.emissiveIntensity = mortalFull
          ? 1.55 + Math.sin(t * 10) * 0.32
          : qCharge || empWReady
            ? 1.35 + Math.sin(t * 12) * 0.25
            : 0.45;
      }
      if (r.panthShieldCoreMat) {
        r.panthShieldCoreMat.emissiveIntensity = eActive ? 2.2 + Math.sin(t * 16) * 0.4 : mortalFull ? 1.85 : 1.15;
      }
      if (r.panthPlumeGroup) {
        r.panthPlumeGroup.rotation.x = (moving || this.dash ? 0.28 : 0.05) + Math.sin(t * 7.2 + this.walkPhase) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving || this.dash ? 0.42 : 0.1) + Math.sin(t * 5.8) * 0.1;
      }

      // Legs stride cleanly during walking or E phalanx march
      if (moving && !this.dash && !this.panthRPhase) {
        this.walkPhase += dt * (eActive ? 9.5 : 10.2);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * (eActive ? 0.36 : 0.48);
        if (r.rightLeg) r.rightLeg.rotation.x = -s * (eActive ? 0.36 : 0.48);
        r.torso.position.y = (eActive ? 1.12 : 1.18) + Math.abs(s) * 0.05;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.18 + Math.sin(t * 2.4) * 0.022;
      }

      // Grand Starfall (R) Poses
      if (this.panthRPhase) {
        if (this.panthRPhase === 'charge') {
          const p = Math.max(0, Math.min(1, 1 - this.panthRT / 0.38));
          r.torso.position.y = 1.18 - 0.34 * p;
          r.torso.rotation.set(0.45 * p, 0, 0);
          r.orb.rotation.set(0.8 * p, 0, -0.35);
          r.hand.rotation.set(-1.35 * p, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-0.9 * p, 0.35, 0.35);
          if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(0.08, 0.25, 0);
        } else if (this.panthRPhase === 'ascend') {
          r.torso.rotation.set(-0.32, 0, 0);
          r.orb.rotation.set(-2.2, 0, -0.2);
          r.hand.rotation.set(-0.4, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-1.4, 0.3, 0.3);
        } else {
          // Comet dive into earth!
          r.torso.rotation.set(0.68, 0, 0);
          r.orb.rotation.set(-1.2, 0, -0.15);
          r.hand.rotation.set(0.35, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-1.1, 0.55, 0.45);
          if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(-0.15, 0.05, 0);
        }
        return;
      }

      // W (Shield Vault) Airborne Leap Stance
      if (this.dash && this.dash.kind === 'panthW') {
        const tot = Math.max(0.1, this.dash.totalDist || 1);
        const dp = Math.max(0, Math.min(1, 1 - this.dash.left / tot));
        r.torso.rotation.set(0.32 - dp * 0.1, 0.25, 0);
        // Shield locked high forward to bash target!
        if (r.leftArm) r.leftArm.rotation.set(-1.15, 0.65, 0.42);
        if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(-0.1, 0.02, 0);
        // Spear pulled back ready to strike on landing
        r.orb.rotation.set(0.65, -0.25, -0.35);
        r.hand.rotation.set(-0.9, 0, 0);
        return;
      }

      // E (Aegis Assault) Locked Phalanx Barrier + Rapid Forward Spear Jabs!
      if (eActive && !a) {
        const jabPhase = ((this.panthEElapsed % 0.25) / 0.25);
        const thrust = Math.sin(jabPhase * Math.PI);
        r.torso.rotation.set(0.12, -0.22, 0);
        // Left arm swings Targon shield squarely in front of chest!
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.82, 0.38),
            THREE.MathUtils.lerp(r.leftArm.rotation.y, 0.62, 0.38),
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.48, 0.38),
          );
        }
        if (r.panthShieldGroup) {
          r.panthShieldGroup.rotation.set(
            THREE.MathUtils.lerp(r.panthShieldGroup.rotation.x, 0.02, 0.38),
            THREE.MathUtils.lerp(r.panthShieldGroup.rotation.y, 0.04, 0.38),
            0,
          );
        }
        // Right arm pistons Comet Spear straight past shield edge!
        r.orb.rotation.set(-1.05 * thrust + 0.15, 0.12, -0.14);
        r.hand.rotation.set(-0.45 * thrust - 0.15, 0, 0.08);
        return;
      }

      // Q Hold Charge Windup (Olympic Javelin Spear Aim!)
      if (this.panthQCharging && !a) {
        const k = Math.min(1, this.panthQChargeT / 0.32);
        r.torso.rotation.set(-0.18 * k, -0.68 * k, 0);
        r.orb.rotation.set(-1.45 * k, -0.35 * k, -0.45 * k);
        r.hand.rotation.set(-0.65 * k, 0, -0.15);
        if (r.leftArm) r.leftArm.rotation.set(-0.6 * k, 0.35 * k, 0.3 * k);
        if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(0.08, THREE.MathUtils.lerp(1.05, 0.45, k), 0);
        return;
      }

      if (!a) {
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.12 : 0.04, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, -0.14, 0.18);
        const sway = moving ? Math.sin(this.walkPhase) * 0.25 : Math.sin(t * 2.3) * 0.04;
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, 0.12 + sway, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.y, 0, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.z, -0.14, 0.2),
        );
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0.08, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.2),
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.24 - sway * 0.5, 0.2),
            THREE.MathUtils.lerp(r.leftArm.rotation.y, 0.22, 0.2),
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.12, 0.2),
          );
        }
        if (r.panthShieldGroup) {
          r.panthShieldGroup.rotation.set(
            THREE.MathUtils.lerp(r.panthShieldGroup.rotation.x, 0.08, 0.22),
            THREE.MathUtils.lerp(r.panthShieldGroup.rotation.y, 1.05, 0.22),
            0,
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const thrust = Math.sin(p * Math.PI);
        const odd = (a.combo || 0) % 2 === 1;
        r.torso.rotation.set(0.18 * thrust, odd ? THREE.MathUtils.lerp(-0.35, 0.42, p) : THREE.MathUtils.lerp(0.28, -0.22, p), 0);
        r.orb.rotation.set(-1.38 * thrust, odd ? 0.25 : -0.12, -0.15);
        r.hand.rotation.set(-0.55 * thrust, 0, 0.1);
        if (r.leftArm) r.leftArm.rotation.set(-0.35, 0.3, 0.22);
      } else if (a.k === 'panthQThrust') {
        const lunge = Math.sin(p * Math.PI);
        r.torso.rotation.set(0.32 * lunge, THREE.MathUtils.lerp(-0.48, 0.24, p), 0);
        r.torso.position.z = 0.28 * lunge;
        r.orb.rotation.set(-1.55 * lunge, 0.18, -0.05);
        r.hand.rotation.set(-0.72 * lunge, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.35, 0.4, 0.25);
        if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(0.08, 0.75, 0);
      } else if (a.k === 'panthQThrow') {
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.28, 0.46, p), THREE.MathUtils.lerp(-0.72, 0.55, p), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-2.2, 0.85, p), 0.15, -0.2);
        r.hand.rotation.set(THREE.MathUtils.lerp(-0.75, 0.5, p), 0, 0);
      } else if (a.k === 'panthWLand') {
        const slam = 1 - p;
        r.torso.rotation.set(0.35 * slam, -0.2 * slam, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.95 * slam, 0.55 * slam, 0.35 * slam);
        if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(0.05, THREE.MathUtils.lerp(0.1, 1.05, p), 0);
        r.orb.rotation.set(-0.9 * Math.sin(p * Math.PI), 0.2, -0.15);
      } else if (a.k === 'panthESlam') {
        r.torso.rotation.set(0.24 * Math.sin(p * Math.PI), THREE.MathUtils.lerp(-0.55, 0.72, p), 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.95, THREE.MathUtils.lerp(0.85, -0.45, p), 0.35);
        if (r.panthShieldGroup) r.panthShieldGroup.rotation.set(0, THREE.MathUtils.lerp(0.05, 0.7, p), 0);
        r.orb.rotation.set(0.25, -0.35, -0.35);
      } else if (a.k === 'panthRLand') {
        const kneel = Math.sin((1 - p) * Math.PI * 0.5);
        r.torso.position.y = 1.18 - 0.36 * kneel;
        r.torso.rotation.set(0.38 * kneel, 0, 0);
        r.orb.rotation.set(-1.1 * kneel, 0, -0.2);
        r.hand.rotation.set(-0.4 * kneel, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.75 * kneel, 0.45, 0.35);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.position.z = 0;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'sett') {
      const gritRatio = Math.min(1, this.mp / Math.max(1, this.maxmp));
      const highGrit = gritRatio >= 0.45;
      const wWindup = this.settWT > 0;
      const qReady = this.settQLeft > 0;

      if (r.q3Aura) {
        r.q3Aura.visible = highGrit || wWindup || qReady;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (wWindup ? 8.5 : 4.6);
      }
      if (r.settHairGlowMat) {
        r.settHairGlowMat.emissiveIntensity = wWindup
          ? 2.25 + Math.sin(t * 18) * 0.45
          : highGrit
            ? 1.15 + gritRatio * 0.85 + Math.sin(t * 9) * 0.25
            : 0.22;
      }
      if (r.settRightFistMat) {
        r.settRightFistMat.emissiveIntensity = wWindup
          ? 2.8 + Math.sin(t * 22) * 0.55
          : qReady
            ? 1.9 + Math.sin(t * 14) * 0.35
            : 0.72 + gritRatio * 1.15;
      }
      if (r.settLeftFistMat) {
        r.settLeftFistMat.emissiveIntensity = qReady
          ? 1.7 + Math.sin(t * 14) * 0.35
          : 0.45 + gritRatio * 0.9;
      }
      if (r.settRightFistGlow) {
        const wProg = wWindup ? Math.min(1, 1 - this.settWT / 0.75) : 0;
        const sc = wWindup ? 1.45 + wProg * 1.25 : qReady ? 1.28 : 0.88 + gritRatio * 0.52;
        r.settRightFistGlow.scale.setScalar(sc);
      }
      if (r.settLeftFistGlow) {
        const sc = qReady ? 1.25 : 0.78 + gritRatio * 0.42;
        r.settLeftFistGlow.scale.setScalar(sc);
      }

      if (moving && !this.dash && !wWindup && !this.settRPhase) {
        this.walkPhase += dt * (this.settQMsT > 0 ? 11.4 : 8.6);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * (this.settQMsT > 0 ? 0.56 : 0.46);
        if (r.rightLeg) r.rightLeg.rotation.x = -s * (this.settQMsT > 0 ? 0.56 : 0.46);
        r.torso.position.y = 1.18 + Math.abs(s) * 0.055;
        r.torso.rotation.z = c * 0.045;
      } else if (!wWindup && !this.settRPhase) {
        if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, 0, 0.2);
        if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, 0, 0.2);
        r.torso.position.y = 1.18 + Math.sin(t * 2.5) * 0.024;
        r.torso.rotation.z = THREE.MathUtils.lerp(r.torso.rotation.z, 0, 0.2);
      }

      // Showstopper (R) Overhead Suplex Sequence!
      if (this.settRPhase) {
        if (this.settRPhase === 'lift') {
          const p = Math.max(0, Math.min(1, 1 - this.settRT / 0.22));
          r.torso.position.y = 1.18 - 0.16 * Math.sin(p * Math.PI);
          r.torso.rotation.set(THREE.MathUtils.lerp(0.32, -0.35, p), 0, 0);
          r.orb.rotation.set(THREE.MathUtils.lerp(-1.25, -2.55, p), 0.15, -0.22);
          r.hand.rotation.set(-0.38, 0, 0.12);
          if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-1.25, -2.55, p), -0.15, 0.22);
          if (r.leftHand) r.leftHand.rotation.set(-0.38, 0, -0.12);
          if (r.leftLeg) r.leftLeg.rotation.x = -0.32 * p;
          if (r.rightLeg) r.rightLeg.rotation.x = 0.28 * p;
        } else {
          const p = Math.max(0, Math.min(1, 1 - this.settRT / 0.58));
          const pitch = THREE.MathUtils.lerp(-0.48, 0.78, p);
          r.torso.position.y = 1.24;
          r.torso.rotation.set(pitch, 0, 0);
          const armRaise = THREE.MathUtils.lerp(-2.65, -1.15, p);
          r.orb.rotation.set(armRaise, 0.18, -0.18);
          r.hand.rotation.set(-0.32, 0, 0.12);
          if (r.leftArm) r.leftArm.rotation.set(armRaise, -0.18, 0.18);
          if (r.leftHand) r.leftHand.rotation.set(-0.32, 0, -0.12);
          if (r.leftLeg) r.leftLeg.rotation.x = 0.35 - p * 0.65;
          if (r.rightLeg) r.rightLeg.rotation.x = -0.25 + p * 0.55;
        }
        return;
      }

      // Haymaker (W) Coiled Deep-Squat Molten Windup!
      if (wWindup) {
        const p = Math.max(0, Math.min(1, 1 - this.settWT / 0.75));
        const coil = Math.min(1, p * 1.35);
        const tremor = Math.sin(t * 48) * 0.025 * p;
        r.torso.position.y = 1.08 - 0.18 * coil;
        r.torso.rotation.set(0.26 * coil, -0.88 * coil + tremor, -0.12 * coil);
        // Right fist pulled FAR back & glowing with blazing solar power
        r.orb.rotation.set(0.75 * coil, -0.62 * coil, -0.58 * coil);
        r.hand.rotation.set(-0.92 * coil, 0, -0.15);
        // Left arm aims squarely down the impact lane!
        if (r.leftArm) r.leftArm.rotation.set(-1.38 * coil, 0.22 * coil, 0.18);
        if (r.leftHand) r.leftHand.rotation.set(-0.12, 0, 0);
        if (r.leftLeg) r.leftLeg.rotation.x = -0.45 * coil;
        if (r.rightLeg) r.rightLeg.rotation.x = 0.42 * coil;
        return;
      }

      if (!a) {
        const sway = moving ? Math.sin(this.walkPhase) * 0.34 : Math.sin(t * 2.5) * 0.05;
        const guard = qReady ? -0.92 : -0.42;
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.14 : 0.05, 0.22);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0.16, 0.18);
        r.torso.position.z = THREE.MathUtils.lerp(r.torso.position.z, 0, 0.22);
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, guard + sway * 0.7, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.y, -0.15, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.z, -0.22, 0.22),
        );
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, qReady ? -0.95 : -0.65, 0.22),
          0,
          0,
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, guard - 0.16 - sway * 0.7, 0.22),
            THREE.MathUtils.lerp(r.leftArm.rotation.y, 0.22, 0.22),
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.2, 0.22),
          );
        }
        if (r.leftHand) {
          r.leftHand.rotation.set(
            THREE.MathUtils.lerp(r.leftHand.rotation.x, qReady ? -0.95 : -0.68, 0.22),
            0,
            0,
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const strike = Math.sin(p * Math.PI);
      if (a.k === 'settPunchL') {
        r.torso.rotation.set(0.22 * strike, THREE.MathUtils.lerp(0.26, -0.44, p), 0);
        r.torso.position.z = 0.16 * strike;
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-0.4, -1.62, strike), -0.12, 0.12);
        if (r.leftHand) r.leftHand.rotation.set(-0.28 * (1 - strike), 0, 0);
        r.orb.rotation.set(-0.58, -0.2, -0.28);
        r.hand.rotation.set(-0.85, 0, 0);
      } else if (a.k === 'settPunchR') {
        r.torso.rotation.set(0.32 * strike, THREE.MathUtils.lerp(-0.56, 0.64, p), 0);
        r.torso.position.z = 0.26 * strike;
        r.orb.rotation.set(THREE.MathUtils.lerp(0.25, -1.7, strike), 0.18, -0.1);
        r.hand.rotation.set(-0.18 * (1 - strike), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.52, 0.28, 0.25);
      } else if (a.k === 'settQClap') {
        const bash = Math.sin(p * Math.PI);
        r.torso.rotation.set(0.18 * bash, 0, 0);
        r.orb.rotation.set(-1.15 * bash, 0.35 * bash, -0.25);
        r.hand.rotation.set(-0.95, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.15 * bash, -0.35 * bash, 0.25);
        if (r.leftHand) r.leftHand.rotation.set(-0.95, 0, 0);
      } else if (a.k === 'settWBlast') {
        const snap = Math.min(1, p * 2.2);
        const settle = Math.max(0, 1 - (p - 0.45) * 1.8);
        r.torso.position.y = 0.94 + p * 0.24;
        r.torso.position.z = 0.38 * Math.sin(p * Math.PI);
        r.torso.rotation.set(0.32 * Math.sin(p * Math.PI), THREE.MathUtils.lerp(-0.82, 0.95, snap) * settle, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(0.55, -1.65, snap), 0.24, -0.08);
        r.hand.rotation.set(-0.12, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.4, 0.4, 0.45);
      } else if (a.k === 'settE') {
        const clap = Math.sin(Math.min(1, p * 1.45) * Math.PI * 0.5);
        r.torso.rotation.set(0.24 * strike, 0, 0);
        r.orb.rotation.set(-1.25 * clap, 0.5 * clap, THREE.MathUtils.lerp(-1.15, -0.15, p));
        r.hand.rotation.set(-0.4, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.25 * clap, -0.5 * clap, THREE.MathUtils.lerp(1.15, 0.15, p));
        if (r.leftHand) r.leftHand.rotation.set(-0.4, 0, 0);
      } else if (a.k === 'settRLand') {
        const kneel = Math.sin((1 - p) * Math.PI * 0.5);
        r.torso.position.y = 1.18 - 0.36 * kneel;
        r.torso.rotation.set(0.46 * kneel, 0, 0);
        r.orb.rotation.set(-1.35 * kneel, 0.2, -0.25);
        r.hand.rotation.set(-0.45 * kneel, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.35 * kneel, -0.2, 0.25);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.position.z = 0;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'missfortune') {
      const strutOn = this.sl[1] > 0 && (this.mfWT > 0 || this.eng.t - this.lastDamagedT >= 3.0);
      if (r.q3Aura) {
        r.q3Aura.visible = strutOn || this.mfRChannelT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (this.mfWT > 0 ? 5.5 : 2.8);
      }

      if (moving && !this.dash && this.mfRChannelT <= 0) {
        this.walkPhase += dt * (strutOn ? 11.5 : 9.0);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.52;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.52;
        r.torso.position.y = Math.abs(s) * 0.065;
        r.torso.rotation.z = c * 0.062;
        if (r.ponytail) {
          r.ponytail.rotation.x = 0.24 + Math.abs(s) * 0.14;
          r.ponytail.rotation.y = c * 0.22;
        }
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.22 + Math.abs(s) * 0.15;
          r.scarfTails.rotation.z = c * 0.1;
        }
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, this.mfRChannelT > 0 ? -0.22 : 0, 0.2);
        if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, this.mfRChannelT > 0 ? 0.22 : 0, 0.2);
        r.torso.position.y = Math.sin(t * 2.8) * 0.024;
        r.torso.rotation.z = THREE.MathUtils.lerp(r.torso.rotation.z, 0, 0.2);
        if (r.ponytail) {
          r.ponytail.rotation.x = 0.08 + Math.sin(t * 2.2) * 0.04;
          r.ponytail.rotation.y = Math.sin(t * 1.9) * 0.08;
        }
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.06 + Math.sin(t * 2.4) * 0.04;
          r.scarfTails.rotation.z = Math.sin(t * 1.8) * 0.05;
        }
      }

      if (this.mfRChannelT > 0) {
        const kickL = Math.sin(t * 24) * 0.34;
        const kickR = -Math.sin(t * 24) * 0.34;
        r.torso.rotation.set(0.08, Math.sin(t * 12) * 0.08, 0);
        r.hand.rotation.set(-1.38 + kickR, -0.14, -0.06);
        r.sg.rotation.set(-0.22 + Math.max(0, kickR) * 0.45, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.38 + kickL, 0.14, 0.06);
        if (r.leftHand) r.leftHand.rotation.set(-0.22 + Math.max(0, kickL) * 0.45, 0, 0);
        if (r.ponytail) r.ponytail.rotation.x = 0.38 + Math.sin(t * 18) * 0.1;
        return;
      }

      if (!a) {
        const idleSway = Math.sin(t * 2.6) * 0.05;
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.1 : 0.03, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0, 0.2);
        r.hand.rotation.set(THREE.MathUtils.lerp(r.hand.rotation.x, -0.62 + idleSway, 0.22), 0, -0.08);
        r.sg.rotation.set(THREE.MathUtils.lerp(r.sg.rotation.x, -0.35, 0.22), 0, 0);
        if (r.leftArm) {
          r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.62 - idleSway, 0.22), 0, 0.08);
        }
        if (r.leftHand) r.leftHand.rotation.set(THREE.MathUtils.lerp(r.leftHand.rotation.x, -0.35, 0.22), 0, 0);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const snap = Math.sin(p * Math.PI);
      if (a.k === 'mfShot') {
        const isRight = (a.combo || 0) === 0;
        r.torso.rotation.set(0.06, isRight ? -0.22 * snap : 0.22 * snap, 0);
        if (isRight) {
          r.hand.rotation.set(-1.45 - 0.32 * snap, -0.08, -0.04);
          r.sg.rotation.set(-0.12 - 0.28 * snap, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-0.55, 0.08, 0.12);
        } else {
          if (r.leftArm) r.leftArm.rotation.set(-1.45 - 0.32 * snap, 0.08, 0.04);
          if (r.leftHand) r.leftHand.rotation.set(-0.12 - 0.28 * snap, 0, 0);
          r.hand.rotation.set(-0.55, -0.08, -0.12);
        }
      } else if (a.k === 'mfQ') {
        r.torso.rotation.set(0.1 * snap, 0, 0);
        r.hand.rotation.set(-1.48 - 0.38 * snap, -0.14, -0.04);
        r.sg.rotation.set(-0.2 - 0.3 * snap, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.48 - 0.38 * snap, 0.14, 0.04);
        if (r.leftHand) r.leftHand.rotation.set(-0.2 - 0.3 * snap, 0, 0);
      } else if (a.k === 'mfE') {
        r.torso.rotation.set(-0.14 * snap, 0.18 * snap, 0);
        if (r.leftArm) r.leftArm.rotation.set(-2.5 * snap, 0.12, 0.18);
        r.hand.rotation.set(-0.75, 0, -0.12);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'leblanc') {
      if (r.lbStaffOrb) {
        r.lbStaffOrb.rotation.y += dt * 3.4;
        r.lbStaffOrb.rotation.x += dt * 1.9;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = this.lbWPadT > 0 || this.lbRWPadT > 0 || this.lbStealthT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 4.2;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 9.5;
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.48;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.48;
        r.torso.position.y = Math.abs(s) * 0.06;
        r.torso.rotation.z = c * 0.045;
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.24 + Math.abs(s) * 0.16;
          r.scarfTails.rotation.z = c * 0.1;
        }
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, 0, 0.22);
        if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, 0, 0.22);
        r.torso.position.y = Math.sin(t * 2.6) * 0.032;
        r.torso.rotation.z = THREE.MathUtils.lerp(r.torso.rotation.z, 0, 0.2);
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.08 + Math.sin(t * 2.2) * 0.05;
          r.scarfTails.rotation.z = Math.sin(t * 1.9) * 0.04;
        }
      }

      if (this.dash && (this.dash.kind === 'lbW' || this.dash.kind === 'lbRW')) {
        r.torso.rotation.set(0.38, 0, 0);
        r.hand.rotation.set(-1.35, -0.18, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(0.45, 0.2, 0.35);
        return;
      }

      if (!a) {
        const sway = Math.sin(t * 2.4) * 0.06;
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.09 : 0.02, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0, 0.2);
        r.hand.rotation.set(THREE.MathUtils.lerp(r.hand.rotation.x, -0.45 + sway, 0.2), 0, -0.12);
        r.sg.rotation.set(THREE.MathUtils.lerp(r.sg.rotation.x, 0.18, 0.2), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.32 - sway, 0.2), 0, 0.14);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const snap = Math.sin(p * Math.PI);
      if (a.k === 'slash' || a.k === 'lbCast') {
        r.torso.rotation.set(0.08 * snap, -0.26 * snap, 0);
        r.hand.rotation.set(-1.45 * snap - 0.35, -0.18, -0.12);
        r.sg.rotation.set(0.32 * snap, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.95 * snap, 0.2, 0.22);
      } else if (a.k === 'lbChain') {
        r.torso.rotation.set(-0.08 * snap, 0.28 * snap, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.55 * snap, 0.14, 0.18);
        r.hand.rotation.set(-0.5, 0, -0.18);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'lucian') {
      if (r.q3Aura) {
        r.q3Aura.visible = this.lucianPassiveT > 0 || this.lucianWMsT > 0 || this.lucianRChannelT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (this.lucianRChannelT > 0 ? 7.5 : 4.2);
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (this.lucianWMsT > 0 ? 12.2 : 9.4);
        const s = Math.sin(this.walkPhase);
        const c = Math.cos(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.52;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.52;
        r.torso.position.y = Math.abs(s) * 0.065;
        r.torso.rotation.z = c * 0.055;
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.24 + Math.abs(s) * 0.16;
          r.scarfTails.rotation.z = c * 0.12;
        }
        if (r.ponytail) {
          r.ponytail.rotation.x = 0.18 + Math.abs(s) * 0.12;
          r.ponytail.rotation.y = c * 0.14;
        }
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x = THREE.MathUtils.lerp(r.leftLeg.rotation.x, this.lucianRChannelT > 0 ? -0.25 : 0, 0.22);
        if (r.rightLeg) r.rightLeg.rotation.x = THREE.MathUtils.lerp(r.rightLeg.rotation.x, this.lucianRChannelT > 0 ? 0.25 : 0, 0.22);
        r.torso.position.y = Math.sin(t * 2.8) * 0.025;
        r.torso.rotation.z = THREE.MathUtils.lerp(r.torso.rotation.z, 0, 0.22);
        if (r.scarfTails) {
          r.scarfTails.rotation.x = 0.08 + Math.sin(t * 2.3) * 0.04;
          r.scarfTails.rotation.z = Math.sin(t * 1.8) * 0.04;
        }
        if (r.ponytail) {
          r.ponytail.rotation.x = 0.06 + Math.sin(t * 2.1) * 0.03;
          r.ponytail.rotation.y = Math.sin(t * 1.6) * 0.05;
        }
      }

      if (this.dash && this.dash.kind === 'lucianE') {
        r.torso.rotation.set(0.32, 0.18, 0);
        r.hand.rotation.set(-1.1, -0.35, -0.2);
        if (r.leftArm) r.leftArm.rotation.set(-0.9, 0.35, 0.2);
        return;
      }

      if (this.lucianRChannelT > 0) {
        const kickL = Math.sin(t * 28) * 0.28;
        const kickR = -Math.sin(t * 28) * 0.28;
        r.torso.rotation.set(0.08, Math.sin(t * 14) * 0.06, 0);
        r.hand.rotation.set(-1.44 + kickR, -0.06, -0.04);
        r.sg.rotation.set(-0.18 + Math.max(0, kickR) * 0.35, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.44 + kickL, 0.06, 0.04);
        if (r.leftHand) r.leftHand.rotation.set(-0.18 + Math.max(0, kickL) * 0.35, 0, 0);
        return;
      }

      if (!a) {
        const idle = Math.sin(t * 2.6) * 0.05;
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.11 : 0.03, 0.22);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0, 0.22);
        r.hand.rotation.set(THREE.MathUtils.lerp(r.hand.rotation.x, -0.68 + idle, 0.22), 0, -0.08);
        r.sg.rotation.set(THREE.MathUtils.lerp(r.sg.rotation.x, -0.32, 0.22), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.68 - idle, 0.22), 0, 0.08);
        if (r.leftHand) r.leftHand.rotation.set(THREE.MathUtils.lerp(r.leftHand.rotation.x, -0.32, 0.22), 0, 0);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const snap = Math.sin(p * Math.PI);
      if (a.k === 'lucianShot') {
        const isRight = (a.combo || 0) === 0;
        r.torso.rotation.set(0.05, isRight ? -0.22 * snap : 0.22 * snap, 0);
        if (isRight) {
          r.hand.rotation.set(-1.48 - 0.28 * snap, -0.06, -0.04);
          r.sg.rotation.set(-0.14 - 0.24 * snap, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-0.58, 0.08, 0.1);
        } else {
          if (r.leftArm) r.leftArm.rotation.set(-1.48 - 0.28 * snap, 0.06, 0.04);
          if (r.leftHand) r.leftHand.rotation.set(-0.14 - 0.24 * snap, 0, 0);
          r.hand.rotation.set(-0.58, -0.08, -0.1);
        }
      } else if (a.k === 'lucianDouble' || a.k === 'lucianQ') {
        const twoHit = a.k === 'lucianDouble' ? Math.sin(p * Math.PI * 2) * 0.24 : 0;
        r.torso.rotation.set(0.12 * snap, 0, 0);
        r.hand.rotation.set(-1.52 - 0.3 * snap + twoHit, -0.1, -0.04);
        r.sg.rotation.set(-0.16 - 0.26 * snap, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.52 - 0.3 * snap - twoHit, 0.1, 0.04);
        if (r.leftHand) r.leftHand.rotation.set(-0.16 - 0.26 * snap, 0, 0);
      } else if (a.k === 'lucianW') {
        r.torso.rotation.set(-0.08 * snap, 0.16 * snap, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.62 * snap, 0.15, 0.22);
        r.hand.rotation.set(-0.62, 0, -0.1);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'darius') {
      const isMight = this.dariusMightT > 0;
      const isW = this.dariusWT > 0;
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null
            ? isMight || isW
              ? (r.skinTrim ?? r.skinAccent)
              : r.skinAccent
            : isMight
              ? 0xf87171
              : isW
                ? 0xf43f5e
                : 0x991b1b,
        );
        r.bladeMat.emissiveIntensity = isMight
          ? 1.55 + Math.sin(t * 11) * 0.35
          : isW
            ? 1.1 + Math.sin(t * 9) * 0.25
            : r.skinAccent != null
              ? 0.68
              : 0.18;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = isMight;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 5.8;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.38 : 0.1) + Math.sin(t * 4.8) * 0.09;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 8.6;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.44;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.44;
        if (r.leftArm && !a) r.leftArm.rotation.x = -s * 0.3;
        r.torso.position.y = 1.18 + Math.abs(s) * 0.048;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = 1.18 + Math.sin(t * 2.1) * 0.02;
      }

      if (this.dash && this.dash.kind === 'dariusR') {
        const tot = Math.max(0.1, this.dash.totalDist || 1);
        const dp = Math.max(0, Math.min(1, 1 - this.dash.left / tot));
        if (dp < 0.48) {
          const raise = dp / 0.48;
          r.torso.rotation.x = -0.34 * raise;
          r.hand.rotation.set(-2.35 * raise, 0.18, -0.22);
          if (r.leftArm) r.leftArm.rotation.set(-2.15 * raise, 0, 0.24);
        } else {
          const dunk = (dp - 0.48) / 0.52;
          r.torso.rotation.x = THREE.MathUtils.lerp(-0.34, 0.52, dunk);
          r.hand.rotation.set(THREE.MathUtils.lerp(-2.35, 0.92, dunk), 0.1, -0.15);
          if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-2.15, 0.42, dunk), 0, 0.18);
        }
        return;
      }

      if (!a) {
        r.torso.rotation.x *= 0.82;
        r.torso.rotation.y *= 0.82;
        r.orb.rotation.y *= 0.8;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.2),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.2),
        );
        if (r.leftArm && !moving) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, 0, 0.2),
            0,
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0, 0.2),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const dir = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.y = THREE.MathUtils.lerp(-0.6 * dir, 0.72 * dir, p);
        r.hand.rotation.set(-0.55 + 1.55 * p, dir * 0.55, -0.68 * dir);
      } else if (a.k === 'dariusQWindup') {
        r.torso.rotation.y = THREE.MathUtils.lerp(0, -0.95, Math.min(1, p * 1.4));
        r.hand.rotation.set(-0.35, 0, -1.25);
        if (r.leftArm) r.leftArm.rotation.set(-0.55, 0, 0.65);
      } else if (a.k === 'dariusQ') {
        r.torso.rotation.y = -0.95 + p * Math.PI * 2;
        r.hand.rotation.set(0.18, 0, -1.42);
        if (r.leftArm) r.leftArm.rotation.set(0.22, 0, 1.05);
      } else if (a.k === 'dariusW') {
        r.torso.rotation.x = p < 0.4 ? -0.24 * (p / 0.4) : THREE.MathUtils.lerp(-0.24, 0.42, (p - 0.4) / 0.6);
        r.hand.rotation.set(p < 0.4 ? -2.0 * (p / 0.4) : THREE.MathUtils.lerp(-2.0, 0.85, (p - 0.4) / 0.6), 0, -0.18);
        if (r.leftArm) r.leftArm.rotation.set(-1.1 * Math.sin(p * Math.PI), 0, 0.35);
      } else if (a.k === 'dariusE') {
        r.torso.rotation.y = THREE.MathUtils.lerp(0.85, -0.75, p);
        r.hand.rotation.set(-0.25, THREE.MathUtils.lerp(0.8, -1.1, p), -1.28);
        if (r.leftArm) r.leftArm.rotation.set(-0.85 * Math.sin(p * Math.PI), 0, 0.55);
      } else if (a.k === 'dariusR') {
        r.torso.rotation.x = THREE.MathUtils.lerp(-0.3, 0.48, p);
        r.hand.rotation.set(THREE.MathUtils.lerp(-2.2, 0.9, p), 0, -0.15);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'masteryi') {
      const wujuOn = this.yiET > 0;
      const rOn = this.yiRT > 0;
      const medOn = this.yiWT > 0;
      const doubleReady = this.yiDoubleCount >= 3;

      if (r.yiBladeGlowMat) {
        r.yiBladeGlowMat.emissive.setHex(
          wujuOn
            ? (r.skinTrim ?? 0xfacc15)
            : rOn || doubleReady
              ? (r.skinAccent ?? 0x34d399)
              : (r.skinAccent ?? 0x10b981),
        );
        r.yiBladeGlowMat.emissiveIntensity = wujuOn
          ? 2.4 + Math.sin(t * 14) * 0.35
          : rOn
            ? 1.9 + Math.sin(t * 11) * 0.28
            : doubleReady
              ? 1.75
              : 1.1;
      }
      if (r.yiSwordAura) {
        r.yiSwordAura.visible = wujuOn || rOn;
        if (r.yiSwordAura.visible && r.yiSwordAura.material instanceof THREE.MeshBasicMaterial) {
          r.yiSwordAura.material.color.setHex(wujuOn ? (r.skinTrim ?? 0xfacc15) : (r.skinAccent ?? 0x34d399));
          r.yiSwordAura.material.opacity = 0.56 + Math.sin(t * 18) * 0.18;
        }
      }
      if (r.yiGoggleMats) {
        const gCol = rOn || wujuOn ? (r.skinTrim ?? r.skinAccent ?? 0x34d399) : (r.skinAccent ?? 0x34d399);
        const gInt = rOn ? 2.4 : wujuOn ? 2.1 : 1.7;
        for (const gm of r.yiGoggleMats) {
          gm.emissive.setHex(gCol);
          gm.emissiveIntensity = gInt;
        }
      }
      if (r.q3Aura) {
        r.q3Aura.visible = rOn || doubleReady;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (rOn ? 8.5 : 4.2);
      }
      if (r.yiMeditateAura) {
        r.yiMeditateAura.visible = medOn;
        if (medOn) r.yiMeditateAura.rotation.y += dt * 2.4;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = (rOn ? 0.52 : moving ? 0.28 : 0.06) + Math.sin(t * (rOn ? 11 : 5.5)) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (rOn ? 0.62 : moving ? 0.38 : 0.1) + Math.sin(t * (rOn ? 10 : 5)) * 0.1;
      }

      if (medOn) {
        // Serene hovering lotus meditation pose
        r.torso.position.y = 0.28 + Math.sin(t * 3.4) * 0.065;
        r.torso.rotation.set(0.06, 0, 0);
        if (r.leftLeg) r.leftLeg.rotation.set(-0.95, 0.35, -0.42);
        if (r.rightLeg) r.rightLeg.rotation.set(-0.95, -0.35, 0.42);
        r.hand.rotation.set(-0.78, -0.45, -0.25);
        if (r.leftArm) r.leftArm.rotation.set(-0.78, 0.45, 0.25);
        return;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (rOn ? 14.5 : 10.6);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * (rOn ? 0.64 : 0.48);
        if (r.rightLeg) r.rightLeg.rotation.x = -s * (rOn ? 0.64 : 0.48);
        r.torso.position.y = Math.abs(s) * (rOn ? 0.075 : 0.05);
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.8;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.8;
        r.torso.position.y = Math.sin(t * 2.6) * 0.02;
      }

      if (!a) {
        const lean = rOn && moving ? 0.42 : moving ? 0.18 : 0.06;
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, lean, 0.24);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, -0.22, 0.2);
        // Wuju backward-swept sword ready stance while sprinting!
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, rOn && moving ? 0.82 : 0.34, 0.24),
          THREE.MathUtils.lerp(r.hand.rotation.y, -0.35, 0.24),
          THREE.MathUtils.lerp(r.hand.rotation.z, -0.42, 0.24),
        );
        if (r.leftArm) {
          const swing = moving ? Math.sin(this.walkPhase) * 0.35 : 0;
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.42 - swing, 0.22),
            0.22,
            0.18,
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const dirSign = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.set(0.24, THREE.MathUtils.lerp(-0.65 * dirSign, 0.72 * dirSign, p), 0);
        r.hand.rotation.set(THREE.MathUtils.lerp(-1.55, 0.65, p), dirSign * 0.65, -0.82 * dirSign);
        if (r.leftArm) r.leftArm.rotation.set(-0.65 * Math.sin(p * Math.PI), 0.3, 0.32);
      } else if (a.k === 'yiE') {
        r.torso.rotation.x = -0.18 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.95 * Math.sin(p * Math.PI), 0.15, -0.18);
        if (r.leftArm) r.leftArm.rotation.set(-0.95 * Math.sin(p * Math.PI), 0.35, 0.25);
      } else if (a.k === 'yiR') {
        r.torso.rotation.x = -0.24 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.5 * Math.sin(p * Math.PI), -0.45, -0.75);
        if (r.leftArm) r.leftArm.rotation.set(-1.4 * Math.sin(p * Math.PI), 0.45, 0.75);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.y = 0;
      }
      return;
    }

    if (r.kind === 'leesin') {
      const flurryOn = this.leeFlurryLeft > 0 && this.leeFlurryT > 0;
      const ironOn = this.leeW2ActiveT > 0;
      const flyingKick = this.dash?.kind === 'leeQ2';
      const safeguardDash = this.dash?.kind === 'leeW1';

      if (r.leeFistAuras) {
        for (const fa of r.leeFistAuras) {
          if (fa.material instanceof THREE.MeshBasicMaterial) {
            fa.material.color.setHex(ironOn ? (r.skinAccent ?? 0xef4444) : (r.skinTrim ?? 0xf59e0b));
            fa.material.opacity = flurryOn || ironOn ? 0.42 + Math.sin(t * 14) * 0.14 : 0.0;
          }
        }
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = (flyingKick ? 0.72 : moving ? 0.34 : 0.08) + Math.sin(t * (moving ? 9 : 4.5)) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (flyingKick ? 0.75 : moving ? 0.38 : 0.1) + Math.sin(t * 6.2) * 0.09;
      }

      if (flyingKick) {
        // Dynamic flying-kick pose straight through the air!
        r.torso.position.y = 1.38;
        r.torso.rotation.set(0.55, -0.35, 0.15);
        if (r.rightLeg) r.rightLeg.rotation.set(-1.35, 0, -0.1);
        if (r.leftLeg) r.leftLeg.rotation.set(0.65, 0, 0.25);
        r.orb.rotation.set(-0.9, 0.3, -0.45);
        r.hand.rotation.set(-0.8, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(0.65, -0.2, 0.4);
        return;
      }
      if (safeguardDash) {
        r.torso.position.y = 1.24;
        r.torso.rotation.set(0.42, 0.15, 0);
        r.orb.rotation.set(-0.7, 0.2, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(-0.7, -0.2, 0.35);
        return;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 11.4;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.56;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.56;
        r.torso.position.y = 1.12 + Math.abs(s) * 0.055;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.8;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.8;
        r.torso.position.y = 1.12 + Math.sin(t * 3.1) * 0.025;
      }

      if (!a) {
        // Classic Monk Boxing Guard Stance
        const swing = moving ? Math.sin(this.walkPhase) * 0.25 : 0;
        r.torso.rotation.set(moving ? 0.18 : 0.08, THREE.MathUtils.lerp(r.torso.rotation.y, 0.28, 0.2), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(r.orb.rotation.x, -0.75 + swing, 0.22), 0.25, -0.28);
        r.hand.rotation.set(-0.95, -0.15, 0.25);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.92 - swing, 0.22), -0.3, 0.25);
        if (r.leftHand) r.leftHand.rotation.set(-1.1, 0.18, -0.2);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'leeAtk') {
        const combo = (a.combo || 0) % 3;
        if (combo === 0) {
          // Left palm / jab thrust
          r.torso.rotation.set(0.16, THREE.MathUtils.lerp(0.45, -0.75, p), 0);
          if (r.leftArm) r.leftArm.rotation.set(-1.55 * sp - 0.3, -0.2, 0.15);
          if (r.leftHand) r.leftHand.rotation.set(-0.2, 0, 0);
          r.orb.rotation.set(-0.65, 0.35, -0.2);
        } else if (combo === 1) {
          // Right straight punch
          r.torso.rotation.set(0.18, THREE.MathUtils.lerp(-0.45, 0.78, p), 0);
          r.orb.rotation.set(-1.62 * sp - 0.25, 0.2, -0.15);
          r.hand.rotation.set(-0.15, 0, 0);
          if (r.leftArm) r.leftArm.rotation.set(-0.7, -0.3, 0.25);
        } else {
          // High snap kick!
          r.torso.rotation.set(-0.26 * sp, THREE.MathUtils.lerp(-0.35, 0.55, p), 0.2 * sp);
          if (r.rightLeg) r.rightLeg.rotation.set(-1.52 * sp, 0, -0.25 * sp);
          r.orb.rotation.set(-0.6, 0.4, -0.45);
          if (r.leftArm) r.leftArm.rotation.set(-0.8, -0.3, 0.4);
        }
      } else if (a.k === 'leeQ1') {
        r.torso.rotation.set(0.18, THREE.MathUtils.lerp(-0.5, 0.45, p), 0);
        r.orb.rotation.set(-1.55 * sp, 0.15, -0.15);
        if (r.leftArm) r.leftArm.rotation.set(-1.45 * sp, -0.15, 0.15);
      } else if (a.k === 'leeE1') {
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.32, 0.52, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.95, 0.35, p), 0.25, -0.4);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-1.95, 0.35, p), -0.25, 0.4);
      } else if (a.k === 'leeR') {
        // Spinning Dragon's Rage roundhouse kick!
        r.torso.rotation.set(-0.32 * sp, p * Math.PI * 2, 0.28 * sp);
        if (r.rightLeg) r.rightLeg.rotation.set(-1.65 * sp, 0, -0.5 * sp);
        r.orb.rotation.set(-0.8, 0.45, -0.7);
        if (r.leftArm) r.leftArm.rotation.set(-0.8, -0.45, 0.7);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'viego') {
      const inMist = this.viegoInMist;
      const possessed = this.viegoPossessT > 0;
      const wCharge = this.viegoWCharging;
      const pulse = 0.9 + Math.sin(t * 7.5) * 0.25;

      if (r.viegoCrown) {
        r.viegoCrown.position.y = 0.34 + Math.sin(t * 4.2) * 0.032;
        r.viegoCrown.rotation.y = Math.sin(t * 2.1) * 0.08;
        r.viegoCrown.rotation.z = Math.cos(t * 2.8) * 0.04;
      }
      if (r.viegoHeartMat) {
        r.viegoHeartMat.emissive.setHex(possessed ? (r.skinTrim ?? 0x99f6e4) : (r.skinAccent ?? 0x2dd4bf));
        r.viegoHeartMat.emissiveIntensity = wCharge || possessed ? 2.1 + pulse * 0.55 : inMist ? 1.75 + pulse * 0.3 : 1.2 + pulse * 0.2;
      }
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(possessed ? (r.skinTrim ?? 0x99f6e4) : (r.skinAccent ?? 0x2dd4bf));
        r.bladeMat.emissiveIntensity = wCharge || possessed ? 1.85 + Math.sin(t * 14) * 0.32 : inMist ? 1.35 : 0.95;
      }
      if (r.viegoBladeAura && r.viegoBladeAura.material instanceof THREE.MeshBasicMaterial) {
        r.viegoBladeAura.material.opacity = wCharge || possessed ? 0.52 + Math.sin(t * 12) * 0.14 : inMist ? 0.38 : 0.22;
      }
      if (r.viegoPossessAura) {
        r.viegoPossessAura.visible = possessed || inMist || wCharge;
        if (r.viegoPossessAura.visible) {
          r.viegoPossessAura.rotation.z += dt * (possessed ? 5.5 : 3.2);
          r.viegoPossessAura.scale.setScalar(possessed ? 1.15 + Math.sin(t * 6) * 0.08 : 0.95);
        }
      }
      if (r.viegoMistRibbons) {
        r.viegoMistRibbons.rotation.x = (moving ? 0.28 : 0.06) + Math.sin(t * 4.6) * 0.12;
        r.viegoMistRibbons.rotation.z = Math.cos(t * 3.8) * 0.09;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.36 : 0.1) + Math.sin(t * 5.6) * 0.11;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = (moving ? 0.24 : 0.06) + Math.sin(t * 4.4) * 0.08;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (inMist || possessed ? 12.2 : 9.4);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.5;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.5;
        r.torso.position.y = (wCharge ? 0.98 : 1.12) + Math.abs(s) * 0.05;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = (wCharge ? 0.98 : 1.12) + Math.sin(t * 2.5) * 0.025;
      }

      if (this.dash && this.dash.kind === 'viegoW') {
        r.torso.rotation.set(0.46, -0.32, 0.08);
        r.orb.rotation.set(-0.65, 0.35, -0.4);
        r.hand.rotation.set(-0.4, 0, -0.25);
        if (r.leftArm) r.leftArm.rotation.set(-1.35, -0.25, 0.2);
        return;
      }
      if (this.dash && this.dash.kind === 'viegoPossess') {
        r.torso.position.y = 1.38;
        r.torso.rotation.set(0.38, t * 14, 0);
        r.orb.rotation.set(-1.1, 0, -0.65);
        if (r.leftArm) r.leftArm.rotation.set(-1.1, 0, 0.65);
        return;
      }

      if (wCharge && !a) {
        const k = Math.min(1, this.viegoWChargeT / 1.1);
        r.torso.rotation.set(0.24 + k * 0.14, 0.38, 0);
        r.orb.rotation.set(0.25, 0.2, -0.36);
        r.hand.rotation.set(-0.2, 0.15, -0.25);
        if (r.leftArm) r.leftArm.rotation.set(-1.15 - k * 0.28, -0.22, 0.18);
        if (r.leftHand) r.leftHand.rotation.set(-0.3, 0, 0);
        return;
      }

      if (!a) {
        const swing = moving ? Math.sin(this.walkPhase) * 0.18 : 0;
        r.torso.rotation.set(moving ? 0.16 : 0.06, THREE.MathUtils.lerp(r.torso.rotation.y, 0.24, 0.18), 0);
        // Right arm carries the massive Zweihander low & menacingly out to the side/back
        r.orb.rotation.set(THREE.MathUtils.lerp(r.orb.rotation.x, 0.16 + swing, 0.18), 0.28, -0.28);
        r.hand.rotation.set(THREE.MathUtils.lerp(r.hand.rotation.x, -0.35, 0.18), 0.18, -0.22);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.42 - swing, 0.18), -0.18, 0.22);
        if (r.leftHand) r.leftHand.rotation.set(-0.45, 0, 0);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'viegoAtk') {
        const dirSign = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.set(0.22, THREE.MathUtils.lerp(-0.68 * dirSign, 0.72 * dirSign, p), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.2, 0.55, p), dirSign * 0.52, -0.58 * dirSign);
        r.hand.rotation.set(-0.25, 0.2 * dirSign, -0.4 * dirSign);
        if (r.leftArm) r.leftArm.rotation.set(-0.75 * sp, -0.25, 0.35);
      } else if (a.k === 'viegoDouble') {
        r.torso.rotation.set(0.28, THREE.MathUtils.lerp(-0.75, 0.85, p), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.55, 0.65, p), 0.45, -0.45);
        r.hand.rotation.set(-0.3, 0, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(-1.35 * sp, -0.4, 0.25);
      } else if (a.k === 'viegoQ') {
        // Long piercing thrust with the Blade of the Ruined King!
        r.torso.rotation.set(0.32 * sp, THREE.MathUtils.lerp(0.55, -0.25, p), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-0.35, -1.52, Math.min(1, p * 1.4)), -0.22, -0.12);
        r.hand.rotation.set(THREE.MathUtils.lerp(-0.5, 0.25, p), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(0.42 * sp, 0.2, 0.35);
      } else if (a.k === 'viegoW') {
        r.torso.rotation.set(0.35 * sp, THREE.MathUtils.lerp(0.45, -0.5, p), 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.65 * sp, -0.2, 0.15);
        r.orb.rotation.set(0.25, 0.3, -0.35);
      } else if (a.k === 'viegoE') {
        r.torso.rotation.set(-0.14 * sp, THREE.MathUtils.lerp(-0.35, 0.45, p), 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.45 * sp, -0.45, 0.48);
        r.orb.rotation.set(-0.55 * sp, 0.35, -0.35);
      } else if (a.k === 'viegoR') {
        // High leap and vertical overhead Heartbreaker greatsword slam!
        const jumpArc = Math.sin(p * Math.PI);
        r.torso.position.y = 1.12 + jumpArc * 2.15;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.45, 0.56, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-2.45, 0.42, p), 0.15, -0.18);
        r.hand.rotation.set(THREE.MathUtils.lerp(-0.4, 0.25, p), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-2.3, 0.38, p), -0.15, 0.18);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'blitzcrank') {
      const wOn = this.blitzWT > 0;
      const eOn = this.blitzET > 0;
      const rReadySpark = this.sl[3] > 0 && this.cd[3] <= 0;
      if (r.blitzRocketFist) {
        r.blitzRocketFist.visible = !this.blitzQFlying;
      }
      if (r.blitzCoilMat) {
        r.blitzCoilMat.emissive.setHex(eOn ? 0xfacc15 : wOn ? 0x38bdf8 : r.skinAccent ?? 0x60a5fa);
        r.blitzCoilMat.emissiveIntensity = eOn
          ? 2.2 + Math.sin(t * 22) * 0.45
          : wOn
            ? 1.65 + Math.sin(t * 16) * 0.35
            : rReadySpark
              ? 1.15 + Math.sin(t * 8) * 0.25
              : 0.72;
      }
      if (r.blitzEyeMat) {
        r.blitzEyeMat.emissive.setHex(wOn ? 0xfef08a : 0x38bdf8);
        r.blitzEyeMat.emissiveIntensity = wOn ? 2.4 : 1.75 + Math.sin(t * 5) * 0.25;
      }
      if (r.blitzStacks) {
        r.blitzStacks.position.y = 0.62 + (wOn ? Math.abs(Math.sin(t * 24)) * 0.05 : 0);
        r.blitzStacks.rotation.z = wOn ? Math.sin(t * 20) * 0.04 : 0;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = wOn || eOn || this.shield > 10;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * (wOn ? 8.5 : 3.6);
      }

      if (moving) {
        this.walkPhase += dt * (wOn ? 14.5 : 8.5);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.48;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.48;
        if (r.leftArm && !a) r.leftArm.rotation.set(-s * 0.42, 0, 0.24);
        if (r.orb && !a) r.orb.rotation.set(s * 0.42, 0, -0.24);
        r.torso.position.y = 1.24 + Math.abs(s) * 0.06;
        r.torso.rotation.z = s * 0.055;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.8;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.8;
        r.torso.position.y = 1.24 + Math.sin(t * (wOn ? 7 : 2.6)) * 0.028;
        r.torso.rotation.z *= 0.82;
      }

      if (!a) {
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, wOn ? 0.16 : 0.04, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0, 0.2);
        if (!moving) {
          r.orb.rotation.set(
            THREE.MathUtils.lerp(r.orb.rotation.x, eOn ? -0.45 : -0.1, 0.2),
            THREE.MathUtils.lerp(r.orb.rotation.y, 0, 0.2),
            THREE.MathUtils.lerp(r.orb.rotation.z, -0.22, 0.2),
          );
          if (r.leftArm) {
            r.leftArm.rotation.set(
              THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.1, 0.2),
              0,
              THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.22, 0.2),
            );
          }
        }
        r.hand.rotation.set(0, 0, 0);
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'blitzAtk') {
        const rightHit = (a.combo || 0) % 2 === 0;
        if (rightHit) {
          r.torso.rotation.set(0.18 * sp, THREE.MathUtils.lerp(0.42, -0.58, p), 0);
          r.orb.rotation.set(THREE.MathUtils.lerp(0.3, -1.45, sp), 0.15, -0.18);
          if (r.leftArm) r.leftArm.rotation.set(0.32 * sp, 0, 0.28);
        } else {
          r.torso.rotation.set(0.18 * sp, THREE.MathUtils.lerp(-0.42, 0.58, p), 0);
          if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(0.3, -1.45, sp), -0.15, 0.18);
          r.orb.rotation.set(0.32 * sp, 0, -0.28);
        }
      } else if (a.k === 'blitzQ') {
        r.torso.rotation.set(0.22 * sp, -0.42 * sp, 0);
        r.orb.rotation.set(-1.55 * sp, 0, -0.05);
        if (r.leftArm) r.leftArm.rotation.set(0.45 * sp, 0, 0.35);
      } else if (a.k === 'blitzW') {
        r.torso.rotation.set(-0.28 * sp, 0, 0);
        r.orb.rotation.set(-1.1 * sp, 0, -0.55);
        if (r.leftArm) r.leftArm.rotation.set(-1.1 * sp, 0, 0.55);
      } else if (a.k === 'blitzE') {
        // Uppercut ground-launch slam with Power Fist!
        r.torso.rotation.set(THREE.MathUtils.lerp(0.38, -0.26, p), THREE.MathUtils.lerp(0.45, -0.35, p), 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(0.5, -2.05, Math.min(1, p * 1.25)), 0, -0.15);
        if (r.leftArm) r.leftArm.rotation.set(0.4 * sp, 0, 0.35);
      } else if (a.k === 'blitzR') {
        // Static Field shockwave overload!
        r.torso.position.y = 1.24 + sp * 0.42;
        r.torso.rotation.set(-0.24 * sp, 0, 0);
        r.orb.rotation.set(-1.45 * sp, 0, -0.78);
        if (r.leftArm) r.leftArm.rotation.set(-1.45 * sp, 0, 0.78);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'xinzhao') {
      const qOn = this.xinQLeft > 0;
      const pReady = this.xinPassiveCount >= 2;
      const eOn = this.xinET > 0;
      const rOn = this.xinRT > 0;

      if (r.xinGuardRing) {
        r.xinGuardRing.visible = rOn;
        if (rOn) r.xinGuardRing.rotation.y += dt * 1.45;
      }
      if (r.xinSpearGlowMat) {
        r.xinSpearGlowMat.emissive.setHex(qOn ? 0xfacc15 : pReady ? 0x38bdf8 : r.skinAccent ?? 0x38bdf8);
        r.xinSpearGlowMat.emissiveIntensity = qOn ? 1.55 + Math.sin(t * 14) * 0.35 : pReady ? 1.25 + Math.sin(t * 10) * 0.25 : 0.35;
      }
      if (r.xinGemMat) {
        r.xinGemMat.emissiveIntensity = rOn || eOn ? 2.1 + Math.sin(t * 12) * 0.4 : 1.35;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 5.0 + (moving ? 2 : 0)) * (moving ? 0.22 : 0.08);
        r.ponytail.rotation.z = Math.cos(t * 3.5) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.42 : 0.1) + Math.sin(t * 6.8) * 0.14;
      }
      if (r.xinRibbonGroup) {
        r.xinRibbonGroup.rotation.x = Math.sin(t * 7.8 + (moving ? 1.5 : 0)) * (moving || a ? 0.36 : 0.12);
        r.xinRibbonGroup.rotation.z = Math.cos(t * 5.6) * (moving || a ? 0.22 : 0.08);
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (eOn ? 13.5 : 10.5);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.56;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.56;
        r.torso.position.y = 1.12 + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.12 + Math.sin(t * 2.6) * 0.025;
      }

      if (this.dash && this.dash.kind === 'xinE') {
        r.torso.rotation.set(0.46, 0, 0);
        r.orb.rotation.set(-0.72, 0.18, -0.22);
        r.hand.rotation.set(-1.42, 0, 0.18);
        if (r.leftArm) r.leftArm.rotation.set(-0.75, 0.35, 0.34);
        return;
      }

      if (!a) {
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.16 : 0.06, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, 0.14, 0.2);
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, -0.22, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.y, 0.32, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.z, -0.1, 0.22),
        );
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, -0.45, 0.22),
          0,
          THREE.MathUtils.lerp(r.hand.rotation.z, 0.26, 0.22),
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.58, 0.22),
            THREE.MathUtils.lerp(r.leftArm.rotation.y, 0.42, 0.22),
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.24, 0.22),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'xinSlash') {
        if ((a.combo || 0) % 2 === 0) {
          r.torso.rotation.set(0.18 * sp, THREE.MathUtils.lerp(-0.35, 0.42, p), 0);
          r.orb.rotation.set(-0.35, THREE.MathUtils.lerp(-1.15, 1.25, p), -0.35);
          r.hand.rotation.set(-0.62, 0, -0.58);
          if (r.leftArm) r.leftArm.rotation.set(-0.48, 0.25, 0.42);
        } else {
          r.torso.rotation.set(0.32 * sp, 0.12, 0);
          r.orb.rotation.set(-0.48 * sp, 0.22, -0.12);
          r.hand.rotation.set(-1.38 * sp, 0, 0.18);
          if (r.leftArm) r.leftArm.rotation.set(-0.68 * sp, 0.48, 0.22);
        }
      } else if (a.k === 'xinQ3') {
        r.torso.position.y = 1.12 + sp * 0.44;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.38, 0.36, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.35, 0.25, p), 0.15, -0.22);
        r.hand.rotation.set(THREE.MathUtils.lerp(-1.1, -1.65, p), 0, 0.22);
        if (r.leftArm) r.leftArm.rotation.set(-1.05 * sp, 0.38, 0.44);
      } else if (a.k === 'xinW1') {
        r.torso.rotation.set(0.2 * sp, THREE.MathUtils.lerp(0.72, -0.82, p), 0);
        r.orb.rotation.set(-0.3, THREE.MathUtils.lerp(-1.55, 1.55, p), -0.45);
        r.hand.rotation.set(-0.45, 0, -0.88);
        if (r.leftArm) r.leftArm.rotation.set(-0.55, 0.35, 0.45);
      } else if (a.k === 'xinW2') {
        r.torso.rotation.set(0.42 * sp, -0.15, 0);
        r.orb.rotation.set(-0.62 * sp, 0.22, -0.14);
        r.hand.rotation.set(-1.58 * sp, 0, 0.24);
        if (r.leftArm) r.leftArm.rotation.set(-0.72 * sp, 0.5, 0.18);
      } else if (a.k === 'xinE') {
        r.torso.rotation.set(0.36 * sp, 0, 0);
        r.orb.rotation.set(-0.45 * sp, 0.2, -0.16);
        r.hand.rotation.set(-1.25 * sp, 0, 0.18);
      } else if (a.k === 'xinR') {
        r.torso.position.y = 1.12 + sp * 0.38;
        r.orb.rotation.y = p * Math.PI * 2.3;
        r.hand.rotation.set(-0.36, 0, -1.12);
        if (r.leftArm) r.leftArm.rotation.set(-0.45, 0.2, 0.85);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'aatrox') {
      const pReady = this.aatroxPassiveCD <= 0;
      const rOn = this.aatroxRT > 0;
      if (r.aatroxWings) {
        const wingScale = rOn ? 1.44 + Math.sin(t * 7.5) * 0.08 : 0.96 + Math.sin(t * 2.5) * 0.03;
        r.aatroxWings.scale.setScalar(wingScale);
        r.aatroxWings.rotation.x = rOn ? -0.18 + Math.sin(t * 6.5) * 0.1 : -0.06 + Math.sin(t * 2.4) * 0.04;
      }
      if (r.aatroxHeartMat) {
        r.aatroxHeartMat.emissiveIntensity = rOn ? 2.8 + Math.sin(t * 14) * 0.55 : pReady ? 2.15 + Math.sin(t * 9) * 0.35 : 1.45;
      }
      if (r.aatroxSwordMat) {
        r.aatroxSwordMat.emissive.setHex(rOn || pReady ? (r.skinTrim ?? 0xf97316) : (r.skinAccent ?? 0xb91c1c));
        r.aatroxSwordMat.emissiveIntensity = rOn ? 1.45 + Math.sin(t * 12) * 0.3 : pReady ? 1.05 + Math.sin(t * 8) * 0.25 : 0.45;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (rOn ? 11.2 : 8.5);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.48;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.48;
        r.torso.position.y = 1.32 + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.32 + Math.sin(t * 2.3) * 0.03;
      }

      if (this.dash && this.dash.kind === 'aatroxE') {
        r.torso.rotation.set(0.38, -0.2, 0);
        r.orb.rotation.set(0.28, -0.4, -0.35);
        if (r.leftArm) r.leftArm.rotation.set(0.45, 0, 0.45);
        return;
      }

      if (!a) {
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, moving ? 0.14 : 0.04, 0.18);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, -0.1, 0.18);
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, 0.12, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.y, -0.22, 0.2),
          THREE.MathUtils.lerp(r.orb.rotation.z, -0.24, 0.2),
        );
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, -0.28, 0.2),
          0,
          THREE.MathUtils.lerp(r.hand.rotation.z, -0.18, 0.2),
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, -0.14, 0.2),
            0,
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.26, 0.2),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'aatroxAtk') {
        const dirSide = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.set(0.22 * sp, dirSide * THREE.MathUtils.lerp(0.5, -0.62, p), 0);
        r.orb.rotation.set(-0.85 * sp, dirSide * THREE.MathUtils.lerp(-1.25, 1.25, p), -0.52);
        r.hand.rotation.set(-0.62 * sp, 0, -0.24);
      } else if (a.k === 'aatroxPassive') {
        r.torso.position.y = 1.32 + sp * 0.28;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.42, 0.5, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.75, 0.38, p), 0, -0.15);
        r.hand.rotation.set(THREE.MathUtils.lerp(-0.35, -1.35, p), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-0.8 * sp, 0, 0.45);
      } else if (a.k === 'aatroxQ1') {
        r.torso.position.y = 1.32 + sp * 0.42;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.48, 0.56, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-2.1, 0.48, p), 0, -0.12);
        r.hand.rotation.set(-0.95 * sp, 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.35 * sp, 0, 0.38);
      } else if (a.k === 'aatroxQ2') {
        r.torso.position.y = 1.32 + sp * 0.25;
        r.torso.rotation.set(0.26 * sp, THREE.MathUtils.lerp(0.85, -0.95, p), 0);
        r.orb.rotation.set(-0.48, THREE.MathUtils.lerp(-1.7, 1.75, p), -0.95);
        r.hand.rotation.set(-0.4, 0, -0.75);
        if (r.leftArm) r.leftArm.rotation.set(-0.55 * sp, 0, 0.65);
      } else if (a.k === 'aatroxQ3') {
        r.torso.position.y = 1.32 + Math.sin(Math.min(1, p * 1.1) * Math.PI) * 0.85;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.55, 0.68, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-2.25, 0.58, p), 0, 0);
        r.hand.rotation.set(THREE.MathUtils.lerp(-0.2, -1.52, p), 0, 0);
        if (r.leftArm) r.leftArm.rotation.set(THREE.MathUtils.lerp(-1.95, 0.4, p), 0, 0.25);
      } else if (a.k === 'aatroxW') {
        r.torso.rotation.set(0.2 * sp, -0.45 * sp, 0);
        if (r.leftArm) r.leftArm.rotation.set(-1.52 * sp, 0, 0.22);
      } else if (a.k === 'aatroxR') {
        r.torso.position.y = 1.32 + sp * 0.48;
        r.torso.rotation.set(-0.42 * sp, 0, 0);
        r.orb.rotation.set(-0.85 * sp, 0, -1.35 * sp);
        if (r.leftArm) r.leftArm.rotation.set(-0.85 * sp, 0, 1.35 * sp);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'kayn') {
      const form = this.kaynForm;
      const isShadow = form === 'shadow';
      const isRhaast = form === 'rhaast';
      if (r.kaynHornGroup) r.kaynHornGroup.visible = isRhaast;
      if (r.kaynShadowCloak) {
        r.kaynShadowCloak.visible = isShadow;
        if (isShadow) r.kaynShadowCloak.rotation.x = (moving ? 0.25 : 0.05) + Math.sin(t * 5.2) * 0.07;
      }
      if (r.kaynBladeMat) {
        const bladeEm = isShadow ? 0x0284c7 : isRhaast ? 0xef4444 : (r.skinAccent ?? 0xdc2626);
        r.kaynBladeMat.emissive.setHex(bladeEm);
        r.kaynBladeMat.emissiveIntensity = isRhaast ? 1.15 + Math.sin(t * 7) * 0.22 : isShadow ? 1.1 + Math.sin(t * 9) * 0.24 : 0.65;
      }
      if (r.kaynEyeMat) {
        const eyeCol = isShadow ? 0x38bdf8 : isRhaast ? 0xf97316 : (r.skinTrim ?? 0xef4444);
        r.kaynEyeMat.color.setHex(eyeCol);
        r.kaynEyeMat.emissive.setHex(eyeCol);
        r.kaynEyeMat.emissiveIntensity = this.kaynET > 0 ? 2.4 : 1.6 + Math.sin(t * 6) * 0.28;
      }
      if (r.kaynHairMat && !r.skinId) {
        r.kaynHairMat.color.setHex(isShadow ? 0x0f172a : isRhaast ? 0x1c1917 : 0x0f172a);
        r.kaynHairMat.emissive.setHex(isShadow ? 0x0369a1 : isRhaast ? 0x7f1d1d : 0x0b1120);
        r.kaynHairMat.emissiveIntensity = isShadow ? 0.55 : isRhaast ? 0.35 : 0.12;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = (moving ? 0.36 : 0.08) + Math.sin(t * 6.4) * 0.09;
        r.ponytail.rotation.z = Math.cos(t * 4.2) * 0.06;
      }

      const glide = this.kaynET > 0;
      if (moving && !this.dash) {
        this.walkPhase += dt * (glide ? 12.5 : 9.8);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = glide ? -0.32 : s * 0.48;
        if (r.rightLeg) r.rightLeg.rotation.x = glide ? 0.24 : -s * 0.48;
        r.torso.position.y = 1.24 + (glide ? 0.14 + Math.sin(t * 7) * 0.05 : Math.abs(s) * 0.05);
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.24 + (glide ? 0.16 + Math.sin(t * 6) * 0.05 : Math.sin(t * 2.4) * 0.025);
      }

      if (!a) {
        r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, glide ? 0.34 : moving ? 0.15 : 0.04, 0.2);
        r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, glide ? -0.25 : -0.14, 0.2);
        r.orb.rotation.set(
          THREE.MathUtils.lerp(r.orb.rotation.x, glide ? 0.35 : 0.1, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.y, -0.22, 0.22),
          THREE.MathUtils.lerp(r.orb.rotation.z, -0.32, 0.22),
        );
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, -0.25, 0.22),
          0,
          THREE.MathUtils.lerp(r.hand.rotation.z, -0.18, 0.22),
        );
        if (r.leftArm) {
          r.leftArm.rotation.set(
            THREE.MathUtils.lerp(r.leftArm.rotation.x, glide ? 0.45 : -0.18, 0.22),
            0,
            THREE.MathUtils.lerp(r.leftArm.rotation.z, 0.28, 0.22),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      const sp = Math.sin(p * Math.PI);
      if (a.k === 'kaynAtk') {
        const dirSide = (a.combo || 0) % 2 === 0 ? 1 : -1;
        r.torso.rotation.set(0.2 * sp, dirSide * THREE.MathUtils.lerp(0.55, -0.7, p), 0);
        r.orb.rotation.set(-0.75 * sp, dirSide * THREE.MathUtils.lerp(-1.35, 1.4, p), -0.62);
        r.hand.rotation.set(-0.48 * sp, 0, -0.34);
      } else if (a.k === 'kaynQDash') {
        r.torso.rotation.set(0.45, -0.4, 0);
        r.orb.rotation.set(0.32, -1.1, -0.45);
        r.hand.rotation.set(-0.2, 0, -0.6);
        if (r.leftArm) r.leftArm.rotation.set(-0.35, 0, 0.55);
      } else if (a.k === 'kaynQSpin') {
        r.torso.position.y = 1.24 + sp * 0.22;
        r.torso.rotation.set(0.18, p * Math.PI * 2, 0);
        r.orb.rotation.set(-0.35, 0.45, -1.18);
        r.hand.rotation.set(-0.25, 0, -0.45);
      } else if (a.k === 'kaynW') {
        r.torso.position.y = 1.24 + sp * 0.28;
        r.torso.rotation.set(THREE.MathUtils.lerp(-0.42, 0.52, p), 0, 0);
        r.orb.rotation.set(THREE.MathUtils.lerp(-1.85, 0.45, p), 0, -0.18);
        r.hand.rotation.set(-0.85 * sp, 0, -0.2);
        if (r.leftArm) r.leftArm.rotation.set(-1.1 * sp, 0, 0.4);
      } else if (a.k === 'kaynR') {
        r.torso.position.y = 1.24 + sp * 0.55;
        r.torso.rotation.set(-0.35 * sp, p * Math.PI * 2, 0);
        r.orb.rotation.set(-0.7 * sp, 0, -1.25 * sp);
        if (r.leftArm) r.leftArm.rotation.set(-0.7 * sp, 0, 1.25 * sp);
      }
      if (p >= 1) {
        this.an = null;
        r.torso.rotation.set(0, 0, 0);
      }
      return;
    }

    if (r.kind === 'garen') {
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null ? (this.qT > 0 ? (r.skinTrim ?? r.skinAccent) : r.skinAccent) : this.qT > 0 ? 0xfacc15 : 0x93c5fd,
        );
        r.bladeMat.emissiveIntensity =
          this.qT > 0 ? 0.95 + Math.sin(t * 10) * 0.2 : r.skinAccent != null ? 0.68 : 0.2;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = this.qT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 6;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.38 : 0.1) + Math.sin(t * 5.2) * 0.08;
      }
      if (moving && this.spin <= 0) {
        this.walkPhase += dt * 9.5;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.45;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.45;
        if (r.leftArm) r.leftArm.rotation.x = -s * 0.35;
        r.torso.position.y = 1.18 + Math.abs(s) * 0.05;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = 1.18 + Math.sin(t * 2.2) * 0.02;
      }

      if (this.spin > 0) {
        r.torso.rotation.x = 0.12;
        r.hand.rotation.set(0.15, 0, -1.35);
        if (r.leftArm) r.leftArm.rotation.set(0.2, 0, 1.0);
        r.orb.rotation.y += dt * 22;
        return;
      }

      r.torso.rotation.x *= 0.82;
      r.orb.rotation.y *= 0.78;
      if (!a) {
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
        );
        return;
      }
      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        r.orb.rotation.y = THREE.MathUtils.lerp(-0.95, 1.15, p);
        r.hand.rotation.set(-0.95 + 2.3 * p, 0, -0.35);
      } else if (a.k === 'q') {
        r.torso.position.y = 1.18 + Math.sin(p * Math.PI) * 0.65;
        r.hand.rotation.set(p < 0.4 ? (-2.1 * p) / 0.4 : -2.1 + (3.6 * (p - 0.4)) / 0.6, 0, -0.15);
      } else {
        // R: Demacian Justice overhead prayer / slam
        r.torso.rotation.x = -0.2;
        r.hand.rotation.set(p < 0.65 ? -2.25 * Math.min(1, p / 0.28) : -2.25 + (3.6 * (p - 0.65)) / 0.35, 0, 0);
        if (r.leftArm) r.leftArm.rotation.x = -1.3 * Math.sin(p * Math.PI);
      }
      if (p >= 1) this.an = null;
      return;
    }

    if (r.kind === 'akali') {
      const passReady = this.akaliPassiveT > 0;
      const r2Ready = this.akaliR2T > 0;
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null
            ? r2Ready
              ? (r.skinTrim ?? r.skinAccent)
              : r.skinAccent
            : r2Ready
              ? 0xf43f5e
              : passReady
                ? 0x34d399
                : 0x059669,
        );
        r.bladeMat.emissiveIntensity = passReady
          ? 1.2 + Math.sin(t * 14) * 0.28
          : r2Ready
            ? 0.95
            : this.akaliInShroud
              ? 0.65
              : r.skinAccent != null
                ? 0.68
                : 0.22;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = passReady;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 8.5;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 6.0 + (moving ? 2 : 0)) * (moving ? 0.28 : 0.12);
        r.ponytail.rotation.z = Math.cos(t * 4.2) * 0.14;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.48 : 0.14) + Math.sin(t * 7.2) * 0.12;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (this.akaliInShroud ? 14.5 : 12.5);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.62;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.62;
        if (r.leftArm && !a) r.leftArm.rotation.x = -s * 0.45;
        r.torso.position.y = (this.akaliInShroud ? 0.88 : 1.05) + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.8;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.8;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = (this.akaliInShroud ? 0.88 : 1.05) + Math.sin(t * 3.1) * 0.028;
      }

      if (this.dash) {
        if (this.dash.kind === 'akaliE1') {
          r.torso.rotation.x = -0.58;
          r.hand.rotation.set(-1.1, 0, -0.5);
          if (r.leftArm) r.leftArm.rotation.x = -1.2;
          return;
        }
        if (this.dash.kind === 'akaliE2' || this.dash.kind === 'akaliR1' || this.dash.kind === 'akaliR2') {
          r.torso.rotation.x = 0.56;
          r.hand.rotation.set(0.5, 0, -0.85);
          if (r.leftArm) r.leftArm.rotation.x = 0.65;
          return;
        }
      }

      const targetLean = this.akaliInShroud ? 0.28 : moving ? 0.18 : 0.06;
      r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, targetLean, 0.22);

      if (!a) {
        r.orb.rotation.y *= 0.78;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
        );
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        if ((a.combo || 0) % 2 === 0) {
          r.orb.rotation.y = THREE.MathUtils.lerp(-1.25, 1.35, p);
          r.hand.rotation.set(-0.35 + 1.3 * p, 0, -0.95);
        } else {
          r.orb.rotation.y = THREE.MathUtils.lerp(1.15, -1.25, p);
          if (r.leftArm) r.leftArm.rotation.set(-0.5 + 1.4 * p, 0, 0.6);
          r.hand.rotation.set(0.25, 0, -0.3);
        }
      } else if (a.k === 'q') {
        r.orb.rotation.y = THREE.MathUtils.lerp(-0.9, 1.1, p);
        if (r.leftArm) r.leftArm.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, 0.5);
        r.hand.rotation.set(-0.4, 0, -0.5);
      } else if (a.k === 'w') {
        r.torso.position.y = 0.85 + Math.sin(p * Math.PI) * 0.2;
        if (r.leftArm) r.leftArm.rotation.x = -1.2 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.1 * Math.sin(p * Math.PI), 0, -0.4);
      }
      if (p >= 1) this.an = null;
      return;
    }

    if (r.kind === 'pyke') {
      const thresh = this.pykeExecuteThreshold();
      const canExec =
        thresh > 0 &&
        this.eng.units.some(
          u =>
            u instanceof Champion &&
            u.alive &&
            u.team !== this.team &&
            u.hp <= thresh &&
            u.pos.distanceTo(this.pos) <= 13.5,
        );
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null ? (canExec || this.pykeRResetT > 0 ? (r.skinTrim ?? r.skinAccent) : r.skinAccent) : canExec || this.pykeRResetT > 0 ? 0xf43f5e : 0x2dd4bf,
        );
        r.bladeMat.emissiveIntensity =
          canExec || this.pykeRResetT > 0
            ? 1.15 + Math.sin(t * 11) * 0.25
            : this.pykeWT > 0
              ? 0.85
              : r.skinAccent != null
                ? 0.68
                : 0.38;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = canExec || this.pykeRResetT > 0;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 6;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 5.2 + (moving ? 2 : 0)) * (moving ? 0.22 : 0.1);
        r.ponytail.rotation.z = Math.cos(t * 3.8) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.44 : 0.12) + Math.sin(t * 6.8) * 0.12;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * (this.pykeWT > 0 ? 14 : 11.5);
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.56;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.56;
        if (r.leftArm && !a) r.leftArm.rotation.x = -s * 0.4;
        r.torso.position.y = (this.pykeWT > 0 ? 0.82 : 1.08) + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = (this.pykeWT > 0 ? 0.82 : 1.08) + Math.sin(t * 2.8) * 0.025;
      }

      if (this.dash && this.dash.kind === 'pykeE') {
        r.torso.rotation.x = 0.52;
        r.hand.rotation.set(0.5, 0, -0.75);
        if (r.leftArm) r.leftArm.rotation.x = 0.6;
        return;
      }

      const targetLean = this.pykeWT > 0 ? 0.3 : moving ? 0.14 : 0.04;
      r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, targetLean, 0.2);

      if (!a) {
        r.orb.rotation.y *= 0.8;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
        );
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        if ((a.combo || 0) % 2 === 0) {
          r.orb.rotation.y = THREE.MathUtils.lerp(-1.1, 1.2, p);
          r.hand.rotation.set(-0.3 + 1.2 * p, 0, -0.8);
        } else {
          r.orb.rotation.y = THREE.MathUtils.lerp(1.1, -1.2, p);
          r.hand.rotation.set(-0.4 + 1.3 * p, 0, 0.65);
        }
      } else if (a.k === 'q') {
        r.torso.rotation.x = 0.35 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.55 * Math.sin(p * Math.PI), 0, -0.1);
      } else if (a.k === 'r') {
        r.torso.position.y = 1.08 + Math.sin(p * Math.PI) * 1.15;
        r.hand.rotation.set(-2.1 + 3.4 * p, 0, -0.2);
        if (r.leftArm) r.leftArm.rotation.x = -1.2 * Math.sin(p * Math.PI);
      }
      if (p >= 1) this.an = null;
      return;
    }

    if (r.kind === 'diana') {
      const passiveReady = this.dianaPassiveHits === 2;
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(
          r.skinAccent != null ? (passiveReady ? (r.skinTrim ?? r.skinAccent) : r.skinAccent) : passiveReady ? 0xe9d5ff : 0xa78bfa,
        );
        r.bladeMat.emissiveIntensity = passiveReady
          ? 1.05 + Math.sin(t * 11) * 0.22
          : this.dianaAsBuffT > 0
            ? 0.55
            : r.skinAccent != null
              ? 0.68
              : 0.22;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = passiveReady;
        if (r.q3Aura.visible) r.q3Aura.rotation.y += dt * 7;
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 4.8 + (moving ? 2 : 0)) * (moving ? 0.2 : 0.08);
        r.ponytail.rotation.z = Math.cos(t * 3.4) * 0.1;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.42 : 0.1) + Math.sin(t * 6.5) * 0.12;
      }

      if (moving && !this.dash && this.rActiveT <= 0) {
        this.walkPhase += dt * 11.5;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.58;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.58;
        if (r.leftArm && !a) r.leftArm.rotation.x = -s * 0.35;
        r.torso.position.y = 1.1 + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        if (r.leftArm && !a) r.leftArm.rotation.x *= 0.85;
        r.torso.position.y = 1.1 + Math.sin(t * 2.8) * 0.025;
      }

      if (this.rActiveT > 0) {
        const p = 1 - this.rActiveT / 0.45;
        r.torso.position.y = 1.1 + Math.sin(p * Math.PI) * 1.1;
        r.torso.rotation.x = -0.18;
        r.hand.rotation.set(-1.7, 0, -0.45);
        if (r.leftArm) r.leftArm.rotation.set(-1.3, 0, 0.45);
        return;
      }

      if (this.dash && this.dash.kind === 'dianaE') {
        r.torso.rotation.x = 0.48;
        r.orb.rotation.y = -0.4;
        r.hand.rotation.set(0.45, 0, -0.8);
        if (r.leftArm) r.leftArm.rotation.x = 0.55;
        return;
      }

      r.torso.rotation.x *= 0.8;
      if (!a) {
        r.orb.rotation.y *= 0.8;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
        );
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        if (a.combo === 0) {
          r.orb.rotation.y = THREE.MathUtils.lerp(-1.4, 1.5, p);
          r.hand.rotation.set(-0.2, 0, -1.05);
        } else if (a.combo === 2) {
          r.orb.rotation.y = THREE.MathUtils.lerp(1.2, -1.35, p);
          r.hand.rotation.set(-0.35 + 1.1 * p, 0, 0.75);
        } else {
          r.orb.rotation.y = THREE.MathUtils.lerp(-1.0, 1.2, p);
          r.hand.rotation.set(-0.5 + 1.3 * p, 0, -0.55);
        }
      } else if (a.k === 'q') {
        r.orb.rotation.y = THREE.MathUtils.lerp(-1.5, 1.4, p);
        r.hand.rotation.set(-0.25, 0, -1.1);
      } else if (a.k === 'w') {
        if (r.leftArm) r.leftArm.rotation.set(-1.1 * Math.sin(p * Math.PI), 0, 0.6);
        r.hand.rotation.set(-0.9 * Math.sin(p * Math.PI), 0, -0.6);
      }
      if (p >= 1) this.an = null;
      return;
    }

    // Yone dual-sword articulated animation!
    if (r.kind === 'yone') {
      const stormReady = this.qStacks >= 2;
      if (r.bladeMat) {
        r.bladeMat.emissive.setHex(r.skinAccent != null ? (stormReady ? (r.skinTrim ?? r.skinAccent) : r.skinAccent) : 0x38bdf8);
        r.bladeMat.emissiveIntensity = stormReady ? 0.8 + Math.sin(t * 10) * 0.2 : r.skinAccent != null ? 0.68 : 0.14;
      }
      if (r.leftBladeMat) {
        r.leftBladeMat.emissive.setHex(r.skinAccent ?? 0xe11d48);
        r.leftBladeMat.emissiveIntensity = this.eSpiritT > 0 ? 1.55 : stormReady ? 1.25 : r.skinAccent != null ? 1.05 : 0.85;
      }
      if (r.q3Aura) {
        r.q3Aura.visible = stormReady || this.eSpiritT > 0;
        if (r.q3Aura.visible) {
          r.q3Aura.rotation.y += dt * (stormReady ? 8 : 5);
        }
      }
      if (r.ponytail) {
        r.ponytail.rotation.x = Math.sin(t * 4.5 + (moving ? 2 : 0)) * (moving ? 0.2 : 0.08);
        r.ponytail.rotation.z = Math.cos(t * 3.1) * 0.12;
      }
      if (r.scarfTails) {
        r.scarfTails.rotation.x = (moving ? 0.38 : 0.1) + Math.sin(t * 6.5) * 0.12;
      }

      if (moving && !this.dash) {
        this.walkPhase += dt * 11;
        const s = Math.sin(this.walkPhase);
        if (r.leftLeg) r.leftLeg.rotation.x = s * 0.55;
        if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.55;
        r.torso.position.y = 1.12 + Math.abs(s) * 0.06;
      } else {
        if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
        if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
        r.torso.position.y = 1.12 + (this.eSpiritT > 0 ? 0.18 + Math.sin(t * 6) * 0.05 : Math.sin(t * 2.5) * 0.025);
      }

      if (this.rChannelT > 0) {
        r.torso.rotation.x = -0.22;
        r.hand.rotation.set(-0.6, 0, -0.8);
        if (r.leftHand) r.leftHand.rotation.set(-0.6, 0, 0.8);
        return;
      }

      if (this.dash && (this.dash.kind === 'yoneQ3' || this.dash.kind === 'yoneE')) {
        r.torso.rotation.x = 0.48;
        r.hand.rotation.set(-1.1, 0, -0.4);
        if (r.leftHand) r.leftHand.rotation.set(0.5, 0, 0.6);
        return;
      }

      r.torso.rotation.x *= 0.8;
      if (!a) {
        r.orb.rotation.y *= 0.8;
        r.hand.rotation.set(
          THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
          THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
        );
        if (r.leftHand) {
          r.leftHand.rotation.set(
            THREE.MathUtils.lerp(r.leftHand.rotation.x, 0, 0.22),
            THREE.MathUtils.lerp(r.leftHand.rotation.y, 0, 0.22),
            THREE.MathUtils.lerp(r.leftHand.rotation.z, 0, 0.22),
          );
        }
        return;
      }

      a.t += dt;
      const p = Math.min(1, a.t / a.d);
      if (a.k === 'slash') {
        const isAzakana = (a.combo || 0) % 2 === 1;
        if (!isAzakana) {
          r.orb.rotation.y = THREE.MathUtils.lerp(-0.9, 1.15, p);
          r.hand.rotation.set(-0.5 + 1.4 * p, 0, -0.6);
        } else {
          r.orb.rotation.y = THREE.MathUtils.lerp(0.9, -1.25, p);
          if (r.leftHand) r.leftHand.rotation.set(-0.5 + 1.45 * p, 0, 0.65);
        }
      } else if (a.k === 'q') {
        r.torso.rotation.x = 0.35 * Math.sin(p * Math.PI);
        r.hand.rotation.set(-1.4 * Math.sin(p * Math.PI), 0, -0.1);
      } else if (a.k === 'w') {
        r.orb.rotation.y = THREE.MathUtils.lerp(1.4, -1.6, p);
        if (r.leftHand) r.leftHand.rotation.set(-0.3, 0, 1.3);
      } else if (a.k === 'r') {
        r.orb.rotation.y = THREE.MathUtils.lerp(-1.8, 1.8, p);
        r.hand.rotation.set(0.4, 0, -1.1);
        if (r.leftHand) r.leftHand.rotation.set(0.4, 0, 1.1);
      }
      if (p >= 1) this.an = null;
      return;
    }

    // Yasuo high-detail articulated animation!
    if (r.bladeMat) {
      const stormReady = this.qStacks >= 2;
      r.bladeMat.emissive.setHex(
        r.skinAccent != null
          ? stormReady || this.rBuffT > 0
            ? (r.skinTrim ?? r.skinAccent)
            : r.skinAccent
          : stormReady
            ? 0x38bdf8
            : this.rBuffT > 0
              ? 0xfbbf24
              : 0x38bdf8,
      );
      r.bladeMat.emissiveIntensity = stormReady ? 0.75 + Math.sin(t * 10) * 0.2 : this.rBuffT > 0 ? 0.45 : r.skinAccent != null ? 0.68 : 0.12;
    }
    if (r.q3Aura) {
      r.q3Aura.visible = this.qStacks >= 2 || this.rBuffT > 0;
      if (r.q3Aura.visible) {
        r.q3Aura.rotation.y += dt * (this.qStacks >= 2 ? 7 : 4);
      }
    }

    // Ponytail & scarf wind sway
    if (r.ponytail) {
      r.ponytail.rotation.x = Math.sin(t * 4.5 + (moving ? 2 : 0)) * (moving ? 0.18 : 0.08);
      r.ponytail.rotation.z = Math.cos(t * 3.2) * 0.1;
    }
    if (r.scarfTails) {
      r.scarfTails.rotation.x = (moving ? 0.35 : 0.08) + Math.sin(t * 6.5) * 0.12;
    }

    // Walking stride
    if (moving && !this.dash && this.rActiveT <= 0) {
      this.walkPhase += dt * 11;
      const s = Math.sin(this.walkPhase);
      if (r.leftLeg) r.leftLeg.rotation.x = s * 0.55;
      if (r.rightLeg) r.rightLeg.rotation.x = -s * 0.55;
      r.torso.position.y = 1.12 + Math.abs(s) * 0.06;
    } else {
      if (r.leftLeg) r.leftLeg.rotation.x *= 0.82;
      if (r.rightLeg) r.rightLeg.rotation.x *= 0.82;
      r.torso.position.y = 1.12 + Math.sin(t * 2.5) * 0.025;
    }

    // Action animations
    if (this.rActiveT > 0) {
      // Hover mid-air spinning omnislash!
      const p = 1 - this.rActiveT / 1.05;
      r.torso.position.y = 1.12 + Math.sin(p * Math.PI) * 1.45;
      r.torso.rotation.x = 0.25;
      r.orb.rotation.y += dt * 26;
      r.hand.rotation.set(0.3, 0, -1.2);
      return;
    }

    if (this.dash && this.dash.kind === 'yasuoE') {
      r.torso.rotation.x = 0.42;
      r.orb.rotation.y = -0.35;
      r.hand.rotation.set(0.55, 0.2, -0.5);
      if (r.leftArm) r.leftArm.rotation.x = 0.5;
      return;
    }

    r.torso.rotation.x *= 0.8;
    if (!a) {
      r.orb.rotation.y *= 0.8;
      r.hand.rotation.set(
        THREE.MathUtils.lerp(r.hand.rotation.x, 0, 0.22),
        THREE.MathUtils.lerp(r.hand.rotation.y, 0, 0.22),
        THREE.MathUtils.lerp(r.hand.rotation.z, 0, 0.22),
      );
      if (r.leftArm) r.leftArm.rotation.x *= 0.85;
      return;
    }

    a.t += dt;
    const p = Math.min(1, a.t / a.d);
    if (a.k === 'slash') {
      const c = (a.combo || 0) % 3;
      if (c === 0) {
        r.orb.rotation.y = THREE.MathUtils.lerp(-1.1, 1.3, p);
        r.hand.rotation.set(-0.4 + 1.2 * p, 0, -0.6);
      } else if (c === 1) {
        r.orb.rotation.y = THREE.MathUtils.lerp(1.2, -1.3, p);
        r.hand.rotation.set(0.1, 0, 0.7);
      } else {
        r.orb.rotation.y = THREE.MathUtils.lerp(-0.8, 0.9, p);
        r.hand.rotation.set(1.2 - 2.3 * p, 0, -0.2);
      }
    } else if (a.k === 'q') {
      // Fast iaido lunge thrust forward
      r.torso.rotation.x = 0.35 * Math.sin(p * Math.PI);
      r.orb.rotation.y = 0.1;
      r.hand.rotation.set(-1.35 * Math.sin(p * Math.PI), 0, -0.1);
    } else if (a.k === 'q3') {
      r.orb.rotation.y = THREE.MathUtils.lerp(-1.5, 1.5, p);
      r.hand.rotation.set(-0.3, 0, -1.1);
    } else if (a.k === 'w') {
      if (r.leftArm) r.leftArm.rotation.x = -1.6 * Math.sin(p * Math.PI);
      r.hand.rotation.set(-0.8 * Math.sin(p * Math.PI), 0, -0.6);
    }

    if (p >= 1) this.an = null;
  }

  doDash(dt: number) {
    const s = this.dash;
    if (!s) return;

    if (s.kind === 'akaliE2' || s.kind === 'sylasW' || s.kind === 'sylasE2' || s.kind === 'leeQ2' || s.kind === 'leeW1' || s.kind === 'xinE') {
      const dest = s.target && s.target.alive ? s.target.pos : s.targetPos;
      if (dest) {
        const delta = _v3.copy(dest).sub(this.pos).setY(0);
        const dlen = delta.length();
        if (dlen > 0.05) s.dir.copy(delta.divideScalar(dlen));
        s.left = Math.max(0, dlen - (s.kind === 'sylasW' || s.kind === 'leeQ2' ? 1.05 : s.kind === 'xinE' ? 1.15 : s.kind === 'leeW1' ? 0.35 : 0.85));
      }
    }

    const st = Math.min(s.sp * dt, s.left);
    const np = this.pos.clone().addScaledVector(s.dir, st);
    const b = np.clone();
    const canPassWalls = s.kind === 'zacE' || s.kind === 'hecarimR' || s.kind === 'sylasE2' || s.kind === 'leeQ2' || s.kind === 'leeW1' || s.kind === 'xinE' || s.kind === 'aatroxE' || s.kind === 'kaynQ';
    if (canPassWalls) {
      np.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, np.x));
      np.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, np.z));
    } else {
      CombatSystem.resolve(np, this.r);
    }
    const blk =
      !canPassWalls &&
      s.kind !== 'akaliE2' &&
      s.kind !== 'akaliR1' &&
      s.kind !== 'akaliR2' &&
      s.kind !== 'sylasW' &&
      s.kind !== 'sylasE2' &&
      s.kind !== 'leeQ2' &&
      s.kind !== 'leeW1' &&
      s.kind !== 'xinE' &&
      np.distanceTo(b) > 0.05;
    this.pos.copy(np);
    s.left -= st;
    if (s.kind !== 'akaliE1') this.face(s.dir, dt * 2.2);

    if (s.kind === 'kaynQ') {
      const hitSet = s.hitSet || (s.hitSet = new Set<Unit>());
      const isRhaast = this.kaynForm === 'rhaast';
      const bonusAd = Math.max(0, this.ad - this.def.ad);
      const pctMaxHp = isRhaast ? 0.045 + 0.032 * (bonusAd / 100) : 0;
      this.eng.units.forEach(u => {
        if (!u.alive || u.team === this.team || hitSet.has(u) || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(this.pos) <= 2.3 + u.r) {
          hitSet.add(u);
          let dm = isRhaast ? this.ad * 0.65 + u.maxhp * pctMaxHp : s.dmg;
          if (u instanceof Monster) dm += isRhaast ? Math.min(240, 45 + u.maxhp * pctMaxHp) : 45;
          u.hit(dm, this);
          this.applyKaynShadowBonus(u, dm);
          this.applyKaynRhaastVamp(dm, u);
          FX.yasuoHitSparks(u.pos, isRhaast, this.kaynForm === 'shadow' ? 0x38bdf8 : 0xef4444);
        }
      });
    }

    if (s.kind === 'hecarimR') {
      const hitSet = s.hitSet || (s.hitSet = new Set<Unit>());
      this.eng.units.forEach(u => {
        if (!u.alive || u.team === this.team || hitSet.has(u) || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(this.pos) <= 2.9 + u.r) {
          hitSet.add(u);
          u.hit(s.dmg, this, true);
        }
      });
    }

    if (s.kind === 'akaliR1' || s.kind === 'akaliR2') {
      const hitSet = s.hitSet || (s.hitSet = new Set<Unit>());
      this.eng.units.forEach(u => {
        if (!u.alive || u.team === this.team || hitSet.has(u) || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(this.pos) <= 1.85 + u.r) {
          hitSet.add(u);
          let dm = s.dmg;
          if (s.kind === 'akaliR2') {
            const missingRatio = Math.max(0, Math.min(1, 1 - u.hp / Math.max(1, u.maxhp)));
            dm = s.dmg * (1 + missingRatio * 1.5);
          }
          u.hit(dm, this, true);
          FX.yasuoHitSparks(u.pos, s.kind === 'akaliR2', this.rig.skinAccent);
          if (u instanceof Champion) {
            this.spawnAkaliRing(u.pos);
          }
        }
      });
    }

    if (blk || s.left <= 0.08) {
      this.dash = null;
      if (s.kind === 'yasuoE') {
        if (this.eqPending) {
          this.eqPending = false;
          SkillSystem.executeYasuoEQ(this);
        } else {
          FX.yasuoSlash(this.pos, this.mesh.rotation.y, 1, false, this.rig.skinAccent, this.rig.skinTrim);
        }
      } else if (s.kind === 'yoneQ3') {
        FX.yoneSlash(this.pos, this.mesh.rotation.y, false, false, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.units.forEach(u => {
          if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) < 2.6 + u.r) {
            u.knockUp(0.95, 2.0);
          }
        });
      } else if (s.kind === 'yoneE') {
        FX.ring(this.pos, 1.8, this.rig.skinAccent ?? 0xf43f5e, 0.3);
      } else if (s.kind === 'dianaE') {
        FX.dianaSlash(this.pos, this.mesh.rotation.y, 1, false, this.rig.skinAccent, this.rig.skinTrim);
      } else if (s.kind === 'pykeE') {
        FX.ring(this.pos, 1.7, this.rig.skinAccent ?? 0x2dd4bf, 0.28);
      } else if (s.kind === 'akaliE1') {
        FX.ring(this.pos, 1.4, this.rig.skinAccent ?? 0x10b981, 0.24);
      } else if (s.kind === 'akaliE2') {
        FX.akaliDashTrail(s.from, this.pos, this.rig.skinAccent ?? 0x10b981, this.rig.skinTrim ?? 0xfef08a);
        if (s.target && s.target.alive) {
          s.target.hit(s.dmg, this, true);
          FX.akaliExecFinisher(s.target.pos, this.mesh.rotation.y, false, this.rig.skinAccent, this.rig.skinTrim);
          if (s.target instanceof Champion) {
            this.spawnAkaliRing(s.target.pos);
          }
        } else {
          FX.ring(this.pos, 2.1, this.rig.skinAccent ?? 0x34d399, 0.32);
        }
      } else if (s.kind === 'akaliR1' || s.kind === 'akaliR2') {
        FX.akaliDashTrail(
          s.from,
          this.pos,
          this.rig.skinAccent ?? (s.kind === 'akaliR2' ? 0xf43f5e : 0x10b981),
          this.rig.skinTrim ?? (s.kind === 'akaliR2' ? 0xfef08a : 0xecfdf5),
        );
        FX.akaliExecFinisher(this.pos, this.mesh.rotation.y, s.kind === 'akaliR2', this.rig.skinAccent, this.rig.skinTrim);
      } else if (s.kind === 'sylasW') {
        const tgt = s.target;
        const lvW = Math.max(1, this.sl[1]);
        const missingRatio = Math.max(0, Math.min(1, 1 - this.hp / Math.max(1, this.maxhp)));
        const healAmt = (35 + 22 * lvW + this.ap * 0.45) * (1 + missingRatio * 0.95);
        this.hp = Math.min(this.maxhp, this.hp + healAmt);
        FX.sylasWHeal(s.from, this.pos, this.rig.skinAccent);
        if (tgt && tgt.alive) {
          tgt.hit(s.dmg, this, true);
          FX.yasuoHitSparks(tgt.pos, true, this.rig.skinAccent);
        }
        if (this === this.eng.player) {
          this.eng.float(this.pos, `+${Math.round(healAmt)}`, '#c084fc');
        }
      } else if (s.kind === 'sylasE1') {
        FX.sylasEDash(this.pos, this.rig.skinAccent);
      } else if (s.kind === 'sylasE2') {
        if (s.target && s.target.alive && CombatSystem.hasCollision(this.pos, this.r)) {
          this.pos.copy(s.target.pos);
        }
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        FX.sylasEDash(this.pos, this.rig.skinAccent);
        if (s.target && s.target.alive) {
          FX.yasuoHitSparks(s.target.pos, true, this.rig.skinAccent);
        }
      } else if (s.kind === 'voliR') {
        const slamRad = 5.2;
        FX.voliStormbringerSlam(this.pos, slamRad, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('voliR');
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team) return;
          if (u instanceof Tower && u.type === 'tower' && !u.isInhib && u.pos.distanceTo(this.pos) <= 6.2 + u.r) {
            u.disabledT = Math.max(u.disabledT, 3.2);
            FX.towerDisableZap(u.pos, 3.2);
            this.eng.audio.sfx('towerDisabled');
            this.eng.float(u.pos, '포탑 무력화!', '#7dd3fc');
          } else if (CombatSystem.ok(u) && u.pos.distanceTo(this.pos) <= slamRad + u.r) {
            u.hit(s.dmg, this);
            u.slowT = Math.max(u.slowT, 1.5);
          }
        });
      } else if (s.kind === 'zacE') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        this.rig.torso.scale.set(1.24, 0.78, 1.24);
        this.rig.torso.position.y = 1.05;
        const slamRad = 3.55;
        FX.zacELand(this.pos, slamRad, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('zacELand');
        let spawned = 0;
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
          if (u.pos.distanceTo(this.pos) <= slamRad + u.r) {
            u.hit(s.dmg, this, true);
            u.knockUp(0.9, 2.3);
            if (spawned < 2 && (u instanceof Champion || u instanceof Monster)) {
              spawned++;
              this.eng.spawnZacBlob(this, u.pos);
            }
          }
        });
      } else if (s.kind === 'hecarimE') {
        FX.hecEDashTrail(s.from, this.pos, this.rig.skinAccent);
        FX.hecEImpact(this.pos, s.dir, this.rig.skinAccent);
        this.eng.audio.sfx('hecEHit');
        if (s.target && s.target.alive) {
          s.target.hit(s.dmg, this);
          if (s.target.type !== 'tower' && s.target.type !== 'nexus') {
            s.target.pos.addScaledVector(s.dir, 2.6);
            CombatSystem.resolve(s.target.pos, s.target.r);
            s.target.knockUp(0.35, 0.9);
          }
        }
      } else if (s.kind === 'hecarimR') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        const fearRad = 4.6;
        const hitSet = s.hitSet || new Set<Unit>();
        FX.ball(this.pos, fearRad * 0.75, this.rig.skinAccent ?? 0x10b981, 0.42);
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
          if (u.pos.distanceTo(this.pos) <= fearRad + u.r) {
            if (!hitSet.has(u)) {
              u.hit(s.dmg, this, true);
            }
            u.fear(this.pos, 1.35);
          }
        });
      } else if (s.kind === 'dariusR') {
        const tgt = s.target;
        const hitPos = tgt && tgt.alive ? tgt.pos : this.pos;
        const stacks = tgt ? tgt.dariusBleedStacks : 0;
        const dm = s.dmg * (1 + stacks * 0.2);
        FX.dariusRDunk(hitPos, stacks, this.dariusMightT > 0, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('dariusR');
        if (this === this.eng.player) this.eng.cam.shake = Math.max(this.eng.cam.shake, 0.48);
        this.an = { k: 'dariusR', t: 0, d: 0.26 };
        if (tgt && tgt.alive) {
          const wasAlive = tgt.alive;
          tgt.hit(dm, this, false, 0, true);
          this.applyDariusBleed(tgt, 1);
          if (wasAlive && !tgt.alive && tgt instanceof Champion) {
            this.activateDariusMight();
            this.dariusRResetT = 12.0;
            this.cd[3] = 0;
            this.eng.float(this.pos, '녹서스의 단두대 재사용!', '#f87171');
          }
        }
      } else if (s.kind === 'panthW') {
        const tgt = s.target;
        const landPos = tgt && tgt.alive ? tgt.pos : this.pos;
        const arPen = this.panthArmorPen();
        FX.pantheonWLeap(s.from, landPos, !!s.panthEmp, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('panthW');
        if (this === this.eng.player) this.eng.cam.shake = Math.max(this.eng.cam.shake, 0.28);
        this.an = { k: 'panthWLand', t: 0, d: 0.28 };
        if (tgt && tgt.alive) {
          tgt.hit(s.dmg, this, false, arPen);
          if (tgt.alive) {
            tgt.stun(1.0);
          }
          this.atkT = tgt;
          this.atkCD = 0;
        }
        if (s.panthEmp) {
          this.panthEmpWT = 4.5;
          this.eng.float(this.pos, '강화 방호 삼연타!', '#facc15');
        }
      } else if (s.kind === 'lbW' || s.kind === 'lbRW') {
        const isMimic = s.kind === 'lbRW';
        const slamRad = 3.35;
        const sAcc = this.rig.skinAccent ?? (isMimic ? 0xf59e0b : 0xe879f9);
        FX.lbWDash(s.from, this.pos, sAcc, isMimic);
        this.eng.audio.sfx('lbW');
        this.eng.units.forEach(u => {
          if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) <= slamRad + u.r) {
            u.hit(s.dmg, this, true);
            SkillSystem.triggerLeblancSigil(u, this, this.eng);
          }
        });
      } else if (s.kind === 'lucianE') {
        FX.ring(this.pos, 1.55, this.rig.skinAccent ?? 0x38bdf8, 0.24);
        this.atkCD = 0;
      } else if (s.kind === 'leeQ2') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        FX.leeKickTrail(s.from, this.pos, this.rig.skinAccent ?? 0xf59e0b, this.rig.skinTrim ?? 0xef4444);
        this.eng.audio.sfx('leeQ2');
        const tgt = s.target;
        if (tgt && tgt.alive) {
          const missRatio = Math.max(0, Math.min(1, 1 - tgt.hp / Math.max(1, tgt.maxhp)));
          const dm = s.dmg * (1 + missRatio);
          tgt.hit(dm, this);
          FX.yasuoHitSparks(tgt.pos, true, this.rig.skinAccent ?? 0xf59e0b);
          FX.leeSonicHit(tgt.pos, this.rig.skinAccent ?? 0xf59e0b, this.rig.skinTrim ?? 0xef4444);
          this.atkT = tgt;
          this.atkCD = 0;
        }
      } else if (s.kind === 'leeW1') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        FX.leeSafeguardDash(s.from, this.pos, this.rig.skinAccent ?? 0xf59e0b, this.rig.skinTrim ?? 0xfef08a);
      } else if (s.kind === 'viegoW') {
        FX.ring(this.pos, 1.5, this.rig.skinAccent ?? 0x2dd4bf, 0.24);
      } else if (s.kind === 'viegoPossess') {
        FX.viegoPossess(this.pos, this.rig.skinAccent ?? 0x2dd4bf, this.rig.skinTrim ?? 0x99f6e4);
      } else if (s.kind === 'xinE') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        FX.xinChargeImpact(s.from, this.pos, this.rig.skinAccent ?? 0x2563eb, this.rig.skinTrim ?? 0xfacc15);
        this.eng.audio.sfx('xinE');
        this.an = { k: 'xinE', t: 0, d: 0.24 };
        this.xinET = 5.0;
        const rad = 3.4;
        this.eng.units.forEach(u => {
          if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) <= rad + u.r) {
            u.hit(s.dmg, this, true);
            if (u.alive) u.slowT = Math.max(u.slowT, 1.0);
          }
        });
        if (s.target && s.target.alive) {
          this.atkT = s.target;
          this.atkCD = 0;
        }
      } else if (s.kind === 'aatroxE') {
        CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        FX.ring(this.pos, 1.55, this.rig.skinAccent ?? 0xef4444, 0.24);
        this.atkCD = 0;
      } else if (s.kind === 'kaynQ') {
        if (this.kaynET <= 0) {
          CombatSystem.resolveJumpLanding(this.pos, s.dir, this.r);
        }
        const lvQ = Math.max(1, this.sl[0]);
        const isRhaast = this.kaynForm === 'rhaast';
        const rad = 3.95;
        this.an = { k: 'kaynQSpin', t: 0, d: 0.28 };
        FX.kaynQSlash(this.pos, this.mesh.rotation.y, true, this.kaynForm, this.rig.skinAccent, this.rig.skinTrim);
        this.eng.audio.sfx('kaynQSpin');
        const bonusAd = Math.max(0, this.ad - this.def.ad);
        const baseSpin = 55 + 22 * lvQ + bonusAd * 0.82;
        const pctMaxHp = isRhaast ? 0.045 + 0.032 * (bonusAd / 100) : 0;
        this.eng.units.forEach(u => {
          if (!u.alive || u.team === this.team || !CombatSystem.ok(u)) return;
          if (u.pos.distanceTo(this.pos) <= rad + u.r) {
            let dm = isRhaast
              ? this.ad * 0.65 + u.maxhp * pctMaxHp
              : baseSpin;
            if (u instanceof Monster) dm += isRhaast ? Math.min(260, 45 + u.maxhp * pctMaxHp) : 45;
            u.hit(dm, this);
            this.applyKaynShadowBonus(u, dm);
            this.applyKaynRhaastVamp(dm, u);
          }
        });
      } else {
        this.eng.units.forEach(u => {
          if (u.alive && u.team !== this.team && CombatSystem.ok(u) && u.pos.distanceTo(this.pos) < 3 + u.r) {
            u.hit(s.dmg, this);
          }
        });
        FX.ring(this.pos, 3, 0xffcc66);
        this.eng.audio.sfx('boom');
      }
    }
  }

  orders(dt: number) {
    if (this.def.id === 'lucian' && this.lucianRChannelT > 0) {
      if (this.moveT && CombatSystem.move(this, this.moveT, dt, true)) {
        this.moveT = null;
        this.amove = false;
      }
      return;
    }
    let t = this.atkT;
    if (t && !(t.alive && CombatSystem.ok(t) && t.seenBy(this.team))) {
      t = this.atkT = null;
    }
    if (!t && (this.amove || !this.moveT)) {
      t = CombatSystem.nearest(this, this.amove ? 9 : this.range + 1.2);
    }

    if (this.ai) {
      this.aiNavT = Math.max(0, this.aiNavT - dt);
      this.aiProgTimer += dt;
      if (this.aiProgTimer >= 0.45) {
        const moved = this.pos.distanceTo(this.aiProgAnchor);
        this.aiProgAnchor.copy(this.pos);
        this.aiProgTimer = 0;
        const wantingToMove = (t && this.pos.distanceTo(t.pos) - t.r > this.range) || (!t && !!this.moveT);
        if (wantingToMove && moved < 0.72) {
          this.sd = -(this.sd || 1);
          const goal = t ? t.pos : this.moveT!;
          if (goal) {
            this.aiNavGoal = this.eng.navNext(this.pos, goal).clone();
            this.aiNavT = 1.05;
          }
        } else if (moved >= 1.35 && this.aiNavT <= 0) {
          this.aiNavGoal = null;
        }
      }
    }

    if (t) {
      const dist = this.pos.distanceTo(t.pos) - t.r;
      if (dist <= this.range) {
        this.aiNavGoal = null;
        this.aiNavT = 0;
        const toT = _v3.copy(t.pos).sub(this.pos).setY(0);
        this.face(toT, dt * 1.8);
        if (this.atkCD <= 0) {
          CombatSystem.attack(this, t, this.eng);
        } else if (this.ai && t instanceof Champion && !this.retreat) {
          // Natural LoL AI orb-walking / kiting while auto-attack cooldown recovers
          const dir = toT.lengthSq() > 0.001 ? toT.clone().normalize() : V(0, 0, 1);
          const strafe = V(-dir.z * this.aiStrafeDir, 0, dir.x * this.aiStrafeDir);
          const spacing = dist < this.range * (this.ranged ? 0.78 : 0.62) ? (this.ranged ? -0.95 : -0.5) : this.ranged ? -0.12 : 0.15;
          const kiteGoal = _v4
            .copy(this.pos)
            .addScaledVector(strafe, 1.55)
            .addScaledVector(dir, spacing);
          CombatSystem.move(this, kiteGoal, dt, true);
        }
      } else {
        const bypassWalls = this.def.id === 'kayn' && this.kaynET > 0;
        const chaseDest =
          bypassWalls
            ? t.pos
            : this.ai && this.aiNavT > 0 && this.aiNavGoal
              ? this.aiNavGoal
              : this.ai && CombatSystem.segBlockedByObs(this.pos, t.pos, 0.78)
                ? this.eng.navNext(this.pos, t.pos)
                : t.pos;
        CombatSystem.move(this, chaseDest, dt);
      }
    } else if (this.moveT) {
      const bypassWalls = this.def.id === 'kayn' && this.kaynET > 0;
      const walkDest =
        bypassWalls
          ? this.moveT
          : this.ai && this.aiNavT > 0 && this.aiNavGoal
            ? this.aiNavGoal
            : this.ai && CombatSystem.segBlockedByObs(this.pos, this.moveT, 0.78)
              ? this.eng.navNext(this.pos, this.moveT)
              : this.moveT;
      if (CombatSystem.move(this, walkDest, dt)) {
        if (walkDest === this.aiNavGoal) {
          this.aiNavGoal = null;
          this.aiNavT = 0;
        } else {
          this.moveT = null;
          this.amove = false;
        }
      }
    }
  }
}

export class Minion extends Unit {
  kind: number;
  lane: number;
  wi = 0;
  path: THREE.Vector3[];
  tgt: Unit | null = null;
  lat: number;
  rig: MinionRig;
  walkPhase = Math.random() * 6;

  constructor(eng: GameEngine, team: number, kind: number, off: number, lane: number) {
    super(
      eng,
      team,
      BASEP[team].clone().add(V(((off % 3) - 1) * 1.6, 0, (((off / 3) | 0) - 1) * 1.6)),
      kind === 3 ? 0.85 : kind === 2 ? 0.72 : 0.55,
      'minion',
      kind === 3 ? 2.6 : kind === 2 ? 2.15 : 1.9,
    );
    const k = 1 + eng.t / 2100;
    const S = MS[kind] || MS[0];
    this.kind = kind;
    this.hp = S.hp * k;
    this.maxhp = S.hp * k;
    this.ad = S.ad + (eng.t / 60) * 0.28;
    this.armor = S.ar;
    this.as = S.as;
    this.range = S.rg;
    this.ms = kind === 3 ? 3.55 : 3.3;
    this.ranged = kind === 1 || kind === 2;
    this.lat = (off % 2 ? 3.5 : -3.5) + rnd(-0.8, 0.8);
    this.lane = lane;
    this.path = (PATHS[team][lane] || []).map(w => w.clone().add(V(this.lat * 0.7, 0, this.lat * 0.7)));
    this.rig = buildMinionModel(this.mesh, team, kind);
    if (!eng.isGuest) {
      this.netId = `min_${++eng.minionSeq}`;
      eng.unitByNetId.set(this.netId, this);
    }
  }

  update(dt: number) {
    super.update(dt);
    if (!this.alive || this.airborneT > 0 || this.stunT > 0) return;
    this.atkCD -= dt;
    this.swing = Math.max(0, this.swing - dt);
    if (this.fearT > 0) {
      const fleeDir = _v3.copy(this.pos).sub(this.fearFrom).setY(0);
      if (fleeDir.lengthSq() < 0.001) fleeDir.set(0, 0, 1);
      fleeDir.normalize();
      CombatSystem.move(this, _v4.copy(this.pos).addScaledVector(fleeDir, 2.5), dt);
      return;
    }
    const prevX = this.pos.x;
    const prevZ = this.pos.z;

    let t = this.tgt;
    if (!(t && t.alive && CombatSystem.ok(t) && t.seenBy(this.team) && this.pos.distanceTo(t.pos) < 11)) {
      t = this.tgt = CombatSystem.nearest(this, 8.5, 2);
    }
    if (t) {
      if (this.pos.distanceTo(t.pos) - t.r <= this.range) CombatSystem.attack(this, t, this.eng);
      else CombatSystem.move(this, t.pos, dt);
    } else {
      const w = this.path[this.wi];
      if (w) {
        if (this.pos.distanceTo(w) < 3) this.wi++;
        else CombatSystem.move(this, w, dt);
      } else {
        CombatSystem.move(
          this,
          this.eng.nexus[1 - this.team].pos.clone().add(V(this.lat * 0.707, 0, this.lat * 0.707)),
          dt,
        );
      }
    }
    for (const m of this.eng.units) {
      if (m !== this && m.type === 'minion' && m.alive) {
        const d = this.pos.distanceTo(m.pos);
        if (d < 1 && d > 0.001) {
          this.pos.addScaledVector(
            this.pos.clone().sub(m.pos).setY(0).normalize(),
            (1 - d) * dt * 4,
          );
        }
      }
    }
    CombatSystem.resolve(this.pos, this.r);

    // Animate LoL minion rig
    const moved = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ);
    const r = this.rig;
    if (moved > 0.002) {
      this.walkPhase += dt * 10;
      if (r.kind !== 2) {
        r.body.position.y = Math.abs(Math.sin(this.walkPhase)) * (r.kind === 3 ? 0.08 : 0.06);
        r.body.rotation.z = Math.sin(this.walkPhase) * (r.kind === 3 ? 0.04 : 0.05);
      } else if (r.wheels) {
        r.wheels.forEach(w => (w.rotation.x += moved * 3.8));
      }
    } else if (r.kind !== 2) {
      r.body.position.y *= 0.85;
      r.body.rotation.z *= 0.85;
    }

    if (r.orb) {
      r.orb.rotation.y += dt * 2.5;
    }

    if (r.weaponPivot) {
      if (this.swing > 0) {
        const k = 1 - this.swing / 0.25;
        r.weaponPivot.rotation.x = r.kind === 0 || r.kind === 3 ? Math.sin(k * Math.PI) * 1.15 : -Math.sin(k * Math.PI) * 0.7;
      } else {
        r.weaponPivot.rotation.x *= 0.8;
      }
    }

    if (r.barrel) {
      if (this.swing > 0) {
        const k = 1 - this.swing / 0.25;
        r.barrel.position.z = 0.05 - Math.sin(k * Math.PI) * 0.22;
      } else {
        r.barrel.position.z = THREE.MathUtils.lerp(r.barrel.position.z, 0.05, 0.25);
      }
    }
  }
}

export class Monster extends Unit {
  key: string;
  def: MonsterDef;
  home: THREE.Vector3;
  gold: number;
  xp: number;
  tgt: Unit | null = null;
  deadT = 0;
  rig: MonsterRig;
  patrolPhase = Math.random() * 6;
  scurryT = 0;

  constructor(eng: GameEngine, key: string, pos: THREE.Vector3) {
    const d = MON[key];
    super(eng, 2, pos, d.r, 'monster', 3.5);
    this.key = key;
    this.def = d;
    this.home = pos.clone();
    this.hp = d.hp;
    this.maxhp = d.hp;
    this.ad = d.ad;
    this.armor = 8;
    this.as = 0.72;
    this.range = 1.7;
    this.ms = key === 'crab' ? 3.3 : 3.9;
    this.gold = d.g;
    this.xp = d.x;
    this.el.style.width = `${30 + d.r * 18}px`;
    const fill = this.el.firstChild as HTMLElement;
    fill.style.background = '#e8a33a';
    this.el.insertAdjacentHTML(
      'beforeend',
      `<span style="position:absolute;bottom:8px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:10px;color:#fd8">${d.n}</span>`,
    );
    this.rig = buildMonsterModel(this.mesh, d.k || key, d);
    this.netId = `mon_${eng.monsterSeq++}`;
    eng.unitByNetId.set(this.netId, this);

    // Delayed initial spawn (54s for jungle camps, 2:55 = 175s for Scuttle Crab)
    if (d.sp > 0) {
      this.alive = false;
      this.deadT = d.sp;
      this.mesh.visible = false;
      this.el.style.display = 'none';
    }
  }

  hit(raw: number, src: Unit | null, magic = false, armorPen = 0) {
    super.hit(raw, src, magic, armorPen);
    if (this.alive && src && src.team !== 2) {
      this.tgt = src;
      if (this.def.ad === 0) this.scurryT = 2.0;
    }
  }

  die(s: Unit | null) {
    this.deadT = this.def.rt;
    this.tgt = null;
    this.scurryT = 0;
    super.die(s);
  }

  update(dt: number) {
    super.update(dt);
    if (!this.alive) {
      this.deadT -= dt;
      if (this.deadT <= 0) {
        this.alive = true;
        this.hp = this.maxhp;
        this.pos.copy(this.home);
        if (this.key === 'dragon') {
          const el = DRAGON_ELEMENTS[(Math.random() * DRAGON_ELEMENTS.length) | 0];
          this.eng.dragonEl = el;
          updateDragonElementVisual(this.rig, el);
          const dDef = DRAGON_DEFS[el];
          const labelSpan = this.el.querySelector('span');
          if (labelSpan) {
            labelSpan.textContent = dDef.name;
            labelSpan.style.color = dDef.hex;
          }
          const fill = this.el.firstChild as HTMLElement | null;
          if (fill) fill.style.background = dDef.hex;
          this.eng.onDragonSpawn(el);
        } else {
          FX.ring(this.pos, this.r * 1.4, this.def.col, 0.55);
        }
        this.mesh.visible = this.seenBy(this.eng.playerTeam);
      }
      return;
    }

    if (this.key === 'dragon') {
      const t = this.eng.t;
      const flap = Math.sin(t * 4.2) * 0.34;
      if (this.rig.leftWing) this.rig.leftWing.rotation.z = flap;
      if (this.rig.rightWing) this.rig.rightWing.rotation.z = -flap;
      if (this.rig.jaw) this.rig.jaw.rotation.x = 0.08 + Math.sin(t * 2.6) * 0.06;
      if (this.rig.body) this.rig.body.position.y = Math.sin(t * 2.1) * 0.14;
    }

    if (this.rig.coreOrb) {
      this.rig.coreOrb.rotation.y += dt * 1.8;
      this.rig.coreOrb.rotation.x += dt * 0.9;
    }

    if (this.airborneT > 0 || this.stunT > 0) return;
    this.atkCD -= dt;
    if (this.fearT > 0) {
      const fleeDir = _v3.copy(this.pos).sub(this.fearFrom).setY(0);
      if (fleeDir.lengthSq() < 0.001) fleeDir.set(0, 0, 1);
      fleeDir.normalize();
      CombatSystem.move(this, _v4.copy(this.pos).addScaledVector(fleeDir, 2.5), dt);
      return;
    }
    const prevX = this.pos.x;
    const prevZ = this.pos.z;

    // Scuttle Crab peacefully patrols the river & scurries away when hit
    if (this.def.ad === 0) {
      this.scurryT = Math.max(0, this.scurryT - dt);
      if (this.scurryT > 0 && this.tgt && this.tgt.alive) {
        const away = _v3.copy(this.pos).sub(this.tgt.pos).setY(0);
        if (away.lengthSq() > 0.01) {
          away.normalize();
          const goal = _v4.copy(this.home).addScaledVector(away, 5.5);
          CombatSystem.move(this, goal, dt);
        }
      } else {
        this.patrolPhase += dt * 0.55;
        const offset = Math.sin(this.patrolPhase) * 4.2;
        const patrolTarget = _v3.set(this.home.x + offset * 0.707, 0, this.home.z + offset * 0.707);
        CombatSystem.move(this, patrolTarget, dt);
        this.hp = Math.min(this.maxhp, this.hp + this.maxhp * 0.03 * dt);
      }
    } else {
      let t = this.tgt;
      if (t && (!t.alive || this.pos.distanceTo(this.home) > 13.5)) t = this.tgt = null;
      if (t) {
        if (this.pos.distanceTo(t.pos) - t.r <= this.range) CombatSystem.attack(this, t, this.eng);
        else CombatSystem.move(this, t.pos, dt);
      } else if (this.pos.distanceTo(this.home) > 0.3) {
        CombatSystem.move(this, this.home, dt);
        this.hp = Math.min(this.maxhp, this.hp + this.maxhp * 0.2 * dt);
      } else {
        this.hp = Math.min(this.maxhp, this.hp + this.maxhp * 0.03 * dt);
      }
    }

    if (this.rig.limbs) {
      const moved = Math.hypot(this.pos.x - prevX, this.pos.z - prevZ);
      if (moved > 0.002) {
        const ph = this.eng.t * 14;
        this.rig.limbs.forEach((limb, idx) => {
          limb.rotation.y = Math.sin(ph + idx * 1.4) * 0.28;
        });
      }
    }
  }
}

export class Tower extends Unit {
  req: Tower | null;
  crystal: THREE.Object3D;
  ring?: THREE.Object3D;
  isInhib: boolean;
  respawnT = 0;
  disabledT = 0;
  lastChampTgt: Unit | null = null;
  heat = 0;
  heatResetT = 0;

  constructor(eng: GameEngine, team: number, f: number | THREE.Vector3, req: Tower | null, nex: boolean, isInhib = false) {
    super(
      eng,
      team,
      typeof f === 'number' ? LP(f) : f,
      nex ? 3 : isInhib ? 2.2 : 1.8,
      nex ? 'nexus' : 'tower',
      nex ? 7.4 : isInhib ? 5.8 : 8.2,
    );
    this.isInhib = isInhib;
    this.maxhp = nex ? 6200 : isInhib ? 4000 : 3800;
    this.hp = this.maxhp;
    this.armor = nex ? 95 : isInhib ? 35 : 75;
    this.ad = isInhib ? 0 : 165;
    this.as = isInhib ? 0 : 1.05;
    this.range = isInhib ? 0 : 12.2;
    this.ranged = !isInhib;
    this.req = req;
    eng.obs.push({ x: this.pos.x, z: this.pos.z, r: this.r });

    const rig = isInhib ? buildInhibitorModel(this.mesh, team) : buildTowerModel(this.mesh, team, nex);
    this.crystal = rig.crystal;
    this.ring = rig.ring;
    this.netId = nex ? `nexus_${team}` : `struct_${eng.structSeq++}`;
    eng.unitByNetId.set(this.netId, this);
  }

  die(s: Unit | null) {
    if (this.isInhib) {
      this.respawnT = 300;
      this.eng.audio.sfx('inhibDown');
      this.eng.float(this.pos, '억제기 파괴!', '#fbbf24');
    }
    super.die(s);
    if (this.type === 'nexus') {
      this.mesh.visible = true;
    }
  }

  update(dt: number) {
    if (!this.alive) {
      if (this.isInhib && this.respawnT > 0) {
        this.respawnT -= dt;
        if (this.respawnT <= 0) {
          this.alive = true;
          this.hp = this.maxhp;
          this.mesh.visible = true;
          FX.ring(this.pos, 3.5, TC[this.team], 0.8);
          this.eng.float(this.pos, '억제기 재생성!', '#7dd3fc');
        }
      }
      return;
    }
    if (this.disabledT > 0) {
      this.disabledT = Math.max(0, this.disabledT - dt);
      this.atkCD = Math.max(this.atkCD, 0.25);
      return;
    }
    this.crystal.rotation.y += dt * 1.15;
    if (this.ring) {
      if (this.type === 'nexus') {
        this.ring.rotation.y -= dt * 0.85;
        this.ring.rotation.x += dt * 0.45;
      } else {
        this.ring.rotation.z += dt * 1.4;
      }
    }
    if (this.type === 'nexus' || this.isInhib) {
      this.hp = Math.min(this.maxhp, this.hp + (this.isInhib ? 15 : 12) * dt);
      return;
    }
    this.atkCD -= dt;
    this.ad = 165 + this.eng.t * 0.24;
    if (this.heat > 0 && this.eng.t > this.heatResetT) {
      this.heat = 0;
      this.lastChampTgt = null;
    }
    let t: Unit | null = null;
    for (const u of this.eng.units) {
      if (
        u.type === 'champ' &&
        u.team !== this.team &&
        u.alive &&
        u.aggroT > this.eng.t - 2.5 &&
        u.aggroOn &&
        u.aggroOn.team === this.team &&
        u.pos.distanceTo(this.pos) - u.r <= this.range &&
        u.seenBy(this.team)
      ) {
        t = u;
      }
    }
    if (!t) t = CombatSystem.nearest(this, this.range, 9);
    if (t) CombatSystem.attack(this, t, this.eng);
  }
}

export class Proj {
  eng: GameEngine;
  src: Unit;
  tgt: Unit | null;
  dmg: number;
  sp: number;
  dir: THREE.Vector3;
  left: number;
  rad: number;
  team: number;
  pos: THREE.Vector3;
  mesh: THREE.Mesh;
  dead = false;
  isMf = false;
  mfCrit = false;
  mfLoveTap = false;
  isLucian = false;
  lucianCrit = false;
  isLeblanc = false;
  ls = 0;

  constructor(
    eng: GameEngine,
    src: Unit,
    tgt: Unit | null,
    dmg: number,
    sp: number,
    dir?: THREE.Vector3,
    rg?: number,
    rad?: number,
    opts?: {
      isMf?: boolean;
      mfCrit?: boolean;
      mfLoveTap?: boolean;
      isLucian?: boolean;
      lucianCrit?: boolean;
      isLeblanc?: boolean;
      startPos?: THREE.Vector3;
      ls?: number;
      color?: number;
    },
  ) {
    this.eng = eng;
    this.src = src;
    this.tgt = tgt;
    this.dmg = dmg;
    this.sp = sp;
    this.dir = dir ? dir.clone().normalize() : V(0, 0, 1);
    this.left = rg || 0;
    this.rad = rad || 0;
    this.team = src.team;
    this.isMf = !!opts?.isMf;
    this.mfCrit = !!opts?.mfCrit;
    this.mfLoveTap = !!opts?.mfLoveTap;
    this.isLucian = !!opts?.isLucian;
    this.lucianCrit = !!opts?.lucianCrit;
    this.isLeblanc = !!opts?.isLeblanc;
    this.ls = opts?.ls || 0;
    this.pos = opts?.startPos ? opts.startPos.clone() : src.pos.clone().setY(src.type === 'tower' ? 5.1 : 1.4);
    const isCannon = src instanceof Minion && src.kind === 2;
    const isTower = src.type === 'tower';
    this.mesh = mk(
      isTower
        ? new THREE.OctahedronGeometry(0.45, 0)
        : this.isMf || this.isLucian || this.isLeblanc
          ? new THREE.SphereGeometry(this.mfCrit || this.mfLoveTap || this.lucianCrit ? 0.28 : 0.22, 8, 6)
          : new THREE.SphereGeometry(isCannon ? 0.34 : tgt ? 0.26 : 0.48, 8, 6),
      this.isMf
        ? this.mfCrit
          ? 0xfde047
          : opts?.color ?? 0xf43f5e
        : this.isLucian
          ? this.lucianCrit
            ? 0xfef08a
            : opts?.color ?? 0x38bdf8
          : this.isLeblanc
            ? opts?.color ?? 0xe879f9
            : isCannon
              ? 0xf59e0b
              : TC[src.team],
      isTower ? 1.8 : this.isMf || this.isLucian || this.isLeblanc ? 1.7 : isCannon ? 0.85 : 1.15,
    );
    if (this.isMf || this.isLucian) this.mesh.scale.set(0.76, 0.76, 2.0);
    this.mesh.position.copy(this.pos);
    eng.scene.add(this.mesh);
    eng.proj.push(this);
  }

  update(dt: number) {
    const s = this.sp * dt;
    const prev = this.pos.clone();

    if (this.tgt) {
      if (!this.tgt.alive) return this.kill();
      const d = this.tgt.pos.clone().setY(1.2).sub(this.pos);
      const l = d.length();
      if (l <= s + 0.3) {
        this.tgt.hit(this.dmg, this.src, this.isLeblanc);
        if (this.ls > 0 && this.src.alive) {
          this.src.hp = Math.min(this.src.maxhp, this.src.hp + this.dmg * this.ls);
        }
        if (this.isMf && this.src instanceof Champion) {
          if (this.mfLoveTap) {
            FX.mfLoveTapImpact(this.tgt.pos, this.mfCrit, this.src.rig.skinAccent, this.src.rig.skinTrim);
          } else {
            FX.yasuoHitSparks(this.tgt.pos, this.mfCrit, this.src.rig.skinAccent ?? 0xf43f5e);
          }
        }
        if (this.isLucian && this.src instanceof Champion) {
          if (this.src.cd[2] > 0) {
            this.src.cd[2] = Math.max(0, this.src.cd[2] - (this.tgt.type === 'champ' ? 2.0 : 1.0));
          }
          FX.yasuoHitSparks(this.tgt.pos, this.lucianCrit, this.src.rig.skinAccent ?? 0x38bdf8);
        }
        if (this.isLeblanc && this.src instanceof Champion) {
          FX.yasuoHitSparks(this.tgt.pos, false, this.src.rig.skinAccent ?? 0xe879f9);
        }
        return this.kill();
      }
      this.pos.addScaledVector(d.normalize(), s);
    } else {
      this.pos.addScaledVector(this.dir, s);
      this.left -= s;
      for (const u of this.eng.units) {
        if (
          u.team !== this.team &&
          CombatSystem.ok(u) &&
          u.seenBy(this.team) &&
          Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad
        ) {
          u.hit(this.dmg, this.src);
          FX.ring(this.pos, 2, 0x99ccff);
          return this.kill();
        }
      }
      if (this.left <= 0) return this.kill();
    }

    // Check Wind Wall collision (blocks non-tower enemy projectiles!)
    if (this.src.type !== 'tower') {
      for (const w of this.eng.windWalls) {
        if (w.team !== this.team && w.intersects(prev, this.pos)) {
          FX.windDeflect(this.pos);
          this.eng.audio.sfx('deflect');
          return this.kill();
        }
      }
    }

    this.mesh.position.copy(this.pos);
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.mesh);
  }
}

export class MfQProj {
  eng: GameEngine;
  src: Champion;
  tgt: Unit;
  dmg: number;
  lv: number;
  sp = 30;
  pos: THREE.Vector3;
  inDir: THREE.Vector3;
  mesh: THREE.Mesh;
  dead = false;

  constructor(eng: GameEngine, src: Champion, tgt: Unit, dmg: number, lv: number) {
    this.eng = eng;
    this.src = src;
    this.tgt = tgt;
    this.dmg = dmg;
    this.lv = lv;
    this.pos = src.pos.clone().setY(1.38);
    this.inDir = tgt.pos.clone().sub(src.pos).setY(0);
    if (this.inDir.lengthSq() > 0.001) this.inDir.normalize();
    else this.inDir.set(Math.sin(src.mesh.rotation.y), 0, Math.cos(src.mesh.rotation.y));
    this.mesh = mk(new THREE.SphereGeometry(0.32, 10, 8), src.rig.skinAccent ?? 0xf43f5e, 1.8);
    this.mesh.scale.set(0.85, 0.85, 1.9);
    this.mesh.position.copy(this.pos);
    eng.scene.add(this.mesh);
    eng.mfQProjs.push(this);
  }

  update(dt: number) {
    if (!this.tgt.alive) {
      this.kill();
      return;
    }
    const s = this.sp * dt;
    const prev = this.pos.clone();
    const d = this.tgt.pos.clone().setY(1.25).sub(this.pos);
    const l = d.length();
    if (l <= s + 0.35) {
      const targetPos = this.tgt.pos.clone();
      const loveTap = this.src.mfLastTarget !== this.tgt;
      const loveBonus = loveTap ? (0.5 + 0.4 * ((this.src.lvl - 1) / 17)) * this.src.ad : 0;
      const critPrimary = this.src.cr > 0 && Math.random() < this.src.cr;
      const primaryDmg = (this.dmg + loveBonus) * (critPrimary ? 1.5 : 1);
      this.src.mfLastTarget = this.tgt;
      if (loveTap && this.src.cd[1] > 0) {
        this.src.cd[1] = Math.max(0, this.src.cd[1] - 2.0);
      }
      this.tgt.hit(primaryDmg, this.src);
      if (this.src.ls > 0 && this.src.alive) {
        this.src.hp = Math.min(this.src.maxhp, this.src.hp + primaryDmg * this.src.ls);
      }
      if (loveTap) FX.mfLoveTapImpact(targetPos, critPrimary, this.src.rig.skinAccent, this.src.rig.skinTrim);
      else FX.yasuoHitSparks(targetPos, critPrimary, this.src.rig.skinAccent ?? 0xf43f5e);

      const primaryKilled = !this.tgt.alive;
      // Bounce to closest enemy behind the primary target in a generous cone
      let bounce: Unit | null = null;
      let bestScore = 1e9;
      for (const u of this.eng.units) {
        if (!u.alive || u === this.tgt || u.team === this.src.team || !CombatSystem.ok(u) || !u.seenBy(this.src.team)) continue;
        const toU = u.pos.clone().sub(targetPos).setY(0);
        const distU = toU.length();
        if (distU > 7.6 + u.r || distU < 0.2) continue;
        const dot = toU.divideScalar(distU).dot(this.inDir);
        if (dot >= -0.08) {
          const score = distU - (u.type === 'champ' ? 2.5 : 0);
          if (score < bestScore) {
            bestScore = score;
            bounce = u;
          }
        }
      }
      if (bounce) {
        const critBounce = primaryKilled || (this.src.cr > 0 && Math.random() < this.src.cr);
        const bounceLoveTap = this.src.mfLastTarget !== bounce;
        const bounceLoveBonus = bounceLoveTap ? (0.5 + 0.4 * ((this.src.lvl - 1) / 17)) * this.src.ad : 0;
        const bounceDmg = (this.dmg * (critBounce ? 2.1 : 1.45)) + bounceLoveBonus;
        this.src.mfLastTarget = bounce;
        if (bounceLoveTap && this.src.cd[1] > 0) {
          this.src.cd[1] = Math.max(0, this.src.cd[1] - 2.0);
        }
        bounce.hit(bounceDmg, this.src);
        FX.mfDoubleUpBounce(targetPos, bounce.pos, critBounce, this.src.rig.skinAccent, this.src.rig.skinTrim);
        if (critBounce && bounce.seenBy(this.eng.playerTeam)) {
          this.eng.float(bounce.pos, `${Math.round(bounceDmg)}!`, '#fbbf24');
        }
        this.eng.audio.sfx('mfQBounce');
      }
      this.kill();
      return;
    }

    this.pos.addScaledVector(d.normalize(), s);
    for (const w of this.eng.windWalls) {
      if (w.team !== this.src.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        this.kill();
        return;
      }
    }
    this.mesh.position.copy(this.pos);
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.mesh);
  }
}

export class MfRainZone {
  eng: GameEngine;
  src: Champion;
  pos: THREE.Vector3;
  radius = 3.8;
  lv: number;
  left = 2.0;
  tickCD = 0.05;
  dead = false;

  constructor(eng: GameEngine, src: Champion, pos: THREE.Vector3, lv: number) {
    this.eng = eng;
    this.src = src;
    this.pos = pos.clone();
    this.lv = lv;
    FX.mfMakeItRainZone(this.pos, this.radius, 2.0, src.rig.skinAccent, src.rig.skinTrim);
    eng.mfRainZones.push(this);
  }

  update(dt: number) {
    this.left -= dt;
    this.tickCD -= dt;
    if (this.tickCD <= 0) {
      this.tickCD = 0.25;
      const tickDmg = (70 + 35 * this.lv + this.src.ap * 0.8) / 8;
      this.eng.units.forEach(u => {
        if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(this.pos) <= this.radius + u.r) {
          u.hit(tickDmg, this.src, true);
          u.slowT = Math.max(u.slowT, 0.45);
        }
      });
    }
    if (this.left <= 0) {
      this.dead = true;
    }
  }
}

export class LeblancCloneEntity extends Unit {
  owner: Champion;
  dir: THREE.Vector3;
  lifeT = 4.5;
  cloneRig: ChampRig;
  walkP = 0;

  constructor(eng: GameEngine, owner: Champion, pos: THREE.Vector3, dir: THREE.Vector3) {
    super(eng, owner.team, pos, 0.72, 'minion', 2.9);
    this.owner = owner;
    this.dir = dir.clone().normalize();
    this.maxhp = owner.maxhp;
    this.hp = Math.max(80, owner.hp);
    this.armor = owner.armor;
    this.ms = owner.ms * owner.msMul;
    this.cloneRig = buildChampionModel(this.mesh, owner.team, 'leblanc', getChampSkin('leblanc', owner.skinIdx));
    this.face(this.dir, 1);
  }

  update(dt: number) {
    super.update(dt);
    if (!this.alive) return;
    this.lifeT -= dt;
    if (this.lifeT <= 0) {
      FX.lbClonePoof(this.pos, this.owner.rig.skinAccent ?? 0xe879f9);
      this.alive = false;
      this.mesh.visible = false;
      this.el.style.display = 'none';
      return;
    }
    const np = this.pos.clone().addScaledVector(this.dir, this.ms * dt);
    CombatSystem.resolve(np, this.r);
    if (np.distanceTo(this.pos) < this.ms * dt * 0.35) {
      this.dir.set(-this.dir.z, 0, this.dir.x).normalize();
    } else {
      this.pos.copy(np);
    }
    this.face(this.dir, dt);
    this.walkP += dt * 9.5;
    const s = Math.sin(this.walkP);
    if (this.cloneRig.leftLeg) this.cloneRig.leftLeg.rotation.x = s * 0.45;
    if (this.cloneRig.rightLeg) this.cloneRig.rightLeg.rotation.x = -s * 0.45;
    if (this.cloneRig.lbStaffOrb) this.cloneRig.lbStaffOrb.rotation.y += dt * 3.5;
  }

  die(s: Unit | null) {
    FX.lbClonePoof(this.pos, this.owner.rig.skinAccent ?? 0xe879f9);
    super.die(s);
  }
}

export class LeblancOrbProj {
  eng: GameEngine;
  src: Champion;
  tgt: Unit;
  dmg: number;
  lv: number;
  mimic: boolean;
  sp = 27;
  pos: THREE.Vector3;
  fxObj: ReturnType<typeof buildLeblancOrbMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, tgt: Unit, dmg: number, lv: number, mimic: boolean) {
    this.eng = eng;
    this.src = src;
    this.tgt = tgt;
    this.dmg = dmg;
    this.lv = lv;
    this.mimic = mimic;
    this.pos = src.pos.clone().setY(0.18);
    this.fxObj = buildLeblancOrbMesh(
      src.rig.skinAccent ?? (mimic ? 0xf59e0b : 0xe879f9),
      src.rig.skinTrim ?? 0xfde047,
      mimic,
    );
    this.fxObj.group.position.copy(this.pos);
    eng.scene.add(this.fxObj.group);
    eng.lbOrbProjs.push(this);
  }

  update(dt: number) {
    if (!this.tgt.alive) {
      this.kill();
      return;
    }
    const s = this.sp * dt;
    const prev = this.pos.clone();
    const d = this.tgt.pos.clone().setY(0.18).sub(this.pos);
    const l = d.length();
    if (l <= s + 0.35) {
      const sAcc = this.src.rig.skinAccent ?? (this.mimic ? 0xf59e0b : 0xe879f9);
      if (this.tgt.lbSigilUntil > this.eng.t && this.tgt.lbSigilSrc === this.src) {
        SkillSystem.triggerLeblancSigil(this.tgt, this.src, this.eng);
      }
      this.tgt.hit(this.dmg, this.src, true);
      if (this.tgt.alive) {
        this.tgt.lbSigilUntil = this.eng.t + 3.5;
        this.tgt.lbSigilSrc = this.src;
        this.tgt.lbSigilIsMimic = this.mimic;
        FX.lbSigilMark(this.tgt.pos, sAcc, this.mimic);
      }
      this.kill();
      return;
    }
    this.pos.addScaledVector(d.normalize(), s);
    this.fxObj.group.position.copy(this.pos);
    this.fxObj.group.rotation.y = Math.atan2(d.x, d.z);
    this.fxObj.update(dt);
    for (const w of this.eng.windWalls) {
      if (w.team !== this.src.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        this.kill();
        return;
      }
    }
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.fxObj.group);
  }
}

export class LeblancChainProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  initDmg: number;
  snapDmg: number;
  mimic: boolean;
  sp = 22;
  left = 10.8;
  rad = 0.85;
  pos: THREE.Vector3;
  startPos: THREE.Vector3;
  fxObj: ReturnType<typeof buildLeblancTetherMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, initDmg: number, snapDmg: number, mimic: boolean) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().normalize();
    this.initDmg = initDmg;
    this.snapDmg = snapDmg;
    this.mimic = mimic;
    this.startPos = src.pos.clone().setY(1.15);
    this.pos = this.startPos.clone();
    this.fxObj = buildLeblancTetherMesh(
      src.rig.skinAccent ?? (mimic ? 0xf59e0b : 0xe879f9),
      src.rig.skinTrim ?? 0xfde047,
      mimic,
    );
    this.fxObj.updatePos(this.startPos, this.pos, 1);
    eng.scene.add(this.fxObj.group);
    eng.lbChainProjs.push(this);
  }

  update(dt: number) {
    const s = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, s);
    this.left -= s;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.src.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        this.kill();
        return;
      }
    }

    for (const u of this.eng.units) {
      if (
        !u.alive ||
        u.team === this.src.team ||
        u.type === 'tower' ||
        u.type === 'nexus' ||
        !CombatSystem.ok(u) ||
        !u.seenBy(this.src.team)
      ) {
        continue;
      }
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        u.hit(this.initDmg, this.src, true);
        SkillSystem.triggerLeblancSigil(u, this.src, this.eng);
        if (u.alive) {
          this.src.cleanupLeblancChain();
          const tether = buildLeblancTetherMesh(
            this.src.rig.skinAccent ?? (this.mimic ? 0xf59e0b : 0xe879f9),
            this.src.rig.skinTrim ?? 0xfde047,
            this.mimic,
          );
          tether.updatePos(this.src.pos, u.pos, 1);
          this.eng.scene.add(tether.group);
          this.src.lbChain = { target: u, t: 1.5, dmg: this.snapDmg, mimic: this.mimic, tether };
        }
        this.kill();
        return;
      }
    }

    this.fxObj.updatePos(this.startPos, this.pos, Math.max(0, this.left / 10.8));
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.fxObj.group);
  }
}

export class LucianWProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  sp = 24;
  left = 10.5;
  rad = 0.85;
  pos: THREE.Vector3;
  fxObj: ReturnType<typeof buildLucianWStarMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().normalize();
    this.dmg = dmg;
    this.pos = src.pos.clone().setY(0.1);
    this.fxObj = buildLucianWStarMesh(src.rig.skinAccent ?? 0x38bdf8, src.rig.skinTrim ?? 0xfde047);
    this.fxObj.group.position.copy(this.pos);
    eng.scene.add(this.fxObj.group);
    eng.lucianWProjs.push(this);
  }

  detonate() {
    const sAcc = this.src.rig.skinAccent ?? 0x38bdf8;
    FX.lucianWStarBurst(this.pos, sAcc);
    this.eng.audio.sfx('lucianW');
    const armLen = 3.6;
    const armHalfW = 1.1;
    this.eng.units.forEach(u => {
      if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u)) return;
      const dx = Math.abs(u.pos.x - this.pos.x);
      const dz = Math.abs(u.pos.z - this.pos.z);
      const hitCross =
        (dx <= armLen + u.r && dz <= armHalfW + u.r) || (dz <= armLen + u.r && dx <= armHalfW + u.r);
      if (hitCross) {
        u.lucianWMarkUntil = this.eng.t + 4.5;
        u.lucianWMarkTeam = this.src.team;
        u.hit(this.dmg, this.src, true);
      }
    });
    this.kill();
  }

  update(dt: number) {
    const s = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, s);
    this.left -= s;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.src.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        this.kill();
        return;
      }
    }

    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u) || !u.seenBy(this.src.team)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        this.detonate();
        return;
      }
    }

    this.fxObj.group.position.copy(this.pos);
    this.fxObj.update(dt);
    if (this.left <= 0) this.detonate();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.fxObj.group);
  }
}

export class LucianRProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  sp = 38;
  left = 13.5;
  rad = 0.72;
  pos: THREE.Vector3;
  fxObj: ReturnType<typeof buildLucianCullingBoltMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, startPos: THREE.Vector3, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().normalize();
    this.dmg = dmg;
    this.pos = startPos.clone().setY(0.15);
    this.fxObj = buildLucianCullingBoltMesh(src.rig.skinAccent ?? 0x38bdf8, src.rig.skinTrim ?? 0xe0f2fe);
    this.fxObj.group.position.copy(this.pos);
    this.fxObj.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.fxObj.group);
    eng.lucianRProjs.push(this);
  }

  update(dt: number) {
    const s = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, s);
    this.left -= s;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.src.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        this.kill();
        return;
      }
    }

    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u) || !u.seenBy(this.src.team)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        const mult = u.type === 'minion' ? 2.0 : 1.0;
        u.hit(this.dmg * mult, this.src);
        FX.yasuoHitSparks(u.pos, false, this.src.rig.skinAccent ?? 0x38bdf8);
        this.kill();
        return;
      }
    }

    this.fxObj.group.position.copy(this.pos);
    this.fxObj.update(dt);
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.fxObj.group);
  }
}

export class TornadoProj {
  eng: GameEngine;
  src: Champion;
  dmg: number;
  sp = 19;
  dir: THREE.Vector3;
  left = 14.5;
  rad = 1.65;
  team: number;
  pos: THREE.Vector3;
  hitIds = new Set<Unit>();
  vfx: ReturnType<typeof buildTornadoMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().normalize();
    this.dmg = dmg;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildTornadoMesh(src.rig.skinAccent);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.tornados.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.left -= step;

    // Enemy Wind Wall blocks tornado!
    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (this.hitIds.has(u) || u.team === this.team || !CombatSystem.ok(u)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        this.hitIds.add(u);
        const crit = this.src.cr > 0 && Math.random() < this.src.cr;
        const dmg = crit ? this.dmg * 1.75 : this.dmg;
        u.hit(dmg, this.src, false, this.src.rBuffT > 0 ? 0.5 : 0);
        u.knockUp(1.05, 2.2);
        FX.yasuoHitSparks(u.pos, crit, this.src.rig.skinAccent);
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class YoneGaleProj {
  eng: GameEngine;
  src: Champion;
  dmg: number;
  sp = 22;
  dir: THREE.Vector3;
  left = 13.0;
  rad = 1.75;
  team: number;
  pos: THREE.Vector3;
  hitIds = new Set<Unit>();
  vfx: ReturnType<typeof buildYoneGaleMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().normalize();
    this.dmg = dmg;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildYoneGaleMesh(src.rig.skinAccent, src.rig.skinTrim);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.yoneGales.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.left -= step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (this.hitIds.has(u) || u.team === this.team || !CombatSystem.ok(u)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        this.hitIds.add(u);
        const crit = this.src.cr > 0 && Math.random() < this.src.cr;
        const dmg = crit ? this.dmg * 1.75 : this.dmg;
        u.hit(dmg, this.src);
        u.knockUp(0.95, 2.1);
        FX.yasuoHitSparks(u.pos, crit, this.src.rig.skinAccent);
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class DianaCrescentProj {
  eng: GameEngine;
  src: Champion;
  dmg: number;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  perp: THREE.Vector3;
  range: number;
  duration = 0.62;
  elapsed = 0;
  rad = 1.55;
  team: number;
  pos: THREE.Vector3;
  hitIds = new Set<Unit>();
  vfx: ReturnType<typeof buildDianaCrescentMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, range: number, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.origin = src.pos.clone();
    this.dir = dir.clone().setY(0).normalize();
    this.perp = new THREE.Vector3(-this.dir.z, 0, this.dir.x);
    this.range = Math.max(6.5, Math.min(12.5, range));
    this.dmg = dmg;
    this.team = src.team;
    this.pos = this.origin.clone();
    this.vfx = buildDianaCrescentMesh(src.rig.skinAccent, src.rig.skinTrim);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.dianaCrescents.push(this);
  }

  update(dt: number) {
    const prev = this.pos.clone();
    this.elapsed += dt;
    const k = Math.min(1, this.elapsed / this.duration);
    const arcOffset = Math.sin(k * Math.PI) * 3.1;
    this.pos
      .copy(this.origin)
      .addScaledVector(this.dir, k * this.range)
      .addScaledVector(this.perp, arcOffset);

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (this.hitIds.has(u) || u.team === this.team || !CombatSystem.ok(u)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        this.hitIds.add(u);
        u.hit(this.dmg, this.src, true);
        u.moonlightUntil[this.team] = this.eng.t + 3.5;
        FX.dianaMoonlightMark(u.pos, this.src.rig.skinAccent);
      }
    }

    this.vfx.group.position.copy(this.pos);
    const tangent = this.pos.clone().sub(prev);
    if (tangent.lengthSq() > 0.0001) {
      this.vfx.group.rotation.y = Math.atan2(tangent.x, tangent.z);
    }
    this.vfx.update(dt);
    if (k >= 1) {
      FX.ring(this.pos, 2.2, this.src.rig.skinTrim ?? this.src.rig.skinAccent ?? 0xc4b5fd, 0.35);
      this.kill();
    }
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class PykeHarpoonProj {
  eng: GameEngine;
  src: Champion;
  dmg: number;
  sp = 27;
  dir: THREE.Vector3;
  left = 11.5;
  rad = 1.05;
  team: number;
  pos: THREE.Vector3;
  vfx: ReturnType<typeof buildPykeHarpoonMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildPykeHarpoonMesh(src.rig.skinAccent);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.pykeHarpoons.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.left -= step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (u.team === this.team || !CombatSystem.ok(u) || !u.seenBy(this.team)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        u.hit(this.dmg, this.src);
        FX.yasuoHitSparks(u.pos, false, this.src.rig.skinAccent);
        if (u.alive && u.type !== 'tower' && u.type !== 'nexus') {
          const fromPos = u.pos.clone();
          const toPyke = this.src.pos.clone().sub(u.pos).setY(0);
          const distToPyke = toPyke.length();
          if (distToPyke > 1.2) {
            toPyke.normalize();
            const pullDist = Math.min(5.2, Math.max(1.8, distToPyke - 1.1));
            u.pos.addScaledVector(toPyke, pullDist);
            CombatSystem.resolve(u.pos, u.r);
          }
          u.stun(0.35);
          FX.pykeHookPull(fromPos, u.pos, this.src.rig.skinAccent);
          this.eng.audio.sfx('pykeHook');
        }
        return this.kill();
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class PantheonSpearProj {
  eng: GameEngine;
  src: Champion;
  baseDmg: number;
  empBonus: number;
  empowered: boolean;
  sp = 32;
  dir: THREE.Vector3;
  left = 12.4;
  rad = 1.05;
  team: number;
  pos: THREE.Vector3;
  hitIds = new Set<Unit>();
  vfx: ReturnType<typeof buildPantheonSpearMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, baseDmg: number, empBonus: number, empowered: boolean) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.baseDmg = baseDmg;
    this.empBonus = empBonus;
    this.empowered = empowered;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildPantheonSpearMesh(src.rig.skinAccent ?? 0xf59e0b, src.rig.skinTrim ?? 0xfef08a, empowered);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.panthSpears.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.left -= step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    const arPen = this.src.panthArmorPen();
    for (const u of this.eng.units) {
      if (this.hitIds.has(u) || u.team === this.team || !CombatSystem.ok(u) || !u.seenBy(this.team)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        const isFirst = this.hitIds.size === 0;
        this.hitIds.add(u);
        const execCrit = u.hp <= u.maxhp * 0.25;
        let dm = (this.baseDmg + (this.empowered ? this.empBonus : 0)) * (isFirst ? 1 : 0.72);
        if (execCrit) dm *= 1.6;
        u.hit(dm, this.src, false, arPen);
        if (this.empowered && u.alive) {
          u.slowT = Math.max(u.slowT, 2.0);
        }
        FX.yasuoHitSparks(u.pos, execCrit || this.empowered, this.src.rig.skinAccent);
        if (execCrit) {
          FX.pantheonCritSpark(u.pos, this.src.rig.skinTrim ?? 0xfef08a, this.src.rig.skinAccent ?? 0xf97316);
          this.eng.audio.sfx('crit');
          this.eng.float(u.pos, '처형 치명타!', '#fef08a');
        }
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.left <= 0) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class WindWallEntity {
  eng: GameEngine;
  team: number;
  pos: THREE.Vector3;
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  halfWidth: number;
  life = 3.75;
  maxLife = 3.75;
  driftTime = 0.35;
  vfx: ReturnType<typeof buildWindWallMesh>;
  dead = false;

  constructor(eng: GameEngine, team: number, origin: THREE.Vector3, dir: THREE.Vector3, width: number, col?: number) {
    this.eng = eng;
    this.team = team;
    this.normal = dir.clone().setY(0).normalize();
    this.tangent = new THREE.Vector3(-this.normal.z, 0, this.normal.x);
    this.pos = origin.clone().addScaledVector(this.normal, 1.8);
    this.halfWidth = width * 0.5;
    this.vfx = buildWindWallMesh(width, 3.6, col);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.normal.x, this.normal.z);
    eng.scene.add(this.vfx.group);
    eng.windWalls.push(this);
  }

  intersects(a: THREE.Vector3, b: THREE.Vector3): boolean {
    const da = (a.x - this.pos.x) * this.normal.x + (a.z - this.pos.z) * this.normal.z;
    const db = (b.x - this.pos.x) * this.normal.x + (b.z - this.pos.z) * this.normal.z;
    if ((da > 0 && db > 0 && Math.min(da, db) > 0.65) || (da < 0 && db < 0 && Math.max(da, db) < -0.65)) {
      return false;
    }
    const midX = (a.x + b.x) * 0.5 - this.pos.x;
    const midZ = (a.z + b.z) * 0.5 - this.pos.z;
    const along = Math.abs(midX * this.tangent.x + midZ * this.tangent.z);
    return along <= this.halfWidth + 0.5;
  }

  update(dt: number) {
    if (this.driftTime > 0) {
      const step = Math.min(dt, this.driftTime);
      this.driftTime -= step;
      this.pos.addScaledVector(this.normal, step * 2.4);
      this.vfx.group.position.copy(this.pos);
    }
    this.life -= dt;
    this.vfx.update(dt, Math.max(0, this.life / this.maxLife));
    if (this.life <= 0) {
      this.dead = true;
      this.eng.scene.remove(this.vfx.group);
    }
  }
}

export class AkaliShroudEntity {
  eng: GameEngine;
  team: number;
  pos: THREE.Vector3;
  radius = 5.2;
  life = 5.0;
  maxLife = 5.0;
  vfx: ReturnType<typeof buildAkaliShroudMesh>;
  dead = false;

  constructor(eng: GameEngine, team: number, origin: THREE.Vector3, col?: number) {
    this.eng = eng;
    this.team = team;
    this.pos = origin.clone().setY(0);
    this.vfx = buildAkaliShroudMesh(this.radius, col);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.akaliShrouds.push(this);
  }

  update(dt: number) {
    this.life -= dt;
    this.vfx.update(dt, Math.max(0, this.life / this.maxLife));
    if (this.life <= 0) {
      this.dead = true;
      this.eng.scene.remove(this.vfx.group);
    }
  }
}

export class AkaliShurikenProj {
  eng: GameEngine;
  src: Champion;
  dmg: number;
  sp = 27;
  dir: THREE.Vector3;
  traveled = 0;
  maxDist = 10.5;
  rad = 0.95;
  team: number;
  pos: THREE.Vector3;
  vfx: ReturnType<typeof buildAkaliShurikenMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, origin: THREE.Vector3, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.team = src.team;
    this.pos = origin.clone();
    this.vfx = buildAkaliShurikenMesh(src.rig.skinAccent);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.akaliShurikens.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.traveled += step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (u.team === this.team || !CombatSystem.ok(u) || !u.seenBy(this.team)) continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) < u.r + this.rad) {
        u.hit(this.dmg, this.src, true);
        FX.yasuoHitSparks(u.pos, false, this.src.rig.skinAccent);
        this.src.akaliEMarkUnit = u;
        this.src.akaliEMarkShroud = null;
        this.src.akaliEMarkT = 3.0;
        this.src.cd[2] = 0.25;
        if (u instanceof Champion) {
          this.src.spawnAkaliRing(u.pos);
        }
        return this.kill();
      }
    }

    if (this.traveled >= 1.8) {
      for (const sh of this.eng.akaliShrouds) {
        if (!sh.dead && sh.team === this.team && Math.hypot(sh.pos.x - this.pos.x, sh.pos.z - this.pos.z) < 2.2) {
          this.src.akaliEMarkUnit = null;
          this.src.akaliEMarkShroud = sh;
          this.src.akaliEMarkT = 3.0;
          this.src.cd[2] = 0.25;
          FX.ring(sh.pos, 2.0, this.src.rig.skinAccent ?? 0x34d399, 0.3);
          return this.kill();
        }
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.traveled >= this.maxDist) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class MordeRealmArenaEntity {
  eng: GameEngine;
  owner: Champion;
  pos: THREE.Vector3;
  radius: number;
  life = 7.0;
  maxLife = 7.0;
  vfx: ReturnType<typeof buildMordeRealmArena>;
  dead = false;

  constructor(eng: GameEngine, owner: Champion, center: THREE.Vector3, radius = 10.5) {
    this.eng = eng;
    this.owner = owner;
    this.pos = center.clone().setY(0);
    this.radius = radius;
    this.vfx = buildMordeRealmArena(radius, owner.rig.skinAccent, owner.rig.skinTrim);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.mordeArenas.push(this);
  }

  expireNow() {
    if (this.dead) return;
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }

  update(dt: number) {
    this.life -= dt;
    this.vfx.update(dt, Math.max(0, this.life / this.maxLife));
    if (this.life <= 0 || !this.owner.alive || this.owner.mordeRealmT <= 0) {
      this.expireNow();
    }
  }
}

export class SylasE2Proj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  sp = 30;
  traveled = 0;
  maxDist = 10.2;
  rad = 1.05;
  team: number;
  pos: THREE.Vector3;
  vfx: ReturnType<typeof buildSylasChainMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildSylasChainMesh(src.rig.skinAccent, src.rig.skinTrim);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.sylasChains.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.traveled += step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.team || !CombatSystem.ok(u) || (u.type !== 'monster' && !u.seenBy(this.team))) continue;
      if (u.type === 'tower' || u.type === 'nexus') continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        u.hit(this.dmg, this.src, true);
        u.stun(0.75);
        u.knockUp(0.55, 1.25);
        FX.yasuoHitSparks(u.pos, true, this.src.rig.skinAccent);
        FX.ring(u.pos, 2.2, this.src.rig.skinAccent ?? 0xc084fc, 0.35);
        if (this.src.alive) {
          const pullDir = u.pos.clone().sub(this.src.pos).setY(0);
          const dist = Math.max(0.5, pullDir.length());
          pullDir.divideScalar(dist);
          const dashLeft = Math.max(0.5, dist - 0.8);
          this.src.moveT = null;
          this.src.atkT = u;
          this.src.dash = {
            dir: pullDir,
            sp: 34,
            left: dashLeft,
            totalDist: dashLeft,
            dmg: 0,
            kind: 'sylasE2',
            from: this.src.pos.clone(),
            target: u,
            targetPos: u.pos.clone(),
          };
          this.src.an = { k: 'sylasE2', t: 0, d: 0.36 };
          this.eng.audio.sfx('w');
        }
        return this.kill();
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.traveled >= this.maxDist) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class ZacBlobEntity {
  eng: GameEngine;
  owner: Champion;
  pos: THREE.Vector3;
  startPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  age = 0;
  life = 13.0;
  dead = false;
  mesh: THREE.Group;

  constructor(eng: GameEngine, owner: Champion, fromPos: THREE.Vector3, targetPos: THREE.Vector3) {
    this.eng = eng;
    this.owner = owner;
    this.startPos = fromPos.clone().setY(0);
    this.targetPos = targetPos.clone().setY(0);
    this.pos = this.startPos.clone();

    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({
      color: owner.rig.skinPrimary ?? 0x22c55e,
      emissive: owner.rig.skinAccent ?? 0x16a34a,
      emissiveIntensity: 0.9,
      roughness: 0.14,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), mat);
    orb.scale.set(1.25, 0.72, 1.25);
    orb.position.y = 0.24;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 18),
      new THREE.MeshBasicMaterial({
        color: owner.rig.skinAccent ?? 0x4ade80,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(orb, ring);
    g.position.copy(this.pos);
    this.mesh = g;
    eng.scene.add(g);
  }

  update(dt: number) {
    if (this.dead) return;
    this.age += dt;
    this.life -= dt;
    if (this.life <= 0 || !this.owner.alive) return this.kill();

    if (this.age < 0.36) {
      const p = this.age / 0.36;
      this.pos.lerpVectors(this.startPos, this.targetPos, p);
      this.mesh.position.set(this.pos.x, Math.sin(p * Math.PI) * 1.6, this.pos.z);
    } else {
      this.pos.copy(this.targetPos);
      this.mesh.position.set(this.pos.x, 0, this.pos.z);
      const pulse = 1 + Math.sin(this.age * 6) * 0.1;
      this.mesh.scale.set(pulse, 1 / pulse, pulse);
    }

    if (this.age >= 0.32 && this.owner.zacReviveT <= 0 && this.owner.pos.distanceTo(this.pos) <= 1.85) {
      const heal = this.owner.maxhp * 0.045;
      this.owner.hp = Math.min(this.owner.maxhp, this.owner.hp + heal);
      this.owner.cd[1] = Math.max(0, this.owner.cd[1] - 1.0);
      FX.zacBlobHeal(this.owner.pos, this.owner.rig.skinAccent);
      this.eng.audio.sfx('zacBlob');
      if (this.owner === this.eng.player) {
        this.eng.float(this.owner.pos, `+${Math.round(heal)}`, '#4ade80');
      }
      return this.kill();
    }

    if (this.age >= 0.45) {
      for (const u of this.eng.units) {
        if (u instanceof Champion && u.alive && u.team !== this.owner.team && u.pos.distanceTo(this.pos) <= 1.4) {
          FX.ring(this.pos, 1.35, 0xef4444, 0.25);
          return this.kill();
        }
      }
    }
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.mesh);
  }
}

export class ZacReviveBlob extends Unit {
  owner: Champion;
  center: THREE.Vector3;

  constructor(eng: GameEngine, owner: Champion, pos: THREE.Vector3, center: THREE.Vector3) {
    super(eng, owner.team, pos, 0.56, 'minion', 1.65);
    this.owner = owner;
    this.center = center.clone();
    this.maxhp = Math.max(90, owner.maxhp * 0.14);
    this.hp = this.maxhp;
    this.armor = Math.max(10, owner.armor * 0.35);
    this.ad = 0;
    this.ms = 0.85;

    const mat = new THREE.MeshPhysicalMaterial({
      color: owner.rig.skinPrimary ?? 0x22c55e,
      emissive: owner.rig.skinAccent ?? 0x16a34a,
      emissiveIntensity: 0.7,
      roughness: 0.15,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), mat);
    body.scale.set(1.15, 0.85, 1.15);
    body.position.y = 0.44;
    const eyeMat = new THREE.MeshBasicMaterial({ color: owner.rig.skinTrim ?? 0xfef08a });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
    eyeL.position.set(-0.15, 0.52, 0.45);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), eyeMat);
    eyeR.position.set(0.15, 0.52, 0.45);
    this.mesh.add(body, eyeL, eyeR);
  }

  consumeReform() {
    this.alive = false;
    this.eng.scene.remove(this.mesh);
    this.el.remove();
  }

  update(dt: number) {
    super.update(dt);
    if (!this.alive) return;
    if (this.owner.zacReviveT <= 0) {
      this.consumeReform();
      return;
    }
    const delta = _v1.copy(this.center).sub(this.pos).setY(0);
    const len = delta.length();
    if (len > 0.25) {
      delta.divideScalar(len);
      this.pos.addScaledVector(delta, this.ms * dt);
      this.face(delta, dt * 3);
    }
    const s = 1 + Math.sin(this.eng.t * 8) * 0.08;
    this.mesh.scale.set(s, 1 / s, s);
  }
}

export class WardEntity {
  eng: GameEngine;
  team: number;
  owner: Champion;
  pos: THREE.Vector3;
  life = 60;
  mesh: THREE.Group;
  dead = false;
  private orb: THREE.Mesh;

  constructor(eng: GameEngine, owner: Champion, pos: THREE.Vector3) {
    this.eng = eng;
    this.team = owner.team;
    this.owner = owner;
    this.pos = pos.clone().setY(0);
    this.mesh = new THREE.Group();
    this.mesh.position.copy(this.pos);

    const col = owner.rig.skinAccent ?? (this.team === 0 ? 0x38bdf8 : 0xf59e0b);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.18, 0.95, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 }),
    );
    stem.position.y = 0.48;
    this.orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    this.orb.position.y = 1.18;
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 20),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.06;
    this.mesh.add(stem, this.orb, halo);
    eng.scene.add(this.mesh);
    eng.wards.push(this);
  }

  update(dt: number) {
    this.life -= dt;
    this.orb.rotation.y += dt * 2.5;
    this.orb.position.y = 1.18 + Math.sin(this.eng.t * 4.5) * 0.08;
    if (this.life <= 0) {
      this.dead = true;
      this.eng.scene.remove(this.mesh);
    }
  }
}

export class LeesinQProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  lv: number;
  sp = 32;
  traveled = 0;
  maxDist = 13.5;
  rad = 0.95;
  team: number;
  pos: THREE.Vector3;
  vfx: ReturnType<typeof buildLeeSonicWaveMesh>;
  dead = false;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number, lv: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.lv = lv;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildLeeSonicWaveMesh(src.rig.skinAccent ?? 0xf59e0b, src.rig.skinTrim ?? 0xfef08a);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.leeQProjs.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.traveled += step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.team || !CombatSystem.ok(u) || (u.type !== 'monster' && !u.seenBy(this.team))) continue;
      if (u.type === 'tower' || u.type === 'nexus') continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        u.revealedByTeam[this.team] = Math.max(u.revealedByTeam[this.team], this.eng.t + 3.2);
        u.hit(this.dmg, this.src);
        FX.leeSonicHit(u.pos, this.src.rig.skinAccent ?? 0xf59e0b, this.src.rig.skinTrim ?? 0xef4444);
        this.eng.audio.sfx('leeQ1');
        if (this.src.alive) {
          this.src.leeQMarkUnit = u;
          this.src.leeQMarkT = 3.0;
          this.src.leeQMarkLv = this.lv;
          this.src.cd[0] = 0.22;
        }
        return this.kill();
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.traveled >= this.maxDist) this.kill();
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class ViegoWProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  from: THREE.Vector3;
  dmg: number;
  stunDur: number;
  sp = 27;
  traveled = 0;
  maxDist: number;
  rad = 0.95;
  team: number;
  pos: THREE.Vector3;
  vfx: ReturnType<typeof buildViegoWProjectileMesh>;
  dead = false;

  constructor(
    eng: GameEngine,
    src: Champion,
    dir: THREE.Vector3,
    dmg: number,
    stunDur: number,
    maxDist: number,
  ) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.from = src.pos.clone();
    this.dmg = dmg;
    this.stunDur = stunDur;
    this.maxDist = maxDist;
    this.team = src.team;
    this.pos = src.pos.clone();
    this.vfx = buildViegoWProjectileMesh(src.rig.skinAccent ?? 0x2dd4bf, src.rig.skinTrim ?? 0x99f6e4);
    this.vfx.group.position.copy(this.pos);
    this.vfx.group.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx.group);
    eng.viegoWProjs.push(this);
  }

  update(dt: number) {
    const step = this.sp * dt;
    const prev = this.pos.clone();
    this.pos.addScaledVector(this.dir, step);
    this.traveled += step;

    for (const w of this.eng.windWalls) {
      if (w.team !== this.team && w.intersects(prev, this.pos)) {
        FX.windDeflect(this.pos);
        this.eng.audio.sfx('deflect');
        return this.kill();
      }
    }

    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.team || !CombatSystem.ok(u) || (u.type !== 'monster' && !u.seenBy(this.team))) continue;
      if (u.type === 'tower' || u.type === 'nexus') continue;
      if (Math.hypot(u.pos.x - this.pos.x, u.pos.z - this.pos.z) <= u.r + this.rad) {
        u.hit(this.dmg, this.src, true);
        if (u.alive) {
          u.stun(this.stunDur);
          u.viegoMarkUntil[this.team] = Math.max(u.viegoMarkUntil[this.team], this.eng.t + 4.5);
        }
        FX.viegoWBlast(this.from, u.pos, true, this.src.rig.skinAccent ?? 0x2dd4bf, this.src.rig.skinTrim ?? 0x99f6e4);
        this.eng.audio.sfx('viegoW');
        return this.kill();
      }
    }

    this.vfx.group.position.copy(this.pos);
    this.vfx.update(dt);
    if (this.traveled >= this.maxDist) {
      FX.viegoWBlast(this.from, this.pos, false, this.src.rig.skinAccent ?? 0x2dd4bf, this.src.rig.skinTrim ?? 0x99f6e4);
      this.kill();
    }
  }

  kill() {
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class ViegoMistZone {
  eng: GameEngine;
  owner: Champion;
  team: number;
  pos: THREE.Vector3;
  radius = 5.4;
  life = 8.0;
  maxLife = 8.0;
  vfx: ReturnType<typeof buildViegoMistZoneMesh>;
  dead = false;

  constructor(eng: GameEngine, owner: Champion, pos: THREE.Vector3) {
    this.eng = eng;
    this.owner = owner;
    this.team = owner.team;
    this.pos = pos.clone().setY(0);
    this.vfx = buildViegoMistZoneMesh(this.radius, owner.rig.skinAccent ?? 0x2dd4bf, owner.rig.skinTrim ?? 0x134e4a);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.viegoMistZones.push(this);
  }

  update(dt: number) {
    this.life -= dt;
    this.vfx.update(dt, Math.max(0, this.life / this.maxLife));
    if (this.life <= 0) {
      this.dead = true;
      this.eng.scene.remove(this.vfx.group);
    }
  }
}

export class ViegoSoulEntity {
  eng: GameEngine;
  ownerTeam: number;
  victimName: string;
  victimMaxHp: number;
  pos: THREE.Vector3;
  life = 8.0;
  vfx: ReturnType<typeof buildViegoSoulMesh>;
  dead = false;

  constructor(eng: GameEngine, ownerTeam: number, victim: Champion, pos: THREE.Vector3, accent = 0x2dd4bf, trim = 0x99f6e4) {
    this.eng = eng;
    this.ownerTeam = ownerTeam;
    this.victimName = victim.def.n;
    this.victimMaxHp = victim.maxhp;
    this.pos = pos.clone().setY(0);
    this.vfx = buildViegoSoulMesh(accent, trim);
    this.vfx.group.position.copy(this.pos);
    eng.scene.add(this.vfx.group);
    eng.viegoSouls.push(this);
  }

  update(dt: number) {
    this.life -= dt;
    this.vfx.update(dt, this.eng.t);
    if (this.life <= 0) {
      this.consume();
    }
  }

  consume() {
    if (this.dead) return;
    this.dead = true;
    this.eng.scene.remove(this.vfx.group);
  }
}

export class BlitzQProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  origin: THREE.Vector3;
  pos: THREE.Vector3;
  dist = 0;
  maxDist = 13.5;
  speed = 33.5;
  retractSpeed = 38.0;
  retracting = false;
  grabbed: Unit | null = null;
  pullTargetPos = new THREE.Vector3();
  dead = false;
  vfx: ReturnType<typeof buildBlitzRocketFistMesh>;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.origin = src.pos.clone().setY(0).addScaledVector(this.dir, 0.9);
    this.pos = this.origin.clone();
    this.vfx = buildBlitzRocketFistMesh(
      src.rig.skinTrim ?? 0xd99b26,
      src.rig.skinAccent ?? 0x60a5fa,
      0xc4b5fd,
    );
    this.vfx.update(src.pos, this.pos, 0.016);
    eng.scene.add(this.vfx.group, this.vfx.tetherLine, this.vfx.arcLine);
    src.blitzQFlying = true;
    eng.blitzQProjs.push(this);
  }

  private finish() {
    if (this.dead) return;
    this.dead = true;
    this.src.blitzQFlying = false;
    this.eng.scene.remove(this.vfx.group, this.vfx.tetherLine, this.vfx.arcLine);
  }

  update(dt: number) {
    if (this.dead) return;
    if (!this.src.alive) {
      this.finish();
      return;
    }

    if (!this.retracting) {
      const prev = this.pos.clone();
      const step = this.speed * dt;
      this.pos.addScaledVector(this.dir, step);
      this.dist += step;

      // Check Wind Wall block
      const blocked = this.eng.windWalls.some(w => !w.dead && w.team !== this.src.team && w.intersects(prev, this.pos));
      if (blocked) {
        FX.sparks(this.pos, 0x7dd3fc, 12, 0.3);
        this.retracting = true;
        this.vfx.update(this.src.pos, this.pos, dt);
        return;
      }

      // Sweep along step segment so fast Rocket Fist never skips over targets
      const seg = this.pos.clone().sub(prev);
      const segLenSq = Math.max(0.0001, seg.lengthSq());
      let hitTarget: Unit | null = null;
      let bestProjT = 2;

      for (const u of this.eng.units) {
        if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u) || u.type === 'tower' || u.type === 'nexus') continue;
        const toU = u.pos.clone().sub(prev).setY(0);
        const tProj = Math.max(0, Math.min(1, (toU.x * seg.x + toU.z * seg.z) / segLenSq));
        const cx = prev.x + seg.x * tProj;
        const cz = prev.z + seg.z * tProj;
        const d = Math.hypot(u.pos.x - cx, u.pos.z - cz);
        if (d <= 0.92 + u.r && tProj < bestProjT) {
          bestProjT = tProj;
          hitTarget = u;
        }
      }

      if (hitTarget) {
        this.pos.copy(hitTarget.pos);
        this.grabbed = hitTarget;
        this.retracting = true;
        this.pullTargetPos.copy(this.src.pos).addScaledVector(this.dir, 1.65);
        CombatSystem.resolve(this.pullTargetPos, hitTarget.r);

        hitTarget.hit(this.dmg, this.src, true);
        if (hitTarget.alive) {
          hitTarget.stun(0.7);
          if (hitTarget instanceof Champion) {
            hitTarget.moveT = null;
            hitTarget.atkT = null;
            hitTarget.cancelRecall();
          }
          if (hitTarget instanceof Monster) {
            hitTarget.tgt = this.src;
          }
        }
        FX.blitzUltArc(hitTarget.pos, this.src.rig.skinAccent ?? 0x60a5fa, 0xc4b5fd);
        this.eng.audio.sfx('blitzQHit');
        if (!this.src.ai) this.eng.cam.shake = Math.max(this.eng.cam.shake, 0.25);
        this.src.atkT = hitTarget;
      } else if (this.dist >= this.maxDist) {
        this.retracting = true;
      }
    } else {
      const targetReturn = this.grabbed && this.grabbed.alive ? this.pullTargetPos : this.src.pos;
      if (this.grabbed && this.grabbed.alive) {
        const pullDest = this.src.pos.clone().addScaledVector(this.dir, 1.65);
        CombatSystem.resolve(pullDest, this.grabbed.r);
        this.pullTargetPos.copy(pullDest);
      }

      const toRet = targetReturn.clone().sub(this.pos).setY(0);
      const rem = toRet.length();
      const step = this.retractSpeed * dt;
      if (rem <= step + 0.35) {
        if (this.grabbed && this.grabbed.alive) {
          this.grabbed.pos.copy(this.pullTargetPos);
          CombatSystem.resolve(this.grabbed.pos, this.grabbed.r);
          this.src.atkT = this.grabbed;
          this.src.atkCD = 0;
        }
        this.finish();
        return;
      }
      toRet.divideScalar(rem);
      this.pos.addScaledVector(toRet, step);
      if (this.grabbed && this.grabbed.alive) {
        this.grabbed.pos.copy(this.pos);
        CombatSystem.resolve(this.grabbed.pos, this.grabbed.r);
      }
    }

    this.vfx.update(this.src.pos, this.pos, dt);
  }
}

export class AatroxChainZone {
  eng: GameEngine;
  src: Champion;
  target: Unit;
  anchor: THREE.Vector3;
  dmg: number;
  col: number;
  trim: number;
  radius = 3.8;
  dur = 1.5;
  t = 0;
  dead = false;
  vfx: ReturnType<typeof buildAatroxChainZoneMesh>;

  constructor(eng: GameEngine, src: Champion, target: Unit, dmg: number, col: number, trim: number) {
    this.eng = eng;
    this.src = src;
    this.target = target;
    this.anchor = target.pos.clone().setY(0);
    this.dmg = dmg;
    this.col = col;
    this.trim = trim;
    this.vfx = buildAatroxChainZoneMesh(this.radius, col, trim);
    this.vfx.update(this.anchor, target.pos, 0);
    eng.scene.add(this.vfx.group, this.vfx.tether);
    eng.aatroxChainZones.push(this);
  }

  private finish() {
    if (this.dead) return;
    this.dead = true;
    this.eng.scene.remove(this.vfx.group, this.vfx.tether);
  }

  update(dt: number) {
    if (this.dead) return;
    if (!this.target.alive || !this.src.alive) {
      this.finish();
      return;
    }
    const dist = this.target.pos.distanceTo(this.anchor);
    if (dist > this.radius + 0.15) {
      FX.sparks(this.target.pos, this.col, 8, 0.25);
      this.finish();
      return;
    }
    this.t += dt;
    this.vfx.update(this.anchor, this.target.pos, Math.min(1, this.t / this.dur));
    if (this.t >= this.dur) {
      FX.aatroxWYank(this.target.pos, this.anchor, this.col, this.trim);
      this.target.pos.copy(this.anchor);
      CombatSystem.resolve(this.target.pos, this.target.r);
      if (this.target.type !== 'tower' && this.target.type !== 'nexus') {
        this.target.stun(0.45);
        if (this.target instanceof Champion) this.target.moveT = null;
      }
      this.target.hit(this.dmg, this.src);
      this.src.applyAatroxVamp(this.dmg, this.target);
      this.eng.audio.sfx('aatroxWYank');
      if (this.src === this.eng.player || this.target.seenBy(this.eng.playerTeam)) {
        this.eng.float(this.anchor, '지옥사슬 속박!', '#fca5a5');
      }
      this.finish();
    }
  }
}

export class AatroxWProj {
  eng: GameEngine;
  src: Champion;
  dir: THREE.Vector3;
  dmg: number;
  pos: THREE.Vector3;
  dist = 0;
  maxDist = 11.5;
  speed = 25.0;
  dead = false;
  vfx: THREE.Group;

  constructor(eng: GameEngine, src: Champion, dir: THREE.Vector3, dmg: number) {
    this.eng = eng;
    this.src = src;
    this.dir = dir.clone().setY(0).normalize();
    this.dmg = dmg;
    this.pos = src.pos.clone().setY(0).addScaledVector(this.dir, 0.85);
    this.vfx = buildAatroxWMesh(src.rig.skinAccent ?? 0xef4444, src.rig.skinTrim ?? 0xf97316);
    this.vfx.position.set(this.pos.x, 1.05, this.pos.z);
    this.vfx.rotation.y = Math.atan2(this.dir.x, this.dir.z);
    eng.scene.add(this.vfx);
    eng.aatroxWProjs.push(this);
  }

  private finish() {
    if (this.dead) return;
    this.dead = true;
    this.eng.scene.remove(this.vfx);
  }

  update(dt: number) {
    if (this.dead) return;
    const prev = this.pos.clone();
    const step = this.speed * dt;
    this.pos.addScaledVector(this.dir, step);
    this.dist += step;

    const blocked = this.eng.windWalls.some(w => !w.dead && w.team !== this.src.team && w.intersects(prev, this.pos));
    if (blocked) {
      FX.sparks(this.pos, 0x7dd3fc, 10, 0.25);
      this.finish();
      return;
    }

    const seg = this.pos.clone().sub(prev);
    const segLenSq = Math.max(0.0001, seg.lengthSq());
    let hitTarget: Unit | null = null;
    let bestT = 2;
    for (const u of this.eng.units) {
      if (!u.alive || u.team === this.src.team || !CombatSystem.ok(u) || u.type === 'tower' || u.type === 'nexus') continue;
      const toU = u.pos.clone().sub(prev).setY(0);
      const tProj = Math.max(0, Math.min(1, (toU.x * seg.x + toU.z * seg.z) / segLenSq));
      const cx = prev.x + seg.x * tProj;
      const cz = prev.z + seg.z * tProj;
      const d = Math.hypot(u.pos.x - cx, u.pos.z - cz);
      if (d <= 0.72 + u.r && tProj < bestT) {
        bestT = tProj;
        hitTarget = u;
      }
    }

    if (hitTarget) {
      const sAcc = this.src.rig.skinAccent ?? 0xdc2626;
      const sTrim = this.src.rig.skinTrim ?? 0xf97316;
      hitTarget.hit(this.dmg, this.src);
      this.src.applyAatroxVamp(this.dmg, hitTarget);
      this.src.reduceAatroxPassive(2.0);
      if (hitTarget.alive) {
        hitTarget.slowT = Math.max(hitTarget.slowT, 1.5);
        if (hitTarget instanceof Monster) hitTarget.tgt = this.src;
        new AatroxChainZone(this.eng, this.src, hitTarget, this.dmg, sAcc, sTrim);
      }
      FX.sparks(hitTarget.pos, sTrim, 14, 0.32);
      this.finish();
      return;
    }

    this.vfx.position.set(this.pos.x, 1.05, this.pos.z);
    if (this.dist >= this.maxDist) {
      this.finish();
    }
  }
}

export class CombatSystem {
  static obs: { x: number; z: number; r: number }[] = [];

  static ok(u: Unit) {
    if (!u.alive) return false;
    if (u instanceof Champion && (u.panthRAirborne || u.yiQActiveT > 0 || u.viegoPossessDashT > 0 || u.kaynRActiveT > 0)) return false;
    if (u instanceof Tower && u.req && u.req.alive) return false;
    if (u.type === 'nexus' && u.eng.inhibs[u.team]?.length) {
      return u.eng.inhibs[u.team].some(inh => !inh.alive);
    }
    return true;
  }

  static resolve(p: THREE.Vector3, r: number) {
    for (const o of this.obs) {
      const dx = p.x - o.x;
      const dz = p.z - o.z;
      const d = Math.hypot(dx, dz);
      const m = o.r + r;
      if (d < m) {
        const s = d > 0.001 ? m / d : 0;
        p.x = o.x + (s ? dx * s : m);
        p.z = o.z + dz * s;
      }
    }
    p.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, p.x));
    p.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, p.z));
  }

  static hasCollision(p: THREE.Vector3, r: number): boolean {
    for (const o of this.obs) {
      const dx = p.x - o.x;
      const dz = p.z - o.z;
      const m = o.r + r - 0.02;
      if (dx * dx + dz * dz < m * m) return true;
    }
    return false;
  }

  static resolveJumpLanding(p: THREE.Vector3, dir: THREE.Vector3, r: number) {
    p.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, p.x));
    p.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, p.z));
    if (!this.hasCollision(p, r)) return;

    const fwd = dir.clone().setY(0);
    if (fwd.lengthSq() < 0.0001) fwd.set(0, 0, 1);
    else fwd.normalize();

    let fwdSpot: THREE.Vector3 | null = null;
    let fwdDist = 999;
    for (let d = 0.45; d <= 7.2; d += 0.45) {
      const cand = p.clone().addScaledVector(fwd, d);
      if (Math.abs(cand.x) <= MAP_BOUND && Math.abs(cand.z) <= MAP_BOUND && !this.hasCollision(cand, r)) {
        fwdSpot = cand;
        fwdDist = d;
        break;
      }
    }

    let bwdSpot: THREE.Vector3 | null = null;
    let bwdDist = 999;
    for (let d = 0.45; d <= 7.2; d += 0.45) {
      const cand = p.clone().addScaledVector(fwd, -d);
      if (Math.abs(cand.x) <= MAP_BOUND && Math.abs(cand.z) <= MAP_BOUND && !this.hasCollision(cand, r)) {
        bwdSpot = cand;
        bwdDist = d;
        break;
      }
    }

    if (fwdSpot && (!bwdSpot || fwdDist <= bwdDist + 1.8)) {
      p.copy(fwdSpot);
    } else if (bwdSpot) {
      p.copy(bwdSpot);
    }
    this.resolve(p, r);
  }

  static segBlockedByObs(a: THREE.Vector3, b: THREE.Vector3, pad = 0.8): boolean {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    if (lenSq < 0.04) return false;
    for (const o of this.obs) {
      const t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / lenSq));
      const cx = a.x + dx * t;
      const cz = a.z + dz * t;
      const rr = o.r + pad;
      if ((o.x - cx) * (o.x - cx) + (o.z - cz) * (o.z - cz) < rr * rr) return true;
    }
    return false;
  }

  static move(u: Unit, p: THREE.Vector3, dt: number, skipFace = false) {
    const d = _v1.copy(p).sub(u.pos).setY(0);
    const l = d.length();
    if (l < 0.14) return true;
    d.divideScalar(l);

    // Smooth steering separation for champions so 5v5 fights never clump on one spot
    if (u.type === 'champ') {
      let sepX = 0;
      let sepZ = 0;
      for (const o of u.eng.units) {
        if (o === u || !o.alive || o.type !== 'champ') continue;
        const dx = u.pos.x - o.pos.x;
        const dz = u.pos.z - o.pos.z;
        const dist = Math.hypot(dx, dz);
        const minD = u.r + o.r + 0.55;
        if (dist > 0.001 && dist < minD) {
          const push = ((minD - dist) / minD) * 0.55;
          sepX += (dx / dist) * push;
          sepZ += (dz / dist) * push;
        }
      }
      if (sepX !== 0 || sepZ !== 0) {
        d.x += sepX;
        d.z += sepZ;
        d.normalize();
      }
    }

    const canWallWalk = u instanceof Champion && u.def.id === 'kayn' && u.kaynET > 0;
    const st = Math.min(u.ms * (u.msMul || 1) * dt, l);
    const b = _v2.copy(u.pos);
    u.pos.addScaledVector(d, st);
    if (canWallWalk) {
      u.pos.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, u.pos.x));
      u.pos.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, u.pos.z));
      if (!skipFace) u.face(d, dt);
      return false;
    }
    this.resolve(u.pos, u.r);

    // Multi-angle obstacle steering fan around jungle cliffs so units never stall against curved pit walls
    const movedDirect = b.distanceTo(u.pos);
    if (movedDirect < st * 0.62) {
      const s = u.sd || (u.sd = 1);
      const angles = [0.44 * s, -0.44 * s, 0.96 * s, -0.96 * s, 1.48 * s, -1.48 * s, 2.0 * s, -2.0 * s];
      let bestX = u.pos.x;
      let bestZ = u.pos.z;
      let bestScore = movedDirect;
      let bestSign = s;

      for (const ang of angles) {
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const rx = d.x * ca - d.z * sa;
        const rz = d.x * sa + d.z * ca;
        const candX = b.x + rx * st;
        const candZ = b.z + rz * st;
        _v3.set(candX, 0, candZ);
        this.resolve(_v3, u.r);
        const prog = Math.hypot(_v3.x - b.x, _v3.z - b.z);
        // Reward forward component + cleared step distance
        const align = Math.max(-0.2, (rx * d.x + rz * d.z) * 0.25);
        const score = prog * (1 + align);
        if (prog >= st * 0.52 && score > bestScore) {
          bestScore = score;
          bestX = _v3.x;
          bestZ = _v3.z;
          bestSign = ang >= 0 ? 1 : -1;
          if (prog >= st * 0.85 && Math.abs(ang) < 1.1) break;
        }
      }
      u.pos.set(bestX, 0, bestZ);
      u.sd = bestSign;
    }
    if (!skipFace) {
      u.face(d, dt);
    }
    return false;
  }

  static nearest(a: Unit, rg: number, cb = -2, only?: Unit['type']): Unit | null {
    let b: Unit | null = null;
    let bs = 1e9;
    for (const u of a.eng.units) {
      if (
        u.team === a.team ||
        !this.ok(u) ||
        (only && u.type !== only) ||
        (u.team === 2 && a.type !== 'champ') ||
        !u.seenBy(a.team)
      ) {
        continue;
      }
      const d = a.pos.distanceTo(u.pos) - u.r;
      if (d > rg) continue;
      const s = d + (u.type === 'champ' ? cb : u.type === 'minion' ? 0 : 3);
      if (s < bs) {
        bs = s;
        b = u;
      }
    }
    return b;
  }

  static attack(a: Unit, t: Unit, eng: GameEngine) {
    if (a.atkCD > 0 && !eng.applyingNetEvent) return;
    a.atkCD = 1 / a.as;
    a.swing = 0.25;
    a.face(t.pos.clone().sub(a.pos), 0.35);
    if (eng.netRole === 'host' && !eng.applyingNetEvent && a.netId && t.netId) {
      eng.emitNetEvent({ kind: 'auto', srcId: a.netId, tgtId: t.netId });
    }

    if (a instanceof Champion) {
      if (a.def.id === 'yasuo') {
        const c = a.combo;
        a.combo = (a.combo + 1) % 3;
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.7 / a.as), combo: c };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.yasuoSlash(a.pos, a.mesh.rotation.y, c, crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
        t.hit(dm, a, false, a.rBuffT > 0 ? 0.5 : 0);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        eng.audio.sfx(crit ? 'crit' : 'katana');
        return;
      }
      if (a.def.id === 'yone') {
        const step = a.yoneAtkStep % 2;
        a.yoneAtkStep = (a.yoneAtkStep + 1) % 2;
        const isAzakana = step === 1;
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.7 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.yoneSlash(a.pos, a.mesh.rotation.y, isAzakana, crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
        if (isAzakana) {
          t.hit(dm * 0.5, a, false, 0);
          if (t.alive) t.hit(dm * 0.5, a, true, 0);
        } else {
          t.hit(dm, a, false, 0);
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        eng.audio.sfx(crit ? 'crit' : isAzakana ? 'yoneAzakana' : 'katana');
        return;
      }
      if (a.def.id === 'diana') {
        a.dianaPassiveHits = (a.dianaPassiveHits + 1) % 3;
        const isPassive = a.dianaPassiveHits === 0;
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.7 / a.as), combo: a.dianaPassiveHits };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.dianaSlash(a.pos, a.mesh.rotation.y, a.dianaPassiveHits, isPassive, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, isPassive || crit, a.rig.skinAccent);
        t.hit(dm, a);
        if (isPassive) {
          const cleaveDmg = 25 + 15 * a.lvl + a.ap * 0.55;
          eng.units.forEach(u => {
            if (u.alive && u.team !== a.team && CombatSystem.ok(u) && u.pos.distanceTo(a.pos) <= 2.95 + u.r) {
              u.hit(cleaveDmg, a, true);
            }
          });
          eng.audio.sfx('dianaP');
        } else {
          eng.audio.sfx(crit ? 'crit' : 'katana');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        return;
      }
      if (a.def.id === 'pyke') {
        a.pykeWT = 0;
        const step = a.pykeStep % 2;
        a.pykeStep = (a.pykeStep + 1) % 2;
        a.an = { k: 'slash', t: 0, d: Math.min(0.26, 0.65 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.pykeSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        eng.audio.sfx(crit ? 'crit' : 'katana');
        return;
      }
      if (a.def.id === 'akali') {
        a.akaliRevealT = 0.45;
        const isPassive = a.akaliPassiveT > 0;
        const step = a.akaliStep % 2;
        a.akaliStep = (a.akaliStep + 1) % 2;
        a.an = { k: 'slash', t: 0, d: Math.min(0.24, 0.6 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        if (isPassive) {
          a.akaliPassiveT = 0;
          a.mp = Math.min(a.maxmp, a.mp + 20);
          const bonusMagic = 35 + 15 * a.lvl + a.ap * 0.55 + a.ad * 0.35;
          FX.akaliPassiveSlash(a.pos, a.mesh.rotation.y, a.rig.skinAccent, a.rig.skinTrim);
          FX.yasuoHitSparks(t.pos, true, a.rig.skinAccent);
          t.hit(dm, a);
          if (t.alive) t.hit(bonusMagic, a, true);
          if (a === eng.player) eng.float(t.pos, '+20 기력', '#34d399');
          eng.audio.sfx('akaliPassive');
        } else {
          FX.yasuoSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
          FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
          t.hit(dm, a);
          eng.audio.sfx(crit ? 'crit' : 'katana');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        return;
      }
      if (a.def.id === 'mordekaiser') {
        const step = a.mordeStep % 2;
        a.mordeStep = (a.mordeStep + 1) % 2;
        a.an = { k: 'slash', t: 0, d: Math.min(0.36, 0.72 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        const bonusAp = 10 + a.ap * 0.4;
        FX.mordeMaceSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent);
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
        t.hit(dm, a);
        if (t.alive) t.hit(bonusAp, a, true);
        a.addMordeStack(t);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        eng.audio.sfx(crit ? 'crit' : 'mordeMace');
        return;
      }
      if (a.def.id === 'sylas') {
        const step = a.sylasStep % 2;
        a.sylasStep = (a.sylasStep + 1) % 2;
        const isPassive = a.sylasPassiveStacks > 0;
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.68 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        if (isPassive) {
          a.sylasPassiveStacks = Math.max(0, a.sylasPassiveStacks - 1);
          if (a.sylasPassiveStacks === 0) a.sylasPassiveT = 0;
          const burstDmg = 22 + 12 * a.lvl + a.ad * 1.15 + a.ap * 0.3;
          FX.sylasPassiveSpin(a.pos, a.rig.skinAccent, a.rig.skinTrim);
          FX.yasuoHitSparks(t.pos, true, a.rig.skinAccent);
          eng.units.forEach(u => {
            if (u.alive && u.team !== a.team && CombatSystem.ok(u) && u.pos.distanceTo(a.pos) <= 3.35 + u.r) {
              u.hit(u === t ? Math.max(dm, burstDmg) : burstDmg * 0.85, a, true);
            }
          });
          eng.audio.sfx('w');
        } else {
          FX.yasuoSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
          FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
          t.hit(dm, a);
          eng.audio.sfx(crit ? 'crit' : 'katana');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        return;
      }
      if (a.def.id === 'volibear') {
        const step = a.voliStep % 2;
        a.voliStep = (a.voliStep + 1) % 2;
        a.an = { k: 'slash', t: 0, d: Math.min(0.3, 0.72 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.yasuoSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit || a.voliQT > 0, a.rig.skinAccent);
        t.hit(dm, a);
        a.addVoliStack();
        if (a.voliQT > 0 && t.alive) {
          a.voliQT = 0;
          const lvQ = Math.max(1, a.sl[0]);
          const qDmg = 30 + 25 * lvQ + a.ad * 0.5;
          t.hit(qDmg, a);
          t.stun(1.0);
          FX.voliQStunImpact(t.pos, a.rig.skinAccent, a.rig.skinTrim);
          eng.audio.sfx('voliQHit');
        } else {
          eng.audio.sfx(crit ? 'crit' : 'katana');
        }
        if (a.voliStacks >= 5) {
          const chainDmg = 15 + 3 * a.lvl + a.ap * 0.38;
          const bounces: Unit[] = [];
          for (const u of eng.units) {
            if (bounces.length >= 4) break;
            if (u.alive && u.team !== a.team && u !== t && CombatSystem.ok(u) && u.pos.distanceTo(t.pos) <= 5.5 + u.r) {
              bounces.push(u);
            }
          }
          if (t.alive) t.hit(chainDmg, a, true);
          bounces.forEach(b => b.hit(chainDmg, a, true));
          FX.voliChainLightning(t.pos, bounces.length ? bounces.map(b => b.pos) : [t.pos], a.rig.skinAccent);
          eng.audio.sfx('voliP');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'zac') {
        const step = a.zacStep % 2;
        a.zacStep = (a.zacStep + 1) % 2;
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        if (a.zacQ2T > 0 && a.zacQTarget && a.zacQTarget.alive && a.zacQTarget !== t && a.zacQTarget.pos.distanceTo(t.pos) <= 6.8) {
          a.an = { k: 'zacQSlam', t: 0, d: 0.34 };
          const lvQ = Math.max(1, a.sl[0]);
          const slamDmg = 55 + 25 * lvQ + a.ap * 0.48 + a.maxhp * 0.04;
          const mid = a.zacQTarget.pos.clone().lerp(t.pos, 0.5);
          const first = a.zacQTarget;
          a.zacQ2T = 0;
          a.zacQTarget = null;
          if (first.type !== 'tower' && first.type !== 'nexus') first.pos.lerp(mid, 0.52);
          if (t.type !== 'tower' && t.type !== 'nexus') t.pos.lerp(mid, 0.52);
          CombatSystem.resolve(first.pos, first.r);
          CombatSystem.resolve(t.pos, t.r);
          FX.zacQSlam(mid, first.pos, t.pos, a.rig.skinAccent);
          eng.audio.sfx('zacQSlam');
          first.hit(slamDmg, a, true);
          t.hit(dm + slamDmg, a, true);
          if (first.alive) first.stun(0.75);
          if (t.alive) t.stun(0.75);
          eng.spawnZacBlob(a, mid);
        } else {
          a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.68 / a.as), combo: step };
          FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
          t.hit(dm, a);
          if (a.zacQ2T > 0 && a.zacQTarget === t) {
            a.zacQ2T = 0;
            a.zacQTarget = null;
            const lvQ = Math.max(1, a.sl[0]);
            if (t.alive) t.hit(40 + 20 * lvQ + a.ap * 0.35, a, true);
            eng.spawnZacBlob(a, t.pos);
          }
          eng.audio.sfx(crit ? 'crit' : 'atk');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'hecarim') {
        const step = a.hecStep % 2;
        a.hecStep = (a.hecStep + 1) % 2;
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        if (a.hecET > 0) {
          const chargeRatio = Math.min(1, a.hecEElapsed / 3.0);
          const lvE = Math.max(1, a.sl[2]);
          const eDmg = (35 + 25 * lvE + a.ad * 0.6) * (1 + chargeRatio * 0.85);
          a.hecET = 0;
          a.hecEElapsed = 0;
          a.an = { k: 'hecE', t: 0, d: 0.28, combo: step };
          const lungeDir = t.pos.clone().sub(a.pos).setY(0);
          const distTo = Math.max(0.1, lungeDir.length());
          lungeDir.divideScalar(distTo);
          a.dash = {
            dir: lungeDir,
            sp: 28,
            left: Math.max(0.6, Math.min(3.5, distTo)),
            dmg: dm + eDmg,
            kind: 'hecarimE',
            from: a.pos.clone(),
            target: t,
          };
          if (a.ls) a.hp = Math.min(a.maxhp, a.hp + (dm + eDmg) * a.ls);
          CombatSystem.triggerJunglePetAttack(a, t, eng);
          return;
        }
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.7 / a.as), combo: step };
        FX.yasuoSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        eng.audio.sfx(crit ? 'crit' : 'atk');
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'darius') {
        const step = a.dariusStep++;
        const isW = a.dariusWT > 0;
        const crit = a.cr > 0 && Math.random() < a.cr;
        let dm = a.ad;
        if (isW) {
          const lvW = Math.max(1, a.sl[1]);
          dm += 0.45 * a.ad + 20 * lvW;
          a.dariusWT = 0;
        }
        if (crit) dm *= 1.75;
        const arPen = a.dariusArmorPen();
        a.an = isW
          ? { k: 'dariusW', t: 0, d: 0.34 }
          : { k: 'slash', t: 0, d: Math.min(0.32, 0.78 / a.as), combo: step };
        const wasAlive = t.alive;
        t.hit(dm, a, false, arPen);
        if (t.alive) {
          a.applyDariusBleed(t, 1);
          if (isW) t.slowT = Math.max(t.slowT, 1.0);
        }
        if (isW) {
          FX.dariusWHit(t.pos, a.rig.skinAccent);
          FX.yasuoHitSparks(t.pos, true, a.rig.skinAccent);
          eng.audio.sfx('dariusW');
          if (t.alive) eng.float(t.pos, '마비! 90% 둔화', '#fca5a5');
          if (wasAlive && !t.alive) {
            a.mp = Math.min(a.maxmp, a.mp + a.def.cost[1]);
            a.cd[1] *= 0.5;
            if (a === eng.player) eng.float(a.pos, '마비의 일격 마나 반환!', '#f87171');
          }
        } else {
          FX.yasuoSlash(a.pos, a.mesh.rotation.y, step, crit, a.rig.skinAccent, a.rig.skinTrim);
          FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent);
          eng.audio.sfx(crit ? 'crit' : 'atk');
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'pantheon') {
        const step = a.panthStep++;
        const arPen = a.panthArmorPen();
        if (a.panthEmpWT > 0) {
          a.panthEmpWT = 0;
          a.panthEmpWLeft = 2;
          a.panthEmpWTickT = 0.085;
          a.panthEmpWTgt = t;
          const dHit = a.ad * 0.56;
          a.an = { k: 'slash', t: 0, d: 0.24, combo: step };
          t.hit(dHit, a, false, arPen);
          a.addPanthStack(1);
          FX.pantheonEmpWTriple(a.pos, a.mesh.rotation.y, 0, a.rig.skinTrim ?? 0xfef08a, a.rig.skinAccent ?? 0xf59e0b);
          FX.yasuoHitSparks(t.pos, true, a.rig.skinTrim ?? 0xfef08a);
          eng.audio.sfx('panthQThrust');
          if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dHit * a.ls);
          CombatSystem.triggerJunglePetAttack(a, t, eng);
          return;
        }
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        a.an = { k: 'slash', t: 0, d: Math.min(0.28, 0.72 / a.as), combo: step };
        FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent ?? 0xf59e0b);
        t.hit(dm, a, false, arPen);
        a.addPanthStack(1);
        eng.audio.sfx(crit ? 'crit' : 'atk');
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'sett') {
        const isRight = a.settPunchStep === 1;
        a.settPunchStep = isRight ? 0 : 1;
        a.settPunchResetT = 2.0;
        const baseCd = 1 / Math.max(0.4, a.as);
        a.atkCD = isRight ? baseCd * 1.15 : baseCd * 0.34;
        const animDur = isRight ? Math.min(0.28, baseCd * 0.72) : Math.min(0.2, baseCd * 0.45);
        a.an = { k: isRight ? 'settPunchR' : 'settPunchL', t: 0, d: animDur };

        const crit = a.cr > 0 && Math.random() < a.cr;
        let dm = a.ad;
        if (isRight) {
          dm += 5 + 3.5 * a.lvl + a.settBonusAd() * 0.15;
        }
        let qBonus = 0;
        const qActive = a.settQLeft > 0;
        if (qActive) {
          a.settQLeft--;
          if (a.settQLeft <= 0) a.settQT = 0;
          const lvQ = Math.max(1, a.sl[0]);
          const pctHp = 0.015 + 0.005 * lvQ + a.settBonusAd() * 0.00025;
          const rawPct = t.maxhp * pctHp;
          qBonus = 10 + 10 * lvQ + (t.type === 'monster' ? Math.min(180, rawPct) : rawPct);
          dm += qBonus;
        }
        if (crit) dm *= 1.75;

        const yaw = a.mesh.rotation.y;
        FX.settPunchArc(a.pos, yaw, isRight, qActive || crit, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, isRight || qActive || crit, a.rig.skinTrim ?? 0xfacc15);
        t.hit(dm, a);
        eng.audio.sfx(crit ? 'crit' : isRight ? 'settPunchR' : 'settPunchL');
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'missfortune') {
        const step = a.mfShotStep % 2;
        a.mfShotStep = (a.mfShotStep + 1) % 2;
        a.an = { k: 'mfShot', t: 0, d: Math.min(0.24, 0.52 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const loveTap = a.mfLastTarget !== t;
        const loveBonus = loveTap ? (0.5 + 0.4 * ((a.lvl - 1) / 17)) * a.ad : 0;
        if (loveTap) {
          a.mfLastTarget = t;
          if (a.cd[1] > 0) a.cd[1] = Math.max(0, a.cd[1] - 2.0);
        }
        const dm = (crit ? a.ad * 1.75 : a.ad) + loveBonus;
        FX.mfMuzzleFlash(a.pos, a.mesh.rotation.y, step === 0, a.rig.skinAccent, a.rig.skinTrim);
        new Proj(eng, a, t, dm, 28, undefined, undefined, undefined, {
          isMf: true,
          mfCrit: crit,
          mfLoveTap: loveTap,
          ls: a.ls,
          color: a.rig.skinAccent ?? 0xf43f5e,
        });
        eng.audio.sfx(crit ? 'crit' : 'mfShot');
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'leblanc') {
        a.an = { k: 'lbCast', t: 0, d: Math.min(0.26, 0.55 / a.as) };
        const startPos = a.pos.clone().setY(1.42);
        if (a.rig.lbStaffOrb) a.rig.lbStaffOrb.getWorldPosition(startPos);
        new Proj(eng, a, t, a.ad, 25, undefined, undefined, undefined, {
          isLeblanc: true,
          ls: a.ls,
          startPos,
          color: a.rig.skinAccent ?? 0xe879f9,
        });
        eng.audio.sfx('atk');
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'lucian') {
        const doubleActive = a.lucianPassiveT > 0;
        if (doubleActive) a.lucianPassiveT = 0;
        const step = a.lucianShotStep % 2;
        a.lucianShotStep = (a.lucianShotStep + 1) % 2;
        a.an = {
          k: doubleActive ? 'lucianDouble' : 'lucianShot',
          t: 0,
          d: doubleActive ? Math.min(0.32, 0.68 / a.as) : Math.min(0.24, 0.5 / a.as),
          combo: step,
        };
        const crit1 = a.cr > 0 && Math.random() < a.cr;
        const dm1 = crit1 ? a.ad * 1.75 : a.ad;
        const mPos1 = a.pos.clone().setY(1.38);
        const muz1 = step === 0 ? a.rig.lucianRightMuzzle : a.rig.lucianLeftMuzzle;
        if (muz1) muz1.getWorldPosition(mPos1);
        const faceDir = new THREE.Vector3(Math.sin(a.mesh.rotation.y), 0, Math.cos(a.mesh.rotation.y));
        FX.lucianMuzzleFlash(mPos1, faceDir, a.rig.skinAccent ?? 0x38bdf8);
        new Proj(eng, a, t, dm1, 32, undefined, undefined, undefined, {
          isLucian: true,
          lucianCrit: crit1,
          ls: a.ls,
          startPos: mPos1,
          color: a.rig.skinAccent ?? 0x38bdf8,
        });
        eng.audio.sfx(doubleActive ? 'lucianDouble' : crit1 ? 'crit' : 'lucianShot');
        if (doubleActive) {
          const secondStep = 1 - step;
          eng.timers.push({
            t: 0.11,
            fn: () => {
              if (!a.alive) return;
              let secTgt: Unit | null = t.alive && CombatSystem.ok(t) ? t : null;
              if (!secTgt) secTgt = CombatSystem.nearest(a, a.range + 2.5);
              if (!secTgt) return;
              const crit2 = a.cr > 0 && Math.random() < a.cr;
              const ratio = 0.5 + 0.15 * ((a.lvl - 1) / 17);
              const dm2 = a.ad * ratio * (crit2 ? 1.75 : 1);
              const mPos2 = a.pos.clone().setY(1.38);
              const muz2 = secondStep === 0 ? a.rig.lucianRightMuzzle : a.rig.lucianLeftMuzzle;
              if (muz2) muz2.getWorldPosition(mPos2);
              const faceDir2 = new THREE.Vector3(Math.sin(a.mesh.rotation.y), 0, Math.cos(a.mesh.rotation.y));
              FX.lucianMuzzleFlash(mPos2, faceDir2, a.rig.skinAccent ?? 0x38bdf8);
              new Proj(eng, a, secTgt, dm2, 34, undefined, undefined, undefined, {
                isLucian: true,
                lucianCrit: crit2,
                ls: a.ls,
                startPos: mPos2,
                color: a.rig.skinAccent ?? 0x38bdf8,
              });
            },
          });
        }
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'masteryi') {
        if (a.yiWT > 0) SkillSystem.endYiMeditate(a);
        const step = a.yiStep % 3;
        a.yiStep = (a.yiStep + 1) % 3;
        a.an = { k: 'slash', t: 0, d: Math.min(0.22, 0.56 / a.as), combo: step };
        const wujuOn = a.yiET > 0;
        const lvE = Math.max(1, a.sl[2]);
        const wujuDmg = wujuOn ? 18 + 11 * lvE + a.ad * 0.34 : 0;
        const crit1 = a.cr > 0 && Math.random() < a.cr;
        const dm1 = crit1 ? a.ad * 1.75 : a.ad;

        FX.yiSlash(a.pos, a.mesh.rotation.y, step, crit1, wujuOn, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit1 || wujuOn, wujuOn ? (a.rig.skinTrim ?? 0xfacc15) : (a.rig.skinAccent ?? 0x34d399));
        t.hit(dm1, a);
        if (wujuDmg > 0 && t.alive) {
          t.hit(wujuDmg, a, false, 0, true);
        }
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm1 * a.ls);
        if (a.sl[0] > 0 && a.cd[0] > 0) {
          a.cd[0] = Math.max(0, a.cd[0] - 1.0);
        }

        a.yiDoubleResetT = 4.5;
        a.yiDoubleCount++;
        if (a.yiDoubleCount >= 4) {
          a.yiDoubleCount = 0;
          eng.audio.sfx('yiDouble');
          eng.timers.push({
            t: 0.09,
            fn: () => {
              if (!a.alive) return;
              let secTgt: Unit | null = t.alive && CombatSystem.ok(t) ? t : null;
              if (!secTgt) secTgt = CombatSystem.nearest(a, a.range + 1.8);
              if (!secTgt) return;
              const wujuNow = a.yiET > 0;
              const crit2 = a.cr > 0 && Math.random() < a.cr;
              const dm2 = a.ad * 0.55 * (crit2 ? 1.75 : 1);
              const wuju2 = wujuNow ? 18 + 11 * Math.max(1, a.sl[2]) + a.ad * 0.34 : 0;
              FX.yiDoubleStrike(a.pos, a.mesh.rotation.y, wujuNow, a.rig.skinAccent, a.rig.skinTrim);
              FX.yasuoHitSparks(secTgt.pos, true, wujuNow ? (a.rig.skinTrim ?? 0xfacc15) : (a.rig.skinAccent ?? 0x34d399));
              secTgt.hit(dm2, a);
              if (wuju2 > 0 && secTgt.alive) {
                secTgt.hit(wuju2, a, false, 0, true);
              }
              if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm2 * a.ls);
              if (a.sl[0] > 0 && a.cd[0] > 0) {
                a.cd[0] = Math.max(0, a.cd[0] - 1.0);
              }
              CombatSystem.triggerJunglePetAttack(a, secTgt, eng);
            },
          });
        } else {
          eng.audio.sfx(crit1 ? 'crit' : 'yiSlash');
        }
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'leesin') {
        const step = a.leePunchStep % 3;
        a.leePunchStep = (a.leePunchStep + 1) % 3;
        a.an = { k: 'leeAtk', t: 0, d: Math.min(0.24, 0.56 / a.as), combo: step };
        const flurryActive = a.leeFlurryLeft > 0 && a.leeFlurryT > 0;
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = crit ? a.ad * 1.75 : a.ad;
        FX.leePunch(
          a.pos,
          a.mesh.rotation.y,
          step,
          crit || flurryActive,
          a.rig.skinAccent ?? 0xf59e0b,
          a.rig.skinTrim ?? 0xef4444,
        );
        FX.yasuoHitSparks(t.pos, crit || flurryActive, a.rig.skinAccent ?? 0xf59e0b);
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        if (flurryActive) {
          const energyGain = a.leeFlurryLeft === 2 ? 20 : 10;
          a.mp = Math.min(a.maxmp, a.mp + energyGain);
          a.leeFlurryLeft--;
          if (a.leeFlurryLeft <= 0) a.leeFlurryT = 0;
        }
        eng.audio.sfx(crit ? 'crit' : 'leePunch');
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'viego') {
        if (a.viegoInMist) a.viegoRevealT = Math.max(a.viegoRevealT, 0.9);
        const hasMark = t.viegoMarkUntil[a.team] > eng.t;
        if (hasMark) t.viegoMarkUntil[a.team] = -99;
        const step = a.viegoStep % 2;
        a.viegoStep = (a.viegoStep + 1) % 2;
        a.an = { k: hasMark ? 'viegoDouble' : 'viegoAtk', t: 0, d: Math.min(0.32, 0.6 / a.as), combo: step };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const lvQ = Math.max(0, a.sl[0]);
        const pctRatio = lvQ > 0 ? 0.02 + 0.01 * lvQ : 0;
        const qOnHit = t.type !== 'tower' && t.type !== 'nexus' ? Math.min(120, Math.max(0, t.hp * pctRatio)) : 0;
        const dm = (crit ? a.ad * 1.75 : a.ad) + qOnHit;
        FX.viegoSlash(
          a.pos,
          a.mesh.rotation.y,
          hasMark,
          crit,
          a.rig.skinAccent ?? 0x2dd4bf,
          a.rig.skinTrim ?? 0x99f6e4,
        );
        FX.yasuoHitSparks(t.pos, crit || hasMark, a.rig.skinAccent ?? 0x2dd4bf);
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        if (hasMark) {
          eng.audio.sfx('viegoDouble');
          eng.timers.push({
            t: 0.1,
            fn: () => {
              if (!a.alive) return;
              const secTgt = t.alive && CombatSystem.ok(t) ? t : CombatSystem.nearest(a, a.range + 1.6);
              if (!secTgt) return;
              const crit2 = a.cr > 0 && Math.random() < a.cr;
              const onHit2 =
                secTgt.type !== 'tower' && secTgt.type !== 'nexus'
                  ? Math.min(100, Math.max(0, secTgt.hp * pctRatio))
                  : 0;
              const dm2 = a.ad * 0.48 * (crit2 ? 1.75 : 1) + onHit2;
              const heal = (secTgt instanceof Champion ? 1.35 : 0.85) * (dm2 * 0.55 + 14 + a.lvl * 2.5);
              secTgt.hit(dm2, a);
              a.hp = Math.min(a.maxhp, a.hp + heal);
              FX.yasuoHitSparks(secTgt.pos, true, a.rig.skinTrim ?? 0x99f6e4);
              if (a === eng.player) eng.float(a.pos, `+${Math.round(heal)}`, '#5eead4');
              CombatSystem.triggerJunglePetAttack(a, secTgt, eng);
            },
          });
        } else {
          eng.audio.sfx(crit ? 'crit' : 'viegoSlash');
        }
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'blitzcrank') {
        const isPowerFist = a.blitzET > 0;
        if (isPowerFist) a.blitzET = 0;
        const step = a.blitzPunchStep % 2;
        a.blitzPunchStep = (a.blitzPunchStep + 1) % 2;
        a.an = {
          k: isPowerFist ? 'blitzE' : 'blitzAtk',
          t: 0,
          d: isPowerFist ? 0.32 : Math.min(0.28, 0.65 / a.as),
          combo: step,
        };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = (isPowerFist ? a.ad * 2.0 : a.ad) * (crit ? 1.75 : 1);
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        if (isPowerFist) {
          if (t.alive && t.type !== 'tower' && t.type !== 'nexus') {
            t.knockUp(1.0, 2.3);
          }
          FX.blitzPowerFist(t.pos, 0xfacc15, a.rig.skinAccent ?? 0x7dd3fc);
          eng.audio.sfx('blitzE');
          if (a === eng.player || t.seenBy(eng.playerTeam)) eng.float(t.pos, '강철 주먹!', '#facc15');
        } else {
          FX.yasuoHitSparks(t.pos, crit, a.rig.skinAccent ?? 0x60a5fa);
          eng.audio.sfx(crit ? 'crit' : 'blitzPunch');
        }
        // Static Field (R) Passive: basic attacks mark enemy to be struck by lightning after 0.85s while R is off CD
        if (a.sl[3] > 0 && a.cd[3] <= 0 && t.type !== 'tower' && t.type !== 'nexus') {
          const arcDmg = 50 + 50 * a.sl[3] + a.ap * 0.35;
          const acc = a.rig.skinAccent ?? 0x60a5fa;
          eng.timers.push({
            t: 0.85,
            fn: () => {
              if (!t.alive || !a.alive) return;
              t.hit(arcDmg, a, true);
              if (t.seenBy(eng.playerTeam)) {
                FX.blitzUltArc(t.pos, acc, 0xc4b5fd);
                eng.audio.sfx('blitzUltPassive');
              }
            },
          });
        }
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'xinzhao') {
        const hasQ = a.xinQLeft > 0;
        let qBonus = 0;
        let isQ3 = false;
        if (hasQ) {
          a.xinQLeft--;
          if (a.xinQLeft <= 0) a.xinQT = 0;
          qBonus = 16 + 12 * Math.max(1, a.sl[0]) + a.ad * 0.4;
          a.cd[1] = Math.max(0, a.cd[1] - 1.0);
          a.cd[2] = Math.max(0, a.cd[2] - 1.0);
          a.cd[3] = Math.max(0, a.cd[3] - 1.0);
          isQ3 = a.xinQLeft === 0;
        }
        const pBonus = a.triggerXinDetermination(t);
        const step = a.xinStep % 2;
        a.xinStep = (a.xinStep + 1) % 2;
        a.an = {
          k: isQ3 ? 'xinQ3' : 'xinSlash',
          t: 0,
          d: isQ3 ? 0.34 : Math.min(0.28, 0.65 / a.as),
          combo: step,
        };
        const crit = a.cr > 0 && Math.random() < a.cr;
        const dm = (a.ad + qBonus + pBonus) * (crit ? 1.75 : 1);
        FX.xinSweep(
          a.pos,
          a.mesh.rotation.y,
          false,
          crit || isQ3 || pBonus > 0,
          a.rig.skinAccent ?? 0x3b82f6,
          a.rig.skinTrim ?? 0xfacc15,
        );
        t.hit(dm, a);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        if (isQ3 && t.alive && t.type !== 'tower' && t.type !== 'nexus') {
          t.knockUp(0.75, 2.05);
          eng.audio.sfx('xinKnockup');
          if (a === eng.player || t.seenBy(eng.playerTeam)) eng.float(t.pos, '삼조격!', '#fef08a');
        } else {
          eng.audio.sfx(crit ? 'crit' : step === 0 ? 'xinSlash1' : 'xinSlash2');
        }
        FX.yasuoHitSparks(t.pos, crit || isQ3 || pBonus > 0, a.rig.skinTrim ?? 0xfacc15);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'aatrox') {
        const passiveReady = a.aatroxPassiveCD <= 0;
        const crit = a.cr > 0 && Math.random() < a.cr;
        const step = a.aatroxStep % 2;
        a.aatroxStep = (a.aatroxStep + 1) % 2;
        a.an = {
          k: passiveReady ? 'aatroxPassive' : 'aatroxAtk',
          t: 0,
          d: passiveReady ? 0.34 : Math.min(0.32, 0.7 / a.as),
          combo: step,
        };
        const sAcc = a.rig.skinAccent ?? 0xdc2626;
        const sTrim = a.rig.skinTrim ?? 0xf97316;
        let dm = a.ad * (crit ? 1.75 : 1);
        if (passiveReady) {
          a.aatroxPassiveCD = 16 - (6 * (a.lvl - 1)) / 17;
          const pctRatio = 0.04 + (0.08 * (a.lvl - 1)) / 17;
          const bonusRaw =
            t.type === 'tower' || t.type === 'nexus'
              ? 0
              : t.type === 'monster'
                ? Math.min(180 + 14 * a.lvl, t.maxhp * pctRatio)
                : t.maxhp * pctRatio;
          dm += bonusRaw;
          t.hit(dm, a);
          if (t.type !== 'tower' && t.type !== 'nexus') {
            const healBase = bonusRaw * (t instanceof Champion ? 1.0 : 0.45) + 18 + a.lvl * 2;
            const heal = healBase * a.aatroxHealAmp();
            a.hp = Math.min(a.maxhp, a.hp + heal);
            if (a === eng.player) eng.float(a.pos, `+${Math.round(heal)}`, '#fca5a5');
          }
          a.applyAatroxVamp(dm, t);
          if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
          FX.aatroxPassiveStrike(a.pos, a.mesh.rotation.y, sAcc, sTrim);
          eng.audio.sfx('aatroxPassive');
        } else {
          t.hit(dm, a);
          a.reduceAatroxPassive(2.0);
          a.applyAatroxVamp(dm, t);
          if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
          FX.xinSweep(a.pos, a.mesh.rotation.y, false, crit, sAcc, sTrim);
          eng.audio.sfx(crit ? 'crit' : 'aatroxSlash');
        }
        FX.yasuoHitSparks(t.pos, crit || passiveReady, sTrim);
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      if (a.def.id === 'kayn') {
        const crit = a.cr > 0 && Math.random() < a.cr;
        const step = a.kaynStep % 2;
        a.kaynStep = (a.kaynStep + 1) % 2;
        a.an = { k: 'kaynAtk', t: 0, d: Math.min(0.3, 0.68 / a.as), combo: step };
        const dm = a.ad * (crit ? 1.75 : 1);
        t.hit(dm, a);
        a.applyKaynShadowBonus(t, dm);
        if (a.ls) a.hp = Math.min(a.maxhp, a.hp + dm * a.ls);
        FX.kaynQSlash(a.pos, a.mesh.rotation.y, false, a.kaynForm, a.rig.skinAccent, a.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, crit, a.kaynForm === 'shadow' ? 0x38bdf8 : 0xef4444);
        eng.audio.sfx(crit ? 'crit' : 'kaynSlash');
        CombatSystem.triggerJunglePetAttack(a, t, eng);
        return;
      }
      a.an = a.qT > 0 ? { k: 'q', t: 0, d: 0.45 } : { k: 'slash', t: 0, d: 0.25 };
    }

    if (a.ranged) {
      let dmg = a.ad;
      if (a instanceof Tower) {
        if (t.type === 'champ') {
          if (a.lastChampTgt === t) a.heat = Math.min(3, a.heat + 1);
          else {
            a.lastChampTgt = t;
            a.heat = 0;
          }
          a.heatResetT = eng.t + 3.2;
          dmg *= 1 + 0.4 * a.heat;
        } else {
          a.lastChampTgt = null;
          a.heat = 0;
        }
      }
      new Proj(eng, a, t, dmg, a.type === 'tower' ? 27 : 22);
    } else {
      const ch = a instanceof Champion ? a : null;
      let dm = a.ad;
      const crit = !!(ch && ch.cr > 0 && Math.random() < ch.cr);
      if (crit) dm *= 1.75;
      if (ch && ch.def.id === 'garen') {
        FX.garenSlash(ch.pos, ch.mesh.rotation.y, ch.qT > 0, crit, ch.rig.skinAccent, ch.rig.skinTrim);
        FX.yasuoHitSparks(t.pos, ch.qT > 0 || crit, ch.rig.skinAccent);
      }
      t.hit(dm, a);
      if (ch && ch.ls) ch.hp = Math.min(ch.maxhp, ch.hp + dm * ch.ls);
      if (ch && ch.qT > 0) {
        ch.qT = 0;
        t.hit(ch.qd, ch);
        if (t instanceof Champion) t.sil = 1.5;
        FX.ring(t.pos, 2.5, ch.rig.skinAccent ?? 0xffe08a, 0.4);
        eng.audio.sfx('boom');
        eng.float(t.pos, '침묵', '#ffe08a');
      }
      if (ch) CombatSystem.triggerJunglePetAttack(ch, t, eng);
    }
    eng.audio.sfx(a.type === 'tower' ? 'tower' : 'atk');
  }

  static triggerJunglePetAttack(a: Champion, t: Unit, eng: GameEngine) {
    if (!a.petId || a.petAttackCD > 0 || !t.alive) return;
    if (t.type !== 'monster' && t.type !== 'champ') return;
    a.petAttackCD = t.type === 'monster' ? 2.4 : 12.0;
    const def = JUNGLE_PETS[a.petId];
    if (a.petId === 'wolf') {
      const dm = t.type === 'monster' ? 35 + 6 * a.lvl : 28 + 5 * a.lvl;
      t.hit(dm, a, true);
      if (t instanceof Champion) t.slowT = Math.max(t.slowT, 1.5);
    } else if (a.petId === 'fox') {
      if (t.type === 'monster') t.hit(32 + 6 * a.lvl, a, true);
      else return;
    } else if (a.petId === 'frog') {
      if (t.type === 'monster') {
        t.hit(26 + 5 * a.lvl, a, true);
        a.hp = Math.min(a.maxhp, a.hp + 24 + 4 * a.lvl);
      } else return;
    }
    FX.junglePetStrike(a.petPos, t.pos, def.glow3d);
    if (a === eng.player) eng.audio.sfx('petProc');
  }

  static reward(d: Unit, s: Unit | null, eng: GameEngine) {
    if (eng.isGuest) return;
    if (d instanceof ZacReviveBlob || d instanceof LeblancCloneEntity) return;
    const et = d.team === 2 ? (s && s.team < 2 ? s.team : -1) : 1 - d.team;
    const ch = eng.units.filter((u): u is Champion => u instanceof Champion && u.team === et && u.alive);
    let g = 0;
    let x = 0;

    let bounty = 0;
    let isFirstBlood = false;

    if (d instanceof Minion) {
      g = d.kind === 3 ? 60 : d.kind === 2 ? 45 : d.kind === 1 ? 14 : 21;
      // LoL exact minion XP: Melee 60, Caster 30, Siege/Cannon 95, Super 97
      x = d.kind === 3 ? 97 : d.kind === 2 ? 95 : d.kind === 1 ? 30 : 60;
    } else if (d instanceof Champion) {
      let killer: Champion | null = s instanceof Champion && s.team === et ? s : null;
      if (!killer && et >= 0) {
        let bestT = -1;
        d.hitBy.forEach((hitT, ch) => {
          if (ch.team === et && eng.t - hitT <= 10.0 && hitT > bestT) {
            bestT = hitT;
            killer = ch;
          }
        });
      }

      // LoL Shutdown (제압 골드) based on victim killStreak BEFORE resetting!
      const bountyTable = [0, 0, 150, 300, 400, 500, 600];
      bounty = killer ? (d.killStreak >= 7 ? 700 : bountyTable[d.killStreak] || 0) : 0;
      if (!eng.firstBloodDone && killer) {
        isFirstBlood = true;
        eng.firstBloodDone = true;
      }
      g = 300 + bounty + (isFirstBlood ? 100 : 0);
      x = 90 + d.lvl * 35;
      d.deaths++;
      d.deadT = 6 + d.lvl * 2.2;
      d.killStreak = 0;
      d.multiKill = 0;
      eng.audio.sfx('boom');

      if (killer) {
        if (et >= 0) eng.score[et]++;
        const comebackXp = d.lvl > killer.lvl ? (d.lvl - killer.lvl) * 45 : 0;
        LevelSystem.add(killer, x + comebackXp, eng);
        const assists: ChampDef['id'][] = [];
        d.hitBy.forEach((hitT, assister) => {
          if (assister !== killer && assister.team === et && eng.t - hitT <= 10.0) {
            assists.push(assister.def.id);
            assister.assists++;
            assister.gold += 125;
            assister.earned += 125;
            LevelSystem.add(assister, 45 + d.lvl * 18, eng);
          }
        });

        killer.killStreak++;
        killer.multiKill = killer.multiKillT > 0 ? Math.min(5, killer.multiKill + 1) : 1;
        killer.multiKillT = 10.0;
        eng.audio.sfx(bounty > 0 ? 'shutdown' : killer.multiKill >= 2 ? 'multiKill' : 'kill');

        const entry: KillFeedEntry = {
          id: ++eng.killSeq,
          time: eng.t,
          killerTeam: et >= 0 ? et : 1 - d.team,
          killerId: killer.def.id,
          killerSkinIdx: killer.skinIdx,
          killerName: killer.def.n,
          victimId: d.def.id,
          victimSkinIdx: d.skinIdx,
          victimName: d.def.n,
          victimTeam: d.team,
          assists: assists.slice(0, 3),
          multiKill: killer.multiKill,
          bounty,
          isFirstBlood,
          isPlayerKill: killer === eng.player,
          isPlayerDeath: d === eng.player,
        };
        eng.killFeed.unshift(entry);
        if (eng.killFeed.length > 5) eng.killFeed.length = 5;
        eng.activeKillBanner = entry;
        eng.killBannerT = 4.2;

        killer.gold += g;
        killer.earned += g;
        killer.kills++;
        if (killer.petId) killer.petStacks = Math.min(40, killer.petStacks + 2);
        if (killer === eng.player) {
          const tag = bounty > 0 ? ' 제압!' : isFirstBlood ? ' 선취점!' : '';
          eng.float(d.pos, `+${g}g${tag}`, bounty > 0 ? '#fde047' : '#ffd23a');
          eng.audio.sfx('gold');
        }

        // Master Yi Highlander (R) Kill / Assist Reset: extend R +7s & refund 70% of remaining Q/W/E cooldowns!
        const resetYi = (ch: Champion) => {
          if (ch.def.id !== 'masteryi' || !ch.alive || ch.sl[3] <= 0) return;
          if (ch.yiRT > 0) ch.yiRT += 7.0;
          ch.cd[0] *= 0.3;
          ch.cd[1] *= 0.3;
          ch.cd[2] *= 0.3;
          FX.yiHighlanderBurst(ch.pos, true, ch.rig.skinAccent, ch.rig.skinTrim);
          eng.audio.sfx('yiRReset');
          if (ch === eng.player || ch.seenBy(eng.playerTeam)) {
            eng.float(ch.pos, '최후의 전사 초기화!', '#facc15');
          }
        };
        resetYi(killer);
        d.hitBy.forEach((hitT, assister) => {
          if (assister !== killer && assister.team === et && eng.t - hitT <= 10.0) {
            resetYi(assister);
          }
        });
        const extendAatroxR = (ch: Champion) => {
          if (ch.def.id !== 'aatrox' || !ch.alive || ch.aatroxRT <= 0) return;
          ch.aatroxRT = Math.min(10.0, ch.aatroxRT + 5.0);
          FX.aatroxRTransform(ch.pos, ch.rig.skinAccent ?? 0xef4444, ch.rig.skinTrim ?? 0xf97316);
          eng.audio.sfx('aatroxR');
          if (ch === eng.player || ch.seenBy(eng.playerTeam)) {
            eng.float(ch.pos, '세계의 종결자 연장!', '#fca5a5');
          }
        };
        extendAatroxR(killer);
        d.hitBy.forEach((hitT, assister) => {
          if (assister !== killer && assister.team === et && eng.t - hitT <= 10.0) {
            extendAatroxR(assister);
          }
        });
        // Viego Sovereign's Domination: drop Wraith Soul for opposing Viego if Viego dealt damage recently (or any nearby enemy Viego)
        const enemyViego = eng.units.find(
          (u): u is Champion =>
            u instanceof Champion &&
            u.team === et &&
            u.def.id === 'viego' &&
            (d.hitBy.has(u) || killer === u || u.pos.distanceTo(d.pos) <= 14),
        );
        if (enemyViego) {
          new ViegoSoulEntity(
            eng,
            enemyViego.team,
            d,
            d.pos,
            enemyViego.rig.skinAccent ?? 0x2dd4bf,
            enemyViego.rig.skinTrim ?? 0x99f6e4,
          );
        }
      }
    } else if (d instanceof Tower) {
      g = d.isInhib ? 150 : 180;
      x = d.isInhib ? 160 : 120;
      FX.ball(d.pos, 6, 0xffaa44, 0.8);
      if (!d.isInhib) eng.audio.sfx('boom');
      eng.onStructureDestroyed(d.isInhib ? 'inhib' : 'tower', d.team, s);
    } else if (d instanceof Monster) {
      g = d.gold;
      x = d.xp;
      const killerChamp = s instanceof Champion && s.team === et ? s : ch[0] ?? null;
      if (d.key === 'dragon' && et >= 0) {
        eng.onDragonSlain(eng.dragonEl, et);
      } else if (d.key === 'crab' && et >= 0) {
        eng.scuttleShrineVision.push({ x: d.home.x, z: d.home.z, team: et, until: eng.t + 90 });
        FX.ring(d.home, 4.5, 0x2dd4bf, 0.85);
      } else if (d.key === 'blue' && killerChamp) {
        killerChamp.blueBuffT = 90.0;
        if (!killerChamp.def.usesNoMana && !killerChamp.def.usesFlow && !killerChamp.def.usesShield && !killerChamp.def.usesGrit) {
          const restore = killerChamp.def.usesEnergy ? 70 : Math.max(85, killerChamp.maxmp * 0.38);
          killerChamp.mp = Math.min(killerChamp.maxmp, killerChamp.mp + restore);
        }
        killerChamp.recalc(false);
        FX.ring(killerChamp.pos, 2.8, 0x38bdf8, 0.55);
        if (killerChamp === eng.player || killerChamp.seenBy(eng.playerTeam)) {
          eng.float(killerChamp.pos, '블루 버프! 마나 회복', '#60a5fa');
        }
      }
    }

    if (!(d instanceof Champion) && s instanceof Champion && s.team === et) {
      s.gold += g;
      s.earned += g;
      if (d.type === 'minion' || d.type === 'monster') {
        s.cs++;
        if (s.petId) {
          const treatGain = d instanceof Monster ? (d.key === 'dragon' ? 5 : 3) : 1;
          s.petStacks = Math.min(40, s.petStacks + treatGain);
          if (d instanceof Monster) {
            if (s.petId === 'fox') s.petFoxMsT = 2.8;
            if (s.petId === 'frog') s.hp = Math.min(s.maxhp, s.hp + 45 + 6 * s.lvl);
            // LoL Jungle Pet bonus XP on large/epic monsters so Lv1 Blue/Red grants Lv2 (180 + 100 = 280 XP)
            if (d.key !== 'wolfS' && d.key !== 'raptorS' && d.key !== 'krugS') {
              LevelSystem.add(s, 100, eng);
            }
          }
        }
        if (s === eng.player || d.seenBy(eng.playerTeam)) {
          FX.csCoinDrop(d.pos, s.pos);
        }
      }
      if (s === eng.player) {
        eng.float(d.pos, `+${g}g`, '#ffd23a');
        eng.audio.sfx('gold');
      }
    } else if (d.type === 'tower' && ch.length) {
      ch.forEach(c => (c.gold += g / ch.length));
    }

    // Authentic LoL Proximity XP sharing (Minions: 100% solo / 124% pool split if >=2; Monsters: nearby 10.5u split)
    if (!(d instanceof Champion) && x > 0) {
      const xpRange = d instanceof Monster ? 10.5 : 16;
      const receivers = ch.filter(c => c.pos.distanceTo(d.pos) < xpRange || c === s);
      if (receivers.length === 1) {
        LevelSystem.add(receivers[0], x, eng);
      } else if (receivers.length > 1) {
        const sharedPool = d instanceof Minion ? x * 1.24 : x * 1.15;
        const eachXp = sharedPool / receivers.length;
        receivers.forEach(c => LevelSystem.add(c, eachXp, eng));
      }
    }
    if (d.type === 'nexus' && et >= 0) {
      eng.startNexusOutro(et, d as Tower);
    }
  }
}

export class SpellSystem {
  static cast(c: Champion, s: number, aim: THREE.Vector3) {
    if (!c.alive || (!c.eng.applyingNetEvent && c.scd[s] > 0) || c.dash || c.airborneT > 0 || c.stunT > 0) return false;
    const eng = c.eng;
    const id = c.spells[s];
    const lv = c.lvl;
    const dir = aim.clone().sub(c.pos).setY(0);
    const dist = dir.length();
    if (dist > 0.01) dir.divideScalar(dist);
    else dir.set(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));

    const foe = (maxRange = 7.2) => {
      let b: Champion | null = null;
      let bs = 1e9;
      for (const u of eng.units) {
        if (u instanceof Champion && u.team !== c.team && u.alive && u.seenBy(c.team)) {
          const dCaster = u.pos.distanceTo(c.pos);
          if (dCaster > maxRange) continue;
          const dAim = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (dAim < bs) {
            bs = dAim;
            b = u;
          }
        }
      }
      return b;
    };

    if (id === 0) {
      // 점멸 (Flash)
      const oldPos = c.pos.clone();
      const np = c.pos.clone().addScaledVector(dir, Math.min(dist, 6.5));
      CombatSystem.resolve(np, c.r);
      c.pos.copy(np);
      c.moveT = null;
      c.recall = 0;
      FX.flashBlink(oldPos, c.pos);
    } else if (id === 1) {
      // 점화 (Ignite: 70~410 true damage over 5s, cleanseable via igniteT)
      const t = foe(7.2);
      if (!t) return false;
      const totalDmg = 70 + 20 * (lv - 1);
      const tickDmg = totalDmg / 5;
      t.igniteT = 5.05;
      FX.igniteBurn(t.pos);
      for (let n = 1; n <= 5; n++) {
        eng.timers.push({
          t: n,
          fn: () => {
            if (t.alive && t.igniteT > 0) {
              t.hit(tickDmg, c, false, 0, true);
              FX.igniteBurn(t.pos);
            }
          },
        });
      }
      eng.float(t.pos, '점화!', '#fb923c');
    } else if (id === 2) {
      // 회복 (Heal: 80~318 HP + nearest wounded ally + 1s +30% MS)
      const healAmt = 80 + 14 * (lv - 1);
      c.hp = Math.min(c.maxhp, c.hp + healAmt);
      c.msT = Math.max(c.msT, 1.05);
      FX.healBurst(c.pos);
      let ally: Champion | null = null;
      let bestHp = 2;
      eng.units.forEach(u => {
        if (u instanceof Champion && u !== c && u.alive && u.team === c.team && u.pos.distanceTo(c.pos) <= 8.5) {
          const hr = u.hp / Math.max(1, u.maxhp);
          if (hr < bestHp) {
            bestHp = hr;
            ally = u;
          }
        }
      });
      if (ally) {
        const a = ally as Champion;
        a.hp = Math.min(a.maxhp, a.hp + healAmt);
        a.msT = Math.max(a.msT, 1.05);
        FX.healBurst(a.pos);
      }
      if (c === eng.player) eng.float(c.pos, `+${Math.round(healAmt)}`, '#4ade80');
    } else if (id === 3) {
      // 방어막 (Barrier: 120~460 shield for 2.5s)
      const shAmt = 120 + 20 * (lv - 1);
      c.shield += shAmt;
      c.shT = Math.max(c.shT, 2.5);
      FX.barrierDome(c.pos);
      if (c === eng.player) eng.float(c.pos, `방어막 +${Math.round(shAmt)}`, '#fbbf24');
    } else if (id === 4) {
      // 정화 (Cleanse: clear CC + ignite + exhaust + slow)
      c.sil = 0;
      c.exh = 0;
      c.stunT = 0;
      c.fearT = 0;
      c.airborneT = 0;
      c.igniteT = 0;
      c.slowT = 0;
      c.msT = Math.max(c.msT, 1.2);
      FX.cleanseBurst(c.pos);
      if (c === eng.player) eng.float(c.pos, '정화!', '#7dd3fc');
    } else if (id === 5) {
      // 탈진 (Exhaust: 3s -35% MS & -35% dmg dealt)
      const t = foe(7.2);
      if (!t) return false;
      t.exh = 3.0;
      t.slowT = Math.max(t.slowT, 3.0);
      eng.float(t.pos, '탈진!', '#fbbf24');
      FX.exhaustMark(t.pos);
    } else if (id === 6) {
      // 유체화 (Ghost: 10s +36% MS)
      c.gh = 10;
      FX.ghostTrail(c.pos);
      if (c === eng.player) eng.float(c.pos, '유체화!', '#7dd3fc');
    } else if (id === 7) {
      // 순간이동 (Teleport)
      let b: Unit | null = null;
      let bd = 1e9;
      eng.units.forEach(u => {
        if (u.team === c.team && u.alive && (u.type === 'tower' || u.type === 'nexus')) {
          const d = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (d < bd) {
            bd = d;
            b = u;
          }
        }
      });
      if (!b) return false;
      const tb = b as Unit;
      c.tpPos = tb.pos.clone().add(V(-tb.pos.x, 0, -tb.pos.z).normalize().multiplyScalar(4));
      c.tpT = 3.5;
      c.moveT = c.atkT = null;
      FX.teleportPillar(c.pos);
      FX.teleportPillar(c.tpPos);
    } else if (id === 8) {
      // 강타 (Smite: 600 / 900 / 1200 true damage + monster heal)
      let t: Unit | null = null;
      let bd = 6.2;
      eng.units.forEach(u => {
        if (u.team !== c.team && u.alive && (u.type === 'minion' || u.type === 'monster')) {
          const d = u.pos.distanceTo(c.pos);
          if (d < bd) {
            bd = d;
            t = u;
          }
        }
      });
      if (!t) return false;
      const tgt = t as Unit;
      const smiteDmg = c.petId
        ? c.petStacks >= 40
          ? 1200
          : c.petStacks >= 20
            ? 900
            : 600
        : lv >= 12
          ? 1200
          : lv >= 6
            ? 900
            : 600;
      tgt.hit(smiteDmg, c, false, 0, true);
      if (tgt.type === 'monster') {
        c.hp = Math.min(c.maxhp, c.hp + 65 + 10 * lv);
      }
      FX.smiteBolt(tgt.pos);
    } else if (id === 9) {
      // 총명 (Clarity: 50% resource restore for self + nearby allies)
      c.mp = Math.min(c.maxmp, c.mp + c.maxmp * 0.5);
      eng.units.forEach(u => {
        if (u instanceof Champion && u !== c && u.alive && u.team === c.team && u.pos.distanceTo(c.pos) <= 8.5) {
          u.mp = Math.min(u.maxmp, u.mp + u.maxmp * 0.35);
        }
      });
      FX.clarityWave(c.pos);
    } else {
      // 표식 (Snowball: 15 + 10*lv true dmg)
      new Proj(eng, c, null, 15 + 10 * lv, 24, dir, 15, 1);
    }

    c.scd[s] = SPELLS[id].cd;
    eng.audio.sfx('w');
    if (eng.netRole === 'host' && !eng.applyingNetEvent && c.netId) {
      eng.emitNetEvent({ kind: 'spell', srcId: c.netId, spellIdx: s, x: aim.x, z: aim.z });
    }
    return true;
  }

  static ai(c: Champion, P: Champion, pd: number, hr: number) {
    c.spells.forEach((id, s) => {
      if (c.scd[s] > 0) return;
      if (id === 1 && pd < 6.8 && P.hp < P.maxhp * 0.38) this.cast(c, s, P.pos);
      else if ((id === 2 || id === 3) && hr < 0.42 && pd < 9) this.cast(c, s, c.pos);
      else if (id === 4 && (c.stunT > 0 || c.sil > 0 || c.igniteT > 0)) this.cast(c, s, c.pos);
      else if (id === 5 && pd < 6.5 && hr < 0.65) this.cast(c, s, P.pos);
    });
  }
}

export class SkillSystem {
  static max(c: Champion, i: number) {
    return i === 3 ? (c.lvl >= 16 ? 3 : c.lvl >= 11 ? 2 : c.lvl >= 6 ? 1 : 0) : Math.min(5, Math.ceil(c.lvl / 2));
  }

  static can(c: Champion, i: number) {
    return c.sp > 0 && c.sl[i] < this.max(c, i);
  }

  static learn(c: Champion, i: number) {
    if (!this.can(c, i)) return false;
    c.sl[i]++;
    c.sp--;
    return true;
  }

  static executeYasuoEQ(c: Champion) {
    const eng = c.eng;
    const lv = Math.max(1, c.sl[0]);
    const dmg = 25 + 25 * lv + c.ad * 1.05;
    const isStorm = c.qStacks >= 2;
    const rad = 3.55;

    FX.yasuoEQSpin(c.pos, rad, isStorm, c.rig.skinAccent, c.rig.skinTrim);
    c.an = { k: 'q3', t: 0, d: 0.35 };
    eng.audio.sfx(isStorm ? 'q3' : 'qThrust');

    let hitAny = false;
    eng.units.forEach(u => {
      if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
        hitAny = true;
        const crit = c.cr > 0 && Math.random() < c.cr;
        const dm = crit ? dmg * 1.75 : dmg;
        u.hit(dm, c, false, c.rBuffT > 0 ? 0.5 : 0);
        if (c.ls) c.hp = Math.min(c.maxhp, c.hp + dm * c.ls);
        FX.yasuoHitSparks(u.pos, crit, c.rig.skinAccent);
        if (isStorm) u.knockUp(1.05, 2.2);
      }
    });

    if (isStorm) {
      c.qStacks = 0;
      c.qExpireT = 0;
    } else if (hitAny) {
      c.qStacks = Math.min(2, c.qStacks + 1);
      c.qExpireT = 6.5;
    }
  }

  static cast(c: Champion, i: number, aim: THREE.Vector3): boolean {
    const ok = this.castInner(c, i, aim);
    if (ok && c.eng.netRole === 'host' && !c.eng.applyingNetEvent && c.netId) {
      c.eng.emitNetEvent({ kind: 'skill', srcId: c.netId, skillIdx: i, x: aim.x, z: aim.z, variant: 'normal' });
    }
    return ok;
  }

  private static castInner(c: Champion, i: number, aim: THREE.Vector3): boolean {
    const canCancelLucianR = c.def.id === 'lucian' && i === 3 && c.lucianRChannelT > 0;
    const canCancelYiW = c.def.id === 'masteryi' && i === 1 && c.yiWT > 0;
    const canRecastKaynR = c.def.id === 'kayn' && i === 3 && c.kaynRActiveT > 0;
    if (canRecastKaynR && c.kaynRRecastLock > 0 && !c.eng.applyingNetEvent) return false;
    if (
      !c.alive ||
      (!c.eng.applyingNetEvent && (c.sl[i] < 1 || c.sil > 0 || c.airborneT > 0 || c.stunT > 0)) ||
      (!c.eng.applyingNetEvent && !canCancelLucianR && !canCancelYiW && !canRecastKaynR && c.cd[i] > 0)
    ) {
      return false;
    }
    const isLeeRecast =
      c.def.id === 'leesin' &&
      ((i === 0 && c.leeQMarkT > 0) || (i === 1 && c.leeW2T > 0) || (i === 2 && c.leeE2T > 0));
    const isFreeRecast =
      canCancelLucianR ||
      canCancelYiW ||
      canRecastKaynR ||
      (c.def.id === 'pyke' && i === 3 && c.pykeRResetT > 0) ||
      (c.def.id === 'akali' && ((i === 2 && c.akaliEMarkT > 0) || (i === 3 && c.akaliR2T > 0))) ||
      (c.def.id === 'mordekaiser' && i === 1 && c.mordeWActiveT > 0) ||
      (c.def.id === 'sylas' && ((i === 2 && c.sylasE2T > 0) || (i === 3 && c.sylasStolenId !== null))) ||
      (c.def.id === 'zac' && i === 0 && c.zacQ2T > 0) ||
      (c.def.id === 'darius' && i === 3 && c.dariusRResetT > 0) ||
      (c.def.id === 'pantheon' && i === 2 && c.panthET > 0) ||
      (c.def.id === 'leblanc' && ((i === 1 && c.lbWPadT > 0) || (i === 3 && c.lbRWPadT > 0))) ||
      (c.def.id === 'viego' && i === 3 && c.viegoFreeRT > 0);
    const reqCost = isFreeRecast ? 0 : isLeeRecast ? 25 : c.def.cost[i];
    if (!c.eng.applyingNetEvent && !c.def.usesFlow && !c.def.usesShield && !c.def.usesNoMana && !c.def.usesGrit && c.mp < reqCost) return false;
    if (c.eng.applyingNetEvent && !c.def.usesFlow && !c.def.usesShield && !c.def.usesNoMana && !c.def.usesGrit && c.mp < reqCost) {
      c.mp = reqCost;
    }

    const eng = c.eng;
    const lv = Math.max(1, c.sl[i]);
    const dir = aim.clone().sub(c.pos).setY(0);
    const dist = dir.length();
    if (dist > 0.01) dir.divideScalar(dist);
    else dir.set(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));

    if (c.def.id === 'yasuo') {
      return this.castYasuo(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'yone') {
      return this.castYone(c, i, lv, dir, eng);
    }
    if (c.def.id === 'diana') {
      return this.castDiana(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'pyke') {
      return this.castPyke(c, i, lv, dir, dist, eng);
    }
    if (c.def.id === 'akali') {
      return this.castAkali(c, i, lv, dir, dist, eng);
    }
    if (c.def.id === 'mordekaiser') {
      return this.castMordekaiser(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'sylas') {
      return this.castSylas(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'volibear') {
      return this.castVolibear(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'zac') {
      return this.castZac(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'hecarim') {
      return this.castHecarim(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'darius') {
      return this.castDarius(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'pantheon') {
      return this.castPantheon(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'sett') {
      return this.castSett(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'missfortune') {
      return this.castMissFortune(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'leblanc') {
      return this.castLeblanc(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'lucian') {
      return this.castLucian(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'masteryi') {
      return this.castMasterYi(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'leesin') {
      return this.castLeeSin(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'viego') {
      return this.castViego(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'blitzcrank') {
      return this.castBlitzcrank(c, i, lv, dir, eng);
    }
    if (c.def.id === 'xinzhao') {
      return this.castXinZhao(c, i, lv, aim, dir, eng);
    }
    if (c.def.id === 'aatrox') {
      return this.castAatrox(c, i, lv, aim, dir, dist, eng);
    }
    if (c.def.id === 'kayn') {
      return this.castKayn(c, i, lv, aim, dir, dist, eng);
    }

    // Garen skills
    if (c.dash) return false;
    const d = c.def;
    const k = d.k[i];
    c.mp -= d.cost[i];
    c.cd[i] = (d.cd[i] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    c.recall = 0;
    c.face(dir);
    c.swing = 0.25;

    if (i === 0) {
      c.msT = 3;
      c.qT = 5;
      c.atkCD = 0;
      c.qd = (30 + 25 * lv + c.ad * 0.9) * k;
      FX.ring(c.pos, 2.6, c.rig.skinAccent ?? 0xfacc15, 0.45);
      eng.audio.sfx('q');
    } else if (i === 1) {
      c.shield = (70 + lv * 38 + c.ad * 0.5) * k;
      c.shT = 3;
      FX.ball(c.pos, 2.3, c.rig.skinAccent ?? 0xfbbf24, 0.5);
      eng.audio.sfx('w');
    } else if (i === 2) {
      c.spin = 3;
      c.stk = 0;
      c.spinD = (12 + 8 * lv + c.ad * 0.3) * k;
      eng.audio.sfx('e');
    } else {
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 14));
      const dm = (75 + lv * 115 + c.ad * 1.05) * k;
      const gMain = c.rig.skinAccent ?? 0x38bdf8;
      const gTrim = c.rig.skinTrim ?? 0xfacc15;
      FX.garenJusticeSeal(tp, 0.95, gMain, gTrim);
      eng.audio.sfx('r');
      c.an = { k: 'garenR', t: 0, d: 0.9 };
      const sw = new THREE.Group();
      const bShape = new THREE.Shape();
      bShape.moveTo(-1.1, 0);
      bShape.lineTo(1.1, 0);
      bShape.lineTo(0.92, 11.5);
      bShape.lineTo(0, 14.5);
      bShape.lineTo(-0.92, 11.5);
      bShape.closePath();
      const giantBladeGeo = new THREE.ExtrudeGeometry(bShape, {
        depth: 0.35,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.1,
      });
      giantBladeGeo.translate(0, 0, -0.175);
      const giantBlade = new THREE.Mesh(
        giantBladeGeo,
        new THREE.MeshStandardMaterial({
          color: c.rig.skinAccent != null ? gTrim : 0xfef08a,
          emissive: c.rig.skinAccent != null ? gMain : 0xfacc15,
          emissiveIntensity: 0.85,
          roughness: 0.18,
          metalness: 0.9,
        }),
      );
      giantBlade.rotation.x = Math.PI;
      giantBlade.position.y = 14.5;
      sw.add(
        giantBlade,
        at(mk(new THREE.BoxGeometry(0.42, 10.5, 0.48), c.rig.skinTrim ?? 0xd97706, 0.7), 0, 7.6, 0),
        at(mk(new THREE.BoxGeometry(4.2, 0.75, 0.95), gTrim, 0.7), 0, 14.5, 0),
        at(mk(new THREE.CylinderGeometry(0.32, 0.32, 4.2, 8), c.rig.skinPrimary ?? 0x1e293b), 0, 17, 0),
        at(mk(new THREE.OctahedronGeometry(0.72, 0), gMain, 1.4), 0, 14.5, 0.55),
      );
      sw.position.set(tp.x, 30, tp.z);
      eng.timers.push({
        t: 0.65,
        fn: () =>
          FX.add(sw, 0.35, k2 => {
            sw.position.y = 30 * (1 - k2);
          }),
      });
      eng.timers.push({
        t: 1,
        fn: () => {
          FX.ball(tp, 6.2, c.rig.skinAccent ?? 0xfef08a, 0.6);
          FX.ring(tp, 6.6, gTrim, 0.65);
          if (c === eng.player) eng.cam.shake = 0.45;
          eng.audio.sfx('boom');
          eng.units.forEach(u => {
            if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tp) < 6.2 + u.r) {
              u.hit(dm, c);
            }
          });
        },
      });
    }
    return true;
  }

  static castYasuo(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    // Q: Steel Tempest (supports EQ buffer during E dash!)
    if (i === 0) {
      const qCD = Math.max(1.25, (3.6 - 0.15 * (lv - 1)) / (1 + c.bonusAS));
      if (c.dash && c.dash.kind === 'yasuoE') {
        c.cd[0] = qCD;
        c.eqPending = true;
        return true;
      }
      if (c.rActiveT > 0) return false;

      c.cd[0] = qCD;
      c.recall = 0;
      c.face(dir);
      c.swing = 0.24;
      const dmg = 25 + 25 * lv + c.ad * 1.05;

      if (c.qStacks >= 2) {
        // Q3: Tornado!
        c.qStacks = 0;
        c.qExpireT = 0;
        c.an = { k: 'q3', t: 0, d: 0.38 };
        FX.yasuoSlash(c.pos, c.mesh.rotation.y, 2, false, c.rig.skinAccent, c.rig.skinTrim);
        new TornadoProj(eng, c, dir, dmg);
        eng.audio.sfx('q3');
        if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.18);
      } else {
        // Q1 / Q2: Piercing Wind Thrust
        c.an = { k: 'q', t: 0, d: 0.28 };
        const qRange = 5.3;
        FX.yasuoQThrust(c.pos, dir, qRange, c.rig.skinAccent, c.rig.skinTrim);
        eng.audio.sfx('qThrust');

        let hitAny = false;
        const perp = new THREE.Vector3(-dir.z, 0, dir.x);
        eng.units.forEach(u => {
          if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
          const rel = u.pos.clone().sub(c.pos);
          const fwd = rel.x * dir.x + rel.z * dir.z;
          const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
          if (fwd >= -0.4 && fwd <= qRange + u.r && lat <= 1.2 + u.r) {
            hitAny = true;
            const crit = c.cr > 0 && Math.random() < c.cr;
            const dm = crit ? dmg * 1.75 : dmg;
            u.hit(dm, c, false, c.rBuffT > 0 ? 0.5 : 0);
            if (c.ls) c.hp = Math.min(c.maxhp, c.hp + dm * c.ls);
            FX.yasuoHitSparks(u.pos, crit, c.rig.skinAccent);
          }
        });
        if (hitAny) {
          c.qStacks = Math.min(2, c.qStacks + 1);
          c.qExpireT = 6.5;
        }
      }
      return true;
    }

    if (c.dash || c.rActiveT > 0) return false;

    // W: Wind Wall
    if (i === 1) {
      c.cd[1] = ((18 - 1.5 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'w', t: 0, d: 0.35 };
      const width = 5.2 + lv * 0.75;
      new WindWallEntity(eng, c.team, c.pos, dir, width, c.rig.skinAccent);
      FX.ring(c.pos, 2.2, c.rig.skinAccent ?? 0x7dd3fc, 0.35);
      eng.audio.sfx('windwall');
      return true;
    }

    // E: Sweeping Blade
    if (i === 2) {
      const eRange = 6.8;
      let best: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (
          !u.alive ||
          u.team === c.team ||
          !CombatSystem.ok(u) ||
          !u.seenBy(c.team) ||
          u.type === 'tower' ||
          u.type === 'nexus'
        ) {
          continue;
        }
        if (u.eMarkUntil[c.team] > eng.t) continue;
        const distToChamp = u.pos.distanceTo(c.pos) - u.r;
        if (distToChamp > eRange) continue;
        const cursorDist = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
        if (cursorDist < bestScore) {
          bestScore = cursorDist;
          best = u;
        }
      }
      if (!best || (!c.ai && bestScore > 6.5)) {
        if (c === eng.player) eng.float(c.pos, '대상 없음', '#94a3b8');
        return false;
      }

      c.cd[2] = Math.max(0.14, 0.52 - 0.08 * (lv - 1));
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      best.eMarkUntil[c.team] = eng.t + 6.0;

      const dashDir = best.pos.clone().sub(c.pos).setY(0);
      if (dashDir.lengthSq() > 0.001) dashDir.normalize();
      else dashDir.copy(dir);
      c.face(dashDir);

      const dashDist = Math.min(6.2, Math.max(4.4, best.pos.distanceTo(c.pos) + 2.2));
      const dmg = (60 + lv * 16 + c.ad * 0.2) * (1 + 0.25 * c.eStacks);
      c.eStacks = Math.min(2, c.eStacks + 1);
      c.eExpireT = 5.0;

      const dest = c.pos.clone().addScaledVector(dashDir, dashDist);
      FX.yasuoDashTrail(c.pos, dest, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('eDash');

      // Deal magic damage to dashed target immediately
      best.hit(dmg, c, true);
      FX.yasuoHitSparks(best.pos, false, c.rig.skinAccent);

      c.dash = {
        dir: dashDir,
        sp: 25,
        left: dashDist,
        dmg,
        kind: 'yasuoE',
        from: c.pos.clone(),
        target: best,
      };
      return true;
    }

    // R: Last Breath!
    if (i === 3) {
      let target: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!u.alive || u.team === c.team || u.airborneT <= 0 || !CombatSystem.ok(u)) continue;
        const dChamp = u.pos.distanceTo(c.pos);
        if (dChamp > 15.0) continue;
        const cursorDist = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u.type === 'champ' ? 10 : 0);
        if (cursorDist < bestScore) {
          bestScore = cursorDist;
          target = u;
        }
      }

      if (!target) {
        if (c === eng.player) eng.float(c.pos, '에어본 대상 없음', '#7dd3fc');
        return false;
      }

      c.cd[3] = ((32 - 6 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.qStacks = 0; // Real Yasuo R resets Gathering Storm stacks!
      c.qExpireT = 0;

      // Origin vanish wind ring
      FX.ring(c.pos, 2.8, c.rig.skinAccent ?? 0x7dd3fc, 0.4);
      FX.ball(c.pos, 1.8, c.rig.skinTrim ?? 0xe0f2fe, 0.3);

      // Blink behind airborne target
      const toTarget = target.pos.clone().sub(c.pos).setY(0).normalize();
      const blinkPos = target.pos.clone().addScaledVector(toTarget, 1.6);
      CombatSystem.resolve(blinkPos, c.r);
      c.pos.copy(blinkPos);
      c.face(target.pos.clone().sub(c.pos));

      // Suspend all nearby airborne targets
      const ultCenter = target.pos.clone();
      const targets: Unit[] = [];
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && u.airborneT > 0 && u.pos.distanceTo(ultCenter) <= 5.2) {
          u.airborneT = 1.1;
          u.airborneDur = 1.1;
          u.airbornePeak = 2.6;
          targets.push(u);
        }
      });

      c.rActiveT = 1.05;
      c.mp = 100; // Full Flow on R!
      c.shield = Math.max(c.shield, 120 + c.lvl * 30);
      c.shT = Math.max(c.shT, 2.0);
      c.rBuffT = 10.0;

      eng.audio.sfx('rBreath');
      if (c === eng.player) eng.cam.shake = 0.25;

      // 3 rapid omnidirectional slashes in mid-air
      const totalDmg = 180 + lv * 120 + c.ad * 1.5;
      [0.14, 0.4, 0.68].forEach((delay, idx) => {
        eng.timers.push({
          t: delay,
          fn: () => {
            FX.yasuoUltSlash(ultCenter, idx, c.rig.skinAccent, c.rig.skinTrim);
            targets.forEach(u => {
              if (u.alive) {
                u.hit(totalDmg * 0.16, c, false, 0.5);
                FX.yasuoHitSparks(u.pos, true, c.rig.skinAccent);
              }
            });
          },
        });
      });

      // Final ground slam!
      eng.timers.push({
        t: 0.95,
        fn: () => {
          FX.yasuoUltSlam(ultCenter, c.rig.skinAccent, c.rig.skinTrim);
          eng.audio.sfx('rSlam');
          if (c === eng.player) eng.cam.shake = 0.5;
          targets.forEach(u => {
            if (u.alive) {
              u.hit(totalDmg * 0.52, c, false, 0.5);
              FX.yasuoHitSparks(u.pos, true, c.rig.skinAccent);
            }
          });
        },
      });

      return true;
    }

    return false;
  }

  static snapYoneE(c: Champion) {
    if (!c.eAnchor) {
      c.cleanupYoneSpirit();
      return;
    }
    const eng = c.eng;
    const lv = Math.max(1, c.sl[2]);
    const fromPos = c.pos.clone();
    const markPositions: THREE.Vector3[] = [];

    c.dash = null;
    c.moveT = null;
    c.atkT = null;
    c.pos.copy(c.eAnchor);
    CombatSystem.resolve(c.pos, c.r);

    c.eMarked.forEach((stored, u) => {
      if (u.alive && stored > 0) {
        markPositions.push(u.pos.clone());
        u.hit(stored * 0.3, c, false, 0, true);
      }
    });

    FX.yoneESnap(fromPos, c.pos, markPositions, c.rig.skinAccent, c.rig.skinTrim);
    eng.audio.sfx('yoneESnap');
    c.cleanupYoneSpirit();
    c.cd[2] = ((16 - 1.5 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
  }

  static castYone(
    c: Champion,
    i: number,
    lv: number,
    dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    if (c.rChannelT > 0) return false;

    // E2 Recast: Snap back to body immediately!
    if (i === 2 && c.eSpiritT > 0) {
      this.snapYoneE(c);
      return true;
    }

    if (c.dash) return false;

    // Q: Mortal Steel (Q1/Q2 thrust -> Q3 spirit gale dash)
    if (i === 0) {
      c.cd[0] = Math.max(1.25, (3.6 - 0.15 * (lv - 1)) / (1 + c.bonusAS));
      c.recall = 0;
      c.face(dir);
      c.swing = 0.24;
      const dmg = 28 + 26 * lv + c.ad * 1.05;

      if (c.qStacks >= 2) {
        c.qStacks = 0;
        c.qExpireT = 0;
        c.an = { k: 'q', t: 0, d: 0.36 };
        c.moveT = null;
        FX.yoneSlash(c.pos, c.mesh.rotation.y, false, false, c.rig.skinAccent, c.rig.skinTrim);
        new YoneGaleProj(eng, c, dir, dmg);
        c.dash = {
          dir: dir.clone(),
          sp: 22,
          left: 6.0,
          dmg,
          kind: 'yoneQ3',
          from: c.pos.clone(),
        };
        eng.audio.sfx('yoneQ3');
        if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.2);
      } else {
        c.an = { k: 'q', t: 0, d: 0.28 };
        const qRange = 5.4;
        FX.yoneQThrust(c.pos, dir, qRange, c.rig.skinAccent, c.rig.skinTrim);
        eng.audio.sfx('qThrust');

        let hitAny = false;
        const perp = new THREE.Vector3(-dir.z, 0, dir.x);
        eng.units.forEach(u => {
          if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
          const rel = u.pos.clone().sub(c.pos);
          const fwd = rel.x * dir.x + rel.z * dir.z;
          const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
          if (fwd >= -0.4 && fwd <= qRange + u.r && lat <= 1.25 + u.r) {
            hitAny = true;
            const crit = c.cr > 0 && Math.random() < c.cr;
            const dm = crit ? dmg * 1.75 : dmg;
            u.hit(dm, c, false, 0);
            if (c.ls) c.hp = Math.min(c.maxhp, c.hp + dm * c.ls);
            FX.yasuoHitSparks(u.pos, crit, c.rig.skinAccent);
          }
        });
        if (hitAny) {
          c.qStacks = Math.min(2, c.qStacks + 1);
          c.qExpireT = 6.5;
        }
      }
      return true;
    }

    // W: Spirit Cleave (Wide arc + % max HP magic dmg + shield)
    if (i === 1) {
      c.cd[1] = Math.max(4.5, ((12 - 1.0 * (lv - 1)) * 100) / (100 + (c.cdr || 0)) / (1 + c.bonusAS * 0.4));
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'w', t: 0, d: 0.34 };
      const wRange = 6.0;
      FX.yoneWCleave(c.pos, dir, wRange, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('yoneW');

      let hitAny = false;
      let hitChamp = false;
      const physDmg = 15 + 15 * lv + c.ad * 0.45;
      const maxHpPct = 0.07 + 0.01 * lv;

      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const dist = rel.length();
        if (dist > wRange + u.r) return;
        const dot = dist > 0.01 ? rel.divideScalar(dist).dot(dir) : 1;
        if (dot >= 0.42) {
          hitAny = true;
          if (u.type === 'champ') hitChamp = true;
          const pctDmg = Math.min(u.type === 'monster' ? 260 : 9999, u.maxhp * maxHpPct);
          u.hit(physDmg, c, false, 0);
          if (u.alive) u.hit(pctDmg, c, true, 0);
          FX.yasuoHitSparks(u.pos, false, c.rig.skinAccent);
        }
      });

      if (hitAny) {
        const sh = (50 + 22 * lv + c.ad * 0.55) * (hitChamp ? 2 : 1);
        c.shield = Math.max(c.shield, sh);
        c.shT = 1.8;
      }
      return true;
    }

    // E1: Soul Unbound (Leave physical anchor + tether + spirit rush)
    if (i === 2) {
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.face(dir);
      c.eAnchor = c.pos.clone();
      c.eSpiritT = 5.0;
      c.eMarked.clear();

      c.eGhost = buildYoneSpiritBody(c.team, getChampSkin(c.def.id, c.skinIdx));
      c.eGhost.position.copy(c.eAnchor);
      c.eGhost.rotation.y = c.mesh.rotation.y;
      eng.scene.add(c.eGhost);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(c.eAnchor.x, 1.2, c.eAnchor.z),
        new THREE.Vector3(c.pos.x, 1.2, c.pos.z),
      ]);
      c.eTether = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: c.rig.skinAccent ?? 0xf43f5e, transparent: true, opacity: 0.78 }),
      );
      eng.scene.add(c.eTether);

      const dest = c.pos.clone().addScaledVector(dir, 4.6);
      FX.yoneERush(c.eAnchor, dest, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('yoneE');
      c.cd[2] = 0.45;
      c.dash = {
        dir: dir.clone(),
        sp: 22,
        left: 4.6,
        dmg: 0,
        kind: 'yoneE',
        from: c.eAnchor.clone(),
      };
      return true;
    }

    // R: Fate Sealed (Channel corridor -> rift blink, pull & airborne!)
    if (i === 3) {
      c.cd[3] = ((42 - 6 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.rChannelT = 0.38;
      c.face(dir);

      const maxRange = 13.5;
      FX.yoneUltTelegraph(c.pos, dir, maxRange, 0.38, c.rig.skinAccent);
      eng.audio.sfx('rBreath');

      eng.timers.push({
        t: 0.38,
        fn: () => {
          if (!c.alive) return;
          const startPos = c.pos.clone();
          const endPos = startPos.clone().addScaledVector(dir, maxRange);
          CombatSystem.resolve(endPos, c.r);
          const perp = new THREE.Vector3(-dir.z, 0, dir.x);
          const pullCenter = endPos.clone().addScaledVector(dir, -1.5);
          CombatSystem.resolve(pullCenter, 1.2);
          const hitTargets: Unit[] = [];
          const dmg = 180 + lv * 130 + c.ad * 1.1;

          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            const rel = u.pos.clone().sub(startPos);
            const fwd = rel.x * dir.x + rel.z * dir.z;
            const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
            if (fwd >= -0.8 && fwd <= maxRange + 1.2 && lat <= 1.85 + u.r) {
              hitTargets.push(u);
            }
          });

          c.pos.copy(endPos);
          c.face(dir);
          c.an = { k: 'r', t: 0, d: 0.38 };
          FX.yoneUltRift(startPos, endPos, c.rig.skinAccent, c.rig.skinTrim);
          eng.audio.sfx('yoneR');
          if (c === eng.player) eng.cam.shake = 0.45;

          hitTargets.forEach((u, idx) => {
            if (u.type !== 'tower' && u.type !== 'nexus') {
              const angle = (idx / Math.max(1, hitTargets.length)) * Math.PI * 2;
              u.pos.set(pullCenter.x + Math.cos(angle) * 0.7, 0, pullCenter.z + Math.sin(angle) * 0.7);
              CombatSystem.resolve(u.pos, u.r);
              u.knockUp(1.0, 2.3);
            }
            u.hit(dmg * 0.5, c, false, 0);
            if (u.alive) u.hit(dmg * 0.5, c, true, 0);
            FX.yasuoHitSparks(u.pos, true, c.rig.skinAccent);
          });
        },
      });
      return true;
    }

    return false;
  }

  static castDiana(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.rActiveT > 0) return false;
    const d = c.def;

    // E target check before spending mana/CD
    if (i === 2) {
      const eRange = 9.5;
      let best: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (
          !u.alive ||
          u.team === c.team ||
          !CombatSystem.ok(u) ||
          !u.seenBy(c.team) ||
          u.type === 'tower' ||
          u.type === 'nexus'
        ) {
          continue;
        }
        const dChamp = u.pos.distanceTo(c.pos) - u.r;
        if (dChamp > eRange) continue;
        const hasMoonlight = u.moonlightUntil[c.team] > eng.t;
        const cursorDist = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (hasMoonlight ? 3.5 : 0);
        if (cursorDist < bestScore) {
          bestScore = cursorDist;
          best = u;
        }
      }
      if (!best || (!c.ai && bestScore > 7.5)) {
        if (c === eng.player) eng.float(c.pos, '대상 없음', '#c4b5fd');
        return false;
      }

      c.mp -= d.cost[2];
      c.dianaAsBuffT = 3.0;
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;

      const hasMoonlight = best.moonlightUntil[c.team] > eng.t;
      if (hasMoonlight) {
        c.cd[2] = 0.25;
        eng.units.forEach(u => {
          u.moonlightUntil[c.team] = -99;
        });
        if (c === eng.player) eng.float(c.pos, '월광 초기화!', '#e9d5ff');
      } else {
        c.cd[2] = ((d.cd[2] * (1 - 0.08 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
      }

      const dashDir = best.pos.clone().sub(c.pos).setY(0);
      if (dashDir.lengthSq() > 0.001) dashDir.normalize();
      else dashDir.copy(dir);
      c.face(dashDir);
      const dashDist = Math.max(0.8, best.pos.distanceTo(c.pos) - 0.7);
      const dmg = 55 + 32 * lv + c.ap * 0.6;
      const dest = c.pos.clone().addScaledVector(dashDir, dashDist);

      FX.dianaDashTrail(c.pos, dest, hasMoonlight, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('dianaE');
      best.hit(dmg, c, true);
      FX.yasuoHitSparks(best.pos, hasMoonlight, c.rig.skinAccent);

      c.dash = {
        dir: dashDir,
        sp: 30,
        left: dashDist,
        dmg,
        kind: 'dianaE',
        from: c.pos.clone(),
        target: best,
      };
      return true;
    }

    c.mp -= d.cost[i];
    c.cd[i] = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    c.dianaAsBuffT = 3.0;
    c.recall = 0;
    c.face(dir);
    c.swing = 0.24;

    // Q: Crescent Strike
    if (i === 0) {
      c.an = { k: 'q', t: 0, d: 0.3 };
      const dmg = 75 + 35 * lv + c.ap * 0.72;
      FX.dianaSlash(c.pos, c.mesh.rotation.y, 0, false, c.rig.skinAccent, c.rig.skinTrim);
      new DianaCrescentProj(eng, c, dir, Math.min(12.5, Math.max(6.5, dist)), dmg);
      eng.audio.sfx('dianaQ');
      return true;
    }

    // W: Pale Cascade
    if (i === 1) {
      c.an = { k: 'w', t: 0, d: 0.28 };
      c.shield = Math.max(c.shield, 50 + 22 * lv + c.ap * 0.35);
      c.shT = 4.0;
      c.dianaWT = 4.5;
      c.dianaWOrbsLeft = [true, true, true];
      c.dianaWOrbAngle = 0;
      c.dianaWRefreshed = false;
      FX.ball(c.pos, 1.9, c.rig.skinAccent ?? 0xc4b5fd, 0.4);
      eng.audio.sfx('dianaW');
      return true;
    }

    // R: Moonfall
    if (i === 3) {
      const rad = 6.2;
      c.rActiveT = 0.45;
      c.moveT = null;
      c.atkT = null;
      FX.dianaMoonfallPull(c.pos, rad, c.rig.skinAccent);
      eng.audio.sfx('dianaR');

      let champHits = 0;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= rad + u.r) {
          if (u.type === 'champ') champHits++;
          if (u.type !== 'tower' && u.type !== 'nexus') {
            const toCenter = c.pos.clone().sub(u.pos).setY(0);
            const len = toCenter.length();
            if (len > 1.35) {
              toCenter.normalize();
              u.pos.addScaledVector(toCenter, Math.min(len - 1.2, 3.8));
              CombatSystem.resolve(u.pos, u.r);
            }
            u.knockUp(0.55, 1.15);
          }
        }
      });

      const baseDmg = 180 + 110 * lv + c.ap * 0.75;
      const mult = 1 + Math.min(1.2, Math.max(0, champHits - 1) * 0.35);
      const snapPos = c.pos.clone();
      eng.timers.push({
        t: 0.75,
        fn: () => {
          FX.dianaMoonfallBoom(snapPos, rad, c.rig.skinAccent, c.rig.skinTrim);
          eng.audio.sfx('boom');
          if (c === eng.player) eng.cam.shake = 0.45;
          eng.units.forEach(u => {
            if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(snapPos) <= rad + u.r) {
              u.hit(baseDmg * mult, c, true);
              FX.yasuoHitSparks(u.pos, true, c.rig.skinAccent);
            }
          });
        },
      });
      return true;
    }

    return false;
  }

  static castPyke(
    c: Champion,
    i: number,
    lv: number,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.rActiveT > 0) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));

    // Free recast on R chain execute window doesn't double-cost mana
    const isFreeR = i === 3 && c.pykeRResetT > 0;
    if (!isFreeR) c.mp -= d.cost[i];
    c.recall = 0;
    c.face(dir);
    c.swing = 0.24;

    // Q: Bone Skewer Harpoon Throw & Pull
    if (i === 0) {
      c.pykeWT = 0;
      c.cd[0] = normCD;
      c.an = { k: 'q', t: 0, d: 0.26 };
      const dmg = 85 + 45 * lv + c.ad * 0.75;
      new PykeHarpoonProj(eng, c, dir, dmg);
      eng.audio.sfx('pykeQ');
      return true;
    }

    // W: Ghostwater Dive (Camouflage + Speed + Grey Health Regen)
    if (i === 1) {
      c.cd[1] = normCD;
      c.pykeWT = 4.5;
      c.pykeWRippleT = 0.1;
      FX.pykeDiveRipple(c.pos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('pykeW');
      return true;
    }

    // E: Phantom Undertow (Dash + Delayed Stun Phantom)
    if (i === 2) {
      c.pykeWT = 0;
      c.cd[2] = normCD;
      c.moveT = null;
      c.atkT = null;
      c.cleanupPykePhantom();
      const phMesh = buildPykePhantomMesh(c.team, getChampSkin(c.def.id, c.skinIdx));
      phMesh.position.copy(c.pos);
      phMesh.rotation.y = c.mesh.rotation.y;
      eng.scene.add(phMesh);

      const dmg = 80 + 38 * lv + c.ad * 0.9;
      c.pykeEPhantom = {
        pos: c.pos.clone(),
        t: 0.85,
        dmg,
        mesh: phMesh,
      };
      const dashDist = 6.2;
      const dest = c.pos.clone().addScaledVector(dir, dashDist);
      FX.pykeUndertowDash(c.pos, dest, c.rig.skinAccent);
      eng.audio.sfx('pykeE');
      c.dash = {
        dir: dir.clone(),
        sp: 24,
        left: dashDist,
        dmg: 0,
        kind: 'pykeE',
        from: c.pos.clone(),
      };
      return true;
    }

    // R: Death from Below (X-Strike True-Damage Execute + Reset + Your Cut Gold!)
    if (i === 3) {
      c.pykeWT = 0;
      c.moveT = null;
      c.atkT = null;
      c.an = { k: 'r', t: 0, d: 0.34 };
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 11.5));
      CombatSystem.resolve(tp, c.r);
      const thresh = c.pykeExecuteThreshold();
      const nonExecDmg = thresh * 0.55;
      const hitUnits: Unit[] = [];
      let executedChamp = false;

      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(tp) <= 3.55 + u.r) {
          hitUnits.push(u);
          if (u instanceof Champion && u.hp <= thresh) {
            executedChamp = true;
            u.hit(u.hp + u.shield + 999, c, false, 0, true);
          } else {
            u.hit(nonExecDmg, c, false, 0);
            if (u instanceof Champion && !u.alive) executedChamp = true;
          }
          FX.yasuoHitSparks(u.pos, executedChamp, c.rig.skinAccent);
        }
      });

      if (hitUnits.length > 0) {
        c.pos.copy(tp);
      }
      FX.pykeUltX(tp, executedChamp, c.rig.skinAccent, c.rig.skinTrim);
      if (executedChamp) {
        c.pykeRResetT = 12.0;
        c.cd[3] = 0.25;
        c.gold += 150;
        c.earned += 150;
        if (c === eng.player) {
          eng.cam.shake = 0.45;
          eng.float(tp, '처형! +150g (R 초기화)', '#2dd4bf');
        }
        eng.audio.sfx('pykeExec');
      } else {
        c.pykeRResetT = 0;
        c.cd[3] = normCD;
        eng.audio.sfx('pykeR');
      }
      return true;
    }

    return false;
  }

  static castAkali(
    c: Champion,
    i: number,
    lv: number,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.rActiveT > 0) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    c.recall = 0;

    // Q: Five Point Strike (fan of 5 kunai)
    if (i === 0) {
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.face(dir);
      c.swing = 0.2;
      c.akaliRevealT = 0.45;
      c.an = { k: 'q', t: 0, d: 0.24 };
      const dmg = 45 + 28 * lv + c.ap * 0.62 + c.ad * 0.55;
      let hitChamp: Champion | null = null;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const udist = rel.length();
        if (udist > 5.5 + u.r) return;
        const dot = udist > 0.01 ? rel.normalize().dot(dir) : 1;
        if (dot >= 0.52 || udist <= 1.6) {
          u.hit(dmg, c, true);
          FX.yasuoHitSparks(u.pos, udist >= 3.8, c.rig.skinAccent);
          if (u instanceof Champion) hitChamp = u;
        }
      });
      if (hitChamp) c.spawnAkaliRing((hitChamp as Champion).pos);
      FX.akaliFivePointStrike(c.pos, c.mesh.rotation.y, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('akaliQ');
      return true;
    }

    // W: Twilight Shroud (+80 Energy, stealth smoke cloud)
    if (i === 1) {
      c.cd[1] = normCD;
      c.mp = Math.min(c.maxmp, c.mp + 80);
      c.swing = 0.16;
      c.an = { k: 'w', t: 0, d: 0.26 };
      new AkaliShroudEntity(eng, c.team, c.pos, c.rig.skinAccent);
      if (c === eng.player) eng.float(c.pos, '+80 기력 (장막)', '#34d399');
      eng.audio.sfx('akaliW');
      return true;
    }

    // E: Shuriken Flip (E1 backflip + shuriken, E2 dash to marked target/shroud)
    if (i === 2) {
      if (c.akaliEMarkT > 0 && (c.akaliEMarkUnit || c.akaliEMarkShroud)) {
        const markUnit = c.akaliEMarkUnit && c.akaliEMarkUnit.alive ? c.akaliEMarkUnit : null;
        const markShroud = c.akaliEMarkShroud && !c.akaliEMarkShroud.dead ? c.akaliEMarkShroud : null;
        if (markUnit || markShroud) {
          c.akaliEMarkT = 0;
          c.akaliEMarkUnit = null;
          c.akaliEMarkShroud = null;
          c.cd[2] = normCD;
          c.moveT = null;
          c.atkT = null;
          c.akaliRevealT = 0.45;
          const targetPos = markUnit ? markUnit.pos.clone() : markShroud!.pos.clone();
          const dVec = targetPos.clone().sub(c.pos).setY(0);
          const dLen = Math.max(0.1, dVec.length());
          const dDir = dVec.clone().divideScalar(dLen);
          c.face(dDir);
          const e2Dmg = 65 + 45 * lv + c.ap * 0.72 + c.ad * 0.5;
          eng.audio.sfx('akaliE2');
          c.dash = {
            dir: dDir,
            sp: 30,
            left: Math.max(0.5, dLen - 0.8),
            dmg: e2Dmg,
            kind: 'akaliE2',
            from: c.pos.clone(),
            target: markUnit || undefined,
            targetPos,
          };
          return true;
        }
      }

      c.mp -= d.cost[2];
      c.cd[2] = normCD;
      c.moveT = null;
      c.atkT = null;
      c.face(dir);
      c.swing = 0.2;
      c.akaliRevealT = 0.4;
      const e1Dmg = 45 + 25 * lv + c.ap * 0.35 + c.ad * 0.3;
      const shurikenOrigin = c.pos.clone();
      new AkaliShurikenProj(eng, c, shurikenOrigin, dir, e1Dmg);
      eng.audio.sfx('akaliE');
      c.dash = {
        dir: dir.clone().negate(),
        sp: 20,
        left: 3.4,
        dmg: 0,
        kind: 'akaliE1',
        from: c.pos.clone(),
      };
      return true;
    }

    // R: Perfect Execution (R1 targeted/directional dash -> unlocks R2 execute dash)
    if (i === 3) {
      c.moveT = null;
      c.atkT = null;
      c.akaliRevealT = 0.5;

      if (c.akaliR2T > 0) {
        c.akaliR2T = 0;
        c.cd[3] = normCD;
        c.face(dir);
        const r2Base = 95 + 75 * lv + c.ap * 0.42;
        eng.audio.sfx('akaliR2');
        c.dash = {
          dir: dir.clone(),
          sp: 31,
          left: 9.0,
          dmg: r2Base,
          kind: 'akaliR2',
          from: c.pos.clone(),
          hitSet: new Set<Unit>(),
        };
        return true;
      }

      // R1: Find enemy champion in range along aim (or nearest within 8.5)
      let tgtChamp: Champion | null = null;
      let bestScore = -1e9;
      eng.units.forEach(u => {
        if (!(u instanceof Champion) || !u.alive || u.team === c.team || !u.seenBy(c.team)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const ud = rel.length();
        if (ud > 8.6) return;
        const align = ud > 0.01 ? rel.divideScalar(ud).dot(dir) : 1;
        const score = align * 10 - ud * 0.35;
        if (score > bestScore) {
          bestScore = score;
          tgtChamp = u;
        }
      });

      const dashDir = tgtChamp
        ? (tgtChamp as Champion).pos.clone().sub(c.pos).setY(0).normalize()
        : dir.clone();
      const dashLen = tgtChamp
        ? Math.min(9.0, Math.max(4.6, (tgtChamp as Champion).pos.distanceTo(c.pos) + 2.4))
        : Math.min(8.2, Math.max(4.8, dist));

      c.face(dashDir);
      c.akaliR2T = 10.0;
      c.cd[3] = 0.65;
      const r1Dmg = 85 + 65 * lv + c.ad * 0.5 + c.ap * 0.32;
      eng.audio.sfx('akaliR1');
      c.dash = {
        dir: dashDir,
        sp: 27,
        left: dashLen,
        dmg: r1Dmg,
        kind: 'akaliR1',
        from: c.pos.clone(),
        hitSet: new Set<Unit>(),
      };
      return true;
    }

    return false;
  }

  static castMordekaiser(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.rActiveT > 0) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    c.recall = 0;

    // Q: Obliterate (Heavy overhead slam; +45% isolated single-target damage!)
    if (i === 0) {
      c.cd[0] = normCD;
      c.face(dir);
      c.swing = 0.36;
      c.an = { k: 'mordeQ', t: 0, d: 0.44 };
      const castYaw = c.mesh.rotation.y;
      const castDir = dir.clone();
      const origin = c.pos.clone();

      eng.timers.push({
        t: 0.16,
        fn: () => {
          if (!c.alive) return;
          const qRange = 5.6;
          const perp = new THREE.Vector3(-castDir.z, 0, castDir.x);
          const hits: Unit[] = [];
          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            const rel = u.pos.clone().sub(origin);
            const fwd = rel.x * castDir.x + rel.z * castDir.z;
            const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
            if (fwd >= -0.4 && fwd <= qRange + u.r && lat <= 1.35 + u.r) {
              hits.push(u);
            }
          });
          const isolated = hits.length === 1;
          const baseDmg = 75 + 32 * lv + c.ap * 0.65 + c.ad * 0.4;
          const dmg = isolated ? baseDmg * 1.45 : baseDmg;

          FX.mordeObliterate(origin, castYaw, isolated, c.rig.skinAccent, c.rig.skinTrim);
          eng.audio.sfx('mordeQ');
          if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, isolated ? 0.36 : 0.22);

          hits.forEach(u => {
            u.hit(dmg, c, true);
            FX.yasuoHitSparks(u.pos, isolated, c.rig.skinAccent);
            c.addMordeStack(u);
          });
          if (isolated && hits[0] && c === eng.player) {
            eng.float(hits[0].pos, '고립 피해!', '#5eead4');
          }
        },
      });
      return true;
    }

    // W: Indestructible (W1 Shield from stored charge -> W2 Heal recast)
    if (i === 1) {
      if (c.mordeWActiveT > 0) {
        const healAmt = Math.max(25, c.shield * 0.45);
        c.hp = Math.min(c.maxhp, c.hp + healAmt);
        c.shield = 0;
        c.shT = 0;
        c.mordeWActiveT = 0;
        c.cd[1] = normCD;
        FX.ring(c.pos, 2.3, c.rig.skinTrim ?? c.rig.skinAccent ?? 0x34d399, 0.38);
        eng.audio.sfx('mordeWHeal');
        if (c === eng.player) eng.float(c.pos, `+${Math.round(healAmt)} 회복`, '#34d399');
        return true;
      }

      const charge = Math.max(25, c.mp);
      c.mp = 0;
      const shAmt = Math.max(65 + 20 * lv, c.maxhp * 0.3 * (charge / 100));
      c.shield = Math.max(c.shield, shAmt);
      c.shT = 4.0;
      c.mordeWActiveT = 4.0;
      c.cd[1] = 0.35;
      c.an = { k: 'w', t: 0, d: 0.32 };
      FX.ball(c.pos, 2.3, c.rig.skinAccent ?? 0x2dd4bf, 0.45);
      FX.ring(c.pos, 2.6, c.rig.skinTrim ?? c.rig.skinAccent ?? 0x5eead4, 0.4);
      eng.audio.sfx('mordeW');
      return true;
    }

    // E: Death's Grasp (Colossal Spectral Claw Pull + Magic Damage)
    if (i === 2) {
      c.cd[2] = normCD;
      c.face(dir);
      c.swing = 0.32;
      c.an = { k: 'mordeE', t: 0, d: 0.42 };
      const range = 9.2;
      const origin = c.pos.clone();
      const castDir = dir.clone();
      const perp = new THREE.Vector3(-castDir.z, 0, castDir.x);

      FX.mordeDeathsGrasp(origin, castDir, range, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('mordeE');

      eng.timers.push({
        t: 0.24,
        fn: () => {
          if (!c.alive) return;
          const dmg = 80 + 40 * lv + c.ap * 0.6;
          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            const rel = u.pos.clone().sub(origin);
            const fwd = rel.x * castDir.x + rel.z * castDir.z;
            const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
            if (fwd >= -0.4 && fwd <= range + u.r && lat <= 1.35 + u.r) {
              u.hit(dmg, c, true);
              FX.yasuoHitSparks(u.pos, false, c.rig.skinAccent);
              c.addMordeStack(u);
              if (u.alive && u.type !== 'tower' && u.type !== 'nexus') {
                const pullAmt = Math.min(4.2, Math.max(0.8, fwd - 1.1));
                u.pos.addScaledVector(castDir, -pullAmt);
                CombatSystem.resolve(u.pos, u.r);
              }
            }
          });
        },
      });
      return true;
    }

    // R: Realm of Death (Banish target enemy champion into 7s 1v1 Death Realm + 10% Stat Steal!)
    if (i === 3) {
      let target: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!(u instanceof Champion) || !u.alive || u.team === c.team || !u.seenBy(c.team)) continue;
        const dChamp = u.pos.distanceTo(c.pos);
        if (dChamp > 8.8) continue;
        const cDist = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
        if (cDist < bestScore) {
          bestScore = cDist;
          target = u;
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '대상 챔피언 없음', '#2dd4bf');
        return false;
      }

      c.cd[3] = normCD;
      c.moveT = null;
      c.atkT = null;
      c.face(target.pos.clone().sub(c.pos));
      c.an = { k: 'r', t: 0, d: 0.42 };

      if (c.mordeRealmT > 0) c.endMordeRealm(false);

      const center = c.pos.clone().add(target.pos).multiplyScalar(0.5).setY(0);
      CombatSystem.resolve(center, 1.0);

      c.mordeStolenAd = target.ad * 0.1;
      c.mordeStolenAp = target.ap * 0.1;
      c.mordeStolenArmor = target.armor * 0.1;
      c.mordeStolenHp = target.maxhp * 0.1;
      c.mordeStolenAs = 0.1;
      c.mordeRealmT = 7.0;
      c.mordeRealmVictim = target;
      c.mordeRealmCenter = center;
      target.mordeDrainedT = 7.0;

      target.recalc(false);
      c.recalc(false);
      c.hp = Math.min(c.maxhp, c.hp + c.mordeStolenHp);

      new MordeRealmArenaEntity(eng, c, center, 10.5);
      FX.mordeRealmCast(c.pos, target.pos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('mordeR');
      if (c === eng.player) {
        eng.cam.shake = 0.42;
        eng.float(target.pos, '죽음의 세계!', '#5eead4');
      }
      return true;
    }

    return false;
  }

  static castSylas(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const grantPassive = () => {
      c.sylasPassiveStacks = Math.min(3, c.sylasPassiveStacks + 1);
      c.sylasPassiveT = 4.5;
    };

    if (i === 0) {
      // Q: 사슬 후려치기 (Chain Lash + delayed crater detonation)
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.recall = 0;
      c.face(dir);
      c.swing = 0.28;
      c.an = { k: 'sylasQ', t: 0, d: 0.34 };
      grantPassive();

      const reach = Math.min(Math.max(dist, 2.2), 8.2);
      const targetPos = c.pos.clone().addScaledVector(dir, reach);
      const origin = c.pos.clone();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      FX.sylasQChains(origin, targetPos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('q');

      const lashDmg = 40 + 18 * lv + c.ap * 0.45;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(origin);
        const fwd = rel.x * dir.x + rel.z * dir.z;
        const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
        if ((fwd >= 0 && fwd <= reach + u.r && lat <= 1.15 + u.r) || u.pos.distanceTo(targetPos) <= 2.35 + u.r) {
          u.hit(lashDmg, c, true);
          u.slowT = Math.max(u.slowT, 1.6);
          FX.yasuoHitSparks(u.pos, false, c.rig.skinAccent);
        }
      });

      eng.timers.push({
        t: 0.55,
        fn: () => {
          FX.sylasQDetonate(targetPos, c.rig.skinAccent, c.rig.skinTrim);
          eng.audio.sfx('boom');
          const detDmg = 65 + 42 * lv + c.ap * 0.9;
          eng.units.forEach(u => {
            if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(targetPos) <= 2.75 + u.r) {
              u.hit(detDmg, c, true);
              u.slowT = Math.max(u.slowT, 1.2);
              FX.yasuoHitSparks(u.pos, true, c.rig.skinAccent);
            }
          });
        },
      });
      return true;
    }

    if (i === 1) {
      // W: 국왕시해자 (Kingslayer dash + missing-HP heal)
      let target: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) continue;
        if (u.type === 'tower' || u.type === 'nexus') continue;
        const dd = u.pos.distanceTo(c.pos);
        if (dd > 6.2 + u.r) continue;
        const score = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u instanceof Champion ? 3.5 : 0);
        if (score < bestScore) {
          bestScore = score;
          target = u;
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '대상 없음', '#c084fc');
        return false;
      }

      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;
      const toTgt = target.pos.clone().sub(c.pos).setY(0);
      const tDist = Math.max(0.4, toTgt.length());
      toTgt.divideScalar(tDist);
      c.face(toTgt);
      c.moveT = null;
      c.atkT = target;
      c.an = { k: 'sylasW', t: 0, d: 0.32 };
      grantPassive();

      c.dash = {
        dir: toTgt,
        sp: 32,
        left: Math.max(0.4, tDist - 0.95),
        dmg: 70 + 38 * lv + c.ap * 0.85,
        kind: 'sylasW',
        from: c.pos.clone(),
        target,
        targetPos: target.pos.clone(),
      };
      eng.audio.sfx('w');
      return true;
    }

    if (i === 2) {
      // E1: 도주 (Abscond dash + shield) / E2: 억압 (Abduct chain pull)
      if (c.sylasE2T > 0) {
        c.sylasE2T = 0;
        c.cd[2] = normCD;
        c.recall = 0;
        c.face(dir);
        c.an = { k: 'sylasE2', t: 0, d: 0.28 };
        grantPassive();
        new SylasE2Proj(eng, c, dir, 75 + 42 * lv + c.ap * 0.95);
        eng.audio.sfx('qThrust');
        return true;
      }

      c.mp -= d.cost[2];
      c.cd[2] = 0.28;
      c.sylasE2T = 3.5;
      c.recall = 0;
      c.face(dir);
      c.moveT = null;
      c.shield += 65 + 28 * lv + c.ap * 0.75;
      c.shT = Math.max(c.shT, 2.0);
      grantPassive();
      c.dash = {
        dir: dir.clone(),
        sp: 26,
        left: 4.6,
        dmg: 0,
        kind: 'sylasE1',
        from: c.pos.clone(),
      };
      FX.sylasEDash(c.pos, c.rig.skinAccent);
      eng.audio.sfx('e');
      return true;
    }

    if (i === 3) {
      // R1: 강탈 (Hijack enemy ult) / R2: Cast stolen ultimate!
      if (c.sylasStolenId) {
        const stolen = c.sylasStolenId;
        const ok = this.castSylasStolenUlt(c, stolen, lv, aim, dir, dist, eng);
        if (!ok) return false;
        c.sylasStolenId = null;
        c.sylasStolenT = 0;
        c.cd[3] = normCD;
        grantPassive();
        return true;
      }

      let target: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!(u instanceof Champion) || !u.alive || u.team === c.team || !u.seenBy(c.team)) continue;
        if (u.pos.distanceTo(c.pos) > 10.5) continue;
        const dAim = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
        if (dAim < bestScore) {
          bestScore = dAim;
          target = u;
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '대상 챔피언 없음', '#c084fc');
        return false;
      }

      c.mp -= d.cost[3];
      c.cd[3] = 0.45;
      c.sylasStolenId = target.def.id;
      c.sylasStolenT = 35.0;
      c.recall = 0;
      c.face(target.pos.clone().sub(c.pos));
      c.an = { k: 'sylasR', t: 0, d: 0.35 };
      grantPassive();
      FX.sylasHijackTether(c.pos, target.pos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('r');
      if (c === eng.player) {
        eng.float(c.pos, `강탈: ${target.def.n}!`, '#e9d5ff');
      }
      return true;
    }

    return false;
  }

  static castVolibear(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));

    if (i === 0) {
      // Q: 번개 강타 (Quadrupedal speed surge + next attack lunge & 1.0s stun)
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.recall = 0;
      c.voliQT = 4.0;
      c.atkCD = 0;
      c.addVoliStack();
      c.an = { k: 'voliQ', t: 0, d: 0.28 };
      FX.ring(c.pos, 2.8, c.rig.skinAccent ?? 0x38bdf8, 0.45);
      eng.audio.sfx('voliQ');
      return true;
    }

    if (i === 1) {
      // W: 광란의 상처 (Bite mark / Empowered Chomp + Missing HP Heal)
      let target: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) continue;
        if (u.type === 'tower' || u.type === 'nexus') continue;
        const dd = u.pos.distanceTo(c.pos);
        if (dd > 4.4 + u.r) continue;
        const score = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u instanceof Champion ? 3.2 : 0);
        if (score < bestScore) {
          bestScore = score;
          target = u;
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '대상 없음', '#7dd3fc');
        return false;
      }

      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;
      c.face(target.pos.clone().sub(c.pos));
      c.an = { k: 'voliW', t: 0, d: 0.28 };
      c.addVoliStack();

      const empowered = target.voliWMarkUntil[c.team] > eng.t;
      const baseDmg = 35 + 25 * lv + c.ad * 1.0 + c.maxhp * 0.05;
      const finalDmg = baseDmg * (empowered ? 1.5 : 1);
      target.hit(finalDmg, c);
      target.voliWMarkUntil[c.team] = eng.t + 8.0;
      FX.voliWBite(target.pos, empowered, c.rig.skinAccent, c.rig.skinTrim);

      if (empowered) {
        const missingHp = Math.max(0, c.maxhp - c.hp);
        const rawHeal = 25 + 15 * lv + missingHp * 0.12;
        const healAmt = target instanceof Champion || target instanceof Monster ? rawHeal : rawHeal * 0.5;
        c.hp = Math.min(c.maxhp, c.hp + healAmt);
        if (c === eng.player) eng.float(c.pos, `+${Math.round(healAmt)}`, '#4ade80');
        eng.audio.sfx('voliWHeal');
      } else {
        eng.audio.sfx('voliW');
      }
      return true;
    }

    if (i === 2) {
      // E: 천공 분열 (Delayed sky lightning AoE + maxHP% dmg + self-shield inside strike)
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 10.5));
      const rad = 3.4;
      c.mp -= d.cost[2];
      c.cd[2] = normCD;
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'voliE', t: 0, d: 0.34 };
      c.addVoliStack();
      FX.voliSkySplitterZone(tp, rad, 1.1, c.rig.skinAccent);
      eng.audio.sfx('voliE');

      eng.timers.push({
        t: 1.1,
        fn: () => {
          FX.voliSkySplitterStrike(tp, rad, c.rig.skinAccent);
          eng.audio.sfx('voliEDetonate');
          const baseMagic = 80 + 45 * lv + c.ap * 0.8;
          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            if (u.pos.distanceTo(tp) <= rad + u.r) {
              const pctHp = u instanceof Tower ? 0 : Math.min(u instanceof Monster ? 350 : 999, u.maxhp * 0.08);
              u.hit(baseMagic + pctHp, c, true);
              u.slowT = Math.max(u.slowT, 1.8);
            }
          });
          if (c.alive && c.pos.distanceTo(tp) <= rad + 0.3) {
            c.shield += 85 + 25 * lv + c.maxhp * 0.14 + c.ap * 0.75;
            c.shT = Math.max(c.shT, 3.0);
            FX.ball(c.pos, 2.3, c.rig.skinAccent ?? 0x7dd3fc, 0.4);
          }
        },
      });
      return true;
    }

    if (i === 3) {
      // R: 폭풍을 부르는 자 (Giant leap slam + bonus HP + AoE slow + disable enemy turrets!)
      const leapDist = Math.min(8.8, Math.max(2.0, dist));
      c.mp -= d.cost[3];
      c.cd[3] = normCD;
      c.recall = 0;
      c.face(dir);
      c.moveT = null;
      c.an = { k: 'voliR', t: 0, d: 0.5 };
      c.addVoliStack();
      c.voliRT = 10.0;
      c.voliRBonusHp = 180 + 140 * lv;
      c.recalc(false);
      c.dash = {
        dir: dir.clone(),
        sp: 26,
        left: leapDist,
        dmg: 220 + 135 * lv + c.ad * 1.2 + c.ap * 1.1,
        kind: 'voliR',
        from: c.pos.clone(),
      };
      FX.ring(c.pos, 3.2, c.rig.skinAccent ?? 0x38bdf8, 0.45);
      eng.audio.sfx('voliQ');
      return true;
    }

    return false;
  }

  static castZac(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.zacReviveT > 0) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));

    if (i === 0) {
      // Q: 탄성 주먹 (Q1: Grab first enemy in line; Q2 / next AA: Slam two enemies together)
      if (c.zacQ2T > 0 && c.zacQTarget && c.zacQTarget.alive) {
        const t1 = c.zacQTarget;
        let t2: Unit | null = null;
        let bd = 6.8;
        eng.units.forEach(u => {
          if (u.alive && u.team !== c.team && u !== t1 && CombatSystem.ok(u)) {
            const dAim = u.pos.distanceTo(t1.pos);
            if (dAim <= bd) {
              bd = dAim;
              t2 = u;
            }
          }
        });
        c.zacQ2T = 0;
        c.zacQTarget = null;
        c.cd[0] = normCD;
        c.recall = 0;
        c.an = { k: 'zacQSlam', t: 0, d: 0.34 };
        const slamDmg = 55 + 25 * lv + c.ap * 0.48 + c.maxhp * 0.04;
        if (t2) {
          const second = t2 as Unit;
          const mid = t1.pos.clone().lerp(second.pos, 0.5);
          if (t1.type !== 'tower' && t1.type !== 'nexus') t1.pos.lerp(mid, 0.52);
          if (second.type !== 'tower' && second.type !== 'nexus') second.pos.lerp(mid, 0.52);
          CombatSystem.resolve(t1.pos, t1.r);
          CombatSystem.resolve(second.pos, second.r);
          FX.zacQSlam(mid, t1.pos, second.pos, c.rig.skinAccent);
          t1.hit(slamDmg, c, true);
          second.hit(slamDmg, c, true);
          if (t1.alive) t1.stun(0.75);
          if (second.alive) second.stun(0.75);
          eng.spawnZacBlob(c, mid);
        } else {
          if (t1.type !== 'tower' && t1.type !== 'nexus') t1.pos.lerp(c.pos, 0.45);
          CombatSystem.resolve(t1.pos, t1.r);
          FX.zacQSlam(t1.pos, c.pos, t1.pos, c.rig.skinAccent);
          t1.hit(slamDmg * 0.85, c, true);
          if (t1.alive) t1.stun(0.55);
          eng.spawnZacBlob(c, t1.pos);
        }
        eng.audio.sfx('zacQSlam');
        return true;
      }

      const maxRange = 7.4;
      let hitUnit: Unit | null = null;
      let bestDist = maxRange + 1;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const fwd = rel.dot(dir);
        if (fwd < 0 || fwd > maxRange + u.r) return;
        const lat = Math.abs(rel.x * -dir.z + rel.z * dir.x);
        if (lat <= 1.2 + u.r && fwd < bestDist) {
          bestDist = fwd;
          hitUnit = u;
        }
      });

      const endPos = hitUnit ? (hitUnit as Unit).pos.clone() : c.pos.clone().addScaledVector(dir, maxRange);
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'zacQ', t: 0, d: 0.3 };
      FX.zacQStretch(c.pos, endPos, c.rig.skinAccent);
      eng.audio.sfx('zacQ');

      if (hitUnit) {
        const tgt = hitUnit as Unit;
        tgt.hit(42 + 18 * lv + c.ap * 0.35 + c.maxhp * 0.03, c, true);
        tgt.slowT = Math.max(tgt.slowT, 1.2);
        c.zacQTarget = tgt;
        c.zacQ2T = 3.2;
        c.cd[0] = 0.28;
        eng.spawnZacBlob(c, tgt.pos);
      } else {
        c.cd[0] = normCD;
      }
      return true;
    }

    if (i === 1) {
      // W: 불안정 물질 (AoE slime burst + % maxHP magic damage + blob drop)
      const rad = 3.35;
      c.cd[1] = normCD;
      c.recall = 0;
      c.an = { k: 'zacW', t: 0, d: 0.28 };
      if (c.hp > c.maxhp * 0.16) c.hp -= c.hp * 0.03;
      FX.zacWBurst(c.pos, rad, c.rig.skinAccent);
      eng.audio.sfx('zacW');

      const baseMagic = 40 + 18 * lv + c.ap * 0.35;
      const pct = 0.04 + 0.01 * lv;
      let spawned = false;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= rad + u.r) {
          const pctDmg = u instanceof Tower ? 0 : Math.min(u instanceof Monster ? 240 : 600, u.maxhp * pct);
          u.hit(baseMagic + pctDmg, c, true);
          if (!spawned && (u instanceof Champion || u instanceof Monster)) {
            spawned = true;
            eng.spawnZacBlob(c, u.pos);
          }
        }
      });
      return true;
    }

    if (i === 2) {
      // E: 새총 발사 — 제자리 차징 시작 (놓을 때 launchZacE로 모든 정글 벽을 넘어 도약)
      if (c.zacECharging) return false;
      c.zacECharging = true;
      c.zacEChargeT = 0;
      c.zacEChargeAim.copy(aim);
      c.moveT = null;
      c.atkT = null;
      c.amove = false;
      c.recall = 0;
      c.face(dir);
      eng.audio.sfx('zacECharge');
      return true;
    }

    if (i === 3) {
      // R: 바운스! (3.0s 4-bounce ultimate, +35% MS, slow immunity, AoE magic dmg + knockback + blobs)
      c.cd[3] = normCD;
      c.recall = 0;
      c.zacRT = 3.0;
      c.zacRBounceCD = 0.02;
      c.zacBounceCount = 0;
      c.an = { k: 'zacR', t: 0, d: 3.0 };
      FX.ring(c.pos, 3.8, c.rig.skinAccent ?? 0x22c55e, 0.45);
      eng.audio.sfx('zacR');
      return true;
    }

    return false;
  }

  static launchZacE(c: Champion, aim: THREE.Vector3, overrideChargeT?: number): boolean {
    if (!c.zacECharging && !c.eng.applyingNetEvent) return false;
    const eng = c.eng;
    const chargeT = overrideChargeT ?? c.zacEChargeT;
    const chargeRatio = Math.min(1, chargeT / 1.15);
    c.zacECharging = false;
    c.zacEChargeT = 0;
    if (!c.alive || (!eng.applyingNetEvent && (c.dash || c.zacReviveT > 0 || c.airborneT > 0 || c.stunT > 0 || c.fearT > 0 || c.sil > 0))) {
      return false;
    }

    const lv = Math.max(1, c.sl[2]);
    const normCD = ((c.def.cd[2] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    const maxChargeRange = 4.2 + chargeRatio * 11.8; // 4.2 ~ 16.0
    const dir = aim.clone().sub(c.pos).setY(0);
    const rawDist = dir.length();
    if (rawDist > 0.01) dir.divideScalar(rawDist);
    else dir.set(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));

    const targetDist = Math.min(maxChargeRange, Math.max(3.0, rawDist));
    const landingPos = c.pos.clone().addScaledVector(dir, targetDist);
    CombatSystem.resolveJumpLanding(landingPos, dir, c.r);
    const leapDelta = landingPos.clone().sub(c.pos).setY(0);
    const finalDist = Math.max(2.0, leapDelta.length());
    const finalDir = finalDist > 0.01 ? leapDelta.divideScalar(finalDist) : dir.clone();

    c.cd[2] = normCD;
    c.recall = 0;
    c.moveT = null;
    c.atkT = null;
    c.amove = false;
    c.face(finalDir);
    if (c.hp > c.maxhp * 0.16) c.hp -= c.hp * 0.03;
    c.an = { k: 'zacE', t: 0, d: finalDist / 25 };
    c.dash = {
      dir: finalDir,
      sp: 25,
      left: finalDist,
      totalDist: finalDist,
      dmg: (95 + 45 * lv + c.ap * 0.85) * (0.85 + chargeRatio * 0.25),
      kind: 'zacE',
      from: c.pos.clone(),
    };
    FX.ring(c.pos, 2.4, c.rig.skinAccent ?? 0x4ade80, 0.34);
    eng.audio.sfx('zacECharge');
    if (eng.netRole === 'host' && !eng.applyingNetEvent && c.netId) {
      eng.emitNetEvent({ kind: 'skill', srcId: c.netId, skillIdx: 2, x: aim.x, z: aim.z, holdT: chargeT, variant: 'zacE' });
    }
    return true;
  }

  static castHecarim(
    c: Champion,
    i: number,
    lv: number,
    _aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    if (c.mp < d.cost[i]) return false;
    c.mp -= d.cost[i];
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    c.recall = 0;

    if (i === 0) {
      // Q: 회오리 베기 (이동 중에도 즉시 360° 베기, 적중 시 중첩당 CD 0.75초 감소 & 피해 +8%)
      const stackReduce = c.hecQStacks * 0.72;
      c.cd[0] = Math.max(1.2, normCD - stackReduce);
      c.an = { k: 'hecQ', t: 0, d: 0.28 };
      const rad = 3.75;
      const dmg = (55 + 32 * lv + c.ad * 0.88) * (1 + c.hecQStacks * 0.08);
      FX.hecQSlash(c.pos, c.mesh.rotation.y, c.hecQStacks, c.rig.skinAccent);
      eng.audio.sfx('hecQ');
      let hitAny = false;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
          u.hit(dmg, c);
          if (u instanceof Champion || u instanceof Monster) hitAny = true;
        }
      });
      if (hitAny) {
        c.hecQStacks = Math.min(3, c.hecQStacks + 1);
        c.hecQExpireT = 6.5;
      }
      return true;
    }

    if (i === 1) {
      // W: 공포의 망령 (4초간 오라 피해 + 방어력 증가 + 범위 내 적 피해 25% 회복)
      c.cd[1] = normCD;
      c.hecWT = 4.0;
      c.hecWTickT = 0.05;
      c.recalc(false);
      c.an = { k: 'hecW', t: 0, d: 0.3 };
      FX.hecWPulse(c.pos, 4.4, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('hecW');
      return true;
    }

    if (i === 2) {
      // E: 파멸의 돌격 (4초간 이동 속도 점진 증가 + 다음 기본 공격 넉백 돌진)
      c.cd[2] = normCD;
      c.hecET = 4.0;
      c.hecEElapsed = 0;
      c.atkCD = 0;
      FX.ring(c.pos, 2.3, c.rig.skinAccent ?? 0x34d399, 0.36);
      eng.audio.sfx('hecE');
      return true;
    }

    if (i === 3) {
      // R: 그림자의 맹습 (지형 무시 유령 기병 돌진 + 광역 마법 피해 + 1.35초 공포)
      c.cd[3] = normCD;
      c.moveT = null;
      c.atkT = null;
      c.face(dir);
      const chargeDist = Math.min(13.5, Math.max(4.5, dist));
      const endPos = c.pos.clone().addScaledVector(dir, chargeDist);
      CombatSystem.resolveJumpLanding(endPos, dir, c.r);
      const delta = endPos.clone().sub(c.pos).setY(0);
      const finalDist = Math.max(3.5, delta.length());
      const finalDir = delta.divideScalar(finalDist);

      const dmg = 165 + 115 * lv + c.ap * 0.95 + c.ad * 0.35;
      FX.hecRCharge(c.pos, endPos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('hecR');
      c.an = { k: 'hecR', t: 0, d: finalDist / 26 };
      c.dash = {
        dir: finalDir,
        sp: 26,
        left: finalDist,
        totalDist: finalDist,
        dmg,
        kind: 'hecarimR',
        from: c.pos.clone(),
        hitSet: new Set<Unit>(),
      };
      return true;
    }

    return false;
  }

  static executeDariusQ(c: Champion) {
    if (!c.alive || c.zacReviveT > 0) return;
    const eng = c.eng;
    const lv = Math.max(1, c.sl[0]);
    const isMight = c.dariusMightT > 0;
    const outerDmg = 50 + 38 * lv + c.ad * 1.15;
    const innerDmg = outerDmg * 0.35;
    const arPen = c.dariusArmorPen();
    c.an = { k: 'dariusQ', t: 0, d: 0.32 };
    FX.dariusQSlash(c.pos, c.mesh.rotation.y, isMight, c.rig.skinAccent, c.rig.skinTrim);
    eng.audio.sfx('dariusQ');
    let outerChampHits = 0;
    eng.units.forEach(u => {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
      const dist = u.pos.distanceTo(c.pos);
      if (dist > 4.65 + u.r) return;
      if (dist >= 2.35 - u.r * 0.35) {
        u.hit(outerDmg, c, false, arPen);
        c.applyDariusBleed(u, 1);
        if (u instanceof Champion) outerChampHits++;
      } else {
        u.hit(innerDmg, c, false, arPen);
      }
    });
    if (outerChampHits > 0) {
      const healPct = Math.min(0.45, outerChampHits * 0.15);
      const healAmt = Math.max(0, c.maxhp - c.hp) * healPct;
      if (healAmt > 1) {
        c.hp = Math.min(c.maxhp, c.hp + healAmt);
        if (c === eng.player || c.seenBy(eng.playerTeam)) {
          eng.float(c.pos, `+${Math.round(healAmt)}`, '#4ade80');
        }
      }
    }
  }

  static castDarius(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    const isFreeR = i === 3 && c.dariusRResetT > 0;
    if (!isFreeR && c.mp < d.cost[i]) return false;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    c.recall = 0;

    if (i === 0) {
      // Q: 학살 (0.55초 차징 중 자유 이동 가능, 도끼 날 외곽 적중 시 출혈+누적 잃은 체력 15~45% 회복)
      if (c.dariusQWindupT > 0) return false;
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.dariusQWindupT = 0.55;
      c.an = { k: 'dariusQWindup', t: 0, d: 0.55 };
      FX.dariusQWindup(c.pos, 0.55, c.rig.skinAccent, c.rig.skinTrim);
      return true;
    }

    if (i === 1) {
      // W: 마비의 일격 (기본 공격 초기화 + 다음 평타 90% 둔화 & 추가 피해)
      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.dariusWT = 4.0;
      c.atkCD = 0;
      FX.ring(c.pos, 2.1, c.rig.skinAccent ?? 0xf43f5e, 0.34);
      eng.audio.sfx('dariusW');
      return true;
    }

    if (i === 2) {
      // E: 포획 (전방 원뿔 내 모든 적을 끌어당기고 에어본 + 1초 40% 둔화)
      c.mp -= d.cost[2];
      c.cd[2] = normCD;
      c.face(dir);
      c.an = { k: 'dariusE', t: 0, d: 0.34 };
      const pullRange = 6.2;
      const halfConeCos = Math.cos(Math.PI * 0.17);
      FX.dariusEPull(c.pos, Math.atan2(dir.x, dir.z), pullRange, Math.PI * 0.34, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('dariusE');
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.type === 'tower' || u.type === 'nexus') return;
        const delta = u.pos.clone().sub(c.pos).setY(0);
        const distU = delta.length();
        if (distU > pullRange + u.r) return;
        const dot = distU > 0.01 ? delta.clone().divideScalar(distU).dot(dir) : 1;
        if (dot >= halfConeCos || distU <= 1.8) {
          const pullPos = c.pos.clone().addScaledVector(dir, 1.85);
          CombatSystem.resolve(pullPos, u.r);
          u.pos.copy(pullPos);
          u.knockUp(0.4, 0.9);
          u.slowT = Math.max(u.slowT, 1.0);
        }
      });
      return true;
    }

    if (i === 3) {
      // R: 녹서스의 단두대 (적 챔피언에게 도약 내려찍기 고정 피해, 출혈 중첩당 +20%, 처치 시 초기화)
      let target: Champion | null = null;
      let bd = 1e9;
      eng.units.forEach(u => {
        if (u instanceof Champion && u.alive && u.team !== c.team && u.seenBy(c.team) && u.pos.distanceTo(c.pos) <= 5.6 + u.r) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (da < bd) {
            bd = da;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '사거리 내 적 챔피언 없음', '#f87171');
        return false;
      }
      const tgt = target as Champion;
      if (!isFreeR) c.mp -= d.cost[3];
      c.dariusRResetT = 0;
      c.cd[3] = normCD;
      c.moveT = null;
      c.atkT = null;
      const toTgt = tgt.pos.clone().sub(c.pos).setY(0);
      const dLen = toTgt.length();
      const dashDir = dLen > 0.05 ? toTgt.clone().divideScalar(dLen) : dir.clone();
      c.face(dashDir);
      const jumpDist = Math.max(1.2, Math.min(4.8, dLen - 1.1));
      c.an = { k: 'dariusR', t: 0, d: 0.36 };
      c.dash = {
        dir: dashDir,
        sp: Math.max(11.5, jumpDist / 0.34),
        left: jumpDist,
        totalDist: jumpDist,
        dmg: 115 + 110 * lv + c.ad * 0.85,
        kind: 'dariusR',
        from: c.pos.clone(),
        target: tgt,
      };
      return true;
    }

    return false;
  }

  static castPantheonQ(c: Champion, aim: THREE.Vector3, chargeT: number, eng: GameEngine): boolean {
    if (
      !c.alive ||
      (!eng.applyingNetEvent &&
        (c.sl[0] < 1 ||
          c.sil > 0 ||
          c.airborneT > 0 ||
          c.stunT > 0 ||
          c.cd[0] > 0 ||
          c.panthET > 0 ||
          c.panthRPhase !== null ||
          c.dash))
    ) {
      return false;
    }
    const d = c.def;
    const lv = Math.max(1, c.sl[0]);
    if (!eng.applyingNetEvent && c.mp < d.cost[0]) return false;

    const dir = aim.clone().sub(c.pos).setY(0);
    const dist = dir.length();
    if (dist > 0.01) dir.divideScalar(dist);
    else dir.set(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));

    const isThrow = chargeT >= 0.25 || (chargeT === 0 && dist > 5.8);
    c.recall = 0;
    c.mp = Math.max(0, c.mp - d.cost[0]);
    c.face(dir);
    const normCD = ((d.cd[0] * (1 - 0.08 * (lv - 1))) * 100) / (100 + (c.cdr || 0));
    const emp = c.consumePanthEmpowered();
    if (!emp) c.addPanthStack(1);

    const baseDmg = 68 + 34 * lv + c.ad * 1.18;
    const empBonus = 26 + 15 * lv + c.ad * 0.85;
    const arPen = c.panthArmorPen();

    if (!isThrow) {
      // 빠른 근접 찌르기: 재사용 대기시간 50% 반환 + 즉각 관통 창격
      c.cd[0] = normCD * 0.5;
      c.an = { k: 'panthQThrust', t: 0, d: 0.28 };
      c.swing = 0.22;
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      let anyCrit = false;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const fwd = rel.x * dir.x + rel.z * dir.z;
        const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
        if (fwd >= -0.4 && fwd <= 6.0 + u.r && lat <= 1.38 + u.r * 0.65) {
          const execCrit = u.hp <= u.maxhp * 0.25;
          let dm = baseDmg + (emp ? empBonus : 0);
          if (execCrit) {
            dm *= 1.6;
            anyCrit = true;
            FX.pantheonCritSpark(u.pos, c.rig.skinTrim ?? 0xfef08a, c.rig.skinAccent ?? 0xf97316);
            eng.float(u.pos, '처형 치명타!', '#fef08a');
          }
          u.hit(dm, c, false, arPen);
          if (emp && u.alive) u.slowT = Math.max(u.slowT, 2.0);
          FX.yasuoHitSparks(u.pos, execCrit || emp, c.rig.skinAccent);
        }
      });
      if (anyCrit) eng.audio.sfx('crit');
      FX.pantheonQThrust(c.pos, Math.atan2(dir.x, dir.z), emp, anyCrit, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('panthQThrust');
      if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, emp ? 0.2 : 0.12);
      if (eng.netRole === 'host' && !eng.applyingNetEvent && c.netId) {
        eng.emitNetEvent({ kind: 'skill', srcId: c.netId, skillIdx: 0, x: aim.x, z: aim.z, holdT: chargeT, variant: 'panthQ' });
      }
      return true;
    }

    // 길게 눌러 투척 / 원거리 투창
    c.cd[0] = normCD;
    c.an = { k: 'panthQThrow', t: 0, d: 0.34 };
    new PantheonSpearProj(eng, c, dir, baseDmg, empBonus, emp);
    FX.ring(c.pos, emp ? 2.4 : 1.7, emp ? 0xfacc15 : c.rig.skinAccent ?? 0xf59e0b, 0.28);
    eng.audio.sfx('panthQThrow');
    if (eng.netRole === 'host' && !eng.applyingNetEvent && c.netId) {
      eng.emitNetEvent({ kind: 'skill', srcId: c.netId, skillIdx: 0, x: aim.x, z: aim.z, holdT: chargeT, variant: 'panthQ' });
    }
    return true;
  }

  static executePanthESlam(c: Champion) {
    if (!c.alive) return;
    c.panthET = 0;
    c.cd[2] = Math.max(c.cd[2], c.panthEFullCd);
    c.an = { k: 'panthESlam', t: 0, d: 0.34 };
    FX.pantheonESlam(c.pos, c.panthEYaw, c.panthEWasEmp, c.rig.skinAccent, c.rig.skinTrim);
    c.eng.audio.sfx('panthESlam');
    if (c === c.eng.player) c.eng.cam.shake = Math.max(c.eng.cam.shake, 0.22);

    const lvE = Math.max(1, c.sl[2]);
    const slamDmg = 65 + 42 * lvE + c.ad * 1.15;
    const arPen = c.panthArmorPen();
    const slamRange = 5.6;
    const halfConeCos = Math.cos(0.75);
    c.eng.units.forEach(u => {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
      const dx = u.pos.x - c.pos.x;
      const dz = u.pos.z - c.pos.z;
      const distU = Math.hypot(dx, dz);
      if (distU > slamRange + u.r) return;
      const dot = distU > 0.01 ? (dx / distU) * c.panthEDir.x + (dz / distU) * c.panthEDir.z : 1;
      if (dot >= halfConeCos || distU <= 1.65) {
        u.hit(slamDmg, c, false, arPen);
        FX.yasuoHitSparks(u.pos, c.panthEWasEmp, c.rig.skinTrim ?? 0xfef08a);
      }
    });

    if (c.panthEWasEmp) {
      c.panthEWasEmp = false;
      c.panthEMsT = 1.5;
      c.eng.float(c.pos, '기동력 폭발! (+45%)', '#facc15');
    }
  }

  static castPantheon(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.panthRPhase !== null) return false;
    if (c.panthET > 0 && i !== 2) return false;
    if (c.dash && !(i === 2 && c.panthET > 0)) return false;

    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));

    if (i === 0) {
      return this.castPantheonQ(c, aim, 0, eng);
    }

    if (i === 1) {
      // W: 방호의 도약 (대상에게 도약 후 물리 피해 + 1.0초 확정 기절, 강화 시 다음 평타 3연속 고속 찌르기)
      let target: Unit | null = null;
      let bestScore = 1e9;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) return;
        if (u.type === 'tower' || u.type === 'nexus') return;
        if (u.pos.distanceTo(c.pos) <= 6.8 + u.r) {
          const score = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) + (u instanceof Champion ? 0 : 3.2);
          if (score < bestScore) {
            bestScore = score;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '사거리 내 대상 없음', '#f59e0b');
        return false;
      }
      if (c.mp < d.cost[1]) return false;
      const tgt = target as Unit;
      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;

      const emp = c.consumePanthEmpowered();
      if (!emp) c.addPanthStack(1);

      const toTgt = tgt.pos.clone().sub(c.pos).setY(0);
      const dLen = toTgt.length();
      const dashDir = dLen > 0.05 ? toTgt.clone().divideScalar(dLen) : dir.clone();
      c.face(dashDir);
      c.moveT = null;
      c.atkT = tgt;
      const jumpDist = Math.max(0.85, Math.min(6.8, dLen - Math.max(0.55, tgt.r * 0.55)));
      c.dash = {
        dir: dashDir,
        sp: Math.max(17, jumpDist / 0.28),
        left: jumpDist,
        totalDist: jumpDist,
        dmg: 65 + 42 * lv + c.ap * 0.8 + c.maxhp * 0.055,
        kind: 'panthW',
        from: c.pos.clone(),
        target: tgt,
        panthEmp: emp,
      };
      return true;
    }

    if (i === 2) {
      // E: 방패 돌격 (재시전 시 즉시 방패 강타)
      if (c.panthET > 0) {
        this.executePanthESlam(c);
        return true;
      }
      if (c.mp < d.cost[2]) return false;
      c.mp -= d.cost[2];
      c.recall = 0;
      c.panthEFullCd = normCD;
      c.cd[2] = 0.25;
      c.panthEDir.copy(dir);
      c.panthEYaw = Math.atan2(dir.x, dir.z);
      c.mesh.rotation.y = c.panthEYaw;
      c.atkT = null;

      const emp = c.consumePanthEmpowered();
      if (!emp) c.addPanthStack(1);
      c.panthEWasEmp = emp;
      c.panthET = 1.5;
      c.panthEElapsed = 0;
      c.panthETickT = 0.04;
      if (emp) eng.float(c.pos, '강화 방패 돌격!', '#facc15');
      return true;
    }

    if (i === 3) {
      // R: 거대 유성 (시전 차징 후 공중 무적 비행 -> 창과 함께 경로 유성 강타 + 즉시 5중첩)
      if (c.mp < d.cost[3]) return false;
      c.mp -= d.cost[3];
      c.cd[3] = normCD;
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.amove = false;
      c.panthQCharging = false;
      c.panthQChargeT = 0;

      const rDist = Math.max(6.5, Math.min(34.0, dist));
      const endPos = c.pos.clone().addScaledVector(dir, rDist);
      CombatSystem.resolveJumpLanding(endPos, dir, c.r);
      const startPos = endPos.clone().addScaledVector(dir, -9.2);
      CombatSystem.resolve(startPos, c.r);
      c.face(dir);

      c.panthRPhase = 'charge';
      c.panthRT = 0.38;
      c.panthRLv = lv;
      c.panthRStart.copy(startPos);
      c.panthREnd.copy(endPos);
      c.panthRAirborne = false;
      c.an = { k: 'panthRCharge', t: 0, d: 0.38 };

      FX.pantheonRCharge(c.pos, c.rig.skinAccent, c.rig.skinTrim);
      FX.pantheonRTelegraph(startPos, endPos, 1.25, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('panthRCharge');
      return true;
    }

    return false;
  }

  static executeSettW(c: Champion) {
    if (!c.alive) return;
    const eng = c.eng;
    const lv = Math.max(1, c.settWLv);
    const grit = c.settWGritSpent;
    const dir = c.settWDir.clone();
    const yaw = c.settWYaw;
    c.mesh.rotation.y = yaw;
    c.an = { k: 'settWBlast', t: 0, d: 0.38 };

    const highGrit = grit >= c.maxmp * 0.45;
    FX.settWBlast(c.pos, yaw, highGrit, c.rig.skinAccent, c.rig.skinTrim);
    eng.audio.sfx('settWBlast');
    if (c === eng.player) {
      eng.cam.shake = Math.max(eng.cam.shake, highGrit ? 0.56 : 0.38);
    }

    const bonusAd = c.settBonusAd();
    const totalDmg = 85 + 25 * lv + grit * (0.28 + bonusAd * 0.0024);
    const maxLen = 7.4;
    const rx = -dir.z;
    const rz = dir.x;
    let hitTrueCenter = false;

    eng.units.forEach(u => {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
      const dx = u.pos.x - c.pos.x;
      const dz = u.pos.z - c.pos.z;
      const fwd = dx * dir.x + dz * dir.z;
      if (fwd < -0.6 || fwd > maxLen + u.r) return;
      const side = Math.abs(dx * rx + dz * rz);
      if (side > 2.0 + u.r) return;
      const inCenter = side <= 0.8 + u.r * 0.45;
      if (inCenter) hitTrueCenter = true;
      u.hit(totalDmg, c, false, 0, inCenter);
      FX.yasuoHitSparks(u.pos, inCenter, inCenter ? 0xfef08a : (c.rig.skinAccent ?? 0xf97316));
    });

    if (hitTrueCenter && (c === eng.player || c.seenBy(eng.playerTeam))) {
      eng.float(c.pos, '정타! 고정 피해!', '#fef08a');
    }
  }

  static executeSettRImpact(c: Champion) {
    const eng = c.eng;
    const tgt = c.settRTarget;
    c.settRPhase = null;
    c.settRT = 0;
    c.settRTarget = null;
    if (tgt && tgt.settGrabbedBy === c) {
      tgt.settGrabbedBy = null;
    }

    c.pos.copy(c.settREnd);
    CombatSystem.resolveJumpLanding(c.pos, c.settRDir, c.r);
    c.mesh.rotation.y = c.settRYaw;
    c.an = { k: 'settRLand', t: 0, d: 0.38 };

    if (tgt && tgt.alive) {
      tgt.pos.copy(c.pos).addScaledVector(c.settRDir, 1.1);
      CombatSystem.resolve(tgt.pos, tgt.r);
      tgt.mesh.rotation.y = c.settRYaw + Math.PI;
      tgt.knockUp(0.36, 1.1);
    }

    FX.settRImpact(c.pos, c.rig.skinAccent, c.rig.skinTrim);
    eng.audio.sfx('settRLand');
    if (c === eng.player || (tgt && tgt === eng.player)) {
      eng.cam.shake = Math.max(eng.cam.shake, 0.65);
    }
    eng.float(c.pos, '대미 장식!', '#fbbf24');

    const lv = Math.max(1, c.settRLv);
    const baseDmg = 165 + 115 * lv + c.settBonusAd() * 1.15 + c.settRInitBonusHp * (0.38 + 0.1 * lv);
    const radius = 5.8;

    eng.units.forEach(u => {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
      const d = u.pos.distanceTo(c.pos);
      if (d <= radius + u.r) {
        const inner = u === tgt || d <= 3.1 + u.r;
        u.hit(inner ? baseDmg : baseDmg * 0.68, c);
        u.slowT = Math.max(u.slowT, 1.35);
      }
    });
  }

  static castSett(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    if (c.settWT > 0 || c.settRPhase !== null || c.dash) return false;
    const d = c.def;
    const normCD = ((d.cd[i] * (1 - 0.07 * (lv - 1))) * 100) / (100 + (c.cdr || 0));

    if (i === 0) {
      // Q: 주먹다짐 (AA 리셋 + 이속 +35% 1.5초 + 다음 2회 평타 대상 최대 체력 비례 추가 물리 피해)
      c.cd[0] = normCD;
      c.recall = 0;
      c.atkCD = 0;
      c.settQT = 4.0;
      c.settQLeft = 2;
      c.settQMsT = 1.5;
      c.an = { k: 'settQClap', t: 0, d: 0.25 };
      FX.settQBuff(c.pos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('settQ');
      return true;
    }

    if (i === 1) {
      // W: 강펀치 (모든 투지를 소모해 즉시 보호막 획득 + 0.75초 차징 후 중앙 고정 피해 / 외곽 물리 피해 강펀치)
      c.cd[1] = normCD;
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.amove = false;

      const spent = c.mp;
      c.mp = 0;
      c.settGritHoldT = 0;
      const shAmt = Math.max(55 + 20 * lv, spent);
      c.shield = Math.max(c.shield, shAmt);
      c.shT = 3.0;

      c.settWGritSpent = spent;
      c.settWLv = lv;
      c.settWDir.copy(dir);
      c.settWYaw = Math.atan2(dir.x, dir.z);
      c.mesh.rotation.y = c.settWYaw;
      c.settWT = 0.75;

      FX.settWTelegraph(c.pos, c.settWYaw, 0.75, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('settWCharge');
      if (spent >= c.maxmp * 0.45 && (c === eng.player || c.seenBy(eng.playerTeam))) {
        eng.float(c.pos, `투지 강펀치! (보호막 +${Math.round(shAmt)})`, '#fde047');
      }
      return true;
    }

    if (i === 2) {
      // E: 안면 강타 (전후방 적을 양쪽으로 끌어당겨 충돌 -> 양쪽 적중 시 1.0초 기절)
      c.cd[2] = normCD;
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'settE', t: 0, d: 0.32 };

      const dm = 50 + 22 * lv + c.ad * 0.6;
      const reach = 4.9;
      const halfW = 1.9;
      const rx = -dir.z;
      const rz = dir.x;
      const frontHits: Unit[] = [];
      const backHits: Unit[] = [];

      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const dx = u.pos.x - c.pos.x;
        const dz = u.pos.z - c.pos.z;
        const fwd = dx * dir.x + dz * dir.z;
        const side = Math.abs(dx * rx + dz * rz);
        if (Math.abs(fwd) <= reach + u.r && side <= halfW + u.r) {
          if (fwd >= 0) frontHits.push(u);
          else backHits.push(u);
        }
      });

      const doubleStun = frontHits.length > 0 && backHits.length > 0;
      const yaw = Math.atan2(dir.x, dir.z);
      FX.settEClap(c.pos, yaw, doubleStun, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('settE');

      const allHits = [...frontHits, ...backHits];
      allHits.forEach(u => {
        if (!u.alive) return;
        if (u.type !== 'tower' && u.type !== 'nexus') {
          const toCenter = c.pos.clone().sub(u.pos).setY(0);
          const distU = toCenter.length();
          if (distU > 1.2) {
            toCenter.normalize();
            const pull = Math.min(2.2, distU - 1.05);
            u.pos.addScaledVector(toCenter, pull);
            CombatSystem.resolve(u.pos, u.r);
          }
        }
        u.hit(dm, c);
        if (u.alive) {
          u.slowT = Math.max(u.slowT, 0.85);
          if (doubleStun) u.stun(1.0);
        }
      });

      if (doubleStun && (c === eng.player || c.seenBy(eng.playerTeam))) {
        eng.float(c.pos, '안면 강타! 양면 기절!', '#fde047');
      }
      return true;
    }

    if (i === 3) {
      // R: 대미 장식 (적 챔피언을 제압해 들어올린 뒤 전방으로 도약해 지면에 내리꽂음)
      let target: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!(u instanceof Champion) || !u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) continue;
        if (u.pos.distanceTo(c.pos) <= 4.6 + u.r) {
          const score = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (score < bestScore) {
            bestScore = score;
            target = u;
          }
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '사거리 내 적 챔피언 없음', '#f59e0b');
        return false;
      }

      c.cd[3] = normCD;
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.amove = false;

      const grabDir = target.pos.clone().sub(c.pos).setY(0);
      if (grabDir.lengthSq() > 0.01) grabDir.normalize();
      else grabDir.copy(dir);

      c.settRPhase = 'lift';
      c.settRT = 0.22;
      c.settRLv = lv;
      c.settRDir.copy(grabDir);
      c.settRYaw = Math.atan2(grabDir.x, grabDir.z);
      c.mesh.rotation.y = c.settRYaw;
      c.settRTarget = target;
      c.settRInitBonusHp = Math.max(0, target.settBonusHp(), target.maxhp - (target.def.hp + target.def.g[0] * (target.lvl - 1)));

      target.settGrabbedBy = c;
      target.dash = null;
      target.moveT = null;
      target.atkT = null;
      target.cancelRecall();
      target.stunT = Math.max(target.stunT, 0.9);
      c.an = { k: 'settRLift', t: 0, d: 0.22 };

      FX.settRLift(target.pos, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('settRGrab');
      return true;
    }

    return false;
  }

  static fireMfBulletTimeWave(c: Champion) {
    const eng = c.eng;
    const range = 14.5;
    const halfAngle = Math.PI * 0.17;
    const dmgBase = 52 + 26 * c.mfRLv + c.ad * 0.72 + c.ap * 0.2;
    const crit = c.cr > 0 && Math.random() < c.cr;
    const dm = crit ? dmgBase * 1.45 : dmgBase;

    FX.mfBulletTimeVolley(c.pos, c.mfRDir, range, halfAngle * 2, c.rig.skinAccent, c.rig.skinTrim);
    eng.audio.sfx('mfR');

    eng.units.forEach(u => {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
      const toU = u.pos.clone().sub(c.pos).setY(0);
      const dist = toU.length();
      if (dist > range + u.r || dist < 0.2) return;
      const dot = toU.divideScalar(dist).dot(c.mfRDir);
      if (dot >= Math.cos(halfAngle + 0.12)) {
        u.hit(dm, c);
      }
    });
  }

  static castMissFortune(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.mfRChannelT > 0) return false;
    const d = c.def;
    const sAcc = c.rig.skinAccent;
    const sTrim = c.rig.skinTrim;

    if (i === 0) {
      // Q: Double Up (한 발에 두 놈) — targets nearest enemy to aim within range 9.6
      let target: Unit | null = null;
      let bestScore = 1e9;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) return;
        if (u.pos.distanceTo(c.pos) <= 9.6 + u.r) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u.type === 'champ' ? 1.8 : 0);
          if (da < bestScore) {
            bestScore = da;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '사거리 내 대상 없음', '#fb7185');
        return false;
      }
      const tgt = target as Unit;
      const toTgt = tgt.pos.clone().sub(c.pos).setY(0);
      if (toTgt.lengthSq() > 0.001) toTgt.normalize();
      else toTgt.copy(dir);

      c.mp -= d.cost[0];
      c.cd[0] = (d.cd[0] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.face(toTgt, 1);
      c.an = { k: 'mfQ', t: 0, d: 0.24 };
      FX.mfMuzzleFlash(c.pos, c.mesh.rotation.y, true, sAcc, sTrim);
      FX.mfMuzzleFlash(c.pos, c.mesh.rotation.y, false, sAcc, sTrim);
      new MfQProj(eng, c, tgt, 40 + 25 * lv + c.ad * 1.0, lv);
      eng.audio.sfx('mfShot');
      return true;
    }

    if (i === 1) {
      // W: Strut (활보)
      c.mp -= d.cost[1];
      c.cd[1] = (d.cd[1] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.mfWT = 4.0;
      FX.mfStrutBurst(c.pos, sAcc, sTrim);
      eng.audio.sfx('mfW');
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '활보!', '#fb7185');
      }
      return true;
    }

    if (i === 2) {
      // E: Make It Rain (총알은 비를 타고)
      c.mp -= d.cost[2];
      c.cd[2] = (d.cd[2] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.face(dir, 1);
      c.an = { k: 'mfE', t: 0, d: 0.28 };
      const clampDist = Math.min(12.5, Math.max(0.5, dist));
      const zonePos = c.pos.clone().addScaledVector(dir, clampDist);
      new MfRainZone(eng, c, zonePos, lv);
      eng.audio.sfx('mfE');
      return true;
    }

    if (i === 3) {
      // R: Bullet Time (쌍권총 난사)
      c.mp -= d.cost[3];
      c.cd[3] = (d.cd[3] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.moveT = null;
      c.atkT = null;
      c.amove = false;
      c.mfRDir.copy(dir);
      c.face(dir, 1);
      c.mfRLv = lv;
      c.mfRChannelT = 2.3;
      c.mfRTicksLeft = 8;
      c.mfRTickCD = 0.04;
      c.an = { k: 'mfR', t: 0, d: 2.3 };
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '쌍권총 난사!', '#f43f5e');
      }
      return true;
    }

    return false;
  }

  static triggerLeblancSigil(u: Unit, src: Champion, eng: GameEngine) {
    if (!u.alive || u.lbSigilUntil <= eng.t || u.lbSigilSrc !== src) return;
    u.lbSigilUntil = -99;
    const isMimic = u.lbSigilIsMimic;
    u.lbSigilSrc = null;
    u.lbSigilIsMimic = false;
    const lv = isMimic ? Math.max(1, src.sl[3]) : Math.max(1, src.sl[0]);
    const basePop = isMimic
      ? (65 + 45 * lv + src.ap * 0.72) * 1.15
      : 55 + 30 * lv + src.ap * 0.55;
    u.hit(basePop, src, true);
    FX.lbSigilPop(
      u.pos,
      src.rig.skinAccent ?? (isMimic ? 0xf59e0b : 0xe879f9),
      isMimic,
    );
    eng.audio.sfx('lbQPop');
    if (src === eng.player || u.seenBy(eng.playerTeam)) {
      eng.float(u.pos, isMimic ? '모방 인장 폭발!' : '인장 폭발!', isMimic ? '#fbbf24' : '#f0abfc');
    }
  }

  static findTargetNearAim(c: Champion, aim: THREE.Vector3, maxRange: number): Unit | null {
    const eng = c.eng;
    let best: Unit | null = null;
    let bestAim = 1e9;
    for (const u of eng.units) {
      if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) continue;
      if (u.pos.distanceTo(c.pos) > maxRange + u.r) continue;
      const dAim = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u.type === 'champ' ? 1.4 : 0);
      if (dAim < bestAim) {
        bestAim = dAim;
        best = u;
      }
    }
    return best;
  }

  static castLeblanc(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    const d = c.def;
    const sAcc = c.rig.skinAccent ?? 0xe879f9;

    // W2 Return Recast (usable even mid-dash)
    if (i === 1 && c.lbWPadT > 0) {
      const elapsed = 4.0 - c.lbWPadT;
      c.cd[1] = Math.max(0.5, c.lbWFullCd - elapsed);
      c.dash = null;
      FX.lbClonePoof(c.pos, sAcc);
      c.pos.copy(c.lbWPadPos);
      CombatSystem.resolve(c.pos, c.r);
      c.moveT = null;
      c.cleanupLeblancPad(false);
      FX.ring(c.pos, 1.85, sAcc, 0.28);
      eng.audio.sfx('lbW');
      return true;
    }

    // Mimic W2 Return Recast
    if (i === 3 && c.lbRWPadT > 0) {
      const elapsed = 4.0 - c.lbRWPadT;
      c.cd[3] = Math.max(0.5, c.lbRWFullCd - elapsed);
      c.dash = null;
      FX.lbClonePoof(c.pos, 0xf59e0b);
      c.pos.copy(c.lbRWPadPos);
      CombatSystem.resolve(c.pos, c.r);
      c.moveT = null;
      c.cleanupLeblancPad(true);
      FX.ring(c.pos, 2.0, 0xf59e0b, 0.3);
      eng.audio.sfx('lbW');
      return true;
    }

    if (c.dash) return false;

    const castQ = (mimic: boolean): boolean => {
      const tgt = this.findTargetNearAim(c, aim, 9.6);
      if (!tgt) {
        if (c === eng.player) eng.float(c.pos, '대상 필요', '#e879f9');
        return false;
      }
      c.cancelRecall();
      c.face(tgt.pos.clone().sub(c.pos).setY(0), 1);
      c.an = { k: 'lbCast', t: 0, d: 0.25 };
      const rLv = Math.max(1, c.sl[3]);
      const baseDmg = mimic ? (75 + 45 * rLv + c.ap * 0.68) * 1.2 : 50 + 25 * lv + c.ap * 0.5;
      new LeblancOrbProj(eng, c, tgt, baseDmg, mimic ? rLv : lv, mimic);
      eng.audio.sfx('lbQ');
      return true;
    };

    const castW = (mimic: boolean): boolean => {
      c.cancelRecall();
      c.face(dir, 1);
      c.an = { k: 'lbCast', t: 0, d: 0.26 };
      const normCd = (d.cd[mimic ? 3 : 1] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      const padFx = buildLeblancPadMesh(mimic ? 0xf59e0b : sAcc, c.rig.skinTrim ?? 0xf59e0b, mimic);
      padFx.group.position.set(c.pos.x, 0.05, c.pos.z);
      eng.scene.add(padFx.group);
      if (mimic) {
        c.cleanupLeblancPad(true);
        c.lbRWPadPos.copy(c.pos);
        c.lbRWPadT = 4.0;
        c.lbRWFullCd = normCd;
        c.lbRWPadFx = padFx;
        c.cd[3] = 0.25;
      } else {
        c.cleanupLeblancPad(false);
        c.lbWPadPos.copy(c.pos);
        c.lbWPadT = 4.0;
        c.lbWFullCd = normCd;
        c.lbWPadFx = padFx;
        c.cd[1] = 0.25;
      }
      const dashDist = Math.min(8.5, Math.max(2.6, dist));
      const rLv = Math.max(1, c.sl[3]);
      const dmg = mimic ? (95 + 55 * rLv + c.ap * 0.85) * 1.15 : 60 + 35 * lv + c.ap * 0.65;
      c.dash = {
        dir: dir.clone(),
        sp: 25,
        left: dashDist,
        totalDist: dashDist,
        dmg,
        kind: mimic ? 'lbRW' : 'lbW',
        from: c.pos.clone(),
      };
      eng.audio.sfx('lbW');
      return true;
    };

    const castE = (mimic: boolean): boolean => {
      c.cancelRecall();
      c.face(dir, 1);
      c.an = { k: 'lbChain', t: 0, d: 0.28 };
      const rLv = Math.max(1, c.sl[3]);
      const initDmg = mimic ? (65 + 40 * rLv + c.ap * 0.55) : 40 + 20 * lv + c.ap * 0.35;
      const snapDmg = mimic ? (95 + 55 * rLv + c.ap * 0.85) : 65 + 35 * lv + c.ap * 0.65;
      new LeblancChainProj(eng, c, dir, initDmg, snapDmg, mimic);
      eng.audio.sfx('lbE');
      return true;
    };

    if (i === 0) {
      if (!castQ(false)) return false;
      c.mp -= d.cost[0];
      c.cd[0] = (d.cd[0] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.lbLastSkill = 0;
      return true;
    }

    if (i === 1) {
      c.mp -= d.cost[1];
      c.lbLastSkill = 1;
      return castW(false);
    }

    if (i === 2) {
      c.mp -= d.cost[2];
      c.cd[2] = (d.cd[2] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.lbLastSkill = 2;
      return castE(false);
    }

    if (i === 3) {
      const mimicked = c.lbLastSkill;
      if (mimicked === 0) {
        if (!castQ(true)) return false;
        c.cd[3] = (d.cd[3] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
        return true;
      }
      if (mimicked === 1) {
        return castW(true);
      }
      c.cd[3] = (d.cd[3] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      return castE(true);
    }

    return false;
  }

  static fireLucianCullingBolt(c: Champion, isRight: boolean) {
    const eng = c.eng;
    const sAcc = c.rig.skinAccent ?? 0x38bdf8;
    const dir = c.lucianRDir;
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    const startPos = c.pos
      .clone()
      .setY(1.32)
      .addScaledVector(dir, 0.72)
      .addScaledVector(perp, isRight ? 0.28 : -0.28);
    FX.lucianMuzzleFlash(startPos, dir, sAcc);
    const crit = c.cr > 0 && Math.random() < c.cr;
    const dmg = (26 + 14 * c.lucianRLv + c.ad * 0.24 + c.ap * 0.14) * (crit ? 1.35 : 1);
    new LucianRProj(eng, c, startPos, dir, dmg);
    if (c.lucianRTicksLeft % 2 === 0) {
      eng.audio.sfx('lucianR');
    }
  }

  static castLucian(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    const d = c.def;
    const sAcc = c.rig.skinAccent ?? 0x38bdf8;

    // Pressing R again cancels mobile Culling barrage early
    if (i === 3 && c.lucianRChannelT > 0) {
      c.lucianRChannelT = 0;
      c.lucianRTicksLeft = 0;
      c.an = null;
      return true;
    }

    if (c.dash) return false;

    if (i === 0) {
      // Q: Piercing Light (꿰뚫는 빛)
      const tgt = this.findTargetNearAim(c, aim, 7.8);
      if (!tgt) {
        if (c === eng.player) eng.float(c.pos, '대상 필요', '#38bdf8');
        return false;
      }
      c.mp -= d.cost[0];
      c.cd[0] = (d.cd[0] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      const beamDir = tgt.pos.clone().sub(c.pos).setY(0);
      if (beamDir.lengthSq() > 0.001) beamDir.normalize();
      else beamDir.copy(dir);
      c.face(beamDir, 1);
      c.lucianPassiveT = 3.5;
      c.an = { k: 'lucianQ', t: 0, d: 0.28 };
      const beamLen = 12.6;
      const origin = c.pos.clone();
      const beamEnd = origin.clone().addScaledVector(beamDir, beamLen);
      FX.lucianQTelegraph(origin, beamEnd, sAcc);
      eng.audio.sfx('lucianQ');
      eng.timers.push({
        t: 0.15,
        fn: () => {
          if (!c.alive) return;
          FX.lucianQBeam(origin, beamEnd, sAcc);
          const perp = new THREE.Vector3(-beamDir.z, 0, beamDir.x);
          const dm = 75 + 35 * lv + c.ad * 1.05;
          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            const rel = u.pos.clone().sub(origin);
            const fwd = rel.x * beamDir.x + rel.z * beamDir.z;
            const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
            if (fwd >= -0.3 && fwd <= beamLen + u.r && lat <= 1.15 + u.r) {
              u.hit(dm, c);
            }
          });
        },
      });
      return true;
    }

    if (i === 1) {
      // W: Ardent Blaze (타는 불길)
      c.mp -= d.cost[1];
      c.cd[1] = (d.cd[1] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.face(dir, 1);
      c.lucianPassiveT = 3.5;
      c.an = { k: 'lucianW', t: 0, d: 0.24 };
      new LucianWProj(eng, c, dir, 55 + 30 * lv + c.ap * 0.85);
      eng.audio.sfx('lucianW');
      return true;
    }

    if (i === 2) {
      // E: Relentless Pursuit (끈질긴 추격)
      c.mp -= d.cost[2];
      c.cd[2] = (d.cd[2] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.face(dir, 1);
      c.atkCD = 0;
      c.lucianPassiveT = 3.5;
      c.an = { k: 'lucianE', t: 0, d: 0.24 };
      const dashDist = Math.min(6.2, Math.max(2.6, dist));
      const dashEnd = c.pos.clone().addScaledVector(dir, dashDist);
      FX.lucianEDash(c.pos, dashEnd, sAcc);
      eng.audio.sfx('lucianE');
      c.dash = {
        dir: dir.clone(),
        sp: 26,
        left: dashDist,
        totalDist: dashDist,
        dmg: 0,
        kind: 'lucianE',
        from: c.pos.clone(),
      };
      return true;
    }

    if (i === 3) {
      // R: The Culling (빛의 심판 — 이동 가능한 집중 포화)
      c.mp -= d.cost[3];
      c.cd[3] = (d.cd[3] * (1 - 0.07 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.atkT = null;
      c.amove = false;
      c.lucianRDir.copy(dir);
      c.face(dir, 1);
      c.lucianRLv = lv;
      c.lucianRChannelT = 2.6;
      c.lucianRTicksLeft = 18;
      c.lucianRTickCD = 0.03;
      c.lucianPassiveT = 3.5;
      c.an = { k: 'lucianR', t: 0, d: 2.6 };
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '빛의 심판!', '#38bdf8');
      }
      return true;
    }

    return false;
  }

  static endYiMeditate(c: Champion) {
    c.yiWT = 0;
    c.yiWTickT = 0;
    c.yiWEarlyT = 0;
    if (c.an?.k === 'yiW') c.an = null;
  }

  static castMasterYi(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    _dir: THREE.Vector3,
    eng: GameEngine,
  ): boolean {
    const d = c.def;
    const sAcc = c.rig.skinAccent ?? 0x34d399;
    const sTrim = c.rig.skinTrim ?? 0xfacc15;

    // Pressing W again cancels Meditate channel early
    if (i === 1 && c.yiWT > 0) {
      SkillSystem.endYiMeditate(c);
      return true;
    }

    if (c.dash || c.yiQActiveT > 0) return false;

    if (i === 0) {
      // Q: Alpha Strike (일격 필살 — 지정 불가 고속 다단 베기)
      let primary: Unit | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || !u.seenBy(c.team)) continue;
        if (u.type === 'tower' || u.type === 'nexus') continue;
        if (u.pos.distanceTo(c.pos) > 9.6 + u.r) continue;
        const sc = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (u.type === 'champ' ? 1.5 : 0);
        if (sc < bestScore) {
          bestScore = sc;
          primary = u;
        }
      }
      if (!primary) {
        if (c === eng.player) eng.float(c.pos, '대상 필요', '#34d399');
        return false;
      }

      if (c.yiWT > 0) SkillSystem.endYiMeditate(c);
      c.mp -= d.cost[0];
      c.cd[0] = (d.cd[0] * (1 - 0.065 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.moveT = null;
      c.amove = false;
      c.atkT = primary;
      c.yiQActiveT = 0.56;
      c.an = { k: 'yiQ', t: 0, d: 0.56 };

      const startPos = c.pos.clone();
      FX.yiAlphaStart(startPos, sAcc, sTrim);
      eng.audio.sfx('yiQ');

      // Collect up to 3 secondary targets around primary (prioritizing champions)
      const extras: Unit[] = [];
      for (const u of eng.units) {
        if (
          u === primary ||
          !u.alive ||
          u.team === c.team ||
          !CombatSystem.ok(u) ||
          u.type === 'tower' ||
          u.type === 'nexus' ||
          !u.seenBy(c.team)
        ) {
          continue;
        }
        if (u.pos.distanceTo(primary.pos) <= 9.0 + u.r) {
          extras.push(u);
        }
      }
      extras.sort((a, b) => {
        const ca = a.type === 'champ' ? -4 : 0;
        const cb = b.type === 'champ' ? -4 : 0;
        return (a.pos.distanceTo(primary!.pos) + ca) - (b.pos.distanceTo(primary!.pos) + cb);
      });

      const strikes: { unit: Unit; ratio: number }[] = [{ unit: primary, ratio: 1.0 }];
      for (let s = 0; s < 3; s++) {
        if (s < extras.length) {
          strikes.push({ unit: extras[s], ratio: 1.0 });
        } else {
          strikes.push({ unit: primary, ratio: 0.34 });
        }
      }

      const prevPos = startPos.clone();
      const firstHitSet = new Set<Unit>();
      const baseQ = 38 + 34 * lv + c.ad * 0.65;
      const monBonus = 65 + 25 * lv;

      strikes.forEach((st, idx) => {
        eng.timers.push({
          t: 0.08 + idx * 0.12,
          fn: () => {
            if (!c.alive) return;
            let tgt: Unit | null = st.unit.alive && CombatSystem.ok(st.unit) ? st.unit : null;
            if (!tgt) {
              tgt = primary && primary.alive && CombatSystem.ok(primary) ? primary : CombatSystem.nearest(c, 10.5);
            }
            if (!tgt || tgt.type === 'tower' || tgt.type === 'nexus') return;

            const isFirst = !firstHitSet.has(tgt);
            firstHitSet.add(tgt);
            const crit = c.cr > 0 && Math.random() < c.cr;
            let dm = baseQ * st.ratio * (crit ? 1.55 : 1);
            if (isFirst && tgt.type === 'monster') dm += monBonus;

            const wujuOn = c.yiET > 0;
            const lvE = Math.max(1, c.sl[2]);
            const wujuDm = wujuOn ? (18 + 11 * lvE + c.ad * 0.34) * st.ratio : 0;

            FX.yiAlphaBlinkDash(prevPos, tgt.pos, sAcc, sTrim);
            FX.yiAlphaImpact(tgt.pos, crit, wujuOn, sAcc, sTrim);
            eng.audio.sfx('yiQHit');
            tgt.hit(dm, c, false);
            if (wujuDm > 0 && tgt.alive) {
              tgt.hit(wujuDm, c, false, 0, true);
            }
            prevPos.copy(tgt.pos);
          },
        });
      });

      eng.timers.push({
        t: 0.56,
        fn: () => {
          c.yiQActiveT = 0;
          if (!c.alive) return;
          const anchorUnit =
            primary && primary.alive ? primary : CombatSystem.nearest(c, 9.5);
          const anchorPos = anchorUnit ? anchorUnit.pos.clone() : prevPos.clone();
          const outDir = startPos.clone().sub(anchorPos).setY(0);
          if (outDir.lengthSq() < 0.01) {
            outDir.set(-Math.sin(c.mesh.rotation.y), 0, -Math.cos(c.mesh.rotation.y));
          } else {
            outDir.normalize();
          }
          const landPos = anchorPos.clone().addScaledVector(outDir, 1.45);
          const faceDir = anchorPos.clone().sub(landPos).setY(0);
          if (faceDir.lengthSq() < 0.01) faceDir.copy(outDir).negate();
          else faceDir.normalize();
          CombatSystem.resolveJumpLanding(landPos, faceDir, c.r);
          c.pos.copy(landPos);
          c.face(faceDir, 1);
          c.an = null;
          c.atkCD = 0;
          if (anchorUnit && anchorUnit.alive && CombatSystem.ok(anchorUnit)) {
            c.atkT = anchorUnit;
          }
          FX.yiAlphaFinish(c.pos, c.mesh.rotation.y, sAcc, sTrim);
        },
      });

      return true;
    }

    if (i === 1) {
      // W: Meditate (명상 — 잃은 체력 비례 회복 + 피해 감소 + 평캔 초기화)
      c.mp -= d.cost[1];
      c.cd[1] = (d.cd[1] * (1 - 0.06 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.moveT = null;
      c.atkT = null;
      c.amove = false;
      c.atkCD = 0;
      c.yiWT = 4.0;
      c.yiWEarlyT = 0.55;
      c.yiWTickT = 0.05;
      c.an = { k: 'yiW', t: 0, d: 4.0 };
      FX.yiMeditatePulse(c.pos, sAcc, sTrim);
      eng.audio.sfx('yiW');
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '명상', '#34d399');
      }
      return true;
    }

    if (i === 2) {
      // E: Wuju Style (우주류 검술 — 5초간 기본 공격 및 Q 추가 고정 피해)
      c.mp -= d.cost[2];
      c.cd[2] = (d.cd[2] * (1 - 0.06 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      if (c.yiWT > 0) SkillSystem.endYiMeditate(c);
      c.yiET = 5.0;
      c.an = { k: 'yiE', t: 0, d: 0.25 };
      FX.yiWujuIgnite(c.pos, c.mesh.rotation.y, sAcc, sTrim);
      eng.audio.sfx('yiE');
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '우주류 검술!', '#fde047');
      }
      return true;
    }

    if (i === 3) {
      // R: Highlander (최후의 전사 — 이속/공속 급증 + 둔화 면역 + 처치 시 연장 및 쿨감)
      c.mp -= d.cost[3];
      c.cd[3] = (d.cd[3] * (1 - 0.1 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      if (c.yiWT > 0) SkillSystem.endYiMeditate(c);
      c.yiRT = 7.0;
      c.slowT = 0;
      c.an = { k: 'yiR', t: 0, d: 0.36 };
      FX.yiHighlanderBurst(c.pos, false, sAcc, sTrim);
      eng.audio.sfx('yiR');
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '최후의 전사!', '#34d399');
      }
      return true;
    }

    return false;
  }

  static castLeeSin(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    const sAcc = c.rig.skinAccent ?? 0xf59e0b;
    const sTrim = c.rig.skinTrim ?? 0xef4444;
    const bonusAd = Math.max(0, c.ad - (d.ad + d.g[2] * (c.lvl - 1)));

    if (i === 0) {
      if (c.leeQMarkT > 0 && c.leeQMarkUnit && c.leeQMarkUnit.alive) {
        // Q2: Resonating Strike (공명의 일격 — 벽 관통 비행 발차기 + 잃은 체력 비례 피해)
        const tgt = c.leeQMarkUnit;
        const delta = tgt.pos.clone().sub(c.pos).setY(0);
        const dlen = delta.length();
        if (dlen > 17.5) {
          if (c === eng.player) eng.float(c.pos, '사거리 밖', '#fbbf24');
          return false;
        }
        const qLv = Math.max(1, c.leeQMarkLv);
        c.mp -= 25;
        c.leeQMarkT = 0;
        c.leeQMarkUnit = null;
        c.cd[0] = (d.cd[0] * (1 - 0.075 * (qLv - 1)) * 100) / (100 + (c.cdr || 0));
        c.cancelRecall();
        c.triggerLeeFlurry();
        const dashDir = dlen > 0.05 ? delta.divideScalar(dlen) : dir.clone();
        c.face(dashDir);
        const baseQ2 = 65 + 38 * qLv + bonusAd * 1.15;
        c.dash = {
          dir: dashDir,
          sp: 34,
          left: Math.max(0.4, dlen - 1.0),
          totalDist: Math.max(0.4, dlen - 1.0),
          dmg: baseQ2,
          kind: 'leeQ2',
          from: c.pos.clone(),
          target: tgt,
          targetPos: tgt.pos.clone(),
        };
        eng.audio.sfx('leeQ2');
        return true;
      }

      // Q1: Sonic Wave (음파 — 첫 적 명중 시 절대 시야 & 3초 표식)
      c.mp -= d.cost[0];
      c.cd[0] = (d.cd[0] * (1 - 0.075 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.face(dir);
      c.triggerLeeFlurry();
      c.an = { k: 'leeQ1', t: 0, d: 0.24 };
      const q1Dmg = 60 + 35 * lv + bonusAd * 1.15;
      new LeesinQProj(eng, c, dir, q1Dmg, lv);
      eng.audio.sfx('leeQ1');
      return true;
    }

    if (i === 1) {
      if (c.leeW2T > 0) {
        // W2: Iron Will (강철의 의지 — 4초간 모든 피해 흡혈)
        c.mp -= 25;
        const wLv = Math.max(1, c.leeW2Lv);
        c.leeW2T = 0;
        c.leeW2ActiveT = 4.0;
        c.cd[1] = (d.cd[1] * (1 - 0.065 * (wLv - 1)) * 100) / (100 + (c.cdr || 0));
        c.cancelRecall();
        c.triggerLeeFlurry();
        FX.leeIronWill(c.pos, sTrim, sAcc);
        eng.audio.sfx('leeW2');
        if (c === eng.player || c.seenBy(eng.playerTeam)) {
          eng.float(c.pos, '강철의 의지!', '#facc15');
        }
        return true;
      }

      // W1: Safeguard (방호 — 아군/와드 도약 또는 커서 위치 와드 즉시 설치 후 벽 넘기 와드 방호!)
      c.mp -= d.cost[1];
      c.leeW2T = 3.0;
      c.leeW2Lv = lv;
      c.cd[1] = 0.25;
      c.cancelRecall();
      c.triggerLeeFlurry();

      // Search nearby allied units or wards near aim first
      let allyTarget: Unit | null = null;
      let wardTarget: WardEntity | null = null;
      let bestScore = 3.2;

      for (const u of eng.units) {
        if (!u.alive || u === c || u.team !== c.team) continue;
        if (u.type !== 'champ' && u.type !== 'minion') continue;
        if (u.pos.distanceTo(c.pos) > 8.6) continue;
        const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
        if (da < bestScore) {
          bestScore = da;
          allyTarget = u;
        }
      }
      if (!allyTarget) {
        for (const wd of eng.wards) {
          if (wd.dead || wd.team !== c.team || wd.pos.distanceTo(c.pos) > 8.6) continue;
          const da = Math.hypot(wd.pos.x - aim.x, wd.pos.z - aim.z);
          if (da < bestScore) {
            bestScore = da;
            wardTarget = wd;
          }
        }
      }

      const shAmt = 65 + 45 * lv + c.ap * 0.8;
      c.shield = Math.max(c.shield, shAmt);
      c.shT = Math.max(c.shT, 2.0);

      let dashDest: THREE.Vector3;
      if (allyTarget) {
        dashDest = allyTarget.pos.clone();
        if (allyTarget instanceof Champion) {
          allyTarget.shield = Math.max(allyTarget.shield, shAmt);
          allyTarget.shT = Math.max(allyTarget.shT, 2.0);
        }
      } else if (wardTarget) {
        dashDest = wardTarget.pos.clone();
      } else {
        // Smart Ward-Hop: automatically plant an Ionian Ward at cursor & hop to it!
        const hopDist = Math.min(8.2, Math.max(1.2, dist));
        dashDest = c.pos.clone().addScaledVector(dir, hopDist);
        CombatSystem.resolveJumpLanding(dashDest, dir, 0.45);
        new WardEntity(eng, c, dashDest);
        FX.leeWardDrop(dashDest, sAcc);
      }

      const delta = dashDest.clone().sub(c.pos).setY(0);
      const dlen = delta.length();
      if (dlen > 0.35) {
        const wDir = delta.divideScalar(dlen);
        c.face(wDir);
        c.dash = {
          dir: wDir,
          sp: 30,
          left: dlen,
          totalDist: dlen,
          dmg: 0,
          kind: 'leeW1',
          from: c.pos.clone(),
          target: allyTarget ?? undefined,
          targetPos: dashDest,
        };
      } else {
        FX.leeSafeguardDash(c.pos, c.pos, sAcc, sTrim);
      }
      eng.audio.sfx('leeW1');
      return true;
    }

    if (i === 2) {
      if (c.leeE2T > 0) {
        // E2: Cripple (무력화 — 표식 적 대폭 둔화)
        const eLv = Math.max(1, c.leeE2Lv);
        c.mp -= 25;
        c.leeE2T = 0;
        c.cd[2] = (d.cd[2] * (1 - 0.06 * (eLv - 1)) * 100) / (100 + (c.cdr || 0));
        c.cancelRecall();
        c.triggerLeeFlurry();
        eng.audio.sfx('leeE2');
        eng.units.forEach(u => {
          if (u.alive && u.team !== c.team && u.leeEMarkUntil[c.team] > eng.t && u.pos.distanceTo(c.pos) <= 7.2 + u.r) {
            u.leeCrippleUntil = Math.max(u.leeCrippleUntil, eng.t + 3.0);
            u.slowT = Math.max(u.slowT, 3.0);
            u.leeEMarkUntil[c.team] = -99;
            FX.leeCripple(u.pos, sAcc, sTrim);
            if (u.seenBy(eng.playerTeam)) eng.float(u.pos, '무력화!', '#f59e0b');
          }
        });
        return true;
      }

      // E1: Tempest (폭풍 — 주변 마법 피해 + 절대 시야 표식)
      c.mp -= d.cost[2];
      c.leeE2T = 3.0;
      c.leeE2Lv = lv;
      c.cd[2] = 0.25;
      c.cancelRecall();
      c.triggerLeeFlurry();
      c.an = { k: 'leeE1', t: 0, d: 0.28 };
      const rad = 4.65;
      const dmg = 100 + 40 * lv + c.ad * 1.0;
      FX.leeTempest(c.pos, rad, sAcc, sTrim);
      eng.audio.sfx('leeE1');
      let hitMarked = false;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
          u.revealedByTeam[c.team] = Math.max(u.revealedByTeam[c.team], eng.t + 4.0);
          if (u.type !== 'tower' && u.type !== 'nexus') {
            u.leeEMarkUntil[c.team] = Math.max(u.leeEMarkUntil[c.team], eng.t + 3.2);
            hitMarked = true;
          }
          u.hit(dmg, c, true);
        }
      });
      if (!hitMarked) {
        c.leeE2T = 0;
        c.cd[2] = (d.cd[2] * (1 - 0.06 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      }
      return true;
    }

    if (i === 3) {
      // R: Dragon's Rage (용의 분노 — 강타 발차기 넉백 + 경로 적 충돌 에어본 & 최대체력 % 광역 피해!)
      let target: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (u instanceof Champion && u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= 4.9 + u.r && u.seenBy(c.team)) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (da < bestScore) {
            bestScore = da;
            target = u;
          }
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '적 챔피언 없음', '#f59e0b');
        return false;
      }

      c.cd[3] = (d.cd[3] * (1 - 0.14 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
      c.cancelRecall();
      c.triggerLeeFlurry();

      const kickDir = target.pos.clone().sub(c.pos).setY(0);
      if (kickDir.lengthSq() > 0.01) kickDir.normalize();
      else kickDir.copy(dir);

      c.face(kickDir);
      c.an = { k: 'leeR', t: 0, d: 0.34 };
      FX.leeDragonRageKick(c.pos, kickDir, sAcc, sTrim);
      eng.audio.sfx('leeR');
      if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.44);

      const baseR = 175 + 225 * lv + bonusAd * 1.9;
      const collDmg = baseR + target.maxhp * (0.12 + 0.03 * (lv - 1));
      target.hit(baseR, c);
      if (target.alive) {
        target.stun(0.75);
        target.knockUp(0.65, 1.35);
        target.leeKickKnock = {
          dir: kickDir,
          sp: 25,
          left: 10.5,
          src: c,
          collDmg,
          hitSet: new Set<Unit>([target]),
        };
      }
      return true;
    }

    return false;
  }

  static releaseViegoW(c: Champion, aim: THREE.Vector3, chargeT: number, eng: GameEngine): boolean {
    if (!c.alive || (!eng.applyingNetEvent && (c.sil > 0 || c.airborneT > 0 || c.stunT > 0 || c.dash))) return false;
    const dir = aim.clone().sub(c.pos).setY(0);
    if (dir.lengthSq() > 0.001) dir.normalize();
    else dir.set(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));

    const lv = Math.max(1, c.sl[1]);
    const d = c.def;
    const normCD = (d.cd[1] * (1 - 0.055 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    c.cd[1] = normCD;
    c.recall = 0;
    c.face(dir);
    c.moveT = null;
    c.an = { k: 'viegoW', t: 0, d: 0.32 };

    const ratio = Math.max(0, Math.min(1, chargeT / 1.0));
    const dashDist = 4.4;
    const endPos = c.pos.clone().addScaledVector(dir, dashDist);
    CombatSystem.resolveJumpLanding(endPos, dir, c.r);
    const actualDelta = endPos.clone().sub(c.pos).setY(0);
    const actualDist = Math.max(1.2, actualDelta.length());
    const actualDir = actualDelta.divideScalar(actualDist);

    c.dash = {
      dir: actualDir,
      sp: 24,
      left: actualDist,
      dmg: 0,
      kind: 'viegoW',
      from: c.pos.clone(),
    };

    const wDmg = 85 + 52 * lv + c.ap * 1.0 + c.ad * 0.35;
    const stunDur = 0.75 + ratio * 0.6;
    const projDist = 6.8 + ratio * 4.4;
    new ViegoWProj(eng, c, actualDir, wDmg, stunDur, projDist);
    eng.audio.sfx('viegoW');
    FX.ring(c.pos, 1.9, c.rig.skinAccent ?? 0x2dd4bf, 0.3);
    if (eng.netRole === 'host' && !eng.applyingNetEvent && c.netId) {
      eng.emitNetEvent({ kind: 'skill', srcId: c.netId, skillIdx: 1, x: aim.x, z: aim.z, holdT: chargeT, variant: 'viegoW' });
    }
    return true;
  }

  static castViego(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash || c.viegoPossessDashT > 0) return false;
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.065 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const sAcc = c.rig.skinAccent ?? 0x2dd4bf;
    const sTrim = c.rig.skinTrim ?? 0x99f6e4;

    if (i === 0) {
      // Q: 몰락한 왕의 검 (Blade of the Ruined King thrust + Mist Mark)
      c.cd[0] = normCD;
      c.recall = 0;
      c.face(dir);
      c.swing = 0.22;
      c.an = { k: 'viegoQ', t: 0, d: 0.28 };
      const qLen = 7.8;
      const qWidth = 1.55;
      FX.viegoQThrust(c.pos, Math.atan2(dir.x, dir.z), qLen, qWidth, sAcc, sTrim);
      eng.audio.sfx('viegoQ');

      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      const critScale = 1 + c.cr * 0.75;
      const dm = (35 + 22 * lv + c.ad * 0.78) * critScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos);
        const fwd = rel.x * dir.x + rel.z * dir.z;
        const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
        if (fwd >= -0.4 && fwd <= qLen + u.r && lat <= qWidth * 0.5 + u.r) {
          u.hit(dm, c, false);
          if (u.alive && u.type !== 'tower' && u.type !== 'nexus') {
            u.viegoMarkUntil[c.team] = Math.max(u.viegoMarkUntil[c.team], eng.t + 4.5);
          }
          FX.yasuoHitSparks(u.pos, c.cr > 0.25, sAcc);
        }
      });
      return true;
    }

    if (i === 1) {
      // W: 망령의 나락 (Quick tap / AI cast)
      return this.releaseViegoW(c, aim, c.ai ? 0.55 : 0.22, eng);
    }

    if (i === 2) {
      // E: 안개의 길 (Harrowed Path stealth/MS/AS Mist Zone)
      c.cd[2] = normCD;
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'viegoE', t: 0, d: 0.32 };
      const zoneCenter = c.pos.clone().addScaledVector(dir, 3.0);
      zoneCenter.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, zoneCenter.x));
      zoneCenter.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, zoneCenter.z));
      new ViegoMistZone(eng, c, zoneCenter);
      FX.viegoMistBurst(zoneCenter, 5.4, sAcc, sTrim);
      eng.audio.sfx('viegoE');
      c.viegoInMist = true;
      return true;
    }

    if (i === 3) {
      // R: 심장 파괴자 (Unstoppable blink slam + missing HP execute + Mist Mark)
      const wasFree = c.viegoFreeRT > 0;
      if (!wasFree) {
        c.cd[3] = normCD;
      }
      c.viegoFreeRT = 0;
      c.viegoPossessT = 0;
      c.viegoPossessName = null;
      c.recalc(false);

      c.recall = 0;
      c.face(dir);
      c.moveT = null;
      c.an = { k: 'viegoR', t: 0, d: 0.44 };

      const blinkDist = Math.min(8.4, Math.max(1.2, dist));
      const tp = c.pos.clone().addScaledVector(dir, blinkDist);
      CombatSystem.resolveJumpLanding(tp, dir, c.r);
      c.pos.copy(tp);

      const rad = 3.8;
      FX.viegoHeartbreaker(tp, rad, sAcc, sTrim);
      eng.audio.sfx('viegoR');
      if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.42);

      let lowestChamp: Champion | null = null;
      let lowestRatio = 2;
      let fallbackUnit: Unit | null = null;
      let fallbackDist = 1e9;
      for (const u of eng.units) {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) continue;
        const dU = u.pos.distanceTo(tp);
        if (dU > rad + u.r) continue;
        if (u instanceof Champion) {
          const ratio = u.hp / Math.max(1, u.maxhp);
          if (ratio < lowestRatio) {
            lowestRatio = ratio;
            lowestChamp = u;
          }
        } else if (u.type !== 'tower' && u.type !== 'nexus' && dU < fallbackDist) {
          fallbackDist = dU;
          fallbackUnit = u;
        }
      }
      const primary = lowestChamp ?? fallbackUnit;
      const knockDmg = 100 + 60 * lv + c.ad * 0.75;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || u === primary) return;
        if (u.pos.distanceTo(tp) <= rad + u.r && u.type !== 'tower' && u.type !== 'nexus') {
          u.hit(knockDmg, c, false);
          if (u.alive) {
            const away = u.pos.clone().sub(tp).setY(0);
            if (away.lengthSq() > 0.01) away.normalize();
            else away.copy(dir);
            u.pos.addScaledVector(away, 2.5);
            CombatSystem.resolve(u.pos, u.r);
            u.knockUp(0.35, 0.9);
          }
        }
      });
      if (primary && primary.alive) {
        const missPct = Math.max(0, Math.min(1, 1 - primary.hp / Math.max(1, primary.maxhp)));
        const execBonus = missPct * (0.14 + 0.04 * lv) * primary.maxhp;
        const baseR = (140 + 115 * lv + c.ad * 1.2) * (1 + c.cr * 0.8);
        primary.hit(baseR + execBonus, c, false);
        if (primary.alive) {
          primary.slowT = Math.max(primary.slowT, 1.5);
          primary.viegoMarkUntil[c.team] = Math.max(primary.viegoMarkUntil[c.team], eng.t + 4.5);
          if (primary instanceof Champion) {
            c.atkT = primary;
            c.atkCD = 0;
          }
        }
      }
      return true;
    }

    return false;
  }

  static castBlitzcrank(c: Champion, i: number, lv: number, dir: THREE.Vector3, eng: GameEngine): boolean {
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.08 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const sAcc = c.rig.skinAccent ?? 0x60a5fa;
    const sTrim = c.rig.skinTrim ?? 0xc4b5fd;

    if (i === 0) {
      // Q: 로켓 손 (Rocket Grab — fires Rocket Fist & pulls first enemy back to Blitzcrank!)
      if (c.dash || c.blitzQFlying) return false;
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.recall = 0;
      c.face(dir);
      c.moveT = null;
      c.an = { k: 'blitzQ', t: 0, d: 0.36 };
      const dmg = 105 + 45 * lv + c.ap * 1.2;
      new BlitzQProj(eng, c, dir, dmg);
      eng.audio.sfx('blitzQ');
      return true;
    }

    if (i === 1) {
      // W: 폭주 (Overdrive — strong MS + AS boost for 5s, followed by brief 1.25s slow)
      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;
      c.blitzWT = 5.0;
      c.blitzWSlowT = 0;
      c.an = { k: 'blitzW', t: 0, d: 0.3 };
      FX.blitzOverdrive(c.pos, sAcc, sTrim);
      eng.audio.sfx('blitzW');
      return true;
    }

    if (i === 2) {
      // E: 강철 주먹 (Power Fist — AA reset + next basic attack deals 200% AD & knocks up 1.0s)
      c.mp -= d.cost[2];
      c.cd[2] = normCD;
      c.recall = 0;
      c.blitzET = 5.0;
      c.atkCD = 0;
      FX.blitzPowerFist(c.pos, 0xfacc15, sAcc);
      eng.audio.sfx('blitzE');
      return true;
    }

    if (i === 3) {
      // R: 정전기장 (Static Field — shatters ALL enemy shields first, deals AoE magic damage & silences 0.75s)
      c.mp -= d.cost[3];
      c.cd[3] = normCD;
      c.recall = 0;
      c.an = { k: 'blitzR', t: 0, d: 0.38 };
      const rad = 6.0;
      FX.blitzStaticField(c.pos, rad, sAcc, sTrim);
      eng.audio.sfx('blitzR');
      if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.36);

      const dm = 275 + 125 * (lv - 1) + c.ap * 1.2;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= rad + u.r) {
          if (u.shield > 0) {
            u.shield = 0;
            u.shT = 0;
            if (u.seenBy(eng.playerTeam)) eng.float(u.pos, '보호막 파괴!', '#c4b5fd');
          }
          u.hit(dm, c, true);
          if (u.alive && u instanceof Champion) {
            u.sil = Math.max(u.sil, 0.75);
          }
        }
      });
      return true;
    }

    return false;
  }

  static castXinZhao(c: Champion, i: number, lv: number, aim: THREE.Vector3, dir: THREE.Vector3, eng: GameEngine): boolean {
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.08 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const sAcc = c.rig.skinAccent ?? 0x3b82f6;
    const sTrim = c.rig.skinTrim ?? 0xfacc15;

    if (i === 0) {
      // Q: 삼조격 (Three Talon Strike — AA reset, 3 empowered strikes reducing W/E/R CD by 1s & 3rd hit knocks up)
      c.mp -= d.cost[0];
      c.cd[0] = normCD;
      c.recall = 0;
      c.xinQLeft = 3;
      c.xinQT = 5.0;
      c.atkCD = 0;
      FX.ring(c.pos, 2.2, sTrim, 0.28);
      eng.audio.sfx('xinSlash1');
      return true;
    }

    if (i === 1) {
      // W: 풍전참뢰 (Wind Becomes Lightning — wide crescent slash + delayed piercing thrust that marks Challenge)
      if (c.dash) return false;
      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;
      c.face(dir);
      c.moveT = null;
      c.an = { k: 'xinW1', t: 0, d: 0.24 };

      const sweepDmg = 35 + 15 * lv + c.ad * 0.3;
      const sweepRad = 4.8;
      const cosHalf = Math.cos(Math.PI * 0.58);
      FX.xinSweep(c.pos, Math.atan2(dir.x, dir.z), true, false, sAcc, sTrim);
      eng.audio.sfx('xinW1');
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const du = rel.length();
        if (du <= sweepRad + u.r && (du < 0.8 || rel.divideScalar(du).dot(dir) >= cosHalf)) {
          u.hit(sweepDmg, c);
          if (u.alive) u.slowT = Math.max(u.slowT, 1.5);
        }
      });

      const origin = c.pos.clone();
      const thrustDir = dir.clone();
      const thrustDmg = 55 + 40 * lv + c.ad * 0.9 + c.ap * 0.6;
      const len = 11.5;
      const perp = new THREE.Vector3(-thrustDir.z, 0, thrustDir.x);

      eng.timers.push({
        t: 0.22,
        fn: () => {
          if (!c.alive) return;
          c.an = { k: 'xinW2', t: 0, d: 0.28 };
          FX.xinThrust(origin, thrustDir, len, sAcc, sTrim);
          eng.audio.sfx('xinW2');

          let challengeTgt: Unit | null = null;
          let maxChallengeDist = -1;
          let hitAny: Unit | null = null;

          eng.units.forEach(u => {
            if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
            const rel = u.pos.clone().sub(origin).setY(0);
            const fwd = rel.x * thrustDir.x + rel.z * thrustDir.z;
            const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
            if (fwd >= -0.4 && fwd <= len + u.r && lat <= 1.55 + u.r) {
              u.hit(thrustDmg, c);
              if (u.alive) {
                u.slowT = Math.max(u.slowT, 1.5);
                if ((u instanceof Champion || u instanceof Monster) && fwd > maxChallengeDist) {
                  maxChallengeDist = fwd;
                  challengeTgt = u;
                }
              }
              if (!hitAny) hitAny = u;
            }
          });

          if (hitAny) {
            const pBonus = c.triggerXinDetermination(hitAny);
            if (pBonus > 0 && (hitAny as Unit).alive) (hitAny as Unit).hit(pBonus, c);
          }
          if (challengeTgt) {
            const ct = challengeTgt as Unit;
            ct.xinChallengeUntil = eng.t + 3.2;
            ct.xinChallengeTeam = c.team;
            ct.revealedByTeam[c.team] = Math.max(ct.revealedByTeam[c.team], eng.t + 3.2);
            FX.ring(ct.pos, ct.r + 0.85, sTrim, 0.35);
            if (c === eng.player || ct.seenBy(eng.playerTeam)) eng.float(ct.pos, '도전!', '#facc15');
          }
        },
      });
      return true;
    }

    if (i === 2) {
      // E: 무쌍돌격 (Audacious Charge — 6.8u normal range, 11.2u range vs Challenged targets; grants 5s AS boost)
      if (c.dash) return false;
      let target: Unit | null = null;
      let bestScore = 1e9;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || u.type === 'tower' || u.type === 'nexus') return;
        if (!u.seenBy(c.team)) return;
        const isChallenged = u.xinChallengeTeam === c.team && u.xinChallengeUntil > eng.t;
        const maxRange = (isChallenged ? 11.2 : 6.8) + u.r;
        const dUnit = u.pos.distanceTo(c.pos);
        if (dUnit <= maxRange) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z) - (isChallenged ? 1.8 : 0);
          if (da < bestScore) {
            bestScore = da;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '사거리 내 대상 없음', '#60a5fa');
        return false;
      }
      const tgt = target as Unit;
      c.mp -= d.cost[2];
      c.cd[2] = normCD;
      c.recall = 0;
      const toTgt = tgt.pos.clone().sub(c.pos).setY(0);
      const dLen = Math.max(0.2, toTgt.length());
      const dashDir = toTgt.clone().divideScalar(dLen);
      c.face(dashDir);
      c.moveT = null;
      c.an = { k: 'xinE', t: 0, d: 0.28 };
      c.dash = {
        dir: dashDir,
        sp: 25,
        left: Math.max(0.4, dLen - 1.15),
        dmg: 50 + 25 * lv + c.ap * 0.6,
        kind: 'xinE',
        from: c.pos.clone(),
        target: tgt,
      };
      return true;
    }

    if (i === 3) {
      // R: 현월수호 (Crescent Guard — 360° sweep knocking back unchallenged foes & blocking outside attacks for 4.0s)
      c.mp -= d.cost[3];
      c.cd[3] = normCD;
      c.recall = 0;
      c.an = { k: 'xinR', t: 0, d: 0.38 };
      c.xinRT = 4.0;
      const rad = 5.2;
      FX.xinCrescentR(c.pos, rad, sAcc, sTrim);
      eng.audio.sfx('xinR');
      if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, 0.36);

      const baseDmg = 75 + 100 * (lv - 1) + c.ad * 1.0 + c.ap * 1.1;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const du = rel.length();
        if (du <= rad + u.r) {
          const pctBonus = u instanceof Monster ? Math.min(600, u.hp * 0.15) : u.hp * 0.15;
          u.hit(baseDmg + pctBonus, c);
          const isChallenged = u.xinChallengeTeam === c.team && u.xinChallengeUntil > eng.t;
          if (u.alive && !isChallenged && u.type !== 'tower' && u.type !== 'nexus') {
            const pushDir = du > 0.05 ? rel.divideScalar(du) : dir.clone();
            const pushTarget = c.pos.clone().addScaledVector(pushDir, 5.8 + u.r);
            CombatSystem.resolve(pushTarget, u.r);
            u.pos.copy(pushTarget);
            u.stun(0.65);
          }
        }
      });
      return true;
    }

    return false;
  }

  private static castAatrox(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.dash) return false;
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.08 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const sAcc = c.rig.skinAccent ?? 0xdc2626;
    const sTrim = c.rig.skinTrim ?? 0xf97316;

    if (i === 0) {
      // Q: 다르킨의 검 (3-cast combo with sweetspot knockups; E can reposition Q mid-swing!)
      const step = c.aatroxQT > 0 ? c.aatroxQStep : 0;
      c.recall = 0;
      c.face(dir);
      c.swing = 0.24;
      c.an = {
        k: step === 0 ? 'aatroxQ1' : step === 1 ? 'aatroxQ2' : 'aatroxQ3',
        t: 0,
        d: 0.4,
      };
      if (step === 0) {
        c.aatroxQStep = 1;
        c.aatroxQT = 4.0;
        c.cd[0] = 0.35;
      } else if (step === 1) {
        c.aatroxQStep = 2;
        c.aatroxQT = 4.0;
        c.cd[0] = 0.35;
      } else {
        c.aatroxQStep = 0;
        c.aatroxQT = 0;
        c.cd[0] = normCD;
      }
      eng.audio.sfx(step === 0 ? 'aatroxQ1' : step === 1 ? 'aatroxQ2' : 'aatroxQ3');

      const baseQ = 22 + 24 * lv + c.ad * (0.64 + 0.04 * lv);
      const qDmg = baseQ * (step === 0 ? 1.0 : step === 1 ? 1.25 : 1.5);
      const frozenDir = dir.clone();

      eng.timers.push({
        t: 0.18,
        fn: () => {
          if (!c.alive || c.stunT > 0 || c.airborneT > 0) return;
          const origin = c.pos.clone().setY(0);
          const perp = new THREE.Vector3(-frozenDir.z, 0, frozenDir.x);
          let hitSweet = false;

          if (step === 0) {
            FX.aatroxQ1(origin, frozenDir, sAcc, sTrim);
            eng.units.forEach(u => {
              if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
              const rel = u.pos.clone().sub(origin).setY(0);
              const fwd = rel.x * frozenDir.x + rel.z * frozenDir.z;
              const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
              if (fwd >= -0.4 && fwd <= 8.5 + u.r && lat <= 1.32 + u.r) {
                const sweet = fwd >= 4.95 - u.r * 0.4;
                const dm = qDmg * (sweet ? 1.6 : 1.0) * (u instanceof Minion ? 0.72 : 1.0);
                u.hit(dm, c);
                c.applyAatroxVamp(dm, u);
                if (sweet) {
                  hitSweet = true;
                  if (u.alive && u.type !== 'tower' && u.type !== 'nexus') u.knockUp(0.42, 1.35);
                }
              }
            });
          } else if (step === 1) {
            FX.aatroxQ2(origin, frozenDir, sAcc, sTrim);
            const cosLim = Math.cos(Math.PI * 0.44);
            eng.units.forEach(u => {
              if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
              const rel = u.pos.clone().sub(origin).setY(0);
              const du = rel.length();
              if (du <= 7.0 + u.r && (du < 0.35 || rel.clone().divideScalar(du).dot(frozenDir) >= cosLim)) {
                const sweet = du >= 4.05 - u.r * 0.35;
                const dm = qDmg * (sweet ? 1.6 : 1.0) * (u instanceof Minion ? 0.72 : 1.0);
                u.hit(dm, c);
                c.applyAatroxVamp(dm, u);
                if (sweet) {
                  hitSweet = true;
                  if (u.alive && u.type !== 'tower' && u.type !== 'nexus') u.knockUp(0.45, 1.45);
                }
              }
            });
          } else {
            const center = origin.clone().addScaledVector(frozenDir, 2.0);
            FX.aatroxQ3(center, sAcc, sTrim);
            eng.units.forEach(u => {
              if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
              const du = u.pos.distanceTo(center);
              if (du <= 4.8 + u.r) {
                const sweet = du <= 2.35 + u.r * 0.55;
                const dm = qDmg * (sweet ? 1.6 : 1.0) * (u instanceof Minion ? 0.75 : 1.0);
                u.hit(dm, c);
                c.applyAatroxVamp(dm, u);
                if (sweet) {
                  hitSweet = true;
                  if (u.alive && u.type !== 'tower' && u.type !== 'nexus') u.knockUp(0.55, 1.85);
                }
              }
            });
          }

          if (hitSweet) {
            c.reduceAatroxPassive(2.0);
            eng.audio.sfx('aatroxSweetspot');
            if (c === eng.player) eng.cam.shake = Math.max(eng.cam.shake, step === 2 ? 0.34 : 0.2);
          }
        },
      });
      return true;
    }

    if (i === 1) {
      // W: 지옥사슬 (Infernal Chains)
      c.cd[1] = normCD;
      c.recall = 0;
      c.face(dir);
      c.swing = 0.2;
      c.an = { k: 'aatroxW', t: 0, d: 0.28 };
      const dm = 35 + 15 * lv + c.ad * 0.45;
      new AatroxWProj(eng, c, dir, dm);
      eng.audio.sfx('aatroxWCast');
      return true;
    }

    if (i === 2) {
      // E: 파멸의 돌진 (Umbral Dash — wall-hopping dash + AA reset, usable during Q windup!)
      c.cd[2] = normCD;
      c.recall = 0;
      c.face(dir);
      c.atkCD = 0;
      const len = Math.max(1.8, Math.min(4.5, dist > 0.2 ? dist : 4.5));
      FX.ring(c.pos, 1.9, sAcc, 0.28);
      eng.audio.sfx('aatroxE');
      c.dash = {
        dir: dir.clone(),
        sp: 24.0,
        left: len,
        dmg: 0,
        kind: 'aatroxE',
        from: c.pos.clone(),
      };
      return true;
    }

    if (i === 3) {
      // R: 세계의 종결자 (World Ender — AD/MS/Heal amp, fears minions/monsters, halves E CD, extends on takedowns)
      c.cd[3] = normCD;
      c.recall = 0;
      c.aatroxRT = 10.0;
      c.cd[2] *= 0.5;
      c.an = { k: 'aatroxR', t: 0, d: 0.45 };
      c.recalc(false);
      FX.aatroxRTransform(c.pos, sAcc, sTrim);
      eng.audio.sfx('aatroxR');
      if (c === eng.player) {
        eng.cam.shake = Math.max(eng.cam.shake, 0.42);
        eng.float(c.pos, '세계의 종결자!', '#ef4444');
      }
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && (u instanceof Minion || u instanceof Monster) && u.pos.distanceTo(c.pos) <= 6.5 + u.r) {
          u.stun(1.5);
          const away = u.pos.clone().sub(c.pos).setY(0);
          if (away.lengthSq() > 0.01) {
            away.normalize();
            u.pos.addScaledVector(away, 1.4);
            CombatSystem.resolve(u.pos, u.r);
          }
        }
      });
      return true;
    }

    return false;
  }

  private static castKayn(
    c: Champion,
    i: number,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    if (c.kaynRActiveT > 0) {
      if (i === 3 && c.kaynRRecastLock <= 0) {
        c.finishKaynR(dir);
        return true;
      }
      return false;
    }
    if (c.dash) return false;
    const d = c.def;
    const normCD = (d.cd[i] * (1 - 0.08 * (lv - 1)) * 100) / (100 + (c.cdr || 0));
    const form = c.kaynForm;
    const isShadow = form === 'shadow';
    const isRhaast = form === 'rhaast';
    const bonusAd = Math.max(0, c.ad - d.ad);

    if (i === 0) {
      // Q: 살상돌격 (Reaping Slash)
      c.mp -= d.cost[0];
      c.cd[0] = normCD * (isRhaast ? 0.9 : 1);
      c.recall = 0;
      c.face(dir);
      c.an = { k: 'kaynQDash', t: 0, d: 0.24 };
      const dashDist = Math.max(2.6, Math.min(4.8, dist > 0.2 ? dist : 4.6));
      FX.kaynQSlash(c.pos, c.mesh.rotation.y, false, form, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('kaynQDash');
      c.dash = {
        dir: dir.clone(),
        sp: 22.0,
        left: dashDist,
        dmg: 55 + 22 * lv + bonusAd * 0.82,
        kind: 'kaynQ',
        from: c.pos.clone(),
        hitSet: new Set<Unit>(),
      };
      return true;
    }

    if (i === 1) {
      // W: 몰아치는 그림자 (Blade's Reach)
      c.mp -= d.cost[1];
      c.cd[1] = normCD;
      c.recall = 0;
      const wRange = isShadow ? 11.8 : 9.2;
      const wWidth = 1.68;
      const frozenOrigin = c.pos.clone().setY(0);
      const frozenDir = dir.clone();
      const dmg = 85 + 42 * lv + bonusAd * 1.2;

      if (!isShadow) {
        c.face(frozenDir);
        c.swing = 0.26;
        c.moveT = null;
        c.an = { k: 'kaynW', t: 0, d: 0.34 };
      }

      const executeW = () => {
        if (!c.alive || (!isShadow && (c.stunT > 0 || c.airborneT > 0))) return;
        const orig = isShadow ? frozenOrigin : c.pos.clone().setY(0);
        const perp = new THREE.Vector3(-frozenDir.z, 0, frozenDir.x);
        FX.kaynWStrike(orig, frozenDir, wRange, form, c.rig.skinAccent, c.rig.skinTrim);
        eng.audio.sfx(isRhaast ? 'kaynWKnockup' : 'kaynW');
        eng.units.forEach(u => {
          if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
          const rel = u.pos.clone().sub(orig).setY(0);
          const fwd = rel.x * frozenDir.x + rel.z * frozenDir.z;
          const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
          if (fwd >= -0.4 && fwd <= wRange + u.r && lat <= wWidth + u.r) {
            u.hit(dmg, c);
            c.applyKaynShadowBonus(u, dmg);
            c.applyKaynRhaastVamp(dmg, u);
            if (u.alive && u.type !== 'tower' && u.type !== 'nexus') {
              u.slowT = Math.max(u.slowT, 1.5);
              if (isRhaast) {
                u.knockUp(0.9, 2.05);
              }
            }
            FX.yasuoHitSparks(u.pos, isRhaast || isShadow, isShadow ? 0x38bdf8 : 0xef4444);
          }
        });
      };

      if (isShadow) {
        FX.kaynWStrike(frozenOrigin, frozenDir, wRange, 'shadow', c.rig.skinAccent, c.rig.skinTrim);
        eng.timers.push({ t: 0.14, fn: executeW });
      } else {
        eng.timers.push({ t: 0.22, fn: executeW });
      }
      return true;
    }

    if (i === 2) {
      // E: 그림자의 길 (Shadow Step — walk through terrain + heal on wall entry)
      c.mp -= d.cost[2];
      c.cd[2] = isShadow ? normCD * 0.65 : normCD;
      c.recall = 0;
      c.kaynET = isShadow ? 7.0 : 5.5;
      c.kaynEWallHealed = false;
      FX.kaynEShadowAura(c.pos, form, c.rig.skinAccent);
      eng.audio.sfx('kaynE');
      if (c === eng.player) eng.float(c.pos, '그림자의 길!', isShadow ? '#38bdf8' : isRhaast ? '#ef4444' : '#cbd5e1');
      return true;
    }

    if (i === 3) {
      // R: 그림자의 지배 (Umbral Trespass — infest recently damaged enemy champ)
      const rRange = isShadow ? 8.5 : 5.8;
      let best: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!(u instanceof Champion) || !u.alive || u.team === c.team || !CombatSystem.ok(u)) continue;
        const du = u.pos.distanceTo(c.pos);
        if (du > rRange + u.r) continue;
        const lastHitAt = u.hitBy.get(c) ?? -99;
        if (eng.t - lastHitAt > 5.5) continue;
        const sc = u.pos.distanceTo(aim) * 0.65 + du * 0.35;
        if (sc < bestScore) {
          bestScore = sc;
          best = u;
        }
      }
      if (!best) {
        if (c === eng.player) eng.float(c.pos, '최근 피해를 입힌 적 챔피언 필요!', '#fca5a5');
        return false;
      }
      c.mp -= d.cost[3];
      c.cd[3] = normCD;
      c.recall = 0;
      c.moveT = null;
      c.atkT = null;
      c.kaynET = 0;
      c.kaynEInWall = false;
      c.kaynRActiveT = 1.85;
      c.kaynRRecastLock = 0.28;
      c.kaynRTarget = best;
      c.pos.copy(best.pos);
      c.an = { k: 'kaynR', t: 0, d: 0.35 };
      FX.kaynRInfest(best.pos, false, dir, form, c.rig.skinAccent, c.rig.skinTrim);
      eng.audio.sfx('kaynREnter');
      return true;
    }

    return false;
  }

  static castSylasStolenUlt(
    c: Champion,
    stolen: ChampId,
    lv: number,
    aim: THREE.Vector3,
    dir: THREE.Vector3,
    dist: number,
    eng: GameEngine,
  ): boolean {
    c.recall = 0;
    c.face(dir);
    c.an = { k: 'sylasR', t: 0, d: 0.45 };
    const apScale = c.ap * 1.05 + c.ad * 0.45;
    const sAcc = c.rig.skinAccent;
    const sTrim = c.rig.skinTrim;

    if (stolen === 'yasuo') {
      let target: Champion | null = null;
      let bd = 1e9;
      eng.units.forEach(u => {
        if (u instanceof Champion && u.alive && u.team !== c.team && u.pos.distanceTo(c.pos) <= 13.5 && u.seenBy(c.team)) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (da < bd) {
            bd = da;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '적 챔피언 없음', '#c084fc');
        return false;
      }
      const tgt = target as Champion;
      const landPos = tgt.pos.clone().addScaledVector(dir, -1.6);
      CombatSystem.resolve(landPos, c.r);
      c.pos.copy(landPos);
      c.moveT = null;
      tgt.knockUp(1.0, 2.2);
      FX.yasuoUltSlash(tgt.pos, 0, sAcc, sTrim);
      FX.yasuoUltSlam(tgt.pos, sAcc, sTrim);
      eng.audio.sfx('r');
      const dm = 190 + 130 * lv + apScale;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tgt.pos) <= 4.5 + u.r) {
          u.hit(dm, c, true);
        }
      });
      return true;
    }

    if (stolen === 'yone') {
      const len = 12;
      const np = c.pos.clone().addScaledVector(dir, len);
      CombatSystem.resolve(np, c.r);
      FX.yoneUltRift(c.pos, np, sAcc, sTrim);
      eng.audio.sfx('r');
      const dm = 210 + 140 * lv + apScale;
      const origin = c.pos.clone();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(origin);
        const fwd = rel.x * dir.x + rel.z * dir.z;
        const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
        if (fwd >= 0 && fwd <= len + u.r && lat <= 2.4 + u.r) {
          u.hit(dm, c, true);
          u.knockUp(1.0, 2.1);
        }
      });
      c.pos.copy(np);
      c.moveT = null;
      return true;
    }

    if (stolen === 'diana') {
      const rad = 6.2;
      FX.dianaMoonfallPull(c.pos, rad, sAcc);
      eng.audio.sfx('r');
      const pulled: Unit[] = [];
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
          if (u.type !== 'tower' && u.type !== 'nexus') {
            u.pos.lerp(c.pos, 0.55);
            CombatSystem.resolve(u.pos, u.r);
            u.stun(0.75);
          }
          pulled.push(u);
        }
      });
      eng.timers.push({
        t: 0.72,
        fn: () => {
          FX.dianaMoonfallBoom(c.pos, rad, sAcc, sTrim);
          eng.audio.sfx('boom');
          const dm = (190 + 115 * lv + apScale) * (1 + Math.min(4, pulled.length) * 0.16);
          eng.units.forEach(u => {
            if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
              u.hit(dm, c, true);
            }
          });
        },
      });
      return true;
    }

    if (stolen === 'pyke') {
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 11.5));
      CombatSystem.resolve(tp, c.r);
      const thresh = 230 + 120 * lv + c.ap * 0.9;
      let hitChamp = false;
      let executedAny = false;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tp) <= 3.6 + u.r) {
          if (u instanceof Champion) hitChamp = true;
          if (u instanceof Champion && u.hp <= thresh) {
            executedAny = true;
            u.hit(u.hp + 999, c, false, 0, true);
          } else {
            u.hit(thresh * 0.7, c, true);
          }
        }
      });
      FX.pykeUltX(tp, executedAny, sAcc, sTrim);
      eng.audio.sfx('r');
      if (hitChamp) {
        c.pos.copy(tp);
        c.moveT = null;
      }
      return true;
    }

    if (stolen === 'akali') {
      const np = c.pos.clone().addScaledVector(dir, 9.5);
      CombatSystem.resolve(np, c.r);
      FX.akaliDashTrail(c.pos, np, sAcc ?? 0xf43f5e, sTrim ?? 0xe9d5ff);
      FX.akaliExecFinisher(np, Math.atan2(dir.x, dir.z), true, sAcc, sTrim);
      eng.audio.sfx('r');
      const origin = c.pos.clone();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x);
      const dm = 200 + 120 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(origin);
        const fwd = rel.x * dir.x + rel.z * dir.z;
        const lat = Math.abs(rel.x * perp.x + rel.z * perp.z);
        if (fwd >= -0.5 && fwd <= 10.2 && lat <= 2.3 + u.r) {
          const miss = Math.max(0, Math.min(1, 1 - u.hp / Math.max(1, u.maxhp)));
          u.hit(dm * (1 + miss * 0.9), c, true);
        }
      });
      c.pos.copy(np);
      c.moveT = null;
      return true;
    }

    if (stolen === 'mordekaiser') {
      const rad = 7.5;
      FX.mordeRealmCast(c.pos, c.pos, sAcc, sTrim);
      FX.ring(c.pos, rad, sTrim ?? sAcc ?? 0x5eead4, 0.65);
      eng.audio.sfx('mordeR');
      const dm = 210 + 120 * lv + apScale;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= rad + u.r) {
          u.hit(dm, c, true);
          u.slowT = Math.max(u.slowT, 2.5);
        }
      });
      return true;
    }

    if (stolen === 'garen') {
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 12));
      FX.garenJusticeSeal(tp, 0.9, sAcc, sTrim);
      eng.audio.sfx('r');
      eng.timers.push({
        t: 0.45,
        fn: () => {
          FX.ball(tp, 4.4, sAcc ?? 0xfacc15, 0.55);
          eng.audio.sfx('boom');
          const dm = 220 + 135 * lv + apScale;
          eng.units.forEach(u => {
            if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tp) <= 4.2 + u.r) {
              const miss = Math.max(0, Math.min(1, 1 - u.hp / Math.max(1, u.maxhp)));
              u.hit(dm * (1 + miss * 0.45), c, false, 0, true);
            }
          });
        },
      });
      return true;
    }

    if (stolen === 'volibear') {
      const tp = c.pos.clone().addScaledVector(dir, Math.min(dist, 8.8));
      CombatSystem.resolve(tp, c.r);
      c.pos.copy(tp);
      c.moveT = null;
      FX.voliStormbringerSlam(tp, 5.2, sAcc, sTrim);
      eng.audio.sfx('voliR');
      const dm = 220 + 135 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team) return;
        if (u instanceof Tower && u.type === 'tower' && !u.isInhib && u.pos.distanceTo(tp) <= 6.2 + u.r) {
          u.disabledT = Math.max(u.disabledT, 3.2);
          FX.towerDisableZap(u.pos, 3.2);
          eng.audio.sfx('towerDisabled');
          eng.float(u.pos, '포탑 무력화!', '#7dd3fc');
        } else if (CombatSystem.ok(u) && u.pos.distanceTo(tp) <= 5.2 + u.r) {
          u.hit(dm, c, true);
          u.slowT = Math.max(u.slowT, 1.5);
        }
      });
      return true;
    }

    if (stolen === 'zac') {
      c.zacRT = 3.0;
      c.zacRBounceCD = 0.02;
      c.zacBounceCount = 0;
      FX.ring(c.pos, 3.8, sAcc ?? 0x22c55e, 0.45);
      eng.audio.sfx('zacR');
      return true;
    }

    if (stolen === 'hecarim') {
      const chargeDist = Math.min(13.0, Math.max(4.5, dist));
      const endPos = c.pos.clone().addScaledVector(dir, chargeDist);
      CombatSystem.resolveJumpLanding(endPos, dir, c.r);
      const delta = endPos.clone().sub(c.pos).setY(0);
      const finalDist = Math.max(3.5, delta.length());
      const finalDir = delta.divideScalar(finalDist);
      FX.hecRCharge(c.pos, endPos, sAcc, sTrim);
      eng.audio.sfx('hecR');
      c.dash = {
        dir: finalDir,
        sp: 26,
        left: finalDist,
        totalDist: finalDist,
        dmg: 185 + 125 * lv + apScale,
        kind: 'hecarimR',
        from: c.pos.clone(),
        hitSet: new Set<Unit>(),
      };
      return true;
    }

    if (stolen === 'darius') {
      let target: Champion | null = null;
      let bd = 1e9;
      eng.units.forEach(u => {
        if (u instanceof Champion && u.alive && u.team !== c.team && u.seenBy(c.team) && u.pos.distanceTo(c.pos) <= 6.2 + u.r) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (da < bd) {
            bd = da;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '적 챔피언 없음', '#c084fc');
        return false;
      }
      const tgt = target as Champion;
      const toTgt = tgt.pos.clone().sub(c.pos).setY(0);
      const dLen = toTgt.length();
      const dashDir = dLen > 0.05 ? toTgt.clone().divideScalar(dLen) : dir.clone();
      c.face(dashDir);
      const landPos = tgt.pos.clone().addScaledVector(dashDir, -1.35);
      CombatSystem.resolve(landPos, c.r);
      c.pos.copy(landPos);
      c.moveT = null;
      FX.dariusRDunk(tgt.pos, 5, true, sAcc, sTrim);
      eng.audio.sfx('dariusR');
      const dm = 225 + 135 * lv + apScale;
      tgt.hit(dm, c, false, 0, true);
      return true;
    }

    if (stolen === 'pantheon') {
      const len = Math.max(5.5, Math.min(12.5, dist));
      const endPos = c.pos.clone().addScaledVector(dir, len);
      CombatSystem.resolveJumpLanding(endPos, dir, c.r);
      const startPos = c.pos.clone();
      FX.pantheonRCharge(startPos, sAcc, sTrim);
      FX.pantheonRImpact(startPos, endPos, sAcc, sTrim);
      eng.audio.sfx('panthRLand');
      c.pos.copy(endPos);
      c.moveT = null;
      const dm = 230 + 145 * lv + apScale;
      const seg = endPos.clone().sub(startPos).setY(0);
      const segLenSq = Math.max(0.1, seg.lengthSq());
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const toU = u.pos.clone().sub(startPos).setY(0);
        const tProj = Math.max(0, Math.min(1, (toU.x * seg.x + toU.z * seg.z) / segLenSq));
        const cx = startPos.x + seg.x * tProj;
        const cz = startPos.z + seg.z * tProj;
        const perpD = Math.hypot(u.pos.x - cx, u.pos.z - cz);
        const endD = u.pos.distanceTo(endPos);
        if (perpD <= 3.1 + u.r || endD <= 4.6 + u.r) {
          u.hit(endD <= 4.6 + u.r ? dm : dm * 0.72, c, true);
          u.slowT = Math.max(u.slowT, 2.2);
        }
      });
      return true;
    }

    if (stolen === 'sett') {
      let target: Champion | null = null;
      let bestScore = 1e9;
      eng.units.forEach(u => {
        if (u instanceof Champion && u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= 5.8) {
          const s = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (s < bestScore) {
            bestScore = s;
            target = u;
          }
        }
      });
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '적 챔피언 없음', '#c084fc');
        return false;
      }
      const tgt = target as Champion;
      const slamDir = tgt.pos.clone().sub(c.pos).setY(0);
      if (slamDir.lengthSq() > 0.01) slamDir.normalize();
      else slamDir.copy(dir);
      c.face(slamDir);
      const landPos = tgt.pos.clone().addScaledVector(slamDir, 5.2);
      CombatSystem.resolveJumpLanding(landPos, slamDir, c.r);
      c.pos.copy(landPos);
      tgt.pos.copy(landPos).addScaledVector(slamDir, 1.0);
      CombatSystem.resolve(tgt.pos, tgt.r);
      tgt.knockUp(0.4, 1.2);
      FX.settRImpact(landPos, sAcc, sTrim);
      eng.audio.sfx('settRLand');
      const dm = 215 + 125 * lv + apScale;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(landPos) <= 5.6 + u.r) {
          u.hit(u === tgt || u.pos.distanceTo(landPos) <= 3.0 + u.r ? dm : dm * 0.7, c, true);
          u.slowT = Math.max(u.slowT, 1.4);
        }
      });
      return true;
    }

    if (stolen === 'missfortune') {
      const range = 14.5;
      const halfAngle = Math.PI * 0.17;
      const waveDmg = 85 + 55 * lv + apScale * 0.5;
      for (let w = 0; w < 3; w++) {
        eng.timers.push({
          t: w * 0.25,
          fn: () => {
            if (!c.alive) return;
            FX.mfBulletTimeVolley(c.pos, dir, range, halfAngle * 2, sAcc, sTrim);
            eng.audio.sfx('mfR');
            eng.units.forEach(u => {
              if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
              const toU = u.pos.clone().sub(c.pos).setY(0);
              const dU = toU.length();
              if (dU <= range + u.r && dU > 0.2 && toU.divideScalar(dU).dot(dir) >= Math.cos(halfAngle + 0.12)) {
                u.hit(waveDmg, c, true);
              }
            });
          },
        });
      }
      return true;
    }

    if (stolen === 'leblanc') {
      const tp = c.pos.clone().addScaledVector(dir, Math.min(8.2, Math.max(2.6, dist)));
      CombatSystem.resolve(tp, c.r);
      FX.lbWDash(c.pos, tp, sAcc ?? 0xe879f9, true);
      eng.audio.sfx('lbW');
      c.pos.copy(tp);
      c.moveT = null;
      const dm = 215 + 130 * lv + apScale;
      eng.units.forEach(u => {
        if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tp) <= 3.6 + u.r) {
          u.hit(dm, c, true);
        }
      });
      return true;
    }

    if (stolen === 'lucian') {
      const bolts = 10;
      const boltDmg = 34 + 18 * lv + apScale * 0.2;
      for (let b = 0; b < bolts; b++) {
        eng.timers.push({
          t: b * 0.12,
          fn: () => {
            if (!c.alive) return;
            const perp = new THREE.Vector3(-dir.z, 0, dir.x);
            const start = c.pos
              .clone()
              .setY(1.32)
              .addScaledVector(dir, 0.72)
              .addScaledVector(perp, b % 2 ? 0.26 : -0.26);
            FX.lucianMuzzleFlash(start, dir, sAcc ?? 0x38bdf8);
            new LucianRProj(eng, c, start, dir, boltDmg);
            if (b % 2 === 0) eng.audio.sfx('lucianR');
          },
        });
      }
      return true;
    }

    if (stolen === 'masteryi') {
      c.yiRT = 7.0;
      c.slowT = 0;
      c.cd[0] *= 0.5;
      c.cd[1] *= 0.5;
      c.cd[2] *= 0.5;
      FX.yiHighlanderBurst(c.pos, false, sAcc ?? 0x34d399, sTrim ?? 0xfacc15);
      eng.audio.sfx('yiR');
      if (c === eng.player || c.seenBy(eng.playerTeam)) {
        eng.float(c.pos, '강탈: 최후의 전사!', '#34d399');
      }
      return true;
    }

    if (stolen === 'leesin') {
      let target: Champion | null = null;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (u instanceof Champion && u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= 5.1 + u.r && u.seenBy(c.team)) {
          const da = Math.hypot(u.pos.x - aim.x, u.pos.z - aim.z);
          if (da < bestScore) {
            bestScore = da;
            target = u;
          }
        }
      }
      if (!target) {
        if (c === eng.player) eng.float(c.pos, '적 챔피언 없음', '#c084fc');
        return false;
      }
      const kickDir = target.pos.clone().sub(c.pos).setY(0);
      if (kickDir.lengthSq() > 0.01) kickDir.normalize();
      else kickDir.copy(dir);
      c.face(kickDir);
      FX.leeDragonRageKick(c.pos, kickDir, sAcc ?? 0xc084fc, sTrim ?? 0xfef08a);
      eng.audio.sfx('leeR');
      const dm = 220 + 145 * lv + apScale;
      const collDmg = dm + target.maxhp * (0.12 + 0.03 * (lv - 1));
      target.hit(dm, c, true);
      if (target.alive) {
        target.stun(0.75);
        target.knockUp(0.65, 1.35);
        target.leeKickKnock = {
          dir: kickDir,
          sp: 25,
          left: 10.5,
          src: c,
          collDmg,
          hitSet: new Set<Unit>([target]),
        };
      }
      return true;
    }

    if (stolen === 'viego') {
      const blinkDist = Math.min(8.4, Math.max(1.5, dist));
      const tp = c.pos.clone().addScaledVector(dir, blinkDist);
      CombatSystem.resolveJumpLanding(tp, dir, c.r);
      c.pos.copy(tp);
      c.moveT = null;
      const rad = 3.8;
      FX.viegoHeartbreaker(tp, rad, sAcc ?? 0xc084fc, sTrim ?? 0xe9d5ff);
      eng.audio.sfx('viegoR');
      let lowestChamp: Champion | null = null;
      let lowestRatio = 2;
      for (const u of eng.units) {
        if (u instanceof Champion && u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(tp) <= rad + u.r) {
          const r = u.hp / Math.max(1, u.maxhp);
          if (r < lowestRatio) {
            lowestRatio = r;
            lowestChamp = u;
          }
        }
      }
      const dm = 210 + 135 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u) || u === lowestChamp) return;
        if (u.pos.distanceTo(tp) <= rad + u.r && u.type !== 'tower' && u.type !== 'nexus') {
          u.hit(dm * 0.65, c, true);
          const away = u.pos.clone().sub(tp).setY(0);
          if (away.lengthSq() > 0.01) away.normalize();
          else away.copy(dir);
          u.pos.addScaledVector(away, 2.4);
          CombatSystem.resolve(u.pos, u.r);
        }
      });
      if (lowestChamp && lowestChamp.alive) {
        const missPct = Math.max(0, Math.min(1, 1 - lowestChamp.hp / Math.max(1, lowestChamp.maxhp)));
        lowestChamp.hit(dm * (1 + missPct * 0.75), c, true);
        if (lowestChamp.alive) lowestChamp.slowT = Math.max(lowestChamp.slowT, 1.5);
      }
      return true;
    }

    if (stolen === 'blitzcrank') {
      const rad = 6.0;
      FX.blitzStaticField(c.pos, rad, sAcc ?? 0xc084fc, sTrim ?? 0xe9d5ff);
      eng.audio.sfx('blitzR');
      const dm = 265 + 125 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= rad + u.r) {
          if (u.shield > 0) {
            u.shield = 0;
            u.shT = 0;
          }
          u.hit(dm, c, true);
          if (u.alive && u instanceof Champion) u.sil = Math.max(u.sil, 0.75);
        }
      });
      return true;
    }

    if (stolen === 'xinzhao') {
      c.xinRT = 4.0;
      const rad = 5.2;
      FX.xinCrescentR(c.pos, rad, sAcc ?? 0xc084fc, sTrim ?? 0xfacc15);
      eng.audio.sfx('xinR');
      const dm = 215 + 125 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        const rel = u.pos.clone().sub(c.pos).setY(0);
        const du = rel.length();
        if (du <= rad + u.r) {
          u.hit(dm + (u instanceof Monster ? Math.min(500, u.hp * 0.12) : u.hp * 0.12), c);
          if (u.alive && u.type !== 'tower' && u.type !== 'nexus') {
            const pushDir = du > 0.05 ? rel.divideScalar(du) : dir.clone();
            const pushTarget = c.pos.clone().addScaledVector(pushDir, 5.7 + u.r);
            CombatSystem.resolve(pushTarget, u.r);
            u.pos.copy(pushTarget);
            u.stun(0.65);
          }
        }
      });
      return true;
    }

    if (stolen === 'aatrox') {
      FX.aatroxRTransform(c.pos, sAcc ?? 0xdc2626, sTrim ?? 0xf97316);
      eng.audio.sfx('aatroxR');
      c.msT = Math.max(c.msT, 3.5);
      const heal = 150 + 85 * lv + c.ap * 0.5;
      c.hp = Math.min(c.maxhp, c.hp + heal);
      if (c === eng.player) eng.float(c.pos, `세계의 종결자! +${Math.round(heal)}`, '#fca5a5');
      const dm = 220 + 115 * lv + apScale;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= 6.2 + u.r) {
          u.hit(dm, c, true);
          if (u.alive && u.type !== 'tower' && u.type !== 'nexus') u.stun(0.95);
        }
      });
      return true;
    }

    if (stolen === 'kayn') {
      FX.kaynRInfest(c.pos, true, dir, 'rhaast', sAcc ?? 0xc084fc, sTrim ?? 0xef4444);
      eng.audio.sfx('kaynRExit');
      const dm = 230 + 125 * lv + apScale;
      let totalHeal = 0;
      eng.units.forEach(u => {
        if (!u.alive || u.team === c.team || !CombatSystem.ok(u)) return;
        if (u.pos.distanceTo(c.pos) <= 5.8 + u.r) {
          u.hit(dm, c, true);
          if (u instanceof Champion) totalHeal += dm * 0.45;
        }
      });
      if (totalHeal > 0) c.hp = Math.min(c.maxhp, c.hp + totalHeal);
      return true;
    }

    // Mirror Sylas fallback: Arcane Chain Shockwave
    FX.sylasQDetonate(c.pos, sAcc, sTrim);
    FX.ring(c.pos, 6.2, sAcc ?? 0xc084fc, 0.55);
    eng.audio.sfx('boom');
    const dm = 220 + 125 * lv + apScale;
    eng.units.forEach(u => {
      if (u.alive && u.team !== c.team && CombatSystem.ok(u) && u.pos.distanceTo(c.pos) <= 6.2 + u.r) {
        u.hit(dm, c, true);
        u.knockUp(0.75, 1.5);
      }
    });
    return true;
  }
}

export class EnemyAISystem {
  static danger(c: Champion, p: THREE.Vector3) {
    const eng = c.eng;
    return eng.units.some(
      t =>
        t.type === 'tower' &&
        t.alive &&
        t.team !== c.team &&
        t.pos.distanceTo(p) < t.range + 1 &&
        !eng.units.some(m => m.type === 'minion' && m.alive && m.team === c.team && m.pos.distanceTo(t.pos) < t.range),
    );
  }

  static think(c: Champion, dt: number) {
    c.aiT -= dt;
    if (c.aiT > 0 || !c.alive || c.airborneT > 0 || c.stunT > 0 || c.fearT > 0 || c.zacECharging) return;
    const eng = c.eng;
    const D = c.diff;
    c.aiT = D.tick;

    for (let n = 0; n < 4; n++) {
      const o = [3, 0, 2, 1].find(i => SkillSystem.can(c, i));
      if (o == null) break;
      SkillSystem.learn(c, o);
    }

    const base = BASEP[c.team];
    const hr = c.hp / c.maxhp;
    const ab = c.pos.distanceTo(base) < 10;
    if (ab && c.gold >= 250) ItemSystem.autoBuy(c);

    // Count nearby ally/enemy champions for smarter tactical awareness
    let enemiesNear = 0;
    let alliesNear = 0;
    for (const u of eng.units) {
      if (!(u instanceof Champion) || !u.alive) continue;
      if (u.team !== c.team && u.seenBy(c.team) && u.pos.distanceTo(c.pos) <= 14.5) enemiesNear++;
      else if (u.team === c.team && u !== c && u.pos.distanceTo(c.pos) <= 14.5) alliesNear++;
    }

    if (c.retreat && ab && hr > 0.9) c.retreat = false;
    const outnumbered = enemiesNear >= alliesNear + 2 && hr < 0.72;
    if (!c.retreat && (hr < D.ret || outnumbered || (c.gold >= 1050 && ItemSystem.canBuy(c) && !ab))) {
      c.retreat = true;
    }
    if (c.retreat) {
      c.atkT = null;
      c.amove = false;
      const safeToRecall =
        enemiesNear === 0 &&
        c.pos.distanceTo(base) > 24 &&
        !eng.units.some(u => u.alive && u.team !== c.team && u.pos.distanceTo(c.pos) < 13);
      if (safeToRecall) {
        if (c.recall <= 0) {
          c.moveT = null;
          c.recall = 8;
        }
        return;
      }
      c.cancelRecall();
      c.moveT = eng.navNext(c.pos, base).clone();
      return;
    }
    if (c.recall > 0) {
      c.cancelRecall();
    }
    // Smooth turret safety exit with hysteresis so AI doesn't jitter at turret edge
    if (this.danger(c, c.pos)) {
      c.atkT = null;
      const safeDir = base.clone().sub(c.pos).setY(0).normalize();
      c.moveT = c.pos.clone().addScaledVector(safeDir, 8.5);
      return;
    }

    // Find nearest visible enemy champion (works for all 10 champions in 5v5!)
    let P: Champion | null = null;
    let pd = 1e9;
    for (const u of eng.units) {
      if (u instanceof Champion && u.alive && u.team !== c.team && u.seenBy(c.team)) {
        const d = c.pos.distanceTo(u.pos);
        if (d < pd) {
          pd = d;
          P = u;
        }
      }
    }
    const seen = !!P;
    if (P) SpellSystem.ai(c, P, pd, hr);

    const engageScoreOk =
      !!P &&
      (hr >= P.hp / P.maxhp - 0.12 || P.hp / P.maxhp < 0.34 || alliesNear > enemiesNear || D.aggr >= 1) &&
      (enemiesNear <= alliesNear + 1 || P.hp / P.maxhp < 0.28);

    if (
      P &&
      seen &&
      pd < (c.ranged ? 13.5 : 11.2) &&
      engageScoreOk &&
      !this.danger(c, P.pos) &&
      Math.random() < D.aggr + 0.38
    ) {
      const blockedByWall = CombatSystem.segBlockedByObs(c.pos, P.pos, 0.78);
      if (blockedByWall && pd > c.range + 0.5) {
        c.atkT = null;
        c.moveT = eng.navNext(c.pos, P.pos).clone();
      } else {
        c.atkT = P;
        c.moveT = null;
      }
      const sk = Math.random() < D.skill;
      if (c.def.id === 'yasuo') {
        if (sk && P.airborneT > 0 && pd < 14) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < (c.qStacks >= 2 ? 12 : 5)) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 6.5 && pd > 2.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 8 && hr < 0.7) SkillSystem.cast(c, 1, P.pos);
      } else if (c.def.id === 'yone') {
        if (c.eSpiritT > 0 && (hr < 0.35 || c.eSpiritT < 1.1 || pd > 11)) {
          SkillSystem.cast(c, 2, P.pos);
        } else {
          if (sk && pd < 11.5 && (P.hp / P.maxhp < 0.65 || hr > 0.6)) SkillSystem.cast(c, 3, P.pos);
          if (sk && c.eSpiritT <= 0 && pd < 9.5 && pd > 3.0) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd < (c.qStacks >= 2 ? 10 : 5.2)) SkillSystem.cast(c, 0, P.pos);
          if (sk && pd < 5.8) SkillSystem.cast(c, 1, P.pos);
        }
      } else if (c.def.id === 'diana') {
        const marked = P.moonlightUntil[c.team] > eng.t;
        if (sk && pd < 11.5) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 9.2 && (marked || P.hp / P.maxhp < 0.55)) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 4.5) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd < 5.8 && (P.hp / P.maxhp < 0.75 || hr < 0.65)) SkillSystem.cast(c, 3, P.pos);
      } else if (c.def.id === 'pyke') {
        if (sk && pd < 11.5 && P.hp <= c.pykeExecuteThreshold()) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 10.5) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 6.4) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 10 && (hr < 0.72 || c.pykeGreyHp > 60)) SkillSystem.cast(c, 1, P.pos);
      } else if (c.def.id === 'akali') {
        if (c.akaliEMarkT > 0 && c.akaliEMarkUnit === P && hr > 0.32) SkillSystem.cast(c, 2, P.pos);
        if (sk && c.akaliR2T > 0 && pd < 8.5 && (P.hp / P.maxhp < 0.55 || c.akaliR2T < 2.0)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 8.2 && c.akaliR2T <= 0 && (P.hp / P.maxhp < 0.75 || hr > 0.55)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 5.1) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 9.5 && c.akaliEMarkT <= 0 && c.mp >= 30) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 6.5 && (c.mp < 95 || hr < 0.65)) SkillSystem.cast(c, 1, P.pos);
      } else if (c.def.id === 'mordekaiser') {
        if (c.mordeWActiveT > 0 && hr < 0.45 && c.shield > 30) SkillSystem.cast(c, 1, c.pos);
        if (sk && pd < 8.5 && (P.hp / P.maxhp < 0.72 || hr < 0.65)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 9.0 && pd > 2.8) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 5.5) SkillSystem.cast(c, 0, P.pos);
        if (sk && c.mordeWActiveT <= 0 && pd < 6.0 && (hr < 0.72 || c.mp >= 60)) SkillSystem.cast(c, 1, c.pos);
      } else if (c.def.id === 'sylas') {
        if (c.sylasE2T > 0 && pd < 9.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && c.sylasStolenId && pd < 9.0) SkillSystem.cast(c, 3, P.pos);
        if (sk && !c.sylasStolenId && pd < 10.0 && (P.hp / P.maxhp < 0.78 || hr < 0.7)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 6.0 && hr < 0.75) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd < 8.0) SkillSystem.cast(c, 0, P.pos);
        if (sk && c.sylasE2T <= 0 && pd < 9.5 && pd > 3.2) SkillSystem.cast(c, 2, P.pos);
      } else if (c.def.id === 'volibear') {
        if (sk && pd < 8.8 && (P.hp / P.maxhp < 0.7 || hr < 0.65)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 9.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 8.5 && pd > 2.2) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 4.6) SkillSystem.cast(c, 1, P.pos);
      } else if (c.def.id === 'zac') {
        if (sk && pd < 11.8 && pd > 3.2) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 7.2) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 3.6) SkillSystem.cast(c, 1, c.pos);
        if (sk && pd < 4.5 && (P.hp / P.maxhp < 0.72 || hr < 0.68)) SkillSystem.cast(c, 3, P.pos);
      } else if (c.def.id === 'hecarim') {
        if (sk && pd < 12.5 && (P.hp / P.maxhp < 0.72 || hr < 0.68)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 10.5 && pd > 2.2) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 4.8) SkillSystem.cast(c, 1, c.pos);
        if (sk && pd < 4.0) SkillSystem.cast(c, 0, P.pos);
      } else if (c.def.id === 'darius') {
        const stacks = P.dariusBleedStacks;
        const rKill = c.sl[3] > 0 && P.hp <= c.dariusRDamage(P) * 1.05;
        if (sk && pd < 5.6 && (rKill || (stacks >= 5 && P.hp / P.maxhp < 0.65))) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 6.0 && pd > 2.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 3.2) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd < 4.6) SkillSystem.cast(c, 0, P.pos);
      } else if (c.def.id === 'pantheon') {
        if (c.panthRPhase === null && c.panthET <= 0) {
          if (sk && pd > 10.5 && pd < 25.0 && (P.hp / P.maxhp < 0.68 || hr > 0.7)) SkillSystem.cast(c, 3, P.pos);
          if (sk && pd <= 6.8) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd <= 11.5) SkillSystem.cast(c, 0, P.pos);
          if (sk && pd <= 4.6 && (hr < 0.74 || P.hp / P.maxhp > 0.35)) SkillSystem.cast(c, 2, P.pos);
        }
      } else if (c.def.id === 'sett') {
        if (c.settWT <= 0 && c.settRPhase === null) {
          if (sk && pd <= 4.6 && (hr > 0.5 || P.hp / P.maxhp < 0.65)) SkillSystem.cast(c, 3, P.pos);
          if (sk && pd <= 4.8) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd <= 7.2 && (c.mp >= c.maxmp * 0.42 || hr < 0.48)) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd <= 5.5) SkillSystem.cast(c, 0, P.pos);
        }
      } else if (c.def.id === 'missfortune') {
        if (c.mfRChannelT <= 0) {
          if (sk && pd < 12.2) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd < 9.4) SkillSystem.cast(c, 0, P.pos);
          if (sk && pd < 9.5) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd > 3.6 && pd < 13.0 && (P.hp / P.maxhp < 0.78 || enemiesNear >= 2)) {
            SkillSystem.cast(c, 3, P.pos);
          }
        }
      } else if (c.def.id === 'leblanc') {
        if (c.lbWPadT > 0 && (hr < 0.42 || c.lbWPadT < 0.65)) {
          SkillSystem.cast(c, 1, c.pos);
        } else if (c.lbRWPadT > 0 && (hr < 0.42 || c.lbRWPadT < 0.65)) {
          SkillSystem.cast(c, 3, c.pos);
        } else {
          if (sk && pd < 9.5) SkillSystem.cast(c, 0, P.pos);
          if (sk && pd < 8.4 && hr > 0.45) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd < 10.4 && P.hp / P.maxhp < 0.78) SkillSystem.cast(c, 3, P.pos);
          if (sk && pd < 10.2) SkillSystem.cast(c, 2, P.pos);
        }
      } else if (c.def.id === 'lucian') {
        if (c.lucianRChannelT <= 0) {
          if (sk && pd < 7.6) SkillSystem.cast(c, 0, P.pos);
          if (sk && pd < 10.0) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd < 10.5 && c.lucianPassiveT <= 0 && (pd > 5.0 || hr > 0.5)) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd > 4.2 && pd < 12.8 && (P.hp / P.maxhp < 0.72 || hr > 0.55)) {
            SkillSystem.cast(c, 3, P.pos);
          }
        }
      } else if (c.def.id === 'masteryi') {
        if (c.yiWT > 0 && hr > 0.75) {
          SkillSystem.cast(c, 1, c.pos);
        } else if (c.yiWT <= 0) {
          if (sk && pd < 10.5 && (P.hp / P.maxhp < 0.8 || hr > 0.5)) SkillSystem.cast(c, 3, P.pos);
          if (sk && pd < 4.8) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd < 8.6) SkillSystem.cast(c, 0, P.pos);
          if (sk && hr < 0.36 && c.cd[0] > 1.5 && pd < 5.5) SkillSystem.cast(c, 1, c.pos);
        }
      } else if (c.def.id === 'leesin') {
        if (c.leeQMarkT > 0 && c.leeQMarkUnit === P && pd < 15.5) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 4.7 && (P.hp / P.maxhp < 0.65 || enemiesNear >= 2 || hr < 0.45)) SkillSystem.cast(c, 3, P.pos);
        if (sk && c.leeQMarkT <= 0 && pd < 12.2) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 4.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && c.leeE2T > 0 && pd < 6.4) SkillSystem.cast(c, 2, P.pos);
        if (sk && (hr < 0.65 || pd > 4.2) && pd < 8.0) SkillSystem.cast(c, 1, P.pos);
        if (sk && c.leeW2T > 0 && hr < 0.85) SkillSystem.cast(c, 1, c.pos);
      } else if (c.def.id === 'viego') {
        if (c.viegoFreeRT > 0 && pd < 8.4) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 8.4 && (P.hp / P.maxhp < 0.58 || enemiesNear >= 2)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 9.5 && c.cd[2] <= 0) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 9.2 && pd > 1.8) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd < 7.6) SkillSystem.cast(c, 0, P.pos);
      } else if (c.def.id === 'blitzcrank') {
        if (sk && pd < 9.5 && pd > 3.2) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd < 12.5 && pd > 2.2) {
          // Check minion block on Q line of fire before hooking!
          const toP = P.pos.clone().sub(c.pos).setY(0);
          const dLen = Math.max(0.1, toP.length());
          const qDir = toP.divideScalar(dLen);
          const minionBlock = eng.units.some(m => {
            if (!(m instanceof Minion) || !m.alive || m.team === c.team) return false;
            const rel = m.pos.clone().sub(c.pos).setY(0);
            const proj = rel.x * qDir.x + rel.z * qDir.z;
            if (proj <= 0 || proj >= dLen) return false;
            const px = c.pos.x + qDir.x * proj;
            const pz = c.pos.z + qDir.z * proj;
            return Math.hypot(m.pos.x - px, m.pos.z - pz) <= 1.05 + m.r;
          });
          if (!minionBlock) SkillSystem.cast(c, 0, P.pos);
        }
        if (sk && pd <= 4.2) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd <= 5.5 && (P.shield > 30 || P.hp / P.maxhp < 0.68 || enemiesNear >= 2)) {
          SkillSystem.cast(c, 3, c.pos);
        }
      } else if (c.def.id === 'xinzhao') {
        const isChallenged = P.xinChallengeTeam === c.team && P.xinChallengeUntil > eng.t;
        if (sk && pd < 11.2) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd <= (isChallenged ? 11.2 : 6.8)) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd <= 3.6) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd <= 5.2 && (enemiesNear >= 2 || hr < 0.52 || P.hp / P.maxhp < 0.45)) SkillSystem.cast(c, 3, P.pos);
      } else if (c.def.id === 'aatrox') {
        const qRange = c.aatroxQT > 0 && c.aatroxQStep === 2 ? 4.8 : c.aatroxQT > 0 && c.aatroxQStep === 1 ? 7.0 : 8.4;
        if (sk && pd < 10.5 && pd > 2.4) SkillSystem.cast(c, 1, P.pos);
        if (sk && pd <= qRange) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd > 3.5 && pd < 8.5) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd <= 7.0 && (enemiesNear >= 2 || hr < 0.62 || P.hp / P.maxhp < 0.5)) SkillSystem.cast(c, 3, P.pos);
      } else if (c.def.id === 'kayn') {
        if (c.kaynRActiveT > 0 && c.kaynRRecastLock <= 0 && (c.kaynRActiveT < 0.45 || P.hp / P.maxhp < 0.32)) {
          SkillSystem.cast(c, 3, P.pos);
        } else if (c.kaynRActiveT <= 0) {
          const wRange = c.kaynForm === 'shadow' ? 11.4 : 8.8;
          const rRange = c.kaynForm === 'shadow' ? 8.2 : 5.6;
          if (sk && pd <= wRange) SkillSystem.cast(c, 1, P.pos);
          if (sk && pd <= 5.2) SkillSystem.cast(c, 0, P.pos);
          if (sk && (pd > 6.5 || hr < 0.55) && c.kaynET <= 0) SkillSystem.cast(c, 2, P.pos);
          if (sk && pd <= rRange && (hr < 0.48 || P.hp / P.maxhp < 0.45 || enemiesNear >= 2)) SkillSystem.cast(c, 3, P.pos);
        }
      } else {
        if (sk && pd < 9) SkillSystem.cast(c, 0, P.pos);
        if (sk && pd < 12 && (P.hp < 350 + c.ad * 1.5 || P.hp / P.maxhp < 0.45)) SkillSystem.cast(c, 3, P.pos);
        if (sk && pd < 4) SkillSystem.cast(c, 2, P.pos);
        if (sk && pd < 9 && hr < 0.8) SkillSystem.cast(c, 1, P.pos);
      }
      return;
    }

    if (c.def.id === 'viego' && c.viegoPossessDashT <= 0 && !c.dash) {
      let bestSoul: ViegoSoulEntity | null = null;
      let soulD = 9.5;
      for (const s of eng.viegoSouls) {
        if (s.dead || s.ownerTeam !== c.team || this.danger(c, s.pos)) continue;
        const dS = c.pos.distanceTo(s.pos);
        if (dS < soulD) {
          soulD = dS;
          bestSoul = s;
        }
      }
      if (bestSoul) {
        c.atkT = null;
        c.moveT = eng.navNext(c.pos, bestSoul.pos).clone();
        return;
      }
    }

    // Jungler AI (roleIdx === 1): uses Jungle Corridor NavGraph so they never get stuck behind camp pit walls!
    if (c.roleIdx === 1) {
      if (P && seen && pd < 18 && !this.danger(c, P.pos) && (hr > 0.58 || P.hp / P.maxhp < 0.55)) {
        if (CombatSystem.segBlockedByObs(c.pos, P.pos, 0.78) && pd > c.range + 0.8) {
          c.atkT = null;
          c.moveT = eng.navNext(c.pos, P.pos).clone();
        } else {
          c.atkT = P;
          c.moveT = null;
        }
        if (pd < 8.5 && Math.random() < D.skill) SkillSystem.cast(c, 0, P.pos);
        if (pd < 8.5 && Math.random() < D.skill) SkillSystem.cast(c, 2, P.pos);
        return;
      }

      let bestMob: Monster | null = null;
      let bestDist = 1e9;
      let bestScore = 1e9;
      for (const u of eng.units) {
        if (!(u instanceof Monster) || !u.alive) continue;
        if (u.key === 'dragon' && (c.lvl < 5 || enemiesNear > alliesNear)) continue;
        const onOwnHalf = c.team === 0 ? u.pos.z >= u.pos.x - 12 : u.pos.z <= u.pos.x + 12;
        if (!onOwnHalf && u.key !== 'crab' && u.key !== 'dragon') continue;
        const d = c.pos.distanceTo(u.pos);
        const wallPenalty = CombatSystem.segBlockedByObs(c.pos, u.pos, 0.78) ? 7.5 : 0;
        const sizeBias = u.key === 'blue' || u.key === 'red' ? -3.0 : u.key === 'dragon' ? -4.5 : 0;
        const sc = d + wallPenalty + sizeBias;
        if (sc < bestScore) {
          bestScore = sc;
          bestDist = d;
          bestMob = u;
        }
      }
      if (bestMob) {
        const smiteIdx = c.spells.indexOf(8);
        if (bestDist < 5.8 && smiteIdx >= 0 && c.scd[smiteIdx] <= 0) {
          const smiteDmg = c.petStacks >= 40 ? 1200 : c.petStacks >= 20 ? 900 : 600;
          if (bestMob.hp <= smiteDmg) {
            SpellSystem.cast(c, smiteIdx, bestMob.pos);
          }
        }

        // Route around pit walls via corridor NavGraph instead of walking straight into curved camp backs!
        const mobBlocked = bestDist > c.range + 1.4 && CombatSystem.segBlockedByObs(c.pos, bestMob.pos, 0.78);
        if (mobBlocked) {
          c.atkT = null;
          c.moveT = eng.navNext(c.pos, bestMob.pos).clone();
        } else {
          c.atkT = bestMob;
          c.moveT = null;
          if (bestDist < 5.8 && Math.random() < D.skill) {
            if (c.def.id === 'masteryi') {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 2, bestMob.pos);
              if (hr < 0.42 && c.cd[0] > 1.5) SkillSystem.cast(c, 1, bestMob.pos);
            } else if (c.def.id === 'leesin') {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 2, bestMob.pos);
              if (hr < 0.72 || c.leeW2T > 0) SkillSystem.cast(c, 1, bestMob.pos);
            } else if (c.def.id === 'viego') {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 1, bestMob.pos);
              SkillSystem.cast(c, 2, bestMob.pos);
            } else if (c.def.id === 'blitzcrank') {
              SkillSystem.cast(c, 1, bestMob.pos);
              SkillSystem.cast(c, 2, bestMob.pos);
            } else if (c.def.id === 'xinzhao') {
              SkillSystem.cast(c, 1, bestMob.pos);
              SkillSystem.cast(c, 2, bestMob.pos);
              SkillSystem.cast(c, 0, bestMob.pos);
            } else if (c.def.id === 'aatrox') {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 1, bestMob.pos);
              if (bestDist > 2.8) SkillSystem.cast(c, 2, bestMob.pos);
            } else if (c.def.id === 'kayn') {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 1, bestMob.pos);
              if (hr < 0.65 && c.kaynET <= 0) SkillSystem.cast(c, 2, bestMob.pos);
            } else {
              SkillSystem.cast(c, 0, bestMob.pos);
              SkillSystem.cast(c, 1, bestMob.pos);
            }
          }
        }
        return;
      }
      if (eng.t < 54) {
        const guard = c.team === 0 ? V(-25.5 * MAP_SCALE, 0, -5.5 * MAP_SCALE) : V(25.5 * MAP_SCALE, 0, 5.5 * MAP_SCALE);
        c.atkT = null;
        const target = guard.add(V(Math.sin(eng.t * 1.1) * 1.5, 0, Math.cos(eng.t * 1.1) * 1.5));
        c.moveT = eng.navNext(c.pos, target).clone();
        return;
      }
    }

    // Smart target prioritization (prefer low-HP last-hittable minions; avoid diving towers without minions)
    let tg: Unit | null = null;
    let bestScore = 1e9;
    for (const u of eng.units) {
      if (u.team === c.team || !CombatSystem.ok(u) || u.team === 2 || !u.seenBy(c.team)) continue;
      const d = c.pos.distanceTo(u.pos) - u.r;
      if (d > c.range + 6.5) continue;
      if (this.danger(c, u.pos)) continue;
      let sc = d;
      if (u instanceof Minion && u.hp <= c.ad * 1.35) sc -= 5.0; // Last-hit priority!
      if (u instanceof Tower && !eng.units.some(m => m.type === 'minion' && m.alive && m.team === c.team && m.pos.distanceTo(u.pos) < u.range)) {
        sc += 30;
      }
      if (sc < bestScore) {
        bestScore = sc;
        tg = u;
      }
    }
    if (tg) {
      c.atkT = tg;
      c.moveT = null;
      return;
    }
    c.atkT = null;

    let f: Minion | null = null;
    let best = -1e9;
    const dir = LD.clone().multiplyScalar(c.team ? -1 : 1);
    for (const m of eng.units) {
      if (m instanceof Minion && m.alive && m.team === c.team && m.lane === c.lane) {
        const s = m.wi * 1000 + m.pos.dot(dir);
        if (s > best) {
          best = s;
          f = m;
        }
      }
    }

    if (f) {
      // Smoothly position behind allied frontline wave with gentle role offset & natural pacing
      const perp = V(-dir.z, 0, dir.x);
      const roleSide = c.roleIdx === 3 ? -2.2 : c.roleIdx === 4 ? 2.2 : Math.sin(eng.t * 1.2 + c.roleIdx) * 1.6;
      const laneDest = f.pos
        .clone()
        .addScaledVector(dir, c.ranged ? -4.0 : -2.1)
        .addScaledVector(perp, roleSide);
      c.moveT = eng.navNext(c.pos, laneDest).clone();
      return;
    }

    // Before first minion wave arrives (0:00~0:30) or between waves, hold safely near outer lane guard point
    const guardPoints: Record<number, THREE.Vector3[]> = {
      0: [V(-50 * MAP_SCALE, 0, -14 * MAP_SCALE), V(-14 * MAP_SCALE, 0, -50 * MAP_SCALE)],
      1: [V(14 * MAP_SCALE, 0, 50 * MAP_SCALE), V(50 * MAP_SCALE, 0, 14 * MAP_SCALE)],
      2: [LP(0.41), LP(0.59)],
    };
    const gp = guardPoints[c.lane]?.[c.team] ?? LP(c.team ? 0.62 : 0.38);
    const sway = Math.sin(eng.t * 1.15 + c.roleIdx * 1.7) * 1.8;
    const perp = V(-dir.z, 0, dir.x);
    const guardDest = gp.clone().addScaledVector(perp, sway + (c.roleIdx === 4 ? 2.2 : c.roleIdx === 3 ? -2.2 : 0));
    c.moveT = eng.navNext(c.pos, guardDest).clone();
  }
}

export class CameraController {
  cam: THREE.PerspectiveCamera;
  f: THREE.Vector3;
  lock = true;
  zoom: number;
  shake = 0;

  constructor(playerPos: THREE.Vector3, zoom0: number) {
    this.cam = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 560);
    this.f = playerPos.clone();
    this.zoom = zoom0;
  }

  update(dt: number, playerPos: THREE.Vector3, sun: THREE.DirectionalLight, minimapPeeking = false) {
    if (this.lock && !minimapPeeking) {
      this.f.lerp(playerPos, 1 - Math.exp(-8 * dt));
    }
    const z = this.zoom;
    let sx = 0;
    let sy = 0;
    if (this.shake > 0) {
      sx = (Math.random() - 0.5) * this.shake * 1.4;
      sy = (Math.random() - 0.5) * this.shake * 1.4;
      this.shake = Math.max(0, this.shake - dt * 1.8);
    }
    this.cam.position.set(this.f.x + sx, 30 * z + sy, this.f.z + 22 * z);
    this.cam.lookAt(this.f);
    sun.position.set(this.f.x - 22, 42, this.f.z + 18);
    sun.target.position.copy(this.f);
  }

  updateOutro(dt: number, targetPos: THREE.Vector3, sun: THREE.DirectionalLight) {
    this.f.lerp(targetPos, 1 - Math.exp(-3.8 * dt));
    this.zoom = THREE.MathUtils.lerp(this.zoom, 0.88, 1 - Math.exp(-3.2 * dt));
    const z = this.zoom;
    let sx = 0;
    let sy = 0;
    if (this.shake > 0) {
      sx = (Math.random() - 0.5) * this.shake * 1.4;
      sy = (Math.random() - 0.5) * this.shake * 1.4;
      this.shake = Math.max(0, this.shake - dt * 1.5);
    }
    this.cam.position.set(this.f.x + sx, 30 * z + sy, this.f.z + 22 * z);
    this.cam.lookAt(this.f);
    sun.position.set(this.f.x - 22, 42, this.f.z + 18);
    sun.target.position.copy(this.f);
  }
}

export class GameEngine {
  canvas: HTMLCanvasElement;
  barsEl: HTMLDivElement;
  mmCanvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  audio: AudioSystem;

  scene!: THREE.Scene;
  sun!: THREE.DirectionalLight;
  cam!: CameraController;

  units: Unit[] = [];
  proj: Proj[] = [];
  tornados: TornadoProj[] = [];
  yoneGales: YoneGaleProj[] = [];
  dianaCrescents: DianaCrescentProj[] = [];
  pykeHarpoons: PykeHarpoonProj[] = [];
  akaliShurikens: AkaliShurikenProj[] = [];
  akaliShrouds: AkaliShroudEntity[] = [];
  mordeArenas: MordeRealmArenaEntity[] = [];
  sylasChains: SylasE2Proj[] = [];
  windWalls: WindWallEntity[] = [];
  panthSpears: PantheonSpearProj[] = [];
  zacBlobs: ZacBlobEntity[] = [];
  zacReviveBlobs: ZacReviveBlob[] = [];
  mfQProjs: MfQProj[] = [];
  mfRainZones: MfRainZone[] = [];
  lbOrbProjs: LeblancOrbProj[] = [];
  lbChainProjs: LeblancChainProj[] = [];
  lucianWProjs: LucianWProj[] = [];
  lucianRProjs: LucianRProj[] = [];
  leeQProjs: LeesinQProj[] = [];
  viegoWProjs: ViegoWProj[] = [];
  viegoMistZones: ViegoMistZone[] = [];
  viegoSouls: ViegoSoulEntity[] = [];
  blitzQProjs: BlitzQProj[] = [];
  aatroxWProjs: AatroxWProj[] = [];
  aatroxChainZones: AatroxChainZone[] = [];
  wards: WardEntity[] = [];
  navNodes: THREE.Vector3[] = [];
  navAdj: { idx: number; cost: number }[][] = [];
  rangeOverlay: SkillRangeOverlay | null = null;
  heldSkill: number | null = null;
  heldSpell: number | null = null;
  hudPreview: { kind: 'skill' | 'spell'; idx: number } | null = null;
  timers: TimerJob[] = [];
  fl: FloatText[] = [];
  obs: { x: number; z: number; r: number }[] = [];
  brush: { x: number; z: number; r: number }[] = [];
  camps: [number, number][] = [];
  nexus: Unit[] = [];
  inhibs: Tower[][] = [[], []];
  riverMat?: THREE.MeshStandardMaterial;

  dragonEl: DragonElement = 'infernal';
  dragonTeamBuffs: [DragonElement[], DragonElement[]] = [[], []];
  dragonBanner: DragonBannerState | null = null;
  dragonBannerT = 0;
  dragonBannerSeq = 0;
  dragonUnit: Monster | null = null;

  towerBanner: TowerBannerState | null = null;
  towerBannerT = 0;
  towerBannerSeq = 0;

  scuttleShrineVision: { x: number; z: number; team: number; until: number }[] = [];
  minimapPeeking = false;
  minimapPings: { x: number; z: number; color: string; t: number }[] = [];
  lastEmoteT = -10;
  pingWheelPos: THREE.Vector3 | null = null;

  private readonly FOG_N = 64;
  private fogTexData = new Uint8Array(64 * 64 * 4);
  private fogTex?: THREE.DataTexture;
  private fogMesh?: THREE.Mesh;
  private fogCanvas = document.createElement('canvas');

  player!: Champion;
  enemy!: Champion;
  playerTeam = 0;

  t = 0;
  score: [number, number] = [0, 0];
  nw = 30;
  wn = 0;
  wavesSinceCannon = 0;
  firstBloodDone = false;
  minionBannerT = 0;
  killSeq = 0;
  killFeed: KillFeedEntry[] = [];
  activeKillBanner: KillFeedEntry | null = null;
  killBannerT = 0;
  turretsDestroyed: [number, number] = [0, 0];
  matchEnding: {
    winTeam: number;
    nexusPos: THREE.Vector3;
    nexusUnit: Tower;
    t: number;
    exploded: boolean;
    bannerSfx: boolean;
    finished: boolean;
  } | null = null;
  paused = false;
  amode = false;
  running = false;
  mx = 0;
  my = 0;
  lastTime = 0;
  frameId = 0;
  zoom0 = 1;
  shq = 2;

  onHudUpdate: (snap: HudSnapshot) => void;
  onEnd: (stats: EndStats) => void;
  onToggleShop: () => void;
  onPauseToggle: () => void;
  onPingWheel?: (open: boolean, x: number, y: number) => void;
  onNetInput?: (input: NetPlayerInput) => void;
  onNetSnapshot?: (snap: NetMatchSnapshot) => void;
  onNetEvent?: (event: NetGameEvent) => void;
  onShopFeedback?: (ok: boolean, msg?: string) => void;

  netRole: 'solo' | 'host' | 'guest' = 'solo';
  isSpectator = false;
  humanSlots = new Set<string>();
  unitByNetId = new Map<string, Unit>();
  structSeq = 0;
  monsterSeq = 0;
  minionSeq = 0;
  netSeq = 0;
  snapAccum = 0;
  guestAimAccum = 0;
  applyingNetEvent = false;
  netWards: { x: number; z: number; team: number }[] = [];
  private lastNetKillBannerId = 0;
  private lastNetStructState = new Map<string, string>();
  private lastNetMonsterState = new Map<string, string>();
  private lastNetKillFeedSig = '';
  private lastMoveInputAt = 0;
  private lastMoveX = 0;
  private lastMoveZ = 0;
  private lastSnapRecvAt = 0;

  get isGuest() {
    return this.netRole === 'guest';
  }

  emitNetEvent(ev: NetGameEvent) {
    if (this.netRole === 'host' && this.onNetEvent) {
      this.onNetEvent(ev);
    }
  }

  private sendMoveInput(x: number, z: number, amove: boolean) {
    const now = performance.now();
    const rx = Math.round(x * 100) / 100;
    const rz = Math.round(z * 100) / 100;
    if (!amove && now - this.lastMoveInputAt < 140 && Math.hypot(rx - this.lastMoveX, rz - this.lastMoveZ) < 0.15) {
      return;
    }
    if (now - this.lastMoveInputAt < 45) return;
    this.lastMoveInputAt = now;
    this.lastMoveX = rx;
    this.lastMoveZ = rz;
    this.onNetInput?.({ kind: 'move', x: rx, z: rz, amove });
  }

  constructor(opts: {
    canvas: HTMLCanvasElement;
    barsEl: HTMLDivElement;
    mmCanvas: HTMLCanvasElement;
    audio: AudioSystem;
    onHudUpdate: (snap: HudSnapshot) => void;
    onEnd: (stats: EndStats) => void;
    onToggleShop: () => void;
    onPauseToggle: () => void;
    onPingWheel?: (open: boolean, x: number, y: number) => void;
    onNetInput?: (input: NetPlayerInput) => void;
    onNetSnapshot?: (snap: NetMatchSnapshot) => void;
    onNetEvent?: (event: NetGameEvent) => void;
    onShopFeedback?: (ok: boolean, msg?: string) => void;
  }) {
    this.canvas = opts.canvas;
    this.barsEl = opts.barsEl;
    this.mmCanvas = opts.mmCanvas;
    this.audio = opts.audio;
    this.onHudUpdate = opts.onHudUpdate;
    this.onEnd = opts.onEnd;
    this.onToggleShop = opts.onToggleShop;
    this.onPauseToggle = opts.onPauseToggle;
    this.onPingWheel = opts.onPingWheel;
    this.onNetInput = opts.onNetInput;
    this.onNetSnapshot = opts.onNetSnapshot;
    this.onNetEvent = opts.onNetEvent;
    this.onShopFeedback = opts.onShopFeedback;
    this.fogCanvas.width = this.FOG_N;
    this.fogCanvas.height = this.FOG_N;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.shq > 0;
    setModelMaxAnisotropy(this.renderer.capabilities.getMaxAnisotropy());

    this.bindEvents();
  }

  private tex(draw: (ctx: CanvasRenderingContext2D) => void, rx: number, ry: number) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return t;
  }

  startMatch(opts: {
    champIdx: number;
    skinIdx?: number;
    lane: number;
    diff: DifficultyKey;
    spells: [number, number];
    junglePet?: JunglePetId;
    runeProfile: RuneProfile;
    shq: number;
    zoom0: number;
    playerTeam?: number;
    allyPicks?: number[];
    enemyPicks?: number[];
    allySkins?: number[];
    enemySkins?: number[];
    netRole?: 'solo' | 'host' | 'guest';
    spectator?: boolean;
    dragonEl?: DragonElement;
    humanSlots?: string[];
    slotNames?: Record<string, string>;
    team0Picks?: number[];
    team1Picks?: number[];
    team0Skins?: number[];
    team1Skins?: number[];
    team0Spells?: [number, number][];
    team1Spells?: [number, number][];
    team0Runes?: RuneProfile[];
    team1Runes?: RuneProfile[];
  }) {
    this.stopLoop();
    this.netRole = opts.netRole ?? 'solo';
    this.isSpectator = !!opts.spectator;
    this.humanSlots = new Set(opts.humanSlots ?? []);
    this.unitByNetId.clear();
    this.structSeq = 0;
    this.monsterSeq = 0;
    this.minionSeq = 0;
    this.netSeq = 0;
    this.snapAccum = 0;
    this.guestAimAccum = 0;
    this.applyingNetEvent = false;
    this.netWards = [];
    this.lastNetKillBannerId = 0;
    this.lastNetStructState.clear();
    this.lastNetMonsterState.clear();
    this.lastNetKillFeedSig = '';
    this.lastSnapRecvAt = 0;
    this.shq = opts.shq;
    this.zoom0 = opts.zoom0;
    this.playerTeam = opts.playerTeam === 1 ? 1 : 0;
    this.units = [];
    this.proj = [];
    this.tornados = [];
    this.yoneGales = [];
    this.dianaCrescents = [];
    this.pykeHarpoons = [];
    this.akaliShurikens = [];
    this.akaliShrouds = [];
    this.mordeArenas = [];
    this.sylasChains = [];
    this.windWalls = [];
    this.panthSpears = [];
    this.zacBlobs = [];
    this.zacReviveBlobs = [];
    this.mfQProjs = [];
    this.mfRainZones = [];
    this.lbOrbProjs = [];
    this.lbChainProjs = [];
    this.lucianWProjs = [];
    this.lucianRProjs = [];
    this.leeQProjs = [];
    this.viegoWProjs = [];
    this.viegoMistZones = [];
    this.viegoSouls = [];
    this.blitzQProjs = [];
    this.aatroxWProjs = [];
    this.aatroxChainZones = [];
    this.wards = [];
    this.heldSkill = null;
    this.heldSpell = null;
    this.hudPreview = null;
    this.timers = [];
    this.fl = [];
    this.obs = [];
    this.brush = [];
    this.inhibs = [[], []];
    this.riverMat = undefined;
    this.dragonEl = opts.dragonEl ?? DRAGON_ELEMENTS[(Math.random() * DRAGON_ELEMENTS.length) | 0];
    this.dragonTeamBuffs = [[], []];
    this.dragonBanner = null;
    this.dragonBannerT = 0;
    this.dragonUnit = null;
    this.towerBanner = null;
    this.towerBannerT = 0;
    this.scuttleShrineVision = [];
    this.minimapPeeking = false;
    this.minimapPings = [];
    this.lastEmoteT = -10;
    this.pingWheelPos = null;
    this.t = 0;
    this.score = [0, 0];
    this.turretsDestroyed = [0, 0];
    this.matchEnding = null;
    this.nw = 30;
    this.wn = 0;
    this.wavesSinceCannon = 0;
    this.firstBloodDone = false;
    this.minionBannerT = 0;
    this.killSeq = 0;
    this.killFeed = [];
    this.activeKillBanner = null;
    this.killBannerT = 0;
    this.paused = false;
    this.amode = false;
    this.running = true;
    this.barsEl.innerHTML = '';

    const sc = (this.scene = new THREE.Scene());
    sc.background = new THREE.Color(0x6f86a8);
    sc.fog = new THREE.FogExp2(0x6f86a8, 0.0036);

    // Mandatory Studio Environment Map for metallic steel reflections (katana & pauldron)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    sc.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    sc.environmentIntensity = 0.9;
    pmrem.dispose();

    sc.add(new THREE.HemisphereLight(0xcfe0ff, 0x3a5a2a, 0.8));

    const sun = (this.sun = new THREE.DirectionalLight(0xffe2b0, 1.0));
    sun.castShadow = !this.isSoftwareGl && this.shq > 0;
    const smSize = this.shq * 1024 || 512;
    sun.shadow.mapSize.set(smSize, smSize);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 1, far: 185 });
    sc.add(sun, sun.target);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.shq > 0;

    FX.bind(sc);
    this.rangeOverlay = new SkillRangeOverlay(sc);
    CombatSystem.obs = this.obs;
    this.initFogOfWar(sc);

    // Summoner's Rift High-Detail Terrain (Blue vs Red biomes, carved jungle trails, cliff AO)
    const gr = createRiftGroundTexture();
    const g = new THREE.Mesh(
      new THREE.PlaneGeometry(144 * MAP_SCALE, 144 * MAP_SCALE),
      new THREE.MeshStandardMaterial({ map: gr, roughness: 0.92, metalness: 0.04 }),
    );
    g.rotation.x = -Math.PI / 2;
    g.receiveShadow = true;
    sc.add(g);

    // Flagstone / Cobblestone Lane Pavement Texture
    const st = this.tex(x => {
      x.fillStyle = '#5c4c34';
      x.fillRect(0, 0, 256, 256);
      const dc = ['#6b593d', '#4f402a', '#756448'];
      for (let i = 0; i < 900; i++) {
        x.fillStyle = dc[i % 3];
        x.fillRect(Math.random() * 256, Math.random() * 256, rnd(2, 6), rnd(2, 5));
      }
      // Flagstone pavers
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 5; col++) {
          const sx = col * 50 + (row % 2 ? 22 : 4) + rnd(-2, 2);
          const sy = row * 42 + 4 + rnd(-2, 2);
          x.fillStyle = (row + col) % 2 ? '#78776e' : '#68675f';
          x.fillRect(sx, sy, 42, 34);
          x.strokeStyle = '#3f382d';
          x.lineWidth = 2;
          x.strokeRect(sx, sy, 42, 34);
        }
      }
    }, 2, 24);

    const dirt = new THREE.MeshStandardMaterial({ map: st, roughness: 0.88, metalness: 0.05 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.82, metalness: 0.1 });

    // Mid Lane + Stone Curbing
    const lg = new THREE.Group();
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 175 * MAP_SCALE), dirt);
    ln.rotation.x = -Math.PI / 2;
    ln.position.y = 0.03;
    ln.receiveShadow = true;
    lg.add(ln);
    for (const sx of [-8.4, 8.4]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.22, 170 * MAP_SCALE), curbMat);
      curb.position.set(sx, 0.1, 0);
      curb.receiveShadow = true;
      lg.add(curb);
    }
    lg.rotation.y = -Math.PI / 4;
    sc.add(lg);

    // Top & Bot Outer Lanes + Curbing
    const edge = (cx: number, cz: number, ax: number) => {
      const g2 = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 116 * MAP_SCALE), dirt);
      m.rotation.x = -Math.PI / 2;
      m.receiveShadow = true;
      g2.add(m);
      for (const sx of [-6.75, 6.75]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 114 * MAP_SCALE), curbMat);
        curb.position.set(sx, 0.09, 0);
        g2.add(curb);
      }
      g2.rotation.y = ax ? Math.PI / 2 : 0;
      g2.position.set(cx, 0.025, cz);
      sc.add(g2);
    };
    const outerLane = 50 * MAP_SCALE;
    edge(-outerLane, 0, 0);
    edge(outerLane, 0, 0);
    edge(0, -outerLane, 1);
    edge(0, outerLane, 1);

    // Animated River + Sandy Banks
    const waterTex = this.tex(x => {
      x.fillStyle = '#1d6584';
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        x.fillStyle = i % 3 === 0 ? 'rgba(115,215,245,0.22)' : 'rgba(20,75,105,0.35)';
        x.fillRect(Math.random() * 256, Math.random() * 256, rnd(8, 28), rnd(2, 5));
      }
    }, 2, 18);
    const rvMat = (this.riverMat = new THREE.MeshStandardMaterial({
      map: waterTex,
      color: 0x3898bc,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.88,
    }));
    buildCurvedRiverMeshes(sc, rvMat);

    // Sculpted Summoner's Rift Jungle Cliff Walls, Dragon Pit, Empty Baron Pit, Scuttle Shrines & Foliage
    buildSummonersRiftJungle(sc, this.obs);
    this.buildNavGraph();

    // Jungle Camp Stone Clearing Pads & Rune Rings
    this.camps = CAMPS.map(c => [c[1], c[2]]);
    CAMPS.forEach(([k, x, z]) => {
      if (k !== 'crab' && k !== 'dragon') {
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(3.7, 4.1, 0.08, 16),
          new THREE.MeshStandardMaterial({ color: 0x4b4a3e, roughness: 0.92 }),
        );
        pad.position.set(x, 0.035, z);
        pad.receiveShadow = true;
        sc.add(pad);
      }
      const ringCol = k === 'blue' ? 0x3b82f6 : k === 'red' ? 0xef4444 : 0xd8a040;
      const r = mk(new THREE.TorusGeometry(k === 'dragon' ? 4.2 : 2.8, 0.11, 6, 24), ringCol, 0.75);
      r.rotation.x = Math.PI / 2;
      r.position.set(x, 0.11, z);
      sc.add(r);
    });

    // Sculpted Multi-Layered Tall Grass Brush (shared curved blades + mossy ground bed)
    const bushBedGeo = new THREE.CircleGeometry(4.05, 16);
    const bushBedMat = new THREE.MeshStandardMaterial({ color: 0x164a22, roughness: 0.96, metalness: 0.02 });
    const createGrassBladeGeo = () => {
      const geo = new THREE.PlaneGeometry(0.46, 1.9, 1, 4);
      const pos = geo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        const py = pos.getY(vi);
        const t = (py + 0.95) / 1.9; // 0 at base, 1 at tip
        const px = pos.getX(vi) * (1 - t * 0.88);
        const curveZ = t * t * 0.42;
        pos.setXYZ(vi, px, py + 0.95, curveZ);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const grassBladeGeo = createGrassBladeGeo();
    const bushMats = [
      new THREE.MeshStandardMaterial({ color: 0x1a5f2a, roughness: 0.78, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x267e36, roughness: 0.74, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x3b9d45, roughness: 0.7, side: THREE.DoubleSide }),
    ];

    const addBrush = (bx: number, bz: number) => {
      this.brush.push({ x: bx, z: bz, r: 4.15 });
      const grp = new THREE.Group();
      grp.position.set(bx, 0, bz);
      const bed = new THREE.Mesh(bushBedGeo, bushBedMat);
      bed.rotation.x = -Math.PI / 2;
      bed.position.y = 0.045;
      bed.receiveShadow = true;
      grp.add(bed);

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + rnd(-0.22, 0.22);
        const ring = i < 12 ? rnd(0.2, 1.35) : i < 25 ? rnd(1.3, 2.55) : rnd(2.45, 3.65);
        const tuft = new THREE.Group();
        tuft.position.set(Math.cos(a) * ring, 0.04, Math.sin(a) * ring);
        const bladeA = new THREE.Mesh(grassBladeGeo, bushMats[i % 3]);
        const hScale = ring < 2.2 ? rnd(0.92, 1.24) : rnd(0.68, 0.98);
        bladeA.scale.set(rnd(0.85, 1.15), hScale, 1);
        bladeA.rotation.set(rnd(-0.18, 0.12), rnd(0, Math.PI * 2), rnd(-0.15, 0.15));
        const bladeB = new THREE.Mesh(grassBladeGeo, bushMats[(i + 1) % 3]);
        bladeB.scale.set(rnd(0.75, 1.05), hScale * 0.86, 1);
        bladeB.rotation.set(rnd(-0.18, 0.16), bladeA.rotation.y + Math.PI * 0.45, rnd(-0.14, 0.14));
        tuft.add(bladeA, bladeB);
        grp.add(tuft);
      }
      sc.add(grp);
    };

    // Authentic LoL Jungle Tri-bushes, Buff Bushes, River Pixel Bushes & Top/Bottom Outer Lane Bushes
    [
      [-35.2, -18.8],
      [35.2, 18.8],
      [29.5, 39.5],
      [-29.5, -39.5],
      [-22.5, 4.5],
      [22.5, -4.5],
      [-10.5, 32.0],
      [10.5, -32.0],
      [-11.5, -2.5],
      [11.5, 2.5],
      [-2.5, -13.5],
      [2.5, 13.5],
      [-8.5, -15.5],
      [8.5, 15.5],
      // Top Lane outer-edge bushes (clear of turrets & alcove)
      [-53.2, -25.5],
      [-53.0, -37.5],
      [-37.5, -53.0],
      [-25.5, -53.2],
      // Bottom Lane outer-edge bushes (clear of turrets & alcove)
      [53.2, 25.5],
      [53.0, 37.5],
      [37.5, 53.0],
      [25.5, 53.2],
    ].forEach(([bx, bz]) => addBrush(bx * MAP_SCALE, bz * MAP_SCALE));

    // Multi-tiered Perimeter Pine Forest
    for (let i = 0; i < 110; i++) {
      const s = rnd(-70 * MAP_SCALE, 70 * MAP_SCALE);
      const e2 = (Math.random() < 0.5 ? 1 : -1) * rnd(61 * MAP_SCALE, 69 * MAP_SCALE);
      const [x, z] = Math.random() < 0.5 ? [e2, s] : [s, e2];
      const t = new THREE.Group();
      t.add(
        at(mk(new THREE.CylinderGeometry(0.35, 0.56, 3.0, 6), 0x4d3522), 0, 1.5, 0),
        at(mk(new THREE.ConeGeometry(2.5, 3.5, 7), 0x1a5627), 0, 3.8, 0),
        at(mk(new THREE.ConeGeometry(1.85, 2.8, 7), 0x246b32), 0, 5.5, 0),
      );
      t.scale.setScalar(rnd(1.2, 1.85));
      t.position.set(x, 0, z);
      sc.add(t);
    }

    // Stepped Octagonal Blue & Red Fountain Plazas
    BASEP.forEach((p, i) => {
      const plaza = new THREE.Group();
      const baseCol = i ? 0x451a1d : 0x162b4d;
      const trimCol = i ? 0x991b1b : 0x1d4ed8;
      const tier1 = mk(new THREE.CylinderGeometry(12.2, 13.0, 0.45, 8), baseCol);
      tier1.position.y = 0.22;
      const tier2 = mk(new THREE.CylinderGeometry(8.6, 9.2, 0.35, 8), trimCol);
      tier2.position.y = 0.55;
      const ring = mk(new THREE.TorusGeometry(9.1, 0.18, 6, 32), TC[i], 1.1);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.76;
      const emblem = mk(new THREE.RingGeometry(3.2, 3.8, 8), TC[i], 1.3);
      emblem.rotation.x = -Math.PI / 2;
      emblem.position.y = 0.74;
      plaza.add(tier1, tier2, ring, emblem);

      // Corner fountain obelisks
      for (let k2 = 0; k2 < 4; k2++) {
        const a = (k2 * Math.PI) / 2 + Math.PI / 4;
        const ob = mk(new THREE.CylinderGeometry(0.32, 0.5, 2.6, 6), 0x334155);
        ob.position.set(Math.cos(a) * 10.4, 1.3, Math.sin(a) * 10.4);
        const cap = mk(new THREE.OctahedronGeometry(0.35, 0), TC[i], 1.5);
        cap.position.set(Math.cos(a) * 10.4, 2.95, Math.sin(a) * 10.4);
        plaza.add(ob, cap);
      }
      plaza.position.set(p.x, 0, p.z);
      sc.add(plaza);
    });

    // Structures: Nexus -> 3 Lane Inhibitors -> Outer, Inner & Inhibitor Turrets
    const nex0 = new Tower(this, 0, 0.065, null, true, false);
    const nex1 = new Tower(this, 1, 0.935, null, true, false);
    this.nexus = [nex0, nex1];

    const addLaneChain = (
      team: number,
      laneIdx: number,
      inhibPos: THREE.Vector3,
      turretPositions: THREE.Vector3[],
    ) => {
      // Forward LoL protection chain: Outer(req=null) -> Inner(req=Outer) -> InhibTurret(req=Inner) -> Inhib(req=InhibTurret)
      let pv: Tower | null = null;
      for (let i = 0; i < turretPositions.length; i++) {
        pv = new Tower(this, team, turretPositions[i], pv, false, false);
      }
      const inh = new Tower(this, team, inhibPos, pv, false, true);
      this.inhibs[team][laneIdx] = inh;
    };

    // Mid Lane (lane 2): Outer -> Inner -> Inhib Turret -> Mid Inhibitor
    addLaneChain(0, 2, LP(0.115), [LP(0.38), LP(0.265), LP(0.175)]);
    addLaneChain(1, 2, LP(0.885), [LP(0.62), LP(0.735), LP(0.825)]);
    // Top Lane (lane 0)
    addLaneChain(0, 0, V(-47 * MAP_SCALE, 0, 36.5 * MAP_SCALE), [
      V(-50 * MAP_SCALE, 0, -10 * MAP_SCALE),
      V(-50 * MAP_SCALE, 0, 14 * MAP_SCALE),
      V(-50 * MAP_SCALE, 0, 31 * MAP_SCALE),
    ]);
    addLaneChain(1, 0, V(36.5 * MAP_SCALE, 0, -47 * MAP_SCALE), [
      V(-10 * MAP_SCALE, 0, -50 * MAP_SCALE),
      V(14 * MAP_SCALE, 0, -50 * MAP_SCALE),
      V(31 * MAP_SCALE, 0, -50 * MAP_SCALE),
    ]);
    // Bot Lane (lane 1)
    addLaneChain(0, 1, V(-36.5 * MAP_SCALE, 0, 47 * MAP_SCALE), [
      V(10 * MAP_SCALE, 0, 50 * MAP_SCALE),
      V(-14 * MAP_SCALE, 0, 50 * MAP_SCALE),
      V(-31 * MAP_SCALE, 0, 50 * MAP_SCALE),
    ]);
    addLaneChain(1, 1, V(47 * MAP_SCALE, 0, -36.5 * MAP_SCALE), [
      V(50 * MAP_SCALE, 0, 10 * MAP_SCALE),
      V(50 * MAP_SCALE, 0, -14 * MAP_SCALE),
      V(50 * MAP_SCALE, 0, -31 * MAP_SCALE),
    ]);

    CAMPS.forEach(([k, x, z, sub]) => {
      const m = new Monster(this, k, V(x, 0, z));
      if (k === 'dragon') this.dragonUnit = m;
      (sub || []).forEach((s, i) => new Monster(this, s, V(x + (i ? 1.7 : -1.7), 0, z + 1.6)));
    });

    // 5v5 Team Spawning across Top(0), Jungle(1), Mid(2), ADC(3), Support(4)
    // Deterministic Team 0 then Team 1 order so netIds match across Host and Guests!
    const myTeam = this.playerTeam;
    const foeTeam = 1 - myTeam;
    const fallbackAlly = [0, 1, 2, 3, 4].map(r => (opts.champIdx + r) % CHAMPS.length);
    const allyPicks = opts.allyPicks && opts.allyPicks.length === 5 ? opts.allyPicks : fallbackAlly;
    const fallbackEnemy = [0, 1, 2, 3, 4].map(r => (opts.champIdx + r + 1) % CHAMPS.length);
    const enemyPicks = opts.enemyPicks && opts.enemyPicks.length === 5 ? opts.enemyPicks : fallbackEnemy;

    const picksByTeam: [number[], number[]] = [
      opts.team0Picks && opts.team0Picks.length === 5 ? opts.team0Picks : myTeam === 0 ? allyPicks : enemyPicks,
      opts.team1Picks && opts.team1Picks.length === 5 ? opts.team1Picks : myTeam === 1 ? allyPicks : enemyPicks,
    ];
    const skinsByTeam: [number[], number[]] = [
      opts.team0Skins && opts.team0Skins.length === 5
        ? opts.team0Skins
        : myTeam === 0
          ? opts.allySkins ?? [0, 0, 0, 0, 0]
          : opts.enemySkins ?? [0, 0, 0, 0, 0],
      opts.team1Skins && opts.team1Skins.length === 5
        ? opts.team1Skins
        : myTeam === 1
          ? opts.allySkins ?? [0, 0, 0, 0, 0]
          : opts.enemySkins ?? [0, 0, 0, 0, 0],
    ];

    const spawnOffset = (roleIdx: number, team: number) => {
      const a = roleIdx * ((Math.PI * 2) / 5) + (team ? 0.5 : -0.5);
      return V(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4);
    };

    for (const team of [0, 1] as const) {
      for (let rIdx = 0; rIdx < 5; rIdx++) {
        const slotKey = `${team}_${rIdx}`;
        const isLocal = !this.isSpectator && team === myTeam && rIdx === opts.lane;
        const isHuman = this.netRole === 'solo' ? isLocal : this.humanSlots.has(slotKey);
        const champIdx =
          this.netRole === 'solo' && isLocal
            ? opts.champIdx
            : picksByTeam[team][rIdx] ?? 0;
        const cDef = CHAMPS[champIdx] || CHAMPS[0];
        const skIdx =
          this.netRole === 'solo' && isLocal
            ? opts.skinIdx ?? 0
            : skinsByTeam[team][rIdx] ?? 0;
        const ch = new Champion(this, team, cDef, !isHuman, skIdx);
        ch.netId = `champ_${slotKey}`;
        this.unitByNetId.set(ch.netId, ch);
        ch.playerName = opts.slotNames?.[slotKey] || '';
        ch.pos.add(spawnOffset(rIdx, team));
        ch.roleIdx = rIdx;
        ch.lane = LANEOF[rIdx];
        ch.diff = DIFF[opts.diff];
        const teamRunes = team === 0 ? opts.team0Runes : opts.team1Runes;
        const runeProf = isLocal
          ? opts.runeProfile
          : teamRunes?.[rIdx] ?? randomRuneProfile();
        ch.rb = runeBonus(runeProf);
        const teamSpells = team === 0 ? opts.team0Spells : opts.team1Spells;
        ch.spells = isLocal
          ? [...opts.spells]
          : teamSpells?.[rIdx]
            ? ([...teamSpells[rIdx]] as [number, number])
            : [0, rIdx === 1 ? 8 : rIdx === 3 || rIdx === 4 ? 2 : 1];
        ch.scd = [0, 0];
        ch.recalc(true);
        if (!isHuman && !this.isGuest) ItemSystem.autoBuy(ch);
        if (isLocal || (this.isSpectator && team === 0 && rIdx === 0)) this.player = ch;
        if (team === foeTeam && (rIdx === opts.lane || !this.enemy)) this.enemy = ch;
      }
    }

    this.cam = new CameraController(this.isSpectator ? V(0, 0, 0) : this.player.pos, this.zoom0);
    if (this.isSpectator) this.cam.lock = false;
    this.cam.cam.updateProjectionMatrix();

    if (!this.isSoftwareGl) {
      this.renderer.compile(sc, this.cam.cam);
    }

    this.audio.bgm(true);
    this.lastTime = performance.now();
    this.loop();
  }

  private buildNavGraph() {
    const S = MAP_SCALE;
    const rawBlue: [number, number][] = [
      [-41, 41],
      [-40, 31],
      [-31, 40],
      // Top Jungle (Wolves, Blue, Gromp, River gates)
      [-35, 19],
      [-31.5, 11.5],
      [-35, 2],
      [-36.5, -10.5],
      [-34, -16.5],
      [-44.5, -21.5],
      [-31, -28],
      [-31.5, -3.5],
      [-25.5, -5.5],
      [-23.5, -14.0],
      [-18.5, -19.5],
      // Bot Jungle (Red, Raptors, Krugs, Tri-Bush, River gates)
      [-13.5, 29],
      [-2, 23],
      [5, 17.5],
      [-5.5, 33],
      [2, 31],
      [9.5, 35],
      [14, 36.8],
      [24.5, 36.8],
      [32, 34],
    ];
    const rawNeutral: [number, number][] = [
      // Lanes & Base Approaches
      [-50, 22],
      [-50, -5],
      [-50, -28],
      [-48, -48],
      [-25, -50],
      [5, -50],
      [30, -50],
      [50, -22],
      [50, 5],
      [50, 28],
      [48, 48],
      [25, 50],
      [-5, 50],
      [-30, 50],
      [-24, 24],
      [-11, 11],
      [0, 0],
      [11, -11],
      [24, -24],
      // River Spine & Pit Mouths/Centers
      [-35, -35],
      [-22, -26],
      [-14, -17],
      [-6, -6],
      [6, 6],
      [14, 17],
      [22, 26],
      [35, 35],
      [-14.2, -23.0],
      [-18.8, -27.6],
      [14.2, 23.0],
      [18.8, 27.6],
    ];

    const nodes: THREE.Vector3[] = [];
    for (const [x, z] of rawBlue) {
      nodes.push(V(x * S, 0, z * S));
      nodes.push(V(-x * S, 0, -z * S));
    }
    for (const [x, z] of rawNeutral) {
      nodes.push(V(x * S, 0, z * S));
    }
    for (const p of nodes) {
      CombatSystem.resolve(p, 0.85);
    }

    const n = nodes.length;
    const adj: { idx: number; cost: number }[][] = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = nodes[i].distanceTo(nodes[j]);
        if (d > 28) continue;
        if (!CombatSystem.segBlockedByObs(nodes[i], nodes[j], 0.78)) {
          adj[i].push({ idx: j, cost: d });
          adj[j].push({ idx: i, cost: d });
        }
      }
    }
    this.navNodes = nodes;
    this.navAdj = adj;
  }

  navNext(from: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 {
    if (!this.navNodes.length || !CombatSystem.segBlockedByObs(from, to, 0.72)) {
      return to;
    }
    const n = this.navNodes.length;
    let startIdx = -1;
    let startBest = 1e9;
    let goalIdx = -1;
    let goalBest = 1e9;

    for (let i = 0; i < n; i++) {
      const node = this.navNodes[i];
      const df = from.distanceTo(node) + (CombatSystem.segBlockedByObs(from, node, 0.72) ? 18 : 0);
      if (df < startBest) {
        startBest = df;
        startIdx = i;
      }
      const dt = node.distanceTo(to) + (CombatSystem.segBlockedByObs(node, to, 0.72) ? 18 : 0);
      if (dt < goalBest) {
        goalBest = dt;
        goalIdx = i;
      }
    }

    if (startIdx < 0 || goalIdx < 0 || startIdx === goalIdx) {
      return startIdx >= 0 ? this.navNodes[startIdx] : to;
    }

    const dist = new Float64Array(n).fill(1e9);
    const prev = new Int32Array(n).fill(-1);
    const vis = new Uint8Array(n);
    dist[startIdx] = 0;

    for (let step = 0; step < n; step++) {
      let u = -1;
      let uDist = 1e9;
      for (let i = 0; i < n; i++) {
        if (!vis[i] && dist[i] < uDist) {
          uDist = dist[i];
          u = i;
        }
      }
      if (u < 0 || u === goalIdx) break;
      vis[u] = 1;
      for (const e of this.navAdj[u]) {
        const nd = uDist + e.cost;
        if (nd < dist[e.idx]) {
          dist[e.idx] = nd;
          prev[e.idx] = u;
        }
      }
    }

    if (prev[goalIdx] === -1) {
      return this.navNodes[startIdx];
    }

    const path: number[] = [];
    let cur = goalIdx;
    while (cur !== -1) {
      path.push(cur);
      cur = prev[cur];
    }
    path.reverse();

    // String-pulling: pick the furthest visible waypoint along path for smooth cornering
    for (let k = path.length - 1; k >= 0; k--) {
      const wp = this.navNodes[path[k]];
      if (!CombatSystem.segBlockedByObs(from, wp, 0.72) && wp.distanceTo(from) > 0.9) {
        return wp;
      }
    }
    return this.navNodes[path[Math.min(1, path.length - 1)]];
  }

  private wave(n: number) {
    // Cannon schedule: 1st cannon on 3rd wave (1:30, n===2); every 3 waves < 14:30; every 2 waves >= 14:30; every wave >= 25:00
    let hasCannon = false;
    if (n < 2) {
      this.wavesSinceCannon++;
    } else if (n === 2) {
      hasCannon = true;
      this.wavesSinceCannon = 0;
    } else {
      this.wavesSinceCannon++;
      const cannonEvery = this.t >= 1500 ? 1 : this.t >= 870 ? 2 : 3;
      if (this.wavesSinceCannon >= cannonEvery) {
        hasCannon = true;
        this.wavesSinceCannon = 0;
      }
    }

    for (const t of [0, 1]) {
      const enemyTeam = 1 - t;
      const allInhibsDown =
        this.inhibs[enemyTeam]?.length === 3 && this.inhibs[enemyTeam].every(inh => !inh.alive);
      for (const l of [0, 1, 2]) {
        const laneInhibDown = this.inhibs[enemyTeam]?.[l] && !this.inhibs[enemyTeam][l].alive;
        const ks = [0, 0, 0, 1, 1, 1];
        if (laneInhibDown) {
          ks.push(3);
          if (allInhibsDown) ks.push(3);
        } else if (hasCannon) {
          ks.push(2);
        }
        ks.forEach((k, i) => new Minion(this, t, k, (i + l * 3) % 9, l));
      }
    }
  }

  createBar(u: Unit): HTMLDivElement {
    const e = document.createElement('div');
    e.className = 'unit-bar';
    const w = { champ: 74, minion: 34, nexus: 110, tower: 80, monster: 54 }[u.type];
    e.style.width = `${w}px`;
    const col = u.team === this.playerTeam ? '#34d399' : '#ef4444';
    e.innerHTML =
      `<i class="unit-bar-fill" style="background:${col}"></i>` +
      (u.type === 'champ'
        ? `<b class="unit-bar-lvl">1</b><span class="unit-bar-bleed" style="display:none;position:absolute;right:-24px;top:-6px;font-size:10px;font-weight:800;color:#fca5a5;text-shadow:0 1px 2px #000"></span><div class="unit-bar-flow"><i class="unit-bar-flow-fill" style="background:#38bdf8;width:0%"></i></div>`
        : '');
    this.barsEl.appendChild(e);
    return e;
  }

  projToScreen(p: THREE.Vector3, h: number): [number, number] | null {
    const v = p.clone();
    v.y = h;
    v.project(this.cam.cam);
    return v.z < 1 ? [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight] : null;
  }

  float(p: THREE.Vector3, text: string, color: string) {
    const e = document.createElement('div');
    e.className = 'float-dmg';
    e.textContent = text;
    e.style.color = color;
    this.barsEl.appendChild(e);
    this.fl.push({ e, p: p.clone(), t: 0 });
  }

  ground(): THREE.Vector3 {
    const v = new THREE.Vector3((this.mx / window.innerWidth) * 2 - 1, -(this.my / window.innerHeight) * 2 + 1, 0.5).unproject(
      this.cam.cam,
    );
    const o = this.cam.cam.position;
    const d = v.sub(o).normalize();
    const g = o.clone().addScaledVector(d, -o.y / d.y);
    g.x = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, g.x));
    g.z = Math.max(-MAP_BOUND, Math.min(MAP_BOUND, g.z));
    return g;
  }

  private pick(): Unit | null {
    let b: Unit | null = null;
    let bd = 48;
    for (const u of this.units) {
      if (u.team === this.playerTeam || !CombatSystem.ok(u) || !u.seenBy(this.playerTeam)) continue;
      const s = this.projToScreen(u.pos, 1.3);
      if (!s) continue;
      let screenDist = Math.hypot(s[0] - this.mx, s[1] - this.my);
      if (u.type === 'tower' || u.type === 'nexus') {
        const sTop = this.projToScreen(u.pos, u.type === 'nexus' ? 4.6 : 4.2);
        if (sTop) screenDist = Math.min(screenDist, Math.hypot(sTop[0] - this.mx, sTop[1] - this.my));
      }
      const d = screenDist - (u.type === 'nexus' ? 66 : u.type === 'tower' ? 44 : 0);
      if (d < bd) {
        bd = d;
        b = u;
      }
    }
    return b;
  }

  private setCursor() {
    document.body.style.cursor = this.amode ? 'crosshair' : 'default';
  }

  learnSkill(idx: number) {
    if (!this.running || this.isSpectator) return;
    if (this.isGuest) {
      if (!SkillSystem.can(this.player, idx)) return;
      this.onNetInput?.({ kind: 'learnSkill', skillIdx: idx });
      this.audio.sfx('gold');
      return;
    }
    if (SkillSystem.learn(this.player, idx)) this.audio.sfx('gold');
  }

  castSkillFromUI(idx: number) {
    if (!this.running || this.paused || this.isSpectator) return;
    const p = this.player;
    const g = this.ground();
    if (this.isGuest) {
      if (p.def.id === 'zac' && idx === 2 && p.zacECharging) {
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        const holdT = p.zacEChargeT;
        p.zacECharging = false;
        p.zacEChargeT = 0;
        this.onNetInput?.({ kind: 'skill', skillIdx: 2, x: g.x, z: g.z, holdT, variant: 'zacE' });
        return;
      }
      if (p.def.id === 'pantheon' && idx === 0 && p.panthQCharging) {
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        const holdT = p.panthQChargeT;
        p.panthQCharging = false;
        p.panthQChargeT = 0;
        this.onNetInput?.({ kind: 'skill', skillIdx: 0, x: g.x, z: g.z, holdT, variant: 'panthQ' });
        return;
      }
      if (p.def.id === 'viego' && idx === 1 && p.viegoWCharging) {
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        const holdT = p.viegoWChargeT;
        p.viegoWCharging = false;
        p.viegoWChargeT = 0;
        this.onNetInput?.({ kind: 'skill', skillIdx: 1, x: g.x, z: g.z, holdT, variant: 'viegoW' });
        return;
      }
      this.onNetInput?.({ kind: 'skill', skillIdx: idx, x: g.x, z: g.z, variant: 'normal' });
      return;
    }
    if (p.def.id === 'zac' && idx === 2 && p.zacECharging) {
      this.heldSkill = null;
      this.rangeOverlay?.hide();
      SkillSystem.launchZacE(p, g);
      return;
    }
    if (p.def.id === 'pantheon' && idx === 0 && p.panthQCharging) {
      this.heldSkill = null;
      this.rangeOverlay?.hide();
      const holdT = p.panthQChargeT;
      p.panthQCharging = false;
      p.panthQChargeT = 0;
      SkillSystem.castPantheonQ(p, g, holdT, this);
      return;
    }
    if (p.def.id === 'viego' && idx === 1 && p.viegoWCharging) {
      this.heldSkill = null;
      this.rangeOverlay?.hide();
      const holdT = p.viegoWChargeT;
      p.viegoWCharging = false;
      p.viegoWChargeT = 0;
      SkillSystem.releaseViegoW(p, g, holdT, this);
      return;
    }
    SkillSystem.cast(p, idx, g);
  }

  transformKayn(form: 'shadow' | 'rhaast', targetChamp?: Champion) {
    const c = targetChamp ?? this.player;
    if (!c || !c.alive || c.def.id !== 'kayn' || c.kaynForm !== 'base') return;
    if (!targetChamp && !this.applyingNetEvent && c.kaynReadyForm !== form && !(c.kaynReadyForm && c.kaynAltUnlockT <= 0)) return;
    if (this.isGuest && !targetChamp && !this.applyingNetEvent) {
      this.onNetInput?.({ kind: 'transformKayn', form });
      return;
    }
    c.kaynForm = form;
    c.kaynReadyForm = null;
    c.kaynAltUnlockT = 0;
    if (form === 'shadow') {
      c.kaynShadowArmed = true;
      c.kaynShadowPassiveT = 3.0;
    }
    FX.kaynTransformBurst(c.pos, form);
    this.audio.sfx('kaynTransform');
    if (c === this.player) {
      this.cam.shake = Math.max(this.cam.shake, 0.36);
      this.float(
        c.pos,
        form === 'shadow' ? '그림자 암살자 각성!' : '다르킨 라아스트 각성!',
        form === 'shadow' ? '#38bdf8' : '#ef4444',
      );
    }
    if (this.netRole === 'host' && !this.applyingNetEvent && c.netId) {
      this.emitNetEvent({ kind: 'transformKayn', srcId: c.netId, form });
    }
    c.recalc(false);
    this.emitHud();
  }

  possessViegoSoul(c: Champion, soul: ViegoSoulEntity) {
    if (soul.dead || !c.alive) return;
    soul.consume();
    const toSoul = soul.pos.clone().sub(c.pos).setY(0);
    const d = toSoul.length();
    const dir =
      d > 0.05
        ? toSoul.divideScalar(d)
        : V(Math.sin(c.mesh.rotation.y), 0, Math.cos(c.mesh.rotation.y));
    c.face(dir);
    c.moveT = null;
    c.atkT = null;
    c.cancelRecall();
    c.viegoPossessDashT = 0.42;
    c.viegoPossessT = 8.0;
    c.viegoPossessName = soul.victimName;
    c.viegoFreeRT = 8.0;
    c.cd[0] = 0;
    c.cd[1] = 0;
    c.cd[2] = 0;
    const heal = Math.max(45, soul.victimMaxHp * (0.08 + c.cr * 0.05 + Math.max(0, c.ad - c.def.ad) * 0.00025));
    c.hp = Math.min(c.maxhp, c.hp + heal);
    c.recalc(false);
    if (d > 0.25) {
      c.dash = {
        dir,
        sp: 16,
        left: d,
        dmg: 0,
        kind: 'viegoPossess',
        from: c.pos.clone(),
      };
    } else {
      FX.viegoPossess(c.pos, c.rig.skinAccent ?? 0x2dd4bf, c.rig.skinTrim ?? 0x99f6e4);
    }
    this.audio.sfx('viegoPossess');
    if (c === this.player || c.seenBy(this.playerTeam)) {
      this.float(c.pos, `영혼 지배: ${soul.victimName}!`, '#2dd4bf');
    }
  }

  castSpellFromUI(idx: number) {
    if (!this.running || this.paused || this.isSpectator) return;
    const g = this.ground();
    if (this.isGuest) {
      this.onNetInput?.({ kind: 'spell', spellIdx: idx, x: g.x, z: g.z });
      return;
    }
    SpellSystem.cast(this.player, idx, g);
  }

  buyItem(itemIdx: number, quiet = false) {
    if (!this.running || !this.player || this.isSpectator) return;
    if (this.isGuest) {
      this.onNetInput?.({ kind: 'buy', itemIdx });
      return;
    }
    this.executeShopAction(this.player, 'buy', itemIdx, quiet);
  }

  sellItem(slotIdx: number) {
    if (!this.running || !this.player || this.isSpectator) return;
    if (this.isGuest) {
      this.onNetInput?.({ kind: 'sell', slotIdx });
      return;
    }
    this.executeShopAction(this.player, 'sell', slotIdx);
  }

  undoItem() {
    if (!this.running || !this.player || this.isSpectator) return;
    if (this.isGuest) {
      this.onNetInput?.({ kind: 'undo' });
      return;
    }
    this.executeShopAction(this.player, 'undo', 0);
  }

  private executeShopAction(c: Champion, action: 'buy' | 'sell' | 'undo', idx: number, quiet = false) {
    const targetSlot = `${c.team}_${c.roleIdx}`;
    const sendFeedback = (ok: boolean, msg?: string) => {
      if (c === this.player) {
        this.onShopFeedback?.(ok, msg);
      } else if (this.netRole === 'host') {
        this.emitNetEvent({ kind: 'shopResult', targetSlot, ok, msg });
      }
    };
    if (action === 'buy') {
      const res = ItemSystem.buy(c, idx, c === this.player ? this.audio : undefined);
      if (res.ok) {
        c.undoStack.push({ k: 'b', i: idx, g: res.cost, consumed: res.consumed });
        sendFeedback(true, '');
      } else if (!quiet) {
        if (res.reason === 'pet_limit') {
          sendFeedback(false, '정글 펫은 1마리만 보유할 수 있습니다');
        } else {
          const info = ItemSystem.getUpgradeInfo(c.items, idx);
          sendFeedback(false, !info.canFit ? '인벤토리가 가득 찼습니다' : '골드가 부족합니다');
        }
      }
      return;
    }
    if (action === 'sell') {
      if (idx < 0 || idx >= c.items.length) return;
      const itemId = c.items[idx];
      c.undoStack.push({ k: 's', i: itemId, g: ITEMS[itemId].c * 0.7 });
      ItemSystem.sell(c, idx);
      sendFeedback(true, '');
      return;
    }
    const u = c.undoStack.pop();
    if (!u) return;
    if (u.k === 'b') {
      const j = c.items.lastIndexOf(u.i);
      if (j >= 0) {
        c.items.splice(j, 1);
        c.gold += u.g;
        if (u.consumed?.length) {
          u.consumed.forEach(ci => {
            if (c.items.length < 6) c.items.push(ci);
          });
        }
        c.recalc(false);
      }
    } else if (c.items.length < 6 && c.gold >= u.g) {
      c.gold -= u.g;
      c.items.push(u.i);
      c.recalc(false);
    }
    sendFeedback(true, '');
  }

  setHudPreview(kind: 'skill' | 'spell' | null, idx = 0) {
    this.hudPreview = kind ? { kind, idx } : null;
  }

  spawnZacBlob(owner: Champion, nearPos: THREE.Vector3) {
    if (!owner.alive || owner.zacReviveT > 0) return;
    const angle = Math.random() * Math.PI * 2;
    const dist = 2.1 + Math.random() * 1.4;
    const targetPos = nearPos.clone().add(V(Math.cos(angle) * dist, 0, Math.sin(angle) * dist));
    CombatSystem.resolve(targetPos, 0.55);
    this.zacBlobs.push(new ZacBlobEntity(this, owner, nearPos, targetPos));
  }

  getSkillIndicatorSpec(c: Champion, i: number): SkillIndicatorSpec {
    const id = c.def.id;
    if (id === 'yasuo') {
      if (i === 0) return c.qStacks >= 2 ? { shape: 'line', range: 14.5, width: 2.2, color: 0x38bdf8 } : { shape: 'line', range: 5.5, width: 1.5, color: 0x7dd3fc };
      if (i === 1) return { shape: 'line', range: 4.5, width: 6.2, color: 0x7dd3fc };
      if (i === 2) return { shape: 'circle', range: 6.2, color: 0x38bdf8 };
      return { shape: 'circle', range: 14.0, color: 0xfacc15 };
    }
    if (id === 'yone') {
      if (i === 0) return c.qStacks >= 2 ? { shape: 'line', range: 10.5, width: 2.0, color: 0x38bdf8 } : { shape: 'line', range: 5.2, width: 1.5, color: 0xbae6fd };
      if (i === 1) return { shape: 'cone', range: 6.4, angle: Math.PI * 0.56, color: 0xf43f5e };
      if (i === 2) return { shape: 'line', range: 4.2, width: 1.4, color: 0xf43f5e };
      return { shape: 'line', range: 13.0, width: 2.6, color: 0xf43f5e };
    }
    if (id === 'diana') {
      if (i === 0) return { shape: 'aoe', range: 11.2, radius: 2.2, color: 0x38bdf8 };
      if (i === 1) return { shape: 'circle', range: 3.4, color: 0x818cf8 };
      if (i === 2) return { shape: 'circle', range: 9.2, color: 0x7dd3fc };
      return { shape: 'circle', range: 6.5, color: 0xc084fc };
    }
    if (id === 'pyke') {
      if (i === 0) return { shape: 'line', range: 10.8, width: 1.4, color: 0x2dd4bf };
      if (i === 1) return { shape: 'circle', range: 5.8, color: 0x14b8a6 };
      if (i === 2) return { shape: 'line', range: 6.6, width: 1.7, color: 0x5eead4 };
      return { shape: 'aoe', range: 12.0, radius: 3.6, color: 0xf43f5e };
    }
    if (id === 'akali') {
      if (i === 0) return { shape: 'cone', range: 5.2, angle: Math.PI * 0.42, color: 0x34d399 };
      if (i === 1) return { shape: 'aoe', range: 4.5, radius: 4.6, color: 0x10b981 };
      if (i === 2) return c.akaliEMarkT > 0 ? { shape: 'circle', range: 18.0, color: 0x34d399 } : { shape: 'line', range: 10.0, width: 1.3, color: 0x34d399 };
      return { shape: 'line', range: c.akaliR2T > 0 ? 9.5 : 8.5, width: 1.9, color: c.akaliR2T > 0 ? 0xf43f5e : 0x34d399 };
    }
    if (id === 'mordekaiser') {
      if (i === 0) return { shape: 'line', range: 6.2, width: 2.2, color: 0x2dd4bf };
      if (i === 1) return { shape: 'circle', range: 3.4, color: 0x5eead4 };
      if (i === 2) return { shape: 'line', range: 9.2, width: 2.6, color: 0x14b8a6 };
      return { shape: 'circle', range: 8.8, color: 0x5eead4 };
    }
    if (id === 'sylas') {
      if (i === 0) return { shape: 'aoe', range: 8.2, radius: 2.65, color: 0xc084fc };
      if (i === 1) return { shape: 'circle', range: 6.2, color: 0xa855f7 };
      if (i === 2) return c.sylasE2T > 0 ? { shape: 'line', range: 10.2, width: 1.5, color: 0xe9d5ff } : { shape: 'line', range: 4.6, width: 1.5, color: 0xc084fc };
      if (c.sylasStolenId) {
        return { shape: 'circle', range: 10.5, color: 0xfde047 };
      }
      return { shape: 'circle', range: 10.5, color: 0xa855f7 };
    }
    if (id === 'volibear') {
      if (i === 0) return { shape: 'circle', range: 4.0, color: 0x38bdf8 };
      if (i === 1) return { shape: 'circle', range: 4.4, color: 0xf43f5e };
      if (i === 2) return { shape: 'aoe', range: 10.5, radius: 3.4, color: 0x7dd3fc };
      return { shape: 'aoe', range: 8.8, radius: 5.2, color: 0x38bdf8 };
    }
    if (id === 'zac') {
      if (i === 0) return { shape: 'line', range: 7.4, width: 1.5, color: 0x4ade80 };
      if (i === 1) return { shape: 'circle', range: 3.35, color: 0x22c55e };
      if (i === 2) {
        const range = c.zacECharging ? 4.2 + Math.min(1, c.zacEChargeT / 1.15) * 11.8 : 16.0;
        return { shape: 'aoe', range, radius: 3.55, color: 0x4ade80 };
      }
      return { shape: 'circle', range: 3.6, color: 0xa855f7 };
    }
    if (id === 'hecarim') {
      if (i === 0) return { shape: 'circle', range: 3.75, color: 0x34d399 };
      if (i === 1) return { shape: 'circle', range: 4.4, color: 0x10b981 };
      if (i === 2) return { shape: 'circle', range: 3.6, color: 0x6ee7b7 };
      return { shape: 'line', range: 13.5, width: 4.4, color: 0x10b981 };
    }
    if (id === 'darius') {
      if (i === 0) return { shape: 'circle', range: 4.6, color: 0xef4444 };
      if (i === 1) return { shape: 'circle', range: 3.0, color: 0xf43f5e };
      if (i === 2) return { shape: 'cone', range: 6.2, angle: Math.PI * 0.34, color: 0xdc2626 };
      return { shape: 'circle', range: 5.6, color: 0xef4444 };
    }
    if (id === 'pantheon') {
      if (i === 0) {
        if (c.panthQCharging && c.panthQChargeT >= 0.25) {
          return { shape: 'line', range: 12.4, width: 1.7, color: 0xfacc15 };
        }
        return { shape: 'line', range: 6.0, width: 1.65, color: c.panthStacks >= 5 ? 0xfacc15 : 0xf59e0b };
      }
      if (i === 1) return { shape: 'circle', range: 6.8, color: 0xf59e0b };
      if (i === 2) return { shape: 'cone', range: 5.5, angle: Math.PI * 0.44, color: c.panthEWasEmp || c.panthStacks >= 5 ? 0xfacc15 : 0x38bdf8 };
      return { shape: 'aoe', range: 34.0, radius: 4.5, color: 0xf59e0b };
    }
    if (id === 'sett') {
      if (i === 0) return { shape: 'circle', range: 3.3, color: 0xf59e0b };
      if (i === 1) return { shape: 'line', range: 7.4, width: 3.8, color: 0xfacc15 };
      if (i === 2) return { shape: 'line', range: 4.9, width: 3.6, color: 0xf97316 };
      return { shape: 'circle', range: 4.6, color: 0xef4444 };
    }
    if (id === 'missfortune') {
      if (i === 0) return { shape: 'line', range: 9.6, width: 1.4, color: 0xf43f5e };
      if (i === 1) return { shape: 'circle', range: 3.4, color: 0xfbbf24 };
      if (i === 2) return { shape: 'aoe', range: 12.5, radius: 3.8, color: 0xf43f5e };
      return { shape: 'cone', range: 14.5, angle: Math.PI * 0.34, color: 0xfde047 };
    }
    if (id === 'leblanc') {
      if (i === 0) return { shape: 'circle', range: 9.6, color: 0xe879f9 };
      if (i === 1) return c.lbWPadT > 0 ? { shape: 'circle', range: 2.8, color: 0xf59e0b } : { shape: 'aoe', range: 8.5, radius: 3.35, color: 0xe879f9 };
      if (i === 2) return { shape: 'line', range: 10.8, width: 1.5, color: 0xc084fc };
      if (c.lbRWPadT > 0) return { shape: 'circle', range: 2.8, color: 0xfde047 };
      return c.lbLastSkill === 1
        ? { shape: 'aoe', range: 8.5, radius: 3.35, color: 0xf59e0b }
        : c.lbLastSkill === 2
          ? { shape: 'line', range: 10.8, width: 1.5, color: 0xf59e0b }
          : { shape: 'circle', range: 9.6, color: 0xf59e0b };
    }
    if (id === 'lucian') {
      if (i === 0) return { shape: 'line', range: 12.6, width: 2.1, color: 0x38bdf8 };
      if (i === 1) return { shape: 'line', range: 10.5, width: 1.6, color: 0xfde047 };
      if (i === 2) return { shape: 'line', range: 6.2, width: 1.4, color: 0x7dd3fc };
      return { shape: 'line', range: 13.5, width: 1.8, color: 0x38bdf8 };
    }
    if (id === 'masteryi') {
      if (i === 0) return { shape: 'circle', range: 8.8, color: 0x34d399 };
      if (i === 1) return { shape: 'circle', range: 2.8, color: 0xfacc15 };
      if (i === 2) return { shape: 'circle', range: 3.4, color: 0xfde047 };
      return { shape: 'circle', range: 4.6, color: 0x10b981 };
    }
    if (id === 'leesin') {
      if (i === 0) return c.leeQMarkT > 0 ? { shape: 'circle', range: 16.5, color: 0xef4444 } : { shape: 'line', range: 13.5, width: 1.5, color: 0xf59e0b };
      if (i === 1) return c.leeW2T > 0 ? { shape: 'circle', range: 3.4, color: 0xfacc15 } : { shape: 'circle', range: 8.2, color: 0xf59e0b };
      if (i === 2) return c.leeE2T > 0 ? { shape: 'circle', range: 7.2, color: 0xef4444 } : { shape: 'circle', range: 4.65, color: 0xf59e0b };
      return { shape: 'circle', range: 4.9, color: 0xf97316 };
    }
    if (id === 'viego') {
      if (i === 0) return { shape: 'line', range: 7.8, width: 1.55, color: 0x2dd4bf };
      if (i === 1) {
        const range = c.viegoWCharging ? 6.8 + Math.min(1, c.viegoWChargeT / 1.0) * 4.4 : 11.2;
        return { shape: 'line', range, width: 1.5, color: 0x5eead4 };
      }
      if (i === 2) return { shape: 'aoe', range: 3.0, radius: 5.4, color: 0x14b8a6 };
      return { shape: 'aoe', range: 8.4, radius: 3.8, color: c.viegoFreeRT > 0 ? 0xfacc15 : 0x2dd4bf };
    }
    if (id === 'blitzcrank') {
      if (i === 0) return { shape: 'line', range: 13.5, width: 1.45, color: 0x60a5fa };
      if (i === 1) return { shape: 'circle', range: 3.4, color: 0x38bdf8 };
      if (i === 2) return { shape: 'circle', range: 3.0, color: 0xfacc15 };
      return { shape: 'circle', range: 6.0, color: 0x818cf8 };
    }
    if (id === 'xinzhao') {
      if (i === 0) return { shape: 'circle', range: 3.0, color: 0xfacc15 };
      if (i === 1) return { shape: 'line', range: 11.5, width: 1.55, color: 0x38bdf8 };
      if (i === 2) {
        const hasChallenged = this.units.some(
          u => u.alive && u.team !== c.team && u.xinChallengeTeam === c.team && u.xinChallengeUntil > this.t && u.pos.distanceTo(c.pos) <= 11.2 + u.r,
        );
        return { shape: 'circle', range: hasChallenged ? 11.2 : 6.8, color: hasChallenged ? 0xfacc15 : 0x3b82f6 };
      }
      return { shape: 'circle', range: 5.2, color: 0xfacc15 };
    }
    if (id === 'aatrox') {
      if (i === 0) {
        const step = c.aatroxQT > 0 ? c.aatroxQStep : 0;
        if (step === 0) return { shape: 'line', range: 8.5, width: 2.3, color: 0xef4444 };
        if (step === 1) return { shape: 'cone', range: 7.0, angle: Math.PI * 0.84, color: 0xef4444 };
        return { shape: 'aoe', range: 2.0, radius: 4.8, color: 0xf97316 };
      }
      if (i === 1) return { shape: 'line', range: 11.5, width: 1.4, color: 0xdc2626 };
      if (i === 2) return { shape: 'line', range: 4.5, width: 1.3, color: 0xf97316 };
      return { shape: 'circle', range: 6.5, color: 0xef4444 };
    }
    if (id === 'kayn') {
      const col = c.kaynForm === 'shadow' ? 0x38bdf8 : c.kaynForm === 'rhaast' ? 0xef4444 : 0x94a3b8;
      if (i === 0) return { shape: 'line', range: 4.8, width: 2.3, color: col };
      if (i === 1) return { shape: 'line', range: c.kaynForm === 'shadow' ? 11.8 : 9.2, width: 1.7, color: col };
      if (i === 2) return { shape: 'circle', range: 4.2, color: col };
      return { shape: 'circle', range: c.kaynForm === 'shadow' ? 8.5 : 5.8, color: col };
    }
    // Garen
    if (i === 0) return { shape: 'circle', range: 3.2, color: 0xfacc15 };
    if (i === 1) return { shape: 'circle', range: 3.0, color: 0xfbbf24 };
    if (i === 2) return { shape: 'circle', range: 4.0, color: 0xfde047 };
    return { shape: 'aoe', range: 14.0, radius: 4.5, color: 0xfacc15 };
  }

  getSpellIndicatorSpec(spellId: number): SkillIndicatorSpec {
    if (spellId === 0) return { shape: 'line', range: 6.5, width: 1.3, color: 0xfef08a };
    if (spellId === 1) return { shape: 'circle', range: 7.2, color: 0xf97316 };
    if (spellId === 2 || spellId === 9) return { shape: 'circle', range: 8.5, color: 0x4ade80 };
    if (spellId === 5) return { shape: 'circle', range: 7.2, color: 0xf59e0b };
    if (spellId === 8) return { shape: 'circle', range: 6.2, color: 0xfacc15 };
    if (spellId === 10) return { shape: 'line', range: 15.0, width: 1.2, color: 0xe0f2fe };
    return { shape: 'circle', range: 3.5, color: 0x38bdf8 };
  }

  private initFogOfWar(sc: THREE.Scene) {
    const N = this.FOG_N;
    this.fogTexData = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      this.fogTexData[i * 4 + 0] = 3;
      this.fogTexData[i * 4 + 1] = 8;
      this.fogTexData[i * 4 + 2] = 18;
      this.fogTexData[i * 4 + 3] = 165;
    }
    const tex = new THREE.DataTexture(this.fogTexData, N, N, THREE.RGBAFormat);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.flipY = true;
    tex.needsUpdate = true;
    this.fogTex = tex;

    const span = 144 * MAP_SCALE;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(span, span), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.052;
    mesh.renderOrder = 3;
    sc.add(mesh);
    this.fogMesh = mesh;
  }

  private updateFogOfWar() {
    if (!this.fogTex) return;
    const N = this.FOG_N;
    if (this.isSpectator) {
      for (let i = 3; i < this.fogTexData.length; i += 4) {
        this.fogTexData[i] = 0;
      }
      this.fogTex.needsUpdate = true;
      const mctx = this.fogCanvas.getContext('2d');
      if (mctx) mctx.clearRect(0, 0, N, N);
      return;
    }
    const span = 144 * MAP_SCALE;
    const half = span / 2;
    const cell = span / N;

    // Collect allied vision circles + active Scuttle shrines
    const sources: { x: number; z: number; r: number }[] = [];
    for (const u of this.units) {
      if (!u.alive || u.team !== this.playerTeam) continue;
      const r = u.type === 'nexus' ? 24 : u.type === 'tower' ? 20 : u.type === 'champ' ? 19.5 : 12.5;
      sources.push({ x: u.pos.x, z: u.pos.z, r });
    }
    if (this.isGuest) {
      for (const wd of this.netWards) {
        if (wd.team === this.playerTeam) {
          sources.push({ x: wd.x, z: wd.z, r: 11.5 });
        }
      }
    } else {
      for (const wd of this.wards) {
        if (!wd.dead && wd.team === this.playerTeam) {
          sources.push({ x: wd.pos.x, z: wd.pos.z, r: 11.5 });
        }
      }
    }
    for (const sh of this.scuttleShrineVision) {
      if (sh.team === this.playerTeam && sh.until > this.t) {
        sources.push({ x: sh.x, z: sh.z, r: 14.5 });
      }
    }

    const mctx = this.fogCanvas.getContext('2d');
    const img = mctx ? mctx.createImageData(N, N) : null;
    const mmSpan = MM_SPAN;
    const mmHalf = mmSpan / 2;
    const mmCell = mmSpan / N;

    for (let gz = 0; gz < N; gz++) {
      const wz = -half + (gz + 0.5) * cell;
      const mz = -mmHalf + (gz + 0.5) * mmCell;
      for (let gx = 0; gx < N; gx++) {
        const wx = -half + (gx + 0.5) * cell;
        const mx = -mmHalf + (gx + 0.5) * mmCell;

        let maxVis = 0;
        for (let s = 0; s < sources.length; s++) {
          const src = sources[s];
          const dx = wx - src.x;
          const dz = wz - src.z;
          const d2 = dx * dx + dz * dz;
          const outer = src.r;
          if (d2 < outer * outer) {
            const inner = outer * 0.72;
            const d = Math.sqrt(d2);
            const v = d <= inner ? 1 : 1 - (d - inner) / Math.max(0.01, outer - inner);
            if (v > maxVis) {
              maxVis = v;
              if (maxVis >= 1) break;
            }
          }
        }
        const alpha3d = Math.round((1 - maxVis) * 168);
        const idx = (gz * N + gx) * 4;
        this.fogTexData[idx + 0] = 3;
        this.fogTexData[idx + 1] = 8;
        this.fogTexData[idx + 2] = 18;
        this.fogTexData[idx + 3] = alpha3d;

        if (img) {
          let mmVis = 0;
          for (let s = 0; s < sources.length; s++) {
            const src = sources[s];
            const dx = mx - src.x;
            const dz = mz - src.z;
            const d2 = dx * dx + dz * dz;
            const outer = src.r;
            if (d2 < outer * outer) {
              const inner = outer * 0.72;
              const d = Math.sqrt(d2);
              const v = d <= inner ? 1 : 1 - (d - inner) / Math.max(0.01, outer - inner);
              if (v > mmVis) {
                mmVis = v;
                if (mmVis >= 1) break;
              }
            }
          }
          img.data[idx + 0] = 2;
          img.data[idx + 1] = 6;
          img.data[idx + 2] = 15;
          img.data[idx + 3] = Math.round((1 - mmVis) * 178);
        }
      }
    }
    this.fogTex.needsUpdate = true;
    if (mctx && img) mctx.putImageData(img, 0, 0);
  }

  onDragonSpawn(el: DragonElement) {
    this.dragonEl = el;
    const def = DRAGON_DEFS[el];
    if (this.dragonUnit) {
      updateDragonElementVisual(this.dragonUnit.rig, el);
      const labelSpan = this.dragonUnit.el.querySelector('span');
      if (labelSpan) {
        labelSpan.textContent = def.name;
        labelSpan.style.color = def.hex;
      }
      const fill = this.dragonUnit.el.firstChild as HTMLElement | null;
      if (fill) fill.style.background = def.hex;
    }
    this.dragonBanner = {
      id: ++this.dragonBannerSeq,
      kind: 'spawn',
      element: el,
      name: def.name,
      buffDesc: def.buffDesc,
      hex: def.hex,
    };
    this.dragonBannerT = 5.4;
    this.audio.sfx('dragonSpawn');
    FX.ring(V(DRAGON_PIT.x, 0, DRAGON_PIT.z), 5.6, def.glow3d, 0.9);
    this.minimapPings.push({ x: DRAGON_PIT.x, z: DRAGON_PIT.z, color: def.hex, t: 3.0 });
    if (this.netRole === 'host' && !this.applyingNetEvent) {
      this.emitNetEvent({ kind: 'dragonSpawn', el });
    }
  }

  onDragonSlain(el: DragonElement, killerTeam: number) {
    const def = DRAGON_DEFS[el];
    this.dragonTeamBuffs[killerTeam].push(el);
    this.units.forEach(u => {
      if (u instanceof Champion && u.team === killerTeam) {
        u.recalc(false);
      }
    });
    this.dragonBanner = {
      id: ++this.dragonBannerSeq,
      kind: 'slay',
      element: el,
      killerTeam,
      name: def.name,
      buffDesc: def.buffDesc,
      hex: def.hex,
    };
    this.dragonBannerT = 5.6;
    this.audio.sfx('dragonSlay');
    FX.ball(V(DRAGON_PIT.x, 0, DRAGON_PIT.z), 4.6, def.glow3d, 0.85);
    if (this.netRole === 'host' && !this.applyingNetEvent) {
      this.emitNetEvent({ kind: 'dragonSlay', el, killerTeam });
    }
  }

  onStructureDestroyed(kind: 'tower' | 'inhib', destroyedTeam: number, destroyer: Unit | null) {
    if (kind === 'tower') {
      this.turretsDestroyed[1 - destroyedTeam]++;
    }
    const killerChamp = destroyer instanceof Champion ? destroyer : null;
    this.towerBanner = {
      id: ++this.towerBannerSeq,
      kind,
      destroyerTeam: 1 - destroyedTeam,
      destroyedTeam,
      killerId: killerChamp?.def.id,
      killerName: killerChamp?.def.n,
    };
    this.towerBannerT = 4.6;
    if (this.netRole === 'host' && !this.applyingNetEvent) {
      this.emitNetEvent({
        kind: 'structDown',
        structKind: kind,
        destroyedTeam,
        destroyerId: destroyer?.netId ?? null,
      });
    }
  }

  startRecall(targetChamp?: Champion) {
    if (!this.running || (!targetChamp && this.paused)) return;
    const c = targetChamp ?? this.player;
    if (!c.alive || c.dash || c.airborneT > 0 || c.stunT > 0 || (!this.applyingNetEvent && c.recall > 0)) return;
    if (this.isGuest && !targetChamp && !this.applyingNetEvent) {
      c.moveT = null;
      c.amove = false;
      this.onNetInput?.({ kind: 'recall' });
      return;
    }
    c.moveT = null;
    c.atkT = null;
    c.amove = false;
    c.tpT = 0;
    c.an = null;
    c.recall = 8;
    if (!c.recallVfx) {
      c.recallVfx = buildRecallEffectMesh();
      c.mesh.add(c.recallVfx.group);
    }
    if (c === this.player) {
      this.audio.sfx('recallStart');
      this.float(c.pos, '귀환 중...', '#5eead4');
    } else if (c.seenBy(this.playerTeam)) {
      this.audio.sfx('recallStart');
    }
    if (this.netRole === 'host' && !this.applyingNetEvent && c.netId) {
      this.emitNetEvent({ kind: 'recall', srcId: c.netId });
    }
  }

  spectateChampion(champSlotZeroToNine: number) {
    if (!this.running || !this.isSpectator) return;
    const champs = this.units.filter((u): u is Champion => u instanceof Champion);
    const target = champs[champSlotZeroToNine];
    if (!target) return;
    this.player = target;
    if (this.cam) {
      this.cam.f.copy(target.pos);
    }
    this.emitHud();
  }

  triggerEmote(targetChamp?: Champion) {
    if (!targetChamp && this.isSpectator) return;
    const c = targetChamp ?? this.player;
    if (!this.running || (!targetChamp && this.paused) || !c.alive) return;
    if (!targetChamp && !this.applyingNetEvent) {
      if (this.t - this.lastEmoteT < 1.2) return;
      this.lastEmoteT = this.t;
      if (this.isGuest) {
        this.onNetInput?.({ kind: 'emote' });
        return;
      }
    }
    FX.thumbsUpEmote(c.pos);
    this.audio.sfx('emote');
    if (this.netRole === 'host' && !this.applyingNetEvent && c.netId) {
      this.emitNetEvent({ kind: 'emote', srcId: c.netId });
    }
  }

  toggleCamLock() {
    if (!this.running || !this.cam) return;
    this.cam.lock = !this.cam.lock;
    this.float(this.player.pos, this.cam.lock ? '카메라 고정' : '카메라 해제', '#8ff');
  }

  triggerPing(kind: PingKind, pos: THREE.Vector3, team = this.playerTeam) {
    if (team === this.playerTeam) {
      const def = PING_DEFS[kind];
      FX.smartPing(pos, kind);
      this.audio.sfx(def.sfx);
      this.minimapPings.push({ x: pos.x, z: pos.z, color: def.color, t: 2.2 });
      this.float(pos, def.label, def.color);
    }
    if (this.netRole === 'host' && !this.applyingNetEvent) {
      this.emitNetEvent({ kind: 'ping', pingKind: kind, x: pos.x, z: pos.z, team });
    }
  }

  commitSmartPing(kind: PingKind | null) {
    const pos = this.pingWheelPos;
    this.pingWheelPos = null;
    if (!pos || !kind || !this.running) return;
    if (this.isGuest) {
      this.onNetInput?.({ kind: 'ping', pingKind: kind, x: pos.x, z: pos.z });
      return;
    }
    this.triggerPing(kind, pos, this.playerTeam);
  }

  private onContextMenu = (e: MouseEvent) => e.preventDefault();
  private onMouseMove = (e: MouseEvent) => {
    this.mx = e.clientX;
    this.my = e.clientY;
  };
  private onGlobalMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.minimapPeeking = false;
    }
  };
  private onGlobalTouchEnd = () => {
    this.minimapPeeking = false;
  };
  private onWheel = (e: WheelEvent) => {
    if (this.cam) {
      this.cam.zoom = Math.max(0.55, Math.min(1.6, this.cam.zoom * (e.deltaY > 0 ? 1.08 : 0.92)));
    }
  };
  private onMouseDown = (e: MouseEvent) => {
    if (!this.running || this.paused || this.isSpectator || !this.player.alive) return;
    this.mx = e.clientX;
    this.my = e.clientY;
    const g = this.ground();
    if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      this.pingWheelPos = g;
      this.onPingWheel?.(true, e.clientX, e.clientY);
      return;
    }
    const c = this.player;
    if (e.button === 2) {
      if (c.zacECharging) {
        c.zacECharging = false;
        c.zacEChargeT = 0;
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        this.engCancelPingFeedback(c);
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 2 });
        return;
      }
      if (c.viegoWCharging) {
        c.viegoWCharging = false;
        c.viegoWChargeT = 0;
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        this.float(c.pos, '망령의 나락 취소', '#5eead4');
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 1 });
        return;
      }
      if (!c.panthQCharging && (this.heldSkill !== null || this.heldSpell !== null)) {
        this.heldSkill = null;
        this.heldSpell = null;
        this.rangeOverlay?.hide();
        return;
      }
      this.amode = false;
      this.setCursor();
      const t = this.pick();
      if (this.isGuest) {
        if (t && t.netId) {
          c.moveT = null;
          c.amove = false;
          this.onNetInput?.({ kind: 'attack', targetNetId: t.netId });
          FX.ring(t.pos, t.r * 2 + 1, 0xff4444, 0.4);
        } else {
          if (c.alive) {
            c.zacECharging = false;
            c.zacEChargeT = 0;
            c.viegoWCharging = false;
            c.viegoWChargeT = 0;
            c.cancelRecall();
            c.moveT = g.clone();
            c.amove = false;
          }
          this.sendMoveInput(g.x, g.z, false);
          FX.ring(g, 1, 0x66ff88, 0.5);
        }
        return;
      }
      c.cancelRecall();
      if (t) {
        c.atkT = t;
        c.moveT = null;
        c.amove = false;
        FX.ring(t.pos, t.r * 2 + 1, 0xff4444, 0.4);
      } else {
        c.atkT = null;
        c.moveT = g;
        c.amove = false;
        FX.ring(g, 1, 0x66ff88, 0.5);
      }
    } else if (e.button === 0 && this.amode) {
      if (c.zacECharging) return;
      this.amode = false;
      this.setCursor();
      if (this.isGuest) {
        if (c.alive) {
          c.zacECharging = false;
          c.zacEChargeT = 0;
          c.viegoWCharging = false;
          c.viegoWChargeT = 0;
          c.cancelRecall();
          c.moveT = g.clone();
          c.amove = true;
        }
        this.sendMoveInput(g.x, g.z, true);
        FX.ring(g, 1, 0xffaa44, 0.5);
        return;
      }
      c.moveT = g;
      c.amove = true;
      c.atkT = null;
      c.cancelRecall();
      FX.ring(g, 1, 0xffaa44, 0.5);
    }
  };

  private engCancelPingFeedback(c: Champion) {
    this.float(c.pos, '새총 취소', '#86efac');
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.running) return;
    const k = e.code;

    if (this.isSpectator) {
      if (k === 'Escape') {
        this.onPauseToggle();
        return;
      }
      if (this.paused) return;
      if (k === 'KeyY') {
        this.toggleCamLock();
        return;
      }
      if (k === 'Space') {
        e.preventDefault();
        if (this.cam) this.cam.f.copy(this.player.pos);
        return;
      }
      const numDigits = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
      const dIdx = numDigits.indexOf(k);
      if (dIdx >= 0) {
        this.spectateChampion(dIdx);
      }
      return;
    }

    // Prevent Ctrl+W / Ctrl+Q / Ctrl+E / Ctrl+R browser shortcuts immediately
    const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(k);
    if (i >= 0 && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      if (!this.paused) this.learnSkill(i);
      return;
    }

    const c = this.player;
    if (k === 'Escape') {
      if (c.zacECharging) {
        c.zacECharging = false;
        c.zacEChargeT = 0;
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        this.engCancelPingFeedback(c);
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 2 });
        return;
      }
      if (c.panthQCharging) {
        c.panthQCharging = false;
        c.panthQChargeT = 0;
        c.cd[0] = Math.max(c.cd[0], 1.5);
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        this.float(c.pos, '혜성의 창 취소', '#f59e0b');
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 0 });
        return;
      }
      if (c.viegoWCharging) {
        c.viegoWCharging = false;
        c.viegoWChargeT = 0;
        this.heldSkill = null;
        this.rangeOverlay?.hide();
        this.float(c.pos, '망령의 나락 취소', '#5eead4');
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 1 });
        return;
      }
      if (this.heldSkill !== null || this.heldSpell !== null) {
        this.heldSkill = null;
        this.heldSpell = null;
        this.rangeOverlay?.hide();
        return;
      }
      if (this.amode) {
        this.amode = false;
        this.setCursor();
        return;
      }
      this.onPauseToggle();
      return;
    }
    if (this.paused) return;

    if (i >= 0) {
      if (e.repeat) return;
      const g = this.ground();
      if (
        c.def.id === 'pantheon' &&
        i === 0 &&
        c.alive &&
        c.sl[0] > 0 &&
        c.cd[0] <= 0 &&
        c.sil <= 0 &&
        c.mp >= c.def.cost[0] &&
        !c.dash &&
        c.panthET <= 0 &&
        c.panthRPhase === null &&
        c.airborneT <= 0 &&
        c.stunT <= 0 &&
        c.fearT <= 0
      ) {
        c.panthQCharging = true;
        c.panthQChargeT = 0;
        c.panthQChargeAim.copy(g);
        c.cancelRecall();
        this.heldSkill = 0;
        this.heldSpell = null;
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeStart', skillIdx: 0, x: g.x, z: g.z });
        return;
      }
      if (
        c.def.id === 'pantheon' &&
        i === 2 &&
        c.panthET > 0 &&
        c.cd[2] <= 0 &&
        c.alive &&
        c.sil <= 0 &&
        c.airborneT <= 0 &&
        c.stunT <= 0
      ) {
        if (this.isGuest) {
          this.onNetInput?.({ kind: 'skill', skillIdx: 2, x: g.x, z: g.z, variant: 'normal' });
        } else {
          SkillSystem.cast(c, 2, g);
        }
        return;
      }
      if (
        c.def.id === 'zac' &&
        i === 2 &&
        c.alive &&
        c.sl[2] > 0 &&
        c.cd[2] <= 0 &&
        c.sil <= 0 &&
        !c.dash &&
        c.airborneT <= 0 &&
        c.stunT <= 0 &&
        c.fearT <= 0 &&
        c.zacReviveT <= 0
      ) {
        c.zacECharging = true;
        c.zacEChargeT = 0;
        c.zacEChargeAim.copy(g);
        c.moveT = null;
        c.atkT = null;
        c.amove = false;
        c.cancelRecall();
        c.tpT = 0;
        this.audio.sfx('zacECharge');
        this.heldSkill = 2;
        this.heldSpell = null;
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeStart', skillIdx: 2, x: g.x, z: g.z });
        return;
      }
      if (
        c.def.id === 'viego' &&
        i === 1 &&
        c.alive &&
        c.sl[1] > 0 &&
        c.cd[1] <= 0 &&
        c.sil <= 0 &&
        !c.dash &&
        c.viegoPossessDashT <= 0 &&
        c.airborneT <= 0 &&
        c.stunT <= 0 &&
        c.fearT <= 0
      ) {
        c.viegoWCharging = true;
        c.viegoWChargeT = 0;
        c.viegoWChargeAim.copy(g);
        c.cancelRecall();
        c.tpT = 0;
        this.audio.sfx('viegoWCharge');
        this.heldSkill = 1;
        this.heldSpell = null;
        if (this.isGuest) this.onNetInput?.({ kind: 'skillChargeStart', skillIdx: 1, x: g.x, z: g.z });
        return;
      }
      if (c.alive && c.sl[i] > 0 && (c.cd[i] <= 0 || (c.def.id === 'viego' && i === 3 && c.viegoFreeRT > 0)) && c.sil <= 0) {
        this.heldSkill = i;
        this.heldSpell = null;
      }
      return;
    }
    if (k === 'KeyD' || k === 'KeyF') {
      if (e.repeat) return;
      const spIdx = k === 'KeyD' ? 0 : 1;
      if (c.alive && c.scd[spIdx] <= 0) {
        this.heldSpell = spIdx;
        this.heldSkill = null;
      }
    } else if (k === 'KeyA') {
      this.amode = true;
      this.setCursor();
    } else if (k === 'KeyS') {
      if (this.isGuest) {
        c.moveT = null;
        c.amove = false;
        c.cancelRecall();
        this.onNetInput?.({ kind: 'stop' });
        return;
      }
      c.moveT = c.atkT = null;
      c.amove = false;
      c.cancelRecall();
    } else if (k === 'KeyB') {
      this.startRecall();
    } else if (k === 'KeyT') {
      this.triggerEmote();
    } else if (k === 'KeyP') {
      this.onToggleShop();
    } else if (k === 'KeyY') {
      this.toggleCamLock();
    } else if (k === 'Space') {
      e.preventDefault();
      if (this.cam) this.cam.f.copy(c.pos);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (!this.running || this.paused || this.isSpectator) return;
    const k = e.code;
    const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(k);
    if (i >= 0 && this.heldSkill === i) {
      this.heldSkill = null;
      this.rangeOverlay?.hide();
      const g = this.ground();
      if (this.player.def.id === 'pantheon' && i === 0 && this.player.panthQCharging) {
        this.player.panthQCharging = false;
        const holdT = this.player.panthQChargeT;
        this.player.panthQChargeT = 0;
        if (this.isGuest) {
          this.onNetInput?.({ kind: 'skill', skillIdx: 0, x: g.x, z: g.z, holdT, variant: 'panthQ' });
        } else {
          SkillSystem.castPantheonQ(this.player, g, holdT, this);
        }
        return;
      }
      if (this.player.def.id === 'zac' && i === 2 && this.player.zacECharging) {
        const holdT = this.player.zacEChargeT;
        if (this.isGuest) {
          this.player.zacECharging = false;
          this.player.zacEChargeT = 0;
          this.onNetInput?.({ kind: 'skill', skillIdx: 2, x: g.x, z: g.z, holdT, variant: 'zacE' });
        } else {
          SkillSystem.launchZacE(this.player, g);
        }
        return;
      }
      if (this.player.def.id === 'viego' && i === 1 && this.player.viegoWCharging) {
        this.player.viegoWCharging = false;
        const holdT = this.player.viegoWChargeT;
        this.player.viegoWChargeT = 0;
        if (this.isGuest) {
          this.onNetInput?.({ kind: 'skill', skillIdx: 1, x: g.x, z: g.z, holdT, variant: 'viegoW' });
        } else {
          SkillSystem.releaseViegoW(this.player, g, holdT, this);
        }
        return;
      }
      if (this.isGuest) {
        this.onNetInput?.({ kind: 'skill', skillIdx: i, x: g.x, z: g.z, variant: 'normal' });
      } else {
        SkillSystem.cast(this.player, i, g);
      }
      return;
    }
    if (k === 'KeyD' && this.heldSpell === 0) {
      this.heldSpell = null;
      this.rangeOverlay?.hide();
      const g = this.ground();
      if (this.isGuest) {
        this.onNetInput?.({ kind: 'spell', spellIdx: 0, x: g.x, z: g.z });
      } else {
        SpellSystem.cast(this.player, 0, g);
      }
      return;
    }
    if (k === 'KeyF' && this.heldSpell === 1) {
      this.heldSpell = null;
      this.rangeOverlay?.hide();
      const g = this.ground();
      if (this.isGuest) {
        this.onNetInput?.({ kind: 'spell', spellIdx: 1, x: g.x, z: g.z });
      } else {
        SpellSystem.cast(this.player, 1, g);
      }
    }
  };

  private onWindowBlur = () => {
    this.heldSkill = null;
    this.heldSpell = null;
    this.hudPreview = null;
    this.minimapPeeking = false;
    if (this.player) {
      if (this.isGuest) {
        if (this.player.zacECharging) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 2 });
        if (this.player.panthQCharging) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 0 });
        if (this.player.viegoWCharging) this.onNetInput?.({ kind: 'skillChargeCancel', skillIdx: 1 });
      }
      this.player.zacECharging = false;
      this.player.zacEChargeT = 0;
      this.player.panthQCharging = false;
      this.player.panthQChargeT = 0;
      this.player.viegoWCharging = false;
      this.player.viegoWChargeT = 0;
    }
    this.rangeOverlay?.hide();
  };

  private onResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.cam) {
      this.cam.cam.aspect = window.innerWidth / window.innerHeight;
      this.cam.cam.updateProjectionMatrix();
    }
  };

  private minimapClientToWorld(clientX: number, clientY: number): THREE.Vector3 {
    const r = this.mmCanvas.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (clientX - r.left) / Math.max(1, r.width)));
    const fz = Math.max(0, Math.min(1, (clientY - r.top) / Math.max(1, r.height)));
    return V(
      Math.max(-MAP_BOUND, Math.min(MAP_BOUND, fx * MM_SPAN - MM_SPAN / 2)),
      0,
      Math.max(-MAP_BOUND, Math.min(MAP_BOUND, fz * MM_SPAN - MM_SPAN / 2)),
    );
  }

  private onMinimapPan = (e: MouseEvent) => {
    if (!this.running || !this.cam) return;
    if (e.type === 'mousedown') {
      if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.pingWheelPos = this.minimapClientToWorld(e.clientX, e.clientY);
        this.onPingWheel?.(true, e.clientX, e.clientY);
        return;
      }
      if (e.button === 2) {
        e.preventDefault();
        if (!this.paused && !this.isSpectator && this.player.alive) {
          const dest = this.minimapClientToWorld(e.clientX, e.clientY);
          const am = this.amode;
          this.amode = false;
          this.setCursor();
          if (this.isGuest) {
            this.player.zacECharging = false;
            this.player.zacEChargeT = 0;
            this.player.viegoWCharging = false;
            this.player.viegoWChargeT = 0;
            this.player.cancelRecall();
            this.player.moveT = dest.clone();
            this.player.amove = am;
            this.sendMoveInput(dest.x, dest.z, am);
            FX.ring(dest, 1.4, 0x66ff88, 0.5);
            return;
          }
          this.player.cancelRecall();
          this.player.atkT = null;
          this.player.moveT = dest;
          this.player.amove = am;
          FX.ring(dest, 1.4, 0x66ff88, 0.5);
        }
        return;
      }
      if (e.button !== 0) return;
    } else if (e.type === 'mousemove' && !(e.buttons & 1)) {
      return;
    }
    const world = this.minimapClientToWorld(e.clientX, e.clientY);
    this.minimapPeeking = true;
    this.cam.f.copy(world);
  };

  private onMinimapTouch = (e: TouchEvent) => {
    if (!this.running || !this.cam || !e.touches.length) return;
    e.preventDefault();
    const touch = e.touches[0];
    const world = this.minimapClientToWorld(touch.clientX, touch.clientY);
    this.minimapPeeking = true;
    this.cam.f.copy(world);
  };

  private bindEvents() {
    document.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onGlobalMouseUp);
    window.addEventListener('touchend', this.onGlobalTouchEnd);
    window.addEventListener('touchcancel', this.onGlobalTouchEnd);
    window.addEventListener('keydown', this.onKeyDown, { capture: true });
    window.addEventListener('keyup', this.onKeyUp, { capture: true });
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: true });
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.mmCanvas.addEventListener('mousedown', this.onMinimapPan);
    this.mmCanvas.addEventListener('mousemove', this.onMinimapPan);
    this.mmCanvas.addEventListener('touchstart', this.onMinimapTouch, { passive: false });
    this.mmCanvas.addEventListener('touchmove', this.onMinimapTouch, { passive: false });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!this.running) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private loop = () => {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (!this.paused) {
      this.update(dt);
    }
    if (this.scene && this.cam) {
      this.renderer.render(this.scene, this.cam.cam);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.loop);
    } else {
      this.frameId = requestAnimationFrame(this.loop);
    }
  };

  private update(dt: number) {
    if (this.isGuest) {
      this.updateGuest(dt);
      return;
    }
    if (this.matchEnding) {
      const me = this.matchEnding;
      me.t += dt;
      if (me.t < 1.15) {
        me.nexusUnit.crystal.rotation.y += dt * (4 + me.t * 14);
        me.nexusUnit.crystal.position.y += dt * 1.1;
        if (me.nexusUnit.ring) {
          me.nexusUnit.ring.rotation.z += dt * 9;
          me.nexusUnit.ring.rotation.y -= dt * 6;
        }
      } else if (!me.exploded) {
        me.exploded = true;
        me.nexusUnit.crystal.visible = false;
        if (me.nexusUnit.ring) me.nexusUnit.ring.visible = false;
        FX.nexusExplosion(me.nexusPos, me.nexusUnit.team);
        this.audio.sfx('nexusExplode');
        this.cam.shake = 1.2;
      }
      if (me.t >= 1.65 && !me.bannerSfx) {
        me.bannerSfx = true;
        const won = me.winTeam === this.playerTeam;
        this.audio.sfx(won ? 'win' : 'lose');
      }
      if (me.t >= 16.0 && !me.finished) {
        this.finishMatchNow();
        return;
      }
      FX.update(dt);
      this.cam.updateOutro(dt, me.nexusPos, this.sun);
      this.updateDOMOverlay(dt);
      this.emitHud();
      return;
    }

    this.t += dt;
    if (this.minionBannerT > 0) {
      this.minionBannerT = Math.max(0, this.minionBannerT - dt);
    }
    if (this.dragonBannerT > 0) {
      this.dragonBannerT -= dt;
      if (this.dragonBannerT <= 0) this.dragonBanner = null;
    }
    if (this.towerBannerT > 0) {
      this.towerBannerT -= dt;
      if (this.towerBannerT <= 0) this.towerBanner = null;
    }
    if (this.scuttleShrineVision.length) {
      this.scuttleShrineVision = this.scuttleShrineVision.filter(sh => sh.until > this.t);
    }
    if (this.minimapPings.length) {
      this.minimapPings = this.minimapPings.filter(pg => (pg.t -= dt) > 0);
    }
    if (this.t >= this.nw) {
      const interval = this.t >= 1800 ? 20 : this.t >= 840 ? 25 : 30;
      this.nw += interval;
      const waveNum = this.wn++;
      if (waveNum === 0) {
        this.minionBannerT = 4.6;
        this.audio.sfx('minionSpawn');
      }
      this.wave(waveNum);
    }
    if (this.killBannerT > 0) {
      this.killBannerT -= dt;
      if (this.killBannerT <= 0) this.activeKillBanner = null;
    }

    for (const u of this.units.slice()) {
      if (u instanceof Champion && u.ai) EnemyAISystem.think(u, dt);
      u.update(dt);
    }

    this.units.forEach(u => {
      u.inBrush =
        u.alive &&
        (u.type === 'champ' || u.type === 'minion') &&
        this.brush.some(b => (u.pos.x - b.x) ** 2 + (u.pos.z - b.z) ** 2 < b.r * b.r);
    });

    for (const u of this.units) {
      let yLift = 0;
      if (u.airborneT > 0 && u.airborneDur > 0) {
        const p = 1 - u.airborneT / u.airborneDur;
        yLift = Math.sin(p * Math.PI) * u.airbornePeak;
      } else if (u instanceof Champion && u.dash?.kind === 'dariusR' && u.dash.totalDist) {
        const p = Math.max(0, Math.min(1, 1 - u.dash.left / u.dash.totalDist));
        yLift = Math.sin(p * Math.PI) * 2.55;
      } else if (u instanceof Champion && u.dash?.kind === 'panthW' && u.dash.totalDist) {
        const p = Math.max(0, Math.min(1, 1 - u.dash.left / u.dash.totalDist));
        yLift = Math.sin(p * Math.PI) * 2.35;
      } else if (u instanceof Champion && u.dash?.kind === 'sylasE2') {
        const totalD = Math.max(1.2, u.dash.totalDist || 4.0);
        const p = Math.max(0, Math.min(1, 1 - u.dash.left / totalD));
        yLift = Math.sin(p * Math.PI) * Math.min(2.1, totalD * 0.28);
      } else if (u instanceof Champion && u.def.id === 'pantheon' && u.panthRPhase) {
        if (u.panthRPhase === 'ascend') {
          const p = Math.max(0, Math.min(1, 1 - u.panthRT / 0.52));
          yLift = p * p * 28;
        } else if (u.panthRPhase === 'descend') {
          const p = Math.max(0, Math.min(1, u.panthRT / 0.35));
          yLift = p * 28;
        }
      } else if (u instanceof Champion && u.def.id === 'sett' && u.settRPhase === 'slam') {
        const p = Math.max(0, Math.min(1, 1 - u.settRT / 0.58));
        yLift = Math.sin(p * Math.PI) * 4.4;
      } else if (u.settGrabbedBy && u.settGrabbedBy.settRPhase) {
        if (u.settGrabbedBy.settRPhase === 'lift') {
          const p = Math.max(0, Math.min(1, 1 - u.settGrabbedBy.settRT / 0.22));
          yLift = p * 1.45;
        } else {
          const p = Math.max(0, Math.min(1, 1 - u.settGrabbedBy.settRT / 0.58));
          yLift = Math.sin(p * Math.PI) * 4.4 + 1.38 * (1 - p * 0.42);
        }
      }
      u.mesh.position.set(u.pos.x, yLift, u.pos.z);
      u.mesh.visible =
        u.alive &&
        (this.isSpectator || u.seenBy(this.playerTeam)) &&
        !(u instanceof Champion && (u.zacReviveT > 0 || u.yiQActiveT > 0 || u.kaynRActiveT > 0));
    }

    this.units = this.units.filter(u => {
      if (u.type === 'minion' && !u.alive) {
        this.scene.remove(u.mesh);
        u.el.remove();
        return false;
      }
      return true;
    });

    this.proj.forEach(p => p.update(dt));
    this.proj = this.proj.filter(p => !p.dead);

    this.tornados.forEach(t => t.update(dt));
    this.tornados = this.tornados.filter(t => !t.dead);

    this.yoneGales.forEach(g => g.update(dt));
    this.yoneGales = this.yoneGales.filter(g => !g.dead);

    this.dianaCrescents.forEach(dc => dc.update(dt));
    this.dianaCrescents = this.dianaCrescents.filter(dc => !dc.dead);

    this.pykeHarpoons.forEach(ph => ph.update(dt));
    this.pykeHarpoons = this.pykeHarpoons.filter(ph => !ph.dead);

    this.akaliShurikens.forEach(sh => sh.update(dt));
    this.akaliShurikens = this.akaliShurikens.filter(sh => !sh.dead);

    this.akaliShrouds.forEach(sh => sh.update(dt));
    this.akaliShrouds = this.akaliShrouds.filter(sh => !sh.dead);

    this.mordeArenas.forEach(ma => ma.update(dt));
    this.mordeArenas = this.mordeArenas.filter(ma => !ma.dead);

    this.sylasChains.forEach(sc => sc.update(dt));
    this.sylasChains = this.sylasChains.filter(sc => !sc.dead);

    this.windWalls.forEach(w => w.update(dt));
    this.windWalls = this.windWalls.filter(w => !w.dead);

    this.panthSpears.forEach(ps => ps.update(dt));
    this.panthSpears = this.panthSpears.filter(ps => !ps.dead);

    this.zacBlobs.forEach(zb => zb.update(dt));
    this.zacBlobs = this.zacBlobs.filter(zb => !zb.dead);
    this.zacReviveBlobs = this.zacReviveBlobs.filter(rb => rb.alive);

    this.mfQProjs.forEach(mq => mq.update(dt));
    this.mfQProjs = this.mfQProjs.filter(mq => !mq.dead);
    this.mfRainZones.forEach(mz => mz.update(dt));
    this.mfRainZones = this.mfRainZones.filter(mz => !mz.dead);

    this.lbOrbProjs.forEach(lo => lo.update(dt));
    this.lbOrbProjs = this.lbOrbProjs.filter(lo => !lo.dead);
    this.lbChainProjs.forEach(lc => lc.update(dt));
    this.lbChainProjs = this.lbChainProjs.filter(lc => !lc.dead);

    this.lucianWProjs.forEach(lw => lw.update(dt));
    this.lucianWProjs = this.lucianWProjs.filter(lw => !lw.dead);
    this.lucianRProjs.forEach(lr => lr.update(dt));
    this.lucianRProjs = this.lucianRProjs.filter(lr => !lr.dead);

    this.leeQProjs.forEach(lq => lq.update(dt));
    this.leeQProjs = this.leeQProjs.filter(lq => !lq.dead);

    this.viegoWProjs.forEach(vw => vw.update(dt));
    this.viegoWProjs = this.viegoWProjs.filter(vw => !vw.dead);
    this.viegoMistZones.forEach(vm => vm.update(dt));
    this.viegoMistZones = this.viegoMistZones.filter(vm => !vm.dead);
    this.viegoSouls.forEach(vs => vs.update(dt));
    this.viegoSouls = this.viegoSouls.filter(vs => !vs.dead);
    this.blitzQProjs.forEach(bq => bq.update(dt));
    this.blitzQProjs = this.blitzQProjs.filter(bq => !bq.dead);
    this.aatroxWProjs.forEach(aw => aw.update(dt));
    this.aatroxWProjs = this.aatroxWProjs.filter(aw => !aw.dead);
    this.aatroxChainZones.forEach(az => az.update(dt));
    this.aatroxChainZones = this.aatroxChainZones.filter(az => !az.dead);

    this.wards.forEach(wd => wd.update(dt));
    this.wards = this.wards.filter(wd => !wd.dead);

    if (this.riverMat && this.riverMat.map) {
      this.riverMat.map.offset.y -= dt * 0.18;
    }

    this.timers = this.timers.filter(x => {
      x.t -= dt;
      if (x.t <= 0) {
        x.fn();
        return false;
      }
      return true;
    });

    if (this.rangeOverlay) {
      if (this.player.alive && !this.paused) {
        if (this.heldSkill !== null) {
          this.rangeOverlay.show(this.player.pos, this.ground(), this.getSkillIndicatorSpec(this.player, this.heldSkill));
        } else if (this.heldSpell !== null) {
          this.rangeOverlay.show(this.player.pos, this.ground(), this.getSpellIndicatorSpec(this.player.spells[this.heldSpell]));
        } else if (this.amode) {
          this.rangeOverlay.show(this.player.pos, this.ground(), {
            shape: 'attack',
            range: this.player.range + 0.5,
            color: 0x60a5fa,
          });
        } else if (this.hudPreview) {
          const spec =
            this.hudPreview.kind === 'skill'
              ? this.getSkillIndicatorSpec(this.player, this.hudPreview.idx)
              : this.getSpellIndicatorSpec(this.player.spells[this.hudPreview.idx]);
          this.rangeOverlay.show(this.player.pos, this.player.pos, spec);
        } else {
          this.rangeOverlay.hide();
        }
      } else {
        this.rangeOverlay.hide();
      }
    }

    FX.update(dt);
    this.updateFogOfWar();
    this.cam.update(dt, this.player.pos, this.sun, this.minimapPeeking);
    this.updateDOMOverlay(dt);
    this.drawMinimap();
    this.emitHud();
    if (this.netRole === 'host' && this.onNetSnapshot) {
      this.snapAccum += dt;
      if (this.snapAccum >= 0.05) {
        this.snapAccum = 0;
        this.onNetSnapshot(this.buildNetSnapshot());
      }
    }
  }

  private updateGuest(dt: number) {
    if (this.matchEnding) {
      const me = this.matchEnding;
      me.t += dt;
      if (me.t < 1.15) {
        me.nexusUnit.crystal.rotation.y += dt * (4 + me.t * 14);
        me.nexusUnit.crystal.position.y += dt * 1.1;
        if (me.nexusUnit.ring) {
          me.nexusUnit.ring.rotation.z += dt * 9;
          me.nexusUnit.ring.rotation.y -= dt * 6;
        }
      } else if (!me.exploded) {
        me.exploded = true;
        me.nexusUnit.crystal.visible = false;
        if (me.nexusUnit.ring) me.nexusUnit.ring.visible = false;
        FX.nexusExplosion(me.nexusPos, me.nexusUnit.team);
        this.audio.sfx('nexusExplode');
        this.cam.shake = 1.2;
      }
      if (me.t >= 1.65 && !me.bannerSfx) {
        me.bannerSfx = true;
        const won = me.winTeam === this.playerTeam;
        this.audio.sfx(won ? 'win' : 'lose');
      }
      if (me.t >= 16.0 && !me.finished) {
        this.finishMatchNow();
        return;
      }
      FX.update(dt);
      this.cam.updateOutro(dt, me.nexusPos, this.sun);
      this.updateDOMOverlay(dt);
      this.emitHud();
      return;
    }

    this.t += dt;
    if (this.minionBannerT > 0) this.minionBannerT = Math.max(0, this.minionBannerT - dt);
    if (this.dragonBannerT > 0) {
      this.dragonBannerT -= dt;
      if (this.dragonBannerT <= 0) this.dragonBanner = null;
    }
    if (this.towerBannerT > 0) {
      this.towerBannerT -= dt;
      if (this.towerBannerT <= 0) this.towerBanner = null;
    }
    if (this.killBannerT > 0) {
      this.killBannerT -= dt;
      if (this.killBannerT <= 0) this.activeKillBanner = null;
    }
    if (this.minimapPings.length) {
      this.minimapPings = this.minimapPings.filter(pg => (pg.t -= dt) > 0);
    }

    // Track local player hold-charges smoothly on Guest & send throttled aim updates
    const p = this.player;
    if (p && p.alive && (p.panthQCharging || p.zacECharging || p.viegoWCharging)) {
      const g = this.ground();
      let skillIdx = -1;
      if (p.panthQCharging) {
        p.panthQChargeT += dt;
        p.panthQChargeAim.copy(g);
        skillIdx = 0;
      } else if (p.zacECharging) {
        p.zacEChargeT += dt;
        p.zacEChargeAim.copy(g);
        skillIdx = 2;
      } else if (p.viegoWCharging) {
        p.viegoWChargeT += dt;
        p.viegoWChargeAim.copy(g);
        skillIdx = 1;
      }
      this.guestAimAccum += dt;
      if (skillIdx >= 0 && this.guestAimAccum >= 0.06) {
        this.guestAimAccum = 0;
        this.onNetInput?.({ kind: 'skillChargeAim', skillIdx, x: g.x, z: g.z });
      }
    }

    const posAlpha = 1 - Math.exp(-15 * dt);
    const rotAlpha = 1 - Math.exp(-16 * dt);
    for (const u of this.units) {
      const prevX = u.pos.x;
      const prevZ = u.pos.z;
      const isPredictedLocal =
        u === this.player &&
        !this.isSpectator &&
        u instanceof Champion &&
        u.alive &&
        u.moveT !== null &&
        u.stunT <= 0 &&
        u.airborneT <= 0 &&
        u.fearT <= 0 &&
        !u.zacECharging &&
        !u.viegoWCharging &&
        u.recall <= 0;

      if (isPredictedLocal && u instanceof Champion && u.moveT) {
        const arrived = CombatSystem.move(u, u.moveT, dt);
        if (arrived) {
          u.moveT = null;
        }
        u.netMoving = !arrived;
        if (u.netTargetPos) u.netSnapAge += dt;
      } else {
        if (u.netTargetPos) {
          u.netSnapAge += dt;
          if (u.alive && u.netSnapAge <= 0.15 && (u.netVelX !== 0 || u.netVelZ !== 0)) {
            u.netTargetPos.x += u.netVelX * dt;
            u.netTargetPos.z += u.netVelZ * dt;
          }
          if (u.pos.distanceTo(u.netTargetPos) > 10) {
            u.pos.copy(u.netTargetPos);
          } else {
            u.pos.lerp(u.netTargetPos, posAlpha);
          }
        }
        if (u.netTargetRotY !== null && u.netTargetRotY !== undefined) {
          let diff = u.netTargetRotY - u.mesh.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          u.mesh.rotation.y += diff * rotAlpha;
        }
      }

      if (u instanceof Champion) {
        if (u.recall > 0 && u.alive) {
          if (!u.recallVfx) {
            u.recallVfx = buildRecallEffectMesh();
            u.mesh.add(u.recallVfx.group);
          }
          u.recallVfx.update(dt);
        } else if (u.recallVfx) {
          u.cancelRecall();
        }
        u.animate(dt, u.netMoving);
      } else if (u instanceof Minion && u.alive) {
        const moved = Math.hypot(u.pos.x - prevX, u.pos.z - prevZ);
        const r = u.rig;
        if (moved > 0.002) {
          u.walkPhase += dt * 10;
          if (r.kind !== 2) {
            r.body.position.y = Math.abs(Math.sin(u.walkPhase)) * (r.kind === 3 ? 0.08 : 0.06);
            r.body.rotation.z = Math.sin(u.walkPhase) * (r.kind === 3 ? 0.04 : 0.05);
          } else if (r.wheels) {
            r.wheels.forEach(w => (w.rotation.x += moved * 3.8));
          }
        } else if (r.kind !== 2) {
          r.body.position.y *= 0.85;
          r.body.rotation.z *= 0.85;
        }
        if (r.orb) r.orb.rotation.y += dt * 2.5;
        if (u.swing > 0) u.swing = Math.max(0, u.swing - dt);
        if (r.weaponPivot) {
          r.weaponPivot.rotation.x =
            u.swing > 0
              ? (r.kind === 0 || r.kind === 3 ? 1 : -0.6) * Math.sin((1 - u.swing / 0.25) * Math.PI)
              : r.weaponPivot.rotation.x * 0.8;
        }
      } else if (u instanceof Monster && u.alive) {
        if (u.key === 'dragon') {
          const flap = Math.sin(this.t * 4.2) * 0.34;
          if (u.rig.leftWing) u.rig.leftWing.rotation.z = flap;
          if (u.rig.rightWing) u.rig.rightWing.rotation.z = -flap;
          if (u.rig.jaw) u.rig.jaw.rotation.x = 0.08 + Math.sin(this.t * 2.6) * 0.06;
          if (u.rig.body) u.rig.body.position.y = Math.sin(this.t * 2.1) * 0.14;
        }
        if (u.rig.coreOrb) {
          u.rig.coreOrb.rotation.y += dt * 1.8;
          u.rig.coreOrb.rotation.x += dt * 0.9;
        }
        const moved = Math.hypot(u.pos.x - prevX, u.pos.z - prevZ);
        if (u.rig.limbs && moved > 0.002) {
          const ph = this.t * 14;
          u.rig.limbs.forEach((limb, idx) => {
            limb.rotation.y = Math.sin(ph + idx * 1.4) * 0.28;
          });
        }
      } else if (u instanceof Tower && u.alive) {
        u.crystal.rotation.y += dt * 1.15;
        if (u.ring) {
          if (u.type === 'nexus') {
            u.ring.rotation.y -= dt * 0.85;
            u.ring.rotation.x += dt * 0.45;
          } else {
            u.ring.rotation.z += dt * 1.4;
          }
        }
      }

      let yLift = 0;
      if (u.airborneT > 0 && u.airborneDur > 0) {
        const pr = Math.max(0, Math.min(1, 1 - u.airborneT / u.airborneDur));
        yLift = Math.sin(pr * Math.PI) * u.airbornePeak;
      }
      u.mesh.position.set(u.pos.x, yLift, u.pos.z);
      u.mesh.visible =
        u.alive &&
        (this.isSpectator || u.seenBy(this.playerTeam)) &&
        !(u instanceof Champion && (u.zacReviveT > 0 || u.yiQActiveT > 0 || u.kaynRActiveT > 0));
    }

    this.proj.forEach(pr => pr.update(dt));
    this.proj = this.proj.filter(pr => !pr.dead);
    this.tornados.forEach(tr => tr.update(dt));
    this.tornados = this.tornados.filter(tr => !tr.dead);
    this.yoneGales.forEach(g => g.update(dt));
    this.yoneGales = this.yoneGales.filter(g => !g.dead);
    this.dianaCrescents.forEach(dc => dc.update(dt));
    this.dianaCrescents = this.dianaCrescents.filter(dc => !dc.dead);
    this.pykeHarpoons.forEach(ph => ph.update(dt));
    this.pykeHarpoons = this.pykeHarpoons.filter(ph => !ph.dead);
    this.akaliShurikens.forEach(sh => sh.update(dt));
    this.akaliShurikens = this.akaliShurikens.filter(sh => !sh.dead);
    this.akaliShrouds.forEach(sh => sh.update(dt));
    this.akaliShrouds = this.akaliShrouds.filter(sh => !sh.dead);
    this.mordeArenas.forEach(ma => ma.update(dt));
    this.mordeArenas = this.mordeArenas.filter(ma => !ma.dead);
    this.sylasChains.forEach(sc => sc.update(dt));
    this.sylasChains = this.sylasChains.filter(sc => !sc.dead);
    this.windWalls.forEach(w => w.update(dt));
    this.windWalls = this.windWalls.filter(w => !w.dead);
    this.panthSpears.forEach(ps => ps.update(dt));
    this.panthSpears = this.panthSpears.filter(ps => !ps.dead);
    this.zacBlobs.forEach(zb => zb.update(dt));
    this.zacBlobs = this.zacBlobs.filter(zb => !zb.dead);
    this.mfQProjs.forEach(mq => mq.update(dt));
    this.mfQProjs = this.mfQProjs.filter(mq => !mq.dead);
    this.mfRainZones.forEach(mz => mz.update(dt));
    this.mfRainZones = this.mfRainZones.filter(mz => !mz.dead);
    this.lbOrbProjs.forEach(lo => lo.update(dt));
    this.lbOrbProjs = this.lbOrbProjs.filter(lo => !lo.dead);
    this.lbChainProjs.forEach(lc => lc.update(dt));
    this.lbChainProjs = this.lbChainProjs.filter(lc => !lc.dead);
    this.lucianWProjs.forEach(lw => lw.update(dt));
    this.lucianWProjs = this.lucianWProjs.filter(lw => !lw.dead);
    this.lucianRProjs.forEach(lr => lr.update(dt));
    this.lucianRProjs = this.lucianRProjs.filter(lr => !lr.dead);
    this.leeQProjs.forEach(lq => lq.update(dt));
    this.leeQProjs = this.leeQProjs.filter(lq => !lq.dead);
    this.viegoWProjs.forEach(vw => vw.update(dt));
    this.viegoWProjs = this.viegoWProjs.filter(vw => !vw.dead);
    this.viegoMistZones.forEach(vm => vm.update(dt));
    this.viegoMistZones = this.viegoMistZones.filter(vm => !vm.dead);
    this.viegoSouls.forEach(vs => vs.update(dt));
    this.viegoSouls = this.viegoSouls.filter(vs => !vs.dead);
    this.blitzQProjs.forEach(bq => bq.update(dt));
    this.blitzQProjs = this.blitzQProjs.filter(bq => !bq.dead);
    this.aatroxWProjs.forEach(aw => aw.update(dt));
    this.aatroxWProjs = this.aatroxWProjs.filter(aw => !aw.dead);
    this.aatroxChainZones.forEach(az => az.update(dt));
    this.aatroxChainZones = this.aatroxChainZones.filter(az => !az.dead);

    if (this.riverMat && this.riverMat.map) {
      this.riverMat.map.offset.y -= dt * 0.18;
    }
    this.timers = this.timers.filter(x => {
      x.t -= dt;
      if (x.t <= 0) {
        x.fn();
        return false;
      }
      return true;
    });

    if (this.rangeOverlay) {
      if (this.player.alive && !this.paused) {
        if (this.heldSkill !== null) {
          this.rangeOverlay.show(this.player.pos, this.ground(), this.getSkillIndicatorSpec(this.player, this.heldSkill));
        } else if (this.heldSpell !== null) {
          this.rangeOverlay.show(this.player.pos, this.ground(), this.getSpellIndicatorSpec(this.player.spells[this.heldSpell]));
        } else if (this.amode) {
          this.rangeOverlay.show(this.player.pos, this.ground(), {
            shape: 'attack',
            range: this.player.range + 0.5,
            color: 0x60a5fa,
          });
        } else if (this.hudPreview) {
          const spec =
            this.hudPreview.kind === 'skill'
              ? this.getSkillIndicatorSpec(this.player, this.hudPreview.idx)
              : this.getSpellIndicatorSpec(this.player.spells[this.hudPreview.idx]);
          this.rangeOverlay.show(this.player.pos, this.player.pos, spec);
        } else {
          this.rangeOverlay.hide();
        }
      } else {
        this.rangeOverlay.hide();
      }
    }

    FX.update(dt);
    this.updateFogOfWar();
    this.cam.update(dt, this.player.pos, this.sun, this.minimapPeeking);
    this.updateDOMOverlay(dt);
    this.drawMinimap();
    this.emitHud();
  }

  private buildNetSnapshot(): NetMatchSnapshot {
    const seq = ++this.netSeq;
    const isKeyframe = seq % 20 === 1;
    const r1 = (v: number) => Math.round(v * 10) / 10;
    const r2 = (v: number) => Math.round(v * 100) / 100;
    const units: NetUnitSnap[] = [];

    for (const u of this.units) {
      if (!u.netId) continue;
      const tp: NetUnitSnap['tp'] =
        u.type === 'champ'
          ? 'c'
          : u.type === 'minion'
            ? 'm'
            : u.type === 'monster'
              ? 'n'
              : u.type === 'nexus'
                ? 'x'
                : 't';

      if (tp === 't' || tp === 'x') {
        const sig = `${u.alive ? 1 : 0}:${Math.round(u.hp)}:${Math.round(u.shield)}`;
        if (!isKeyframe && this.lastNetStructState.get(u.netId) === sig) {
          continue;
        }
        this.lastNetStructState.set(u.netId, sig);
      } else if (tp === 'n' && u instanceof Monster) {
        const dtSig = u.key === 'dragon' ? Math.ceil(u.deadT) : u.deadT > 0 ? 1 : 0;
        const sig = `${u.alive ? 1 : 0}:${Math.round(u.hp)}:${Math.round(u.shield)}:${r1(u.pos.x)}:${r1(u.pos.z)}:${dtSig}:${u.stunT > 0 ? 1 : 0}:${u.airborneT > 0 ? 1 : 0}`;
        if (!isKeyframe && this.lastNetMonsterState.get(u.netId) === sig) {
          continue;
        }
        this.lastNetMonsterState.set(u.netId, sig);
      }

      const snap: NetUnitSnap = {
        id: u.netId,
        tp,
        tm: u.team,
        al: u.alive,
        x: r1(u.pos.x),
        z: r1(u.pos.z),
        ry: r2(u.mesh.rotation.y),
        hp: Math.round(u.hp),
        mh: Math.round(u.maxhp),
        sh: Math.round(u.shield),
      };
      if (u.airborneT > 0) {
        snap.ab = r2(u.airborneT);
        snap.abd = u.airborneDur;
        snap.abp = u.airbornePeak;
      }
      if (u.stunT > 0) snap.st = r2(u.stunT);
      if (u.fearT > 0) snap.fr = r2(u.fearT);
      if (u.inBrush) snap.ib = true;
      if (u instanceof Minion) snap.mk = u.kind;
      if (u instanceof Monster) {
        snap.mo = u.key;
        if (u.deadT > 0) snap.dt = r1(u.deadT);
      }
      if (u instanceof Tower && u.isInhib) snap.ih = true;
      if (u instanceof Champion) {
        const ch: NetUnitSnap['ch'] = {
          lvl: u.lvl,
          xp: Math.round(u.xp),
          sp: u.sp,
          sl: [...u.sl],
          mp: Math.round(u.mp),
          mm: Math.round(u.maxmp),
          ad: Math.round(u.ad),
          ap: Math.round(u.ap),
          ar: Math.round(u.armor),
          as: r2(u.as),
          ms: r1(u.ms),
          cr: r2(u.cr),
          cd: u.cd.map(r1),
          scd: u.scd.map(r1),
          g: Math.round(u.gold),
          er: Math.round(u.earned),
          it: [...u.items],
          k: u.kills,
          d: u.deaths,
          a: u.assists,
          cs: u.cs,
          dc: Math.round(u.dmgToChamps),
          dt: r1(u.deadT),
          rc: r1(u.recall),
          mv: u.netMoving,
        };
        if (u.petId) ch.pet = u.petId;
        if (u.petStacks) ch.ps = u.petStacks;
        if (u.kaynForm && u.kaynForm !== 'base') ch.kf = u.kaynForm;
        if (u.kaynBlueOrbs) ch.kb = u.kaynBlueOrbs;
        if (u.kaynRedOrbs) ch.kr = u.kaynRedOrbs;
        if (u.kaynReadyForm) ch.krf = u.kaynReadyForm;
        if (u.kaynAltUnlockT > 0) ch.ka = r1(u.kaynAltUnlockT);
        if (u.kaynET > 0) ch.ke = r1(u.kaynET);
        if (u.kaynEInWall) ch.kew = true;
        if (u.kaynRActiveT > 0) ch.kra = r1(u.kaynRActiveT);
        if (u.sil > 0) ch.sil = r1(u.sil);
        if (u.qStacks) ch.qs = u.qStacks;
        if (u.qExpireT > 0) ch.qe = r1(u.qExpireT);
        if (u.eStacks) ch.es = u.eStacks;
        if (u.rBuffT > 0) ch.rb = r1(u.rBuffT);
        if (u.eSpiritT > 0) ch.esp = r1(u.eSpiritT);
        if (u.dianaPassiveHits) ch.dp = u.dianaPassiveHits;
        if (u.dianaAsBuffT > 0) ch.da = r1(u.dianaAsBuffT);
        if (u.pykeGreyHp > 0) ch.pg = Math.round(u.pykeGreyHp);
        if (u.pykeWT > 0) ch.pw = r1(u.pykeWT);
        if (u.pykeRResetT > 0) ch.pr = r1(u.pykeRResetT);
        if (u.akaliPassiveT > 0) ch.apv = r1(u.akaliPassiveT);
        if (u.akaliInShroud) ch.ashr = true;
        if (u.akaliEMarkT > 0) ch.ae = r1(u.akaliEMarkT);
        if (u.akaliR2T > 0) ch.ar2 = r1(u.akaliR2T);
        if (u.mordeStacks) ch.ms2 = u.mordeStacks;
        if (u.mordePassiveT > 0) ch.mpv = r1(u.mordePassiveT);
        if (u.mordeWActiveT > 0) ch.mw = r1(u.mordeWActiveT);
        if (u.mordeRealmT > 0) ch.mr = r1(u.mordeRealmT);
        if (u.mordeBonusStatsT > 0) ch.mb = r1(u.mordeBonusStatsT);
        if (u.sylasPassiveStacks) ch.sy = u.sylasPassiveStacks;
        if (u.sylasE2T > 0) ch.sye = r1(u.sylasE2T);
        if (u.sylasStolenId) ch.sys = u.sylasStolenId;
        if (u.sylasStolenT > 0) ch.syst = r1(u.sylasStolenT);
        if (u.zacPassiveCD > 0) ch.zp = r1(u.zacPassiveCD);
        if (u.zacQ2T > 0) ch.zq2 = r1(u.zacQ2T);
        if (u.zacECharging) ch.ze = true;
        if (u.zacEChargeT > 0) ch.zec = r1(u.zacEChargeT);
        if (u.zacRT > 0) ch.zr = r1(u.zacRT);
        if (u.zacReviveT > 0) ch.zrv = true;
        if (u.hecQStacks) ch.hq = u.hecQStacks;
        if (u.hecWT > 0) ch.hw = r1(u.hecWT);
        if (u.hecET > 0) ch.he = r1(u.hecET);
        if (u.hecBonusAd > 0) ch.hb = Math.round(u.hecBonusAd);
        if (u.dariusMightT > 0) ch.dm = r1(u.dariusMightT);
        if (u.dariusWT > 0) ch.dw = r1(u.dariusWT);
        if (u.dariusRResetT > 0) ch.dr = r1(u.dariusRResetT);
        if (u.panthStacks) ch.pk = u.panthStacks;
        if (u.panthET > 0) ch.pe = r1(u.panthET);
        if (u.panthEmpWT > 0) ch.pew = r1(u.panthEmpWT);
        if (u.panthQCharging) ch.pq = true;
        if (u.settQLeft) ch.sq = u.settQLeft;
        if (u.settWT > 0) ch.sql = r1(u.settWT);
        if (u.settGritHoldT > 0) ch.sw = r1(u.settGritHoldT);
        if (u.mfWT > 0) ch.mfw = r1(u.mfWT);
        if (u.mfRChannelT > 0) ch.mfr = r1(u.mfRChannelT);
        if (u.lbStealthT > 0) ch.lbs = 1;
        if (u.lbWPadT > 0) ch.lbw = r1(u.lbWPadT);
        if (u.lbRWPadT > 0) ch.lbrw = r1(u.lbRWPadT);
        if (u.lbLastSkill) ch.lbl = u.lbLastSkill;
        if (u.lucianPassiveT > 0) ch.lp = r1(u.lucianPassiveT);
        if (u.lucianWMsT > 0) ch.lwm = r1(u.lucianWMsT);
        if (u.lucianRChannelT > 0) ch.lr = r1(u.lucianRChannelT);
        if (u.yiDoubleCount) ch.yid = u.yiDoubleCount;
        if (u.yiQActiveT > 0) ch.yiq = r1(u.yiQActiveT);
        if (u.yiWT > 0) ch.yiw = r1(u.yiWT);
        if (u.yiET > 0) ch.yie = r1(u.yiET);
        if (u.yiRT > 0) ch.yir = r1(u.yiRT);
        if (u.leeFlurryLeft) ch.lf = u.leeFlurryLeft;
        if (u.leeQMarkT > 0) ch.lq = r1(u.leeQMarkT);
        if (u.leeW2T > 0) ch.lw2 = r1(u.leeW2T);
        if (u.leeW2ActiveT > 0) ch.lwa = r1(u.leeW2ActiveT);
        if (u.leeE2T > 0) ch.le2 = r1(u.leeE2T);
        if (u.viegoInMist) ch.vim = true;
        if (u.viegoPossessT > 0) ch.vp = r1(u.viegoPossessT);
        if (u.viegoPossessName) ch.vpn = u.viegoPossessName;
        if (u.viegoFreeRT > 0) ch.vfr = r1(u.viegoFreeRT);
        if (u.viegoWCharging) ch.vw = true;
        if (u.viegoWChargeT > 0) ch.vwc = r1(u.viegoWChargeT);
        if (u.blitzPassiveCD > 0) ch.bp = r1(u.blitzPassiveCD);
        if (u.blitzWT > 0) ch.bw = r1(u.blitzWT);
        if (u.blitzET > 0) ch.be = r1(u.blitzET);
        if (u.xinPassiveCount) ch.xp2 = u.xinPassiveCount;
        if (u.xinQLeft) ch.xq = u.xinQLeft;
        if (u.xinET > 0) ch.xe = r1(u.xinET);
        if (u.xinRT > 0) ch.xr = r1(u.xinRT);
        if (u.blueBuffT > 0) ch.bb = r1(u.blueBuffT);
        if (u.aatroxPassiveCD > 0) ch.aap = r1(u.aatroxPassiveCD);
        if (u.aatroxQT > 0 && u.aatroxQStep) ch.aaq = u.aatroxQStep;
        if (u.aatroxQT > 0) ch.aaqs = r1(u.aatroxQT);
        if (u.aatroxRT > 0) ch.aar = r1(u.aatroxRT);
        if (u.killStreak) ch.ks = u.killStreak;
        if (u.kaynShadowArmed) ch.ksa = true;
        if (u.voliStacks) ch.vt = Math.round(u.voliStacks);
        if (u.voliQT > 0) ch.vq = r1(u.voliQT);
        if (u.voliRT > 0) ch.vg = r1(u.voliRT);
        snap.ch = ch;
      }
      units.push(snap);
    }

    const kfLastId = this.killFeed.length ? this.killFeed[this.killFeed.length - 1].id : 0;
    const kfSig = `${this.killFeed.length}:${kfLastId}`;
    const sendKillFeed = isKeyframe || kfSig !== this.lastNetKillFeedSig;
    this.lastNetKillFeedSig = kfSig;

    return {
      seq,
      ...(isKeyframe ? { full: true } : {}),
      t: r2(this.t),
      nw: this.nw,
      wn: this.wn,
      score: [this.score[0], this.score[1]],
      turretsDestroyed: [this.turretsDestroyed[0], this.turretsDestroyed[1]],
      dragonEl: this.dragonEl,
      dragonTeamBuffs: [[...this.dragonTeamBuffs[0]], [...this.dragonTeamBuffs[1]]],
      minionBannerT: r1(this.minionBannerT),
      units,
      wards: this.wards.filter(w => !w.dead).map(w => ({ x: r1(w.pos.x), z: r1(w.pos.z), team: w.team })),
      shrines: this.scuttleShrineVision.map(s => ({ x: r1(s.x), z: r1(s.z), team: s.team, until: r1(s.until) })),
      ...(sendKillFeed
        ? {
            killFeed: this.killFeed.map(kf => ({
              id: kf.id,
              time: kf.time,
              killerId: kf.killerId,
              killerName: kf.killerName,
              killerTeam: kf.killerTeam,
              victimId: kf.victimId,
              victimName: kf.victimName,
              victimTeam: kf.victimTeam,
              multikill: kf.multiKill,
              firstBlood: kf.isFirstBlood,
            })),
          }
        : {}),
      activeKillBanner: this.activeKillBanner
        ? {
            id: this.activeKillBanner.id,
            time: this.activeKillBanner.time,
            killerId: this.activeKillBanner.killerId,
            killerName: this.activeKillBanner.killerName,
            killerTeam: this.activeKillBanner.killerTeam,
            victimId: this.activeKillBanner.victimId,
            victimName: this.activeKillBanner.victimName,
            victimTeam: this.activeKillBanner.victimTeam,
            multikill: this.activeKillBanner.multiKill,
            firstBlood: this.activeKillBanner.isFirstBlood,
          }
        : null,
      killBannerT: r1(this.killBannerT),
      dragonBanner: this.dragonBanner ? { ...this.dragonBanner } : null,
      dragonBannerT: r1(this.dragonBannerT),
      towerBanner: this.towerBanner ? { ...this.towerBanner } : null,
      towerBannerT: r1(this.towerBannerT),
      matchEnding: this.matchEnding
        ? { winTeam: this.matchEnding.winTeam, nexusNetId: this.matchEnding.nexusUnit.netId, t: r2(this.matchEnding.t) }
        : null,
    };
  }

  applyNetSnapshot(snap: NetMatchSnapshot) {
    if (!this.running || !this.isGuest) return;
    if (snap.seq <= this.netSeq && this.netSeq - snap.seq < 500) return;
    this.netSeq = snap.seq;
    const nowMs = performance.now();
    const dtSnap = this.lastSnapRecvAt > 0 ? Math.max(0.03, Math.min(0.25, (nowMs - this.lastSnapRecvAt) / 1000)) : 0.05;
    this.lastSnapRecvAt = nowMs;
    this.t = snap.t;
    this.nw = snap.nw;
    this.wn = snap.wn;
    this.score = [snap.score[0], snap.score[1]];
    this.turretsDestroyed = [snap.turretsDestroyed[0], snap.turretsDestroyed[1]];
    if (snap.dragonEl && snap.dragonEl !== this.dragonEl) {
      this.dragonEl = snap.dragonEl as DragonElement;
      if (this.dragonUnit) {
        updateDragonElementVisual(this.dragonUnit.rig, this.dragonEl);
      }
    }
    this.dragonTeamBuffs = [
      (snap.dragonTeamBuffs[0] || []) as DragonElement[],
      (snap.dragonTeamBuffs[1] || []) as DragonElement[],
    ];
    if (snap.minionBannerT > 0 && this.minionBannerT <= 0) {
      this.minionBannerT = snap.minionBannerT;
      this.audio.sfx('minionSpawn');
    } else if (snap.minionBannerT <= 0) {
      this.minionBannerT = 0;
    }
    this.netWards = snap.wards || [];
    this.scuttleShrineVision = snap.shrines || [];

    const toKillEntry = (k: NonNullable<NetMatchSnapshot['killFeed']>[number]): KillFeedEntry => {
      const kChamp = this.units.find(
        (u): u is Champion => u instanceof Champion && u.team === k.killerTeam && u.def.id === k.killerId,
      );
      const vChamp = this.units.find(
        (u): u is Champion => u instanceof Champion && u.team === k.victimTeam && u.def.id === k.victimId,
      );
      return {
        id: k.id,
        time: k.time,
        killerTeam: k.killerTeam,
        killerId: k.killerId as ChampDef['id'],
        killerSkinIdx: kChamp?.skinIdx,
        killerName: k.killerName,
        victimId: k.victimId as ChampDef['id'],
        victimSkinIdx: vChamp?.skinIdx,
        victimName: k.victimName,
        victimTeam: k.victimTeam,
        assists: [],
        multiKill: k.multikill,
        bounty: 0,
        isFirstBlood: k.firstBlood,
        isPlayerKill: kChamp === this.player,
        isPlayerDeath: vChamp === this.player,
      };
    };

    if (snap.killFeed !== undefined) {
      this.killFeed = snap.killFeed.map(toKillEntry);
    }
    if (snap.activeKillBanner) {
      this.activeKillBanner = toKillEntry(snap.activeKillBanner);
      this.killBannerT = snap.killBannerT;
      if (snap.activeKillBanner.id !== this.lastNetKillBannerId) {
        this.lastNetKillBannerId = snap.activeKillBanner.id;
        this.audio.sfx(snap.activeKillBanner.multikill >= 2 ? 'multiKill' : 'kill');
      }
    } else {
      this.activeKillBanner = null;
      this.killBannerT = 0;
    }

    if (snap.dragonBanner && snap.dragonBanner.id !== this.dragonBanner?.id) {
      this.dragonBanner = {
        id: snap.dragonBanner.id,
        kind: snap.dragonBanner.kind,
        element: snap.dragonBanner.element as DragonElement,
        killerTeam: snap.dragonBanner.killerTeam,
        name: snap.dragonBanner.name,
        buffDesc: snap.dragonBanner.buffDesc,
        hex: snap.dragonBanner.hex,
      };
      this.dragonBannerT = snap.dragonBannerT;
    } else if (!snap.dragonBanner) {
      this.dragonBanner = null;
      this.dragonBannerT = 0;
    }

    if (snap.towerBanner && snap.towerBanner.id !== this.towerBanner?.id) {
      this.towerBanner = {
        id: snap.towerBanner.id,
        kind: snap.towerBanner.kind,
        destroyerTeam: snap.towerBanner.destroyerTeam,
        destroyedTeam: snap.towerBanner.destroyedTeam,
        killerId: snap.towerBanner.killerId as ChampDef['id'] | undefined,
        killerName: snap.towerBanner.killerName,
      };
      this.towerBannerT = snap.towerBannerT;
    } else if (!snap.towerBanner) {
      this.towerBanner = null;
      this.towerBannerT = 0;
    }

    if (snap.matchEnding && !this.matchEnding) {
      const nex = this.unitByNetId.get(snap.matchEnding.nexusNetId);
      if (nex instanceof Tower) {
        this.startNexusOutro(snap.matchEnding.winTeam, nex);
        const me = (this as { matchEnding: GameEngine['matchEnding'] }).matchEnding;
        if (me) me.t = snap.matchEnding.t;
      }
    }

    const seenNetIds = new Set<string>();
    for (const us of snap.units) {
      seenNetIds.add(us.id);
      let u = this.unitByNetId.get(us.id);
      if (!u && us.tp === 'm') {
        const m = new Minion(this, us.tm, us.mk ?? 0, 0, 0);
        m.netId = us.id;
        m.pos.set(us.x, 0, us.z);
        this.unitByNetId.set(us.id, m);
        u = m;
      }
      if (!u) continue;
      const isLocalPred = u === this.player && !this.isSpectator && u instanceof Champion;
      const wasAlive = u.alive;
      if (!u.netTargetPos) {
        u.netTargetPos = new THREE.Vector3(us.x, 0, us.z);
        u.pos.set(us.x, 0, us.z);
        u.mesh.rotation.y = us.ry;
        u.netVelX = 0;
        u.netVelZ = 0;
      } else if (!wasAlive && us.al) {
        // Clean instant snap on respawn so units don't slide across the map
        u.netTargetPos.set(us.x, 0, us.z);
        u.pos.set(us.x, 0, us.z);
        u.mesh.rotation.y = us.ry;
        u.netVelX = 0;
        u.netVelZ = 0;
        if (isLocalPred && u instanceof Champion) u.moveT = null;
      } else {
        const dx = us.x - u.netTargetPos.x;
        const dz = us.z - u.netTargetPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 8 || !us.al) {
          u.netVelX = 0;
          u.netVelZ = 0;
        } else {
          const vx = dx / dtSnap;
          const vz = dz / dtSnap;
          u.netVelX = u.netVelX * 0.35 + vx * 0.65;
          u.netVelZ = u.netVelZ * 0.35 + vz * 0.65;
        }
        u.netTargetPos.set(us.x, 0, us.z);
      }
      u.netSnapAge = 0;
      u.netTargetRotY = us.ry;
      u.alive = us.al;
      u.hp = us.hp;
      u.maxhp = us.mh;
      u.shield = us.sh;
      u.airborneT = us.ab ?? 0;
      u.airborneDur = us.abd ?? 0;
      u.airbornePeak = us.abp ?? 0;
      u.stunT = us.st ?? 0;
      u.fearT = us.fr ?? 0;
      u.inBrush = !!us.ib;
      if (u instanceof Monster) {
        u.deadT = us.dt ?? 0;
      }
      if (u instanceof Champion && us.ch) {
        const cs = us.ch;
        if (isLocalPred) {
          const errDist = Math.hypot(us.x - u.pos.x, us.z - u.pos.z);
          if (
            !us.al ||
            (us.st ?? 0) > 0 ||
            (us.ab ?? 0) > 0 ||
            (us.fr ?? 0) > 0 ||
            errDist >= 4.5 ||
            (u.moveT !== null && !cs.mv && nowMs - this.lastMoveInputAt > 350)
          ) {
            u.moveT = null;
          } else if (u.moveT !== null && errDist > 2.2) {
            u.pos.lerp(_v4.set(us.x, 0, us.z), 0.16);
          }
        }
        u.lvl = cs.lvl;
        u.xp = cs.xp;
        u.sp = cs.sp;
        u.sl = [cs.sl[0] ?? 0, cs.sl[1] ?? 0, cs.sl[2] ?? 0, cs.sl[3] ?? 0];
        u.mp = cs.mp;
        u.maxmp = cs.mm;
        u.ad = cs.ad;
        u.ap = cs.ap;
        u.armor = cs.ar;
        u.as = cs.as;
        u.ms = cs.ms;
        u.cr = cs.cr;
        u.cd = [cs.cd[0] ?? 0, cs.cd[1] ?? 0, cs.cd[2] ?? 0, cs.cd[3] ?? 0];
        u.scd = [cs.scd[0] ?? 0, cs.scd[1] ?? 0];
        u.gold = cs.g;
        u.earned = cs.er;
        u.items = [...(cs.it || [])];
        u.kills = cs.k;
        u.deaths = cs.d;
        u.assists = cs.a;
        u.cs = cs.cs;
        u.dmgToChamps = cs.dc;
        u.deadT = cs.dt;
        u.recall = cs.rc;
        if (!(isLocalPred && u.moveT !== null)) {
          u.netMoving = !!cs.mv;
        }
        const nextPet = (cs.pet ?? null) as JunglePetId | null;
        if (nextPet !== u.petId) {
          u.petId = nextPet;
          if (u.petRig) {
            this.scene.remove(u.petRig.group);
            u.petRig = null;
          }
          if (nextPet) {
            const rig = buildJunglePetModel(nextPet);
            rig.group.position.copy(u.pos);
            this.scene.add(rig.group);
            u.petRig = rig;
            u.petPos.copy(u.pos);
          }
        }
        u.petStacks = cs.ps ?? 0;
        u.kaynForm = (cs.kf as 'base' | 'shadow' | 'rhaast') ?? 'base';
        u.kaynBlueOrbs = cs.kb ?? 0;
        u.kaynRedOrbs = cs.kr ?? 0;
        u.kaynReadyForm = (cs.krf as 'shadow' | 'rhaast' | null) ?? null;
        u.kaynAltUnlockT = cs.ka ?? 0;
        u.kaynET = cs.ke ?? 0;
        u.kaynEInWall = !!cs.kew;
        u.kaynRActiveT = cs.kra ?? 0;
        u.sil = cs.sil ?? 0;
        u.qStacks = cs.qs ?? 0;
        u.qExpireT = cs.qe ?? 0;
        u.eStacks = cs.es ?? 0;
        u.rBuffT = cs.rb ?? 0;
        u.eSpiritT = cs.esp ?? 0;
        u.dianaPassiveHits = cs.dp ?? 0;
        u.dianaAsBuffT = cs.da ?? 0;
        u.pykeGreyHp = cs.pg ?? 0;
        u.pykeWT = cs.pw ?? 0;
        u.pykeRResetT = cs.pr ?? 0;
        u.akaliPassiveT = cs.apv ?? 0;
        u.akaliInShroud = !!cs.ashr;
        u.akaliEMarkT = cs.ae ?? 0;
        u.akaliR2T = cs.ar2 ?? 0;
        u.mordeStacks = cs.ms2 ?? 0;
        u.mordePassiveT = cs.mpv ?? 0;
        u.mordeWActiveT = cs.mw ?? 0;
        u.mordeRealmT = cs.mr ?? 0;
        u.mordeBonusStatsT = cs.mb ?? 0;
        u.sylasPassiveStacks = cs.sy ?? 0;
        u.sylasE2T = cs.sye ?? 0;
        u.sylasStolenId = (cs.sys as ChampId | null) ?? null;
        u.sylasStolenT = cs.syst ?? 0;
        u.zacPassiveCD = cs.zp ?? 0;
        u.zacQ2T = cs.zq2 ?? 0;
        if (u !== this.player) {
          u.zacECharging = !!cs.ze;
          u.zacEChargeT = cs.zec ?? 0;
        }
        u.zacRT = cs.zr ?? 0;
        u.zacReviveT = cs.zrv ? 1 : 0;
        u.hecQStacks = cs.hq ?? 0;
        u.hecWT = cs.hw ?? 0;
        u.hecET = cs.he ?? 0;
        u.hecBonusAd = cs.hb ?? 0;
        u.dariusMightT = cs.dm ?? 0;
        u.dariusWT = cs.dw ?? 0;
        u.dariusRResetT = cs.dr ?? 0;
        u.panthStacks = cs.pk ?? 0;
        u.panthET = cs.pe ?? 0;
        u.panthEmpWT = cs.pew ?? 0;
        if (u !== this.player) u.panthQCharging = !!cs.pq;
        u.settQLeft = cs.sq ?? 0;
        u.settWT = cs.sql ?? 0;
        u.settGritHoldT = cs.sw ?? 0;
        u.mfWT = cs.mfw ?? 0;
        u.mfRChannelT = cs.mfr ?? 0;
        u.lbStealthT = cs.lbs ?? 0;
        u.lbWPadT = cs.lbw ?? 0;
        u.lbRWPadT = cs.lbrw ?? 0;
        u.lbLastSkill = (cs.lbl as 0 | 1 | 2) ?? 0;
        u.lucianPassiveT = cs.lp ?? 0;
        u.lucianWMsT = cs.lwm ?? 0;
        u.lucianRChannelT = cs.lr ?? 0;
        u.yiDoubleCount = cs.yid ?? 0;
        u.yiQActiveT = cs.yiq ?? 0;
        u.yiWT = cs.yiw ?? 0;
        u.yiET = cs.yie ?? 0;
        u.yiRT = cs.yir ?? 0;
        u.leeFlurryLeft = cs.lf ?? 0;
        u.leeQMarkT = cs.lq ?? 0;
        u.leeW2T = cs.lw2 ?? 0;
        u.leeW2ActiveT = cs.lwa ?? 0;
        u.leeE2T = cs.le2 ?? 0;
        u.viegoInMist = !!cs.vim;
        u.viegoPossessT = cs.vp ?? 0;
        u.viegoPossessName = cs.vpn ?? null;
        u.viegoFreeRT = cs.vfr ?? 0;
        if (u !== this.player) {
          u.viegoWCharging = !!cs.vw;
          u.viegoWChargeT = cs.vwc ?? 0;
        }
        u.blitzPassiveCD = cs.bp ?? 0;
        u.blitzWT = cs.bw ?? 0;
        u.blitzET = cs.be ?? 0;
        u.xinPassiveCount = cs.xp2 ?? 0;
        u.xinQLeft = cs.xq ?? 0;
        u.xinET = cs.xe ?? 0;
        u.xinRT = cs.xr ?? 0;
        u.blueBuffT = cs.bb ?? 0;
        u.aatroxPassiveCD = cs.aap ?? 0;
        u.aatroxQStep = cs.aaq ?? 0;
        u.aatroxQT = cs.aaqs ?? 0;
        u.aatroxRT = cs.aar ?? 0;
        u.killStreak = cs.ks ?? 0;
        u.kaynShadowArmed = !!cs.ksa;
        u.voliStacks = cs.vt ?? 0;
        u.voliQT = cs.vq ?? 0;
        u.voliRT = cs.vg ?? 0;
      }
    }

    this.units = this.units.filter(u => {
      if (u.type === 'minion' && (!u.alive || (u.netId && !seenNetIds.has(u.netId)))) {
        this.scene.remove(u.mesh);
        u.el.remove();
        if (u.netId) this.unitByNetId.delete(u.netId);
        return false;
      }
      return true;
    });
  }

  applyNetEvent(ev: NetGameEvent) {
    if (!this.running || !this.isGuest) return;
    this.applyingNetEvent = true;
    try {
      if (ev.kind === 'auto') {
        const src = this.unitByNetId.get(ev.srcId);
        const tgt = this.unitByNetId.get(ev.tgtId);
        if (src && tgt) CombatSystem.attack(src, tgt, this);
      } else if (ev.kind === 'skill') {
        const src = this.unitByNetId.get(ev.srcId);
        if (src instanceof Champion) {
          const aim = V(ev.x, 0, ev.z);
          if (ev.variant === 'panthQ') SkillSystem.castPantheonQ(src, aim, ev.holdT ?? 0, this);
          else if (ev.variant === 'zacE') SkillSystem.launchZacE(src, aim, ev.holdT ?? 0);
          else if (ev.variant === 'viegoW') SkillSystem.releaseViegoW(src, aim, ev.holdT ?? 0, this);
          else SkillSystem.cast(src, ev.skillIdx, aim);
        }
      } else if (ev.kind === 'spell') {
        const src = this.unitByNetId.get(ev.srcId);
        if (src instanceof Champion) {
          if (src === this.player && ev.spellIdx === 0) src.moveT = null;
          SpellSystem.cast(src, ev.spellIdx, V(ev.x, 0, ev.z));
        }
      } else if (ev.kind === 'recall') {
        const src = this.unitByNetId.get(ev.srcId);
        if (src instanceof Champion) {
          if (src === this.player) src.moveT = null;
          this.startRecall(src);
        }
      } else if (ev.kind === 'emote') {
        const src = this.unitByNetId.get(ev.srcId);
        if (src instanceof Champion) this.triggerEmote(src);
      } else if (ev.kind === 'transformKayn') {
        const src = this.unitByNetId.get(ev.srcId);
        if (src instanceof Champion) this.transformKayn(ev.form, src);
      } else if (ev.kind === 'ping') {
        this.triggerPing(ev.pingKind as PingKind, V(ev.x, 0, ev.z), ev.team);
      } else if (ev.kind === 'dragonSpawn') {
        this.onDragonSpawn(ev.el as DragonElement);
      } else if (ev.kind === 'dragonSlay') {
        this.onDragonSlain(ev.el as DragonElement, ev.killerTeam);
      } else if (ev.kind === 'structDown') {
        const dest = ev.destroyerId ? this.unitByNetId.get(ev.destroyerId) ?? null : null;
        this.onStructureDestroyed(ev.structKind, ev.destroyedTeam, dest);
      } else if (ev.kind === 'nexusOutro') {
        const nex = this.unitByNetId.get(ev.nexusNetId);
        if (nex instanceof Tower) this.startNexusOutro(ev.winTeam, nex);
      } else if (ev.kind === 'float') {
        const mySlot = `${this.player.team}_${this.player.roleIdx}`;
        if (!ev.targetSlot || ev.targetSlot === mySlot) {
          this.float(V(ev.x, 0, ev.z), ev.text, ev.color);
        }
      } else if (ev.kind === 'shopResult') {
        const mySlot = `${this.player.team}_${this.player.roleIdx}`;
        if (ev.targetSlot === mySlot) {
          this.onShopFeedback?.(ev.ok, ev.msg);
        }
      }
    } finally {
      this.applyingNetEvent = false;
    }
  }

  executeRemoteInput(slotKey: string, input: NetPlayerInput) {
    if (!this.running || this.isGuest) return;
    const c = this.unitByNetId.get(`champ_${slotKey}`);
    if (!(c instanceof Champion)) return;
    if (input.kind === 'buy') {
      this.executeShopAction(c, 'buy', input.itemIdx);
      return;
    }
    if (input.kind === 'sell') {
      this.executeShopAction(c, 'sell', input.slotIdx);
      return;
    }
    if (input.kind === 'undo') {
      this.executeShopAction(c, 'undo', 0);
      return;
    }
    if (input.kind === 'learnSkill') {
      SkillSystem.learn(c, input.skillIdx);
      return;
    }
    if (input.kind === 'ping') {
      this.triggerPing(input.pingKind as PingKind, V(input.x, 0, input.z), c.team);
      return;
    }
    if (input.kind === 'transformKayn') {
      if (c.kaynReadyForm === input.form || (c.kaynReadyForm && c.kaynAltUnlockT <= 0)) {
        this.transformKayn(input.form, c);
      }
      return;
    }
    if (!c.alive) return;
    if (input.kind === 'move') {
      c.zacECharging = false;
      c.zacEChargeT = 0;
      c.viegoWCharging = false;
      c.viegoWChargeT = 0;
      c.cancelRecall();
      c.atkT = null;
      c.moveT = V(input.x, 0, input.z);
      c.amove = input.amove;
    } else if (input.kind === 'attack') {
      const t = this.unitByNetId.get(input.targetNetId);
      if (t && t.alive && CombatSystem.ok(t)) {
        c.cancelRecall();
        c.atkT = t;
        c.moveT = null;
        c.amove = false;
      }
    } else if (input.kind === 'stop') {
      c.moveT = c.atkT = null;
      c.amove = false;
      c.cancelRecall();
    } else if (input.kind === 'skillChargeStart') {
      if (c.def.id === 'pantheon' && input.skillIdx === 0 && c.sl[0] > 0 && c.cd[0] <= 0 && c.sil <= 0 && !c.dash) {
        c.panthQCharging = true;
        c.panthQChargeT = 0;
        c.panthQChargeAim.set(input.x, 0, input.z);
        c.cancelRecall();
      } else if (c.def.id === 'zac' && input.skillIdx === 2 && c.sl[2] > 0 && c.cd[2] <= 0 && c.sil <= 0 && !c.dash) {
        c.zacECharging = true;
        c.zacEChargeT = 0;
        c.zacEChargeAim.set(input.x, 0, input.z);
        c.moveT = null;
        c.atkT = null;
        c.amove = false;
        c.cancelRecall();
        c.tpT = 0;
      } else if (c.def.id === 'viego' && input.skillIdx === 1 && c.sl[1] > 0 && c.cd[1] <= 0 && c.sil <= 0 && !c.dash) {
        c.viegoWCharging = true;
        c.viegoWChargeT = 0;
        c.viegoWChargeAim.set(input.x, 0, input.z);
        c.cancelRecall();
        c.tpT = 0;
      }
    } else if (input.kind === 'skillChargeAim') {
      if (input.skillIdx === 0 && c.panthQCharging) c.panthQChargeAim.set(input.x, 0, input.z);
      if (input.skillIdx === 2 && c.zacECharging) c.zacEChargeAim.set(input.x, 0, input.z);
      if (input.skillIdx === 1 && c.viegoWCharging) c.viegoWChargeAim.set(input.x, 0, input.z);
    } else if (input.kind === 'skillChargeCancel') {
      if (input.skillIdx === 0 && c.panthQCharging) {
        c.panthQCharging = false;
        c.panthQChargeT = 0;
        c.cd[0] = Math.max(c.cd[0], 1.5);
      } else if (input.skillIdx === 2) {
        c.zacECharging = false;
        c.zacEChargeT = 0;
      } else if (input.skillIdx === 1) {
        c.viegoWCharging = false;
        c.viegoWChargeT = 0;
      }
    } else if (input.kind === 'skill') {
      const aim = V(input.x, 0, input.z);
      if (input.variant === 'panthQ') {
        const holdT = input.holdT ?? c.panthQChargeT;
        c.panthQCharging = false;
        c.panthQChargeT = 0;
        SkillSystem.castPantheonQ(c, aim, holdT, this);
      } else if (input.variant === 'zacE') {
        SkillSystem.launchZacE(c, aim, input.holdT ?? c.zacEChargeT);
      } else if (input.variant === 'viegoW') {
        const holdT = input.holdT ?? c.viegoWChargeT;
        c.viegoWCharging = false;
        c.viegoWChargeT = 0;
        SkillSystem.releaseViegoW(c, aim, holdT, this);
      } else {
        SkillSystem.cast(c, input.skillIdx, aim);
      }
    } else if (input.kind === 'spell') {
      SpellSystem.cast(c, input.spellIdx, V(input.x, 0, input.z));
    } else if (input.kind === 'recall') {
      this.startRecall(c);
    } else if (input.kind === 'emote') {
      this.triggerEmote(c);
    }
  }

  private updateDOMOverlay(dt: number) {
    for (const u of this.units) {
      const s =
        !this.matchEnding &&
        u.alive &&
        (this.isSpectator || u.seenBy(this.playerTeam)) &&
        !(u instanceof Champion && u.kaynRActiveT > 0)
          ? this.projToScreen(u.pos, u.hb + (u.airborneT > 0 ? 1.4 : 0))
          : null;
      if (!s) {
        u.el.style.display = 'none';
        continue;
      }
      u.el.style.display = 'block';
      u.el.style.left = `${s[0]}px`;
      u.el.style.top = `${s[1]}px`;
      const fill = u.el.firstChild as HTMLElement;
      fill.style.width = `${(u.hp / u.maxhp) * 100}%`;
      if (u instanceof Champion) {
        if (u.team !== this.playerTeam && this.player.def.id === 'pyke') {
          const thresh = this.player.pykeExecuteThreshold();
          if (thresh > 0 && u.hp <= thresh) {
            fill.style.background = '#f43f5e';
            fill.style.boxShadow = '0 0 8px #f43f5e';
          } else {
            fill.style.background = '#ef4444';
            fill.style.boxShadow = '';
          }
        } else if (u.team !== this.playerTeam && this.player.def.id === 'darius' && this.player.sl[3] > 0) {
          const rDmg = this.player.dariusRDamage(u);
          if (u.hp <= rDmg) {
            fill.style.background = '#f43f5e';
            fill.style.boxShadow = '0 0 8px #ef4444';
          } else {
            fill.style.background = '#ef4444';
            fill.style.boxShadow = '';
          }
        }
        const lvlEl = u.el.children[1] as HTMLElement;
        lvlEl.textContent = String(u.lvl);
        const bleedEl = u.el.children[2] as HTMLElement;
        if (u.dariusBleedStacks > 0) {
          bleedEl.style.display = 'inline';
          bleedEl.textContent = u.dariusBleedStacks >= 5 ? '🩸5!' : `🩸${u.dariusBleedStacks}`;
          bleedEl.style.color = u.dariusBleedStacks >= 5 ? '#ef4444' : '#fca5a5';
        } else if (u.def.id === 'pantheon' && u.panthStacks > 0) {
          bleedEl.style.display = 'inline';
          bleedEl.textContent = u.panthStacks >= 5 ? '⚡5!' : `◆${u.panthStacks}`;
          bleedEl.style.color = u.panthStacks >= 5 ? '#fde047' : '#fbbf24';
        } else if (u.def.id === 'sett' && u.settQLeft > 0) {
          bleedEl.style.display = 'inline';
          bleedEl.textContent = `👊${u.settQLeft}`;
          bleedEl.style.color = '#fde047';
        } else {
          bleedEl.style.display = 'none';
        }
        const flowWrap = u.el.children[3] as HTMLElement;
        const flowFill = flowWrap.firstChild as HTMLElement;
        if (u.def.id === 'yone') {
          if (u.eSpiritT > 0) {
            flowWrap.style.display = 'block';
            flowFill.style.width = `${(u.eSpiritT / 5.0) * 100}%`;
            flowFill.style.background = '#f43f5e';
          } else {
            flowWrap.style.display = 'none';
          }
        } else {
          flowWrap.style.display = 'block';
          flowFill.style.width = `${(u.mp / Math.max(1, u.maxmp)) * 100}%`;
          flowFill.style.background =
            u.def.id === 'yasuo'
              ? u.mp >= 100
                ? '#f8fafc'
                : '#38bdf8'
              : u.def.usesGrit
                ? u.mp >= u.maxmp * 0.45
                  ? '#fde047'
                  : '#f97316'
                : u.def.usesShield
                  ? '#2dd4bf'
                  : u.def.usesEnergy
                    ? '#eab308'
                    : '#3b82f6';
        }
      }
    }

    this.fl = this.fl.filter(f => {
      f.t += dt;
      const s = this.projToScreen(f.p, 2.6 + f.t * 1.5);
      if (f.t > 1 || !s) {
        f.e.remove();
        return false;
      }
      f.e.style.left = `${s[0]}px`;
      f.e.style.top = `${s[1]}px`;
      f.e.style.opacity = String(1 - f.t);
      return true;
    });
  }

  private drawMinimap() {
    const x = this.mmCanvas.getContext('2d');
    if (!x) return;
    const S = 180;
    const k = S / MM_SPAN;
    const half = MM_SPAN / 2;
    const p = (v: { x: number; z: number }): [number, number] => [(v.x + half) * k, (v.z + half) * k];
    const outer = 50 * MAP_SCALE;
    const rivEnd = 55 * MAP_SCALE;

    // Deep jungle floor: Blue-side cool slate-indigo vs Red-side warm terracotta-ochre (matching LoL map)
    x.fillStyle = '#0e1924';
    x.fillRect(0, 0, S, S);
    x.fillStyle = '#1b3148';
    x.fillRect(14 * MAP_SCALE * k, 14 * MAP_SCALE * k, 112 * MAP_SCALE * k, 112 * MAP_SCALE * k);

    // Red-side upper-right diagonal triangle (z < x)
    x.fillStyle = '#573620';
    x.beginPath();
    x.moveTo(14 * MAP_SCALE * k, 14 * MAP_SCALE * k);
    x.lineTo(126 * MAP_SCALE * k, 14 * MAP_SCALE * k);
    x.lineTo(126 * MAP_SCALE * k, 126 * MAP_SCALE * k);
    x.closePath();
    x.fill();

    // Winding jungle dirt trails
    x.lineCap = 'round';
    x.lineJoin = 'round';
    JUNGLE_PATHS.forEach(jp => {
      x.strokeStyle = jp.side === 'blue' ? '#2c4663' : '#7b4d2b';
      x.lineWidth = 4.5 * k;
      x.beginPath();
      jp.pts.forEach(([wx, wz], idx) => {
        const [px, py] = p({ x: wx, z: wz });
        if (idx === 0) x.moveTo(px, py);
        else x.lineTo(px, py);
      });
      x.stroke();
    });

    // Shimmering S-curved river + Dragon Pit & empty Baron Pit alcoves
    const riverSamples = getRiverCurveSamples();
    if (riverSamples.length > 1) {
      x.strokeStyle = '#1f6484';
      x.lineWidth = 11.5 * k;
      x.lineCap = 'round';
      x.lineJoin = 'round';
      x.beginPath();
      riverSamples.forEach((pt, idx) => {
        const [px, pz] = p(pt);
        if (idx === 0) x.moveTo(px, pz);
        else x.lineTo(px, pz);
      });
      x.stroke();
    }

    [DRAGON_PIT, BARON_PIT].forEach(pit => {
      const [px, pz] = p({ x: pit.x, z: pit.z });
      x.fillStyle = pit.kind === 'dragon' ? '#42392e' : '#312c42';
      x.beginPath();
      x.arc(px, pz, pit.radius * k, 0, Math.PI * 2);
      x.fill();
      x.strokeStyle = pit.kind === 'dragon' ? DRAGON_DEFS[this.dragonEl].hex : '#7c3aed';
      x.lineWidth = 1.2;
      x.stroke();

      x.strokeStyle = '#1c242e';
      x.lineWidth = 2.8 * k;
      x.beginPath();
      x.arc(px, pz, (pit.radius + 0.5) * k, pit.angleStart, pit.angleEnd);
      x.stroke();
    });

    // Sculpted jungle stone cliff walls
    WALL_SPINES.forEach(sp => {
      x.strokeStyle = sp.side === 'blue' ? '#121f2e' : '#2d1c12';
      x.lineWidth = sp.width * 2.1 * k;
      x.beginPath();
      sp.pts.forEach(([wx, wz], idx) => {
        const [px, py] = p({ x: wx, z: wz });
        if (idx === 0) x.moveTo(px, py);
        else x.lineTo(px, py);
      });
      x.stroke();

      x.strokeStyle = sp.side === 'blue' ? '#3d536b' : '#634634';
      x.lineWidth = sp.width * 1.1 * k;
      x.stroke();
    });

    // Stone lane paths (Top, Bot, Mid)
    x.strokeStyle = '#8b7b56';
    x.lineWidth = 11.5 * k;
    x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(...p({ x: -outer, z: outer }));
    x.lineTo(...p({ x: -outer, z: -outer }));
    x.lineTo(...p({ x: outer, z: -outer }));
    x.moveTo(...p({ x: -outer, z: outer }));
    x.lineTo(...p({ x: outer, z: outer }));
    x.lineTo(...p({ x: outer, z: -outer }));
    x.stroke();

    x.strokeStyle = '#a3946c';
    x.lineWidth = 14.5 * k;
    x.beginPath();
    x.moveTo(...p(B0));
    x.lineTo(...p(B1));
    x.stroke();

    // Team base plazas
    x.fillStyle = '#1d4ed8';
    x.beginPath();
    x.arc(...p(BASEP[0]), 10.5 * k, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#b91c1c';
    x.beginPath();
    x.arc(...p(BASEP[1]), 10.5 * k, 0, Math.PI * 2);
    x.fill();

    // Jungle & Lane brush markers (soft forest outline + bright emerald grass fill)
    this.brush.forEach(b => {
      const [bx, bz] = p(b);
      const rad = b.r * 0.78 * k;
      x.fillStyle = '#0f471e';
      x.beginPath();
      x.arc(bx, bz, rad + 0.9, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#258a3c';
      x.beginPath();
      x.arc(bx, bz, rad, 0, Math.PI * 2);
      x.fill();
    });
    CAMPS.forEach(([k2, cx, cz]) => {
      if (k2 === 'crab') return;
      const [mx, mz] = p({ x: cx, z: cz });
      x.fillStyle =
        k2 === 'blue'
          ? 'rgba(59,130,246,0.5)'
          : k2 === 'red'
            ? 'rgba(239,68,68,0.5)'
            : k2 === 'dragon'
              ? DRAGON_DEFS[this.dragonEl].hex
              : 'rgba(217,119,6,0.42)';
      x.beginPath();
      x.arc(mx, mz, k2 === 'dragon' ? 2.8 : 1.7, 0, Math.PI * 2);
      x.fill();
    });

    // Scuttle Crab Shrine Vision Rings
    this.scuttleShrineVision.forEach(sh => {
      if (sh.until <= this.t) return;
      const [sx, sz] = p(sh);
      x.strokeStyle = sh.team === this.playerTeam ? '#2dd4bf' : '#f87171';
      x.lineWidth = 1.1;
      x.beginPath();
      x.arc(sx, sz, 4.5, 0, Math.PI * 2);
      x.stroke();
    });

    // Fog of War minimap darkening overlay (darkens enemy jungle & unseen zones like LoL)
    x.save();
    x.imageSmoothingEnabled = true;
    x.drawImage(this.fogCanvas, 0, 0, S, S);
    x.restore();

    // Visible Units (LoL tactical icons)
    this.units.forEach(u => {
      if (!u.alive || (!this.isSpectator && !u.seenBy(this.playerTeam))) return;
      const [a, b] = p(u.pos);
      if (u.type === 'nexus') {
        x.fillStyle = u.team ? '#ef4444' : '#38bdf8';
        x.save();
        x.translate(a, b);
        x.rotate(Math.PI / 4);
        x.fillRect(-5, -5, 10, 10);
        x.strokeStyle = '#facc15';
        x.lineWidth = 1.2;
        x.strokeRect(-5, -5, 10, 10);
        x.restore();
      } else if (u.type === 'tower') {
        const isInhib = u instanceof Tower && u.isInhib;
        x.fillStyle = u.team ? '#ef4444' : '#38bdf8';
        x.beginPath();
        x.arc(a, b, isInhib ? 3.2 : 3.6, 0, Math.PI * 2);
        x.fill();
        x.strokeStyle = isInhib ? '#facc15' : '#f0e6d2';
        x.lineWidth = 1;
        x.stroke();
      } else if (u.type === 'champ') {
        x.fillStyle = u.team ? '#ef4444' : '#38bdf8';
        x.beginPath();
        x.arc(a, b, 5.2, 0, Math.PI * 2);
        x.fill();
        x.strokeStyle = u === this.player ? '#facc15' : '#ffffff';
        x.lineWidth = u === this.player ? 2.2 : 1.5;
        x.stroke();
      } else if (u.type === 'monster') {
        if (u instanceof Monster && u.key === 'dragon') {
          x.fillStyle = DRAGON_DEFS[this.dragonEl].hex;
          x.beginPath();
          x.arc(a, b, 4.2, 0, Math.PI * 2);
          x.fill();
          x.strokeStyle = '#ffffff';
          x.lineWidth = 1;
          x.stroke();
        } else {
          x.fillStyle = '#f59e0b';
          x.fillRect(a - 2, b - 2, 4, 4);
        }
      } else {
        x.fillStyle = u.team ? '#f87171' : '#60a5fa';
        x.fillRect(a - 1.3, b - 1.3, 2.6, 2.6);
      }
    });

    // Smart Ping Minimap Pulse Ripples
    this.minimapPings.forEach(pg => {
      const [px, pz] = p(pg);
      const prog = 1 - (pg.t % 0.75) / 0.75;
      x.strokeStyle = pg.color;
      x.lineWidth = 1.8;
      x.beginPath();
      x.arc(px, pz, 2 + prog * 11, 0, Math.PI * 2);
      x.stroke();
    });

    const f = this.cam.f;
    const w = 22 * this.cam.zoom;
    const [a, b] = p({ x: f.x - w, z: f.z - w });
    x.strokeStyle = '#fff';
    x.lineWidth = 1;
    x.strokeRect(a, b, 2 * w * k, 2 * w * k);
  }

  private emitHud() {
    const p = this.player;
    const hasAirborneTarget =
      p.def.id === 'yasuo' &&
      this.units.some(
        u => u.alive && u.team !== p.team && u.airborneT > 0 && u.pos.distanceTo(p.pos) <= 15 && CombatSystem.ok(u),
      );
    const hasMoonlightTarget =
      p.def.id === 'diana' &&
      this.units.some(
        u =>
          u.alive &&
          u.team !== p.team &&
          u.moonlightUntil[p.team] > this.t &&
          u.pos.distanceTo(p.pos) <= 9.5 + u.r &&
          CombatSystem.ok(u),
      );
    const pykeThresh = p.pykeExecuteThreshold();
    const hasExecuteTarget =
      p.def.id === 'pyke' &&
      pykeThresh > 0 &&
      this.units.some(
        u =>
          u instanceof Champion &&
          u.alive &&
          u.team !== p.team &&
          u.hp <= pykeThresh &&
          u.pos.distanceTo(p.pos) <= 13.5 &&
          CombatSystem.ok(u),
      );

    const passiveReady =
      (p.def.id === 'yasuo' && p.mp >= 100) ||
      (p.def.id === 'yone' && p.yoneAtkStep % 2 === 1) ||
      (p.def.id === 'diana' && (p.dianaPassiveHits >= 2 || p.dianaAsBuffT > 0)) ||
      (p.def.id === 'pyke' && p.pykeGreyHp > 8) ||
      (p.def.id === 'akali' && p.akaliPassiveT > 0) ||
      (p.def.id === 'mordekaiser' && (p.mordePassiveT > 0 || p.mordeStacks > 0)) ||
      (p.def.id === 'garen' && p.aggroT < this.t - 4 && p.hp < p.maxhp) ||
      (p.def.id === 'sylas' && p.sylasPassiveStacks > 0) ||
      (p.def.id === 'volibear' && p.voliStacks > 0) ||
      (p.def.id === 'zac' && p.zacPassiveCD <= 0) ||
      (p.def.id === 'hecarim' && p.hecBonusAd > 0) ||
      (p.def.id === 'darius' && p.dariusMightT > 0) ||
      (p.def.id === 'pantheon' && p.panthStacks >= 5) ||
      (p.def.id === 'sett' && (p.mp >= p.maxmp * 0.45 || p.settPunchStep === 1)) ||
      (p.def.id === 'missfortune' && p.sl[1] > 0 && (p.mfWT > 0 || this.t - p.lastDamagedT >= 3.0)) ||
      (p.def.id === 'leblanc' && (p.lbPassiveCD <= 0 || p.lbStealthT > 0)) ||
      (p.def.id === 'lucian' && (p.lucianPassiveT > 0 || p.lucianWMsT > 0)) ||
      (p.def.id === 'masteryi' && (p.yiDoubleCount >= 3 || p.yiET > 0 || p.yiRT > 0)) ||
      (p.def.id === 'leesin' && (p.leeFlurryLeft > 0 || p.leeW2ActiveT > 0)) ||
      (p.def.id === 'viego' && (p.viegoPossessT > 0 || p.viegoFreeRT > 0 || p.viegoInMist)) ||
      (p.def.id === 'blitzcrank' && p.blitzPassiveCD <= 0) ||
      (p.def.id === 'xinzhao' && p.xinPassiveCount >= 2) ||
      (p.def.id === 'aatrox' && p.aatroxPassiveCD <= 0) ||
      (p.def.id === 'kayn' && (!!p.kaynReadyForm || (p.kaynForm === 'shadow' && (p.kaynShadowArmed || p.kaynShadowPassiveT > 0)) || p.kaynForm === 'rhaast'));
    const passiveBadge =
      p.def.id === 'yasuo'
        ? p.mp >= 100
          ? '보호막'
          : `${Math.floor(p.mp)}%`
        : p.def.id === 'yone'
          ? p.yoneAtkStep % 2 === 1
            ? '2타'
            : ''
          : p.def.id === 'diana'
            ? p.dianaPassiveHits > 0
              ? `${p.dianaPassiveHits}/3`
              : p.dianaAsBuffT > 0
                ? '공속'
                : ''
            : p.def.id === 'pyke'
              ? p.pykeGreyHp > 8
                ? `+${Math.round(p.pykeGreyHp)}`
                : ''
              : p.def.id === 'akali'
                ? p.akaliPassiveT > 0
                  ? '강화'
                  : ''
                : p.def.id === 'mordekaiser'
                  ? p.mordePassiveT > 0
                    ? `${p.mordePassiveT.toFixed(0)}s`
                    : p.mordeStacks > 0
                      ? `${p.mordeStacks}/3`
                      : ''
                  : p.def.id === 'garen'
                    ? p.aggroT < this.t - 4 && p.hp < p.maxhp
                      ? '재생'
                      : ''
                    : p.def.id === 'sylas'
                      ? p.sylasPassiveStacks > 0
                        ? `${p.sylasPassiveStacks}`
                        : ''
                      : p.def.id === 'volibear'
                        ? p.voliStacks >= 5
                          ? '번개!'
                          : p.voliStacks > 0
                            ? `${p.voliStacks}/5`
                            : ''
                        : p.def.id === 'zac'
                          ? p.zacReviveT > 0
                            ? '분열!'
                            : p.zacPassiveCD > 0
                              ? `${Math.ceil(p.zacPassiveCD)}s`
                              : '부활'
                          : p.def.id === 'hecarim' && p.hecBonusAd > 0
                            ? `+${p.hecBonusAd}`
                            : p.def.id === 'darius' && p.dariusMightT > 0
                              ? `${p.dariusMightT.toFixed(0)}s`
                              : p.def.id === 'pantheon'
                                ? p.panthStacks >= 5
                                  ? '완충!'
                                  : p.panthStacks > 0
                                    ? `${p.panthStacks}/5`
                                    : ''
                                : p.def.id === 'sett'
                                  ? p.settPunchStep === 1
                                    ? '우펀치!'
                                    : p.mp > 5
                                      ? `${Math.round((p.mp / Math.max(1, p.maxmp)) * 100)}%`
                                      : ''
                                  : p.def.id === 'missfortune'
                                    ? p.mfRChannelT > 0
                                      ? '난사!'
                                      : p.mfWT > 0
                                        ? `${p.mfWT.toFixed(1)}s`
                                        : p.sl[1] > 0 && this.t - p.lastDamagedT >= 3.0
                                          ? '활보'
                                          : ''
                                    : p.def.id === 'leblanc'
                                      ? p.lbStealthT > 0
                                        ? '은신!'
                                        : p.lbPassiveCD > 0
                                          ? `${Math.ceil(p.lbPassiveCD)}s`
                                          : '분신'
                                      : p.def.id === 'lucian'
                                        ? p.lucianPassiveT > 0
                                          ? '2연사!'
                                          : p.lucianWMsT > 0
                                            ? '이속↑'
                                            : ''
                                        : p.def.id === 'masteryi'
                                          ? p.yiDoubleCount >= 3
                                            ? '2연타!'
                                            : p.yiDoubleCount > 0
                                              ? `${p.yiDoubleCount}/3`
                                              : p.yiRT > 0
                                                ? `${p.yiRT.toFixed(0)}s`
                                                : ''
                                          : p.def.id === 'leesin'
                                            ? p.leeFlurryLeft > 0
                                              ? `질풍 ${p.leeFlurryLeft}`
                                              : p.leeW2ActiveT > 0
                                                ? '흡혈'
                                                : ''
                                            : p.def.id === 'viego'
                                              ? p.viegoPossessT > 0
                                                ? `지배 ${p.viegoPossessT.toFixed(0)}s`
                                                : p.viegoInMist
                                                  ? '은신'
                                                  : ''
                                              : p.def.id === 'blitzcrank'
                                                ? p.blitzPassiveCD > 0
                                                  ? `${Math.ceil(p.blitzPassiveCD)}s`
                                                  : '보호막'
                                                : p.def.id === 'xinzhao'
                                                  ? p.xinPassiveCount >= 2
                                                    ? '회복!'
                                                    : p.xinPassiveCount > 0
                                                      ? `${p.xinPassiveCount}/3`
                                                      : ''
                                                  : p.def.id === 'aatrox'
                                                    ? p.aatroxPassiveCD > 0
                                                      ? `${Math.ceil(p.aatroxPassiveCD)}s`
                                                      : '사신'
                                                    : p.def.id === 'kayn'
                                                      ? p.kaynForm === 'shadow'
                                                        ? p.kaynShadowArmed
                                                          ? '암살!'
                                                          : p.kaynShadowPassiveT > 0
                                                            ? `${p.kaynShadowPassiveT.toFixed(1)}s`
                                                            : '그림자'
                                                        : p.kaynForm === 'rhaast'
                                                          ? '라아스트'
                                                          : p.kaynReadyForm
                                                            ? '변신!'
                                                            : `${Math.min(100, Math.round(p.kaynBlueOrbs + p.kaynRedOrbs))}%`
                                                      : '';

    this.onHudUpdate({
      t: this.t,
      playerTeam: this.playerTeam,
      isSpectator: this.isSpectator,
      spectateTargetName: p.playerName || p.def.n,
      score: [this.score[0], this.score[1]],
      cs: p.cs,
      kills: p.kills,
      deaths: p.deaths,
      champId: p.def.id,
      skinIdx: p.skinIdx,
      champName: p.def.n,
      passiveName: p.def.passive.name,
      passiveDesc: p.def.passive.desc,
      passiveReady,
      passiveBadge,
      minionBanner: this.minionBannerT > 0,
      dragonInfo: {
        currentElement: this.dragonEl,
        alive: !!this.dragonUnit?.alive,
        respawnIn: this.dragonUnit && !this.dragonUnit.alive ? Math.max(0, Math.ceil(this.dragonUnit.deadT)) : 0,
        stacks: [this.dragonTeamBuffs[0].length, this.dragonTeamBuffs[1].length],
        elementsByTeam: [[...this.dragonTeamBuffs[0]], [...this.dragonTeamBuffs[1]]],
        banner: this.dragonBanner,
      },
      usesFlow: p.def.id === 'yasuo',
      usesEnergy: !!p.def.usesEnergy,
      usesNoMana: p.def.id === 'yone' || !!p.def.usesNoMana,
      usesShield: !!p.def.usesShield,
      usesGrit: !!p.def.usesGrit,
      lvl: p.lvl,
      skillPoints: p.sp,
      hp: p.hp,
      maxhp: p.maxhp,
      shield: p.shield,
      mp: p.mp,
      maxmp: p.maxmp,
      xp: p.xp,
      xpNeed: LevelSystem.need(p.lvl),
      ad: p.ad,
      ap: p.ap,
      armor: p.armor,
      as: p.as,
      ms: p.ms,
      crit: p.cr,
      gold: p.gold,
      items: [...p.items],
      recall: p.recall,
      deadT: p.deadT,
      alive: p.alive,
      camLock: this.cam.lock,
      qStacks: p.qStacks,
      qExpire: p.qExpireT,
      eStacks: p.eStacks,
      rBuffT: p.rBuffT,
      eSpiritT: p.eSpiritT,
      dianaPassive: p.dianaPassiveHits,
      dianaAsBuffT: p.dianaAsBuffT,
      pykeGreyHp: p.pykeGreyHp,
      pykeWT: p.pykeWT,
      pykeRResetT: p.pykeRResetT,
      akaliPassiveT: p.akaliPassiveT,
      akaliInShroud: p.akaliInShroud,
      akaliEMarkT: p.akaliEMarkT,
      akaliR2T: p.akaliR2T,
      mordeStacks: p.mordeStacks,
      mordePassiveT: p.mordePassiveT,
      mordeWActiveT: p.mordeWActiveT,
      mordeRealmT: p.mordeRealmT,
      mordeBonusStatsT: p.mordeBonusStatsT,
      sylasPassive: p.sylasPassiveStacks,
      sylasE2T: p.sylasE2T,
      sylasStolenId: p.sylasStolenId,
      sylasStolenName: p.sylasStolenId ? CHAMPS.find(ch => ch.id === p.sylasStolenId)?.n ?? null : null,
      sylasStolenT: p.sylasStolenT,
      junglePetId: p.petId,
      junglePetStacks: p.petStacks,
      zacPassiveReady: p.def.id === 'zac' && p.zacPassiveCD <= 0,
      zacPassiveCD: p.zacPassiveCD,
      zacQ2T: p.zacQ2T,
      zacECharging: p.zacECharging,
      zacEChargeRatio: p.zacECharging ? Math.min(1, p.zacEChargeT / 1.15) : 0,
      zacRT: p.zacRT,
      zacReviving: p.zacReviveT > 0,
      hecQStacks: p.hecQStacks,
      hecWT: p.hecWT,
      hecET: p.hecET,
      hecPassiveAd: p.hecBonusAd,
      dariusMightT: p.dariusMightT,
      dariusWT: p.dariusWT,
      dariusRResetT: p.dariusRResetT,
      dariusPassiveAd: p.def.id === 'darius' && p.dariusMightT > 0 ? 25 + 10 * p.lvl : 0,
      panthStacks: p.panthStacks,
      panthET: p.panthET,
      panthEmpWT: p.panthEmpWT,
      settQT: p.settQT,
      settQLeft: p.settQLeft,
      settWT: p.settWT,
      settGritPct: p.maxmp > 0 ? Math.min(100, (p.mp / p.maxmp) * 100) : 0,
      mfWT: p.mfWT,
      mfRChannelT: p.mfRChannelT,
      mfStrutReady: p.def.id === 'missfortune' && p.sl[1] > 0 && (p.mfWT > 0 || this.t - p.lastDamagedT >= 3.0),
      lbStealthT: p.lbStealthT,
      lbWPadT: p.lbWPadT,
      lbRWPadT: p.lbRWPadT,
      lbLastSkill: p.lbLastSkill,
      lbPassiveReady: p.def.id === 'leblanc' && p.lbPassiveCD <= 0,
      lbPassiveCD: p.lbPassiveCD,
      lucianPassiveT: p.lucianPassiveT,
      lucianWMsT: p.lucianWMsT,
      lucianRChannelT: p.lucianRChannelT,
      yiDoubleCount: p.yiDoubleCount,
      yiQActiveT: p.yiQActiveT,
      yiWT: p.yiWT,
      yiET: p.yiET,
      yiRT: p.yiRT,
      leeFlurryLeft: p.leeFlurryLeft,
      leeQ2Ready: p.def.id === 'leesin' && p.leeQMarkT > 0 && !!p.leeQMarkUnit?.alive,
      leeW2Ready: p.def.id === 'leesin' && p.leeW2T > 0,
      leeW2ActiveT: p.leeW2ActiveT,
      leeE2Ready: p.def.id === 'leesin' && p.leeE2T > 0,
      viegoInMist: p.viegoInMist,
      viegoPossessT: p.viegoPossessT,
      viegoPossessName: p.viegoPossessName,
      viegoFreeRT: p.viegoFreeRT,
      viegoWCharging: p.viegoWCharging,
      viegoWChargeRatio: p.viegoWCharging ? Math.min(1, p.viegoWChargeT / 1.0) : 0,
      blitzPassiveCD: p.blitzPassiveCD,
      blitzPassiveReady: p.def.id === 'blitzcrank' && p.blitzPassiveCD <= 0,
      blitzWT: p.blitzWT,
      blitzET: p.blitzET,
      xinPassiveCount: p.xinPassiveCount,
      xinQLeft: p.xinQLeft,
      xinET: p.xinET,
      xinRT: p.xinRT,
      blueBuffT: p.blueBuffT,
      aatroxPassiveCD: p.aatroxPassiveCD,
      aatroxPassiveReady: p.def.id === 'aatrox' && p.aatroxPassiveCD <= 0,
      aatroxQStep: p.aatroxQT > 0 ? p.aatroxQStep : 0,
      aatroxQT: p.aatroxQT,
      aatroxRT: p.aatroxRT,
      kaynForm: p.kaynForm,
      kaynBlueOrbs: p.kaynBlueOrbs,
      kaynRedOrbs: p.kaynRedOrbs,
      kaynReadyForm: p.kaynReadyForm,
      kaynAltUnlockT: p.kaynAltUnlockT,
      kaynET: p.kaynET,
      kaynEInWall: p.kaynEInWall,
      kaynRActiveT: p.kaynRActiveT,
      kaynShadowPassiveT: p.kaynForm === 'shadow' && p.kaynShadowArmed ? 3.0 : p.kaynShadowPassiveT,
      matchEnding: this.matchEnding
        ? {
            win: this.matchEnding.winTeam === this.playerTeam,
            winTeam: this.matchEnding.winTeam,
            phase: this.matchEnding.t < 1.15 ? 'implode' : this.matchEnding.t < 1.75 ? 'explode' : 'banner',
            showBanner: this.matchEnding.t >= 1.75,
          }
        : null,
      hasAirborneTarget,
      hasMoonlightTarget,
      hasExecuteTarget,
      skills: [0, 1, 2, 3].map(i => {
        const s = p.def.skills[i];
        const rLocked = p.def.id === 'yasuo' && i === 3 && !hasAirborneTarget;
        const canCancelLucianR = p.def.id === 'lucian' && i === 3 && p.lucianRChannelT > 0;
        const canCancelYiW = p.def.id === 'masteryi' && i === 1 && p.yiWT > 0;
        const canRecastKaynR = p.def.id === 'kayn' && i === 3 && p.kaynRActiveT > 0;
        const canFreeViegoR = p.def.id === 'viego' && i === 3 && p.viegoFreeRT > 0;
        const hasKaynRTarget =
          p.def.id === 'kayn' &&
          i === 3 &&
          this.units.some(
            u =>
              u instanceof Champion &&
              u.alive &&
              u.team !== p.team &&
              CombatSystem.ok(u) &&
              u.pos.distanceTo(p.pos) <= (p.kaynForm === 'shadow' ? 8.5 : 5.8) + u.r &&
              this.t - (u.hitBy.get(p) ?? -99) <= 5.5,
          );
        const isLeeRecast =
          p.def.id === 'leesin' &&
          ((i === 0 && p.leeQMarkT > 0) || (i === 1 && p.leeW2T > 0) || (i === 2 && p.leeE2T > 0));
        const isFreeR =
          canCancelLucianR ||
          canCancelYiW ||
          canRecastKaynR ||
          canFreeViegoR ||
          (p.def.id === 'pyke' && i === 3 && p.pykeRResetT > 0) ||
          (p.def.id === 'akali' && ((i === 2 && p.akaliEMarkT > 0) || (i === 3 && p.akaliR2T > 0))) ||
          (p.def.id === 'mordekaiser' && i === 1 && p.mordeWActiveT > 0) ||
          (p.def.id === 'sylas' && ((i === 2 && p.sylasE2T > 0) || (i === 3 && p.sylasStolenId !== null))) ||
          (p.def.id === 'zac' && i === 0 && p.zacQ2T > 0) ||
          (p.def.id === 'darius' && i === 3 && p.dariusRResetT > 0) ||
          (p.def.id === 'pantheon' && i === 2 && p.panthET > 0) ||
          (p.def.id === 'leblanc' && ((i === 1 && p.lbWPadT > 0) || (i === 3 && p.lbRWPadT > 0)));
        const skillCost = isFreeR ? 0 : isLeeRecast ? 25 : p.def.cost[i];
        const stolenDef = p.def.id === 'sylas' && i === 3 && p.sylasStolenId ? CHAMPS.find(ch => ch.id === p.sylasStolenId) : null;
        const lbMimicName =
          p.def.id === 'leblanc' && i === 3
            ? p.lbRWPadT > 0
              ? '모방: 왜곡 복귀'
              : `모방: ${p.lbLastSkill === 0 ? '인장' : p.lbLastSkill === 1 ? '왜곡' : '사슬'}`
            : null;
        return {
          key: s.key,
          name:
            stolenDef
              ? `강탈: ${stolenDef.n}`
              : lbMimicName
                ? lbMimicName
                : canFreeViegoR
                  ? '무료 심장 파괴자 (R)'
                  : canRecastKaynR
                    ? '그림자의 지배 탈출 (R2)'
                    : p.def.id === 'leblanc' && i === 1 && p.lbWPadT > 0
                      ? '왜곡 복귀 (W2)'
                      : p.def.id === 'sylas' && i === 2 && p.sylasE2T > 0
                        ? '억압 (E2)'
                        : p.def.id === 'zac' && i === 0 && p.zacQ2T > 0
                          ? '탄성 충돌 (Q2)'
                          : p.def.id === 'pantheon' && i === 2 && p.panthET > 0
                            ? '방패 강타 (E2)'
                            : p.def.id === 'leesin' && i === 0 && p.leeQMarkT > 0
                              ? '공명의 일격 (Q2)'
                              : p.def.id === 'leesin' && i === 1 && p.leeW2T > 0
                                ? '강철의 의지 (W2)'
                                : p.def.id === 'leesin' && i === 2 && p.leeE2T > 0
                                  ? '무력화 (E2)'
                                  : p.def.id === 'aatrox' && i === 0 && p.aatroxQT > 0
                                    ? `다르킨의 검 (${p.aatroxQStep + 1}타)`
                                    : s.name,
          desc: s.desc,
          level: p.sl[i],
          maxLevel: SkillSystem.max(p, i),
          canLearn: SkillSystem.can(p, i),
          cd: canFreeViegoR || canRecastKaynR ? 0 : p.cd[i],
          cost: skillCost,
          off:
            p.sl[i] < 1 ||
            p.sil > 0 ||
            (!canCancelLucianR && !canCancelYiW && !canRecastKaynR && !canFreeViegoR && p.cd[i] > 0) ||
            (!p.def.usesFlow && !p.def.usesShield && !p.def.usesNoMana && !p.def.usesGrit && p.mp < skillCost) ||
            rLocked ||
            (p.def.id === 'kayn' && p.kaynRActiveT > 0 && i !== 3),
          qStacks:
            i === 0 && (p.def.id === 'yasuo' || p.def.id === 'yone' || p.def.id === 'hecarim')
              ? p.qStacks || p.hecQStacks
              : (p.def.id === 'sett' || p.def.id === 'xinzhao') && i === 0
                ? p.settQLeft || p.xinQLeft
                : p.def.id === 'aatrox' && i === 0 && p.aatroxQT > 0
                  ? p.aatroxQStep
                  : undefined,
          rReady:
            i === 3 &&
            ((p.def.id === 'yasuo' && hasAirborneTarget && p.sl[3] > 0 && p.cd[3] <= 0) ||
              (p.def.id === 'pyke' && (hasExecuteTarget || p.pykeRResetT > 0) && p.sl[3] > 0 && p.cd[3] <= 0) ||
              (p.def.id === 'akali' && p.akaliR2T > 0 && p.sl[3] > 0 && p.cd[3] <= 0) ||
              (p.def.id === 'mordekaiser' && p.mordeRealmT > 0) ||
              (p.def.id === 'sylas' && p.sylasStolenId !== null && p.cd[3] <= 0) ||
              (p.def.id === 'volibear' && p.voliRT > 0) ||
              (p.def.id === 'zac' && p.zacRT > 0) ||
              (p.def.id === 'darius' && p.dariusRResetT > 0 && p.sl[3] > 0 && p.cd[3] <= 0) ||
              (p.def.id === 'leblanc' && p.lbRWPadT > 0) ||
              (p.def.id === 'lucian' && p.lucianRChannelT > 0) ||
              (p.def.id === 'masteryi' && p.yiRT > 0) ||
              (p.def.id === 'blitzcrank' && p.sl[3] > 0 && p.cd[3] <= 0) ||
              (p.def.id === 'xinzhao' && p.xinRT > 0) ||
              (p.def.id === 'aatrox' && p.aatroxRT > 0) ||
              (p.def.id === 'kayn' && (canRecastKaynR || (hasKaynRTarget && p.sl[3] > 0 && p.cd[3] <= 0))) ||
              canFreeViegoR)
              ? true
              : undefined,
          wActive:
            (p.def.id === 'pyke' && i === 1 && p.pykeWT > 0) ||
            (p.def.id === 'akali' && i === 1 && p.akaliInShroud) ||
            (p.def.id === 'mordekaiser' && i === 1 && p.mordeWActiveT > 0) ||
            (p.def.id === 'volibear' && i === 0 && p.voliQT > 0) ||
            (p.def.id === 'zac' && i === 0 && p.zacQ2T > 0) ||
            (p.def.id === 'hecarim' && i === 1 && p.hecWT > 0) ||
            (p.def.id === 'darius' && i === 1 && p.dariusWT > 0) ||
            (p.def.id === 'pantheon' && i === 1 && p.panthEmpWT > 0) ||
            (p.def.id === 'sett' && ((i === 0 && p.settQLeft > 0) || (i === 1 && p.settWT > 0))) ||
            (p.def.id === 'leblanc' && i === 1 && p.lbWPadT > 0) ||
            (p.def.id === 'lucian' && p.lucianPassiveT > 0) ||
            (p.def.id === 'masteryi' && i === 1 && p.yiWT > 0) ||
            (p.def.id === 'leesin' && i === 1 && (p.leeW2T > 0 || p.leeW2ActiveT > 0)) ||
            (p.def.id === 'viego' && ((i === 1 && p.viegoWCharging) || (i === 2 && p.viegoInMist))) ||
            (p.def.id === 'blitzcrank' && i === 1 && p.blitzWT > 0) ||
            (p.def.id === 'xinzhao' && i === 0 && p.xinQLeft > 0) ||
            (p.def.id === 'aatrox' && i === 0 && p.aatroxQT > 0) ||
            (p.def.id === 'kayn' && i === 1 && p.kaynForm === 'shadow'),
          eActive:
            (p.def.id === 'yone' && i === 2 && p.eSpiritT > 0) ||
            (p.def.id === 'akali' && i === 2 && p.akaliEMarkT > 0) ||
            (p.def.id === 'sylas' && i === 2 && p.sylasE2T > 0) ||
            (p.def.id === 'zac' && ((i === 2 && p.zacECharging) || (i === 3 && p.zacRT > 0))) ||
            (p.def.id === 'hecarim' && i === 2 && p.hecET > 0) ||
            (p.def.id === 'pantheon' && ((i === 0 && p.panthQCharging) || (i === 2 && p.panthET > 0))) ||
            (p.def.id === 'leblanc' && i === 3 && p.lbRWPadT > 0) ||
            (p.def.id === 'masteryi' && i === 2 && p.yiET > 0) ||
            (p.def.id === 'leesin' && ((i === 0 && p.leeQMarkT > 0) || (i === 2 && p.leeE2T > 0))) ||
            (p.def.id === 'blitzcrank' && i === 2 && p.blitzET > 0) ||
            (p.def.id === 'xinzhao' && i === 2 && p.xinET > 0) ||
            (p.def.id === 'kayn' && i === 2 && p.kaynET > 0) ||
            canFreeViegoR,
          eResetReady: p.def.id === 'diana' && i === 2 && hasMoonlightTarget && p.sl[2] > 0 && p.cd[2] <= 0,
          e2Ready:
            (p.def.id === 'sylas' && i === 2 && p.sylasE2T > 0) ||
            (p.def.id === 'zac' && i === 0 && p.zacQ2T > 0) ||
            (p.def.id === 'pantheon' && i === 2 && p.panthET > 0) ||
            (p.def.id === 'leblanc' && ((i === 1 && p.lbWPadT > 0) || (i === 3 && p.lbRWPadT > 0))) ||
            (p.def.id === 'leesin' && ((i === 0 && p.leeQMarkT > 0) || (i === 1 && p.leeW2T > 0) || (i === 2 && p.leeE2T > 0))),
          stolenName:
            stolenDef?.n ??
            (p.def.id === 'leblanc' && i === 3 && p.sl[3] > 0
              ? p.lbLastSkill === 0
                ? 'Q'
                : p.lbLastSkill === 1
                  ? 'W'
                  : 'E'
              : undefined),
        };
      }),
      spells: [0, 1].map(i => ({
        icon: SPELLS[p.spells[i]].i,
        name: SPELLS[p.spells[i]].n,
        cd: p.scd[i],
      })),
      roster: this.buildRosterSnapshot(),
      killFeed: this.killFeed.filter(k => this.t - k.time <= 6.5),
      killBanner: this.activeKillBanner,
      towerBanner: this.towerBanner,
    });
  }

  private buildRosterSnapshot(): HudRosterEntry[] {
    return this.units
      .filter((u): u is Champion => u instanceof Champion)
      .map(ch => ({
        team: ch.team,
        roleIdx: ch.roleIdx,
        champId: ch.def.id,
        skinIdx: ch.skinIdx,
        champName: ch.def.n,
        playerName: ch.playerName || ch.def.n,
        lvl: ch.lvl,
        kills: ch.kills,
        deaths: ch.deaths,
        assists: ch.assists,
        dmgToChamps: Math.round(ch.dmgToChamps),
        cs: ch.cs,
        gold: Math.round(ch.earned),
        items: [...ch.items],
        spells: [...ch.spells] as [number, number],
        petId: ch.petId,
        petStacks: ch.petStacks,
        alive: ch.alive,
        deadT: ch.deadT,
        isPlayer: ch === this.player,
      }));
  }

  startNexusOutro(winTeam: number, nexusUnit: Tower) {
    if (!this.running || this.matchEnding) return;
    if (this.netRole === 'host' && !this.applyingNetEvent && nexusUnit.netId) {
      this.emitNetEvent({ kind: 'nexusOutro', winTeam, nexusNetId: nexusUnit.netId });
    }
    this.audio.bgm(false);
    this.heldSkill = null;
    this.heldSpell = null;
    this.amode = false;
    this.rangeOverlay?.hide();
    this.onPingWheel?.(false, 0, 0);
    this.pingWheelPos = null;
    this.matchEnding = {
      winTeam,
      nexusPos: nexusUnit.pos.clone(),
      nexusUnit,
      t: 0,
      exploded: false,
      bannerSfx: false,
      finished: false,
    };
    FX.nexusImplosion(nexusUnit.pos, nexusUnit.team);
    this.audio.sfx('nexusImplode');
    this.emitHud();
  }

  finishMatchNow() {
    if (!this.matchEnding || this.matchEnding.finished) return;
    this.matchEnding.finished = true;
    const winTeam = this.matchEnding.winTeam;
    const skipAudio = this.matchEnding.bannerSfx;
    this.end(winTeam, skipAudio);
  }

  end(winTeam: number, skipAudio = false) {
    if (!this.running) return;
    this.running = false;
    this.stopLoop();
    this.audio.bgm(false);
    const w = winTeam === this.playerTeam;
    if (!skipAudio) this.audio.sfx(w ? 'win' : 'lose');
    this.onEnd({
      win: w,
      timeSec: this.t | 0,
      kills: this.player.kills,
      deaths: this.player.deaths,
      assists: this.player.assists,
      dmgToChamps: Math.round(this.player.dmgToChamps),
      cs: this.player.cs,
      lvl: this.player.lvl,
      earned: Math.round(this.player.earned),
      playerTeam: this.playerTeam,
      score: [this.score[0], this.score[1]],
      teamTurrets: [this.turretsDestroyed[0], this.turretsDestroyed[1]],
      dragons: [this.dragonTeamBuffs[0].length, this.dragonTeamBuffs[1].length],
      roster: this.buildRosterSnapshot(),
    });
  }

  stopLoop() {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.audio.bgm(false);
    this.setCursor();
  }

  dispose() {
    this.stopLoop();
    this.rangeOverlay?.dispose();
    this.fogTex?.dispose();
    document.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onGlobalMouseUp);
    window.removeEventListener('touchend', this.onGlobalTouchEnd);
    window.removeEventListener('touchcancel', this.onGlobalTouchEnd);
    window.removeEventListener('keydown', this.onKeyDown, { capture: true });
    window.removeEventListener('keyup', this.onKeyUp, { capture: true });
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.mmCanvas.removeEventListener('mousedown', this.onMinimapPan);
    this.mmCanvas.removeEventListener('mousemove', this.onMinimapPan);
    this.mmCanvas.removeEventListener('touchstart', this.onMinimapTouch);
    this.mmCanvas.removeEventListener('touchmove', this.onMinimapTouch);
    this.renderer.dispose();
  }
}
