import { joinRoom, type JsonValue, type MessageAction, type Room } from 'trystero';
import {
  MAX_SPECTATORS,
  type ClientToServerMsg,
  type NetGameEvent,
  type NetMatchSnapshot,
  type NetPlayerInput,
  type QuickQueuePlayer,
  type QuickQueueState,
  type RoomMode,
  type RoomState,
  type RoomTeam,
} from '../../shared/multiplayer';
import {
  advanceDraftPhaseIfReady,
  ALLY_BOT_NAMES,
  balanceRoomTeams,
  buildInitialDraftForRoom,
  CHAMP_IDS,
  createHostRoom,
  defaultRunesForChamp,
  DRAFT_PHASES,
  ENEMY_BOT_NAMES,
  findOpenCombatSlot,
  genRoomCode,
  type HostRoomMeta,
  joinOrReconnectPlayer,
  pickAiChampForRole,
  pushRoomChat,
  selectPlayerSlot,
  stepHostRoomTick,
} from './draftLogic';

const TRYSTERO_APP_ID = 'aetheria-rift-moba-v2';

export type NetConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface AetheriaNetCallbacks {
  getName: () => string;
  onStatusChange?: (status: NetConnectionStatus, reconnectAttempt: number) => void;
  onWelcome?: (clientId: string) => void;
  onRoomState?: (room: RoomState) => void;
  onRoomLeft?: () => void;
  onRoomError?: (message: string) => void;
  onPeerCountChange?: (peerCount: number) => void;
  onQuickQueueChange?: (state: QuickQueueState) => void;
  onGameInput?: (slotKey: string, input: NetPlayerInput) => void;
  onGameSnapshot?: (snap: NetMatchSnapshot) => void;
  onGameEvent?: (event: NetGameEvent) => void;
  onGameEnded?: (winTeam: number) => void;
}

type CtrlPacket =
  | { kind: 'peer_hello'; clientId: string; name: string }
  | { kind: 'join_req'; clientId: string; name: string; team?: RoomTeam; roleIdx?: number }
  | { kind: 'cmd'; fromClientId: string; msg: ClientToServerMsg }
  | { kind: 'state'; room: RoomState }
  | { kind: 'error'; message: string }
  | { kind: 'kicked' };

type InputPacket = {
  fromClientId: string;
  slotKey: string;
  input: NetPlayerInput;
};

type EndedPacket = {
  winTeam: number;
};

type QueuePacket =
  | { kind: 'q_beat'; player: QuickQueuePlayer }
  | { kind: 'q_leave'; clientId: string }
  | {
      kind: 'q_match';
      roomId: string;
      hostClientId: string;
      mode: RoomMode;
      assignments: { clientId: string; team: 0 | 1; roleIdx: number }[];
    };

export function extractRoomCodeFromInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.includes('://') || trimmed.includes('room=')) {
      const urlMatch = trimmed.match(/https?:\/\/[^\s]+/i);
      const targetStr = urlMatch ? urlMatch[0] : `https://a.local/${trimmed.replace(/^\//, '')}`;
      const url = new URL(targetStr);
      const code = url.searchParams.get('room');
      if (code) return code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
    }
  } catch {
    // fallback below
  }
  const match = trimmed.match(/room=([A-Za-z0-9_-]+)/i);
  if (match) return match[1].toUpperCase().slice(0, 12);
  const tokenMatch = trimmed.match(/\b([A-Za-z0-9]{4,12})\b/);
  if (tokenMatch && /\s/.test(trimmed)) {
    return tokenMatch[1].toUpperCase();
  }
  return trimmed.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12);
}

export function isDevPreviewOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.startsWith('ais-dev-');
}

export function getSharedAppOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

export function getRoomCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const raw = new URLSearchParams(window.location.search).get('room') || '';
  return extractRoomCodeFromInput(raw);
}

export function syncRoomCodeToUrl(roomId: string | null) {
  if (typeof window === 'undefined' || window.location.protocol === 'file:') return;
  try {
    const url = new URL(window.location.href);
    if (roomId) url.searchParams.set('room', roomId);
    else url.searchParams.delete('room');
    window.history.replaceState(null, '', url.toString());
  } catch {
    // ignore history errors
  }
}

export function buildRoomInviteUrl(baseUrl: string, roomId: string): string {
  const cleanBase = (baseUrl || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
  return `${cleanBase}/?room=${encodeURIComponent(roomId)}`;
}

function sendAction<T>(action: MessageAction<JsonValue> | null, payload: T, target?: string | string[] | null) {
  if (!action) return;
  try {
    const promise =
      target !== undefined
        ? action.send(payload as unknown as JsonValue, { target })
        : action.send(payload as unknown as JsonValue);
    void promise.catch(() => {});
  } catch {
    // ignore closed peer channel errors
  }
}

function cloneRoom(r: RoomState): RoomState {
  return JSON.parse(JSON.stringify(r)) as RoomState;
}

/**
 * Serverless P2P Multiplayer Client powered by Trystero (WebRTC + public Nostr signaling relays).
 * Works identically on Vercel static deployments, AI Studio preview links, localhost, and standalone HTML.
 */
export class AetheriaNetClient {
  readonly clientId: string;
  private callbacks: AetheriaNetCallbacks;
  private disposed = false;
  private status: NetConnectionStatus = 'connected';
  private pendingRoomJoin: string | null = null;

  // Custom / Matched Room P2P state
  private room: Room | null = null;
  private activeRoomId: string | null = null;
  private actCtrl: MessageAction<JsonValue> | null = null;
  private actInput: MessageAction<JsonValue> | null = null;
  private actSnap: MessageAction<JsonValue> | null = null;
  private actEvent: MessageAction<JsonValue> | null = null;
  private actEnded: MessageAction<JsonValue> | null = null;

  private peerToClient = new Map<string, string>();
  private clientToPeer = new Map<string, string>();
  private hostPeerId: string | null = null;

  private hostRoom: RoomState | null = null;
  private hostMeta: HostRoomMeta | null = null;
  private latestRoom: RoomState | null = null;
  private hostTickTimer: number | null = null;
  private joinTimeoutTimer: number | null = null;
  private joinRetryTimer: number | null = null;
  private pendingDesiredSlot: { team?: RoomTeam; roleIdx?: number } | null = null;

  // Multi-Queue Matchmaking P2P state
  private queueRoom: Room | null = null;
  private actQueue: MessageAction<JsonValue> | null = null;
  private queueMode: RoomMode = 'coop';
  private queueRoleIdx = 1;
  private queueJoinedAt = 0;
  private queued = false;
  private queueMatched = false;
  private queuePeers = new Map<string, { player: QuickQueuePlayer; lastSeen: number; firstSeen: number }>();
  private queueBeatTimer: number | null = null;
  private queueTickTimer: number | null = null;

  // Rate-limiting timestamps
  private lastMoveSendAt = 0;
  private lastAimSendAt = 0;
  private lastSnapSendAt = 0;

  constructor(clientId: string, callbacks: AetheriaNetCallbacks) {
    this.clientId = clientId;
    this.callbacks = callbacks;
  }

  setPendingJoinRoom(roomId: string | null) {
    this.pendingRoomJoin = roomId ? extractRoomCodeFromInput(roomId) : null;
  }

  setCustomServerUrl(_raw: string) {
    // Trystero uses public Nostr WebRTC relays automatically without a dedicated server URL.
    this.setStatus('connected');
  }

  getStatus(): NetConnectionStatus {
    return this.status;
  }

  private setStatus(next: NetConnectionStatus) {
    this.status = next;
    this.callbacks.onStatusChange?.(next, 0);
  }

  connect() {
    this.disposed = false;
    this.setStatus('connected');
    this.callbacks.onWelcome?.(this.clientId);
    window.addEventListener('online', this.onBrowserOnline);

    if (this.pendingRoomJoin) {
      const code = this.pendingRoomJoin;
      this.pendingRoomJoin = null;
      this.joinP2PRoom(code, this.callbacks.getName());
    }
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('online', this.onBrowserOnline);
    this.leaveQuickQueue(false);
    this.leaveP2PRoom(false);
    this.setStatus('disconnected');
  }

  private onBrowserOnline = () => {
    if (this.disposed) return;
    if (this.activeRoomId && !this.hostRoom && !this.latestRoom) {
      this.sendJoinReqToPeers();
    }
  };

  // =========================================================================
  // OVERWATCH-STYLE CUSTOM ROOM P2P (TRYSTERO)
  // =========================================================================

  private leaveP2PRoom(notifyLeft: boolean) {
    if (this.hostTickTimer !== null) {
      window.clearInterval(this.hostTickTimer);
      this.hostTickTimer = null;
    }
    if (this.joinTimeoutTimer !== null) {
      window.clearTimeout(this.joinTimeoutTimer);
      this.joinTimeoutTimer = null;
    }
    if (this.joinRetryTimer !== null) {
      window.clearInterval(this.joinRetryTimer);
      this.joinRetryTimer = null;
    }
    const r = this.room;
    this.room = null;
    this.actCtrl = null;
    this.actInput = null;
    this.actSnap = null;
    this.actEvent = null;
    this.actEnded = null;
    this.activeRoomId = null;
    this.hostRoom = null;
    this.hostMeta = null;
    this.latestRoom = null;
    this.hostPeerId = null;
    this.pendingDesiredSlot = null;
    this.peerToClient.clear();
    this.clientToPeer.clear();
    this.callbacks.onPeerCountChange?.(0);

    if (r) {
      void r.leave().catch(() => {});
    }
    if (notifyLeft) {
      this.callbacks.onRoomLeft?.();
    }
  }

  private bindRoomInstance(roomId: string) {
    const topic = `aetheria-room-${roomId}`;
    const room = joinRoom({ appId: TRYSTERO_APP_ID }, topic);
    this.room = room;
    this.activeRoomId = roomId;

    const actCtrl = room.makeAction<JsonValue>('ctrl');
    const actInput = room.makeAction<JsonValue>('input');
    const actSnap = room.makeAction<JsonValue>('snap');
    const actEvent = room.makeAction<JsonValue>('event');
    const actEnded = room.makeAction<JsonValue>('ended');

    this.actCtrl = actCtrl;
    this.actInput = actInput;
    this.actSnap = actSnap;
    this.actEvent = actEvent;
    this.actEnded = actEnded;

    room.onPeerJoin(({ peerId }) => {
      if (this.room !== room) return;
      this.callbacks.onPeerCountChange?.(Object.keys(room.getPeers()).length);
      sendAction<CtrlPacket>(
        actCtrl,
        { kind: 'peer_hello', clientId: this.clientId, name: this.callbacks.getName() },
        peerId,
      );
      if (this.hostRoom) {
        sendAction<CtrlPacket>(actCtrl, { kind: 'state', room: this.hostRoom }, peerId);
      } else {
        sendAction<CtrlPacket>(
          actCtrl,
          {
            kind: 'join_req',
            clientId: this.clientId,
            name: this.callbacks.getName(),
            team: this.pendingDesiredSlot?.team,
            roleIdx: this.pendingDesiredSlot?.roleIdx,
          },
          peerId,
        );
      }
    });

    room.onPeerLeave(({ peerId }) => {
      if (this.room !== room) return;
      this.callbacks.onPeerCountChange?.(Object.keys(room.getPeers()).length);
      const leftClientId = this.peerToClient.get(peerId);
      this.peerToClient.delete(peerId);
      if (leftClientId && this.clientToPeer.get(leftClientId) === peerId) {
        this.clientToPeer.delete(leftClientId);
      }

      if (this.hostRoom && leftClientId) {
        const rp = this.hostRoom.players.find(p => p.clientId === leftClientId);
        if (rp) {
          rp.connected = false;
          this.broadcastHostState();
        }
        return;
      }

      // Deterministic host migration in lobby if the host disconnected
      if (
        this.latestRoom &&
        leftClientId &&
        leftClientId === this.latestRoom.hostId &&
        this.latestRoom.phase === 'lobby'
      ) {
        const candidates = this.latestRoom.players
          .filter(p => p.clientId !== leftClientId && (p.clientId === this.clientId || this.clientToPeer.has(p.clientId)))
          .sort((a, b) => a.clientId.localeCompare(b.clientId));
        if (candidates[0]?.clientId === this.clientId) {
          const promoted = cloneRoom(this.latestRoom);
          promoted.players = promoted.players.filter(p => p.clientId !== leftClientId);
          promoted.hostId = this.clientId;
          const me = promoted.players.find(p => p.clientId === this.clientId);
          if (me) {
            me.ready = true;
            me.connected = true;
          }
          const maxChatId = promoted.chat.reduce((m, c) => Math.max(m, c.id), 0);
          this.hostRoom = promoted;
          this.hostMeta = { chatSeq: maxChatId, loadStartAt: 0, aiPickCooldown: 1 };
          pushRoomChat(promoted, this.hostMeta, `${me?.name || '새 방장'} 님이 새로운 방장이 되었습니다.`, undefined, true);
          this.startHostTicker();
          this.broadcastHostState();
        }
      } else if (this.latestRoom && leftClientId && leftClientId === this.latestRoom.hostId) {
        this.setStatus('reconnecting');
      }
    });

    actCtrl.onMessage((raw, { peerId }) => {
      if (this.room !== room) return;
      const pkt = raw as unknown as CtrlPacket;
      if (!pkt || typeof pkt !== 'object') return;

      if (pkt.kind === 'peer_hello') {
        this.peerToClient.set(peerId, pkt.clientId);
        this.clientToPeer.set(pkt.clientId, peerId);
        if (this.hostRoom) {
          const existing = this.hostRoom.players.find(p => p.clientId === pkt.clientId);
          if (existing) {
            existing.connected = true;
            sendAction<CtrlPacket>(actCtrl, { kind: 'state', room: this.hostRoom }, peerId);
          }
        }
        return;
      }

      if (pkt.kind === 'join_req') {
        this.peerToClient.set(peerId, pkt.clientId);
        this.clientToPeer.set(pkt.clientId, peerId);
        if (!this.hostRoom || !this.hostMeta) return;

        const res = joinOrReconnectPlayer(this.hostRoom, this.hostMeta, pkt.clientId, pkt.name);
        if (!res.ok) {
          sendAction<CtrlPacket>(actCtrl, { kind: 'error', message: res.error }, peerId);
          return;
        }
        if (pkt.team !== undefined && this.hostRoom.phase === 'lobby') {
          const role = pkt.roleIdx ?? 1;
          selectPlayerSlot(this.hostRoom, pkt.clientId, pkt.team, role);
        }
        this.broadcastHostState();
        return;
      }

      if (pkt.kind === 'cmd') {
        this.peerToClient.set(peerId, pkt.fromClientId);
        this.clientToPeer.set(pkt.fromClientId, peerId);
        if (this.hostRoom) {
          this.processHostCommand(pkt.fromClientId, pkt.msg, peerId);
        }
        return;
      }

      if (pkt.kind === 'state') {
        // Ignore state updates if we ourselves are the authoritative host
        if (this.hostRoom) return;
        this.hostPeerId = peerId;
        this.clientToPeer.set(pkt.room.hostId, peerId);
        this.peerToClient.set(peerId, pkt.room.hostId);
        this.latestRoom = pkt.room;

        if (this.joinTimeoutTimer !== null) {
          window.clearTimeout(this.joinTimeoutTimer);
          this.joinTimeoutTimer = null;
        }
        if (this.joinRetryTimer !== null) {
          window.clearInterval(this.joinRetryTimer);
          this.joinRetryTimer = null;
        }
        this.pendingDesiredSlot = null;
        this.setStatus('connected');

        const amInRoom = pkt.room.players.some(p => p.clientId === this.clientId);
        if (!amInRoom) {
          this.sendJoinReqToPeers();
          return;
        }
        this.callbacks.onRoomState?.(pkt.room);
        return;
      }

      if (pkt.kind === 'error') {
        if (this.joinTimeoutTimer !== null) {
          window.clearTimeout(this.joinTimeoutTimer);
          this.joinTimeoutTimer = null;
        }
        this.callbacks.onRoomError?.(pkt.message);
        return;
      }

      if (pkt.kind === 'kicked') {
        this.leaveP2PRoom(true);
        this.callbacks.onRoomError?.('방장에 의해 방에서 내보내졌습니다.');
      }
    });

    actInput.onMessage((raw, { peerId }) => {
      if (this.room !== room || !this.hostRoom) return;
      const pkt = raw as unknown as InputPacket;
      if (!pkt || this.hostRoom.phase !== 'play') return;
      const pl = this.hostRoom.players.find(p => p.clientId === pkt.fromClientId);
      if (!pl || pl.team === 2) return;
      this.peerToClient.set(peerId, pkt.fromClientId);
      this.clientToPeer.set(pkt.fromClientId, peerId);
      const slotKey = `${pl.team}_${pl.roleIdx}`;
      this.callbacks.onGameInput?.(slotKey, pkt.input);
    });

    actSnap.onMessage(raw => {
      if (this.room !== room || this.hostRoom) return;
      const snap = raw as unknown as NetMatchSnapshot;
      if (snap) this.callbacks.onGameSnapshot?.(snap);
    });

    actEvent.onMessage(raw => {
      if (this.room !== room || this.hostRoom) return;
      const ev = raw as unknown as NetGameEvent;
      if (ev) this.callbacks.onGameEvent?.(ev);
    });

    actEnded.onMessage(raw => {
      if (this.room !== room || this.hostRoom) return;
      const pkt = raw as unknown as EndedPacket;
      if (pkt && typeof pkt.winTeam === 'number') {
        this.callbacks.onGameEnded?.(pkt.winTeam);
      }
    });
  }

  private startHostTicker() {
    if (this.hostTickTimer !== null) {
      window.clearInterval(this.hostTickTimer);
    }
    this.hostTickTimer = window.setInterval(() => {
      if (!this.hostRoom || !this.hostMeta) return;
      const changed = stepHostRoomTick(this.hostRoom, this.hostMeta, Date.now());
      if (changed) {
        this.broadcastHostState();
      }
    }, 500);
  }

  private broadcastHostState() {
    if (!this.hostRoom) return;
    this.latestRoom = this.hostRoom;
    const snap = cloneRoom(this.hostRoom);
    sendAction<CtrlPacket>(this.actCtrl, { kind: 'state', room: snap });
    this.callbacks.onRoomState?.(snap);
  }

  private sendJoinReqToPeers() {
    if (!this.actCtrl || this.hostRoom) return;
    sendAction<CtrlPacket>(this.actCtrl, {
      kind: 'join_req',
      clientId: this.clientId,
      name: this.callbacks.getName(),
      team: this.pendingDesiredSlot?.team,
      roleIdx: this.pendingDesiredSlot?.roleIdx,
    });
  }

  private createP2PRoom(opts: {
    name: string;
    mode: RoomMode;
    roleIdx?: number;
    team?: RoomTeam;
    roomId?: string;
  }) {
    const requested = opts.roomId ? extractRoomCodeFromInput(opts.roomId) : '';
    const roomId = requested.length >= 3 ? requested : genRoomCode();
    this.leaveP2PRoom(false);

    const { room, meta } = createHostRoom({
      roomId,
      hostId: this.clientId,
      hostName: opts.name,
      mode: opts.mode,
      team: opts.team,
      roleIdx: opts.roleIdx,
    });

    this.hostRoom = room;
    this.hostMeta = meta;
    this.latestRoom = room;
    this.bindRoomInstance(roomId);
    this.startHostTicker();
    this.setStatus('connected');
    this.broadcastHostState();
  }

  private joinP2PRoom(
    rawRoomId: string,
    name: string,
    desiredTeam?: RoomTeam,
    desiredRoleIdx?: number,
  ) {
    const roomId = extractRoomCodeFromInput(rawRoomId);
    if (!roomId || roomId.length < 3) {
      this.callbacks.onRoomError?.('유효한 방 코드(3자리 이상)를 입력해 주세요.');
      return;
    }

    this.leaveP2PRoom(false);
    this.pendingDesiredSlot = desiredTeam !== undefined ? { team: desiredTeam, roleIdx: desiredRoleIdx } : null;
    this.setStatus('connecting');
    this.bindRoomInstance(roomId);

    this.sendJoinReqToPeers();
    let retries = 0;
    this.joinRetryTimer = window.setInterval(() => {
      retries += 1;
      if (this.latestRoom || this.hostRoom || retries > 14) {
        if (this.joinRetryTimer !== null) {
          window.clearInterval(this.joinRetryTimer);
          this.joinRetryTimer = null;
        }
        return;
      }
      this.sendJoinReqToPeers();
    }, 650);

    this.joinTimeoutTimer = window.setTimeout(() => {
      this.joinTimeoutTimer = null;
      if (!this.latestRoom && !this.hostRoom && this.activeRoomId === roomId) {
        this.callbacks.onRoomError?.(
          `방 코드(${roomId})를 찾을 수 없습니다. 방장이 접속 중인지 확인하거나 직접 같은 코드로 방을 새로 만들어 주세요.`,
        );
      }
    }, 5500);
  }

  private processHostCommand(senderId: string, msg: ClientToServerMsg, senderPeerId?: string) {
    const room = this.hostRoom;
    const meta = this.hostMeta;
    if (!room || !meta) return;

    const player = room.players.find(p => p.clientId === senderId);

    if (msg.type === 'room:leave') {
      if (!player) return;
      room.players = room.players.filter(p => p.clientId !== senderId);
      pushRoomChat(room, meta, `${player.name} 님이 방을 나갔습니다.`, undefined, true);
      if (room.draftSlots && (player.team === 0 || player.team === 1)) {
        const ds = room.draftSlots[player.team].find(s => s.clientId === senderId);
        if (ds) {
          ds.clientId = null;
          ds.summonerName = (player.team === 0 ? ALLY_BOT_NAMES : ENEMY_BOT_NAMES)[ds.roleIdx] + ' (AI)';
        }
      }
      this.broadcastHostState();
      return;
    }

    if (!player) return;

    if (msg.type === 'room:setName') {
      const clean = msg.name.trim().slice(0, 16);
      if (clean) {
        player.name = clean;
        if (room.draftSlots && (player.team === 0 || player.team === 1)) {
          const ds = room.draftSlots[player.team].find(s => s.clientId === senderId);
          if (ds) ds.summonerName = clean;
        }
        this.broadcastHostState();
      }
      return;
    }

    if (msg.type === 'room:setMode') {
      if (room.hostId !== senderId || room.phase !== 'lobby') return;
      room.mode = msg.mode === 'custom' ? 'custom' : 'coop';
      if (room.mode === 'coop') {
        for (const p of room.players) {
          if (p.team === 1) {
            const open = findOpenCombatSlot(room, 0);
            if (open) {
              p.team = open.team;
              p.roleIdx = open.roleIdx;
            } else {
              p.team = 2;
              p.roleIdx = -1;
              p.ready = true;
            }
          }
        }
      }
      pushRoomChat(
        room,
        meta,
        room.mode === 'custom'
          ? '모드 변경: 내전 / 커스텀 5v5 (블루 vs 레드 + 관전)'
          : '모드 변경: 협동전 (블루 팀 vs AI + 관전)',
        undefined,
        true,
      );
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:toggleFillAi') {
      if (room.hostId !== senderId || room.phase !== 'lobby') return;
      room.fillAi = !room.fillAi;
      pushRoomChat(
        room,
        meta,
        room.fillAi ? '설정 변경: 빈 슬롯 AI 자동 채우기 활성화' : '설정 변경: 빈 슬롯 AI 채우기 비활성화 표시',
        undefined,
        true,
      );
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:balanceTeams') {
      if (room.hostId !== senderId || room.phase !== 'lobby') return;
      balanceRoomTeams(room, meta);
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:kickPlayer') {
      if (room.hostId !== senderId || room.phase !== 'lobby') return;
      const target = room.players.find(p => p.clientId === msg.targetClientId);
      if (!target || target.clientId === room.hostId) return;
      room.players = room.players.filter(p => p.clientId !== msg.targetClientId);
      pushRoomChat(room, meta, `${target.name} 님이 방장에 의해 내보내졌습니다.`, undefined, true);
      const targetPeer = this.clientToPeer.get(msg.targetClientId);
      if (targetPeer) {
        sendAction<CtrlPacket>(this.actCtrl, { kind: 'kicked' }, targetPeer);
      }
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:selectSlot') {
      const res = selectPlayerSlot(room, senderId, msg.team, msg.roleIdx);
      if (!res.ok) {
        if (senderId === this.clientId) this.callbacks.onRoomError?.(res.error);
        else if (senderPeerId) sendAction<CtrlPacket>(this.actCtrl, { kind: 'error', message: res.error }, senderPeerId);
        return;
      }
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:toggleReady') {
      if (room.phase !== 'lobby') return;
      player.ready = room.hostId === senderId || player.team === 2 ? true : !player.ready;
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:chat') {
      const text = msg.text.trim().slice(0, 140);
      if (!text) return;
      pushRoomChat(room, meta, text, player.name, false);
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:startDraft') {
      if (room.hostId !== senderId) return;
      if (room.phase !== 'lobby' && room.phase !== 'end') return;
      const unready = room.players.filter(p => p.clientId !== room.hostId && p.team !== 2 && !p.ready);
      if (unready.length > 0) {
        this.callbacks.onRoomError?.('모든 참가자가 준비 완료 상태여야 시작할 수 있습니다.');
        return;
      }
      buildInitialDraftForRoom(room, meta);
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'room:returnLobby') {
      if (room.hostId !== senderId) return;
      room.phase = 'lobby';
      room.draftSlots = null;
      room.finalPrep = false;
      room.timer = 0;
      room.loadProgress = 0;
      room.players.forEach(p => {
        p.ready = p.clientId === room.hostId || p.team === 2;
      });
      pushRoomChat(room, meta, '로비로 돌아왔습니다.', undefined, true);
      this.broadcastHostState();
      return;
    }

    if (room.phase === 'sel' && room.draftSlots) {
      const slots = room.draftSlots;
      const mySlot = slots[0].find(s => s.clientId === senderId) || slots[1].find(s => s.clientId === senderId);
      if (!mySlot) return;

      if (msg.type === 'draft:hover') {
        if (mySlot.locked) return;
        const usedByTeam = slots[mySlot.team].some(s => s.clientId !== senderId && s.locked && s.champIdx === msg.champIdx);
        if (usedByTeam) return;
        mySlot.champIdx = msg.champIdx;
        mySlot.skinIdx = 0;
        this.broadcastHostState();
        return;
      }

      if (msg.type === 'draft:lock') {
        if (mySlot.locked || room.finalPrep) return;
        const activeTargets = DRAFT_PHASES[room.draftPhase] || [];
        const isTurn = activeTargets.some(([t, si]) => t === mySlot.team && si === mySlot.slotIdx);
        if (!isTurn) return;

        const used = new Set<number>();
        slots[mySlot.team].forEach(s => {
          if (s !== mySlot && s.locked && s.champIdx !== null) used.add(s.champIdx);
        });
        let candidate = msg.champIdx ?? mySlot.champIdx ?? 0;
        if (used.has(candidate)) {
          candidate = pickAiChampForRole(mySlot.roleIdx, used);
        }
        mySlot.champIdx = candidate;
        mySlot.skinIdx = 0;
        mySlot.locked = true;
        mySlot.runes = defaultRunesForChamp(CHAMP_IDS[candidate] ?? 'yasuo', mySlot.roleIdx);
        advanceDraftPhaseIfReady(room, meta);
        this.broadcastHostState();
        return;
      }

      if (msg.type === 'draft:skin') {
        mySlot.skinIdx = Math.max(0, msg.skinIdx | 0);
        this.broadcastHostState();
        return;
      }

      if (msg.type === 'draft:spells') {
        if (Array.isArray(msg.spells) && msg.spells.length === 2) {
          mySlot.spells = [msg.spells[0] | 0, msg.spells[1] | 0];
          this.broadcastHostState();
        }
        return;
      }

      if (msg.type === 'draft:runes') {
        mySlot.runes = msg.runes;
        this.broadcastHostState();
        return;
      }

      if (msg.type === 'draft:launchNow') {
        if (room.hostId === senderId && room.finalPrep) {
          room.phase = 'load';
          room.loadProgress = 0;
          meta.loadStartAt = Date.now();
          this.broadcastHostState();
        }
      }
    }
  }

  // =========================================================================
  // SERVERLESS MULTI-QUEUE MATCHMAKING (TRYSTERO P2P QUEUE ROOM)
  // =========================================================================

  joinQuickQueue(mode: RoomMode, roleIdx: number) {
    this.leaveQuickQueue(false);
    this.queueMode = mode;
    this.queueRoleIdx = Math.max(0, Math.min(4, roleIdx));
    this.queueJoinedAt = Date.now();
    this.queued = true;
    this.queueMatched = false;

    const topic = `aetheria-queue-${mode}`;
    const qRoom = joinRoom({ appId: TRYSTERO_APP_ID }, topic);
    this.queueRoom = qRoom;
    const actQueue = qRoom.makeAction<JsonValue>('q');
    this.actQueue = actQueue;

    const makeSelfEntry = (): QuickQueuePlayer => ({
      clientId: this.clientId,
      name: this.callbacks.getName(),
      mode: this.queueMode,
      roleIdx: this.queueRoleIdx,
      joinedAt: this.queueJoinedAt,
    });

    const now = Date.now();
    this.queuePeers.set(this.clientId, { player: makeSelfEntry(), lastSeen: now, firstSeen: now });

    qRoom.onPeerJoin(({ peerId }) => {
      if (this.queueRoom !== qRoom || !this.queued) return;
      sendAction<QueuePacket>(actQueue, { kind: 'q_beat', player: makeSelfEntry() }, peerId);
    });

    actQueue.onMessage(raw => {
      if (this.queueRoom !== qRoom || !this.queued) return;
      const pkt = raw as unknown as QueuePacket;
      if (!pkt || typeof pkt !== 'object') return;

      if (pkt.kind === 'q_beat') {
        const t = Date.now();
        const prev = this.queuePeers.get(pkt.player.clientId);
        this.queuePeers.set(pkt.player.clientId, {
          player: pkt.player,
          lastSeen: t,
          firstSeen: prev?.firstSeen ?? t,
        });
        this.emitQueueSnapshot();
        return;
      }

      if (pkt.kind === 'q_leave') {
        this.queuePeers.delete(pkt.clientId);
        this.emitQueueSnapshot();
        return;
      }

      if (pkt.kind === 'q_match') {
        if (this.queueMatched) return;
        const mine = pkt.assignments.find(a => a.clientId === this.clientId);
        if (!mine) return;
        this.queueMatched = true;
        this.leaveQuickQueue(false);
        this.joinP2PRoom(pkt.roomId, this.callbacks.getName(), mine.team, mine.roleIdx);
      }
    });

    sendAction<QueuePacket>(actQueue, { kind: 'q_beat', player: makeSelfEntry() });

    this.queueBeatTimer = window.setInterval(() => {
      if (!this.queued || this.queueRoom !== qRoom) return;
      const self = makeSelfEntry();
      const prev = this.queuePeers.get(this.clientId);
      this.queuePeers.set(this.clientId, {
        player: self,
        lastSeen: Date.now(),
        firstSeen: prev?.firstSeen ?? Date.now(),
      });
      sendAction<QueuePacket>(this.actQueue, { kind: 'q_beat', player: self });
    }, 1100);

    this.queueTickTimer = window.setInterval(() => {
      if (!this.queued || this.queueRoom !== qRoom) return;
      const t = Date.now();
      for (const [cid, entry] of this.queuePeers.entries()) {
        if (cid !== this.clientId && t - entry.lastSeen > 4800) {
          this.queuePeers.delete(cid);
        }
      }
      this.emitQueueSnapshot();
      this.tryCoordinateQueueMatch(false);
    }, 500);

    this.emitQueueSnapshot();
  }

  leaveQuickQueue(emitUpdate = true) {
    if (this.queueBeatTimer !== null) {
      window.clearInterval(this.queueBeatTimer);
      this.queueBeatTimer = null;
    }
    if (this.queueTickTimer !== null) {
      window.clearInterval(this.queueTickTimer);
      this.queueTickTimer = null;
    }
    if (this.actQueue && this.queued) {
      sendAction<QueuePacket>(this.actQueue, { kind: 'q_leave', clientId: this.clientId });
    }
    const r = this.queueRoom;
    this.queueRoom = null;
    this.actQueue = null;
    this.queued = false;
    this.queuePeers.clear();
    if (r) {
      void r.leave().catch(() => {});
    }
    if (emitUpdate) {
      this.emitQueueSnapshot();
    }
  }

  startQueueNow() {
    if (!this.queued) return;
    if (!this.tryCoordinateQueueMatch(true)) {
      // Solo in queue -> immediately spin up a custom P2P room with the chosen mode & role so user never gets stuck
      const mode = this.queueMode;
      const roleIdx = this.queueRoleIdx;
      this.leaveQuickQueue(true);
      this.createP2PRoom({
        name: this.callbacks.getName(),
        mode,
        team: 0,
        roleIdx,
      });
    }
  }

  private tryCoordinateQueueMatch(forceNow: boolean): boolean {
    if (!this.queued || this.queueMatched) return false;
    const active = Array.from(this.queuePeers.values()).sort((a, b) => {
      if (a.player.joinedAt !== b.player.joinedAt) return a.player.joinedAt - b.player.joinedAt;
      return a.player.clientId.localeCompare(b.player.clientId);
    });

    if (active.length < 2) return false;
    const cap = this.queueMode === 'coop' ? 5 : 10;
    const batch = active.slice(0, cap);

    // Deterministic coordinator = lexicographically smallest clientId in batch
    const coordinatorId = [...batch].sort((a, b) => a.player.clientId.localeCompare(b.player.clientId))[0]?.player.clientId;
    const stableEnough = batch.length >= cap || batch.every(b => Date.now() - b.firstSeen >= 2200);
    if (!forceNow && !stableEnough) return false;
    if (coordinatorId !== this.clientId && !forceNow) return false;

    const roomId = genRoomCode();
    const roleOrder = [1, 2, 0, 3, 4];
    const takenBlue = new Set<number>();
    const takenRed = new Set<number>();
    const assignments: { clientId: string; team: 0 | 1; roleIdx: number }[] = [];

    batch.forEach((entry, idx) => {
      const team: 0 | 1 = this.queueMode === 'coop' ? 0 : idx % 2 === 0 ? 0 : 1;
      const taken = team === 0 ? takenBlue : takenRed;
      let roleIdx = entry.player.roleIdx;
      if (taken.has(roleIdx) || roleIdx < 0 || roleIdx > 4) {
        roleIdx = roleOrder.find(r => !taken.has(r)) ?? 0;
      }
      taken.add(roleIdx);
      assignments.push({ clientId: entry.player.clientId, team, roleIdx });
    });

    const matchPkt: QueuePacket = {
      kind: 'q_match',
      roomId,
      hostClientId: this.clientId,
      mode: this.queueMode,
      assignments,
    };

    const mine = assignments.find(a => a.clientId === this.clientId);
    this.queueMatched = true;
    sendAction<QueuePacket>(this.actQueue, matchPkt);
    this.leaveQuickQueue(true);

    this.createP2PRoom({
      name: this.callbacks.getName(),
      mode: this.queueMode,
      team: mine?.team ?? 0,
      roleIdx: mine?.roleIdx ?? this.queueRoleIdx,
      roomId,
    });
    if (this.hostRoom && this.hostMeta) {
      pushRoomChat(
        this.hostRoom,
        this.hostMeta,
        `멀티 큐 매칭 성사 (${assignments.length}명)! 곧 참가자들이 합류합니다.`,
        undefined,
        true,
      );
      this.broadcastHostState();
    }
    return true;
  }

  private emitQueueSnapshot() {
    const players = Array.from(this.queuePeers.values())
      .map(e => e.player)
      .sort((a, b) => a.joinedAt - b.joinedAt);
    const elapsedSec = this.queued ? Math.max(0, Math.floor((Date.now() - this.queueJoinedAt) / 1000)) : 0;
    const statusText = !this.queued
      ? ''
      : players.length >= 2
        ? `${players.length}명 매칭 감지됨 · 곧 방으로 이동합니다`
        : 'P2P 릴레이에서 다른 플레이어를 찾는 중…';

    this.callbacks.onQuickQueueChange?.({
      queued: this.queued,
      mode: this.queueMode,
      players,
      elapsedSec,
      statusText,
    });
  }

  // =========================================================================
  // UNIFIED SEND API
  // =========================================================================

  send(msg: ClientToServerMsg) {
    const now = performance.now();

    if (msg.type === 'game:snapshot') {
      if (!this.hostRoom || this.hostRoom.phase !== 'play') return;
      if (now - this.lastSnapSendAt < 45) return;
      this.lastSnapSendAt = now;
      sendAction<NetMatchSnapshot>(this.actSnap, msg.snap);
      return;
    }

    if (msg.type === 'game:event') {
      if (!this.hostRoom || (this.hostRoom.phase !== 'play' && this.hostRoom.phase !== 'end')) return;
      sendAction<NetGameEvent>(this.actEvent, msg.event);
      return;
    }

    if (msg.type === 'game:ended') {
      if (!this.hostRoom || this.hostRoom.phase !== 'play') return;
      this.hostRoom.phase = 'end';
      this.broadcastHostState();
      sendAction<EndedPacket>(this.actEnded, { winTeam: msg.winTeam });
      return;
    }

    if (msg.type === 'game:input') {
      const curRoom = this.hostRoom ?? this.latestRoom;
      if (!curRoom || curRoom.phase !== 'play') return;
      const me = curRoom.players.find(p => p.clientId === this.clientId);
      if (!me || me.team === 2) return;

      if (msg.input.kind === 'move') {
        if (now - this.lastMoveSendAt < 45) return;
        this.lastMoveSendAt = now;
      } else if (msg.input.kind === 'skillChargeAim') {
        if (now - this.lastAimSendAt < 50) return;
        this.lastAimSendAt = now;
      }

      if (this.hostRoom) return; // Host processes local inputs directly
      const slotKey = `${me.team}_${me.roleIdx}`;
      const target = this.hostPeerId ?? this.clientToPeer.get(curRoom.hostId) ?? undefined;
      sendAction<InputPacket>(
        this.actInput,
        { fromClientId: this.clientId, slotKey, input: msg.input },
        target,
      );
      return;
    }

    if (msg.type === 'room:create') {
      this.leaveQuickQueue(true);
      this.createP2PRoom({
        name: msg.name,
        mode: msg.mode,
        roleIdx: msg.roleIdx,
        team: msg.team,
        roomId: msg.roomId,
      });
      return;
    }

    if (msg.type === 'room:join') {
      this.leaveQuickQueue(true);
      this.joinP2PRoom(msg.roomId, msg.name);
      return;
    }

    if (msg.type === 'room:leave') {
      if (this.hostRoom) {
        // Transfer host to another connected player if leaving in lobby before leaving
        const nextHost = this.hostRoom.players.find(p => p.clientId !== this.clientId && p.connected)
          ?? this.hostRoom.players.find(p => p.clientId !== this.clientId);
        if (nextHost && this.hostMeta) {
          this.hostRoom.players = this.hostRoom.players.filter(p => p.clientId !== this.clientId);
          this.hostRoom.hostId = nextHost.clientId;
          nextHost.ready = true;
          pushRoomChat(this.hostRoom, this.hostMeta, `${nextHost.name} 님이 새로운 방장이 되었습니다.`, undefined, true);
          sendAction<CtrlPacket>(this.actCtrl, { kind: 'state', room: cloneRoom(this.hostRoom) });
        }
      } else if (this.actCtrl) {
        const target = this.hostPeerId ?? undefined;
        sendAction<CtrlPacket>(this.actCtrl, { kind: 'cmd', fromClientId: this.clientId, msg }, target);
      }
      this.leaveP2PRoom(true);
      return;
    }

    if (msg.type === 'hello' || msg.type === 'ping') {
      return;
    }

    // Room & Draft commands
    if (this.hostRoom) {
      this.processHostCommand(this.clientId, msg);
    } else if (this.actCtrl && this.latestRoom) {
      const target = this.hostPeerId ?? this.clientToPeer.get(this.latestRoom.hostId) ?? undefined;
      sendAction<CtrlPacket>(this.actCtrl, { kind: 'cmd', fromClientId: this.clientId, msg }, target);
    }
  }
}

export { MAX_SPECTATORS };
