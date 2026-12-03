import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  MAX_ROOM_PLAYERS,
  MAX_SPECTATORS,
  type ClientToServerMsg,
  type DraftSlotState,
  type QuickQueuePlayer,
  type RoomChatMsg,
  type RoomMode,
  type RoomPlayer,
  type RoomState,
  type RoomTeam,
  type RuneProfileNet,
  type ServerToClientMsg,
} from './shared/multiplayer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLY_BOT_NAMES = ['심술두꺼비', '돌거북', '어스름늑대', '칼날부리', '바위게'];
const ENEMY_BOT_NAMES = ['핏빛칼날', '강철심장', '밤그림자', '붉은파수', '협곡수호자'];
const DRAGON_ELEMENTS = ['infernal', 'mountain', 'ocean', 'cloud', 'hextech', 'chemtech'];

const CHAMP_IDS = [
  'yasuo', 'yone', 'diana', 'pyke', 'akali', 'mordekaiser', 'garen', 'sylas',
  'volibear', 'zac', 'hecarim', 'darius', 'pantheon', 'sett', 'missfortune', 'leblanc',
  'lucian', 'masteryi', 'leesin', 'viego', 'blitzcrank', 'xinzhao', 'aatrox', 'kayn',
];

const ROLE_PREFERRED: string[][] = [
  ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'sett', 'pantheon', 'darius', 'volibear', 'hecarim', 'zac', 'garen', 'mordekaiser', 'sylas', 'yasuo', 'yone', 'akali', 'lucian', 'blitzcrank'],
  ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'sett', 'pantheon', 'hecarim', 'zac', 'volibear', 'darius', 'diana', 'sylas', 'yone', 'mordekaiser', 'pyke', 'akali', 'blitzcrank'],
  ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'leblanc', 'lucian', 'sett', 'pantheon', 'sylas', 'yasuo', 'yone', 'akali', 'diana', 'missfortune', 'garen', 'blitzcrank'],
  ['lucian', 'missfortune', 'yasuo', 'yone', 'akali', 'diana', 'pyke', 'sylas'],
  ['blitzcrank', 'leblanc', 'sett', 'pantheon', 'pyke', 'zac', 'volibear', 'hecarim', 'darius', 'garen', 'mordekaiser', 'sylas', 'diana'],
];

const DRAFT_PHASES: [0 | 1, number][][] = [
  [[0, 0]],
  [[1, 0], [1, 1]],
  [[0, 1], [0, 2]],
  [[1, 2], [1, 3]],
  [[0, 3], [0, 4]],
  [[1, 4]],
];

function defaultSpellsForRole(roleIdx: number): [number, number] {
  return [0, roleIdx === 1 ? 8 : roleIdx === 3 || roleIdx === 4 ? 2 : 1];
}

function defaultRunesForChamp(champId: string, roleIdx: number): RuneProfileNet {
  if (champId === 'sylas' || champId === 'diana' || champId === 'akali' || champId === 'leblanc') {
    return { p: 1, k: 0, r: [0, 0, 0], s: 2, sel: [[0, 0], [1, 0]] };
  }
  if (['mordekaiser', 'garen', 'volibear', 'hecarim', 'darius', 'pantheon', 'sett', 'xinzhao', 'aatrox'].includes(champId)) {
    return { p: 0, k: 1, r: [0, 0, 0], s: 3, sel: [[0, 0], [1, 0]] };
  }
  if (champId === 'zac') return { p: 3, k: 1, r: [0, 0, 0], s: 2, sel: [[0, 0], [1, 0]] };
  if (champId === 'pyke') return { p: 1, k: 3, r: [0, 0, 0], s: 3, sel: [[0, 0], [1, 0]] };
  if (champId === 'blitzcrank') return { p: 3, k: 1, r: [0, 0, 0], s: 4, sel: [[0, 0], [1, 0]] };
  if (roleIdx === 4) return { p: 3, k: 2, r: [0, 0, 0], s: 4, sel: [[0, 0], [1, 0]] };
  return { p: 0, k: 0, r: [0, 0, 0], s: 1, sel: [[0, 0], [1, 0]] };
}

function pickAiChampForRole(roleIdx: number, usedOnTeam: Set<number>): number {
  const prefIds = ROLE_PREFERRED[roleIdx] ?? ROLE_PREFERRED[2];
  const preferred = prefIds
    .map(id => CHAMP_IDS.indexOf(id))
    .filter(idx => idx >= 0 && !usedOnTeam.has(idx));
  if (preferred.length > 0) {
    return preferred[(Math.random() * Math.min(3, preferred.length)) | 0];
  }
  for (let i = 0; i < CHAMP_IDS.length; i++) {
    if (!usedOnTeam.has(i)) return i;
  }
  return roleIdx % CHAMP_IDS.length;
}

function genRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[(Math.random() * chars.length) | 0];
  }
  return out;
}

function genClientId(): string {
  return 'c_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

interface InternalRoom {
  state: RoomState;
  chatSeq: number;
  loadStartAt: number;
  aiPickCooldown: number;
  lastEmptyAt: number | null;
}

const rooms = new Map<string, InternalRoom>();
const clientRoom = new Map<string, string>();
const clientSocket = new Map<string, WebSocket>();
const socketClient = new Map<WebSocket, string>();
const clientRate = new Map<string, { moveAt: number; aimAt: number; snapAt: number }>();
const queueWaiters = new Map<string, QuickQueuePlayer>();

function sendToClient(clientId: string, msg: ServerToClientMsg) {
  const ws = clientSocket.get(clientId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: InternalRoom, msg?: ServerToClientMsg) {
  const payload = JSON.stringify(msg ?? { type: 'room:state', room: room.state });
  for (const p of room.state.players) {
    const ws = clientSocket.get(p.clientId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function pushChat(room: InternalRoom, text: string, sender?: string, system = false) {
  const entry: RoomChatMsg = {
    id: ++room.chatSeq,
    text,
    ...(sender ? { sender } : {}),
    ...(system ? { system: true } : {}),
  };
  room.state.chat.push(entry);
  if (room.state.chat.length > 60) {
    room.state.chat.shift();
  }
}

function findOpenSlot(room: InternalRoom, preferredTeam?: 0 | 1, preferredRole?: number): { team: 0 | 1; roleIdx: number } | null {
  const teams: (0 | 1)[] = room.state.mode === 'coop' ? [0] : preferredTeam === 1 ? [1, 0] : [0, 1];
  const roleOrder = [1, 2, 0, 3, 4];
  if (preferredRole !== undefined && preferredRole >= 0 && preferredRole <= 4) {
    const t0 = preferredTeam ?? 0;
    if (teams.includes(t0)) {
      const taken = room.state.players.some(p => p.team === t0 && p.roleIdx === preferredRole);
      if (!taken) return { team: t0, roleIdx: preferredRole };
    }
  }
  for (const t of teams) {
    for (const r of roleOrder) {
      if (!room.state.players.some(p => p.team === t && p.roleIdx === r)) {
        return { team: t, roleIdx: r };
      }
    }
  }
  return null;
}

function buildInitialDraftForRoom(room: InternalRoom) {
  const makeTeam = (team: 0 | 1): DraftSlotState[] => {
    const humansOnTeam = room.state.players.filter(p => p.team === team);
    const takenRoles = new Set(humansOnTeam.map(h => h.roleIdx));
    const openRoles = [0, 1, 2, 3, 4].filter(r => !takenRoles.has(r));

    const slots: DraftSlotState[] = [];
    for (const h of humansOnTeam) {
      const sp = defaultSpellsForRole(h.roleIdx);
      slots.push({
        team,
        slotIdx: 0,
        roleIdx: h.roleIdx,
        clientId: h.clientId,
        summonerName: h.name,
        champIdx: null,
        skinIdx: 0,
        locked: false,
        spells: sp,
        runes: defaultRunesForChamp('yasuo', h.roleIdx),
      });
    }
    for (const r of openRoles) {
      const sp = defaultSpellsForRole(r);
      const botNames = team === 0 ? ALLY_BOT_NAMES : ENEMY_BOT_NAMES;
      slots.push({
        team,
        slotIdx: 0,
        roleIdx: r,
        clientId: null,
        summonerName: botNames[r],
        champIdx: null,
        skinIdx: 0,
        locked: false,
        spells: sp,
        runes: defaultRunesForChamp('yasuo', r),
      });
    }

    // Put jungler / humans early for natural draft flow, sort by roleIdx then assign slotIdx 0..4
    slots.sort((a, b) => a.roleIdx - b.roleIdx);
    slots.forEach((s, idx) => {
      s.slotIdx = idx;
    });
    return slots;
  };

  room.state.draftSlots = [makeTeam(0), makeTeam(1)];
  room.state.draftPhase = 0;
  room.state.finalPrep = false;
  room.state.phase = 'sel';
  room.state.dragonEl = DRAGON_ELEMENTS[(Math.random() * DRAGON_ELEMENTS.length) | 0];
  room.state.loadProgress = 0;
  room.state.matchSeq += 1;
  room.aiPickCooldown = 1;

  const hasHumanInPhase0 = DRAFT_PHASES[0].some(([t, si]) => !!room.state.draftSlots?.[t][si]?.clientId);
  room.state.timer = hasHumanInPhase0 ? 25 : 15;
  pushChat(room, '챔피언 선택이 시작되었습니다!', undefined, true);
}

function advancePhaseIfReady(room: InternalRoom) {
  const slots = room.state.draftSlots;
  if (!slots) return;
  if (room.state.finalPrep) return;
  const targets = DRAFT_PHASES[room.state.draftPhase] || [];
  const allLocked = targets.every(([t, si]) => slots[t][si]?.locked);
  if (!allLocked) return;

  if (room.state.draftPhase < DRAFT_PHASES.length - 1) {
    room.state.draftPhase += 1;
    const nextTargets = DRAFT_PHASES[room.state.draftPhase] || [];
    const hasHuman = nextTargets.some(([t, si]) => !!slots[t][si]?.clientId);
    room.state.timer = hasHuman ? 25 : 12;
    room.aiPickCooldown = 1;
  } else {
    room.state.finalPrep = true;
    room.state.timer = 5;
    pushChat(room, '모든 챔피언 선택 완료! 잠시 후 협곡에 입장합니다.', undefined, true);
  }
}

function removeClientFromRoom(clientId: string, notifySelf = true) {
  const rId = clientRoom.get(clientId);
  if (!rId) return;
  clientRoom.delete(clientId);
  const room = rooms.get(rId);
  if (!room) return;

  const idx = room.state.players.findIndex(p => p.clientId === clientId);
  if (idx >= 0) {
    const removed = room.state.players[idx];
    room.state.players.splice(idx, 1);
    pushChat(room, `${removed.name} 님이 방을 나갔습니다.`, undefined, true);
    if (room.state.draftSlots && (removed.team === 0 || removed.team === 1)) {
      const ds = room.state.draftSlots[removed.team].find(s => s.clientId === clientId);
      if (ds) {
        ds.clientId = null;
        ds.summonerName = (removed.team === 0 ? ALLY_BOT_NAMES : ENEMY_BOT_NAMES)[ds.roleIdx] + ' (AI)';
      }
    }
  }

  if (notifySelf) {
    sendToClient(clientId, { type: 'room:left' });
  }

  if (room.state.players.length === 0) {
    rooms.delete(rId);
    return;
  }

  if (room.state.hostId === clientId) {
    const nextHost = room.state.players.find(p => p.connected) ?? room.state.players[0];
    room.state.hostId = nextHost.clientId;
    nextHost.ready = true;
    pushChat(room, `${nextHost.name} 님이 새로운 방장이 되었습니다.`, undefined, true);
  }

  broadcastRoom(room);
}

function broadcastQueueMode(mode: RoomMode) {
  const players = Array.from(queueWaiters.values())
    .filter(w => w.mode === mode)
    .sort((a, b) => a.joinedAt - b.joinedAt);
  const now = Date.now();
  for (const w of players) {
    sendToClient(w.clientId, {
      type: 'queue:state',
      state: {
        queued: true,
        mode,
        players,
        elapsedSec: Math.max(0, Math.floor((now - w.joinedAt) / 1000)),
        statusText:
          players.length >= 2
            ? `${players.length}명 매칭됨 · 곧 전용 서버 방이 열립니다`
            : '전용 서버 대기열에서 다른 플레이어를 찾는 중…',
      },
    });
  }
}

function leaveServerQueue(clientId: string, notifySelf = true) {
  const existing = queueWaiters.get(clientId);
  if (!existing) return;
  queueWaiters.delete(clientId);
  if (notifySelf) {
    sendToClient(clientId, {
      type: 'queue:state',
      state: {
        queued: false,
        mode: existing.mode,
        players: [],
        elapsedSec: 0,
        statusText: '',
      },
    });
  }
  broadcastQueueMode(existing.mode);
}

function createMatchedServerRoom(mode: RoomMode, batch: QuickQueuePlayer[]) {
  if (batch.length === 0) return;
  let roomId = genRoomCode();
  while (rooms.has(roomId)) roomId = genRoomCode();

  const roleOrder = [1, 2, 0, 3, 4];
  const takenBlue = new Set<number>();
  const takenRed = new Set<number>();
  const players: RoomPlayer[] = [];

  batch.forEach((entry, idx) => {
    queueWaiters.delete(entry.clientId);
    removeClientFromRoom(entry.clientId, false);
    const team: 0 | 1 = mode === 'coop' ? 0 : idx % 2 === 0 ? 0 : 1;
    const taken = team === 0 ? takenBlue : takenRed;
    let roleIdx = entry.roleIdx;
    if (taken.has(roleIdx) || roleIdx < 0 || roleIdx > 4) {
      roleIdx = roleOrder.find(r => !taken.has(r)) ?? 0;
    }
    taken.add(roleIdx);
    players.push({
      clientId: entry.clientId,
      name: entry.name,
      team,
      roleIdx,
      ready: idx === 0,
      connected: Boolean(clientSocket.get(entry.clientId)?.readyState === WebSocket.OPEN),
    });
    clientRoom.set(entry.clientId, roomId);
  });

  const room: InternalRoom = {
    state: {
      roomId,
      hostId: players[0].clientId,
      mode,
      fillAi: true,
      phase: 'lobby',
      players,
      draftSlots: null,
      draftPhase: 0,
      finalPrep: false,
      timer: 0,
      loadProgress: 0,
      dragonEl: 'infernal',
      chat: [],
      matchSeq: 0,
    },
    chatSeq: 0,
    loadStartAt: 0,
    aiPickCooldown: 1,
    lastEmptyAt: null,
  };
  pushChat(room, `전용 서버 멀티 큐 매칭 완료 (${players.length}명)!`, undefined, true);
  rooms.set(roomId, room);
  for (const p of players) {
    sendToClient(p.clientId, {
      type: 'queue:state',
      state: { queued: false, mode, players: [], elapsedSec: 0, statusText: '' },
    });
  }
  broadcastRoom(room);
  broadcastQueueMode(mode);
}

function stepServerQueues(now = Date.now()) {
  for (const mode of ['coop', 'custom'] as RoomMode[]) {
    const list = Array.from(queueWaiters.values())
      .filter(w => w.mode === mode)
      .sort((a, b) => a.joinedAt - b.joinedAt);
    if (list.length === 0) continue;
    const cap = mode === 'coop' ? 5 : 10;
    const batch = list.slice(0, cap);
    const oldestWaitMs = now - batch[0].joinedAt;
    if (batch.length >= cap || (batch.length >= 2 && oldestWaitMs >= 2000)) {
      createMatchedServerRoom(mode, batch);
    } else {
      broadcastQueueMode(mode);
    }
  }
}

// 1-second server tick for Draft timers, AI picks, Loading screen & stale room cleanup
setInterval(() => {
  const now = Date.now();
  for (const [rId, room] of rooms.entries()) {
    const anyConnected = room.state.players.some(p => p.connected);
    if (!anyConnected) {
      if (!room.lastEmptyAt) room.lastEmptyAt = now;
      if (now - room.lastEmptyAt > 300_000) {
        rooms.delete(rId);
      }
      continue;
    }
    room.lastEmptyAt = null;

    if (room.state.phase === 'sel' && room.state.draftSlots) {
      const slots = room.state.draftSlots;
      if (room.state.finalPrep) {
        room.state.timer = Math.max(0, room.state.timer - 1);
        if (room.state.timer <= 0) {
          room.state.phase = 'load';
          room.state.loadProgress = 0;
          room.loadStartAt = now;
        }
        broadcastRoom(room);
        continue;
      }

      const targets = DRAFT_PHASES[room.state.draftPhase] || [];
      const unlockedAi = targets.filter(([t, si]) => {
        const s = slots[t][si];
        return s && !s.clientId && !s.locked;
      });
      if (unlockedAi.length > 0) {
        room.aiPickCooldown -= 1;
        if (room.aiPickCooldown <= 0) {
          const [t, si] = unlockedAi[0];
          const slot = slots[t][si];
          const used = new Set<number>();
          slots[t].forEach(s => {
            if (s.locked && s.champIdx !== null) used.add(s.champIdx);
          });
          const picked = pickAiChampForRole(slot.roleIdx, used);
          slot.champIdx = picked;
          slot.locked = true;
          slot.runes = defaultRunesForChamp(CHAMP_IDS[picked] ?? 'yasuo', slot.roleIdx);
          room.aiPickCooldown = 1;
        }
      }

      room.state.timer = Math.max(0, room.state.timer - 1);
      if (room.state.timer <= 0) {
        for (const [t, si] of targets) {
          const slot = slots[t][si];
          if (slot && !slot.locked) {
            const used = new Set<number>();
            slots[t].forEach(s => {
              if (s !== slot && s.locked && s.champIdx !== null) used.add(s.champIdx);
            });
            let cIdx = slot.champIdx;
            if (cIdx === null || used.has(cIdx)) {
              cIdx = pickAiChampForRole(slot.roleIdx, used);
            }
            slot.champIdx = cIdx;
            slot.locked = true;
          }
        }
      }

      advancePhaseIfReady(room);
      broadcastRoom(room);
    } else if (room.state.phase === 'load') {
      const elapsed = now - room.loadStartAt;
      room.state.loadProgress = Math.min(100, Math.round((elapsed / 4000) * 100));
      if (elapsed >= 4000) {
        room.state.loadProgress = 100;
        room.state.phase = 'play';
      }
      broadcastRoom(room);
    }
  }
  stepServerQueues(now);
}, 500);

async function startServer() {
  const app = express();
  app.use(express.json());
  app.use('/api', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, ws: true, rooms: rooms.size, maxPlayersPerRoom: MAX_ROOM_PLAYERS });
  });

  app.get('/api/config', (req, res) => {
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '');
    const proto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const requestOrigin = rawHost ? `${proto}://${rawHost}` : '';
    const envAppUrl = process.env.APP_URL && !process.env.APP_URL.includes('MY_APP_URL') ? process.env.APP_URL : '';
    const baseOrigin = requestOrigin || envAppUrl;
    const sharedAppUrl = baseOrigin.includes('://ais-dev-')
      ? baseOrigin.replace('://ais-dev-', '://ais-pre-')
      : baseOrigin;
    res.json({
      appUrl: sharedAppUrl,
      sharedAppUrl,
      requestOrigin,
    });
  });

  app.get('/api/rooms/:roomId', (req, res) => {
    const targetId = String(req.params.roomId || '').trim().toUpperCase();
    const room = rooms.get(targetId);
    if (!room) {
      res.json({ exists: false, roomId: targetId, maxPlayers: MAX_ROOM_PLAYERS });
      return;
    }
    res.json({
      exists: true,
      roomId: room.state.roomId,
      players: room.state.players.length,
      maxPlayers: MAX_ROOM_PLAYERS,
      phase: room.state.phase,
    });
  });

  const resolveStandaloneHtml = () => {
    const candidates = [
      path.join(__dirname, 'AETHERIA_RIFT.html'),
      path.join(__dirname, 'public', 'AETHERIA_RIFT.html'),
      path.join(__dirname, 'dist', 'AETHERIA_RIFT.html'),
    ];
    return candidates.find(p => fs.existsSync(p)) || null;
  };

  app.get('/AETHERIA_RIFT.html', (_req, res) => {
    const htmlPath = resolveStandaloneHtml();
    if (!htmlPath) {
      res.status(404).send('AETHERIA_RIFT.html not found');
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.sendFile(htmlPath);
  });

  app.get('/api/download-html', (_req, res) => {
    const htmlPath = resolveStandaloneHtml();
    if (!htmlPath) {
      res.status(404).json({ error: 'AETHERIA_RIFT.html not built' });
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="AETHERIA_RIFT.html"');
    res.setHeader('X-Aetheria-Standalone', '1');
    res.sendFile(htmlPath);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', ws => {
    ws.on('message', raw => {
      let msg: ClientToServerMsg;
      try {
        msg = JSON.parse(String(raw)) as ClientToServerMsg;
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pong', t: msg.t } satisfies ServerToClientMsg));
        }
        return;
      }

      if (msg.type === 'hello') {
        const cid = msg.clientId?.trim() || genClientId();
        socketClient.set(ws, cid);
        clientSocket.set(cid, ws);
        sendToClient(cid, { type: 'welcome', clientId: cid });

        const existingRoomId = clientRoom.get(cid);
        if (existingRoomId) {
          const room = rooms.get(existingRoomId);
          if (room) {
            const rp = room.state.players.find(p => p.clientId === cid);
            if (rp) {
              rp.connected = true;
              if (msg.name?.trim()) rp.name = msg.name.trim().slice(0, 16);
              broadcastRoom(room);
            }
          } else {
            clientRoom.delete(cid);
          }
        }
        return;
      }

      const cid = socketClient.get(ws);
      if (!cid) return;

      if (msg.type === 'room:create') {
        leaveServerQueue(cid, true);
        removeClientFromRoom(cid, false);
        const requested = msg.roomId ? msg.roomId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) : '';
        let roomId = requested.length >= 3 ? requested : genRoomCode();
        if (requested.length >= 3 && rooms.has(roomId)) {
          sendToClient(cid, { type: 'room:error', message: `방 코드(${roomId})가 이미 사용 중입니다.` });
          return;
        }
        while (rooms.has(roomId)) roomId = genRoomCode();

        const mode: RoomMode = msg.mode === 'custom' ? 'custom' : 'coop';
        const team: RoomTeam = mode === 'coop' && msg.team === 1 ? 0 : msg.team ?? 0;
        const roleIdx = team === 2 ? -1 : Math.max(0, Math.min(4, msg.roleIdx ?? 1));
        const name = (msg.name || '소환사').trim().slice(0, 16) || '소환사';

        const player: RoomPlayer = {
          clientId: cid,
          name,
          team,
          roleIdx,
          ready: true,
          connected: true,
        };

        const room: InternalRoom = {
          state: {
            roomId,
            hostId: cid,
            mode,
            fillAi: true,
            phase: 'lobby',
            players: [player],
            draftSlots: null,
            draftPhase: 0,
            finalPrep: false,
            timer: 0,
            loadProgress: 0,
            dragonEl: 'infernal',
            chat: [],
            matchSeq: 0,
          },
          chatSeq: 0,
          loadStartAt: 0,
          aiPickCooldown: 1,
          lastEmptyAt: null,
        };
        pushChat(room, `${name} 님이 커스텀 방(${roomId})을 만들었습니다.`, undefined, true);
        rooms.set(roomId, room);
        clientRoom.set(cid, roomId);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:join') {
        leaveServerQueue(cid, true);
        const targetId = msg.roomId.trim().toUpperCase();
        const room = rooms.get(targetId);
        if (!room) {
          sendToClient(cid, {
            type: 'room:error',
            message: `방 코드(${targetId})를 찾을 수 없습니다.`,
          });
          return;
        }
        const already = room.state.players.find(p => p.clientId === cid);
        if (already) {
          already.connected = true;
          if (msg.name?.trim()) already.name = msg.name.trim().slice(0, 16);
          clientRoom.set(cid, targetId);
          broadcastRoom(room);
          return;
        }
        if (room.state.phase !== 'lobby') {
          const specCount = room.state.players.filter(p => p.team === 2).length;
          if (specCount >= MAX_SPECTATORS) {
            sendToClient(cid, { type: 'room:error', message: '이미 게임이 진행 중인 방입니다.' });
            return;
          }
          removeClientFromRoom(cid, false);
          const name = (msg.name || `관전자 ${specCount + 1}`).trim().slice(0, 16);
          room.state.players.push({
            clientId: cid,
            name,
            team: 2,
            roleIdx: -1,
            ready: true,
            connected: true,
          });
          clientRoom.set(cid, targetId);
          pushChat(room, `${name} 님이 관전자로 참가했습니다.`, undefined, true);
          broadcastRoom(room);
          return;
        }
        const combatCount = room.state.players.filter(p => p.team === 0 || p.team === 1).length;
        const open = combatCount < MAX_ROOM_PLAYERS ? findOpenSlot(room) : null;
        if (!open) {
          const specCount = room.state.players.filter(p => p.team === 2).length;
          if (specCount >= MAX_SPECTATORS) {
            sendToClient(cid, { type: 'room:error', message: '방 인원이 가득 찼습니다.' });
            return;
          }
          removeClientFromRoom(cid, false);
          const name = (msg.name || `관전자 ${specCount + 1}`).trim().slice(0, 16);
          room.state.players.push({
            clientId: cid,
            name,
            team: 2,
            roleIdx: -1,
            ready: true,
            connected: true,
          });
          clientRoom.set(cid, targetId);
          pushChat(room, `${name} 님이 관전석으로 참가했습니다.`, undefined, true);
          broadcastRoom(room);
          return;
        }
        removeClientFromRoom(cid, false);
        const name = (msg.name || `소환사 ${room.state.players.length + 1}`).trim().slice(0, 16);
        room.state.players.push({
          clientId: cid,
          name,
          team: open.team,
          roleIdx: open.roleIdx,
          ready: false,
          connected: true,
        });
        clientRoom.set(cid, targetId);
        pushChat(room, `${name} 님이 방에 참가했습니다.`, undefined, true);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:leave') {
        removeClientFromRoom(cid, true);
        return;
      }

      if (msg.type === 'queue:join') {
        removeClientFromRoom(cid, false);
        leaveServerQueue(cid, false);
        const mode: RoomMode = msg.mode === 'custom' ? 'custom' : 'coop';
        const roleIdx = Math.max(0, Math.min(4, msg.roleIdx ?? 1));
        const name = (msg.name || '소환사').trim().slice(0, 16) || '소환사';
        queueWaiters.set(cid, {
          clientId: cid,
          name,
          mode,
          roleIdx,
          joinedAt: Date.now(),
        });
        broadcastQueueMode(mode);
        return;
      }

      if (msg.type === 'queue:leave') {
        leaveServerQueue(cid, true);
        return;
      }

      if (msg.type === 'queue:startNow') {
        const me = queueWaiters.get(cid);
        if (!me) return;
        const list = Array.from(queueWaiters.values())
          .filter(w => w.mode === me.mode)
          .sort((a, b) => a.joinedAt - b.joinedAt);
        const cap = me.mode === 'coop' ? 5 : 10;
        const batch = list.slice(0, cap);
        createMatchedServerRoom(me.mode, batch.length ? batch : [me]);
        return;
      }

      const rId = clientRoom.get(cid);
      if (!rId) return;
      const room = rooms.get(rId);
      if (!room) return;
      const player = room.state.players.find(p => p.clientId === cid);
      if (!player) return;

      if (msg.type === 'room:setName') {
        const clean = msg.name.trim().slice(0, 16);
        if (clean) {
          player.name = clean;
          if (room.state.draftSlots && (player.team === 0 || player.team === 1)) {
            const ds = room.state.draftSlots[player.team].find(s => s.clientId === cid);
            if (ds) ds.summonerName = clean;
          }
          broadcastRoom(room);
        }
        return;
      }

      if (msg.type === 'room:setMode') {
        if (room.state.hostId !== cid || room.state.phase !== 'lobby') return;
        room.state.mode = msg.mode === 'custom' ? 'custom' : 'coop';
        if (room.state.mode === 'coop') {
          for (const p of room.state.players) {
            if (p.team === 1) {
              const open = findOpenSlot(room, 0);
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
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:toggleFillAi') {
        if (room.state.hostId !== cid || room.state.phase !== 'lobby') return;
        room.state.fillAi = !room.state.fillAi;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:balanceTeams') {
        if (room.state.hostId !== cid || room.state.phase !== 'lobby') return;
        const fighters = room.state.players.filter(p => p.team === 0 || p.team === 1);
        const roleOrder = [1, 2, 0, 3, 4];
        const shuffled = [...fighters].sort(() => Math.random() - 0.5);
        let bIdx = 0;
        let rIdx = 0;
        shuffled.forEach((p, idx) => {
          if (room.state.mode === 'coop' || (idx % 2 === 0 && bIdx < 5)) {
            p.team = 0;
            p.roleIdx = roleOrder[bIdx++ % 5];
          } else {
            p.team = 1;
            p.roleIdx = roleOrder[rIdx++ % 5];
          }
        });
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:kickPlayer') {
        if (room.state.hostId !== cid || room.state.phase !== 'lobby') return;
        if (msg.targetClientId !== cid) removeClientFromRoom(msg.targetClientId, true);
        return;
      }

      if (msg.type === 'room:selectSlot') {
        if (room.state.phase !== 'lobby') return;
        if (msg.team === 2) {
          const specCount = room.state.players.filter(p => p.team === 2 && p.clientId !== cid).length;
          if (specCount >= MAX_SPECTATORS) {
            sendToClient(cid, { type: 'room:error', message: `관전석은 최대 ${MAX_SPECTATORS}명까지 가능합니다.` });
            return;
          }
          player.team = 2;
          player.roleIdx = -1;
          player.ready = true;
          broadcastRoom(room);
          return;
        }
        const targetTeam: 0 | 1 = room.state.mode === 'coop' ? 0 : msg.team === 1 ? 1 : 0;
        const targetRole = Math.max(0, Math.min(4, msg.roleIdx));
        const occupant = room.state.players.find(p => p.clientId !== cid && p.team === targetTeam && p.roleIdx === targetRole);
        if (occupant) {
          sendToClient(cid, { type: 'room:error', message: `${occupant.name} 님이 이미 선택한 포지션입니다.` });
          return;
        }
        player.team = targetTeam;
        player.roleIdx = targetRole;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:toggleReady') {
        if (room.state.phase !== 'lobby') return;
        if (room.state.hostId === cid) {
          player.ready = true;
        } else {
          player.ready = !player.ready;
        }
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:chat') {
        const text = msg.text.trim().slice(0, 140);
        if (!text) return;
        pushChat(room, text, player.name, false);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:startDraft') {
        if (room.state.hostId !== cid) return;
        if (room.state.phase !== 'lobby' && room.state.phase !== 'end') return;
        const unready = room.state.players.filter(p => p.clientId !== room.state.hostId && !p.ready);
        if (unready.length > 0) {
          sendToClient(cid, { type: 'room:error', message: '모든 친구가 준비 완료 상태여야 시작할 수 있습니다.' });
          return;
        }
        buildInitialDraftForRoom(room);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'room:returnLobby') {
        if (room.state.hostId !== cid) {
          removeClientFromRoom(cid, true);
          return;
        }
        room.state.phase = 'lobby';
        room.state.draftSlots = null;
        room.state.finalPrep = false;
        room.state.timer = 0;
        room.state.loadProgress = 0;
        room.state.players.forEach(p => {
          p.ready = p.clientId === room.state.hostId || p.team === 2;
        });
        pushChat(room, '로비로 돌아왔습니다.', undefined, true);
        broadcastRoom(room);
        return;
      }

      if (room.state.phase === 'sel' && room.state.draftSlots) {
        const slots = room.state.draftSlots;
        const mySlot = slots[0].find(s => s.clientId === cid) || slots[1].find(s => s.clientId === cid);
        if (!mySlot) return;

        if (msg.type === 'draft:hover') {
          if (mySlot.locked) return;
          const usedByTeam = slots[mySlot.team].some(s => s.clientId !== cid && s.locked && s.champIdx === msg.champIdx);
          if (usedByTeam) return;
          mySlot.champIdx = msg.champIdx;
          mySlot.skinIdx = 0;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'draft:lock') {
          if (mySlot.locked || room.state.finalPrep) return;
          const activeTargets = DRAFT_PHASES[room.state.draftPhase] || [];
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
          advancePhaseIfReady(room);
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'draft:skin') {
          mySlot.skinIdx = Math.max(0, msg.skinIdx | 0);
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'draft:spells') {
          if (Array.isArray(msg.spells) && msg.spells.length === 2) {
            mySlot.spells = [msg.spells[0] | 0, msg.spells[1] | 0];
            broadcastRoom(room);
          }
          return;
        }

        if (msg.type === 'draft:runes') {
          mySlot.runes = msg.runes;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'draft:launchNow') {
          if (room.state.hostId === cid && room.state.finalPrep) {
            room.state.phase = 'load';
            room.state.loadProgress = 0;
            room.loadStartAt = Date.now();
            broadcastRoom(room);
          }
          return;
        }
      }

      if (msg.type === 'game:input') {
        if (room.state.phase !== 'play' || player.team === 2) return;
        const nowMs = Date.now();
        let rl = clientRate.get(cid);
        if (!rl) {
          rl = { moveAt: 0, aimAt: 0, snapAt: 0 };
          clientRate.set(cid, rl);
        }
        if (msg.input.kind === 'move') {
          if (nowMs - rl.moveAt < 30) return;
          rl.moveAt = nowMs;
        } else if (msg.input.kind === 'skillChargeAim') {
          if (nowMs - rl.aimAt < 35) return;
          rl.aimAt = nowMs;
        }
        const slotKey = `${player.team}_${player.roleIdx}`;
        if (cid !== room.state.hostId) {
          sendToClient(room.state.hostId, {
            type: 'game:input',
            fromClientId: cid,
            slotKey,
            input: msg.input,
          });
        }
        return;
      }

      if (msg.type === 'game:snapshot') {
        if (cid !== room.state.hostId || room.state.phase !== 'play') return;
        const nowMs = Date.now();
        let rl = clientRate.get(cid);
        if (!rl) {
          rl = { moveAt: 0, aimAt: 0, snapAt: 0 };
          clientRate.set(cid, rl);
        }
        if (nowMs - rl.snapAt < 35) return;
        rl.snapAt = nowMs;
        const payload = JSON.stringify({ type: 'game:snapshot', snap: msg.snap });
        for (const p of room.state.players) {
          if (p.clientId === room.state.hostId) continue;
          const peerWs = clientSocket.get(p.clientId);
          if (peerWs && peerWs.readyState === WebSocket.OPEN) {
            peerWs.send(payload);
          }
        }
        return;
      }

      if (msg.type === 'game:event') {
        if (cid !== room.state.hostId || (room.state.phase !== 'play' && room.state.phase !== 'end')) return;
        const payload = JSON.stringify({ type: 'game:event', event: msg.event });
        for (const p of room.state.players) {
          if (p.clientId === room.state.hostId) continue;
          const peerWs = clientSocket.get(p.clientId);
          if (peerWs && peerWs.readyState === WebSocket.OPEN) {
            peerWs.send(payload);
          }
        }
        return;
      }

      if (msg.type === 'game:ended') {
        if (cid !== room.state.hostId || room.state.phase !== 'play') return;
        room.state.phase = 'end';
        broadcastRoom(room);
        const endPayload = JSON.stringify({ type: 'game:ended', winTeam: msg.winTeam });
        for (const p of room.state.players) {
          if (p.clientId === room.state.hostId) continue;
          const peerWs = clientSocket.get(p.clientId);
          if (peerWs && peerWs.readyState === WebSocket.OPEN) {
            peerWs.send(endPayload);
          }
        }
      }
    });

    ws.on('close', () => {
      const cid = socketClient.get(ws);
      if (!cid) return;
      socketClient.delete(ws);
      if (clientSocket.get(cid) === ws) {
        clientSocket.delete(cid);
        clientRate.delete(cid);
      }
      leaveServerQueue(cid, false);
      const rId = clientRoom.get(cid);
      if (!rId) return;
      const room = rooms.get(rId);
      if (!room) return;
      const p = room.state.players.find(pl => pl.clientId === cid);
      if (p) {
        p.connected = false;
        if (room.state.hostId === cid) {
          const nextConnected = room.state.players.find(pl => pl.connected && pl.clientId !== cid);
          if (nextConnected && room.state.phase === 'lobby') {
            room.state.hostId = nextConnected.clientId;
            nextConnected.ready = true;
            pushChat(room, `${nextConnected.name} 님이 방장이 되었습니다.`, undefined, true);
          }
        }
        broadcastRoom(room);
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Aetheria Rift server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
