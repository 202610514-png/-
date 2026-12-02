import * as THREE from 'three';
import { MAP_SCALE } from './types';

export interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

export interface WallSpine {
  pts: [number, number][];
  width: number;
  height: number;
  side: 'blue' | 'red' | 'river';
  trees?: boolean;
}

export interface PitConfig {
  x: number;
  z: number;
  radius: number;
  angleStart: number;
  angleEnd: number;
  kind: 'dragon' | 'baron';
}

export const DRAGON_PIT: PitConfig = {
  x: 18.8 * MAP_SCALE,
  z: 27.6 * MAP_SCALE,
  radius: 5.1 * 1.25,
  angleStart: -0.15 * Math.PI,
  angleEnd: 0.65 * Math.PI,
  kind: 'dragon',
};

export const BARON_PIT: PitConfig = {
  x: -18.8 * MAP_SCALE,
  z: -27.6 * MAP_SCALE,
  radius: 5.1 * 1.25,
  angleStart: 0.85 * Math.PI,
  angleEnd: 1.65 * Math.PI,
  kind: 'baron',
};

// Authentic LoL Summoner's Rift Jungle Cliff Ridges (symmetrical across Blue & Red halves)
// Coordinates carefully validated clear of lanes (|x+z|<13.6, |x|>42, |z|>42), river (|x-z|<9), bases, and all camps.
const BLUE_WALL_SPINES: WallSpine[] = [
  // 1. Top-Outer Ridge (separates Top lane from Wolves & Gromp; leaves base & river entrances open)
  {
    pts: [
      [-40.4, 21.5],
      [-40.6, 9.5],
      [-40.8, -3.5],
      [-40.6, -14.2],
      [-38.8, -22.5],
    ],
    width: 1.45,
    height: 2.7,
    side: 'blue',
    trees: true,
  },
  // 2. Blue Sentinel Pit C-Wall (wraps North/East of Blue [-25.5, -5.5], opens SW toward Gromp/Wolves)
  {
    pts: [
      [-29.5, -8.8],
      [-25.5, -10.4],
      [-21.2, -8.2],
      [-20.8, -3.4],
    ],
    width: 1.45,
    height: 3.1,
    side: 'blue',
    trees: true,
  },
  // 3. Murk Wolves Crescent Wall (separates Wolves [-31.5, 11.5] from Mid lane)
  {
    pts: [
      [-27.2, 2.2],
      [-25.4, 8.8],
      [-27.2, 16.2],
    ],
    width: 1.45,
    height: 2.8,
    side: 'blue',
    trees: true,
  },
  // 4. Blue Top River Entrance Ridge (frames river mouth while leaving wide Gromp<->River passage)
  {
    pts: [
      [-34.0, -23.2],
      [-29.8, -19.0],
      [-26.0, -15.2],
    ],
    width: 1.35,
    height: 2.6,
    side: 'blue',
    trees: false,
  },
  // 5. Blue Mid-Top River Gate Wall (flanks Mid NW river mouth with clear Blue<->River gate)
  {
    pts: [
      [-17.2, -10.8],
      [-13.6, -7.2],
    ],
    width: 1.35,
    height: 2.5,
    side: 'blue',
    trees: false,
  },
  // 6. Raptor L-Wall (iconic wall between Raptors [-2.0, 23.0] and Mid lane)
  {
    pts: [
      [-10.2, 24.8],
      [-6.5, 21.0],
      [-2.5, 17.4],
    ],
    width: 1.45,
    height: 2.9,
    side: 'blue',
    trees: true,
  },
  // 7. Red Brambleback Curved Pit Wall (wraps NE/E of Red [2.0, 31.0], opens SW toward Base/Raptors)
  {
    pts: [
      [1.4, 26.2],
      [5.5, 26.8],
      [7.4, 30.8],
      [5.8, 35.2],
    ],
    width: 1.45,
    height: 3.1,
    side: 'blue',
    trees: true,
  },
  // 8. Blue Bot-Base Wall (separates Bot lane from inner Red jungle, leaving base & T2 corridor open)
  {
    pts: [
      [-27.5, 40.8],
      [-19.5, 40.8],
    ],
    width: 1.4,
    height: 2.55,
    side: 'blue',
    trees: true,
  },
  // 9. Krugs Outer Ridge (separates Krugs [14.0, 36.8] from Bot lane, keeping Tri-Bush corridor wide open)
  {
    pts: [
      [-6.5, 40.8],
      [5.5, 40.8],
      [15.8, 40.6],
      [21.6, 39.8],
    ],
    width: 1.42,
    height: 2.65,
    side: 'blue',
    trees: true,
  },
  // 10. Bot Tri-Bush Island Wall (frames Dragon/Bot-River entrance with wide corridor around Tri-Bush)
  {
    pts: [
      [20.6, 33.2],
      [26.0, 34.4],
    ],
    width: 1.35,
    height: 2.45,
    side: 'blue',
    trees: false,
  },
];

// Point-mirror (-x, -z) of Blue Jungle spines forms exact Red Jungle layout, then scale all coordinates by MAP_SCALE
const RED_WALL_SPINES: WallSpine[] = BLUE_WALL_SPINES.map(sp => ({
  ...sp,
  pts: sp.pts.map(([x, z]) => [-x, -z] as [number, number]),
  side: 'red',
}));

export const WALL_SPINES: WallSpine[] = [...BLUE_WALL_SPINES, ...RED_WALL_SPINES].map(sp => ({
  ...sp,
  pts: sp.pts.map(([x, z]) => [x * MAP_SCALE, z * MAP_SCALE] as [number, number]),
  width: sp.width * 0.96,
  height: sp.height * 0.56,
}));

// Winding dirt pathways connecting camps, river, and base entrances (used in 3D ground texture & 2D minimap)
const RAW_JUNGLE_PATHS: { pts: [number, number][]; side: 'blue' | 'red' }[] = [
  // Blue Top Jungle Loop: Base -> Wolves -> Blue -> Gromp -> Top River
  {
    side: 'blue',
    pts: [
      [-40, 34],
      [-35, 22],
      [-31.5, 11.5],
      [-27, 2],
      [-25.5, -5.5],
      [-32, -8],
      [-37, -10.5],
      [-36, -20],
      [-31, -29],
    ],
  },
  // Blue Top Jungle -> Mid River cross-path
  {
    side: 'blue',
    pts: [
      [-25.5, -5.5],
      [-17, -11],
      [-10, -10],
    ],
  },
  // Blue Bot Jungle Loop: Base -> Red -> Raptors -> Mid/River & Red -> Krugs -> Bot River
  {
    side: 'blue',
    pts: [
      [-34, 40],
      [-18, 36],
      [-6, 33],
      [2, 31],
      [-1, 26],
      [-2, 23],
      [5, 18],
      [11, 13],
    ],
  },
  {
    side: 'blue',
    pts: [
      [2, 31],
      [9, 35],
      [14, 36.8],
      [21, 37.5],
      [30, 36],
      [37, 36],
    ],
  },
  // Red Bot Jungle Loop (Mirror of Blue Top)
  {
    side: 'red',
    pts: [
      [40, -34],
      [35, -22],
      [31.5, -11.5],
      [27, -2],
      [25.5, 5.5],
      [32, 8],
      [37, 10.5],
      [36, 20],
      [31, 29],
    ],
  },
  {
    side: 'red',
    pts: [
      [25.5, 5.5],
      [17, 11],
      [10, 10],
    ],
  },
  // Red Top Jungle Loop (Mirror of Blue Bot)
  {
    side: 'red',
    pts: [
      [34, -40],
      [18, -36],
      [6, -33],
      [-2, -31],
      [1, -26],
      [2, -23],
      [-5, -18],
      [-11, -13],
    ],
  },
  {
    side: 'red',
    pts: [
      [-2, -31],
      [-9, -35],
      [-14, -36.8],
      [-21, -37.5],
      [-30, -36],
      [-37, -36],
    ],
  },
];

export const JUNGLE_PATHS = RAW_JUNGLE_PATHS.map(jp => ({
  ...jp,
  pts: jp.pts.map(([x, z]) => [x * MAP_SCALE, z * MAP_SCALE] as [number, number]),
}));

// Deterministic pseudo-random helper for consistent map sculpting across restarts
function hash2(x: number, z: number, seed = 13): number {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function samplePolyline(pts: [number, number][], step = 2.05): { x: number; z: number; angle: number; t: number }[] {
  const out: { x: number; z: number; angle: number; t: number }[] = [];
  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(l);
    totalLen += l;
  }
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = segLens[i];
    const angle = Math.atan2(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / step));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) {
      const f = j / n;
      const x = x0 + (x1 - x0) * f;
      const z = z0 + (z1 - z0) * f;
      const t = totalLen > 0 ? (acc + len * f) / totalLen : 0;
      out.push({ x, z, angle, t });
    }
    acc += len;
  }
  return out;
}

// Shared S-curved River centerline + variable half-width so ground texture, water ribbon, and banks align seamlessly
export function getRiverCurveSamples(): { x: number; z: number; hw: number }[] {
  const ctrl: [number, number, number][] = [
    [-42.2 * MAP_SCALE, -42.2 * MAP_SCALE, 8.2],
    [-34 * MAP_SCALE, -36 * MAP_SCALE, 8.6],
    [-22 * MAP_SCALE, -26 * MAP_SCALE, 11.2], // Top Scuttle / Baron bay
    [-12 * MAP_SCALE, -14 * MAP_SCALE, 8.2],
    [-4 * MAP_SCALE, -4.5 * MAP_SCALE, 7.2],
    [4 * MAP_SCALE, 4.5 * MAP_SCALE, 7.2],
    [12 * MAP_SCALE, 14 * MAP_SCALE, 8.2],
    [22 * MAP_SCALE, 26 * MAP_SCALE, 11.2], // Bot Scuttle / Dragon bay
    [34 * MAP_SCALE, 36 * MAP_SCALE, 8.6],
    [42.2 * MAP_SCALE, 42.2 * MAP_SCALE, 8.2],
  ];
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const count = 48;
  const pts: { x: number; z: number; hw: number }[] = [];
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const p = curve.getPoint(f);
    // Widen smoothly near Scuttle/Baron (f~0.24) and Scuttle/Dragon (f~0.76)
    const basinA = Math.exp(-Math.pow((f - 0.24) / 0.11, 2));
    const basinB = Math.exp(-Math.pow((f - 0.76) / 0.11, 2));
    const midNarrow = Math.exp(-Math.pow((f - 0.5) / 0.1, 2));
    const edgeTaper = Math.sin(Math.min(1, f * 6) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - f) * 6) * Math.PI * 0.5);
    const hw = (5.4 + (basinA + basinB) * 3.7 - midNarrow * 0.8) * (0.45 + 0.55 * edgeTaper);
    pts.push({ x: p.x, z: p.z, hw });
  }
  return pts;
}

export function buildCurvedRiverMeshes(sc: THREE.Scene, riverMat: THREE.MeshStandardMaterial) {
  const samples = getRiverCurveSamples();
  const makeRibbonGeo = (widthScale: number, yPos: number) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    let accDist = 0;
    for (let i = 0; i < samples.length; i++) {
      const cur = samples[i];
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      if (i > 0) accDist += Math.hypot(cur.x - prev.x, cur.z - prev.z);
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const tLen = Math.hypot(tx, tz) || 1;
      // Normal perpendicular to flow
      const nx = -tz / tLen;
      const nz = tx / tLen;
      const hw = cur.hw * widthScale;
      positions.push(cur.x - nx * hw, yPos, cur.z - nz * hw);
      positions.push(cur.x + nx * hw, yPos, cur.z + nz * hw);
      uvs.push(0, accDist * 0.055);
      uvs.push(1, accDist * 0.055);
      if (i < samples.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  // Sandy/mossy riverbank bed beneath the curved water
  const bankMesh = new THREE.Mesh(
    makeRibbonGeo(1.24, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x5c543e, roughness: 0.94, metalness: 0.04 }),
  );
  bankMesh.receiveShadow = true;
  sc.add(bankMesh);

  // Flowing curved water surface
  const riverMesh = new THREE.Mesh(makeRibbonGeo(1.0, 0.024), riverMat);
  riverMesh.receiveShadow = true;
  sc.add(riverMesh);
}

export function createRiftGroundTexture(): THREE.CanvasTexture {
  const S = 2048;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  const worldSpan = 144 * MAP_SCALE;
  const halfSpan = worldSpan / 2;
  const toPx = (wx: number, wz: number): [number, number] => [((wx + halfSpan) / worldSpan) * S, ((wz + halfSpan) / worldSpan) * S];
  const scalePx = S / worldSpan;

  // 1. Base Jungle Biomes: Lush Emerald-Teal Moss on Blue Half (z > x) vs Warm Amber-Olive Autumn Forest on Red Half (z < x)
  ctx.fillStyle = '#183732';
  ctx.fillRect(0, 0, S, S);

  // Red Half triangle (upper-right diagonal x > z)
  ctx.fillStyle = '#38301e';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(S, 0);
  ctx.lineTo(S, S);
  ctx.closePath();
  ctx.fill();

  // Soft biome transition & ambient forest light gradient along the river diagonal
  const grad = ctx.createLinearGradient(0, S, S, 0);
  grad.addColorStop(0.0, 'rgba(18, 52, 62, 0.52)');
  grad.addColorStop(0.44, 'rgba(26, 68, 56, 0.28)');
  grad.addColorStop(0.56, 'rgba(76, 56, 32, 0.28)');
  grad.addColorStop(1.0, 'rgba(88, 50, 28, 0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);

  // Organic forest ground mottling, fern shadows & moss patches
  for (let i = 0; i < 1200; i++) {
    const rx = hash2(i, 1, 3) * worldSpan - halfSpan;
    const rz = hash2(i, 2, 7) * worldSpan - halfSpan;
    const isBlue = rz > rx;
    const [px, py] = toPx(rx, rz);
    const rad = (2.6 + hash2(i, 3, 9) * 7.4) * scalePx;
    if (isBlue) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 96, 78, 0.24)' : i % 3 === 1 ? 'rgba(14, 42, 58, 0.28)' : 'rgba(52, 114, 68, 0.18)';
    } else {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(94, 68, 36, 0.25)' : i % 3 === 1 ? 'rgba(52, 70, 34, 0.24)' : 'rgba(116, 76, 38, 0.2)';
    }
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blades & dappled forest canopy speckles
  for (let i = 0; i < 14000; i++) {
    const rx = hash2(i, 5, 11) * S;
    const ry = hash2(i, 6, 17) * S;
    const isBlue = ry > rx;
    ctx.fillStyle = isBlue
      ? i % 2 ? 'rgba(64, 138, 96, 0.22)' : 'rgba(14, 38, 42, 0.30)'
      : i % 2 ? 'rgba(132, 98, 52, 0.22)' : 'rgba(44, 52, 28, 0.26)';
    ctx.fillRect(rx, ry, 2, 4);
  }

  // 2. Winding Jungle Stone-Edged Trails connecting camps & entrances
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const jp of JUNGLE_PATHS) {
    // Mossy dirt verge
    ctx.strokeStyle = jp.side === 'blue' ? 'rgba(38, 48, 44, 0.8)' : 'rgba(58, 44, 32, 0.82)';
    ctx.lineWidth = 5.4 * scalePx;
    ctx.beginPath();
    jp.pts.forEach(([wx, wz], idx) => {
      const [px, py] = toPx(wx, wz);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Warm packed earth center
    ctx.strokeStyle = jp.side === 'blue' ? 'rgba(96, 94, 80, 0.78)' : 'rgba(122, 94, 64, 0.82)';
    ctx.lineWidth = 3.0 * scalePx;
    ctx.stroke();

    // Subtle cobblestone stepping stones along the trail
    ctx.strokeStyle = jp.side === 'blue' ? 'rgba(130, 138, 130, 0.32)' : 'rgba(154, 126, 92, 0.32)';
    ctx.lineWidth = 1.6 * scalePx;
    ctx.setLineDash([2.2 * scalePx, 3.2 * scalePx]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 3. Curved Summoner's Rift River Basin, Sandy Shoals & Scuttle/Pit Bays
  const riverSamples = getRiverCurveSamples();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < riverSamples.length - 1; i++) {
    const a = riverSamples[i];
    const b = riverSamples[i + 1];
    const [ax, ay] = toPx(a.x, a.z);
    const [bx, by] = toPx(b.x, b.z);
    const hwAvg = (a.hw + b.hw) * 0.5;
    ctx.strokeStyle = 'rgba(64, 58, 40, 0.88)';
    ctx.lineWidth = hwAvg * 2.55 * scalePx;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(84, 80, 58, 0.9)';
    ctx.lineWidth = hwAvg * 2.05 * scalePx;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // Baron & Dragon bay widened gravel shelves + sandy river-mouth plazas (matching Top & Bot river mouths)
  [BARON_PIT, DRAGON_PIT].forEach(pit => {
    const [bx, by] = toPx(pit.x * 0.9, pit.z * 0.9);
    ctx.fillStyle = pit.kind === 'baron' ? 'rgba(54, 48, 66, 0.84)' : 'rgba(68, 68, 56, 0.82)';
    ctx.beginPath();
    ctx.arc(bx, by, (pit.radius + 4.2) * scalePx, 0, Math.PI * 2);
    ctx.fill();
  });

  // Warm sandy-earth river-mouth clearings connecting river tips to Top & Bot lanes
  const mouths: { x: number; z: number; rx: number; rz: number; rot: number; col: string }[] = [
    { x: -39.5 * MAP_SCALE, z: -39.5 * MAP_SCALE, rx: 10.5, rz: 7.4, rot: -Math.PI * 0.25, col: 'rgba(104, 84, 54, 0.68)' },
    { x: 39.5 * MAP_SCALE, z: 39.5 * MAP_SCALE, rx: 11.2, rz: 7.8, rot: -Math.PI * 0.25, col: 'rgba(116, 92, 58, 0.72)' },
  ];
  for (const m of mouths) {
    const [mx, my] = toPx(m.x, m.z);
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(m.rot);
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.rx * scalePx, m.rz * scalePx, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Top-Left & Bot-Right Alcove Flagstone Courtyard Aprons
  const alcoves: { cx: number; cz: number; r: number; isBot: boolean }[] = [
    { cx: -52.2 * MAP_SCALE, cz: -52.2 * MAP_SCALE, r: 9.8, isBot: false },
    { cx: 52.2 * MAP_SCALE, cz: 52.2 * MAP_SCALE, r: 9.8, isBot: true },
  ];
  for (const alc of alcoves) {
    const [ax, ay] = toPx(alc.cx, alc.cz);
    ctx.fillStyle = alc.isBot ? 'rgba(92, 86, 68, 0.86)' : 'rgba(68, 78, 72, 0.86)';
    ctx.beginPath();
    ctx.arc(ax, ay, alc.r * scalePx, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22, 28, 30, 0.72)';
    ctx.lineWidth = 1.8 * scalePx;
    ctx.stroke();
  }

  // Baron Pit purple Void rift veins & eerie fissure glow
  {
    const [vx, vy] = toPx(BARON_PIT.x, BARON_PIT.z);
    const vGrad = ctx.createRadialGradient(vx, vy, 2, vx, vy, (BARON_PIT.radius + 3) * scalePx);
    vGrad.addColorStop(0, 'rgba(139, 92, 246, 0.55)');
    vGrad.addColorStop(0.55, 'rgba(76, 29, 149, 0.28)');
    vGrad.addColorStop(1, 'rgba(30, 27, 75, 0)');
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.arc(vx, vy, (BARON_PIT.radius + 3) * scalePx, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Dark Ambient Occlusion & Rocky Scree Footprints beneath every Cliff Spine
  for (const sp of WALL_SPINES) {
    ctx.strokeStyle = 'rgba(10, 14, 16, 0.68)';
    ctx.lineWidth = (sp.width * 3.0) * scalePx;
    ctx.beginPath();
    sp.pts.forEach(([wx, wz], idx) => {
      const [px, py] = toPx(wx, wz);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    ctx.strokeStyle = sp.side === 'blue' ? 'rgba(44, 58, 66, 0.78)' : 'rgba(68, 52, 40, 0.78)';
    ctx.lineWidth = (sp.width * 1.95) * scalePx;
    ctx.stroke();
  }

  // 5. Pit Cliff Shadows
  [DRAGON_PIT, BARON_PIT].forEach(pit => {
    const [px, py] = toPx(pit.x, pit.z);
    ctx.strokeStyle = 'rgba(12, 15, 18, 0.68)';
    ctx.lineWidth = 4.0 * scalePx;
    ctx.beginPath();
    ctx.arc(px, py, pit.radius * scalePx, pit.angleStart, pit.angleEnd);
    ctx.stroke();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildSummonersRiftJungle(sc: THREE.Scene, obs: ObstacleCircle[]) {
  const mkMat = (col: number, roughness = 0.86, metalness = 0.08, emissive = 0, emInt = 0) =>
    new THREE.MeshStandardMaterial({
      color: col,
      roughness,
      metalness,
      emissive: emissive || 0x000000,
      emissiveIntensity: emInt,
    });

  // Collect instanced transforms for rock bases, upper cliff slabs, moss caps, and ridge pine trees
  interface Inst {
    x: number;
    y: number;
    z: number;
    rx: number;
    ry: number;
    rz: number;
    sx: number;
    sy: number;
    sz: number;
    col: number;
  }

  const rockBases: Inst[] = [];
  const cliffPillars: Inst[] = [];
  const mossCaps: Inst[] = [];
  const treeTrunks: Inst[] = [];
  const treeCrownsLow: Inst[] = [];
  const treeCrownsHigh: Inst[] = [];

  const pushWallNode = (
    x: number,
    z: number,
    angle: number,
    width: number,
    height: number,
    side: 'blue' | 'red' | 'river',
    allowTree: boolean,
    idx: number,
  ) => {
    const h1 = hash2(x, z, 1);
    const h2 = hash2(x, z, 2);
    const h3 = hash2(x, z, 3);
    const jx = (h1 - 0.5) * 0.35;
    const jz = (h2 - 0.5) * 0.35;

    const baseCol =
      side === 'blue'
        ? idx % 2 === 0
          ? 0x455364
          : 0x3b4757
        : side === 'red'
          ? idx % 2 === 0
            ? 0x5c4b3d
            : 0x4b3d32
          : 0x4b5158;

    const capCol =
      side === 'blue'
        ? idx % 2 === 0
          ? 0x225a3c
          : 0x2a6944
        : side === 'red'
          ? idx % 2 === 0
            ? 0x4b5c2b
            : 0x3b5429
          : 0x2a5c38;

    const hScale = height * (0.86 + h3 * 0.34);

    // Wide lower craggy rock slab
    rockBases.push({
      x: x + jx,
      y: hScale * 0.32,
      z: z + jz,
      rx: (h1 - 0.5) * 0.25,
      ry: angle + h2 * 1.4,
      rz: (h3 - 0.5) * 0.25,
      sx: width * (1.05 + h1 * 0.22),
      sy: hScale * 0.52,
      sz: width * (1.08 + h2 * 0.22),
      col: baseCol,
    });

    // Sculpted chiseled upper cliff strata (gives crisp MOBA wall silhouette!)
    cliffPillars.push({
      x: x - jx * 0.5,
      y: hScale * 0.52,
      z: z - jz * 0.5,
      rx: (h2 - 0.5) * 0.1,
      ry: angle + h1 * 0.9,
      rz: (h1 - 0.5) * 0.1,
      sx: width * (0.88 + h3 * 0.18),
      sy: hScale * 0.62,
      sz: width * (0.9 + h2 * 0.18),
      col: side === 'blue' ? 0x56667a : side === 'red' ? 0x6f5b4a : 0x5d646d,
    });

    // Lush mossy turf overhang capping the cliff ridge
    mossCaps.push({
      x: x + jx * 0.4,
      y: hScale * 0.92,
      z: z + jz * 0.4,
      rx: (h3 - 0.5) * 0.15,
      ry: h1 * Math.PI * 2,
      rz: (h2 - 0.5) * 0.15,
      sx: width * (0.95 + h2 * 0.25),
      sy: 0.32 + h1 * 0.16,
      sz: width * (0.95 + h1 * 0.25),
      col: capCol,
    });

    // Lower, cleaner forest pines perched on cliff tops (never blocking sightlines or lanes!)
    if (allowTree && h3 > 0.5) {
      const tx = x + (h2 - 0.5) * 0.45;
      const tz = z + (h1 - 0.5) * 0.45;
      const ty = hScale * 0.9;
      const tScale = 0.62 + h1 * 0.28;
      treeTrunks.push({
        x: tx,
        y: ty + 0.55 * tScale,
        z: tz,
        rx: 0,
        ry: h2 * 6.28,
        rz: 0,
        sx: 0.24 * tScale,
        sy: 1.1 * tScale,
        sz: 0.24 * tScale,
        col: 0x4a3423,
      });
      treeCrownsLow.push({
        x: tx,
        y: ty + 1.48 * tScale,
        z: tz,
        rx: (h1 - 0.5) * 0.08,
        ry: h3 * 6.28,
        rz: (h2 - 0.5) * 0.08,
        sx: 1.15 * tScale,
        sy: 1.45 * tScale,
        sz: 1.15 * tScale,
        col: side === 'blue' ? 0x164e34 : 0x264f25,
      });
      treeCrownsHigh.push({
        x: tx,
        y: ty + 2.25 * tScale,
        z: tz,
        rx: (h2 - 0.5) * 0.08,
        ry: h1 * 6.28,
        rz: (h3 - 0.5) * 0.08,
        sx: 0.82 * tScale,
        sy: 1.18 * tScale,
        sz: 0.82 * tScale,
        col: side === 'blue' ? 0x1f6944 : 0x35692b,
      });
    }
  };

  // Sample all jungle wall spines
  let nodeIdx = 0;
  for (const sp of WALL_SPINES) {
    const samples = samplePolyline(sp.pts, 2.0);
    for (const s of samples) {
      const centerBoost = 1 + Math.sin(s.t * Math.PI) * 0.22;
      pushWallNode(s.x, s.z, s.angle, sp.width, sp.height * centerBoost, sp.side, Boolean(sp.trees), nodeIdx++);
      obs.push({ x: s.x, z: s.z, r: sp.width * 0.85 });
    }
  }

  // Sculpt Dragon Pit & Empty Baron/Herald Pit Crescent Walls + Arena Floors
  const buildPit = (pit: PitConfig) => {
    const isDragon = pit.kind === 'dragon';
    const pitGroup = new THREE.Group();
    pitGroup.position.set(pit.x, 0, pit.z);

    // Carved circular stone mosaic floor
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(pit.radius + 0.6, pit.radius + 1.0, 0.09, 28),
      mkMat(isDragon ? 0x4b473f : 0x3b3d4a, 0.9, 0.08),
    );
    floor.position.y = 0.025;
    floor.receiveShadow = true;
    pitGroup.add(floor);

    const innerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(pit.radius - 1.0, 28),
      mkMat(isDragon ? 0x3f372d : 0x2e2b3d, 0.88, 0.12),
    );
    innerDisc.rotation.x = -Math.PI / 2;
    innerDisc.position.y = 0.075;
    innerDisc.receiveShadow = true;
    pitGroup.add(innerDisc);

    // Glowing etched runic sigil ring (Amber for Dragon, muted Rift-Violet for empty Baron basin)
    const sigilRing = new THREE.Mesh(
      new THREE.RingGeometry(pit.radius - 1.75, pit.radius - 1.3, 32),
      mkMat(isDragon ? 0xd97706 : 0x7c3aed, 0.4, 0.2, isDragon ? 0xf59e0b : 0x6d28d9, isDragon ? 0.85 : 0.45),
    );
    sigilRing.rotation.x = -Math.PI / 2;
    sigilRing.position.y = 0.082;
    pitGroup.add(sigilRing);

    if (isDragon) {
      const tealMist = new THREE.Mesh(
        new THREE.CircleGeometry(pit.radius - 1.35, 28),
        mkMat(0x134e4a, 0.45, 0.15, 0x0d9488, 0.55),
      );
      tealMist.rotation.x = -Math.PI / 2;
      tealMist.position.y = 0.08;
      const innerSigil = new THREE.Mesh(
        new THREE.RingGeometry(2.5, 2.95, 6),
        mkMat(0xf59e0b, 0.35, 0.2, 0xea580c, 0.78),
      );
      innerSigil.rotation.x = -Math.PI / 2;
      innerSigil.position.y = 0.088;
      // Glowing carved water-fall cascade notch down the back cliff of Dragon Pit
      const fallGeo = new THREE.PlaneGeometry(1.75, 2.1);
      const fallMat = mkMat(0x2dd4bf, 0.22, 0.15, 0x0d9488, 0.75);
      const midAngle = (pit.angleStart + pit.angleEnd) * 0.5;
      const wf = new THREE.Mesh(fallGeo, fallMat);
      wf.position.set(Math.cos(midAngle) * (pit.radius - 0.15), 1.05, Math.sin(midAngle) * (pit.radius - 0.15));
      wf.rotation.y = -midAngle - Math.PI / 2;
      pitGroup.add(tealMist, innerSigil, wf);
    } else {
      // Glowing Void Rift Cracks & Central Void Crystal Spire inside Baron Pit
      const voidDisc = new THREE.Mesh(
        new THREE.CircleGeometry(pit.radius - 1.25, 28),
        mkMat(0x1e1b4b, 0.4, 0.25, 0x6d28d9, 0.72),
      );
      voidDisc.rotation.x = -Math.PI / 2;
      voidDisc.position.y = 0.08;
      const voidGlyph = new THREE.Mesh(
        new THREE.RingGeometry(2.3, 2.8, 8),
        mkMat(0xa855f7, 0.35, 0.2, 0x7c3aed, 0.95),
      );
      voidGlyph.rotation.x = -Math.PI / 2;
      voidGlyph.position.y = 0.088;
      const crackMat = mkMat(0xc084fc, 0.25, 0.2, 0x9333ea, 1.35);
      for (let cIdx = 0; cIdx < 5; cIdx++) {
        const ca = (cIdx / 5) * Math.PI * 2 + 0.3;
        const crack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, pit.radius * 0.82), crackMat);
        crack.position.set(Math.cos(ca) * (pit.radius * 0.35), 0.089, Math.sin(ca) * (pit.radius * 0.35));
        crack.rotation.y = -ca + Math.PI / 2;
        pitGroup.add(crack);
      }
      const voidCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        mkMat(0xe9d5ff, 0.15, 0.35, 0xa855f7, 1.85),
      );
      voidCore.scale.set(1.2, 0.32, 1.2);
      voidCore.position.y = 0.14;
      pitGroup.add(voidDisc, voidGlyph, voidCore);
    }

    sc.add(pitGroup);

    // Low sculpted crescent amphitheater wall around back of pit (clear visibility)
    const steps = 13;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const a = pit.angleStart + (pit.angleEnd - pit.angleStart) * f;
      const r = pit.radius + 0.45;
      const wx = pit.x + Math.cos(a) * r;
      const wz = pit.z + Math.sin(a) * r;
      const archBoost = 1 + Math.sin(f * Math.PI) * 0.34;
      pushWallNode(wx, wz, a, 1.35, 1.85 * archBoost, 'river', i % 2 === 1, nodeIdx++);
      obs.push({ x: wx, z: wz, r: 1.28 });
    }

    // Hero stone obelisk pillars + glowing braziers flanking the pit entrance!
    for (const tipAngle of [pit.angleStart - 0.06, pit.angleEnd + 0.06]) {
      const px = pit.x + Math.cos(tipAngle) * (pit.radius + 0.2);
      const pz = pit.z + Math.sin(tipAngle) * (pit.radius + 0.2);
      const pillar = new THREE.Group();
      pillar.position.set(px, 0, pz);
      pillar.rotation.y = -tipAngle;

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 0.55, 1.35),
        mkMat(0x475569, 0.85, 0.15),
      );
      plinth.position.y = 0.28;
      plinth.castShadow = true;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.58, 2.05, 6),
        mkMat(isDragon ? 0x57534e : 0x3f3f4e, 0.8, 0.18),
      );
      col.position.y = 1.52;
      col.castShadow = true;
      const brazier = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        mkMat(isDragon ? 0xf59e0b : 0x8b5cf6, 0.25, 0.2, isDragon ? 0xf97316 : 0x7c3aed, 1.65),
      );
      brazier.position.y = 2.85;
      pillar.add(plinth, col, brazier);
      sc.add(pillar);
    }
  };

  buildPit(DRAGON_PIT);
  buildPit(BARON_PIT);

  // Carved Stone Runic Pillars & Braziers at Buff Alcoves and River Entrances (scaled neatly to lower cliffs)
  const landmarks: { x: number; z: number; col: number; em: number }[] = [
    // Blue Buff Pit Pillars
    { x: -29.6 * MAP_SCALE, z: -8.6 * MAP_SCALE, col: 0x3b82f6, em: 0x2563eb },
    { x: -20.8 * MAP_SCALE, z: -3.2 * MAP_SCALE, col: 0x3b82f6, em: 0x2563eb },
    { x: 29.6 * MAP_SCALE, z: 8.6 * MAP_SCALE, col: 0x3b82f6, em: 0x2563eb },
    { x: 20.8 * MAP_SCALE, z: 3.2 * MAP_SCALE, col: 0x3b82f6, em: 0x2563eb },
    // Red Buff Pit Pillars
    { x: 1.2 * MAP_SCALE, z: 26.2 * MAP_SCALE, col: 0xef4444, em: 0xdc2626 },
    { x: 5.8 * MAP_SCALE, z: 35.3 * MAP_SCALE, col: 0xef4444, em: 0xdc2626 },
    { x: -1.2 * MAP_SCALE, z: -26.2 * MAP_SCALE, col: 0xef4444, em: 0xdc2626 },
    { x: -5.8 * MAP_SCALE, z: -35.3 * MAP_SCALE, col: 0xef4444, em: 0xdc2626 },
    // Mid-River Gate Lanterns
    { x: -15.6 * MAP_SCALE, z: -4.6 * MAP_SCALE, col: 0x38bdf8, em: 0x0284c7 },
    { x: 15.6 * MAP_SCALE, z: 4.6 * MAP_SCALE, col: 0xf59e0b, em: 0xd97706 },
  ];

  const stoneColMat = mkMat(0x475569, 0.82, 0.16);
  const plinthGeo = new THREE.BoxGeometry(0.95, 0.36, 0.95);
  const shaftGeo = new THREE.CylinderGeometry(0.26, 0.38, 1.45, 6);
  const runeCapGeo = new THREE.OctahedronGeometry(0.26, 0);

  for (const lm of landmarks) {
    const g = new THREE.Group();
    g.position.set(lm.x, 1.45, lm.z);
    const p = new THREE.Mesh(plinthGeo, stoneColMat);
    const s = new THREE.Mesh(shaftGeo, stoneColMat);
    s.position.y = 0.84;
    const gem = new THREE.Mesh(runeCapGeo, mkMat(lm.col, 0.25, 0.25, lm.em, 1.55));
    gem.position.y = 1.82;
    g.add(p, s, gem);
    sc.add(g);
  }

  // Luminous Jungle Spirit Mushrooms, Glowing Crystal Shards & Ancient Camp Runestones
  const floraSpots: { x: number; z: number; col: number }[] = [
    { x: -24.2 * MAP_SCALE, z: -9.8 * MAP_SCALE, col: 0x38bdf8 },
    { x: -21.4 * MAP_SCALE, z: -7.5 * MAP_SCALE, col: 0x60a5fa },
    { x: -35.5 * MAP_SCALE, z: -13.2 * MAP_SCALE, col: 0x4ade80 },
    { x: -27.2 * MAP_SCALE, z: 13.8 * MAP_SCALE, col: 0x818cf8 },
    { x: 5.5 * MAP_SCALE, z: 27.6 * MAP_SCALE, col: 0xf97316 },
    { x: 6.8 * MAP_SCALE, z: 32.8 * MAP_SCALE, col: 0xfbbf24 },
    { x: -5.8 * MAP_SCALE, z: 21.8 * MAP_SCALE, col: 0xfb7185 },
    { x: 16.5 * MAP_SCALE, z: 39.2 * MAP_SCALE, col: 0xa3e635 },
    { x: 24.2 * MAP_SCALE, z: 9.8 * MAP_SCALE, col: 0x38bdf8 },
    { x: 21.4 * MAP_SCALE, z: 7.5 * MAP_SCALE, col: 0x60a5fa },
    { x: 35.5 * MAP_SCALE, z: 13.2 * MAP_SCALE, col: 0x4ade80 },
    { x: 27.2 * MAP_SCALE, z: -13.8 * MAP_SCALE, col: 0x818cf8 },
    { x: -5.5 * MAP_SCALE, z: -27.6 * MAP_SCALE, col: 0xf97316 },
    { x: -6.8 * MAP_SCALE, z: -32.8 * MAP_SCALE, col: 0xfbbf24 },
    { x: 5.8 * MAP_SCALE, z: -21.8 * MAP_SCALE, col: 0xfb7185 },
    { x: -16.5 * MAP_SCALE, z: -39.2 * MAP_SCALE, col: 0xa3e635 },
  ];
  const stemMat = mkMat(0xd6d3d1, 0.85, 0.05);
  const stemGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.36, 6);
  const capGeo = new THREE.ConeGeometry(0.24, 0.18, 8);
  for (let i = 0; i < floraSpots.length; i++) {
    const fl = floraSpots[i];
    const cluster = new THREE.Group();
    cluster.position.set(fl.x, 0, fl.z);
    const capMat = mkMat(fl.col, 0.35, 0.12, fl.col, 1.3);
    for (let k = 0; k < 3; k++) {
      const ang = k * 2.1 + i * 0.7;
      const dist = 0.22 + k * 0.14;
      const scM = 0.75 + (k === 0 ? 0.35 : 0);
      const st = new THREE.Mesh(stemGeo, stemMat);
      st.position.set(Math.cos(ang) * dist, 0.18 * scM, Math.sin(ang) * dist);
      st.scale.setScalar(scM);
      const cp = new THREE.Mesh(capGeo, capMat);
      cp.position.set(st.position.x, 0.36 * scM, st.position.z);
      cp.scale.setScalar(scM);
      cluster.add(st, cp);
    }
    sc.add(cluster);
  }

  // Helper to bake static InstancedMeshes with per-instance colors & safe bounding spheres
  const bakeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.MeshStandardMaterial,
    items: Inst[],
    castShadow: boolean,
    receiveShadow: boolean,
  ) => {
    if (items.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    im.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx, it.ry, it.rz);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      color.setHex(it.col);
      im.setColorAt(i, color);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    sc.add(im);
  };

  bakeInstanced(
    new THREE.DodecahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0.06, flatShading: true }),
    rockBases,
    true,
    true,
  );
  bakeInstanced(
    new THREE.CylinderGeometry(0.76, 1.02, 1.75, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.08, flatShading: true }),
    cliffPillars,
    true,
    true,
  );
  bakeInstanced(
    new THREE.DodecahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.03 }),
    mossCaps,
    false,
    true,
  );
  bakeInstanced(
    new THREE.CylinderGeometry(0.7, 1.15, 1.0, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    treeTrunks,
    true,
    true,
  );
  bakeInstanced(
    new THREE.ConeGeometry(1.0, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }),
    treeCrownsLow,
    true,
    true,
  );
  bakeInstanced(
    new THREE.ConeGeometry(1.0, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true }),
    treeCrownsHigh,
    true,
    true,
  );

  // River Shoreline Boulders, Reeds, Lily Pads, Mid-River Stone Ford & Scuttle Crab Speed Shrines
  const reedItems: Inst[] = [];
  const riverRockItems: Inst[] = [];
  const riverSamples = getRiverCurveSamples();
  for (let i = 2; i < riverSamples.length - 2; i++) {
    const s = riverSamples[i];
    const prev = riverSamples[i - 1];
    const next = riverSamples[i + 1];
    // Skip right across Mid Lane intersection
    if (Math.hypot(s.x, s.z) < 11.5) continue;
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tLen = Math.hypot(tx, tz) || 1;
    const nx = -tz / tLen;
    const nz = tx / tLen;

    for (const sideSign of [-1, 1]) {
      const h = hash2(i, sideSign, 29);
      const rx = s.x + nx * sideSign * (s.hw + 0.8 + h * 1.1);
      const rz = s.z + nz * sideSign * (s.hw + 0.8 + h * 1.1);
      if (Math.hypot(rx - DRAGON_PIT.x, rz - DRAGON_PIT.z) < DRAGON_PIT.radius + 3.0) continue;
      if (Math.hypot(rx - BARON_PIT.x, rz - BARON_PIT.z) < BARON_PIT.radius + 3.0) continue;
      // Keep river shoreline boulders & reeds strictly inside the jungle/river corridor, never touching Top/Bot lanes!
      if (Math.abs(rx) > 40.5 * MAP_SCALE || Math.abs(rz) > 40.5 * MAP_SCALE) continue;

      if (h > 0.3) {
        riverRockItems.push({
          x: rx,
          y: 0.2 + h * 0.18,
          z: rz,
          rx: h * 0.6,
          ry: h * 5.2,
          rz: (h - 0.5) * 0.4,
          sx: 0.72 + h * 0.7,
          sy: 0.36 + h * 0.24,
          sz: 0.68 + h * 0.65,
          col: i % 2 ? 0x57606b : 0x4b535e,
        });
      }
      if (h < 0.78) {
        for (let r = 0; r < 3; r++) {
          const a = h * 6 + r * 2.1;
          reedItems.push({
            x: rx + Math.cos(a) * 0.8,
            y: 0.58,
            z: rz + Math.sin(a) * 0.8,
            rx: (r - 1) * 0.14,
            ry: a,
            rz: (r - 1) * 0.1,
            sx: 0.13,
            sy: 1.15 + h * 0.5,
            sz: 0.13,
            col: r % 2 ? 0x2f7c42 : 0x4c8c38,
          });
        }
      }
    }
  }
  bakeInstanced(
    new THREE.DodecahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true }),
    riverRockItems,
    true,
    true,
  );
  bakeInstanced(
    new THREE.ConeGeometry(0.65, 1.0, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
    reedItems,
    false,
    true,
  );

  // Scuttle Crab Basin Speed Shrines + Submerged Stepping Stones + Floating Lily Pads
  const scuttleShrines: [number, number][] = [
    [-19.5 * MAP_SCALE, -23.0 * MAP_SCALE],
    [23.0 * MAP_SCALE, 19.5 * MAP_SCALE],
  ];
  const padGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.04, 12);
  const padMat = mkMat(0x2d7a47, 0.72, 0.05);
  const flowerMat = mkMat(0xfde68a, 0.45, 0.08, 0xfbbf24, 0.35);
  for (const [sx, sz] of scuttleShrines) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);

    // Sculpted circular river shrine stone dais slightly submerged under the crystal river water
    const stoneBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.9, 0.12, 18),
      mkMat(0x525d69, 0.84, 0.12),
    );
    stoneBase.position.y = 0.03;
    stoneBase.receiveShadow = true;
    sg.add(stoneBase);

    const innerShrine = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.35, 18),
      mkMat(0x2dd4bf, 0.3, 0.2, 0x0d9488, 0.9),
    );
    innerShrine.rotation.x = -Math.PI / 2;
    innerShrine.position.y = 0.095;
    sg.add(innerShrine);

    const outerRune = new THREE.Mesh(
      new THREE.RingGeometry(2.85, 3.1, 24),
      mkMat(0x38bdf8, 0.35, 0.2, 0x0284c7, 0.65),
    );
    outerRune.rotation.x = -Math.PI / 2;
    outerRune.position.y = 0.095;
    sg.add(outerRune);

    // 4 carved boundary marker stones + lily pads drifting nearby
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 + 0.35;
      const dist = 4.6 + (k % 2) * 1.4;
      if (k < 4) {
        const marker = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mkMat(0x4b5563, 0.88));
        marker.position.set(Math.cos(ang) * 3.85, 0.14, Math.sin(ang) * 3.85);
        marker.scale.set(1.2, 0.55, 1.0);
        sg.add(marker);
      }
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(Math.cos(ang) * dist, 0.04, Math.sin(ang) * dist);
      pad.scale.set(0.8 + (k % 3) * 0.22, 1, 0.8 + (k % 2) * 0.2);
      sg.add(pad);
      if (k % 2 === 0) {
        const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flowerMat);
        fl.position.set(pad.position.x + 0.1, 0.09, pad.position.z);
        sg.add(fl);
      }
    }
    sc.add(sg);
  }

  // Mid-River Stone Ford / Shallow Stepping Pavers where Mid Lane crosses the River
  const fordStoneMat = mkMat(0x6d6c64, 0.85, 0.1);
  for (let row = -2; row <= 2; row++) {
    for (let col = -2; col <= 2; col++) {
      const along = row * 2.8 + (col % 2 ? 0.8 : -0.8);
      const across = col * 3.3;
      const wx = along * 0.707 + across * 0.707;
      const wz = along * 0.707 - across * 0.707;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 2.0), fordStoneMat);
      slab.position.set(wx, 0.05, wz);
      slab.rotation.y = Math.PI / 4 + ((row + col) % 2) * 0.06;
      slab.receiveShadow = true;
      sc.add(slab);
    }
  }

  // Sculpted Top-Left & Bot-Right Corner Alcoves (curved cobblestone plazas, outer retaining wall, braziers & stone ruins)
  const stoneSlabMat = mkMat(0x6c6e69, 0.88, 0.08);
  const darkParapetMat = mkMat(0x454c54, 0.84, 0.12);
  const mossRuinsMat = mkMat(0x3a643d, 0.86, 0.05);
  const torchBowlMat = mkMat(0x3f362d, 0.72, 0.35);
  const torchFlameMat = mkMat(0xfbbf24, 0.2, 0.1, 0xf97316, 1.95);
  const violetCrystalMat = mkMat(0xc084fc, 0.2, 0.3, 0x7c3aed, 1.45);

  const buildLaneAlcove = (cornerX: number, cornerZ: number, outwardSign: -1 | 1) => {
    const cx = (cornerX + outwardSign * 2.2) * MAP_SCALE;
    const cz = (cornerZ + outwardSign * 2.2) * MAP_SCALE;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);

    // Tiered circular stone courtyard plaza
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.4, 0.09, 24), stoneSlabMat);
    plaza.position.y = 0.032;
    plaza.receiveShadow = true;
    const innerRunes = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.7, 24),
      mkMat(outwardSign < 0 ? 0x52616b : 0x7a6c56, 0.82, 0.14),
    );
    innerRunes.rotation.x = -Math.PI / 2;
    innerRunes.position.y = 0.085;
    grp.add(plaza, innerRunes);

    // Carved flagstone stepping pavers fanning inside the pocket
    for (let pIdx = 0; pIdx < 6; pIdx++) {
      const ang = (outwardSign < 0 ? -Math.PI * 0.75 : Math.PI * 0.25) + (pIdx - 2.5) * 0.28;
      const dist = 5.4 + (pIdx % 2) * 1.1;
      const paver = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.5), stoneSlabMat);
      paver.position.set(Math.cos(ang) * dist, 0.065, Math.sin(ang) * dist);
      paver.rotation.y = -ang;
      paver.receiveShadow = true;
      grp.add(paver);
    }

    // Semicircular low stone retaining parapet wall ONLY along the outer back arc (mouth stays wide open!)
    const baseAngle = outwardSign < 0 ? -Math.PI * 0.75 : Math.PI * 0.25;
    const arcSpan = Math.PI * 0.88;
    const parapetR = 8.95;
    const segCount = 12;
    for (let i = 0; i <= segCount; i++) {
      const f = i / segCount - 0.5;
      const a = baseAngle + f * arcSpan;
      const wx = Math.cos(a) * parapetR;
      const wz = Math.sin(a) * parapetR;
      const block = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.35, 1.45), darkParapetMat);
      block.position.set(wx, 0.66, wz);
      block.rotation.y = -a + Math.PI / 2;
      block.castShadow = block.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.24, 1.65), stoneSlabMat);
      coping.position.set(wx, 1.4, wz);
      coping.rotation.y = -a + Math.PI / 2;
      grp.add(block, coping);

      // Push obstacle circle ONLY along the outer wall rim so alcove interior is 100% walkable
      obs.push({ x: cx + wx, z: cz + wz, r: 1.15 });

      // Warm glowing orange brazier torches along the parapet
      if (i === 1 || i === 6 || i === 11) {
        const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.55, 8), torchBowlMat);
        pedestal.position.set(wx, 1.72, wz);
        const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), torchFlameMat);
        fire.position.set(wx, 2.24, wz);
        grp.add(pedestal, fire);
      }
    }

    // Ruined mossy stone altar monument tucked cleanly near the outer wall center (non-blocking rim)
    const altarDist = 6.95;
    const ax = Math.cos(baseAngle) * altarDist;
    const az = Math.sin(baseAngle) * altarDist;
    const altarBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.7, 1.9), stoneSlabMat);
    altarBase.position.set(ax, 0.35, az);
    altarBase.rotation.y = -baseAngle;
    altarBase.castShadow = altarBase.receiveShadow = true;
    const altarTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mossRuinsMat);
    altarTop.scale.set(1.25, 0.72, 0.95);
    altarTop.position.set(ax, 0.85, az);
    altarTop.castShadow = true;
    grp.add(altarBase, altarTop);
    obs.push({ x: cx + ax, z: cz + az, r: 1.15 });

    sc.add(grp);
  };

  buildLaneAlcove(-50, -50, -1); // Top-Left Alcove
  buildLaneAlcove(50, 50, 1); // Bot-Right Alcove

  // Baron Pit Void Crystal Shards & Top-River Void Veins (matching Top Screenshot)
  const voidShardPos: [number, number, number][] = [
    [-23.5, -24.2, 0.9],
    [-22.2, -31.0, 1.05],
    [-14.5, -29.8, 0.85],
    [-29.2, -17.6, 0.9],
    [-33.5, -22.2, 0.75],
    [-16.8, -6.2, 0.8],
  ];
  for (const [vx, vz, vs] of voidShardPos) {
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.28 * vs, 1.15 * vs, 5), violetCrystalMat);
    cr.position.set(vx * MAP_SCALE, 1.15 * vs, vz * MAP_SCALE);
    cr.rotation.set(0.22, vx, -0.18);
    sc.add(cr);
  }

  // Outer Perimeter Cliff Embankments & Lanterns framing Bot & Top edges outside playable lanes
  const outerCliffNodes: Inst[] = [];
  const outerCliffCapNodes: Inst[] = [];
  const outerTreeTrunk: Inst[] = [];
  const outerTreeLow: Inst[] = [];
  const outerTreeHigh: Inst[] = [];

  const pushOuterCliff = (wx: number, wz: number, colRock: number, colMoss: number, scale = 1.0, addTree = true) => {
    const h = hash2(wx, wz, 41);
    outerCliffNodes.push({
      x: wx,
      y: 1.2 * scale,
      z: wz,
      rx: (h - 0.5) * 0.2,
      ry: h * 6.28,
      rz: (h - 0.5) * 0.2,
      sx: 2.8 * scale,
      sy: 2.5 * scale,
      sz: 2.8 * scale,
      col: colRock,
    });
    outerCliffCapNodes.push({
      x: wx,
      y: 2.4 * scale,
      z: wz,
      rx: 0,
      ry: h * 6.28,
      rz: 0,
      sx: 2.6 * scale,
      sy: 0.55 * scale,
      sz: 2.6 * scale,
      col: colMoss,
    });
    if (addTree && h > 0.32) {
      const ts = (0.85 + h * 0.45) * scale;
      const baseH = 2.4 * scale;
      outerTreeTrunk.push({
        x: wx,
        y: baseH + 0.65 * ts,
        z: wz,
        rx: 0,
        ry: 0,
        rz: 0,
        sx: 0.3 * ts,
        sy: 1.3 * ts,
        sz: 0.3 * ts,
        col: 0x4b3523,
      });
      outerTreeLow.push({
        x: wx,
        y: baseH + 1.75 * ts,
        z: wz,
        rx: 0,
        ry: h * 6.28,
        rz: 0,
        sx: 1.45 * ts,
        sy: 1.85 * ts,
        sz: 1.45 * ts,
        col: colMoss === 0x265d3b ? 0x174d33 : 0x295628,
      });
      outerTreeHigh.push({
        x: wx,
        y: baseH + 2.75 * ts,
        z: wz,
        rx: 0,
        ry: h * 3.14,
        rz: 0,
        sx: 1.0 * ts,
        sy: 1.45 * ts,
        sz: 1.0 * ts,
        col: colMoss === 0x265d3b ? 0x236a43 : 0x396e2f,
      });
    }
  };

  // Sculpted outer cliffs strictly outside playable lane bounds (> 57.5*MAP_SCALE) with openings reserved for Top-Left & Bot-Right alcoves
  for (let s = -58; s <= 58; s += 4.2) {
    // Bottom edge (z = +59*S) — leaves Bot-Right alcove open for s > 41
    if (s < 41) pushOuterCliff(s * MAP_SCALE, 59.4 * MAP_SCALE, 0x4a525d, 0x265d3b, 1.05, true);
    // Right edge (x = +59*S) — leaves Bot-Right alcove open for s > 41
    if (s < 41) pushOuterCliff(59.4 * MAP_SCALE, s * MAP_SCALE, 0x5c4c3d, 0x3b582a, 1.05, true);
    // Top edge (z = -59*S) — leaves Top-Left alcove open for s < -41
    if (s > -41) pushOuterCliff(s * MAP_SCALE, -59.4 * MAP_SCALE, 0x554b42, 0x39562b, 1.05, true);
    // Left edge (x = -59*S) — leaves Top-Left alcove open for s < -41
    if (s > -41) pushOuterCliff(-59.4 * MAP_SCALE, s * MAP_SCALE, 0x424d5c, 0x265d3b, 1.05, true);
  }

  // Bot & Top Outer Wall Glowing Rune Lanterns (matching Bot lane warm torches)
  const outerTorches: [number, number][] = [
    [22 * MAP_SCALE, 57.6 * MAP_SCALE],
    [35 * MAP_SCALE, 57.6 * MAP_SCALE],
    [57.6 * MAP_SCALE, 22 * MAP_SCALE],
    [57.6 * MAP_SCALE, 35 * MAP_SCALE],
    [-22 * MAP_SCALE, -57.6 * MAP_SCALE],
    [-35 * MAP_SCALE, -57.6 * MAP_SCALE],
    [-57.6 * MAP_SCALE, -22 * MAP_SCALE],
    [-57.6 * MAP_SCALE, -35 * MAP_SCALE],
  ];
  for (const [tx, tz] of outerTorches) {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, 1.65, tz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.45, 7), torchBowlMat);
    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), torchFlameMat);
    ember.position.y = 0.46;
    tGrp.add(bowl, ember);
    sc.add(tGrp);
  }

  bakeInstanced(
    new THREE.DodecahedronGeometry(1.0, 0),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.06, flatShading: true }),
    outerCliffNodes,
    true,
    true,
  );
  bakeInstanced(
    new THREE.DodecahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.04 }),
    outerCliffCapNodes,
    false,
    true,
  );
  bakeInstanced(
    new THREE.CylinderGeometry(0.7, 1.15, 1.0, 6),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }),
    outerTreeTrunk,
    true,
    true,
  );
  bakeInstanced(
    new THREE.ConeGeometry(1.0, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, flatShading: true }),
    outerTreeLow,
    true,
    true,
  );
  bakeInstanced(
    new THREE.ConeGeometry(1.0, 1.0, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, flatShading: true }),
    outerTreeHigh,
    true,
    true,
  );
}
