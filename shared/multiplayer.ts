export type RoomMode = 'coop' | 'custom';
export type RoomTeam = 0 | 1 | 2; // 0 = Blue, 1 = Red, 2 = Spectator
export type RoomPhase = 'lobby' | 'sel' | 'load' | 'play' | 'end';

export interface RuneProfileNet {
  p: number;
  k: number;
  r: number[];
  s: number;
  sel: [number, number][];
}

export interface RoomPlayer {
  clientId: string;
  name: string;
  team: RoomTeam;
  roleIdx: number; // 0..4 for Blue/Red, -1 for Spectator
  ready: boolean;
  connected: boolean;
}

export interface DraftSlotState {
  team: 0 | 1;
  slotIdx: number;
  roleIdx: number;
  clientId: string | null;
  summonerName: string;
  champIdx: number | null;
  skinIdx: number;
  locked: boolean;
  spells: [number, number];
  runes: RuneProfileNet;
}

export interface RoomChatMsg {
  id: number;
  sender?: string;
  text: string;
  system?: boolean;
}

export interface RoomState {
  roomId: string;
  hostId: string;
  mode: RoomMode;
  fillAi: boolean;
  phase: RoomPhase;
  players: RoomPlayer[];
  draftSlots: [DraftSlotState[], DraftSlotState[]] | null;
  draftPhase: number;
  finalPrep: boolean;
  timer: number;
  loadProgress: number;
  dragonEl: string;
  chat: RoomChatMsg[];
  matchSeq: number;
}

export interface QuickQueuePlayer {
  clientId: string;
  name: string;
  mode: RoomMode;
  roleIdx: number;
  joinedAt: number;
}

export interface QuickQueueState {
  queued: boolean;
  mode: RoomMode;
  players: QuickQueuePlayer[];
  elapsedSec: number;
  statusText: string;
}

export type NetPlayerInput =
  | { kind: 'move'; x: number; z: number; amove: boolean }
  | { kind: 'attack'; targetNetId: string }
  | { kind: 'stop' }
  | { kind: 'skillChargeStart'; skillIdx: number; x: number; z: number }
  | { kind: 'skillChargeAim'; skillIdx: number; x: number; z: number }
  | { kind: 'skillChargeCancel'; skillIdx: number }
  | { kind: 'skill'; skillIdx: number; x: number; z: number; holdT?: number; variant?: 'normal' | 'panthQ' | 'zacE' | 'viegoW' }
  | { kind: 'spell'; spellIdx: number; x: number; z: number }
  | { kind: 'learnSkill'; skillIdx: number }
  | { kind: 'recall' }
  | { kind: 'emote' }
  | { kind: 'transformKayn'; form: 'shadow' | 'rhaast' }
  | { kind: 'ping'; pingKind: string; x: number; z: number }
  | { kind: 'buy'; itemIdx: number }
  | { kind: 'sell'; slotIdx: number }
  | { kind: 'undo' };

export interface NetChampState {
  lvl: number;
  xp: number;
  sp: number;
  sl: number[];
  mp: number;
  mm: number;
  ad: number;
  ap: number;
  ar: number;
  as: number;
  ms: number;
  cr: number;
  cd: number[];
  scd: number[];
  g: number;
  er: number;
  it: number[];
  k: number;
  d: number;
  a: number;
  cs: number;
  dc: number;
  dt: number;
  rc: number;
  mv: boolean;
  pet?: string | null;
  ps?: number;
  kf?: string;
  kb?: number;
  kr?: number;
  krf?: string | null;
  ka?: number;
  ke?: number;
  kew?: boolean;
  kra?: number;
  sil?: number;
  qs?: number;
  qe?: number;
  es?: number;
  rb?: number;
  esp?: number;
  dp?: number;
  da?: number;
  pg?: number;
  pw?: number;
  pr?: number;
  apv?: number;
  ashr?: boolean;
  ae?: number;
  ar2?: number;
  ms2?: number;
  mpv?: number;
  mw?: number;
  mr?: number;
  mb?: number;
  sy?: number;
  sye?: number;
  sys?: string | null;
  syst?: number;
  zp?: number;
  zq2?: number;
  ze?: boolean;
  zec?: number;
  zr?: number;
  zrv?: boolean;
  hq?: number;
  hw?: number;
  he?: number;
  hb?: number;
  dm?: number;
  dw?: number;
  dr?: number;
  pk?: number;
  pe?: number;
  pew?: number;
  pq?: boolean;
  sq?: number;
  sql?: number;
  sw?: number;
  mfw?: number;
  mfr?: number;
  lbs?: number;
  lbw?: number;
  lbrw?: number;
  lbl?: number;
  lp?: number;
  lwm?: number;
  lr?: number;
  yid?: number;
  yiq?: number;
  yiw?: number;
  yie?: number;
  yir?: number;
  lf?: number;
  lq?: number;
  lw2?: number;
  lwa?: number;
  le2?: number;
  vim?: boolean;
  vp?: number;
  vpn?: string | null;
  vfr?: number;
  vw?: boolean;
  vwc?: number;
  bp?: number;
  bw?: number;
  be?: number;
  xp2?: number;
  xq?: number;
  xe?: number;
  xr?: number;
  bb?: number;
  aap?: number;
  aaq?: number;
  aaqs?: number;
  aar?: number;
  ks?: number;
  ksa?: boolean;
  vt?: number;
  vq?: number;
  vg?: number;
}

export interface NetUnitSnap {
  id: string;
  tp: 'c' | 'm' | 'n' | 't' | 'x';
  tm: number;
  al: boolean;
  x: number;
  z: number;
  y?: number;
  ry: number;
  hp: number;
  mh: number;
  sh: number;
  ab?: number;
  abd?: number;
  abp?: number;
  st?: number;
  fr?: number;
  ib?: boolean;
  mk?: number;
  mo?: string;
  dt?: number;
  ih?: boolean;
  ch?: NetChampState;
}

export interface NetMatchSnapshot {
  seq: number;
  full?: boolean;
  t: number;
  nw: number;
  wn: number;
  score: [number, number];
  turretsDestroyed: [number, number];
  dragonEl: string;
  dragonTeamBuffs: [string[], string[]];
  minionBannerT: number;
  units: NetUnitSnap[];
  wards: { x: number; z: number; team: number }[];
  shrines: { x: number; z: number; team: number; until: number }[];
  killFeed?: {
    id: number;
    time: number;
    killerId: string;
    killerName: string;
    killerTeam: number;
    victimId: string;
    victimName: string;
    victimTeam: number;
    multikill: number;
    firstBlood: boolean;
  }[];
  activeKillBanner: {
    id: number;
    time: number;
    killerId: string;
    killerName: string;
    killerTeam: number;
    victimId: string;
    victimName: string;
    victimTeam: number;
    multikill: number;
    firstBlood: boolean;
  } | null;
  killBannerT: number;
  dragonBanner: {
    id: number;
    kind: 'spawn' | 'slay';
    element: string;
    killerTeam?: number;
    name: string;
    buffDesc: string;
    hex: string;
  } | null;
  dragonBannerT: number;
  towerBanner: {
    id: number;
    kind: 'tower' | 'inhib';
    destroyerTeam: number;
    destroyedTeam: number;
    killerId?: string;
    killerName?: string;
  } | null;
  towerBannerT: number;
  matchEnding: { winTeam: number; nexusNetId: string; t: number } | null;
}

export type NetGameEvent =
  | { kind: 'auto'; srcId: string; tgtId: string; crit?: boolean }
  | { kind: 'skill'; srcId: string; skillIdx: number; x: number; z: number; holdT?: number; variant?: 'normal' | 'panthQ' | 'zacE' | 'viegoW' }
  | { kind: 'spell'; srcId: string; spellIdx: number; x: number; z: number }
  | { kind: 'recall'; srcId: string }
  | { kind: 'emote'; srcId: string }
  | { kind: 'transformKayn'; srcId: string; form: 'shadow' | 'rhaast' }
  | { kind: 'ping'; pingKind: string; x: number; z: number; team: number }
  | { kind: 'dragonSpawn'; el: string }
  | { kind: 'dragonSlay'; el: string; killerTeam: number }
  | { kind: 'structDown'; structKind: 'tower' | 'inhib'; destroyedTeam: number; destroyerId: string | null }
  | { kind: 'nexusOutro'; winTeam: number; nexusNetId: string }
  | { kind: 'float'; x: number; z: number; text: string; color: string; targetSlot?: string }
  | { kind: 'shopResult'; targetSlot: string; ok: boolean; msg?: string };

export const MAX_ROOM_PLAYERS = 10;
export const MAX_SPECTATORS = 4;

export type ClientToServerMsg =
  | { type: 'hello'; clientId: string; name: string }
  | { type: 'ping'; t: number }
  | { type: 'room:create'; name: string; mode: RoomMode; roleIdx?: number; team?: RoomTeam; roomId?: string }
  | { type: 'room:join'; roomId: string; name: string }
  | { type: 'room:leave' }
  | { type: 'room:setName'; name: string }
  | { type: 'room:setMode'; mode: RoomMode }
  | { type: 'room:toggleFillAi' }
  | { type: 'room:balanceTeams' }
  | { type: 'room:kickPlayer'; targetClientId: string }
  | { type: 'room:selectSlot'; team: RoomTeam; roleIdx: number }
  | { type: 'room:toggleReady' }
  | { type: 'room:chat'; text: string }
  | { type: 'room:startDraft' }
  | { type: 'draft:hover'; champIdx: number }
  | { type: 'draft:lock'; champIdx?: number }
  | { type: 'draft:skin'; skinIdx: number }
  | { type: 'draft:spells'; spells: [number, number] }
  | { type: 'draft:runes'; runes: RuneProfileNet }
  | { type: 'draft:launchNow' }
  | { type: 'room:returnLobby' }
  | { type: 'queue:join'; name: string; mode: RoomMode; roleIdx: number }
  | { type: 'queue:leave' }
  | { type: 'queue:startNow' }
  | { type: 'game:input'; input: NetPlayerInput }
  | { type: 'game:snapshot'; snap: NetMatchSnapshot }
  | { type: 'game:event'; event: NetGameEvent }
  | { type: 'game:ended'; winTeam: number };

export type ServerToClientMsg =
  | { type: 'welcome'; clientId: string }
  | { type: 'pong'; t: number }
  | { type: 'room:state'; room: RoomState }
  | { type: 'room:left' }
  | { type: 'room:error'; message: string }
  | { type: 'queue:state'; state: QuickQueueState }
  | { type: 'game:input'; fromClientId: string; slotKey: string; input: NetPlayerInput }
  | { type: 'game:snapshot'; snap: NetMatchSnapshot }
  | { type: 'game:event'; event: NetGameEvent }
  | { type: 'game:ended'; winTeam: number };
