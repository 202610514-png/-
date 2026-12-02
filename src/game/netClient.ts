import type {
  ClientToServerMsg,
  NetGameEvent,
  NetMatchSnapshot,
  NetPlayerInput,
  RoomState,
  ServerToClientMsg,
} from '../../shared/multiplayer';

export type NetConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface AetheriaNetCallbacks {
  getName: () => string;
  onStatusChange?: (status: NetConnectionStatus, reconnectAttempt: number) => void;
  onWelcome?: (clientId: string) => void;
  onRoomState?: (room: RoomState) => void;
  onRoomLeft?: () => void;
  onRoomError?: (message: string) => void;
  onGameInput?: (slotKey: string, input: NetPlayerInput) => void;
  onGameSnapshot?: (snap: NetMatchSnapshot) => void;
  onGameEvent?: (event: NetGameEvent) => void;
  onGameEnded?: (winTeam: number) => void;
}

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
  // If user pasted multi-word text like "방 코드: A7K9P2", pull the alphanumeric code token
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
  const origin = window.location.origin;
  if (origin.includes('://ais-dev-')) {
    return origin.replace('://ais-dev-', '://ais-pre-');
  }
  return origin;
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

/**
 * Reusable WebSocket multiplayer client for AETHERIA RIFT:
 * - Connects to /ws using URL ?room= code or room actions
 * - Auto-reconnects with exponential backoff, heartbeat ping/pong, and browser online/visibility hooks
 * - Rate-limits high-frequency continuous inputs (move, aim) and buffers discrete inputs during brief drops
 */
export class AetheriaNetClient {
  readonly clientId: string;
  private callbacks: AetheriaNetCallbacks;
  private ws: WebSocket | null = null;
  private disposed = false;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectAttempt = 0;
  private lastPongAt = 0;
  private status: NetConnectionStatus = 'disconnected';
  private pendingRoomJoin: string | null = null;
  private activeRoomId: string | null = null;
  private customServerUrl: string | null = null;

  // Rate-limiting & offline queue state
  private lastMoveSendAt = 0;
  private lastAimSendAt = 0;
  private lastSnapSendAt = 0;
  private queuedMsgs: { msg: ClientToServerMsg; queuedAt: number }[] = [];

  constructor(clientId: string, callbacks: AetheriaNetCallbacks) {
    this.clientId = clientId;
    this.callbacks = callbacks;
    try {
      const saved = localStorage.getItem('aetheria_server_url');
      if (saved) this.customServerUrl = saved;
    } catch {
      // ignore storage errors
    }
  }

  setPendingJoinRoom(roomId: string | null) {
    this.pendingRoomJoin = roomId ? extractRoomCodeFromInput(roomId) : null;
  }

  setCustomServerUrl(raw: string) {
    const trimmed = raw.trim();
    this.customServerUrl = trimmed || null;
    try {
      if (this.customServerUrl) localStorage.setItem('aetheria_server_url', this.customServerUrl);
      else localStorage.removeItem('aetheria_server_url');
    } catch {
      // ignore
    }
    this.reconnectAttempt = 0;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.openSocket();
  }

  getStatus(): NetConnectionStatus {
    return this.status;
  }

  private setStatus(next: NetConnectionStatus) {
    this.status = next;
    this.callbacks.onStatusChange?.(next, this.reconnectAttempt);
  }

  connect() {
    this.disposed = false;
    window.addEventListener('online', this.onBrowserOnline);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.openSocket();
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('online', this.onBrowserOnline);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.clearTimers();
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected');
  }

  private clearTimers() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private onBrowserOnline = () => {
    if (this.disposed) return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.reconnectAttempt = 0;
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.openSocket();
    }
  };

  private onVisibilityChange = () => {
    if (this.disposed || document.visibilityState !== 'visible') return;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      this.reconnectAttempt = 0;
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.openSocket();
    }
  };

  private normalizeWsUrl(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      if (trimmed.startsWith('ws://') || trimmed.startsWith('wss://')) {
        return trimmed.endsWith('/ws') ? trimmed : `${trimmed.replace(/\/$/, '')}/ws`;
      }
      const withProto = trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `http://${trimmed}`;
      const u = new URL(withProto);
      const p = u.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${p}//${u.host}/ws`;
    } catch {
      return null;
    }
  }

  private resolveWsUrl(): string | null {
    if (typeof window === 'undefined') return null;
    if (this.customServerUrl) {
      const normalized = this.normalizeWsUrl(this.customServerUrl);
      if (normalized) return normalized;
    }
    try {
      const serverParam = new URLSearchParams(window.location.search).get('server')?.trim();
      if (serverParam) {
        const normalized = this.normalizeWsUrl(serverParam);
        if (normalized) return normalized;
      }
    } catch {
      // ignore invalid ?server= param
    }
    if (window.location.protocol === 'file:') {
      return 'ws://localhost:3000/ws';
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private openSocket() {
    if (this.disposed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    const wsUrl = this.resolveWsUrl();
    if (!wsUrl) {
      this.setStatus('disconnected');
      return;
    }
    if (
      window.location.protocol === 'file:' &&
      this.reconnectAttempt >= 1 &&
      !this.customServerUrl &&
      !new URLSearchParams(window.location.search).get('server')
    ) {
      this.setStatus('disconnected');
      return;
    }
    this.setStatus(this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting');

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this.setStatus('disconnected');
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.disposed || this.ws !== ws) return;
      this.reconnectAttempt = 0;
      this.lastPongAt = Date.now();
      this.setStatus('connected');

      ws.send(
        JSON.stringify({
          type: 'hello',
          clientId: this.clientId,
          name: this.callbacks.getName(),
        } satisfies ClientToServerMsg),
      );

      this.startHeartbeat(ws);
    };

    ws.onmessage = ev => {
      if (this.disposed || this.ws !== ws) return;
      this.lastPongAt = Date.now();
      let msg: ServerToClientMsg;
      try {
        msg = JSON.parse(String(ev.data)) as ServerToClientMsg;
      } catch {
        return;
      }

      if (msg.type === 'pong') return;

      if (msg.type === 'welcome') {
        this.callbacks.onWelcome?.(msg.clientId);
        if (this.pendingRoomJoin) {
          const code = this.pendingRoomJoin;
          this.pendingRoomJoin = null;
          this.sendRaw({
            type: 'room:join',
            roomId: code,
            name: this.callbacks.getName(),
          });
        }
        this.flushQueue();
        return;
      }

      if (msg.type === 'room:error') {
        this.callbacks.onRoomError?.(msg.message);
        return;
      }

      if (msg.type === 'room:left') {
        this.activeRoomId = null;
        this.queuedMsgs = [];
        this.callbacks.onRoomLeft?.();
        return;
      }

      if (msg.type === 'room:state') {
        this.activeRoomId = msg.room.roomId;
        this.callbacks.onRoomState?.(msg.room);
        return;
      }

      if (msg.type === 'game:input') {
        this.callbacks.onGameInput?.(msg.slotKey, msg.input);
        return;
      }

      if (msg.type === 'game:snapshot') {
        this.callbacks.onGameSnapshot?.(msg.snap);
        return;
      }

      if (msg.type === 'game:event') {
        this.callbacks.onGameEvent?.(msg.event);
        return;
      }

      if (msg.type === 'game:ended') {
        this.callbacks.onGameEnded?.(msg.winTeam);
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      if (this.disposed) return;

      // Preserve active room for auto-rejoin fallback if needed
      if (this.activeRoomId && !this.pendingRoomJoin) {
        // Server keeps clientRoom on short disconnects; only set fallback if room:error happens
      }

      this.reconnectAttempt += 1;
      if (
        window.location.protocol === 'file:' &&
        this.reconnectAttempt >= 1 &&
        !this.customServerUrl &&
        !new URLSearchParams(window.location.search).get('server')
      ) {
        this.setStatus('disconnected');
        return;
      }
      this.setStatus('reconnecting');
      const delayMs = Math.min(4000, 600 * Math.pow(1.6, Math.min(4, this.reconnectAttempt - 1)));
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        this.openSocket();
      }, delayMs);
    };

    ws.onerror = () => {
      // onclose handles scheduling reconnect cleanly
    };
  }

  private startHeartbeat(ws: WebSocket) {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
    }
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
      const now = Date.now();
      if (now - this.lastPongAt > 22_000) {
        ws.close();
        return;
      }
      ws.send(JSON.stringify({ type: 'ping', t: now } satisfies ClientToServerMsg));
    }, 9_000);
  }

  private flushQueue() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    const toSend = this.queuedMsgs.filter(q => now - q.queuedAt < 3_000);
    this.queuedMsgs = [];
    for (const q of toSend) {
      this.sendRaw(q.msg);
    }
  }

  private sendRaw(msg: ClientToServerMsg): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  send(msg: ClientToServerMsg) {
    const now = performance.now();

    // Rate-limit continuous high-frequency packets so 5-player rooms stay smooth
    if (msg.type === 'game:snapshot') {
      if (now - this.lastSnapSendAt < 45) return;
      this.lastSnapSendAt = now;
    } else if (msg.type === 'game:input') {
      if (msg.input.kind === 'move') {
        if (now - this.lastMoveSendAt < 45) return;
        this.lastMoveSendAt = now;
      } else if (msg.input.kind === 'skillChargeAim') {
        if (now - this.lastAimSendAt < 50) return;
        this.lastAimSendAt = now;
      }
    }

    if (this.sendRaw(msg)) return;

    // Buffer non-snapshot/non-aim messages briefly while auto-reconnecting
    const isVolatile =
      msg.type === 'game:snapshot' ||
      msg.type === 'ping' ||
      (msg.type === 'game:input' && msg.input.kind === 'skillChargeAim');
    if (!isVolatile) {
      this.queuedMsgs.push({ msg, queuedAt: Date.now() });
      if (this.queuedMsgs.length > 24) this.queuedMsgs.shift();
    }
  }
}
