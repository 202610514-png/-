/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioSystem,
  CHAMP_SKINS,
  CHAMPS,
  DRAGON_DEFS,
  DragonElement,
  getChampSkin,
  ITEM_BY_ID,
  ITEMS,
  JUNGLE_PETS,
  PING_DEFS,
  PING_WHEEL_SECTORS,
  PingKind,
  ROLE_DEFS,
  runeBonus,
  runeLabel,
  RuneProfile,
  RUNES,
  SETS,
  SPELLS,
} from './game/types';
import { champSvg, passiveSvg } from './game/portraits';
import {
  EndStats,
  GameEngine,
  HudRosterEntry,
  HudSnapshot,
  ItemSystem,
  KillFeedEntry,
} from './game/engine';
import type {
  ClientToServerMsg,
  NetGameEvent,
  NetMatchSnapshot,
  NetPlayerInput,
  QuickQueueState,
  RoomMode,
  RoomState,
  RoomTeam,
} from '../shared/multiplayer';
import {
  AetheriaNetClient,
  buildRoomInviteUrl,
  extractRoomCodeFromInput,
  getRoomCodeFromUrl,
  MAX_SPECTATORS,
  NetConnectionStatus,
  NetTransportInfo,
  syncRoomCodeToUrl,
} from './game/netClient';

type ScreenState = 'title' | 'lobby' | 'sel' | 'load' | 'play' | 'end';

const ALLY_BOT_NAMES = ['심술두꺼비', '돌거북', '어스름늑대', '칼날부리', '바위게'];
const ENEMY_BOT_NAMES = ['핏빛칼날', '강철심장', '밤그림자', '붉은파수', '협곡수호자'];

const LOAD_TIPS = [
  'Q · W · E · R 키를 길게 누르고 있으면 스킬 사거리와 범위가 지면에 표시됩니다.',
  '레벨 업 시 Ctrl + Q / W / E / R 또는 스킬 위 황금 화살표를 눌러 스킬을 강화하세요.',
  '미니언의 마지막 일격을 적중시키면 추가 골드와 함께 코인 획득 효과가 발동합니다.',
  '정글 포지션은 강타를 들고 협곡 상점에서 450G 정글 펫(늑대·여우·개구리)을 구매하면 대형 몬스터 사냥 시 강타가 1200까지 성장합니다.',
  '사일러스는 강탈(R)로 적 챔피언의 고유 궁극기를 훔쳐 자신만의 주문력 계수로 시전합니다.',
];

interface LoadingCardData {
  team: 0 | 1;
  slotIdx: number;
  roleIdx: number;
  isPlayer: boolean;
  summonerName: string;
  champIdx: number;
  skinIdx: number;
  spells: [number, number];
  primaryTreeIdx: number;
  keystoneIdx: number;
  secondaryTreeIdx: number;
  rateOffset: number;
}

interface LoadingMatchData {
  playerTeam: 0 | 1;
  playerLane?: number;
  chosenPlayerChamp: number;
  playerSkinIdx: number;
  allyPicks: number[];
  enemyPicks: number[];
  allySkins: number[];
  enemySkins: number[];
  blueCards: LoadingCardData[];
  redCards: LoadingCardData[];
  tip: string;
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
}

function defaultRunesForChamp(champId: string, roleIdx: number): { p: number; k: number; s: number } {
  if (champId === 'sylas' || champId === 'diana' || champId === 'akali' || champId === 'leblanc') return { p: 1, k: 0, s: 2 };
  if (champId === 'mordekaiser' || champId === 'garen' || champId === 'volibear' || champId === 'hecarim' || champId === 'darius' || champId === 'pantheon' || champId === 'sett' || champId === 'xinzhao' || champId === 'aatrox') return { p: 0, k: 1, s: 3 };
  if (champId === 'zac') return { p: 3, k: 1, s: 2 };
  if (champId === 'pyke') return { p: 1, k: 3, s: 3 };
  if (champId === 'missfortune' || champId === 'lucian') return { p: 0, k: 0, s: 1 };
  if (champId === 'masteryi' || champId === 'leesin' || champId === 'viego' || champId === 'kayn') return { p: 0, k: 0, s: 1 };
  if (champId === 'blitzcrank') return { p: 3, k: 1, s: 4 };
  if (roleIdx === 4) return { p: 3, k: 2, s: 4 };
  return { p: 0, k: 0, s: 1 };
}

interface DraftSlot {
  team: 0 | 1;
  slotIdx: number;
  roleIdx: number;
  isPlayer: boolean;
  summonerName: string;
  champIdx: number | null;
  skinIdx: number;
  locked: boolean;
  spells: [number, number];
}

// Authentic LoL Draft Pick Order:
// Phase 0: Blue 1 -> Phase 1: Red 1,2 -> Phase 2: Blue 2,3 -> Phase 3: Red 3,4 -> Phase 4: Blue 4,5 -> Phase 5: Red 5
const DRAFT_PHASES: [0 | 1, number][][] = [
  [[0, 0]],
  [
    [1, 0],
    [1, 1],
  ],
  [
    [0, 1],
    [0, 2],
  ],
  [
    [1, 2],
    [1, 3],
  ],
  [
    [0, 3],
    [0, 4],
  ],
  [[1, 4]],
];

function shuffleRoles(exclude?: number): number[] {
  const arr = [0, 1, 2, 3, 4].filter(r => r !== exclude);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function defaultSpellsForRole(roleIdx: number): [number, number] {
  return [0, roleIdx === 1 ? 8 : roleIdx === 3 || roleIdx === 4 ? 2 : 1];
}

function buildInitialDraft(
  playerTeam: 0 | 1,
  playerLane: number,
  playerSlotIdx: number,
  playerSpells: [number, number],
): [DraftSlot[], DraftSlot[]] {
  const allyOtherRoles = shuffleRoles(playerLane);
  const enemyRoles = shuffleRoles();
  const makeTeam = (team: 0 | 1): DraftSlot[] => {
    const isMyTeam = team === playerTeam;
    let roleCursor = 0;
    return [0, 1, 2, 3, 4].map(slotIdx => {
      const isPlayer = isMyTeam && slotIdx === playerSlotIdx;
      const roleIdx = isPlayer
        ? playerLane
        : isMyTeam
          ? allyOtherRoles[roleCursor++]
          : enemyRoles[slotIdx];
      return {
        team,
        slotIdx,
        roleIdx,
        isPlayer,
        summonerName: isPlayer
          ? '나 (소환사)'
          : isMyTeam
            ? ALLY_BOT_NAMES[roleIdx]
            : ENEMY_BOT_NAMES[slotIdx],
        champIdx: null,
        skinIdx: 0,
        locked: false,
        spells: isPlayer ? [...playerSpells] : defaultSpellsForRole(roleIdx),
      };
    });
  };
  return [makeTeam(0), makeTeam(1)];
}

function pickAiChampForRole(roleIdx: number, usedOnTeam: Set<number>): number {
  const r = ROLE_DEFS[roleIdx] ?? ROLE_DEFS[2];
  const preferred = r.preferred
    .map(id => CHAMPS.findIndex(c => c.id === id))
    .filter(idx => idx >= 0 && !usedOnTeam.has(idx));
  if (preferred.length > 0) {
    return preferred[(Math.random() * Math.min(2, preferred.length)) | 0];
  }
  const open = CHAMPS.findIndex((_, idx) => !usedOnTeam.has(idx));
  return open >= 0 ? open : roleIdx % CHAMPS.length;
}

function multikillText(n: number): string {
  if (n >= 5) return '펜타 킬!';
  if (n === 4) return '쿼드라 킬!';
  if (n === 3) return '트리플 킬!';
  if (n === 2) return '더블 킬!';
  return '';
}

function RoleEmblem({ roleIdx, className = 'h-5 w-5' }: { roleIdx: number; className?: string }) {
  // -1: All, 0: Top, 1: Jungle, 2: Mid, 3: ADC/Bot, 4: Support
  if (roleIdx === 0) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 4H17L14 7H7V14L4 17V4Z" fill="#c8aa6e" />
        <path d="M10 10H15V15H10V10Z" fill="#38bdf8" opacity="0.85" />
        <path d="M19 8V19H8L10 17H17V10L19 8Z" fill="#475569" />
      </svg>
    );
  }
  if (roleIdx === 1) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M12 3C13.5 7 15.5 10.5 18 14C15.5 15.5 14 18 12 21C10 18 8.5 15.5 6 14C8.5 10.5 10.5 7 12 3Z" fill="#34d399" />
        <path d="M4 9C6.5 10 8 12.5 8.5 15.5C6.5 15 5 13 4 9Z" fill="#c8aa6e" />
        <path d="M20 9C17.5 10 16 12.5 15.5 15.5C17.5 15 19 13 20 9Z" fill="#c8aa6e" />
      </svg>
    );
  }
  if (roleIdx === 2) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M4 17L17 4H20V7L7 20H4V17Z" fill="#38bdf8" />
        <path d="M4 4H12L9 7H7V9L4 12V4Z" fill="#475569" />
        <path d="M20 20H12L15 17H17V15L20 12V20Z" fill="#475569" />
      </svg>
    );
  }
  if (roleIdx === 3) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M20 20H7L10 17H17V10L20 7V20Z" fill="#f59e0b" />
        <path d="M9 9H14V14H9V9Z" fill="#38bdf8" opacity="0.85" />
        <path d="M5 16V5H16L14 7H7V14L5 16Z" fill="#475569" />
      </svg>
    );
  }
  if (roleIdx === 4) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none">
        <path d="M12 4L15 8L12 19L9 8L12 4Z" fill="#38bdf8" />
        <path d="M3 8H9L7 12L4 10L3 8Z" fill="#c8aa6e" />
        <path d="M21 8H15L17 12L20 10L21 8Z" fill="#c8aa6e" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="4" y="4" width="6" height="6" fill="currentColor" />
      <rect x="14" y="4" width="6" height="6" fill="currentColor" />
      <rect x="4" y="14" width="6" height="6" fill="currentColor" />
      <rect x="14" y="14" width="6" height="6" fill="currentColor" />
    </svg>
  );
}

const ITEM_CATS: [string, string][] = [
  ['all', '전체'],
  ['ad', '공격'],
  ['ar', '방어'],
  ['hp', '체력'],
  ['mp', '마나'],
  ['as', '공속'],
  ['ms', '이속'],
  ['cr', '치명타'],
  ['ls', '흡혈'],
  ['cdr', '쿨감'],
  ['ap', '주문력'],
  ['mr', '마저'],
  ['petId', '정글 펫'],
];

const ITEM_TIERS: [string, number][] = [
  ['시작', 0],
  ['장화', 4],
  ['기본', 1],
  ['서사급', 2],
  ['전설급', 3],
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsRef = useRef<HTMLDivElement | null>(null);
  const mmRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<AudioSystem>(new AudioSystem());

  const [screen, setScreen] = useState<ScreenState>('title');
  const [paused, setPaused] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [tabOpen, setTabOpen] = useState(false);

  // Settings
  const [vol, setVol] = useState(0.6);
  const [shq, setShq] = useState(2);
  const [zoom0, setZoom0] = useState(1);

  // Lobby & Matchmaking state (Jungle prioritized by default)
  const [lane, setLane] = useState(1);
  const [queuing, setQueuing] = useState(false);
  const [queueElapsed, setQueueElapsed] = useState(0);
  const [matchFound, setMatchFound] = useState(false);
  const [acceptTimer, setAcceptTimer] = useState(12);
  const [queueExpiredMsg, setQueueExpiredMsg] = useState('');

  // 5v5 Snake Draft Champ Select state
  const [playerTeam, setPlayerTeam] = useState<0 | 1>(0);
  const [selChamp, setSelChamp] = useState<number>(0); // Default Yasuo (0)
  const [selSkin, setSelSkin] = useState<number>(0);
  const [draftSlots, setDraftSlots] = useState<[DraftSlot[], DraftSlot[]]>(() =>
    buildInitialDraft(0, 1, 0, [0, 8]),
  );
  const [draftPhase, setDraftPhase] = useState(0);
  const [finalPrep, setFinalPrep] = useState(false);
  const [playerLocked, setPlayerLocked] = useState(false);
  const [lockBurstKey, setLockBurstKey] = useState(0);
  const [champRoleFilter, setChampRoleFilter] = useState<number>(-1);
  const [champSearch, setChampSearch] = useState('');
  const [selTimer, setSelTimer] = useState(25);
  const [spells, setSpells] = useState<[number, number]>([0, 1]);
  const [spellPickerSlot, setSpellPickerSlot] = useState<number | null>(null);
  const [runeOpen, setRuneOpen] = useState(false);
  const [rp, setRp] = useState<RuneProfile>({ p: 0, k: 0, r: [0, 0, 0], s: 1, sel: [[0, 0], [1, 0]] });
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState<{ sender?: string; text: string; system?: boolean }[]>([]);

  // Shop state
  const [shopTab, setShopTab] = useState(1);
  const [shopCat, setShopCat] = useState('all');
  const [shopQuery, setShopQuery] = useState('');
  const [shopSel, setShopSel] = useState(ITEM_BY_ID.infinity_edge ?? 0); // 무한의 대검 default highlight
  const [invSel, setInvSel] = useState<number | null>(null);
  const [shopMsg, setShopMsg] = useState('');

  // Live HUD snapshot & End stats
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [endStats, setEndStats] = useState<EndStats | null>(null);
  const [hoveredSkill, setHoveredSkill] = useState<number | null>(null);
  const [hoveredPassive, setHoveredPassive] = useState(false);

  // 4-second 5v5 Pre-Game Loading Screen state
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMatchData, setLoadMatchData] = useState<LoadingMatchData | null>(null);

  // Smart Ping Wheel (Ctrl + Left-Click)
  const [pingWheel, setPingWheel] = useState<{ x: number; y: number } | null>(null);
  const [pingSelected, setPingSelected] = useState<PingKind>('ping');
  const pingSelectedRef = useRef<PingKind>('ping');
  pingSelectedRef.current = pingSelected;

  // Online Multiplayer (Rooms, Invite Links, WebSocket Sync)
  const clientIdRef = useRef<string>('');
  if (!clientIdRef.current) {
    let saved = '';
    try {
      saved = sessionStorage.getItem('aetheria_client_id') || '';
    } catch {
      saved = '';
    }
    if (!saved) {
      saved = `c_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
      try {
        sessionStorage.setItem('aetheria_client_id', saved);
      } catch {
        // ignore storage errors
      }
    }
    clientIdRef.current = saved;
  }
  const netClientRef = useRef<AetheriaNetClient | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [netStatus, setNetStatus] = useState<NetConnectionStatus>('connecting');
  const [appBaseUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : '',
  );
  const [nickName, setNickName] = useState(() => {
    try {
      const saved = localStorage.getItem('aetheria_nick');
      if (saved) return saved;
    } catch {
      // ignore
    }
    return `소환사_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  });
  const [lobbyTab, setLobbyTab] = useState<'solo' | 'online'>('solo');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [customRoomCodeInput, setCustomRoomCodeInput] = useState('');
  const [createMode, setCreateMode] = useState<RoomMode>('custom');
  const [createTeam, setCreateTeam] = useState<RoomTeam>(0);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [roomError, setRoomError] = useState('');
  const [peerCount, setPeerCount] = useState(0);
  const [transportInfo, setTransportInfo] = useState<NetTransportInfo>({
    nostrRelays: 0,
    mqttBrokers: 0,
    webrtcPeers: 0,
    relayPeers: 0,
    mode: 'connecting',
    joiningRoomId: null,
  });
  const [quickQueue, setQuickQueue] = useState<QuickQueueState>({
    queued: false,
    mode: 'coop',
    players: [],
    elapsedSec: 0,
    statusText: '',
  });
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [htmlSaveStatus, setHtmlSaveStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  // Keep refs for callbacks inside engine & P2P net client
  const shopOpenRef = useRef(shopOpen);
  shopOpenRef.current = shopOpen;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const roomStateRef = useRef<RoomState | null>(roomState);
  roomStateRef.current = roomState;
  const screenRef = useRef<ScreenState>(screen);
  screenRef.current = screen;
  const nickNameRef = useRef(nickName);
  nickNameRef.current = nickName;

  const sendWs = (msg: ClientToServerMsg) => {
    netClientRef.current?.send(msg);
  };

  const isHost = Boolean(roomState && roomState.hostId === clientIdRef.current);
  const myRoomPlayer = useMemo(
    () => roomState?.players.find(p => p.clientId === clientIdRef.current) ?? null,
    [roomState],
  );
  const isSpectatorRole = myRoomPlayer?.team === 2;
  const inviteUrl = useMemo(() => {
    if (!roomState) return '';
    return buildRoomInviteUrl(appBaseUrl, roomState.roomId);
  }, [roomState, appBaseUrl]);

  const extractRoomCode = extractRoomCodeFromInput;

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = inviteUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    }
  };

  const handleSaveHtmlFile = async () => {
    if (htmlSaveStatus === 'saving') return;
    setHtmlSaveStatus('saving');
    try {
      let blob: Blob;
      if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
        const snapshot = `<!doctype html>\n${document.documentElement.outerHTML}`;
        blob = new Blob([snapshot], { type: 'text/html;charset=utf-8' });
      } else {
        let text = '';
        const res = await fetch('/api/download-html', { cache: 'no-store' });
        if (res.ok && res.headers.get('x-aetheria-standalone') === '1') {
          text = await res.text();
        } else {
          const staticRes = await fetch('/AETHERIA_RIFT.html', { cache: 'no-store' });
          if (!staticRes.ok) {
            throw new Error(`HTTP ${staticRes.status}`);
          }
          text = await staticRes.text();
        }
        blob = new Blob([text], { type: 'text/html;charset=utf-8' });
      }

      const picker = (
        window as unknown as {
          showSaveFilePicker?: (opts: {
            suggestedName: string;
            types: { description: string; accept: Record<string, string[]> }[];
          }) => Promise<{
            createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }>;
          }>;
        }
      ).showSaveFilePicker;

      let savedViaPicker = false;
      if (typeof picker === 'function') {
        try {
          const handle = await picker({
            suggestedName: 'AETHERIA_RIFT.html',
            types: [{ description: 'HTML File', accept: { 'text/html': ['.html'] } }],
          });
          const writable = await handle.createWritable();
          await writable.write(blob);
          await writable.close();
          savedViaPicker = true;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            setHtmlSaveStatus('idle');
            return;
          }
          // Fall back to Blob download (e.g., SecurityError inside cross-origin iframe)
        }
      }

      if (!savedViaPicker) {
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = 'AETHERIA_RIFT.html';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      }

      setHtmlSaveStatus('done');
      window.setTimeout(() => setHtmlSaveStatus('idle'), 3000);
    } catch {
      setHtmlSaveStatus('error');
      window.setTimeout(() => setHtmlSaveStatus('idle'), 3500);
    }
  };

  const updateRuneProfile = (updater: (prev: RuneProfile) => RuneProfile) => {
    setRp(prev => {
      const next = updater(prev);
      if (roomStateRef.current) {
        sendWs({
          type: 'draft:runes',
          runes: {
            p: next.p,
            k: next.k,
            r: [...next.r],
            s: next.s,
            sel: next.sel.map(x => [...x] as [number, number]),
          },
        });
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem('aetheria_nick', nickName);
    } catch {
      // ignore
    }
  }, [nickName]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const barsEl = barsRef.current;
    const mmCanvas = mmRef.current;
    if (!canvas || !barsEl || !mmCanvas) return;

    const eng = new GameEngine({
      canvas,
      barsEl,
      mmCanvas,
      audio: audioRef.current,
      onHudUpdate: snap => setHud(snap),
      onEnd: stats => {
        setShopOpen(false);
        setPaused(false);
        setTabOpen(false);
        setPingWheel(null);
        setEndStats(stats);
        setScreen('end');
        const curRoom = roomStateRef.current;
        if (curRoom && curRoom.hostId === clientIdRef.current) {
          const winTeam = stats.win ? stats.playerTeam : 1 - stats.playerTeam;
          sendWs({ type: 'game:ended', winTeam });
        }
      },
      onToggleShop: () => {
        if (engineRef.current?.isSpectator) {
          setShopOpen(false);
          return;
        }
        setShopOpen(prev => !prev);
      },
      onPauseToggle: () => {
        if (shopOpenRef.current) {
          setShopOpen(false);
        } else {
          const next = !pausedRef.current;
          if (engineRef.current) engineRef.current.paused = next;
          setPaused(next);
          if (next) setPingWheel(null);
        }
      },
      onPingWheel: (open, x, y) => {
        if (open) {
          setPingWheel({ x, y });
          setPingSelected('ping');
          pingSelectedRef.current = 'ping';
        } else {
          setPingWheel(null);
        }
      },
      onNetInput: (input: NetPlayerInput) => {
        sendWs({ type: 'game:input', input });
      },
      onNetSnapshot: (snap: NetMatchSnapshot) => {
        sendWs({ type: 'game:snapshot', snap });
      },
      onNetEvent: (event: NetGameEvent) => {
        sendWs({ type: 'game:event', event });
      },
      onShopFeedback: (ok, msg) => {
        if (ok) {
          setShopMsg('');
          setInvSel(null);
        } else if (msg) {
          setShopMsg(msg);
        }
      },
    });
    engineRef.current = eng;

    const onGlobalPointer = (e: PointerEvent) => {
      audioRef.current.init();
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'BUTTON') {
        audioRef.current.sfx('click');
      }
    };
    document.addEventListener('pointerdown', onGlobalPointer);

    return () => {
      document.removeEventListener('pointerdown', onGlobalPointer);
      eng.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global capture-phase Ctrl+W/Q/E/R guard (never closes browser tab during match/draft)
  useEffect(() => {
    if (screen !== 'play' && screen !== 'load' && screen !== 'sel') return;
    const onKeyDownCapture = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['KeyW', 'KeyQ', 'KeyE', 'KeyR'].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (screen === 'play') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('keydown', onKeyDownCapture, { capture: true });
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('keydown', onKeyDownCapture, { capture: true });
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [screen]);

  // Tab key scoreboard listener during match
  useEffect(() => {
    if (screen !== 'play') {
      setTabOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setTabOpen(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setTabOpen(false);
      }
    };
    const onBlur = () => setTabOpen(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [screen]);

  // Smart Ping Radial Wheel tracking & release commit
  useEffect(() => {
    if (!pingWheel || screen !== 'play') return;
    const computeSector = (clientX: number, clientY: number): PingKind => {
      const dx = clientX - pingWheel.x;
      const dy = clientY - pingWheel.y;
      if (Math.hypot(dx, dy) < 28) return 'ping';
      let a = Math.atan2(dy, dx) + Math.PI / 2;
      if (a < 0) a += Math.PI * 2;
      const sectorAngle = (Math.PI * 2) / PING_WHEEL_SECTORS.length;
      const idx = Math.floor(((a + sectorAngle / 2) % (Math.PI * 2)) / sectorAngle);
      return PING_WHEEL_SECTORS[idx] ?? 'ping';
    };
    const onMove = (e: MouseEvent) => {
      const kind = computeSector(e.clientX, e.clientY);
      pingSelectedRef.current = kind;
      setPingSelected(kind);
    };
    const onUp = (e: MouseEvent) => {
      if (e.button === 2) {
        engineRef.current?.commitSmartPing(null);
        setPingWheel(null);
        return;
      }
      const kind = computeSector(e.clientX, e.clientY);
      engineRef.current?.commitSmartPing(kind);
      setPingWheel(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        engineRef.current?.commitSmartPing(null);
        setPingWheel(null);
      }
    };
    const onBlur = () => {
      engineRef.current?.commitSmartPing(null);
      setPingWheel(null);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', onBlur);
    };
  }, [pingWheel, screen]);

  // Matchmaking queue search -> pop "게임을 찾았습니다!" modal
  useEffect(() => {
    if (screen !== 'lobby' || !queuing || matchFound) return;
    setQueueElapsed(0);
    const secId = window.setInterval(() => setQueueElapsed(e => e + 1), 1000);
    const popId = window.setTimeout(() => {
      audioRef.current.sfx('gold');
      setAcceptTimer(12);
      setMatchFound(true);
    }, 1250);
    return () => {
      clearInterval(secId);
      clearTimeout(popId);
    };
  }, [screen, queuing, matchFound]);

  // Match Found countdown ring (12s)
  useEffect(() => {
    if (screen !== 'lobby' || !matchFound) return;
    const stepMs = 50;
    const id = window.setInterval(() => {
      setAcceptTimer(prev => {
        const next = prev - stepMs / 1000;
        if (next <= 0) {
          clearInterval(id);
          setMatchFound(false);
          setQueuing(false);
          setQueueExpiredMsg('수락 시간이 만료되어 대기열이 취소되었습니다.');
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(id);
  }, [screen, matchFound]);

  const startMatchFromResolved = (resolved: LoadingMatchData) => {
    const eng = engineRef.current;
    if (!eng) return;
    setShopOpen(false);
    setPaused(false);
    setTabOpen(false);
    setEndStats(null);
    setHoveredSkill(null);
    setHoveredPassive(false);
    setScreen('play');
    eng.startMatch({
      champIdx: resolved.chosenPlayerChamp,
      skinIdx: resolved.playerSkinIdx,
      lane: resolved.playerLane ?? lane,
      diff: 'normal',
      spells,
      runeProfile: rp,
      shq,
      zoom0,
      playerTeam: resolved.playerTeam,
      allyPicks: resolved.allyPicks,
      enemyPicks: resolved.enemyPicks,
      allySkins: resolved.allySkins,
      enemySkins: resolved.enemySkins,
      netRole: resolved.netRole ?? 'solo',
      spectator: resolved.spectator ?? false,
      dragonEl: resolved.dragonEl,
      humanSlots: resolved.humanSlots,
      slotNames: resolved.slotNames,
      team0Picks: resolved.team0Picks,
      team1Picks: resolved.team1Picks,
      team0Skins: resolved.team0Skins,
      team1Skins: resolved.team1Skins,
      team0Spells: resolved.team0Spells,
      team1Spells: resolved.team1Spells,
      team0Runes: resolved.team0Runes,
      team1Runes: resolved.team1Runes,
    });
  };

  const startMatchFromResolvedRef = useRef(startMatchFromResolved);
  startMatchFromResolvedRef.current = startMatchFromResolved;

  const buildLoadingMatchFromRoom = (room: RoomState): LoadingMatchData | null => {
    const draftSlots = room.draftSlots;
    if (!draftSlots) return null;
    const myId = clientIdRef.current;
    const me = room.players.find(p => p.clientId === myId) ?? room.players[0];
    const isSpec = me?.team === 2;
    const pTeam: 0 | 1 = me?.team === 1 ? 1 : 0;
    const myRole = me && me.roleIdx >= 0 ? me.roleIdx : 1;

    type SlotArr = NonNullable<RoomState['draftSlots']>[0];
    const slotsByRole = (teamSlots: SlotArr) =>
      [0, 1, 2, 3, 4].map(rIdx => teamSlots.find(s => s.roleIdx === rIdx) ?? teamSlots[rIdx]);

    const t0ByRole = slotsByRole(draftSlots[0]);
    const t1ByRole = slotsByRole(draftSlots[1]);

    const team0Picks = t0ByRole.map(s => s?.champIdx ?? 0);
    const team1Picks = t1ByRole.map(s => s?.champIdx ?? 0);
    const team0Skins = t0ByRole.map(s => s?.skinIdx ?? 0);
    const team1Skins = t1ByRole.map(s => s?.skinIdx ?? 0);
    const team0Spells = t0ByRole.map(s => (s?.spells ? [...s.spells] : defaultSpellsForRole(s?.roleIdx ?? 2)) as [number, number]);
    const team1Spells = t1ByRole.map(s => (s?.spells ? [...s.spells] : defaultSpellsForRole(s?.roleIdx ?? 2)) as [number, number]);
    const team0Runes = t0ByRole.map(s => (s?.runes ? ({ ...s.runes, r: [...s.runes.r], sel: s.runes.sel.map(x => [...x] as [number, number]) }) : { p: 0, k: 0, r: [0, 0, 0], s: 1, sel: [[0, 0], [1, 0]] as [number, number][] }));
    const team1Runes = t1ByRole.map(s => (s?.runes ? ({ ...s.runes, r: [...s.runes.r], sel: s.runes.sel.map(x => [...x] as [number, number]) }) : { p: 0, k: 0, r: [0, 0, 0], s: 1, sel: [[0, 0], [1, 0]] as [number, number][] }));

    const humanSlots: string[] = [];
    const slotNames: Record<string, string> = {};
    for (const s of [...draftSlots[0], ...draftSlots[1]]) {
      const key = `${s.team}_${s.roleIdx}`;
      slotNames[key] = s.summonerName;
      if (s.clientId) humanSlots.push(key);
    }

    const myRoleSlot = (pTeam === 0 ? t0ByRole : t1ByRole)[myRole];
    const toCard = (s: SlotArr[number], idx: number): LoadingCardData => ({
      team: s.team,
      slotIdx: s.slotIdx,
      roleIdx: s.roleIdx,
      isPlayer: !isSpec && s.clientId === myId,
      summonerName: s.summonerName,
      champIdx: s.champIdx ?? 0,
      skinIdx: s.skinIdx ?? 0,
      spells: [...s.spells] as [number, number],
      primaryTreeIdx: s.runes?.p ?? 0,
      keystoneIdx: s.runes?.k ?? 0,
      secondaryTreeIdx: s.runes?.s ?? 1,
      rateOffset: 0.92 + ((idx * 7) % 5) * 0.045,
    });

    return {
      playerTeam: pTeam,
      playerLane: myRole,
      chosenPlayerChamp: myRoleSlot?.champIdx ?? 0,
      playerSkinIdx: myRoleSlot?.skinIdx ?? 0,
      allyPicks: pTeam === 0 ? team0Picks : team1Picks,
      enemyPicks: pTeam === 1 ? team0Picks : team1Picks,
      allySkins: pTeam === 0 ? team0Skins : team1Skins,
      enemySkins: pTeam === 1 ? team0Skins : team1Skins,
      blueCards: t0ByRole.map((s, idx) => toCard(s, idx)),
      redCards: t1ByRole.map((s, idx) => toCard(s, idx)),
      tip: LOAD_TIPS[room.matchSeq % LOAD_TIPS.length],
      netRole: room.hostId === myId ? 'host' : 'guest',
      spectator: isSpec,
      dragonEl: (room.dragonEl as DragonElement) || 'infernal',
      humanSlots,
      slotNames,
      team0Picks,
      team1Picks,
      team0Skins,
      team1Skins,
      team0Spells,
      team1Spells,
      team0Runes,
      team1Runes,
    };
  };

  // Trystero serverless P2P client + URL ?room= invite auto-join + Multi-Queue
  useEffect(() => {
    const inviteCode = getRoomCodeFromUrl();
    if (inviteCode) {
      setJoinCodeInput(inviteCode);
      setLobbyTab('online');
      setScreen('lobby');
    }

    const client = new AetheriaNetClient(clientIdRef.current, {
      getName: () => nickNameRef.current.trim() || '소환사',
      onStatusChange: status => {
        setNetStatus(status);
        setWsConnected(status === 'connected');
      },
      onPeerCountChange: count => {
        setPeerCount(count);
      },
      onTransportInfo: info => {
        setTransportInfo(info);
      },
      onQuickQueueChange: q => {
        setQuickQueue(q);
      },
      onRoomError: message => {
        setRoomError(message);
        window.setTimeout(() => setRoomError(''), 9000);
      },
      onRoomLeft: () => {
        setRoomState(null);
        setPeerCount(0);
        syncRoomCodeToUrl(null);
        if (screenRef.current === 'sel' || screenRef.current === 'load') {
          setScreen('lobby');
          setLobbyTab('online');
        }
      },
      onRoomState: r => {
        setRoomState(r);
        setRoomError('');
        syncRoomCodeToUrl(r.roomId);
        setChatLog(r.chat);

        const myId = clientIdRef.current;
        const me = r.players.find(p => p.clientId === myId);
        const isSpec = me?.team === 2;
        if (me) {
          setPlayerTeam(me.team === 1 ? 1 : 0);
          if (me.roleIdx >= 0) setLane(me.roleIdx);
        }

        if (r.phase === 'lobby') {
          setQueuing(false);
          setMatchFound(false);
          if (screenRef.current !== 'lobby') {
            engineRef.current?.stopLoop();
            setPaused(false);
            setShopOpen(false);
            setTabOpen(false);
            setScreen('lobby');
          }
          setLobbyTab('online');
          return;
        }

        if (r.phase === 'sel' && r.draftSlots) {
          const converted: [DraftSlot[], DraftSlot[]] = [
            r.draftSlots[0].map(s => ({
              team: 0,
              slotIdx: s.slotIdx,
              roleIdx: s.roleIdx,
              isPlayer: !isSpec && s.clientId === myId,
              summonerName: s.summonerName,
              champIdx: s.champIdx,
              skinIdx: s.skinIdx,
              locked: s.locked,
              spells: [...s.spells] as [number, number],
            })),
            r.draftSlots[1].map(s => ({
              team: 1,
              slotIdx: s.slotIdx,
              roleIdx: s.roleIdx,
              isPlayer: !isSpec && s.clientId === myId,
              summonerName: s.summonerName,
              champIdx: s.champIdx,
              skinIdx: s.skinIdx,
              locked: s.locked,
              spells: [...s.spells] as [number, number],
            })),
          ];
          setDraftSlots(converted);
          setDraftPhase(r.draftPhase);
          setFinalPrep(r.finalPrep);
          setSelTimer(r.timer);
          if (isSpec) {
            setPlayerLocked(false);
          } else {
            const myTeam = me?.team === 1 ? 1 : 0;
            const mySlot = converted[myTeam].find(s => s.isPlayer);
            if (mySlot) {
              setPlayerLocked(mySlot.locked);
              if (mySlot.champIdx !== null) setSelChamp(mySlot.champIdx);
              setSelSkin(mySlot.skinIdx);
              setSpells([...mySlot.spells] as [number, number]);
            }
          }
          if (screenRef.current !== 'sel') {
            setSpellPickerSlot(null);
            setRuneOpen(false);
            setChampRoleFilter(-1);
            setChampSearch('');
            setScreen('sel');
          }
          return;
        }

        if (r.phase === 'load') {
          setLoadProgress(r.loadProgress);
          if (screenRef.current !== 'load') {
            const lmd = buildLoadingMatchFromRoom(r);
            if (lmd) {
              setSpellPickerSlot(null);
              setRuneOpen(false);
              setLoadMatchData(lmd);
              setScreen('load');
            }
          }
          return;
        }

        if (r.phase === 'play') {
          if (screenRef.current !== 'play' && screenRef.current !== 'end') {
            const lmd = buildLoadingMatchFromRoom(r);
            if (lmd) {
              setLoadMatchData(lmd);
              startMatchFromResolvedRef.current(lmd);
            }
          }
        }
      },
      onGameInput: (slotKey, input) => {
        engineRef.current?.executeRemoteInput(slotKey, input);
      },
      onGameSnapshot: snap => {
        engineRef.current?.applyNetSnapshot(snap);
      },
      onGameEvent: ev => {
        engineRef.current?.applyNetEvent(ev);
      },
      onGameEnded: winTeam => {
        if (screenRef.current === 'play') {
          const eng = engineRef.current;
          if (eng) {
            if (eng.matchEnding) eng.finishMatchNow();
            else eng.end(winTeam);
          }
        }
      },
    });

    if (inviteCode) {
      client.setPendingJoinRoom(inviteCode);
    }
    netClientRef.current = client;
    client.connect();

    return () => {
      client.dispose();
      netClientRef.current = null;
    };
  }, []);

  const enterLoadingScreen = (slotsOverride?: [DraftSlot[], DraftSlot[]], pTeamOverride?: 0 | 1) => {
    const pTeam = pTeamOverride ?? playerTeam;
    const slots = slotsOverride ?? draftSlots;
    const mySlots = slots[pTeam];
    const foeSlots = slots[1 - pTeam];

    const playerSlot = mySlots.find(s => s.isPlayer);
    const chosenPlayerChamp =
      playerSlot?.champIdx !== null && playerSlot?.champIdx !== undefined
        ? playerSlot.champIdx
        : selChamp >= 0
          ? selChamp
          : 0;
    const playerSkinIdx = selSkin;

    const allyUsed = new Set<number>([chosenPlayerChamp]);
    const finalAlly = new Array<number>(5).fill(0);
    const finalAllySkins = new Array<number>(5).fill(0);
    finalAlly[lane] = chosenPlayerChamp;
    finalAllySkins[lane] = playerSkinIdx;
    const resolvedAllySlots = mySlots.map(s => {
      if (s.isPlayer) {
        return { ...s, champIdx: chosenPlayerChamp, skinIdx: playerSkinIdx, spells: [...spells] as [number, number] };
      }
      let c = s.champIdx;
      if (c === null || allyUsed.has(c)) {
        c = pickAiChampForRole(s.roleIdx, allyUsed);
      }
      finalAlly[s.roleIdx] = c;
      finalAllySkins[s.roleIdx] = s.skinIdx ?? 0;
      allyUsed.add(c);
      return { ...s, champIdx: c };
    });

    const foeUsed = new Set<number>();
    const finalEnemy = new Array<number>(5).fill(0);
    const finalEnemySkins = new Array<number>(5).fill(0);
    const resolvedEnemySlots = foeSlots.map(s => {
      let c = s.champIdx;
      if (c === null || foeUsed.has(c)) {
        c = pickAiChampForRole(s.roleIdx, foeUsed);
      }
      finalEnemy[s.roleIdx] = c;
      finalEnemySkins[s.roleIdx] = s.skinIdx ?? 0;
      foeUsed.add(c);
      return { ...s, champIdx: c };
    });

    const toCard = (s: DraftSlot, idx: number): LoadingCardData => {
      const cIdx = s.champIdx ?? 0;
      const cDef = CHAMPS[cIdx] ?? CHAMPS[0];
      const aiR = defaultRunesForChamp(cDef.id, s.roleIdx);
      return {
        team: s.team,
        slotIdx: s.slotIdx,
        roleIdx: s.roleIdx,
        isPlayer: s.isPlayer,
        summonerName: s.summonerName,
        champIdx: cIdx,
        skinIdx: s.isPlayer ? playerSkinIdx : s.skinIdx ?? 0,
        spells: s.isPlayer ? [...spells] : s.spells,
        primaryTreeIdx: s.isPlayer ? rp.p : aiR.p,
        keystoneIdx: s.isPlayer ? rp.k : aiR.k,
        secondaryTreeIdx: s.isPlayer ? rp.s : aiR.s,
        rateOffset: 0.92 + ((idx * 7) % 5) * 0.045,
      };
    };

    const blueSlots = pTeam === 0 ? resolvedAllySlots : resolvedEnemySlots;
    const redSlots = pTeam === 1 ? resolvedAllySlots : resolvedEnemySlots;
    const sortedBlue = [...blueSlots].sort((a, b) => a.roleIdx - b.roleIdx).map(toCard);
    const sortedRed = [...redSlots].sort((a, b) => a.roleIdx - b.roleIdx).map(toCard);

    setSpellPickerSlot(null);
    setRuneOpen(false);
    setLoadProgress(0);
    setLoadMatchData({
      playerTeam: pTeam,
      chosenPlayerChamp,
      playerSkinIdx,
      allyPicks: finalAlly,
      enemyPicks: finalEnemy,
      allySkins: finalAllySkins,
      enemySkins: finalEnemySkins,
      blueCards: sortedBlue,
      redCards: sortedRed,
      tip: LOAD_TIPS[(Math.random() * LOAD_TIPS.length) | 0],
    });
    setScreen('load');
  };

  const enterLoadingScreenRef = useRef(enterLoadingScreen);
  enterLoadingScreenRef.current = enterLoadingScreen;

  // 4.0-second 5v5 loading progress timer -> launches Summoner's Rift match (Solo only; online driven by server)
  useEffect(() => {
    if (screen !== 'load' || !loadMatchData || roomState) return;
    const startMs = performance.now();
    const totalMs = 4000;
    const id = window.setInterval(() => {
      const elapsed = performance.now() - startMs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setLoadProgress(pct);
      if (elapsed >= totalMs) {
        clearInterval(id);
        startMatchFromResolvedRef.current(loadMatchData);
      }
    }, 30);
    return () => clearInterval(id);
  }, [screen, loadMatchData, roomState]);

  const enterChampSelect = (chosenLane = lane) => {
    const assignedTeam: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    const playerPickSlot = chosenLane === 1 ? 0 : (Math.random() * 5) | 0;
    const initSpells = defaultSpellsForRole(chosenLane);
    const initSlots = buildInitialDraft(assignedTeam, chosenLane, playerPickSlot, initSpells);

    setPlayerTeam(assignedTeam);
    setDraftSlots(initSlots);
    setDraftPhase(0);
    setFinalPrep(false);
    setPlayerLocked(false);
    setSelSkin(0);
    setLockBurstKey(0);
    setChampRoleFilter(-1);
    setChampSearch('');
    setSpellPickerSlot(null);
    setRuneOpen(false);
    setMatchFound(false);
    setQueuing(false);
    setSpells(initSpells);

    const isBlue = assignedTeam === 0;
    const phaseHasPlayer = DRAFT_PHASES[0].some(([t, si]) => t === assignedTeam && si === playerPickSlot);
    setSelTimer(phaseHasPlayer ? 25 : 15);

    const botNames = ALLY_BOT_NAMES.filter((_, i) => i !== chosenLane).slice(0, 4);
    setChatLog([
      {
        system: true,
        text: `${isBlue ? '블루 진영 (선공)' : '레드 진영 (후공)'} · ${playerPickSlot + 1}번째 순번에 배정되었습니다.`,
      },
      ...botNames.map(n => ({ system: true, text: `${n} 님이 로비에 참가했습니다.` })),
      { system: true, text: `나 (${ROLE_DEFS[chosenLane].fullName}) 님이 로비에 참가했습니다.` },
    ]);
    setScreen('sel');
  };

  const playerSlotObj = useMemo(
    () => draftSlots[playerTeam].find(s => s.isPlayer) ?? draftSlots[playerTeam][0],
    [draftSlots, playerTeam],
  );

  const isPlayerTurn = useMemo(() => {
    if (screen !== 'sel' || finalPrep || playerLocked) return false;
    const targets = DRAFT_PHASES[draftPhase] || [];
    return targets.some(([t, si]) => t === playerTeam && si === playerSlotObj?.slotIdx);
  }, [screen, finalPrep, playerLocked, draftPhase, playerTeam, playerSlotObj]);

  const teamLockedChamps = useMemo(() => {
    const used = new Set<number>();
    draftSlots[playerTeam].forEach(s => {
      if (!s.isPlayer && s.locked && s.champIdx !== null) used.add(s.champIdx);
    });
    return used;
  }, [draftSlots, playerTeam]);

  const handleSelectChamp = (champIdx: number) => {
    if (playerLocked || teamLockedChamps.has(champIdx)) return;
    setSelChamp(champIdx);
    setSelSkin(0);
    if (roomState) {
      sendWs({ type: 'draft:hover', champIdx });
      return;
    }
    setDraftSlots(prev => {
      const next: [DraftSlot[], DraftSlot[]] = [prev[0].map(s => ({ ...s })), prev[1].map(s => ({ ...s }))];
      const ps = next[playerTeam].find(s => s.isPlayer);
      if (ps && !ps.locked) {
        ps.champIdx = champIdx;
        ps.skinIdx = 0;
      }
      return next;
    });
  };

  const handleSelectSkin = (nextSkinIdx: number) => {
    const c = selChamp >= 0 ? CHAMPS[selChamp] : CHAMPS[0];
    const skins = CHAMP_SKINS[c.id] ?? [];
    if (!skins.length) return;
    const wrapped = ((nextSkinIdx % skins.length) + skins.length) % skins.length;
    setSelSkin(wrapped);
    audioRef.current.sfx('click');
    if (roomState) {
      sendWs({ type: 'draft:skin', skinIdx: wrapped });
      return;
    }
    setDraftSlots(prev => {
      const next: [DraftSlot[], DraftSlot[]] = [prev[0].map(s => ({ ...s })), prev[1].map(s => ({ ...s }))];
      const ps = next[playerTeam].find(s => s.isPlayer);
      if (ps) ps.skinIdx = wrapped;
      return next;
    });
  };

  const confirmPlayerLockIn = (forcedChampIdx?: number) => {
    if (playerLocked) return;
    if (!isPlayerTurn && forcedChampIdx === undefined) return;
    const candidate = forcedChampIdx ?? (selChamp >= 0 ? selChamp : 0);
    const finalChamp = !teamLockedChamps.has(candidate)
      ? candidate
      : Math.max(0, CHAMPS.findIndex((_, idx) => !teamLockedChamps.has(idx)));

    setSelChamp(finalChamp);
    setSelSkin(0);
    setPlayerLocked(true);
    setLockBurstKey(k => k + 1);
    audioRef.current.sfx('lockIn');

    if (roomState) {
      sendWs({ type: 'draft:lock', champIdx: finalChamp });
      return;
    }

    setDraftSlots(prev => {
      const next: [DraftSlot[], DraftSlot[]] = [prev[0].map(s => ({ ...s })), prev[1].map(s => ({ ...s }))];
      const ps = next[playerTeam].find(s => s.isPlayer);
      if (ps) {
        ps.champIdx = finalChamp;
        ps.skinIdx = 0;
        ps.locked = true;
        ps.spells = [...spells];
      }
      return next;
    });
  };

  const confirmPlayerLockInRef = useRef(confirmPlayerLockIn);
  confirmPlayerLockInRef.current = confirmPlayerLockIn;

  // Sync player summoner spells into their draft slot (Solo only; online sends on change)
  useEffect(() => {
    if (screen !== 'sel' || roomState) return;
    setDraftSlots(prev => {
      const next: [DraftSlot[], DraftSlot[]] = [prev[0].map(s => ({ ...s })), prev[1].map(s => ({ ...s }))];
      const ps = next[playerTeam].find(s => s.isPlayer);
      if (ps) ps.spells = [...spells];
      return next;
    });
  }, [screen, playerTeam, spells, roomState]);

  // Snake Draft Phase Sequencer (Solo only; online draft driven by server)
  useEffect(() => {
    if (screen !== 'sel' || roomState) return;

    if (finalPrep) {
      const id = window.setInterval(() => {
        setSelTimer(prev => {
          if (prev <= 1) {
            clearInterval(id);
            enterLoadingScreenRef.current();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(id);
    }

    const phaseTargets = DRAFT_PHASES[draftPhase] || [];
    const allLocked = phaseTargets.every(([t, si]) => draftSlots[t][si]?.locked);
    if (allLocked) {
      if (draftPhase < DRAFT_PHASES.length - 1) {
        const nextPhase = draftPhase + 1;
        const nextHasPlayer = DRAFT_PHASES[nextPhase].some(
          ([t, si]) => t === playerTeam && draftSlots[t][si]?.isPlayer,
        );
        const tId = window.setTimeout(() => {
          setDraftPhase(nextPhase);
          setSelTimer(nextHasPlayer ? 25 : 15);
        }, 420);
        return () => clearTimeout(tId);
      } else {
        const tId = window.setTimeout(() => {
          setFinalPrep(true);
          setSelTimer(5);
        }, 480);
        return () => clearTimeout(tId);
      }
    }

    // Schedule AI picks in current phase
    const unlockedAi = phaseTargets.filter(([t, si]) => {
      const sl = draftSlots[t][si];
      return sl && !sl.isPlayer && !sl.locked;
    });

    const aiTimeouts: number[] = [];
    if (unlockedAi.length > 0) {
      unlockedAi.forEach(([t, si], orderIdx) => {
        const delay = 850 + orderIdx * 650;
        const tId = window.setTimeout(() => {
          audioRef.current.sfx('click');
          setDraftSlots(prev => {
            const next: [DraftSlot[], DraftSlot[]] = [
              prev[0].map(s => ({ ...s })),
              prev[1].map(s => ({ ...s })),
            ];
            const slot = next[t][si];
            if (!slot || slot.locked) return prev;
            const used = new Set<number>();
            next[t].forEach(s => {
              if (s.locked && s.champIdx !== null) used.add(s.champIdx);
            });
            const picked = pickAiChampForRole(slot.roleIdx, used);
            slot.champIdx = picked;
            slot.locked = true;
            return next;
          });
        }, delay);
        aiTimeouts.push(tId);
      });
    }

    // Turn countdown timer
    const timerId = window.setInterval(() => {
      setSelTimer(prev => {
        if (prev <= 1) {
          clearInterval(timerId);
          const needsPlayerLock = phaseTargets.some(
            ([t, si]) => t === playerTeam && draftSlots[t][si]?.isPlayer && !draftSlots[t][si]?.locked,
          );
          if (needsPlayerLock) {
            confirmPlayerLockInRef.current(selChamp < 0 ? 0 : selChamp);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      aiTimeouts.forEach(clearTimeout);
      clearInterval(timerId);
    };
  }, [screen, draftPhase, finalPrep, draftSlots, playerTeam, selChamp, roomState]);

  const handleBuyItem = (itemIdx: number, quiet = false) => {
    engineRef.current?.buyItem(itemIdx, quiet);
  };

  const handleSellItem = () => {
    if (invSel === null) return;
    engineRef.current?.sellItem(invSel);
  };

  const handleUndo = () => {
    engineRef.current?.undoItem();
  };

  const activeChamp = selChamp >= 0 ? CHAMPS[selChamp] : null;
  const filteredSelChamps = useMemo(() => {
    const q = champSearch.trim().toLowerCase();
    return CHAMPS.map((c, idx) => ({ c, idx })).filter(({ c }) => {
      if (champRoleFilter >= 0 && !ROLE_DEFS[champRoleFilter].preferred.includes(c.id)) return false;
      if (q && !c.n.toLowerCase().includes(q) && !c.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [champRoleFilter, champSearch]);

  const runeBonusSummary = useMemo(() => {
    const bn = runeBonus(rp);
    return ['ad', 'ar', 'hp', 'mp', 'as', 'ms']
      .filter(k => bn[k])
      .map(k => runeLabel(`|${k}|${bn[k]}`))
      .join(' · ');
  }, [rp]);

  const filteredShopItems = useMemo(() => {
    const q = shopQuery.trim();
    const gold = hud?.gold ?? 0;
    const inv = hud?.items ?? [];
    return ITEMS.map((_, i) => i).filter(i => {
      if (shopTab === 0 && ItemSystem.getUpgradeInfo(inv, i).effectiveCost > gold) return false;
      if (shopCat !== 'all' && !(ITEMS[i] as unknown as Record<string, unknown>)[shopCat]) return false;
      if (q && !ITEMS[i].n.includes(q)) return false;
      return true;
    });
  }, [shopTab, shopCat, shopQuery, hud?.gold, hud?.items]);

  const buildsIntoMap = useMemo(() => {
    const map: Record<string, number[]> = {};
    ITEMS.forEach((it, idx) => {
      it.recipe?.forEach(subId => {
        if (!map[subId]) map[subId] = [];
        if (!map[subId].includes(idx)) map[subId].push(idx);
      });
    });
    return map;
  }, []);

  const selectedShopItem = ITEMS[shopSel] || ITEMS[0];
  const selectedShopInfo = ItemSystem.getUpgradeInfo(hud?.items ?? [], shopSel);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060d1a] text-[#e8ecf8]">
      {/* Isolated WebGL Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 h-full w-full block" />
      {/* Floating Health Bars & Damage Numbers */}
      <div ref={barsRef} className="pointer-events-none fixed inset-0 overflow-hidden" />

      {/* Auto-reconnect banner when an online P2P room connection briefly drops */}
      {roomState && netStatus === 'reconnecting' && screen !== 'title' && (
        <div className="pointer-events-none fixed top-14 right-4 z-50 border border-[#f59e0b]/70 bg-[#1c1306e8] px-3 py-1.5 text-xs font-semibold text-[#fde68a] shadow-lg">
          P2P 네트워크 재연결 중…
        </div>
      )}

      {/* IN-GAME HUD */}
      <div className={`pointer-events-none fixed inset-0 ${screen === 'play' ? 'block' : 'hidden'}`}>
        {!hud?.matchEnding && (
          <>
        {/* Top Scoreboard + Elemental Dragon Tracker */}
        <div className="pointer-events-auto absolute top-2 left-1/2 -translate-x-1/2 flex items-center gap-3.5 bg-[#070f1ce6] border border-[#3c3223] px-4 py-1.5 text-[14px] tabular-nums">
          {hud?.isSpectator && (
            <span className="border border-[#a855f7]/60 bg-[#23103a] px-2 py-0.5 text-[10px] font-bold text-[#e9d5ff]">
              👁 관전
            </span>
          )}
          <span className="flex items-center gap-1">
            {!hud?.isSpectator && hud?.playerTeam === 0 && (
              <span className="text-[10px] font-bold text-[#c8aa6e]">아군</span>
            )}
            <b className="text-[#60a5fa]">{hud?.score[0] ?? 0}</b>
          </span>
          <span className="text-[#94a3b8]">:</span>
          <span className="flex items-center gap-1">
            <b className="text-[#f87171]">{hud?.score[1] ?? 0}</b>
            {!hud?.isSpectator && hud?.playerTeam === 1 && (
              <span className="text-[10px] font-bold text-[#c8aa6e]">아군</span>
            )}
          </span>
          <span className="text-[#64748b]">·</span>
          <span>
            {hud ? `${(hud.t / 60) | 0}:${String((hud.t | 0) % 60).padStart(2, '0')}` : '0:00'}
          </span>
          {!hud?.isSpectator && (
            <>
              <span className="text-[#64748b]">·</span>
              <span>
                {hud?.kills ?? 0} / {hud?.deaths ?? 0}
              </span>
              <span className="text-[#64748b]">·</span>
              <span>
                CS <b>{hud?.cs ?? 0}</b>
              </span>
            </>
          )}
          {hud?.dragonInfo && (
            <>
              <span className="text-[#64748b]">·</span>
              <div
                title={`${DRAGON_DEFS[hud.dragonInfo.currentElement].name} (${DRAGON_DEFS[hud.dragonInfo.currentElement].buffDesc})`}
                className="flex items-center gap-1.5 text-xs"
              >
                <span
                  className="inline-block h-2.5 w-2.5 rotate-45 border border-white/50"
                  style={{ backgroundColor: DRAGON_DEFS[hud.dragonInfo.currentElement].hex }}
                />
                <span
                  className="font-bold whitespace-nowrap"
                  style={{ color: DRAGON_DEFS[hud.dragonInfo.currentElement].hex }}
                >
                  {DRAGON_DEFS[hud.dragonInfo.currentElement].shortName}용
                </span>
                <span className="text-[#cbd5e1] whitespace-nowrap">
                  {hud.dragonInfo.alive
                    ? '출현'
                    : `${(hud.dragonInfo.respawnIn / 60) | 0}:${String(
                        Math.max(0, Math.ceil(hud.dragonInfo.respawnIn) % 60),
                      ).padStart(2, '0')}`}
                </span>
                {(hud.dragonInfo.stacks[0] > 0 || hud.dragonInfo.stacks[1] > 0) && (
                  <span className="ml-0.5 flex items-center gap-1 text-[11px]">
                    <span className="text-[#60a5fa] font-bold">{hud.dragonInfo.stacks[0]}</span>
                    <span className="text-[#475569]">/</span>
                    <span className="text-[#f87171] font-bold">{hud.dragonInfo.stacks[1]}</span>
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Upper-Center LoL "소환사의 협곡에 오신 것을 환영합니다" Banner (first 5.5s) */}
        {screen === 'play' && hud && hud.t < 5.5 && (
          <div className="anim-welcome-banner pointer-events-none fixed top-[14%] left-1/2 z-20 flex flex-col items-center px-10 py-3">
            <div
              className="pointer-events-none absolute inset-0 -z-10 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(3,10,20,0.86) 0%, rgba(3,10,20,0.48) 54%, transparent 78%)',
              }}
            />
            <div className="text-[22px] sm:text-[27px] font-bold tracking-wider text-[#f3eddc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] whitespace-nowrap">
              소환사의 협곡에 오신 것을 환영합니다
            </div>
            <div className="mt-1.5 h-[2px] w-72 bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent shadow-[0_0_14px_rgba(56,189,248,0.9)]" />
          </div>
        )}

        {/* Upper-Center LoL "미니언이 생성되었습니다" Banner (30s first wave) */}
        {screen === 'play' && hud?.minionBanner && (
          <div className="anim-minion-banner pointer-events-none fixed top-[14%] left-1/2 z-20 flex flex-col items-center px-10 py-3">
            <div
              className="pointer-events-none absolute inset-0 -z-10 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(3,10,20,0.88) 0%, rgba(16,44,68,0.46) 54%, transparent 78%)',
              }}
            />
            <div className="text-[22px] sm:text-[26px] font-bold tracking-wider text-[#f3eddc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] whitespace-nowrap">
              미니언이 생성되었습니다
            </div>
            <div className="mt-1.5 h-[2px] w-72 bg-gradient-to-r from-transparent via-[#c8aa6e] to-transparent shadow-[0_0_14px_rgba(200,170,110,0.9)]" />
          </div>
        )}

        {/* Upper-Center Elemental Dragon Spawn / Slay Announcement Banner */}
        {screen === 'play' && hud?.dragonInfo?.banner && (
          <div
            key={hud.dragonInfo.banner.id}
            className="anim-dragon-banner pointer-events-none fixed top-[15%] left-1/2 z-20 flex flex-col items-center px-10 py-3"
          >
            <div
              className="pointer-events-none absolute inset-0 -z-10 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(4,12,24,0.92) 0%, rgba(12,24,42,0.58) 56%, transparent 80%)',
              }}
            />
            <div className="flex items-center gap-2.5 whitespace-nowrap">
              <span
                className="inline-block h-3.5 w-3.5 rotate-45 border border-[#f0e6d2]"
                style={{
                  backgroundColor: hud.dragonInfo.banner.hex,
                  boxShadow: `0 0 12px ${hud.dragonInfo.banner.hex}`,
                }}
              />
              <span className="text-[21px] sm:text-[25px] font-bold tracking-wider text-[#f3eddc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                {hud.dragonInfo.banner.kind === 'spawn'
                  ? `${hud.dragonInfo.banner.name}이 협곡에 등장했습니다!`
                  : `${hud.dragonInfo.banner.killerTeam === 0 ? '블루' : '레드'} 팀이 ${hud.dragonInfo.banner.name}을 처치했습니다!`}
              </span>
            </div>
            <div className="mt-1 text-xs font-semibold tracking-wide text-[#e2e8f0] drop-shadow">
              {hud.dragonInfo.banner.kind === 'spawn'
                ? `처치 버프 · ${hud.dragonInfo.banner.buffDesc}`
                : `팀 버프 획득 · ${hud.dragonInfo.banner.buffDesc}`}
            </div>
            <div
              className="mt-1.5 h-[2px] w-80"
              style={{
                background: `linear-gradient(90deg, transparent, ${hud.dragonInfo.banner.hex}, transparent)`,
                boxShadow: `0 0 14px ${hud.dragonInfo.banner.hex}`,
              }}
            />
          </div>
        )}

        {/* Upper-Center LoL Turret / Inhibitor Destruction Banner */}
        {screen === 'play' && hud?.towerBanner && (
          <div
            key={`tower-${hud.towerBanner.id}`}
            className={`anim-kill-banner pointer-events-none fixed left-1/2 z-20 flex flex-col items-center ${
              hud.killBanner ? 'top-[22%]' : 'top-14'
            }`}
          >
            <div
              className={`relative flex items-center gap-3 px-5 py-2 border-y shadow-[0_8px_28px_rgba(0,0,0,0.85)] ${
                hud.towerBanner.destroyerTeam === 0
                  ? 'border-[#38bdf8]/75 bg-gradient-to-r from-transparent via-[#091e34f5] to-transparent'
                  : 'border-[#ef4444]/75 bg-gradient-to-r from-transparent via-[#2c0b12f5] to-transparent'
              }`}
            >
              {/* Left Destroyer Crest (Champion Portrait or Team Emblem) */}
              <div
                className={`relative h-10 w-10 shrink-0 rounded-full border-2 p-0.5 shadow-[0_0_12px_rgba(200,170,110,0.5)] ${
                  hud.towerBanner.destroyerTeam === 0
                    ? 'border-[#c8aa6e] bg-[#0a2239]'
                    : 'border-[#c8aa6e] bg-[#301018]'
                }`}
              >
                <div className="h-full w-full overflow-hidden rounded-full bg-[#08121f] flex items-center justify-center">
                  {hud.towerBanner.killerId ? (
                    <div
                      className="h-full w-full"
                      dangerouslySetInnerHTML={{
                        __html: champSvg(hud.towerBanner.killerId, '62 18 176 170', 'xMidYMid slice'),
                      }}
                    />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                      <path
                        d="M7 20h10M8 20l1-9h6l1 9M8 11V7h2v2h4V7h2v4M10 7l2-3 2 3"
                        stroke={hud.towerBanner.destroyerTeam === 0 ? '#38bdf8' : '#f87171'}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              </div>

              {/* Center Destruction Text */}
              <div className="px-2 text-center">
                <div className="text-[10px] font-extrabold tracking-widest text-[#facc15] uppercase drop-shadow">
                  {hud.towerBanner.kind === 'inhib' ? '억제기 파괴!' : '포탑 파괴!'}
                  {hud.towerBanner.killerName ? ` · ${hud.towerBanner.killerName}` : ''}
                </div>
                <div className="text-sm sm:text-base font-bold tracking-wide text-[#f0e6d2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] whitespace-nowrap">
                  <span className={hud.towerBanner.destroyerTeam === 0 ? 'text-[#60a5fa]' : 'text-[#f87171]'}>
                    {hud.towerBanner.destroyerTeam === 0 ? '블루' : '레드'} 팀
                  </span>
                  <span className="mx-1.5 text-[#e2e8f0]">이</span>
                  <span className={hud.towerBanner.destroyedTeam === 0 ? 'text-[#60a5fa]' : 'text-[#f87171]'}>
                    {hud.towerBanner.destroyedTeam === 0 ? '블루' : '레드'} 팀{' '}
                    {hud.towerBanner.kind === 'inhib' ? '억제기' : '포탑'}
                  </span>
                  <span className="ml-1 text-[#e2e8f0]">를 파괴했습니다!</span>
                </div>
              </div>

              {/* Right Destroyed Structure Crest */}
              <div
                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                  hud.towerBanner.destroyedTeam === 0
                    ? 'border-[#38bdf8]/80 bg-[#091c2e]'
                    : 'border-[#ef4444]/80 bg-[#2a0c12]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 opacity-90" fill="none">
                  {hud.towerBanner.kind === 'inhib' ? (
                    <polygon
                      points="12,3 19,12 12,21 5,12"
                      stroke={hud.towerBanner.destroyedTeam === 0 ? '#60a5fa' : '#f87171'}
                      strokeWidth="1.8"
                      fill={hud.towerBanner.destroyedTeam === 0 ? 'rgba(56,189,248,0.2)' : 'rgba(248,113,113,0.2)'}
                    />
                  ) : (
                    <path
                      d="M7 20h10M8.5 20l1-9h5l1 9M8.5 11V7h2v2h3V7h2v4"
                      stroke={hud.towerBanner.destroyedTeam === 0 ? '#60a5fa' : '#f87171'}
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  <path d="M5 19L19 5" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div
              className={`h-[2px] w-64 ${
                hud.towerBanner.destroyerTeam === 0
                  ? 'bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent'
                  : 'bg-gradient-to-r from-transparent via-[#ef4444] to-transparent'
              }`}
            />
          </div>
        )}

        {/* Upper-Center LoL Kill Announcement Banner */}
        {hud?.killBanner && (
          <div
            key={hud.killBanner.id}
            className="anim-kill-banner pointer-events-none absolute top-12 left-1/2 z-20 flex flex-col items-center"
          >
            {(hud.killBanner.multiKill >= 2 || hud.killBanner.isFirstBlood || hud.killBanner.bounty > 0) && (
              <div className="mb-0.5 flex items-center gap-2 text-[11px] font-extrabold tracking-widest drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                {hud.killBanner.isFirstBlood && <span className="text-[#fde047]">선취점! (+100G)</span>}
                {hud.killBanner.multiKill >= 2 && (
                  <span className="text-[#facc15]">{multikillText(hud.killBanner.multiKill)}</span>
                )}
                {hud.killBanner.bounty > 0 && (
                  <span className="text-[#fb923c]">제압 골드 +{hud.killBanner.bounty}G!</span>
                )}
              </div>
            )}
            <div
              className={`relative flex items-center gap-3 px-4 py-1.5 border-y ${
                hud.killBanner.killerTeam === 0
                  ? 'border-[#38bdf8]/60 bg-gradient-to-r from-transparent via-[#091e34f2] to-transparent'
                  : 'border-[#ef4444]/60 bg-gradient-to-r from-transparent via-[#2c0b12f2] to-transparent'
              }`}
            >
              {/* Left Killer Circular Crest */}
              <div
                className={`relative h-10 w-10 shrink-0 rounded-full border-2 p-0.5 shadow-[0_0_12px_rgba(200,170,110,0.5)] ${
                  hud.killBanner.killerTeam === 0
                    ? 'border-[#c8aa6e] bg-[#0a2239]'
                    : 'border-[#c8aa6e] bg-[#301018]'
                }`}
              >
                <div className="h-full w-full overflow-hidden rounded-full bg-[#08121f] flex items-center justify-center">
                  <div
                    className="h-full w-full"
                    dangerouslySetInnerHTML={{
                      __html: champSvg(
                        hud.killBanner.killerId,
                        '62 18 176 170',
                        'xMidYMid slice',
                        hud.killBanner.killerSkinIdx ?? 0,
                      ),
                    }}
                  />
                </div>
              </div>

              {/* Center Kill Text */}
              <div className="px-2 text-center">
                <div className="text-sm font-bold tracking-wide text-[#f0e6d2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] whitespace-nowrap">
                  <span
                    className={
                      hud.killBanner.killerTeam === 0 ? 'text-[#60a5fa]' : 'text-[#f87171]'
                    }
                  >
                    {hud.killBanner.killerName}
                  </span>
                  <span className="mx-1.5 text-[#e2e8f0]">님이</span>
                  <span
                    className={
                      hud.killBanner.victimTeam === 0 ? 'text-[#60a5fa]' : 'text-[#f87171]'
                    }
                  >
                    {hud.killBanner.victimName}
                  </span>
                  <span className="ml-1.5 text-[#e2e8f0]">님을 처치했습니다!</span>
                </div>
              </div>

              {/* Right Victim Circular Portrait */}
              <div
                className={`relative h-9 w-9 shrink-0 rounded-full border-2 ${
                  hud.killBanner.victimTeam === 0
                    ? 'border-[#38bdf8] bg-[#091c2e]'
                    : 'border-[#ef4444] bg-[#2a0c12]'
                }`}
              >
                <div
                  className="h-full w-full overflow-hidden rounded-full grayscale-[25%]"
                  dangerouslySetInnerHTML={{
                    __html: champSvg(
                      hud.killBanner.victimId,
                      '62 18 176 170',
                      'xMidYMid slice',
                      hud.killBanner.victimSkinIdx ?? 0,
                    ),
                  }}
                />
              </div>
            </div>
            {/* Tapered Team Accent Line */}
            <div
              className={`h-[2px] w-56 ${
                hud.killBanner.killerTeam === 0
                  ? 'bg-gradient-to-r from-transparent via-[#38bdf8] to-transparent'
                  : 'bg-gradient-to-r from-transparent via-[#ef4444] to-transparent'
              }`}
            />
          </div>
        )}

        {/* Right-Side Stacked LoL Kill Feed */}
        {hud && hud.killFeed.length > 0 && (
          <div className="pointer-events-none absolute top-14 right-3 z-20 flex flex-col items-end gap-1.5">
            {hud.killFeed.slice(-5).map((kf: KillFeedEntry) => {
              const isBlueKill = kf.killerTeam === 0;
              return (
                <div
                  key={kf.id}
                  className={`anim-kill-feed flex items-center gap-1.5 border px-2 py-1 shadow-lg ${
                    isBlueKill
                      ? 'border-[#3b82f6]/80 bg-[#0d2744e6]'
                      : 'border-[#ef4444]/80 bg-[#3b1118e6]'
                  }`}
                >
                  {kf.bounty > 0 && (
                    <span className="border border-[#f59e0b]/70 bg-[#2c1a06] px-1 py-0.5 text-[10px] font-bold text-[#fde047] tabular-nums">
                      +{kf.bounty}G
                    </span>
                  )}

                  {/* Optional Assist Mini Portraits */}
                  {kf.assists.length > 0 && (
                    <div className="flex items-center gap-1 pr-0.5">
                      {kf.assists.slice(0, 3).map((aId, aIdx) => (
                        <div
                          key={`${kf.id}-a-${aIdx}`}
                          className="h-6 w-6 overflow-hidden border border-[#475569] bg-[#08121f]"
                          dangerouslySetInnerHTML={{
                            __html: champSvg(aId, '62 18 176 170'),
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Killer Square Portrait */}
                  <div
                    className={`flex h-8 w-8 items-center justify-center overflow-hidden border-2 bg-[#07111e] ${
                      kf.isPlayerKill
                        ? 'border-[#facc15] shadow-[0_0_8px_rgba(250,204,21,0.5)]'
                        : isBlueKill
                          ? 'border-[#60a5fa]'
                          : 'border-[#f87171]'
                    }`}
                  >
                    <div
                      className="h-full w-full"
                      dangerouslySetInnerHTML={{
                        __html: champSvg(kf.killerId, '62 18 176 170', 'xMidYMid slice', kf.killerSkinIdx ?? 0),
                      }}
                    />
                  </div>

                  {/* Crossed Sword Emblem */}
                  <span
                    className={`px-0.5 text-sm font-bold ${
                      kf.isPlayerKill ? 'text-[#facc15]' : 'text-[#e2e8f0]'
                    }`}
                  >
                    ⚔
                  </span>

                  {/* Victim Square Portrait */}
                  <div
                    className={`h-8 w-8 overflow-hidden border-2 bg-[#07111e] ${
                      kf.victimTeam === 0 ? 'border-[#60a5fa]' : 'border-[#f87171]'
                    }`}
                  >
                    <div
                      className="h-full w-full"
                      dangerouslySetInnerHTML={{
                        __html: champSvg(kf.victimId, '62 18 176 170', 'xMidYMid slice', kf.victimSkinIdx ?? 0),
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recall / Respawn / Champion Buff Status */}
        {!hud?.isSpectator && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 transition-all ${
            hud?.killBanner ? 'top-28' : 'top-14'
          }`}
        >
          {hud && hud.recall > 0 && (
            <div className="bg-[#071422e6] border border-[#38bdf8] px-3 py-1 text-sm text-[#7dd3fc] tabular-nums">
              귀환 중… {hud.recall.toFixed(1)}초
            </div>
          )}
          {hud && !hud.alive && (
            <div className="bg-[#1a0a0ae6] border border-[#f87171] px-3 py-1 text-sm text-[#fca5a5] tabular-nums">
              부활까지 {Math.ceil(hud.deadT)}초
            </div>
          )}
          {hud && hud.blueBuffT > 0 && (
            <div className="bg-[#071830e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#93c5fd] tabular-nums">
              블루 버프 (통찰의 문장) · {hud.blueBuffT.toFixed(1)}초 (마나 재생 대폭 증가 · 스킬 가속 +15)
            </div>
          )}
          {hud && hud.qStacks === 2 && (hud.champId === 'yasuo' || hud.champId === 'yone') && (
            <div
              className={`bg-[#082032e6] border px-3 py-0.5 text-xs font-semibold ${
                hud.champId === 'yone'
                  ? 'border-[#f43f5e] text-[#fda4af]'
                  : 'border-[#38bdf8] text-[#bae6fd]'
              }`}
            >
              {hud.champId === 'yone' ? '필멸의 검 검풍 돌진 준비됨 (Q)' : '강철 폭풍 회오리 준비됨 (Q)'}
            </div>
          )}
          {hud && hud.champId === 'yone' && hud.eSpiritT > 0 && (
            <div className="bg-[#230912e6] border border-[#f43f5e] px-3 py-0.5 text-xs font-semibold text-[#fda4af] tabular-nums">
              영혼 해방 중 · {hud.eSpiritT.toFixed(1)}초 (E 재시전으로 복귀)
            </div>
          )}
          {hud && hud.champId === 'yasuo' && hud.rBuffT > 0 && (
            <div className="bg-[#231908e6] border border-[#f59e0b] px-3 py-0.5 text-xs font-semibold text-[#fde047] tabular-nums">
              최후의 숨결 방어구 관통 +50% ({hud.rBuffT.toFixed(1)}s)
            </div>
          )}
          {hud && hud.champId === 'diana' && hud.dianaPassive === 2 && (
            <div className="bg-[#1b1132e6] border border-[#c4b5fd] px-3 py-0.5 text-xs font-semibold text-[#e9d5ff]">
              서늘한 달빛 검 강화 공격 준비됨 (3타 광역 마법 피해)
            </div>
          )}
          {hud && hud.champId === 'diana' && hud.hasMoonlightTarget && (
            <div className="bg-[#180f2ce6] border border-[#a78bfa] px-3 py-0.5 text-xs font-semibold text-[#ddd6fe]">
              달빛 표식 적용됨 · 월광 쇄도 (E) 재사용 초기화 가능
            </div>
          )}
          {hud && hud.champId === 'pyke' && hud.pykeWT > 0 && (
            <div className="bg-[#082422e6] border border-[#2dd4bf] px-3 py-0.5 text-xs font-semibold text-[#99f6e4] tabular-nums">
              유령 잠수 은신 중 · {hud.pykeWT.toFixed(1)}초 (이동속도 +38% · 체력 재생)
            </div>
          )}
          {hud && hud.champId === 'pyke' && hud.pykeGreyHp > 8 && (
            <div className="bg-[#131d24e6] border border-[#64748b] px-3 py-0.5 text-xs font-semibold text-[#cbd5e1] tabular-nums">
              회색 체력 +{Math.round(hud.pykeGreyHp)} (전투 이탈 또는 W 시 회복)
            </div>
          )}
          {hud && hud.champId === 'pyke' && hud.pykeRResetT > 0 && (
            <div className="bg-[#290912e6] border border-[#f43f5e] px-3 py-0.5 text-xs font-semibold text-[#fda4af] tabular-nums">
              깊은 바다의 처형 초기화됨! · {hud.pykeRResetT.toFixed(1)}초 (R 연속 시전 가능)
            </div>
          )}
          {hud && hud.champId === 'pyke' && hud.hasExecuteTarget && (
            <div className="bg-[#270912e6] border border-[#fb7185] px-3 py-0.5 text-xs font-semibold text-[#fecdd3]">
              ☠ 적 챔피언 처형 기준치 이하 · 깊은 바다의 처형 (R) 가능
            </div>
          )}
          {hud && hud.champId === 'akali' && hud.akaliPassiveT > 0 && (
            <div className="bg-[#06271ee6] border border-[#34d399] px-3 py-0.5 text-xs font-semibold text-[#a7f3d0] tabular-nums">
              암살자의 표식 활성화 · {hud.akaliPassiveT.toFixed(1)}초 (강화 사거리 · 추가 마법 피해 + 기력 20 회복)
            </div>
          )}
          {hud && hud.champId === 'akali' && hud.akaliInShroud && (
            <div className="bg-[#071f1be6] border border-[#10b981] px-3 py-0.5 text-xs font-semibold text-[#6ee7b7]">
              황혼의 장막 은신 중 · 이동 속도 +35%
            </div>
          )}
          {hud && hud.champId === 'akali' && hud.akaliEMarkT > 0 && (
            <div className="bg-[#08241ce6] border border-[#34d399] px-3 py-0.5 text-xs font-semibold text-[#a7f3d0] tabular-nums">
              표창곡예 표식 적중 · {hud.akaliEMarkT.toFixed(1)}초 (E 재시전으로 돌진 가능)
            </div>
          )}
          {hud && hud.champId === 'akali' && hud.akaliR2T > 0 && (
            <div className="bg-[#2a0a14e6] border border-[#f43f5e] px-3 py-0.5 text-xs font-semibold text-[#fda4af] tabular-nums">
              무결처형 2타 준비됨! · {hud.akaliR2T.toFixed(1)}초 (R 재시전으로 처형 돌진)
            </div>
          )}
          {hud && hud.champId === 'mordekaiser' && hud.mordePassiveT > 0 && (
            <div className="bg-[#052422e6] border border-[#2dd4bf] px-3 py-0.5 text-xs font-semibold text-[#99f6e4] tabular-nums">
              암흑 탄생 활성화 · {hud.mordePassiveT.toFixed(1)}초 (주변 지속 마법 피해 · 이속 +10%)
            </div>
          )}
          {hud && hud.champId === 'mordekaiser' && hud.mordeStacks > 0 && hud.mordePassiveT <= 0 && (
            <div className="bg-[#071d1ce6] border border-[#14b8a6] px-3 py-0.5 text-xs font-semibold text-[#5eead4] tabular-nums">
              암흑 탄생 중첩 {hud.mordeStacks} / 3
            </div>
          )}
          {hud && hud.champId === 'mordekaiser' && hud.mordeWActiveT > 0 && (
            <div className="bg-[#062a26e6] border border-[#5eead4] px-3 py-0.5 text-xs font-semibold text-[#ccfbf1] tabular-nums">
              불멸 보호막 적용 중 · {hud.mordeWActiveT.toFixed(1)}초 (W 재시전으로 체력 회복)
            </div>
          )}
          {hud && hud.champId === 'mordekaiser' && hud.mordeRealmT > 0 && (
            <div className="bg-[#042824e6] border border-[#2dd4bf] px-3 py-0.5 text-xs font-semibold text-[#99f6e4] tabular-nums">
              죽음의 세계 결투장 · {hud.mordeRealmT.toFixed(1)}초 (상대 능력치 10% 흡수 중)
            </div>
          )}
          {hud && hud.champId === 'mordekaiser' && hud.mordeBonusStatsT > 0 && hud.mordeRealmT <= 0 && (
            <div className="bg-[#072620e6] border border-[#34d399] px-3 py-0.5 text-xs font-semibold text-[#a7f3d0] tabular-nums">
              영혼 지배 능력치 흡수 중 · {hud.mordeBonusStatsT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'sylas' && hud.sylasPassive > 0 && (
            <div className="bg-[#1b1433e6] border border-[#a855f7] px-3 py-0.5 text-xs font-semibold text-[#e9d5ff] tabular-nums">
              페트리사이트 폭발 중첩 {hud.sylasPassive}/3 (광역 마법 피해)
            </div>
          )}
          {hud && hud.champId === 'sylas' && hud.sylasE2T > 0 && (
            <div className="bg-[#0a233be6] border border-[#38bdf8] px-3 py-0.5 text-xs font-semibold text-[#bae6fd] tabular-nums">
              억압 (E2) 사슬 준비됨 · {hud.sylasE2T.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'sylas' && hud.sylasStolenName && (
            <div className="bg-[#231036e6] border border-[#c084fc] px-3 py-0.5 text-xs font-semibold text-[#f3e8ff] tabular-nums">
              강탈한 궁극기: {hud.sylasStolenName} · {hud.sylasStolenT.toFixed(1)}초 (R 시전 가능)
            </div>
          )}
          {hud && hud.champId === 'zac' && hud.zacReviving && (
            <div className="bg-[#052e16e6] border border-[#4ade80] px-3 py-0.5 text-xs font-semibold text-[#bbf7d0] animate-pulse">
              세포 분열 부활 중! · 조각들이 모이는 중
            </div>
          )}
          {hud && hud.champId === 'zac' && hud.zacQ2T > 0 && (
            <div className="bg-[#062b1ce6] border border-[#22c55e] px-3 py-0.5 text-xs font-semibold text-[#86efac] tabular-nums">
              탄성 충돌 (Q2 / 기본 공격) · {hud.zacQ2T.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'zac' && hud.zacRT > 0 && (
            <div className="bg-[#1b0e36e6] border border-[#4ade80] px-3 py-0.5 text-xs font-semibold text-[#d8b4fe] tabular-nums">
              바운스! (이속 +35% · 둔화 면역) · {hud.zacRT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'zac' && !hud.zacPassiveReady && !hud.zacReviving && hud.zacPassiveCD > 0 && (
            <div className="bg-[#09181ce6] border border-[#475569] px-3 py-0.5 text-xs text-[#94a3b8] tabular-nums">
              세포 분열 재사용 {Math.ceil(hud.zacPassiveCD)}초
            </div>
          )}
          {hud && hud.champId === 'darius' && hud.dariusMightT > 0 && (
            <div className="bg-[#2a090ee6] border border-[#ef4444] px-3 py-0.5 text-xs font-bold text-[#fca5a5] tabular-nums">
              녹서스의 힘! (공격력 +{hud.dariusPassiveAd} · 즉시 5중첩) · {hud.dariusMightT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'darius' && hud.dariusRResetT > 0 && (
            <div className="bg-[#2d0a14e6] border border-[#f43f5e] px-3 py-0.5 text-xs font-bold text-[#fda4af] tabular-nums">
              녹서스의 단두대 재사용 가능 (마나 0) · {hud.dariusRResetT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'darius' && hud.dariusWT > 0 && (
            <div className="bg-[#250c12e6] border border-[#fb7185] px-3 py-0.5 text-xs font-semibold text-[#fecdd3] tabular-nums">
              마비의 일격 활성화 (90% 둔화) · {hud.dariusWT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'pantheon' && hud.panthStacks >= 5 && (
            <div className="bg-[#2b1a07e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              필멸자의 의지 완충! (다음 Q · W · E 강화)
            </div>
          )}
          {hud && hud.champId === 'pantheon' && hud.panthET > 0 && (
            <div className="bg-[#092136e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd] tabular-nums">
              방패 돌격 (전방 피해 완벽 방어 · E 재시전 강타) · {hud.panthET.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'pantheon' && hud.panthEmpWT > 0 && (
            <div className="bg-[#281c09e6] border border-[#f59e0b] px-3 py-0.5 text-xs font-semibold text-[#fde68a] tabular-nums">
              강화 방호 삼연타 준비 · {hud.panthEmpWT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'sett' && hud.settWT > 0 && (
            <div className="bg-[#2e1505e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums animate-pulse">
              강펀치 차징! · {hud.settWT.toFixed(2)}초 (중앙 고정 피해)
            </div>
          )}
          {hud && hud.champId === 'sett' && hud.settQLeft > 0 && (
            <div className="bg-[#2b1808e6] border border-[#f59e0b] px-3 py-0.5 text-xs font-bold text-[#fde68a] tabular-nums">
              주먹다짐 강화 평타 {hud.settQLeft}회 남음 · {hud.settQT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'sett' && hud.settGritPct >= 45 && hud.settWT <= 0 && (
            <div className="bg-[#261106e6] border border-[#fb923c] px-3 py-0.5 text-xs font-semibold text-[#fed7aa] tabular-nums">
              투지 완충 ({Math.round(hud.settGritPct)}%) · W 강펀치 보호막 및 고정 피해 극대화!
            </div>
          )}
          {hud && hud.champId === 'missfortune' && hud.mfRChannelT > 0 && (
            <div className="bg-[#2c0916e6] border border-[#fde047] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums animate-pulse">
              쌍권총 난사 중! · {hud.mfRChannelT.toFixed(1)}초 (부채꼴 집중 사격)
            </div>
          )}
          {hud && hud.champId === 'missfortune' && hud.mfWT > 0 && (
            <div className="bg-[#290b17e6] border border-[#fb7185] px-3 py-0.5 text-xs font-bold text-[#fecdd3] tabular-nums">
              활보 발동 중 · {hud.mfWT.toFixed(1)}초 (공격 속도 및 이동 속도 대폭 증가)
            </div>
          )}
          {hud && hud.champId === 'missfortune' && hud.mfStrutReady && hud.mfWT <= 0 && hud.mfRChannelT <= 0 && (
            <div className="bg-[#1f0a14e6] border border-[#f43f5e] px-3 py-0.5 text-xs font-semibold text-[#fda4af]">
              활보 이동 속도 활성화 · 비전투 추가 이속 +15%
            </div>
          )}
          {hud && hud.champId === 'leblanc' && hud.lbStealthT > 0 && (
            <div className="bg-[#23092ee6] border border-[#e879f9] px-3 py-0.5 text-xs font-bold text-[#f5d0fe] tabular-nums animate-pulse">
              거울 환영 분신 발동 · 은신 {hud.lbStealthT.toFixed(1)}초 (이동 속도 +20%)
            </div>
          )}
          {hud && hud.champId === 'leblanc' && (hud.lbWPadT > 0 || hud.lbRWPadT > 0) && (
            <div className="bg-[#26112be6] border border-[#f59e0b] px-3 py-0.5 text-xs font-bold text-[#fde68a] tabular-nums">
              왜곡 표식 유지 중 · {Math.max(hud.lbWPadT, hud.lbRWPadT).toFixed(1)}초 (W / R 재사용 시 즉시 복귀)
            </div>
          )}
          {hud && hud.champId === 'lucian' && hud.lucianRChannelT > 0 && (
            <div className="bg-[#062036e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd] tabular-nums animate-pulse">
              빛의 심판 난사 중 · {hud.lucianRChannelT.toFixed(1)}초 (이동 가능 · R 재시전 시 취소)
            </div>
          )}
          {hud && hud.champId === 'lucian' && hud.lucianPassiveT > 0 && (
            <div className="bg-[#081d33e6] border border-[#7dd3fc] px-3 py-0.5 text-xs font-bold text-[#e0f2fe] tabular-nums">
              빛의 사수 준비 · {hud.lucianPassiveT.toFixed(1)}초 (다음 기본 공격 2연사 & E 쿨감)
            </div>
          )}
          {hud && hud.champId === 'lucian' && hud.lucianWMsT > 0 && (
            <div className="bg-[#261906e6] border border-[#fde047] px-3 py-0.5 text-xs font-semibold text-[#fef08a] tabular-nums">
              타는 불길 가속 · {hud.lucianWMsT.toFixed(1)}초 (이동 속도 +42%)
            </div>
          )}
          {hud && hud.champId === 'masteryi' && hud.yiQActiveT > 0 && (
            <div className="bg-[#052920e6] border border-[#34d399] px-3 py-0.5 text-xs font-bold text-[#a7f3d0] tabular-nums animate-pulse">
              일격 필살! · 지정 불가 난무 베기 ({hud.yiQActiveT.toFixed(2)}초)
            </div>
          )}
          {hud && hud.champId === 'masteryi' && hud.yiRT > 0 && (
            <div className="bg-[#042f26e6] border border-[#10b981] px-3 py-0.5 text-xs font-bold text-[#6ee7b7] tabular-nums animate-pulse">
              최후의 전사 · {hud.yiRT.toFixed(1)}초 (이속·공속 폭발 & 둔화 면역 · 처치 시 연장)
            </div>
          )}
          {hud && hud.champId === 'masteryi' && hud.yiET > 0 && (
            <div className="bg-[#271b04e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              우주류 검술 · {hud.yiET.toFixed(1)}초 (기본 공격 및 Q 추가 고정 피해)
            </div>
          )}
          {hud && hud.champId === 'masteryi' && hud.yiWT > 0 && (
            <div className="bg-[#07261de6] border border-[#2dd4bf] px-3 py-0.5 text-xs font-bold text-[#99f6e4] tabular-nums">
              명상 집중 중 · {hud.yiWT.toFixed(1)}초 (체력 회복 & 피해 감소 · 재시전 시 취소)
            </div>
          )}
          {hud && hud.champId === 'masteryi' && hud.yiDoubleCount >= 3 && (
            <div className="bg-[#08241ce6] border border-[#34d399] px-3 py-0.5 text-xs font-bold text-[#a7f3d0]">
              2연속 공격 준비! · 다음 기본 공격 2연타 & 일격 필살(Q) 재사용 대기시간 감소
            </div>
          )}
          {hud && hud.champId === 'leesin' && hud.leeFlurryLeft > 0 && (
            <div className="bg-[#29120ae6] border border-[#f59e0b] px-3 py-0.5 text-xs font-bold text-[#fde68a] tabular-nums">
              질풍격 · 다음 기본 공격 {hud.leeFlurryLeft}회 공격 속도 폭발 & 기력 회복
            </div>
          )}
          {hud && hud.champId === 'leesin' && hud.leeQ2Ready && (
            <div className="bg-[#2c0b12e6] border border-[#fb7185] px-3 py-0.5 text-xs font-bold text-[#fecdd3]">
              음파 적중! · 공명의 일격 (Q2) 재시전 시 대상에게 날아차기
            </div>
          )}
          {hud && hud.champId === 'leesin' && hud.leeW2Ready && (
            <div className="bg-[#08222be6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd]">
              방호 활성화 · 강철의 의지 (W2) 재시전 가능
            </div>
          )}
          {hud && hud.champId === 'leesin' && hud.leeW2ActiveT > 0 && (
            <div className="bg-[#261806e6] border border-[#fbbf24] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              강철의 의지 발동 · {hud.leeW2ActiveT.toFixed(1)}초 (모든 피해 흡혈 대폭 증가)
            </div>
          )}
          {hud && hud.champId === 'leesin' && hud.leeE2Ready && (
            <div className="bg-[#261206e6] border border-[#fb923c] px-3 py-0.5 text-xs font-bold text-[#fed7aa]">
              폭풍 표식 적용 · 무력화 (E2) 재시전 시 주변 적 강력 둔화
            </div>
          )}
          {hud && hud.champId === 'viego' && hud.viegoPossessT > 0 && (
            <div className="bg-[#042322e6] border border-[#2dd4bf] px-3 py-0.5 text-xs font-bold text-[#99f6e4] tabular-nums">
              군주의 지배 ({hud.viegoPossessName}) · {hud.viegoPossessT.toFixed(1)}초 (공격속도 · 공격력 · 이동속도 증가)
            </div>
          )}
          {hud && hud.champId === 'viego' && hud.viegoFreeRT > 0 && (
            <div className="bg-[#261c05e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              심장 파괴자 (R) 무료 시전 가능 · {hud.viegoFreeRT.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'viego' && hud.viegoInMist && (
            <div className="bg-[#03211ee6] border border-[#14b8a6] px-3 py-0.5 text-xs font-bold text-[#5eead4]">
              안개의 길 은신 중 · 이동 속도 및 공격 속도 증가
            </div>
          )}
          {hud && hud.champId === 'viego' && hud.viegoWCharging && (
            <div className="bg-[#042024e6] border border-[#5eead4] px-3 py-0.5 text-xs font-bold text-[#ccfbf1] tabular-nums">
              망령의 나락 정신 집중 · {Math.round(hud.viegoWChargeRatio * 100)}% (해제 시 돌진 및 기절 안개 발사 · 우클릭/ESC 취소)
            </div>
          )}
          {hud && hud.champId === 'blitzcrank' && hud.blitzWT > 0 && (
            <div className="bg-[#072033e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd] tabular-nums">
              폭주 (W) 활성화 · {hud.blitzWT.toFixed(1)}초 (이동·공격 속도 대폭 증가)
            </div>
          )}
          {hud && hud.champId === 'blitzcrank' && hud.blitzET > 0 && (
            <div className="bg-[#291e05e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              강철 주먹 (E) 장전 · {hud.blitzET.toFixed(1)}초 (다음 기본 공격 200% 피해 + 에어본)
            </div>
          )}
          {hud && hud.champId === 'blitzcrank' && (
            <div className="bg-[#08172ae6] border border-[#60a5fa] px-3 py-0.5 text-xs font-bold text-[#bfdbfe] tabular-nums">
              {hud.blitzPassiveReady
                ? '마나 보호막 (P) 대기 완료 · 체력 30% 이하 시 자동 발동'
                : `마나 보호막 (P) 재사용 대기 ${Math.ceil(hud.blitzPassiveCD)}초`}
            </div>
          )}
          {hud && hud.champId === 'xinzhao' && hud.xinRT > 0 && (
            <div className="bg-[#291e05e6] border border-[#facc15] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              현월수호 결계 (R) 활성화 · {hud.xinRT.toFixed(1)}초 (결계 밖 적 공격 완전 차단)
            </div>
          )}
          {hud && hud.champId === 'xinzhao' && hud.xinQLeft > 0 && (
            <div className="bg-[#261a06e6] border border-[#fbbf24] px-3 py-0.5 text-xs font-bold text-[#fef08a] tabular-nums">
              삼조격 (Q) 남은 타격: {hud.xinQLeft}회 (매 타격 쿨타임 -1초 · 3타 띄우기)
            </div>
          )}
          {hud && hud.champId === 'xinzhao' && hud.xinET > 0 && (
            <div className="bg-[#072033e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd] tabular-nums">
              무쌍돌격 (E) 공격 속도 증가 · {hud.xinET.toFixed(1)}초
            </div>
          )}
          {hud && hud.champId === 'xinzhao' && (
            <div className="bg-[#08172ae6] border border-[#60a5fa] px-3 py-0.5 text-xs font-bold text-[#bfdbfe] tabular-nums">
              결심 (P) 중첩 {hud.xinPassiveCount}/3 · {hud.xinPassiveCount === 2 ? '다음 타격 추가 피해 + 체력 회복 준비!' : '3타마다 추가 피해 + 회복'}
            </div>
          )}
          {hud && hud.champId === 'aatrox' && hud.aatroxRT > 0 && (
            <div className="bg-[#2a070ae6] border border-[#ef4444] px-3 py-0.5 text-xs font-bold text-[#fca5a5] tabular-nums animate-pulse">
              세계의 종결자 (R) · {hud.aatroxRT.toFixed(1)}초 (공격력·이동속도·회복량 증가 · 처치 시 연장)
            </div>
          )}
          {hud && hud.champId === 'aatrox' && hud.aatroxQT > 0 && (
            <div className="bg-[#290b08e6] border border-[#f97316] px-3 py-0.5 text-xs font-bold text-[#fed7aa] tabular-nums">
              다르킨의 검 ({hud.aatroxQStep + 1}타 준비) · {hud.aatroxQT.toFixed(1)}초 (끝부분 적중 시 160% 피해 + 에어본)
            </div>
          )}
          {hud && hud.champId === 'aatrox' && (
            <div className="bg-[#1f0a0ce6] border border-[#dc2626] px-3 py-0.5 text-xs font-bold text-[#fecaca] tabular-nums">
              {hud.aatroxPassiveReady
                ? '사신 태세 (P) 준비 완료 · 다음 기본 공격 최대 체력 비례 피해 + 대량 흡혈'
                : `사신 태세 (P) 재사용 대기 ${Math.ceil(hud.aatroxPassiveCD)}초 (공격·스킬 끝부분 적중 시 -2초)`}
            </div>
          )}
          {hud && hud.champId === 'kayn' && hud.kaynRActiveT > 0 && (
            <div className="bg-[#1e0b2ce6] border border-[#e879f9] px-3 py-0.5 text-xs font-bold text-[#f5d0fe] tabular-nums animate-pulse">
              그림자의 지배 (R) 빙의 중 · {hud.kaynRActiveT.toFixed(1)}초 (지정 불가 · R 재시전 시 즉시 탈출 피해)
            </div>
          )}
          {hud && hud.champId === 'kayn' && hud.kaynET > 0 && (
            <div
              className={`px-3 py-0.5 text-xs font-bold tabular-nums border ${
                hud.kaynForm === 'shadow'
                  ? 'bg-[#072033e6] border-[#38bdf8] text-[#bae6fd]'
                  : hud.kaynForm === 'rhaast'
                    ? 'bg-[#2a090ce6] border-[#ef4444] text-[#fecaca]'
                    : 'bg-[#0f172ae6] border-[#94a3b8] text-[#e2e8f0]'
              }`}
            >
              그림자의 길 (E) {hud.kaynEInWall ? '지형 통과 중!' : '활성화'} · {hud.kaynET.toFixed(1)}초 (벽 이동 & 최초 진입 시 회복)
            </div>
          )}
          {hud && hud.champId === 'kayn' && hud.kaynForm === 'base' && (
            <div className="pointer-events-auto flex flex-col items-center gap-1 border border-[#475569] bg-[#08101de6] px-3 py-1 text-xs shadow-lg">
              {hud.kaynReadyForm ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={hud.kaynReadyForm !== 'shadow' && hud.kaynAltUnlockT > 0}
                    onClick={() => engineRef.current?.transformKayn('shadow')}
                    className={`border px-2.5 py-0.5 text-[11px] font-bold transition-all tabular-nums ${
                      hud.kaynReadyForm === 'shadow' || hud.kaynAltUnlockT <= 0
                        ? 'cursor-pointer border-[#38bdf8] bg-[#082f49] text-[#bae6fd] shadow-[0_0_10px_rgba(56,189,248,0.6)] hover:brightness-125'
                        : 'cursor-not-allowed border-[#334155] bg-[#0f172a] text-[#64748b]'
                    }`}
                  >
                    그림자 암살자 변신{hud.kaynReadyForm !== 'shadow' && hud.kaynAltUnlockT > 0 ? ` (${Math.ceil(hud.kaynAltUnlockT)}s)` : ''}
                  </button>
                  <button
                    type="button"
                    disabled={hud.kaynReadyForm !== 'rhaast' && hud.kaynAltUnlockT > 0}
                    onClick={() => engineRef.current?.transformKayn('rhaast')}
                    className={`border px-2.5 py-0.5 text-[11px] font-bold transition-all tabular-nums ${
                      hud.kaynReadyForm === 'rhaast' || hud.kaynAltUnlockT <= 0
                        ? 'cursor-pointer border-[#ef4444] bg-[#450a0a] text-[#fecaca] shadow-[0_0_10px_rgba(239,68,68,0.6)] hover:brightness-125'
                        : 'cursor-not-allowed border-[#334155] bg-[#0f172a] text-[#64748b]'
                    }`}
                  >
                    다르킨 라아스트 변신{hud.kaynReadyForm !== 'rhaast' && hud.kaynAltUnlockT > 0 ? ` (${Math.ceil(hud.kaynAltUnlockT)}s)` : ''}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#cbd5e1] tabular-nums">
                  <span className="text-[#38bdf8]">그림자 {Math.round(hud.kaynBlueOrbs)}%</span>
                  <div className="relative h-2 w-28 overflow-hidden bg-[#1e293b]">
                    <div
                      className="absolute top-0 bottom-0 left-0 bg-[#38bdf8]"
                      style={{ width: `${Math.min(100, hud.kaynBlueOrbs)}%` }}
                    />
                    <div
                      className="absolute top-0 right-0 bottom-0 bg-[#ef4444]"
                      style={{ width: `${Math.min(100, hud.kaynRedOrbs)}%` }}
                    />
                  </div>
                  <span className="text-[#ef4444]">라아스트 {Math.round(hud.kaynRedOrbs)}%</span>
                </div>
              )}
            </div>
          )}
          {hud && hud.champId === 'kayn' && hud.kaynForm === 'shadow' && (
            <div className="bg-[#062238e6] border border-[#38bdf8] px-3 py-0.5 text-xs font-bold text-[#bae6fd] tabular-nums">
              그림자 암살자 · {hud.kaynShadowPassiveT > 0 ? `추가 마법 피해 활성 (${hud.kaynShadowPassiveT.toFixed(1)}s)` : '전투 이탈 7초 후 암살 패시브 재충전'} · W 이동 중 시전
            </div>
          )}
          {hud && hud.champId === 'kayn' && hud.kaynForm === 'rhaast' && (
            <div className="bg-[#2a070ae6] border border-[#ef4444] px-3 py-0.5 text-xs font-bold text-[#fecaca]">
              다르킨 라아스트 · 스킬 피해 흡혈 + Q/R 최대 체력 비례 피해 + W 에어본
            </div>
          )}
        </div>
        )}

        {/* Unified LoL-Style Bottom HUD OR Spectator Control Bar */}
        {hud?.isSpectator ? (
          <div className="pointer-events-auto absolute bottom-2 left-1/2 -translate-x-1/2 lg:-translate-x-[55%] flex flex-col items-center gap-1.5 border border-[#7c3aed]/70 bg-[#070f1cf5] px-4 py-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
              <span className="border border-[#a855f7]/60 bg-[#23103a] px-2 py-0.5 font-bold text-[#e9d5ff]">
                👁 관전 시점
              </span>
              <span className="font-bold text-[#f0e6d2]">
                {hud.spectateTargetName ? `대상: ${hud.spectateTargetName}` : '자유 시점'}
              </span>
              <span className="text-[11px] text-[#94a3b8]">
                [1~5] 블루 · [6~0] 레드 · [Space] 시점 이동 · [Y] 추적 · [Tab] 현황판
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {([0, 1] as const).map(tIdx => (
                <div key={tIdx} className="flex items-center gap-1">
                  {(hud.roster || [])
                    .filter(r => r.team === tIdx)
                    .sort((a, b) => a.roleIdx - b.roleIdx)
                    .map((entry, idx) => {
                      const slotNum = tIdx * 5 + idx;
                      const keyLabel = slotNum === 9 ? '0' : String(slotNum + 1);
                      const isTarget = hud.spectateTargetName === entry.champName;
                      return (
                        <button
                          key={`spec-${tIdx}-${idx}`}
                          type="button"
                          onClick={() => engineRef.current?.spectateChampion(slotNum)}
                          title={`[${keyLabel}] ${entry.champName} (${entry.playerName})`}
                          className={`flex items-center gap-1 border px-2 py-1 text-[11px] cursor-pointer ${
                            isTarget
                              ? 'border-[#c8aa6e] bg-[#2a210d] font-bold text-[#fde68a]'
                              : tIdx === 0
                                ? 'border-[#25496b] bg-[#091828] text-[#93c5fd] hover:border-[#60a5fa]'
                                : 'border-[#5c232d] bg-[#1a0a0f] text-[#fca5a5] hover:border-[#f87171]'
                          } ${!entry.alive ? 'opacity-50' : ''}`}
                        >
                          <span className="text-[9px] text-[#94a3b8] tabular-nums">{keyLabel}</span>
                          <span>{entry.champName}</span>
                        </button>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        ) : (
        <div className="pointer-events-auto absolute bottom-2 left-1/2 -translate-x-1/2 lg:-translate-x-[55%] flex items-end">
          {/* Left Champion Stats + Circular Portrait */}
          <div className="relative z-10 flex items-center border border-[#5a4a2c] bg-[#06111df2] py-1.5 pl-2.5 pr-1 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            <div className="grid grid-cols-2 gap-x-2.5 gap-y-0.5 pr-2.5 text-[11px] leading-snug text-[#d4dde8] tabular-nums">
              <div title="공격력" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#f59e0b]">⚔</span>
                <span>{Math.round(hud?.ad ?? 0)}</span>
              </div>
              <div title="주문력" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#a855f7]">✦</span>
                <span>{Math.round(hud?.ap ?? 0)}</span>
              </div>
              <div title="방어력" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#eab308]">🛡</span>
                <span>{Math.round(hud?.armor ?? 0)}</span>
              </div>
              <div title="공격 속도" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#38bdf8]">⚡</span>
                <span>{(hud?.as ?? 1).toFixed(2)}</span>
              </div>
              <div title="치명타 확률" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#ef4444]">💥</span>
                <span>{Math.round((hud?.crit ?? 0) * 100)}%</span>
              </div>
              <div title="이동 속도" className="flex items-center gap-1 whitespace-nowrap">
                <span className="text-[#94a3b8]">👟</span>
                <span>{Math.round((hud?.ms ?? 0) * 50)}</span>
              </div>
            </div>

            {/* Ornate Circular Champion Portrait (uses chosen skin) */}
            <div className="relative -my-2 -mr-3 h-[72px] w-[72px] shrink-0 rounded-full border-[3px] border-[#c8aa6e] bg-[#07111e] p-0.5 shadow-[0_0_16px_rgba(0,0,0,0.9)]">
              <div
                className="h-full w-full overflow-hidden rounded-full"
                dangerouslySetInnerHTML={{
                  __html: champSvg(hud?.champId || 'yasuo', '62 18 176 170', 'xMidYMid slice', hud?.skinIdx ?? 0),
                }}
              />
              <em className="absolute -right-0.5 -bottom-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#c8aa6e] bg-[#09121e] px-1 text-[10px] font-bold not-italic text-[#f0e6d2] tabular-nums">
                {hud?.lvl ?? 1}
              </em>
            </div>
          </div>

          {/* Center Ability & Vital Bar Block (Passive [P] + Q W E R + D F + HP/Resource/XP) */}
          <div className="relative flex flex-col border-y border-r border-[#5a4a2c] bg-[#050f1af5] pl-5 pr-2.5 pt-2 pb-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            {hud && hud.skillPoints > 0 && (
              <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-bold tracking-wide text-[#f0e6d2] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                레벨 업! +{hud.skillPoints}
              </div>
            )}

            {/* Passive Tooltip */}
            {hoveredPassive && hud && (
              <div className="pointer-events-none absolute -top-28 left-2 z-30 w-80 border border-[#c8aa6e] bg-[#050c18f7] p-2.5 text-xs leading-relaxed shadow-2xl">
                <div className="flex items-center justify-between font-bold text-[#f0e6d2]">
                  <span>[패시브] {hud.passiveName}</span>
                  {hud.passiveBadge && (
                    <span className="text-[10px] text-[#38bdf8] tabular-nums">{hud.passiveBadge}</span>
                  )}
                </div>
                <div className="mt-1 text-[#cbd5e1]">{hud.passiveDesc}</div>
              </div>
            )}

            {/* Skill Tooltip */}
            {hoveredSkill !== null && hud?.skills[hoveredSkill] && (
              <div className="pointer-events-none absolute -top-28 left-12 z-30 w-80 border border-[#c8aa6e] bg-[#050c18f7] p-2.5 text-xs leading-relaxed shadow-2xl">
                <div className="flex items-center justify-between gap-2 font-bold text-[#f0e6d2]">
                  <span>
                    [{hud.skills[hoveredSkill].key}] {hud.skills[hoveredSkill].name}
                    {hud.skills[hoveredSkill].stolenName ? ` (${hud.skills[hoveredSkill].stolenName})` : ''}
                  </span>
                  {hud.skills[hoveredSkill].cost > 0 && (
                    <span className="text-[10px] text-[#7dd3fc] tabular-nums">
                      소모 {hud.skills[hoveredSkill].cost}
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[#cbd5e1]">{hud.skills[hoveredSkill].desc}</div>
                {hud.skills[hoveredSkill].canLearn && (
                  <div className="mt-1 text-[10px] font-bold text-[#facc15]">
                    [Ctrl + {hud.skills[hoveredSkill].key}] 스킬 레벨 업 가능
                  </div>
                )}
              </div>
            )}

            <div className="flex items-start gap-1.5">
              {/* Champion Passive (P) Icon Directly to the Right of Portrait */}
              <div
                onMouseEnter={() => setHoveredPassive(true)}
                onMouseLeave={() => setHoveredPassive(false)}
                className={`relative mt-1 h-[38px] w-[38px] shrink-0 overflow-hidden border-2 bg-[#0b1624] transition-all ${
                  hud?.passiveReady
                    ? 'border-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.75)]'
                    : 'border-[#5a6b7d]'
                }`}
              >
                <div
                  className="h-full w-full"
                  dangerouslySetInnerHTML={{
                    __html: passiveSvg(hud?.champId || 'yasuo'),
                  }}
                />
                <span className="absolute bottom-0 left-0 bg-[#050b14]/90 px-1 text-[8px] font-extrabold text-[#c8aa6e]">
                  P
                </span>
                {hud?.passiveBadge && (
                  <span className="absolute top-0 right-0 bg-[#040c16]/90 px-0.5 text-[8px] font-bold text-[#38bdf8] tabular-nums">
                    {hud.passiveBadge}
                  </span>
                )}
              </div>

              {/* Q W E R Skills Row */}
              <div className="flex items-start gap-1.5">
                {(hud?.skills || []).map((sk, i) => {
                  const isStorm = sk.qStacks === 2;
                  const isUltReady = !!sk.rReady;
                  const isWActive = !!sk.wActive;
                  const isEActive = !!sk.eActive;
                  const isEResetReady = !!sk.eResetReady;
                  const isE2Ready = !!sk.e2Ready;
                  return (
                    <div key={sk.key} className="relative flex flex-col items-center">
                      {hud && hud.skillPoints > 0 && (
                        <button
                          type="button"
                          disabled={!sk.canLearn}
                          title={sk.canLearn ? `스킬 레벨 업 (Ctrl+${sk.key})` : '현재 레벨 업 불가'}
                          onClick={e => {
                            e.stopPropagation();
                            if (sk.canLearn) engineRef.current?.learnSkill(i);
                          }}
                          className={`absolute -top-7 left-1/2 -translate-x-1/2 flex h-5 w-9 items-center justify-center border shadow-md ${
                            sk.canLearn
                              ? 'border-[#c8aa6e] bg-[#162229] text-[#facc15] shadow-[0_0_10px_rgba(250,204,21,0.65)] hover:brightness-125 cursor-pointer'
                              : 'border-[#25303b] bg-[#0b1219]/90 text-[#334155] cursor-default'
                          }`}
                        >
                          <svg viewBox="0 0 24 20" className="h-3.5 w-3.5" fill="none">
                            <path
                              d="M5 10L12 4L19 10"
                              stroke="currentColor"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M5 16L12 10L19 16"
                              stroke="currentColor"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      )}

                      <div
                        onMouseEnter={() => {
                          setHoveredSkill(i);
                          engineRef.current?.setHudPreview('skill', i);
                        }}
                        onMouseLeave={() => {
                          setHoveredSkill(null);
                          engineRef.current?.setHudPreview(null);
                        }}
                        onClick={() => engineRef.current?.castSkillFromUI(i)}
                        className={`relative flex h-[48px] w-[48px] cursor-pointer items-center justify-center border-2 bg-[#101c30] font-bold transition-colors ${
                          (hud?.champId === 'pantheon' && hud.panthStacks >= 5 && i < 3) ||
                          (hud?.champId === 'pantheon' && i === 2 && isEActive) ||
                          (hud?.champId === 'sett' && ((isWActive && i <= 1) || (i === 1 && hud.settGritPct >= 45))) ||
                          (hud?.champId === 'leblanc' && (isWActive || isEActive)) ||
                          (hud?.champId === 'masteryi' && isEActive) ||
                          (hud?.champId === 'leesin' && (isE2Ready || (i === 1 && hud.leeW2ActiveT > 0))) ||
                          (hud?.champId === 'viego' && i === 3 && isUltReady) ||
                          (hud?.champId === 'blitzcrank' && i === 2 && isEActive) ||
                          (hud?.champId === 'xinzhao' && ((i === 0 && isWActive) || (i === 3 && isUltReady)))
                            ? 'border-[#facc15] shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                            : (isEActive && hud?.champId === 'zac') || (isUltReady && hud?.champId === 'masteryi')
                              ? 'border-[#4ade80] shadow-[0_0_12px_rgba(74,222,128,0.85)]'
                              : (isEActive && hud?.champId !== 'akali' && hud?.champId !== 'masteryi' && hud?.champId !== 'viego' && hud?.champId !== 'blitzcrank' && hud?.champId !== 'xinzhao' && !(hud?.champId === 'kayn' && hud?.kaynForm === 'shadow')) ||
                                  (isUltReady && (hud?.champId === 'pyke' || hud?.champId === 'akali' || hud?.champId === 'darius' || hud?.champId === 'aatrox' || (hud?.champId === 'kayn' && hud?.kaynForm !== 'shadow'))) ||
                                  (isWActive && (hud?.champId === 'darius' || hud?.champId === 'aatrox'))
                                ? 'border-[#f43f5e] shadow-[0_0_12px_rgba(244,63,94,0.75)]'
                                : (isWActive && hud?.champId !== 'lucian' && hud?.champId !== 'xinzhao' && hud?.champId !== 'aatrox' && hud?.champId !== 'kayn') ||
                                    (isEActive && hud?.champId === 'akali') ||
                                    (isUltReady && hud?.champId === 'mordekaiser')
                                  ? 'border-[#2dd4bf] shadow-[0_0_12px_rgba(45,212,191,0.75)]'
                                  : isEResetReady || (isUltReady && (hud?.champId === 'sylas' || hud?.champId === 'leblanc' || hud?.champId === 'blitzcrank'))
                                    ? 'border-[#c084fc] shadow-[0_0_12px_rgba(192,132,252,0.8)]'
                                    : isStorm || isUltReady || isE2Ready || (hud?.champId === 'lucian' && hud.lucianPassiveT > 0) || (hud?.champId === 'xinzhao' && isEActive) || (hud?.champId === 'kayn' && hud.kaynForm === 'shadow' && (isWActive || isEActive || isUltReady))
                                      ? 'border-[#38bdf8] shadow-[0_0_12px_rgba(56,189,248,0.65)]'
                                      : 'border-[#5a6b7d]'
                        } ${sk.off ? 'grayscale brightness-55' : ''}`}
                      >
                        <span className="text-lg font-extrabold text-[#f0e6d2]">{sk.key}</span>
                        {sk.cost > 0 && (
                          <span className="absolute top-0.5 right-1 text-[9px] font-bold text-[#7dd3fc] tabular-nums">
                            {sk.cost}
                          </span>
                        )}
                        {sk.stolenName && (
                          <span className="absolute top-0.5 left-0.5 right-4 truncate text-[8px] font-bold text-[#e9d5ff]">
                            {sk.stolenName}
                          </span>
                        )}
                        {sk.qStacks !== undefined && sk.qStacks > 0 && (
                          <span
                            className={`absolute top-0.5 left-1 text-[9px] font-bold ${
                              hud?.champId === 'hecarim' ? 'text-[#2dd4bf]' : 'text-[#38bdf8]'
                            }`}
                          >
                            {sk.qStacks === 2 && (hud?.champId === 'yasuo' || hud?.champId === 'yone')
                              ? '🌪'
                              : sk.qStacks}
                          </span>
                        )}
                        {hud?.champId === 'zac' && i === 2 && hud.zacECharging && (
                          <div className="absolute right-0 bottom-0 left-0 h-1 bg-[#052e16]">
                            <div
                              className="h-full bg-[#4ade80] transition-[width] duration-75"
                              style={{ width: `${Math.round(hud.zacEChargeRatio * 100)}%` }}
                            />
                          </div>
                        )}
                        {hud?.champId === 'viego' && i === 1 && hud.viegoWCharging && (
                          <div className="absolute right-0 bottom-0 left-0 h-1 bg-[#042f2e]">
                            <div
                              className="h-full bg-[#2dd4bf] transition-[width] duration-75"
                              style={{ width: `${Math.round(hud.viegoWChargeRatio * 100)}%` }}
                            />
                          </div>
                        )}
                        {sk.cd > 0 && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/75 text-sm font-bold tabular-nums">
                            {sk.cd < 1 ? sk.cd.toFixed(1) : Math.ceil(sk.cd)}
                          </span>
                        )}
                      </div>

                      {/* Rank pips below skill */}
                      <div className="mt-0.5 flex items-center gap-[2px]">
                        {Array.from({ length: i === 3 ? 3 : 5 }).map((_, pipIdx) => (
                          <span
                            key={pipIdx}
                            className={`h-[4px] w-[5px] ${
                              pipIdx < sk.level ? 'bg-[#facc15]' : 'bg-[#1f2c3a]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* D F Summoner Spells Beside R (+ Jungle-Only Companion Badge) */}
              <div className="ml-1 flex items-start gap-1">
                {(hud?.spells || []).map((sp, i) => (
                  <button
                    key={i}
                    type="button"
                    title={`${sp.name} (${'DF'[i]})`}
                    onMouseEnter={() => engineRef.current?.setHudPreview('spell', i)}
                    onMouseLeave={() => engineRef.current?.setHudPreview(null)}
                    onClick={() => engineRef.current?.castSpellFromUI(i)}
                    className={`relative flex h-[38px] w-[38px] cursor-pointer items-center justify-center border border-[#5a6aa8] bg-[#101c30] text-base hover:border-[#c8aa6e] ${
                      sp.cd > 0 ? 'grayscale brightness-50' : ''
                    }`}
                  >
                    <span>{sp.icon}</span>
                    <em className="absolute bottom-0 left-0.5 text-[8px] font-bold not-italic text-[#facc15]">
                      {'DF'[i]}
                    </em>
                    {sp.cd > 0 && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/75 text-[11px] font-bold tabular-nums">
                        {Math.ceil(sp.cd)}
                      </span>
                    )}
                  </button>
                ))}
                {hud?.junglePetId && (() => {
                  const pet = JUNGLE_PETS[hud.junglePetId];
                  const smiteDmg = hud.junglePetStacks >= 40 ? 1200 : hud.junglePetStacks >= 20 ? 900 : 600;
                  return (
                    <div
                      title={`${pet.name} (${hud.junglePetStacks}/40) · 강타 피해 ${smiteDmg}\n${pet.desc}`}
                      style={{ borderColor: pet.hex }}
                      className="flex h-[38px] flex-col items-center justify-center border bg-[#081523] px-1.5 text-center"
                    >
                      <span className="text-[10px] font-bold leading-tight" style={{ color: pet.hex }}>
                        {pet.shortName}
                      </span>
                      <span className="text-[9px] font-semibold text-[#cbd5e1] tabular-nums">
                        {hud.junglePetStacks}/40
                      </span>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Full-Width HP Bar, Resource Bar & XP Bar */}
            <div className="mt-1 flex flex-col gap-[3px]">
              <div className="relative h-[14px] w-full bg-[#09121c] border border-black overflow-hidden">
                {hud && hud.champId === 'pyke' && hud.pykeGreyHp > 0 && (
                  <div
                    className="absolute top-0 bottom-0 bg-[#94a3b8]/70"
                    style={{
                      left: `${(hud.hp / Math.max(1, hud.maxhp)) * 100}%`,
                      width: `${Math.min(100 - (hud.hp / Math.max(1, hud.maxhp)) * 100, (hud.pykeGreyHp / Math.max(1, hud.maxhp)) * 100)}%`,
                    }}
                  />
                )}
                <div
                  className="relative h-full bg-gradient-to-r from-[#16a34a] to-[#22c55e]"
                  style={{ width: `${hud ? (hud.hp / Math.max(1, hud.maxhp)) * 100 : 100}%` }}
                />
                <span className="absolute inset-0 text-center text-[10px] font-semibold leading-[13px] text-white drop-shadow tabular-nums">
                  {hud ? `${Math.ceil(hud.hp)} / ${Math.ceil(hud.maxhp)}${hud.shield > 0 ? ` (+${Math.ceil(hud.shield)})` : ''}` : ''}
                </span>
              </div>

              <div className="relative h-[13px] w-full bg-[#09121c] border border-black overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${
                      hud?.usesNoMana
                        ? hud.champId === 'zac'
                          ? hud.zacPassiveReady
                            ? 100
                            : Math.max(4, (1 - hud.zacPassiveCD / 240) * 100)
                          : hud.eSpiritT > 0
                            ? (hud.eSpiritT / 5.0) * 100
                            : 0
                        : hud
                          ? (hud.mp / Math.max(1, hud.maxmp)) * 100
                          : 0
                    }%`,
                    background: hud?.usesNoMana
                      ? hud.champId === 'zac'
                        ? hud.zacPassiveReady
                          ? '#22c55e'
                          : '#166534'
                        : '#f43f5e'
                      : hud?.usesFlow
                        ? hud.mp >= 100
                          ? '#e0f2fe'
                          : '#38bdf8'
                        : hud?.usesGrit
                          ? hud.mp >= hud.maxmp * 0.45
                            ? 'linear-gradient(90deg, #f97316, #facc15, #fef08a)'
                            : 'linear-gradient(90deg, #c2410c, #f97316)'
                          : hud?.usesShield
                            ? hud.mp >= 100
                              ? '#99f6e4'
                              : '#2dd4bf'
                            : hud?.usesEnergy
                              ? '#eab308'
                              : '#2563eb',
                  }}
                />
                <span className="absolute inset-0 text-center text-[9px] font-semibold leading-[12px] text-white drop-shadow tabular-nums">
                  {hud
                    ? hud.usesNoMana
                      ? hud.champId === 'zac'
                        ? hud.zacReviving
                          ? '세포 분열 부활 중!'
                          : hud.zacPassiveReady
                            ? '세포 분열 준비됨'
                            : `세포 분열 ${Math.ceil(hud.zacPassiveCD)}s`
                        : hud.eSpiritT > 0
                          ? `영혼 해방 ${hud.eSpiritT.toFixed(1)}s`
                          : '자원 없음'
                      : hud.usesFlow
                        ? `기류 ${Math.floor(hud.mp)} / 100${hud.mp >= 100 ? ' (보호막 준비)' : ''}`
                        : hud.usesGrit
                          ? `투지 ${Math.floor(hud.mp)} / ${Math.ceil(hud.maxmp)}${hud.mp >= hud.maxmp * 0.45 ? ' (강펀치 완충)' : ''}`
                          : hud.usesShield
                            ? `불멸의 방패 ${Math.floor(hud.mp)}%`
                            : hud.usesEnergy
                              ? `기력 ${Math.floor(hud.mp)} / ${Math.ceil(hud.maxmp)}`
                              : `${Math.ceil(hud.mp)} / ${Math.ceil(hud.maxmp)}`
                    : ''}
                </span>
              </div>

              <div className="relative h-[4px] w-full bg-[#060c14] border border-black">
                <div
                  className="h-full bg-[#a855f7]"
                  style={{
                    width: `${
                      hud ? (hud.lvl >= 18 ? 100 : (hud.xp / Math.max(1, hud.xpNeed)) * 100) : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right Items (2x3) + Recall (B) + Gold/Shop Button */}
          <div className="flex flex-col gap-1 border-y border-r border-[#5a4a2c] bg-[#06111df2] p-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.85)]">
            <div className="flex items-center gap-1">
              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2, 3, 4, 5].map(idx => {
                  const itIdx = hud?.items[idx];
                  const item = itIdx != null ? ITEMS[itIdx] : null;
                  return (
                    <div
                      key={idx}
                      title={item ? `${item.n} (${item.s})` : ''}
                      className="relative flex h-[30px] w-[30px] items-center justify-center border border-[#2c3c4c] bg-[#09121e] text-sm"
                    >
                      {item ? item.i : ''}
                      <small className="absolute bottom-0 left-0.5 text-[7px] text-[#64748b]">{idx + 1}</small>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.startRecall()}
                title="귀환 (B)"
                className={`flex h-[64px] w-7 flex-col items-center justify-center border text-[10px] font-bold cursor-pointer transition-colors ${
                  hud && hud.recall > 0
                    ? 'border-[#38bdf8] bg-[#0d334a] text-[#7dd3fc] shadow-[0_0_12px_rgba(56,189,248,0.55)]'
                    : 'border-[#264b5c] bg-[#091a26] text-[#38bdf8] hover:border-[#c8aa6e]'
                }`}
              >
                <span>🏠</span>
                <span className="mt-0.5 text-[9px] text-[#cbd5e1]">
                  {hud && hud.recall > 0 ? Math.ceil(hud.recall) : 'B'}
                </span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShopOpen(s => !s)}
              title="상점 열기 (P)"
              className="flex items-center justify-center gap-1.5 border border-[#c8aa6e] bg-gradient-to-b from-[#134e5c] to-[#08242e] py-1 text-xs font-bold text-[#fde68a] hover:brightness-115 cursor-pointer whitespace-nowrap tabular-nums"
            >
              <span>🪙</span>
              <span>{Math.floor(hud?.gold ?? 0)}</span>
              <span className="text-[9px] font-normal text-[#cbd5e1]">(P)</span>
            </button>
          </div>
        </div>
        )}

        {/* Minimap Quick Action Buttons: Thumbs-Up Emote (T) & Camera Lock (Y) */}
        <div className="pointer-events-auto absolute bottom-2 right-[190px] flex flex-col gap-1.5">
          {!hud?.isSpectator && (
          <button
            type="button"
            onClick={() => engineRef.current?.triggerEmote()}
            title="따봉 감정표현 (T)"
            className="flex h-8 w-8 items-center justify-center border border-[#3c3223] bg-[#07111ee6] text-sm hover:border-[#c8aa6e] cursor-pointer"
          >
            👍
          </button>
          )}
          <button
            type="button"
            onClick={() => engineRef.current?.toggleCamLock()}
            title={hud?.camLock ? '카메라 고정 해제 (Y)' : '카메라 고정 (Y)'}
            className={`flex h-8 w-8 items-center justify-center border text-xs font-bold cursor-pointer ${
              hud?.camLock
                ? 'border-[#c8aa6e] bg-[#16273be6] text-[#facc15]'
                : 'border-[#3c3223] bg-[#07111ee6] text-[#94a3b8] hover:border-[#c8aa6e]'
            }`}
          >
            {hud?.camLock ? '🔒' : '🔓'}
          </button>
        </div>

        {/* Bottom-Right Interactive Minimap */}
        <canvas
          ref={mmRef}
          width={180}
          height={180}
          className="pointer-events-auto absolute bottom-2 right-2 h-[180px] w-[180px] border-2 border-[#3c3223] bg-black"
        />
          </>
        )}

        {/* Authentic LoL Nexus Destruction Victory / Defeat Hextech Crest Overlay */}
        {hud?.matchEnding?.showBanner && (
          <div className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#030812]/55">
            <div
              className="relative flex flex-col items-center px-12 py-8 border-y-2 shadow-[0_20px_70px_rgba(0,0,0,0.92)]"
              style={{
                borderColor: hud.matchEnding.win ? '#38bdf8' : '#ef4444',
                background: hud.matchEnding.win
                  ? 'linear-gradient(180deg, rgba(8,26,48,0.94) 0%, rgba(5,14,28,0.96) 100%)'
                  : 'linear-gradient(180deg, rgba(46,10,16,0.94) 0%, rgba(20,6,10,0.96) 100%)',
              }}
            >
              {/* Top Ornate Hextech Crest SVG */}
              <svg viewBox="0 0 240 96" className="h-24 w-60 mb-2">
                <defs>
                  <linearGradient id="crestGold" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f5e6b3" />
                    <stop offset="50%" stopColor="#c8aa6e" />
                    <stop offset="100%" stopColor="#785a28" />
                  </linearGradient>
                  <linearGradient id="crestCore" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={hud.matchEnding.win ? '#7dd3fc' : '#fca5a5'} />
                    <stop offset="100%" stopColor={hud.matchEnding.win ? '#0284c7' : '#b91c1c'} />
                  </linearGradient>
                </defs>
                {/* Wing Silhouettes */}
                <path
                  d="M120 50 L28 24 L46 44 L16 44 L44 62 L84 62 Z"
                  fill="url(#crestCore)"
                  fillOpacity="0.28"
                  stroke="url(#crestGold)"
                  strokeWidth="2"
                />
                <path
                  d="M120 50 L212 24 L194 44 L224 44 L196 62 L156 62 Z"
                  fill="url(#crestCore)"
                  fillOpacity="0.28"
                  stroke="url(#crestGold)"
                  strokeWidth="2"
                />
                {/* Central Shield Crest */}
                <path
                  d="M120 8 L152 24 L146 66 L120 88 L94 66 L88 24 Z"
                  fill="#071220"
                  stroke="url(#crestGold)"
                  strokeWidth="3"
                />
                <polygon
                  points="120,20 138,44 120,74 102,44"
                  fill="url(#crestCore)"
                  stroke="#f8fafc"
                  strokeWidth="1.2"
                />
                <circle cx="120" cy="45" r="5" fill="#fef08a" />
              </svg>

              <div
                className="text-xs font-extrabold tracking-[0.42em] uppercase"
                style={{ color: hud.matchEnding.win ? '#7dd3fc' : '#fca5a5' }}
              >
                {hud.matchEnding.win ? 'VICTORY' : 'DEFEAT'}
              </div>
              <h1
                className="mt-1 text-5xl sm:text-6xl font-black tracking-[0.2em] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]"
                style={{ color: hud.matchEnding.win ? '#f0e6d2' : '#fecaca' }}
              >
                {hud.matchEnding.win ? '승 리' : '패 배'}
              </h1>
              <div className="mt-2.5 flex items-center gap-3 text-sm font-semibold text-[#cbd5e1] tabular-nums">
                <span className="text-[#60a5fa]">블루 {hud.score[0]}</span>
                <span className="text-[#64748b]">:</span>
                <span className="text-[#f87171]">{hud.score[1]} 레드</span>
                <span className="text-[#475569]">·</span>
                <span>
                  {(hud.t / 60) | 0}:{String((hud.t | 0) % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="mt-5 h-[1px] w-72 bg-gradient-to-r from-transparent via-[#c8aa6e] to-transparent" />

              <button
                type="button"
                onClick={() => engineRef.current?.finishMatchNow()}
                className="mt-5 border-2 border-[#c8aa6e] bg-gradient-to-b from-[#1a3347] to-[#0b1824] px-12 py-3 text-base font-extrabold tracking-widest text-[#f0e6d2] shadow-[0_0_24px_rgba(200,170,110,0.45)] hover:brightness-120 active:scale-95 transition cursor-pointer"
              >
                계속하기
              </button>
            </div>
          </div>
        )}

        {/* LoL Smart Ping Radial Wheel (Ctrl + Left-Click) */}
        {pingWheel && (
          <div
            className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2"
            style={{ left: pingWheel.x, top: pingWheel.y }}
          >
            <svg width="244" height="244" viewBox="0 0 244 244" className="overflow-visible">
              <defs>
                <radialGradient id="pingWheelBg" cx="50%" cy="50%" r="50%">
                  <stop offset="35%" stopColor="#050d17" stopOpacity="0.94" />
                  <stop offset="88%" stopColor="#091727" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#040912" stopOpacity="0.96" />
                </radialGradient>
              </defs>
              {/* Outer Ring Disc */}
              <circle cx="122" cy="122" r="110" fill="url(#pingWheelBg)" stroke="#c8aa6e" strokeWidth="2" />
              <circle cx="122" cy="122" r="114" fill="none" stroke="#3c3223" strokeWidth="1" />

              {/* 7 Radial Sectors */}
              {PING_WHEEL_SECTORS.map((kind, idx) => {
                const count = PING_WHEEL_SECTORS.length;
                const step = (Math.PI * 2) / count;
                const centerAngle = -Math.PI / 2 + idx * step;
                const a0 = centerAngle - step / 2;
                const a1 = centerAngle + step / 2;
                const rIn = 44;
                const rOut = 109;
                const x0 = 122 + Math.cos(a0) * rIn;
                const y0 = 122 + Math.sin(a0) * rIn;
                const x1 = 122 + Math.cos(a0) * rOut;
                const y1 = 122 + Math.sin(a0) * rOut;
                const x2 = 122 + Math.cos(a1) * rOut;
                const y2 = 122 + Math.sin(a1) * rOut;
                const x3 = 122 + Math.cos(a1) * rIn;
                const y3 = 122 + Math.sin(a1) * rIn;
                const d = `M ${x0.toFixed(1)} ${y0.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOut} ${rOut} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rIn} ${rIn} 0 0 0 ${x0.toFixed(1)} ${y0.toFixed(1)} Z`;

                const def = PING_DEFS[kind];
                const isSel = pingSelected === kind;
                const ix = 122 + Math.cos(centerAngle) * 78;
                const iy = 122 + Math.sin(centerAngle) * 78;

                return (
                  <g key={kind}>
                    <path
                      d={d}
                      fill={isSel ? def.color : 'rgba(12, 24, 40, 0.4)'}
                      fillOpacity={isSel ? 0.34 : 0.35}
                      stroke={isSel ? def.color : 'rgba(200, 170, 110, 0.25)'}
                      strokeWidth={isSel ? 2 : 1}
                    />
                    <g transform={`translate(${ix.toFixed(1)}, ${iy.toFixed(1)})`}>
                      {kind === 'danger' && (
                        <>
                          <path
                            d="M 0 -11 L 11 9 L -11 9 Z"
                            fill={isSel ? '#fef2f2' : 'none'}
                            fillOpacity={isSel ? 0.22 : 0}
                            stroke={def.color}
                            strokeWidth="2.4"
                            strokeLinejoin="round"
                          />
                          <line x1="0" y1="-4" x2="0" y2="3" stroke={def.color} strokeWidth="2.4" strokeLinecap="round" />
                          <circle cx="0" cy="6.4" r="1.4" fill={def.color} />
                        </>
                      )}
                      {kind === 'retreat' && (
                        <>
                          <path
                            d="M -9 3 A 9 9 0 1 1 5 9"
                            fill="none"
                            stroke={def.color}
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          />
                          <path
                            d="M -12 -2 L -9 5 L -3 1"
                            fill="none"
                            stroke={def.color}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      )}
                      {kind === 'omw' && (
                        <>
                          <path
                            d="M 0 -10 L 0 7 M -7 1 L 0 9 L 7 1"
                            fill="none"
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <line
                            x1="-6"
                            y1="-10"
                            x2="6"
                            y2="-10"
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                        </>
                      )}
                      {kind === 'attack' && (
                        <>
                          <path
                            d="M -8 8 L 8 -8 M 2 -8 L 8 -8 L 8 -2 M -8 -8 L 8 8 M -8 -2 L -8 -8 L -2 -8"
                            fill="none"
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      )}
                      {kind === 'assist' && (
                        <>
                          <line
                            x1="-6"
                            y1="-10"
                            x2="-6"
                            y2="10"
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          />
                          <path
                            d="M -5 -9 L 9 -4 L -5 2 Z"
                            fill={def.color}
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                        </>
                      )}
                      {kind === 'mia' && (
                        <text
                          x="0"
                          y="7"
                          textAnchor="middle"
                          fontSize="22"
                          fontWeight="900"
                          fill={isSel ? '#fef9c3' : def.color}
                        >
                          ?
                        </text>
                      )}
                      {kind === 'ward' && (
                        <>
                          <path
                            d="M -11 0 Q 0 -10 11 0 Q 0 10 -11 0 Z"
                            fill="none"
                            stroke={isSel ? '#ffffff' : def.color}
                            strokeWidth="2.3"
                          />
                          <circle cx="0" cy="0" r="3.8" fill={def.color} />
                        </>
                      )}
                    </g>
                  </g>
                );
              })}

              {/* Center Hub Circle */}
              <circle
                cx="122"
                cy="122"
                r="42"
                fill="#06101c"
                stroke={PING_DEFS[pingSelected].color}
                strokeWidth="2.5"
              />
              <circle cx="122" cy="122" r="38" fill="none" stroke="#c8aa6e" strokeWidth="1" strokeOpacity="0.65" />

              {/* Pointer Triangle toward Active Sector */}
              {pingSelected !== 'ping' &&
                (() => {
                  const sIdx = PING_WHEEL_SECTORS.indexOf(pingSelected);
                  if (sIdx < 0) return null;
                  const ang = -Math.PI / 2 + (sIdx * Math.PI * 2) / PING_WHEEL_SECTORS.length;
                  const deg = (ang * 180) / Math.PI + 90;
                  return (
                    <g transform={`translate(122, 122) rotate(${deg.toFixed(1)})`}>
                      <polygon points="0,-49 -6,-39 6,-39" fill={PING_DEFS[pingSelected].color} />
                    </g>
                  );
                })()}

              <text
                x="122"
                y="121"
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill={PING_DEFS[pingSelected].color}
              >
                {PING_DEFS[pingSelected].label}
              </text>
              <text x="122" y="138" textAnchor="middle" fontSize="9.5" fill="#94a3b8">
                {pingSelected === 'ping' ? '중앙 신호' : '놓아서 전송'}
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* TITLE SCREEN */}
      {screen === 'title' && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden"
          style={{ background: 'radial-gradient(ellipse at 25% 45%, #12324d, #060d1a 72%)' }}
        >
          {/* Top Bar (Authentic LoL Client Top-Left Play Button) */}
          <header className="relative z-20 flex h-14 items-center justify-between gap-8 border-b border-[#3c3223] bg-[#010a13] px-5">
            <div className="flex items-center gap-6">
              <span className="text-lg font-bold tracking-wider text-[#c8aa6e] whitespace-nowrap shrink-0">
                ⚔ AETHERIA
              </span>
              <button
                type="button"
                onClick={() => setScreen('lobby')}
                className="group relative flex items-center gap-2.5 border-2 border-[#c8aa6e] bg-gradient-to-r from-[#0a3240] via-[#0d2434] to-[#05131f] pl-2.5 pr-6 py-1.5 text-sm font-bold tracking-widest text-[#f0e6d2] shadow-[0_0_18px_rgba(14,165,196,0.28)] hover:border-[#f0e6d2] hover:from-[#124c60] hover:to-[#0d273b] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={{ clipPath: 'polygon(0 0, 92% 0, 100% 50%, 92% 100%, 0 100%)' }}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#c8aa6e] bg-[#071824] text-xs text-[#38bdf8] group-hover:text-[#f0e6d2]">
                  ▶
                </span>
                <span>게임 시작</span>
              </button>
              <nav className="hidden sm:flex items-center gap-6 text-sm">
                <button
                  type="button"
                  onClick={() => setScreen('title')}
                  className="border-b-2 border-[#c8aa6e] py-3.5 font-semibold text-[#f0e6d2] whitespace-nowrap shrink-0"
                >
                  홈
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(s => !s)}
                  className="py-3.5 text-[#a09b8c] hover:text-[#f0e6d2] whitespace-nowrap shrink-0"
                >
                  설정
                </button>
              </nav>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#94a3b8] whitespace-nowrap shrink-0">
              <button
                type="button"
                onClick={handleSaveHtmlFile}
                disabled={htmlSaveStatus === 'saving'}
                className={`border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  htmlSaveStatus === 'done'
                    ? 'border-[#4ade80] bg-[#064e3b] text-[#bbf7d0]'
                    : htmlSaveStatus === 'error'
                      ? 'border-[#f87171] bg-[#2b0f14] text-[#fecaca]'
                      : 'border-[#c8aa6e]/80 bg-[#1a160b] text-[#f0e6d2] hover:border-[#f0e6d2] hover:bg-[#2b2412]'
                }`}
              >
                {htmlSaveStatus === 'saving'
                  ? 'HTML 저장 중…'
                  : htmlSaveStatus === 'done'
                    ? '✓ AETHERIA_RIFT.html 저장됨'
                    : htmlSaveStatus === 'error'
                      ? '저장 실패 (다시 시도)'
                      : 'HTML 파일로 저장'}
              </button>
              <span className="hidden md:inline">소환사의 협곡 · 5v5</span>
            </div>
          </header>

          {/* Hero + Diagonal Champion Showcase */}
          <div className="relative flex flex-1 items-center">
            <div className="relative z-10 w-full max-w-md px-8 py-8">
              <h1 className="text-4xl font-bold leading-snug text-[#f0e6d2] text-balance">
                AETHERIA RIFT를 플레이하고
                <br />
                승리를 쟁취하세요
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#a09b8c]">
                질풍검 <b className="text-[#38bdf8]">야스오</b> · 쌍검 <b className="text-[#f43f5e]">요네</b> · 달의 분노{' '}
                <b className="text-[#c4b5fd]">다이에나</b> · 심해 작살 <b className="text-[#2dd4bf]">파이크</b> · 섬광{' '}
                <b className="text-[#10b981]">아칼리</b> · 강철의 망령 <b className="text-[#2dd4bf]">모데카이저</b> · 해방된 자{' '}
                <b className="text-[#a855f7]">사일러스</b> · 무자비한 폭풍 <b className="text-[#38bdf8]">볼리베어</b> · 비밀 병기{' '}
                <b className="text-[#4ade80]">자크</b> · 대검 <b className="text-[#60a5fa]">가렌</b>과 함께 협곡 전장을 지배하세요.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLobbyTab('online');
                    setScreen('lobby');
                  }}
                  className="border-2 border-[#38bdf8] bg-gradient-to-r from-[#0e394a] to-[#0a2336] px-6 py-2.5 text-sm font-bold text-[#f0e6d2] shadow-[0_0_16px_rgba(56,189,248,0.28)] hover:border-[#bae6fd] hover:from-[#15526b] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {roomState ? `친구 방 복귀 (${roomState.roomId})` : '친구와 함께하기 (온라인)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLobbyTab('solo');
                    setScreen('lobby');
                  }}
                  className="border border-[#c8aa6e]/70 bg-[#0b1826] px-5 py-2.5 text-sm font-semibold text-[#f0e6d2] hover:border-[#c8aa6e] cursor-pointer whitespace-nowrap shrink-0"
                >
                  혼자 플레이
                </button>
                <button
                  type="button"
                  onClick={() => setShowSettings(s => !s)}
                  className="border border-[#3c3223] bg-[#09121ee6] px-4 py-2.5 text-sm text-[#cbd5e1] hover:border-[#c8aa6e] cursor-pointer whitespace-nowrap shrink-0"
                >
                  환경 설정
                </button>
              </div>

              <div className="mt-9 grid grid-cols-2 gap-8 text-sm leading-relaxed text-[#a09b8c]">
                <div>
                  <b className="text-[#c8aa6e]">이동 · 공격</b>
                  <br />
                  우클릭 / A + 좌클릭
                </div>
                <div>
                  <b className="text-[#c8aa6e]">스킬 · 기타</b>
                  <br />Q W E R · 상점 P · 귀환 B
                </div>
              </div>

              {showSettings && (
                <div className="mt-6 border border-[#3c3223] bg-[#0a1424e6] p-4 text-sm leading-8">
                  <div className="flex items-center justify-between">
                    <span>볼륨</span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={vol}
                      onChange={e => {
                        const v = +e.target.value;
                        setVol(v);
                        audioRef.current.setVol(v);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span>그림자</span>
                    <select
                      value={shq}
                      onChange={e => setShq(+e.target.value)}
                      className="border border-[#5a6aa8] bg-[#16204a] px-2 py-0.5 text-white"
                    >
                      <option value={0}>끔</option>
                      <option value={1}>보통</option>
                      <option value={2}>높음</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>기본 카메라 줌</span>
                    <input
                      type="range"
                      min="0.6"
                      max="1.6"
                      step="0.05"
                      value={zoom0}
                      onChange={e => setZoom0(+e.target.value)}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#1e2d3b] pt-2">
                    <span>단독 HTML 게임 파일</span>
                    <button
                      type="button"
                      onClick={handleSaveHtmlFile}
                      disabled={htmlSaveStatus === 'saving'}
                      className="border border-[#c8aa6e]/80 bg-[#1a160b] px-3 py-1 text-xs font-bold text-[#f0e6d2] hover:bg-[#2b2412] cursor-pointer"
                    >
                      {htmlSaveStatus === 'done' ? '✓ 저장 완료' : 'AETHERIA_RIFT.html 저장'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Diagonal Champion Cards (Preview only; click 게임 시작 at top-left to enter match setup) */}
            <div className="hidden md:flex absolute right-0 top-0 bottom-0 w-[65%] overflow-hidden">
              {CHAMPS.map((c, idx) => (
                <div
                  key={c.id}
                  onClick={() => setSelChamp(idx)}
                  className={`diag-card cursor-pointer flex flex-col justify-end p-2.5 pl-5 ${
                    selChamp === idx ? 'active' : ''
                  }`}
                  style={{
                    background: `linear-gradient(170deg, ${c.accentHex}44, #060d1a 78%)`,
                  }}
                >
                  <div
                    className="mb-auto mt-6 h-[48vh] w-full overflow-hidden drop-shadow-[0_12px_24px_rgba(0,0,0,0.85)]"
                    dangerouslySetInnerHTML={{ __html: champSvg(c.id, '0 0 300 330') }}
                  />
                  <div className="text-[13px] font-bold leading-tight" style={{ color: c.accentHex }}>
                    {c.n} <span className="block text-[10px] font-normal text-[#cbd5e1]">{c.title}</span>
                  </div>
                  <div className="mt-1 text-[10px] text-[#cbd5e1] tabular-nums">
                    HP {c.hp} · AD {c.ad} · 방어 {c.ar}
                  </div>
                  <div className="mt-0.5 text-[9px] leading-tight text-[#94a3b8]">
                    {c.skills.map(s => `${s.key} ${s.name}`).join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* LOBBY SCREEN + ONLINE MULTIPLAYER ROOM + MATCH FOUND ACCEPT MODAL */}
      {screen === 'lobby' && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden"
          style={{ background: 'radial-gradient(ellipse at 50% 35%, #0e2835, #03070b 75%)' }}
        >
          {/* Lobby Top Bar */}
          <header className="flex h-14 items-center justify-between gap-4 border-b border-[#3c3223] bg-[#010a13]/95 px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setQueuing(false);
                  setMatchFound(false);
                  if (roomState) sendWs({ type: 'room:leave' });
                  setScreen('title');
                }}
                className="border border-[#3c3223] bg-[#091420] px-3 py-1 text-xs text-[#a09b8c] hover:border-[#c8aa6e] hover:text-[#f0e6d2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                ← 홈
              </button>
              <span className="text-sm font-bold tracking-wide text-[#f0e6d2] whitespace-nowrap">
                {roomState
                  ? `온라인 방 · ${roomState.roomId} · ${roomState.mode === 'coop' ? '협동전 (친구 vs AI)' : '내전 (5v5 커스텀)'}`
                  : '소환사의 협곡 · 일반 · 5대5 · 교차 선택'}
              </span>
            </div>

            {!roomState ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveHtmlFile}
                  disabled={htmlSaveStatus === 'saving'}
                  className={`border px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    htmlSaveStatus === 'done'
                      ? 'border-[#4ade80] bg-[#064e3b] text-[#bbf7d0]'
                      : 'border-[#c8aa6e]/70 bg-[#1a160b] text-[#f0e6d2] hover:bg-[#2b2412]'
                  }`}
                >
                  {htmlSaveStatus === 'saving'
                    ? '저장 중…'
                    : htmlSaveStatus === 'done'
                      ? '✓ HTML 저장됨'
                      : 'HTML 파일로 저장'}
                </button>
                <button
                  type="button"
                  disabled={queuing}
                  onClick={() => setLobbyTab('solo')}
                  className={`border px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    lobbyTab === 'solo'
                      ? 'border-[#c8aa6e] bg-[#241e0d] text-[#f0e6d2]'
                      : 'border-[#253545] bg-[#091420] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  혼자 플레이 (AI 대전)
                </button>
                <button
                  type="button"
                  disabled={queuing}
                  onClick={() => setLobbyTab('online')}
                  className={`border px-3 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    lobbyTab === 'online'
                      ? 'border-[#38bdf8] bg-[#0c2d3d] text-[#bae6fd]'
                      : 'border-[#253545] bg-[#091420] text-[#94a3b8] hover:text-white'
                  }`}
                >
                  친구와 함께하기 (온라인)
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-xs">
                <span className="text-[#7dd3fc] tabular-nums">
                  전투 {roomState.players.filter(p => p.team !== 2).length}/10 · 관전{' '}
                  {roomState.players.filter(p => p.team === 2).length}/{MAX_SPECTATORS}
                </span>
                <button
                  type="button"
                  onClick={() => sendWs({ type: 'room:leave' })}
                  className="border border-[#7f1d1d] bg-[#2a0c11] px-3 py-1 text-xs text-[#fecaca] hover:border-[#f87171] cursor-pointer whitespace-nowrap"
                >
                  방 나가기
                </button>
              </div>
            )}
          </header>

          {/* Main Content: Solo Lobby OR Online Create/Join OR Inside Room */}
          {!roomState && lobbyTab === 'solo' ? (
            <>
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-4 overflow-y-auto">
                <div className="grid w-full max-w-5xl grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left/Center: Player Role Crest Card */}
                  <div
                    className="lg:col-span-5 flex flex-col items-center gap-5 border-x-2 border-t border-[#7a6531] px-6 py-7"
                    style={{
                      background: 'linear-gradient(#1f3142, #0a1520 60%, #050a10)',
                      clipPath: 'polygon(0 0, 100% 0, 100% 92%, 50% 100%, 0 92%)',
                    }}
                  >
                    <div className="text-xs font-semibold tracking-widest text-[#c8aa6e]">내 포지션 선택</div>
                    <div
                      className="flex h-28 w-28 flex-col items-center justify-center gap-1 rounded-full border-4 border-[#c8a24a] shadow-[0_0_24px_rgba(56,189,248,0.35)]"
                      style={{ background: 'radial-gradient(circle, #143652, #07111e)' }}
                    >
                      <RoleEmblem roleIdx={lane} className="h-11 w-11" />
                      <span className="text-sm font-bold text-[#f0e6d2]">{ROLE_DEFS[lane].name}</span>
                    </div>

                    <div className="flex flex-wrap justify-center gap-2.5">
                      {ROLE_DEFS.map(r => (
                        <button
                          key={r.id}
                          type="button"
                          disabled={queuing}
                          onClick={() => {
                            setLane(r.idx);
                            setQueueExpiredMsg('');
                          }}
                          className={`lane-item relative w-16 cursor-pointer text-center text-xs ${
                            r.idx === lane ? 'active text-[#f0e6d2]' : 'text-[#94a3b8]'
                          } ${queuing ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          {r.isJungle && (
                            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#10b981]/70 bg-[#064e3b] px-1 py-0 text-[9px] font-bold text-[#6ee7b7]">
                              우선
                            </span>
                          )}
                          <div className="lane-diamond">
                            <div className="-rotate-45">
                              <RoleEmblem roleIdx={r.idx} className="h-5 w-5" />
                            </div>
                          </div>
                          <span className="font-semibold">{r.name}</span>
                        </button>
                      ))}
                    </div>
                    <div className="text-xs text-[#7dd3fc] text-center">
                      {lane === 1 ? (
                        <>
                          <b className="text-[#6ee7b7]">정글 우선 배정</b> 적용 · 선픽 우선권이 부여되며 협곡 상점에서 450G 정글 펫을 구매할 수 있습니다.
                        </>
                      ) : (
                        <>
                          선택한 <b className="text-[#f0e6d2]">{ROLE_DEFS[lane].fullName}</b> 외 나머지 4개 포지션은 아군·상대 팀에 자동 배정됩니다.
                        </>
                      )}
                    </div>
                  </div>

                  {/* Right: 5v5 Role Allocation Overview */}
                  <div className="lg:col-span-7 border border-[#3c3223] bg-[#07111ce6] p-5">
                    <div className="mb-3 flex items-center justify-between border-b border-[#1e2d3b] pb-2">
                      <span className="text-sm font-bold text-[#f0e6d2]">5대5 라인 배정 미리보기</span>
                      <span className="text-xs text-[#7dd3fc]">매칭 성사 시 블루 / 레드 진영 랜덤 배정</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-[#38bdf8] mb-1">우리 팀 (5명)</div>
                        {ROLE_DEFS.map(r => {
                          const isMe = r.idx === lane;
                          return (
                            <div
                              key={r.id}
                              className={`flex items-center justify-between border px-3 py-1.5 text-xs ${
                                isMe
                                  ? 'border-[#c8aa6e] bg-[#241e0d] text-[#f0e6d2]'
                                  : 'border-[#1d2c3a] bg-[#0b1622] text-[#94a3b8]'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <RoleEmblem roleIdx={r.idx} className="h-4 w-4" />
                                <span className="font-semibold">{r.fullName}</span>
                              </div>
                              <span className={isMe ? 'font-bold text-[#c8aa6e]' : 'text-[#64748b]'}>
                                {isMe ? '나 (플레이어)' : `${ALLY_BOT_NAMES[r.idx]} (AI)`}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-[#f87171] mb-1">상대 팀 (5명)</div>
                        {ROLE_DEFS.map(r => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between border border-[#2c191c] bg-[#130d12] px-3 py-1.5 text-xs text-[#cbd5e1]"
                          >
                            <div className="flex items-center gap-2">
                              <RoleEmblem roleIdx={r.idx} className="h-4 w-4" />
                              <span className="font-semibold">{r.fullName}</span>
                            </div>
                            <span className="text-[#f87171]">상대 AI</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {queueExpiredMsg && (
                      <div className="mt-3 border border-[#f59e0b]/40 bg-[#271b07] px-3 py-1.5 text-xs text-[#fcd34d]">
                        {queueExpiredMsg}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bottom Matchmaking Action Bar */}
              <footer className="flex h-16 items-center justify-center gap-3 border-t border-[#3c3223] bg-[#010a13]/95 px-6">
                <button
                  type="button"
                  onClick={() => {
                    setQueuing(false);
                    setMatchFound(false);
                    setScreen('title');
                  }}
                  className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#c8aa6e] bg-[#10161c] text-white hover:bg-[#1e293b] cursor-pointer"
                >
                  ✕
                </button>
                {queuing ? (
                  <div className="flex items-center gap-4 border-2 border-[#0e8aa6] bg-[#071c26] px-6 py-2">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#38bdf8]" />
                    <span className="text-sm font-bold text-[#7dd3fc] tabular-nums">
                      대전 찾는 중… 0:{String(queueElapsed).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setQueuing(false);
                        setMatchFound(false);
                      }}
                      className="border border-[#475569] bg-[#101b27] px-3 py-1 text-xs text-[#cbd5e1] hover:border-[#f87171] hover:text-white cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setQueueExpiredMsg('');
                      setQueuing(true);
                    }}
                    className="h-11 w-64 border-2 border-[#0e8aa6] bg-gradient-to-r from-[#0e394a] to-[#0b2333] text-sm font-bold tracking-wider text-[#f0e6d2] shadow-[0_0_16px_rgba(14,165,196,0.3)] hover:border-[#38bdf8] hover:from-[#154f66] hover:to-[#103247] cursor-pointer whitespace-nowrap"
                    style={{ clipPath: 'polygon(0 0, 93% 0, 100% 50%, 93% 100%, 0 100%)' }}
                  >
                    대전 찾기
                  </button>
                )}
              </footer>
            </>
          ) : !roomState ? (
            /* ONLINE MULTI-QUEUE + OVERWATCH-STYLE CUSTOM ROOM LOBBY */
            <>
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-4 overflow-y-auto">
                <div className="w-full max-w-5xl space-y-4">
                  {/* Summoner Nickname & Trystero P2P Connection Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#3c3223] bg-[#07111ce6] px-5 py-3">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-bold text-[#c8aa6e]" htmlFor="online-nick">
                        내 소환사 닉네임
                      </label>
                      <input
                        id="online-nick"
                        maxLength={16}
                        value={nickName}
                        onChange={e => setNickName(e.target.value)}
                        placeholder="닉네임 입력"
                        className="w-48 border border-[#33465a] bg-[#050d17] px-3 py-1.5 text-xs text-[#f0e6d2] outline-none focus:border-[#38bdf8]"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          wsConnected
                            ? 'bg-[#4ade80]'
                            : netStatus === 'disconnected'
                              ? 'bg-[#f87171]'
                              : 'bg-[#f59e0b] animate-pulse'
                        }`}
                      />
                      <span
                        className={
                          wsConnected
                            ? 'text-[#86efac]'
                            : netStatus === 'disconnected'
                              ? 'text-[#fca5a5]'
                              : 'text-[#fcd34d]'
                        }
                      >
                        {wsConnected
                          ? 'P2P · 릴레이 네트워크 준비됨 (WebRTC + WSS)'
                          : netStatus === 'reconnecting'
                            ? '네트워크 재연결 시도 중…'
                            : netStatus === 'disconnected'
                              ? '네트워크 오프라인'
                              : '네트워크 연결 중…'}
                      </span>
                    </div>
                  </div>

                  <div className="border border-[#23394d] bg-[#06121ee6] px-4 py-2 text-xs text-[#cbd5e1] leading-relaxed">
                    <span className="font-bold text-[#7dd3fc]">서버리스 멀티플레이 (WebRTC P2P + WSS 릴레이):</span>{' '}
                    Vercel 배포 링크·공유 주소·로컬 HTML 어디서든 <b className="text-[#f0e6d2]">빠른 멀티 큐</b>로 자동 매칭하거나,{' '}
                    <b className="text-[#f0e6d2]">방 코드</b>로 입장해 <b className="text-[#60a5fa]">블루</b> ·{' '}
                    <b className="text-[#f87171]">레드</b> · <b className="text-[#c084fc]">관전</b> 중 원하는 자리를 고르세요.
                  </div>

                  {transportInfo.joiningRoomId && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border border-[#38bdf8]/60 bg-[#082436] px-4 py-2 text-xs text-[#bae6fd]">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 animate-pulse rounded-full bg-[#38bdf8]" />
                        <span>
                          방 코드 <b className="text-[#f0e6d2]">{transportInfo.joiningRoomId}</b> 에 연결하는 중입니다…
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => netClientRef.current?.cancelJoinRoom()}
                        className="border border-[#f87171]/60 bg-[#2b0f14] px-2.5 py-1 text-[11px] font-bold text-[#fecaca] hover:bg-[#45141c] cursor-pointer"
                      >
                        입장 취소
                      </button>
                    </div>
                  )}

                  {/* Open-Source Trystero Multi-Queue Panel */}
                  <div className="border border-[#0e8aa6]/60 bg-[#061724f0] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[#7dd3fc]">빠른 멀티 큐 (자동 매칭)</h3>
                          <span className="border border-[#0e8aa6]/50 bg-[#082436] px-2 py-0.5 text-[10px] font-bold text-[#bae6fd]">
                            trystero P2P
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#94a3b8]">
                          대기열에 참가한 다른 플레이어를 자동으로 찾아 방을 생성하고 연결합니다.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center border border-[#24394c] bg-[#040c14] p-0.5 text-[11px]">
                          <button
                            type="button"
                            disabled={quickQueue.queued}
                            onClick={() => setCreateMode('coop')}
                            className={`px-2.5 py-1 cursor-pointer disabled:opacity-60 ${
                              createMode === 'coop' ? 'bg-[#0e394a] font-bold text-[#7dd3fc]' : 'text-[#94a3b8]'
                            }`}
                          >
                            협동전 (vs AI)
                          </button>
                          <button
                            type="button"
                            disabled={quickQueue.queued}
                            onClick={() => setCreateMode('custom')}
                            className={`px-2.5 py-1 cursor-pointer disabled:opacity-60 ${
                              createMode === 'custom' ? 'bg-[#2a220d] font-bold text-[#fde68a]' : 'text-[#94a3b8]'
                            }`}
                          >
                            커스텀 5v5
                          </button>
                        </div>

                        {quickQueue.queued ? (
                          <>
                            <button
                              type="button"
                              onClick={() => netClientRef.current?.startQueueNow()}
                              className="border border-[#10b981] bg-[#064e3b] px-3 py-1.5 text-xs font-bold text-[#bbf7d0] hover:bg-[#065f46] cursor-pointer"
                            >
                              현재 인원으로 바로 시작
                            </button>
                            <button
                              type="button"
                              onClick={() => netClientRef.current?.leaveQuickQueue()}
                              className="border border-[#f87171]/70 bg-[#2b0f14] px-3 py-1.5 text-xs font-bold text-[#fecaca] hover:bg-[#45141c] cursor-pointer"
                            >
                              대기 취소
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setRoomError('');
                              netClientRef.current?.joinQuickQueue(createMode, lane);
                            }}
                            className="border-2 border-[#38bdf8] bg-gradient-to-r from-[#0e394a] to-[#0b2333] px-5 py-1.5 text-xs font-bold text-[#f0e6d2] hover:border-[#bae6fd] cursor-pointer"
                          >
                            빠른 멀티 큐 시작
                          </button>
                        )}
                      </div>
                    </div>

                    {quickQueue.queued && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#163145] pt-2.5 text-xs">
                        <div className="flex items-center gap-2 text-[#7dd3fc] tabular-nums">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-[#38bdf8]" />
                          <span className="font-bold">
                            0:{String(quickQueue.elapsedSec).padStart(2, '0')}
                          </span>
                          <span>· {quickQueue.statusText}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {quickQueue.players.map(qp => (
                            <span
                              key={qp.clientId}
                              className={`border px-2 py-0.5 text-[11px] ${
                                qp.clientId === clientIdRef.current
                                  ? 'border-[#c8aa6e] bg-[#241e0d] text-[#fde68a]'
                                  : 'border-[#25496b] bg-[#0a1d2e] text-[#cbd5e1]'
                              }`}
                            >
                              {qp.name} ({ROLE_DEFS[qp.roleIdx]?.name ?? '미드'})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {roomError && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border border-[#f87171]/60 bg-[#2b0f14] px-4 py-2 text-xs font-semibold text-[#fecaca]">
                      <span>{roomError}</span>
                      {roomError.includes('찾을 수 없습니다') && extractRoomCode(joinCodeInput).length >= 3 && (
                        <button
                          type="button"
                          onClick={() => {
                            const code = extractRoomCode(joinCodeInput);
                            const safeTeam: RoomTeam =
                              createMode === 'coop' && createTeam === 1 ? 0 : createTeam;
                            setRoomError('');
                            sendWs({
                              type: 'room:create',
                              name: nickName.trim() || '소환사',
                              mode: createMode,
                              team: safeTeam,
                              roleIdx: safeTeam === 2 ? -1 : lane,
                              roomId: code,
                            });
                          }}
                          className="border border-[#38bdf8] bg-[#0e394a] px-2.5 py-1 text-[11px] font-bold text-[#f0e6d2] hover:bg-[#165269] cursor-pointer"
                        >
                          코드 &apos;{extractRoomCode(joinCodeInput)}&apos; 방 새로 만들기
                        </button>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Overwatch-style Create Custom Room Card */}
                    <div className="flex flex-col justify-between border border-[#3c3223] bg-[#07111ce6] p-5">
                      <div>
                        <h3 className="text-base font-bold text-[#f0e6d2]">사용자 지정 방 만들기 (오버워치식)</h3>
                        <p className="mt-1 text-xs text-[#94a3b8]">
                          방 코드와 시작 진영(블루 · 레드 · 관전)을 정해 방을 엽니다.
                        </p>

                        <div className="mt-3 space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setCreateMode('custom');
                            }}
                            className={`w-full border p-2.5 text-left text-xs cursor-pointer ${
                              createMode === 'custom'
                                ? 'border-[#c8aa6e] bg-[#211c0c] text-[#f0e6d2]'
                                : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8] hover:border-[#3c4d5e]'
                            }`}
                          >
                            <div className="font-bold text-[#facc15]">커스텀 5v5 (블루 vs 레드 vs 관전)</div>
                            <div className="mt-0.5 text-[11px] text-[#94a3b8]">
                              방 로비에서 블루·레드·관전석을 자유롭게 오가며 AI 채우기를 끄고 켤 수 있습니다.
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCreateMode('coop');
                              if (createTeam === 1) setCreateTeam(0);
                            }}
                            className={`w-full border p-2.5 text-left text-xs cursor-pointer ${
                              createMode === 'coop'
                                ? 'border-[#38bdf8] bg-[#0b2738] text-[#f0e6d2]'
                                : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8] hover:border-[#3c4d5e]'
                            }`}
                          >
                            <div className="font-bold text-[#7dd3fc]">협동전 · 블루 팀 vs 5 AI</div>
                            <div className="mt-0.5 text-[11px] text-[#94a3b8]">
                              플레이어는 블루 팀 또는 관전석에 참가해 AI 팀과 대결합니다.
                            </div>
                          </button>
                        </div>

                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <div className="mb-1 text-[11px] font-semibold text-[#cbd5e1]">방 코드 지정 (선택)</div>
                            <input
                              maxLength={10}
                              value={customRoomCodeInput}
                              onChange={e => setCustomRoomCodeInput(e.target.value.toUpperCase())}
                              placeholder="비워두면 자동 6자리"
                              className="w-full border border-[#33465a] bg-[#050d17] px-2.5 py-1.5 text-xs text-[#f0e6d2] outline-none focus:border-[#38bdf8]"
                            />
                          </div>
                          <div>
                            <div className="mb-1 text-[11px] font-semibold text-[#cbd5e1]">시작 팀 / 역할</div>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => setCreateTeam(0)}
                                className={`flex-1 border py-1.5 text-[11px] font-bold cursor-pointer ${
                                  createTeam === 0
                                    ? 'border-[#38bdf8] bg-[#0c2940] text-[#7dd3fc]'
                                    : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8]'
                                }`}
                              >
                                블루
                              </button>
                              <button
                                type="button"
                                disabled={createMode === 'coop'}
                                onClick={() => setCreateTeam(1)}
                                className={`flex-1 border py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-40 ${
                                  createTeam === 1
                                    ? 'border-[#f87171] bg-[#361016] text-[#fca5a5]'
                                    : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8]'
                                }`}
                              >
                                레드
                              </button>
                              <button
                                type="button"
                                onClick={() => setCreateTeam(2)}
                                className={`flex-1 border py-1.5 text-[11px] font-bold cursor-pointer ${
                                  createTeam === 2
                                    ? 'border-[#a855f7] bg-[#25103d] text-[#e9d5ff]'
                                    : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8]'
                                }`}
                              >
                                관전
                              </button>
                            </div>
                          </div>
                        </div>

                        {createTeam !== 2 && (
                          <div className="mt-3">
                            <div className="mb-1 text-[11px] font-semibold text-[#cbd5e1]">내 시작 포지션</div>
                            <div className="flex flex-wrap gap-1.5">
                              {ROLE_DEFS.map(r => (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => setLane(r.idx)}
                                  className={`flex items-center gap-1 border px-2.5 py-1 text-xs cursor-pointer ${
                                    lane === r.idx
                                      ? 'border-[#c8aa6e] bg-[#241e0d] text-[#f0e6d2]'
                                      : 'border-[#1f2e3d] bg-[#0a1420] text-[#94a3b8]'
                                  }`}
                                >
                                  <RoleEmblem roleIdx={r.idx} className="h-3.5 w-3.5" />
                                  <span>{r.name}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setRoomError('');
                          const code = extractRoomCode(customRoomCodeInput);
                          const safeTeam: RoomTeam =
                            createMode === 'coop' && createTeam === 1 ? 0 : createTeam;
                          sendWs({
                            type: 'room:create',
                            name: nickName.trim() || '소환사',
                            mode: createMode,
                            team: safeTeam,
                            roleIdx: safeTeam === 2 ? -1 : lane,
                            ...(code.length >= 3 ? { roomId: code } : {}),
                          });
                        }}
                        className="mt-4 h-11 w-full border-2 border-[#38bdf8] bg-gradient-to-r from-[#0e394a] to-[#0b2333] text-sm font-bold text-[#f0e6d2] hover:border-[#bae6fd] cursor-pointer"
                      >
                        방 만들기 및 코드 발급
                      </button>
                    </div>

                    {/* Join Room Card */}
                    <div className="flex flex-col justify-between border border-[#3c3223] bg-[#07111ce6] p-5">
                      <div>
                        <h3 className="text-base font-bold text-[#f0e6d2]">방 코드 / 초대 링크로 입장</h3>
                        <p className="mt-1 text-xs text-[#94a3b8]">
                          친구가 알려준 방 코드나 초대 URL을 입력해 입장한 뒤 블루 · 레드 · 관전 중 선택하세요.
                        </p>

                        <form
                          onSubmit={e => {
                            e.preventDefault();
                            const code = extractRoomCode(joinCodeInput);
                            if (!code) {
                              setRoomError('방 코드 또는 초대 링크를 입력해 주세요.');
                              return;
                            }
                            setRoomError('');
                            sendWs({
                              type: 'room:join',
                              roomId: code,
                              name: nickName.trim() || '소환사',
                            });
                          }}
                          className="mt-5 space-y-3"
                        >
                          <div>
                            <label className="mb-1.5 block text-[11px] font-semibold text-[#cbd5e1]" htmlFor="join-code">
                              방 코드 (3~10자) 또는 초대 URL
                            </label>
                            <input
                              id="join-code"
                              value={joinCodeInput}
                              onChange={e => setJoinCodeInput(e.target.value)}
                              placeholder="예: A7K9P2 또는 https://.../?room=A7K9P2"
                              className="w-full border border-[#33465a] bg-[#050d17] px-3 py-2.5 text-sm text-[#f0e6d2] outline-none focus:border-[#c8aa6e]"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={!joinCodeInput.trim() || Boolean(transportInfo.joiningRoomId)}
                            className="h-11 w-full border-2 border-[#c8aa6e] bg-gradient-to-r from-[#2b2311] to-[#17140a] text-sm font-bold text-[#f0e6d2] hover:brightness-115 disabled:opacity-50 cursor-pointer"
                          >
                            {transportInfo.joiningRoomId ? '방 연결 중…' : '방 입장하기'}
                          </button>
                        </form>
                      </div>

                      <div className="mt-5 border-t border-[#1e2d3b] pt-3 text-[11px] leading-relaxed text-[#94a3b8]">
                        • 이미 게임이 진행 중인 방에 들어가면 자동으로 <b className="text-[#e9d5ff]">관전자</b>로 관전할 수 있습니다.
                        <br />• 전투 슬롯 최대 10명(블루 5 + 레드 5) 및 관전석 최대 {MAX_SPECTATORS}명 지원
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <footer className="flex h-14 items-center justify-center border-t border-[#3c3223] bg-[#010a13]/95 px-6 text-xs text-[#94a3b8]">
                Vercel 서버리스 WebRTC 멀티플레이 (Trystero) · 빠른 멀티 큐 &amp; 오버워치식 커스텀 방 지원
              </footer>
            </>
          ) : (
            /* INSIDE OVERWATCH-STYLE CUSTOM ROOM LOBBY */
            <>
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-3 overflow-y-auto">
                <div className="w-full max-w-6xl space-y-3">
                  {/* Shareable Invite Link & Room Header Banner + Overwatch Host Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border border-[#38bdf8]/50 bg-[#071928f0] px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <div className="text-[10px] font-bold tracking-wider text-[#7dd3fc]">방 코드</div>
                        <div className="text-lg font-black tracking-widest text-[#f0e6d2] tabular-nums">
                          {roomState.roomId}
                        </div>
                      </div>
                      <div className="h-8 w-[1px] bg-[#1e3a52]" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#c8aa6e]">친구 초대 온라인 링크</div>
                        <div className="max-w-[260px] sm:max-w-[340px] truncate text-xs text-[#e2e8f0] select-all">
                          {inviteUrl}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInvite}
                        className={`border px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                          copiedInvite
                            ? 'border-[#4ade80] bg-[#064e3b] text-[#bbf7d0]'
                            : 'border-[#38bdf8] bg-[#0e394a] text-[#f0e6d2] hover:bg-[#165269]'
                        }`}
                      >
                        {copiedInvite ? '✓ 복사됨!' : '링크 복사'}
                      </button>
                      <span className="border border-[#10b981]/50 bg-[#052e22] px-2 py-1 text-[11px] font-semibold text-[#6ee7b7] tabular-nums">
                        접속 인원 {peerCount}명{peerCount > 0 ? ` (${transportInfo.mode === 'webrtc' ? '직접 P2P' : transportInfo.mode === 'hybrid' ? 'P2P+릴레이' : '릴레이'})` : ''}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isHost && (
                        <>
                          <div className="flex items-center border border-[#2c3c4c] bg-[#050d17] p-0.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => sendWs({ type: 'room:setMode', mode: 'coop' })}
                              className={`px-2 py-1 cursor-pointer ${
                                roomState.mode === 'coop' ? 'bg-[#0e394a] font-bold text-[#7dd3fc]' : 'text-[#94a3b8]'
                              }`}
                            >
                              협동전
                            </button>
                            <button
                              type="button"
                              onClick={() => sendWs({ type: 'room:setMode', mode: 'custom' })}
                              className={`px-2 py-1 cursor-pointer ${
                                roomState.mode === 'custom' ? 'bg-[#2a220d] font-bold text-[#fde68a]' : 'text-[#94a3b8]'
                              }`}
                            >
                              5v5 내전
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => sendWs({ type: 'room:toggleFillAi' })}
                            className={`border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
                              roomState.fillAi
                                ? 'border-[#38bdf8]/70 bg-[#0b2738] text-[#bae6fd]'
                                : 'border-[#475569] bg-[#0f172a] text-[#94a3b8]'
                            }`}
                          >
                            AI 채우기 {roomState.fillAi ? 'ON' : 'OFF'}
                          </button>
                          <button
                            type="button"
                            onClick={() => sendWs({ type: 'room:balanceTeams' })}
                            className="border border-[#c8aa6e]/70 bg-[#211b0c] px-2.5 py-1 text-[11px] font-bold text-[#fde68a] hover:brightness-115 cursor-pointer"
                          >
                            팀 자동 균형
                          </button>
                        </>
                      )}
                      <input
                        maxLength={16}
                        value={nickName}
                        onChange={e => setNickName(e.target.value)}
                        onBlur={() => {
                          if (nickName.trim()) sendWs({ type: 'room:setName', name: nickName.trim() });
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && nickName.trim()) {
                            sendWs({ type: 'room:setName', name: nickName.trim() });
                          }
                        }}
                        title="닉네임 변경 후 Enter"
                        className="w-28 border border-[#33465a] bg-[#050d17] px-2.5 py-1 text-xs text-[#f0e6d2] outline-none focus:border-[#c8aa6e]"
                      />
                    </div>
                  </div>

                  {roomError && (
                    <div className="border border-[#f87171]/60 bg-[#2b0f14] px-4 py-2 text-xs font-semibold text-[#fecaca]">
                      {roomError}
                    </div>
                  )}

                  {/* Overwatch 3-Panel Layout: Blue Team (5) · Red Team (5) · Spectators (4) + Chat */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#3c3223] bg-[#07111ce6] p-4">
                      {([0, 1] as const).map(teamIdx => {
                        const isBlue = teamIdx === 0;
                        const canSelectTeam = roomState.mode === 'custom' || isBlue;
                        return (
                          <div key={teamIdx} className="space-y-1.5">
                            <div
                              className={`mb-1 flex items-center justify-between text-xs font-bold ${
                                isBlue ? 'text-[#60a5fa]' : 'text-[#f87171]'
                              }`}
                            >
                              <span>{isBlue ? '블루 팀 (선공)' : '레드 팀 (후공)'}</span>
                              <span className="text-[10px] font-normal text-[#94a3b8]">
                                {canSelectTeam ? '빈 슬롯 클릭해 이동' : 'AI 전용 진영'}
                              </span>
                            </div>
                            {ROLE_DEFS.map(r => {
                              const occupant = roomState.players.find(
                                p => p.team === teamIdx && p.roleIdx === r.idx,
                              );
                              const isMe = occupant?.clientId === clientIdRef.current;
                              const isSlotHost = occupant?.clientId === roomState.hostId;
                              const clickable = canSelectTeam && !occupant;
                              return (
                                <div
                                  key={`${teamIdx}-${r.idx}`}
                                  className={`flex w-full items-center justify-between border px-2.5 py-2 text-xs transition-colors ${
                                    isMe
                                      ? 'border-[#c8aa6e] bg-[#241e0d] text-[#f0e6d2]'
                                      : occupant
                                        ? isBlue
                                          ? 'border-[#25496b] bg-[#0a1d2e] text-[#e2e8f0]'
                                          : 'border-[#5c232d] bg-[#1c0c11] text-[#e2e8f0]'
                                        : clickable
                                          ? 'border-[#1d2c3a] bg-[#09131e] text-[#94a3b8] hover:border-[#38bdf8] hover:text-white'
                                          : 'border-[#241619] bg-[#100a0c] text-[#64748b]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    disabled={!clickable}
                                    onClick={() => {
                                      if (clickable) {
                                        sendWs({ type: 'room:selectSlot', team: teamIdx, roleIdx: r.idx });
                                      }
                                    }}
                                    className={`flex flex-1 items-center gap-2 min-w-0 text-left ${
                                      clickable ? 'cursor-pointer' : 'cursor-default'
                                    }`}
                                  >
                                    <RoleEmblem roleIdx={r.idx} className="h-4 w-4 shrink-0" />
                                    <span className="font-semibold shrink-0">{r.name}</span>
                                    <span className="truncate text-[11px]">
                                      {occupant
                                        ? `${occupant.name}${isSlotHost ? ' 👑' : ''}${isMe ? ' (나)' : ''}`
                                        : `${(isBlue ? ALLY_BOT_NAMES : ENEMY_BOT_NAMES)[r.idx]} (AI 대기)`}
                                    </span>
                                  </button>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {occupant ? (
                                      <>
                                        <span
                                          className={`border px-1.5 py-0.5 text-[10px] font-bold ${
                                            isSlotHost
                                              ? 'border-[#c8aa6e]/70 bg-[#2a210d] text-[#fde68a]'
                                              : occupant.ready
                                                ? 'border-[#10b981]/60 bg-[#064e3b] text-[#6ee7b7]'
                                                : 'border-[#475569] bg-[#0f172a] text-[#94a3b8]'
                                          }`}
                                        >
                                          {isSlotHost ? '방장' : occupant.ready ? '준비 완료' : '대기 중'}
                                        </span>
                                        {isHost && !isSlotHost && (
                                          <button
                                            type="button"
                                            onClick={() => sendWs({ type: 'room:kickPlayer', targetClientId: occupant.clientId })}
                                            className="border border-[#7f1d1d] bg-[#2a0c11] px-1.5 py-0.5 text-[10px] text-[#fca5a5] hover:border-[#f87171] cursor-pointer"
                                          >
                                            추방
                                          </button>
                                        )}
                                      </>
                                    ) : (
                                      <span className="text-[10px] text-[#64748b]">
                                        {clickable ? '이동' : 'AI'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    {/* Right Column: Overwatch Spectator Bench + Room Chat */}
                    <div className="lg:col-span-4 flex flex-col justify-between gap-3">
                      <div className="border border-[#581c87]/70 bg-[#0c081ae6] p-3">
                        <div className="mb-2 flex items-center justify-between border-b border-[#2e1065] pb-1.5">
                          <span className="text-xs font-bold text-[#e9d5ff]">
                            👁 관전석 ({roomState.players.filter(p => p.team === 2).length}/{MAX_SPECTATORS})
                          </span>
                          {myRoomPlayer?.team !== 2 ? (
                            <button
                              type="button"
                              onClick={() => sendWs({ type: 'room:selectSlot', team: 2, roleIdx: -1 })}
                              className="border border-[#a855f7]/80 bg-[#2e1065] px-2.5 py-0.5 text-[11px] font-bold text-[#f3e8ff] hover:bg-[#4c1d95] cursor-pointer"
                            >
                              관전석으로 이동
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-[#c084fc]">관전 참여 중</span>
                          )}
                        </div>
                        <div className="space-y-1">
                          {Array.from({ length: MAX_SPECTATORS }).map((_, idx) => {
                            const spectators = roomState.players.filter(p => p.team === 2);
                            const spec = spectators[idx];
                            const isMe = spec?.clientId === clientIdRef.current;
                            const isSpecHost = spec?.clientId === roomState.hostId;
                            return (
                              <div
                                key={`spec-seat-${idx}`}
                                className={`flex items-center justify-between border px-2.5 py-1.5 text-xs ${
                                  isMe
                                    ? 'border-[#c084fc] bg-[#24113d] text-[#f3e8ff]'
                                    : spec
                                      ? 'border-[#3b1c63] bg-[#140b24] text-[#e2e8f0]'
                                      : 'border-[#1f1633] bg-[#080512] text-[#64748b]'
                                }`}
                              >
                                <span className="truncate">
                                  {spec
                                    ? `👁 ${spec.name}${isSpecHost ? ' 👑' : ''}${isMe ? ' (나)' : ''}`
                                    : `빈 관전석 ${idx + 1}`}
                                </span>
                                {spec && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className="border border-[#a855f7]/50 bg-[#1e0b36] px-1.5 py-0.5 text-[10px] font-bold text-[#d8b4fe]">
                                      {isSpecHost ? '방장 · 관전' : spec.ready ? '관전 준비' : '관전'}
                                    </span>
                                    {isHost && !isSpecHost && (
                                      <button
                                        type="button"
                                        onClick={() => sendWs({ type: 'room:kickPlayer', targetClientId: spec.clientId })}
                                        className="border border-[#7f1d1d] bg-[#2a0c11] px-1.5 py-0.5 text-[10px] text-[#fca5a5] hover:border-[#f87171] cursor-pointer"
                                      >
                                        추방
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between border border-[#3c3223] bg-[#060f19e6] p-3">
                        <div className="mb-2 border-b border-[#1e2d3b] pb-1.5 text-xs font-bold text-[#c8aa6e]">
                          방 채팅 · 실시간 알림
                        </div>
                        <div className="h-32 overflow-y-auto space-y-1 pr-1 text-xs leading-relaxed">
                          {roomState.chat.map(m => (
                            <div key={m.id} className={m.system ? 'text-[#7dd3fc]' : 'text-[#e2e8f0]'}>
                              {m.sender && <b className="text-[#c8aa6e]">{m.sender}: </b>}
                              {m.text}
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={e => {
                            e.preventDefault();
                            const t = chatInput.trim();
                            if (!t) return;
                            sendWs({ type: 'room:chat', text: t });
                            setChatInput('');
                          }}
                          className="mt-2 flex gap-1.5 border-t border-[#1e2d3b] pt-2"
                        >
                          <input
                            value={chatInput}
                            onChange={e => setChatInput(e.target.value)}
                            placeholder="친구들에게 메시지 보내기..."
                            className="flex-1 border border-[#2a3b4c] bg-[#040a11] px-2.5 py-1.5 text-xs text-[#e2e8f0] outline-none focus:border-[#38bdf8]"
                          />
                          <button
                            type="submit"
                            className="border border-[#38bdf8]/60 bg-[#0b2738] px-3 py-1.5 text-xs font-semibold text-[#bae6fd] hover:bg-[#123d56] cursor-pointer"
                          >
                            전송
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Room Action Bar */}
              <footer className="flex h-16 items-center justify-center gap-4 border-t border-[#3c3223] bg-[#010a13]/95 px-6">
                {isHost ? (
                  <>
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'room:startDraft' })}
                      className="h-11 px-10 border-2 border-[#0e8aa6] bg-gradient-to-r from-[#0e394a] to-[#0b2333] text-sm font-bold tracking-wider text-[#f0e6d2] shadow-[0_0_16px_rgba(14,165,196,0.3)] hover:border-[#38bdf8] hover:from-[#154f66] cursor-pointer whitespace-nowrap"
                    >
                      게임 시작 (챔피언 선택)
                    </button>
                    {roomState.players.some(p => p.clientId !== roomState.hostId && !p.ready) && (
                      <span className="hidden sm:inline text-xs text-[#fcd34d]">
                        모든 참가자가 &apos;준비 완료&apos;를 눌러야 시작할 수 있습니다.
                      </span>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendWs({ type: 'room:toggleReady' })}
                    className={`h-11 px-10 border-2 text-sm font-bold tracking-wider cursor-pointer whitespace-nowrap ${
                      myRoomPlayer?.ready
                        ? 'border-[#10b981] bg-[#064e3b] text-[#bbf7d0] hover:bg-[#065f46]'
                        : 'border-[#38bdf8] bg-[#0e394a] text-[#f0e6d2] hover:bg-[#154f66]'
                    }`}
                  >
                    {myRoomPlayer?.ready ? '준비 완료됨 (취소)' : '준비 완료'}
                  </button>
                )}
              </footer>
            </>
          )}

          {/* MATCH FOUND MODAL ("게임을 찾았습니다!") */}
          {matchFound && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#02070f]/82 backdrop-blur-xs">
              <div className="relative flex flex-col items-center">
                <div className="relative flex h-[360px] w-[360px] items-center justify-center">
                  {/* Outer thin gold bezel */}
                  <div className="absolute inset-0 rounded-full border border-[#c8aa6e]/55" />

                  {/* Inner Rift Backdrop */}
                  <div
                    className="relative flex h-[312px] w-[312px] flex-col items-center justify-center rounded-full border-2 border-[#1b4b63] px-6 text-center shadow-[inset_0_0_50px_rgba(3,10,18,0.95),0_0_40px_rgba(56,189,248,0.22)]"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, rgba(28,88,108,0.48), rgba(9,25,36,0.92) 60%, rgba(4,10,18,0.98) 100%)',
                    }}
                  >
                    <div className="mb-3 flex h-16 w-16 items-center justify-center border-2 border-[#c8aa6e] bg-[#071824] shadow-[0_0_18px_rgba(56,189,248,0.35)]">
                      <RoleEmblem roleIdx={lane} className="h-9 w-9" />
                    </div>
                    <h2 className="text-2xl font-bold tracking-wide text-[#f0e6d2] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                      게임을 찾았습니다!
                    </h2>
                    <p className="mt-1 text-xs text-[#94a3b8]">소환사의 협곡 · 일반 · 5대5</p>
                    <div className="mt-2 text-xs font-semibold text-[#7dd3fc]">
                      배정 포지션: {ROLE_DEFS[lane].fullName}
                    </div>
                    <div className="mt-3 flex items-center gap-1.5">
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-2 w-2 rounded-full ${
                            idx < 9
                              ? 'bg-[#38bdf8] shadow-[0_0_6px_#38bdf8]'
                              : 'border border-[#c8aa6e] bg-[#0b1824]'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-1.5 text-[11px] text-[#64748b] tabular-nums">
                      남은 시간 {Math.ceil(acceptTimer)}초
                    </div>
                  </div>

                  {/* Animated Electric Cyan Countdown Arc */}
                  <svg
                    viewBox="0 0 360 360"
                    className="pointer-events-none absolute inset-0 h-full w-full -rotate-90 drop-shadow-[0_0_12px_rgba(56,189,248,0.85)]"
                  >
                    <circle
                      cx="180"
                      cy="180"
                      r="164"
                      fill="none"
                      stroke="rgba(14,116,144,0.22)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="180"
                      cy="180"
                      r="164"
                      fill="none"
                      stroke="#67e8f9"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 164}
                      strokeDashoffset={(2 * Math.PI * 164) * (1 - Math.max(0, acceptTimer) / 12)}
                    />
                  </svg>
                </div>

                {/* Accept / Decline Buttons Overlapping Bottom Rim */}
                <div className="-mt-7 relative z-10 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => enterChampSelect(lane)}
                    className="h-11 w-48 border-2 border-[#38bdf8] bg-gradient-to-b from-[#0f3847] to-[#071e29] text-base font-bold tracking-wider text-[#f0e6d2] shadow-[0_0_24px_rgba(56,189,248,0.5)] hover:border-[#bae6fd] hover:from-[#165369] hover:to-[#0c2d3d] cursor-pointer"
                    style={{ clipPath: 'polygon(10% 0, 90% 0, 100% 50%, 90% 100%, 10% 100%, 0 50%)' }}
                  >
                    수락!
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMatchFound(false);
                      setQueuing(false);
                    }}
                    className="border border-[#475569] bg-[#0a131c] px-6 py-1 text-xs text-[#94a3b8] hover:border-[#c8aa6e] hover:text-white cursor-pointer"
                  >
                    거절
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5v5 SNAKE DRAFT CHAMPION SELECT SCREEN */}
      {screen === 'sel' && (
        <div
          className="fixed inset-0 z-20 flex flex-col justify-between overflow-hidden"
          style={{
            background:
              playerTeam === 0
                ? 'radial-gradient(ellipse at 50% 45%, #0c2334, #03070d 78%)'
                : 'radial-gradient(ellipse at 50% 45%, #26121b, #03070d 78%)',
          }}
        >
          {/* Top Header (Phase Title + Draft Progress Bar + Gold Countdown) */}
          <header className="relative z-10 flex flex-col items-center pt-2.5 pb-2 border-b border-[#2c281c] bg-[#040a12]/85">
            <div className="flex items-center gap-5">
              <div className="hidden sm:block h-[2px] w-24 bg-gradient-to-r from-transparent via-[#c8aa6e] to-[#38bdf8]" />
              <h2 className="text-xl font-bold tracking-wider text-[#f0e6d2]">
                {isSpectatorRole
                  ? finalPrep
                    ? '관전 중 · 잠시 후 협곡이 시작됩니다'
                    : '👁 관전자 모드 · 양 팀 챔피언 선택 관람 중'
                  : finalPrep
                    ? '최종 준비! 룬 · 주문 · 스킨을 확인하세요'
                    : playerLocked
                      ? '스킨을 선택해 주세요!'
                      : isPlayerTurn
                        ? '챔피언을 선택하세요!'
                        : '교차 선택 순서 대기 중…'}
              </h2>
              <div className="hidden sm:block h-[2px] w-24 bg-gradient-to-l from-transparent via-[#c8aa6e] to-[#38bdf8]" />
            </div>

            <div className="mt-1 flex items-center gap-4">
              <span
                className={`border px-2 py-0.5 text-[11px] font-bold ${
                  isSpectatorRole
                    ? 'border-[#a855f7]/70 bg-[#25103d] text-[#e9d5ff]'
                    : playerTeam === 0
                      ? 'border-[#38bdf8]/60 bg-[#0b2338] text-[#7dd3fc]'
                      : 'border-[#f87171]/60 bg-[#2e1017] text-[#fca5a5]'
                }`}
              >
                {isSpectatorRole
                  ? '👁 관전 중 (전체 시야)'
                  : playerTeam === 0
                    ? '내 진영: 블루 팀 (선공)'
                    : '내 진영: 레드 팀 (후공)'}
              </span>
              <div className="text-3xl font-bold text-[#f0e6d2] tabular-nums drop-shadow-[0_0_10px_rgba(200,170,110,0.45)]">
                {selTimer}
              </div>
              <span className="hidden md:inline text-[11px] text-[#94a3b8]">
                {finalPrep
                  ? '잠시 후 협곡에 입장합니다'
                  : `순서: 블루1 → 레드1·2 → 블루2·3 → 레드3·4 → 블루4·5 → 레드5`}
              </span>
            </div>
          </header>

          {/* 3-Column Champion Select Body (Blue Left · Center Grid/Showcase · Red Right) */}
          <div className="relative z-10 flex flex-1 min-h-0 overflow-hidden">
            {/* Left Column: Blue Team (Team 0) 5 Pick Slots + Lobby Chat */}
            <aside className="flex w-[285px] shrink-0 flex-col justify-between border-r border-[#2b2a22] bg-[#060e18e8] p-2.5">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#60a5fa]">
                    블루 팀 (선공) {!isSpectatorRole && playerTeam === 0 ? '· 우리 팀' : ''}
                  </span>
                  <span className="text-[#64748b]">1 → 2·3 → 4·5픽</span>
                </div>
                <div className="space-y-1.5">
                  {draftSlots[0].map(slot => {
                    const isEnemySlot = !isSpectatorRole && slot.team !== playerTeam;
                    const isActive =
                      !finalPrep &&
                      (DRAFT_PHASES[draftPhase] || []).some(([t, si]) => t === 0 && si === slot.slotIdx) &&
                      !slot.locked;
                    const displayChampIdx =
                      slot.champIdx !== null
                        ? slot.champIdx
                        : slot.isPlayer && isActive && selChamp >= 0
                          ? selChamp
                          : null;
                    const c = displayChampIdx !== null ? CHAMPS[displayChampIdx] : null;
                    const r = ROLE_DEFS[slot.roleIdx];
                    const slotSkin = slot.isPlayer ? selSkin : slot.skinIdx;
                    return (
                      <div
                        key={`blue-${slot.slotIdx}`}
                        className={`relative flex items-center gap-2 border p-1.5 transition-all ${
                          isActive
                            ? 'border-[#38bdf8] border-l-4 bg-gradient-to-r from-[#0e3952] to-[#0a1826] shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                            : slot.isPlayer
                              ? 'border-[#c8aa6e]/80 border-l-4 bg-[#171812]'
                              : 'border-[#1d2d3d] bg-[#0a1420]'
                        }`}
                      >
                        {/* D/F Spells mini stack (hidden on enemy team during Champ Select) */}
                        <div className="flex flex-col gap-0.5 shrink-0">
                          {[0, 1].map(spIdx => (
                            <div
                              key={spIdx}
                              className="flex h-4 w-4 items-center justify-center border border-[#334155] bg-[#07111e] text-[10px]"
                            >
                              {!isEnemySlot && (slot.locked || slot.isPlayer) ? SPELLS[slot.spells[spIdx]]?.i : ''}
                            </div>
                          ))}
                        </div>

                        {/* Circular Portrait */}
                        <div
                          className={`relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 bg-[#07111b] flex items-center justify-center ${
                            isActive
                              ? 'border-[#67e8f9] shadow-[0_0_10px_rgba(103,232,249,0.5)]'
                              : slot.locked
                                ? 'border-[#c8aa6e]'
                                : 'border-[#2b3f52]'
                          }`}
                        >
                          {c ? (
                            <div
                              className="h-full w-full"
                              dangerouslySetInnerHTML={{
                                __html: champSvg(c.id, '62 18 176 170', 'xMidYMid slice', slotSkin),
                              }}
                            />
                          ) : !isEnemySlot ? (
                            <RoleEmblem roleIdx={slot.roleIdx} className="h-5 w-5 opacity-55" />
                          ) : (
                            <span className="h-3 w-3 rounded-full border border-[#334155] bg-[#0c1824]" />
                          )}
                        </div>

                        {/* Role, Status / Champ Name & Summoner (Enemy lane completely hidden!) */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            {!isEnemySlot && <RoleEmblem roleIdx={slot.roleIdx} className="h-3 w-3 shrink-0" />}
                            <span
                              className={`truncate text-[11px] font-bold ${
                                isActive
                                  ? 'text-[#bae6fd]'
                                  : slot.locked
                                    ? 'text-[#f0e6d2]'
                                    : 'text-[#64748b]'
                              }`}
                            >
                              {isActive
                                ? '선택 중...'
                                : slot.locked && c
                                  ? c.n
                                  : '다음 차례에 선택'}
                            </span>
                          </div>
                          <div className="truncate text-[10px] text-[#94a3b8]">
                            {isEnemySlot ? `${slot.slotIdx + 1}번 소환사` : `${r.fullName} · ${slot.summonerName}`}
                          </div>
                        </div>

                        {isActive && (
                          <span className="pr-1 text-sm font-bold text-[#f0e6d2] tabular-nums">
                            {selTimer}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom-Left Lobby Chat */}
              <div className="mt-2 flex flex-col border border-[#1f2e3d] bg-[#040a11]">
                <div className="h-24 overflow-y-auto p-2 text-[11px] leading-relaxed space-y-0.5">
                  {chatLog.map((m, idx) => (
                    <div key={idx} className={m.system ? 'text-[#7f8c9a]' : 'text-[#e2e8f0]'}>
                      {m.sender && <b className="text-[#c8aa6e]">{m.sender}: </b>}
                      {m.text}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    const t = chatInput.trim();
                    if (!t) return;
                    if (roomState) {
                      sendWs({ type: 'room:chat', text: t });
                    } else {
                      setChatLog(prev => [...prev, { sender: '나', text: t }]);
                    }
                    setChatInput('');
                  }}
                  className="border-t border-[#1f2e3d] flex"
                >
                  <input
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="클릭하거나 Enter 키를 눌러 채팅"
                    className="w-full bg-transparent px-2 py-1.5 text-[11px] text-[#e2e8f0] outline-none placeholder:text-[#475569]"
                  />
                </form>
              </div>
            </aside>

            {/* Center Panel: Spectator Banner OR Picker Grid OR Locked-In Showcase */}
            <main className="relative flex flex-1 flex-col items-center justify-between px-4 py-3 overflow-hidden">
              {isSpectatorRole ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                  <div className="border border-[#a855f7]/60 bg-[#1a0b2ef0] px-8 py-6 max-w-md shadow-2xl">
                    <div className="text-xs font-extrabold tracking-widest text-[#d8b4fe]">
                      SPECTATOR MODE
                    </div>
                    <h3 className="mt-1 text-xl font-bold text-[#f0e6d2]">
                      👁 관전자 모드 — 챔피언 선택 관람 중
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#cbd5e1]">
                      블루 팀과 레드 팀의 실시간 챔피언 선택 과정을 양쪽 모두 확인하고 있습니다.
                      경기가 시작되면 자유 시점 카메라와 전체 시야로 관전할 수 있습니다.
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#94a3b8] tabular-nums">
                      <span>진행 단계 {Math.min(draftPhase + 1, DRAFT_PHASES.length)} / {DRAFT_PHASES.length}</span>
                      <span>·</span>
                      <span className="text-[#fde68a] font-bold">남은 시간 {selTimer}초</span>
                    </div>
                    {finalPrep && isHost && (
                      <button
                        type="button"
                        onClick={() => sendWs({ type: 'draft:launchNow' })}
                        className="mt-4 border-2 border-[#c8aa6e] bg-[#16273be6] px-6 py-2 text-xs font-bold text-[#f0e6d2] hover:brightness-115 cursor-pointer"
                      >
                        지금 협곡으로 출발 ({selTimer}초)
                      </button>
                    )}
                  </div>
                </div>
              ) : !playerLocked ? (
                <>
                  {/* Role Filter Tabs + Difficulty + Search */}
                  <div className="relative z-10 flex w-full max-w-[680px] flex-wrap items-center justify-between gap-2 border-b border-[#25313e] pb-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setChampRoleFilter(-1)}
                        title="전체"
                        className={`flex items-center gap-1 border px-2 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                          champRoleFilter === -1
                            ? 'border-[#c8aa6e] bg-[#241f10] text-[#f0e6d2]'
                            : 'border-[#253545] bg-[#0a1521] text-[#94a3b8] hover:text-white'
                        }`}
                      >
                        <RoleEmblem roleIdx={-1} className="h-3.5 w-3.5" />
                        <span>전체</span>
                      </button>
                      {ROLE_DEFS.map(r => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setChampRoleFilter(r.idx)}
                          title={r.fullName}
                          className={`flex items-center gap-1 border px-2 py-1 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                            champRoleFilter === r.idx
                              ? 'border-[#c8aa6e] bg-[#241f10] text-[#f0e6d2]'
                              : 'border-[#253545] bg-[#0a1521] text-[#94a3b8] hover:text-white'
                          }`}
                        >
                          <RoleEmblem roleIdx={r.idx} className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">{r.name}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        value={champSearch}
                        onChange={e => setChampSearch(e.target.value)}
                        placeholder="🔍 검색"
                        className="w-40 border border-[#2b3c4d] bg-[#08121d] px-2.5 py-1 text-xs text-white outline-none focus:border-[#c8aa6e]"
                      />
                    </div>
                  </div>

                  {/* Circular Gold Ring Ornament + Champion Portrait Grid */}
                  <div className="relative flex flex-1 w-full items-center justify-center overflow-y-auto py-3">
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[min(430px,54vh)] w-[min(430px,54vh)] rounded-full border border-[#c8aa6e]/35 shadow-[0_0_0_16px_rgba(10,20,32,0.45),0_0_0_17px_rgba(200,170,110,0.2)]" />

                    <div className="relative z-10 grid grid-cols-3 sm:grid-cols-4 gap-3 max-w-[540px]">
                      {filteredSelChamps.map(({ c, idx }) => {
                        const selected = selChamp === idx;
                        const takenByAlly = teamLockedChamps.has(idx);
                        const allySlot = draftSlots[playerTeam].find(s => !s.isPlayer && s.champIdx === idx);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            disabled={takenByAlly}
                            onClick={() => handleSelectChamp(idx)}
                            className={`group flex w-24 flex-col items-center gap-1 ${
                              takenByAlly
                                ? 'opacity-40 cursor-not-allowed text-[#64748b]'
                                : selected
                                  ? 'cursor-pointer text-[#f0e6d2]'
                                  : 'cursor-pointer text-[#94a3b8]'
                            }`}
                          >
                            <div
                              className={`relative h-20 w-20 overflow-hidden border-2 bg-[#0d1826] transition-all ${
                                selected
                                  ? 'border-[#f0e6d2] shadow-[0_0_16px_rgba(200,170,110,0.75)] scale-105'
                                  : 'border-[#33465a] brightness-85 group-hover:border-[#c8aa6e] group-hover:brightness-110'
                              }`}
                            >
                              <div
                                className="h-full w-full"
                                dangerouslySetInnerHTML={{ __html: champSvg(c.id, '62 18 176 170') }}
                              />
                              {allySlot && (
                                <span className="absolute top-0.5 right-0.5 bg-[#07111ccc] px-1 text-[9px] text-[#7dd3fc]">
                                  {ROLE_DEFS[allySlot.roleIdx].name}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold">{c.n}</span>
                          </button>
                        );
                      })}
                      {filteredSelChamps.length === 0 && (
                        <div className="col-span-4 py-10 text-center text-xs text-[#64748b]">
                          검색 조건에 맞는 챔피언이 없습니다.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Lock-In CTA */}
                  <div className="relative z-10 flex flex-col items-center gap-2 pt-1">
                    {activeChamp && (
                      <div className="text-xs text-[#a09b8c]">
                        {isPlayerTurn ? '선택됨: ' : '예비 선택: '}
                        <b className="text-[#f0e6d2]">{activeChamp.n}</b> · {activeChamp.title}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={!isPlayerTurn || teamLockedChamps.has(selChamp)}
                      onClick={() => confirmPlayerLockIn()}
                      className={`h-10 w-56 border-2 text-sm font-bold tracking-wider transition-all ${
                        isPlayerTurn && !teamLockedChamps.has(selChamp)
                          ? 'border-[#38bdf8] bg-gradient-to-b from-[#134e63] to-[#082230] text-[#f0e6d2] shadow-[0_0_22px_rgba(56,189,248,0.45)] hover:border-[#c8aa6e] hover:from-[#19637d] cursor-pointer'
                          : 'border-[#334155] bg-[#0b1521] text-[#64748b] cursor-not-allowed'
                      }`}
                      style={{ clipPath: 'polygon(8% 0, 92% 0, 100% 50%, 92% 100%, 8% 100%, 0 50%)' }}
                    >
                      {isPlayerTurn ? '챔피언 확정' : '내 차례 대기 중…'}
                    </button>
                  </div>
                </>
              ) : (
                /* CENTER LOCKED-IN SHOWCASE + SKIN CAROUSEL (Matches LoL Skin Select Screen) */
                <div className="relative flex flex-1 w-full flex-col items-center justify-center py-1">
                  {/* Tick-Marked Golden Circular Hextech Showcase */}
                  <div className="relative flex h-[min(325px,44vh)] w-[min(325px,44vh)] items-center justify-center">
                    {/* Lock-in shockwave burst rings */}
                    {lockBurstKey > 0 && (
                      <React.Fragment key={lockBurstKey}>
                        <div className="anim-lock-ring pointer-events-none absolute inset-0 rounded-full border-4 border-[#67e8f9] shadow-[0_0_32px_rgba(103,232,249,0.85)]" />
                        <div
                          className="anim-lock-flash pointer-events-none absolute inset-2 rounded-full"
                          style={{
                            background:
                              'radial-gradient(circle, rgba(200,245,255,0.65) 0%, rgba(200,170,110,0.35) 55%, transparent 75%)',
                          }}
                        />
                      </React.Fragment>
                    )}

                    {/* Outer Tick-Marked Gold Dial SVG (LoL Champ Select Ring) */}
                    <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 h-full w-full">
                      <circle
                        cx="200"
                        cy="200"
                        r="192"
                        fill="none"
                        stroke="rgba(200,170,110,0.42)"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx="200"
                        cy="200"
                        r="182"
                        fill="none"
                        stroke="#c8aa6e"
                        strokeWidth="2.5"
                        strokeDasharray="2 7.5"
                        opacity="0.7"
                      />
                      <circle cx="200" cy="200" r="174" fill="none" stroke="#c8aa6e" strokeWidth="2" />
                    </svg>

                    {/* Circular Champion Splash Portrait (renders selected skin!) */}
                    {(() => {
                      const activeSkin = activeChamp ? getChampSkin(activeChamp.id, selSkin) : null;
                      return (
                        <div
                          className="anim-portrait-in relative h-[85%] w-[85%] overflow-hidden rounded-full border-2 border-[#c8aa6e] shadow-[0_0_40px_rgba(14,165,196,0.32)]"
                          style={{
                            background: activeSkin
                              ? `radial-gradient(circle at 50% 35%, ${activeSkin.bgInner}, ${activeSkin.bgOuter} 78%)`
                              : '#050d17',
                          }}
                        >
                          {activeChamp && (
                            <div
                              key={`${activeChamp.id}-${selSkin}`}
                              className="h-full w-full scale-105"
                              dangerouslySetInnerHTML={{
                                __html: champSvg(activeChamp.id, '0 0 300 320', 'xMidYMid slice', selSkin),
                              }}
                            />
                          )}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#040a12] via-[#040a12]/70 to-transparent" />
                          {activeChamp && activeSkin && (
                            <div className="absolute inset-x-0 bottom-4 text-center">
                              <div className="text-xl font-extrabold tracking-widest text-[#f0e6d2] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                                {activeSkin.name}
                              </div>
                              <div className="text-[10px] font-medium text-[#c8aa6e]">
                                {activeChamp.n} · {ROLE_DEFS[lane].fullName}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* LoL Skin Carousel Selector (< [skins] >) */}
                  {activeChamp && (() => {
                    const skins = CHAMP_SKINS[activeChamp.id] ?? [];
                    return (
                      <div className="mt-2 flex flex-col items-center gap-2">
                        {/* Pagination Dots */}
                        <div className="flex items-center gap-1.5">
                          {skins.map((sk, skIdx) => (
                            <button
                              key={sk.id}
                              type="button"
                              title={sk.name}
                              onClick={() => handleSelectSkin(skIdx)}
                              className={`h-2 rounded-full transition-all cursor-pointer ${
                                skIdx === selSkin
                                  ? 'w-5 bg-[#c8aa6e] shadow-[0_0_8px_#c8aa6e]'
                                  : 'w-2 bg-[#334155] hover:bg-[#64748b]'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Horizontal Skin Strip with < > Chevrons */}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectSkin(selSkin - 1)}
                            className="flex h-12 w-8 items-center justify-center border border-[#3c3223] bg-[#081320]/90 text-lg font-bold text-[#c8aa6e] hover:border-[#c8aa6e] hover:text-white cursor-pointer"
                          >
                            ‹
                          </button>

                          <div className="flex items-center gap-2">
                            {skins.map((sk, skIdx) => {
                              const isCurrent = skIdx === selSkin;
                              return (
                                <button
                                  key={sk.id}
                                  type="button"
                                  onClick={() => handleSelectSkin(skIdx)}
                                  title={sk.name}
                                  className={`group relative overflow-hidden border-2 transition-all cursor-pointer ${
                                    isCurrent
                                      ? 'h-16 w-24 border-[#f0e6d2] shadow-[0_0_16px_rgba(200,170,110,0.65)] scale-105'
                                      : 'h-13 w-18 border-[#2b3b4b] opacity-65 hover:opacity-100 hover:border-[#c8aa6e]'
                                  }`}
                                >
                                  <div
                                    className="h-full w-full"
                                    dangerouslySetInnerHTML={{
                                      __html: champSvg(activeChamp.id, '25 8 250 240', 'xMidYMid slice', skIdx),
                                    }}
                                  />
                                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-1 py-0.5 text-center text-[9px] font-semibold text-[#f0e6d2] truncate">
                                    {sk.name.replace(activeChamp.n, '').trim() || '기본'}
                                  </div>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectSkin(selSkin + 1)}
                            className="flex h-12 w-8 items-center justify-center border border-[#3c3223] bg-[#081320]/90 text-lg font-bold text-[#c8aa6e] hover:border-[#c8aa6e] hover:text-white cursor-pointer"
                          >
                            ›
                          </button>
                        </div>

                        {/* Launch / Kit Summary */}
                        {finalPrep && (!roomState || isHost) && (
                          <button
                            type="button"
                            onClick={() => {
                              if (roomState) sendWs({ type: 'draft:launchNow' });
                              else enterLoadingScreen();
                            }}
                            className="mt-1 border border-[#c8aa6e] bg-[#11394a] px-6 py-1.5 text-xs font-bold text-[#f0e6d2] hover:bg-[#1a556e] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            지금 협곡으로 출발 ({selTimer}초)
                          </button>
                        )}
                        {finalPrep && roomState && !isHost && (
                          <div className="mt-1 text-xs font-semibold text-[#7dd3fc]">
                            잠시 후 협곡으로 출발합니다 ({selTimer}초)
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </main>

            {/* Right Column: Red Team (Team 1) 5 Pick Slots + Active Champion Details */}
            <aside className="hidden lg:flex w-[300px] shrink-0 flex-col border-l border-[#2b2a22] bg-[#060e18e8] p-2.5 overflow-y-auto">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#f87171]">
                  레드 팀 (후공) {!isSpectatorRole && playerTeam === 1 ? '· 우리 팀' : ''}
                </span>
                <span className="text-[#64748b]">1·2 → 3·4 → 5픽</span>
              </div>
              <div className="space-y-1.5">
                {draftSlots[1].map(slot => {
                  const isEnemySlot = !isSpectatorRole && slot.team !== playerTeam;
                  const isActive =
                    !finalPrep &&
                    (DRAFT_PHASES[draftPhase] || []).some(([t, si]) => t === 1 && si === slot.slotIdx) &&
                    !slot.locked;
                  const displayChampIdx =
                    slot.champIdx !== null
                      ? slot.champIdx
                      : slot.isPlayer && isActive && selChamp >= 0
                        ? selChamp
                        : null;
                  const c = displayChampIdx !== null ? CHAMPS[displayChampIdx] : null;
                  const r = ROLE_DEFS[slot.roleIdx];
                  const slotSkin = slot.isPlayer ? selSkin : slot.skinIdx;
                  return (
                    <div
                      key={`red-${slot.slotIdx}`}
                      className={`relative flex items-center justify-between gap-2 border p-1.5 transition-all ${
                        isActive
                          ? 'border-[#f87171] border-r-4 bg-gradient-to-l from-[#4a141c] to-[#140c12] shadow-[0_0_16px_rgba(248,113,113,0.28)]'
                          : slot.isPlayer
                            ? 'border-[#c8aa6e]/80 border-r-4 bg-[#1c1712]'
                            : 'border-[#2c1a1d] bg-[#120b0f]'
                      }`}
                    >
                      {isActive && (
                        <span className="pl-1 text-sm font-bold text-[#f0e6d2] tabular-nums">
                          {selTimer}
                        </span>
                      )}

                      <div className="min-w-0 flex-1 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <span
                            className={`truncate text-[11px] font-bold ${
                              isActive
                                ? 'text-[#fecaca]'
                                : slot.locked
                                  ? 'text-[#f1f5f9]'
                                  : 'text-[#64748b]'
                            }`}
                          >
                            {isActive
                              ? '선택 중...'
                              : slot.locked && c
                                ? c.n
                                : '다음 차례에 선택'}
                          </span>
                          {!isEnemySlot && <RoleEmblem roleIdx={slot.roleIdx} className="h-3 w-3 shrink-0" />}
                        </div>
                        <div className="truncate text-[10px] text-[#f87171]/80">
                          {isEnemySlot ? `${slot.slotIdx + 1}번 소환사` : `${slot.summonerName} · ${r.fullName}`}
                        </div>
                      </div>

                      <div
                        className={`relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 bg-[#140a0e] flex items-center justify-center ${
                          isActive
                            ? 'border-[#fda4af] shadow-[0_0_10px_rgba(253,164,175,0.5)]'
                            : slot.locked
                              ? 'border-[#f87171]'
                              : 'border-[#4b232a]'
                        }`}
                      >
                        {c ? (
                          <div
                            className="h-full w-full"
                            dangerouslySetInnerHTML={{
                              __html: champSvg(c.id, '62 18 176 170', 'xMidYMid slice', slotSkin),
                            }}
                          />
                        ) : !isEnemySlot ? (
                          <RoleEmblem roleIdx={slot.roleIdx} className="h-5 w-5 opacity-55" />
                        ) : (
                          <span className="h-3 w-3 rounded-full border border-[#4b232a] bg-[#1b0c10]" />
                        )}
                      </div>

                      {/* D/F Spells mini stack (hidden on enemy team during Champ Select) */}
                      <div className="flex flex-col gap-0.5 shrink-0">
                        {[0, 1].map(spIdx => (
                          <div
                            key={spIdx}
                            className="flex h-4 w-4 items-center justify-center border border-[#3d2328] bg-[#140b0e] text-[10px]"
                          >
                            {!isEnemySlot && (slot.locked || slot.isPlayer) ? SPELLS[slot.spells[spIdx]]?.i : ''}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeChamp && (
                <div className="mt-3 border-t border-[#2b2a22] pt-2.5 text-xs leading-relaxed text-[#cfc8b8]">
                  <div className="flex items-center gap-2.5">
                    <div className="h-11 w-11 shrink-0 overflow-hidden border border-[#c8aa6e] bg-[#0a1420]">
                      <div
                        className="h-full w-full"
                        dangerouslySetInnerHTML={{
                          __html: champSvg(activeChamp.id, '62 18 176 170', 'xMidYMid slice', selSkin),
                        }}
                      />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#c8aa6e]">{activeChamp.n}</div>
                      <div className="text-[11px] text-[#94a3b8]">{activeChamp.role}</div>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-[#94a3b8] tabular-nums">
                    HP {activeChamp.hp} · {activeChamp.resourceName} {activeChamp.mp} · AD {activeChamp.ad} · 방어{' '}
                    {activeChamp.ar} · 사거리 {activeChamp.rg}
                  </div>
                  <div className="mt-2 border-t border-[#1e2c3a] pt-1.5">
                    <b className="text-[#7dd3fc]">P · {activeChamp.passive.name}</b>
                    <p className="mt-0.5 text-[11px] text-[#94a3b8]">{activeChamp.passive.desc}</p>
                  </div>
                  <div className="mt-2 space-y-1">
                    {activeChamp.skills.map(s => (
                      <div key={s.key}>
                        <b className="text-[#f0e6d2]">
                          {s.key} · {s.name}
                        </b>
                        <div className="text-[11px] text-[#94a3b8]">{s.desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>

          {/* Bottom Bar: Selected Role, Runes, Spells & Match Info */}
          <footer className="relative z-10 flex h-14 items-center justify-between border-t border-[#2c281c] bg-[#030911]/95 px-4">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (roomState) {
                    if (isHost) sendWs({ type: 'room:returnLobby' });
                    else sendWs({ type: 'room:leave' });
                  } else {
                    setScreen('lobby');
                  }
                }}
                className="border border-[#3c4a5e] bg-[#0f1b2a] px-3 py-1.5 text-xs text-[#cbd5e1] hover:border-[#c8aa6e] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                {roomState ? (isHost ? '← 방 로비로' : '← 방 나가기') : '← 로비'}
              </button>
              {!isSpectatorRole && (
                <div className="hidden sm:flex items-center gap-1.5 border border-[#2b2a22] bg-[#08121d] px-2.5 py-1 text-xs text-[#c8aa6e]">
                  <RoleEmblem roleIdx={lane} className="h-4 w-4" />
                  <span>{ROLE_DEFS[lane]?.fullName}</span>
                </div>
              )}
            </div>

            {!isSpectatorRole ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSpellPickerSlot(null);
                    setRuneOpen(r => !r);
                  }}
                  className="border border-[#c8aa6e] bg-[#0b1624] px-3.5 py-1.5 text-xs text-[#f0e6d2] hover:bg-[#16283d] cursor-pointer whitespace-nowrap shrink-0"
                >
                  룬 설정 · {RUNES[rp.p].k[rp.k].split('|')[0]}
                </button>
                {[0, 1].map(slot => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setRuneOpen(false);
                      setSpellPickerSlot(spellPickerSlot === slot ? null : slot);
                    }}
                    title={SPELLS[spells[slot]].n}
                    className="relative flex h-9 w-9 items-center justify-center border border-[#c8aa6e] bg-[#0b1624] text-lg cursor-pointer"
                  >
                    {SPELLS[spells[slot]].i}
                    <small className="absolute right-0.5 bottom-0 text-[8px] font-bold text-[#facc15]">
                      {'DF'[slot]}
                    </small>
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs font-bold text-[#d8b4fe]">
                👁 관전자는 양 팀의 챔피언과 소환사 주문을 모두 볼 수 있습니다
              </div>
            )}

            <div className="hidden md:block text-right text-[11px] leading-tight text-[#94a3b8]">
              <div className="font-bold text-[#cbd5e1]">
                {isSpectatorRole
                  ? '5대5 교차 선택 · 관전자 모드'
                  : `5대5 교차 선택 · ${playerTeam === 0 ? '블루 진영' : '레드 진영'}`}
              </div>
              <div>소환사의 협곡</div>
            </div>
          </footer>

          {/* Summoner Spell Picker Modal */}
          {spellPickerSlot !== null && (
            <div className="fixed left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 border-2 border-[#5a6aa8] bg-[#0d162be6] p-4">
              <h3 className="mb-3 text-center text-base font-bold text-[#f0e6d2]">소환사 주문</h3>
              <div className="grid max-w-xl grid-cols-2 sm:grid-cols-3 gap-2">
                {SPELLS.map((sp, i) => (
                  <button
                    key={sp.n}
                    type="button"
                    onClick={() => {
                      const next: [number, number] = [...spells] as [number, number];
                      const other = 1 - spellPickerSlot;
                      if (next[other] === i) next[other] = next[spellPickerSlot];
                      next[spellPickerSlot] = i;
                      setSpells(next);
                      if (roomState) {
                        sendWs({ type: 'draft:spells', spells: next });
                      }
                      setSpellPickerSlot(null);
                    }}
                    className={`flex items-center gap-2 border p-2 text-left text-xs ${
                      spells.includes(i)
                        ? 'border-[#c8aa6e] bg-[#1c2842]'
                        : 'border-[#3c3223] bg-[#0a1420]'
                    }`}
                  >
                    <span className="text-2xl">{sp.i}</span>
                    <span>
                      <b className="block text-[#f0e6d2]">{sp.n}</b>
                      <small className="text-[#94a3b8]">
                        {sp.cd}초 · {sp.d}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => setSpellPickerSlot(null)}
                  className="border border-[#5a6aa8] bg-[#25305a] px-5 py-1.5 text-xs"
                >
                  닫기
                </button>
              </div>
            </div>
          )}

          {/* Rune Modal */}
          {runeOpen && (
            <div className="fixed left-1/2 top-1/2 z-30 w-[min(860px,94vw)] max-h-[88vh] overflow-auto -translate-x-1/2 -translate-y-1/2 border-2 border-[#c8aa6e] bg-[#0a1424f5] p-5">
              <h3 className="text-center text-base font-bold text-[#f0e6d2]">룬 설정</h3>
              <div className="my-4 flex flex-wrap justify-center gap-8">
                {/* Primary */}
                <div className="min-w-[260px]">
                  <h4 className="mb-2 text-center font-semibold text-[#c8aa6e]">주 룬</h4>
                  <div className="mb-3 flex flex-wrap justify-center gap-1.5">
                    {RUNES.map((rt, idx) => (
                      <button
                        key={rt.n}
                        type="button"
                        onClick={() =>
                          updateRuneProfile(prev => ({
                            ...prev,
                            p: idx,
                            k: 0,
                            r: [0, 0, 0],
                            s: prev.s === idx ? (idx + 1) % 5 : prev.s,
                          }))
                        }
                        style={{ borderColor: rt.c }}
                        className={`border-2 px-3 py-1 text-xs ${
                          rp.p === idx ? 'bg-[#2a2a14] text-white' : 'bg-[#0a1a24] text-[#94a3b8]'
                        }`}
                      >
                        {rt.n}
                      </button>
                    ))}
                  </div>
                  <div className="mb-3 flex justify-center gap-3">
                    {RUNES[rp.p].k.map((s, idx) => {
                      const name = s.split('|')[0];
                      return (
                        <button
                          key={name}
                          type="button"
                          title={`${name} (${runeLabel(s)})`}
                          onClick={() => updateRuneProfile(prev => ({ ...prev, k: idx }))}
                          className={`flex w-16 flex-col items-center text-[10px] ${
                            rp.k === idx ? 'text-[#f0e6d2]' : 'text-[#64748b] grayscale'
                          }`}
                        >
                          <span
                            style={{ borderColor: RUNES[rp.p].c, color: RUNES[rp.p].c }}
                            className="mb-1 flex h-12 w-12 items-center justify-center rounded-full border-2 bg-[#0a1420] text-lg font-bold"
                          >
                            {name[0]}
                          </span>
                          {name}
                        </button>
                      );
                    })}
                  </div>
                  {RUNES[rp.p].r.map((row, rIdx) => (
                    <div key={rIdx} className="mb-2 flex justify-center gap-3">
                      {row.map((s, idx) => {
                        const name = s.split('|')[0];
                        return (
                          <button
                            key={name}
                            type="button"
                            title={`${name} (${runeLabel(s)})`}
                            onClick={() =>
                              updateRuneProfile(prev => {
                                const nextR = [...prev.r];
                                nextR[rIdx] = idx;
                                return { ...prev, r: nextR };
                              })
                            }
                            className={`flex w-16 flex-col items-center text-[10px] ${
                              rp.r[rIdx] === idx ? 'text-[#f0e6d2]' : 'text-[#64748b] grayscale'
                            }`}
                          >
                            <span
                              style={{ borderColor: RUNES[rp.p].c, color: RUNES[rp.p].c }}
                              className="mb-1 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-[#0a1420] text-sm font-bold"
                            >
                              {name[0]}
                            </span>
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Secondary */}
                <div className="min-w-[260px]">
                  <h4 className="mb-2 text-center font-semibold text-[#c8aa6e]">보조 룬</h4>
                  <div className="mb-3 flex flex-wrap justify-center gap-1.5">
                    {RUNES.map((rt, idx) =>
                      idx === rp.p ? null : (
                        <button
                          key={rt.n}
                          type="button"
                          onClick={() =>
                            updateRuneProfile(prev => ({
                              ...prev,
                              s: idx,
                              sel: [[0, 0], [1, 0]],
                            }))
                          }
                          style={{ borderColor: rt.c }}
                          className={`border-2 px-3 py-1 text-xs ${
                            rp.s === idx ? 'bg-[#2a2a14] text-white' : 'bg-[#0a1a24] text-[#94a3b8]'
                          }`}
                        >
                          {rt.n}
                        </button>
                      ),
                    )}
                  </div>
                  {RUNES[rp.s].r.map((row, rIdx) => (
                    <div key={rIdx} className="mb-2 flex justify-center gap-3">
                      {row.map((s, idx) => {
                        const name = s.split('|')[0];
                        const on = rp.sel.some(a => a[0] === rIdx && a[1] === idx);
                        return (
                          <button
                            key={name}
                            type="button"
                            title={`${name} (${runeLabel(s)})`}
                            onClick={() =>
                              updateRuneProfile(prev => {
                                const nextSel: [number, number][] = prev.sel.map(x => [...x] as [number, number]);
                                const k = nextSel.findIndex(a => a[0] === rIdx);
                                if (k >= 0) nextSel[k] = [rIdx, idx];
                                else {
                                  nextSel.push([rIdx, idx]);
                                  if (nextSel.length > 2) nextSel.shift();
                                }
                                return { ...prev, sel: nextSel };
                              })
                            }
                            className={`flex w-16 flex-col items-center text-[10px] ${
                              on ? 'text-[#f0e6d2]' : 'text-[#64748b] grayscale'
                            }`}
                          >
                            <span
                              style={{ borderColor: RUNES[rp.s].c, color: RUNES[rp.s].c }}
                              className="mb-1 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-[#0a1420] text-sm font-bold"
                            >
                              {name[0]}
                            </span>
                            {name}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-center text-xs text-[#cfc8b8]">룬 보너스: {runeBonusSummary}</div>
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setRuneOpen(false)}
                  className="border border-[#c8aa6e] bg-[#1e293b] px-6 py-1.5 text-xs font-semibold"
                >
                  완료
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4-SECOND 5v5 PRE-GAME LOADING SCREEN */}
      {screen === 'load' && loadMatchData && (
        <div
          className="fixed inset-0 z-25 flex flex-col justify-between overflow-hidden px-4 py-3 sm:px-8 sm:py-4"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, #0d2130 0%, #06101a 55%, #02050a 100%)',
          }}
        >
          {/* Subtle Top Match Header */}
          <div className="flex items-center justify-between text-xs text-[#94a3b8]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#c8aa6e]">소환사의 협곡</span>
              <span>·</span>
              <span>일반 (교차 선택 5v5)</span>
            </div>
            <div className="font-semibold text-[#cbd5e1] tabular-nums">
              {loadMatchData.spectator ? (
                <span className="text-[#d8b4fe]">👁 관전자 모드 · 자유 시점</span>
              ) : loadMatchData.playerTeam === 0 ? (
                <span className="text-[#60a5fa]">블루 팀 진영 배정</span>
              ) : (
                <span className="text-[#f87171]">레드 팀 진영 배정</span>
              )}
            </div>
          </div>

          {/* Main 5v5 Card Grid + Center Divider */}
          <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center gap-2.5 py-2">
            {/* Top Row: Blue Team (Team 0) */}
            <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
              {loadMatchData.blueCards.map((card, i) => {
                const c = CHAMPS[card.champIdx] ?? CHAMPS[0];
                const priTree = RUNES[card.primaryTreeIdx] ?? RUNES[0];
                const secTree = RUNES[card.secondaryTreeIdx] ?? RUNES[1];
                const keystoneName = (priTree.k[card.keystoneIdx] || priTree.k[0]).split('|')[0];
                const cardPct = Math.min(100, Math.round(loadProgress * card.rateOffset));
                return (
                  <div
                    key={`load-b-${card.roleIdx}`}
                    style={{ animationDelay: `${i * 60}ms` }}
                    className={`anim-load-card relative flex h-[min(34vh,268px)] flex-col justify-between overflow-hidden border-2 bg-[#07111d] shadow-2xl ${
                      card.isPlayer
                        ? 'border-[#e6c35a] shadow-[0_0_24px_rgba(230,195,90,0.42)]'
                        : 'border-[#4a6278]/85'
                    }`}
                  >
                    {/* Top Team & Role Ribbon */}
                    <div className="relative z-10 flex items-center justify-between px-2 pt-1.5">
                      <span className="border border-[#38bdf8]/50 bg-[#07192ae6] px-1.5 py-0.5 text-[10px] font-bold text-[#7dd3fc]">
                        {ROLE_DEFS[card.roleIdx]?.name}
                      </span>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#c8aa6e]/80 bg-[#050d17e6]">
                        <RoleEmblem roleIdx={card.roleIdx} className="h-3.5 w-3.5" />
                      </div>
                    </div>

                    {/* Full-Card Champion Artwork (shows chosen skin!) */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `radial-gradient(circle at 50% 34%, ${getChampSkin(c.id, card.skinIdx).bgInner}, #050b14 78%)`,
                      }}
                    >
                      <div
                        className="h-full w-full scale-105"
                        dangerouslySetInnerHTML={{
                          __html: champSvg(c.id, '15 0 270 300', 'xMidYMid slice', card.skinIdx),
                        }}
                      />
                    </div>

                    {/* Bottom Info Scrim + Name + Runes/Spells + Progress % */}
                    <div className="relative z-10 mt-auto bg-gradient-to-t from-[#03070ef8] via-[#040a14e8] to-transparent px-2 pb-2 pt-8 text-center">
                      <div className="truncate text-xs sm:text-sm font-bold text-[#f0e6d2] drop-shadow">
                        {card.skinIdx > 0 ? getChampSkin(c.id, card.skinIdx).name : c.n}
                      </div>

                      {/* Spells + Keystone + Secondary Rune */}
                      <div className="mt-1.5 flex items-center justify-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                          {card.spells.map((spIdx, sI) => (
                            <span
                              key={sI}
                              title={SPELLS[spIdx]?.n}
                              className="flex h-5 w-5 items-center justify-center border border-[#475569] bg-[#0a1624] text-[11px]"
                            >
                              {SPELLS[spIdx]?.i}
                            </span>
                          ))}
                        </div>
                        <span
                          title={`${priTree.n} · ${keystoneName}`}
                          style={{ borderColor: priTree.c, color: priTree.c }}
                          className="flex h-6 w-6 items-center justify-center rounded-full border-2 bg-[#07111c] text-[10px] font-extrabold"
                        >
                          {keystoneName[0]}
                        </span>
                        <span
                          title={`보조: ${secTree.n}`}
                          style={{ borderColor: secTree.c, color: secTree.c }}
                          className="flex h-4 w-4 items-center justify-center rounded-full border bg-[#07111c] text-[8px] font-bold"
                        >
                          {secTree.n[0]}
                        </span>
                      </div>

                      {/* Summoner Name & Loading % */}
                      <div className="mt-1.5 flex items-center justify-between border-t border-[#1e2d3d] pt-1 text-[10px]">
                        <span
                          className={`truncate font-semibold ${
                            card.isPlayer ? 'text-[#facc15]' : 'text-[#94a3b8]'
                          }`}
                        >
                          {card.summonerName}
                        </span>
                        <span
                          className={`shrink-0 font-bold tabular-nums ${
                            cardPct >= 100 ? 'text-[#4ade80]' : 'text-[#38bdf8]'
                          }`}
                        >
                          {cardPct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Center Rift Tip & Progress Bar */}
            <div className="flex flex-col items-center justify-center gap-1.5 py-1 text-center">
              <div className="flex items-center gap-3">
                <div className="hidden sm:block h-[1px] w-24 bg-gradient-to-r from-transparent to-[#c8aa6e]/70" />
                <span className="text-xs font-bold tracking-widest text-[#c8aa6e]">
                  소환사의 협곡으로 이동 중... {Math.round(loadProgress)}%
                </span>
                <div className="hidden sm:block h-[1px] w-24 bg-gradient-to-l from-transparent to-[#c8aa6e]/70" />
              </div>
              <div className="h-1.5 w-[min(460px,80vw)] overflow-hidden border border-[#2a3b4c] bg-[#06101a]">
                <div
                  className="anim-load-shimmer h-full bg-gradient-to-r from-[#0ea5c4] via-[#facc15] to-[#38bdf8]"
                  style={{ width: `${Math.min(100, loadProgress)}%` }}
                />
              </div>
              <div className="max-w-2xl text-[11px] text-[#94a3b8]">{loadMatchData.tip}</div>
            </div>

            {/* Bottom Row: Red Team (Team 1) */}
            <div className="grid grid-cols-5 gap-2.5 sm:gap-3.5">
              {loadMatchData.redCards.map((card, i) => {
                const c = CHAMPS[card.champIdx] ?? CHAMPS[0];
                const priTree = RUNES[card.primaryTreeIdx] ?? RUNES[0];
                const secTree = RUNES[card.secondaryTreeIdx] ?? RUNES[1];
                const keystoneName = (priTree.k[card.keystoneIdx] || priTree.k[0]).split('|')[0];
                const cardPct = Math.min(100, Math.round(loadProgress * card.rateOffset));
                return (
                  <div
                    key={`load-r-${card.roleIdx}`}
                    style={{ animationDelay: `${(i + 5) * 55}ms` }}
                    className={`anim-load-card relative flex h-[min(34vh,268px)] flex-col justify-between overflow-hidden border-2 bg-[#11080c] shadow-2xl ${
                      card.isPlayer
                        ? 'border-[#e6c35a] shadow-[0_0_24px_rgba(230,195,90,0.42)]'
                        : 'border-[#6b343c]/85'
                    }`}
                  >
                    {/* Top Team & Role Ribbon */}
                    <div className="relative z-10 flex items-center justify-between px-2 pt-1.5">
                      <span className="border border-[#ef4444]/50 bg-[#260b11e6] px-1.5 py-0.5 text-[10px] font-bold text-[#fca5a5]">
                        {ROLE_DEFS[card.roleIdx]?.name}
                      </span>
                      <div className="flex h-6 w-6 items-center justify-center rounded-full border border-[#c8aa6e]/80 bg-[#14070be6]">
                        <RoleEmblem roleIdx={card.roleIdx} className="h-3.5 w-3.5" />
                      </div>
                    </div>

                    {/* Full-Card Champion Artwork (shows chosen skin!) */}
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `radial-gradient(circle at 50% 34%, ${getChampSkin(c.id, card.skinIdx).bgInner}, #0d0508 78%)`,
                      }}
                    >
                      <div
                        className="h-full w-full scale-105"
                        dangerouslySetInnerHTML={{
                          __html: champSvg(c.id, '15 0 270 300', 'xMidYMid slice', card.skinIdx),
                        }}
                      />
                    </div>

                    {/* Bottom Info Scrim + Name + Runes/Spells + Progress % */}
                    <div className="relative z-10 mt-auto bg-gradient-to-t from-[#080306f8] via-[#10060ae8] to-transparent px-2 pb-2 pt-8 text-center">
                      <div className="truncate text-xs sm:text-sm font-bold text-[#f0e6d2] drop-shadow">
                        {card.skinIdx > 0 ? getChampSkin(c.id, card.skinIdx).name : c.n}
                      </div>

                      <div className="mt-1.5 flex items-center justify-center gap-1.5">
                        <div className="flex items-center gap-0.5">
                          {card.spells.map((spIdx, sI) => (
                            <span
                              key={sI}
                              title={SPELLS[spIdx]?.n}
                              className="flex h-5 w-5 items-center justify-center border border-[#523036] bg-[#160a0e] text-[11px]"
                            >
                              {SPELLS[spIdx]?.i}
                            </span>
                          ))}
                        </div>
                        <span
                          title={`${priTree.n} · ${keystoneName}`}
                          style={{ borderColor: priTree.c, color: priTree.c }}
                          className="flex h-6 w-6 items-center justify-center rounded-full border-2 bg-[#14090d] text-[10px] font-extrabold"
                        >
                          {keystoneName[0]}
                        </span>
                        <span
                          title={`보조: ${secTree.n}`}
                          style={{ borderColor: secTree.c, color: secTree.c }}
                          className="flex h-4 w-4 items-center justify-center rounded-full border bg-[#14090d] text-[8px] font-bold"
                        >
                          {secTree.n[0]}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between border-t border-[#2e181d] pt-1 text-[10px]">
                        <span
                          className={`truncate font-semibold ${
                            card.isPlayer ? 'text-[#facc15]' : 'text-[#cbd5e1]'
                          }`}
                        >
                          {card.summonerName}
                        </span>
                        <span
                          className={`shrink-0 font-bold tabular-nums ${
                            cardPct >= 100 ? 'text-[#4ade80]' : 'text-[#f87171]'
                          }`}
                        >
                          {cardPct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* IN-GAME SHOP MODAL */}
      {screen === 'play' && shopOpen && (
        <div className="fixed left-1/2 top-[46%] z-30 w-[min(960px,96vw)] -translate-x-1/2 -translate-y-1/2 border-2 border-[#7a6531] bg-[#07141cf5]">
          <div className="relative flex justify-center gap-10 border-b border-[#1d3a44] px-10 pt-2">
            {['추천', '모든 아이템', '아이템 세트'].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => setShopTab(idx)}
                className={`border-b-2 px-4 py-2 text-xs font-semibold ${
                  shopTab === idx
                    ? 'border-[#0ea5c4] text-white'
                    : 'border-transparent text-[#a9c4c4]'
                }`}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShopOpen(false)}
              className="absolute right-2 top-2 border border-[#334155] bg-[#0a1e28] px-2.5 py-0.5 text-xs"
            >
              ✕
            </button>
          </div>

          <div className="flex max-h-[60vh] flex-col md:flex-row">
            <div className="flex-[1.6] overflow-auto border-r border-[#1d3a44] p-3">
              <input
                value={shopQuery}
                onChange={e => setShopQuery(e.target.value)}
                placeholder="검색하려면 입력"
                className="mb-2 w-full border border-[#1d3a44] bg-[#0a1e28] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#0ea5c4]"
              />
              <div className="mb-2 flex flex-wrap gap-1">
                {ITEM_CATS.map(([k, n]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setShopCat(k)}
                    className={`border px-2.5 py-1 text-xs ${
                      shopCat === k
                        ? 'border-[#c8aa6e] bg-[#2a2a14] text-white'
                        : 'border-[#2a4a56] bg-[#0a1e28] text-[#cbd5e1]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              {shopTab === 2 ? (
                <div className="space-y-2">
                  {SETS.map(s => (
                    <div
                      key={s.n}
                      className="flex flex-wrap items-center justify-between gap-2 border border-[#2a4a56] p-2.5 text-xs"
                    >
                      <div>
                        <b className="text-[#f0e6d2]">{s.n}</b> ·{' '}
                        <span className="text-[#94a3b8]">
                          {s.l.map(i => ITEMS[i]?.n).join(' → ')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => s.l.forEach(i => handleBuyItem(i, true))}
                        className="border border-[#0ea5c4] bg-[#0c2530] px-3 py-1 text-xs text-white"
                      >
                        세트 구매
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div>
                  {ITEM_TIERS.map(([tierName, tVal]) => {
                    const li = filteredShopItems.filter(i => ITEMS[i].t === tVal);
                    if (!li.length) return null;
                    return (
                      <div key={tierName}>
                        <div className="my-2 text-xs font-semibold text-[#a9c4c4]">{tierName}</div>
                        <div className="flex flex-wrap gap-2">
                          {li.map(i => {
                            const it = ITEMS[i];
                            const info = ItemSystem.getUpgradeInfo(hud?.items ?? [], i);
                            const hasDiscount = info.ownedSlots.length > 0 && info.effectiveCost < it.c;
                            const tooExpensive = !info.canFit || info.effectiveCost > (hud?.gold ?? 0);
                            return (
                              <button
                                key={i}
                                type="button"
                                title={`${it.n} - ${it.s}`}
                                onClick={() => setShopSel(i)}
                                onDoubleClick={() => handleBuyItem(i)}
                                className={`flex h-16 w-[58px] flex-col items-center justify-center border bg-[#0a1e28] text-xs text-[#d8c27a] ${
                                  shopSel === i
                                    ? 'border-[#c8aa6e] shadow-[0_0_8px_#c8aa6e88]'
                                    : hasDiscount
                                      ? 'border-[#22c55e]'
                                      : 'border-[#2a4a56]'
                                } ${tooExpensive ? 'opacity-45' : ''}`}
                              >
                                <span className="text-xl">{it.i}</span>
                                <small className="max-w-full truncate px-0.5 text-[10px] text-[#cbd5e1]">
                                  {it.n.slice(0, 5)}
                                </small>
                                <span
                                  className={`text-[10px] tabular-nums ${
                                    hasDiscount ? 'font-bold text-[#4ade80]' : ''
                                  }`}
                                >
                                  {info.effectiveCost}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {filteredShopItems.length === 0 && (
                    <div className="py-6 text-center text-xs text-[#64748b]">
                      표시할 아이템이 없습니다
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-auto p-3">
              <h4 className="mb-2 text-xs font-semibold text-[#a9c4c4]">내 인벤토리</h4>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {[0, 1, 2, 3, 4, 5].map(idx => {
                  const itemIdx = hud?.items[idx];
                  const it = itemIdx != null ? ITEMS[itemIdx] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setInvSel(idx)}
                      className={`flex h-14 w-12 flex-col items-center justify-center border bg-[#0a1e28] text-xs ${
                        invSel === idx ? 'border-[#c8aa6e]' : 'border-[#2a4a56]'
                      }`}
                    >
                      {it ? (
                        <>
                          <span className="text-lg">{it.i}</span>
                          <span className="text-[10px] text-[#d8c27a] tabular-nums">
                            {Math.round(it.c * 0.7)}
                          </span>
                        </>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="mb-3 min-h-[120px] border-y border-[#1d3a44] py-2 text-xs leading-relaxed">
                <div className="text-base font-bold text-[#f0e6d2]">
                  {selectedShopItem.i} {selectedShopItem.n}
                </div>
                <div className="mt-1 text-[#cbd5e1]">{selectedShopItem.s}</div>
                <div className="mt-1 font-semibold text-[#facc15] tabular-nums">
                  {selectedShopInfo.effectiveCost < selectedShopItem.c ? (
                    <>
                      조합 비용 {selectedShopInfo.effectiveCost} 골드{' '}
                      <span className="text-[11px] font-normal text-[#4ade80]">
                        (기본 {selectedShopItem.c}G · 하위템 -{selectedShopItem.c - selectedShopInfo.effectiveCost}G)
                      </span>
                    </>
                  ) : (
                    `${selectedShopItem.c} 골드`
                  )}
                </div>

                {/* Recipe Tree (조합식) */}
                {selectedShopItem.recipe && selectedShopItem.recipe.length > 0 && (
                  <div className="mt-2.5 border-t border-[#1d3a44] pt-2">
                    <div className="mb-1 text-[11px] font-semibold text-[#94a3b8]">하위 아이템 조합식</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(() => {
                        const rem: Record<string, number> = { ...selectedShopInfo.ownedCountById };
                        return selectedShopItem.recipe!.map((subId, rIdx) => {
                          const subIdx = ITEM_BY_ID[subId];
                          const subIt = ITEMS[subIdx];
                          if (!subIt) return null;
                          const owned = (rem[subId] || 0) > 0;
                          if (owned) rem[subId]--;
                          return (
                            <button
                              key={`${subId}-${rIdx}`}
                              type="button"
                              onClick={() => setShopSel(subIdx)}
                              onDoubleClick={() => handleBuyItem(subIdx)}
                              title={`${subIt.n} (${subIt.c}G)`}
                              className={`flex items-center gap-1 border px-2 py-1 text-[11px] ${
                                owned
                                  ? 'border-[#22c55e] bg-[#0d2b1e] text-[#86efac]'
                                  : 'border-[#2a4a56] bg-[#0a1e28] text-[#cbd5e1] hover:border-[#c8aa6e]'
                              }`}
                            >
                              <span>{subIt.i}</span>
                              <span>{subIt.n}</span>
                              <span className="text-[10px] text-[#d8c27a] tabular-nums">
                                {owned ? '보유' : `${subIt.c}G`}
                              </span>
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Builds Into (상위 아이템) */}
                {buildsIntoMap[selectedShopItem.id] && buildsIntoMap[selectedShopItem.id].length > 0 && (
                  <div className="mt-2.5 border-t border-[#1d3a44] pt-2">
                    <div className="mb-1 text-[11px] font-semibold text-[#94a3b8]">상위 아이템</div>
                    <div className="flex flex-wrap gap-1.5">
                      {buildsIntoMap[selectedShopItem.id].map(upIdx => {
                        const upIt = ITEMS[upIdx];
                        return (
                          <button
                            key={upIdx}
                            type="button"
                            onClick={() => setShopSel(upIdx)}
                            title={`${upIt.n} (${upIt.c}G)`}
                            className="flex items-center gap-1 border border-[#2a4a56] bg-[#0a1e28] px-2 py-0.5 text-[11px] text-[#e2e8f0] hover:border-[#c8aa6e]"
                          >
                            <span>{upIt.i}</span>
                            <span>{upIt.n}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {shopMsg && <div className="mt-1.5 text-[#f87171]">{shopMsg}</div>}
              </div>

              <button
                type="button"
                onClick={() => handleBuyItem(shopSel)}
                className="w-full border-2 border-[#0e8aa6] bg-[#0c2530] py-2 text-xs font-bold text-white hover:bg-[#12394a] tabular-nums"
              >
                {selectedShopInfo.effectiveCost < selectedShopItem.c
                  ? `조합 구매 (${selectedShopInfo.effectiveCost}G)`
                  : `구매 (${selectedShopInfo.effectiveCost}G)`}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-[#1d3a44] px-3 py-2 text-xs">
            <button
              type="button"
              onClick={handleSellItem}
              className="border border-[#5a6aa8] bg-[#25305a] px-4 py-1 text-white hover:bg-[#3a4a88]"
            >
              판매
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="border border-[#5a6aa8] bg-[#25305a] px-4 py-1 text-white hover:bg-[#3a4a88]"
            >
              되돌리기
            </button>
            <b className="ml-auto text-base text-[#facc15] tabular-nums">
              🪙 {Math.floor(hud?.gold ?? 0)}
            </b>
          </div>
        </div>
      )}

      {/* IN-GAME 5v5 TAB SCOREBOARD OVERLAY */}
      {screen === 'play' && tabOpen && hud && !hud.matchEnding && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#030812]/75 pointer-events-auto">
          <div className="w-[min(1120px,97vw)] max-h-[88vh] overflow-auto border-2 border-[#c8aa6e] bg-[#07111ef5] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-[#253445] pb-2">
              <div className="flex items-center gap-3 text-base font-bold tabular-nums">
                <span className="text-[#60a5fa]">블루 팀 {hud.score[0]}</span>
                <span className="text-[#64748b]">:</span>
                <span className="text-[#f87171]">{hud.score[1]} 레드 팀</span>
              </div>
              <div className="text-xs text-[#94a3b8] tabular-nums">
                소환사의 협곡 5v5 · {(hud.t / 60) | 0}:{String((hud.t | 0) % 60).padStart(2, '0')}
              </div>
              <button
                type="button"
                onClick={() => setTabOpen(false)}
                className="border border-[#334155] bg-[#0d1926] px-2.5 py-0.5 text-xs text-[#cbd5e1] hover:border-[#c8aa6e]"
              >
                닫기 (Tab)
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[0, 1].map(teamIdx => {
                const rows: HudRosterEntry[] = (hud.roster || [])
                  .filter(r => r.team === teamIdx)
                  .sort((a, b) => a.roleIdx - b.roleIdx);
                return (
                  <div key={teamIdx} className="space-y-1.5">
                    <div
                      className={`text-xs font-bold mb-1 ${
                        teamIdx === 0 ? 'text-[#60a5fa]' : 'text-[#f87171]'
                      }`}
                    >
                      {teamIdx === 0
                        ? `블루 팀${hud.isSpectator ? '' : hud.playerTeam === 0 ? ' (우리 팀)' : ' (상대 팀)'}`
                        : `레드 팀${hud.isSpectator ? '' : hud.playerTeam === 1 ? ' (우리 팀)' : ' (상대 팀)'}`}
                    </div>
                    {rows.map((entry, idx) => {
                      const pet = entry.petId ? JUNGLE_PETS[entry.petId] : null;
                      return (
                        <div
                          key={`${teamIdx}-${entry.roleIdx}-${idx}`}
                          className={`flex items-center justify-between gap-2 border px-2 py-1.5 text-xs tabular-nums ${
                            entry.isPlayer
                              ? 'border-[#c8aa6e] bg-[#211b0c]'
                              : 'border-[#1d2d3d] bg-[#0a1522]'
                          } ${!entry.alive ? 'opacity-65' : ''}`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <RoleEmblem roleIdx={entry.roleIdx} className="h-3.5 w-3.5 shrink-0" />
                            <div className="flex flex-col gap-0.5 shrink-0">
                              {[0, 1].map(sIdx => {
                                const sp = SPELLS[entry.spells?.[sIdx] ?? 0];
                                return (
                                  <span
                                    key={sIdx}
                                    title={sp?.n}
                                    className="flex h-3.5 w-3.5 items-center justify-center border border-[#2d3e50] bg-[#060e18] text-[8px]"
                                  >
                                    {sp?.i ?? ''}
                                  </span>
                                );
                              })}
                            </div>
                            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#c8aa6e] bg-[#09121e]">
                              <div
                                className="h-full w-full"
                                dangerouslySetInnerHTML={{
                                  __html: champSvg(entry.champId, '62 18 176 170', 'xMidYMid slice', entry.skinIdx),
                                }}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 truncate font-bold text-[#f0e6d2]">
                                <span className="truncate">
                                  {entry.champName}
                                  {entry.playerName && entry.playerName !== entry.champName ? ` · ${entry.playerName}` : ''}
                                  {entry.isPlayer ? ' (나)' : ''}
                                </span>
                                {pet && (
                                  <span
                                    title={`${pet.name} (${entry.petStacks}/40)`}
                                    style={{ borderColor: pet.hex, color: pet.hex }}
                                    className="shrink-0 border bg-[#06101a] px-1 text-[9px] font-bold"
                                  >
                                    {pet.shortName}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-[#94a3b8]">
                                Lv.{entry.lvl} · {ROLE_DEFS[entry.roleIdx]?.name ?? '미드'} ·{' '}
                                <span className="text-[#facc15]">🪙{entry.gold}</span>
                              </div>
                            </div>
                          </div>

                          {/* 6 Item Slots (shown for BOTH allies & enemies) */}
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-0.5">
                              {[0, 1, 2, 3, 4, 5].map(slotIdx => {
                                const itIdx = entry.items?.[slotIdx];
                                const item = itIdx != null ? ITEMS[itIdx] : null;
                                return (
                                  <div
                                    key={slotIdx}
                                    title={item ? `${item.n} (${item.s})` : '빈 슬롯'}
                                    className={`flex h-6 w-6 items-center justify-center border text-xs ${
                                      item
                                        ? 'border-[#4a5d73] bg-[#0d1c2c]'
                                        : 'border-[#182634] bg-[#050c14]'
                                    }`}
                                  >
                                    {item ? item.i : ''}
                                  </div>
                                );
                              })}
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="w-10 text-right font-semibold text-[#e2e8f0]">
                                {entry.kills}/{entry.deaths}
                              </span>
                              <span className="w-11 text-right text-[#94a3b8]">CS {entry.cs}</span>
                              <span
                                className={`w-9 text-right font-semibold ${
                                  entry.alive ? 'text-[#4ade80]' : 'text-[#f87171]'
                                }`}
                              >
                                {entry.alive ? '생존' : `${Math.ceil(entry.deadT)}초`}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {screen === 'play' && paused && !hud?.matchEnding && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#060d1ae6]">
          <h2 className="text-2xl font-bold text-[#f0e6d2]">일시정지</h2>
          <button
            type="button"
            onClick={() => {
              if (engineRef.current) engineRef.current.paused = false;
              setPaused(false);
            }}
            className="w-44 border border-[#c8aa6e] bg-[#16204a] py-2 text-sm text-white hover:bg-[#25305a]"
          >
            재개
          </button>
          <button
            type="button"
            onClick={() => {
              engineRef.current?.stopLoop();
              setPaused(false);
              setShopOpen(false);
              setTabOpen(false);
              if (roomState) sendWs({ type: 'room:leave' });
              setScreen('title');
            }}
            className="w-44 border border-[#5a6aa8] bg-[#101a28] py-2 text-sm text-white hover:bg-[#25305a]"
          >
            {roomState ? '방 나가기 (메인)' : '메인 화면'}
          </button>
        </div>
      )}

      {/* END SCREEN - AUTHENTIC LOL 5v5 POST-GAME MATCH SUMMARY */}
      {screen === 'end' && endStats && (() => {
        const roster = endStats.roster || [];
        const maxDmg = Math.max(1, ...roster.map(r => r.dmgToChamps || 0));
        const mvpEntry = roster.reduce<HudRosterEntry | null>((best, cur) => {
          const curScore =
            cur.kills * 3 +
            cur.assists * 1.5 -
            cur.deaths * 1.2 +
            (cur.dmgToChamps || 0) / 2400 +
            cur.cs / 35 +
            (cur.team === (endStats.win ? endStats.playerTeam : 1 - endStats.playerTeam) ? 2.5 : 0);
          if (!best) return cur;
          const bestScore =
            best.kills * 3 +
            best.assists * 1.5 -
            best.deaths * 1.2 +
            (best.dmgToChamps || 0) / 2400 +
            best.cs / 35 +
            (best.team === (endStats.win ? endStats.playerTeam : 1 - endStats.playerTeam) ? 2.5 : 0);
          return curScore > bestScore ? cur : best;
        }, null);
        const timeStr = `${(endStats.timeSec / 60) | 0}:${String(endStats.timeSec % 60).padStart(2, '0')}`;

        return (
          <div className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-[#050c17f7] px-4 py-5 text-[#e2e8f0]">
            {/* Top Match Result Header */}
            <div className="w-[min(1180px,98vw)] border-b border-[#3c3223] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-14 w-14 items-center justify-center border-2 rotate-45 ${
                      endStats.win
                        ? 'border-[#c8aa6e] bg-[#0a233d] shadow-[0_0_20px_rgba(56,189,248,0.35)]'
                        : 'border-[#c8aa6e] bg-[#300d14] shadow-[0_0_20px_rgba(239,68,68,0.35)]'
                    }`}
                  >
                    <span
                      className="-rotate-45 text-lg font-black"
                      style={{ color: endStats.win ? '#38bdf8' : '#f87171' }}
                    >
                      {endStats.win ? '승' : '패'}
                    </span>
                  </div>
                  <div>
                    <div
                      className="text-[11px] font-extrabold tracking-[0.3em] uppercase"
                      style={{ color: endStats.win ? '#7dd3fc' : '#fca5a5' }}
                    >
                      {endStats.win ? 'VICTORY · 소환사의 협곡' : 'DEFEAT · 소환사의 협곡'}
                    </div>
                    <h1
                      className="text-3xl sm:text-4xl font-black tracking-wider"
                      style={{ color: endStats.win ? '#f0e6d2' : '#fecaca' }}
                    >
                      {endStats.win ? '승리' : '패배'}
                    </h1>
                  </div>
                </div>

                {/* Match Summary Stats Ribbon */}
                <div className="flex flex-wrap items-center gap-5 border border-[#2c3a4b] bg-[#091422] px-5 py-2.5 text-xs tabular-nums">
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-[#94a3b8]">경기 시간</span>
                    <span className="text-sm font-bold text-[#f0e6d2]">{timeStr}</span>
                  </div>
                  <div className="h-7 w-[1px] bg-[#243447]" />
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-[#94a3b8]">총 킬 스코어</span>
                    <span className="text-sm font-bold">
                      <span className="text-[#60a5fa]">{endStats.score[0]}</span>
                      <span className="mx-1.5 text-[#64748b]">:</span>
                      <span className="text-[#f87171]">{endStats.score[1]}</span>
                    </span>
                  </div>
                  <div className="h-7 w-[1px] bg-[#243447]" />
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-[#94a3b8]">내 전적 (K/D/A)</span>
                    <span className="text-sm font-bold text-[#facc15]">
                      {endStats.kills} / {endStats.deaths} / {endStats.assists}
                    </span>
                  </div>
                  <div className="h-7 w-[1px] bg-[#243447]" />
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-[#94a3b8]">포탑 파괴</span>
                    <span className="text-sm font-bold">
                      <span className="text-[#60a5fa]">{endStats.teamTurrets?.[0] ?? 0}</span>
                      <span className="mx-1 text-[#64748b]">/</span>
                      <span className="text-[#f87171]">{endStats.teamTurrets?.[1] ?? 0}</span>
                    </span>
                  </div>
                  <div className="h-7 w-[1px] bg-[#243447]" />
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-[#94a3b8]">드래곤 처치</span>
                    <span className="text-sm font-bold">
                      <span className="text-[#60a5fa]">{endStats.dragons?.[0] ?? 0}</span>
                      <span className="mx-1 text-[#64748b]">/</span>
                      <span className="text-[#f87171]">{endStats.dragons?.[1] ?? 0}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5v5 Blue vs Red Scoreboard Tables */}
            <div className="my-4 w-[min(1180px,98vw)] space-y-4">
              {[0, 1].map(teamIdx => {
                const isBlue = teamIdx === 0;
                const isWinnerTeam = endStats.win
                  ? teamIdx === endStats.playerTeam
                  : teamIdx !== endStats.playerTeam;
                const rows = roster
                  .filter(r => r.team === teamIdx)
                  .sort((a, b) => a.roleIdx - b.roleIdx);
                const teamGold = rows.reduce((s, r) => s + r.gold, 0);
                const teamKills = rows.reduce((s, r) => s + r.kills, 0);

                return (
                  <div
                    key={teamIdx}
                    className={`border ${
                      isBlue ? 'border-[#264b73] bg-[#081526f2]' : 'border-[#5c232d] bg-[#1a0b11f2]'
                    }`}
                  >
                    {/* Team Section Banner */}
                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs font-bold tabular-nums ${
                        isBlue
                          ? 'border-[#1d3a59] bg-[#0b1f36] text-[#60a5fa]'
                          : 'border-[#4a1c24] bg-[#291017] text-[#f87171]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm">{isBlue ? '블루 팀' : '레드 팀'}</span>
                        <span className="border border-[#c8aa6e]/50 bg-[#06101c] px-2 py-0.5 text-[10px] text-[#f0e6d2]">
                          {isWinnerTeam ? '승리' : '패배'}
                        </span>
                        {teamIdx === endStats.playerTeam && (
                          <span className="text-[11px] text-[#c8aa6e]">· 우리 팀</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-[11px] text-[#cbd5e1]">
                        <span>킬 {teamKills}</span>
                        <span>포탑 {endStats.teamTurrets?.[teamIdx] ?? 0}</span>
                        <span>드래곤 {endStats.dragons?.[teamIdx] ?? 0}</span>
                        <span className="text-[#fde68a]">팀 골드 {teamGold.toLocaleString()}G</span>
                      </div>
                    </div>

                    {/* Table Column Header */}
                    <div className="hidden md:grid grid-cols-[minmax(220px,1.5fr)_90px_minmax(150px,1.1fr)_65px_80px_190px] items-center gap-2 border-b border-[#1c2b3b] px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                      <span>챔피언</span>
                      <span className="text-center">K / D / A</span>
                      <span>챔피언 피해량</span>
                      <span className="text-right">CS</span>
                      <span className="text-right">골드</span>
                      <span className="text-right">아이템</span>
                    </div>

                    {/* Team Players */}
                    <div className="divide-y divide-[#182534]">
                      {rows.map((entry, idx) => {
                        const pet = entry.petId ? JUNGLE_PETS[entry.petId] : null;
                        const dmgPct = Math.max(2, Math.round(((entry.dmgToChamps || 0) / maxDmg) * 100));
                        const isMvp =
                          mvpEntry !== null &&
                          mvpEntry.team === entry.team &&
                          mvpEntry.champId === entry.champId &&
                          mvpEntry.roleIdx === entry.roleIdx;

                        return (
                          <div
                            key={`${teamIdx}-${entry.roleIdx}-${idx}`}
                            className={`grid grid-cols-1 md:grid-cols-[minmax(220px,1.5fr)_90px_minmax(150px,1.1fr)_65px_80px_190px] items-center gap-2 px-4 py-2 text-xs tabular-nums ${
                              entry.isPlayer ? 'bg-[#211b0b]/80' : ''
                            }`}
                          >
                            {/* Champion + Role + Spells */}
                            <div className="flex items-center gap-2 min-w-0">
                              <RoleEmblem roleIdx={entry.roleIdx} className="h-4 w-4 shrink-0" />
                              <div className="flex flex-col gap-0.5 shrink-0">
                                {[0, 1].map(sIdx => {
                                  const sp = SPELLS[entry.spells?.[sIdx] ?? 0];
                                  return (
                                    <span
                                      key={sIdx}
                                      title={sp?.n}
                                      className="flex h-3.5 w-3.5 items-center justify-center border border-[#2d3e50] bg-[#060e18] text-[8px]"
                                    >
                                      {sp?.i ?? ''}
                                    </span>
                                  );
                                })}
                              </div>
                              <div className="relative h-9 w-9 shrink-0">
                                <div className="h-full w-full overflow-hidden rounded-full border-2 border-[#c8aa6e] bg-[#09121e]">
                                  <div
                                    className="h-full w-full"
                                    dangerouslySetInnerHTML={{
                                      __html: champSvg(entry.champId, '62 18 176 170', 'xMidYMid slice', entry.skinIdx),
                                    }}
                                  />
                                </div>
                                <span className="absolute -right-1 -bottom-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#c8aa6e] bg-[#07111e] px-1 text-[9px] font-bold text-[#f0e6d2]">
                                  {entry.lvl}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 truncate font-bold text-[#f0e6d2]">
                                  <span className="truncate">
                                    {entry.champName}
                                    {entry.playerName && entry.playerName !== entry.champName ? ` · ${entry.playerName}` : ''}
                                  </span>
                                  {entry.isPlayer && (
                                    <span className="shrink-0 border border-[#c8aa6e] bg-[#30240b] px-1 text-[9px] text-[#fde68a]">
                                      나
                                    </span>
                                  )}
                                  {isMvp && (
                                    <span className="shrink-0 border border-[#f59e0b] bg-[#382107] px-1 text-[9px] font-extrabold text-[#fef08a]">
                                      MVP
                                    </span>
                                  )}
                                  {pet && (
                                    <span
                                      title={`${pet.name} (${entry.petStacks}/40)`}
                                      style={{ borderColor: pet.hex, color: pet.hex }}
                                      className="shrink-0 border bg-[#06101a] px-1 text-[9px]"
                                    >
                                      {pet.shortName}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-[#94a3b8]">
                                  {ROLE_DEFS[entry.roleIdx]?.name ?? '미드'}
                                </div>
                              </div>
                            </div>

                            {/* K / D / A */}
                            <div className="text-center font-bold text-[#f1f5f9]">
                              {entry.kills} / <span className="text-[#f87171]">{entry.deaths}</span> / {entry.assists}
                            </div>

                            {/* Damage Dealt to Champions Bar */}
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#cbd5e1]">
                                  {(entry.dmgToChamps || 0).toLocaleString()}
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden border border-[#233242] bg-[#050b14]">
                                <div
                                  className="h-full"
                                  style={{
                                    width: `${dmgPct}%`,
                                    backgroundColor: isBlue ? '#38bdf8' : '#f87171',
                                  }}
                                />
                              </div>
                            </div>

                            {/* CS */}
                            <div className="text-right font-semibold text-[#cbd5e1]">{entry.cs}</div>

                            {/* Gold */}
                            <div className="text-right font-semibold text-[#fde68a]">
                              {entry.gold.toLocaleString()}
                            </div>

                            {/* 6 Items */}
                            <div className="flex items-center justify-end gap-1">
                              {[0, 1, 2, 3, 4, 5].map(slotIdx => {
                                const itIdx = entry.items?.[slotIdx];
                                const item = itIdx != null ? ITEMS[itIdx] : null;
                                return (
                                  <div
                                    key={slotIdx}
                                    title={item ? `${item.n} (${item.s})` : '빈 슬롯'}
                                    className={`flex h-7 w-7 items-center justify-center border text-sm ${
                                      item
                                        ? 'border-[#5a6c82] bg-[#0d1c2c]'
                                        : 'border-[#182634] bg-[#050c14]'
                                    }`}
                                  >
                                    {item ? item.i : ''}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Action Bar */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {roomState ? (
                <>
                  {isHost ? (
                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'room:returnLobby' })}
                      className="border-2 border-[#c8aa6e] bg-gradient-to-b from-[#17364a] to-[#0a1c28] px-8 py-2.5 text-sm font-extrabold tracking-wider text-[#f0e6d2] hover:brightness-120 cursor-pointer"
                    >
                      방 로비로 돌아가기 (재대결)
                    </button>
                  ) : (
                    <div className="border border-[#38bdf8]/40 bg-[#071928] px-6 py-2.5 text-xs font-semibold text-[#7dd3fc]">
                      방장이 로비로 복귀하면 함께 방으로 이동합니다.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      sendWs({ type: 'room:leave' });
                      setLobbyTab('online');
                      setScreen('lobby');
                    }}
                    className="border border-[#5a6aa8] bg-[#101a28] px-7 py-2.5 text-sm font-semibold text-[#cbd5e1] hover:border-[#c8aa6e] cursor-pointer"
                  >
                    방 나가기
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => enterChampSelect(lane)}
                    className="border-2 border-[#c8aa6e] bg-gradient-to-b from-[#17364a] to-[#0a1c28] px-10 py-2.5 text-sm font-extrabold tracking-wider text-[#f0e6d2] hover:brightness-120 cursor-pointer"
                  >
                    다시하기
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('lobby')}
                    className="border border-[#5a6aa8] bg-[#101a28] px-7 py-2.5 text-sm font-semibold text-[#cbd5e1] hover:border-[#c8aa6e] cursor-pointer"
                  >
                    로비로 이동
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
