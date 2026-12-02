import * as THREE from 'three';

export const PT = 0;
export const MAP_SCALE = 1.4;
export const B0 = new THREE.Vector3(-46 * MAP_SCALE, 0, 46 * MAP_SCALE);
export const B1 = new THREE.Vector3(46 * MAP_SCALE, 0, -46 * MAP_SCALE);
export const LD = B1.clone().sub(B0).normalize();
export const LP = (f: number) => B0.clone().lerp(B1, f);
export const BASEP = [LP(0.03), LP(0.97)];
export const TC = [0x3b8bff, 0xff4a4a];

const W = (a: number, b: number) => new THREE.Vector3(a * MAP_SCALE, 0, b * MAP_SCALE);
export const PATHS: THREE.Vector3[][][] = [
  [
    [W(-50, 38), W(-50, -50), W(38, -50)],
    [W(-38, 50), W(50, 50), W(50, -38)],
    [],
  ],
  [
    [W(38, -50), W(-50, -50), W(-50, 38)],
    [W(50, -38), W(50, 50), W(-38, 50)],
    [],
  ],
];
export const LANEOF = [0, 2, 2, 1, 1];

export type ChampId = 'yasuo' | 'yone' | 'diana' | 'pyke' | 'akali' | 'mordekaiser' | 'garen' | 'sylas' | 'volibear' | 'zac' | 'hecarim' | 'darius' | 'pantheon' | 'sett' | 'missfortune' | 'leblanc' | 'lucian' | 'masteryi' | 'leesin' | 'viego' | 'blitzcrank' | 'xinzhao' | 'aatrox' | 'kayn';

export type JunglePetId = 'wolf' | 'fox' | 'frog';
export interface JunglePetDef {
  id: JunglePetId;
  name: string;
  shortName: string;
  desc: string;
  hex: string;
  primary3d: number;
  glow3d: number;
}
export const JUNGLE_PETS: Record<JunglePetId, JunglePetDef> = {
  wolf: {
    id: 'wolf',
    name: '스코치클로 (늑대)',
    shortName: '늑대',
    desc: '몬스터 화상 피해 + 챔피언 교전 시 추가 화상 및 30% 둔화 적용',
    hex: '#f97316',
    primary3d: 0xea580c,
    glow3d: 0xfdba74,
  },
  fox: {
    id: 'fox',
    name: '거스트워커 (여우)',
    shortName: '여우',
    desc: '강·정글 지역 및 캠프 처치 후 이동 속도 +12~22% 증가',
    hex: '#38bdf8',
    primary3d: 0x0284c7,
    glow3d: 0x7dd3fc,
  },
  frog: {
    id: 'frog',
    name: '모스스토커 (개구리)',
    shortName: '개구리',
    desc: '주기적 정글 보호막 생성 및 몬스터 공격 시 체력 회복 강화',
    hex: '#22c55e',
    primary3d: 0x16a34a,
    glow3d: 0x86efac,
  },
};
export const JUNGLE_PET_LIST: JunglePetDef[] = [JUNGLE_PETS.wolf, JUNGLE_PETS.fox, JUNGLE_PETS.frog];

export interface RoleDef {
  idx: number;
  id: 'top' | 'jungle' | 'mid' | 'adc' | 'support';
  name: string;
  fullName: string;
  laneIdx: number;
  isJungle?: boolean;
  preferred: ChampId[];
}

export const ROLE_DEFS: RoleDef[] = [
  { idx: 0, id: 'top', name: '탑', fullName: '상단 (탑)', laneIdx: 0, preferred: ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'sett', 'pantheon', 'darius', 'volibear', 'hecarim', 'zac', 'garen', 'mordekaiser', 'sylas', 'yasuo', 'yone', 'akali', 'lucian', 'blitzcrank'] },
  { idx: 1, id: 'jungle', name: '정글', fullName: '정글', laneIdx: 2, isJungle: true, preferred: ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'sett', 'pantheon', 'hecarim', 'zac', 'volibear', 'darius', 'diana', 'sylas', 'yone', 'mordekaiser', 'pyke', 'akali', 'blitzcrank'] },
  { idx: 2, id: 'mid', name: '미드', fullName: '중단 (미드)', laneIdx: 2, preferred: ['kayn', 'aatrox', 'xinzhao', 'viego', 'leesin', 'masteryi', 'leblanc', 'lucian', 'sett', 'pantheon', 'sylas', 'yasuo', 'yone', 'akali', 'diana', 'missfortune', 'garen', 'blitzcrank'] },
  { idx: 3, id: 'adc', name: '원딜', fullName: '하단 (원딜)', laneIdx: 1, preferred: ['lucian', 'missfortune', 'yasuo', 'yone', 'akali', 'diana', 'pyke', 'sylas'] },
  { idx: 4, id: 'support', name: '서폿', fullName: '서폿', laneIdx: 1, preferred: ['blitzcrank', 'leblanc', 'sett', 'pantheon', 'pyke', 'zac', 'volibear', 'hecarim', 'darius', 'garen', 'mordekaiser', 'sylas', 'diana'] },
];

export type DifficultyKey = 'easy' | 'normal' | 'hard';
export interface DiffCfg {
  tick: number;
  skill: number;
  ret: number;
  aggr: number;
}
export const DIFF: Record<DifficultyKey, DiffCfg> = {
  easy: { tick: 0.7, skill: 0.25, ret: 0.3, aggr: 0.5 },
  normal: { tick: 0.28, skill: 0.74, ret: 0.28, aggr: 0.88 },
  hard: { tick: 0.2, skill: 0.9, ret: 0.25, aggr: 1 },
};

export type SkinThemeTag =
  | 'base'
  | 'highnoon'
  | 'project'
  | 'bloodmoon'
  | 'nightbringer'
  | 'spirit'
  | 'dawnbringer'
  | 'battle'
  | 'ink'
  | 'valkyrie'
  | 'lunar'
  | 'winter'
  | 'sand'
  | 'sentinel'
  | 'ashen'
  | 'kda'
  | 'starguardian'
  | 'dragon'
  | 'infernal'
  | 'darkstar'
  | 'steel'
  | 'warring'
  | 'godking'
  | 'mecha'
  | 'freljord'
  | 'pool'
  | 'special'
  | 'skt'
  | 'empyrean';

export interface SkinDef {
  id: string;
  name: string;
  tag: SkinThemeTag;
  bgInner: string;
  bgMid: string;
  bgOuter: string;
  primary: string;
  secondary: string;
  trim: string;
  accent: string;
  hair: string;
  skin: string;
  eye: string;
  blade: string;
  cloak: string;
  // Numeric hexes for 3D Three.js champion materials
  primary3d: number;
  secondary3d: number;
  trim3d: number;
  accent3d: number;
  hair3d: number;
  cloak3d: number;
}

export const CHAMP_SKINS: Record<ChampId, SkinDef[]> = {
  yasuo: [
    {
      id: 'yasuo_base',
      name: '기본 야스오',
      tag: 'base',
      bgInner: '#215375',
      bgMid: '#0d2238',
      bgOuter: '#050a14',
      primary: '#587da6',
      secondary: '#304966',
      trim: '#c9d7e8',
      accent: '#38bdf8',
      hair: '#2b1d2c',
      skin: '#dba07e',
      eye: '#7dd3fc',
      blade: '#e2f2ff',
      cloak: '#4e7197',
      primary3d: 0x587da6,
      secondary3d: 0x334c6c,
      trim3d: 0x9aa9be,
      accent3d: 0x38bdf8,
      hair3d: 0x2d1e2b,
      cloak3d: 0x6286ae,
    },
    {
      id: 'yasuo_highnoon',
      name: '하이 눈 야스오',
      tag: 'highnoon',
      bgInner: '#6b361a',
      bgMid: '#2e160c',
      bgOuter: '#0e0604',
      primary: '#7c3f23',
      secondary: '#3d1e12',
      trim: '#eab308',
      accent: '#fb923c',
      hair: '#2a1812',
      skin: '#d9956f',
      eye: '#fdba74',
      blade: '#fde047',
      cloak: '#92400e',
      primary3d: 0x854d27,
      secondary3d: 0x451a03,
      trim3d: 0xd97706,
      accent3d: 0xf97316,
      hair3d: 0x26150f,
      cloak3d: 0x9a3412,
    },
    {
      id: 'yasuo_project',
      name: '프로젝트: 야스오',
      tag: 'project',
      bgInner: '#4c2614',
      bgMid: '#1f161a',
      bgOuter: '#090a0f',
      primary: '#3f4756',
      secondary: '#1c2028',
      trim: '#94a3b8',
      accent: '#f97316',
      hair: '#475569',
      skin: '#94a3b8',
      eye: '#fb923c',
      blade: '#fb923c',
      cloak: '#272c36',
      primary3d: 0x3f4756,
      secondary3d: 0x1e222b,
      trim3d: 0x94a3b8,
      accent3d: 0xf97316,
      hair3d: 0x334155,
      cloak3d: 0x2a303c,
    },
    {
      id: 'yasuo_bloodmoon',
      name: '불의 축제 야스오',
      tag: 'bloodmoon',
      bgInner: '#6b1420',
      bgMid: '#2c0910',
      bgOuter: '#0a0306',
      primary: '#991b1b',
      secondary: '#380912',
      trim: '#e5e7eb',
      accent: '#f43f5e',
      hair: '#0f172a',
      skin: '#e2d7d2',
      eye: '#fb7185',
      blade: '#fda4af',
      cloak: '#7f1d1d',
      primary3d: 0x991b1b,
      secondary3d: 0x3b0712,
      trim3d: 0xe2e8f0,
      accent3d: 0xf43f5e,
      hair3d: 0x111827,
      cloak3d: 0x7f1d1d,
    },
    {
      id: 'yasuo_nightbringer',
      name: '어둠의 인도자 야스오',
      tag: 'nightbringer',
      bgInner: '#6c2212',
      bgMid: '#270b0a',
      bgOuter: '#080305',
      primary: '#2d1c22',
      secondary: '#12080c',
      trim: '#fb923c',
      accent: '#ef4444',
      hair: '#f97316',
      skin: '#644d52',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#7c2d12',
      primary3d: 0x2d1a20,
      secondary3d: 0x16090c,
      trim3d: 0xfb923c,
      accent3d: 0xef4444,
      hair3d: 0xea580c,
      cloak3d: 0x9a3412,
    },
    {
      id: 'yasuo_spirit',
      name: '영혼의 꽃 야스오',
      tag: 'spirit',
      bgInner: '#472a5e',
      bgMid: '#1f1636',
      bgOuter: '#0a0817',
      primary: '#6d4c8c',
      secondary: '#2f214a',
      trim: '#f5d0fe',
      accent: '#f472b6',
      hair: '#e2e8f0',
      skin: '#e8d0cb',
      eye: '#67e8f9',
      blade: '#f9a8d4',
      cloak: '#8b5cf6',
      primary3d: 0x7c5ca0,
      secondary3d: 0x3b2860,
      trim3d: 0xf5d0fe,
      accent3d: 0xf472b6,
      hair3d: 0xe2e8f0,
      cloak3d: 0x9333ea,
    },
  ],
  yone: [
    {
      id: 'yone_base',
      name: '기본 요네',
      tag: 'base',
      bgInner: '#21547a',
      bgMid: '#102438',
      bgOuter: '#060811',
      primary: '#1e293b',
      secondary: '#0f172a',
      trim: '#cbd5e1',
      accent: '#f43f5e',
      hair: '#0c111d',
      skin: '#d9e0e8',
      eye: '#60a5fa',
      blade: '#f43f5e',
      cloak: '#991b1b',
      primary3d: 0x252f3f,
      secondary3d: 0x0f172a,
      trim3d: 0xcbd5e1,
      accent3d: 0xf43f5e,
      hair3d: 0x0e131f,
      cloak3d: 0x991b1b,
    },
    {
      id: 'yone_spirit',
      name: '영혼의 꽃 요네',
      tag: 'spirit',
      bgInner: '#2c4a75',
      bgMid: '#181e42',
      bgOuter: '#08091a',
      primary: '#3c548a',
      secondary: '#1d2547',
      trim: '#e0f2fe',
      accent: '#a78bfa',
      hair: '#e2e8f0',
      skin: '#e6e8f2',
      eye: '#67e8f9',
      blade: '#c084fc',
      cloak: '#4f46e5',
      primary3d: 0x4b6399,
      secondary3d: 0x1e2547,
      trim3d: 0xe0f2fe,
      accent3d: 0xa78bfa,
      hair3d: 0xe2e8f0,
      cloak3d: 0x6366f1,
    },
    {
      id: 'yone_battle',
      name: '전투사관학교 요네',
      tag: 'battle',
      bgInner: '#5e1a2c',
      bgMid: '#241122',
      bgOuter: '#0a060e',
      primary: '#334155',
      secondary: '#1e293b',
      trim: '#fbbf24',
      accent: '#fb7185',
      hair: '#1e1b2e',
      skin: '#e6c8b6',
      eye: '#fde047',
      blade: '#fb7185',
      cloak: '#be123c',
      primary3d: 0x334155,
      secondary3d: 0x1e293b,
      trim3d: 0xfbbf24,
      accent3d: 0xf43f5e,
      hair3d: 0x1e1b2e,
      cloak3d: 0xe11d48,
    },
    {
      id: 'yone_dawnbringer',
      name: '빛의 인도자 요네',
      tag: 'dawnbringer',
      bgInner: '#28527a',
      bgMid: '#152b44',
      bgOuter: '#070f1d',
      primary: '#e2e8f0',
      secondary: '#38bdf8',
      trim: '#fde047',
      accent: '#38bdf8',
      hair: '#f8fafc',
      skin: '#cfdcf0',
      eye: '#fef08a',
      blade: '#7dd3fc',
      cloak: '#0284c7',
      primary3d: 0xdbeafe,
      secondary3d: 0x0369a1,
      trim3d: 0xfde047,
      accent3d: 0x38bdf8,
      hair3d: 0xf8fafc,
      cloak3d: 0x0ea5e9,
    },
    {
      id: 'yone_ink',
      name: '먹그림자 요네',
      tag: 'ink',
      bgInner: '#423a2c',
      bgMid: '#1c1914',
      bgOuter: '#070605',
      primary: '#1f1d1a',
      secondary: '#0f0e0c',
      trim: '#e5c158',
      accent: '#f59e0b',
      hair: '#09090b',
      skin: '#d6d3cd',
      eye: '#fbbf24',
      blade: '#f59e0b',
      cloak: '#b45309',
      primary3d: 0x262420,
      secondary3d: 0x11100e,
      trim3d: 0xe5c158,
      accent3d: 0xf59e0b,
      hair3d: 0x09090b,
      cloak3d: 0x92400e,
    },
  ],
  diana: [
    {
      id: 'diana_base',
      name: '기본 다이에나',
      tag: 'base',
      bgInner: '#2b2452',
      bgMid: '#12182d',
      bgOuter: '#050814',
      primary: '#4a3556',
      secondary: '#231b33',
      trim: '#cbd5e1',
      accent: '#c4b5fd',
      hair: '#f1f5f9',
      skin: '#ecd4cf',
      eye: '#e9d5ff',
      blade: '#e2e8f0',
      cloak: '#10b981',
      primary3d: 0x4c3759,
      secondary3d: 0x231b33,
      trim3d: 0xcbd5e1,
      accent3d: 0xa78bfa,
      hair3d: 0xf1f5f9,
      cloak3d: 0x10b981,
    },
    {
      id: 'diana_valkyrie',
      name: '암흑 발키리 다이에나',
      tag: 'valkyrie',
      bgInner: '#36194f',
      bgMid: '#180c29',
      bgOuter: '#06030d',
      primary: '#311e4a',
      secondary: '#160d24',
      trim: '#eab308',
      accent: '#a855f7',
      hair: '#c4b5fd',
      skin: '#d8c4d8',
      eye: '#f0abfc',
      blade: '#d8b4fe',
      cloak: '#581c87',
      primary3d: 0x3b2259,
      secondary3d: 0x180c29,
      trim3d: 0xd4a84a,
      accent3d: 0xa855f7,
      hair3d: 0xc4b5fd,
      cloak3d: 0x6b21a8,
    },
    {
      id: 'diana_lunar',
      name: '달의 여신 다이에나',
      tag: 'lunar',
      bgInner: '#214d4a',
      bgMid: '#12292d',
      bgOuter: '#061014',
      primary: '#be123c',
      secondary: '#0f766e',
      trim: '#fde68a',
      accent: '#34d399',
      hair: '#f8fafc',
      skin: '#f2d8d0',
      eye: '#5eead4',
      blade: '#a7f3d0',
      cloak: '#0d9488',
      primary3d: 0xbe123c,
      secondary3d: 0x0f766e,
      trim3d: 0xfde68a,
      accent3d: 0x34d399,
      hair3d: 0xf8fafc,
      cloak3d: 0x14b8a6,
    },
    {
      id: 'diana_bloodmoon',
      name: '불의 축제 다이에나',
      tag: 'bloodmoon',
      bgInner: '#6e1622',
      bgMid: '#2a0910',
      bgOuter: '#090306',
      primary: '#881337',
      secondary: '#2e0814',
      trim: '#fde047',
      accent: '#fb7185',
      hair: '#e2e8f0',
      skin: '#ecd8d6',
      eye: '#fda4af',
      blade: '#fda4af',
      cloak: '#9f1239',
      primary3d: 0x9f1239,
      secondary3d: 0x3b0716,
      trim3d: 0xfbbf24,
      accent3d: 0xf43f5e,
      hair3d: 0xe2e8f0,
      cloak3d: 0xbe123c,
    },
    {
      id: 'diana_winter',
      name: '겨울의 축복 다이에나',
      tag: 'winter',
      bgInner: '#1c536e',
      bgMid: '#0d2638',
      bgOuter: '#040c17',
      primary: '#1e3a5f',
      secondary: '#0f2036',
      trim: '#facc15',
      accent: '#67e8f9',
      hair: '#e0f2fe',
      skin: '#eef4fa',
      eye: '#38bdf8',
      blade: '#bae6fd',
      cloak: '#0ea5e9',
      primary3d: 0x1e3a5f,
      secondary3d: 0x0f2036,
      trim3d: 0xfacc15,
      accent3d: 0x38bdf8,
      hair3d: 0xe0f2fe,
      cloak3d: 0x0284c7,
    },
  ],
  pyke: [
    {
      id: 'pyke_base',
      name: '기본 파이크',
      tag: 'base',
      bgInner: '#1a4f4c',
      bgMid: '#0a2225',
      bgOuter: '#040a0d',
      primary: '#16282b',
      secondary: '#0b1518',
      trim: '#d6d0bd',
      accent: '#2dd4bf',
      hair: '#7f1d1d',
      skin: '#7c8776',
      eye: '#5eead4',
      blade: '#99f6e4',
      cloak: '#991b1b',
      primary3d: 0x1c2f33,
      secondary3d: 0x0d181c,
      trim3d: 0xd6d0bd,
      accent3d: 0x2dd4bf,
      hair3d: 0x991b1b,
      cloak3d: 0x991b1b,
    },
    {
      id: 'pyke_sand',
      name: '모래 망령 파이크',
      tag: 'sand',
      bgInner: '#6b4c1c',
      bgMid: '#2b1e0c',
      bgOuter: '#0d0904',
      primary: '#4d3b22',
      secondary: '#261d11',
      trim: '#fbbf24',
      accent: '#2dd4bf',
      hair: '#b45309',
      skin: '#8a7a62',
      eye: '#2dd4bf',
      blade: '#fde68a',
      cloak: '#d97706',
      primary3d: 0x574226,
      secondary3d: 0x291f12,
      trim3d: 0xfbbf24,
      accent3d: 0x14b8a6,
      hair3d: 0xb45309,
      cloak3d: 0xd97706,
    },
    {
      id: 'pyke_bloodmoon',
      name: '불의 축제 파이크',
      tag: 'bloodmoon',
      bgInner: '#6e1620',
      bgMid: '#2a090e',
      bgOuter: '#090305',
      primary: '#3f1119',
      secondary: '#1d070c',
      trim: '#f5d08a',
      accent: '#f43f5e',
      hair: '#dc2626',
      skin: '#84787c',
      eye: '#fb7185',
      blade: '#fda4af',
      cloak: '#be123c',
      primary3d: 0x45121b,
      secondary3d: 0x1f080d,
      trim3d: 0xf5d08a,
      accent3d: 0xf43f5e,
      hair3d: 0xdc2626,
      cloak3d: 0xbe123c,
    },
    {
      id: 'pyke_project',
      name: '프로젝트: 파이크',
      tag: 'project',
      bgInner: '#591a24',
      bgMid: '#1f121a',
      bgOuter: '#07080d',
      primary: '#2d333d',
      secondary: '#14171c',
      trim: '#cbd5e1',
      accent: '#ef4444',
      hair: '#ef4444',
      skin: '#475569',
      eye: '#fca5a5',
      blade: '#f87171',
      cloak: '#dc2626',
      primary3d: 0x2d333d,
      secondary3d: 0x14171c,
      trim3d: 0xcbd5e1,
      accent3d: 0xef4444,
      hair3d: 0xef4444,
      cloak3d: 0xdc2626,
    },
    {
      id: 'pyke_sentinel',
      name: '감시자 파이크',
      tag: 'sentinel',
      bgInner: '#214d5c',
      bgMid: '#11252e',
      bgOuter: '#060c12',
      primary: '#e2e8f0',
      secondary: '#1e293b',
      trim: '#eab308',
      accent: '#38bdf8',
      hair: '#0ea5e9',
      skin: '#83918e',
      eye: '#7dd3fc',
      blade: '#bae6fd',
      cloak: '#ca8a04',
      primary3d: 0xdbe4ee,
      secondary3d: 0x1e293b,
      trim3d: 0xeab308,
      accent3d: 0x38bdf8,
      hair3d: 0x0ea5e9,
      cloak3d: 0xca8a04,
    },
    {
      id: 'pyke_ashen',
      name: '잿빛 기사 파이크',
      tag: 'ashen',
      bgInner: '#432e54',
      bgMid: '#1c1526',
      bgOuter: '#08060d',
      primary: '#475569',
      secondary: '#1e1b2e',
      trim: '#e2e8f0',
      accent: '#c084fc',
      hair: '#a855f7',
      skin: '#94a3b8',
      eye: '#e9d5ff',
      blade: '#d8b4fe',
      cloak: '#6b21a8',
      primary3d: 0x475569,
      secondary3d: 0x1e1b2e,
      trim3d: 0xe2e8f0,
      accent3d: 0xc084fc,
      hair3d: 0x9333ea,
      cloak3d: 0x7e22ce,
    },
  ],
  akali: [
    {
      id: 'akali_base',
      name: '기본 아칼리',
      tag: 'base',
      bgInner: '#274237',
      bgMid: '#121f1c',
      bgOuter: '#060a0c',
      primary: '#059669',
      secondary: '#064e3b',
      trim: '#d97706',
      accent: '#10b981',
      hair: '#111827',
      skin: '#d99e7d',
      eye: '#fef08a',
      blade: '#cbd5e1',
      cloak: '#991b1b',
      primary3d: 0x059669,
      secondary3d: 0x064e3b,
      trim3d: 0xd97706,
      accent3d: 0x10b981,
      hair3d: 0x111827,
      cloak3d: 0x991b1b,
    },
    {
      id: 'akali_bloodmoon',
      name: '불의 축제 아칼리',
      tag: 'bloodmoon',
      bgInner: '#6b1624',
      bgMid: '#2a0912',
      bgOuter: '#080306',
      primary: '#991b1b',
      secondary: '#3b0712',
      trim: '#fde68a',
      accent: '#f43f5e',
      hair: '#18181b',
      skin: '#eccbc3',
      eye: '#fda4af',
      blade: '#fda4af',
      cloak: '#be123c',
      primary3d: 0x991b1b,
      secondary3d: 0x3b0712,
      trim3d: 0xfde68a,
      accent3d: 0xf43f5e,
      hair3d: 0x18181b,
      cloak3d: 0xbe123c,
    },
    {
      id: 'akali_kda',
      name: 'K/DA ALL OUT 아칼리',
      tag: 'kda',
      bgInner: '#363a72',
      bgMid: '#181838',
      bgOuter: '#080714',
      primary: '#312e81',
      secondary: '#0f172a',
      trim: '#67e8f9',
      accent: '#e879f9',
      hair: '#cbd5e1',
      skin: '#e5b8a4',
      eye: '#67e8f9',
      blade: '#f0abfc',
      cloak: '#6366f1',
      primary3d: 0x312e81,
      secondary3d: 0x0f172a,
      trim3d: 0x67e8f9,
      accent3d: 0xe879f9,
      hair3d: 0xcbd5e1,
      cloak3d: 0x7c3aed,
    },
    {
      id: 'akali_project',
      name: '프로젝트: 아칼리',
      tag: 'project',
      bgInner: '#59192b',
      bgMid: '#1f101c',
      bgOuter: '#07060b',
      primary: '#27272a',
      secondary: '#18181b',
      trim: '#38bdf8',
      accent: '#f43f5e',
      hair: '#f43f5e',
      skin: '#d4a38e',
      eye: '#38bdf8',
      blade: '#f43f5e',
      cloak: '#e11d48',
      primary3d: 0x27272a,
      secondary3d: 0x18181b,
      trim3d: 0x38bdf8,
      accent3d: 0xf43f5e,
      hair3d: 0xe11d48,
      cloak3d: 0xf43f5e,
    },
    {
      id: 'akali_starguardian',
      name: '별 수호자 아칼리',
      tag: 'starguardian',
      bgInner: '#2e2b66',
      bgMid: '#141538',
      bgOuter: '#070716',
      primary: '#312e81',
      secondary: '#1e1b4b',
      trim: '#2dd4bf',
      accent: '#a855f7',
      hair: '#0f172a',
      skin: '#eab9a4',
      eye: '#c084fc',
      blade: '#5eead4',
      cloak: '#6d28d9',
      primary3d: 0x312e81,
      secondary3d: 0x1e1b4b,
      trim3d: 0x2dd4bf,
      accent3d: 0xa855f7,
      hair3d: 0x0f172a,
      cloak3d: 0x7c3aed,
    },
  ],
  mordekaiser: [
    {
      id: 'morde_base',
      name: '기본 모데카이저',
      tag: 'base',
      bgInner: '#2d4d48',
      bgMid: '#142223',
      bgOuter: '#06090b',
      primary: '#3a4246',
      secondary: '#161b1e',
      trim: '#64748b',
      accent: '#2dd4bf',
      hair: '#0f172a',
      skin: '#0c1816',
      eye: '#99f6e4',
      blade: '#5eead4',
      cloak: '#134e4a',
      primary3d: 0x3a4246,
      secondary3d: 0x181e21,
      trim3d: 0x64748b,
      accent3d: 0x2dd4bf,
      hair3d: 0x0f172a,
      cloak3d: 0x0f766e,
    },
    {
      id: 'morde_dragon',
      name: '용기사 모데카이저',
      tag: 'dragon',
      bgInner: '#593318',
      bgMid: '#24140a',
      bgOuter: '#0a0503',
      primary: '#78350f',
      secondary: '#29150a',
      trim: '#fbbf24',
      accent: '#f59e0b',
      hair: '#451a03',
      skin: '#1c0f08',
      eye: '#fde047',
      blade: '#fbbf24',
      cloak: '#b45309',
      primary3d: 0x78350f,
      secondary3d: 0x2e170a,
      trim3d: 0xfbbf24,
      accent3d: 0xf59e0b,
      hair3d: 0x451a03,
      cloak3d: 0xb45309,
    },
    {
      id: 'morde_infernal',
      name: '지옥의 모데카이저',
      tag: 'infernal',
      bgInner: '#6b1d12',
      bgMid: '#290a07',
      bgOuter: '#0a0303',
      primary: '#291616',
      secondary: '#120808',
      trim: '#f97316',
      accent: '#ef4444',
      hair: '#450a0a',
      skin: '#1a0605',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#dc2626',
      primary3d: 0x2b1717,
      secondary3d: 0x140909,
      trim3d: 0xf97316,
      accent3d: 0xef4444,
      hair3d: 0x450a0a,
      cloak3d: 0xdc2626,
    },
    {
      id: 'morde_darkstar',
      name: '암흑의 별 모데카이저',
      tag: 'darkstar',
      bgInner: '#4c1d6b',
      bgMid: '#1f0b33',
      bgOuter: '#07030e',
      primary: '#2e1647',
      secondary: '#12081f',
      trim: '#c084fc',
      accent: '#e879f9',
      hair: '#1e1b4b',
      skin: '#0b0518',
      eye: '#f0abfc',
      blade: '#e879f9',
      cloak: '#7e22ce',
      primary3d: 0x3b1a59,
      secondary3d: 0x150826,
      trim3d: 0xc084fc,
      accent3d: 0xe879f9,
      hair3d: 0x1e1b4b,
      cloak3d: 0x7e22ce,
    },
    {
      id: 'morde_highnoon',
      name: '하이 눈 모데카이저',
      tag: 'highnoon',
      bgInner: '#5e2918',
      bgMid: '#24100b',
      bgOuter: '#090404',
      primary: '#3f2e28',
      secondary: '#1c1210',
      trim: '#d97706',
      accent: '#fb923c',
      hair: '#1c1917',
      skin: '#1a0c08',
      eye: '#fed7aa',
      blade: '#fdba74',
      cloak: '#9a3412',
      primary3d: 0x44312a,
      secondary3d: 0x1e1411,
      trim3d: 0xd97706,
      accent3d: 0xfb923c,
      hair3d: 0x1c1917,
      cloak3d: 0x9a3412,
    },
    {
      id: 'morde_ashen',
      name: '잿빛 무덤 기사 모데카이저',
      tag: 'ashen',
      bgInner: '#4c2638',
      bgMid: '#1c121d',
      bgOuter: '#07050a',
      primary: '#475569',
      secondary: '#1e2430',
      trim: '#e2e8f0',
      accent: '#f43f5e',
      hair: '#334155',
      skin: '#160d14',
      eye: '#fda4af',
      blade: '#fb7185',
      cloak: '#9f1239',
      primary3d: 0x475569,
      secondary3d: 0x1e2430,
      trim3d: 0xe2e8f0,
      accent3d: 0xf43f5e,
      hair3d: 0x334155,
      cloak3d: 0xbe123c,
    },
  ],
  garen: [
    {
      id: 'garen_base',
      name: '기본 가렌',
      tag: 'base',
      bgInner: '#244778',
      bgMid: '#0e203d',
      bgOuter: '#050a14',
      primary: '#cbd6e6',
      secondary: '#26344b',
      trim: '#e2b444',
      accent: '#38bdf8',
      hair: '#3b2314',
      skin: '#dca580',
      eye: '#7dd3fc',
      blade: '#f0f7ff',
      cloak: '#1d4ed8',
      primary3d: 0xdce4f0,
      secondary3d: 0x2f3747,
      trim3d: 0xe2b444,
      accent3d: 0x38bdf8,
      hair3d: 0x3b2314,
      cloak3d: 0x1d4ed8,
    },
    {
      id: 'garen_steel',
      name: '강철군단 가렌',
      tag: 'steel',
      bgInner: '#474f5c',
      bgMid: '#1e242d',
      bgOuter: '#090c12',
      primary: '#94a3b8',
      secondary: '#334155',
      trim: '#f59e0b',
      accent: '#fbbf24',
      hair: '#3b2314',
      skin: '#d9a07b',
      eye: '#fde047',
      blade: '#fcd34d',
      cloak: '#475569',
      primary3d: 0x94a3b8,
      secondary3d: 0x334155,
      trim3d: 0xf59e0b,
      accent3d: 0xfbbf24,
      hair3d: 0x3b2314,
      cloak3d: 0x475569,
    },
    {
      id: 'garen_warring',
      name: '대장군 가렌',
      tag: 'warring',
      bgInner: '#1f4d3f',
      bgMid: '#0d2621',
      bgOuter: '#050d0c',
      primary: '#0f766e',
      secondary: '#134e4a',
      trim: '#facc15',
      accent: '#34d399',
      hair: '#1f1610',
      skin: '#dba07e',
      eye: '#6ee7b7',
      blade: '#a7f3d0',
      cloak: '#991b1b',
      primary3d: 0x0f766e,
      secondary3d: 0x134e4a,
      trim3d: 0xfacc15,
      accent3d: 0x34d399,
      hair3d: 0x1f1610,
      cloak3d: 0x991b1b,
    },
    {
      id: 'garen_godking',
      name: '신성왕 가렌',
      tag: 'godking',
      bgInner: '#2a5680',
      bgMid: '#122947',
      bgOuter: '#050d1c',
      primary: '#e2e8f0',
      secondary: '#1e3a8a',
      trim: '#fde047',
      accent: '#60a5fa',
      hair: '#f8fafc',
      skin: '#d9d0cb',
      eye: '#93c5fd',
      blade: '#bae6fd',
      cloak: '#1d4ed8',
      primary3d: 0xe2e8f0,
      secondary3d: 0x1e3a8a,
      trim3d: 0xfde047,
      accent3d: 0x60a5fa,
      hair3d: 0xf8fafc,
      cloak3d: 0x2563eb,
    },
    {
      id: 'garen_mecha',
      name: '메카 삼국 가렌',
      tag: 'mecha',
      bgInner: '#1e4268',
      bgMid: '#0c1f36',
      bgOuter: '#050b14',
      primary: '#2563eb',
      secondary: '#1e293b',
      trim: '#facc15',
      accent: '#38bdf8',
      hair: '#1e293b',
      skin: '#cbd5e1',
      eye: '#38bdf8',
      blade: '#7dd3fc',
      cloak: '#1d4ed8',
      primary3d: 0x2563eb,
      secondary3d: 0x1e293b,
      trim3d: 0xfacc15,
      accent3d: 0x38bdf8,
      hair3d: 0x1e293b,
      cloak3d: 0x0284c7,
    },
    {
      id: 'garen_dawnbringer',
      name: '빛의 인도자 가렌',
      tag: 'dawnbringer',
      bgInner: '#2e5178',
      bgMid: '#152742',
      bgOuter: '#060c18',
      primary: '#f1f5f9',
      secondary: '#0369a1',
      trim: '#eab308',
      accent: '#38bdf8',
      hair: '#f8fafc',
      skin: '#e2c4b4',
      eye: '#7dd3fc',
      blade: '#bae6fd',
      cloak: '#0284c7',
      primary3d: 0xf1f5f9,
      secondary3d: 0x0369a1,
      trim3d: 0xeab308,
      accent3d: 0x38bdf8,
      hair3d: 0xf8fafc,
      cloak3d: 0x0284c7,
    },
  ],
  sylas: [
    {
      id: 'sylas_base',
      name: '기본 사일러스',
      tag: 'base',
      bgInner: '#27324b',
      bgMid: '#141824',
      bgOuter: '#07090f',
      primary: '#d5dbe8',
      secondary: '#273041',
      trim: '#cbd8e8',
      accent: '#a855f7',
      hair: '#131620',
      skin: '#caa698',
      eye: '#7dd3fc',
      blade: '#d8b4fe',
      cloak: '#3c4352',
      primary3d: 0xd5dbe8,
      secondary3d: 0x263040,
      trim3d: 0x8d9bb0,
      accent3d: 0xa855f7,
      hair3d: 0x161924,
      cloak3d: 0x1e222e,
    },
    {
      id: 'sylas_lunar',
      name: '달빛 악령 사일러스',
      tag: 'lunar',
      bgInner: '#1b4745',
      bgMid: '#0d2326',
      bgOuter: '#040b0e',
      primary: '#99f6e4',
      secondary: '#134e4a',
      trim: '#eab308',
      accent: '#2dd4bf',
      hair: '#e2e8f0',
      skin: '#d9c6be',
      eye: '#5eead4',
      blade: '#5eead4',
      cloak: '#0f766e',
      primary3d: 0x5eead4,
      secondary3d: 0x134e4a,
      trim3d: 0xeab308,
      accent3d: 0x2dd4bf,
      hair3d: 0xe2e8f0,
      cloak3d: 0x0f766e,
    },
    {
      id: 'sylas_freljord',
      name: '프렐요드 사일러스',
      tag: 'freljord',
      bgInner: '#1e4b6e',
      bgMid: '#0e253b',
      bgOuter: '#040b14',
      primary: '#bae6fd',
      secondary: '#1e3a5f',
      trim: '#e2e8f0',
      accent: '#38bdf8',
      hair: '#1e293b',
      skin: '#d4b8b0',
      eye: '#7dd3fc',
      blade: '#7dd3fc',
      cloak: '#334155',
      primary3d: 0xbae6fd,
      secondary3d: 0x1e3a5f,
      trim3d: 0xe2e8f0,
      accent3d: 0x38bdf8,
      hair3d: 0x1e293b,
      cloak3d: 0x334155,
    },
    {
      id: 'sylas_project',
      name: '프로젝트: 사일러스',
      tag: 'project',
      bgInner: '#472159',
      bgMid: '#1a1026',
      bgOuter: '#07050c',
      primary: '#3f3f46',
      secondary: '#18181b',
      trim: '#e879f9',
      accent: '#d946ef',
      hair: '#e2e8f0',
      skin: '#94a3b8',
      eye: '#f0abfc',
      blade: '#e879f9',
      cloak: '#27272a',
      primary3d: 0x52525b,
      secondary3d: 0x18181b,
      trim3d: 0xe879f9,
      accent3d: 0xd946ef,
      hair3d: 0xe2e8f0,
      cloak3d: 0x27272a,
    },
    {
      id: 'sylas_ashen',
      name: '잿빛 학살자 사일러스',
      tag: 'ashen',
      bgInner: '#3f2c4f',
      bgMid: '#191224',
      bgOuter: '#07050b',
      primary: '#94a3b8',
      secondary: '#1e1b2e',
      trim: '#cbd5e1',
      accent: '#c084fc',
      hair: '#cbd5e1',
      skin: '#b8a9b0',
      eye: '#d8b4fe',
      blade: '#c084fc',
      cloak: '#3b0764',
      primary3d: 0x94a3b8,
      secondary3d: 0x1e1b2e,
      trim3d: 0xcbd5e1,
      accent3d: 0xc084fc,
      hair3d: 0xcbd5e1,
      cloak3d: 0x4c1d95,
    },
  ],
  volibear: [
    {
      id: 'volibear_base',
      name: '기본 볼리베어',
      tag: 'base',
      bgInner: '#1e5078',
      bgMid: '#0c243b',
      bgOuter: '#040a14',
      primary: '#f1f5f9',
      secondary: '#1e3a5f',
      trim: '#38bdf8',
      accent: '#7dd3fc',
      hair: '#cbd5e1',
      skin: '#e2e8f0',
      eye: '#7dd3fc',
      blade: '#38bdf8',
      cloak: '#0f2942',
      primary3d: 0xf1f5f9,
      secondary3d: 0x1e3a5f,
      trim3d: 0x38bdf8,
      accent3d: 0x7dd3fc,
      hair3d: 0xe2e8f0,
      cloak3d: 0x0f2942,
    },
    {
      id: 'volibear_thousand',
      name: '천 번 찔린 곰',
      tag: 'nightbringer',
      bgInner: '#4c1438',
      bgMid: '#1c0a21',
      bgOuter: '#07030a',
      primary: '#3f3548',
      secondary: '#1a1124',
      trim: '#c084fc',
      accent: '#f43f5e',
      hair: '#6b5b7a',
      skin: '#2e2438',
      eye: '#fb7185',
      blade: '#e879f9',
      cloak: '#2a0f26',
      primary3d: 0x453a50,
      secondary3d: 0x1a1124,
      trim3d: 0xc084fc,
      accent3d: 0xf43f5e,
      hair3d: 0x6b5b7a,
      cloak3d: 0x2a0f26,
    },
    {
      id: 'volibear_duality',
      name: '이중용 볼리베어',
      tag: 'dragon',
      bgInner: '#125e52',
      bgMid: '#0a2926',
      bgOuter: '#040d0e',
      primary: '#e2e8f0',
      secondary: '#134e4a',
      trim: '#fbbf24',
      accent: '#34d399',
      hair: '#f59e0b',
      skin: '#cbd5e1',
      eye: '#fcd34d',
      blade: '#2dd4bf',
      cloak: '#064e3b',
      primary3d: 0xe2e8f0,
      secondary3d: 0x134e4a,
      trim3d: 0xfbbf24,
      accent3d: 0x34d399,
      hair3d: 0xf59e0b,
      cloak3d: 0x064e3b,
    },
    {
      id: 'volibear_thunderlord',
      name: '천둥 군주 볼리베어',
      tag: 'freljord',
      bgInner: '#164e63',
      bgMid: '#0b2538',
      bgOuter: '#030b14',
      primary: '#64748b',
      secondary: '#1e293b',
      trim: '#93c5fd',
      accent: '#22d3ee',
      hair: '#94a3b8',
      skin: '#475569',
      eye: '#38bdf8',
      blade: '#22d3ee',
      cloak: '#0f172a',
      primary3d: 0x64748b,
      secondary3d: 0x1e293b,
      trim3d: 0x93c5fd,
      accent3d: 0x22d3ee,
      hair3d: 0x94a3b8,
      cloak3d: 0x0f172a,
    },
    {
      id: 'volibear_ink',
      name: '먹그림자 볼리베어',
      tag: 'ink',
      bgInner: '#4a3719',
      bgMid: '#1f1810',
      bgOuter: '#090705',
      primary: '#27272a',
      secondary: '#09090b',
      trim: '#fbbf24',
      accent: '#f59e0b',
      hair: '#f4f4f5',
      skin: '#18181b',
      eye: '#fbbf24',
      blade: '#fcd34d',
      cloak: '#1c1917',
      primary3d: 0x27272a,
      secondary3d: 0x09090b,
      trim3d: 0xfbbf24,
      accent3d: 0xf59e0b,
      hair3d: 0xf4f4f5,
      cloak3d: 0x1c1917,
    },
  ],
  zac: [
    {
      id: 'zac_base',
      name: '기본 자크',
      tag: 'base',
      bgInner: '#0c3b2e',
      bgMid: '#07221c',
      bgOuter: '#030d0b',
      primary: '#22c55e',
      secondary: '#15803d',
      trim: '#86efac',
      accent: '#c084fc',
      hair: '#4ade80',
      skin: '#22c55e',
      eye: '#fef08a',
      blade: '#a855f7',
      cloak: '#14532d',
      primary3d: 0x22c55e,
      secondary3d: 0x15803d,
      trim3d: 0x86efac,
      accent3d: 0xc084fc,
      hair3d: 0x4ade80,
      cloak3d: 0x14532d,
    },
    {
      id: 'zac_pool',
      name: '수영장 파티 자크',
      tag: 'pool',
      bgInner: '#0891b2',
      bgMid: '#0e7490',
      bgOuter: '#042f42',
      primary: '#06b6d4',
      secondary: '#0284c7',
      trim: '#fde047',
      accent: '#38bdf8',
      hair: '#67e8f9',
      skin: '#22d3ee',
      eye: '#fef08a',
      blade: '#7dd3fc',
      cloak: '#155e75',
      primary3d: 0x06b6d4,
      secondary3d: 0x0284c7,
      trim3d: 0xfde047,
      accent3d: 0x38bdf8,
      hair3d: 0x67e8f9,
      cloak3d: 0x155e75,
    },
    {
      id: 'zac_special',
      name: '특수 무기 자크',
      tag: 'special',
      bgInner: '#581c87',
      bgMid: '#3b0764',
      bgOuter: '#140324',
      primary: '#a855f7',
      secondary: '#6b21a8',
      trim: '#e9d5ff',
      accent: '#f472b6',
      hair: '#c084fc',
      skin: '#9333ea',
      eye: '#fef08a',
      blade: '#f472b6',
      cloak: '#4c1d95',
      primary3d: 0xa855f7,
      secondary3d: 0x6b21a8,
      trim3d: 0xe9d5ff,
      accent3d: 0xf472b6,
      hair3d: 0xc084fc,
      cloak3d: 0x4c1d95,
    },
    {
      id: 'zac_skt',
      name: 'SKT T1 자크',
      tag: 'skt',
      bgInner: '#7f1d1d',
      bgMid: '#450a0a',
      bgOuter: '#140304',
      primary: '#ef4444',
      secondary: '#991b1b',
      trim: '#facc15',
      accent: '#fbbf24',
      hair: '#f87171',
      skin: '#dc2626',
      eye: '#fef08a',
      blade: '#facc15',
      cloak: '#7f1d1d',
      primary3d: 0xef4444,
      secondary3d: 0x991b1b,
      trim3d: 0xfacc15,
      accent3d: 0xfbbf24,
      hair3d: 0xf87171,
      cloak3d: 0x7f1d1d,
    },
    {
      id: 'zac_empyrean',
      name: '창공 자크',
      tag: 'empyrean',
      bgInner: '#701a75',
      bgMid: '#2e1065',
      bgOuter: '#090314',
      primary: '#ec4899',
      secondary: '#312e81',
      trim: '#22d3ee',
      accent: '#38bdf8',
      hair: '#f472b6',
      skin: '#db2777',
      eye: '#67e8f9',
      blade: '#22d3ee',
      cloak: '#1e1b4b',
      primary3d: 0xec4899,
      secondary3d: 0x312e81,
      trim3d: 0x22d3ee,
      accent3d: 0x38bdf8,
      hair3d: 0xf472b6,
      cloak3d: 0x1e1b4b,
    },
  ],
  hecarim: [
    {
      id: 'hecarim_base',
      name: '기본 헤카림',
      tag: 'base',
      bgInner: '#063b36',
      bgMid: '#051f24',
      bgOuter: '#020b0f',
      primary: '#1f3b4d',
      secondary: '#0f1c26',
      trim: '#5eead4',
      accent: '#10b981',
      hair: '#34d399',
      skin: '#2dd4bf',
      eye: '#6ee7b7',
      blade: '#34d399',
      cloak: '#064e3b',
      primary3d: 0x1f3b4d,
      secondary3d: 0x0f1c26,
      trim3d: 0x5eead4,
      accent3d: 0x10b981,
      hair3d: 0x34d399,
      cloak3d: 0x064e3b,
    },
    {
      id: 'hecarim_highnoon',
      name: '하이 눈 헤카림',
      tag: 'highnoon',
      bgInner: '#7c2d12',
      bgMid: '#3b1008',
      bgOuter: '#140502',
      primary: '#78350f',
      secondary: '#29150c',
      trim: '#fbbf24',
      accent: '#f97316',
      hair: '#fb923c',
      skin: '#ea580c',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#451a03',
      primary3d: 0x78350f,
      secondary3d: 0x29150c,
      trim3d: 0xfbbf24,
      accent3d: 0xf97316,
      hair3d: 0xfb923c,
      cloak3d: 0x451a03,
    },
    {
      id: 'hecarim_elderwood',
      name: '나무정령 헤카림',
      tag: 'spirit',
      bgInner: '#3b1d5e',
      bgMid: '#1f103d',
      bgOuter: '#0a0518',
      primary: '#6d28d9',
      secondary: '#2e1065',
      trim: '#fde047',
      accent: '#4ade80',
      hair: '#86efac',
      skin: '#a855f7',
      eye: '#fef08a',
      blade: '#86efac',
      cloak: '#14532d',
      primary3d: 0x6d28d9,
      secondary3d: 0x2e1065,
      trim3d: 0xfde047,
      accent3d: 0x4ade80,
      hair3d: 0x86efac,
      cloak3d: 0x14532d,
    },
    {
      id: 'hecarim_arcade',
      name: '아케이드 헤카림',
      tag: 'empyrean',
      bgInner: '#701a75',
      bgMid: '#2e1065',
      bgOuter: '#090314',
      primary: '#c026d3',
      secondary: '#1e1b4b',
      trim: '#22d3ee',
      accent: '#f472b6',
      hair: '#38bdf8',
      skin: '#e879f9',
      eye: '#67e8f9',
      blade: '#22d3ee',
      cloak: '#312e81',
      primary3d: 0xc026d3,
      secondary3d: 0x1e1b4b,
      trim3d: 0x22d3ee,
      accent3d: 0xf472b6,
      hair3d: 0x38bdf8,
      cloak3d: 0x312e81,
    },
    {
      id: 'hecarim_cosmic',
      name: '우주 돌격대 헤카림',
      tag: 'darkstar',
      bgInner: '#1e3a8a',
      bgMid: '#0f172a',
      bgOuter: '#030712',
      primary: '#1d4ed8',
      secondary: '#0f172a',
      trim: '#fde047',
      accent: '#38bdf8',
      hair: '#93c5fd',
      skin: '#3b82f6',
      eye: '#fef08a',
      blade: '#7dd3fc',
      cloak: '#1e1b4b',
      primary3d: 0x1d4ed8,
      secondary3d: 0x0f172a,
      trim3d: 0xfde047,
      accent3d: 0x38bdf8,
      hair3d: 0x93c5fd,
      cloak3d: 0x1e1b4b,
    },
    {
      id: 'hecarim_headless',
      name: '호박머리 헤카림',
      tag: 'nightbringer',
      bgInner: '#581c87',
      bgMid: '#270a3d',
      bgOuter: '#0b0314',
      primary: '#3f2e56',
      secondary: '#181024',
      trim: '#fb923c',
      accent: '#f97316',
      hair: '#fdba74',
      skin: '#ea580c',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#4c1d95',
      primary3d: 0x3f2e56,
      secondary3d: 0x181024,
      trim3d: 0xfb923c,
      accent3d: 0xf97316,
      hair3d: 0xfdba74,
      cloak3d: 0x4c1d95,
    },
  ],
  darius: [
    {
      id: 'darius_base',
      name: '기본 다리우스',
      tag: 'base',
      bgInner: '#7f1d1d',
      bgMid: '#2a0909',
      bgOuter: '#0b0304',
      primary: '#4b5563',
      secondary: '#1e222a',
      trim: '#c29b61',
      accent: '#dc2626',
      hair: '#1f2937',
      skin: '#d9a487',
      eye: '#ef4444',
      blade: '#cbd5e1',
      cloak: '#991b1b',
      primary3d: 0x4b5563,
      secondary3d: 0x1e222a,
      trim3d: 0xc29b61,
      accent3d: 0xdc2626,
      hair3d: 0x1f2937,
      cloak3d: 0x991b1b,
    },
    {
      id: 'darius_godking',
      name: '반역왕 다리우스',
      tag: 'godking',
      bgInner: '#450a0a',
      bgMid: '#1a060b',
      bgOuter: '#050204',
      primary: '#334155',
      secondary: '#0f172a',
      trim: '#e2e8f0',
      accent: '#f43f5e',
      hair: '#e2e8f0',
      skin: '#cbd5e1',
      eye: '#fb7185',
      blade: '#f43f5e',
      cloak: '#7f1d1d',
      primary3d: 0x334155,
      secondary3d: 0x0f172a,
      trim3d: 0xe2e8f0,
      accent3d: 0xf43f5e,
      hair3d: 0xe2e8f0,
      cloak3d: 0x7f1d1d,
    },
    {
      id: 'darius_dunkmaster',
      name: '덩크왕 다리우스',
      tag: 'special',
      bgInner: '#9a3412',
      bgMid: '#431407',
      bgOuter: '#140603',
      primary: '#dc2626',
      secondary: '#18181b',
      trim: '#facc15',
      accent: '#f97316',
      hair: '#27272a',
      skin: '#d9a487',
      eye: '#fde047',
      blade: '#fb923c',
      cloak: '#b91c1c',
      primary3d: 0xdc2626,
      secondary3d: 0x18181b,
      trim3d: 0xfacc15,
      accent3d: 0xf97316,
      hair3d: 0x27272a,
      cloak3d: 0xb91c1c,
    },
    {
      id: 'darius_highnoon',
      name: '하이 눈 다리우스',
      tag: 'highnoon',
      bgInner: '#7c2d12',
      bgMid: '#361006',
      bgOuter: '#120502',
      primary: '#78350f',
      secondary: '#26140c',
      trim: '#fbbf24',
      accent: '#f97316',
      hair: '#451a03',
      skin: '#c98e6e',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#9a3412',
      primary3d: 0x78350f,
      secondary3d: 0x26140c,
      trim3d: 0xfbbf24,
      accent3d: 0xf97316,
      hair3d: 0x451a03,
      cloak3d: 0x9a3412,
    },
    {
      id: 'darius_lunar',
      name: '새해 야수 다리우스',
      tag: 'lunar',
      bgInner: '#7f1d1d',
      bgMid: '#2f0b12',
      bgOuter: '#0d0407',
      primary: '#b91c1c',
      secondary: '#1f2937',
      trim: '#fde047',
      accent: '#2dd4bf',
      hair: '#1e293b',
      skin: '#d9a487',
      eye: '#5eead4',
      blade: '#2dd4bf',
      cloak: '#991b1b',
      primary3d: 0xb91c1c,
      secondary3d: 0x1f2937,
      trim3d: 0xfde047,
      accent3d: 0x2dd4bf,
      hair3d: 0x1e293b,
      cloak3d: 0x991b1b,
    },
    {
      id: 'darius_bloodmoon',
      name: '핏빛 달 다리우스',
      tag: 'bloodmoon',
      bgInner: '#6b0f1a',
      bgMid: '#240710',
      bgOuter: '#090205',
      primary: '#9f1239',
      secondary: '#18181b',
      trim: '#fecdd3',
      accent: '#f43f5e',
      hair: '#f8fafc',
      skin: '#d4a38c',
      eye: '#fb7185',
      blade: '#fb7185',
      cloak: '#4c0519',
      primary3d: 0x9f1239,
      secondary3d: 0x18181b,
      trim3d: 0xfecdd3,
      accent3d: 0xf43f5e,
      hair3d: 0xf8fafc,
      cloak3d: 0x4c0519,
    },
  ],
  pantheon: [
    {
      id: 'pantheon_base',
      name: '기본 판테온',
      tag: 'base',
      bgInner: '#785a3c',
      bgMid: '#2a1f16',
      bgOuter: '#0b0806',
      primary: '#b88346',
      secondary: '#262022',
      trim: '#eab308',
      accent: '#38bdf8',
      hair: '#fb923c',
      skin: '#d9a17c',
      eye: '#fef08a',
      blade: '#fdba74',
      cloak: '#1d4ed8',
      primary3d: 0xb88346,
      secondary3d: 0x262022,
      trim3d: 0xeab308,
      accent3d: 0x38bdf8,
      hair3d: 0xfb923c,
      cloak3d: 0x1d4ed8,
    },
    {
      id: 'pantheon_dragonslayer',
      name: '용 사냥꾼 판테온',
      tag: 'dragon',
      bgInner: '#8a2113',
      bgMid: '#2b0b09',
      bgOuter: '#0a0303',
      primary: '#991b1b',
      secondary: '#1c1917',
      trim: '#f59e0b',
      accent: '#fb923c',
      hair: '#fde047',
      skin: '#cfa086',
      eye: '#fef08a',
      blade: '#fb923c',
      cloak: '#7f1d1d',
      primary3d: 0x991b1b,
      secondary3d: 0x1c1917,
      trim3d: 0xf59e0b,
      accent3d: 0xfb923c,
      hair3d: 0xfde047,
      cloak3d: 0x7f1d1d,
    },
    {
      id: 'pantheon_ashen',
      name: '잿빛 정복자 판테온',
      tag: 'ashen',
      bgInner: '#47364e',
      bgMid: '#181320',
      bgOuter: '#07050a',
      primary: '#64748b',
      secondary: '#1e1b2e',
      trim: '#e2e8f0',
      accent: '#c084fc',
      hair: '#f43f5e',
      skin: '#cbd5e1',
      eye: '#f0abfc',
      blade: '#e9d5ff',
      cloak: '#4c1d95',
      primary3d: 0x64748b,
      secondary3d: 0x1e1b2e,
      trim3d: 0xe2e8f0,
      accent3d: 0xc084fc,
      hair3d: 0xf43f5e,
      cloak3d: 0x4c1d95,
    },
    {
      id: 'pantheon_prestige',
      name: '초월한 판테온 (프레스티지)',
      tag: 'godking',
      bgInner: '#785a1c',
      bgMid: '#1e1b2e',
      bgOuter: '#070812',
      primary: '#f1f5f9',
      secondary: '#1e293b',
      trim: '#facc15',
      accent: '#38bdf8',
      hair: '#fef08a',
      skin: '#e7c1a5',
      eye: '#7dd3fc',
      blade: '#fef08a',
      cloak: '#0284c7',
      primary3d: 0xf1f5f9,
      secondary3d: 0x1e293b,
      trim3d: 0xfacc15,
      accent3d: 0x38bdf8,
      hair3d: 0xfef08a,
      cloak3d: 0x0284c7,
    },
    {
      id: 'pantheon_pulsefire',
      name: '펄스 건 판테온',
      tag: 'project',
      bgInner: '#0e4c6b',
      bgMid: '#071c2b',
      bgOuter: '#02080f',
      primary: '#475569',
      secondary: '#0f172a',
      trim: '#38bdf8',
      accent: '#22d3ee',
      hair: '#38bdf8',
      skin: '#d8b4a0',
      eye: '#67e8f9',
      blade: '#67e8f9',
      cloak: '#0369a1',
      primary3d: 0x475569,
      secondary3d: 0x0f172a,
      trim3d: 0x38bdf8,
      accent3d: 0x22d3ee,
      hair3d: 0x38bdf8,
      cloak3d: 0x0369a1,
    },
  ],
  sett: [
    {
      id: 'sett_base',
      name: '우두머리 세트',
      tag: 'base',
      bgInner: '#59331b',
      bgMid: '#241418',
      bgOuter: '#0b080a',
      primary: '#2d1c22',
      secondary: '#1e2430',
      trim: '#eab308',
      accent: '#f59e0b',
      hair: '#d65a6e',
      skin: '#e0b08e',
      eye: '#facc15',
      blade: '#fde047',
      cloak: '#4a1d24',
      primary3d: 0x2d1c22,
      secondary3d: 0x1e2430,
      trim3d: 0xeab308,
      accent3d: 0xf59e0b,
      hair3d: 0xd65a6e,
      cloak3d: 0x4a1d24,
    },
    {
      id: 'sett_mecha',
      name: '메카 삼국 세트',
      tag: 'project',
      bgInner: '#115e59',
      bgMid: '#0b2b29',
      bgOuter: '#040e0e',
      primary: '#166534',
      secondary: '#1e293b',
      trim: '#facc15',
      accent: '#34d399',
      hair: '#e2e8f0',
      skin: '#d9b59b',
      eye: '#4ade80',
      blade: '#6ee7b7',
      cloak: '#065f46',
      primary3d: 0x166534,
      secondary3d: 0x1e293b,
      trim3d: 0xfacc15,
      accent3d: 0x34d399,
      hair3d: 0xe2e8f0,
      cloak3d: 0x065f46,
    },
    {
      id: 'sett_obsidian',
      name: '흑요석 용 세트',
      tag: 'highnoon',
      bgInner: '#7c2d12',
      bgMid: '#26100d',
      bgOuter: '#090405',
      primary: '#1c1917',
      secondary: '#450a0a',
      trim: '#fb923c',
      accent: '#f97316',
      hair: '#fef3c7',
      skin: '#cfa182',
      eye: '#fb923c',
      blade: '#fde047',
      cloak: '#7f1d1d',
      primary3d: 0x1c1917,
      secondary3d: 0x450a0a,
      trim3d: 0xfb923c,
      accent3d: 0xf97316,
      hair3d: 0xfef3c7,
      cloak3d: 0x7f1d1d,
    },
    {
      id: 'sett_spiritblossom',
      name: '영혼의 꽃 세트',
      tag: 'spirit',
      bgInner: '#581c87',
      bgMid: '#1e1b4b',
      bgOuter: '#070716',
      primary: '#312e81',
      secondary: '#1e1b4b',
      trim: '#f472b6',
      accent: '#2dd4bf',
      hair: '#e9d5ff',
      skin: '#ebd0c4',
      eye: '#5eead4',
      blade: '#99f6e4',
      cloak: '#6b21a8',
      primary3d: 0x312e81,
      secondary3d: 0x1e1b4b,
      trim3d: 0xf472b6,
      accent3d: 0x2dd4bf,
      hair3d: 0xe9d5ff,
      cloak3d: 0x6b21a8,
    },
    {
      id: 'sett_heartsteel',
      name: 'HEARTSTEEL 세트',
      tag: 'kda',
      bgInner: '#1e3a8a',
      bgMid: '#17153b',
      bgOuter: '#060712',
      primary: '#0f172a',
      secondary: '#312e81',
      trim: '#e879f9',
      accent: '#38bdf8',
      hair: '#cbd5e1',
      skin: '#e2baa2',
      eye: '#38bdf8',
      blade: '#f0abfc',
      cloak: '#1e293b',
      primary3d: 0x0f172a,
      secondary3d: 0x312e81,
      trim3d: 0xe879f9,
      accent3d: 0x38bdf8,
      hair3d: 0xcbd5e1,
      cloak3d: 0x1e293b,
    },
  ],
  missfortune: [
    {
      id: 'mf_base',
      name: '기본 미스 포츈',
      tag: 'base',
      bgInner: '#7f1d1d',
      bgMid: '#3b0d18',
      bgOuter: '#0e050a',
      primary: '#9f1239',
      secondary: '#2e101c',
      trim: '#fbbf24',
      accent: '#fb7185',
      hair: '#dc2626',
      skin: '#f0c4b0',
      eye: '#10b981',
      blade: '#fde047',
      cloak: '#881337',
      primary3d: 0x9f1239,
      secondary3d: 0x2e101c,
      trim3d: 0xfbbf24,
      accent3d: 0xfb7185,
      hair3d: 0xc81e2b,
      cloak3d: 0x881337,
    },
    {
      id: 'mf_captain',
      name: '캡틴 미스 포츈',
      tag: 'highnoon',
      bgInner: '#78350f',
      bgMid: '#2a120a',
      bgOuter: '#090406',
      primary: '#7f1d1d',
      secondary: '#1e1b2e',
      trim: '#f59e0b',
      accent: '#fbbf24',
      hair: '#b91c1c',
      skin: '#f0c4b0',
      eye: '#34d399',
      blade: '#fef08a',
      cloak: '#450a0a',
      primary3d: 0x7f1d1d,
      secondary3d: 0x1e1b2e,
      trim3d: 0xf59e0b,
      accent3d: 0xfbbf24,
      hair3d: 0xb91c1c,
      cloak3d: 0x450a0a,
    },
    {
      id: 'mf_starguardian',
      name: '별 수호자 미스 포츈',
      tag: 'starguardian',
      bgInner: '#9d174d',
      bgMid: '#3b0764',
      bgOuter: '#0d041a',
      primary: '#f43f5e',
      secondary: '#fff1f2',
      trim: '#fde047',
      accent: '#fb7185',
      hair: '#ff4d6d',
      skin: '#f3cab8',
      eye: '#38bdf8',
      blade: '#fef08a',
      cloak: '#be185d',
      primary3d: 0xf43f5e,
      secondary3d: 0xfde8ef,
      trim3d: 0xfde047,
      accent3d: 0xfb7185,
      hair3d: 0xe11d48,
      cloak3d: 0xbe185d,
    },
    {
      id: 'mf_bewitching',
      name: '마녀 미스 포츈',
      tag: 'lunar',
      bgInner: '#581c87',
      bgMid: '#1e1036',
      bgOuter: '#070412',
      primary: '#4c1d95',
      secondary: '#1c1917',
      trim: '#f97316',
      accent: '#c084fc',
      hair: '#ea580c',
      skin: '#f0c4b0',
      eye: '#facc15',
      blade: '#fb923c',
      cloak: '#6b21a8',
      primary3d: 0x4c1d95,
      secondary3d: 0x1c1917,
      trim3d: 0xf97316,
      accent3d: 0xc084fc,
      hair3d: 0xea580c,
      cloak3d: 0x6b21a8,
    },
    {
      id: 'mf_battlebunny',
      name: '전투 토끼 미스 포츈',
      tag: 'battle',
      bgInner: '#0369a1',
      bgMid: '#1e1b4b',
      bgOuter: '#060714',
      primary: '#e11d48',
      secondary: '#0f172a',
      trim: '#38bdf8',
      accent: '#f472b6',
      hair: '#f8fafc',
      skin: '#f2c8b4',
      eye: '#f43f5e',
      blade: '#7dd3fc',
      cloak: '#be123c',
      primary3d: 0xe11d48,
      secondary3d: 0x0f172a,
      trim3d: 0x38bdf8,
      accent3d: 0xf472b6,
      hair3d: 0xf1f5f9,
      cloak3d: 0xbe123c,
    },
    {
      id: 'mf_ruined',
      name: '몰락한 미스 포츈',
      tag: 'ashen',
      bgInner: '#134e4a',
      bgMid: '#0a1f24',
      bgOuter: '#04090d',
      primary: '#115e59',
      secondary: '#0f172a',
      trim: '#5eead4',
      accent: '#2dd4bf',
      hair: '#f43f5e',
      skin: '#e8c4be',
      eye: '#2dd4bf',
      blade: '#99f6e4',
      cloak: '#0f766e',
      primary3d: 0x115e59,
      secondary3d: 0x0f172a,
      trim3d: 0x5eead4,
      accent3d: 0x2dd4bf,
      hair3d: 0xe11d48,
      cloak3d: 0x0f766e,
    },
  ],
  leblanc: [
    {
      id: 'lb_base',
      name: '환술사 르블랑',
      tag: 'base',
      bgInner: '#581c87',
      bgMid: '#240b3b',
      bgOuter: '#090312',
      primary: '#6b21a8',
      secondary: '#1e102c',
      trim: '#f59e0b',
      accent: '#e879f9',
      hair: '#1a1426',
      skin: '#fce3d8',
      eye: '#34d399',
      blade: '#f5d0fe',
      cloak: '#831843',
      primary3d: 0x6b21a8,
      secondary3d: 0x1e102c,
      trim3d: 0xf59e0b,
      accent3d: 0xe879f9,
      hair3d: 0x1a1426,
      cloak3d: 0x831843,
    },
    {
      id: 'lb_ravenborn',
      name: '까마귀 환영 르블랑',
      tag: 'spirit',
      bgInner: '#065f46',
      bgMid: '#07222b',
      bgOuter: '#03080d',
      primary: '#0f766e',
      secondary: '#0f172a',
      trim: '#94a3b8',
      accent: '#2dd4bf',
      hair: '#0f172a',
      skin: '#e2d8ec',
      eye: '#5eead4',
      blade: '#99f6e4',
      cloak: '#115e59',
      primary3d: 0x0f766e,
      secondary3d: 0x0f172a,
      trim3d: 0x94a3b8,
      accent3d: 0x2dd4bf,
      hair3d: 0x0f172a,
      cloak3d: 0x115e59,
    },
    {
      id: 'lb_prestigious',
      name: '명품 르블랑',
      tag: 'lunar',
      bgInner: '#9f1239',
      bgMid: '#3b071e',
      bgOuter: '#120309',
      primary: '#be123c',
      secondary: '#1e1b2e',
      trim: '#fde047',
      accent: '#fb7185',
      hair: '#27141f',
      skin: '#fde6dc',
      eye: '#fbbf24',
      blade: '#fef08a',
      cloak: '#881337',
      primary3d: 0xbe123c,
      secondary3d: 0x1e1b2e,
      trim3d: 0xfde047,
      accent3d: 0xfb7185,
      hair3d: 0x27141f,
      cloak3d: 0x881337,
    },
    {
      id: 'lb_ig',
      name: 'iG 르블랑',
      tag: 'winter',
      bgInner: '#334155',
      bgMid: '#0f172a',
      bgOuter: '#020617',
      primary: '#e2e8f0',
      secondary: '#090d16',
      trim: '#f8fafc',
      accent: '#93c5fd',
      hair: '#f8fafc',
      skin: '#fce7df',
      eye: '#60a5fa',
      blade: '#e0f2fe',
      cloak: '#1e293b',
      primary3d: 0xe2e8f0,
      secondary3d: 0x090d16,
      trim3d: 0xf8fafc,
      accent3d: 0x93c5fd,
      hair3d: 0xf8fafc,
      cloak3d: 0x1e293b,
    },
    {
      id: 'lb_coven',
      name: '악의 여단 르블랑',
      tag: 'bloodmoon',
      bgInner: '#7f1d1d',
      bgMid: '#240718',
      bgOuter: '#080208',
      primary: '#881337',
      secondary: '#1c101b',
      trim: '#d97706',
      accent: '#f43f5e',
      hair: '#f3e8ff',
      skin: '#f5dbd4',
      eye: '#f43f5e',
      blade: '#fda4af',
      cloak: '#4c0519',
      primary3d: 0x881337,
      secondary3d: 0x1c101b,
      trim3d: 0xd97706,
      accent3d: 0xf43f5e,
      hair3d: 0xe9d5ff,
      cloak3d: 0x4c0519,
    },
    {
      id: 'lb_bewitching',
      name: '마녀 르블랑',
      tag: 'highnoon',
      bgInner: '#7c2d12',
      bgMid: '#2e1065',
      bgOuter: '#0b0417',
      primary: '#6d28d9',
      secondary: '#1e1b4b',
      trim: '#fb923c',
      accent: '#f97316',
      hair: '#fde047',
      skin: '#fde3d7',
      eye: '#f97316',
      blade: '#fdba74',
      cloak: '#4c1d95',
      primary3d: 0x6d28d9,
      secondary3d: 0x1e1b4b,
      trim3d: 0xfb923c,
      accent3d: 0xf97316,
      hair3d: 0xfde047,
      cloak3d: 0x4c1d95,
    },
  ],
  lucian: [
    {
      id: 'lucian_base',
      name: '정화의 사도 루시안',
      tag: 'base',
      bgInner: '#0e7490',
      bgMid: '#0f172a',
      bgOuter: '#030712',
      primary: '#e2e8f0',
      secondary: '#1e293b',
      trim: '#d4af37',
      accent: '#38bdf8',
      hair: '#141218',
      skin: '#7c4a32',
      eye: '#38bdf8',
      blade: '#7dd3fc',
      cloak: '#cbd5e1',
      primary3d: 0xdbe4ee,
      secondary3d: 0x161f2e,
      trim3d: 0xd4af37,
      accent3d: 0x38bdf8,
      hair3d: 0x141218,
      cloak3d: 0xcbd5e1,
    },
    {
      id: 'lucian_highnoon',
      name: '하이 눈 루시안',
      tag: 'highnoon',
      bgInner: '#9a3412',
      bgMid: '#2a0e05',
      bgOuter: '#0c0402',
      primary: '#292524',
      secondary: '#451a03',
      trim: '#f59e0b',
      accent: '#fb923c',
      hair: '#1c1917',
      skin: '#855137',
      eye: '#fb923c',
      blade: '#fdba74',
      cloak: '#7c2d12',
      primary3d: 0x292524,
      secondary3d: 0x451a03,
      trim3d: 0xf59e0b,
      accent3d: 0xfb923c,
      hair3d: 0x1c1917,
      cloak3d: 0x7c2d12,
    },
    {
      id: 'lucian_project',
      name: '프로젝트: 루시안',
      tag: 'project',
      bgInner: '#c2410c',
      bgMid: '#18181b',
      bgOuter: '#050507',
      primary: '#3f3f46',
      secondary: '#18181b',
      trim: '#e4e4e7',
      accent: '#f97316',
      hair: '#09090b',
      skin: '#784932',
      eye: '#f97316',
      blade: '#fb923c',
      cloak: '#27272a',
      primary3d: 0x3f3f46,
      secondary3d: 0x18181b,
      trim3d: 0xe4e4e7,
      accent3d: 0xf97316,
      hair3d: 0x09090b,
      cloak3d: 0x27272a,
    },
    {
      id: 'lucian_heartseeker',
      name: '사랑의 추적자 루시안',
      tag: 'bloodmoon',
      bgInner: '#9f1239',
      bgMid: '#2e0819',
      bgOuter: '#0c0208',
      primary: '#be123c',
      secondary: '#4c0519',
      trim: '#fde047',
      accent: '#fb7185',
      hair: '#1f1218',
      skin: '#814e36',
      eye: '#fda4af',
      blade: '#fecdd3',
      cloak: '#881337',
      primary3d: 0xbe123c,
      secondary3d: 0x4c0519,
      trim3d: 0xfde047,
      accent3d: 0xfb7185,
      hair3d: 0x1f1218,
      cloak3d: 0x881337,
    },
    {
      id: 'lucian_vice',
      name: '데마시아 바이스 루시안',
      tag: 'spirit',
      bgInner: '#6d28d9',
      bgMid: '#1e1038',
      bgOuter: '#070412',
      primary: '#f8fafc',
      secondary: '#311042',
      trim: '#f472b6',
      accent: '#22d3ee',
      hair: '#1e1b2e',
      skin: '#804d34',
      eye: '#22d3ee',
      blade: '#67e8f9',
      cloak: '#4c1d95',
      primary3d: 0xf1f5f9,
      secondary3d: 0x311042,
      trim3d: 0xf472b6,
      accent3d: 0x22d3ee,
      hair3d: 0x1e1b2e,
      cloak3d: 0x4c1d95,
    },
    {
      id: 'lucian_pulsefire',
      name: '펄스 건 루시안',
      tag: 'darkstar',
      bgInner: '#1d4ed8',
      bgMid: '#0b1938',
      bgOuter: '#030816',
      primary: '#93c5fd',
      secondary: '#0f172a',
      trim: '#e2e8f0',
      accent: '#06b6d4',
      hair: '#e2e8f0',
      skin: '#7c4b34',
      eye: '#22d3ee',
      blade: '#a5f3fc',
      cloak: '#1e3a8a',
      primary3d: 0x93c5fd,
      secondary3d: 0x0f172a,
      trim3d: 0xe2e8f0,
      accent3d: 0x06b6d4,
      hair3d: 0xe2e8f0,
      cloak3d: 0x1e3a8a,
    },
  ],
  masteryi: [
    {
      id: 'masteryi_base',
      name: '우주 검사 마스터 이',
      tag: 'base',
      bgInner: '#065f46',
      bgMid: '#0b1c18',
      bgOuter: '#030807',
      primary: '#10b981',
      secondary: '#111827',
      trim: '#eab308',
      accent: '#34d399',
      hair: '#0f172a',
      skin: '#d9a487',
      eye: '#4ade80',
      blade: '#a7f3d0',
      cloak: '#047857',
      primary3d: 0x0f766e,
      secondary3d: 0x111827,
      trim3d: 0xeab308,
      accent3d: 0x34d399,
      hair3d: 0x0f172a,
      cloak3d: 0x065f46,
    },
    {
      id: 'masteryi_project',
      name: '프로젝트: 이',
      tag: 'project',
      bgInner: '#9a3412',
      bgMid: '#18181b',
      bgOuter: '#050507',
      primary: '#3f3f46',
      secondary: '#18181b',
      trim: '#e4e4e7',
      accent: '#f97316',
      hair: '#09090b',
      skin: '#9ca3af',
      eye: '#fb923c',
      blade: '#fdba74',
      cloak: '#27272a',
      primary3d: 0x3f3f46,
      secondary3d: 0x18181b,
      trim3d: 0xe4e4e7,
      accent3d: 0xf97316,
      hair3d: 0x09090b,
      cloak3d: 0x27272a,
    },
    {
      id: 'masteryi_cosmic',
      name: '우주 검객 마스터 이',
      tag: 'darkstar',
      bgInner: '#1e3a8a',
      bgMid: '#0c1530',
      bgOuter: '#030612',
      primary: '#1d4ed8',
      secondary: '#0f172a',
      trim: '#fde047',
      accent: '#38bdf8',
      hair: '#e0f2fe',
      skin: '#bfdbfe',
      eye: '#7dd3fc',
      blade: '#bae6fd',
      cloak: '#1e3a8a',
      primary3d: 0x1d4ed8,
      secondary3d: 0x0f172a,
      trim3d: 0xfde047,
      accent3d: 0x38bdf8,
      hair3d: 0xe0f2fe,
      cloak3d: 0x1e3a8a,
    },
    {
      id: 'masteryi_eternal',
      name: '불멸의 영웅 마스터 이',
      tag: 'spirit',
      bgInner: '#0f766e',
      bgMid: '#13182b',
      bgOuter: '#050812',
      primary: '#e2e8f0',
      secondary: '#1e293b',
      trim: '#5eead4',
      accent: '#2dd4bf',
      hair: '#f8fafc',
      skin: '#efd1bd',
      eye: '#5eead4',
      blade: '#c084fc',
      cloak: '#0d9488',
      primary3d: 0xe2e8f0,
      secondary3d: 0x1e293b,
      trim3d: 0x5eead4,
      accent3d: 0x2dd4bf,
      hair3d: 0xf8fafc,
      cloak3d: 0x0d9488,
    },
    {
      id: 'masteryi_bloodmoon',
      name: '피의 달 마스터 이',
      tag: 'bloodmoon',
      bgInner: '#881337',
      bgMid: '#240710',
      bgOuter: '#090205',
      primary: '#9f1239',
      secondary: '#18181b',
      trim: '#fecdd3',
      accent: '#f43f5e',
      hair: '#f1f5f9',
      skin: '#d9a487',
      eye: '#fb7185',
      blade: '#fda4af',
      cloak: '#4c0519',
      primary3d: 0x9f1239,
      secondary3d: 0x18181b,
      trim3d: 0xfecdd3,
      accent3d: 0xf43f5e,
      hair3d: 0xf1f5f9,
      cloak3d: 0x4c0519,
    },
    {
      id: 'masteryi_inkshadow',
      name: '먹그림자 마스터 이',
      tag: 'ink',
      bgInner: '#4c1d95',
      bgMid: '#150d26',
      bgOuter: '#05030b',
      primary: '#2e1065',
      secondary: '#0f0a1a',
      trim: '#facc15',
      accent: '#a855f7',
      hair: '#e9d5ff',
      skin: '#deb59c',
      eye: '#2dd4bf',
      blade: '#2dd4bf',
      cloak: '#3b0764',
      primary3d: 0x2e1065,
      secondary3d: 0x0f0a1a,
      trim3d: 0xfacc15,
      accent3d: 0xa855f7,
      hair3d: 0xe9d5ff,
      cloak3d: 0x3b0764,
    },
  ],
  leesin: [
    {
      id: 'leesin_base',
      name: '기본 리 신',
      tag: 'base',
      bgInner: '#5e2318',
      bgMid: '#26100d',
      bgOuter: '#090405',
      primary: '#991b1b',
      secondary: '#1f2937',
      trim: '#eab308',
      accent: '#f59e0b',
      hair: '#7f1d1d',
      skin: '#dba07e',
      eye: '#fde047',
      blade: '#fbbf24',
      cloak: '#b91c1c',
      primary3d: 0x991b1b,
      secondary3d: 0x1f2937,
      trim3d: 0xeab308,
      accent3d: 0xf59e0b,
      hair3d: 0x7f1d1d,
      cloak3d: 0xb91c1c,
    },
    {
      id: 'leesin_muaythai',
      name: '무에타이 리 신',
      tag: 'warring',
      bgInner: '#6b2814',
      bgMid: '#2a120a',
      bgOuter: '#0a0403',
      primary: '#0f766e',
      secondary: '#111827',
      trim: '#f59e0b',
      accent: '#fb923c',
      hair: '#1e293b',
      skin: '#d4946c',
      eye: '#fb923c',
      blade: '#fdba74',
      cloak: '#dc2626',
      primary3d: 0x0f766e,
      secondary3d: 0x111827,
      trim3d: 0xf59e0b,
      accent3d: 0xfb923c,
      hair3d: 0x1e293b,
      cloak3d: 0xdc2626,
    },
    {
      id: 'leesin_godfist',
      name: '신의 권 리 신',
      tag: 'godking',
      bgInner: '#784812',
      bgMid: '#2b1905',
      bgOuter: '#0a0602',
      primary: '#ca8a04',
      secondary: '#451a03',
      trim: '#fef08a',
      accent: '#fde047',
      hair: '#fef9c3',
      skin: '#e7b888',
      eye: '#fef08a',
      blade: '#fef08a',
      cloak: '#a16207',
      primary3d: 0xca8a04,
      secondary3d: 0x451a03,
      trim3d: 0xfef08a,
      accent3d: 0xfde047,
      hair3d: 0xfef9c3,
      cloak3d: 0xa16207,
    },
    {
      id: 'leesin_stormdragon',
      name: '폭풍용 리 신',
      tag: 'empyrean',
      bgInner: '#1e3a8a',
      bgMid: '#0f172a',
      bgOuter: '#030612',
      primary: '#1d4ed8',
      secondary: '#0f172a',
      trim: '#38bdf8',
      accent: '#60a5fa',
      hair: '#e0f2fe',
      skin: '#cbd5e1',
      eye: '#38bdf8',
      blade: '#93c5fd',
      cloak: '#4338ca',
      primary3d: 0x1d4ed8,
      secondary3d: 0x0f172a,
      trim3d: 0x38bdf8,
      accent3d: 0x60a5fa,
      hair3d: 0xe0f2fe,
      cloak3d: 0x4338ca,
    },
    {
      id: 'leesin_nightbringer',
      name: '어둠의 인도자 리 신',
      tag: 'nightbringer',
      bgInner: '#7f1d1d',
      bgMid: '#2a080d',
      bgOuter: '#080204',
      primary: '#7f1d1d',
      secondary: '#18181b',
      trim: '#fb923c',
      accent: '#f43f5e',
      hair: '#f97316',
      skin: '#94a3b8',
      eye: '#f97316',
      blade: '#fb7185',
      cloak: '#991b1b',
      primary3d: 0x7f1d1d,
      secondary3d: 0x18181b,
      trim3d: 0xfb923c,
      accent3d: 0xf43f5e,
      hair3d: 0xf97316,
      cloak3d: 0x991b1b,
    },
    {
      id: 'leesin_pool',
      name: '수영장 파티 리 신',
      tag: 'pool',
      bgInner: '#0369a1',
      bgMid: '#0c3556',
      bgOuter: '#041322',
      primary: '#0284c7',
      secondary: '#0f172a',
      trim: '#fde047',
      accent: '#22d3ee',
      hair: '#78350f',
      skin: '#dba07e',
      eye: '#38bdf8',
      blade: '#67e8f9',
      cloak: '#f97316',
      primary3d: 0x0284c7,
      secondary3d: 0x0f172a,
      trim3d: 0xfde047,
      accent3d: 0x22d3ee,
      hair3d: 0x78350f,
      cloak3d: 0xf97316,
    },
  ],
  viego: [
    {
      id: 'viego_base',
      name: '몰락한 왕 비에고',
      tag: 'base',
      bgInner: '#134e4a',
      bgMid: '#0a1f24',
      bgOuter: '#03080b',
      primary: '#1e293b',
      secondary: '#090d16',
      trim: '#5eead4',
      accent: '#2dd4bf',
      hair: '#e2e8f0',
      skin: '#cbd5e1',
      eye: '#34f5c5',
      blade: '#5eead4',
      cloak: '#0f292e',
      primary3d: 0x1e293b,
      secondary3d: 0x090d16,
      trim3d: 0x5eead4,
      accent3d: 0x2dd4bf,
      hair3d: 0xe2e8f0,
      cloak3d: 0x0f292e,
    },
    {
      id: 'viego_lunar',
      name: '새해 야수 비에고',
      tag: 'lunar',
      bgInner: '#881337',
      bgMid: '#310b19',
      bgOuter: '#0c0308',
      primary: '#9f1239',
      secondary: '#18181b',
      trim: '#fde047',
      accent: '#fb7185',
      hair: '#f8fafc',
      skin: '#e2d4cf',
      eye: '#fde047',
      blade: '#fda4af',
      cloak: '#be123c',
      primary3d: 0x9f1239,
      secondary3d: 0x18181b,
      trim3d: 0xfde047,
      accent3d: 0xfb7185,
      hair3d: 0xf8fafc,
      cloak3d: 0xbe123c,
    },
    {
      id: 'viego_edg',
      name: 'EDG 비에고',
      tag: 'skt',
      bgInner: '#1e293b',
      bgMid: '#0f172a',
      bgOuter: '#030712',
      primary: '#0f172a',
      secondary: '#09090b',
      trim: '#e2e8f0',
      accent: '#38bdf8',
      hair: '#f1f5f9',
      skin: '#d6dce6',
      eye: '#38bdf8',
      blade: '#7dd3fc',
      cloak: '#1e293b',
      primary3d: 0x0f172a,
      secondary3d: 0x09090b,
      trim3d: 0xe2e8f0,
      accent3d: 0x38bdf8,
      hair3d: 0xf1f5f9,
      cloak3d: 0x1e293b,
    },
    {
      id: 'viego_king',
      name: '왕 비에고',
      tag: 'dawnbringer',
      bgInner: '#0c4a6e',
      bgMid: '#082032',
      bgOuter: '#030b14',
      primary: '#1d4ed8',
      secondary: '#0f172a',
      trim: '#fef08a',
      accent: '#60a5fa',
      hair: '#fffbeb',
      skin: '#eccbb4',
      eye: '#38bdf8',
      blade: '#bae6fd',
      cloak: '#1e3a8a',
      primary3d: 0x1d4ed8,
      secondary3d: 0x0f172a,
      trim3d: 0xfef08a,
      accent3d: 0x60a5fa,
      hair3d: 0xfffbeb,
      cloak3d: 0x1e3a8a,
    },
    {
      id: 'viego_soulfighter',
      name: '소울 파이터 비에고',
      tag: 'empyrean',
      bgInner: '#701a75',
      bgMid: '#24072b',
      bgOuter: '#09020d',
      primary: '#6b21a8',
      secondary: '#18181b',
      trim: '#f472b6',
      accent: '#e879f9',
      hair: '#fef08a',
      skin: '#cbd5e1',
      eye: '#f472b6',
      blade: '#f0abfc',
      cloak: '#86198f',
      primary3d: 0x6b21a8,
      secondary3d: 0x18181b,
      trim3d: 0xf472b6,
      accent3d: 0xe879f9,
      hair3d: 0xfef08a,
      cloak3d: 0x86198f,
    },
    {
      id: 'viego_pentakill',
      name: '펜타킬 III 비에고',
      tag: 'nightbringer',
      bgInner: '#7f1d1d',
      bgMid: '#270709',
      bgOuter: '#090203',
      primary: '#18181b',
      secondary: '#09090b',
      trim: '#fca5a5',
      accent: '#ef4444',
      hair: '#f1f5f9',
      skin: '#cbd5e1',
      eye: '#ef4444',
      blade: '#f87171',
      cloak: '#7f1d1d',
      primary3d: 0x18181b,
      secondary3d: 0x09090b,
      trim3d: 0xfca5a5,
      accent3d: 0xef4444,
      hair3d: 0xf1f5f9,
      cloak3d: 0x7f1d1d,
    },
  ],
  blitzcrank: [
    {
      id: 'blitzcrank_base',
      name: '기본 블리츠크랭크',
      tag: 'base',
      bgInner: '#4c1d95',
      bgMid: '#1e1b4b',
      bgOuter: '#070914',
      primary: '#d97706',
      secondary: '#1e293b',
      trim: '#facc15',
      accent: '#60a5fa',
      hair: '#94a3b8',
      skin: '#f59e0b',
      eye: '#93c5fd',
      blade: '#818cf8',
      cloak: '#334155',
      primary3d: 0xd97706,
      secondary3d: 0x1e293b,
      trim3d: 0xfacc15,
      accent3d: 0x60a5fa,
      hair3d: 0x94a3b8,
      cloak3d: 0x334155,
    },
    {
      id: 'blitzcrank_iblitz',
      name: 'i블리츠크랭크',
      tag: 'project',
      bgInner: '#0369a1',
      bgMid: '#0c1f35',
      bgOuter: '#040a14',
      primary: '#e2e8f0',
      secondary: '#0f172a',
      trim: '#38bdf8',
      accent: '#7dd3fc',
      hair: '#cbd5e1',
      skin: '#f8fafc',
      eye: '#38bdf8',
      blade: '#bae6fd',
      cloak: '#1e293b',
      primary3d: 0xe2e8f0,
      secondary3d: 0x0f172a,
      trim3d: 0x38bdf8,
      accent3d: 0x7dd3fc,
      hair3d: 0xcbd5e1,
      cloak3d: 0x1e293b,
    },
    {
      id: 'blitzcrank_battlecast',
      name: '전투기계 블리츠크랭크',
      tag: 'mecha',
      bgInner: '#7f1d1d',
      bgMid: '#26080a',
      bgOuter: '#0a0304',
      primary: '#991b1b',
      secondary: '#18181b',
      trim: '#fb923c',
      accent: '#f97316',
      hair: '#52525b',
      skin: '#b91c1c',
      eye: '#f97316',
      blade: '#fdba74',
      cloak: '#27272a',
      primary3d: 0x991b1b,
      secondary3d: 0x18181b,
      trim3d: 0xfb923c,
      accent3d: 0xf97316,
      hair3d: 0x52525b,
      cloak3d: 0x27272a,
    },
    {
      id: 'blitzcrank_lancer',
      name: '어둠의 창기병 블리츠크랭크',
      tag: 'darkstar',
      bgInner: '#3b0764',
      bgMid: '#18052c',
      bgOuter: '#06020d',
      primary: '#312e81',
      secondary: '#09090b',
      trim: '#fbbf24',
      accent: '#c084fc',
      hair: '#4c1d95',
      skin: '#4338ca',
      eye: '#e879f9',
      blade: '#d8b4fe',
      cloak: '#1e1b4b',
      primary3d: 0x312e81,
      secondary3d: 0x09090b,
      trim3d: 0xfbbf24,
      accent3d: 0xc084fc,
      hair3d: 0x4c1d95,
      cloak3d: 0x1e1b4b,
    },
    {
      id: 'blitzcrank_space',
      name: '우주의 문지기 블리츠크랭크',
      tag: 'sentinel',
      bgInner: '#134e4a',
      bgMid: '#072227',
      bgOuter: '#030b10',
      primary: '#1d4ed8',
      secondary: '#0f172a',
      trim: '#2dd4bf',
      accent: '#5eead4',
      hair: '#1e3a8a',
      skin: '#2563eb',
      eye: '#5eead4',
      blade: '#99f6e4',
      cloak: '#0f2942',
      primary3d: 0x1d4ed8,
      secondary3d: 0x0f172a,
      trim3d: 0x2dd4bf,
      accent3d: 0x5eead4,
      hair3d: 0x1e3a8a,
      cloak3d: 0x0f2942,
    },
    {
      id: 'blitzcrank_zenith',
      name: '제니스 게임 블리츠크랭크',
      tag: 'kda',
      bgInner: '#701a75',
      bgMid: '#24072b',
      bgOuter: '#09020d',
      primary: '#a21caf',
      secondary: '#111827',
      trim: '#4ade80',
      accent: '#f472b6',
      hair: '#d946ef',
      skin: '#c026d3',
      eye: '#4ade80',
      blade: '#f0abfc',
      cloak: '#3b0764',
      primary3d: 0xa21caf,
      secondary3d: 0x111827,
      trim3d: 0x4ade80,
      accent3d: 0xf472b6,
      hair3d: 0xd946ef,
      cloak3d: 0x3b0764,
    },
  ],
  xinzhao: [
    {
      id: 'xinzhao_base',
      name: '기본 신 짜오',
      tag: 'base',
      bgInner: '#1e3a8a',
      bgMid: '#172554',
      bgOuter: '#060c1a',
      primary: '#cbd5e1',
      secondary: '#1e293b',
      trim: '#eab308',
      accent: '#3b82f6',
      hair: '#0f172a',
      skin: '#d99e7c',
      eye: '#60a5fa',
      blade: '#f8fafc',
      cloak: '#1d4ed8',
      primary3d: 0xcbd5e1,
      secondary3d: 0x1e293b,
      trim3d: 0xeab308,
      accent3d: 0x3b82f6,
      hair3d: 0x0f172a,
      cloak3d: 0x1d4ed8,
    },
    {
      id: 'xinzhao_warring',
      name: '대장군 신 짜오',
      tag: 'lunar',
      bgInner: '#991b1b',
      bgMid: '#450a0a',
      bgOuter: '#140304',
      primary: '#facc15',
      secondary: '#7f1d1d',
      trim: '#fde047',
      accent: '#f97316',
      hair: '#1c1917',
      skin: '#dca17d',
      eye: '#fde047',
      blade: '#fef08a',
      cloak: '#b91c1c',
      primary3d: 0xfacc15,
      secondary3d: 0x7f1d1d,
      trim3d: 0xfde047,
      accent3d: 0xf97316,
      hair3d: 0x1c1917,
      cloak3d: 0xb91c1c,
    },
    {
      id: 'xinzhao_dragonslayer',
      name: '용 사냥꾼 신 짜오',
      tag: 'bloodmoon',
      bgInner: '#7c2d12',
      bgMid: '#2a0c08',
      bgOuter: '#0c0303',
      primary: '#292524',
      secondary: '#09090b',
      trim: '#f97316',
      accent: '#ef4444',
      hair: '#18181b',
      skin: '#cf9272',
      eye: '#fb923c',
      blade: '#fca5a5',
      cloak: '#991b1b',
      primary3d: 0x292524,
      secondary3d: 0x09090b,
      trim3d: 0xf97316,
      accent3d: 0xef4444,
      hair3d: 0x18181b,
      cloak3d: 0x991b1b,
    },
    {
      id: 'xinzhao_cosmic',
      name: '우주의 수호자 신 짜오',
      tag: 'sentinel',
      bgInner: '#312e81',
      bgMid: '#0f172a',
      bgOuter: '#020617',
      primary: '#e0e7ff',
      secondary: '#1e1b4b',
      trim: '#fbbf24',
      accent: '#38bdf8',
      hair: '#e2e8f0',
      skin: '#38bdf8',
      eye: '#7dd3fc',
      blade: '#bae6fd',
      cloak: '#1d4ed8',
      primary3d: 0xe0e7ff,
      secondary3d: 0x1e1b4b,
      trim3d: 0xfbbf24,
      accent3d: 0x38bdf8,
      hair3d: 0xe2e8f0,
      cloak3d: 0x1d4ed8,
    },
    {
      id: 'xinzhao_commando',
      name: '특공대 신 짜오',
      tag: 'mecha',
      bgInner: '#365314',
      bgMid: '#1a2e05',
      bgOuter: '#080e03',
      primary: '#4d7c0f',
      secondary: '#1c1917',
      trim: '#f59e0b',
      accent: '#84cc16',
      hair: '#0f172a',
      skin: '#d29370',
      eye: '#a3e635',
      blade: '#d4d4d8',
      cloak: '#3f6212',
      primary3d: 0x4d7c0f,
      secondary3d: 0x1c1917,
      trim3d: 0xf59e0b,
      accent3d: 0x84cc16,
      hair3d: 0x0f172a,
      cloak3d: 0x3f6212,
    },
    {
      id: 'xinzhao_marauder',
      name: '불멸의 영웅 신 짜오',
      tag: 'spirit',
      bgInner: '#0f766e',
      bgMid: '#06373b',
      bgOuter: '#031317',
      primary: '#99f6e4',
      secondary: '#134e4a',
      trim: '#facc15',
      accent: '#2dd4bf',
      hair: '#f8fafc',
      skin: '#e4b397',
      eye: '#5eead4',
      blade: '#ccfbf1',
      cloak: '#0d9488',
      primary3d: 0x99f6e4,
      secondary3d: 0x134e4a,
      trim3d: 0xfacc15,
      accent3d: 0x2dd4bf,
      hair3d: 0xf8fafc,
      cloak3d: 0x0d9488,
    },
  ],
  aatrox: [
    {
      id: 'aatrox_base',
      name: '기본 아트록스',
      tag: 'base',
      bgInner: '#4c1414',
      bgMid: '#1f0b0d',
      bgOuter: '#080507',
      primary: '#7f1d1d',
      secondary: '#18181b',
      trim: '#f97316',
      accent: '#ef4444',
      hair: '#0f172a',
      skin: '#94a3b8',
      eye: '#ff3b30',
      blade: '#dc2626',
      cloak: '#991b1b',
      primary3d: 0x27272a,
      secondary3d: 0x5c1118,
      trim3d: 0xf97316,
      accent3d: 0xef4444,
      hair3d: 0x0f172a,
      cloak3d: 0x991b1b,
    },
    {
      id: 'aatrox_justicar',
      name: '정의의 아트록스',
      tag: 'dawnbringer',
      bgInner: '#a16207',
      bgMid: '#2e1d06',
      bgOuter: '#0c0804',
      primary: '#fde047',
      secondary: '#f8fafc',
      trim: '#fef08a',
      accent: '#38bdf8',
      hair: '#e2e8f0',
      skin: '#e2e8f0',
      eye: '#7dd3fc',
      blade: '#bae6fd',
      cloak: '#eab308',
      primary3d: 0xf8fafc,
      secondary3d: 0x713f12,
      trim3d: 0xfacc15,
      accent3d: 0x38bdf8,
      hair3d: 0xf8fafc,
      cloak3d: 0xfacc15,
    },
    {
      id: 'aatrox_mecha',
      name: '메카 아트록스',
      tag: 'mecha',
      bgInner: '#c2410c',
      bgMid: '#29150a',
      bgOuter: '#09090b',
      primary: '#ea580c',
      secondary: '#27272a',
      trim: '#facc15',
      accent: '#38bdf8',
      hair: '#18181b',
      skin: '#cbd5e1',
      eye: '#38bdf8',
      blade: '#fb923c',
      cloak: '#f97316',
      primary3d: 0xea580c,
      secondary3d: 0x27272a,
      trim3d: 0xfacc15,
      accent3d: 0x38bdf8,
      hair3d: 0x18181b,
      cloak3d: 0xf97316,
    },
    {
      id: 'aatrox_bloodmoon',
      name: '불의 축제 아트록스',
      tag: 'bloodmoon',
      bgInner: '#881337',
      bgMid: '#260612',
      bgOuter: '#090207',
      primary: '#e11d48',
      secondary: '#1e1b4b',
      trim: '#fbbf24',
      accent: '#fb7185',
      hair: '#f8fafc',
      skin: '#f1f5f9',
      eye: '#f43f5e',
      blade: '#f43f5e',
      cloak: '#be123c',
      primary3d: 0xe11d48,
      secondary3d: 0x1e1b4b,
      trim3d: 0xfbbf24,
      accent3d: 0xfb7185,
      hair3d: 0xf8fafc,
      cloak3d: 0xbe123c,
    },
    {
      id: 'aatrox_odyssey',
      name: '오디세이 아트록스',
      tag: 'darkstar',
      bgInner: '#6b21a8',
      bgMid: '#1f0b33',
      bgOuter: '#080312',
      primary: '#a855f7',
      secondary: '#0f172a',
      trim: '#f59e0b',
      accent: '#f472b6',
      hair: '#1e1b4b',
      skin: '#c084fc',
      eye: '#fde047',
      blade: '#f472b6',
      cloak: '#7e22ce',
      primary3d: 0x7e22ce,
      secondary3d: 0x0f172a,
      trim3d: 0xf59e0b,
      accent3d: 0xf472b6,
      hair3d: 0x1e1b4b,
      cloak3d: 0x9333ea,
    },
    {
      id: 'aatrox_primordian',
      name: '태초의 아트록스',
      tag: 'infernal',
      bgInner: '#0f766e',
      bgMid: '#072427',
      bgOuter: '#020b0f',
      primary: '#14b8a6',
      secondary: '#1c1917',
      trim: '#f97316',
      accent: '#2dd4bf',
      hair: '#0f172a',
      skin: '#5eead4',
      eye: '#fb923c',
      blade: '#2dd4bf',
      cloak: '#0d9488',
      primary3d: 0x0f766e,
      secondary3d: 0x1c1917,
      trim3d: 0xf97316,
      accent3d: 0x2dd4bf,
      hair3d: 0x0f172a,
      cloak3d: 0x14b8a6,
    },
  ],
  kayn: [
    {
      id: 'kayn_base',
      name: '기본 케인',
      tag: 'base',
      bgInner: '#1e293b',
      bgMid: '#0f172a',
      bgOuter: '#05080f',
      primary: '#475569',
      secondary: '#18181b',
      trim: '#38bdf8',
      accent: '#ef4444',
      hair: '#0f172a',
      skin: '#d9a48c',
      eye: '#ef4444',
      blade: '#dc2626',
      cloak: '#1e3a8a',
      primary3d: 0x334155,
      secondary3d: 0x18181b,
      trim3d: 0x38bdf8,
      accent3d: 0xef4444,
      hair3d: 0x0f172a,
      cloak3d: 0x1e3a8a,
    },
    {
      id: 'kayn_soulhunter',
      name: '영혼사냥꾼 케인',
      tag: 'sentinel',
      bgInner: '#0f766e',
      bgMid: '#072226',
      bgOuter: '#020b0d',
      primary: '#0f766e',
      secondary: '#134e4a',
      trim: '#5eead4',
      accent: '#2dd4bf',
      hair: '#e2e8f0',
      skin: '#cbd5e1',
      eye: '#2dd4bf',
      blade: '#14b8a6',
      cloak: '#042f2e',
      primary3d: 0x0f766e,
      secondary3d: 0x134e4a,
      trim3d: 0x5eead4,
      accent3d: 0x2dd4bf,
      hair3d: 0xcbd5e1,
      cloak3d: 0x064e3b,
    },
    {
      id: 'kayn_odyssey',
      name: '오디세이 케인',
      tag: 'darkstar',
      bgInner: '#581c87',
      bgMid: '#1e0b38',
      bgOuter: '#090314',
      primary: '#7e22ce',
      secondary: '#1e1b4b',
      trim: '#f97316',
      accent: '#a855f7',
      hair: '#f1f5f9',
      skin: '#e0b09b',
      eye: '#fb923c',
      blade: '#f97316',
      cloak: '#4c1d95',
      primary3d: 0x6b21a8,
      secondary3d: 0x1e1b4b,
      trim3d: 0xf97316,
      accent3d: 0xa855f7,
      hair3d: 0xe2e8f0,
      cloak3d: 0x4c1d95,
    },
    {
      id: 'kayn_nightbringer',
      name: '어둠의 인도자 케인',
      tag: 'nightbringer',
      bgInner: '#7f1d1d',
      bgMid: '#240814',
      bgOuter: '#090206',
      primary: '#991b1b',
      secondary: '#1c1917',
      trim: '#38bdf8',
      accent: '#f43f5e',
      hair: '#e0f2fe',
      skin: '#b8a9b2',
      eye: '#7dd3fc',
      blade: '#f43f5e',
      cloak: '#450a0a',
      primary3d: 0x991b1b,
      secondary3d: 0x1c1917,
      trim3d: 0x38bdf8,
      accent3d: 0xf43f5e,
      hair3d: 0xdbeafe,
      cloak3d: 0x450a0a,
    },
    {
      id: 'kayn_snowmoon',
      name: '설월 케인',
      tag: 'bloodmoon',
      bgInner: '#1e3a8a',
      bgMid: '#17153b',
      bgOuter: '#060714',
      primary: '#e2e8f0',
      secondary: '#1e1b4b',
      trim: '#fb7185',
      accent: '#7dd3fc',
      hair: '#f8fafc',
      skin: '#e5cfc5',
      eye: '#fb7185',
      blade: '#f43f5e',
      cloak: '#1d4ed8',
      primary3d: 0xcbd5e1,
      secondary3d: 0x1e1b4b,
      trim3d: 0xfb7185,
      accent3d: 0x7dd3fc,
      hair3d: 0xf1f5f9,
      cloak3d: 0x1d4ed8,
    },
    {
      id: 'kayn_heartsteel',
      name: '하트스틸 케인',
      tag: 'kda',
      bgInner: '#4338ca',
      bgMid: '#181036',
      bgOuter: '#060512',
      primary: '#312e81',
      secondary: '#0f172a',
      trim: '#2dd4bf',
      accent: '#c084fc',
      hair: '#22d3ee',
      skin: '#deb19e',
      eye: '#c084fc',
      blade: '#2dd4bf',
      cloak: '#6d28d9',
      primary3d: 0x3730a3,
      secondary3d: 0x0f172a,
      trim3d: 0x2dd4bf,
      accent3d: 0xc084fc,
      hair3d: 0x22d3ee,
      cloak3d: 0x6d28d9,
    },
  ],
};

export function getChampSkin(id: ChampId, skinIdx = 0): SkinDef {
  const list = CHAMP_SKINS[id];
  if (!list || !list.length) return CHAMP_SKINS.yasuo[0];
  return list[((skinIdx % list.length) + list.length) % list.length];
}

export interface ChampSkillInfo {
  key: string;
  name: string;
  desc: string;
}

export interface ChampDef {
  id: ChampId;
  n: string;
  title: string;
  role: string;
  col: number;
  accentHex: string;
  hp: number;
  mp: number;
  resourceName: string;
  usesFlow?: boolean;
  usesEnergy?: boolean;
  usesShield?: boolean;
  usesNoMana?: boolean;
  usesGrit?: boolean;
  ad: number;
  ar: number;
  as: number;
  ms: number;
  rg: number;
  g: [number, number, number, number, number];
  k: [number, number, number, number];
  cd: [number, number, number, number];
  cost: [number, number, number, number];
  ranged: number;
  desc: string;
  passive: { name: string; desc: string };
  skills: [ChampSkillInfo, ChampSkillInfo, ChampSkillInfo, ChampSkillInfo];
}

export const CHAMPS: ChampDef[] = [
  {
    id: 'yasuo',
    n: '야스오',
    title: '용서받지 못한 자',
    role: '근접 바람 검사',
    col: 0x38bdf8,
    accentHex: '#38bdf8',
    hp: 590,
    mp: 100,
    resourceName: '기류',
    usesFlow: true,
    ad: 64,
    ar: 32,
    as: 0.95,
    ms: 6.45,
    rg: 2.5,
    g: [105, 0, 3.6, 3.8, 0.035],
    k: [1, 1, 1, 1],
    cd: [3.6, 18, 0.5, 32],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '바람을 다루는 치명타 검객 · 질풍 연계와 에어본 궁극기',
    passive: {
      name: '낭인의 길',
      desc: '치명타 확률 2배. 이동 시 기류가 차오르며 100%에서 피해를 입으면 바람 보호막을 발동합니다.',
    },
    skills: [
      { key: 'Q', name: '강철 폭풍', desc: '전방을 찌릅니다. 2회 적중 시 회오리바람을 날려 적을 에어본(띄우기) 시킵니다. E 중 시전 시 360° 회전 베기!' },
      { key: 'W', name: '바람 장막', desc: '전방에 3.75초간 지속되는 바람 장벽을 세워 적의 모든 투사체를 차단합니다.' },
      { key: 'E', name: '질풍검', desc: '대상 적을 관통해 빠르게 돌진하며 마법 피해를 입힙니다. 연속 사용 시 피해량이 증가합니다.' },
      { key: 'R', name: '최후의 숨결', desc: '에어본 상태의 적 챔피언에게 순간이동해 공중에 띄운 채 3연속 베기와 일격을 가합니다.' },
    ],
  },
  {
    id: 'yone',
    n: '요네',
    title: '잊히지 못한 자',
    role: '쌍검 암살 검사',
    col: 0xf43f5e,
    accentHex: '#f43f5e',
    hp: 620,
    mp: 0,
    resourceName: '기력 없음',
    usesFlow: true,
    ad: 63,
    ar: 33,
    as: 0.92,
    ms: 6.4,
    rg: 2.55,
    g: [108, 0, 3.5, 4.0, 0.034],
    k: [1, 1, 1, 1],
    cd: [3.6, 12, 16, 42],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '강철검과 아자카나의 마검을 동시에 다루는 이도류 검사',
    passive: {
      name: '사냥꾼의 길',
      desc: '치명타 확률 2배. 매 두 번째 기본 공격마다 아자카나의 검으로 50% 마법 피해를 함께 입힙니다.',
    },
    skills: [
      { key: 'Q', name: '필멸의 검', desc: '전방을 찌릅니다. 2중첩 시 돌진하며 거대한 검풍을 날려 경로의 적을 에어본 시킵니다.' },
      { key: 'W', name: '영혼 가르기', desc: '아자카나의 검으로 부채꼴을 크게 베어 최대 체력 비례 마법 피해를 입히고 보호막을 얻습니다.' },
      { key: 'E', name: '영혼 해방', desc: '육체를 남기고 영혼 상태로 돌진해 가속을 얻습니다. 재시전 또는 5초 후 복귀하며 누적 피해의 30%를 고정 피해로 폭발시킵니다.' },
      { key: 'R', name: '운명봉인', desc: '잠시 정신 집중 후 전방을 길게 베며 돌진해 모든 적을 끝점으로 모으고 에어본 시킵니다.' },
    ],
  },
  {
    id: 'diana',
    n: '다이에나',
    title: '달의 분노',
    role: 'AP 암살 전사',
    col: 0xa78bfa,
    accentHex: '#c4b5fd',
    hp: 615,
    mp: 375,
    resourceName: '마나',
    usesFlow: false,
    ad: 58,
    ar: 34,
    as: 0.88,
    ms: 6.5,
    rg: 2.35,
    g: [106, 45, 3.2, 4.0, 0.032],
    k: [1, 1, 1, 1],
    cd: [6.0, 12.0, 14.0, 44.0],
    cost: [45, 55, 45, 100],
    ranged: 0,
    desc: '초승달 검으로 달빛을 가르는 루나리의 전사 · 달빛 표식 초기화와 광역 궁극기',
    passive: {
      name: '서늘한 달빛 검',
      desc: '스킬 사용 후 3초간 공격 속도가 상승하며, 매 3번째 기본 공격마다 주변 적을 베어 추가 마법 피해를 입힙니다.',
    },
    skills: [
      { key: 'Q', name: '초승달 검기', desc: '휘어지는 초승달 달빛을 날려 마법 피해를 입히고 적에게 3.5초간 달빛 표식을 남깁니다.' },
      { key: 'W', name: '은빛 가호', desc: '보호막을 얻고 주위를 도는 달빛 구체 3개를 소환합니다. 구체 3개가 모두 터지면 보호막이 갱신됩니다.' },
      { key: 'E', name: '월광 쇄도', desc: '대상 적에게 돌진해 마법 피해를 입힙니다. 달빛 표식 대상에게 적중 시 재사용 대기시간이 즉시 초기화됩니다!' },
      { key: 'R', name: '달빛 낙하', desc: '주변 적을 모두 중심으로 끌어당긴 뒤 거대한 달빛 폭격을 내려 광역 마법 피해를 입힙니다.' },
    ],
  },
  {
    id: 'pyke',
    n: '파이크',
    title: '핏빛 항구의 학살자',
    role: '암살자 서포터',
    col: 0x2dd4bf,
    accentHex: '#2dd4bf',
    hp: 650,
    mp: 415,
    resourceName: '마나',
    usesFlow: false,
    ad: 64,
    ar: 42,
    as: 0.88,
    ms: 6.65,
    rg: 2.35,
    g: [108, 50, 3.4, 4.4, 0.032],
    k: [1, 1, 1, 1],
    cd: [7.5, 11.0, 12.0, 46.0],
    cost: [55, 50, 40, 100],
    ranged: 0,
    desc: '뼈 작살과 유령 잠수로 적을 노리고 X자 심해 처형으로 연속 킬을 쓸어담는 암살자',
    passive: {
      name: '가라앉은 자들의 축복',
      desc: '추가 체력이 공격력으로 전환됩니다. 전투 이탈 또는 유령 잠수(W) 시 최근 입은 피해를 회색 체력으로 빠르게 회복합니다.',
    },
    skills: [
      { key: 'Q', name: '뼈 작살', desc: '전방으로 작살을 던져 적중한 첫 적에게 피해를 입히고 자신의 쪽으로 강하게 끌어당깁니다.' },
      { key: 'W', name: '유령 잠수', desc: '4.5초간 심해 안개로 잠수해 은신하고 이동 속도가 크게 증가하며 체력을 재생합니다.' },
      { key: 'E', name: '망자의 물살', desc: '전방으로 돌진해 뒤에 유령을 남깁니다. 잠시 후 유령이 복귀하며 경로의 적에게 피해와 1.15초 기절을 입힙니다.' },
      { key: 'R', name: '깊은 바다의 처형', desc: 'X자 심해 일격을 내려 체력이 기준치 이하인 적 챔피언을 즉시 처형합니다. 처형 시 12초간 궁극기가 초기화되며 추가 골드를 얻습니다!' },
    ],
  },
  {
    id: 'akali',
    n: '아칼리',
    title: '섬광의 암살자',
    role: '기력 암살자',
    col: 0x10b981,
    accentHex: '#10b981',
    hp: 620,
    mp: 200,
    resourceName: '기력',
    usesFlow: false,
    usesEnergy: true,
    ad: 64,
    ar: 31,
    as: 0.92,
    ms: 6.72,
    rg: 2.35,
    g: [112, 0, 3.2, 4.2, 0.032],
    k: [1, 1, 1, 1],
    cd: [1.6, 16.0, 11.0, 44.0],
    cost: [110, 0, 30, 0],
    ranged: 0,
    desc: '황혼의 장막 은신과 표창곡예, 무결처형으로 적의 빈틈을 베어내는 고속 기동 암살자',
    passive: {
      name: '암살자의 표식',
      desc: '스킬이 적 챔피언에게 적중하면 대상 주위에 원형 고리가 생성됩니다. 고리 밖으로 이동하면 카마가 강화되어 사거리와 이속이 오르고 다음 기본 공격이 추가 마법 피해와 기력 20을 회복합니다.',
    },
    skills: [
      { key: 'Q', name: '오연투척검', desc: '기력 110을 소모해 전방 부채꼴로 5개의 단검을 던져 마법 피해를 입히고 끝부분의 적을 둔화시킵니다.' },
      { key: 'W', name: '황혼의 장막', desc: '기력을 80 즉시 회복하고 5초간 지속되는 연막을 펼쳐 장막 안에서 은신하며 이동 속도가 크게 증가합니다.' },
      { key: 'E', name: '표창곡예', desc: '뒤로 공중제비 돌며 표창을 던져 첫 적이나 장막에 표식을 남깁니다. 재시전 시 표식 대상에게 즉시 돌진해 강한 피해를 입힙니다.' },
      { key: 'R', name: '무결처형', desc: '1타: 적 챔피언을 향해 돌진하며 관통 피해를 입힙니다. 2타(재사용): 적을 향해 뚫고 지나가며 잃은 체력 비례 폭딜로 처형합니다!' },
    ],
  },
  {
    id: 'mordekaiser',
    n: '모데카이저',
    title: '강철의 망령',
    role: 'AP 저거너트',
    col: 0x14b8a6,
    accentHex: '#2dd4bf',
    hp: 675,
    mp: 100,
    resourceName: '불멸의 방패',
    usesFlow: false,
    usesShield: true,
    ad: 66,
    ar: 40,
    as: 0.72,
    ms: 6.25,
    rg: 2.55,
    g: [115, 0, 4.0, 4.5, 0.024],
    k: [1, 1, 1, 1],
    cd: [5.5, 12.0, 14.0, 52.0],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '거대한 철퇴 밤의 끝과 죽음의 손아귀로 적을 끌어당기고, 죽음의 세계로 가두어 영혼을 지배하는 압도적인 강철의 망령',
    passive: {
      name: '암흑 탄생',
      desc: '기본 공격이 추가 마법 피해를 입힙니다. 스킬·평타를 3회 적중시키면 4초간 주변에 맹렬한 암흑 소용돌이가 휘몰아쳐 지속 마법 피해와 이속을 얻습니다.',
    },
    skills: [
      { key: 'Q', name: '말살', desc: '밤의 끝을 내려쳐 전방에 마법 피해를 입힙니다. 단 하나의 적만 적중하면 고립 피해로 45% 더 강하게 내리찍습니다!' },
      { key: 'W', name: '불멸', desc: '피해를 입히고 받을 때마다 저장한 영혼 방패를 소모해 두꺼운 보호막을 얻습니다. 재시전 시 남은 보호막을 소모해 체력을 회복합니다.' },
      { key: 'E', name: '죽음의 손아귀', desc: '거대한 강철 손아귀를 소환해 범위 내 적을 모두 자신 쪽으로 강하게 끌어당기며 마법 피해를 입힙니다.' },
      { key: 'R', name: '죽음의 세계', desc: '대상 적 챔피언을 7초간 죽음의 세계 결투장으로 추방하고, 대상 핵심 능력치 10%를 흡수합니다. 처치 시 부활까지 능력치를 유지합니다!' },
    ],
  },
  {
    id: 'garen',
    n: '가렌',
    title: '데마시아의 힘',
    role: '근접 전사',
    col: 0x4a78ff,
    accentHex: '#4a78ff',
    hp: 640,
    mp: 300,
    resourceName: '마나',
    usesFlow: false,
    ad: 66,
    ar: 38,
    as: 0.8,
    ms: 6.3,
    rg: 2.3,
    g: [100, 40, 4.5, 4, 0.03],
    k: [1, 1.4, 1, 1.1],
    cd: [4, 11, 8, 36],
    cost: [40, 60, 50, 100],
    ranged: 0,
    desc: '단단한 방어력과 강력한 대검 일격을 갖춘 데마시아의 선봉장',
    passive: {
      name: '인내심',
      desc: '전투에서 벗어나거나 본진 근처에서 체력이 빠르게 재생됩니다.',
    },
    skills: [
      { key: 'Q', name: '결정타', desc: '이동 속도가 증가하고 다음 기본 공격이 침묵과 추가 피해를 입힙니다.' },
      { key: 'W', name: '용기', desc: '3초간 피해를 흡수하는 보호막을 얻습니다.' },
      { key: 'E', name: '심판', desc: '3초간 대검을 휘둘러 주변 적에게 연속 피해를 입힙니다.' },
      { key: 'R', name: '데마시아의 정의', desc: '지정한 위치에 거대한 빛의 대검을 소환해 광역 피해를 입힙니다.' },
    ],
  },
  {
    id: 'sylas',
    n: '사일러스',
    title: '해방된 자',
    role: 'AP 브루저 암살자',
    col: 0x8b5cf6,
    accentHex: '#a78bfa',
    hp: 625,
    mp: 400,
    resourceName: '마나',
    usesFlow: false,
    ad: 61,
    ar: 31,
    as: 0.82,
    ms: 6.45,
    rg: 2.4,
    g: [118, 55, 3.2, 4.2, 0.032],
    k: [1, 1, 1, 1],
    cd: [7.5, 9.0, 12.0, 50.0],
    cost: [55, 65, 65, 75],
    ranged: 0,
    desc: '페트리사이트 사슬로 적을 끌어당기고, 국왕시해자로 체력을 역전시키며 상대의 궁극기를 강탈하는 해방된 마법사',
    passive: {
      name: '페트리사이트 폭발',
      desc: '스킬을 시전할 때마다 최대 3회 충전됩니다. 다음 기본 공격 시 1충전을 소모해 사슬을 360° 휘둘러 주변 적에게 추가 마법 피해를 입힙니다.',
    },
    skills: [
      { key: 'Q', name: '사슬 후려치기', desc: '두 사슬을 X자로 내리쳐 경로의 적을 둔화시키고, 0.55초 뒤 교차 지점이 폭발해 강력한 광역 마법 피해를 입힙니다.' },
      { key: 'W', name: '국왕시해자', desc: '대상에게 돌진해 마법 피해를 입히고 자신의 잃은 체력에 비례해 체력을 대폭 회복합니다.' },
      { key: 'E', name: '도주 / 억압', desc: '1타(도주): 전방 돌진 후 2초 보호막 획득. 2타(억압): 사슬을 던져 첫 적을 기절·에어본 시키며 돌진해 붙습니다.' },
      { key: 'R', name: '강탈', desc: '적 챔피언의 궁극기 마력을 강탈해 저장한 뒤, 재시전으로 상대의 궁극기를 그대로 발동합니다!' },
    ],
  },
  {
    id: 'volibear',
    n: '볼리베어',
    title: '무자비한 폭풍',
    role: '전사 / 저거너트',
    col: 0x38bdf8,
    accentHex: '#7dd3fc',
    hp: 660,
    mp: 350,
    resourceName: '마나',
    usesFlow: false,
    ad: 66,
    ar: 38,
    as: 0.78,
    ms: 6.5,
    rg: 2.35,
    g: [108, 45, 4.0, 4.0, 0.032],
    k: [1, 1, 1, 1],
    cd: [8.5, 5.0, 11.5, 48.0],
    cost: [50, 35, 60, 100],
    ranged: 0,
    desc: '프렐요드의 파괴신 · 번개 강타와 광란의 상처, 포탑까지 무력화하는 폭풍을 부르는 자',
    passive: {
      name: '무자비한 폭풍',
      desc: '공격과 스킬 사용 시 공격 속도가 최대 5중첩까지 증가합니다. 5중첩에서 기본 공격마다 번개 연쇄가 튕겨 주변 적에게 추가 마법 피해를 입힙니다.',
    },
    skills: [
      { key: 'Q', name: '번개 강타', desc: '네 발로 질주해 이동 속도가 크게 증가하고, 다음 기본 공격 시 대상에게 돌진해 추가 피해와 1초 기절을 입힙니다.' },
      { key: 'W', name: '광란의 상처', desc: '대상을 물어뜯어 피해를 입히고 상처 표식을 남깁니다. 표식이 있는 적에게 사용하면 피해가 50% 증가하고 체력을 대폭 회복합니다!' },
      { key: 'E', name: '천공 분열', desc: '지정 위치에 번개 폭풍을 불러 1.1초 뒤 낙뢰로 최대 체력 비례 피해와 둔화를 입힙니다. 볼리베어가 범위 안에 있으면 두꺼운 보호막을 얻습니다.' },
      { key: 'R', name: '폭풍을 부르는 자', desc: '폭풍의 거신으로 거대화해 도약 후 지면을 내려찍어 광역 피해·둔화를 입히며, 범위 내 적 포탑까지 3.2초간 일시 무력화합니다!' },
    ],
  },
  {
    id: 'zac',
    n: '자크',
    title: '비밀 병기',
    role: 'AP 탱커 / 이니시에이터',
    col: 0x22c55e,
    accentHex: '#4ade80',
    hp: 655,
    mp: 0,
    resourceName: '세포 재생',
    usesNoMana: true,
    ad: 62,
    ar: 36,
    as: 0.74,
    ms: 6.35,
    rg: 2.35,
    g: [112, 0, 3.8, 3.9, 0.03],
    k: [1, 1, 1, 1],
    cd: [9.0, 5.0, 14.0, 46.0],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '자운의 살아있는 젤리 거인 · 세포 덩어리 회복과 장거리 새총 발사 이니시에이트, 4단 바운스 탱커',
    passive: {
      name: '세포 분열',
      desc: '스킬 적중 시 바닥에 녹색 점액 조각이 떨어지며 주우면 최대 체력의 4.5%를 회복하고 W 대기시간이 1초 줄어듭니다. 치명적 피해를 입으면 4개의 조각으로 분열해 4.5초 뒤 살아남은 조각 수에 비례한 체력으로 부활합니다!',
    },
    skills: [
      { key: 'Q', name: '탄성 주먹', desc: '팔을 뻗어 첫 적을 붙잡습니다. 3.2초 안에 다음 기본 공격 또는 재시전 시 주변 적을 끌어당겨 두 대상을 충돌시켜 기절(0.75초)시킵니다!' },
      { key: 'W', name: '불안정 물질', desc: '몸을 터뜨려 주변 적에게 기본 + 대상 최대 체력 비례 마법 피해를 입히고 세포 조각을 떨어뜨립니다.' },
      { key: 'E', name: '새총 발사', desc: '탄성 몸체를 길게 쏘아 지정 위치로 멀리 도약합니다! 착지 시 광역 마법 피해와 0.9초 에어본(띄우기)을 입힙니다.' },
      { key: 'R', name: '바운스!', desc: '3초간 4회 연속 도약하며 이동 속도가 증가하고 둔화에 면역이 됩니다. 매 도약마다 주변 적을 밀어내며 광역 마법 피해를 입힙니다!' },
    ],
  },
  {
    id: 'hecarim',
    n: '헤카림',
    title: '전쟁의 전조',
    role: '전사 / 돌진 정글러',
    col: 0x10b981,
    accentHex: '#34d399',
    hp: 645,
    mp: 310,
    resourceName: '마나',
    usesFlow: false,
    ad: 68,
    ar: 36,
    as: 0.72,
    ms: 6.75,
    rg: 2.55,
    g: [106, 48, 3.6, 4.1, 0.028],
    k: [1, 1, 1, 1],
    cd: [4.0, 12.0, 14.0, 48.0],
    cost: [30, 50, 55, 100],
    ranged: 0,
    desc: '그림자 군도의 기마 전사 · 압도적인 이동 속도를 공격력으로 치환해 전장을 유린하는 돌격 정글러',
    passive: {
      name: '출정',
      desc: '추가 이동 속도에 비례해 추가 공격력을 얻습니다. E(파멸의 돌격)로 질주할수록 기본 공격과 스킬 화력이 폭발적으로 상승합니다.',
    },
    skills: [
      { key: 'Q', name: '회오리 베기', desc: '이동 중에도 미늘창을 크게 휘둘러 주변 적에게 물리 피해를 입힙니다. 적중 시 최대 3중첩까지 쌓여 Q 대기시간이 감소하고 피해가 증가합니다.' },
      { key: 'W', name: '공포의 망령', desc: '4초간 망령 오라를 펼쳐 주변 적에게 매초 마법 피해를 입히고 방어력·마법 저항력을 얻으며, 범위 내 적이 입는 피해의 25%만큼 회복합니다.' },
      { key: 'E', name: '파멸의 돌격', desc: '4초간 이동 속도가 점차 최대 +55%까지 증가합니다. 다음 기본 공격 시 대상에게 돌진해 밀어내며 이동 거리에 비례한 강력한 물리 피해를 입힙니다.' },
      { key: 'R', name: '그림자의 맹습', desc: '유령 기병대를 소환해 지형을 무시하고 전방으로 돌진합니다! 경로와 도착 지점의 적에게 마법 피해를 입히고 1.25초간 공포(도주) 상태에 빠뜨립니다.' },
    ],
  },
  {
    id: 'darius',
    n: '다리우스',
    title: '녹서스의 실력자',
    role: '전사 / 저거너트',
    col: 0xdc2626,
    accentHex: '#ef4444',
    hp: 652,
    mp: 263,
    resourceName: '마나',
    usesFlow: false,
    ad: 64,
    ar: 39,
    as: 0.63,
    ms: 6.45,
    rg: 2.5,
    g: [114, 57, 5.0, 5.2, 0.012],
    k: [1, 1, 1, 1],
    cd: [9.0, 5.0, 20.0, 52.0],
    cost: [30, 40, 60, 100],
    ranged: 0,
    desc: '녹서스의 철혈 대장군 · 5중첩 과다출혈과 녹서스의 힘으로 전장을 도륙하는 파괴적 근접 저거너트',
    passive: {
      name: '과다출혈',
      desc: '기본 공격과 도끼 날 적중 시 5초간 최대 5중첩 출혈을 남깁니다. 적 챔피언에게 5중첩이 쌓이거나 R로 처치 시 [녹서스의 힘]이 발동해 막대한 공격력을 얻고 즉시 5중첩을 부여합니다!',
    },
    skills: [
      { key: 'Q', name: '학살', desc: '잠시 도끼를 겨눈 뒤 크게 휘두릅니다. 바깥쪽 도끼 날에 맞은 적은 큰 피해와 출혈을 입으며 적중한 챔피언 1명당 잃은 체력의 15%(최대 45%)를 회복합니다.' },
      { key: 'W', name: '마비의 일격', desc: '다음 기본 공격을 즉시 초기화하고 145% 물리 피해와 함께 1초간 90% 둔화시킵니다. 대상을 처치하면 마나를 돌려받고 재사용 대기시간이 절반 감소합니다.' },
      { key: 'E', name: '포획', desc: '기본 지속 효과로 방어구 관통력 15~35%를 얻습니다. 사용 시 전방 부채꼴 범위의 적을 도끼 갈고리로 전부 다리우스 앞으로 끌어당겨 둔화시킵니다.' },
      { key: 'R', name: '녹서스의 단두대', desc: '적 챔피언에게 도약해 치명적인 고정 피해를 내리찍습니다! 대상의 출혈 중첩당 피해량이 +20%(최대 200%) 증가하며, 적 처치 시 재사용 대기시간이 초기화됩니다!' },
    ],
  },
  {
    id: 'pantheon',
    n: '판테온',
    title: '불굴의 창',
    role: '전사 / 암살 브루저',
    col: 0xf59e0b,
    accentHex: '#f59e0b',
    hp: 650,
    mp: 317,
    resourceName: '마나',
    usesFlow: false,
    ad: 66,
    ar: 40,
    as: 0.78,
    ms: 6.5,
    rg: 2.45,
    g: [109, 36, 3.8, 4.4, 0.032],
    k: [1, 1, 1, 1],
    cd: [4.2, 10.0, 14.0, 50.0],
    cost: [25, 55, 80, 100],
    ranged: 0,
    desc: '타곤의 전사이자 필멸자의 의지 · 필멸의 5중첩 강화와 무적 방패 돌격, 하늘을 가르는 거대 유성',
    passive: {
      name: '필멸자의 의지',
      desc: '기본 공격 또는 스킬을 5회 시전/적중시키면 다음 Q · W · E 스킬이 강화됩니다! 강화된 스킬은 추가 피해, 3연속 고속 찌르기, 또는 이동 속도 폭발 등 강력한 효과를 발휘합니다.',
    },
    skills: [
      { key: 'Q', name: '혜성의 창', desc: '근접 시 즉시 창으로 찔러 재사용 대기시간 50%를 돌려받고, 원거리 조준 시 창을 투척해 관통 피해를 입힙니다. 체력 25% 이하 적에게 치명타 일격! [강화] 추가 피해 및 25% 둔화' },
      { key: 'W', name: '방호의 도약', desc: '적에게 방패를 앞세워 도약해 물리 피해와 1초 기절을 입힙니다. [강화] 착지 후 다음 기본 공격이 3연속 고속 찌르기로 적중하며 의지 중첩을 즉시 3회 쌓습니다!' },
      { key: 'E', name: '방패 돌격', desc: '1.5초간 정면에 방패를 들어 전방의 모든 피해를 완벽히 방어하고 창으로 연타한 뒤 방패 강타로 마무리합니다(재시전 시 즉시 강타). [강화] 종료 시 이속 +45%' },
      { key: 'R', name: '거대 유성', desc: '하늘 높이 도약해 무적 상태로 목표 지점에 거대한 창과 함께 유성처럼 낙하합니다! 긴 경로에 강력한 마법 피해·둔화를 입히고 즉시 [필멸자의 의지] 5중첩이 충전됩니다!' },
    ],
  },
  {
    id: 'sett',
    n: '세트',
    title: '우두머리',
    role: '파이터 / 저거넛',
    col: 0xf59e0b,
    accentHex: '#f59e0b',
    hp: 670,
    mp: 0,
    resourceName: '투지',
    usesNoMana: true,
    usesGrit: true,
    ad: 68,
    ar: 38,
    as: 0.76,
    ms: 6.3,
    rg: 2.35,
    g: [115, 0, 4.0, 4.7, 0.028],
    k: [1, 1, 1, 1],
    cd: [7.5, 13.0, 12.0, 46.0],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '아이오니아 지하 투기장의 우두머리 · 좌우 연타 강타, 투지를 폭발시키는 고정 피해 강펀치, 적을 메다꽂는 대미 장식',
    passive: {
      name: '투기장의 투지',
      desc: '왼손 펀치 후 빠른 오른손 강타를 날리는 좌우 연타(1-2)를 구사하며, 잃은 체력에 비례해 강력한 체력 재생을 얻습니다. 받은 피해는 최대 체력의 50%까지 [투지]로 축적됩니다.',
    },
    skills: [
      { key: 'Q', name: '주먹다짐', desc: '1.5초간 이동 속도가 35% 증가하고 기본 공격을 즉시 초기화합니다. 다음 두 번의 펀치가 적 최대 체력에 비례한 막대한 추가 물리 피해를 입힙니다.' },
      { key: 'W', name: '강펀치', desc: '모은 [투지]를 전부 소모해 동량의 거대한 보호막을 얻고, 0.75초 뒤 전방에 초고열 충격파를 내리꽂습니다. 정중앙 궤적에는 [고정 피해]를 입힙니다!' },
      { key: 'E', name: '안면 강타', desc: '양팔을 활짝 벌려 앞과 뒤의 적을 모두 가운데로 강하게 끌어당겨 부딪힙니다. 앞뒤 양쪽의 적을 동시에 붙잡으면 모든 대상이 1초간 기절합니다!' },
      { key: 'R', name: '대미 장식', desc: '적 챔피언을 번쩍 들어올린 채 도약해 지면에 거대하게 메다꽂습니다! 착지 지점 광역 물리 피해(+붙잡은 적 추가 체력 비례 피해)와 99% 둔화를 입힙니다.' },
    ],
  },
  {
    id: 'missfortune',
    n: '미스 포츈',
    title: '현상금 사냥꾼',
    role: '원거리 딜러 / 해적 선장',
    col: 0xe11d48,
    accentHex: '#fb7185',
    hp: 585,
    mp: 320,
    resourceName: '마나',
    ad: 58,
    ar: 28,
    as: 0.72,
    ms: 6.2,
    rg: 7.8,
    g: [96, 40, 3.2, 3.8, 0.032],
    k: [1, 1, 1, 1],
    cd: [6.0, 12.0, 13.0, 44.0],
    cost: [45, 45, 75, 100],
    ranged: 1,
    desc: '빌지워터의 미녀 해적 선장 · 새로운 대상에게 꽂히는 사랑의 한 방, 도탄되는 Q, 폭발적인 활보 공속과 전방을 쓸어버리는 쌍권총 난사!',
    passive: {
      name: '사랑의 한 방',
      desc: '새로운 적을 기본 공격 또는 [한 발에 두 놈]으로 적중시키면 추가 물리 피해(공격력의 50~90%)를 입히고, [활보] 재사용 대기시간이 2초 감소합니다!',
    },
    skills: [
      { key: 'Q', name: '한 발에 두 놈', desc: '대상에게 총탄을 쏘아 물리 피해를 입힌 뒤, 뒤편의 적에게 튕겨 치명타 급 큰 피해를 입힙니다! 첫 대상이 처치되면 2타가 100% 치명타로 적중합니다.' },
      { key: 'W', name: '활보', desc: '기본 지속: 비전투 시 이동 속도가 크게 증가합니다. 사용 시: 4초간 최대 이동 속도 효과와 함께 공격 속도가 +45~85% 폭발적으로 증가합니다!' },
      { key: 'E', name: '총알은 비를 타고', desc: '지정한 지역에 2초간 수백 발의 탄환 세례를 쏟아부어 0.25초마다 마법 피해를 입히고 적들을 40~60% 둔화시킵니다.' },
      { key: 'R', name: '쌍권총 난사', desc: '2.4초간 정신 집중하며 정면 원뿔 범위에 8연속 탄환 폭풍을 퍼붓습니다! 치명타가 적용되는 압도적 광역 물리 피해로 적진을 궤멸시킵니다.' },
    ],
  },
  {
    id: 'leblanc',
    n: '르블랑',
    title: '환술사',
    role: '원거리 AP 암살자',
    col: 0xc026d3,
    accentHex: '#e879f9',
    hp: 590,
    mp: 410,
    resourceName: '마나',
    ad: 56,
    ar: 28,
    as: 0.7,
    ms: 6.5,
    rg: 8.4,
    g: [104, 48, 3.0, 3.6, 0.025],
    k: [1, 1, 1, 1],
    cd: [4.8, 10.5, 11.0, 36.0],
    cost: [45, 55, 50, 0],
    ranged: 1,
    desc: '검은 장미단의 미녀 환술사 · 인장 폭발(Q), 왜곡 돌진·복귀(W), 속박 사슬(E), 직전 스킬을 2배로 복제하는 모방(R)!',
    passive: {
      name: '거울 환영',
      desc: '체력이 40% 이하로 떨어지면 잠시 투명화되며 4.5초간 지속되는 분신을 소환해 적의 시선을 교란합니다.',
    },
    skills: [
      { key: 'Q', name: '악의의 인장', desc: '장미 마력 구체를 날려 마법 피해를 입히고 3.5초간 인장을 남깁니다. 다른 스킬이 적중하면 인장이 폭발해 막대한 추가 마법 피해를 입힙니다!' },
      { key: 'W', name: '왜곡', desc: '목표 지점으로 고속 돌진하며 범위 마법 피해를 입히고 4초간 되돌아올 수 있는 환상 발판을 남깁니다. 재시전 시 즉시 원래 위치로 순간이동합니다.' },
      { key: 'E', name: '환영 사슬', desc: '전방으로 환영 사슬을 던져 첫 적과 1.5초간 연결됩니다. 사슬이 유지되면 대상에게 추가 마법 피해와 1.25초 속박(기절)을 입힙니다!' },
      { key: 'R', name: '모방', desc: '직전에 사용한 기본 스킬(Q·W·E)을 훨씬 강력한 장미빛 환상 스킬로 복제 시전합니다! 모방 왜곡(R-W)은 독립된 복귀 발판을 생성합니다.' },
    ],
  },
  {
    id: 'lucian',
    n: '루시안',
    title: '정화의 사도',
    role: '원거리 기동형 딜러',
    col: 0x38bdf8,
    accentHex: '#7dd3fc',
    hp: 600,
    mp: 340,
    resourceName: '마나',
    ad: 60,
    ar: 29,
    as: 0.74,
    ms: 6.3,
    rg: 7.5,
    g: [96, 40, 3.1, 3.9, 0.032],
    k: [1, 1, 1, 1],
    cd: [5.5, 11.0, 13.5, 42.0],
    cost: [50, 50, 30, 100],
    ranged: 1,
    desc: '쌍권총 센티넬 · 스킬 후 2연사 빛의 사수, 일직선 관통 레이저 꿰뚫는 빛(Q), 이속 폭증 타는 불길(W), 평타 쿨감 돌진(E), 이동 난사 빛의 심판(R)!',
    passive: {
      name: '빛의 사수',
      desc: '스킬을 사용한 뒤 다음 기본 공격이 2연속으로 발사됩니다! 2연사 사격은 끈질긴 추격(E) 재사용 대기시간을 탄환당 1초(챔피언 대상 2초) 감소시킵니다.',
    },
    skills: [
      { key: 'Q', name: '꿰뚫는 빛', desc: '적을 조준해 일직선으로 관통하는 정화의 빛줄기를 발사하여 경로 위의 모든 적에게 강력한 물리 피해를 입힙니다.' },
      { key: 'W', name: '타는 불길', desc: '적중 시 십자(+) 모양으로 폭발하는 성광탄을 발사해 마법 피해와 표식을 남깁니다. 표식이 새겨진 적을 공격하면 이동 속도가 크게 상승합니다.' },
      { key: 'E', name: '끈질긴 추격', desc: '짧은 거리를 민첩하게 돌진하며 기본 공격 대기시간을 즉시 초기화하고 빛의 사수 2연사를 활성화합니다.' },
      { key: 'R', name: '빛의 심판', desc: '자유롭게 이동하면서 지정한 방향으로 2.6초간 총 18발의 정화 탄환을 연속 난사합니다! 미니언에게 200% 피해를 입힙니다.' },
    ],
  },
  {
    id: 'masteryi',
    n: '마스터 이',
    title: '우주 검사',
    role: '근접 온힛 · 하이퍼 캐리',
    col: 0x10b981,
    accentHex: '#34d399',
    hp: 635,
    mp: 320,
    resourceName: '마나',
    ad: 66,
    ar: 33,
    as: 0.72,
    ms: 6.85,
    rg: 2.35,
    g: [102, 42, 3.0, 4.2, 0.036],
    k: [1, 1, 1, 1],
    cd: [11.5, 16.0, 11.0, 46.0],
    cost: [50, 40, 0, 100],
    ranged: 0,
    desc: '아이오니아 우주류 전설의 검사 · 2연속 공격, 지정 불가 난무 베기 일격 필살(Q), 피해 감소 힐+평캔 명상(W), 고정 피해 우주류 검술(E), 킬 관여 리셋 최후의 전사(R)!',
    passive: {
      name: '2연속 공격',
      desc: '매 4번째 기본 공격마다 검을 2회 연속 휘둘러 2번째 타격을 공격력의 55% 피해와 적중 시 효과로 즉시 입힙니다. 모든 기본 공격은 일격 필살(Q) 재사용 대기시간을 1초 감소시킵니다.',
    },
    skills: [
      { key: 'Q', name: '일격 필살', desc: '지정 불가 상태로 전장을 가르며 최대 4회 적을 초고속으로 베고(치명타 가능) 대상 곁에 나타납니다. 단일 대상에게는 추가 3연타가 집중됩니다.' },
      { key: 'W', name: '명상', desc: '최대 4초간 우주류 명상에 들어 잃은 체력 비례 체력을 빠르게 회복하고 받는 피해를 65%(초반 0.5초 80%) 감소시킵니다. 시전 즉시 기본 공격 대기시간을 초기화합니다.' },
      { key: 'E', name: '우주류 검술', desc: '5초간 검신에 우주의 기운을 실어 모든 기본 공격과 일격 필살(Q) 적중 시 방어력을 무시하는 강력한 추가 고정 피해를 입힙니다.' },
      { key: 'R', name: '최후의 전사', desc: '7초간 이동·공격 속도가 폭발적으로 상승하고 모든 둔화 효과에 면역이 됩니다! 챔피언 처치·어시스트 시 지속 시간이 7초 연장되며 Q·W·E 남은 대기시간의 70%가 초기화됩니다.' },
    ],
  },
  {
    id: 'leesin',
    n: '리 신',
    title: '눈먼 수도승',
    role: '기동 전사 · 무술 정글러',
    col: 0xf59e0b,
    accentHex: '#f59e0b',
    usesEnergy: true,
    hp: 645,
    mp: 200,
    resourceName: '기력',
    ad: 68,
    ar: 36,
    as: 0.69,
    ms: 6.9,
    rg: 2.35,
    g: [105, 0, 3.3, 4.2, 0.032],
    k: [1, 1, 1, 1],
    cd: [8.5, 11.0, 9.0, 48.0],
    cost: [50, 50, 50, 0],
    ranged: 0,
    desc: '아이오니아의 눈먼 수도승 · 질풍격 2연타 기력 회복, 음파/공명의 일격(Q) 벽 넘는 날아차기, 방호 와드 점프(W), 폭풍/무력화(E), 용의 분노(R) 연쇄 에어본!',
    passive: {
      name: '질풍격',
      desc: '스킬을 사용할 때마다 다음 기본 공격 2회의 공격 속도가 40~80% 급증하고 첫 타격에 기력 20, 두 번째 타격에 기력 10을 회복합니다.',
    },
    skills: [
      { key: 'Q', name: '음파 / 공명의 일격', desc: 'Q1: 음파를 발사해 적(정글 몬스터 포함)을 맞히고 표식을 남깁니다. Q2(재시전): 벽을 넘어 표식 대상에게 날아차기로 돌진해 대상의 잃은 체력에 비례해 최대 2배의 피해를 입힙니다.' },
      { key: 'W', name: '방호 / 강철의 의지', desc: 'W1: 아군 또는 빈 지점(자동 와드 설치)으로 벽을 넘어 돌진하며 자신과 아군에게 보호막을 부여합니다. W2(재시전): 4초간 피해 흡혈 14~26%를 얻습니다.' },
      { key: 'E', name: '폭풍 / 무력화', desc: 'E1: 지면을 강타해 주변 적에게 마법 피해와 표식을 남깁니다. E2(재시전): 표식이 남은 적들을 3초간 크게 둔화시킵니다.' },
      { key: 'R', name: '용의 분노', desc: '강력한 돌려차기로 적 챔피언을 멀리 날려보내며, 날아가는 적과 부딪힌 모든 적을 공중으로 띄우고 대상 최대 체력 비례 추가 피해를 입힙니다.' },
    ],
  },
  {
    id: 'viego',
    n: '비에고',
    title: '몰락한 왕',
    role: '암살 전사 · 지배 정글러',
    col: 0x2dd4bf,
    accentHex: '#2dd4bf',
    usesNoMana: true,
    hp: 640,
    mp: 0,
    resourceName: '검의 지배',
    ad: 64,
    ar: 34,
    as: 0.69,
    ms: 6.85,
    rg: 2.55,
    g: [106, 0, 3.6, 4.0, 0.033],
    k: [1, 1, 1, 1],
    cd: [4.2, 8.0, 11.5, 44.0],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '그림자 군도의 몰락한 왕 · 적 영혼을 흡수해 Q·W·E를 초기화하고 무료 심장 파괴자(R)를 여는 군주의 지배, 2연타 흡혈 표식 Q, 충전 기절 돌진 W, 은신·공속 장막 안개의 길(E)!',
    passive: {
      name: '군주의 지배',
      desc: '처치에 관여한 적 챔피언의 영혼(망령)이 전장에 8초간 남습니다. 영혼 가까이로 접근하면 지정 불가 상태로 지배하여 체력을 회복하고 공격·이동 속도가 상승하며, Q·W·E 대기시간이 즉시 초기화되고 심장 파괴자(R)를 무료로 시전할 수 있습니다.',
    },
    skills: [
      { key: 'Q', name: '몰락한 왕의 검', desc: '기본 지속 효과: 기본 공격이 대상 현재 체력 비례 추가 피해를 입히며, 스킬이 적중한 적에게 표식을 남겨 다음 기본 공격이 2연타(체력 회복)로 적중합니다. 사용 시 대검을 전방으로 강하게 찌릅니다.' },
      { key: 'W', name: '망령의 나락', desc: '길게 눌러 검은 안개를 모은 뒤 놓으면(또는 즉시 입력 시) 전방으로 짧게 돌진하며 망령 구체를 날려 처음 맞은 적을 기절시키고 표식을 남깁니다.' },
      { key: 'E', name: '안개의 길', desc: '전방에 8초간 지속되는 검은 안개 지대를 펼칩니다. 안개 안에서 비에고는 적의 시야에서 위장(은신) 상태가 되며 공격 속도와 이동 속도가 크게 상승합니다.' },
      { key: 'R', name: '심장 파괴자', desc: '지배 상태를 해제하고 저지 불가 상태로 도약해 내리찍습니다. 외곽의 적은 밀어내며, 체력이 가장 낮은 적 챔피언을 잃은 체력 비례 및 치명타 보정 피해로 처형합니다.' },
    ],
  },
  {
    id: 'blitzcrank',
    n: '블리츠크랭크',
    title: '위대한 증기 골렘',
    role: '탱커 서포터 · 로켓 그랩',
    col: 0xeab308,
    accentHex: '#60a5fa',
    hp: 650,
    mp: 300,
    resourceName: '마나',
    ad: 62,
    ar: 40,
    as: 0.65,
    ms: 6.65,
    rg: 2.3,
    g: [104, 42, 3.5, 4.7, 0.015],
    k: [1, 1, 1, 1],
    cd: [15.5, 14.0, 7.5, 30.0],
    cost: [100, 75, 25, 100],
    ranged: 0,
    desc: '자운의 위대한 증기 골렘 · 마나 보호막 패시브, 적을 내 앞으로 끌어오는 로켓 손(Q), 폭주(W) 가속, 강철 주먹(E) 에어본, 모든 보호막을 파괴하고 침묵시키는 정전기장(R)!',
    passive: {
      name: '마나 보호막',
      desc: '체력이 30% 이하로 떨어지면 현재 마나의 35%(최소 120)에 해당하는 강력한 마나 보호막이 10초간 자동으로 생성됩니다. (재사용 대기시간 60초)',
    },
    skills: [
      { key: 'Q', name: '로켓 손', desc: '전기가 깃든 로켓 오른손을 길게 발사하여 처음 맞은 적(미니언·정글 몬스터 포함)에게 마법 피해를 입히고, 기절시킨 채 자신의 바로 앞으로 단숨에 끌어당깁니다.' },
      { key: 'W', name: '폭주', desc: '증기 엔진을 과부하시켜 5초간 이동 속도가 65%까지(점차 감소), 공격 속도가 크게 증가합니다. 효과가 끝나면 잠시 이동 속도가 소폭 느려집니다.' },
      { key: 'E', name: '강철 주먹', desc: '기본 공격 대기시간을 즉시 초기화하고, 다음 기본 공격이 총 공격력의 200% 물리 피해를 입히며(치명타 가능) 적을 1초간 공중으로 띄워 올립니다.' },
      { key: 'R', name: '정전기장', desc: '기본 지속 효과: 기본 공격이 적에게 번개 표식을 남겨 0.85초 후 추가 마법 피해를 입힙니다. 사용 시: 주변 모든 적의 보호막을 즉시 파괴하고 큰 마법 피해와 0.75초 침묵을 겁니다.' },
    ],
  },
  {
    id: 'xinzhao',
    n: '신 짜오',
    title: '데마시아의 호위무사',
    role: '전사 · 돌진 브루저 정글러',
    col: 0x3b82f6,
    accentHex: '#3b82f6',
    hp: 650,
    mp: 274,
    resourceName: '마나',
    ad: 64,
    ar: 35,
    as: 0.67,
    ms: 6.75,
    rg: 2.4,
    g: [106, 55, 3.3, 4.5, 0.035],
    k: [1, 1, 1, 1],
    cd: [7.0, 10.5, 11.0, 52.0],
    cost: [30, 60, 50, 100],
    ranged: 0,
    desc: '데마시아의 전설적인 창술가 · 매 3타 회복 결심(P), 재사용 대기시간 감소·3타 에어본 삼조격(Q), 장거리 창 찌르기 & 도전 표식 풍전참뢰(W), 원거리 표식 돌진 무쌍돌격(E), 결계 외부 공격 완벽 차단 현월수호(R)!',
    passive: {
      name: '결심',
      desc: '매 3번째 기본 공격 및 풍전참뢰(W) 찌르기 적중 시 추가 물리 피해를 입히고 신 짜오의 체력을 회복합니다.',
    },
    skills: [
      { key: 'Q', name: '삼조격', desc: '다음 3회 기본 공격이 추가 물리 피해를 입히고 다른 스킬(W·E·R)의 재사용 대기시간을 타격당 1초씩 단축합니다. 3번째 일격은 대상을 0.75초 동안 공중으로 띄워 올립니다.' },
      { key: 'W', name: '풍전참뢰', desc: '전방을 부채꼴로 횡베기해 적을 둔화시킨 뒤, 전방으로 창을 길게 찔러 강한 물리 피해와 둔화를 입히고 가장 먼 적에게 3초간 [도전] 표식을 남깁니다.' },
      { key: 'E', name: '무쌍돌격', desc: '적에게 빠르게 돌진해 주변 적에게 마법 피해와 30% 둔화를 입히고 5초간 공격 속도가 크게 증가합니다. [도전] 표식이 남은 적에게는 훨씬 먼 거리에서도 돌진합니다.' },
      { key: 'R', name: '현월수호', desc: '창을 크게 휘둘러 대상 현재 체력 비례 물리 피해를 입히고 [도전] 표식이 없는 모든 적을 멀리 밀쳐냅니다. 이후 4초간 결계 바깥 적의 공격과 투사체 피해를 완전히 차단합니다.' },
    ],
  },
  {
    id: 'aatrox',
    n: '아트록스',
    title: '다르킨의 검',
    role: '전사 · 드레인 탱킹 브루저',
    col: 0xdc2626,
    accentHex: '#ef4444',
    hp: 650,
    mp: 0,
    resourceName: '없음',
    usesNoMana: true,
    ad: 68,
    ar: 38,
    as: 0.651,
    ms: 6.75,
    rg: 2.45,
    g: [114, 0, 5.0, 4.45, 0.025],
    k: [1, 1, 1, 1],
    cd: [13.0, 18.0, 8.5, 58.0],
    cost: [0, 0, 0, 0],
    ranged: 0,
    desc: '세계의 종결자 · 사신 태세(P) 최대 체력 비례 피해 및 회복, 3연속 급소 에어본 다르킨의 검(Q), 중앙 강제 소환 지옥사슬(W), 벽 넘기 돌진·모든 피해 흡혈 파멸의 돌진(E), 날개 개방·광역 공포·공격력/회복량 폭발 세계의 종결자(R)!',
    passive: {
      name: '사신 태세',
      desc: '주기적으로 다음 기본 공격의 사거리가 증가하고 대상 최대 체력에 비례한 추가 물리 피해를 입히며, 입힌 피해량만큼 체력을 크게 회복합니다. 적중·스킬 적중 시 재사용 대기시간이 2초씩 감소합니다.',
    },
    skills: [
      { key: 'Q', name: '다르킨의 검', desc: '거대한 검을 최대 3회 연속 내리쳐 물리 피해를 입힙니다. 각 타격의 붉은 급소(1타 끝·2타 외곽 부채꼴·3타 원형 중앙) 적중 시 160% 피해와 함께 적을 공중으로 띄워 올립니다.' },
      { key: 'W', name: '지옥사슬', desc: '지옥의 사슬을 발사해 처음 맞은 적에게 물리 피해와 둔화를 적용하고 1.5초간 지옥의 결계로 속박합니다. 시간이 끝나기 전에 영역 밖으로 벗어나지 못하면 중앙으로 끌려와 추가 피해를 입습니다.' },
      { key: 'E', name: '파멸의 돌진', desc: '기본 지속 효과: 적에게 입힌 피해의 일정 비율을 체력으로 회복합니다. 사용 시: 짧은 거리를 돌진(벽 통과 가능)하며 기본 공격 대기시간을 초기화합니다. Q 시전 중에도 사용 가능합니다.' },
      { key: 'R', name: '세계의 종결자', desc: '악마의 날개를 펼치며 주변 적 미니언·몬스터에게 공포를 걸고 10초간 거대화되어 공격력·이동 속도·모든 회복량이 대폭 증가합니다. 적 챔피언 처치 또는 어시스트 시 지속시간이 5초 연장됩니다.' },
    ],
  },
  {
    id: 'kayn',
    n: '케인',
    title: '그림자 사신',
    role: '정글 암살자 · 다르킨 변신',
    col: 0x38bdf8,
    accentHex: '#ef4444',
    hp: 650,
    mp: 410,
    resourceName: '마나',
    ad: 68,
    ar: 38,
    as: 0.669,
    ms: 6.85,
    rg: 2.35,
    g: [109, 50, 4.9, 4.4, 0.025],
    k: [1, 1, 1, 1],
    cd: [7.0, 12.0, 16.0, 62.0],
    cost: [50, 60, 75, 100],
    ranged: 0,
    desc: '두 얼굴의 그림자 사신 · 원거리 챔피언 타격 시 [그림자 암살자], 근접 챔피언 타격 시 [다르킨 라아스트] 정수가 차올라 100% 달성 시 완벽히 다른 외형과 스킬 성능으로 진화합니다!',
    passive: {
      name: '다르킨의 낫',
      desc: '적 챔피언에게 피해를 입히면 정수를 모아 [그림자 암살자](원거리 처치/타격·초반 마법 폭딜) 또는 [다르킨 라아스트](근접 타격·최대 체력 비례 피해 및 스킬 흡혈)로 변신합니다.',
    },
    skills: [
      { key: 'Q', name: '살상돌격', desc: '전방으로 돌진(벽 넘기 가능)해 낫으로 베고, 곧바로 원형 회전 베기로 주변 모든 적에게 물리 피해를 입힙니다. 정글 몬스터에게는 추가 피해를 입히며, 라아스트 변신 시 대상 최대 체력 비례 추가 피해를 입힙니다.' },
      { key: 'W', name: '몰아치는 그림자', desc: '일직선으로 낫을 내리쳐 물리 피해와 70% 둔화를 입힙니다. 그림자 암살자는 이동 중 그림자 분신이 사거리 긴 W를 대신 시전하며, 라아스트는 적중 시 적을 공중으로 띄워 올립니다.' },
      { key: 'E', name: '그림자의 길', desc: '그림자 상태로 변해 이동 속도가 크게 증가하고 지형과 벽을 자유롭게 통과하며 첫 벽 통과 시 체력을 회복합니다. 그림자 암살자는 둔화 면역과 더 빠른 이속·짧은 쿨타임을 얻습니다.' },
      { key: 'R', name: '그림자의 지배', desc: '최근 피해를 입힌 적 챔피언의 몸속으로 1.8초간 숨어 대상 지정 불가 상태가 된 뒤, 원하는 방향으로 뚫고 나와 낫으로 대량 피해를 입힙니다. (재시전 시 즉시 돌출 / 라아스트: 최대 체력 비례 피해+폭풍 회복)' },
    ],
  },
];

export interface ItemDef {
  id: string;
  n: string;
  s: string;
  c: number;
  t: number; // 0: starter, 1: basic, 2: epic, 3: legendary, 4: boots
  i: string;
  petId?: JunglePetId;
  recipe?: string[];
  ad?: number;
  ap?: number;
  ar?: number;
  mr?: number;
  hp?: number;
  mp?: number;
  as?: number;
  ms?: number;
  cr?: number;
  ls?: number;
  cdr?: number;
}

const IC: Record<string, string> = {
  ad: '⚔', ap: '🔮', ar: '🛡', mr: '🧿', hp: '❤', mp: '🔷', as: '⚡', cr: '💥', ls: '🩸', cdr: '⏳', ms: '👢',
};
const LB: Record<string, string> = {
  ad: '공격력', ap: '주문력', ar: '방어력', mr: '마법 저항력', hp: '체력', mp: '마나',
  as: '공속', cr: '치명타 확률', ls: '생명력 흡수', cdr: '스킬 가속', ms: '이동 속도',
};

type RawItemTuple = [
  id: string,
  n: string,
  c: number,
  t: number,
  stats: string,
  icon?: string,
  recipe?: string[],
];

const RAW_ITEMS: RawItemTuple[] = [
  // 시작 아이템 & 정글 펫 (tier 0)
  ['pet_wolf', '스코치클로 유충 (늑대)', 450, 0, 'hp50', '🐺'],
  ['pet_fox', '거스트워커 유충 (여우)', 450, 0, 'ms15', '🦊'],
  ['pet_frog', '모스스토커 유충 (개구리)', 450, 0, 'hp70', '🐸'],
  ['dorans_blade', '도란의 검', 450, 0, 'ad10,hp80,ls3', '⚔'],
  ['dorans_shield', '도란의 방패', 450, 0, 'hp110,ar4', '🔰'],
  ['dorans_ring', '도란의 반지', 400, 0, 'ap18,hp90', '💍'],
  ['cull', '수확의 낫', 450, 0, 'ad7,ls3', '⛏'],
  ['dark_seal', '암흑의 인장', 350, 0, 'ap15,hp50', '🏺'],
  ['tear', '여신의 눈물', 400, 0, 'mp240', '💧'],

  // 장화 (tier 4)
  ['boots', '장화', 300, 4, 'ms25', '👞'],
  ['berserkers', '광전사의 군화', 1100, 4, 'as30,ms45', '🥾', ['boots', 'dagger', 'dagger']],
  ['plated_steelcaps', '판금 장화', 1200, 4, 'ar25,ms45', '🥾', ['boots', 'cloth_armor']],
  ['mercurys_treads', '헤르메스의 발걸음', 1250, 4, 'mr25,ms45', '🥾', ['boots', 'null_magic']],
  ['ionian_boots', '명석함의 아이오니아 장화', 900, 4, 'cdr15,ms45', '🥾', ['boots', 'glowing_mote']],
  ['sorcerers_shoes', '마법사의 신발', 1100, 4, 'ap18,ms45', '🥾', ['boots']],
  ['swifties', '신속의 장화', 1000, 4, 'ms60', '👢', ['boots']],

  // 기본 아이템 (tier 1)
  ['long_sword', '롱소드', 350, 1, 'ad10', '🗡'],
  ['dagger', '단검', 250, 1, 'as10', '⚡'],
  ['cloak_of_agility', '민첩성의 망토', 600, 1, 'cr15', '💥'],
  ['pickaxe', '곡괭이', 875, 1, 'ad25', '🪓'],
  ['bf_sword', 'B.F. 대검', 1300, 1, 'ad40', '⚔'],
  ['cloth_armor', '천 갑옷', 300, 1, 'ar15', '🛡'],
  ['null_magic', '마법무효화의 망토', 400, 1, 'mr20', '🧿'],
  ['ruby_crystal', '루비 수정', 400, 1, 'hp150', '❤'],
  ['sapphire_crystal', '사파이어 수정', 300, 1, 'mp300', '🔷'],
  ['amp_tome', '증폭의 고서', 400, 1, 'ap20', '📖'],
  ['blasting_wand', '방출의 마법봉', 850, 1, 'ap45', '🪄'],
  ['large_rod', '쓸데없이 큰 지팡이', 1200, 1, 'ap65', '🔮'],
  ['glowing_mote', '빛나는 티끌', 250, 1, 'cdr5', '✨'],

  // 서사급 아이템 (tier 2)
  ['vampiric_scepter', '흡혈의 낫', 900, 2, 'ad15,ls7', '🩸', ['long_sword']],
  ['noonquiver', '절정의 화살', 1300, 2, 'ad15,cr20', '🏹', ['long_sword', 'cloak_of_agility']],
  ['zeal', '열정의 검', 1200, 2, 'as16,cr15,ms12', '🌪', ['dagger', 'cloak_of_agility']],
  ['hearthbound_axe', '온기운 기둥', 1200, 2, 'ad20,as20', '🪓', ['long_sword', 'dagger']],
  ['recurve_bow', '곡궁', 700, 2, 'as15', '🏹', ['dagger', 'dagger']],
  ['phage', '탐식의 망치', 1100, 2, 'ad15,hp200', '🔨', ['long_sword', 'ruby_crystal']],
  ['caulfields', '콜필드의 전투 망치', 1050, 2, 'ad20,cdr10', '🔨', ['long_sword', 'long_sword', 'glowing_mote']],
  ['serrated_dirk', '톱날 단검', 1000, 2, 'ad20', '🗡', ['long_sword', 'long_sword']],
  ['sheen', '광휘의 검', 900, 2, 'ad12,cdr10', '💠', ['glowing_mote']],
  ['last_whisper', '최후의 속삭임', 1450, 2, 'ad20', '🏹', ['long_sword', 'long_sword']],
  ['tiamat', '티아맷', 1200, 2, 'ad20', '⚔', ['long_sword', 'long_sword']],
  ['hexdrinker', '주포', 1300, 2, 'ad25,mr25', '🛡', ['long_sword', 'null_magic']],
  ['chain_vest', '쇠사슬 조끼', 800, 2, 'ar40', '🦺', ['cloth_armor']],
  ['bramble_vest', '덤불 조끼', 800, 2, 'ar30', '🌵', ['cloth_armor', 'cloth_armor']],
  ['giants_belt', '거인의 허리띠', 900, 2, 'hp350', '💪', ['ruby_crystal']],
  ['bamis_cinder', '바미의 불씨', 900, 2, 'hp150,cdr5', '🔥', ['ruby_crystal', 'glowing_mote']],
  ['kindlegem', '점화석', 800, 2, 'hp200,cdr10', '💎', ['ruby_crystal', 'glowing_mote']],
  ['negatron_cloak', '음전자 망토', 850, 2, 'mr45', '🧿', ['null_magic']],
  ['lost_chapter', '사라진 양피지', 1200, 2, 'ap40,mp300,cdr10', '📜', ['amp_tome', 'sapphire_crystal', 'glowing_mote']],
  ['fiendish_codex', '악마의 마법서', 850, 2, 'ap25,cdr10', '📕', ['amp_tome', 'glowing_mote']],
  ['seekers_armguard', '추적자의 팔목 보호대', 1600, 2, 'ap45,ar25', '🛡', ['amp_tome', 'cloth_armor']],
  ['aether_wisp', '에테르 환영', 900, 2, 'ap30,ms12', '👻', ['amp_tome']],
  ['catalyst', '수호자의 카탈리스트', 1300, 2, 'hp350,mp375', '💠', ['ruby_crystal', 'sapphire_crystal']],

  // 전설급 아이템 (tier 3) - 모두 실제 롤 하위 아이템 조합식 보유!
  ['infinity_edge', '무한의 대검', 3600, 3, 'ad70,cr25', '⚔', ['bf_sword', 'pickaxe', 'cloak_of_agility']],
  ['kraken_slayer', '크라켄 학살자', 3100, 3, 'ad45,as40,ms15', '🔱', ['hearthbound_axe', 'recurve_bow']],
  ['immortal_shieldbow', '불멸의 철갑궁', 3000, 3, 'ad55,cr25,hp150', '🛡', ['pickaxe', 'noonquiver']],
  ['phantom_dancer', '유령 무희', 2650, 3, 'as60,cr25,ms24', '💃', ['zeal', 'recurve_bow']],
  ['rapid_firecannon', '고속 연사포', 2650, 3, 'as35,cr25,ms15', '🔫', ['zeal', 'noonquiver']],
  ['yuntal_wildarrows', '윤 탈 야생화살', 3000, 3, 'ad50,as35,cr25', '🏹', ['bf_sword', 'recurve_bow', 'long_sword']],
  ['bloodthirster', '피바라기', 3400, 3, 'ad80,ls18', '🩸', ['bf_sword', 'pickaxe', 'vampiric_scepter']],
  ['bork', '몰락한 왕의 검', 3200, 3, 'ad40,as25,ls10', '🗡', ['vampiric_scepter', 'recurve_bow', 'pickaxe']],
  ['lord_dominiks', '도미니크 경의 인사', 3100, 3, 'ad35,cr25', '🏹', ['last_whisper', 'noonquiver']],
  ['mortal_reminder', '필멸자의 운명', 3200, 3, 'ad35,cr25', '💀', ['last_whisper', 'cloak_of_agility']],
  ['collector', '징수의 총', 3000, 3, 'ad50,cr25', '🔫', ['bf_sword', 'serrated_dirk', 'cloak_of_agility']],
  ['navori_flickerblade', '나보리 명멸검', 2650, 3, 'as40,cr25,ms15,cdr15', '⚡', ['zeal', 'dagger', 'dagger']],
  ['trinity_force', '삼위일체', 3333, 3, 'ad36,hp333,as30,cdr15', '🔱', ['sheen', 'phage', 'hearthbound_axe']],
  ['sundered_sky', '갈라진 하늘', 3100, 3, 'ad40,hp400,cdr10', '⚔', ['phage', 'caulfields']],
  ['deaths_dance', '죽음의 무도', 3300, 3, 'ad60,ar50,cdr15', '💀', ['chain_vest', 'caulfields', 'pickaxe']],
  ['black_cleaver', '칠흑의 양날 도끼', 3000, 3, 'ad40,hp400,cdr20', '🪓', ['phage', 'kindlegem', 'pickaxe']],
  ['steraks_gage', '스테락의 도전', 3200, 3, 'ad50,hp400', '✊', ['phage', 'giants_belt']],
  ['ravenous_hydra', '굶주린 히드라', 3300, 3, 'ad65,ls12,cdr15', '🐉', ['tiamat', 'vampiric_scepter', 'caulfields']],
  ['titanic_hydra', '거대한 히드라', 3300, 3, 'ad40,hp600', '🛡', ['tiamat', 'giants_belt', 'ruby_crystal']],
  ['spear_of_shojin', '쇼진의 창', 3100, 3, 'ad45,hp450,cdr15', '🔱', ['pickaxe', 'caulfields', 'kindlegem']],
  ['maw_of_malmortius', '맬모셔스의 아귀', 3100, 3, 'ad60,mr40,cdr15', '🧿', ['hexdrinker', 'caulfields']],
  ['guardian_angel', '수호 천사', 3200, 3, 'ad55,ar45', '👼', ['bf_sword', 'chain_vest']],
  ['youmuus', '요우무의 유령검', 2800, 3, 'ad55,ms20', '👻', ['serrated_dirk', 'caulfields']],
  ['manamune', '마나무네', 2900, 3, 'ad35,mp500,cdr15', '🔷', ['tear', 'caulfields']],
  ['thornmail', '가시 갑옷', 2450, 3, 'hp150,ar75', '🌵', ['bramble_vest', 'giants_belt']],
  ['sunfire_aegis', '태양불꽃 방패', 2700, 3, 'hp350,ar50,cdr10', '☀', ['bamis_cinder', 'chain_vest']],
  ['frozen_heart', '얼어붙은 심장', 2500, 3, 'ar75,mp400,cdr20', '❄', ['chain_vest', 'sapphire_crystal', 'glowing_mote']],
  ['warmogs', '워모그의 갑옷', 3100, 3, 'hp1000,ms15', '❤', ['giants_belt', 'giants_belt', 'kindlegem']],
  ['spirit_visage', '정령의 형상', 2700, 3, 'hp400,mr50,cdr10', '💚', ['kindlegem', 'negatron_cloak']],
  ['force_of_nature', '대자연의 힘', 2800, 3, 'hp400,mr55,ms18', '💨', ['negatron_cloak', 'ruby_crystal', 'aether_wisp']],
  ['randuins', '란두인의 예언', 2700, 3, 'hp350,ar75', '🛡', ['chain_vest', 'giants_belt']],
  ['jaksho', '해신 작쇼', 3200, 3, 'hp350,ar45,mr45', '🟣', ['chain_vest', 'negatron_cloak', 'ruby_crystal']],
  ['rabadons', '라바돈의 죽음모자', 3600, 3, 'ap130', '🎩', ['large_rod', 'large_rod']],
  ['zhonyas', '존야의 모래시계', 3250, 3, 'ap105,ar50', '⏳', ['seekers_armguard', 'large_rod']],
  ['ludens', '루덴의 동반자', 2850, 3, 'ap100,mp600,cdr10', '🔮', ['lost_chapter', 'blasting_wand']],
  ['liandrys', '리안드리의 고통', 3000, 3, 'ap70,hp300', '🎭', ['blasting_wand', 'kindlegem']],
  ['void_staff', '공허의 지팡이', 3000, 3, 'ap95', '🪄', ['blasting_wand', 'amp_tome']],
  ['rylais', '라일라이의 수정홀', 2600, 3, 'ap65,hp400', '❄', ['blasting_wand', 'giants_belt']],
  ['nashors', '내셔의 이빨', 3000, 3, 'ap80,as50,cdr15', '⚡', ['recurve_bow', 'blasting_wand', 'fiendish_codex']],
  ['shadowflame', '그림자불꽃', 3200, 3, 'ap115', '🔥', ['large_rod', 'blasting_wand']],
  ['lich_bane', '리치 베인', 3100, 3, 'ap115,cdr10,ms15', '🔮', ['sheen', 'aether_wisp', 'blasting_wand']],
  ['morello', '모렐로노미콘', 2950, 3, 'ap75,hp350,cdr15', '📕', ['blasting_wand', 'kindlegem', 'amp_tome']],
  ['rod_of_ages', '영겁의 지팡이', 2600, 3, 'ap50,hp400,mp400', '🪵', ['catalyst', 'blasting_wand']],
  ['archangels', '대천사의 지팡이', 2900, 3, 'ap70,mp600,cdr25', '👼', ['tear', 'lost_chapter']],
];

export const ITEMS: ItemDef[] = RAW_ITEMS.map(([id, n, c, t, st, icon, recipe]) => {
  const petId: JunglePetId | undefined =
    id === 'pet_wolf' ? 'wolf' : id === 'pet_fox' ? 'fox' : id === 'pet_frog' ? 'frog' : undefined;
  const o: ItemDef = { id, n, c, t, s: '', i: icon || '⚔', petId, recipe };
  const ds: string[] = [];
  st.split(',').forEach((x, j) => {
    const m = x.match(/^([a-z]+)([\d.]+)$/);
    if (!m) return;
    const k = m[1] as keyof ItemDef;
    const v = +m[2];
    const p = k === 'as' || k === 'cr' || k === 'ls';
    if (!j && !icon) o.i = IC[k] || '⚔';
    (o as unknown as Record<string, number>)[k] = p ? v / 100 : k === 'ms' ? v / 50 : v;
    ds.push(`${LB[k]} +${v}${p ? '%' : ''}`);
  });
  if (petId) {
    ds.push(`정글 펫 · ${JUNGLE_PETS[petId].desc} (대형 몬스터 처치 시 강타 성장)`);
  }
  o.s = ds.join(', ');
  return o;
});

export const ITEM_BY_ID: Record<string, number> = Object.fromEntries(ITEMS.map((it, idx) => [it.id, idx]));

export const SETS = [
  { n: '아트록스 월식·갈라진 하늘 브루저 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.sundered_sky, ITEM_BY_ID.black_cleaver, ITEM_BY_ID.steraks_gage] },
  { n: '신 짜오 삼위일체·결심 정글 빌드', l: [ITEM_BY_ID.pet_wolf, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.trinity_force, ITEM_BY_ID.sundered_sky, ITEM_BY_ID.steraks_gage] },
  { n: '블리츠크랭크 마나·탱커 그랩 빌드', l: [ITEM_BY_ID.dorans_shield, ITEM_BY_ID.swifties, ITEM_BY_ID.frozen_heart, ITEM_BY_ID.archangels, ITEM_BY_ID.jaksho] },
  { n: '리 신 인섹·전사 브루저 빌드', l: [ITEM_BY_ID.pet_wolf, ITEM_BY_ID.ionian_boots, ITEM_BY_ID.sundered_sky, ITEM_BY_ID.black_cleaver, ITEM_BY_ID.steraks_gage] },
  { n: '마스터 이 공속·온힛 캐리 빌드', l: [ITEM_BY_ID.pet_wolf, ITEM_BY_ID.berserkers, ITEM_BY_ID.bork, ITEM_BY_ID.kraken_slayer, ITEM_BY_ID.navori_flickerblade] },
  { n: '르블랑 마법 관통·암살 빌드', l: [ITEM_BY_ID.dorans_ring, ITEM_BY_ID.sorcerers_shoes, ITEM_BY_ID.ludens, ITEM_BY_ID.shadowflame, ITEM_BY_ID.rabadons] },
  { n: '미스 포츈 치명타·방관 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.berserkers, ITEM_BY_ID.collector, ITEM_BY_ID.infinity_edge, ITEM_BY_ID.bloodthirster] },
  { n: '판테온 방관·브루저 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.youmuus, ITEM_BY_ID.black_cleaver, ITEM_BY_ID.sundered_sky] },
  { n: '다리우스 녹서스 저거너트 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.trinity_force, ITEM_BY_ID.steraks_gage, ITEM_BY_ID.deaths_dance] },
  { n: '헤카림 질주 브루저 빌드', l: [ITEM_BY_ID.pet_fox, ITEM_BY_ID.swifties, ITEM_BY_ID.trinity_force, ITEM_BY_ID.spear_of_shojin, ITEM_BY_ID.deaths_dance] },
  { n: '자크 탱커 AP 빌드', l: [ITEM_BY_ID.pet_frog, ITEM_BY_ID.ionian_boots, ITEM_BY_ID.sunfire_aegis, ITEM_BY_ID.spirit_visage, ITEM_BY_ID.jaksho] },
  { n: '볼리베어 폭풍 브루저 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.trinity_force, ITEM_BY_ID.nashors, ITEM_BY_ID.spirit_visage] },
  { n: '사일러스 AP 브루저 빌드', l: [ITEM_BY_ID.dorans_ring, ITEM_BY_ID.ionian_boots, ITEM_BY_ID.ludens, ITEM_BY_ID.lich_bane, ITEM_BY_ID.zhonyas] },
  { n: '야스오 / 요네 치명타 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.berserkers, ITEM_BY_ID.phantom_dancer, ITEM_BY_ID.infinity_edge, ITEM_BY_ID.immortal_shieldbow] },
  { n: '다이에나 AP 암살 빌드', l: [ITEM_BY_ID.dorans_ring, ITEM_BY_ID.sorcerers_shoes, ITEM_BY_ID.nashors, ITEM_BY_ID.zhonyas, ITEM_BY_ID.rabadons] },
  { n: '파이크 물리 관통 암살 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.swifties, ITEM_BY_ID.youmuus, ITEM_BY_ID.collector, ITEM_BY_ID.deaths_dance] },
  { n: '아칼리 기동 AP 암살 빌드', l: [ITEM_BY_ID.dorans_ring, ITEM_BY_ID.sorcerers_shoes, ITEM_BY_ID.lich_bane, ITEM_BY_ID.shadowflame, ITEM_BY_ID.zhonyas] },
  { n: '모데카이저 AP 저거너트 빌드', l: [ITEM_BY_ID.dorans_ring, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.rylais, ITEM_BY_ID.liandrys, ITEM_BY_ID.zhonyas] },
  { n: '치명타 극딜 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.berserkers, ITEM_BY_ID.yuntal_wildarrows, ITEM_BY_ID.infinity_edge, ITEM_BY_ID.bloodthirster] },
  { n: '가렌 전사 브루저 빌드', l: [ITEM_BY_ID.dorans_blade, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.trinity_force, ITEM_BY_ID.deaths_dance, ITEM_BY_ID.steraks_gage] },
  { n: '단단한 탱커 빌드', l: [ITEM_BY_ID.dorans_shield, ITEM_BY_ID.plated_steelcaps, ITEM_BY_ID.sunfire_aegis, ITEM_BY_ID.thornmail, ITEM_BY_ID.jaksho] },
];

export interface SpellDef {
  n: string;
  cd: number;
  i: string;
  d: string;
}

export const SPELLS: SpellDef[] = [
  { n: '점멸', cd: 300, i: '⚡', d: '커서 방향으로 짧은 거리를 즉시 순간이동합니다' },
  { n: '점화', cd: 180, i: '🔥', d: '적 챔피언에게 5초간 70~410의 고정 피해를 입힙니다' },
  { n: '회복', cd: 240, i: '💚', d: '자신과 아군 체력을 80~318 회복하고 1초간 이속 30% 증가' },
  { n: '방어막', cd: 180, i: '🛡', d: '2.5초간 120~460의 피해를 흡수하는 보호막을 얻습니다' },
  { n: '정화', cd: 210, i: '✨', d: '모든 기절·침묵·둔화·점화를 즉시 해제하고 이속이 상승합니다' },
  { n: '탈진', cd: 210, i: '💤', d: '3초간 적 챔피언의 이동 속도와 가하는 피해를 35% 감소시킵니다' },
  { n: '유체화', cd: 210, i: '👻', d: '10초간 이동 속도가 28~45% 크게 증가합니다' },
  { n: '순간이동', cd: 360, i: '🌀', d: '3.5초 정신 집중 후 커서 근처 아군 포탑·넥서스로 이동합니다' },
  { n: '강타', cd: 15, i: '🗡', d: '정글 몬스터·미니언에게 600~1200의 고정 피해를 입히고 회복합니다' },
  { n: '총명', cd: 240, i: '🔷', d: '자신과 주변 아군의 마나·기력을 50% 회복합니다' },
  { n: '표식', cd: 80, i: '❄', d: '커서 방향으로 눈덩이를 던져 적중 시 고정 피해를 입힙니다' },
];

export interface RuneTree {
  n: string;
  c: string;
  k: string[];
  r: string[][];
}

export const RUNES: RuneTree[] = [
  {
    n: '정밀',
    c: '#e6c35a',
    k: ['치명적 속도|as|.18', '정복자|ad|9', '집중 공격|ad|7', '기민한 발놀림|ms|.4'],
    r: [
      ['승전|hp|60', '생명력 흡수|hp|50', '침착|mp|60'],
      ['전설: 민첩함|as|.06', '전설: 인내|ar|6', '전설: 핏빛 계보|hp|70'],
      ['최후의 일격|ad|4', '체력차 극복|ad|4', '최후의 저항|ar|5'],
    ],
  },
  {
    n: '지배',
    c: '#e04848',
    k: ['감전|ad|8', '포식자|ms|.4', '어둠의 수확|ad|7', '칼날비|as|.15'],
    r: [
      ['비열한 한 방|ad|3', '피의 맛|hp|60', '돌발 일격|ad|4'],
      ['좀비 와드|ar|4', '유령 포로|hp|50', '눈알 수집가|ad|4'],
      ['보물 사냥꾼|hp|50', '영리한 사냥꾼|ms|.2', '끈질긴 사냥꾼|ms|.3'],
    ],
  },
  {
    n: '마법',
    c: '#9a7bff',
    k: ['콩콩이 소환|ad|6', '신비로운 유성|ad|8', '난입|ms|.5'],
    r: [
      ['마나순환 팔찌|mp|80', '절대 집중|ad|4', '주문 가속|as|.05'],
      ['초월|ms|.2', '깨어나는 기운|hp|60', '넘치는 마력|mp|60'],
      ['폭풍의 결집|ad|5', '마나 연료|mp|70', '불태우기|ad|4'],
    ],
  },
  {
    n: '결의',
    c: '#5cc46a',
    k: ['착취의 손아귀|hp|150', '여진|ar|12', '수호자|ar|10'],
    r: [
      ['뼈 방패|ar|6', '과잉 성장|hp|100', '생명력 증폭|hp|70'],
      ['재생 강화|hp|80', '불굴의 의지|ar|5', '방어막 폭발|hp|60'],
      ['끈질김|ar|6', '체력 보충|hp|90', '철벽 방어|ar|8'],
    ],
  },
  {
    n: '영감',
    c: '#4bc6e8',
    k: ['빙결 강화|ms|.3', '마법공학 대비|ad|6', '영감의 상|mp|80'],
    r: [
      ['비스킷 배달|hp|50', '시간 왜곡 물약|ms|.3', '마법공학 재생|hp|60'],
      ['마법의 신발|ms|.5', '우주적 통찰력|mp|60', '미래의 시장|hp|50'],
      ['삼위일체|ad|4', '자신감|hp|70', '치유 유도|hp|60'],
    ],
  },
];

export interface RuneProfile {
  p: number;
  k: number;
  r: number[];
  s: number;
  sel: [number, number][];
}

export function runeLabel(s: string): string {
  const [, k, v] = s.split('|');
  const map: Record<string, string> = {
    ad: '공격력', ar: '방어력', hp: '체력', mp: '마나', as: '공속', ms: '이속',
  };
  const val = k === 'as' ? `${Math.round(+v * 100)}%` : k === 'ms' ? `${Math.round(+v * 50)}` : v;
  return `${map[k]} +${val}`;
}

export function runeBonus(p: RuneProfile): Record<string, number> {
  const b: Record<string, number> = { ad: 0, ar: 0, hp: 0, mp: 0, as: 0, ms: 0 };
  const add = (s: string) => {
    const a = s.split('|');
    b[a[1]] += +a[2];
  };
  const P = RUNES[p.p];
  const S = RUNES[p.s];
  add(P.k[p.k]);
  p.r.forEach((i, r) => add(P.r[r][i]));
  p.sel.forEach(([r, i]) => add(S.r[r][i]));
  return b;
}

export function randomRuneProfile(): RuneProfile {
  const p = (Math.random() * 5) | 0;
  return { p, k: 0, r: [0, 1, 2], s: (p + 1 + ((Math.random() * 4) | 0)) % 5, sel: [[0, 0], [1, 1]] };
}

export const MS = [
  { hp: 340, ad: 8.5, ar: 0, as: 1.15, rg: 1.5 },
  { hp: 215, ad: 15, ar: 0, as: 0.64, rg: 7 },
  { hp: 600, ad: 26, ar: 0, as: 0.95, rg: 8 },
  { hp: 1180, ad: 62, ar: 22, as: 0.85, rg: 1.75 },
];

export interface MonsterDef {
  n: string;
  k?: string;
  hp: number;
  ad: number;
  g: number;
  x: number;
  r: number;
  col: number;
  rt: number;
  s: number;
  sp: number;
}

export type DragonElement = 'infernal' | 'mountain' | 'ocean' | 'cloud' | 'hextech' | 'chemtech';

export interface DragonElementDef {
  id: DragonElement;
  name: string;
  shortName: string;
  buffDesc: string;
  primary3d: number;
  wing3d: number;
  belly3d: number;
  glow3d: number;
  hex: string;
}

export const DRAGON_ELEMENTS: DragonElement[] = ['infernal', 'mountain', 'ocean', 'cloud', 'hextech', 'chemtech'];

export const DRAGON_DEFS: Record<DragonElement, DragonElementDef> = {
  infernal: {
    id: 'infernal',
    name: '화염의 드래곤',
    shortName: '화염',
    buffDesc: '공격력·주문력 +6%',
    primary3d: 0x991b1b,
    wing3d: 0xdc2626,
    belly3d: 0xf97316,
    glow3d: 0xfb923c,
    hex: '#f97316',
  },
  mountain: {
    id: 'mountain',
    name: '대지의 드래곤',
    shortName: '대지',
    buffDesc: '방어력·마법 저항력 +8%',
    primary3d: 0x78552b,
    wing3d: 0x9a6d38,
    belly3d: 0xd6b888,
    glow3d: 0xfbbf24,
    hex: '#eab308',
  },
  ocean: {
    id: 'ocean',
    name: '바다의 드래곤',
    shortName: '바다',
    buffDesc: '초당 잃은 체력 2.5% 재생',
    primary3d: 0x0f766e,
    wing3d: 0x14b8a6,
    belly3d: 0x99f6e4,
    glow3d: 0x2dd4bf,
    hex: '#14b8a6',
  },
  cloud: {
    id: 'cloud',
    name: '바람의 드래곤',
    shortName: '바람',
    buffDesc: '이동 속도 +6% · 궁극기 가속 +10',
    primary3d: 0x3b6fa0,
    wing3d: 0x60a5fa,
    belly3d: 0xe0f2fe,
    glow3d: 0x7dd3fc,
    hex: '#38bdf8',
  },
  hextech: {
    id: 'hextech',
    name: '마법공학 드래곤',
    shortName: '마법공학',
    buffDesc: '공격 속도 +7% · 스킬 가속 +8',
    primary3d: 0x1e40af,
    wing3d: 0x0284c7,
    belly3d: 0xbae6fd,
    glow3d: 0x38bdf8,
    hex: '#60a5fa',
  },
  chemtech: {
    id: 'chemtech',
    name: '화학공학 드래곤',
    shortName: '화학공학',
    buffDesc: '방어·강인함 +6% · 보호막/회복 +6%',
    primary3d: 0x3f6212,
    wing3d: 0x65a30d,
    belly3d: 0xd9f99d,
    glow3d: 0xa3e635,
    hex: '#84cc16',
  },
};

export type PingKind = 'ping' | 'danger' | 'retreat' | 'omw' | 'attack' | 'assist' | 'mia' | 'ward';

export interface PingDef {
  kind: PingKind;
  label: string;
  color: string;
  hex: number;
  sfx: 'ping_basic' | 'ping_danger' | 'ping_retreat' | 'ping_omw' | 'ping_attack' | 'ping_assist' | 'ping_mia' | 'ping_ward';
}

export const PING_DEFS: Record<PingKind, PingDef> = {
  ping: { kind: 'ping', label: '신호', color: '#38bdf8', hex: 0x38bdf8, sfx: 'ping_basic' },
  danger: { kind: 'danger', label: '위험', color: '#ef4444', hex: 0xef4444, sfx: 'ping_danger' },
  retreat: { kind: 'retreat', label: '후퇴', color: '#f59e0b', hex: 0xf59e0b, sfx: 'ping_retreat' },
  omw: { kind: 'omw', label: '가는 중', color: '#38bdf8', hex: 0x38bdf8, sfx: 'ping_omw' },
  attack: { kind: 'attack', label: '총공격', color: '#fb7185', hex: 0xfb7185, sfx: 'ping_attack' },
  assist: { kind: 'assist', label: '지원 요청', color: '#22c55e', hex: 0x22c55e, sfx: 'ping_assist' },
  mia: { kind: 'mia', label: '적 사라짐', color: '#facc15', hex: 0xfacc15, sfx: 'ping_mia' },
  ward: { kind: 'ward', label: '시야 필요', color: '#e879f9', hex: 0xe879f9, sfx: 'ping_ward' },
};

// Clockwise starting from top (-PI/2): danger, retreat, omw, attack, assist, mia, ward
export const PING_WHEEL_SECTORS: PingKind[] = ['danger', 'retreat', 'omw', 'attack', 'assist', 'mia', 'ward'];

export const MON: Record<string, MonsterDef> = {
  blue: { n: '파랑 파수꾼', hp: 1500, ad: 34, g: 100, x: 180, r: 1.7, col: 0x3a6ad8, rt: 135, s: 1.15, sp: 54 },
  red: { n: '붉은 덩굴정령', hp: 1400, ad: 36, g: 100, x: 180, r: 1.7, col: 0xc83a3a, rt: 135, s: 1.15, sp: 54 },
  gromp: { n: '그롬프', hp: 1120, ad: 40, g: 80, x: 150, r: 1.4, col: 0x4a9a3a, rt: 135, s: 1.05, sp: 54 },
  wolf: { n: '어스름 늑대', hp: 1020, ad: 25, g: 70, x: 110, r: 1.1, col: 0x5c527a, rt: 135, s: 1.05, sp: 54 },
  wolfS: { n: '새끼 늑대', hp: 320, ad: 12, g: 25, x: 35, r: 0.7, col: 0xb87324, rt: 135, s: 0.72, sp: 54 },
  raptor: { n: '칼날부리', hp: 780, ad: 26, g: 60, x: 100, r: 1, col: 0xe0703a, rt: 135, s: 1, sp: 54 },
  raptorS: { n: '새끼 칼날부리', k: 'raptor', hp: 250, ad: 11, g: 25, x: 35, r: 0.7, col: 0xe0703a, rt: 135, s: 0.58, sp: 54 },
  krug: { n: '돌거북', hp: 1160, ad: 30, g: 70, x: 120, r: 1.3, col: 0xb59a6a, rt: 135, s: 1, sp: 54 },
  krugS: { n: '새끼 돌거북', k: 'krug', hp: 360, ad: 14, g: 30, x: 45, r: 0.8, col: 0xb59a6a, rt: 135, s: 0.62, sp: 54 },
  crab: { n: '바위게', hp: 950, ad: 0, g: 70, x: 140, r: 1.2, col: 0x227a6e, rt: 150, s: 1.05, sp: 175 },
  dragon: { n: '드래곤', hp: 4600, ad: 64, g: 200, x: 400, r: 2.8, col: 0xd8742a, rt: 300, s: 1.52, sp: 300 },
};

export const CAMPS: [string, number, number, string[]?][] = [
  // Blue Top Jungle (Gromp outer near Top, Blue central pit, Murk Wolves inner toward Base/Mid)
  ['gromp', -37.0 * MAP_SCALE, -10.5 * MAP_SCALE],
  ['blue', -25.5 * MAP_SCALE, -5.5 * MAP_SCALE],
  ['wolf', -31.5 * MAP_SCALE, 11.5 * MAP_SCALE, ['wolfS', 'wolfS']],
  // Blue Bot Jungle (Raptors near Mid, Red central pit, Krugs outer near Bot)
  ['raptor', -2.0 * MAP_SCALE, 23.0 * MAP_SCALE, ['raptorS', 'raptorS']],
  ['red', 2.0 * MAP_SCALE, 31.0 * MAP_SCALE],
  ['krug', 14.0 * MAP_SCALE, 36.8 * MAP_SCALE, ['krugS', 'krugS']],
  // Red Bot Jungle (mirrored: Gromp outer near Bot, Blue central pit, Wolves inner toward Red Base/Mid)
  ['gromp', 37.0 * MAP_SCALE, 10.5 * MAP_SCALE],
  ['blue', 25.5 * MAP_SCALE, 5.5 * MAP_SCALE],
  ['wolf', 31.5 * MAP_SCALE, -11.5 * MAP_SCALE, ['wolfS', 'wolfS']],
  // Red Top Jungle (mirrored: Raptors near Mid, Red central pit, Krugs outer near Top)
  ['raptor', 2.0 * MAP_SCALE, -23.0 * MAP_SCALE, ['raptorS', 'raptorS']],
  ['red', -2.0 * MAP_SCALE, -31.0 * MAP_SCALE],
  ['krug', -14.0 * MAP_SCALE, -36.8 * MAP_SCALE, ['krugS', 'krugS']],
  // River Objectives (Scuttle Crabs spawn at 2:55 = 175s; Dragon Pit at Bot river bay spawns at 5:00 = 300s)
  ['crab', -19.5 * MAP_SCALE, -23.0 * MAP_SCALE],
  ['crab', 23.0 * MAP_SCALE, 19.5 * MAP_SCALE],
  ['dragon', 18.8 * MAP_SCALE, 27.6 * MAP_SCALE],
];

export class AudioSystem {
  vol = 0.6;
  ctx: AudioContext | null = null;
  mg: GainNode | null = null;
  l: Record<string, number> = {};
  bi: number | undefined;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.mg = this.ctx.createGain();
      this.mg.gain.value = this.vol;
      this.mg.connect(this.ctx.destination);
    } catch {
      // ignore audio unavailable
    }
  }

  setVol(v: number) {
    this.vol = v;
    if (this.mg) this.mg.gain.value = v;
  }

  tone(f: number, d: number, ty: OscillatorType = 'sine', v = 0.2, sl = 0, dl = 0) {
    if (!this.ctx || !this.mg) return;
    const c = this.ctx;
    const t = c.currentTime + dl;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = ty;
    o.frequency.setValueAtTime(f, t);
    if (sl) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + sl), t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g);
    g.connect(this.mg);
    o.start(t);
    o.stop(t + d + 0.02);
  }

  noise(d: number, v = 0.2, bpFreq = 0, dl = 0) {
    if (!this.ctx || !this.mg) return;
    const c = this.ctx;
    const n = Math.max(1, (c.sampleRate * d) | 0);
    const b = c.createBuffer(1, n, c.sampleRate);
    const a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource();
    const g = c.createGain();
    const t = c.currentTime + dl;
    s.buffer = b;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    if (bpFreq > 0) {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(bpFreq, t);
      f.Q.value = 1.8;
      s.connect(f);
      f.connect(g);
    } else {
      s.connect(g);
    }
    g.connect(this.mg);
    s.start(t);
  }

  sfx(n: string) {
    if (!this.ctx) return;
    const t = performance.now();
    if (t - (this.l[n] || 0) < 42) return;
    this.l[n] = t;
    switch (n) {
      case 'atk':
        this.noise(0.08, 0.14);
        break;
      case 'katana':
        this.noise(0.11, 0.16, 2600);
        this.tone(1380, 0.09, 'triangle', 0.09, -680);
        break;
      case 'crit':
        this.noise(0.14, 0.22, 3400);
        this.tone(1750, 0.14, 'sawtooth', 0.11, -900);
        this.tone(240, 0.12, 'sine', 0.18, -140);
        break;
      case 'qThrust':
        this.noise(0.15, 0.2, 2200);
        this.tone(920, 0.16, 'sawtooth', 0.11, -550);
        this.tone(360, 0.18, 'sine', 0.12, 220);
        break;
      case 'q3':
        this.noise(0.55, 0.26, 900);
        this.tone(260, 0.45, 'sawtooth', 0.14, 520);
        this.tone(620, 0.4, 'sine', 0.12, -260, 0.06);
        break;
      case 'windwall':
        this.noise(0.55, 0.24, 1400);
        this.tone(420, 0.35, 'sine', 0.15, -180);
        this.tone(860, 0.28, 'triangle', 0.09, 280);
        break;
      case 'deflect':
        this.noise(0.12, 0.16, 3000);
        this.tone(1120, 0.14, 'sine', 0.12, -450);
        break;
      case 'eDash':
        this.noise(0.16, 0.18, 1900);
        this.tone(540, 0.15, 'triangle', 0.12, 420);
        break;
      case 'rBreath':
        this.noise(0.22, 0.22, 2400);
        this.tone(880, 0.18, 'sawtooth', 0.12, 440);
        this.tone(1320, 0.14, 'triangle', 0.12, -400, 0.18);
        this.tone(1480, 0.14, 'triangle', 0.12, -450, 0.42);
        this.tone(1680, 0.18, 'sawtooth', 0.14, -600, 0.7);
        break;
      case 'rSlam':
        this.noise(0.45, 0.34, 480);
        this.tone(140, 0.55, 'sawtooth', 0.24, -85);
        this.tone(520, 0.35, 'sine', 0.16, -340);
        break;
      case 'airborne':
        this.noise(0.16, 0.18, 1200);
        this.tone(320, 0.22, 'sine', 0.14, 340);
        break;
      case 'yoneAzakana':
        this.noise(0.14, 0.2, 1800);
        this.tone(420, 0.14, 'sawtooth', 0.14, -220);
        this.tone(180, 0.14, 'triangle', 0.12, -80);
        break;
      case 'yoneQ3':
        this.noise(0.32, 0.24, 1500);
        this.tone(310, 0.35, 'sawtooth', 0.16, 480);
        this.tone(680, 0.28, 'sine', 0.12, -240, 0.05);
        break;
      case 'yoneW':
        this.noise(0.24, 0.24, 1400);
        this.tone(240, 0.26, 'sawtooth', 0.18, -110);
        this.tone(560, 0.22, 'triangle', 0.12, 180);
        break;
      case 'yoneE':
        this.noise(0.2, 0.2, 2100);
        this.tone(380, 0.22, 'sine', 0.16, 440);
        this.tone(190, 0.25, 'triangle', 0.12, -60);
        break;
      case 'yoneESnap':
        this.noise(0.24, 0.26, 2800);
        this.tone(720, 0.22, 'sawtooth', 0.16, -480);
        this.tone(150, 0.28, 'sine', 0.2, -90, 0.06);
        break;
      case 'yoneR':
        this.noise(0.42, 0.3, 1800);
        this.tone(190, 0.45, 'sawtooth', 0.22, 620);
        this.tone(920, 0.3, 'triangle', 0.14, -460, 0.25);
        this.tone(140, 0.4, 'sine', 0.24, -75, 0.35);
        break;
      case 'dianaP':
        this.noise(0.14, 0.16, 2600);
        this.tone(740, 0.2, 'sine', 0.14, 320);
        this.tone(1120, 0.18, 'triangle', 0.1, -240, 0.04);
        break;
      case 'dianaQ':
        this.noise(0.18, 0.16, 2200);
        this.tone(520, 0.24, 'sine', 0.15, 380);
        this.tone(980, 0.22, 'triangle', 0.1, 220, 0.03);
        break;
      case 'dianaW':
        this.tone(440, 0.25, 'sine', 0.16, 260);
        this.tone(660, 0.28, 'triangle', 0.12, 330, 0.05);
        break;
      case 'dianaOrb':
        this.tone(920, 0.12, 'sine', 0.14, 420);
        this.noise(0.08, 0.1, 3200);
        break;
      case 'dianaE':
        this.noise(0.16, 0.18, 2500);
        this.tone(620, 0.16, 'triangle', 0.14, 480);
        break;
      case 'dianaR':
        this.noise(0.38, 0.26, 1200);
        this.tone(240, 0.4, 'sine', 0.2, 420);
        this.tone(880, 0.45, 'triangle', 0.14, -420, 0.35);
        this.tone(130, 0.5, 'sawtooth', 0.22, -70, 0.65);
        break;
      case 'pykeQ':
        this.noise(0.18, 0.2, 1600);
        this.tone(420, 0.2, 'sawtooth', 0.14, 520);
        this.tone(920, 0.12, 'triangle', 0.1, -300, 0.05);
        break;
      case 'pykeHook':
        this.noise(0.16, 0.24, 2900);
        this.tone(240, 0.22, 'sawtooth', 0.18, -120);
        this.tone(1180, 0.15, 'triangle', 0.12, -480);
        break;
      case 'pykeW':
        this.noise(0.36, 0.24, 640);
        this.tone(175, 0.45, 'sine', 0.18, -75);
        this.tone(360, 0.3, 'triangle', 0.08, -160, 0.08);
        break;
      case 'pykeE':
        this.noise(0.2, 0.22, 1200);
        this.tone(320, 0.25, 'sine', 0.16, 280);
        this.tone(640, 0.2, 'triangle', 0.1, -240, 0.05);
        break;
      case 'pykeStun':
        this.noise(0.22, 0.28, 2200);
        this.tone(190, 0.28, 'sawtooth', 0.2, -110);
        this.tone(780, 0.18, 'square', 0.1, -360);
        break;
      case 'pykeR':
        this.noise(0.32, 0.26, 1500);
        this.tone(180, 0.36, 'sawtooth', 0.22, -90);
        this.tone(540, 0.28, 'triangle', 0.14, -260, 0.06);
        break;
      case 'pykeExec':
        this.noise(0.4, 0.34, 900);
        this.tone(110, 0.48, 'sawtooth', 0.28, -55);
        this.tone(620, 0.22, 'triangle', 0.18, 420);
        this.tone(1240, 0.3, 'sine', 0.18, 220, 0.08);
        break;
      case 'akaliQ':
        this.noise(0.11, 0.2, 3400);
        this.tone(720, 0.1, 'triangle', 0.14, -360);
        this.tone(1180, 0.07, 'sine', 0.09, -450, 0.02);
        break;
      case 'akaliW':
        this.noise(0.36, 0.24, 950);
        this.tone(240, 0.38, 'sine', 0.16, -95);
        this.tone(480, 0.25, 'triangle', 0.08, -180, 0.05);
        break;
      case 'akaliE':
        this.noise(0.14, 0.18, 2900);
        this.tone(520, 0.14, 'triangle', 0.14, 340);
        this.tone(980, 0.09, 'sine', 0.1, -280, 0.03);
        break;
      case 'akaliE2':
        this.noise(0.2, 0.24, 2400);
        this.tone(360, 0.2, 'sawtooth', 0.18, 420);
        this.tone(860, 0.16, 'triangle', 0.12, -320, 0.04);
        break;
      case 'akaliR1':
        this.noise(0.22, 0.26, 2000);
        this.tone(280, 0.24, 'sawtooth', 0.2, 320);
        this.tone(680, 0.18, 'triangle', 0.12, -260, 0.04);
        break;
      case 'akaliR2':
        this.noise(0.3, 0.32, 2600);
        this.tone(170, 0.32, 'sawtooth', 0.26, 520);
        this.tone(920, 0.22, 'square', 0.14, -460, 0.04);
        break;
      case 'akaliPassive':
        this.noise(0.14, 0.16, 3600);
        this.tone(540, 0.15, 'triangle', 0.15, 280);
        this.tone(1080, 0.14, 'sine', 0.12, -160, 0.03);
        break;
      case 'mordeMace':
        this.noise(0.18, 0.24, 680);
        this.tone(110, 0.22, 'sawtooth', 0.2, -45);
        this.tone(260, 0.14, 'triangle', 0.1, -120);
        break;
      case 'mordeQ':
        this.noise(0.32, 0.34, 820);
        this.tone(92, 0.42, 'sawtooth', 0.28, -42);
        this.tone(185, 0.28, 'square', 0.16, -90, 0.03);
        this.tone(420, 0.18, 'triangle', 0.1, -220, 0.05);
        break;
      case 'mordeW':
        this.noise(0.28, 0.22, 1100);
        this.tone(150, 0.34, 'sine', 0.2, 160);
        this.tone(330, 0.28, 'triangle', 0.12, 120, 0.04);
        break;
      case 'mordeWHeal':
        this.tone(360, 0.22, 'sine', 0.18, 260);
        this.tone(540, 0.26, 'triangle', 0.12, 180, 0.05);
        break;
      case 'mordeE':
        this.noise(0.34, 0.26, 740);
        this.tone(125, 0.38, 'sawtooth', 0.2, -55);
        this.tone(460, 0.24, 'triangle', 0.12, -240, 0.06);
        break;
      case 'mordeR':
        this.noise(0.55, 0.38, 620);
        this.tone(72, 0.72, 'sawtooth', 0.3, -24);
        this.tone(144, 0.6, 'square', 0.16, -45, 0.05);
        this.tone(380, 0.45, 'sine', 0.14, -180, 0.1);
        break;
      case 'voliP':
        this.noise(0.11, 0.14, 2400);
        this.tone(720, 0.12, 'sawtooth', 0.1, 480);
        this.tone(1140, 0.1, 'triangle', 0.09, -320, 0.03);
        break;
      case 'voliQ':
        this.noise(0.22, 0.22, 950);
        this.tone(140, 0.28, 'sawtooth', 0.22, 190);
        this.tone(260, 0.22, 'triangle', 0.16, 220, 0.04);
        break;
      case 'voliQHit':
        this.noise(0.25, 0.28, 1200);
        this.tone(110, 0.28, 'sawtooth', 0.26, -60);
        this.tone(540, 0.18, 'square', 0.15, -240, 0.02);
        break;
      case 'voliW':
        this.noise(0.18, 0.22, 1600);
        this.tone(210, 0.2, 'sawtooth', 0.22, -110);
        this.tone(390, 0.16, 'triangle', 0.16, -160, 0.03);
        break;
      case 'voliWHeal':
        this.noise(0.22, 0.24, 1400);
        this.tone(160, 0.24, 'sawtooth', 0.24, -75);
        this.tone(440, 0.26, 'sine', 0.18, 220, 0.04);
        break;
      case 'voliE':
        this.noise(0.32, 0.2, 1800);
        this.tone(420, 0.45, 'sine', 0.16, 360);
        this.tone(660, 0.35, 'triangle', 0.1, 440, 0.08);
        break;
      case 'voliEDetonate':
        this.noise(0.42, 0.34, 1500);
        this.tone(130, 0.46, 'sawtooth', 0.28, -80);
        this.tone(860, 0.26, 'square', 0.14, -520, 0.02);
        break;
      case 'voliR':
        this.noise(0.65, 0.4, 520);
        this.tone(82, 0.72, 'sawtooth', 0.32, -36);
        this.tone(164, 0.56, 'square', 0.18, -70, 0.04);
        this.tone(520, 0.38, 'triangle', 0.14, -300, 0.08);
        break;
      case 'towerDisabled':
        this.noise(0.35, 0.26, 1750);
        this.tone(520, 0.36, 'sawtooth', 0.2, -390);
        this.tone(260, 0.42, 'sine', 0.16, -180, 0.05);
        break;
      case 'q:garen':
      case 'q':
        this.tone(600, 0.25, 'sawtooth', 0.12, -400);
        break;
      case 'w':
        this.tone(300, 0.4, 'sine', 0.2, 400);
        break;
      case 'e':
        this.noise(0.2, 0.2);
        this.tone(200, 0.2, 'square', 0.1, 300);
        break;
      case 'r':
        this.tone(120, 0.9, 'sawtooth', 0.2, -60);
        break;
      case 'hit':
        this.tone(160, 0.08, 'square', 0.1, -80);
        break;
      case 'tower':
        this.tone(900, 0.15, 'triangle', 0.12, -500);
        break;
      case 'boom':
        this.noise(0.5, 0.3);
        this.tone(90, 0.5, 'sawtooth', 0.2, -50);
        break;
      case 'gold':
        this.tone(880, 0.08, 'sine', 0.15);
        this.tone(1320, 0.12, 'sine', 0.15, 0, 0.07);
        break;
      case 'click':
        this.tone(500, 0.05, 'square', 0.08);
        break;
      case 'lockIn':
        this.noise(0.18, 0.16, 1800);
        this.tone(220, 0.32, 'triangle', 0.22, -60);
        this.tone(587.3, 0.28, 'sine', 0.18, 220, 0.02);
        this.tone(880, 0.35, 'triangle', 0.15, 0, 0.07);
        break;
      case 'kill':
        this.tone(523.25, 0.18, 'triangle', 0.18);
        this.tone(659.25, 0.22, 'triangle', 0.18, 0, 0.08);
        this.tone(783.99, 0.3, 'sine', 0.16, 0, 0.16);
        break;
      case 'multiKill':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.26, 'triangle', 0.2, 0, i * 0.08));
        break;
      case 'minionSpawn':
        this.tone(440, 0.22, 'triangle', 0.14);
        this.tone(554.37, 0.28, 'sine', 0.12, 0, 0.1);
        this.tone(659.25, 0.36, 'triangle', 0.14, 0, 0.2);
        break;
      case 'shutdown':
        this.noise(0.18, 0.16, 2200);
        this.tone(659.25, 0.16, 'triangle', 0.2);
        this.tone(880, 0.22, 'sine', 0.2, 0, 0.09);
        this.tone(1174.66, 0.32, 'triangle', 0.18, 0, 0.18);
        break;
      case 'inhibDown':
        this.noise(0.65, 0.32, 600);
        this.tone(110, 0.6, 'sawtooth', 0.24, -45);
        this.tone(440, 0.35, 'triangle', 0.16, -220, 0.1);
        break;
      case 'recallStart':
        this.tone(330, 0.25, 'sine', 0.12, 220);
        this.tone(660, 0.35, 'triangle', 0.08, 330, 0.08);
        break;
      case 'recallDone':
        this.tone(523.25, 0.18, 'sine', 0.15);
        this.tone(783.99, 0.26, 'triangle', 0.14, 120, 0.06);
        this.tone(1046.5, 0.34, 'sine', 0.12, 0, 0.14);
        break;
      case 'dragonSpawn':
        this.noise(0.5, 0.24, 380);
        this.tone(110, 0.7, 'sawtooth', 0.22, -35);
        this.tone(220, 0.55, 'triangle', 0.16, 110, 0.1);
        this.tone(440, 0.45, 'sine', 0.12, 0, 0.22);
        break;
      case 'dragonSlay':
        this.noise(0.45, 0.24, 620);
        [392, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.18, 0, i * 0.07));
        break;
      case 'emote':
        this.tone(660, 0.12, 'triangle', 0.14, 180);
        this.tone(990, 0.18, 'sine', 0.14, 240, 0.06);
        break;
      case 'ping_basic':
        this.tone(740, 0.14, 'sine', 0.16, 220);
        this.tone(1110, 0.18, 'triangle', 0.11, 0, 0.05);
        break;
      case 'ping_danger':
        this.tone(620, 0.1, 'sawtooth', 0.15, -180);
        this.tone(620, 0.12, 'sawtooth', 0.15, -220, 0.11);
        break;
      case 'ping_retreat':
        this.tone(540, 0.1, 'triangle', 0.14, -140);
        this.tone(420, 0.13, 'sine', 0.13, -100, 0.08);
        break;
      case 'ping_omw':
        this.tone(587.3, 0.12, 'triangle', 0.15, 290);
        this.tone(880, 0.16, 'sine', 0.14, 0, 0.08);
        break;
      case 'ping_assist':
        this.tone(659.25, 0.14, 'sine', 0.15, 110);
        this.tone(880, 0.18, 'triangle', 0.13, 140, 0.08);
        break;
      case 'ping_mia':
        this.tone(520, 0.14, 'sine', 0.14, 260);
        this.tone(780, 0.16, 'sine', 0.12, -160, 0.09);
        break;
      case 'ping_attack':
        this.noise(0.08, 0.14, 2400);
        this.tone(440, 0.14, 'sawtooth', 0.15, 340);
        break;
      case 'ping_ward':
        this.tone(840, 0.16, 'sine', 0.13, 320);
        break;
      case 'nexusImplode':
        this.noise(0.95, 0.22, 420);
        this.tone(110, 1.05, 'sawtooth', 0.2, 220);
        this.tone(330, 0.95, 'sine', 0.16, 440, 0.12);
        this.tone(660, 0.75, 'triangle', 0.1, 320, 0.35);
        break;
      case 'nexusExplode':
        this.noise(1.15, 0.42, 320);
        this.noise(0.55, 0.28, 2200, 0.04);
        this.tone(140, 1.1, 'sawtooth', 0.34, -95);
        this.tone(72, 1.25, 'sine', 0.36, -40);
        this.tone(920, 0.42, 'triangle', 0.18, -560, 0.03);
        break;
      case 'win':
        [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) =>
          this.tone(f, i >= 5 ? 0.85 : 0.38, i % 2 ? 'sawtooth' : 'triangle', i >= 5 ? 0.22 : 0.17, 0, i * 0.11),
        );
        this.tone(523, 1.1, 'sine', 0.16, 0, 0.65);
        break;
      case 'lose':
        [392, 349, 311, 262, 196].forEach((f, i) =>
          this.tone(f, i === 4 ? 0.95 : 0.42, 'sawtooth', 0.14, -18, i * 0.19),
        );
        break;
      case 'zacQ':
        this.noise(0.14, 0.14, 980);
        this.tone(240, 0.18, 'sine', 0.18, 220);
        this.tone(420, 0.14, 'triangle', 0.12, 140, 0.03);
        break;
      case 'zacQSlam':
        this.noise(0.24, 0.22, 650);
        this.tone(180, 0.25, 'triangle', 0.24, -90);
        this.tone(360, 0.18, 'sine', 0.16, -180, 0.02);
        break;
      case 'zacW':
        this.noise(0.2, 0.2, 1100);
        this.tone(290, 0.2, 'sawtooth', 0.18, 180);
        this.tone(170, 0.18, 'sine', 0.18, -70, 0.04);
        break;
      case 'zacECharge':
        this.tone(160, 0.28, 'sine', 0.18, 280);
        this.tone(260, 0.22, 'triangle', 0.12, 340, 0.04);
        break;
      case 'zacELand':
        this.noise(0.36, 0.28, 520);
        this.tone(120, 0.36, 'sawtooth', 0.24, -65);
        this.tone(240, 0.24, 'triangle', 0.18, -110, 0.04);
        break;
      case 'zacR':
        this.noise(0.18, 0.18, 760);
        this.tone(210, 0.24, 'triangle', 0.22, 140);
        this.tone(140, 0.22, 'sine', 0.2, -55, 0.05);
        break;
      case 'zacBlob':
        this.tone(520, 0.12, 'sine', 0.14, 240);
        this.tone(760, 0.1, 'triangle', 0.1, 120, 0.04);
        break;
      case 'zacRevive':
        this.noise(0.32, 0.2, 820);
        [240, 320, 440, 620].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.16, 120, i * 0.07));
        break;
      case 'petProc':
        this.tone(680, 0.1, 'sine', 0.09, 180);
        this.tone(940, 0.12, 'triangle', 0.07, 90, 0.03);
        break;
      case 'hecQ':
        this.noise(0.16, 0.18, 2200);
        this.tone(420, 0.16, 'sawtooth', 0.14, 240);
        this.tone(240, 0.14, 'triangle', 0.14, -90, 0.02);
        break;
      case 'hecW':
        this.noise(0.32, 0.16, 720);
        this.tone(180, 0.36, 'sawtooth', 0.14, 90);
        this.tone(360, 0.28, 'sine', 0.13, -120, 0.06);
        break;
      case 'hecE':
        this.noise(0.24, 0.18, 1200);
        this.tone(260, 0.28, 'triangle', 0.18, 320);
        this.tone(140, 0.14, 'sine', 0.16, -40, 0.06);
        break;
      case 'hecEHit':
        this.noise(0.32, 0.28, 860);
        this.tone(110, 0.32, 'sawtooth', 0.26, -65);
        this.tone(480, 0.18, 'triangle', 0.18, -260, 0.02);
        break;
      case 'hecR':
        this.noise(0.55, 0.28, 950);
        this.tone(150, 0.55, 'sawtooth', 0.24, 180);
        this.tone(300, 0.45, 'triangle', 0.18, 240, 0.06);
        this.tone(620, 0.38, 'sine', 0.12, -280, 0.14);
        break;
      case 'dariusQ':
        this.noise(0.24, 0.24, 1650);
        this.tone(240, 0.22, 'sawtooth', 0.2, 160);
        this.tone(130, 0.26, 'triangle', 0.18, -55, 0.04);
        break;
      case 'dariusW':
        this.noise(0.18, 0.24, 980);
        this.tone(150, 0.24, 'sawtooth', 0.26, -85);
        this.tone(360, 0.14, 'square', 0.12, -160, 0.02);
        break;
      case 'dariusE':
        this.noise(0.26, 0.22, 1400);
        this.tone(320, 0.22, 'triangle', 0.18, -190);
        this.tone(160, 0.25, 'sawtooth', 0.18, 90, 0.04);
        break;
      case 'dariusR':
        this.noise(0.52, 0.38, 640);
        this.tone(95, 0.55, 'sawtooth', 0.34, -48);
        this.tone(190, 0.44, 'square', 0.22, -110, 0.04);
        this.tone(540, 0.28, 'triangle', 0.18, -320, 0.06);
        break;
      case 'dariusMight':
        this.noise(0.32, 0.24, 1150);
        this.tone(140, 0.42, 'sawtooth', 0.24, 220);
        this.tone(280, 0.36, 'triangle', 0.18, 260, 0.05);
        break;
      case 'panthQThrust':
        this.noise(0.14, 0.2, 2400);
        this.tone(520, 0.14, 'sawtooth', 0.16, -260);
        this.tone(780, 0.12, 'triangle', 0.14, -220, 0.02);
        break;
      case 'panthQThrow':
        this.noise(0.22, 0.22, 2600);
        this.tone(680, 0.22, 'sawtooth', 0.18, -320);
        this.tone(340, 0.18, 'sine', 0.14, 180, 0.03);
        break;
      case 'panthW':
        this.noise(0.2, 0.26, 980);
        this.tone(180, 0.2, 'square', 0.2, -90);
        this.tone(420, 0.16, 'triangle', 0.16, -180, 0.02);
        break;
      case 'panthE':
        this.noise(0.16, 0.15, 1900);
        this.tone(360, 0.14, 'sawtooth', 0.12, -120);
        break;
      case 'panthESlam':
        this.noise(0.28, 0.3, 900);
        this.tone(140, 0.28, 'sawtooth', 0.26, -75);
        this.tone(480, 0.16, 'triangle', 0.16, -210, 0.02);
        break;
      case 'panthBlock':
        this.tone(920, 0.1, 'triangle', 0.18, -160);
        this.tone(1320, 0.09, 'sine', 0.14, -200, 0.02);
        break;
      case 'panthRCharge':
        this.noise(0.45, 0.24, 1200);
        this.tone(190, 0.55, 'sawtooth', 0.18, 340);
        this.tone(380, 0.5, 'sine', 0.14, 420, 0.06);
        break;
      case 'panthRLand':
        this.noise(0.62, 0.42, 720);
        this.tone(85, 0.65, 'sawtooth', 0.36, -48);
        this.tone(240, 0.48, 'square', 0.22, -160, 0.02);
        this.tone(640, 0.35, 'triangle', 0.18, -380, 0.05);
        break;
      case 'settPunchL':
        this.noise(0.11, 0.18, 1750);
        this.tone(210, 0.12, 'triangle', 0.22, -110);
        break;
      case 'settPunchR':
        this.noise(0.15, 0.26, 1280);
        this.tone(145, 0.17, 'sawtooth', 0.28, -85);
        this.tone(290, 0.13, 'square', 0.14, -140, 0.015);
        break;
      case 'settQ':
        this.noise(0.14, 0.2, 2200);
        this.tone(320, 0.18, 'sawtooth', 0.18, 220);
        this.tone(640, 0.14, 'triangle', 0.15, 160, 0.02);
        break;
      case 'settWCharge':
        this.noise(0.55, 0.22, 950);
        this.tone(120, 0.65, 'sawtooth', 0.22, 280);
        this.tone(240, 0.58, 'sine', 0.16, 420, 0.08);
        break;
      case 'settWBlast':
        this.noise(0.42, 0.38, 860);
        this.tone(92, 0.48, 'sawtooth', 0.36, -54);
        this.tone(520, 0.26, 'triangle', 0.24, -310, 0.01);
        this.tone(980, 0.18, 'sine', 0.14, -460, 0.02);
        break;
      case 'settE':
        this.noise(0.24, 0.28, 1300);
        this.tone(160, 0.22, 'square', 0.24, -95);
        this.tone(420, 0.14, 'triangle', 0.18, -220, 0.03);
        break;
      case 'settRGrab':
        this.noise(0.28, 0.25, 1450);
        this.tone(175, 0.34, 'sawtooth', 0.26, 260);
        this.tone(350, 0.32, 'triangle', 0.16, 240, 0.04);
        break;
      case 'settRLand':
        this.noise(0.68, 0.46, 620);
        this.tone(72, 0.68, 'sawtooth', 0.4, -42);
        this.tone(185, 0.45, 'square', 0.28, -120, 0.02);
        this.tone(440, 0.32, 'triangle', 0.2, -280, 0.04);
        break;
      case 'mfShot':
        this.noise(0.08, 0.16, 2600);
        this.tone(360, 0.1, 'sawtooth', 0.18, -220);
        this.tone(780, 0.06, 'triangle', 0.1, -380, 0.01);
        break;
      case 'mfQBounce':
        this.noise(0.11, 0.2, 3100);
        this.tone(540, 0.12, 'triangle', 0.18, 320);
        this.tone(980, 0.14, 'sine', 0.14, -240, 0.04);
        break;
      case 'mfW':
        this.tone(440, 0.14, 'triangle', 0.16, 260);
        this.tone(660, 0.18, 'sine', 0.14, 340, 0.05);
        this.tone(990, 0.16, 'sine', 0.1, 180, 0.1);
        break;
      case 'mfE':
        this.noise(0.42, 0.22, 3600);
        this.tone(820, 0.16, 'sine', 0.12, -320);
        this.tone(520, 0.24, 'triangle', 0.1, -180, 0.08);
        break;
      case 'mfR':
        this.noise(0.16, 0.22, 2900);
        this.tone(240, 0.14, 'sawtooth', 0.2, -130);
        this.tone(480, 0.12, 'square', 0.12, -260, 0.02);
        break;
      case 'lbQ':
        this.noise(0.09, 0.12, 3100);
        this.tone(660, 0.16, 'sine', 0.15, 420);
        this.tone(990, 0.14, 'triangle', 0.12, 280, 0.03);
        break;
      case 'lbQPop':
        this.noise(0.16, 0.22, 2800);
        this.tone(480, 0.14, 'sawtooth', 0.16, 620);
        this.tone(1180, 0.2, 'sine', 0.18, -320, 0.02);
        break;
      case 'lbW':
        this.noise(0.22, 0.2, 2200);
        this.tone(320, 0.2, 'triangle', 0.18, 480);
        this.tone(760, 0.18, 'sine', 0.14, -220, 0.03);
        break;
      case 'lbE':
        this.noise(0.14, 0.16, 2600);
        this.tone(520, 0.16, 'sawtooth', 0.13, 310);
        this.tone(860, 0.14, 'triangle', 0.12, -180, 0.02);
        break;
      case 'lbESnap':
        this.noise(0.22, 0.24, 2400);
        this.tone(260, 0.22, 'sawtooth', 0.2, 540);
        this.tone(1040, 0.18, 'sine', 0.16, -340, 0.03);
        break;
      case 'lbClone':
        this.noise(0.28, 0.18, 1800);
        this.tone(440, 0.26, 'sine', 0.15, 340);
        this.tone(880, 0.22, 'triangle', 0.12, -240, 0.05);
        break;
      case 'lucianShot':
        this.noise(0.06, 0.14, 3400);
        this.tone(480, 0.09, 'triangle', 0.16, -280);
        this.tone(920, 0.07, 'sine', 0.12, -360, 0.01);
        break;
      case 'lucianDouble':
        this.noise(0.08, 0.16, 3800);
        this.tone(620, 0.1, 'triangle', 0.16, -300);
        this.tone(1140, 0.09, 'sine', 0.14, -420, 0.03);
        break;
      case 'lucianQ':
        this.noise(0.18, 0.24, 3600);
        this.tone(420, 0.2, 'sawtooth', 0.18, 720);
        this.tone(1280, 0.22, 'sine', 0.18, -520, 0.06);
        break;
      case 'lucianW':
        this.noise(0.14, 0.18, 2800);
        this.tone(540, 0.16, 'sine', 0.16, 360);
        this.tone(980, 0.18, 'triangle', 0.14, -220, 0.04);
        break;
      case 'lucianE':
        this.noise(0.12, 0.15, 2200);
        this.tone(360, 0.13, 'triangle', 0.14, 480);
        this.tone(720, 0.11, 'sine', 0.1, 240, 0.02);
        break;
      case 'lucianR':
        this.noise(0.09, 0.16, 3600);
        this.tone(420, 0.08, 'sawtooth', 0.14, -220);
        this.tone(860, 0.07, 'sine', 0.12, -340, 0.01);
        break;
      case 'yiSlash':
        this.noise(0.09, 0.16, 4200);
        this.tone(540, 0.09, 'sawtooth', 0.15, 620);
        this.tone(1120, 0.07, 'triangle', 0.12, -360, 0.015);
        break;
      case 'yiDouble':
        this.noise(0.11, 0.2, 4800);
        this.tone(680, 0.08, 'triangle', 0.18, 760);
        this.tone(1340, 0.1, 'sine', 0.16, 520, 0.05);
        break;
      case 'yiQ':
        this.noise(0.18, 0.24, 5200);
        this.tone(480, 0.14, 'sawtooth', 0.18, 1200);
        this.tone(1480, 0.16, 'sine', 0.16, -420, 0.03);
        break;
      case 'yiQHit':
        this.noise(0.08, 0.18, 4600);
        this.tone(820, 0.08, 'triangle', 0.16, 920);
        this.tone(1620, 0.07, 'sine', 0.12, -300, 0.01);
        break;
      case 'yiW':
        this.tone(330, 0.28, 'sine', 0.18, 165);
        this.tone(660, 0.34, 'triangle', 0.12, 220, 0.04);
        this.tone(990, 0.38, 'sine', 0.09, 110, 0.08);
        break;
      case 'yiE':
        this.noise(0.14, 0.2, 3800);
        this.tone(520, 0.18, 'sawtooth', 0.18, 860);
        this.tone(1040, 0.2, 'sine', 0.16, 420, 0.04);
        break;
      case 'yiR':
        this.noise(0.32, 0.32, 2800);
        this.tone(240, 0.28, 'sawtooth', 0.26, 780);
        this.tone(480, 0.32, 'triangle', 0.22, 640, 0.04);
        this.tone(960, 0.36, 'sine', 0.18, 480, 0.08);
        break;
      case 'yiRReset':
        this.noise(0.16, 0.22, 4400);
        this.tone(660, 0.14, 'sine', 0.22, 440);
        this.tone(1320, 0.22, 'triangle', 0.2, 660, 0.04);
        break;
      case 'leePunch':
        this.noise(0.08, 0.18, 1600);
        this.tone(175, 0.1, 'triangle', 0.22, -90);
        this.tone(420, 0.07, 'sine', 0.12, -210, 0.01);
        break;
      case 'leeQ1':
        this.noise(0.16, 0.2, 2600);
        this.tone(520, 0.18, 'sine', 0.18, 480);
        this.tone(980, 0.16, 'triangle', 0.14, -220, 0.03);
        break;
      case 'leeQ2':
        this.noise(0.24, 0.26, 2200);
        this.tone(240, 0.22, 'sawtooth', 0.22, 460);
        this.tone(680, 0.18, 'triangle', 0.16, -280, 0.06);
        break;
      case 'leeW1':
        this.noise(0.14, 0.16, 1800);
        this.tone(380, 0.18, 'sine', 0.18, 320);
        this.tone(760, 0.22, 'triangle', 0.12, 180, 0.03);
        break;
      case 'leeW2':
        this.noise(0.18, 0.18, 1400);
        this.tone(260, 0.24, 'sawtooth', 0.16, 240);
        this.tone(520, 0.22, 'sine', 0.14, 160, 0.04);
        break;
      case 'leeE1':
        this.noise(0.26, 0.26, 950);
        this.tone(150, 0.26, 'triangle', 0.26, -75);
        this.tone(480, 0.2, 'sawtooth', 0.16, -240, 0.02);
        break;
      case 'leeE2':
        this.noise(0.18, 0.2, 1600);
        this.tone(360, 0.22, 'sawtooth', 0.16, -180);
        this.tone(720, 0.18, 'sine', 0.12, -320, 0.03);
        break;
      case 'leeR':
        this.noise(0.32, 0.34, 800);
        this.tone(130, 0.34, 'sawtooth', 0.3, -65);
        this.tone(340, 0.26, 'triangle', 0.24, 520);
        this.tone(860, 0.22, 'sine', 0.16, -420, 0.05);
        break;
      case 'leeRHit':
        this.noise(0.28, 0.3, 1200);
        this.tone(160, 0.28, 'triangle', 0.28, -90);
        this.tone(540, 0.2, 'sawtooth', 0.18, -280, 0.02);
        break;
      case 'viegoSlash':
        this.noise(0.11, 0.2, 2400);
        this.tone(190, 0.14, 'sawtooth', 0.16, -95);
        this.tone(440, 0.09, 'triangle', 0.12, -210, 0.015);
        break;
      case 'viegoDouble':
        this.noise(0.16, 0.24, 3000);
        this.tone(240, 0.12, 'sawtooth', 0.18, 120);
        this.tone(520, 0.16, 'triangle', 0.16, -240, 0.055);
        break;
      case 'viegoQ':
        this.noise(0.22, 0.26, 2200);
        this.tone(165, 0.22, 'sawtooth', 0.24, 240);
        this.tone(680, 0.18, 'triangle', 0.16, -340, 0.02);
        break;
      case 'viegoWCharge':
        this.noise(0.18, 0.14, 1100);
        this.tone(180, 0.26, 'sine', 0.16, 160);
        break;
      case 'viegoW':
        this.noise(0.24, 0.24, 1800);
        this.tone(220, 0.22, 'sawtooth', 0.22, 320);
        this.tone(620, 0.18, 'sine', 0.15, -260, 0.03);
        break;
      case 'viegoE':
        this.noise(0.32, 0.22, 950);
        this.tone(140, 0.36, 'sine', 0.2, -55);
        this.tone(360, 0.28, 'triangle', 0.14, 140, 0.04);
        break;
      case 'viegoR':
        this.noise(0.38, 0.36, 750);
        this.tone(110, 0.4, 'sawtooth', 0.32, -60);
        this.tone(420, 0.3, 'triangle', 0.24, -220, 0.04);
        this.tone(840, 0.22, 'sine', 0.15, -420, 0.06);
        break;
      case 'viegoPossess':
        this.noise(0.28, 0.26, 2800);
        this.tone(320, 0.28, 'sine', 0.22, 460);
        this.tone(640, 0.32, 'triangle', 0.18, 320, 0.05);
        break;
      case 'blitzPunch':
        this.noise(0.1, 0.22, 950);
        this.tone(135, 0.13, 'triangle', 0.24, -75);
        this.tone(360, 0.08, 'square', 0.1, -180, 0.01);
        break;
      case 'blitzQ':
        this.noise(0.2, 0.26, 1850);
        this.tone(240, 0.18, 'sawtooth', 0.24, 520);
        this.tone(780, 0.16, 'sine', 0.16, 460, 0.02);
        break;
      case 'blitzQHit':
        this.noise(0.22, 0.3, 2400);
        this.tone(180, 0.24, 'square', 0.24, -95);
        this.tone(920, 0.18, 'sawtooth', 0.18, -420, 0.02);
        break;
      case 'blitzW':
        this.noise(0.32, 0.24, 1500);
        this.tone(220, 0.32, 'sawtooth', 0.2, 440);
        this.tone(540, 0.28, 'triangle', 0.14, 320, 0.04);
        break;
      case 'blitzE':
        this.noise(0.24, 0.32, 1100);
        this.tone(110, 0.26, 'sawtooth', 0.3, -65);
        this.tone(420, 0.22, 'triangle', 0.22, 240, 0.02);
        break;
      case 'blitzR':
        this.noise(0.38, 0.36, 2800);
        this.tone(140, 0.36, 'sawtooth', 0.28, -80);
        this.tone(860, 0.3, 'square', 0.2, 620, 0.02);
        this.tone(1380, 0.28, 'sine', 0.16, -680, 0.05);
        break;
      case 'blitzPassive':
        this.noise(0.22, 0.18, 2200);
        this.tone(380, 0.3, 'sine', 0.22, 340);
        this.tone(760, 0.34, 'triangle', 0.15, 220, 0.04);
        break;
      case 'blitzUltPassive':
        this.noise(0.14, 0.2, 3400);
        this.tone(980, 0.14, 'sawtooth', 0.16, -520);
        break;
      case 'xinSlash1':
        this.noise(0.09, 0.2, 2600);
        this.tone(240, 0.12, 'sawtooth', 0.18, 120);
        this.tone(540, 0.09, 'triangle', 0.12, -220, 0.01);
        break;
      case 'xinSlash2':
        this.noise(0.11, 0.22, 3000);
        this.tone(290, 0.13, 'sawtooth', 0.2, 160);
        this.tone(680, 0.1, 'triangle', 0.14, -260, 0.01);
        break;
      case 'xinKnockup':
        this.noise(0.22, 0.3, 2100);
        this.tone(180, 0.26, 'sawtooth', 0.28, 360);
        this.tone(720, 0.22, 'triangle', 0.2, -320, 0.02);
        break;
      case 'xinW1':
        this.noise(0.18, 0.24, 2400);
        this.tone(210, 0.18, 'sawtooth', 0.22, 280);
        break;
      case 'xinW2':
        this.noise(0.24, 0.3, 3600);
        this.tone(360, 0.24, 'sawtooth', 0.26, 620);
        this.tone(920, 0.18, 'sine', 0.18, -420, 0.03);
        break;
      case 'xinE':
        this.noise(0.2, 0.26, 2600);
        this.tone(260, 0.24, 'triangle', 0.24, 420);
        this.tone(620, 0.18, 'sawtooth', 0.16, 240, 0.02);
        break;
      case 'xinR':
        this.noise(0.4, 0.38, 1800);
        this.tone(150, 0.38, 'sawtooth', 0.32, 220);
        this.tone(520, 0.34, 'triangle', 0.24, 340, 0.03);
        this.tone(960, 0.28, 'sine', 0.18, -420, 0.06);
        break;
      case 'xinDeflect':
        this.noise(0.1, 0.18, 4200);
        this.tone(860, 0.14, 'sine', 0.18, 280);
        break;
      case 'xinHeal':
        this.tone(390, 0.22, 'sine', 0.18, 280);
        this.tone(620, 0.2, 'triangle', 0.14, 220, 0.04);
        break;
      case 'aatroxSlash':
        this.noise(0.14, 0.24, 1500);
        this.tone(135, 0.16, 'sawtooth', 0.24, -45);
        this.tone(240, 0.12, 'triangle', 0.14, -90, 0.01);
        break;
      case 'aatroxPassive':
        this.noise(0.22, 0.3, 1800);
        this.tone(110, 0.28, 'sawtooth', 0.28, -50);
        this.tone(320, 0.24, 'triangle', 0.2, -160, 0.02);
        this.tone(480, 0.22, 'sine', 0.16, 140, 0.05);
        break;
      case 'aatroxQ1':
        this.noise(0.18, 0.26, 1700);
        this.tone(145, 0.22, 'sawtooth', 0.26, -65);
        this.tone(280, 0.16, 'triangle', 0.18, -120, 0.02);
        break;
      case 'aatroxQ2':
        this.noise(0.2, 0.28, 1950);
        this.tone(165, 0.24, 'sawtooth', 0.28, -75);
        this.tone(340, 0.18, 'triangle', 0.2, -150, 0.02);
        break;
      case 'aatroxQ3':
        this.noise(0.28, 0.38, 1400);
        this.tone(95, 0.34, 'sawtooth', 0.34, -55);
        this.tone(210, 0.28, 'triangle', 0.24, -120, 0.03);
        break;
      case 'aatroxSweetspot':
        this.noise(0.24, 0.36, 2200);
        this.tone(120, 0.32, 'sawtooth', 0.34, -70);
        this.tone(540, 0.24, 'triangle', 0.24, -260, 0.01);
        break;
      case 'aatroxWCast':
        this.noise(0.16, 0.22, 2600);
        this.tone(220, 0.22, 'sawtooth', 0.2, 180);
        this.tone(440, 0.18, 'sine', 0.14, -160, 0.02);
        break;
      case 'aatroxWYank':
        this.noise(0.22, 0.3, 2800);
        this.tone(170, 0.26, 'sawtooth', 0.28, 280);
        this.tone(580, 0.2, 'triangle', 0.2, -260, 0.02);
        break;
      case 'aatroxE':
        this.noise(0.16, 0.24, 2400);
        this.tone(190, 0.2, 'triangle', 0.22, 240);
        break;
      case 'aatroxR':
        this.noise(0.55, 0.44, 1500);
        this.tone(82, 0.65, 'sawtooth', 0.38, -32);
        this.tone(164, 0.55, 'sawtooth', 0.3, 120, 0.04);
        this.tone(330, 0.45, 'triangle', 0.22, 180, 0.08);
        break;
      case 'kaynSlash':
        this.noise(0.13, 0.22, 2300);
        this.tone(185, 0.14, 'sawtooth', 0.2, -75);
        this.tone(420, 0.1, 'triangle', 0.12, -160, 0.01);
        break;
      case 'kaynQDash':
        this.noise(0.16, 0.25, 2900);
        this.tone(240, 0.18, 'triangle', 0.22, 260);
        break;
      case 'kaynQSpin':
        this.noise(0.22, 0.3, 2500);
        this.tone(190, 0.24, 'sawtooth', 0.24, -110);
        this.tone(520, 0.18, 'sine', 0.15, -240, 0.02);
        break;
      case 'kaynW':
        this.noise(0.2, 0.3, 2100);
        this.tone(150, 0.24, 'sawtooth', 0.28, -80);
        this.tone(360, 0.18, 'triangle', 0.18, -170, 0.02);
        break;
      case 'kaynWKnockup':
        this.noise(0.24, 0.34, 1700);
        this.tone(110, 0.28, 'sawtooth', 0.32, 160);
        break;
      case 'kaynE':
        this.noise(0.22, 0.16, 1200);
        this.tone(280, 0.32, 'sine', 0.18, 180);
        this.tone(560, 0.26, 'sine', 0.1, 220, 0.04);
        break;
      case 'kaynREnter':
        this.noise(0.2, 0.24, 2400);
        this.tone(380, 0.26, 'sawtooth', 0.22, -210);
        this.tone(190, 0.28, 'sine', 0.2, -90, 0.03);
        break;
      case 'kaynRExit':
        this.noise(0.32, 0.38, 2200);
        this.tone(140, 0.34, 'sawtooth', 0.34, 260);
        this.tone(580, 0.28, 'triangle', 0.24, -220, 0.02);
        break;
      case 'kaynTransform':
        this.noise(0.45, 0.36, 1900);
        this.tone(160, 0.55, 'sawtooth', 0.28, 240);
        this.tone(320, 0.5, 'sine', 0.22, 340, 0.05);
        this.tone(640, 0.45, 'triangle', 0.18, 180, 0.1);
        break;
    }
  }

  bgm(on: boolean) {
    if (this.bi) clearInterval(this.bi);
    this.bi = undefined;
    if (!on || !this.ctx) return;
    const sc = [110, 131, 147, 165, 196, 220, 262, 294];
    let i = 0;
    this.bi = window.setInterval(() => {
      i = (i + 1) % 8;
      this.tone(sc[i % 4] * (i % 2 ? 1 : 0.5), 0.9, 'triangle', 0.05);
      if (i % 2) this.tone(sc[(Math.random() * 8) | 0] * 2, 0.5, 'sine', 0.025);
    }, 500);
  }
}
