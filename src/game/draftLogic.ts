import {
  MAX_ROOM_PLAYERS,
  MAX_SPECTATORS,
  type DraftSlotState,
  type RoomMode,
  type RoomPlayer,
  type RoomState,
  type RoomTeam,
  type RuneProfileNet,
} from '../../shared/multiplayer';

export const ALLY_BOT_NAMES = ['심술두꺼비', '돌거북', '어스름늑대', '칼날부리', '바위게'];
export const ENEMY_BOT_NAMES = ['핏빛칼날', '강철심장', '밤그림자', '붉은파수', '협곡수호자'];
export const DRAGON_ELEMENTS = ['infernal', 'mountain', 'ocean', 'cloud', 'hextech', 'chemtech'];

export const CHAMP_IDS = [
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

export const DRAFT_PHASES: [0 | 1, number][][] = [
  [[0, 0]],
  [[1, 0], [1, 1]],
  [[0, 1], [0, 2]],
  [[1, 2], [1, 3]],
  [[0, 3], [0, 4]],
  [[1, 4]],
];

export function genRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[(Math.random() * chars.length) | 0];
  }
  return out;
}

export function defaultSpellsForRole(roleIdx: number): [number, number] {
  return [0, roleIdx === 1 ? 8 : roleIdx === 3 || roleIdx === 4 ? 2 : 1];
}

export function defaultRunesForChamp(champId: string, roleIdx: number): RuneProfileNet {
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

export function pickAiChampForRole(roleIdx: number, usedOnTeam: Set<number>): number {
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

export interface HostRoomMeta {
  chatSeq: number;
  loadStartAt: number;
  aiPickCooldown: number;
}

export function pushRoomChat(room: RoomState, meta: HostRoomMeta, text: string, sender?: string, system = false) {
  meta.chatSeq += 1;
  room.chat.push({ id: meta.chatSeq, sender, text, system });
  if (room.chat.length > 60) {
    room.chat.splice(0, room.chat.length - 60);
  }
}

export function findOpenCombatSlot(room: RoomState, preferredTeam?: 0 | 1): { team: 0 | 1; roleIdx: number } | null {
  const isFree = (t: 0 | 1, r: number) => !room.players.some(p => p.team === t && p.roleIdx === r);
  const roleOrder = [1, 2, 0, 3, 4];

  if (preferredTeam !== undefined) {
    for (const r of roleOrder) {
      if (isFree(preferredTeam, r)) return { team: preferredTeam, roleIdx: r };
    }
    return null;
  }

  const team0Count = room.players.filter(p => p.team === 0).length;
  const team1Count = room.players.filter(p => p.team === 1).length;
  const firstTeam: 0 | 1 = room.mode === 'coop' ? 0 : team0Count <= team1Count ? 0 : 1;
  const teamsToCheck: (0 | 1)[] = room.mode === 'coop' ? [0] : [firstTeam, firstTeam === 0 ? 1 : 0];

  for (const t of teamsToCheck) {
    for (const r of roleOrder) {
      if (isFree(t, r)) return { team: t, roleIdx: r };
    }
  }
  return null;
}

export function createHostRoom(opts: {
  roomId: string;
  hostId: string;
  hostName: string;
  mode: RoomMode;
  team?: RoomTeam;
  roleIdx?: number;
}): { room: RoomState; meta: HostRoomMeta } {
  const team: RoomTeam = opts.mode === 'coop' && opts.team === 1 ? 0 : opts.team ?? 0;
  const roleIdx = team === 2 ? -1 : Math.max(0, Math.min(4, opts.roleIdx ?? 1));
  const cleanName = opts.hostName.trim().slice(0, 16) || '소환사';

  const room: RoomState = {
    roomId: opts.roomId,
    hostId: opts.hostId,
    mode: opts.mode,
    fillAi: true,
    phase: 'lobby',
    players: [
      {
        clientId: opts.hostId,
        name: cleanName,
        team,
        roleIdx,
        ready: true,
        connected: true,
      },
    ],
    draftSlots: null,
    draftPhase: 0,
    finalPrep: false,
    timer: 0,
    loadProgress: 0,
    dragonEl: 'infernal',
    chat: [],
    matchSeq: 0,
  };
  const meta: HostRoomMeta = { chatSeq: 0, loadStartAt: 0, aiPickCooldown: 1 };
  pushRoomChat(room, meta, `${cleanName} 님이 오버워치식 커스텀 방(${opts.roomId})을 만들었습니다.`, undefined, true);
  return { room, meta };
}

export function joinOrReconnectPlayer(
  room: RoomState,
  meta: HostRoomMeta,
  clientId: string,
  rawName: string,
): { ok: true } | { ok: false; error: string } {
  const cleanName = rawName.trim().slice(0, 16) || `소환사 ${room.players.length + 1}`;
  const existing = room.players.find(p => p.clientId === clientId);
  if (existing) {
    existing.connected = true;
    if (rawName.trim()) existing.name = cleanName;
    return { ok: true };
  }

  if (room.phase !== 'lobby') {
    // Allow spectators to still join an active match as spectator if room has spectator space!
    const specCount = room.players.filter(p => p.team === 2).length;
    if (specCount >= MAX_SPECTATORS) {
      return { ok: false, error: '이미 경기가 진행 중이며 관전석이 가득 찼습니다.' };
    }
    room.players.push({
      clientId,
      name: cleanName,
      team: 2,
      roleIdx: -1,
      ready: true,
      connected: true,
    });
    pushRoomChat(room, meta, `${cleanName} 님이 관전자로 입장했습니다.`, undefined, true);
    return { ok: true };
  }

  const combatCount = room.players.filter(p => p.team === 0 || p.team === 1).length;
  const specCount = room.players.filter(p => p.team === 2).length;

  const openCombat = combatCount < MAX_ROOM_PLAYERS ? findOpenCombatSlot(room) : null;
  if (openCombat) {
    room.players.push({
      clientId,
      name: cleanName,
      team: openCombat.team,
      roleIdx: openCombat.roleIdx,
      ready: false,
      connected: true,
    });
    const teamLabel = openCombat.team === 0 ? '블루 팀' : '레드 팀';
    pushRoomChat(room, meta, `${cleanName} 님이 ${teamLabel}에 참가했습니다.`, undefined, true);
    return { ok: true };
  }

  if (specCount < MAX_SPECTATORS) {
    room.players.push({
      clientId,
      name: cleanName,
      team: 2,
      roleIdx: -1,
      ready: true,
      connected: true,
    });
    pushRoomChat(room, meta, `${cleanName} 님이 관전석으로 입장했습니다.`, undefined, true);
    return { ok: true };
  }

  return { ok: false, error: '방 인원이 가득 찼습니다.' };
}

export function selectPlayerSlot(
  room: RoomState,
  clientId: string,
  targetTeam: RoomTeam,
  targetRoleIdx: number,
): { ok: true } | { ok: false; error: string } {
  if (room.phase !== 'lobby') return { ok: false, error: '로비에서만 자리를 바꿀 수 있습니다.' };
  const player = room.players.find(p => p.clientId === clientId);
  if (!player) return { ok: false, error: '방 참가자가 아닙니다.' };

  if (targetTeam === 2) {
    const specCount = room.players.filter(p => p.team === 2 && p.clientId !== clientId).length;
    if (specCount >= MAX_SPECTATORS) {
      return { ok: false, error: `관전석은 최대 ${MAX_SPECTATORS}명까지 가능합니다.` };
    }
    player.team = 2;
    player.roleIdx = -1;
    player.ready = true;
    return { ok: true };
  }

  const resolvedTeam: 0 | 1 = room.mode === 'coop' ? 0 : targetTeam === 1 ? 1 : 0;
  const resolvedRole = Math.max(0, Math.min(4, targetRoleIdx));
  const occupant = room.players.find(
    p => p.clientId !== clientId && p.team === resolvedTeam && p.roleIdx === resolvedRole,
  );
  if (occupant) {
    return { ok: false, error: `${occupant.name} 님이 이미 선택한 포지션입니다.` };
  }
  player.team = resolvedTeam;
  player.roleIdx = resolvedRole;
  return { ok: true };
}

export function balanceRoomTeams(room: RoomState, meta: HostRoomMeta) {
  if (room.phase !== 'lobby') return;
  const fighters = room.players.filter(p => p.team === 0 || p.team === 1);
  if (fighters.length === 0) return;

  const shuffled = [...fighters].sort(() => Math.random() - 0.5);
  const roleOrder = [1, 2, 0, 3, 4];

  if (room.mode === 'coop') {
    shuffled.forEach((p, idx) => {
      p.team = 0;
      p.roleIdx = roleOrder[idx % 5];
    });
  } else {
    let bIdx = 0;
    let rIdx = 0;
    shuffled.forEach((p, idx) => {
      if (idx % 2 === 0 && bIdx < 5) {
        p.team = 0;
        p.roleIdx = roleOrder[bIdx++];
      } else if (rIdx < 5) {
        p.team = 1;
        p.roleIdx = roleOrder[rIdx++];
      } else {
        p.team = 0;
        p.roleIdx = roleOrder[bIdx++ % 5];
      }
    });
  }
  pushRoomChat(room, meta, '방장이 팀과 포지션을 자동 균형 배정했습니다.', undefined, true);
}

export function buildInitialDraftForRoom(room: RoomState, meta: HostRoomMeta) {
  const makeTeam = (team: 0 | 1): DraftSlotState[] => {
    const humans = room.players.filter(p => p.team === team);
    const takenRoles = new Set(humans.map(h => h.roleIdx));
    const openRoles = [0, 1, 2, 3, 4].filter(r => !takenRoles.has(r));

    const slots: DraftSlotState[] = [];
    for (const h of humans) {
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
    slots.sort((a, b) => a.roleIdx - b.roleIdx);
    slots.forEach((s, idx) => {
      s.slotIdx = idx;
    });
    return slots;
  };

  room.draftSlots = [makeTeam(0), makeTeam(1)];
  room.draftPhase = 0;
  room.finalPrep = false;
  room.phase = 'sel';
  room.dragonEl = DRAGON_ELEMENTS[(Math.random() * DRAGON_ELEMENTS.length) | 0];
  room.loadProgress = 0;
  room.matchSeq += 1;
  meta.aiPickCooldown = 1;

  const hasHumanInPhase0 = DRAFT_PHASES[0].some(([t, si]) => !!room.draftSlots?.[t][si]?.clientId);
  room.timer = hasHumanInPhase0 ? 25 : 15;
  pushRoomChat(room, meta, '챔피언 선택이 시작되었습니다!', undefined, true);
}

export function advanceDraftPhaseIfReady(room: RoomState, meta: HostRoomMeta) {
  const slots = room.draftSlots;
  if (!slots || room.finalPrep) return;
  const targets = DRAFT_PHASES[room.draftPhase] || [];
  const allLocked = targets.every(([t, si]) => slots[t][si]?.locked);
  if (!allLocked) return;

  if (room.draftPhase < DRAFT_PHASES.length - 1) {
    room.draftPhase += 1;
    const nextTargets = DRAFT_PHASES[room.draftPhase] || [];
    const hasHuman = nextTargets.some(([t, si]) => !!slots[t][si]?.clientId);
    room.timer = hasHuman ? 25 : 12;
    meta.aiPickCooldown = 1;
  } else {
    room.finalPrep = true;
    room.timer = 5;
    pushRoomChat(room, meta, '모든 챔피언 선택 완료! 잠시 후 협곡에 입장합니다.', undefined, true);
  }
}

export function stepHostRoomTick(room: RoomState, meta: HostRoomMeta, nowMs: number): boolean {
  if (room.phase === 'sel' && room.draftSlots) {
    const slots = room.draftSlots;
    if (room.finalPrep) {
      room.timer = Math.max(0, room.timer - 1);
      if (room.timer <= 0) {
        room.phase = 'load';
        room.loadProgress = 0;
        meta.loadStartAt = nowMs;
      }
      return true;
    }

    const targets = DRAFT_PHASES[room.draftPhase] || [];
    const unlockedAi = targets.filter(([t, si]) => {
      const s = slots[t][si];
      return s && !s.clientId && !s.locked;
    });
    if (unlockedAi.length > 0) {
      meta.aiPickCooldown -= 1;
      if (meta.aiPickCooldown <= 0) {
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
        meta.aiPickCooldown = 1;
      }
    }

    room.timer = Math.max(0, room.timer - 1);
    if (room.timer <= 0) {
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

    advanceDraftPhaseIfReady(room, meta);
    return true;
  }

  if (room.phase === 'load') {
    const elapsed = nowMs - meta.loadStartAt;
    room.loadProgress = Math.min(100, Math.round((elapsed / 4000) * 100));
    if (elapsed >= 4000) {
      room.loadProgress = 100;
      room.phase = 'play';
    }
    return true;
  }

  return false;
}
