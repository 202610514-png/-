import { getRelaySockets, joinRoom, type JsonValue, type MessageAction, type Room } from 'trystero';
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
import { MqttTopicHub } from './mqttBridge';

const TRYSTERO_APP_ID = 'aetheria-rift-moba-v2';

// Live-verified low-latency Nostr relays (excludes dead/rate-limited relays like snort.social / damus.io)
const VERIFIED_NOSTR_RELAYS = [
  'wss://offchain.pub',
  'wss://nostr.mom',
  'wss://nos.lol',
  'wss://relay.primal.net',
  'wss://relay.minibolt.info',
  'wss://relay.ditto.pub',
  'wss://bucket.coracle.social',
  'wss://relay.nostr.net',
  'wss://relay.fundstr.me',
];

const STUN_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:stun.relay.metered.ca:80' },
];

export type NetConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface NetTransportInfo {
  nostrRelays: number;
  mqttBrokers: number;
  webrtcPeers: number;
  relayPeers: number;
  mode: 'webrtc' | 'hybrid' | 'relay' | 'connecting' | 'offline';
  joiningRoomId: string | null;
}

export interface AetheriaNetCallbacks {
  getName: () => string;
  onStatusChange?: (status: NetConnectionStatus, reconnectAttempt: number) => void;
  onTransportInfo?: (info: NetTransportInfo) => void;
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
  | { kind: 'cmd'; fromClientId: string; msg: ClientToServerMsg; cmdId?: string }
  | { kind: 'state'; room: RoomState; seq?: number }
  | { kind: 'error'; message: string; targetClientId?: string }
  | { kind: 'kicked'; targetClientId?: string }
  | { kind: 'host_beacon'; hostClientId: string; roomId: string; playerCount: number };

type InputPacket = {
  fromClientId: string;
  slotKey: string;
  input: NetPlayerInput;
};

type EventPacket =
  | { evId: string; event: NetGameEvent }
  | NetGameEvent;

type EndedPacket = {
  winTeam: number;
  matchSeq?: number;
};

type MqttRoomWirePacket =
  | { ch: 'ctrl'; pkt: CtrlPacket }
  | { ch: 'input'; pkt: InputPacket }
  | { ch: 'snap'; snap: NetMatchSnapshot }
  | { ch: 'event'; evId: string; event: NetGameEvent }
  | { ch: 'ended'; winTeam: number; matchSeq?: number };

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

function roomMqttTopic(roomId: string): string {
  return `aetheria/moba/v2/room/${roomId}`;
}

function queueMqttTopic(mode: RoomMode): string {
  return `aetheria/moba/v2/queue/${mode}`;
}

function trysteroRoomConfig() {
  return {
    appId: TRYSTERO_APP_ID,
    relayConfig: {
      urls: VERIFIED_NOSTR_RELAYS,
      warnOnRelayFailure: false,
    },
    rtcConfig: {
      iceServers: STUN_ICE_SERVERS,
      iceCandidatePoolSize: 4,
    },
    trickleIce: true,
  };
}

/**
 * Serverless Hybrid P2P Multiplayer Client:
 *  - Primary: Trystero WebRTC DataChannels over verified Nostr relays (direct P2P when NAT allows)
 *  - Fallback & Discovery: Pure-browser MQTT-over-WSS relay (works across symmetric NAT & school firewalls)
 */
export class AetheriaNetClient {
  readonly clientId: string;
  private callbacks: AetheriaNetCallbacks;
  private disposed = false;
  private status: NetConnectionStatus = 'connecting';
  private pendingRoomJoin: string | null = null;

  // Serverless MQTT WSS bridge
  private mqttHub: MqttTopicHub | null = null;
  private statusPollTimer: number | null = null;

  // Custom / Matched Room state
  private room: Room | null = null;
  private activeRoomId: string | null = null;
  private roomMqttTopic: string | null = null;
  private roomMqttUnsub: (() => void) | null = null;
  private actCtrl: MessageAction<JsonValue> | null = null;
  private actInput: MessageAction<JsonValue> | null = null;
  private actSnap: MessageAction<JsonValue> | null = null;
  private actEvent: MessageAction<JsonValue> | null = null;
  private actEnded: MessageAction<JsonValue> | null = null;

  private peerToClient = new Map<string, string>();
  private clientToPeer = new Map<string, string>();
  private relayClientSeen = new Map<string, number>();
  private hostPeerId: string | null = null;

  private hostRoom: RoomState | null = null;
  private hostMeta: HostRoomMeta | null = null;
  private latestRoom: RoomState | null = null;
  private hostTickTimer: number | null = null;
  private hostBeaconTimer: number | null = null;
  private joinTimeoutTimer: number | null = null;
  private joinRetryTimer: number | null = null;
  private pendingDesiredSlot: { team?: RoomTeam; roleIdx?: number } | null = null;

  // Dedup / Sequencing
  private txSeq = 0;
  private hostStateSeq = 0;
  private lastStateHostId = '';
  private lastAppliedStateSeq = -1;
  private lastAppliedSnapT = -1;
  private lastEndedMatchSeq = -1;
  private seenCmdIds = new Set<string>();
  private seenCmdOrder: string[] = [];
  private seenEventIds = new Set<string>();
  private seenEventOrder: string[] = [];

  // Multi-Queue Matchmaking state
  private queueRoom: Room | null = null;
  private queueMqttTopic: string | null = null;
  private queueMqttUnsub: (() => void) | null = null;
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
  private lastMqttSnapSendAt = 0;

  constructor(clientId: string, callbacks: AetheriaNetCallbacks) {
    this.clientId = clientId;
    this.callbacks = callbacks;
  }

  setPendingJoinRoom(roomId: string | null) {
    this.pendingRoomJoin = roomId ? extractRoomCodeFromInput(roomId) : null;
  }

  setCustomServerUrl(_raw: string) {
    this.mqttHub?.wakeAll();
    this.refreshTransportStatus();
  }

  getStatus(): NetConnectionStatus {
    return this.status;
  }

  cancelJoinRoom() {
    if (this.activeRoomId && !this.hostRoom && !this.latestRoom) {
      this.leaveP2PRoom(true);
    }
  }

  private setStatus(next: NetConnectionStatus) {
    if (this.status !== next) {
      this.status = next;
      this.callbacks.onStatusChange?.(next, 0);
    }
  }

  private getOpenNostrRelayCount(): number {
    try {
      const sockets = getRelaySockets();
      let open = 0;
      for (const s of Object.values(sockets)) {
        if (s && s.readyState === WebSocket.OPEN) open += 1;
      }
      return open;
    } catch {
      return 0;
    }
  }

  private getLiveWebRtcPeerIds(): string[] {
    if (!this.room) return [];
    const peers = this.room.getPeers();
    const out: string[] = [];
    for (const [pid, info] of Object.entries(peers)) {
      const st = info.connection?.connectionState;
      if (st !== 'failed' && st !== 'closed') {
        out.push(pid);
      }
    }
    return out;
  }

  private hasLiveWebRtcForClient(cid: string): boolean {
    if (!this.room) return false;
    const pid = this.clientToPeer.get(cid);
    if (!pid) return false;
    const info = this.room.getPeers()[pid];
    if (!info) return false;
    const st = info.connection?.connectionState;
    return st !== 'failed' && st !== 'closed';
  }

  private anyPlayerNeedsRelay(): boolean {
    const r = this.hostRoom;
    if (!r) return false;
    for (const p of r.players) {
      if (p.clientId === this.clientId || !p.connected) continue;
      if (!this.hasLiveWebRtcForClient(p.clientId)) return true;
    }
    return false;
  }

  private pruneRelaySeen(now = Date.now()) {
    for (const [cid, ts] of this.relayClientSeen.entries()) {
      if (now - ts > 14000) {
        this.relayClientSeen.delete(cid);
      }
    }
  }

  private emitPeerAndTransportStats() {
    const now = Date.now();
    this.pruneRelaySeen(now);

    const webrtcPeerIds = this.getLiveWebRtcPeerIds();
    const knownRemoteIds = new Set<string>();

    for (const pid of webrtcPeerIds) {
      const cid = this.peerToClient.get(pid);
      knownRemoteIds.add(cid ?? `peer:${pid}`);
    }
    for (const cid of this.relayClientSeen.keys()) {
      if (cid !== this.clientId) knownRemoteIds.add(cid);
    }

    const activeCount = this.activeRoomId ? knownRemoteIds.size : 0;
    this.callbacks.onPeerCountChange?.(activeCount);

    const nostrRelays = this.getOpenNostrRelayCount();
    const mqttBrokers = this.mqttHub?.getConnectedBrokerCount() ?? 0;
    const webrtcPeers = webrtcPeerIds.length;
    const relayPeers = Math.max(0, activeCount - webrtcPeers);

    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const mode: NetTransportInfo['mode'] = offline
      ? 'offline'
      : nostrRelays === 0 && mqttBrokers === 0
        ? 'connecting'
        : webrtcPeers > 0 && relayPeers > 0
          ? 'hybrid'
          : webrtcPeers > 0
            ? 'webrtc'
            : mqttBrokers > 0
              ? 'relay'
              : 'webrtc';

    const joiningRoomId =
      this.activeRoomId && !this.hostRoom && !this.latestRoom ? this.activeRoomId : null;

    this.callbacks.onTransportInfo?.({
      nostrRelays,
      mqttBrokers,
      webrtcPeers,
      relayPeers,
      mode,
      joiningRoomId,
    });
  }

  private refreshTransportStatus() {
    if (this.disposed) return;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const nostrOpen = this.getOpenNostrRelayCount();
    const mqttOpen = this.mqttHub?.getConnectedBrokerCount() ?? 0;

    if (offline) {
      this.setStatus('disconnected');
    } else if (this.activeRoomId && !this.hostRoom && !this.latestRoom) {
      this.setStatus('connecting');
    } else if (mqttOpen > 0 || nostrOpen > 0) {
      this.setStatus('connected');
    } else {
      this.setStatus(this.activeRoomId || this.queued ? 'reconnecting' : 'connecting');
    }

    this.emitPeerAndTransportStats();
  }

  connect() {
    this.disposed = false;
    this.setStatus('connecting');

    if (!this.mqttHub) {
      this.mqttHub = new MqttTopicHub(this.clientId, () => {
        this.refreshTransportStatus();
      });
    }

    this.callbacks.onWelcome?.(this.clientId);
    window.addEventListener('online', this.onBrowserOnline);
    window.addEventListener('offline', this.onBrowserOffline);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (this.statusPollTimer !== null) window.clearInterval(this.statusPollTimer);
    this.statusPollTimer = window.setInterval(() => {
      if (this.disposed) return;
      this.refreshTransportStatus();
    }, 1500);

    this.refreshTransportStatus();

    if (this.pendingRoomJoin) {
      const code = this.pendingRoomJoin;
      this.pendingRoomJoin = null;
      this.joinP2PRoom(code, this.callbacks.getName());
    }
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('online', this.onBrowserOnline);
    window.removeEventListener('offline', this.onBrowserOffline);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.statusPollTimer !== null) {
      window.clearInterval(this.statusPollTimer);
      this.statusPollTimer = null;
    }
    this.leaveQuickQueue(false);
    this.leaveP2PRoom(false);
    this.mqttHub?.dispose();
    this.mqttHub = null;
    this.setStatus('disconnected');
  }

  private onBrowserOnline = () => {
    if (this.disposed) return;
    this.mqttHub?.wakeAll();
    this.refreshTransportStatus();
    if (this.activeRoomId && !this.hostRoom && !this.latestRoom) {
      this.sendJoinReqToPeers();
    }
  };

  private onBrowserOffline = () => {
    if (this.disposed) return;
    this.refreshTransportStatus();
  };

  private onVisibilityChange = () => {
    if (this.disposed || document.visibilityState !== 'visible') return;
    this.mqttHub?.wakeAll();
    this.refreshTransportStatus();
    if (this.activeRoomId && !this.hostRoom && !this.latestRoom) {
      this.sendJoinReqToPeers();
    }
  };

  private nextId(prefix: string): string {
    this.txSeq += 1;
    return `${prefix}_${this.clientId}_${this.txSeq}`;
  }

  private markCmdSeen(cmdId: string): boolean {
    if (this.seenCmdIds.has(cmdId)) return false;
    this.seenCmdIds.add(cmdId);
    this.seenCmdOrder.push(cmdId);
    if (this.seenCmdOrder.length > 400) {
      const drop = this.seenCmdOrder.splice(0, 150);
      for (const id of drop) this.seenCmdIds.delete(id);
    }
    return true;
  }

  private markEventSeen(evId: string): boolean {
    if (this.seenEventIds.has(evId)) return false;
    this.seenEventIds.add(evId);
    this.seenEventOrder.push(evId);
    if (this.seenEventOrder.length > 400) {
      const drop = this.seenEventOrder.splice(0, 150);
      for (const id of drop) this.seenEventIds.delete(id);
    }
    return true;
  }

  private publishRoomMqtt(pkt: MqttRoomWirePacket, customMsgId?: string) {
    if (!this.roomMqttTopic || !this.mqttHub) return;
    this.mqttHub.publish(this.roomMqttTopic, pkt, customMsgId);
  }

  // =========================================================================
  // OVERWATCH-STYLE CUSTOM ROOM P2P + SERVERLESS RELAY FALLBACK
  // =========================================================================

  private leaveP2PRoom(notifyLeft: boolean) {
    if (this.hostTickTimer !== null) {
      window.clearInterval(this.hostTickTimer);
      this.hostTickTimer = null;
    }
    if (this.hostBeaconTimer !== null) {
      window.clearInterval(this.hostBeaconTimer);
      this.hostBeaconTimer = null;
    }
    if (this.joinTimeoutTimer !== null) {
      window.clearTimeout(this.joinTimeoutTimer);
      this.joinTimeoutTimer = null;
    }
    if (this.joinRetryTimer !== null) {
      window.clearInterval(this.joinRetryTimer);
      this.joinRetryTimer = null;
    }
    if (this.roomMqttUnsub) {
      this.roomMqttUnsub();
      this.roomMqttUnsub = null;
    }
    this.roomMqttTopic = null;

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
    this.relayClientSeen.clear();
    this.hostStateSeq = 0;
    this.lastStateHostId = '';
    this.lastAppliedStateSeq = -1;
    this.lastAppliedSnapT = -1;
    this.lastEndedMatchSeq = -1;
    this.seenCmdIds.clear();
    this.seenCmdOrder = [];
    this.seenEventIds.clear();
    this.seenEventOrder = [];

    if (r) {
      void r.leave().catch(() => {});
    }
    this.refreshTransportStatus();
    if (notifyLeft) {
      this.callbacks.onRoomLeft?.();
    }
  }

  private handleCtrlPacket(pkt: CtrlPacket, viaPeerId?: string) {
    if (!pkt || typeof pkt !== 'object') return;

    if (viaPeerId) {
      if (pkt.kind === 'peer_hello' || pkt.kind === 'join_req') {
        this.peerToClient.set(viaPeerId, pkt.clientId);
        this.clientToPeer.set(pkt.clientId, viaPeerId);
      } else if (pkt.kind === 'cmd') {
        this.peerToClient.set(viaPeerId, pkt.fromClientId);
        this.clientToPeer.set(pkt.fromClientId, viaPeerId);
      } else if (pkt.kind === 'state') {
        this.hostPeerId = viaPeerId;
        this.peerToClient.set(viaPeerId, pkt.room.hostId);
        this.clientToPeer.set(pkt.room.hostId, viaPeerId);
      }
    }

    if (pkt.kind === 'peer_hello') {
      this.relayClientSeen.set(pkt.clientId, Date.now());
      if (this.hostRoom) {
        const existing = this.hostRoom.players.find(p => p.clientId === pkt.clientId);
        if (existing) {
          existing.connected = true;
          this.sendStateToTarget(viaPeerId);
        }
      }
      this.emitPeerAndTransportStats();
      return;
    }

    if (pkt.kind === 'host_beacon') {
      this.relayClientSeen.set(pkt.hostClientId, Date.now());
      // Guest still waiting for state -> immediately send join_req
      if (!this.hostRoom && (!this.latestRoom || !this.latestRoom.players.some(p => p.clientId === this.clientId))) {
        this.sendJoinReqToPeers();
      }
      this.emitPeerAndTransportStats();
      return;
    }

    if (pkt.kind === 'join_req') {
      this.relayClientSeen.set(pkt.clientId, Date.now());
      if (!this.hostRoom || !this.hostMeta) {
        this.emitPeerAndTransportStats();
        return;
      }

      const res = joinOrReconnectPlayer(this.hostRoom, this.hostMeta, pkt.clientId, pkt.name);
      if (!res.ok) {
        if (viaPeerId) {
          sendAction<CtrlPacket>(this.actCtrl, { kind: 'error', message: res.error, targetClientId: pkt.clientId }, viaPeerId);
        }
        this.publishRoomMqtt({ ch: 'ctrl', pkt: { kind: 'error', message: res.error, targetClientId: pkt.clientId } });
        return;
      }
      if (pkt.team !== undefined && this.hostRoom.phase === 'lobby') {
        const role = pkt.roleIdx ?? 1;
        selectPlayerSlot(this.hostRoom, pkt.clientId, pkt.team, role);
      }
      this.broadcastHostState();
      this.emitPeerAndTransportStats();
      return;
    }

    if (pkt.kind === 'cmd') {
      this.relayClientSeen.set(pkt.fromClientId, Date.now());
      if (this.hostRoom) {
        if (pkt.cmdId && !this.markCmdSeen(pkt.cmdId)) return;
        this.processHostCommand(pkt.fromClientId, pkt.msg, viaPeerId);
      }
      this.emitPeerAndTransportStats();
      return;
    }

    if (pkt.kind === 'state') {
      if (this.hostRoom) return;
      this.relayClientSeen.set(pkt.room.hostId, Date.now());
      for (const p of pkt.room.players) {
        if (p.clientId !== this.clientId && p.connected) {
          this.relayClientSeen.set(p.clientId, Date.now());
        }
      }

      if (pkt.room.hostId !== this.lastStateHostId) {
        this.lastStateHostId = pkt.room.hostId;
        this.lastAppliedStateSeq = -1;
      }
      if (typeof pkt.seq === 'number') {
        if (pkt.seq <= this.lastAppliedStateSeq) return;
        this.lastAppliedStateSeq = pkt.seq;
      }

      if (pkt.room.phase === 'lobby' || pkt.room.phase === 'load') {
        this.lastAppliedSnapT = -1;
      }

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
      this.refreshTransportStatus();

      const amInRoom = pkt.room.players.some(p => p.clientId === this.clientId);
      if (!amInRoom) {
        this.sendJoinReqToPeers();
        return;
      }
      this.callbacks.onRoomState?.(pkt.room);
      this.emitPeerAndTransportStats();
      return;
    }

    if (pkt.kind === 'error') {
      if (pkt.targetClientId && pkt.targetClientId !== this.clientId) return;
      if (this.joinTimeoutTimer !== null) {
        window.clearTimeout(this.joinTimeoutTimer);
        this.joinTimeoutTimer = null;
      }
      if (this.joinRetryTimer !== null) {
        window.clearInterval(this.joinRetryTimer);
        this.joinRetryTimer = null;
      }
      this.callbacks.onRoomError?.(pkt.message);
      return;
    }

    if (pkt.kind === 'kicked') {
      if (pkt.targetClientId && pkt.targetClientId !== this.clientId) return;
      this.leaveP2PRoom(true);
      this.callbacks.onRoomError?.('방장에 의해 방에서 내보내졌습니다.');
    }
  }

  private handleInputPacket(pkt: InputPacket, viaPeerId?: string) {
    if (!this.hostRoom || !pkt || this.hostRoom.phase !== 'play') return;
    const pl = this.hostRoom.players.find(p => p.clientId === pkt.fromClientId);
    if (!pl || pl.team === 2) return;
    this.relayClientSeen.set(pkt.fromClientId, Date.now());
    if (viaPeerId) {
      this.peerToClient.set(viaPeerId, pkt.fromClientId);
      this.clientToPeer.set(pkt.fromClientId, viaPeerId);
    }
    const slotKey = `${pl.team}_${pl.roleIdx}`;
    this.callbacks.onGameInput?.(slotKey, pkt.input);
  }

  private handleSnapshotPacket(snap: NetMatchSnapshot) {
    if (this.hostRoom || !snap) return;
    if (this.lastAppliedSnapT >= 0 && snap.t <= this.lastAppliedSnapT && this.lastAppliedSnapT - snap.t < 5) {
      return;
    }
    this.lastAppliedSnapT = snap.t;
    this.callbacks.onGameSnapshot?.(snap);
  }

  private handleEventPacket(raw: EventPacket) {
    if (this.hostRoom || !raw) return;
    if (typeof raw === 'object' && 'evId' in raw && 'event' in raw) {
      if (!this.markEventSeen(raw.evId)) return;
      this.callbacks.onGameEvent?.(raw.event);
    } else {
      this.callbacks.onGameEvent?.(raw as NetGameEvent);
    }
  }

  private handleEndedPacket(pkt: EndedPacket) {
    if (this.hostRoom || !pkt || typeof pkt.winTeam !== 'number') return;
    const mSeq = pkt.matchSeq ?? this.latestRoom?.matchSeq ?? 0;
    if (mSeq === this.lastEndedMatchSeq) return;
    this.lastEndedMatchSeq = mSeq;
    this.callbacks.onGameEnded?.(pkt.winTeam);
  }

  private bindRoomInstance(roomId: string) {
    const topic = `aetheria-room-${roomId}`;
    const room = joinRoom(trysteroRoomConfig(), topic);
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

    // Bind MQTT Serverless Relay Channel in parallel
    const mTopic = roomMqttTopic(roomId);
    this.roomMqttTopic = mTopic;
    if (this.mqttHub) {
      this.roomMqttUnsub = this.mqttHub.subscribe(mTopic, (senderCid, rawData) => {
        if (this.activeRoomId !== roomId || this.room !== room) return;
        const msg = rawData as MqttRoomWirePacket;
        if (!msg || typeof msg !== 'object') return;
        this.relayClientSeen.set(senderCid, Date.now());
        if (msg.ch === 'ctrl') {
          this.handleCtrlPacket(msg.pkt);
        } else if (msg.ch === 'input') {
          this.handleInputPacket(msg.pkt);
        } else if (msg.ch === 'snap') {
          this.handleSnapshotPacket(msg.snap);
        } else if (msg.ch === 'event') {
          if (this.markEventSeen(msg.evId)) {
            this.callbacks.onGameEvent?.(msg.event);
          }
        } else if (msg.ch === 'ended') {
          this.handleEndedPacket({ winTeam: msg.winTeam, matchSeq: msg.matchSeq });
        }
      });
    }

    room.onError(err => {
      if (this.room !== room) return;
      if (err.code === 'relay-failed') {
        this.refreshTransportStatus();
      } else if (err.code === 'peer-connect-failed') {
        // WebRTC ICE blocked by strict NAT/firewall; MQTT WSS relay automatically handles that peer
        this.emitPeerAndTransportStats();
      }
    });

    void room.ready
      .then(() => {
        if (this.room === room) this.refreshTransportStatus();
      })
      .catch(() => {});

    room.onPeerJoin(({ peerId }) => {
      if (this.room !== room) return;
      sendAction<CtrlPacket>(
        actCtrl,
        { kind: 'peer_hello', clientId: this.clientId, name: this.callbacks.getName() },
        peerId,
      );
      if (this.hostRoom) {
        sendAction<CtrlPacket>(actCtrl, { kind: 'state', room: this.hostRoom, seq: this.hostStateSeq }, peerId);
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
      this.emitPeerAndTransportStats();
    });

    room.onPeerLeave(({ peerId }) => {
      if (this.room !== room) return;
      const leftClientId = this.peerToClient.get(peerId);
      this.peerToClient.delete(peerId);
      if (leftClientId && this.clientToPeer.get(leftClientId) === peerId) {
        this.clientToPeer.delete(leftClientId);
      }

      // Only mark disconnected if not also recently active on MQTT relay
      const recentlySeenOnRelay =
        leftClientId !== undefined && Date.now() - (this.relayClientSeen.get(leftClientId) ?? 0) < 6000;

      if (this.hostRoom && leftClientId && !recentlySeenOnRelay) {
        const rp = this.hostRoom.players.find(p => p.clientId === leftClientId);
        if (rp) {
          rp.connected = false;
          this.broadcastHostState();
        }
      } else if (
        this.latestRoom &&
        leftClientId &&
        !recentlySeenOnRelay &&
        leftClientId === this.latestRoom.hostId &&
        this.latestRoom.phase === 'lobby'
      ) {
        this.tryLobbyHostMigration(leftClientId);
      }
      this.emitPeerAndTransportStats();
    });

    actCtrl.onMessage((raw, { peerId }) => {
      if (this.room !== room) return;
      this.handleCtrlPacket(raw as unknown as CtrlPacket, peerId);
    });

    actInput.onMessage((raw, { peerId }) => {
      if (this.room !== room) return;
      this.handleInputPacket(raw as unknown as InputPacket, peerId);
    });

    actSnap.onMessage(raw => {
      if (this.room !== room) return;
      this.handleSnapshotPacket(raw as unknown as NetMatchSnapshot);
    });

    actEvent.onMessage(raw => {
      if (this.room !== room) return;
      this.handleEventPacket(raw as unknown as EventPacket);
    });

    actEnded.onMessage(raw => {
      if (this.room !== room) return;
      this.handleEndedPacket(raw as unknown as EndedPacket);
    });
  }

  private tryLobbyHostMigration(leftHostId: string) {
    if (!this.latestRoom || this.latestRoom.phase !== 'lobby') return;
    const candidates = this.latestRoom.players
      .filter(
        p =>
          p.clientId !== leftHostId &&
          (p.clientId === this.clientId ||
            this.clientToPeer.has(p.clientId) ||
            this.relayClientSeen.has(p.clientId)),
      )
      .sort((a, b) => a.clientId.localeCompare(b.clientId));
    if (candidates[0]?.clientId === this.clientId) {
      const promoted = cloneRoom(this.latestRoom);
      promoted.players = promoted.players.filter(p => p.clientId !== leftHostId);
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
  }

  private sendStateToTarget(peerId?: string) {
    if (!this.hostRoom) return;
    const snap = cloneRoom(this.hostRoom);
    const pkt: CtrlPacket = { kind: 'state', room: snap, seq: this.hostStateSeq };
    if (peerId) {
      sendAction<CtrlPacket>(this.actCtrl, pkt, peerId);
    }
    this.publishRoomMqtt({ ch: 'ctrl', pkt });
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

    if (this.hostBeaconTimer !== null) {
      window.clearInterval(this.hostBeaconTimer);
    }
    this.hostBeaconTimer = window.setInterval(() => {
      if (!this.hostRoom || !this.activeRoomId) return;
      const beacon: CtrlPacket = {
        kind: 'host_beacon',
        hostClientId: this.clientId,
        roomId: this.activeRoomId,
        playerCount: this.hostRoom.players.length,
      };
      this.publishRoomMqtt({ ch: 'ctrl', pkt: beacon });
    }, 2200);
  }

  private broadcastHostState() {
    if (!this.hostRoom) return;
    this.hostStateSeq += 1;
    this.latestRoom = this.hostRoom;
    const snap = cloneRoom(this.hostRoom);
    const pkt: CtrlPacket = { kind: 'state', room: snap, seq: this.hostStateSeq };
    sendAction<CtrlPacket>(this.actCtrl, pkt);
    this.publishRoomMqtt({ ch: 'ctrl', pkt });
    this.callbacks.onRoomState?.(snap);
  }

  private sendJoinReqToPeers() {
    if (this.hostRoom || !this.activeRoomId) return;
    const pkt: CtrlPacket = {
      kind: 'join_req',
      clientId: this.clientId,
      name: this.callbacks.getName(),
      team: this.pendingDesiredSlot?.team,
      roleIdx: this.pendingDesiredSlot?.roleIdx,
    };
    sendAction<CtrlPacket>(this.actCtrl, pkt);
    this.publishRoomMqtt({ ch: 'ctrl', pkt });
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
    this.refreshTransportStatus();
    this.broadcastHostState();
    void this.mqttHub?.waitUntilReady(3000).then(ok => {
      if (ok && this.hostRoom === room && this.activeRoomId === roomId) {
        this.broadcastHostState();
      }
    });
  }

  private joinP2PRoom(
    rawRoomId: string,
    _name: string,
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
    this.bindRoomInstance(roomId);
    this.refreshTransportStatus();

    this.sendJoinReqToPeers();
    void this.mqttHub?.waitUntilReady(2500).then(ok => {
      if (ok && this.activeRoomId === roomId && !this.latestRoom && !this.hostRoom) {
        this.sendJoinReqToPeers();
      }
    });

    let retries = 0;
    this.joinRetryTimer = window.setInterval(() => {
      retries += 1;
      if (this.latestRoom || this.hostRoom || retries > 18 || this.activeRoomId !== roomId) {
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
        const anyRelayOpen =
          (this.mqttHub?.getConnectedBrokerCount() ?? 0) > 0 || this.getOpenNostrRelayCount() > 0;
        if (!anyRelayOpen) {
          this.callbacks.onRoomError?.(
            '네트워크 또는 릴레이 서버에 연결할 수 없습니다. 인터넷 상태나 학교/사내 방화벽 설정을 확인해 주세요.',
          );
        } else {
          this.callbacks.onRoomError?.(
            `방 코드(${roomId})를 찾을 수 없습니다. 방장이 접속 중인지 확인하거나 직접 같은 코드로 방을 새로 만들어 주세요.`,
          );
        }
      }
    }, 12000);
  }

  private processHostCommand(senderId: string, msg: ClientToServerMsg, senderPeerId?: string) {
    const room = this.hostRoom;
    const meta = this.hostMeta;
    if (!room || !meta) return;

    const player = room.players.find(p => p.clientId === senderId);

    if (msg.type === 'room:leave') {
      if (!player) return;
      room.players = room.players.filter(p => p.clientId !== senderId);
      this.relayClientSeen.delete(senderId);
      pushRoomChat(room, meta, `${player.name} 님이 방을 나갔습니다.`, undefined, true);
      if (room.draftSlots && (player.team === 0 || player.team === 1)) {
        const ds = room.draftSlots[player.team].find(s => s.clientId === senderId);
        if (ds) {
          ds.clientId = null;
          ds.summonerName = (player.team === 0 ? ALLY_BOT_NAMES : ENEMY_BOT_NAMES)[ds.roleIdx] + ' (AI)';
        }
      }
      this.broadcastHostState();
      this.emitPeerAndTransportStats();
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
      this.relayClientSeen.delete(msg.targetClientId);
      pushRoomChat(room, meta, `${target.name} 님이 방장에 의해 내보내졌습니다.`, undefined, true);
      const targetPeer = this.clientToPeer.get(msg.targetClientId);
      if (targetPeer) {
        sendAction<CtrlPacket>(this.actCtrl, { kind: 'kicked', targetClientId: msg.targetClientId }, targetPeer);
      }
      this.publishRoomMqtt({ ch: 'ctrl', pkt: { kind: 'kicked', targetClientId: msg.targetClientId } });
      this.broadcastHostState();
      this.emitPeerAndTransportStats();
      return;
    }

    if (msg.type === 'room:selectSlot') {
      const res = selectPlayerSlot(room, senderId, msg.team, msg.roleIdx);
      if (!res.ok) {
        if (senderId === this.clientId) this.callbacks.onRoomError?.(res.error);
        else {
          if (senderPeerId) {
            sendAction<CtrlPacket>(this.actCtrl, { kind: 'error', message: res.error, targetClientId: senderId }, senderPeerId);
          }
          this.publishRoomMqtt({ ch: 'ctrl', pkt: { kind: 'error', message: res.error, targetClientId: senderId } });
        }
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
  // SERVERLESS MULTI-QUEUE MATCHMAKING (TRYSTERO WEBRTC + MQTT WSS RELAY)
  // =========================================================================

  joinQuickQueue(mode: RoomMode, roleIdx: number) {
    this.leaveQuickQueue(false);
    this.queueMode = mode;
    this.queueRoleIdx = Math.max(0, Math.min(4, roleIdx));
    this.queueJoinedAt = Date.now();
    this.queued = true;
    this.queueMatched = false;

    const topic = `aetheria-queue-${mode}`;
    const qRoom = joinRoom(trysteroRoomConfig(), topic);
    this.queueRoom = qRoom;
    const actQueue = qRoom.makeAction<JsonValue>('q');
    this.actQueue = actQueue;

    const mTopic = queueMqttTopic(mode);
    this.queueMqttTopic = mTopic;

    const makeSelfEntry = (): QuickQueuePlayer => ({
      clientId: this.clientId,
      name: this.callbacks.getName(),
      mode: this.queueMode,
      roleIdx: this.queueRoleIdx,
      joinedAt: this.queueJoinedAt,
    });

    const handleQueuePacket = (pkt: QueuePacket) => {
      if (this.queueRoom !== qRoom || !this.queued) return;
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
    };

    if (this.mqttHub) {
      this.queueMqttUnsub = this.mqttHub.subscribe(mTopic, (_sender, rawData) => {
        handleQueuePacket(rawData as QueuePacket);
      });
    }

    const now = Date.now();
    this.queuePeers.set(this.clientId, { player: makeSelfEntry(), lastSeen: now, firstSeen: now });

    qRoom.onError(() => {});

    qRoom.onPeerJoin(({ peerId }) => {
      if (this.queueRoom !== qRoom || !this.queued) return;
      sendAction<QueuePacket>(actQueue, { kind: 'q_beat', player: makeSelfEntry() }, peerId);
    });

    actQueue.onMessage(raw => {
      handleQueuePacket(raw as unknown as QueuePacket);
    });

    const broadcastBeat = () => {
      if (!this.queued || this.queueRoom !== qRoom) return;
      const pkt: QueuePacket = { kind: 'q_beat', player: makeSelfEntry() };
      sendAction<QueuePacket>(actQueue, pkt);
      this.mqttHub?.publish(mTopic, pkt);
    };

    broadcastBeat();
    void this.mqttHub?.waitUntilReady(2500).then(ok => {
      if (ok) broadcastBeat();
    });

    this.queueBeatTimer = window.setInterval(() => {
      if (!this.queued || this.queueRoom !== qRoom) return;
      const self = makeSelfEntry();
      const prev = this.queuePeers.get(this.clientId);
      this.queuePeers.set(this.clientId, {
        player: self,
        lastSeen: Date.now(),
        firstSeen: prev?.firstSeen ?? Date.now(),
      });
      broadcastBeat();
    }, 1050);

    this.queueTickTimer = window.setInterval(() => {
      if (!this.queued || this.queueRoom !== qRoom) return;
      const t = Date.now();
      for (const [cid, entry] of this.queuePeers.entries()) {
        if (cid !== this.clientId && t - entry.lastSeen > 5000) {
          this.queuePeers.delete(cid);
        }
      }
      this.emitQueueSnapshot();
      this.tryCoordinateQueueMatch(false);
    }, 450);

    this.emitQueueSnapshot();
    this.refreshTransportStatus();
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
    if (this.queued) {
      const leavePkt: QueuePacket = { kind: 'q_leave', clientId: this.clientId };
      if (this.actQueue) sendAction<QueuePacket>(this.actQueue, leavePkt);
      if (this.queueMqttTopic) this.mqttHub?.publish(this.queueMqttTopic, leavePkt);
    }
    if (this.queueMqttUnsub) {
      this.queueMqttUnsub();
      this.queueMqttUnsub = null;
    }
    this.queueMqttTopic = null;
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
    this.refreshTransportStatus();
  }

  startQueueNow() {
    if (!this.queued) return;
    if (!this.tryCoordinateQueueMatch(true)) {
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
    const stableEnough = batch.length >= cap || batch.every(b => Date.now() - b.firstSeen >= 2000);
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

    // Stop beat/tick timers immediately, flush q_match over BOTH WebRTC and MQTT, and open host room before tearing down qRoom!
    if (this.queueBeatTimer !== null) {
      window.clearInterval(this.queueBeatTimer);
      this.queueBeatTimer = null;
    }
    if (this.queueTickTimer !== null) {
      window.clearInterval(this.queueTickTimer);
      this.queueTickTimer = null;
    }

    const oldActQueue = this.actQueue;
    const oldQRoom = this.queueRoom;
    const oldQUnsub = this.queueMqttUnsub;
    const oldQMqttTopic = this.queueMqttTopic;
    const mode = this.queueMode;
    const fallbackRole = this.queueRoleIdx;

    if (oldQMqttTopic) {
      this.mqttHub?.publish(oldQMqttTopic, matchPkt);
    }
    const webrtcFlushP = oldActQueue
      ? oldActQueue.send(matchPkt as unknown as JsonValue).catch(() => {})
      : Promise.resolve();

    this.queueRoom = null;
    this.actQueue = null;
    this.queueMqttUnsub = null;
    this.queueMqttTopic = null;
    this.queued = false;
    this.queuePeers.clear();
    this.emitQueueSnapshot();

    // Open the matched host room right away so arriving guests find the room open immediately
    this.createP2PRoom({
      name: this.callbacks.getName(),
      mode,
      team: mine?.team ?? 0,
      roleIdx: mine?.roleIdx ?? fallbackRole,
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

    void webrtcFlushP.finally(() => {
      window.setTimeout(() => {
        oldQUnsub?.();
        if (oldQRoom) void oldQRoom.leave().catch(() => {});
      }, 600);
    });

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
        : 'P2P · 릴레이 대기열에서 다른 플레이어를 찾는 중…';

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
      if (this.getLiveWebRtcPeerIds().length > 0) {
        sendAction<NetMatchSnapshot>(this.actSnap, msg.snap);
      }
      if (this.anyPlayerNeedsRelay() && now - this.lastMqttSnapSendAt >= 65) {
        this.lastMqttSnapSendAt = now;
        this.publishRoomMqtt({ ch: 'snap', snap: msg.snap });
      }
      return;
    }

    if (msg.type === 'game:event') {
      if (!this.hostRoom || (this.hostRoom.phase !== 'play' && this.hostRoom.phase !== 'end')) return;
      const evId = this.nextId('ev');
      if (this.getLiveWebRtcPeerIds().length > 0) {
        sendAction<EventPacket>(this.actEvent, { evId, event: msg.event });
      }
      this.publishRoomMqtt({ ch: 'event', evId, event: msg.event }, evId);
      return;
    }

    if (msg.type === 'game:ended') {
      if (!this.hostRoom || this.hostRoom.phase !== 'play') return;
      this.hostRoom.phase = 'end';
      this.broadcastHostState();
      const pkt: EndedPacket = { winTeam: msg.winTeam, matchSeq: this.hostRoom.matchSeq };
      if (this.getLiveWebRtcPeerIds().length > 0) {
        sendAction<EndedPacket>(this.actEnded, pkt);
      }
      this.publishRoomMqtt({ ch: 'ended', winTeam: msg.winTeam, matchSeq: this.hostRoom.matchSeq });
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
      const pkt: InputPacket = { fromClientId: this.clientId, slotKey, input: msg.input };

      if (this.hasLiveWebRtcForClient(curRoom.hostId)) {
        const target = this.hostPeerId ?? this.clientToPeer.get(curRoom.hostId) ?? undefined;
        sendAction<InputPacket>(this.actInput, pkt, target);
      } else {
        this.publishRoomMqtt({ ch: 'input', pkt });
      }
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
        const nextHost =
          this.hostRoom.players.find(p => p.clientId !== this.clientId && p.connected) ??
          this.hostRoom.players.find(p => p.clientId !== this.clientId);
        if (nextHost && this.hostMeta) {
          this.hostRoom.players = this.hostRoom.players.filter(p => p.clientId !== this.clientId);
          this.hostRoom.hostId = nextHost.clientId;
          nextHost.ready = true;
          this.hostStateSeq += 1;
          pushRoomChat(this.hostRoom, this.hostMeta, `${nextHost.name} 님이 새로운 방장이 되었습니다.`, undefined, true);
          const pkt: CtrlPacket = { kind: 'state', room: cloneRoom(this.hostRoom), seq: this.hostStateSeq };
          sendAction<CtrlPacket>(this.actCtrl, pkt);
          this.publishRoomMqtt({ ch: 'ctrl', pkt });
        }
      } else if (this.activeRoomId) {
        const cmdId = this.nextId('cmd');
        const pkt: CtrlPacket = { kind: 'cmd', fromClientId: this.clientId, msg, cmdId };
        const target = this.hostPeerId ?? undefined;
        if (this.actCtrl) sendAction<CtrlPacket>(this.actCtrl, pkt, target);
        this.publishRoomMqtt({ ch: 'ctrl', pkt }, cmdId);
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
    } else if (this.latestRoom && this.activeRoomId) {
      const cmdId = this.nextId('cmd');
      const pkt: CtrlPacket = { kind: 'cmd', fromClientId: this.clientId, msg, cmdId };
      if (this.actCtrl) {
        const target = this.hostPeerId ?? this.clientToPeer.get(this.latestRoom.hostId) ?? undefined;
        sendAction<CtrlPacket>(this.actCtrl, pkt, target);
      }
      this.publishRoomMqtt({ ch: 'ctrl', pkt }, cmdId);
    }
  }
}

export { MAX_SPECTATORS };
