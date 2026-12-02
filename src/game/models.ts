import * as THREE from 'three';
import { ChampId, DRAGON_DEFS, DragonElement, JUNGLE_PETS, JunglePetId, MonsterDef, SkinDef, SkinThemeTag, TC } from './types';

let modelMaxAnisotropy = 4;

export function setModelMaxAnisotropy(n: number) {
  modelMaxAnisotropy = Math.min(8, Math.max(1, Math.floor(n || 4)));
}

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  isDataMap = false,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = isDataMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  t.anisotropy = modelMaxAnisotropy;
  t.needsUpdate = true;
  return t;
}

let cachedMats: {
  skin: THREE.MeshStandardMaterial;
  scarf: THREE.MeshStandardMaterial;
  hakama: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  steel: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  gold: THREE.MeshPhysicalMaterial;
  blade: THREE.MeshPhysicalMaterial;
  tsuka: THREE.MeshStandardMaterial;
  saya: THREE.MeshPhysicalMaterial;
  whiteCloth: THREE.MeshStandardMaterial;
} | null = null;

function getYasuoMaterials() {
  if (cachedMats) return cachedMats;

  const clothTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#507299';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < s; i += 4) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(s, i);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, s);
      ctx.stroke();
    }
  }, 2, 2);

  const hakamaTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#334c6c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 16) {
      ctx.fillStyle = 'rgba(12, 22, 36, 0.35)';
      ctx.fillRect(i, 0, 5, s);
      ctx.fillStyle = 'rgba(130, 170, 215, 0.14)';
      ctx.fillRect(i + 5, 0, 3, s);
    }
  }, 2, 1);

  const ropeTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#82502c';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#b47849';
    ctx.lineWidth = 6;
    for (let i = -s; i < s * 2; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4e2c15';
    ctx.lineWidth = 3;
    for (let i = -s + 8; i < s * 2; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
  }, 4, 1);

  const tsukaTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#754120';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#e2d2be';
    ctx.lineWidth = 10;
    for (let y = -s; y < s * 2; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + s * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s, y);
      ctx.lineTo(0, y + s * 0.5);
      ctx.stroke();
    }
  }, 1, 3);

  const bladeTex = makeCanvasTex(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, '#8091a5');
    g.addColorStop(0.6, '#d9e7f5');
    g.addColorStop(0.88, '#f5fbff');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    // Hamon wavy temper line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let y = 0; y <= s; y += 8) {
      const x = s * 0.74 + Math.sin(y * 0.14) * 10;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  cachedMats = {
    skin: new THREE.MeshStandardMaterial({ color: 0xd99e78, roughness: 0.68, metalness: 0.02 }),
    scarf: new THREE.MeshStandardMaterial({
      color: 0x6286ae,
      map: clothTex,
      roughness: 0.88,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
    hakama: new THREE.MeshStandardMaterial({
      color: 0x3b587c,
      map: hakamaTex,
      roughness: 0.84,
      metalness: 0.05,
    }),
    rope: new THREE.MeshStandardMaterial({
      color: 0x996037,
      map: ropeTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
    leather: new THREE.MeshStandardMaterial({ color: 0x52311d, roughness: 0.72, metalness: 0.08 }),
    steel: new THREE.MeshPhysicalMaterial({
      color: 0x9aa9be,
      roughness: 0.24,
      metalness: 0.88,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x455264, roughness: 0.36, metalness: 0.82 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x2d1e2b, roughness: 0.75, metalness: 0.08 }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xdcb04c,
      roughness: 0.25,
      metalness: 0.92,
      clearcoat: 0.4,
    }),
    blade: new THREE.MeshPhysicalMaterial({
      color: 0xeaf6ff,
      map: bladeTex,
      roughness: 0.12,
      metalness: 0.94,
      clearcoat: 0.7,
      clearcoatRoughness: 0.1,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.12,
    }),
    tsuka: new THREE.MeshStandardMaterial({ color: 0x8a512a, map: tsukaTex, roughness: 0.82, metalness: 0.05 }),
    saya: new THREE.MeshPhysicalMaterial({
      color: 0x111a33,
      roughness: 0.18,
      metalness: 0.2,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    }),
    whiteCloth: new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.85, metalness: 0.02 }),
  };

  return cachedMats;
}

export const mk = (g: THREE.BufferGeometry, col: number, e = 0) => {
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.7,
      emissive: e ? col : 0,
      emissiveIntensity: e,
    }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
};

export const at = <T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T => {
  m.position.set(x, y, z);
  return m;
};

export interface ChampRig {
  kind: ChampId;
  torso: THREE.Group;
  orb: THREE.Group;
  headGroup?: THREE.Group;
  hand: THREE.Group;
  sg: THREE.Group;
  leftArm?: THREE.Group;
  leftHand?: THREE.Group;
  leftSg?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  backLeftLeg?: THREE.Group;
  backRightLeg?: THREE.Group;
  ponytail?: THREE.Group;
  scarfTails?: THREE.Group;
  bladeMat?: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  leftBladeMat?: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  q3Aura?: THREE.Group;
  dianaWOrbs?: THREE.Group;
  chains?: THREE.Group[];
  voliIceSpikes?: THREE.Group;
  voliClawGlowMats?: THREE.MeshStandardMaterial[];
  zacHeadTendril?: THREE.Group;
  zacCore?: THREE.Object3D;
  zacRightFist?: THREE.Object3D;
  zacLeftFist?: THREE.Object3D;
  zacSlimeMats?: THREE.MeshPhysicalMaterial[];
  hecEFlame?: THREE.Group;
  panthPlumeGroup?: THREE.Group;
  panthShieldGroup?: THREE.Group;
  panthShieldCoreMat?: THREE.MeshStandardMaterial;
  panthEShieldWall?: THREE.Group;
  settRightFistGlow?: THREE.Mesh;
  settLeftFistGlow?: THREE.Mesh;
  settRightFistMat?: THREE.MeshStandardMaterial;
  settLeftFistMat?: THREE.MeshStandardMaterial;
  settHairGlowMat?: THREE.MeshStandardMaterial;
  shieldMesh: THREE.Mesh;
  skinAccent?: number;
  skinTrim?: number;
  skinPrimary?: number;
  skinCloak?: number;
  skinTag?: SkinThemeTag;
  skinId?: string;
  skinWings?: THREE.Group[];
  skinSpinGroup?: THREE.Group;
  blitzRocketFist?: THREE.Group;
  blitzStacks?: THREE.Group;
  blitzCoilMat?: THREE.MeshStandardMaterial;
  blitzEyeMat?: THREE.MeshStandardMaterial;
  skinOrbital?: THREE.Group;
  skinAuraRing?: THREE.Mesh;
  skinEmissiveMats?: THREE.MeshStandardMaterial[];
  mfLeftMuzzle?: THREE.Object3D;
  mfRightMuzzle?: THREE.Object3D;
  lbStaffOrb?: THREE.Object3D;
  lucianLeftMuzzle?: THREE.Object3D;
  lucianRightMuzzle?: THREE.Object3D;
  yiGoggleMats?: THREE.MeshStandardMaterial[];
  yiBladeGlowMat?: THREE.MeshStandardMaterial;
  yiSwordAura?: THREE.Mesh;
  yiMeditateAura?: THREE.Group;
  leeBlindfoldMat?: THREE.MeshStandardMaterial;
  leeFistAuras?: THREE.Mesh[];
  viegoCrown?: THREE.Group;
  viegoHeartMat?: THREE.MeshStandardMaterial;
  viegoMistRibbons?: THREE.Group;
  viegoBladeAura?: THREE.Mesh;
  viegoPossessAura?: THREE.Mesh;
  xinGuardRing?: THREE.Group;
  xinSpearGlowMat?: THREE.MeshStandardMaterial;
  xinGemMat?: THREE.MeshStandardMaterial;
  xinRibbonGroup?: THREE.Group;
  aatroxWings?: THREE.Group;
  aatroxHeartMat?: THREE.MeshStandardMaterial;
  aatroxEyeMat?: THREE.MeshStandardMaterial;
  aatroxSwordMat?: THREE.MeshStandardMaterial;
  kaynBladeMat?: THREE.MeshStandardMaterial;
  kaynEyeMat?: THREE.MeshStandardMaterial;
  kaynHairMat?: THREE.MeshStandardMaterial;
  kaynHornGroup?: THREE.Group;
  kaynShadowCloak?: THREE.Group;
  kaynArmorMat?: THREE.MeshStandardMaterial;
  kaynArmCorruptMat?: THREE.MeshStandardMaterial;
}

function buildKatanaGroup(mats: ReturnType<typeof getYasuoMaterials>): {
  katana: THREE.Group;
  bladeMat: THREE.MeshPhysicalMaterial;
} {
  const katana = new THREE.Group();
  const bladeMat = mats.blade.clone();

  // Curved katana blade built from ExtrudeGeometry profile
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.lineTo(0.045, 0);
  bladeShape.quadraticCurveTo(0.07, 1.05, 0.15, 2.05);
  bladeShape.lineTo(0.24, 2.38); // kissaki tip
  bladeShape.quadraticCurveTo(0.06, 2.22, -0.02, 1.65);
  bladeShape.quadraticCurveTo(-0.04, 0.85, -0.045, 0);

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 18,
  });
  bladeGeo.translate(0, 0, -0.013);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.castShadow = true;
  blade.position.y = 0.08;
  katana.add(blade);

  // Habaki blade collar
  const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.06), mats.gold);
  habaki.position.set(0, 0.05, 0);
  katana.add(habaki);

  // Ornate Cloud/Wind-scroll Silver Tsuba (Guard) matching HK8505 image
  const tsubaShape = new THREE.Shape();
  tsubaShape.moveTo(-0.26, 0.03);
  tsubaShape.bezierCurveTo(-0.18, 0.16, -0.06, 0.14, 0, 0.08);
  tsubaShape.bezierCurveTo(0.08, 0.16, 0.22, 0.18, 0.3, 0.04);
  tsubaShape.bezierCurveTo(0.22, -0.06, 0.12, -0.08, 0.06, -0.05);
  tsubaShape.bezierCurveTo(0, -0.1, -0.14, -0.1, -0.26, 0.03);

  const tsubaGeo = new THREE.ExtrudeGeometry(tsubaShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  tsubaGeo.translate(0, 0, -0.022);
  tsubaGeo.rotateX(Math.PI / 2);
  const tsuba = new THREE.Mesh(tsubaGeo, mats.steel);
  tsuba.castShadow = true;
  katana.add(tsuba);

  // Diamond-wrapped brown Tsuka handle (slightly curved)
  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.62, 10), mats.tsuka);
  tsuka.position.set(-0.015, -0.33, 0);
  tsuka.rotation.z = -0.05;
  tsuka.castShadow = true;
  katana.add(tsuka);

  // Cloud-scroll silver Kashira pommel
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.steel);
  pommel.scale.set(1.2, 0.9, 0.85);
  pommel.position.set(-0.035, -0.66, 0);
  katana.add(pommel);

  const pommelHorn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), mats.steel);
  pommelHorn.position.set(-0.08, -0.71, 0);
  pommelHorn.rotation.z = 0.8;
  katana.add(pommelHorn);

  return { katana, bladeMat };
}

function buildSayaScabbard(mats: ReturnType<typeof getYasuoMaterials>): THREE.Group {
  const sayaGroup = new THREE.Group();

  // Curved scabbard path
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, -0.75, 0),
    new THREE.Vector3(0.12, -1.5, 0),
    new THREE.Vector3(0.24, -2.15, 0),
  ]);
  const sayaBody = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.062, 10, false), mats.saya);
  sayaBody.scale.set(1.15, 1, 0.58);
  sayaBody.castShadow = true;
  sayaGroup.add(sayaBody);

  // Silver curved throat guard at mouth (matching HK8505)
  const throat = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), mats.steel);
  throat.position.set(-0.04, 0.04, 0);
  throat.rotation.z = 0.7;
  sayaGroup.add(throat);

  // White cloth wrap around upper scabbard
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.07, 0.42, 12), mats.whiteCloth);
  wrap.scale.set(1.15, 1, 0.64);
  wrap.position.set(0.012, -0.28, 0);
  sayaGroup.add(wrap);

  // Trailing white sageo cord ribbons
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, -0.24, 0.04),
    new THREE.Vector3(0.14, -0.7, 0.1),
    new THREE.Vector3(0.26, -1.25, 0.06),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 10, 0.018, 6, false), mats.whiteCloth);
  sayaGroup.add(cord);

  // Silver kojiri end cap
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.steel);
  tip.scale.set(1.1, 1.3, 0.62);
  tip.position.set(0.24, -2.15, 0);
  sayaGroup.add(tip);

  return sayaGroup;
}

export function buildYasuoModel(root: THREE.Group, team: number): ChampRig {
  const mats = getYasuoMaterials();

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  // Team ring on ground
  const ring = mk(new THREE.TorusGeometry(0.92, 0.065, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Lower body: Pleated Hakama & Armored Greaves
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.24, 1.08, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.24, 1.08, 0);

  const buildLeg = (legGroup: THREE.Group, isLeft: boolean) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.65, 10), mats.hakama);
    thigh.position.y = -0.32;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Greave armor plate
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.46, 8), mats.darkSteel);
    shin.position.set(0, -0.76, 0.02);
    shin.castShadow = true;
    legGroup.add(shin);

    const shinTrim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 6, 12), mats.steel);
    shinTrim.rotation.x = Math.PI / 2;
    shinTrim.position.set(0, -0.56, 0.02);
    legGroup.add(shinTrim);

    // Sandal / foot
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.34), mats.leather);
    foot.position.set(0, -1.03, 0.08);
    foot.castShadow = true;
    legGroup.add(foot);

    // Loose hakama skirt flap on hip
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.36), mats.hakama);
    flap.position.set(isLeft ? 0.08 : -0.08, -0.26, 0);
    flap.rotation.z = isLeft ? -0.14 : 0.14;
    flap.castShadow = true;
    legGroup.add(flap);
  };
  buildLeg(leftLeg, true);
  buildLeg(rightLeg, false);
  root.add(leftLeg, rightLeg);

  // Torso group (pivots for lunges & slashes)
  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Pelvis / Hakama waist wrap
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.4, 12), mats.hakama);
  pelvis.position.y = 0.06;
  pelvis.castShadow = true;
  torso.add(pelvis);

  // Iconic Thick Braided Rope Belt (Obi)
  const ropeMain = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.095, 10, 22), mats.rope);
  ropeMain.rotation.x = Math.PI / 2;
  ropeMain.position.y = 0.18;
  ropeMain.castShadow = true;
  torso.add(ropeMain);

  const ropeUpper = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.065, 8, 20), mats.rope);
  ropeUpper.rotation.x = Math.PI / 2;
  ropeUpper.rotation.y = 0.12;
  ropeUpper.position.y = 0.28;
  torso.add(ropeUpper);

  // Rope belt dangling tails on left-front hip
  const ropeTail1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.65, 8), mats.rope);
  ropeTail1.position.set(0.38, -0.05, 0.28);
  ropeTail1.rotation.z = -0.25;
  ropeTail1.rotation.x = 0.18;
  torso.add(ropeTail1);

  const ropeTail2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.55, 8), mats.rope);
  ropeTail2.position.set(0.3, -0.1, 0.36);
  ropeTail2.rotation.z = -0.12;
  ropeTail2.rotation.x = 0.24;
  torso.add(ropeTail2);

  // Muscular Bare Chest & Abs
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.92, 12), mats.skin);
  chest.scale.set(1.12, 1, 0.78);
  chest.position.y = 0.68;
  chest.castShadow = true;
  torso.add(chest);

  // Diagonal brown leather chest strap
  const strapCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, 1.08, 0.28),
    new THREE.Vector3(0.0, 0.75, 0.38),
    new THREE.Vector3(0.42, 0.34, 0.24),
    new THREE.Vector3(0.34, 0.32, -0.28),
    new THREE.Vector3(-0.24, 0.95, -0.32),
  ]);
  const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.05, 8, true), mats.leather);
  torso.add(strap);

  // Slate-Blue Draped Scarf / Mantle around shoulders & neck
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 10, 20), mats.scarf);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.scale.set(1.22, 1.05, 1.0);
  scarfCollar.position.set(0, 1.15, 0.02);
  scarfCollar.castShadow = true;
  torso.add(scarfCollar);

  const scarfDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 0.42, 12, 1, true, -0.8, 3.6), mats.scarf);
  scarfDrape.position.set(0, 0.96, 0.06);
  scarfDrape.rotation.y = -0.9;
  scarfDrape.castShadow = true;
  torso.add(scarfDrape);

  // Flowing Tattered Scarf Tails behind shoulders
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.05, -0.28);
  const tailGeo = new THREE.BoxGeometry(0.46, 0.85, 0.05);
  const tailA = new THREE.Mesh(tailGeo, mats.scarf);
  tailA.position.set(0.12, -0.35, -0.18);
  tailA.rotation.x = 0.48;
  tailA.rotation.z = -0.18;
  const tailB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.04), mats.scarf);
  tailB.position.set(-0.18, -0.28, -0.14);
  tailB.rotation.x = 0.36;
  tailB.rotation.z = 0.22;
  scarfTails.add(tailA, tailB);
  torso.add(scarfTails);

  // Head & Face
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0.02);
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mats.skin);
  head.scale.set(0.95, 1.08, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Lower face covered by blue scarf mask
  const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.2, 12), mats.scarf);
  mask.position.set(0, -0.1, 0.03);
  headGroup.add(mask);

  // Intense dark eyebrows + hair crown
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.hair,
  );
  hairCap.position.set(0, 0.03, -0.02);
  hairCap.rotation.x = -0.15;
  headGroup.add(hairCap);

  // Gold hairband ring at crown
  const hairBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 8, 14), mats.gold);
  hairBand.position.set(0, 0.3, -0.14);
  hairBand.rotation.x = Math.PI * 0.35;
  headGroup.add(hairBand);

  // Iconic High Spiky Sweeping Ponytail
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.3, -0.14);
  const ponyCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.28, -0.22),
    new THREE.Vector3(0.04, 0.36, -0.62),
    new THREE.Vector3(0.08, 0.12, -0.96),
  ]);
  const ponyMain = new THREE.Mesh(new THREE.TubeGeometry(ponyCurve1, 14, 0.13, 8, false), mats.hair);
  ponyMain.castShadow = true;
  ponytail.add(ponyMain);

  // Spiky upper & side tufts on ponytail
  const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.56, 7), mats.hair);
  spike1.position.set(0.04, 0.32, -0.45);
  spike1.rotation.x = -1.15;
  const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 7), mats.hair);
  spike2.position.set(-0.08, 0.18, -0.58);
  spike2.rotation.x = -1.55;
  spike2.rotation.z = 0.3;
  const spike3 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.48, 7), mats.hair);
  spike3.position.set(0.1, 0.15, -0.56);
  spike3.rotation.x = -1.55;
  spike3.rotation.z = -0.25;
  ponytail.add(spike1, spike2, spike3);
  headGroup.add(ponytail);

  // Left Arm + Iconic Layered Wing/Feather Steel Pauldron (on +X side = character's left!)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.58, 1.05, 0);
  torso.add(leftArm);

  // 4 Layered pointed steel wing plates
  const wingAngles = [
    { x: 0.14, y: 0.34, z: 0, rz: -0.35, sy: 0.72, sx: 0.28 },
    { x: 0.26, y: 0.22, z: -0.02, rz: -0.65, sy: 0.65, sx: 0.24 },
    { x: 0.34, y: 0.08, z: -0.03, rz: -0.95, sy: 0.56, sx: 0.22 },
    { x: 0.36, y: -0.06, z: -0.03, rz: -1.25, sy: 0.46, sx: 0.2 },
  ];
  wingAngles.forEach(w => {
    const bladePlate = new THREE.Mesh(new THREE.ConeGeometry(w.sx, w.sy, 4), mats.steel);
    bladePlate.scale.set(0.45, 1, 1.35);
    bladePlate.position.set(w.x, w.y, w.z);
    bladePlate.rotation.z = w.rz;
    bladePlate.castShadow = true;
    leftArm.add(bladePlate);
  });

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.46, 8), mats.skin);
  lUpper.position.set(0.12, -0.22, 0);
  lUpper.rotation.z = 0.2;
  leftArm.add(lUpper);

  const lBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.11, 0.44, 8), mats.darkSteel);
  lBracer.position.set(0.18, -0.58, 0.1);
  lBracer.rotation.x = -0.35;
  leftArm.add(lBracer);

  // Scabbard (Saya) mounted at left hip
  const saya = buildSayaScabbard(mats);
  saya.position.set(0.46, 0.24, 0.08);
  saya.rotation.x = -0.92;
  saya.rotation.z = -0.22;
  torso.add(saya);

  // Right Arm + Sword Hand Orbit Rig (on -X side = character's right!)
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.56, 1.05, 0);
  torso.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.46, 8), mats.skin);
  rUpper.position.set(-0.1, -0.2, 0.04);
  rUpper.rotation.z = -0.18;
  rightArm.add(rUpper);

  const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 8), mats.darkSteel);
  rBracer.position.set(-0.14, -0.52, 0.18);
  rBracer.rotation.x = -0.55;
  rightArm.add(rBracer);

  const rBracerTrim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.022, 6, 12), mats.steel);
  rBracerTrim.rotation.x = Math.PI / 2 - 0.55;
  rBracerTrim.position.set(-0.14, -0.38, 0.1);
  rightArm.add(rBracerTrim);

  // Hand & Katana pivot
  const orb = new THREE.Group();
  torso.add(orb);
  const hand = new THREE.Group();
  hand.position.set(-0.68, 0.48, 0.34);
  orb.add(hand);

  const sg = new THREE.Group();
  const { katana, bladeMat } = buildKatanaGroup(mats);
  // Hold katana angled forward-right ready for Iaido slash
  katana.rotation.set(Math.PI * 0.42, 0.25, -0.32);
  sg.add(katana);
  hand.add(sg);

  // Q3 Tornado Ready Wind Aura around Yasuo
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  for (let i = 0; i < 2; i++) {
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15 + i * 0.28, 0.045, 8, 32, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x7dd3fc : 0xe0f2fe,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    auraRing.rotation.x = Math.PI / 2 + (i === 0 ? 0.2 : -0.2);
    auraRing.position.y = 1.0 + i * 0.65;
    q3Aura.add(auraRing);
  }
  root.add(q3Aura);

  // Flow Passive / Barrier Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.45;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'yasuo',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

const cachedGarenMats: Record<
  number,
  {
    plate: THREE.MeshPhysicalMaterial;
    darkSteel: THREE.MeshStandardMaterial;
    gold: THREE.MeshPhysicalMaterial;
    cape: THREE.MeshStandardMaterial;
    skin: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    sapphire: THREE.MeshStandardMaterial;
    blade: THREE.MeshPhysicalMaterial;
    leather: THREE.MeshStandardMaterial;
  }
> = {};

function getGarenMaterials(team: number) {
  if (cachedGarenMats[team]) return cachedGarenMats[team];
  const isRed = team === 1;

  const plateTex = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#eef3fa');
    g.addColorStop(0.5, '#cbd6e6');
    g.addColorStop(1, '#9ba8be');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = 'rgba(42, 110, 220, 0.25)';
    ctx.beginPath();
    ctx.moveTo(s * 0.5, 10);
    ctx.lineTo(s * 0.5, s - 10);
    ctx.stroke();
  });

  const capeTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = isRed ? '#991b1b' : '#1d4ed8';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = isRed ? '#6b1214' : '#13318c';
    for (let x = 0; x < s; x += 24) {
      ctx.fillRect(x, 0, 8, s);
    }
    ctx.fillStyle = '#e6b84c';
    ctx.fillRect(0, s - 12, s, 12);
  });

  const mats = {
    plate: new THREE.MeshPhysicalMaterial({
      map: plateTex,
      color: 0xe6edf8,
      roughness: 0.26,
      metalness: 0.85,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x2f3747,
      roughness: 0.48,
      metalness: 0.72,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: 0xe2b444,
      roughness: 0.22,
      metalness: 0.92,
      clearcoat: 0.5,
      emissive: 0x3b2606,
      emissiveIntensity: 0.2,
    }),
    cape: new THREE.MeshStandardMaterial({
      map: capeTex,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0xdca580,
      roughness: 0.7,
      metalness: 0.04,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: 0x3b2314,
      roughness: 0.84,
      metalness: 0.05,
    }),
    sapphire: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x2563eb,
      emissiveIntensity: 1.9,
      roughness: 0.15,
    }),
    blade: new THREE.MeshPhysicalMaterial({
      color: 0xf4f8ff,
      roughness: 0.14,
      metalness: 0.94,
      clearcoat: 0.65,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.15,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x3b2920,
      roughness: 0.78,
      metalness: 0.1,
    }),
  };
  cachedGarenMats[team] = mats;
  return mats;
}

export function buildGarenModel(root: THREE.Group, team: number): ChampRig {
  const mats = getGarenMaterials(team);

  // Ground contact shadow + team ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.08, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(0.98, 0.068, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Heavy Plate Greaves & Articulated Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.28, 1.08, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.28, 1.08, 0);

  const buildGarenLeg = (legGrp: THREE.Group, isLeft: boolean) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.56, 10), mats.darkSteel);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    legGrp.add(thigh);

    // Side thigh cuisse armor plate
    const cuisse = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.34), mats.plate);
    cuisse.position.set(isLeft ? 0.16 : -0.16, -0.26, 0);
    cuisse.rotation.z = isLeft ? -0.12 : 0.12;
    cuisse.castShadow = true;
    legGrp.add(cuisse);

    // Sculpted Poleyn knee guard
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.gold);
    knee.scale.set(0.95, 1.1, 0.85);
    knee.position.set(0, -0.54, 0.16);
    legGrp.add(knee);

    // Heavy Demacian shin greave & gold rim
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.52, 10), mats.plate);
    greave.position.set(0, -0.78, 0.02);
    greave.castShadow = true;
    legGrp.add(greave);

    const sabaton = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), mats.darkSteel);
    sabaton.position.set(0, -1.02, 0.1);
    sabaton.castShadow = true;
    legGrp.add(sabaton);
  };
  buildGarenLeg(leftLeg, true);
  buildGarenLeg(rightLeg, false);
  root.add(leftLeg, rightLeg);

  // Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Armored Skirt Tassets + Front Demacian Royal Tabard
  const waistArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.46, 10), mats.darkSteel);
  waistArmor.position.y = 0.04;
  waistArmor.castShadow = true;
  torso.add(waistArmor);

  for (const sx of [-1, 1]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.54, 0.5), mats.plate);
    tasset.position.set(sx * 0.46, -0.06, 0);
    tasset.rotation.z = sx * -0.18;
    tasset.castShadow = true;
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.52), mats.gold);
    tTrim.position.set(sx * 0.49, -0.3, 0);
    tTrim.rotation.z = sx * -0.18;
    torso.add(tasset, tTrim);
  }

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.08), mats.cape);
  tabard.position.set(0, -0.18, 0.34);
  tabard.rotation.x = -0.08;
  torso.add(tabard);

  // Broad Heroic Demacian Chestplate
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.96, 12), mats.plate);
  chest.scale.set(1.18, 1, 0.78);
  chest.position.y = 0.68;
  chest.castShadow = true;
  torso.add(chest);

  // Golden Belt & Winged Buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.16, 12), mats.gold);
  belt.scale.set(1.16, 1, 0.8);
  belt.position.y = 0.24;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.sapphire);
  buckle.scale.set(1.2, 1.1, 0.6);
  buckle.position.set(0, 0.24, 0.39);
  torso.add(buckle);

  // Chest Winged Demacian Crest & Glowing Sapphire Core
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.sapphire);
  chestCore.scale.set(1.1, 1.35, 0.6);
  chestCore.position.set(0, 0.82, 0.46);
  torso.add(chestCore);

  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.1), mats.gold);
    wing.position.set(sx * 0.26, 0.88, 0.41);
    wing.rotation.z = sx * 0.28;
    wing.rotation.y = sx * -0.25;
    torso.add(wing);
  }

  // High Armored Gorget Collar
  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.24, 10, 1, false, -Math.PI * 0.75, Math.PI * 1.5), mats.gold);
  gorget.position.set(0, 1.14, -0.02);
  torso.add(gorget);

  // Flowing Animated Royal Demacian Cloak (scarfTails)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.06, -0.34);
  const cloakUpper = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.92, 0.08), mats.cape);
  cloakUpper.position.set(0, -0.45, -0.1);
  cloakUpper.rotation.x = 0.16;
  cloakUpper.castShadow = true;
  const cloakLower = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.98, 0.07), mats.cape);
  cloakLower.position.set(0, -1.28, -0.28);
  cloakLower.rotation.x = 0.26;
  cloakLower.castShadow = true;
  scarfTails.add(cloakUpper, cloakLower);
  torso.add(scarfTails);

  // Massive Iconic Demacian Winged Shoulder Pauldrons!
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Group();
    pauldron.position.set(sx * 0.78, 1.06, 0);

    const dome1 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), mats.plate);
    dome1.scale.set(1.05, 0.95, 1.1);
    dome1.rotation.z = sx * -0.38;
    dome1.castShadow = true;
    pauldron.add(dome1);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 18), mats.gold);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.y = sx * -0.38;
    pauldron.add(rim);

    // Swept shoulder crest wing
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.64, 4), mats.gold);
    fin.position.set(sx * 0.24, 0.34, -0.04);
    fin.rotation.z = sx * -0.65;
    fin.castShadow = true;
    pauldron.add(fin);

    // Glowing Demacian Sapphire Pauldron Medallion
    const medFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8), mats.gold);
    medFrame.rotation.x = Math.PI / 2;
    medFrame.position.set(sx * 0.05, 0.14, 0.38);
    const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.sapphire);
    orbCore.position.set(sx * 0.05, 0.14, 0.42);
    pauldron.add(medFrame, orbCore);

    torso.add(pauldron);
  }

  // Sculpted Heroic Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.04);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), mats.skin);
  neck.position.y = -0.18;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mats.skin);
  head.scale.set(0.96, 1.08, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  // Strong jawline & brows
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.34), mats.skin);
  jaw.position.set(0, -0.14, 0.06);
  headGroup.add(jaw);

  const browMat = mats.hair;
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), browMat);
    brow.position.set(sx * 0.11, 0.08, 0.29);
    brow.rotation.z = sx * 0.2;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), mats.sapphire);
    eye.position.set(sx * 0.11, 0.03, 0.3);
    headGroup.add(brow, eye);
  }

  // Swept Chestnut Hair Crown
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.hair,
  );
  hairCap.position.set(0, 0.06, -0.04);
  hairCap.rotation.x = -0.18;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  for (let i = -2; i <= 2; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 5), mats.hair);
    tuft.position.set(i * 0.08, 0.32, 0.14 - Math.abs(i) * 0.03);
    tuft.rotation.x = 0.45;
    tuft.rotation.z = -i * 0.16;
    headGroup.add(tuft);
  }

  // Left Armored Arm & Gauntlet
  const leftArm = new THREE.Group();
  leftArm.position.set(0.68, 0.94, 0.06);
  torso.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.5, 8), mats.darkSteel);
  lUpper.position.set(0.08, -0.24, 0.06);
  lUpper.rotation.z = 0.22;
  const lGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.48, 8), mats.plate);
  lGauntlet.position.set(0.12, -0.62, 0.18);
  lGauntlet.rotation.x = -0.45;
  lGauntlet.castShadow = true;
  leftArm.add(lUpper, lGauntlet);

  // Right Arm + Sunsteel Demacian Broadsword (ExtrudeGeometry)
  const orb = new THREE.Group();
  torso.add(orb);

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.5, 8), mats.darkSteel);
  rightArm.position.set(-0.74, 0.72, 0.08);
  rightArm.rotation.z = -0.22;
  torso.add(rightArm);

  const hand = new THREE.Group();
  hand.position.set(-0.82, 0.44, 0.34);
  orb.add(hand);

  const rGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 8), mats.plate);
  rGauntlet.rotation.x = Math.PI * 0.35;
  rGauntlet.position.set(0, 0.05, 0.08);
  hand.add(rGauntlet);

  // Sculpted Two-Handed Petricite & Sunsteel Broadsword
  const sg = new THREE.Group();
  const bladeMat = mats.blade.clone();

  const bShape = new THREE.Shape();
  bShape.moveTo(-0.22, 0);
  bShape.lineTo(0.22, 0);
  bShape.lineTo(0.2, 1.95);
  bShape.lineTo(0, 2.52);
  bShape.lineTo(-0.2, 1.95);
  bShape.closePath();

  const bGeo = new THREE.ExtrudeGeometry(bShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  bGeo.translate(0, 0, -0.03);
  const swordBlade = new THREE.Mesh(bGeo, bladeMat);
  swordBlade.position.y = 0.24;
  swordBlade.castShadow = true;

  // Golden rune fuller stripe & sapphire gem crossguard
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.55, 0.1), mats.gold);
  fuller.position.y = 1.1;
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.2), mats.gold);
  crossguard.position.y = 0.18;
  crossguard.castShadow = true;
  const guardWingL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mats.gold);
  guardWingL.position.set(-0.36, 0.36, 0);
  guardWingL.rotation.z = 0.45;
  const guardWingR = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 4), mats.gold);
  guardWingR.position.set(0.36, 0.36, 0);
  guardWingR.rotation.z = -0.45;
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mats.sapphire);
  guardGem.position.set(0, 0.18, 0.12);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.65, 8), mats.leather);
  hilt.position.y = -0.22;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mats.gold);
  pommel.position.y = -0.56;

  const broadsword = new THREE.Group();
  broadsword.add(swordBlade, fuller, crossguard, guardWingL, guardWingR, guardGem, hilt, pommel);
  broadsword.rotation.set(Math.PI * 0.34, 0, -0.12);
  sg.add(broadsword);
  hand.add(sg);

  // Q Decisive Strike Aura Ring
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const qRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.055, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  qRing.rotation.x = Math.PI / 2;
  qRing.position.y = 1.1;
  q3Aura.add(qRing);
  root.add(q3Aura);

  // W Courage Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.58, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
      wireframe: false,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.5;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'garen',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

const cachedDianaMats: Record<
  number,
  {
    armor: THREE.MeshPhysicalMaterial;
    darkArmor: THREE.MeshStandardMaterial;
    tealTrim: THREE.MeshPhysicalMaterial;
    silver: THREE.MeshPhysicalMaterial;
    moonGlow: THREE.MeshStandardMaterial;
    blade: THREE.MeshPhysicalMaterial;
    skin: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    cloak: THREE.MeshStandardMaterial;
  }
> = {};

function getDianaMaterials(team: number) {
  if (cachedDianaMats[team]) return cachedDianaMats[team];

  const armorTex = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#4e3758');
    g.addColorStop(0.5, '#2b2038');
    g.addColorStop(1, '#1a1628');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.28, 0.3, Math.PI * 1.4);
    ctx.stroke();
  });

  const mats = {
    armor: new THREE.MeshPhysicalMaterial({
      map: armorTex,
      color: 0x3b2a47,
      roughness: 0.32,
      metalness: 0.72,
      clearcoat: 0.45,
    }),
    darkArmor: new THREE.MeshStandardMaterial({
      color: 0x1a1526,
      roughness: 0.55,
      metalness: 0.55,
    }),
    tealTrim: new THREE.MeshPhysicalMaterial({
      color: 0x5eead4,
      roughness: 0.28,
      metalness: 0.85,
      clearcoat: 0.4,
    }),
    silver: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.92,
      clearcoat: 0.6,
    }),
    moonGlow: new THREE.MeshStandardMaterial({
      color: 0xf3e8ff,
      emissive: 0xa78bfa,
      emissiveIntensity: 2.1,
      roughness: 0.12,
    }),
    blade: new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.12,
      metalness: 0.96,
      clearcoat: 0.8,
      emissive: 0xa78bfa,
      emissiveIntensity: 0.25,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0xe6c7c2,
      roughness: 0.65,
      metalness: 0.04,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.45,
      metalness: 0.12,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.18,
    }),
    cloak: new THREE.MeshStandardMaterial({
      color: team === 1 ? 0x3b172c : 0x221b38,
      roughness: 0.75,
      metalness: 0.15,
      side: THREE.DoubleSide,
    }),
  };
  cachedDianaMats[team] = mats;
  return mats;
}

export function buildDianaModel(root: THREE.Group, team: number): ChampRig {
  const mats = getDianaMaterials(team);

  // Contact shadow & team ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(0.9, 0.062, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Articulated Agile Lunari Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.2, 1.06, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.2, 1.06, 0);

  const buildDianaLeg = (legGrp: THREE.Group) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.52, 10), mats.darkArmor);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), mats.silver);
    knee.position.set(0, -0.5, 0.13);
    knee.rotation.x = 0.25;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.54, 10), mats.armor);
    boot.position.set(0, -0.78, 0.02);
    boot.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.34), mats.darkArmor);
    foot.position.set(0, -1.01, 0.08);
    legGrp.add(thigh, knee, boot, foot);
  };
  buildDianaLeg(leftLeg);
  buildDianaLeg(rightLeg);
  root.add(leftLeg, rightLeg);

  // Sculpted Torso
  const torso = new THREE.Group();
  torso.position.y = 1.1;
  root.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.4, 10), mats.darkArmor);
  waist.scale.set(1.12, 1, 0.82);
  waist.position.y = 0.08;
  torso.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.72, 12), mats.armor);
  chest.scale.set(1.12, 1, 0.78);
  chest.position.y = 0.62;
  chest.castShadow = true;
  torso.add(chest);

  // Lunari Chest Crescent Emblem & Teal Collar Trim
  const chestMoon = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 6, 16, Math.PI * 1.45), mats.moonGlow);
  chestMoon.position.set(0, 0.66, 0.33);
  chestMoon.rotation.z = -Math.PI * 0.22;
  torso.add(chestMoon);

  const beltTrim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 6, 18), mats.tealTrim);
  beltTrim.scale.set(1.1, 0.82, 1);
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.position.y = 0.28;
  torso.add(beltTrim);

  // Split Flowing Lunari Coattails (scarfTails)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.26, -0.26);
  for (const sx of [-1, 1]) {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.14, 0, 0),
      new THREE.Vector3(sx * 0.36, -0.34, -0.45),
      new THREE.Vector3(sx * 0.56, -0.25, -0.96),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.11, 6, false), mats.cloak);
    tail.scale.set(1.3, 0.4, 1);
    tail.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), mats.silver);
    tip.position.set(sx * 0.58, -0.23, -1.08);
    tip.rotation.x = -Math.PI * 0.45;
    tip.rotation.z = sx * -0.2;
    scarfTails.add(tail, tip);
  }
  torso.add(scarfTails);

  // Crescent Shoulder Pauldrons
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Group();
    pauldron.position.set(sx * 0.5, 0.94, 0);
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.armor);
    pad.rotation.z = sx * -0.48;
    pad.castShadow = true;
    const crescentRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 6, 16, Math.PI * 1.25), mats.tealTrim);
    crescentRim.rotation.y = sx * 0.4;
    crescentRim.rotation.x = Math.PI / 2;
    const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.38, 4), mats.silver);
    bladeTip.position.set(sx * 0.24, 0.22, -0.06);
    bladeTip.rotation.z = sx * -0.82;
    pauldron.add(pad, crescentRim, bladeTip);
    torso.add(pauldron);
  }

  // Head + Crescent Forehead Sigil + High Swept Silver Hair Plume
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.3, 0.04);
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), mats.skin);
  head.scale.set(0.92, 1.06, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Glowing silver-violet eyes & plum markings
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), mats.moonGlow);
    eye.position.set(sx * 0.095, 0.02, 0.245);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.03), mats.armor);
    mark.position.set(sx * 0.11, 0.02, 0.235);
    headGroup.add(mark, eye);
  }

  // Glowing Crescent Moon Forehead Sigil!
  const sigil = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12, Math.PI * 1.35), mats.moonGlow);
  sigil.position.set(0, 0.13, 0.245);
  sigil.rotation.z = Math.PI * 0.82;
  headGroup.add(sigil);

  // Lunari Dark Crown Horns
  for (const sx of [-1, 1]) {
    const crownHorn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 5), mats.darkArmor);
    crownHorn.position.set(sx * 0.22, 0.26, -0.02);
    crownHorn.rotation.z = sx * -0.58;
    crownHorn.rotation.x = -0.25;
    headGroup.add(crownHorn);
  }

  // Sweeping Upward Silver-White Hair Cap + Plume (matching Diana splash)
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.hair,
  );
  hairCap.position.set(0, 0.05, -0.04);
  hairCap.rotation.x = -0.22;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.24, -0.18);
  const hairCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.45, -0.25),
    new THREE.Vector3(0.06, 0.72, -0.68),
    new THREE.Vector3(0.12, 0.42, -1.08),
  ]);
  const hairPlume = new THREE.Mesh(new THREE.TubeGeometry(hairCurve, 14, 0.13, 8, false), mats.hair);
  hairPlume.castShadow = true;
  const hairTip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.44, 6), mats.hair);
  hairTip.position.set(0.13, 0.22, -1.16);
  hairTip.rotation.x = -2.3;
  ponytail.add(hairPlume, hairTip);
  headGroup.add(ponytail);

  // Left Agile Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(0.46, 0.88, 0.04);
  torso.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.42, 8), mats.armor);
  lUpper.position.set(0.08, -0.2, 0.04);
  lUpper.rotation.z = 0.2;
  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.42, 8), mats.darkArmor);
  lFore.position.set(0.12, -0.5, 0.16);
  lFore.rotation.x = -0.45;
  leftArm.add(lUpper, lFore);

  // Right Arm + Iconic Curved Crescent Moonblade (ExtrudeGeometry)
  const orb = new THREE.Group();
  torso.add(orb);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.42, 8), mats.armor);
  rUpper.position.set(-0.5, 0.68, 0.06);
  rUpper.rotation.z = -0.2;
  torso.add(rUpper);

  const hand = new THREE.Group();
  hand.position.set(-0.56, 0.44, 0.28);
  orb.add(hand);

  const sg = new THREE.Group();
  const bladeMat = mats.blade.clone();

  // Giant Scimitar/Khopesh Crescent Moonblade
  const moonShape = new THREE.Shape();
  moonShape.moveTo(0, 0);
  moonShape.quadraticCurveTo(0.28, 0.45, 0.32, 1.05);
  moonShape.quadraticCurveTo(0.36, 1.75, -0.24, 2.38);
  moonShape.quadraticCurveTo(0.08, 1.72, 0.08, 1.05);
  moonShape.quadraticCurveTo(0.06, 0.5, -0.08, 0);
  moonShape.closePath();

  const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 22,
  });
  moonGeo.translate(0, 0, -0.02);
  const crescentBlade = new THREE.Mesh(moonGeo, bladeMat);
  crescentBlade.position.y = 0.16;
  crescentBlade.castShadow = true;

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.56, 8), mats.darkArmor);
  hilt.position.y = -0.14;
  const guardRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 14, Math.PI * 1.4), mats.tealTrim);
  guardRing.position.set(0.02, 0.12, 0);
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), mats.silver);
  pommel.position.y = -0.48;
  pommel.rotation.x = Math.PI;

  const moonBladeGrp = new THREE.Group();
  moonBladeGrp.add(crescentBlade, hilt, guardRing, pommel);
  moonBladeGrp.rotation.set(Math.PI * 0.4, 0.15, -0.18);
  sg.add(moonBladeGrp);
  hand.add(sg);

  // Passive Moonsilver Blade 3rd-Hit Ready Halo (q3Aura)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const passiveRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.048, 8, 28, Math.PI * 1.35),
    new THREE.MeshBasicMaterial({
      color: 0xe9d5ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  passiveRing.rotation.x = Math.PI / 2;
  passiveRing.position.y = 1.15;
  q3Aura.add(passiveRing);
  root.add(q3Aura);

  // W Pale Cascade 3 Orbiting Lunar Spheres
  const dianaWOrbs = new THREE.Group();
  dianaWOrbs.position.y = 1.25;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const orbUnit = new THREE.Group();
    orbUnit.position.set(Math.cos(a) * 1.65, 0, Math.sin(a) * 1.65);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xf3e8ff,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 6, 18),
      new THREE.MeshBasicMaterial({
        color: 0xa78bfa,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    halo.rotation.x = Math.PI * 0.35;
    orbUnit.add(sphere, halo);
    orbUnit.visible = false;
    dianaWOrbs.add(orbUnit);
  }
  root.add(dianaWOrbs);

  // W Pale Cascade Opalescent Moon Shield
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.52, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xc4b5fd,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.38;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'diana',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    dianaWOrbs,
    shieldMesh,
  };
}

let cachedPykeMats: Record<
  number,
  {
    skin: THREE.MeshStandardMaterial;
    bone: THREE.MeshStandardMaterial;
    darkLeather: THREE.MeshStandardMaterial;
    coat: THREE.MeshStandardMaterial;
    crimsonMask: THREE.MeshStandardMaterial;
    rope: THREE.MeshStandardMaterial;
    brass: THREE.MeshPhysicalMaterial;
    blade: THREE.MeshPhysicalMaterial;
    eyeGlow: THREE.MeshStandardMaterial;
    abyssGlow: THREE.MeshBasicMaterial;
  }
> = {};

function getPykeMaterials(team: number) {
  if (cachedPykeMats[team]) return cachedPykeMats[team];

  const skinTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#7b948e';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(20, 42, 46, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, 28);
    ctx.lineTo(86, 62);
    ctx.moveTo(98, 22);
    ctx.lineTo(42, 74);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 94);
    ctx.lineTo(106, 102);
    ctx.stroke();
  });

  const boneTex = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#d8d5c2');
    g.addColorStop(0.6, '#b4b19b');
    g.addColorStop(1, '#787b69');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(40, 48, 42, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = (i / 14) * s;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + 8);
      ctx.stroke();
    }
  });

  const maskTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = team === 1 ? '#7f1d1d' : '#991b1b';
    ctx.fillRect(0, 0, s, s);
    // Jagged shark-teeth pattern printed across the crimson mask
    ctx.fillStyle = '#d6d3c4';
    for (let x = 8; x < s; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, s * 0.62);
      ctx.lineTo(x + 10, s * 0.32);
      ctx.lineTo(x + 20, s * 0.62);
      ctx.closePath();
      ctx.fill();
    }
  });

  const bladeTex = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, s, 0, 0);
    g.addColorStop(0, '#1f2937');
    g.addColorStop(0.45, '#4b5e63');
    g.addColorStop(0.85, '#99f6e4');
    g.addColorStop(1, '#e6fffb');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s);
    ctx.lineTo(s * 0.5, 0);
    ctx.stroke();
  });

  const mats = {
    skin: new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.72, metalness: 0.06 }),
    bone: new THREE.MeshStandardMaterial({ map: boneTex, roughness: 0.65, metalness: 0.08 }),
    darkLeather: new THREE.MeshStandardMaterial({
      color: 0x162022,
      roughness: 0.86,
      metalness: 0.12,
    }),
    coat: new THREE.MeshStandardMaterial({
      color: team === 1 ? 0x2c1b22 : 0x142c30,
      roughness: 0.78,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }),
    crimsonMask: new THREE.MeshStandardMaterial({
      map: maskTex,
      roughness: 0.72,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    rope: new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.92, metalness: 0.04 }),
    brass: new THREE.MeshPhysicalMaterial({
      color: 0xb48a3e,
      roughness: 0.34,
      metalness: 0.85,
      clearcoat: 0.25,
    }),
    blade: new THREE.MeshPhysicalMaterial({
      map: bladeTex,
      color: 0xcffafe,
      roughness: 0.2,
      metalness: 0.88,
      clearcoat: 0.65,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.38,
    }),
    eyeGlow: new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 2.6,
      roughness: 0.15,
    }),
    abyssGlow: new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };
  cachedPykeMats[team] = mats;
  return mats;
}

export function buildPykeModel(root: THREE.Group, team: number): ChampRig {
  const mats = getPykeMaterials(team);

  // Ground contact shadow & team ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(0.92, 0.064, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Articulated Sea-Assassin Legs & Heavy Bilgewater Boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.22, 1.06, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.22, 1.06, 0);

  const buildPykeLeg = (legGrp: THREE.Group) => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.52, 10), mats.darkLeather);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.52, 10), mats.coat);
    shin.position.set(0, -0.76, 0.02);
    shin.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.032, 6, 12), mats.brass);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.56, 0.02);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.36), mats.darkLeather);
    boot.position.set(0, -1.0, 0.08);
    legGrp.add(thigh, shin, cuff, boot);
  };
  buildPykeLeg(leftLeg);
  buildPykeLeg(rightLeg);
  root.add(leftLeg, rightLeg);

  // Hunched / Predatory Torso
  const torso = new THREE.Group();
  torso.position.y = 1.08;
  root.add(torso);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.42, 10), mats.darkLeather);
  pelvis.scale.set(1.12, 1, 0.85);
  pelvis.position.y = 0.08;
  torso.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.78, 12), mats.coat);
  chest.scale.set(1.15, 1, 0.84);
  chest.position.y = 0.64;
  chest.castShadow = true;
  torso.add(chest);

  // Crimson-Teal Sash Belt + Tarnished Brass Buckle
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 8, 20), mats.crimsonMask);
  sash.scale.set(1.12, 0.88, 1);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.25;
  torso.add(sash);

  // Ragged Sea-Coat Tails (scarfTails)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.24, -0.28);
  for (const sx of [-1, 0, 1]) {
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(sx === 0 ? 0.32 : 0.24, 0.96, 0.05),
      sx === 0 ? mats.crimsonMask : mats.coat,
    );
    tail.position.set(sx * 0.24, -0.44, -0.1 - Math.abs(sx) * 0.04);
    tail.rotation.x = 0.34;
    tail.rotation.z = sx * -0.14;
    tail.castShadow = true;
    scarfTails.add(tail);
  }
  torso.add(scarfTails);

  // Signature Massive Curved Bleached Leviathan Bone-Jaw Shoulder Collar!
  const boneCollar = new THREE.Group();
  boneCollar.position.set(0, 0.88, 0.02);
  for (const sx of [-1, 1]) {
    const jawCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.2, -0.16, 0.36),
      new THREE.Vector3(sx * 0.56, 0.06, 0.2),
      new THREE.Vector3(sx * 0.68, 0.42, -0.18),
      new THREE.Vector3(sx * 0.36, 0.64, -0.48),
      new THREE.Vector3(sx * 0.08, 0.52, -0.52),
    ]);
    const jawArch = new THREE.Mesh(new THREE.TubeGeometry(jawCurve, 18, 0.145, 8, false), mats.bone);
    jawArch.castShadow = true;
    boneCollar.add(jawArch);

    // Jagged Leviathan teeth protruding along the collar ridge
    for (let tIdx = 0; tIdx < 5; tIdx++) {
      const f = 0.18 + tIdx * 0.16;
      const pt = jawCurve.getPoint(f);
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), mats.bone);
      tooth.position.set(pt.x * 1.06, pt.y + 0.12, pt.z);
      tooth.rotation.z = sx * -0.45;
      tooth.rotation.x = -0.25;
      boneCollar.add(tooth);
    }

    // Twisted dark kelp/rope wraps binding the bone collar
    for (const f of [0.22, 0.48, 0.72]) {
      const pt = jawCurve.getPoint(f);
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.036, 6, 12), mats.rope);
      wrap.position.copy(pt);
      wrap.rotation.set(0.4, sx * 0.5, sx * 0.35);
      boneCollar.add(wrap);
    }

    // Gleaming Tarnished Brass Doubloon Medallions hanging from collar front (from splash art)
    const doubloon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.038, 16), mats.brass);
    doubloon.rotation.x = Math.PI / 2 - 0.18;
    doubloon.rotation.z = sx * 0.22;
    doubloon.position.set(sx * 0.32, -0.08, 0.42);
    boneCollar.add(doubloon);
  }
  torso.add(boneCollar);

  // Bald Scarred Pale-Green Skull + Crimson Headband + Shark-Jaw Lower Mask + Glowing Cyan Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.28, 0.1);
  torso.add(headGroup);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.285, 16, 14), mats.skin);
  skull.scale.set(0.94, 1.08, 0.98);
  skull.castShadow = true;
  headGroup.add(skull);

  // Crimson forehead band wrapping skull
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.282, 0.042, 6, 18), mats.crimsonMask);
  headband.rotation.x = Math.PI / 2 - 0.12;
  headband.position.set(0, 0.11, 0);
  headGroup.add(headband);

  // Fluttering Crimson Headband Ribbons (ponytail rig slot)
  const ponytail = new THREE.Group();
  ponytail.position.set(0.14, 0.14, -0.22);
  for (let rIdx = 0; rIdx < 2; rIdx++) {
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.08 * (rIdx + 1), 0.18 - rIdx * 0.08, -0.34),
      new THREE.Vector3(0.16 * (rIdx + 1), 0.02 - rIdx * 0.18, -0.72),
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.032, 5, false), mats.crimsonMask);
    rib.scale.set(1.5, 0.45, 1);
    ponytail.add(rib);
  }
  headGroup.add(ponytail);

  // Piercing Glowing Spectral Cyan Eyes
  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.05), mats.darkLeather);
    brow.position.set(sx * 0.095, 0.05, 0.255);
    brow.rotation.z = sx * -0.22;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mats.eyeGlow);
    eye.position.set(sx * 0.095, 0.02, 0.265);
    headGroup.add(brow, eye);
  }

  // Crimson Shark-Jaw Mask covering lower half of face
  const jawMask = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.25, 0.24, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    mats.crimsonMask,
  );
  jawMask.position.set(0, -0.09, 0.035);
  jawMask.rotation.y = Math.PI;
  jawMask.scale.set(0.95, 1, 1.05);
  headGroup.add(jawMask);

  // Left Agile Sea-Assassin Arm
  const leftArm = new THREE.Group();
  leftArm.position.set(0.52, 0.88, 0.06);
  torso.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.44, 8), mats.skin);
  lUpper.position.set(0.1, -0.2, 0.04);
  lUpper.rotation.z = 0.22;
  const lFore = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.44, 8), mats.darkLeather);
  lFore.position.set(0.14, -0.5, 0.16);
  lFore.rotation.x = -0.45;
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 12), mats.brass);
  lCuff.rotation.x = Math.PI / 2 - 0.45;
  lCuff.position.set(0.14, -0.38, 0.1);
  leftArm.add(lUpper, lFore, lCuff);

  // Right Arm + Iconic Serrated Bone Skewer Harpoon Dagger
  const orb = new THREE.Group();
  torso.add(orb);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.44, 8), mats.skin);
  rUpper.position.set(-0.54, 0.68, 0.08);
  rUpper.rotation.z = -0.22;
  torso.add(rUpper);

  const hand = new THREE.Group();
  hand.position.set(-0.6, 0.42, 0.3);
  orb.add(hand);

  const sg = new THREE.Group();
  const bladeMat = mats.blade.clone();

  // Jagged notched Bone Skewer Harpoon Dagger (ExtrudeGeometry matching splash art!)
  const skewerShape = new THREE.Shape();
  skewerShape.moveTo(-0.07, 0);
  skewerShape.lineTo(0.08, 0);
  skewerShape.lineTo(0.14, 0.45);
  skewerShape.lineTo(0.09, 0.68); // serrated notch 1
  skewerShape.lineTo(0.17, 0.92); // serrated barb tooth
  skewerShape.lineTo(0.095, 1.15);
  skewerShape.lineTo(0.15, 1.48); // harpoon hook barb
  skewerShape.lineTo(0.01, 1.98); // razor harpoon point
  skewerShape.lineTo(-0.085, 1.45);
  skewerShape.lineTo(-0.06, 0.72);
  skewerShape.lineTo(-0.11, 0.32);
  skewerShape.closePath();

  const skewerGeo = new THREE.ExtrudeGeometry(skewerShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  skewerGeo.translate(0, 0, -0.0225);
  const skewerMesh = new THREE.Mesh(skewerGeo, bladeMat);
  skewerMesh.position.y = 0.14;
  skewerMesh.castShadow = true;

  // Spectral cyan crystal core embedded inside Bone Skewer hilt
  const hiltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.eyeGlow);
  hiltGem.position.set(0.02, 0.34, 0.032);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), mats.darkLeather);
  guard.position.y = 0.12;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.48, 8), mats.rope);
  grip.position.y = -0.14;
  const pommelRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 6, 12), mats.brass);
  pommelRing.position.y = -0.44;

  const daggerGrp = new THREE.Group();
  daggerGrp.add(skewerMesh, hiltGem, guard, grip, pommelRing);
  daggerGrp.rotation.set(Math.PI * 0.45, 0.14, -0.16);
  sg.add(daggerGrp);
  hand.add(sg);

  // Execute Threshold / Reset Ready Abyssal Ring (q3Aura)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const abyssRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.052, 8, 28, Math.PI * 1.5),
    mats.abyssGlow,
  );
  abyssRing.rotation.x = Math.PI / 2;
  abyssRing.position.y = 0.22;
  const abyssX1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.12), mats.abyssGlow);
  abyssX1.rotation.y = Math.PI / 4;
  abyssX1.position.y = 0.18;
  const abyssX2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.12), mats.abyssGlow);
  abyssX2.rotation.y = -Math.PI / 4;
  abyssX2.position.y = 0.18;
  q3Aura.add(abyssRing, abyssX1, abyssX2);
  root.add(q3Aura);

  // Sea-Mist Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.38;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'pyke',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

export function buildPykePhantomMesh(team: number, skin?: SkinDef): THREE.Group {
  const grp = new THREE.Group();
  const mainCol = skin && skin.tag !== 'base' ? skin.accent3d : team === 1 ? 0xfb7185 : 0x2dd4bf;
  const eyeCol = skin && skin.tag !== 'base' ? skin.trim3d : 0xecfeff;
  const ghostMat = new THREE.MeshBasicMaterial({
    color: mainCol,
    transparent: true,
    opacity: 0.54,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: eyeCol,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Swirling drowned sea-water anchor ring
  const waterRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.35, 24),
    new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = 0.08;
  grp.add(waterRing);

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.58, 0.95, 10), ghostMat);
  lower.position.y = 0.5;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.8, 10), ghostMat);
  upper.position.y = 1.42;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.13, 6, 14, Math.PI * 1.4), ghostMat);
  collar.rotation.x = Math.PI / 2;
  collar.rotation.z = -Math.PI * 0.2;
  collar.position.y = 1.78;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), ghostMat);
  head.position.set(0, 2.08, 0.06);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
  eyeL.position.set(-0.09, 2.1, 0.3);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
  eyeR.position.set(0.09, 2.1, 0.3);

  grp.add(lower, upper, collar, head, eyeL, eyeR);
  return grp;
}

let cachedAkaliMats: {
  skin: THREE.MeshStandardMaterial;
  tattooSkin: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  jadeCloth: THREE.MeshStandardMaterial;
  maskMat: THREE.MeshStandardMaterial;
  crimsonSilk: THREE.MeshStandardMaterial;
  darkWrap: THREE.MeshStandardMaterial;
  gold: THREE.MeshPhysicalMaterial;
  blade: THREE.MeshPhysicalMaterial;
  eyeGlow: THREE.MeshStandardMaterial;
  jadeGlow: THREE.MeshBasicMaterial;
} | null = null;

function getAkaliMaterials() {
  if (cachedAkaliMats) return cachedAkaliMats;

  const skinTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#cf9272';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(130, 62, 42, 0.16)';
    ctx.fillRect(0, s * 0.72, s, s * 0.28);
  });

  const tattooTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#cf9272';
    ctx.fillRect(0, 0, s, s);
    // Kinkou emerald dragon & cloud ink along back/shoulder
    ctx.strokeStyle = 'rgba(16, 128, 86, 0.68)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 26);
    ctx.bezierCurveTo(54, 14, 96, 36, 86, 62);
    ctx.bezierCurveTo(78, 84, 38, 76, 48, 102);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(74, 34);
    ctx.quadraticCurveTo(106, 52, 108, 82);
    ctx.stroke();
  });

  const jadeTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#0e6d53';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(167, 243, 208, 0.22)';
    ctx.lineWidth = 3;
    for (let y = 16; y < s; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y - 10);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 5;
    ctx.strokeRect(3, 3, s - 6, s - 6);
  });

  const maskTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(20, 44);
    ctx.lineTo(64, 70);
    ctx.lineTo(108, 44);
    ctx.moveTo(34, 80);
    ctx.lineTo(64, 98);
    ctx.lineTo(94, 80);
    ctx.stroke();
  });

  const crimsonTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(185, 28, 28, 0.45)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(0, i * 32 + 6, s, 10);
    }
  });

  cachedAkaliMats = {
    skin: new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.52, metalness: 0.04 }),
    tattooSkin: new THREE.MeshStandardMaterial({ map: tattooTex, roughness: 0.52, metalness: 0.05 }),
    hair: new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.36, metalness: 0.14 }),
    jadeCloth: new THREE.MeshStandardMaterial({ map: jadeTex, roughness: 0.48, metalness: 0.12 }),
    maskMat: new THREE.MeshStandardMaterial({ map: maskTex, roughness: 0.42, metalness: 0.16 }),
    crimsonSilk: new THREE.MeshStandardMaterial({ map: crimsonTex, roughness: 0.54, metalness: 0.06 }),
    darkWrap: new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.72, metalness: 0.14 }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.9 }),
    blade: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.6,
      emissive: 0x059669,
      emissiveIntensity: 0.14,
    }),
    eyeGlow: new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    jadeGlow: new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };
  return cachedAkaliMats;
}

export function buildAkaliModel(root: THREE.Group, team: number): ChampRig {
  const mats = getAkaliMaterials();
  const teamTrim = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xe11d48 : 0x10b981,
    roughness: 0.42,
    emissive: team === 1 ? 0x881337 : 0x047857,
    emissiveIntensity: 0.35,
  });

  const torso = new THREE.Group();
  root.add(torso);

  // Agile Ninja Legs & Shin Wraps
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.22, 0.98, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.22, 0.98, 0);

  for (const leg of [leftLeg, rightLeg]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.52, 10), mats.darkWrap);
    thigh.position.y = -0.24;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.088, 0.48, 10), mats.jadeCloth);
    shin.position.y = -0.7;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 6, 12), mats.gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.5;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), mats.darkWrap);
    boot.position.set(0, -0.92, 0.07);
    leg.add(thigh, shin, band, boot);
    leg.traverse(o => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
  }
  torso.add(leftLeg, rightLeg);

  // Crimson Obi Waistband + Asymmetric Combat Skirt Tails (scarfTails)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.34, 12), mats.crimsonSilk);
  pelvis.position.y = 1.06;
  const obiBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.14, 12), mats.crimsonSilk);
  obiBelt.position.y = 1.24;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), mats.gold);
  beltBuckle.position.set(0, 1.24, 0.3);
  torso.add(pelvis, obiBelt, beltBuckle);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.18, -0.14);
  for (let i = -1; i <= 1; i++) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.06), i === 0 ? teamTrim : mats.crimsonSilk);
    flap.position.set(i * 0.22, -0.32, i === 0 ? -0.1 : -0.04);
    flap.rotation.set(0.22 + Math.abs(i) * 0.06, i * 0.18, i * 0.1);
    scarfTails.add(flap);
  }
  const sideFlapL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.32), mats.crimsonSilk);
  sideFlapL.position.set(-0.34, -0.28, 0.04);
  sideFlapL.rotation.z = 0.18;
  const sideFlapR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.32), mats.crimsonSilk);
  sideFlapR.position.set(0.34, -0.28, 0.04);
  sideFlapR.rotation.z = -0.18;
  scarfTails.add(sideFlapL, sideFlapR);
  torso.add(scarfTails);

  // Bare Muscular Upper Back/Shoulders + Emerald Kinkou Crop Vest
  const waistSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.32, 12), mats.skin);
  waistSkin.position.y = 1.44;
  const chestBack = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.27, 0.44, 12), mats.tattooSkin);
  chestBack.position.y = 1.76;
  const cropVest = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.285, 0.24, 12, 1, false, -Math.PI * 0.62, Math.PI * 1.24), mats.jadeCloth);
  cropVest.position.set(0, 1.72, 0.02);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), mats.jadeCloth);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.98;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.022, 6, 16), mats.gold);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 1.96;

  // Back Kunai Sheath Pouch
  const backSheath = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.08), mats.darkWrap);
  backSheath.position.set(0.16, 1.56, -0.32);
  backSheath.rotation.z = -0.38;
  torso.add(waistSkin, chestBack, cropVest, collar, collarTrim, backSheath);

  // Head + Emerald Face Mask + Swept Black Ponytail
  const orb = new THREE.Group();
  orb.position.set(0, 2.24, 0.04);
  torso.add(orb);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 12), mats.skin);
  head.scale.set(0.95, 1.05, 0.98);
  const mask = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 0.22, 12, 1, false, -Math.PI * 0.46, Math.PI * 0.92),
    mats.maskMat,
  );
  mask.position.set(0, -0.07, 0.03);
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.hair,
  );
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.rotation.x = -0.25;

  const bangR = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 5), mats.hair);
  bangR.position.set(0.14, 0.02, 0.2);
  bangR.rotation.set(0.32, 0.1, -0.35);
  const bangL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 5), mats.hair);
  bangL.position.set(-0.15, 0.06, 0.18);
  bangL.rotation.set(0.26, -0.1, 0.36);

  // Sharp Eyes above Mask
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.04), mats.eyeGlow);
  eyeL.position.set(-0.088, 0.055, 0.225);
  eyeL.rotation.z = -0.18;
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.03, 0.04), mats.eyeGlow);
  eyeR.position.set(0.088, 0.055, 0.225);
  eyeR.rotation.z = 0.18;

  // High Swept Black Top-Knot Ponytail + Jade Hair Tie
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.24, -0.12);
  const knotTie = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.045, 6, 12), mats.jadeCloth);
  knotTie.rotation.x = Math.PI * 0.35;
  const ribbonL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.025), teamTrim);
  ribbonL.position.set(-0.09, 0.06, -0.16);
  ribbonL.rotation.set(-0.6, 0.2, 0.35);
  const plume1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.84, 7), mats.hair);
  plume1.position.set(0, 0.18, -0.36);
  plume1.rotation.x = -Math.PI * 0.42;
  const plume2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 6), mats.hair);
  plume2.position.set(0.08, 0.04, -0.44);
  plume2.rotation.set(-Math.PI * 0.52, 0.2, -0.15);
  ponytail.add(knotTie, ribbonL, plume1, plume2);

  orb.add(head, mask, hairCap, bangR, bangL, eyeL, eyeR, ponytail);

  // Left Arm + Kunai Dagger
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 1.88, 0.02);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.42, 8), mats.skin);
  leftUpper.position.y = -0.2;
  const leftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.075, 0.36, 8), mats.jadeCloth);
  leftBracer.position.y = -0.56;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.76, 0.04);
  const leftSg = new THREE.Group();

  // Kunai in Left Hand
  const kunai = new THREE.Group();
  const kunaiBlade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 4), mats.blade);
  kunaiBlade.position.y = 0.36;
  kunaiBlade.scale.set(1, 1, 0.32);
  const kunaiGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 6), mats.darkWrap);
  kunaiGrip.position.y = 0.05;
  const kunaiRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 6, 12), mats.gold);
  kunaiRing.position.y = -0.1;
  kunai.add(kunaiBlade, kunaiGrip, kunaiRing);
  kunai.rotation.set(Math.PI * 0.56, 0, 0.2);
  leftSg.add(kunai);
  leftHand.add(leftSg);
  leftArm.add(leftUpper, leftBracer, leftHand);
  torso.add(leftArm);

  // Right Arm + Curved Crescent Kama Sickle
  const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mats.skin);
  rightShoulder.position.set(0.42, 1.88, 0.02);
  torso.add(rightShoulder);

  const hand = new THREE.Group();
  hand.position.set(0.44, 1.86, 0.04);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.42, 8), mats.skin);
  rightUpper.position.y = -0.2;
  const rightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.075, 0.36, 8), mats.jadeCloth);
  rightBracer.position.y = -0.56;
  hand.add(rightUpper, rightBracer);

  const sg = new THREE.Group();
  sg.position.set(0, -0.76, 0.06);

  const bladeMat = mats.blade.clone();
  const kamaShape = new THREE.Shape();
  kamaShape.moveTo(-0.04, 0.0);
  kamaShape.lineTo(0.06, 0.0);
  kamaShape.quadraticCurveTo(0.14, 0.44, 0.62, 0.58);
  kamaShape.quadraticCurveTo(0.76, 0.6, 0.84, 0.42); // Razor hooked tip
  kamaShape.quadraticCurveTo(0.54, 0.46, 0.16, 0.22);
  kamaShape.lineTo(-0.04, 0.0);

  const kamaGeo = new THREE.ExtrudeGeometry(kamaShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  kamaGeo.translate(0, 0, -0.016);
  const kamaBlade = new THREE.Mesh(kamaGeo, bladeMat);
  kamaBlade.position.y = 0.22;
  kamaBlade.castShadow = true;

  const kamaShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.72, 8), mats.darkWrap);
  kamaShaft.position.y = -0.08;
  const kamaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.018, 6, 12), mats.gold);
  kamaCollar.rotation.x = Math.PI / 2;
  kamaCollar.position.y = 0.22;

  const kamaGrp = new THREE.Group();
  kamaGrp.add(kamaBlade, kamaShaft, kamaCollar);
  kamaGrp.rotation.set(Math.PI * 0.48, 0.12, -0.18);
  sg.add(kamaGrp);
  hand.add(sg);
  torso.add(hand);

  // Assassin's Mark Empowered Aura (q3Aura)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const markOrbit = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.045, 6, 28, Math.PI * 1.4),
    mats.jadeGlow,
  );
  markOrbit.rotation.x = Math.PI / 2;
  markOrbit.position.y = 0.24;
  const kamaGlowOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.jadeGlow);
  kamaGlowOrb.position.set(0.46, 1.12, 0.48);
  q3Aura.add(markOrbit, kamaGlowOrb);
  root.add(q3Aura);

  // Emerald Barrier Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.35;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'akali',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

let cachedMordeMats: {
  iron: THREE.MeshPhysicalMaterial;
  darkSteel: THREE.MeshPhysicalMaterial;
  bladeMat: THREE.MeshPhysicalMaterial;
  soulGlow: THREE.MeshStandardMaterial;
  cape: THREE.MeshStandardMaterial;
  ringGlow: THREE.MeshBasicMaterial;
} | null = null;

function getMordeMaterials() {
  if (cachedMordeMats) return cachedMordeMats;

  const ironTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#252c2e';
    ctx.fillRect(0, 0, s, s);
    // Forged plate bevel lines & battle scratches
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = 'rgba(20, 184, 166, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 24);
    ctx.lineTo(54, 48);
    ctx.lineTo(112, 22);
    ctx.moveTo(22, 92);
    ctx.lineTo(78, 72);
    ctx.stroke();
    ctx.fillStyle = 'rgba(10, 14, 16, 0.35)';
    for (let i = 0; i < 16; i++) {
      ctx.fillRect((i * 29) % s, (i * 47) % s, 14, 2);
    }
  });

  const capeTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#0f1717';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(20, 184, 166, 0.22)';
    ctx.fillRect(0, s - 16, s, 16);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.lineWidth = 3;
    for (let x = 16; x < s; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x - 10, s);
      ctx.stroke();
    }
  });

  cachedMordeMats = {
    iron: new THREE.MeshPhysicalMaterial({
      map: ironTex,
      color: 0x454f52,
      roughness: 0.38,
      metalness: 0.84,
      clearcoat: 0.25,
    }),
    darkSteel: new THREE.MeshPhysicalMaterial({
      color: 0x1b2124,
      roughness: 0.34,
      metalness: 0.88,
    }),
    bladeMat: new THREE.MeshPhysicalMaterial({
      map: ironTex,
      color: 0x526064,
      roughness: 0.26,
      metalness: 0.92,
      emissive: 0x14b8a6,
      emissiveIntensity: 0.36,
    }),
    soulGlow: new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.85,
      roughness: 0.18,
    }),
    cape: new THREE.MeshStandardMaterial({
      map: capeTex,
      roughness: 0.82,
      metalness: 0.08,
    }),
    ringGlow: new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };
  return cachedMordeMats;
}

export function buildMordekaiserModel(root: THREE.Group, team: number): ChampRig {
  const mats = getMordeMaterials();
  const teamGlow = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xf43f5e : 0x2dd4bf,
    emissive: team === 1 ? 0xe11d48 : 0x14b8a6,
    emissiveIntensity: 1.5,
    roughness: 0.22,
  });

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(1.16);
  root.add(bodyRoot);

  const torso = new THREE.Group();
  bodyRoot.add(torso);

  // Towering Armored Greaves & Spiked Knee Plates
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.34, 1.06, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.34, 1.06, 0);

  for (const leg of [leftLeg, rightLeg]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.56, 8), mats.darkSteel);
    thigh.position.y = -0.25;
    const kneePlate = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 5), mats.iron);
    kneePlate.position.set(0, -0.48, 0.19);
    kneePlate.rotation.x = Math.PI * 0.38;
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.54, 8), mats.iron);
    greave.position.y = -0.74;
    const sabaton = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.44), mats.darkSteel);
    sabaton.position.set(0, -0.96, 0.08);
    leg.add(thigh, kneePlate, greave, sabaton);
  }
  torso.add(leftLeg, rightLeg);

  // Heavy Waist Tassets & Tattered Spectral Cloak (scarfTails)
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.38, 8), mats.darkSteel);
  pelvis.position.y = 1.12;
  const waistCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.34, 8), mats.soulGlow);
  waistCore.position.y = 1.38;
  torso.add(pelvis, waistCore);

  for (const sx of [-0.42, 0.42]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.42), mats.iron);
    tasset.position.set(sx, 1.06, 0.04);
    tasset.rotation.z = sx < 0 ? 0.24 : -0.24;
    torso.add(tasset);
  }

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.88, -0.34);
  for (let i = -1; i <= 1; i++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.25, 0.05), mats.cape);
    strip.position.set(i * 0.32, -0.62, Math.abs(i) * -0.05);
    strip.rotation.set(0.16, i * 0.14, i * 0.08);
    scarfTails.add(strip);
  }
  torso.add(scarfTails);

  // Skeletal Iron Ribcage Enclosing Blazing Spectral Soul Core
  const soulCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.72, 10), mats.soulGlow);
  soulCore.position.y = 1.66;
  torso.add(soulCore);

  const chestGorget = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.38, 8), mats.iron);
  chestGorget.position.y = 1.94;
  const spineBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.26), mats.darkSteel);
  spineBack.position.set(0, 1.68, -0.24);
  torso.add(chestGorget, spineBack);

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const ry = 1.48 + rIdx * 0.16;
    const rScale = 0.34 + rIdx * 0.055;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rScale, 0.055, 6, 14, Math.PI * 1.42), mats.iron);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = -Math.PI * 0.21;
    rib.position.y = ry;
    torso.add(rib);
  }

  // Enormous Jagged Layered Iron Pauldrons + Spikes
  for (const side of [-1, 1]) {
    const pGrp = new THREE.Group();
    pGrp.position.set(side * 0.66, 2.02, 0.02);

    const upperPlate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.62), mats.iron);
    upperPlate.rotation.z = side * -0.26;
    const outerWing = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.88, 4), mats.darkSteel);
    outerWing.position.set(side * 0.34, 0.24, -0.04);
    outerWing.rotation.z = side * -0.82;
    const rearSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), mats.iron);
    rearSpike.position.set(side * 0.18, 0.32, -0.26);
    rearSpike.rotation.set(-0.45, 0, side * -0.5);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.66), teamGlow);
    rim.position.y = -0.14;
    rim.rotation.z = side * -0.26;

    pGrp.add(upperPlate, outerWing, rearSpike, rim);
    torso.add(pGrp);
  }

  // Horned Crowned Iron Helm (orb)
  const orb = new THREE.Group();
  orb.position.set(0, 2.34, 0.05);
  torso.add(orb);

  const neckFire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 10), mats.soulGlow);
  neckFire.position.y = -0.18;
  const helmDome = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.44, 7), mats.iron);
  helmDome.position.y = 0.05;
  const helmCrest = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.38), mats.darkSteel);
  helmCrest.position.set(0, 0.22, 0.04);
  const faceSlit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.06), mats.soulGlow);
  faceSlit.position.set(0, 0.02, 0.26);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.05), mats.soulGlow);
  eyeL.position.set(-0.1, 0.08, 0.25);
  eyeL.rotation.z = -0.24;
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.05), mats.soulGlow);
  eyeR.position.set(0.1, 0.08, 0.25);
  eyeR.rotation.z = 0.24;

  // Swept Jagged Twin Iron Crown Horns
  for (const side of [-1, 1]) {
    const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 5), mats.iron);
    hornBase.position.set(side * 0.28, 0.34, 0.02);
    hornBase.rotation.set(-0.18, 0, side * -0.46);
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 4), mats.darkSteel);
    hornTip.position.set(side * 0.4, 0.58, 0.08);
    hornTip.rotation.set(0.15, 0, side * -0.18);
    orb.add(hornBase, hornTip);
  }
  orb.add(neckFire, helmDome, helmCrest, faceSlit, eyeL, eyeR);

  // Heavy Left Arm + Clawed Iron Gauntlet
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.68, 1.92, 0.04);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.48, 8), mats.darkSteel);
  leftUpper.position.y = -0.24;
  const leftGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.52, 8), mats.iron);
  leftGauntlet.position.y = -0.68;
  const leftSpur = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), mats.iron);
  leftSpur.position.set(-0.18, -0.52, -0.02);
  leftSpur.rotation.z = 0.65;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.94, 0.06);
  const leftSg = new THREE.Group();
  for (let c = -1; c <= 1; c++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 4), mats.bladeMat);
    claw.position.set(c * 0.07, -0.08, 0.08);
    claw.rotation.x = Math.PI * 0.85;
    leftSg.add(claw);
  }
  leftHand.add(leftSg);
  leftArm.add(leftUpper, leftGauntlet, leftSpur, leftHand);
  torso.add(leftArm);

  // Heavy Right Arm + NIGHTFALL (밤의 끝) Colossal Flanged Mace
  const hand = new THREE.Group();
  hand.position.set(0.68, 1.92, 0.04);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.48, 8), mats.darkSteel);
  rightUpper.position.y = -0.24;
  const rightGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.52, 8), mats.iron);
  rightGauntlet.position.y = -0.68;
  const rightSpur = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), mats.iron);
  rightSpur.position.set(0.18, -0.52, -0.02);
  rightSpur.rotation.z = -0.65;
  hand.add(rightUpper, rightGauntlet, rightSpur);

  const sg = new THREE.Group();
  sg.position.set(0, -0.92, 0.08);

  const bladeMat = mats.bladeMat.clone();
  const nightfall = new THREE.Group();
  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 2.35, 8), mats.darkSteel);
  haft.position.y = 0.82;
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 5), mats.iron);
  pommel.position.y = -0.44;
  pommel.rotation.x = Math.PI;

  const maceCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mats.soulGlow);
  maceCore.position.y = 1.78;
  const maceCrown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.54, 5), bladeMat);
  maceCrown.position.y = 2.28;

  nightfall.add(haft, pommel, maceCore, maceCrown);

  // 6 Heavy Flanged Spiked Blades Around Nightfall Head
  for (let f = 0; f < 6; f++) {
    const ang = (f / 6) * Math.PI * 2;
    const flangeGrp = new THREE.Group();
    flangeGrp.position.y = 1.78;
    flangeGrp.rotation.y = ang;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.34), bladeMat);
    fin.position.z = 0.24;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 4), bladeMat);
    spike.position.set(0, 0.06, 0.44);
    spike.rotation.x = Math.PI / 2;
    flangeGrp.add(fin, spike);
    nightfall.add(flangeGrp);
  }

  nightfall.rotation.set(Math.PI * 0.44, 0, -0.14);
  sg.add(nightfall);
  hand.add(sg);
  torso.add(hand);

  // Darkness Rise Passive Vortex Aura (q3Aura)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const vortexRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.8, 36),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  vortexRing.rotation.x = -Math.PI / 2;
  vortexRing.position.y = 0.14;
  const vortexOrbit = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.09, 6, 28, Math.PI * 1.45), mats.ringGlow);
  vortexOrbit.rotation.x = Math.PI / 2;
  vortexOrbit.position.y = 0.55;
  q3Aura.add(vortexRing, vortexOrbit);
  root.add(q3Aura);

  // Indestructible Spectral Iron Barrier Bubble (shieldMesh)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.82, 22, 16),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.65;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'mordekaiser',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

let cachedYoneMats: {
  skin: THREE.MeshStandardMaterial;
  bandage: THREE.MeshStandardMaterial;
  hakama: THREE.MeshStandardMaterial;
  crimsonCloth: THREE.MeshStandardMaterial;
  maskMat: THREE.MeshPhysicalMaterial;
  hair: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshPhysicalMaterial;
  gold: THREE.MeshPhysicalMaterial;
  steelBlade: THREE.MeshPhysicalMaterial;
  azakanaBlade: THREE.MeshPhysicalMaterial;
  eyeGlow: THREE.MeshStandardMaterial;
} | null = null;

function getYoneMaterials() {
  if (cachedYoneMats) return cachedYoneMats;

  const skinTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#cdd6df';
    ctx.fillRect(0, 0, s, s);
    // Faint spectral scars
    ctx.strokeStyle = 'rgba(159, 18, 57, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, 30);
    ctx.lineTo(96, 84);
    ctx.moveTo(98, 26);
    ctx.lineTo(44, 72);
    ctx.stroke();
  });

  const bandageTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#e8edf3';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.lineWidth = 4;
    for (let y = -s; y < s * 2; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y + 26);
      ctx.stroke();
    }
  }, 1, 2);

  const azakanaTex = makeCanvasTex(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, s, 0, 0);
    g.addColorStop(0, '#3b0718');
    g.addColorStop(0.35, '#9333ea');
    g.addColorStop(0.7, '#f43f5e');
    g.addColorStop(1, '#fecdd3');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.65)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s);
    ctx.lineTo(s * 0.5, 0);
    ctx.stroke();
  });

  cachedYoneMats = {
    skin: new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.65, metalness: 0.05 }),
    bandage: new THREE.MeshStandardMaterial({ map: bandageTex, roughness: 0.85, metalness: 0.02 }),
    hakama: new THREE.MeshStandardMaterial({ color: 0x0e131e, roughness: 0.82, metalness: 0.08 }),
    crimsonCloth: new THREE.MeshStandardMaterial({
      color: 0xa61b2b,
      roughness: 0.72,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    maskMat: new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      roughness: 0.32,
      metalness: 0.18,
      clearcoat: 0.55,
      emissive: 0x450a0a,
      emissiveIntensity: 0.35,
    }),
    hair: new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.72, metalness: 0.12 }),
    darkSteel: new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.3,
    }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xd4a84a, roughness: 0.25, metalness: 0.9 }),
    steelBlade: new THREE.MeshPhysicalMaterial({
      color: 0xe8f2fc,
      roughness: 0.14,
      metalness: 0.95,
      clearcoat: 0.75,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.14,
    }),
    azakanaBlade: new THREE.MeshPhysicalMaterial({
      map: azakanaTex,
      color: 0xff4d6d,
      roughness: 0.16,
      metalness: 0.7,
      clearcoat: 0.8,
      emissive: 0xe11d48,
      emissiveIntensity: 0.85,
    }),
    eyeGlow: new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    }),
  };

  return cachedYoneMats;
}

function buildAzakanaBladeGroup(mats: ReturnType<typeof getYoneMaterials>): {
  sword: THREE.Group;
  bladeMat: THREE.MeshPhysicalMaterial;
} {
  const sword = new THREE.Group();
  const bladeMat = mats.azakanaBlade.clone();

  // Longer jagged demon-forged Azakana blade
  const s = new THREE.Shape();
  s.moveTo(-0.055, 0);
  s.lineTo(0.055, 0);
  s.lineTo(0.075, 0.75);
  s.lineTo(0.115, 0.95); // jagged notch tooth
  s.lineTo(0.065, 1.15);
  s.lineTo(0.11, 2.25);
  s.lineTo(0.01, 2.75); // piercing demon tip
  s.lineTo(-0.075, 2.25);
  s.lineTo(-0.05, 1.0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.016);
  const blade = new THREE.Mesh(geo, bladeMat);
  blade.position.y = 0.08;
  blade.castShadow = true;
  sword.add(blade);

  // Horned demon guard with glowing eye socket
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.1), mats.darkSteel);
  sword.add(guard);
  const eyeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), mats.eyeGlow);
  eyeGem.material = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.2,
  });
  eyeGem.position.set(0, 0.02, 0.06);
  sword.add(eyeGem);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.65, 8), mats.hakama);
  grip.position.y = -0.34;
  sword.add(grip);

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.02), mats.crimsonCloth);
  ribbon.position.set(0, -0.82, -0.06);
  ribbon.rotation.x = 0.35;
  sword.add(ribbon);

  return { sword, bladeMat };
}

export function buildYoneModel(root: THREE.Group, team: number): ChampRig {
  const mats = getYoneMaterials();
  const yMats = getYasuoMaterials();

  // Contact shadow & team ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(0.92, 0.065, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Split black/crimson wide hakama legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.24, 1.08, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.24, 1.08, 0);

  const buildYoneLeg = (legGroup: THREE.Group, isLeft: boolean) => {
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.38, 0.72, 10),
      isLeft ? mats.hakama : mats.crimsonCloth,
    );
    thigh.position.y = -0.35;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 8), mats.bandage);
    shin.position.set(0, -0.78, 0.02);
    legGroup.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.34), mats.hakama);
    foot.position.set(0, -1.03, 0.08);
    legGroup.add(foot);
  };
  buildYoneLeg(leftLeg, true);
  buildYoneLeg(rightLeg, false);
  root.add(leftLeg, rightLeg);

  // Torso
  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Hakama waist & Crimson Obi Sash
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.44, 12), mats.hakama);
  pelvis.position.y = 0.06;
  pelvis.castShadow = true;
  torso.add(pelvis);

  const obi = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.11, 10, 22), mats.crimsonCloth);
  obi.rotation.x = Math.PI / 2;
  obi.position.y = 0.22;
  obi.castShadow = true;
  torso.add(obi);

  // Spiky Gunmetal Hip Tasset (matching splash art!)
  const tasset = new THREE.Group();
  tasset.position.set(0.46, 0.14, 0.08);
  tasset.rotation.z = -0.25;
  const tassetPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.42, 6), mats.darkSteel);
  tassetPlate.scale.set(0.65, 1, 1.15);
  tasset.add(tassetPlate);
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 4), mats.darkSteel);
    sp.position.set(0.14, 0.12 - sIdx * 0.12, (sIdx - 1) * 0.14);
    sp.rotation.z = -1.1;
    tasset.add(sp);
  }
  const tassetGem = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.8 }),
  );
  tassetGem.position.set(0.14, 0.02, 0.12);
  tasset.add(tassetGem);
  torso.add(tasset);

  // Flowing Crimson Waist & Hakama Tails
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.26, -0.32);
  const sashTail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.05), mats.crimsonCloth);
  sashTail.position.set(0.08, -0.45, -0.15);
  sashTail.rotation.x = 0.32;
  sashTail.rotation.z = -0.15;
  scarfTails.add(sashTail);
  torso.add(scarfTails);

  // Pale Scarred Chest & Asymmetric White Bandage Wraps
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.92, 12), mats.skin);
  chest.scale.set(1.12, 1, 0.78);
  chest.position.y = 0.68;
  chest.castShadow = true;
  torso.add(chest);

  const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.37, 0.28, 12), mats.bandage);
  band1.scale.set(1.14, 1, 0.8);
  band1.position.y = 0.44;
  band1.rotation.z = 0.08;
  torso.add(band1);

  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.44, 0.16, 12), mats.bandage);
  band2.scale.set(1.14, 1, 0.8);
  band2.position.y = 0.82;
  band2.rotation.z = -0.18;
  torso.add(band2);

  // Head + Half-Face Horned Crimson Azakana Mask + Long Flowing Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0.02);
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mats.skin);
  head.scale.set(0.95, 1.08, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Half-face crimson Azakana mask (covering upper/left side of face)
  const azMask = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 12, 10, -0.1, Math.PI * 0.78, 0.18, Math.PI * 0.65),
    mats.maskMat,
  );
  azMask.position.set(0.02, 0.02, 0.02);
  headGroup.add(azMask);

  // Glowing Demon Mask Eye + Human Eye
  const maskEye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), mats.eyeGlow);
  maskEye.position.set(0.11, 0.03, 0.27);
  const humanEye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), mats.eyeGlow);
  humanEye.position.set(-0.1, 0.03, 0.26);
  headGroup.add(maskEye, humanEye);

  // Sweeping Azakana Mask Horns
  for (const [hx, hy, hz, rz, rx, len] of [
    [-0.08, 0.34, 0.16, 0.25, 0.25, 0.38],
    [0.18, 0.38, 0.06, -0.45, -0.1, 0.52],
    [0.28, 0.22, -0.02, -0.9, -0.15, 0.42],
  ]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, len, 5), mats.maskMat);
    horn.position.set(hx, hy, hz);
    horn.rotation.set(rx, 0, rz);
    headGroup.add(horn);
  }

  // Hair Crown & Long Flowing Midnight Hair + Crimson Ribbons
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.305, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.hair,
  );
  hairCap.position.set(0, 0.04, -0.03);
  hairCap.rotation.x = -0.18;
  headGroup.add(hairCap);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.14, -0.22);
  const hairCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, -0.18, -0.45),
    new THREE.Vector3(0.1, -0.58, -0.92),
    new THREE.Vector3(0.16, -0.95, -1.25),
  ]);
  const longHair = new THREE.Mesh(new THREE.TubeGeometry(hairCurve, 14, 0.14, 8, false), mats.hair);
  longHair.castShadow = true;
  ponytail.add(longHair);

  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, 0.04),
    new THREE.Vector3(0.14, 0.26, -0.46),
    new THREE.Vector3(0.24, 0.04, -1.04),
  ]);
  const crimsonRib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 10, 0.03, 6, false), mats.crimsonCloth);
  ponytail.add(crimsonRib);
  headGroup.add(ponytail);

  // Scabbards mounted behind hip
  const saya1 = buildSayaScabbard(yMats);
  saya1.position.set(0.38, 0.28, -0.18);
  saya1.rotation.set(-1.12, 0.2, -0.28);
  saya1.scale.setScalar(0.88);
  torso.add(saya1);

  // Right Arm + Steel Katana
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.56, 1.05, 0);
  torso.add(rightArm);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.46, 8), mats.skin);
  rUpper.position.set(-0.1, -0.2, 0.04);
  rUpper.rotation.z = -0.18;
  const rWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.44, 8), mats.bandage);
  rWrap.position.set(-0.14, -0.52, 0.16);
  rWrap.rotation.x = -0.5;
  rightArm.add(rUpper, rWrap);

  const orb = new THREE.Group();
  torso.add(orb);

  const hand = new THREE.Group();
  hand.position.set(-0.68, 0.48, 0.34);
  orb.add(hand);

  const sg = new THREE.Group();
  const { katana, bladeMat } = buildKatanaGroup(yMats);
  bladeMat.color.setHex(0xf1f5f9);
  katana.rotation.set(Math.PI * 0.44, 0.22, -0.28);
  sg.add(katana);
  hand.add(sg);

  // Left Arm + Glowing Azakana Demon Blade!
  const leftArm = new THREE.Group();
  leftArm.position.set(0.58, 1.05, 0);
  torso.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.115, 0.46, 8), mats.skin);
  lUpper.position.set(0.1, -0.2, 0.04);
  lUpper.rotation.z = 0.18;
  const lWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.44, 8), mats.bandage);
  lWrap.position.set(0.14, -0.52, 0.16);
  lWrap.rotation.x = -0.5;
  leftArm.add(lUpper, lWrap);

  const leftHand = new THREE.Group();
  leftHand.position.set(0.68, 0.48, 0.34);
  orb.add(leftHand);

  const leftSg = new THREE.Group();
  const { sword: azakanaSword, bladeMat: leftBladeMat } = buildAzakanaBladeGroup(mats);
  azakanaSword.rotation.set(Math.PI * 0.44, -0.24, 0.28);
  leftSg.add(azakanaSword);
  leftHand.add(leftSg);

  // Q3 Storm Gale Ready Aura (Crimson-Cyan dual vortex rings)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  for (let i = 0; i < 2; i++) {
    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18 + i * 0.28, 0.048, 8, 32, Math.PI * 1.45),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xf43f5e : 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    auraRing.rotation.x = Math.PI / 2 + (i === 0 ? 0.22 : -0.22);
    auraRing.position.y = 1.0 + i * 0.65;
    q3Aura.add(auraRing);
  }
  root.add(q3Aura);

  // W Spirit Cleave Shield Bubble
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.45;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'yone',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    leftBladeMat,
    q3Aura,
    shieldMesh,
  };
}

export function buildYoneSpiritBody(team: number, skin?: SkinDef): THREE.Group {
  const grp = new THREE.Group();
  const hasSkin = Boolean(skin && skin.tag !== 'base');
  const col = hasSkin ? skin!.primary3d : team === 0 ? 0x38bdf8 : 0xf43f5e;
  const sealCol = hasSkin ? skin!.accent3d : 0xf43f5e;
  const ghostMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const maskMat = new THREE.MeshBasicMaterial({
    color: sealCol,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Meditative / anchored silhouette + lotus seal ring on ground
  const seal = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.35, 24),
    new THREE.MeshBasicMaterial({
      color: sealCol,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  seal.rotation.x = -Math.PI / 2;
  seal.position.y = 0.08;
  grp.add(seal);

  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.62, 1.05, 10), ghostMat);
  lower.position.y = 0.55;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.85, 10), ghostMat);
  upper.position.y = 1.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), ghostMat);
  head.position.y = 2.15;
  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.29, 8, 8, 0, Math.PI * 0.8), maskMat);
  mask.position.set(0.02, 2.16, 0.02);

  grp.add(lower, upper, head, mask);
  return grp;
}

export function buildSylasModel(root: THREE.Group, team: number): ChampRig {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb89689, roughness: 0.62, metalness: 0.04 });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd8b4fe,
    emissive: 0xa855f7,
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });
  const collarSteel = new THREE.MeshPhysicalMaterial({
    color: 0x8d9bb0,
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.4,
  });
  const petriciteMat = new THREE.MeshPhysicalMaterial({
    color: 0xd5dbe8,
    roughness: 0.34,
    metalness: 0.38,
    clearcoat: 0.32,
  });
  const darkIron = new THREE.MeshStandardMaterial({ color: 0x263040, roughness: 0.42, metalness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e222e, roughness: 0.85, metalness: 0.06 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x161924, roughness: 0.72, metalness: 0.08 });
  const chainGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x7e22ce,
    emissiveIntensity: 0.9,
    roughness: 0.3,
    metalness: 0.55,
  });

  // Ground team halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 28),
    new THREE.MeshBasicMaterial({ color: TC[team], side: THREE.DoubleSide, transparent: true, opacity: 0.62 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.05;
  root.add(halo);

  // Legs (Prisoner trousers & wrapped boots)
  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.24, 1.02, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.54, 10), pantsMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.46, 10), darkIron);
    shin.position.y = -0.68;
    shin.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.36), pantsMat);
    boot.position.set(0, -0.94, 0.06);
    boot.castShadow = true;
    leg.add(thigh, shin, boot);
    root.add(leg);
    return leg;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Tattered prisoner waist belt + buckle straps
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.38, 0.24, 12), darkIron);
  belt.position.y = -0.02;
  torso.add(belt);
  const waistCloth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.22), pantsMat);
  waistCloth.position.set(0, -0.2, 0.14);
  torso.add(waistCloth);

  // Broad muscular bare torso
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.33, 0.78, 12), skinMat);
  chest.position.y = 0.44;
  chest.castShadow = true;
  torso.add(chest);
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
    pec.scale.set(1.08, 0.72, 0.74);
    pec.position.set(sx * 0.18, 0.56, 0.24);
    torso.add(pec);
    // Glowing violet Petricite chest/shoulder runes
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.04), runeGlowMat);
    rune.position.set(sx * 0.31, 0.52, 0.23);
    rune.rotation.z = sx * -0.28;
    torso.add(rune);
  }

  // Heavy Demacian Prison Collar + Arrowhead Chest Pendant
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 8, 20), collarSteel);
  collar.rotation.x = Math.PI * 0.44;
  collar.position.set(0, 0.85, 0.03);
  torso.add(collar);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.06), darkIron);
  strap.position.set(0, 0.65, 0.32);
  torso.add(strap);

  const pendant = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), collarSteel);
  pendant.rotation.x = Math.PI;
  pendant.rotation.y = Math.PI * 0.25;
  pendant.position.set(0, 0.46, 0.36);
  torso.add(pendant);

  // Head + Swept Dark Hair + Ponytail + Glowing Eyes
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.03);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat);
  skull.scale.set(0.95, 1.06, 1.0);
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.rotation.x = -0.18;
  head.add(hairCap);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.14, -0.22);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.46, 8), hairMat);
  tailMesh.rotation.x = -Math.PI * 0.72;
  tailMesh.position.set(0, -0.1, -0.14);
  ponytail.add(tailMesh);
  head.add(ponytail);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.03), eyeMat);
    eye.position.set(sx * 0.085, 0.02, 0.215);
    eye.rotation.z = sx * -0.15;
    head.add(eye);
  }

  // Helper to build each Petricite Shackle Gauntlet + Articulated Swinging Chain
  const chains: THREE.Group[] = [];
  const buildShackleSide = (sx: number) => {
    const armOrb = new THREE.Group();
    armOrb.position.set(sx * 0.48, 0.72, 0);
    torso.add(armOrb);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.125, 0.44, 10), skinMat);
    upperArm.position.y = -0.2;
    upperArm.castShadow = true;
    armOrb.add(upperArm);

    const shoulderRune = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.05), runeGlowMat);
    shoulderRune.position.set(sx * 0.1, -0.18, 0.08);
    armOrb.add(shoulderRune);

    const hand = new THREE.Group();
    hand.position.set(0, -0.44, 0.06);
    armOrb.add(hand);

    // Massive Petricite Shackle Cuff
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.46, 12), petriciteMat);
    cuff.rotation.x = 0.2;
    cuff.castShadow = true;
    hand.add(cuff);

    const cuffBand = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.035, 6, 16), darkIron);
    cuffBand.rotation.x = Math.PI / 2 + 0.2;
    cuffBand.position.y = 0.06;
    hand.add(cuffBand);

    const magicCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), chainGoldMat);
    magicCore.position.set(0, -0.22, 0.05);
    hand.add(magicCore);

    // Articulated Petricite Chain extending from cuff
    const sg = new THREE.Group();
    sg.position.set(0, -0.22, 0.05);
    hand.add(sg);

    const chain = new THREE.Group();
    sg.add(chain);
    for (let i = 0; i < 6; i++) {
      const link = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 12), i % 2 === 0 ? petriciteMat : darkIron);
      link.position.set(0, -0.12 - i * 0.18, i * 0.04);
      link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
      chain.add(link);
    }
    const tipStone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), chainGoldMat);
    tipStone.position.set(0, -1.24, 0.24);
    chain.add(tipStone);
    chains.push(chain);

    return { armOrb, hand, sg };
  };

  const right = buildShackleSide(1);
  const left = buildShackleSide(-1);

  // Passive Petricite Burst aura ring (visible when sylasPassiveStacks > 0)
  const q3Aura = new THREE.Group();
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.055, 6, 28),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.35;
  q3Aura.add(auraRing);
  q3Aura.visible = false;
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.4;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'sylas',
    torso,
    orb: right.armOrb,
    headGroup: head,
    hand: right.hand,
    sg: right.sg,
    leftArm: left.armOrb,
    leftHand: left.hand,
    leftSg: left.sg,
    leftLeg,
    rightLeg,
    ponytail,
    q3Aura,
    chains,
    shieldMesh,
  };
}

function buildVolibearModel(root: THREE.Group, team: number): ChampRig {
  const isRed = team === 1;
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.72,
    metalness: 0.04,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.65,
    metalness: 0.06,
  });
  const bellyFurMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.78,
    metalness: 0.04,
  });
  const runeStoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.58,
  });
  const bronzeBindMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.32,
    metalness: 0.74,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  const trueIceMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.25,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.92,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    metalness: 0.45,
  });
  const darkPadMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.12,
  });

  // Ground team halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.36, 36),
    new THREE.MeshBasicMaterial({
      color: isRed ? 0xfb7185 : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  root.add(halo);

  // Thick Ursine Hind Legs & Articulated Clawed Feet
  const buildBearLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.4, 1.06, -0.02);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.58, 10), furMat);
    thigh.position.set(0, -0.25, 0.05);
    thigh.rotation.x = -0.16;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.52, 10), bellyFurMat);
    shin.position.set(0, -0.71, -0.02);
    shin.rotation.x = 0.14;
    shin.castShadow = true;
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.48), furMat);
    paw.position.set(0, -0.96, 0.11);
    paw.castShadow = true;
    leg.add(thigh, shin, paw);
    for (let c = -1; c <= 1; c++) {
      const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.16, 5), clawMat);
      toeClaw.rotation.x = Math.PI * 0.44;
      toeClaw.position.set(c * 0.088, -0.99, 0.37);
      leg.add(toeClaw);
    }
    root.add(leg);
    return leg;
  };
  const leftLeg = buildBearLeg(-1);
  const rightLeg = buildBearLeg(1);

  // Hulking Torso
  const torso = new THREE.Group();
  torso.position.y = 1.15;
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.24, 12), runeStoneMat);
  belt.position.y = -0.02;
  torso.add(belt);
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeGlowMat);
  beltBuckle.position.set(0, -0.02, 0.5);
  torso.add(beltBuckle);

  const waistLoin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.2), runeStoneMat);
  waistLoin.position.set(0, -0.26, 0.34);
  torso.add(waistLoin);

  const abs = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 0.68, 12), bellyFurMat);
  abs.position.y = 0.36;
  abs.castShadow = true;
  torso.add(abs);

  const upperChest = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.6, 0.84, 14), furMat);
  upperChest.scale.set(1.08, 1.0, 0.88);
  upperChest.position.set(0, 0.88, 0.06);
  upperChest.castShadow = true;
  torso.add(upperChest);

  // Sculpted Chest Pecs + Glowing Freljord Chest/Back Runes
  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), furMat);
    pec.scale.set(1.1, 0.82, 0.78);
    pec.position.set(sx * 0.28, 0.92, 0.38);
    torso.add(pec);

    const chestRune = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.05), runeGlowMat);
    chestRune.position.set(sx * 0.32, 0.88, 0.56);
    chestRune.rotation.z = sx * -0.34;
    torso.add(chestRune);
  }

  // Thick Polar Fur Shoulder Ruff / Collar
  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.22, 8, 16), maneMat);
  furCollar.rotation.x = Math.PI * 0.48;
  furCollar.position.set(0, 1.24, -0.02);
  torso.add(furCollar);

  // Carved Blue Freljord Rune-Stone Shoulder Bracers / Collar Stones (signature look!)
  for (const sx of [-1, 1]) {
    const bracerStone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.58, 8), runeStoneMat);
    bracerStone.position.set(sx * 0.44, 1.06, 0.42);
    bracerStone.rotation.set(0.28, 0, sx * 0.22);
    bracerStone.castShadow = true;
    torso.add(bracerStone);

    const stoneBind = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 6, 12), bronzeBindMat);
    stoneBind.rotation.x = Math.PI / 2 + 0.28;
    stoneBind.position.set(sx * 0.44, 1.2, 0.45);
    torso.add(stoneBind);

    const runeGlyph = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.05), runeGlowMat);
    runeGlyph.position.set(sx * 0.46, 1.05, 0.58);
    runeGlyph.rotation.set(0.28, 0, sx * 0.22);
    torso.add(runeGlyph);
  }

  // Dorsal Jagged True Ice Spikes Erupting From Back (signature look!)
  const voliIceSpikes = new THREE.Group();
  voliIceSpikes.position.set(0, 1.08, -0.44);
  const spikeSpecs: [number, number, number, number, number, number][] = [
    [-0.24, 0.28, -0.05, -0.42, 0.35, 0.85],
    [0.24, 0.32, -0.04, -0.46, -0.32, 0.96],
    [0.0, 0.44, -0.14, -0.52, 0.0, 1.05],
    [-0.42, 0.08, -0.02, -0.28, 0.58, 0.62],
    [0.42, 0.1, -0.02, -0.3, -0.56, 0.66],
  ];
  for (const [x, y, z, rx, rz, h] of spikeSpecs) {
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.16, h, 5), trueIceMat);
    shard.position.set(x, y, z);
    shard.rotation.set(rx, 0, rz);
    shard.castShadow = true;
    voliIceSpikes.add(shard);
  }
  torso.add(voliIceSpikes);

  // Ursine Head, Snout, Braids & Storm Eyes
  const head = new THREE.Group();
  head.position.set(0, 1.46, 0.26);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), furMat);
  cranium.scale.set(1.06, 0.96, 1.12);
  cranium.castShadow = true;
  head.add(cranium);

  // Snout + Nose + Open Snarling Jaw & Fangs
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.36), furMat);
  snout.position.set(0, -0.06, 0.36);
  head.add(snout);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), darkPadMat);
  nose.position.set(0, 0.0, 0.54);
  head.add(nose);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.3), bellyFurMat);
  lowerJaw.position.set(0, -0.2, 0.32);
  lowerJaw.rotation.x = 0.14;
  head.add(lowerJaw);

  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  for (const sx of [-1, 1]) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.11, 5), fangMat);
    fang.rotation.x = Math.PI;
    fang.position.set(sx * 0.09, -0.15, 0.46);
    head.add(fang);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), furMat);
    ear.scale.set(1, 1, 0.6);
    ear.position.set(sx * 0.3, 0.3, -0.04);
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.038, 0.04), runeGlowMat);
    eye.position.set(sx * 0.16, 0.08, 0.36);
    eye.rotation.z = sx * -0.24;
    head.add(eye);
  }

  // Beard tufts + Braided Frost Mane (ponytail)
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 6), maneMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.34, 0.24);
  head.add(beard);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.12, -0.32);
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.16 - i * 0.03, 8, 8), maneMat);
    seg.scale.set(1.1, 1.35, 0.9);
    seg.position.set(0, -0.18 * i, -0.1 * i);
    ponytail.add(seg);
  }
  head.add(ponytail);

  // Huge Muscular Bear Arms & Storm-Charged Claw Paws
  const voliClawGlowMats: THREE.MeshStandardMaterial[] = [];
  const buildBearArm = (sx: number) => {
    const armOrb = new THREE.Group();
    armOrb.position.set(sx * 0.9, 1.06, 0.06);
    torso.add(armOrb);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), furMat);
    shoulder.scale.set(1.06, 0.96, 1.04);
    shoulder.castShadow = true;
    armOrb.add(shoulder);

    // Shoulder war-rune stripe
    const armRune = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.06), runeGlowMat);
    armRune.position.set(sx * 0.27, -0.12, 0.11);
    armRune.rotation.z = sx * 0.25;
    armOrb.add(armRune);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.56, 10), furMat);
    upperArm.position.set(sx * 0.04, -0.3, -0.02);
    upperArm.rotation.z = sx * 0.08;
    upperArm.castShadow = true;
    armOrb.add(upperArm);

    const hand = new THREE.Group();
    hand.position.set(sx * 0.06, -0.58, 0.06);
    armOrb.add(hand);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.52, 10), bellyFurMat);
    forearm.position.set(0, -0.2, 0.06);
    forearm.rotation.x = -0.22;
    forearm.castShadow = true;
    hand.add(forearm);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), furMat);
    paw.scale.set(1.08, 0.82, 1.24);
    paw.position.set(0, -0.45, 0.16);
    paw.castShadow = true;
    hand.add(paw);

    const sg = new THREE.Group();
    sg.position.set(0, -0.47, 0.26);
    hand.add(sg);

    const sideClawMat = clawMat.clone();
    voliClawGlowMats.push(sideClawMat);
    for (let c = -1.5; c <= 1.5; c += 1) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.32, 5), sideClawMat);
      claw.rotation.x = Math.PI * 0.45;
      claw.position.set(c * 0.085, -0.02, 0.16);
      sg.add(claw);
    }

    return { armOrb, hand, sg, sideClawMat };
  };

  const right = buildBearArm(1);
  const left = buildBearArm(-1);

  // Passive 5-stack Storm Nimbus Aura
  const q3Aura = new THREE.Group();
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.065, 6, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.42;
  q3Aura.add(auraRing);
  q3Aura.visible = false;
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.55;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'volibear',
    torso,
    orb: right.armOrb,
    headGroup: head,
    hand: right.hand,
    sg: right.sg,
    leftArm: left.armOrb,
    leftHand: left.hand,
    leftSg: left.sg,
    leftLeg,
    rightLeg,
    ponytail,
    bladeMat: right.sideClawMat,
    leftBladeMat: left.sideClawMat,
    q3Aura,
    voliIceSpikes,
    voliClawGlowMats,
    shieldMesh,
  };
}

function buildZacModel(root: THREE.Group, team: number): ChampRig {
  const isRed = team === 1;
  const slimeMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    emissive: 0x052e16,
    emissiveIntensity: 0.32,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.86,
  });
  const slimeDarkMat = new THREE.MeshPhysicalMaterial({
    color: 0x15803d,
    emissive: 0x064e3b,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.92,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 1.25,
    roughness: 0.22,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.9,
    roughness: 0.16,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x04120b,
    roughness: 0.7,
  });

  // Ground team halo
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(1.12, 1.32, 36),
    new THREE.MeshBasicMaterial({
      color: isRed ? 0xfb7185 : 0x4ade80,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  root.add(halo);

  // Thick Elastic Slime Legs
  const buildSlimeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.42, 0.98, 0);
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), slimeMat);
    thigh.scale.set(0.95, 1.45, 0.95);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), slimeMat);
    foot.scale.set(1.05, 0.72, 1.38);
    foot.position.set(0, -0.78, 0.12);
    foot.castShadow = true;
    const innerDot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), slimeDarkMat);
    innerDot.position.set(0, -0.42, 0);
    leg.add(thigh, foot, innerDot);
    root.add(leg);
    return leg;
  };
  const leftLeg = buildSlimeLeg(-1);
  const rightLeg = buildSlimeLeg(1);

  // Towering Hunched Gelatinous Torso & Floating Inner Nuclei
  const torso = new THREE.Group();
  torso.position.y = 1.05;
  root.add(torso);

  const coreGroup = new THREE.Group();
  const mainNucleus = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), coreMat);
  mainNucleus.position.set(0, 0.75, 0.02);
  coreGroup.add(mainNucleus);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 2) * 0.05, 8, 8), slimeDarkMat);
    bubble.position.set(Math.cos(a) * 0.34, 0.55 + (i % 2) * 0.35, Math.sin(a) * 0.25);
    coreGroup.add(bubble);
  }
  torso.add(coreGroup);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), slimeMat);
  belly.scale.set(1.0, 1.12, 0.88);
  belly.position.y = 0.34;
  belly.castShadow = true;
  torso.add(belly);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.84, 16, 14), slimeMat);
  chest.scale.set(1.16, 1.0, 0.92);
  chest.position.set(0, 0.88, 0.05);
  chest.castShadow = true;
  torso.add(chest);

  // Massive hunched trapezius slime ridge
  const traps = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), slimeMat);
  traps.scale.set(1.18, 0.85, 0.9);
  traps.position.set(0, 1.32, -0.08);
  traps.castShadow = true;
  torso.add(traps);

  // Hunched Head Emerging From Upper Chest + Fierce Eyes + Jagged Grin + Signature Curved Head Antenna!
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.55);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), slimeMat);
  skull.scale.set(0.96, 1.14, 1.02);
  skull.castShadow = true;
  head.add(skull);

  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), slimeDarkMat);
  browRidge.position.set(0, 0.12, 0.26);
  head.add(browRidge);

  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.06), eyeMat);
    eye.position.set(sx * 0.14, 0.05, 0.35);
    eye.rotation.z = sx * -0.28;
    head.add(eye);
  }

  const grin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.14), mouthMat);
  grin.position.set(0, -0.14, 0.31);
  head.add(grin);

  // Iconic Curved Elastic Head Tendril with Glowing Purple Tip
  const headTendril = new THREE.Group();
  headTendril.position.set(0, 0.3, -0.02);
  const tendrilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, 0.42, -0.18),
    new THREE.Vector3(0.14, 0.72, -0.62),
    new THREE.Vector3(0.08, 0.6, -1.04),
  ]);
  const tendrilMesh = new THREE.Mesh(new THREE.TubeGeometry(tendrilCurve, 14, 0.095, 8, false), slimeMat);
  tendrilMesh.castShadow = true;
  const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), tipMat);
  tipOrb.position.set(0.08, 0.58, -1.08);
  headTendril.add(tendrilMesh, tipOrb);
  head.add(headTendril);

  // Huge Elastic Slime Arms & Oversized Dripping Fists
  const buildZacArm = (sx: number) => {
    const armOrb = new THREE.Group();
    armOrb.position.set(sx * 0.94, 1.02, 0.06);
    torso.add(armOrb);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), slimeMat);
    shoulder.castShadow = true;
    armOrb.add(shoulder);

    const shoulderDrop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), slimeDarkMat);
    shoulderDrop.position.set(sx * 0.08, -0.05, 0);
    armOrb.add(shoulderDrop);

    const bicep = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.54, 10), slimeMat);
    bicep.position.set(sx * 0.05, -0.32, 0.04);
    bicep.rotation.z = sx * 0.1;
    bicep.castShadow = true;
    armOrb.add(bicep);

    const hand = new THREE.Group();
    hand.position.set(sx * 0.08, -0.6, 0.08);
    armOrb.add(hand);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.56, 10), slimeMat);
    forearm.position.set(0, -0.22, 0.08);
    forearm.rotation.x = -0.22;
    forearm.castShadow = true;
    hand.add(forearm);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), slimeMat);
    fist.scale.set(1.12, 0.95, 1.24);
    fist.position.set(0, -0.48, 0.16);
    fist.castShadow = true;
    hand.add(fist);

    const sg = new THREE.Group();
    sg.position.set(0, -0.5, 0.28);
    hand.add(sg);

    return { armOrb, hand, sg, fist };
  };

  const right = buildZacArm(1);
  const left = buildZacArm(-1);

  const q3Aura = new THREE.Group();
  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.36, 0.06, 6, 32),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.38;
  q3Aura.add(auraRing);
  q3Aura.visible = false;
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.45;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'zac',
    torso,
    orb: right.armOrb,
    headGroup: head,
    hand: right.hand,
    sg: right.sg,
    leftArm: left.armOrb,
    leftHand: left.hand,
    leftSg: left.sg,
    leftLeg,
    rightLeg,
    q3Aura,
    zacHeadTendril: headTendril,
    zacCore: coreGroup,
    zacRightFist: right.fist,
    zacLeftFist: left.fist,
    zacSlimeMats: [slimeMat, slimeDarkMat],
    shieldMesh,
  };
}

function buildHecarimModel(root: THREE.Group, team: number): ChampRig {
  const col = team === 0 ? 0x3b8bff : 0xff4a4a;

  // Ground team ring & contact shadow (wider for centaur warhorse silhouette)
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.02, 1.24, 32),
    new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  root.add(ring);

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.06, 28),
    new THREE.MeshBasicMaterial({ color: 0x02060d, transparent: true, opacity: 0.48, depthWrite: false }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  // Materials: Shadow Isles gunmetal barding, dark spectral hide, teal trim, emerald spirit glow
  const armorDarkMat = new THREE.MeshPhysicalMaterial({
    color: 0x162630,
    roughness: 0.38,
    metalness: 0.78,
    clearcoat: 0.35,
  });
  const armorPlateMat = new THREE.MeshPhysicalMaterial({
    color: 0x22414f,
    roughness: 0.32,
    metalness: 0.72,
    clearcoat: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    roughness: 0.28,
    metalness: 0.8,
    emissive: 0x0f766e,
    emissiveIntensity: 0.25,
  });
  const spectralHideMat = new THREE.MeshStandardMaterial({
    color: 0x0c1a20,
    roughness: 0.72,
    metalness: 0.16,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.85,
    roughness: 0.15,
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.95,
    roughness: 0.32,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.75,
    roughness: 0.16,
    metalness: 0.85,
    clearcoat: 0.9,
  });

  // Main centaur pivot (seated at warhorse shoulder/withers height)
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  root.add(torso);

  // --- EQUINE LOWER BODY (armored warhorse barrel & flanks) ---
  const horseBody = new THREE.Group();
  horseBody.position.set(0, -0.1, -0.14);
  torso.add(horseBody);

  // Barrel & chest
  const barrel = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.92, 8, 14), spectralHideMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.96, 1.0, 0.94);
  horseBody.add(barrel);

  // Front breastplate barding & glowing emerald crest
  const chestBarding = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.36, 0.62, 10), armorPlateMat);
  chestBarding.rotation.x = Math.PI * 0.44;
  chestBarding.position.set(0, 0.06, 0.48);
  horseBody.add(chestBarding);

  const chestCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat);
  chestCrest.scale.set(0.75, 1.4, 0.5);
  chestCrest.position.set(0, 0.05, 0.79);
  horseBody.add(chestCrest);

  // Armored saddle skirts & glowing rib vents on both sides
  for (const sx of [-1, 1]) {
    const flankPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.92), armorDarkMat);
    flankPlate.position.set(sx * 0.42, 0.02, 0.02);
    flankPlate.rotation.z = sx * -0.22;
    horseBody.add(flankPlate);

    const flankTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.84), trimMat);
    flankTrim.position.set(sx * 0.47, 0.16, 0.02);
    horseBody.add(flankTrim);

    for (let r = 0; r < 3; r++) {
      const ribGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.16), glowMat);
      ribGlow.position.set(sx * 0.44, -0.05 - r * 0.08, 0.25 - r * 0.2);
      ribGlow.rotation.x = 0.25;
      horseBody.add(ribGlow);
    }

    // Haunch spike armor
    const haunchSpike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 5), armorPlateMat);
    haunchSpike.position.set(sx * 0.36, 0.24, -0.58);
    haunchSpike.rotation.set(-0.65, 0, sx * -0.45);
    horseBody.add(haunchSpike);
  }

  // Flowing spectral horse tail (animated via scarfTails)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.08, -0.78);
  for (let i = -1; i <= 1; i++) {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(0.13 - Math.abs(i) * 0.02, 0.92 - Math.abs(i) * 0.12, 6), maneMat);
    strand.position.set(i * 0.11, -0.32, -0.22);
    strand.rotation.set(-0.62, 0, i * 0.16);
    scarfTails.add(strand);
  }
  horseBody.add(scarfTails);

  // Helper to construct articulated armored warhorse leg
  const makeHorseLeg = (lx: number, lz: number, isBack: boolean): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(lx, -0.22, lz);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.48, 8), armorPlateMat);
    upper.position.set(0, -0.22, isBack ? -0.04 : 0.03);
    upper.rotation.x = isBack ? 0.22 : -0.12;
    leg.add(upper);

    const kneeGuard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), trimMat);
    kneeGuard.position.set(0, -0.44, isBack ? -0.06 : 0.1);
    kneeGuard.rotation.x = Math.PI * 0.32;
    leg.add(kneeGuard);

    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.44, 8), armorDarkMat);
    cannon.position.set(0, -0.66, isBack ? 0.03 : 0);
    cannon.rotation.x = isBack ? -0.18 : 0.06;
    leg.add(cannon);

    const fetlock = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 8), glowMat);
    fetlock.position.set(0, -0.88, isBack ? 0.06 : 0.02);
    leg.add(fetlock);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.1, 8), armorDarkMat);
    hoof.position.set(0, -0.96, isBack ? 0.07 : 0.03);
    leg.add(hoof);

    horseBody.add(leg);
    return leg;
  };

  const leftLeg = makeHorseLeg(-0.32, 0.46, false);
  const rightLeg = makeHorseLeg(0.32, 0.46, false);
  const backLeftLeg = makeHorseLeg(-0.34, -0.58, true);
  const backRightLeg = makeHorseLeg(0.34, -0.58, true);

  // --- CENTAUR WARRIOR UPPER TORSO ---
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.16, 0.34);
  torso.add(chestGroup);

  const upperArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.72, 10), armorPlateMat);
  upperArmor.position.y = 0.36;
  chestGroup.add(upperArmor);

  const soulCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
  soulCore.scale.set(0.85, 1.3, 0.55);
  soulCore.position.set(0, 0.4, 0.34);
  chestGroup.add(soulCore);

  // Back spectral spinal crests
  for (let s = 0; s < 3; s++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3 - s * 0.05, 5), trimMat);
    spine.position.set(0, 0.62 - s * 0.16, -0.34);
    spine.rotation.x = -0.75;
    chestGroup.add(spine);
  }

  // Massive Spiked Shadow Isles Pauldrons
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), armorDarkMat);
    pauldron.scale.set(1.15, 0.85, 1.1);
    pauldron.position.set(sx * 0.46, 0.66, 0);
    chestGroup.add(pauldron);

    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 14, Math.PI * 1.2), trimMat);
    pRim.position.set(sx * 0.46, 0.66, 0.04);
    pRim.rotation.z = sx * -0.4;
    chestGroup.add(pRim);

    const hornOuter = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.46, 5), armorPlateMat);
    hornOuter.position.set(sx * 0.58, 0.9, -0.02);
    hornOuter.rotation.z = sx * -0.48;
    const hornInner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 5), glowMat);
    hornInner.position.set(sx * 0.42, 0.92, 0.02);
    hornInner.rotation.z = sx * -0.22;
    chestGroup.add(hornOuter, hornInner);
  }

  // --- HORNED SPECTRAL KNIGHT HELM ---
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.92, 0.04);
  chestGroup.add(headGroup);

  const helmSkull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), armorDarkMat);
  helmSkull.scale.set(0.95, 1.15, 1.12);
  headGroup.add(helmSkull);

  const helmSnout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 6), armorPlateMat);
  helmSnout.rotation.x = Math.PI * 0.58;
  helmSnout.position.set(0, -0.04, 0.24);
  headGroup.add(helmSnout);

  const helmCrest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.38), trimMat);
  helmCrest.position.set(0, 0.22, 0.04);
  headGroup.add(helmCrest);

  // Sweeping bull/warhorse helm horns
  for (const sx of [-1, 1]) {
    const hBase = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.44, 6), armorPlateMat);
    hBase.position.set(sx * 0.25, 0.2, 0.04);
    hBase.rotation.set(0.32, 0, sx * -0.78);
    const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 6), trimMat);
    hTip.position.set(sx * 0.38, 0.36, 0.14);
    hTip.rotation.set(0.55, 0, sx * -0.35);
    headGroup.add(hBase, hTip);

    // Blazing spectral visor eyes
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.06), glowMat);
    eye.position.set(sx * 0.1, 0.03, 0.25);
    eye.rotation.z = sx * -0.22;
    headGroup.add(eye);
  }

  // Flowing spectral horsehair helm plume
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.18, -0.22);
  const maneMain = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.92, 7), maneMat);
  maneMain.position.set(0, -0.18, -0.28);
  maneMain.rotation.x = -0.95;
  const maneSub = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.66, 6), glowMat);
  maneSub.position.set(0, -0.06, -0.18);
  maneSub.rotation.x = -0.75;
  ponytail.add(maneMain, maneSub);
  headGroup.add(ponytail);

  // --- LEFT ARM GAUNTLET ---
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 0.56, 0.04);
  chestGroup.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.44, 8), armorDarkMat);
  lUpper.position.y = -0.2;
  leftArm.add(lUpper);
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.44, 0.06);
  leftArm.add(leftHand);
  const lGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.18), armorPlateMat);
  leftHand.add(lGauntlet);
  const leftSg = new THREE.Group();
  leftHand.add(leftSg);

  // --- RIGHT ARM + SHADOW ISLES TWIN-PRONGED HALBERD / WAR GLAIVE ---
  const orb = new THREE.Group();
  orb.position.set(0.46, 0.56, 0.04);
  chestGroup.add(orb);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.44, 8), armorDarkMat);
  rUpper.position.y = -0.2;
  orb.add(rUpper);
  const hand = new THREE.Group();
  hand.position.set(0, -0.44, 0.06);
  orb.add(hand);
  const rGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.18), armorPlateMat);
  hand.add(rGauntlet);

  const sg = new THREE.Group();
  sg.position.set(0.04, -0.02, 0.1);
  sg.rotation.set(Math.PI * 0.42, 0, 0);
  hand.add(sg);

  // Long spiked polearm haft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 2.55, 8), armorDarkMat);
  shaft.position.y = 0.48;
  sg.add(shaft);

  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 5), trimMat);
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.88;
  sg.add(pommel);

  // Curved crescent halberd blade via ExtrudeGeometry
  const halberdShape = new THREE.Shape();
  halberdShape.moveTo(0.03, 1.15);
  halberdShape.quadraticCurveTo(0.48, 1.38, 0.5, 1.88);
  halberdShape.lineTo(0.28, 2.08);
  halberdShape.quadraticCurveTo(0.22, 1.68, 0.03, 1.48);
  halberdShape.closePath();

  const halberdBlade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(halberdShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012 }),
    bladeMat,
  );
  halberdBlade.position.z = -0.02;
  sg.add(halberdBlade);

  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 4), bladeMat);
  spearTip.position.y = 1.98;
  const backHook = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 4), trimMat);
  backHook.position.set(-0.14, 1.56, 0);
  backHook.rotation.z = 0.85;
  const axeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat);
  axeGem.position.set(0.05, 1.55, 0);
  sg.add(spearTip, backHook, axeGem);

  // --- WHIRLING Q RAMPAGE RING & E CHARGE FLAME AURA ---
  const q3Aura = new THREE.Group();
  const rampageRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.42, 32),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  rampageRing.rotation.x = -Math.PI / 2;
  rampageRing.position.y = 0.22;
  q3Aura.add(rampageRing);
  q3Aura.visible = false;
  root.add(q3Aura);

  const hecEFlame = new THREE.Group();
  const lanceCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 2.35, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  lanceCone.rotation.x = -Math.PI / 2;
  lanceCone.position.set(0, 1.08, 0.9);
  hecEFlame.add(lanceCone);
  hecEFlame.visible = false;
  root.add(hecEFlame);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 18, 14),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    }),
  );
  shieldMesh.position.y = 1.22;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'hecarim',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    backLeftLeg,
    backRightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    hecEFlame,
    shieldMesh,
  };
}

let cachedDariusMats: Record<number, {
  plate: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  cloak: THREE.MeshStandardMaterial;
  sash: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  silverHair: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  blade: THREE.MeshPhysicalMaterial;
}> | null = null;

function getDariusMaterials(team: number) {
  if (!cachedDariusMats) cachedDariusMats = {};
  if (cachedDariusMats[team]) return cachedDariusMats[team];
  const isRed = team === 1;
  const mats = {
    plate: new THREE.MeshStandardMaterial({
      color: isRed ? 0x454954 : 0x3b414d,
      roughness: 0.34,
      metalness: 0.84,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x1b1f27,
      roughness: 0.44,
      metalness: 0.78,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xa4804a,
      roughness: 0.28,
      metalness: 0.88,
    }),
    cloak: new THREE.MeshStandardMaterial({
      color: isRed ? 0x8f1820 : 0x7c161d,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.DoubleSide,
    }),
    sash: new THREE.MeshStandardMaterial({
      color: 0xb21e28,
      roughness: 0.76,
      metalness: 0.08,
      side: THREE.DoubleSide,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x2c1d16,
      roughness: 0.82,
      metalness: 0.08,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0xd0997a,
      roughness: 0.68,
      metalness: 0.04,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: 0x161820,
      roughness: 0.82,
      metalness: 0.06,
    }),
    silverHair: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.62,
      metalness: 0.12,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.55,
      roughness: 0.22,
    }),
    blade: new THREE.MeshPhysicalMaterial({
      color: 0xd8dfe8,
      roughness: 0.18,
      metalness: 0.94,
      clearcoat: 0.72,
      emissive: 0x991b1b,
      emissiveIntensity: 0.16,
    }),
  };
  cachedDariusMats[team] = mats;
  return mats;
}

export function buildDariusModel(root: THREE.Group, team: number): ChampRig {
  const mats = getDariusMaterials(team);

  // Ground contact shadow + Noxian team ring (bottom-center grounded pivot)
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.46, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(1.06, 0.072, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Heavy Spiked Noxian War Greaves & Articulated Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.31, 1.12, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.31, 1.12, 0);

  const buildDariusLeg = (legGrp: THREE.Group, isLeft: boolean) => {
    const sx = isLeft ? 1 : -1;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.58, 10), mats.darkSteel);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    legGrp.add(thigh);

    // Armored spiked thigh cuisse plate
    const cuisse = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.38), mats.plate);
    cuisse.position.set(sx * 0.15, -0.26, 0.02);
    cuisse.rotation.z = sx * -0.14;
    cuisse.castShadow = true;
    legGrp.add(cuisse);

    // Twin spikes on outer thigh plate (matching splash art)
    for (let k = 0; k < 2; k++) {
      const spk = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), mats.plate);
      spk.position.set(sx * 0.27, -0.16 - k * 0.16, 0.12 - k * 0.14);
      spk.rotation.set(k === 0 ? 0.25 : -0.1, 0, sx * -1.15);
      spk.castShadow = true;
      legGrp.add(spk);
    }

    // Angular spiked knee poleyn
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mats.plate);
    knee.scale.set(0.95, 1.15, 0.88);
    knee.position.set(0, -0.56, 0.17);
    const kneeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.16), mats.bronze);
    kneeTrim.position.set(0, -0.48, 0.16);
    legGrp.add(knee, kneeTrim);

    // Massive forged shin greave + bronze ridge
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.54, 10), mats.plate);
    greave.position.set(0, -0.82, 0.02);
    greave.castShadow = true;
    const shinRidge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.14), mats.bronze);
    shinRidge.position.set(0, -0.82, 0.2);
    legGrp.add(greave, shinRidge);

    // Iron-clad heavy war sabaton boot
    const sabaton = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.46), mats.darkSteel);
    sabaton.position.set(0, -1.04, 0.11);
    sabaton.castShadow = true;
    const toeCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 5), mats.plate);
    toeCap.rotation.x = Math.PI / 2;
    toeCap.position.set(0, -1.04, 0.34);
    legGrp.add(sabaton, toeCap);
  };
  buildDariusLeg(leftLeg, true);
  buildDariusLeg(rightLeg, false);
  root.add(leftLeg, rightLeg);

  // Towering Upper Torso
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  root.add(torso);

  // Segmented Waist Armor & Armored Tassets
  const waistArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.62, 0.46, 10), mats.darkSteel);
  waistArmor.position.y = 0.05;
  waistArmor.castShadow = true;
  torso.add(waistArmor);

  for (const sx of [-1, 1]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.52), mats.plate);
    tasset.position.set(sx * 0.48, -0.05, 0);
    tasset.rotation.z = sx * -0.2;
    tasset.castShadow = true;
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.54), mats.bronze);
    tTrim.position.set(sx * 0.51, -0.28, 0);
    tTrim.rotation.z = sx * -0.2;
    const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), mats.plate);
    tSpike.position.set(sx * 0.63, -0.14, 0.14);
    tSpike.rotation.z = sx * -1.2;
    torso.add(tasset, tTrim, tSpike);
  }

  // Crimson Noxian Front Tabard & Sash Wrap
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.07), mats.sash);
  tabard.position.set(0, -0.18, 0.35);
  tabard.rotation.x = -0.09;
  torso.add(tabard);

  const waistSash = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 8, 16), mats.sash);
  waistSash.scale.set(1.16, 0.85, 0.82);
  waistSash.rotation.x = Math.PI / 2 - 0.06;
  waistSash.position.set(0, 0.2, 0.02);
  torso.add(waistSash);

  // Sculpted Broad Noxian Chestplate (dark steel core + bronze/iron layered V-plate)
  const chestCoreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.47, 1.0, 12), mats.darkSteel);
  chestCoreMesh.scale.set(1.22, 1, 0.82);
  chestCoreMesh.position.y = 0.72;
  chestCoreMesh.castShadow = true;
  torso.add(chestCoreMesh);

  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.56, 0.45);
  chestShape.lineTo(0.56, 0.45);
  chestShape.lineTo(0.44, -0.05);
  chestShape.lineTo(0.3, -0.36);
  chestShape.lineTo(0, -0.46);
  chestShape.lineTo(-0.3, -0.36);
  chestShape.lineTo(-0.44, -0.05);
  chestShape.closePath();
  const chestPlateGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.028,
    bevelSegments: 2,
  });
  chestPlateGeo.translate(0, 0, -0.05);
  const frontBreastplate = new THREE.Mesh(chestPlateGeo, mats.plate);
  frontBreastplate.position.set(0, 0.74, 0.45);
  frontBreastplate.castShadow = true;
  torso.add(frontBreastplate);

  // Bronze breastplate crest + riveted collar rim + belt buckle
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 16, Math.PI * 1.15), mats.bronze);
  collarTrim.position.set(0, 1.14, 0.22);
  collarTrim.rotation.set(Math.PI * 0.44, 0, Math.PI * 0.92);
  torso.add(collarTrim);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), mats.bronze);
  beltBuckle.position.set(0, 0.22, 0.42);
  const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.crimson);
  beltGem.position.set(0, 0.22, 0.49);
  torso.add(beltBuckle, beltGem);

  // Draped Crimson Shoulder Sash across upper chest
  for (const sx of [-1, 1]) {
    const neckSash = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.62, 8), mats.sash);
    neckSash.position.set(sx * 0.34, 1.04, 0.32);
    neckSash.rotation.set(0.38, 0, sx * 0.48);
    torso.add(neckSash);
  }

  // Flowing Billowing Crimson Noxian War Cloak (scarfTails)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.12, -0.36);
  const cloakUpper = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.96, 0.08), mats.cloak);
  cloakUpper.position.set(0, -0.46, -0.1);
  cloakUpper.rotation.x = 0.18;
  cloakUpper.castShadow = true;
  const cloakLower = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.04, 0.07), mats.cloak);
  cloakLower.position.set(0, -1.3, -0.3);
  cloakLower.rotation.x = 0.28;
  cloakLower.castShadow = true;
  // Ragged notched side tails
  for (const sx of [-1, 1]) {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.92, 4), mats.cloak);
    tail.position.set(sx * 0.58, -1.65, -0.42);
    tail.rotation.set(Math.PI + 0.3, 0, sx * -0.14);
    scarfTails.add(tail);
  }
  scarfTails.add(cloakUpper, cloakLower);
  torso.add(scarfTails);

  // ASYMMETRICAL ICONIC PAULDRONS (Massive 3-Spike Right Pauldron + Compact Spiked Left Pauldron)
  // Right Shoulder (weapon side x = -0.84)
  const rightPauldron = new THREE.Group();
  rightPauldron.position.set(-0.84, 1.14, 0);
  const rDomeMain = new THREE.Mesh(
    new THREE.SphereGeometry(0.58, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.66),
    mats.plate,
  );
  rDomeMain.scale.set(1.1, 0.96, 1.15);
  rDomeMain.rotation.z = 0.42;
  rDomeMain.castShadow = true;
  const rDomeOuter = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mats.darkSteel,
  );
  rDomeOuter.position.set(-0.1, -0.06, 0);
  rDomeOuter.rotation.z = 0.56;
  const rBronzeRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.065, 8, 20), mats.bronze);
  rBronzeRim.rotation.x = Math.PI / 2;
  rBronzeRim.rotation.y = 0.42;
  rightPauldron.add(rDomeMain, rDomeOuter, rBronzeRim);

  // 3 Heavy Forged Steel Spikes on Right Pauldron (exact signature silhouette)
  const spikeOffsets: [number, number, number, number, number, number][] = [
    [-0.18, 0.56, 0.14, 0.25, 0, 0.35],
    [-0.48, 0.34, 0.24, 0.36, 0, 0.95],
    [-0.56, 0.04, 0.18, 0.22, 0, 1.38],
  ];
  spikeOffsets.forEach(([px, py, pz, rx, ry, rz]) => {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 8), mats.bronze);
    collar.position.set(px, py, pz);
    collar.rotation.set(rx, ry, rz);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 7), mats.plate);
    spike.position.set(px, py, pz);
    spike.rotation.set(rx, ry, rz);
    spike.translateY(0.2);
    spike.castShadow = true;
    rightPauldron.add(collar, spike);
  });
  torso.add(rightPauldron);

  // Left Shoulder (x = +0.76) - Compact armored pauldron with single forged horn spike
  const leftPauldron = new THREE.Group();
  leftPauldron.position.set(0.76, 1.08, 0);
  const lDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
    mats.plate,
  );
  lDome.scale.set(1.02, 0.92, 1.06);
  lDome.rotation.z = -0.36;
  lDome.castShadow = true;
  const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.05, 8, 18), mats.bronze);
  lRim.rotation.x = Math.PI / 2;
  lRim.rotation.y = -0.36;
  const lSpike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32, 6), mats.plate);
  lSpike.position.set(0.28, 0.34, 0.06);
  lSpike.rotation.z = -0.78;
  lSpike.castShadow = true;
  leftPauldron.add(lDome, lRim, lSpike);
  torso.add(leftPauldron);

  // Grimacing Scarred Head + Silver-Streaked Swept Black Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0.05);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.26, 10), mats.skin);
  neck.position.y = -0.18;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mats.skin);
  head.scale.set(0.96, 1.08, 1.02);
  head.castShadow = true;
  headGroup.add(head);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.35), mats.skin);
  jaw.position.set(0, -0.14, 0.07);
  headGroup.add(jaw);

  // Cheek Battle Scar + Fierce Scowling Brows & Crimson-Amber Eyes
  const scar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.03), mats.sash);
  scar.position.set(0.14, -0.06, 0.29);
  scar.rotation.z = -0.52;
  headGroup.add(scar);

  for (const sx of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.06), mats.hair);
    brow.position.set(sx * 0.11, 0.08, 0.3);
    brow.rotation.z = sx * 0.28;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), mats.crimson);
    eye.position.set(sx * 0.11, 0.025, 0.31);
    headGroup.add(brow, eye);
  }

  // Swept-back Jet-Black Warlord Hair + Iconic Silver-Grey Temple Streaks (ponytail group)
  const ponytail = new THREE.Group();
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.355, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.hair,
  );
  hairCap.position.set(0, 0.06, -0.04);
  hairCap.rotation.x = -0.24;
  hairCap.castShadow = true;
  ponytail.add(hairCap);

  for (let i = -2; i <= 2; i++) {
    const isTemple = Math.abs(i) === 2;
    const tuft = new THREE.Mesh(
      new THREE.ConeGeometry(0.095, 0.28, 5),
      isTemple ? mats.silverHair : mats.hair,
    );
    tuft.position.set(i * 0.1, 0.28 - Math.abs(i) * 0.03, 0.12 - Math.abs(i) * 0.04);
    tuft.rotation.set(-0.55, 0, -i * 0.2);
    ponytail.add(tuft);
  }
  headGroup.add(ponytail);

  // Muscular Left Arm with Leather Straps & Spiked Iron Vambrace
  const leftArm = new THREE.Group();
  leftArm.position.set(0.72, 0.94, 0.06);
  torso.add(leftArm);
  const lBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.46, 10), mats.skin);
  lBicep.position.set(0.1, -0.22, 0.04);
  lBicep.rotation.z = 0.24;
  lBicep.castShadow = true;
  const lStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.1, 10), mats.leather);
  lStrap.position.set(0.11, -0.26, 0.04);
  lStrap.rotation.z = 0.24;
  const lVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.48, 8), mats.plate);
  lVambrace.position.set(0.15, -0.6, 0.16);
  lVambrace.rotation.x = -0.46;
  lVambrace.castShadow = true;
  const lFist = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), mats.darkSteel);
  lFist.position.set(0.16, -0.84, 0.28);
  leftArm.add(lBicep, lStrap, lVambrace, lFist);

  // Muscular Right Arm + Massive Double-Crescent Noxian War Axe
  const orb = new THREE.Group();
  torso.add(orb);

  const rBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.46, 10), mats.skin);
  rBicep.position.set(-0.76, 0.72, 0.06);
  rBicep.rotation.z = -0.24;
  rBicep.castShadow = true;
  const rStrap = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.1, 10), mats.leather);
  rStrap.position.set(-0.77, 0.68, 0.06);
  rStrap.rotation.z = -0.24;
  torso.add(rBicep, rStrap);

  const hand = new THREE.Group();
  hand.position.set(-0.84, 0.44, 0.34);
  orb.add(hand);

  const rVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.46, 8), mats.plate);
  rVambrace.rotation.x = Math.PI * 0.36;
  rVambrace.position.set(0, 0.04, 0.08);
  rVambrace.castShadow = true;
  const rGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.24), mats.darkSteel);
  rGauntlet.position.set(0, -0.02, 0.24);
  hand.add(rVambrace, rGauntlet);

  // ICONIC NOXIAN DOUBLE-CRESCENT WAR AXE (ExtrudeGeometry twin blades + rear hook + bloodstone core)
  const sg = new THREE.Group();
  const bladeMat = mats.blade.clone();

  const axeGroup = new THREE.Group();
  // Heavy reinforced iron war-haft + leather grip + spiked pommel
  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 2.75, 10), mats.darkSteel);
  haft.position.y = 0.85;
  haft.castShadow = true;
  const gripWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.078, 0.72, 10), mats.leather);
  gripWrap.position.y = 0.08;
  const lowerGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.076, 0.46, 10), mats.leather);
  lowerGrip.position.y = 1.05;
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), mats.bronze);
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.62;
  axeGroup.add(haft, gripWrap, lowerGrip, pommel);

  // Heavy Axe Head Housing + Crimson Bloodstone Core
  const headHousing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.52, 0.56), mats.darkSteel);
  headHousing.position.set(0, 1.98, 0.12);
  headHousing.castShadow = true;
  const bronzeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.54, 8), mats.bronze);
  bronzeCollar.position.set(0, 1.98, 0);
  const bloodCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), mats.crimson);
  bloodCore.scale.set(1.25, 1.1, 0.75);
  bloodCore.position.set(0, 1.98, 0.26);
  const topSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.44, 6), mats.plate);
  topSpike.position.set(0, 2.42, 0.02);
  axeGroup.add(headHousing, bronzeCollar, bloodCore, topSpike);

  // Sweeping Double-Crescent Cleaver Blade (ExtrudeGeometry)
  const axeShape = new THREE.Shape();
  axeShape.moveTo(0.1, 0.26);
  axeShape.quadraticCurveTo(0.68, 0.58, 1.08, 0.96); // upper sweeping horn tip
  axeShape.quadraticCurveTo(0.95, 0.42, 0.74, 0.06); // inner upper curve
  axeShape.lineTo(1.02, 0.0); // center cleavage point
  axeShape.lineTo(0.74, -0.06); // inner lower curve
  axeShape.quadraticCurveTo(0.96, -0.45, 1.12, -1.04); // massive lower crescent beard
  axeShape.quadraticCurveTo(0.62, -0.64, 0.1, -0.26);
  axeShape.closePath();

  const axeBladeGeo = new THREE.ExtrudeGeometry(axeShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.026,
    bevelSegments: 2,
  });
  axeBladeGeo.translate(0, 0, -0.0375);
  const axeBlade = new THREE.Mesh(axeBladeGeo, bladeMat);
  // Orient in YZ plane so edge faces forward (+Z) when swung
  axeBlade.rotation.y = -Math.PI / 2;
  axeBlade.position.set(0, 1.98, 0.08);
  axeBlade.castShadow = true;
  axeGroup.add(axeBlade);

  // Rear Armor-Piercing Hook Spike on back of axe head
  const hookShape = new THREE.Shape();
  hookShape.moveTo(-0.08, 0.18);
  hookShape.quadraticCurveTo(-0.48, 0.34, -0.68, 0.14);
  hookShape.quadraticCurveTo(-0.38, -0.02, -0.1, -0.14);
  hookShape.closePath();
  const hookGeo = new THREE.ExtrudeGeometry(hookShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  hookGeo.translate(0, 0, -0.03);
  const rearHook = new THREE.Mesh(hookGeo, mats.plate);
  rearHook.rotation.y = -Math.PI / 2;
  rearHook.position.set(0, 1.98, -0.04);
  rearHook.castShadow = true;
  axeGroup.add(rearHook);

  axeGroup.rotation.set(Math.PI * 0.34, 0, -0.14);
  sg.add(axeGroup);
  hand.add(sg);

  // Noxian Might Crimson Blood-Aura & Orbiting Shards (q3Aura)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const mightRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.26, 0.065, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mightRing.rotation.x = Math.PI / 2;
  mightRing.position.y = 1.15;
  q3Aura.add(mightRing);
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.04, 6, 24),
    new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = 1.68;
  q3Aura.add(innerRing);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfca5a5,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shard.scale.set(0.65, 1.75, 0.65);
    shard.position.set(Math.cos(ang) * 1.24, 1.38 + (i % 2) * 0.22, Math.sin(ang) * 1.24);
    q3Aura.add(shard);
  }
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.64, 1),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.56;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.scale.setScalar(1.06);

  return {
    kind: 'darius',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
  };
}

function buildPantheonModel(root: THREE.Group, team: number): ChampRig {
  const bronzeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc28b48,
    roughness: 0.26,
    metalness: 0.86,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x241f24,
    roughness: 0.42,
    metalness: 0.72,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0x92400e,
    emissiveIntensity: 0.22,
    roughness: 0.2,
    metalness: 0.92,
    clearcoat: 0.75,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdba07c,
    roughness: 0.62,
    metalness: 0.04,
  });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.76,
    metalness: 0.06,
    sheen: 0.75,
    sheenColor: new THREE.Color(0x60a5fa),
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f18,
    roughness: 0.72,
    metalness: 0.12,
  });
  const scarletGripMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.65,
    metalness: 0.1,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x07060a,
    roughness: 0.85,
    metalness: 0.1,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
  });
  const plumeMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    emissive: 0xea580c,
    emissiveIntensity: 0.78,
    roughness: 0.45,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.16,
    clearcoat: 0.95,
  });
  const panthShieldCoreMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.35,
  });

  // Ground shadow + team ring
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.12, 24),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const ring = mk(new THREE.TorusGeometry(1.02, 0.068, 8, 28), TC[team], 0.85);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  // Spartan War Greaves & Muscular Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.28, 1.1, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.28, 1.1, 0);

  [leftLeg, rightLeg].forEach(legGrp => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.19, 0.54, 10), skinMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.1, 10), leatherMat);
    strap.position.y = -0.26;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), bronzeMat);
    knee.scale.set(0.95, 1.15, 0.85);
    knee.position.set(0, -0.54, 0.15);
    const greave = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.52, 10), bronzeMat);
    greave.position.set(0, -0.8, 0.02);
    greave.castShadow = true;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.12), goldMat);
    ridge.position.set(0, -0.8, 0.18);
    const sabaton = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.42), darkIronMat);
    sabaton.position.set(0, -1.02, 0.1);
    sabaton.castShadow = true;
    legGrp.add(thigh, strap, knee, greave, ridge, sabaton);
  });
  root.add(leftLeg, rightLeg);

  // Muscular Scarred Torso & Targon War-Kilt
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  root.add(torso);

  const waistWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.36, 12), darkIronMat);
  waistWrap.position.y = 0.08;
  waistWrap.castShadow = true;
  torso.add(waistWrap);

  // Targon Circular Bronze Belt Buckle
  const beltRim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 16), goldMat);
  beltRim.position.set(0, 0.18, 0.38);
  const beltCenter = new THREE.Mesh(new THREE.CircleGeometry(0.11, 12), darkIronMat);
  beltCenter.position.set(0, 0.18, 0.37);
  const beltTrim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 8, 18), goldMat);
  beltTrim.scale.set(1.12, 0.86, 1);
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.position.y = 0.18;
  torso.add(beltRim, beltCenter, beltTrim);

  // Pteruges War Skirt Straps
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.4, 0.06), i % 2 === 0 ? cloakMat : leatherMat);
    flap.position.set(Math.sin(a) * 0.42, -0.14, Math.cos(a) * 0.34);
    flap.rotation.y = a;
    flap.rotation.x = -0.18;
    torso.add(flap);
  }

  // Sculpted Bare Scarred Chest & Pectorals
  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.41, 0.94, 12), skinMat);
  chestCore.scale.set(1.18, 1, 0.78);
  chestCore.position.y = 0.7;
  chestCore.castShadow = true;
  torso.add(chestCore);

  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), skinMat);
    pec.scale.set(1.15, 0.85, 0.72);
    pec.position.set(sx * 0.24, 0.86, 0.32);
    torso.add(pec);
  }

  // Glowing Aspect Constellation Battle Scar Across Chest
  const chestScarMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.3,
  });
  const chestScar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.036, 0.045), chestScarMat);
  chestScar.position.set(0.02, 0.74, 0.44);
  chestScar.rotation.z = -0.62;
  torso.add(chestScar);

  // Braided Shoulder Straps + Gold Cloak Brooch + Royal-Blue Shoulder Mantle & Cloak (`scarfTails`)
  for (const sx of [-1, 1]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.76, 8), leatherMat);
    cord.position.set(sx * 0.32, 0.78, 0.3);
    cord.rotation.set(0.24, 0, sx * 0.35);
    torso.add(cord);
  }
  const brooch = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 14), goldMat);
  brooch.position.set(-0.28, 1.08, 0.34);
  torso.add(brooch);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.12, -0.32);
  const shoulderShawl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.7, 0.38, 12, 1, true), cloakMat);
  shoulderShawl.position.set(0, 0.02, 0.18);
  shoulderShawl.rotation.x = 0.22;
  const cloakUpper = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.88, 0.06), cloakMat);
  cloakUpper.position.set(0, -0.44, -0.1);
  cloakUpper.rotation.x = 0.18;
  cloakUpper.castShadow = true;
  const cloakLower = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.98, 0.06), cloakMat);
  cloakLower.position.set(0, -1.24, -0.28);
  cloakLower.rotation.x = 0.28;
  const cloakGoldHem = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 0.07), goldMat);
  cloakGoldHem.position.set(0, -1.7, -0.4);
  cloakGoldHem.rotation.x = 0.28;
  for (const sx of [-1, 1]) {
    const tTail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.88, 4), cloakMat);
    tTail.position.set(sx * 0.46, -1.58, -0.38);
    tTail.rotation.set(Math.PI + 0.3, 0, sx * -0.12);
    scarfTails.add(tTail);
  }
  scarfTails.add(shoulderShawl, cloakUpper, cloakLower, cloakGoldHem);
  torso.add(scarfTails);

  // Bronze Right Pauldron & Forearm Vambrace (Spear Side)
  const rShoulderGuard = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    bronzeMat,
  );
  rShoulderGuard.position.set(-0.7, 1.08, 0);
  rShoulderGuard.rotation.z = 0.45;
  const rPauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.036, 8, 18), goldMat);
  rPauldronTrim.rotation.x = Math.PI / 2;
  rPauldronTrim.position.set(-0.7, 1.04, 0);
  rPauldronTrim.rotation.y = 0.45;
  torso.add(rShoulderGuard, rPauldronTrim);

  // Corinthian Spartan Helmet & Blazing Solar Crest Plume (`headGroup` + `panthPlumeGroup`)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0.04);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), skinMat);
  neck.position.y = -0.18;
  headGroup.add(neck);

  const visorCore = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.42, 10), visorMat);
  visorCore.position.y = 0.02;
  headGroup.add(visorCore);

  const helmDome = new THREE.Mesh(new THREE.SphereGeometry(0.33, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), bronzeMat);
  helmDome.position.y = 0.06;
  helmDome.castShadow = true;
  const helmBrow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.034, 6, 16, Math.PI * 0.9), goldMat);
  helmBrow.rotation.x = Math.PI / 2 - 0.15;
  helmBrow.rotation.z = Math.PI * 0.05;
  helmBrow.position.set(0, 0.1, 0.06);
  headGroup.add(helmDome, helmBrow);

  // Cheek Guards & Central Nose Guard (forming iconic Spartan T-visor!)
  for (const sx of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 0.29), bronzeMat);
    cheek.position.set(sx * 0.18, -0.05, 0.14);
    cheek.rotation.y = sx * -0.26;
    cheek.castShadow = true;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.038, 0.045), eyeMat);
    eye.position.set(sx * 0.1, 0.04, 0.245);
    eye.rotation.z = sx * -0.16;
    headGroup.add(cheek, eye);
  }
  const noseGuard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.29, 0.105), goldMat);
  noseGuard.position.set(0, 0.04, 0.265);
  headGroup.add(noseGuard);

  // Sculpted Crest Spine + 8-Tuft Blazing Comet Plume (`panthPlumeGroup`)
  const helmCrestBase = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.052, 8, 18, Math.PI * 0.88), goldMat);
  helmCrestBase.rotation.y = Math.PI / 2;
  helmCrestBase.rotation.x = -0.35;
  helmCrestBase.position.set(0, 0.12, -0.04);
  headGroup.add(helmCrestBase);

  const panthPlumeGroup = new THREE.Group();
  panthPlumeGroup.position.set(0, 0.35, -0.06);
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const radius = 0.15 - t * 0.09;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(radius, 0.42 - t * 0.12, 6), plumeMat);
    tuft.position.set(0, 0.18 - t * 0.48, -t * 0.68);
    tuft.rotation.x = -0.52 - t * 1.48;
    panthPlumeGroup.add(tuft);
  }
  headGroup.add(panthPlumeGroup);

  // Left Arm & MASSIVE SPIKED BRONZE TARGON HOPLON SHIELD (`leftArm` + `panthShieldGroup`)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.68, 0.96, 0.06);
  torso.add(leftArm);

  const lBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.44, 10), skinMat);
  lBicep.position.set(0.08, -0.2, 0.04);
  lBicep.rotation.z = 0.2;
  lBicep.castShadow = true;
  const lVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.44, 8), bronzeMat);
  lVambrace.position.set(0.14, -0.56, 0.16);
  lVambrace.rotation.x = -0.45;
  lVambrace.castShadow = true;
  leftArm.add(lBicep, lVambrace);

  const panthShieldGroup = new THREE.Group();
  panthShieldGroup.position.set(0.32, -0.58, 0.26);
  panthShieldGroup.rotation.set(0.08, 1.05, 0);

  const shieldDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.74, 0.12, 24), darkIronMat);
  shieldDisc.rotation.x = Math.PI / 2;
  shieldDisc.castShadow = true;
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.095, 10, 28), bronzeMat);
  shieldRim.position.z = 0.02;
  const shieldInnerRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.038, 8, 24), goldMat);
  shieldInnerRim.position.z = 0.06;
  const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), panthShieldCoreMat);
  shieldBoss.scale.set(1, 1, 0.5);
  shieldBoss.position.z = 0.095;
  const bossRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.038, 8, 20), goldMat);
  bossRing.position.z = 0.075;
  panthShieldGroup.add(shieldDisc, shieldRim, shieldInnerRim, shieldBoss, bossRing);

  // Targon Star-Cross Inlays + 6 Forged Bronze Rim Spikes around Shield!
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.34, 0.035), goldMat);
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    ray.position.set(Math.cos(ang) * 0.42, Math.sin(ang) * 0.42, 0.068);
    ray.rotation.z = ang - Math.PI / 2;
    panthShieldGroup.add(ray);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const spk = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 6), bronzeMat);
    spk.position.set(Math.cos(a) * 0.92, Math.sin(a) * 0.92, 0.02);
    spk.rotation.z = a - Math.PI / 2;
    spk.castShadow = true;
    panthShieldGroup.add(spk);
  }
  leftArm.add(panthShieldGroup);

  // Right Arm + Winged Comet Spear (`orb` -> `hand` -> `sg`)
  const orb = new THREE.Group();
  torso.add(orb);

  const rBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.44, 10), skinMat);
  rBicep.position.set(-0.7, 0.72, 0.06);
  rBicep.rotation.z = -0.22;
  rBicep.castShadow = true;
  torso.add(rBicep);

  const hand = new THREE.Group();
  hand.position.set(-0.78, 0.44, 0.3);
  orb.add(hand);

  const rVambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.44, 8), bronzeMat);
  rVambrace.rotation.x = Math.PI * 0.38;
  rVambrace.position.set(0, 0.04, 0.08);
  const rGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.22), bronzeMat);
  rGauntlet.position.set(0, -0.02, 0.22);
  hand.add(rVambrace, rGauntlet);

  const sg = new THREE.Group();
  const spearGrp = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 3.15, 10), goldMat);
  shaft.position.y = 0.65;
  shaft.castShadow = true;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.062, 0.65, 10), scarletGripMat);
  grip.position.y = 0.1;
  const buttSpike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), bronzeMat);
  buttSpike.rotation.x = Math.PI;
  buttSpike.position.y = -1.02;

  // Sculpted ExtrudeGeometry Comet Spearhead
  const headShape = new THREE.Shape();
  headShape.moveTo(0, 0.88);
  headShape.lineTo(0.18, 0.24);
  headShape.lineTo(0.09, 0);
  headShape.lineTo(-0.09, 0);
  headShape.lineTo(-0.18, 0.24);
  headShape.closePath();
  const spearHeadGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  spearHeadGeo.translate(0, 0, -0.03);
  const spearHead = new THREE.Mesh(spearHeadGeo, bladeMat);
  spearHead.position.y = 2.18;
  spearHead.castShadow = true;

  const eyeSocket = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), panthShieldCoreMat);
  eyeSocket.position.y = 2.12;
  const socketCollar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.034, 6, 14), goldMat);
  socketCollar.position.y = 2.12;
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.055), bronzeMat);
    fin.position.set(sx * 0.22, 2.04, 0);
    fin.rotation.z = sx * -0.48;
    spearGrp.add(fin);
  }
  spearGrp.add(shaft, grip, buttSpike, spearHead, eyeSocket, socketCollar);
  spearGrp.rotation.set(Math.PI * 0.44, 0, -0.06);
  sg.add(spearGrp);
  hand.add(sg);

  // E (Aegis Assault) Forward Phalanx Energy Shield Barrier (`panthEShieldWall`)
  const panthEShieldWall = new THREE.Group();
  panthEShieldWall.visible = false;
  panthEShieldWall.position.set(0, 1.25, 1.38);
  const eWallGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.72, 2.0, 20, 1, true, -0.92, 1.84),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  eWallGlass.position.z = -0.7;
  const eWallRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.74, 0.065, 8, 24, 1.84),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  eWallRim.rotation.x = Math.PI / 2;
  eWallRim.rotation.z = Math.PI / 2 - 0.92;
  eWallRim.position.set(0, 0.96, -0.7);
  const eWallRimMid = eWallRim.clone();
  eWallRimMid.position.y = 0;
  const eWallRimBot = eWallRim.clone();
  eWallRimBot.position.y = -0.96;
  panthEShieldWall.add(eWallGlass, eWallRim, eWallRimMid, eWallRimBot);
  root.add(panthEShieldWall);

  // Mortal Will 5-Stack Golden Starlight Aura (`q3Aura`)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const mwRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.055, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mwRing.rotation.x = Math.PI / 2;
  mwRing.position.y = 1.25;
  q3Aura.add(mwRing);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const pip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pip.position.set(Math.cos(ang) * 1.22, 1.38, Math.sin(ang) * 1.22);
    q3Aura.add(pip);
  }
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.56, 1),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.48;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.scale.setScalar(1.04);

  return {
    kind: 'pantheon',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftLeg,
    rightLeg,
    scarfTails,
    bladeMat,
    panthPlumeGroup,
    panthShieldGroup,
    panthShieldCoreMat,
    panthEShieldWall,
    q3Aura,
    shieldMesh,
  };
}

function buildSettModel(root: THREE.Group, team: number): ChampRig {
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x1e2430,
    roughness: 0.72,
    metalness: 0.22,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x2d1c22,
    roughness: 0.68,
    metalness: 0.18,
  });
  const furBaseMat = new THREE.MeshStandardMaterial({
    color: 0x3b151e,
    roughness: 0.9,
    metalness: 0.04,
  });
  const furTipMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.78,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.45,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdfa783,
    roughness: 0.56,
    metalness: 0.06,
  });
  const trouserMat = new THREE.MeshStandardMaterial({
    color: 0x262936,
    roughness: 0.75,
    metalness: 0.14,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xd65a6e,
    emissive: 0x9f1239,
    emissiveIntensity: 0.18,
    roughness: 0.42,
    metalness: 0.12,
  });
  const settHairGlowMat = hairMat;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.8,
    metalness: 0.06,
  });
  const knuckleDarkMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const settRightFistMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.3,
  });
  const settLeftFistMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.65,
  });
  const teamGlowMat = new THREE.MeshStandardMaterial({
    color: TC[team],
    emissive: TC[team],
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  // Ground Shadow Ring & Heavy Brawler Legs (Tailored Slacks + Gold-Trimmed Boots)
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.86, 26),
    new THREE.MeshBasicMaterial({ color: TC[team], transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.025;
  root.add(baseRing);

  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.28, 1.06, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.56, 10), trouserMat);
    thigh.position.y = -0.26;
    thigh.castShadow = true;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.48, 10), darkSlateMat);
    shin.position.y = -0.7;
    shin.castShadow = true;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.032, 6, 14), goldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.5;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.4), darkSlateMat);
    boot.position.set(0, -0.96, 0.08);
    boot.castShadow = true;
    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), goldMat);
    bootToe.position.set(0, -0.98, 0.25);
    leg.add(thigh, shin, cuff, boot, bootToe);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Muscular Pit-Boss Torso, Belt Crest & Giant Spiked Beast-Pelt Fur Mantle
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  root.add(torso);

  // Belt & Golden Boss Crest Buckle
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.39, 0.24, 12), darkSlateMat);
  waist.position.y = 0.04;
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
  beltBuckle.scale.set(1.25, 0.9, 0.5);
  beltBuckle.position.set(0, 0.05, 0.4);
  torso.add(waist, beltBuckle);

  // Bare Broad Muscular Chest & 6-Pack Abs
  const abdomen = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.39, 0.44, 12), skinMat);
  abdomen.position.y = 0.35;
  abdomen.castShadow = true;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.56, 12), skinMat);
  chest.position.y = 0.8;
  chest.scale.set(1.1, 1, 0.82);
  chest.castShadow = true;
  torso.add(abdomen, chest);

  for (const sx of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.14), skinMat);
    pec.position.set(sx * 0.21, 0.88, 0.4);
    pec.rotation.z = sx * 0.12;
    torso.add(pec);
    for (let row = 0; row < 3; row++) {
      const ab = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), skinMat);
      ab.scale.set(1.25, 0.75, 0.55);
      ab.position.set(sx * 0.11, 0.56 - row * 0.15, 0.39);
      torso.add(ab);
    }
  }

  // Golden Boss Collar Necklace
  const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18, Math.PI * 1.15), goldMat);
  necklace.rotation.x = Math.PI / 2 - 0.38;
  necklace.rotation.z = Math.PI * 0.92;
  necklace.position.set(0, 1.07, 0.22);
  torso.add(necklace);

  // Sleeveless Pit-Boss Coat Lapels & Coattails (`scarfTails`)
  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 0.16), coatMat);
    lapel.position.set(sx * 0.44, 0.62, 0.34);
    lapel.rotation.z = sx * 0.1;
    lapel.castShadow = true;
    const lapelTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.88, 0.18), goldMat);
    lapelTrim.position.set(sx * 0.34, 0.62, 0.36);
    lapelTrim.rotation.z = sx * 0.1;
    const backSide = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.92, 0.18), coatMat);
    backSide.position.set(sx * 0.28, 0.62, -0.34);
    torso.add(lapel, lapelTrim, backSide);

    // Sculpted Golden Beast-Head Pauldrons on Shoulders!
    const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.56, 6), goldMat);
    pauldron.position.set(sx * 0.64, 1.14, 0.06);
    pauldron.rotation.z = sx * -0.58;
    pauldron.rotation.x = 0.24;
    pauldron.castShadow = true;
    const pauldronGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), teamGlowMat);
    pauldronGem.position.set(sx * 0.64, 1.14, 0.24);
    torso.add(pauldron, pauldronGem);
  }

  // Towering Beast-Pelt Fur Mantle Collar + Radiant Ember Fur Tips!
  const furMantle = new THREE.Group();
  furMantle.position.set(0, 1.16, -0.14);
  const maneBase = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 10, 20, Math.PI * 1.32), furBaseMat);
  maneBase.rotation.x = Math.PI / 2 - 0.32;
  maneBase.rotation.z = Math.PI * 0.84;
  maneBase.castShadow = true;
  furMantle.add(maneBase);

  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const ang = THREE.MathUtils.lerp(-Math.PI * 0.68, Math.PI * 0.68, t);
    const spikeH = 0.54 + Math.sin(t * Math.PI) * 0.32;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.19, spikeH, 6), i % 2 === 0 ? furBaseMat : furTipMat);
    plume.position.set(Math.sin(ang) * 0.66, 0.22 + Math.sin(t * Math.PI) * 0.16, -Math.cos(ang) * 0.38);
    plume.rotation.z = -Math.sin(ang) * 0.72;
    plume.rotation.x = -0.35 - Math.cos(ang) * 0.25;
    plume.castShadow = true;
    furMantle.add(plume);
  }
  torso.add(furMantle);

  // Flowing Coattail Flap (`scarfTails`)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.18, -0.38);
  const tailPanel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.08), coatMat);
  tailPanel.position.set(0, -0.36, -0.06);
  tailPanel.rotation.x = 0.2;
  const tailTrim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.09), goldMat);
  tailTrim.position.set(0, -0.74, -0.13);
  tailTrim.rotation.x = 0.2;
  scarfTails.add(tailPanel, tailTrim);
  torso.add(scarfTails);

  // Chiseled Head, Vastayan Fox Ears & Swept Crimson-Pink Hair (`headGroup`)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.46, 0.06);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.26, 10), skinMat);
  neck.position.y = -0.16;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 0.04;
  head.castShadow = true;
  headGroup.add(neck, head);

  // Vastayan Pointed Fox/Wolverine Ears + Hair Sweep
  for (const sx of [-1, 1]) {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 5), hairMat);
    earOuter.position.set(sx * 0.25, 0.34, -0.02);
    earOuter.rotation.z = sx * -0.42;
    earOuter.rotation.x = 0.1;
    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 4), knuckleDarkMat);
    earInner.position.set(sx * 0.24, 0.33, 0.04);
    earInner.rotation.z = sx * -0.42;
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.04), eyeMat);
    eye.position.set(sx * 0.1, 0.06, 0.245);
    eye.rotation.z = sx * -0.14;
    headGroup.add(earOuter, earInner, eye);
  }
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.305, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairCap.position.set(0, 0.1, -0.02);
  hairCap.rotation.x = -0.18;
  const fringe = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 5), hairMat);
  fringe.position.set(0.08, 0.09, 0.24);
  fringe.rotation.set(0.85, 0.1, -0.55);
  const backHair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 7), hairMat);
  backHair.position.set(0, 0.02, -0.24);
  backHair.rotation.x = -0.8;
  const noseScar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.03), furBaseMat);
  noseScar.position.set(0, 0.01, 0.265);
  noseScar.rotation.z = -0.35;
  headGroup.add(hairCap, fringe, backHair, noseScar);

  // LEFT ARM (`leftArm` -> `leftHand`): Spiked Leather & Brass Knuckle Gauntlet!
  const leftArm = new THREE.Group();
  leftArm.position.set(0.74, 0.98, 0.04);
  torso.add(leftArm);

  const lShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
  const lBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.175, 0.44, 10), skinMat);
  lBicep.position.set(0.04, -0.24, 0.02);
  lBicep.castShadow = true;
  leftArm.add(lShoulder, lBicep);

  const leftHand = new THREE.Group();
  leftHand.position.set(0.06, -0.46, 0.04);
  leftArm.add(leftHand);

  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.38, 10), knuckleDarkMat);
  lForearm.position.set(0, -0.18, 0.04);
  lForearm.castShadow = true;
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.04, 8, 16), goldMat);
  lCuff.rotation.x = Math.PI / 2;
  lCuff.position.set(0, -0.06, 0.04);
  const lFist = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), knuckleDarkMat);
  lFist.position.set(0, -0.38, 0.06);
  lFist.castShadow = true;
  leftHand.add(lForearm, lCuff, lFist);

  for (let k = -1; k <= 1; k++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.16, 4), goldMat);
    spike.position.set(k * 0.095, -0.42, 0.24);
    spike.rotation.x = Math.PI / 2;
    leftHand.add(spike);
  }
  const settLeftFistGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  settLeftFistGlow.position.set(0, -0.38, 0.08);
  leftHand.add(settLeftFistGlow);

  // RIGHT ARM (`orb` -> `hand` -> `sg`): Bandaged + Molten Golden Haymaker Fist!
  const orb = new THREE.Group();
  orb.position.set(-0.74, 0.98, 0.04);
  torso.add(orb);

  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), skinMat);
  const rBicep = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.44, 10), skinMat);
  rBicep.position.set(-0.04, -0.24, 0.02);
  rBicep.castShadow = true;
  orb.add(rShoulder, rBicep);

  const hand = new THREE.Group();
  hand.position.set(-0.06, -0.46, 0.04);
  orb.add(hand);

  const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.175, 0.38, 10), wrapMat);
  rForearm.position.set(0, -0.18, 0.04);
  rForearm.castShadow = true;
  const rWristGold = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 8, 16), goldMat);
  rWristGold.rotation.x = Math.PI / 2;
  rWristGold.position.set(0, -0.05, 0.04);
  const rFist = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.36), wrapMat);
  rFist.position.set(0, -0.38, 0.06);
  rFist.castShadow = true;
  const rKnuckleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.16), settRightFistMat);
  rKnuckleGlow.position.set(0, -0.42, 0.18);
  hand.add(rForearm, rWristGold, rFist, rKnuckleGlow);

  const settRightFistGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  settRightFistGlow.position.set(0, -0.38, 0.1);
  hand.add(settRightFistGlow);

  const sg = new THREE.Group();
  hand.add(sg);

  // High-Grit Supercharged Arena Aura (`q3Aura`)
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const gritRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.06, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  gritRing.rotation.x = Math.PI / 2;
  gritRing.position.y = 0.22;
  const gritFlames = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.95, 2.2, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  gritFlames.position.y = 1.2;
  q3Aura.add(gritRing, gritFlames);
  root.add(q3Aura);

  // W Shield / Grit Barrier Sphere (`shieldMesh`)
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.62, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.48;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.scale.setScalar(1.08);

  return {
    kind: 'sett',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    scarfTails,
    bladeMat: settRightFistMat,
    leftBladeMat: settLeftFistMat,
    settRightFistGlow,
    settLeftFistGlow,
    settRightFistMat,
    settLeftFistMat,
    settHairGlowMat,
    q3Aura,
    shieldMesh,
  };
}

interface SkinPbrMaps {
  armorMap: THREE.CanvasTexture;
  clothMap: THREE.CanvasTexture;
  bladeMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const skinPbrCache = new Map<string, SkinPbrMaps>();

function hexStr(n: number): string {
  return '#' + n.toString(16).padStart(6, '0');
}

function getSkinPbrMaps(skin: SkinDef): SkinPbrMaps {
  const key = `${skin.id}_${skin.tag}_${skin.primary3d}_${skin.trim3d}_${skin.accent3d}`;
  const cached = skinPbrCache.get(key);
  if (cached) return cached;

  const trimHex = hexStr(skin.trim3d);
  const accentHex = hexStr(skin.accent3d);
  const tag = skin.tag;
  const isTech = tag === 'project' || tag === 'mecha' || tag === 'steel' || tag === 'battle';
  const isDemon = tag === 'bloodmoon' || tag === 'nightbringer' || tag === 'infernal';
  const isOrient = tag === 'spirit' || tag === 'lunar' || tag === 'ink' || tag === 'warring';
  const isDesert = tag === 'highnoon' || tag === 'sand';
  const isNeon = tag === 'empyrean' || tag === 'kda' || tag === 'starguardian' || tag === 'darkstar';
  const isIce = tag === 'winter' || tag === 'freljord';

  // 1. Engraved Armor / Primary Surface Map (256x256, SRGB)
  const armorMap = makeCanvasTex(
    256,
    (ctx, s) => {
      // Bright neutral base so primary3d material tinting retains full dynamic contrast
      ctx.fillStyle = '#edf2f7';
      ctx.fillRect(0, 0, s, s);

      // Subtle brushed metallic micro-grain
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let y = 0; y < s; y += 3) {
        if ((y * 7) % 11 < 4) ctx.fillRect(0, y, s, 1);
      }

      if (skin.id === 'darius_dunkmaster') {
        // Varsity athletic basketball jersey stripes & court trim
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(0, 14, s, 14);
        ctx.fillRect(0, s - 28, s, 14);
        ctx.strokeStyle = trimHex;
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 34, s - 20, s - 68);
        // Subtle jersey mesh dots
        ctx.fillStyle = 'rgba(15,23,42,0.12)';
        for (let y = 44; y < s - 44; y += 12) {
          for (let x = 20; x < s - 20; x += 12) {
            ctx.fillRect(x, y, 3, 3);
          }
        }
      } else if (skin.id === 'hecarim_arcade') {
        // Retro arcade synthwave pixel grid & neon beveled trim
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < s; i += 32) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(s, i);
          ctx.moveTo(i, 0);
          ctx.lineTo(i, s);
          ctx.stroke();
        }
        ctx.fillStyle = accentHex;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(16, 16, 24, 8);
        ctx.fillRect(s - 48, s - 32, 28, 10);
        ctx.strokeStyle = trimHex;
        ctx.lineWidth = 4;
        ctx.strokeRect(8, 8, s - 16, s - 16);
        ctx.globalAlpha = 1;
      } else if (isTech) {
        // Carbon hex cells + chamfered armor panel seams + glowing circuitry
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
        ctx.lineWidth = 2;
        for (let y = 0; y < s; y += 32) {
          for (let x = 0; x < s; x += 32) {
            const ox = (y / 32) % 2 === 0 ? 0 : 16;
            ctx.beginPath();
            ctx.moveTo(x + ox + 8, y);
            ctx.lineTo(x + ox + 24, y);
            ctx.lineTo(x + ox + 32, y + 16);
            ctx.lineTo(x + ox + 24, y + 32);
            ctx.stroke();
          }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(14, 14, s - 28, s - 28);
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, s * 0.5);
        ctx.lineTo(s * 0.34, s * 0.5);
        ctx.lineTo(s * 0.48, s * 0.32);
        ctx.lineTo(s - 14, s * 0.32);
        ctx.stroke();
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(s * 0.34, s * 0.5, 5, 0, Math.PI * 2);
        ctx.arc(s * 0.48, s * 0.32, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (isDemon) {
        // Forged obsidian scale plates + glowing molten magma/crimson runes
        ctx.strokeStyle = 'rgba(8, 5, 10, 0.34)';
        ctx.lineWidth = 4;
        for (let i = -s; i < s * 2; i += 48) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + s * 0.55, s);
          ctx.stroke();
        }
        ctx.strokeStyle = accentHex;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(20, 28);
        ctx.quadraticCurveTo(s * 0.52, s * 0.46, s - 24, s - 32);
        ctx.moveTo(s * 0.68, 22);
        ctx.quadraticCurveTo(s * 0.44, s * 0.62, 32, s - 18);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (isOrient) {
        // Imperial silk/lacquer armor filigree + blossom crest medallions
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 3;
        ctx.strokeRect(10, 10, s - 20, s - 20);
        ctx.strokeStyle = trimHex;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2.5;
        for (let r = 26; r <= 78; r += 26) {
          ctx.beginPath();
          ctx.arc(s * 0.5, s * 0.5, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = accentHex;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(
            s * 0.5 + Math.cos(a) * 52,
            s * 0.5 + Math.sin(a) * 52,
            8,
            4,
            a,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (isDesert) {
        // Riveted leather straps + burning brass filigree studs
        ctx.strokeStyle = 'rgba(38, 18, 8, 0.3)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 3;
        ctx.strokeRect(12, 12, s - 24, s - 24);
        ctx.setLineDash([]);
        ctx.strokeStyle = trimHex;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.5);
        ctx.lineTo(s, s * 0.5);
        ctx.stroke();
        ctx.fillStyle = accentHex;
        for (let x = 24; x < s; x += 48) {
          ctx.beginPath();
          ctx.arc(x, 22, 4, 0, Math.PI * 2);
          ctx.arc(x, s - 22, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (isNeon) {
        // Faceted prismatic starlight / constellation lines & crystal geometry
        ctx.strokeStyle = trimHex;
        ctx.globalAlpha = 0.44;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 10);
        ctx.lineTo(s - 10, s * 0.5);
        ctx.lineTo(s * 0.5, s - 10);
        ctx.lineTo(10, s * 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = accentHex;
        ctx.beginPath();
        ctx.moveTo(16, 16);
        ctx.lineTo(s * 0.5, s * 0.36);
        ctx.lineTo(s - 16, 16);
        ctx.moveTo(16, s - 16);
        ctx.lineTo(s * 0.5, s * 0.64);
        ctx.lineTo(s - 16, s - 16);
        ctx.stroke();
        // Constellation star dots
        ctx.fillStyle = '#ffffff';
        for (const [sx, sy] of [
          [s * 0.5, s * 0.5],
          [s * 0.25, s * 0.28],
          [s * 0.76, s * 0.3],
          [s * 0.72, s * 0.76],
        ]) {
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (isIce) {
        // Jagged Freljord frost-forged facets & glacial runes
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 8);
        ctx.lineTo(s * 0.85, s * 0.5);
        ctx.lineTo(s * 0.5, s - 8);
        ctx.lineTo(s * 0.15, s * 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 16);
        ctx.lineTo(s * 0.5, s - 16);
        ctx.moveTo(16, s * 0.5);
        ctx.lineTo(s - 16, s * 0.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else {
        // Royal Sovereign / Dawnbringer / God-King / Ashen embossed gold trim filigree
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.lineWidth = 3;
        ctx.strokeRect(12, 12, s - 24, s - 24);
        ctx.strokeStyle = trimHex;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 14);
        ctx.lineTo(s - 14, s * 0.5);
        ctx.lineTo(s * 0.5, s - 14);
        ctx.lineTo(14, s * 0.5);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(s * 0.5, s * 0.5, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    },
    2,
    2,
  );

  // 2. Cloth / Cloak / Tunic Weave Map (256x256, SRGB)
  const clothMap = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#eceff4';
      ctx.fillRect(0, 0, s, s);
      // Crosshatch fine textile weave
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < s; i += 8) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(s, i);
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();
      }
      // Hemline trim stripe & motif
      ctx.fillStyle = trimHex;
      ctx.globalAlpha = 0.36;
      ctx.fillRect(0, s - 26, s, 12);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, s - 34);
      ctx.lineTo(s, s - 34);
      ctx.stroke();
      if (isOrient || isNeon) {
        ctx.beginPath();
        for (let x = 24; x < s; x += 48) {
          ctx.moveTo(x, 24);
          ctx.arc(x, s * 0.45, 14, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    2,
    2,
  );

  // 3. Forged Weapon / Blade Map with Wavy Hamon / Energy Vein Edge (256x256, SRGB)
  const bladeMap = makeCanvasTex(256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, '#9aa6b8');
    g.addColorStop(0.55, '#e2ebf5');
    g.addColorStop(0.84, '#ffffff');
    g.addColorStop(1, accentHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    // Glowing Damascus / energetic rune spine along edge
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let y = 0; y <= s; y += 8) {
      const wave = isTech ? ((Math.floor(y / 24) % 2) * 14 - 7) : Math.sin(y * 0.14) * 12;
      const x = s * 0.72 + wave;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let y = 0; y <= s; y += 8) {
      const wave = isTech ? ((Math.floor(y / 24) % 2) * 10 - 5) : Math.sin(y * 0.14 + 0.5) * 9;
      const x = s * 0.8 + wave;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  });

  // 4. Micro-Relief Bump Map (256x256, NoColorSpace)
  const bumpMap = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);

      if (tag === 'pool' || skin.id.startsWith('zac')) {
        // Liquid caustic ripple bumps for gelatinous/watery sheen
        for (let i = 0; i < 18; i++) {
          const cx = ((i * 67) % (s - 40)) + 20;
          const cy = ((i * 97) % (s - 40)) + 20;
          const r = 18 + (i % 4) * 8;
          const rg = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
          rg.addColorStop(0, '#c8c8c8');
          rg.addColorStop(0.65, '#808080');
          rg.addColorStop(1, '#606060');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isTech) {
        ctx.strokeStyle = '#383838';
        ctx.lineWidth = 4;
        for (let y = 0; y < s; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(s, y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#d4d4d4';
        ctx.lineWidth = 3;
        ctx.strokeRect(14, 14, s - 28, s - 28);
      } else if (isDemon) {
        ctx.strokeStyle = '#303030';
        ctx.lineWidth = 5;
        for (let i = -s; i < s * 2; i += 48) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + s * 0.55, s);
          ctx.stroke();
        }
        ctx.strokeStyle = '#d8d8d8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 28);
        ctx.quadraticCurveTo(s * 0.52, s * 0.46, s - 24, s - 32);
        ctx.stroke();
      } else {
        // Raised embossed bevel frame & central medallion
        ctx.strokeStyle = '#363636';
        ctx.lineWidth = 5;
        ctx.strokeRect(8, 8, s - 16, s - 16);
        ctx.strokeStyle = '#d6d6d6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s * 0.5, 16);
        ctx.lineTo(s - 16, s * 0.5);
        ctx.lineTo(s * 0.5, s - 16);
        ctx.lineTo(16, s * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
    },
    2,
    2,
    true,
  );

  // 5. Specular / Roughness Map (256x256, NoColorSpace — dark = shiny ridges, light = matte crevices)
  const roughnessMap = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#b8b8b8';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.strokeStyle = '#242424';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(s * 0.5, 14);
      ctx.lineTo(s - 14, s * 0.5);
      ctx.lineTo(s * 0.5, s - 14);
      ctx.lineTo(14, s * 0.5);
      ctx.closePath();
      ctx.stroke();
    },
    2,
    2,
    true,
  );

  const maps = { armorMap, clothMap, bladeMap, bumpMap, roughnessMap };
  skinPbrCache.set(key, maps);
  return maps;
}

function makeTaperedHorn(
  length: number,
  radius: number,
  curveX: number,
  curveZ: number,
  mat: THREE.Material,
): THREE.Mesh {
  const pts = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(curveX * 0.45, length * 0.48, curveZ * 0.25),
    new THREE.Vector3(curveX, length, curveZ),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const geom = new THREE.TubeGeometry(curve, 12, radius, 8, false);
  // Taper radius smoothly toward tip
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  const cPt = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = Math.min(1, Math.max(0, v.y / Math.max(0.01, length)));
    curve.getPoint(t, cPt);
    v.sub(cPt).multiplyScalar(1 - t * 0.86).add(cPt);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geom.computeVertexNormals();
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = true;
  return m;
}

function makeWingPinionGeo(len: number, width: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width * 0.65, len * 0.35, width * 0.48, len * 0.84);
  s.lineTo(0, len);
  s.quadraticCurveTo(-width * 0.28, len * 0.55, -width * 0.16, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

function attachSkinAccessories(root: THREE.Group, rig: ChampRig, skin: SkinDef) {
  const head = rig.headGroup;
  const torso = rig.torso;
  const tag: SkinThemeTag = skin.tag;
  const maps = getSkinPbrMaps(skin);
  const isIridescent =
    tag === 'empyrean' || tag === 'kda' || tag === 'starguardian' || tag === 'darkstar' || tag === 'spirit' || tag === 'lunar' || tag === 'winter';

  const metalTrimMat = new THREE.MeshPhysicalMaterial({
    color: skin.trim3d,
    map: maps.armorMap,
    bumpMap: maps.bumpMap,
    bumpScale: 0.025,
    metalness: 0.88,
    roughness: 0.2,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    iridescence: isIridescent ? 0.65 : 0,
    emissive: skin.trim3d,
    emissiveIntensity: 0.16,
  });
  const darkTrimMat = new THREE.MeshPhysicalMaterial({
    color: skin.secondary3d,
    map: maps.armorMap,
    bumpMap: maps.bumpMap,
    bumpScale: 0.02,
    metalness: 0.48,
    roughness: 0.42,
    clearcoat: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: skin.accent3d,
    emissive: skin.accent3d,
    emissiveIntensity: 1.95,
    roughness: 0.15,
  });
  const wingCrystalMat = new THREE.MeshPhysicalMaterial({
    color: skin.accent3d,
    emissive: skin.accent3d,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.78,
    roughness: 0.12,
    metalness: 0.22,
    clearcoat: 0.9,
    iridescence: isIridescent ? 0.95 : 0.25,
    side: THREE.DoubleSide,
  });
  rig.skinEmissiveMats = [...(rig.skinEmissiveMats ?? []), glowMat];

  // 1. Bespoke Sculpted Headpieces (attached to headGroup)
  if (head) {
    const hg = new THREE.Group();
    const isTall = rig.kind === 'mordekaiser' || rig.kind === 'garen' || rig.kind === 'darius' || rig.kind === 'hecarim';
    const isVoli = rig.kind === 'volibear';
    const hy = isVoli ? 0.36 : rig.kind === 'zac' ? 0.32 : isTall ? 0.24 : 0.17;
    if (isVoli) hg.scale.setScalar(1.24);
    else if (rig.kind === 'darius') hg.scale.setScalar(1.1);

    if (skin.id === 'darius_dunkmaster') {
      // Varsity Crimson & Gold Sweatband + MVP Championship Star Crest
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.34, 0.085, 18),
        new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.72, sheen: 0.6 }),
      );
      band.position.set(0, 0.14, 0.01);
      band.rotation.x = -0.12;
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.352, 0.016, 6, 20), metalTrimMat);
      stripe.position.set(0, 0.14, 0.01);
      stripe.rotation.x = Math.PI / 2 - 0.12;
      const mvpGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
      mvpGem.position.set(0, 0.16, 0.35);
      hg.add(band, stripe, mvpGem);
    } else if (skin.id === 'hecarim_headless') {
      // Flaming Jack-o'-Lantern Pumpkin Spectral Crown & Twisted Vine Horns
      const pumpkinGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 10),
        new THREE.MeshPhysicalMaterial({
          color: 0xea580c,
          emissive: 0xf97316,
          emissiveIntensity: 1.15,
          roughness: 0.35,
          clearcoat: 0.5,
        }),
      );
      pumpkinGlow.scale.set(1.08, 0.92, 1.08);
      pumpkinGlow.position.set(0, 0.02, 0.04);
      const flameCrown = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), glowMat);
      flameCrown.position.set(0, hy + 0.12, 0.02);
      for (const sx of [-1, 1]) {
        const vineHorn = makeTaperedHorn(0.45, 0.045, sx * 0.22, -0.14, darkTrimMat);
        vineHorn.position.set(sx * 0.14, hy + 0.06, 0.02);
        hg.add(vineHorn);
      }
      hg.add(pumpkinGlow, flameCrown);
    } else if (skin.id === 'hecarim_arcade') {
      // Neon Retro Arcade V-Visor & Pixel Ear Fins
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.11, 16, 1, true, -Math.PI * 0.44, Math.PI * 0.88),
        glowMat,
      );
      visor.position.set(0, 0.04, 0.06);
      const vCrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.06), metalTrimMat);
      vCrest.position.set(0, hy + 0.1, 0.24);
      for (const sx of [-1, 1]) {
        const earBit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.22), wingCrystalMat);
        earBit.position.set(sx * 0.28, 0.12, 0);
        earBit.rotation.z = sx * -0.22;
        hg.add(earBit);
      }
      hg.add(visor, vCrest);
    } else if (tag === 'highnoon') {
      // Sculpted LatheGeometry Outlaw Stetson Hat + Glowing Ember Band & Brim
      const hatProfile = [
        new THREE.Vector2(0.0, 0.31),
        new THREE.Vector2(0.18, 0.30),
        new THREE.Vector2(0.27, 0.10),
        new THREE.Vector2(0.32, 0.06),
        new THREE.Vector2(0.60, 0.10),
        new THREE.Vector2(0.62, 0.07),
        new THREE.Vector2(0.28, 0.04),
      ];
      const hatGeo = new THREE.LatheGeometry(hatProfile, 22);
      const hatMesh = new THREE.Mesh(hatGeo, darkTrimMat);
      hatMesh.position.set(0, hy - 0.02, -0.02);
      hatMesh.rotation.x = -0.12;
      hatMesh.castShadow = true;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.028, 8, 20), glowMat);
      band.position.set(0, hy + 0.06, -0.01);
      band.rotation.x = Math.PI / 2 - 0.12;
      const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), metalTrimMat);
      buckle.position.set(0, hy + 0.09, 0.27);
      hg.add(hatMesh, band, buckle);
    } else if (tag === 'ink') {
      // Conical Sculpted Ronin Kasa Hat (Lathe) + Gold Calligraphic Rim
      const kasaProfile = [
        new THREE.Vector2(0.0, 0.28),
        new THREE.Vector2(0.24, 0.18),
        new THREE.Vector2(0.54, 0.06),
        new THREE.Vector2(0.66, 0.0),
        new THREE.Vector2(0.63, -0.02),
        new THREE.Vector2(0.2, 0.13),
      ];
      const kasa = new THREE.Mesh(new THREE.LatheGeometry(kasaProfile, 24), darkTrimMat);
      kasa.position.set(0, hy + 0.03, -0.03);
      kasa.rotation.x = -0.12;
      kasa.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.022, 8, 24), metalTrimMat);
      rim.position.set(0, hy + 0.02, -0.03);
      rim.rotation.x = Math.PI / 2 - 0.12;
      hg.add(kasa, rim);
    } else if (tag === 'project' || tag === 'mecha' || tag === 'kda' || tag === 'empyrean') {
      // Cybernetic Holographic Visor + Sculpted Comms/Prism Head Fins
      const visor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.308, 0.308, 0.115, 18, 1, true, -Math.PI * 0.44, Math.PI * 0.88),
        glowMat,
      );
      visor.position.set(0, 0.04, 0.03);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), metalTrimMat);
      bridge.position.set(0, 0.11, 0.24);
      hg.add(visor, bridge);
      for (const sx of [-1, 1]) {
        const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 8), metalTrimMat);
        earPod.rotation.z = Math.PI / 2;
        earPod.position.set(sx * 0.29, 0.06, 0);
        const fin = new THREE.Mesh(makeWingPinionGeo(0.28, 0.12), tag === 'kda' ? wingCrystalMat : metalTrimMat);
        fin.position.set(sx * 0.29, 0.08, -0.04);
        fin.rotation.set(-0.32, sx * 0.2, sx * -0.25);
        hg.add(earPod, fin);
      }
      if (tag === 'empyrean') {
        const splitRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 8, 24), glowMat);
        splitRing.position.set(0, hy + 0.14, -0.05);
        splitRing.rotation.set(Math.PI * 0.4, 0.22, 0);
        hg.add(splitRing);
      }
    } else if (tag === 'bloodmoon' || tag === 'nightbringer' || tag === 'infernal' || tag === 'dragon') {
      // Swept Curved Oni / Demon / Dragon Horns via CatmullRomCurve3 TubeGeometry
      for (const sx of [-1, 1]) {
        const horn = makeTaperedHorn(0.46, 0.065, sx * 0.2, 0.16, metalTrimMat);
        horn.position.set(sx * 0.15, hy + 0.02, 0.04);
        const emberTip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 6), glowMat);
        emberTip.position.set(sx * 0.34, hy + 0.46, 0.2);
        emberTip.rotation.set(0.38, 0, sx * -0.4);
        hg.add(horn, emberTip);
      }
      if (tag === 'bloodmoon') {
        const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 8, 16, Math.PI * 1.3), glowMat);
        crescent.position.set(0, hy + 0.07, 0.27);
        crescent.rotation.z = Math.PI * 0.85;
        hg.add(crescent);
      }
    } else if (tag === 'spirit') {
      // Spirit Blossom Luminous Fox Ears + Blossom Hairpin Crown
      for (const sx of [-1, 1]) {
        const outerEar = new THREE.Mesh(makeWingPinionGeo(0.36, 0.14), wingCrystalMat);
        outerEar.position.set(sx * 0.18, hy + 0.04, -0.02);
        outerEar.rotation.set(-0.15, sx * 0.2, sx * -0.4);
        const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 5), glowMat);
        innerEar.position.set(sx * 0.22, hy + 0.14, 0.02);
        innerEar.rotation.set(-0.15, 0, sx * -0.42);
        hg.add(outerEar, innerEar);
      }
      const blossom = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
      blossom.position.set(0.24, hy + 0.04, 0.14);
      hg.add(blossom);
    } else if (
      tag === 'dawnbringer' ||
      tag === 'valkyrie' ||
      tag === 'godking' ||
      tag === 'sentinel' ||
      tag === 'starguardian' ||
      tag === 'lunar' ||
      tag === 'warring'
    ) {
      // Multi-Spire Royal Crown / Tiara + Floating Halo Ring
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.028, 8, 22), metalTrimMat);
      tiara.position.set(0, hy + 0.04, 0.02);
      tiara.rotation.x = Math.PI * 0.42;
      hg.add(tiara);
      for (let i = -2; i <= 2; i++) {
        const spireH = 0.24 - Math.abs(i) * 0.045;
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.04, spireH, 4),
          i === 0 ? glowMat : metalTrimMat,
        );
        const ang = i * 0.35;
        spire.position.set(Math.sin(ang) * 0.26, hy + 0.1 + spireH * 0.35, Math.cos(ang) * 0.26);
        spire.rotation.z = -ang * 0.45;
        hg.add(spire);
      }
      if (tag === 'dawnbringer' || tag === 'valkyrie' || tag === 'godking') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.024, 8, 28), glowMat);
        halo.position.set(0, hy + 0.18, -0.18);
        halo.rotation.x = -0.25;
        hg.add(halo);
      }
    } else if (tag === 'darkstar' || tag === 'ashen') {
      // Tilted Cosmic/Ashen Singularity Halo + Orbiting Crown Shards
      const dsRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.026, 8, 24), glowMat);
      dsRing.position.set(0, hy + 0.14, -0.04);
      dsRing.rotation.set(Math.PI * 0.38, 0.28, 0);
      hg.add(dsRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), metalTrimMat);
        shard.position.set(Math.cos(a) * 0.38, hy + 0.14 + Math.sin(a) * 0.12, Math.sin(a) * 0.32);
        hg.add(shard);
      }
    } else if (tag === 'winter' || tag === 'freljord') {
      // Crystalline True-Ice Crown Spires
      for (let i = -2; i <= 2; i++) {
        const h = 0.32 - Math.abs(i) * 0.05;
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.05, h, 4), i === 0 ? glowMat : wingCrystalMat);
        shard.position.set(i * 0.11, hy + 0.12, 0.12 - Math.abs(i) * 0.04);
        shard.rotation.z = i * -0.26;
        hg.add(shard);
      }
    } else if (tag === 'pool') {
      // Pool Party Reflective Cyan Swim Goggles + Curved Breathing Snorkel
      const goggleMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.06,
        metalness: 0.2,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.85,
      });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 6, 18), metalTrimMat);
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.09, 0.02);
      for (const sx of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), goggleMat);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(sx * 0.14, 0.09, 0.34);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.018, 6, 14), metalTrimMat);
        rim.position.set(sx * 0.14, 0.09, 0.38);
        hg.add(lens, rim);
      }
      const snorkelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, -0.08, 0.32),
        new THREE.Vector3(0.38, -0.02, 0.2),
        new THREE.Vector3(0.4, 0.32, 0.12),
        new THREE.Vector3(0.36, 0.5, 0.04),
      ]);
      const snorkel = new THREE.Mesh(new THREE.TubeGeometry(snorkelCurve, 12, 0.038, 8, false), glowMat);
      hg.add(strap, snorkel);
    } else if (tag === 'special' || tag === 'skt') {
      // T1 / Bio-Weapon Crest Crown + Energy Halo
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.18), metalTrimMat);
      crown.position.set(0, hy + 0.07, 0.1);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.024, 8, 22), glowMat);
      halo.position.set(0, hy + 0.15, -0.04);
      halo.rotation.x = Math.PI * 0.42;
      hg.add(crown, halo);
    }

    head.add(hg);
  }

  // 2. Sculpted Animated Back Wings, Thrusters, Basketball Hoop, Surfboard & Rotating Halos
  let backY = 1.02;
  let backZ = -0.26;
  let backScale = 1.0;
  if (rig.kind === 'sylas') {
    backY = 0.65;
    backZ = -0.28;
  } else if (rig.kind === 'volibear') {
    backY = 1.18;
    backZ = -0.52;
    backScale = 1.28;
  } else if (rig.kind === 'mordekaiser') {
    backY = 1.88;
    backZ = -0.38;
    backScale = 1.16;
  } else if (rig.kind === 'akali') {
    backY = 1.72;
    backZ = -0.26;
  } else if (rig.kind === 'hecarim') {
    // Attach behind Hecarim's upper centaur warrior chest (chestGroup sits at y=0.16, z=0.34 in torso)
    backY = 0.72;
    backZ = 0.02;
    backScale = 1.12;
  } else if (rig.kind === 'zac') {
    backY = 1.08;
    backZ = -0.58;
    backScale = 1.18;
  } else if (rig.kind === 'darius') {
    backY = 1.1;
    backZ = -0.34;
    backScale = 1.1;
  } else if (rig.kind === 'pantheon') {
    backY = 1.06;
    backZ = -0.34;
    backScale = 1.06;
  } else if (rig.kind === 'garen') {
    backY = 1.04;
    backZ = -0.3;
    backScale = 1.06;
  }

  const backGrp = new THREE.Group();
  backGrp.position.set(0, backY, backZ);
  backGrp.scale.setScalar(backScale);

  const wings: THREE.Group[] = [];

  if (skin.id === 'darius_dunkmaster') {
    // Championship Basketball Backboard + Glowing Rim Hoop mounted behind shoulders!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), darkTrimMat);
    pole.position.set(0, 0.28, -0.04);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.58, 0.05),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.45,
        roughness: 0.08,
        clearcoat: 1.0,
      }),
    );
    board.position.set(0, 0.64, -0.06);
    const boardBorder = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.62, 0.03), glowMat);
    boardBorder.position.set(0, 0.64, -0.075);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.032, 8, 20), glowMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0, 0.5, -0.32);
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.12, 0.28, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, wireframe: true, transparent: true, opacity: 0.8 }),
    );
    net.position.set(0, 0.36, -0.32);
    backGrp.add(pole, boardBorder, board, hoop, net);
  } else if (tag === 'pool') {
    // Striped Surfboard strapped diagonally on back!
    const boardGeo = new THREE.CapsuleGeometry(0.28, 1.32, 6, 12);
    const board = new THREE.Mesh(
      boardGeo,
      new THREE.MeshPhysicalMaterial({
        color: skin.trim3d,
        map: maps.clothMap,
        roughness: 0.18,
        clearcoat: 1.0,
      }),
    );
    board.scale.set(1.0, 1.0, 0.16);
    board.rotation.z = 0.46;
    board.position.set(0.05, 0.22, -0.06);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), glowMat);
    fin.position.set(0.32, -0.34, -0.14);
    fin.rotation.x = -Math.PI / 2;
    backGrp.add(board, fin);
  } else if (
    tag === 'dawnbringer' ||
    tag === 'valkyrie' ||
    tag === 'starguardian' ||
    tag === 'kda' ||
    tag === 'sentinel' ||
    tag === 'dragon' ||
    tag === 'godking' ||
    tag === 'skt' ||
    tag === 'empyrean'
  ) {
    // Sculpted Multi-Pinion ExtrudeGeometry Wings (stored in rig.skinWings for dynamic animation!)
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.16, 0.12, 0);
      wing.rotation.y = sx * -0.36;
      wing.userData.baseRotY = wing.rotation.y;
      wing.userData.side = sx;

      const rootCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
      rootCrystal.position.set(sx * 0.14, 0.14, -0.02);
      wing.add(rootCrystal);

      const pinionCount = tag === 'empyrean' || tag === 'kda' ? 4 : 5;
      for (let f = 0; f < pinionCount; f++) {
        const len = 0.88 - f * 0.13;
        const w = 0.19 - f * 0.02;
        const pinion = new THREE.Mesh(
          makeWingPinionGeo(len, w),
          f === 0 ? metalTrimMat : f % 2 === 1 ? wingCrystalMat : glowMat,
        );
        pinion.position.set(sx * (0.2 + f * 0.13), 0.16 - f * 0.11, -0.04 * f);
        pinion.rotation.z = sx * -(0.46 + f * 0.22);
        pinion.castShadow = true;
        wing.add(pinion);
      }
      wings.push(wing);
      backGrp.add(wing);
    }
  } else if (tag === 'project' || tag === 'mecha' || tag === 'battle' || tag === 'steel') {
    // Articulated Angular Mecha Booster Pods + Swept Stabilizer Wings + Plasma Thruster Plumes
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.22, 0.12, -0.04);
      wing.rotation.y = sx * -0.25;
      wing.userData.baseRotY = wing.rotation.y;
      wing.userData.side = sx;

      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.24), darkTrimMat);
      pod.position.set(sx * 0.08, 0.05, 0);
      pod.rotation.z = sx * -0.28;
      const fin = new THREE.Mesh(makeWingPinionGeo(0.76, 0.2), metalTrimMat);
      fin.position.set(sx * 0.18, 0.18, 0);
      fin.rotation.z = sx * -0.68;
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), glowMat);
      jet.position.set(sx * 0.14, -0.24, -0.08);
      jet.rotation.x = Math.PI * 0.88;
      wing.add(pod, fin, jet);
      wings.push(wing);
      backGrp.add(wing);
    }
  } else if (tag === 'nightbringer' || tag === 'infernal' || tag === 'ashen') {
    // Jagged Swept Demon/Ashen Wing Blades + Spinal Embers
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.16, 0.1, 0);
      wing.rotation.y = sx * -0.32;
      wing.userData.baseRotY = wing.rotation.y;
      wing.userData.side = sx;

      for (let f = 0; f < 3; f++) {
        const blade = new THREE.Mesh(
          makeWingPinionGeo(0.84 - f * 0.15, 0.2),
          f === 0 ? metalTrimMat : wingCrystalMat,
        );
        blade.position.set(sx * (0.18 + f * 0.15), 0.14 - f * 0.12, -0.05 * f);
        blade.rotation.z = sx * -(0.42 + f * 0.28);
        wing.add(blade);
      }
      wings.push(wing);
      backGrp.add(wing);
    }
  } else if (tag === 'highnoon' || tag === 'winter' || tag === 'freljord' || tag === 'sand' || tag === 'warring') {
    // Sculpted Shoulder-Mantle Wing Spurs / Frost Shards / Desert Banners
    for (const sx of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(sx * 0.22, 0.16, 0.04);
      wing.rotation.y = sx * -0.2;
      wing.userData.baseRotY = wing.rotation.y;
      wing.userData.side = sx;

      const mainBlade = new THREE.Mesh(makeWingPinionGeo(0.68, 0.18), metalTrimMat);
      mainBlade.position.set(sx * 0.22, 0.08, 0);
      mainBlade.rotation.z = sx * -0.64;
      const subCrystal = new THREE.Mesh(makeWingPinionGeo(0.46, 0.14), wingCrystalMat);
      subCrystal.position.set(sx * 0.28, -0.05, -0.05);
      subCrystal.rotation.z = sx * -0.92;
      wing.add(mainBlade, subCrystal);
      wings.push(wing);
      backGrp.add(wing);
    }
  }

  if (wings.length) rig.skinWings = wings;

  // 3. Rotating Back Sigil / Dharma Halo / Dark Star Black-Hole Singularity (`rig.skinSpinGroup`)
  if (
    tag === 'spirit' ||
    tag === 'ink' ||
    tag === 'lunar' ||
    tag === 'darkstar' ||
    tag === 'bloodmoon' ||
    tag === 'dawnbringer' ||
    tag === 'godking' ||
    tag === 'empyrean' ||
    tag === 'warring'
  ) {
    const spinGrp = new THREE.Group();
    spinGrp.position.set(0, 0.26, -0.18);

    if (tag === 'darkstar') {
      // Tilted Event Horizon Singularity Core + Accretion Disk + Star Shards
      const singularity = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0x05020a }),
      );
      const disk = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.036, 8, 32), glowMat);
      disk.rotation.x = Math.PI * 0.34;
      const outerArc = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.02, 8, 32), metalTrimMat);
      outerArc.rotation.y = 0.45;
      spinGrp.add(singularity, disk, outerArc);
    } else {
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.028, 8, 32), glowMat);
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.016, 6, 24), metalTrimMat);
      spinGrp.add(outerRing, innerRing);
    }

    const gemCount = 6;
    for (let i = 0; i < gemCount; i++) {
      const a = (i / gemCount) * Math.PI * 2;
      const gem = new THREE.Mesh(
        i % 2 === 0 ? new THREE.OctahedronGeometry(0.072, 0) : new THREE.ConeGeometry(0.05, 0.16, 4),
        i % 2 === 0 ? metalTrimMat : glowMat,
      );
      gem.position.set(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0);
      gem.rotation.z = a - Math.PI / 2;
      spinGrp.add(gem);
    }

    rig.skinSpinGroup = spinGrp;
    backGrp.add(spinGrp);
  }

  torso.add(backGrp);

  // 4. Orbiting Themed Satellites (`rig.skinOrbital` attached to torso)
  const orbY =
    rig.kind === 'mordekaiser'
      ? 1.65
      : rig.kind === 'akali'
        ? 1.5
        : rig.kind === 'hecarim'
          ? 0.55
          : rig.kind === 'zac'
            ? 0.95
            : 0.9;
  const orbitalGrp = new THREE.Group();
  orbitalGrp.position.set(0, orbY, 0);

  if (skin.id === 'darius_dunkmaster') {
    // Orbiting Flaming Basketball!
    const ballGrp = new THREE.Group();
    ballGrp.position.set(0.95, 0.15, 0);
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshPhysicalMaterial({
        color: 0xea580c,
        emissive: 0xf97316,
        emissiveIntensity: 0.75,
        roughness: 0.42,
        clearcoat: 0.4,
      }),
    );
    const seam1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.162, 0.012, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0x18181b }),
    );
    const seam2 = seam1.clone();
    seam2.rotation.y = Math.PI / 2;
    ballGrp.add(ball, seam1, seam2);
    orbitalGrp.add(ballGrp);
  } else {
    const moteCount = tag === 'darkstar' || tag === 'kda' || tag === 'starguardian' || tag === 'empyrean' ? 3 : 2;
    const orbitRadius = rig.kind === 'volibear' || rig.kind === 'zac' || rig.kind === 'hecarim' ? 1.15 : 0.92;
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const mote = new THREE.Mesh(
        tag === 'pool'
          ? new THREE.SphereGeometry(0.1, 10, 8)
          : tag === 'darkstar'
            ? new THREE.SphereGeometry(0.095, 10, 8)
            : new THREE.OctahedronGeometry(0.085, 0),
        i === 0 ? glowMat : wingCrystalMat,
      );
      mote.position.set(Math.cos(a) * orbitRadius, (i - 0.5) * 0.14, Math.sin(a) * orbitRadius);
      orbitalGrp.add(mote);
    }
  }
  rig.skinOrbital = orbitalGrp;
  torso.add(orbitalGrp);

  // 5. Crisp Translucent Ground Skin Emblem Sigil (just outside the solid team ring!)
  const auraR = rig.kind === 'hecarim' || rig.kind === 'volibear' || rig.kind === 'zac' ? 1.36 : 1.12;
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(auraR, auraR + 0.075, 24),
    new THREE.MeshBasicMaterial({
      color: skin.accent3d,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.055;
  rig.skinAuraRing = auraRing;
  root.add(auraRing);
}

export function buildMissFortuneModel(root: THREE.Group, team: number): ChampRig {
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xeec5b4,
    roughness: 0.46,
    metalness: 0.04,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: 0xd67e72,
    roughness: 0.24,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xc81e36,
    roughness: 0.42,
    metalness: 0.12,
  });
  const hairHighlightMat = new THREE.MeshStandardMaterial({
    color: 0xe1394e,
    roughness: 0.38,
    metalness: 0.14,
  });
  const corsetMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    roughness: 0.48,
    metalness: 0.12,
  });
  const blouseMat = new THREE.MeshStandardMaterial({
    color: 0xfaf5ee,
    roughness: 0.56,
    metalness: 0.05,
  });
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x9f1239,
    roughness: 0.46,
    metalness: 0.14,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x2a141c,
    roughness: 0.38,
    metalness: 0.18,
  });
  const hatVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x261224,
    roughness: 0.52,
    metalness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
  });
  const teamTrim = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xf43f5e : 0x38bdf8,
    roughness: 0.36,
    metalness: 0.3,
    emissive: team === 1 ? 0x9f1239 : 0x0369a1,
    emissiveIntensity: 0.28,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.18,
    emissive: 0x059669,
    emissiveIntensity: 0.7,
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x290c14, roughness: 0.5, metalness: 0.26 });
  const barrelMat = new THREE.MeshPhysicalMaterial({
    color: 0x475569,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.6,
    emissive: 0xbe123c,
    emissiveIntensity: 0.14,
  });
  const leftBarrelMat = barrelMat.clone();
  const muzzleGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf97316,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const torso = new THREE.Group();
  root.add(torso);

  // 1. Slim Legs & Thigh-High Heeled Pirate Boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.185, 1.0, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.185, 1.0, 0);

  for (let li = 0; li < 2; li++) {
    const leg = li === 0 ? leftLeg : rightLeg;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.1, 0.42, 12), skinMat);
    thigh.position.y = -0.19;
    const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.102, 0.12, 12), coatMat);
    bootCuff.position.y = -0.37;
    const bootGoldRing = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.018, 6, 14), goldMat);
    bootGoldRing.rotation.x = Math.PI / 2;
    bootGoldRing.position.y = -0.34;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.078, 0.46, 12), leatherMat);
    bootShaft.position.y = -0.64;
    const ankleBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.014, 6, 12), goldMat);
    ankleBuckle.rotation.x = Math.PI / 2;
    ankleBuckle.position.y = -0.82;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.28), leatherMat);
    foot.position.set(0, -0.92, 0.06);
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.12, 8), leatherMat);
    heel.position.set(0, -0.93, -0.06);
    leg.add(thigh, bootCuff, bootGoldRing, bootShaft, ankleBuckle, foot, heel);
    if (li === 1) {
      const garter = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.016, 6, 14), goldMat);
      garter.rotation.x = Math.PI / 2;
      garter.position.y = -0.15;
      leg.add(garter);
    }
    leg.traverse(o => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
  }
  torso.add(leftLeg, rightLeg);

  // 2. Sculpted Hips, Pirate Sash Belt & Flowing Velvet Coat-Tails
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.28, 14), leatherMat);
  hips.scale.set(1.06, 1, 0.9);
  hips.position.y = 1.08;

  const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.13, 14), leatherMat);
  waistBelt.scale.set(1.04, 1, 0.88);
  waistBelt.position.y = 1.2;

  const sashWrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 16), teamTrim);
  sashWrap.rotation.x = Math.PI / 2;
  sashWrap.rotation.y = 0.16;
  sashWrap.position.y = 1.15;

  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), goldMat);
  beltBuckle.scale.set(1.1, 1.2, 0.5);
  beltBuckle.position.set(0, 1.2, 0.23);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.18, -0.12);
  for (let i = -2; i <= 2; i++) {
    const abs = Math.abs(i);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.2 - abs * 0.02, 0.72 - abs * 0.08, 0.045),
      i === 0 ? teamTrim : coatMat,
    );
    panel.position.set(i * 0.14, -0.34, -0.08 + abs * 0.04);
    panel.rotation.set(0.22 + abs * 0.04, i * 0.22, i * 0.14);
    const trimHem = new THREE.Mesh(new THREE.BoxGeometry(0.2 - abs * 0.02, 0.055, 0.052), goldMat);
    trimHem.position.y = -(0.34 - abs * 0.04);
    panel.add(trimHem);
    scarfTails.add(panel);
  }
  torso.add(hips, waistBelt, sashWrap, beltBuckle, scarfTails);

  // 3. Hourglass Corset Waist, Off-Shoulder Ruffled Blouse & Crimson Captain Capelet
  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.215, 0.34, 14), corsetMat);
  corset.scale.set(1.04, 1, 0.86);
  corset.position.y = 1.38;

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.02, 0.04), goldMat);
    rib.position.set(0, 1.28 + r * 0.09, 0.2);
    torso.add(rib);
  }

  const bust = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), blouseMat);
  bust.scale.set(1.38, 0.95, 1.05);
  bust.position.set(0, 1.63, 0.09);

  const chestUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.245, 0.34, 14), blouseMat);
  chestUpper.scale.set(1.05, 1, 0.86);
  chestUpper.position.y = 1.68;

  const collarboneSkin = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.18, 12), skinMat);
  collarboneSkin.scale.set(1.12, 1, 0.85);
  collarboneSkin.position.y = 1.88;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.2, 10), skinMat);
  neck.position.set(0, 2.02, 0.02);

  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 14), leatherMat);
  choker.rotation.x = Math.PI / 2;
  choker.position.set(0, 1.98, 0.02);
  const chokerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldMat);
  chokerGem.position.set(0, 1.98, 0.12);

  // Crimson Captain Shoulder Epaulettes & Open Bolero Jacket Lapels
  for (const sx of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.18), coatMat);
    lapel.position.set(sx * 0.24, 1.68, 0.06);
    lapel.rotation.z = sx * -0.14;
    const ep = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, 0.22), coatMat);
    ep.position.set(sx * 0.34, 1.88, 0);
    ep.rotation.z = sx * -0.22;
    const epGold = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 12), goldMat);
    epGold.rotation.x = Math.PI / 2;
    epGold.position.set(sx * 0.35, 1.89, 0);
    torso.add(lapel, ep, epGold);
  }

  torso.add(corset, bust, chestUpper, collarboneSkin, neck, choker, chokerGem);

  // 4. Pretty Face, Emerald Eyes, Rose Lips, Lush Wavy Crimson Hair & Pirate Tricorne Hat
  const orb = new THREE.Group();
  orb.position.set(0, 2.21, 0.04);
  torso.add(orb);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
  head.scale.set(0.92, 1.05, 0.96);
  orb.add(head);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
  chin.scale.set(0.9, 0.72, 0.85);
  chin.position.set(0, -0.15, 0.11);
  orb.add(chin);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), skinMat);
  nose.rotation.x = Math.PI * 0.36;
  nose.position.set(0, -0.02, 0.22);
  orb.add(nose);

  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), lipMat);
  lips.scale.set(1.28, 0.52, 0.65);
  lips.position.set(0, -0.105, 0.195);
  orb.add(lips);

  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.22, 0.82, 0.55);
    sclera.position.set(sx * 0.082, 0.025, 0.196);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), eyeIrisMat);
    iris.scale.set(1.0, 1.0, 0.6);
    iris.position.set(sx * 0.082, 0.025, 0.208);
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.015, 0.024), lashMat);
    lash.position.set(sx * 0.084, 0.05, 0.205);
    lash.rotation.z = sx * -0.12;
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.014, 0.02), hairMat);
    brow.position.set(sx * 0.086, 0.078, 0.198);
    brow.rotation.z = sx * -0.16;
    const earring = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 12), goldMat);
    earring.rotation.y = Math.PI / 2;
    earring.position.set(sx * 0.215, -0.05, 0.02);
    orb.add(sclera, iris, lash, brow, earring);
  }

  // Hair Crown & Swept Side-Parted Bangs
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.244, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.04, -0.02);
  hairCap.rotation.x = -0.22;
  orb.add(hairCap);

  const bangL = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 7), hairHighlightMat);
  bangL.position.set(-0.155, 0.04, 0.16);
  bangL.rotation.set(0.32, 0.12, 0.38);
  const bangR = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.38, 7), hairMat);
  bangR.position.set(0.155, 0.02, 0.165);
  bangR.rotation.set(0.34, -0.12, -0.34);
  orb.add(bangL, bangR);

  // Lush Cascading Wavy Crimson Hair (animated via rig.ponytail)
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.04, -0.16);
  const hairSpecs = [
    { x: 0, y: -0.24, z: -0.08, r: 0.19, h: 0.86, rx: 0.28, rz: 0, mat: hairMat },
    { x: -0.14, y: -0.22, z: -0.03, r: 0.14, h: 0.78, rx: 0.22, rz: 0.2, mat: hairHighlightMat },
    { x: 0.14, y: -0.22, z: -0.03, r: 0.14, h: 0.78, rx: 0.22, rz: -0.2, mat: hairMat },
    { x: -0.2, y: -0.18, z: 0.05, r: 0.105, h: 0.64, rx: 0.12, rz: 0.32, mat: hairMat },
    { x: 0.2, y: -0.18, z: 0.05, r: 0.105, h: 0.64, rx: 0.12, rz: -0.32, mat: hairHighlightMat },
  ];
  for (const hs of hairSpecs) {
    const wave = new THREE.Mesh(new THREE.ConeGeometry(hs.r, hs.h, 8), hs.mat);
    wave.position.set(hs.x, hs.y, hs.z);
    wave.rotation.set(Math.PI + hs.rx, 0, hs.rz);
    const curl = new THREE.Mesh(new THREE.SphereGeometry(hs.r * 0.65, 8, 8), hs.mat);
    curl.position.set(hs.x * 1.15, hs.y - hs.h * 0.42, hs.z - 0.08);
    ponytail.add(wave, curl);
  }
  orb.add(ponytail);

  // Signature Gold-Trimmed Pirate Tricorne Hat + Feather Plume
  const hatGrp = new THREE.Group();
  hatGrp.position.set(0, 0.185, 0.01);
  hatGrp.rotation.x = -0.12;
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12), hatVelvetMat);
  hatCrown.position.y = 0.06;
  const hatBrimBase = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.035, 3), hatVelvetMat);
  hatBrimBase.rotation.y = Math.PI;
  const hatBrimGold = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 16), goldMat);
  hatBrimGold.rotation.x = Math.PI / 2;
  hatBrimGold.position.y = 0.015;
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + Math.PI;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.04), hatVelvetMat);
    flap.position.set(Math.sin(ang) * 0.22, 0.06, Math.cos(ang) * 0.22);
    flap.rotation.set(0.28, ang, 0);
    const flapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.028, 0.05), goldMat);
    flapTrim.position.y = 0.068;
    flap.add(flapTrim);
    hatGrp.add(flap);
  }
  const hatBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
  hatBadge.scale.set(0.9, 1.2, 0.45);
  hatBadge.position.set(0, 0.1, 0.22);
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.56, 7), blouseMat);
  plume.position.set(-0.22, 0.18, -0.08);
  plume.rotation.set(-0.35, 0, 0.62);
  hatGrp.add(hatCrown, hatBrimBase, hatBrimGold, hatBadge, plume);
  orb.add(hatGrp);

  // Helper to build Miss Fortune's ornate "Shock and Awe" flintlock pistols
  const buildPistol = (bMat: THREE.MeshPhysicalMaterial): { pistol: THREE.Group; muzzle: THREE.Object3D } => {
    const pistol = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.22, 0.088), leatherMat);
    grip.position.set(0, -0.07, -0.05);
    grip.rotation.x = 0.46;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat);
    pommel.position.set(0, -0.17, -0.1);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.28), goldMat);
    frame.position.set(0, 0.03, 0.08);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.5, 10), bMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.045, 0.34);
    const muzzleFlared = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.04, 0.13, 10), goldMat);
    muzzleFlared.rotation.x = Math.PI / 2;
    muzzleFlared.position.set(0, 0.045, 0.61);
    const muzzleTip = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), muzzleGlowMat);
    muzzleTip.position.set(0, 0.045, 0.67);
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.075, 0.05), goldMat);
    hammer.position.set(0, 0.1, 0.01);
    hammer.rotation.x = -0.35;
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.045, 0.72);
    pistol.add(grip, pommel, frame, barrel, muzzleFlared, muzzleTip, hammer, muzzle);
    return { pistol, muzzle };
  };

  // 5. Left Arm + Left Flintlock ("Shock")
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.84, 0.02);
  const leftShoulderSkin = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.066, 0.36, 8), blouseMat);
  leftUpper.position.y = -0.18;
  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.14, 10), coatMat);
  leftCuff.position.y = -0.4;
  const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.28, 8), skinMat);
  leftForearm.position.y = -0.56;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.7, 0.05);
  const leftSg = new THREE.Group();
  const leftGun = buildPistol(leftBarrelMat);
  leftGun.pistol.rotation.set(0.14, 0, 0);
  leftSg.add(leftGun.pistol);
  leftHand.add(leftSg);
  leftArm.add(leftShoulderSkin, leftUpper, leftCuff, leftForearm, leftHand);
  torso.add(leftArm);

  // 6. Right Arm + Right Flintlock ("Awe")
  const hand = new THREE.Group();
  hand.position.set(0.36, 1.84, 0.02);
  const rightShoulderSkin = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.066, 0.36, 8), blouseMat);
  rightUpper.position.y = -0.18;
  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.074, 0.14, 10), coatMat);
  rightCuff.position.y = -0.4;
  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.28, 8), skinMat);
  rightForearm.position.y = -0.56;
  hand.add(rightShoulderSkin, rightUpper, rightCuff, rightForearm);

  const sg = new THREE.Group();
  sg.position.set(0, -0.7, 0.05);
  const rightGun = buildPistol(barrelMat);
  rightGun.pistol.rotation.set(0.14, 0, 0);
  sg.add(rightGun.pistol);
  hand.add(sg);
  torso.add(hand);

  // 7. Strut Empowered Golden Aura (q3Aura) + Shield Mesh
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const strutRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.036, 6, 28),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  strutRing.rotation.x = Math.PI / 2;
  strutRing.position.y = 0.22;
  q3Aura.add(strutRing);
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.38, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.32;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'missfortune',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat: barrelMat,
    leftBladeMat: leftBarrelMat,
    q3Aura,
    shieldMesh,
    mfLeftMuzzle: leftGun.muzzle,
    mfRightMuzzle: rightGun.muzzle,
  };
}

function buildLeblancModel(root: THREE.Group, team: number): ChampRig {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfbe2d6, roughness: 0.48, metalness: 0.02 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.28, metalness: 0.08 });
  const corsetMat = new THREE.MeshPhysicalMaterial({
    color: 0x4c1d95,
    roughness: 0.36,
    metalness: 0.22,
    clearcoat: 0.35,
  });
  const darkVelvetMat = new THREE.MeshStandardMaterial({ color: 0x1e102c, roughness: 0.56, metalness: 0.16 });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: 0x831843,
    roughness: 0.58,
    metalness: 0.08,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xf0abfc),
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.7,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1426, roughness: 0.42, metalness: 0.12 });
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xd946ef,
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.25,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.2 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.9,
    roughness: 0.16,
  });
  const staffOrbMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5d0fe,
    emissive: 0xe879f9,
    emissiveIntensity: 1.35,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const teamTrim = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xf43f5e : 0xa855f7,
    emissive: team === 1 ? 0x9f1239 : 0x6b21a8,
    emissiveIntensity: 0.35,
    roughness: 0.36,
    metalness: 0.28,
  });

  const torso = new THREE.Group();
  root.add(torso);

  // 1. Graceful Legs & Tall Plum-Gold Enchantress Boots (grounded cleanly at y = 0)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 1.0, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, 1.0, 0);
  for (let li = 0; li < 2; li++) {
    const leg = li === 0 ? leftLeg : rightLeg;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.092, 0.44, 12), skinMat);
    thigh.userData.isSkin = true;
    thigh.position.y = -0.2;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.095, 0.1, 12), corsetMat);
    cuff.position.y = -0.39;
    const cuffGold = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.015, 6, 14), goldMat);
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.35;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.072, 0.44, 12), darkVelvetMat);
    bootShaft.position.y = -0.64;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.09, 0.27), darkVelvetMat);
    foot.position.set(0, -0.92, 0.055);
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.11, 8), goldMat);
    heel.position.set(0, -0.93, -0.055);
    leg.add(thigh, cuff, cuffGold, bootShaft, foot, heel);
  }
  torso.add(leftLeg, rightLeg);

  // 2. Sculpted Hips, Filigree Belt & Flowing Split Enchantress Cape (scarfTails)
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.275, 0.26, 14), darkVelvetMat);
  hips.scale.set(1.05, 1, 0.88);
  hips.position.y = 1.08;

  const waistBelt = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.026, 8, 18), goldMat);
  waistBelt.rotation.x = Math.PI / 2;
  waistBelt.position.y = 1.22;

  const frontTabard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 4), corsetMat);
  frontTabard.rotation.set(Math.PI, Math.PI / 4, 0);
  frontTabard.scale.set(0.95, 1, 0.25);
  frontTabard.position.set(0, 0.94, 0.2);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.38, -0.14);
  for (let i = -2; i <= 2; i++) {
    const abs = Math.abs(i);
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.22 - abs * 0.025, 0.96 - abs * 0.09, 0.036),
      i === 0 ? teamTrim : cloakMat,
    );
    panel.position.set(i * 0.14, -0.44, -0.09 + abs * 0.035);
    panel.rotation.set(0.2 + abs * 0.035, i * 0.2, i * 0.13);
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.22 - abs * 0.025, 0.055, 0.044), goldMat);
    hem.position.y = -(0.46 - abs * 0.045);
    panel.add(hem);
    scarfTails.add(panel);
  }
  torso.add(hips, waistBelt, frontTabard, scarfTails);

  // 3. Plum-Gold Corset Bodice, Collarbone & High Sweeping Feathered Collar
  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.195, 0.36, 14), corsetMat);
  corset.scale.set(1.04, 1, 0.84);
  corset.position.y = 1.4;

  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12 - r * 0.015, 0.022, 0.035), goldMat);
    rib.position.set(0, 1.29 + r * 0.09, 0.195);
    torso.add(rib);
  }
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), gemMat);
  chestGem.scale.set(0.82, 1.25, 0.5);
  chestGem.position.set(0, 1.63, 0.215);

  const bust = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), corsetMat);
  bust.scale.set(1.36, 0.9, 1.02);
  bust.position.set(0, 1.61, 0.085);

  const collarbone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.18, 12), skinMat);
  collarbone.userData.isSkin = true;
  collarbone.scale.set(1.1, 1, 0.84);
  collarbone.position.y = 1.83;

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.098, 0.2, 10), skinMat);
  neck.userData.isSkin = true;
  neck.position.set(0, 1.98, 0.02);

  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 6, 14), darkVelvetMat);
  choker.rotation.x = Math.PI / 2;
  choker.position.set(0, 1.96, 0.02);
  const chokerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), gemMat);
  chokerGem.position.set(0, 1.96, 0.11);

  // High Regal Split Collar Wings & Gold Shoulder Filigree
  for (const sx of [-1, 1]) {
    const collarWing = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 5), cloakMat);
    collarWing.position.set(sx * 0.26, 1.96, -0.14);
    collarWing.rotation.set(-0.28, sx * 0.3, sx * -0.45);
    const collarTrim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.05), goldMat);
    collarTrim.position.set(sx * -0.06, 0, 0.06);
    collarWing.add(collarTrim);

    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.19), goldMat);
    pauldron.position.set(sx * 0.31, 1.85, 0);
    pauldron.rotation.z = sx * -0.22;
    torso.add(collarWing, pauldron);
  }
  torso.add(corset, chestGem, bust, collarbone, neck, choker, chokerGem);

  // 4. Enchantress Face, Sleek Bob Hair & Iconic Horned Black Rose Crown
  const orb = new THREE.Group();
  orb.position.set(0, 2.18, 0.03);
  torso.add(orb);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 16), skinMat);
  head.userData.isSkin = true;
  head.scale.set(0.9, 1.05, 0.95);
  orb.add(head);

  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), skinMat);
  chin.userData.isSkin = true;
  chin.scale.set(0.86, 0.72, 0.85);
  chin.position.set(0, -0.14, 0.1);
  orb.add(chin);

  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), lipMat);
  lips.scale.set(1.24, 0.5, 0.6);
  lips.position.set(0, -0.1, 0.185);
  orb.add(lips);

  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.2, 0.8, 0.55);
    sclera.position.set(sx * 0.076, 0.02, 0.182);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), eyeIrisMat);
    iris.position.set(sx * 0.076, 0.02, 0.194);
    const liner = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.022), darkVelvetMat);
    liner.position.set(sx * 0.078, 0.044, 0.19);
    liner.rotation.z = sx * -0.14;
    const underMark = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.038, 0.016), corsetMat);
    underMark.position.set(sx * 0.076, -0.028, 0.194);
    orb.add(sclera, iris, liner, underMark);
  }

  // Sleek Bob Hair Cap + Cheek-Framing Strands
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.228, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
    hairMat,
  );
  hairCap.position.set(0, 0.035, -0.02);
  hairCap.rotation.x = -0.22;
  orb.add(hairCap);

  for (const sx of [-1, 1]) {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.38, 7), hairMat);
    sideLock.position.set(sx * 0.18, -0.05, 0.08);
    sideLock.rotation.set(Math.PI + 0.18, 0, sx * -0.18);
    orb.add(sideLock);
  }

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.02, -0.14);
  for (let i = -1; i <= 1; i++) {
    const backBob = new THREE.Mesh(new THREE.ConeGeometry(0.13 - Math.abs(i) * 0.02, 0.42, 8), hairMat);
    backBob.position.set(i * 0.1, -0.14, -0.04);
    backBob.rotation.set(Math.PI + 0.16, 0, i * -0.14);
    ponytail.add(backBob);
  }
  orb.add(ponytail);

  // Iconic Sweeping Golden-Horned Black Rose Sorceress Crown
  const crown = new THREE.Group();
  crown.position.set(0, 0.21, 0.02);
  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 8, 18), goldMat);
  headband.rotation.x = Math.PI / 2 - 0.18;
  const centerCrest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), darkVelvetMat);
  centerCrest.position.set(0, 0.12, 0.12);
  centerCrest.rotation.y = Math.PI / 4;
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), gemMat);
  crownGem.scale.set(0.85, 1.35, 0.55);
  crownGem.position.set(0, 0.09, 0.175);
  crown.add(headband, centerCrest, crownGem);
  for (const sx of [-1, 1]) {
    const hornPts = [
      new THREE.Vector3(sx * 0.13, 0.01, 0.06),
      new THREE.Vector3(sx * 0.29, 0.11, 0.04),
      new THREE.Vector3(sx * 0.36, 0.28, -0.02),
      new THREE.Vector3(sx * 0.28, 0.42, -0.04),
    ];
    const horn = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hornPts), 10, 0.032, 6, false),
      goldMat,
    );
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.11, 6), goldMat);
    hornTip.position.set(sx * 0.26, 0.45, -0.04);
    hornTip.rotation.z = sx * 0.52;
    crown.add(horn, hornTip);
  }
  orb.add(crown);

  // 5. Left Arm + Arcane Rose Focus
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.33, 1.8, 0.02);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.34, 8), skinMat);
  leftUpper.userData.isSkin = true;
  leftUpper.position.y = -0.17;
  const leftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.24, 8), goldMat);
  leftBracer.position.y = -0.46;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.63, 0.06);
  const leftSg = new THREE.Group();
  const palmSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), gemMat);
  leftSg.add(palmSigil);
  leftHand.add(leftSg);
  leftArm.add(leftUpper, leftBracer, leftHand);
  torso.add(leftArm);

  // 6. Right Arm + Ornate Black Rose Mirror Staff
  const hand = new THREE.Group();
  hand.position.set(0.33, 1.8, 0.02);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.34, 8), skinMat);
  rightUpper.userData.isSkin = true;
  rightUpper.position.y = -0.17;
  const rightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.24, 8), goldMat);
  rightBracer.position.y = -0.46;
  hand.add(rightUpper, rightBracer);

  const sg = new THREE.Group();
  sg.position.set(0, -0.63, 0.06);
  const staff = new THREE.Group();
  staff.rotation.x = 0.26;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 2.25, 10), goldMat);
  shaft.position.set(0, 0.42, 0.04);
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.2, 6), goldMat);
  pommel.rotation.x = Math.PI;
  pommel.position.set(0, -0.78, 0.04);
  const headBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.05, 0.16, 8), darkVelvetMat);
  headBase.position.set(0, 1.56, 0.04);
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.034, 8, 22), goldMat);
  outerRing.position.set(0, 1.86, 0.04);
  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 8, 18), gemMat);
  innerRing.position.set(0, 1.86, 0.04);
  const crownSpike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), goldMat);
  crownSpike.position.set(0, 2.18, 0.04);
  const lbStaffOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 1), staffOrbMat);
  lbStaffOrb.position.set(0, 1.86, 0.04);
  staff.add(shaft, pommel, headBase, outerRing, innerRing, crownSpike, lbStaffOrb);
  sg.add(staff);
  hand.add(sg);
  torso.add(hand);

  // 7. Mimic Aura Ring & Shield Mesh
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const mimicHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.042, 6, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  mimicHalo.rotation.x = Math.PI / 2;
  mimicHalo.position.y = 0.22;
  q3Aura.add(mimicHalo);
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.36, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.32;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'leblanc',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat: staffOrbMat,
    q3Aura,
    shieldMesh,
    lbStaffOrb,
  };
}

function buildLucianModel(root: THREE.Group, team: number): ChampRig {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x7c4a32, roughness: 0.56, metalness: 0.04 });
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbe4ee,
    roughness: 0.48,
    metalness: 0.14,
    clearcoat: 0.25,
    sheen: 0.6,
    sheenColor: new THREE.Color(0x7dd3fc),
    side: THREE.DoubleSide,
  });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.55,
    metalness: 0.1,
    sheen: 0.7,
    sheenColor: new THREE.Color(0x38bdf8),
    side: THREE.DoubleSide,
  });
  const darkVestMat = new THREE.MeshStandardMaterial({ color: 0x161f2e, roughness: 0.52, metalness: 0.26 });
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.26,
    metalness: 0.84,
    clearcoat: 0.55,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.92,
    clearcoat: 0.72,
    emissive: 0x78350f,
    emissiveIntensity: 0.14,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x141218, roughness: 0.62, metalness: 0.06 });
  const coreGlowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.14,
    metalness: 0.2,
  });
  const teamTrim = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xf43f5e : 0x38bdf8,
    emissive: team === 1 ? 0x9f1239 : 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.36,
    metalness: 0.3,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });

  // Twin Sentinel Relic Pistols (Light-ivory Relic Pistol in Left Hand, Dark-gold Relic Pistol in Right Hand)
  const rightPistolMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.85,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
  });
  const leftPistolMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    roughness: 0.2,
    metalness: 0.9,
    clearcoat: 0.85,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.26,
  });

  const torso = new THREE.Group();
  root.add(torso);

  // 1. Athletic Legs & Sentinel Armored Boots (grounded cleanly at y = 0)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 1.04, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 1.04, 0);
  for (let li = 0; li < 2; li++) {
    const leg = li === 0 ? leftLeg : rightLeg;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.46, 10), darkVestMat);
    thigh.position.y = -0.21;
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.16), armorMat);
    knee.position.set(0, -0.44, 0.04);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.095, 0.44, 10), armorMat);
    shin.position.y = -0.68;
    const shinTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.04), goldMat);
    shinTrim.position.set(0, -0.68, 0.105);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.34), darkVestMat);
    boot.position.set(0, -0.98, 0.07);
    const bootCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.12), goldMat);
    bootCap.position.set(0, -0.96, 0.2);
    leg.add(thigh, knee, shin, shinTrim, boot, bootCap);
  }
  torso.add(leftLeg, rightLeg);

  // 2. Fitted Waist, Gold Belt & Iconic Flowing Sentinel Long Trench Coat-Tails (scarfTails)
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.3, 12), darkVestMat);
  hips.scale.set(1.06, 1, 0.88);
  hips.position.y = 1.12;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.11, 14), darkVestMat);
  belt.scale.set(1.05, 1, 0.88);
  belt.position.y = 1.25;

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), goldMat);
  buckle.scale.set(1.15, 1.15, 0.45);
  buckle.position.set(0, 1.25, 0.24);
  const buckleCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), coreGlowMat);
  buckleCore.position.set(0, 1.25, 0.26);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.26, -0.14);
  for (let i = -2; i <= 2; i++) {
    const abs = Math.abs(i);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.23 - abs * 0.02, 0.98 - abs * 0.08, 0.044),
      i === 0 ? teamTrim : cloakMat,
    );
    tail.position.set(i * 0.165, -0.45, -0.06 + abs * 0.045);
    tail.rotation.set(0.16 + abs * 0.03, i * 0.22, i * 0.12);
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.23 - abs * 0.02, 0.06, 0.05), goldMat);
    hem.position.y = -(0.47 - abs * 0.04);
    const glowPip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.052), coreGlowMat);
    glowPip.position.y = -0.15;
    tail.add(hem, glowPip);
    scarfTails.add(tail);
  }
  torso.add(hips, belt, buckle, buckleCore, scarfTails);

  // 3. Broad Sentinel Chest, High Trench Coat Collars & Luminous Core
  const chestVest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.56, 12), darkVestMat);
  chestVest.scale.set(1.08, 1, 0.84);
  chestVest.position.y = 1.56;

  const coatFrontL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.56, 0.3), coatMat);
  coatFrontL.position.set(-0.22, 1.58, 0.02);
  coatFrontL.rotation.z = -0.08;
  const coatFrontR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.56, 0.3), coatMat);
  coatFrontR.position.set(0.22, 1.58, 0.02);
  coatFrontR.rotation.z = 0.08;

  const chestDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  chestDiamond.scale.set(1.0, 1.25, 0.42);
  chestDiamond.position.set(0, 1.66, 0.26);
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), coreGlowMat);
  chestCore.scale.set(1.0, 1.25, 0.48);
  chestCore.position.set(0, 1.66, 0.275);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.22, 10), skinMat);
  neck.userData.isSkin = true;
  neck.position.set(0, 1.94, 0.02);

  // Signature Upturned High Sentinel Trench Collars & Pauldrons
  for (const sx of [-1, 1]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.24), coatMat);
    collar.position.set(sx * 0.21, 1.98, -0.04);
    collar.rotation.set(-0.18, sx * -0.25, sx * 0.24);
    const collarEdge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.25), goldMat);
    collarEdge.position.set(sx * -0.06, 0, 0.01);
    collar.add(collarEdge);

    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), armorMat);
    pauldron.position.set(sx * 0.38, 1.88, 0);
    pauldron.rotation.z = sx * -0.24;
    const pauldronTrim = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.04, 0.27), goldMat);
    pauldronTrim.position.y = 0.045;
    const pauldronCore = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.06), coreGlowMat);
    pauldronCore.position.set(0, 0.055, 0.08);
    pauldron.add(pauldronTrim, pauldronCore);
    torso.add(collar, pauldron);
  }
  torso.add(chestVest, coatFrontL, coatFrontR, chestDiamond, chestCore, neck);

  // 4. Chiseled Head, Fierce Cyan Eyes, Goatee & Swept Dreadlocks with Gold Clasps
  const orb = new THREE.Group();
  orb.position.set(0, 2.16, 0.03);
  torso.add(orb);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), skinMat);
  head.userData.isSkin = true;
  head.scale.set(0.92, 1.06, 0.96);
  orb.add(head);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.16, 0.2), skinMat);
  jaw.userData.isSkin = true;
  jaw.position.set(0, -0.13, 0.07);
  orb.add(jaw);

  const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 7), hairMat);
  goatee.rotation.x = Math.PI + 0.18;
  goatee.position.set(0, -0.175, 0.155);
  orb.add(goatee);

  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeWhiteMat);
    sclera.scale.set(1.22, 0.72, 0.55);
    sclera.position.set(sx * 0.082, 0.025, 0.196);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeIrisMat);
    iris.position.set(sx * 0.082, 0.025, 0.208);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.022, 0.028), hairMat);
    brow.position.set(sx * 0.084, 0.068, 0.198);
    brow.rotation.z = sx * -0.18;
    orb.add(sclera, iris, brow);
  }

  // Hair Crown & Swept Dreadlocks (ponytail animates dynamically)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.244, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCrown.position.set(0, 0.05, -0.02);
  hairCrown.rotation.x = -0.24;
  orb.add(hairCrown);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.08, -0.12);
  for (let d = -2; d <= 2; d++) {
    const sx = d * 0.085;
    const pts = [
      new THREE.Vector3(sx * 0.7, 0.05, 0.08),
      new THREE.Vector3(sx * 1.4, -0.04, -0.14),
      new THREE.Vector3(sx * 1.7, -0.26, -0.28 + Math.abs(d) * 0.04),
    ];
    const dread = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.038, 6, false),
      hairMat,
    );
    const clasp = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.048, 8), goldMat);
    clasp.position.copy(pts[1]);
    clasp.rotation.x = 0.85;
    ponytail.add(dread, clasp);
  }
  orb.add(ponytail);

  // Helper to construct Lucian's Twin Sentinel Relic Pistols
  const buildRelicPistol = (bodyMat: THREE.MeshPhysicalMaterial, accentMat: THREE.MeshStandardMaterial) => {
    const pistol = new THREE.Group();
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.21, 0.088), darkVestMat);
    grip.position.set(0, -0.07, -0.04);
    grip.rotation.x = 0.42;
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat);
    pommel.position.set(0, -0.17, -0.08);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.34), bodyMat);
    receiver.position.set(0, 0.045, 0.12);
    const barrelUpper = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.54), bodyMat);
    barrelUpper.position.set(0, 0.082, 0.42);
    const barrelLower = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.045, 0.42), goldMat);
    barrelLower.position.set(0, 0.018, 0.36);
    const energyCore = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.036, 0.38), accentMat);
    energyCore.position.set(0, 0.055, 0.38);
    const guardWing = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.09, 0.11), goldMat);
    guardWing.position.set(0, 0.06, 0.24);
    const muzzleCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), accentMat);
    muzzleCrystal.position.set(0, 0.075, 0.7);
    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.075, 0.76);
    pistol.add(grip, pommel, receiver, barrelUpper, barrelLower, energyCore, guardWing, muzzleCrystal, muzzle);
    return { pistol, muzzle };
  };

  // 5. Left Arm + Dark Sentinel Relic Pistol
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.82, 0.02);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 8), coatMat);
  leftUpper.position.y = -0.18;
  const leftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.3, 8), armorMat);
  leftBracer.position.y = -0.48;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.68, 0.05);
  const leftSg = new THREE.Group();
  const leftGun = buildRelicPistol(leftPistolMat, coreGlowMat);
  leftGun.pistol.rotation.set(0.12, 0, 0);
  leftSg.add(leftGun.pistol);
  leftHand.add(leftSg);
  leftArm.add(leftUpper, leftBracer, leftHand);
  torso.add(leftArm);

  // 6. Right Arm + Light Sentinel Relic Pistol
  const hand = new THREE.Group();
  hand.position.set(0.4, 1.82, 0.02);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 8), coatMat);
  rightUpper.position.y = -0.18;
  const rightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.3, 8), armorMat);
  rightBracer.position.y = -0.48;
  hand.add(rightUpper, rightBracer);

  const sg = new THREE.Group();
  sg.position.set(0, -0.68, 0.05);
  const rightGun = buildRelicPistol(rightPistolMat, coreGlowMat);
  rightGun.pistol.rotation.set(0.12, 0, 0);
  sg.add(rightGun.pistol);
  hand.add(sg);
  torso.add(hand);

  // 7. Lightslinger Primed Aura & Shield Mesh
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const sentinelRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.96, 0.038, 6, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sentinelRing.rotation.x = Math.PI / 2;
  sentinelRing.position.y = 0.22;
  q3Aura.add(sentinelRing);
  root.add(q3Aura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.4, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.35;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'lucian',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftSg,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat: rightPistolMat,
    leftBladeMat: leftPistolMat,
    q3Aura,
    shieldMesh,
    lucianLeftMuzzle: leftGun.muzzle,
    lucianRightMuzzle: rightGun.muzzle,
  };
}

function buildMasterYiModel(root: THREE.Group, team: number): ChampRig {
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.62,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  const darkPlateMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.52,
    metalness: 0.38,
  });
  const sashMat = new THREE.MeshPhysicalMaterial({
    color: 0x065f46,
    roughness: 0.54,
    metalness: 0.08,
    sheen: 0.72,
    sheenColor: new THREE.Color(0x34d399),
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.92,
    clearcoat: 0.75,
    emissive: 0x713f12,
    emissiveIntensity: 0.16,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.62, metalness: 0.08 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a487, roughness: 0.54, metalness: 0.04 });
  const teamTrim = new THREE.MeshStandardMaterial({
    color: team === 1 ? 0xf43f5e : 0x34d399,
    emissive: team === 1 ? 0x9f1239 : 0x059669,
    emissiveIntensity: 0.38,
    roughness: 0.36,
    metalness: 0.3,
  });
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0xd1fae5,
    roughness: 0.14,
    metalness: 0.94,
    clearcoat: 0.9,
    emissive: 0x10b981,
    emissiveIntensity: 0.36,
  });
  const yiBladeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xa7f3d0,
    emissive: 0x34d399,
    emissiveIntensity: 1.45,
    roughness: 0.15,
    metalness: 0.2,
  });

  const torso = new THREE.Group();
  root.add(torso);

  // 1. Articulated Ionian Warrior Legs + Signature Curved Shin/Ankle Ring-Blades (grounded at y = 0)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 1.04, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 1.04, 0);
  for (let li = 0; li < 2; li++) {
    const leg = li === 0 ? leftLeg : rightLeg;
    const side = li === 0 ? -1 : 1;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.46, 10), darkPlateMat);
    thigh.position.y = -0.21;
    const thighGuard = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.16), armorMat);
    thighGuard.position.set(side * 0.03, -0.22, 0.03);
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldMat);
    knee.scale.set(0.95, 1.05, 0.75);
    knee.position.set(0, -0.45, 0.08);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.44, 10), armorMat);
    shin.position.y = -0.68;
    const shinTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.045), goldMat);
    shinTrim.position.set(0, -0.68, 0.1);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.35), darkPlateMat);
    boot.position.set(0, -0.98, 0.07);
    const bootCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.12), goldMat);
    bootCap.position.set(0, -0.96, 0.21);

    // Master Yi's signature outward-sweeping ankle/calf ring-blade!
    const ankleBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.11), bladeMat);
    ankleBlade.position.set(side * 0.145, -0.74, -0.04);
    ankleBlade.rotation.set(-0.22, 0, side * -0.18);
    const ankleRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 14), goldMat);
    ankleRing.rotation.y = Math.PI / 2;
    ankleRing.position.set(side * 0.135, -0.88, -0.02);

    leg.add(thigh, thighGuard, knee, shin, shinTrim, boot, bootCap, ankleBlade, ankleRing);
  }
  torso.add(leftLeg, rightLeg);

  // 2. Waist Tassets, Gold Sash Belt & Flowing Wuju Coattails (scarfTails)
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.28, 12), darkPlateMat);
  hips.scale.set(1.06, 1, 0.86);
  hips.position.y = 1.12;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.11, 14), sashMat);
  belt.scale.set(1.05, 1, 0.88);
  belt.position.y = 1.25;

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldMat);
  buckle.scale.set(1.15, 1.15, 0.45);
  buckle.position.set(0, 1.25, 0.24);
  const buckleCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), yiBladeGlowMat);
  buckleCore.position.set(0, 1.25, 0.265);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 1.26, -0.14);
  for (let i = -2; i <= 2; i++) {
    const abs = Math.abs(i);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.21 - abs * 0.018, 0.96 - abs * 0.09, 0.042),
      i === 0 ? teamTrim : sashMat,
    );
    tail.position.set(i * 0.16, -0.44, -0.06 + abs * 0.04);
    tail.rotation.set(0.16 + abs * 0.03, i * 0.22, i * 0.12);
    const hem = new THREE.Mesh(new THREE.BoxGeometry(0.21 - abs * 0.018, 0.06, 0.048), goldMat);
    hem.position.y = -(0.46 - abs * 0.045);
    const glowStripe = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.05), yiBladeGlowMat);
    glowStripe.position.y = -0.14;
    tail.add(hem, glowStripe);
    scarfTails.add(tail);
  }
  torso.add(hips, belt, buckle, buckleCore, scarfTails);

  // 3. Agile Ionian Cuirass, Gold V-Trim, Emerald Jade Core & Horned Wuju Pauldrons
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.58, 12), armorMat);
  chest.scale.set(1.1, 1, 0.84);
  chest.position.y = 1.56;

  const plastron = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.34), darkPlateMat);
  plastron.position.set(0, 1.58, 0.04);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), yiBladeGlowMat);
  chestGem.scale.set(0.95, 1.3, 0.5);
  chestGem.position.set(0, 1.63, 0.23);

  const chestTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.06), goldMat);
  chestTrimL.position.set(-0.14, 1.58, 0.22);
  chestTrimL.rotation.z = -0.34;
  const chestTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.06), goldMat);
  chestTrimR.position.set(0.14, 1.58, 0.22);
  chestTrimR.rotation.z = 0.34;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.052, 8, 16), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.85, 0.02);

  torso.add(chest, plastron, chestGem, chestTrimL, chestTrimR, collar);

  for (let side of [-1, 1]) {
    const pGrp = new THREE.Group();
    pGrp.position.set(side * 0.44, 1.82, 0);
    const pauldronMain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.34), armorMat);
    pauldronMain.rotation.z = side * -0.28;
    const pauldronLower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.3), darkPlateMat);
    pauldronLower.position.set(side * 0.06, -0.1, 0);
    pauldronLower.rotation.z = side * -0.36;
    const pauldronHorn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), goldMat);
    pauldronHorn.position.set(side * 0.14, 0.16, -0.02);
    pauldronHorn.rotation.z = side * -0.58;
    pGrp.add(pauldronMain, pauldronLower, pauldronHorn);
    torso.add(pGrp);
  }

  // 4. Head (`orb`): Iconic 7-Lens Cosmic Wuju Goggles Helmet + Masked Jaw + Sweeping Topknot
  const orb = new THREE.Group();
  orb.position.set(0, 2.04, 0.02);

  const helmDome = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 14), armorMat);
  helmDome.scale.set(0.95, 1.12, 1.05);
  helmDome.position.y = 0.05;

  const faceMask = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.22), darkPlateMat);
  faceMask.position.set(0, -0.04, 0.12);
  const chinBeard = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 6), goldMat);
  chinBeard.rotation.x = Math.PI;
  chinBeard.position.set(0, -0.17, 0.18);

  const maskPlate = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.26, 0.14), darkPlateMat);
  maskPlate.position.set(0, 0.05, 0.18);

  const yiGoggleMats: THREE.MeshStandardMaterial[] = [];
  // Iconic 7-Lens formation: Top(1), Brow(3), Cheeks(2), Lower Nose(1)
  const lensPositions: [number, number, number, number][] = [
    [0, 0.21, 0.245, 0.05], // top center lens
    [-0.1, 0.1, 0.245, 0.052], // left outer brow
    [0, 0.11, 0.258, 0.044], // center brow
    [0.1, 0.1, 0.245, 0.052], // right outer brow
    [-0.082, -0.005, 0.248, 0.038], // left lower cheek
    [0.082, -0.005, 0.248, 0.038], // right lower cheek
    [0, 0.005, 0.262, 0.032], // nose bridge lens
  ];
  for (const [lx, ly, lz, lr] of lensPositions) {
    const lMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      emissive: 0x34d399,
      emissiveIntensity: 1.85,
      roughness: 0.12,
      metalness: 0.2,
    });
    yiGoggleMats.push(lMat);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(lr * 1.08, lr * 0.24, 6, 14), goldMat);
    bezel.position.set(lx, ly, lz);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(lr, 10, 8), lMat);
    lens.scale.set(1, 1, 0.55);
    lens.position.set(lx, ly, lz);
    orb.add(bezel, lens);
  }

  // Sweeping High Topknot Ponytail (`ponytail`)
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.28, -0.08);
  const hairBand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 10), goldMat);
  const tailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 8), hairMat);
  tailUpper.position.set(0, 0.08, -0.2);
  tailUpper.rotation.x = -1.25;
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.44, 7), hairMat);
  tailTip.position.set(0, -0.08, -0.44);
  tailTip.rotation.x = -1.75;
  ponytail.add(hairBand, tailUpper, tailTip);

  orb.add(helmDome, faceMask, chinBeard, maskPlate, ponytail);
  torso.add(orb);

  // 5. Left Arm + Ionian Forearm Bracer & Open Guard Fist
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.8, 0.02);
  const leftUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 8), darkPlateMat);
  leftUpper.position.y = -0.18;
  const leftBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.078, 0.32, 8), armorMat);
  leftBracer.position.y = -0.48;
  const leftBracerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.14), goldMat);
  leftBracerTrim.position.set(-0.04, -0.48, 0.02);
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.68, 0.04);
  const leftFist = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  leftHand.add(leftFist);
  leftArm.add(leftUpper, leftBracer, leftBracerTrim, leftHand);
  torso.add(leftArm);

  // 6. Right Arm (`hand`) + Signature Wuju Ring-Pommel Katana (`sg`)
  const hand = new THREE.Group();
  hand.position.set(0.4, 1.8, 0.02);
  const rightUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.36, 8), darkPlateMat);
  rightUpper.position.y = -0.18;
  const rightBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.078, 0.32, 8), armorMat);
  rightBracer.position.y = -0.48;
  const rightBracerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.14), goldMat);
  rightBracerTrim.position.set(0.04, -0.48, 0.02);
  const rightFist = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  rightFist.position.set(0, -0.68, 0.04);
  hand.add(rightUpper, rightBracer, rightBracerTrim, rightFist);

  const sg = new THREE.Group();
  sg.position.set(0, -0.68, 0.05);
  // Master Yi's iconic Wuju Ring-Pommel Katana
  const yiSword = new THREE.Group();
  yiSword.rotation.x = Math.PI * 0.46;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0);
  bladeShape.lineTo(0.045, 0);
  bladeShape.quadraticCurveTo(0.068, 1.15, 0.135, 2.15);
  bladeShape.lineTo(0.21, 2.48);
  bladeShape.quadraticCurveTo(0.05, 2.3, -0.02, 1.72);
  bladeShape.quadraticCurveTo(-0.042, 0.88, -0.045, 0);
  const yiBladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 16,
  });
  yiBladeGeo.translate(0, 0, -0.013);
  const yiBlade = new THREE.Mesh(yiBladeGeo, bladeMat);
  yiBlade.position.y = 0.08;

  const runeFuller = new THREE.Mesh(new THREE.BoxGeometry(0.028, 1.95, 0.042), yiBladeGlowMat);
  runeFuller.position.set(0.035, 1.12, 0);
  runeFuller.rotation.z = -0.045;

  // Signature twin spine rings on katana base + ring-pommel at hilt end
  const spineRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 6, 14), goldMat);
  spineRing1.position.set(-0.075, 0.34, 0);
  const spineRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.011, 6, 14), goldMat);
  spineRing2.position.set(-0.07, 0.52, 0);

  const tsuba = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.16), goldMat);
  tsuba.position.y = 0.05;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.035, 0.42, 8), darkPlateMat);
  hilt.position.y = -0.18;
  const pommelRing = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), goldMat);
  pommelRing.position.y = -0.44;

  // Additive E Wuju Style / R Highlander glowing blade flame sheath
  const swordAuraMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const yiSwordAura = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.11), swordAuraMat);
  yiSwordAura.position.set(0.04, 1.24, 0);
  yiSwordAura.rotation.z = -0.045;
  yiSwordAura.visible = false;

  yiSword.add(yiBlade, runeFuller, spineRing1, spineRing2, tsuba, hilt, pommelRing, yiSwordAura);
  sg.add(yiSword);
  hand.add(sg);
  torso.add(hand);

  // 7. Highlander Ground Sonic Vortex (`q3Aura`) & Meditate Lotus Dome (`yiMeditateAura`) + Shield Mesh
  const q3Aura = new THREE.Group();
  q3Aura.visible = false;
  const sonicRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.042, 6, 30),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.76,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sonicRing.rotation.x = Math.PI / 2;
  sonicRing.position.y = 0.2;
  q3Aura.add(sonicRing);
  root.add(q3Aura);

  const yiMeditateAura = new THREE.Group();
  yiMeditateAura.visible = false;
  const medDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  medDome.position.y = 1.28;
  const medLotusRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.48, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  medLotusRing.rotation.x = -Math.PI / 2;
  medLotusRing.position.y = 0.14;
  yiMeditateAura.add(medDome, medLotusRing);
  root.add(yiMeditateAura);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 20, 14),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shieldMesh.position.y = 1.35;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  root.traverse(o => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });

  return {
    kind: 'masteryi',
    torso,
    orb,
    headGroup: orb,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    q3Aura,
    shieldMesh,
    yiGoggleMats,
    yiBladeGlowMat,
    yiSwordAura,
    yiMeditateAura,
  };
}

function buildLeeSinModel(root: THREE.Group, team: number): ChampRig {
  const markSkin = <T extends THREE.Object3D>(o: T): T => {
    o.userData.isSkin = true;
    return o;
  };

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xdca580,
    roughness: 0.54,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    roughness: 0.78,
    metalness: 0.14,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xa61b29,
    roughness: 0.58,
    metalness: 0.1,
  });
  const leeBlindfoldMat = crimsonMat.clone();
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.82,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x7f131f,
    emissive: 0x450a0a,
    emissiveIntensity: 0.15,
    roughness: 0.48,
    metalness: 0.12,
  });
  const beardMat = new THREE.MeshStandardMaterial({
    color: 0x1b1518,
    roughness: 0.72,
    metalness: 0.08,
  });
  const tattooMat = new THREE.MeshStandardMaterial({
    color: 0x7c1d26,
    emissive: 0x991b1b,
    emissiveIntensity: 0.22,
    roughness: 0.52,
    metalness: 0.08,
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xebb33a,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.55,
  });
  const darkShoeMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.65,
    metalness: 0.2,
  });
  const jewelMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 1.25,
    roughness: 0.15,
    metalness: 0.35,
  });

  // Ground team ring
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 26),
    new THREE.MeshBasicMaterial({ color: TC[team], transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.025;
  root.add(baseRing);

  // Martial Arts Legs: Charcoal Trousers + Crimson/White Shin Wraps + Gold Anklets
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.23, 1.04, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.52, 10), pantsMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;

    const kneeWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.12, 10), crimsonMat);
    kneeWrap.position.y = -0.49;

    const shinWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.12, 0.4, 10), wrapMat);
    shinWrap.position.y = -0.72;
    shinWrap.castShadow = true;

    // Crossed crimson ribbons along shin
    for (let i = 0; i < 3; i++) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.138 - i * 0.006, 0.022, 6, 12), crimsonMat);
      band.position.y = -0.6 - i * 0.1;
      band.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.24 : -0.24);
      leg.add(band);
    }

    const goldAnklet = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.02, 6, 12), goldMat);
    goldAnklet.rotation.x = Math.PI / 2;
    goldAnklet.position.y = -0.9;

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.34), darkShoeMat);
    foot.position.set(0, -0.97, 0.07);
    foot.castShadow = true;

    const toeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.12), goldMat);
    toeGuard.position.set(0, -0.99, 0.21);

    leg.add(thigh, kneeWrap, shinWrap, goldAnklet, foot, toeGuard);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Agile Martial Monk Torso (`torso`)
  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  // Waist Sash + Dual Gold Hip Rings
  const sashBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.34, 0.2, 12), crimsonMat);
  sashBelt.position.y = 0.04;
  sashBelt.castShadow = true;
  const sashGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.025, 8, 20), goldMat);
  sashGoldTrim.rotation.x = Math.PI / 2;
  sashGoldTrim.position.y = 0.12;
  torso.add(sashBelt, sashGoldTrim);

  for (const sx of [-1, 1]) {
    const hipRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.028, 8, 18), goldMat);
    hipRing.position.set(sx * 0.34, 0.02, 0.12);
    hipRing.rotation.y = sx * 0.65;
    hipRing.rotation.x = 0.25;
    torso.add(hipRing);
  }

  // Flowing Crimson Waist Sash Tails (`scarfTails`)
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.04, -0.26);
  for (const [ox, rotY, len] of [
    [-0.14, -0.18, 0.72],
    [0.14, 0.18, 0.68],
    [0.26, 0.36, 0.56],
  ] as [number, number, number][]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, len, 0.045), crimsonMat);
    tail.position.set(ox, -len * 0.48, -0.05);
    tail.rotation.set(0.26, rotY, ox * 0.22);
    tail.castShadow = true;
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.05), goldMat);
    tip.position.set(ox, -len * 0.94, -0.17);
    tip.rotation.set(0.26, rotY, ox * 0.22);
    scarfTails.add(tail, tip);
  }
  torso.add(scarfTails);

  // Muscular Bare Abdomen & Chest + Ionian Dragon Chest Markings
  const abdomen = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.31, 0.4, 12), skinMat));
  abdomen.position.y = 0.31;
  abdomen.castShadow = true;

  const chest = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.37, 0.5, 12), skinMat));
  chest.position.y = 0.72;
  chest.scale.set(1.08, 1, 0.8);
  chest.castShadow = true;
  torso.add(abdomen, chest);

  for (const sx of [-1, 1]) {
    const pec = markSkin(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.12), skinMat));
    pec.position.set(sx * 0.17, 0.79, 0.32);
    pec.rotation.z = sx * 0.1;
    torso.add(pec);
    for (let row = 0; row < 3; row++) {
      const ab = markSkin(new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), skinMat));
      ab.scale.set(1.25, 0.72, 0.5);
      ab.position.set(sx * 0.09, 0.49 - row * 0.125, 0.315);
      torso.add(ab);
    }
  }

  // Stylized Ionian Dragon Tattoo Crest across upper chest & back shoulder
  const dragonCrest = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 14, Math.PI * 1.3), tattooMat);
  dragonCrest.position.set(0, 0.82, 0.355);
  dragonCrest.rotation.z = -0.3;
  const dragonSpine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.04), tattooMat);
  dragonSpine.position.set(0.08, 0.74, -0.34);
  dragonSpine.rotation.z = 0.22;
  torso.add(dragonCrest, dragonSpine);

  // Shaved Monk Head, Crimson Blindfold + Jewel, Goatee & Braided Ponytail (`headGroup`)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.04);
  torso.add(headGroup);

  const neck = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.18, 0.22, 10), skinMat));
  neck.position.y = -0.14;

  const head = markSkin(new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), skinMat));
  head.scale.set(0.92, 1.08, 0.96);
  head.position.y = 0.04;
  head.castShadow = true;
  headGroup.add(neck, head);

  // Crimson Silk Blindfold around eyes + knotted tails behind head
  const blindfold = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.232, 0.125, 16), leeBlindfoldMat);
  blindfold.position.set(0, 0.075, 0.005);
  blindfold.rotation.x = 0.06;

  const browRidge = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.026, 6, 16), leeBlindfoldMat);
  browRidge.rotation.x = Math.PI / 2 + 0.06;
  browRidge.position.set(0, 0.125, 0.01);

  const jewelMount = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), goldMat);
  jewelMount.scale.set(1, 1.25, 0.45);
  jewelMount.position.set(0, 0.085, 0.245);

  const foreheadJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), jewelMat);
  foreheadJewel.scale.set(1, 1.25, 0.55);
  foreheadJewel.position.set(0, 0.085, 0.258);

  const blindfoldKnot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), leeBlindfoldMat);
  blindfoldKnot.position.set(0, 0.06, -0.23);
  for (const sx of [-1, 1]) {
    const knotTail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.022), leeBlindfoldMat);
    knotTail.position.set(sx * 0.06, -0.04, -0.28);
    knotTail.rotation.set(0.38, sx * 0.22, sx * 0.24);
    headGroup.add(knotTail);
  }

  // Goatee & Nose bridge
  const nose = markSkin(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), skinMat));
  nose.position.set(0, 0.015, 0.245);
  nose.rotation.x = Math.PI * 0.35;
  const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.13, 6), beardMat);
  goatee.position.set(0, -0.145, 0.205);
  goatee.rotation.x = Math.PI + 0.15;

  headGroup.add(blindfold, browRidge, jewelMount, foreheadJewel, blindfoldKnot, nose, goatee);

  // Braided Crimson Ponytail with Twin Gold Rings (`ponytail`)
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.26, -0.12);
  const topKnotRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 12), goldMat);
  topKnotRing.rotation.x = Math.PI / 2 - 0.3;
  ponytail.add(topKnotRing);

  for (let b = 0; b < 5; b++) {
    const r = 0.072 - b * 0.008;
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), hairMat);
    seg.scale.set(0.9, 1.35, 0.9);
    seg.position.set(0, 0.08 - b * 0.14, -0.07 - b * 0.13);
    seg.rotation.x = -0.65;
    seg.castShadow = true;
    ponytail.add(seg);
    if (b === 2 || b === 4) {
      const braidRing = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.015, 6, 12), goldMat);
      braidRing.position.copy(seg.position);
      braidRing.rotation.x = 0.85;
      ponytail.add(braidRing);
    }
  }
  const braidTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), hairMat);
  braidTip.position.set(0, -0.64, -0.73);
  braidTip.rotation.x = -2.2;
  ponytail.add(braidTip);
  headGroup.add(ponytail);

  // Martial Arts Bandaged Arms & Chi Fist Auras
  const leeFistAuras: THREE.Mesh[] = [];
  const makeMonkArm = (sx: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.56, 0.88, 0.04);
    torso.add(shoulder);

    const deltoid = markSkin(new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), skinMat));
    const bicep = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.36, 10), skinMat));
    bicep.position.set(sx * 0.02, -0.2, 0.02);
    bicep.castShadow = true;
    const upperArmBand = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.024, 6, 14), crimsonMat);
    upperArmBand.rotation.x = Math.PI / 2;
    upperArmBand.position.set(sx * 0.02, -0.14, 0.02);
    shoulder.add(deltoid, bicep, upperArmBand);

    const elbow = new THREE.Group();
    elbow.position.set(sx * 0.03, -0.38, 0.04);
    shoulder.add(elbow);

    const forearmWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.115, 0.34, 10), wrapMat);
    forearmWrap.position.set(0, -0.16, 0.04);
    forearmWrap.castShadow = true;

    for (let c = 0; c < 2; c++) {
      const cross = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.02, 6, 12), crimsonMat);
      cross.position.set(0, -0.12 - c * 0.11, 0.04);
      cross.rotation.x = Math.PI / 2 + (c === 0 ? 0.25 : -0.25);
      elbow.add(cross);
    }

    const wristGold = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 12), goldMat);
    wristGold.rotation.x = Math.PI / 2;
    wristGold.position.set(0, -0.31, 0.05);

    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.2, 0.23), wrapMat);
    fist.position.set(0, -0.36, 0.07);
    fist.castShadow = true;
    const fistStrap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.16), crimsonMat);
    fistStrap.position.set(0, -0.38, 0.11);

    const chiAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    chiAura.position.set(0, -0.36, 0.08);
    leeFistAuras.push(chiAura);

    elbow.add(forearmWrap, wristGold, fist, fistStrap, chiAura);
    return { shoulder, elbow };
  };

  const leftRigArm = makeMonkArm(1);
  const rightRigArm = makeMonkArm(-1);

  const leftArm = leftRigArm.shoulder;
  const leftHand = leftRigArm.elbow;
  const orb = rightRigArm.shoulder;
  const hand = rightRigArm.elbow;
  const sg = new THREE.Group();
  hand.add(sg);

  // W1 Safeguard Jade-Gold Barrier (`shieldMesh`)
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.48, 1),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    }),
  );
  shieldMesh.position.y = 1.45;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'leesin',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    shieldMesh,
    leeBlindfoldMat,
    leeFistAuras,
  };
}

function buildViegoZweihander(
  armorMat: THREE.Material,
  darkMat: THREE.Material,
  bladeMat: THREE.MeshPhysicalMaterial,
  glowMat: THREE.MeshStandardMaterial,
): { sword: THREE.Group; bladeAura: THREE.Mesh } {
  const sword = new THREE.Group();

  // Ornate Long Pommel & Two-Handed Hilt
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), armorMat);
  pommel.scale.set(0.85, 1.45, 0.85);
  pommel.position.y = -0.26;

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.44, 10), darkMat);
  grip.position.y = -0.02;

  const gripRings = [-0.14, 0.0, 0.14];
  for (const gy of gripRings) {
    const gr = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), armorMat);
    gr.rotation.x = Math.PI / 2;
    gr.position.y = gy;
    sword.add(gr);
  }

  // Jagged Swept Crescent Crossguard + Hooked Wings
  const guardShape = new THREE.Shape();
  guardShape.moveTo(0, -0.06);
  guardShape.lineTo(0.32, 0.06);
  guardShape.lineTo(0.46, 0.34);
  guardShape.lineTo(0.28, 0.22);
  guardShape.lineTo(0.14, 0.1);
  guardShape.lineTo(-0.14, 0.1);
  guardShape.lineTo(-0.28, 0.22);
  guardShape.lineTo(-0.46, 0.34);
  guardShape.lineTo(-0.32, 0.06);
  guardShape.closePath();

  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  guardGeo.translate(0, 0, -0.0375);
  const guard = new THREE.Mesh(guardGeo, bladeMat);
  guard.position.y = 0.2;
  guard.castShadow = true;

  const guardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat);
  guardCore.scale.set(0.95, 1.35, 0.72);
  guardCore.position.set(0, 0.23, 0);

  // Colossal Notched Spectral Zweihander Blade ("Blade of the Ruined King")
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.11, 0.24);
  bladeShape.lineTo(0.11, 0.24);
  bladeShape.lineTo(0.125, 0.56);
  bladeShape.lineTo(0.24, 0.68); // jagged lower barb right
  bladeShape.lineTo(0.13, 0.82);
  bladeShape.lineTo(0.15, 2.24);
  bladeShape.lineTo(0.0, 2.92); // lethal greatsword point
  bladeShape.lineTo(-0.15, 2.24);
  bladeShape.lineTo(-0.13, 0.82);
  bladeShape.lineTo(-0.24, 0.68); // jagged lower barb left
  bladeShape.lineTo(-0.125, 0.56);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.022);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.castShadow = true;

  // Glowing Inner Runic Fuller Spine
  const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.048, 2.12, 0.068), glowMat);
  fuller.position.set(0, 1.46, 0);

  // Additive Spectral Mist Edge Aura around Blade
  const bladeAura = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 2.75, 4),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  bladeAura.scale.set(1.05, 1.0, 0.32);
  bladeAura.position.set(0, 1.62, 0);

  sword.add(pommel, grip, guard, guardCore, blade, fuller, bladeAura);
  return { sword, bladeAura };
}

function buildViegoModel(root: THREE.Group, team: number): ChampRig {
  const markSkin = <T extends THREE.Object3D>(o: T): T => {
    o.userData.isSkin = true;
    return o;
  };

  // Pale Corpse-Ivory Skin (from Viego Splash Art)
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.52,
    metalness: 0.04,
  });
  // Dark Navy-Obsidian Jacket & Trousers
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.24,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    roughness: 0.72,
    metalness: 0.16,
  });
  // Dark Gunmetal Gothic Steel Armor Plates
  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x253042,
    roughness: 0.28,
    metalness: 0.84,
    clearcoat: 0.45,
  });
  // Pale Silver Trim Studs
  const silverTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.9,
    clearcoat: 0.55,
  });
  // Flowing Windswept Silver-White Hair
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.48,
    metalness: 0.08,
  });
  // Glowing Spectral Emerald-Teal Ruination Core & Crown
  const viegoHeartMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x2dd4bf,
    emissiveIntensity: 1.75,
    roughness: 0.14,
    metalness: 0.3,
  });
  const voidChestMat = new THREE.MeshStandardMaterial({
    color: 0x031112,
    emissive: 0x0f766e,
    emissiveIntensity: 0.45,
    roughness: 0.42,
    metalness: 0.25,
  });
  // Colossal Spectral Zweihander Blade Material
  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: 0x67f3d8,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.88,
    roughness: 0.14,
    metalness: 0.82,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  // Black Mist Tendril Material
  const mistMat = new THREE.MeshStandardMaterial({
    color: 0x0a1e20,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.34,
    roughness: 0.44,
    metalness: 0.12,
    transparent: true,
    opacity: 0.88,
  });

  // Ground team ring
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.64, 0.8, 26),
    new THREE.MeshBasicMaterial({ color: TC[team], transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.025;
  root.add(baseRing);

  // Possession / Mist Ground Halo (`viegoPossessAura`)
  const viegoPossessAura = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 28),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  viegoPossessAura.rotation.x = -Math.PI / 2;
  viegoPossessAura.position.y = 0.05;
  root.add(viegoPossessAura);

  // Armored Gothic Greaves & Dark Fitted Trousers (`leftLeg`, `rightLeg`)
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.21, 1.06, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.52, 10), pantsMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;

    const kneeSpire = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 4), armorMat);
    kneeSpire.position.set(0, -0.48, 0.13);
    kneeSpire.rotation.x = 0.25;

    const shinArmor = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.44, 10), armorMat);
    shinArmor.position.y = -0.72;
    shinArmor.castShadow = true;

    const shinTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.06), silverTrimMat);
    shinTrim.position.set(0, -0.72, 0.125);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.34), pantsMat);
    boot.position.set(0, -0.98, 0.07);
    boot.castShadow = true;
    const bootTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), armorMat);
    bootTip.rotation.x = Math.PI / 2;
    bootTip.position.set(0, -0.99, 0.26);

    leg.add(thigh, kneeSpire, shinArmor, shinTrim, boot, bootTip);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Lean Muscular Torso (`torso`)
  const torso = new THREE.Group();
  torso.position.y = 1.14;
  root.add(torso);

  // Studded Gothic Waist Belt & Layered Side Hip Tassets (`scarfTails`)
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.17, 12), pantsMat);
  belt.position.y = 0.05;
  belt.castShadow = true;
  const beltBand = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.024, 6, 18), silverTrimMat);
  beltBand.rotation.x = Math.PI / 2;
  beltBand.position.y = 0.12;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), viegoHeartMat);
  buckle.scale.set(0.8, 1.25, 0.55);
  buckle.position.set(0, 0.05, 0.33);
  torso.add(belt, beltBand, buckle);

  const scarfTails = new THREE.Group();
  scarfTails.position.set(0, 0.06, -0.02);
  for (const sx of [-1, 1]) {
    const hipPlate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.18), armorMat);
    hipPlate.position.set(sx * 0.31, -0.14, 0.02);
    hipPlate.rotation.z = sx * -0.18;
    hipPlate.castShadow = true;
    scarfTails.add(hipPlate);
  }
  const backCoatTail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.06), jacketMat);
  backCoatTail.position.set(0, -0.18, -0.27);
  backCoatTail.rotation.x = 0.2;
  backCoatTail.castShadow = true;
  scarfTails.add(backCoatTail);
  torso.add(scarfTails);

  // Bare Pale Muscular Abdomen & Chest (`markSkin`) + Hollowed Ruined King Chest Crest
  const abdomen = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.29, 0.42, 12), skinMat));
  abdomen.position.y = 0.32;
  abdomen.castShadow = true;

  const chest = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.34, 0.48, 12), skinMat));
  chest.position.y = 0.72;
  chest.scale.set(1.06, 1, 0.78);
  chest.castShadow = true;
  torso.add(abdomen, chest);

  for (const sx of [-1, 1]) {
    const pec = markSkin(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.11), skinMat));
    pec.position.set(sx * 0.16, 0.79, 0.3);
    pec.rotation.z = sx * 0.08;
    torso.add(pec);
    for (let row = 0; row < 3; row++) {
      const ab = markSkin(new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), skinMat));
      ab.scale.set(1.22, 0.7, 0.48);
      ab.position.set(sx * 0.085, 0.48 - row * 0.115, 0.29);
      torso.add(ab);
    }
  }

  // Hollowed Diamond Ruined Chest Heart & SpectralMist Veins
  const chestVoid = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), voidChestMat);
  chestVoid.scale.set(0.9, 1.45, 0.42);
  chestVoid.position.set(0, 0.69, 0.31);
  const chestHeart = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), viegoHeartMat);
  chestHeart.scale.set(0.85, 1.38, 0.55);
  chestHeart.position.set(0, 0.69, 0.335);
  torso.add(chestVoid, chestHeart);

  for (const sx of [-1, 1]) {
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.03), viegoHeartMat);
    vein.position.set(sx * 0.15, 0.78, 0.33);
    vein.rotation.z = sx * 0.48;
    torso.add(vein);
  }

  // Open Cropped Obsidian Jacket Sides + Upturned High Collar + Spiked Pauldrons
  for (const sx of [-1, 1]) {
    const jacketSide = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.44), jacketMat);
    jacketSide.position.set(sx * 0.32, 0.72, -0.04);
    jacketSide.rotation.z = sx * -0.08;
    jacketSide.castShadow = true;

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), armorMat);
    lapel.position.set(sx * 0.24, 0.76, 0.18);
    lapel.rotation.set(0.1, sx * -0.25, sx * -0.22);

    const highCollar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), jacketMat);
    highCollar.position.set(sx * 0.22, 1.08, -0.14);
    highCollar.rotation.set(-0.22, sx * 0.2, sx * -0.35);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), armorMat);
    pauldron.position.set(sx * 0.53, 0.92, 0.02);
    pauldron.rotation.z = sx * -0.32;
    pauldron.castShadow = true;

    const pauldronSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 4), silverTrimMat);
    pauldronSpike.position.set(sx * 0.64, 1.06, 0.02);
    pauldronSpike.rotation.z = sx * -0.58;

    torso.add(jacketSide, lapel, highCollar, pauldron, pauldronSpike);
  }
  const jacketBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.18), jacketMat);
  jacketBack.position.set(0, 0.72, -0.22);
  jacketBack.castShadow = true;
  torso.add(jacketBack);

  // Flowing Swirling Black Mist Tendrils (`viegoMistRibbons` using TubeGeometry)
  const viegoMistRibbons = new THREE.Group();
  viegoMistRibbons.position.set(0, 0.88, -0.18);
  for (const sx of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.42, 0.04, 0.04),
      new THREE.Vector3(sx * 0.72, 0.18, -0.34),
      new THREE.Vector3(sx * 0.94, -0.05, -0.78),
      new THREE.Vector3(sx * 0.68, -0.36, -1.16),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.068, 6, false);
    const tendril = new THREE.Mesh(tubeGeo, mistMat);
    viegoMistRibbons.add(tendril);

    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.25, -0.14, 0.02),
      new THREE.Vector3(sx * 0.46, -0.34, -0.42),
      new THREE.Vector3(sx * 0.34, -0.66, -0.82),
    ]);
    const innerTendril = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 10, 0.042, 5, false), viegoHeartMat);
    viegoMistRibbons.add(innerTendril);
  }
  torso.add(viegoMistRibbons);

  // Noble Pale Face, Glowing Teal Eyes, Wild Silver Hair & Floating 3-Prong Crown (`headGroup`)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.04);
  torso.add(headGroup);

  const neck = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.165, 0.22, 10), skinMat));
  neck.position.y = -0.14;

  const head = markSkin(new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), skinMat));
  head.scale.set(0.88, 1.08, 0.94);
  head.position.y = 0.04;
  head.castShadow = true;

  const jaw = markSkin(new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 6), skinMat));
  jaw.rotation.x = Math.PI;
  jaw.position.set(0, -0.12, 0.04);

  const nose = markSkin(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 4), skinMat));
  nose.position.set(0, 0.02, 0.22);
  nose.rotation.x = Math.PI * 0.36;

  headGroup.add(neck, head, jaw, nose);

  // Glowing Emerald-Teal Eyes
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.026, 0.03), viegoHeartMat);
    eye.position.set(sx * 0.075, 0.055, 0.205);
    eye.rotation.z = sx * -0.16;
    headGroup.add(eye);
  }

  // Sculpted Windswept Silver-White Hair Crown & Flowing Back Locks (`ponytail`)
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairCap.position.set(0, 0.075, -0.02);
  hairCap.rotation.x = -0.2;
  headGroup.add(hairCap);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.12, -0.06);
  const lockSpecs: [number, number, number, number, number, number][] = [
    [-0.16, 0.06, -0.04, 0.12, 0.42, 0.28],
    [0.16, 0.06, -0.04, 0.12, 0.42, -0.28],
    [-0.22, -0.02, 0.06, 0.09, 0.34, 0.36],
    [0.22, -0.02, 0.06, 0.09, 0.34, -0.36],
    [-0.1, 0.04, -0.18, 0.13, 0.48, 0.14],
    [0.1, 0.04, -0.18, 0.13, 0.48, -0.14],
    [0, 0.08, -0.22, 0.14, 0.54, 0],
    [-0.08, 0.14, 0.16, 0.08, 0.22, 0.45],
    [0.08, 0.14, 0.16, 0.08, 0.22, -0.45],
  ];
  for (const [lx, ly, lz, rad, len, rz] of lockSpecs) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 6), hairMat);
    lock.position.set(lx, ly - len * 0.2, lz);
    lock.rotation.set(-0.55, 0, rz);
    lock.castShadow = true;
    ponytail.add(lock);
  }
  headGroup.add(ponytail);

  // Floating 3-Pronged Spectral Ruined King's Crown (`viegoCrown`)
  const viegoCrown = new THREE.Group();
  viegoCrown.position.set(0, 0.44, 0.05);
  const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 4), viegoHeartMat);
  centerSpire.position.set(0, 0.15, 0.02);
  viegoCrown.add(centerSpire);

  for (const sx of [-1, 1]) {
    const sideSpire = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 4), viegoHeartMat);
    sideSpire.position.set(sx * 0.16, 0.08, 0);
    sideSpire.rotation.z = sx * -0.26;
    const outerWing = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.26, 4), viegoHeartMat);
    outerWing.position.set(sx * 0.27, 0.01, -0.02);
    outerWing.rotation.z = sx * -1.05;
    viegoCrown.add(sideSpire, outerWing);
  }
  const crownBar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.022, 0.024), viegoHeartMat);
  crownBar.position.set(0, 0.0, 0.02);
  const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 18, Math.PI * 1.15), viegoHeartMat);
  crownHalo.rotation.x = Math.PI / 2;
  crownHalo.rotation.z = -Math.PI * 0.075;
  viegoCrown.add(crownBar, crownHalo);
  headGroup.add(viegoCrown);

  // Arms: Bare Pale Bicep + Dark Gothic Gauntlets + Clawed Left Hand + Zweihander Right Hand
  const makeViegoArm = (sx: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx * 0.52, 0.88, 0.02);
    torso.add(shoulder);

    const upperArm = markSkin(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.36, 10), skinMat));
    upperArm.position.set(sx * 0.02, -0.18, 0.02);
    upperArm.castShadow = true;
    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.14, 0.14, 10), jacketMat);
    sleeveCuff.position.set(sx * 0.02, -0.06, 0.02);
    shoulder.add(upperArm, sleeveCuff);

    const elbow = new THREE.Group();
    elbow.position.set(sx * 0.03, -0.37, 0.03);
    shoulder.add(elbow);

    const elbowFin = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), armorMat);
    elbowFin.position.set(sx * 0.06, 0.02, -0.09);
    elbowFin.rotation.x = -0.6;

    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.105, 0.36, 10), armorMat);
    bracer.position.set(0, -0.18, 0.03);
    bracer.castShadow = true;

    const wristTrim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.018, 6, 12), silverTrimMat);
    wristTrim.rotation.x = Math.PI / 2;
    wristTrim.position.set(0, -0.34, 0.04);

    const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.19, 0.2), pantsMat);
    gauntlet.position.set(0, -0.4, 0.06);
    gauntlet.castShadow = true;

    if (sx > 0) {
      // Iconic jagged clawed left hand!
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.12, 4), silverTrimMat);
        claw.position.set(c * 0.05, -0.5, 0.12);
        claw.rotation.x = Math.PI * 0.85;
        elbow.add(claw);
      }
    }

    elbow.add(elbowFin, bracer, wristTrim, gauntlet);
    return { shoulder, elbow };
  };

  const leftRigArm = makeViegoArm(1);
  const rightRigArm = makeViegoArm(-1);

  const leftArm = leftRigArm.shoulder;
  const leftHand = leftRigArm.elbow;
  const orb = rightRigArm.shoulder;
  const hand = rightRigArm.elbow;
  const sg = new THREE.Group();
  sg.position.set(0, -0.42, 0.08);
  sg.rotation.set(Math.PI * 0.42, 0, 0);
  hand.add(sg);

  const { sword, bladeAura } = buildViegoZweihander(armorMat, pantsMat, bladeMat, viegoHeartMat);
  sg.add(sword);

  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.48, 1),
    new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    }),
  );
  shieldMesh.position.y = 1.45;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'viego',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    bladeMat,
    shieldMesh,
    viegoCrown,
    viegoHeartMat,
    viegoMistRibbons,
    viegoBladeAura: bladeAura,
    viegoPossessAura,
  };
}

function buildBlitzcrankModel(root: THREE.Group, team: number): ChampRig {

  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd99b26,
    roughness: 0.28,
    metalness: 0.86,
    clearcoat: 0.35,
    clearcoatRoughness: 0.22,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.78,
  });
  const hoseMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.22,
  });
  const copperTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.34,
    metalness: 0.82,
  });
  const blitzEyeMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x60a5fa,
    emissiveIntensity: 2.3,
    roughness: 0.15,
  });
  const blitzCoilMat = new THREE.MeshStandardMaterial({
    color: 0xc4b5fd,
    emissive: 0x6366f1,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });

  // Heavy Mechanical Steam-Golem Pelvis & Piston Legs
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.62), darkIronMat);
  pelvis.position.set(0, 0.94, 0);
  pelvis.castShadow = true;
  root.add(pelvis);

  const beltPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.46, 0.2, 10), brassMat);
  beltPlate.scale.set(1.05, 1, 0.76);
  beltPlate.position.set(0, 0.96, 0.04);
  root.add(beltPlate);

  const makeGolemLeg = (sx: number) => {
    const legGrp = new THREE.Group();
    legGrp.position.set(sx * 0.34, 0.86, 0);

    const hipJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 8), darkIronMat);
    hipJoint.rotation.z = Math.PI / 2;
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.38, 8), brassMat);
    thigh.position.set(0, -0.22, 0);
    thigh.castShadow = true;
    const kneeCap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.28), darkIronMat);
    kneeCap.position.set(0, -0.44, 0.04);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.34, 8), brassMat);
    shin.position.set(0, -0.62, 0.02);
    shin.castShadow = true;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.52), darkIronMat);
    foot.position.set(0, -0.78, 0.1);
    foot.castShadow = true;

    legGrp.add(hipJoint, thigh, kneeCap, shin, foot);
    root.add(legGrp);
    return legGrp;
  };

  const leftLeg = makeGolemLeg(1);
  const rightLeg = makeGolemLeg(-1);

  // Bulky Rounded Golden-Brass Boiler Torso
  const torso = new THREE.Group();
  torso.position.set(0, 1.16, 0);
  root.add(torso);

  const boilerBody = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), brassMat);
  boilerBody.scale.set(1.08, 1.05, 0.92);
  boilerBody.position.set(0, 0.54, 0);
  boilerBody.castShadow = true;
  torso.add(boilerBody);

  // Lower Chest Vent / Hextech Core Slit
  const chestPlastron = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 0.24), darkIronMat);
  chestPlastron.position.set(0, 0.34, 0.52);
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), blitzCoilMat);
  chestCore.position.set(0, 0.35, 0.65);
  torso.add(chestPlastron, chestCore);

  // Rivets & Ribbed Pressurized Hoses flanking torso
  for (const sx of [-1, 1]) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sx * 0.56, 0.28, 0.34),
      new THREE.Vector3(sx * 0.84, 0.52, 0.12),
      new THREE.Vector3(sx * 0.62, 0.82, 0.04),
    );
    const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.065, 7, false), hoseMat);
    hose.castShadow = true;
    torso.add(hose);
  }

  // Twin Dorsal Steam Exhaust Stacks (`blitzStacks`)
  const blitzStacks = new THREE.Group();
  blitzStacks.position.set(0, 1.04, -0.34);
  for (const sx of [-1, 1]) {
    const stack = new THREE.Group();
    stack.position.set(sx * 0.34, 0, 0);
    stack.rotation.set(-0.42, 0, sx * -0.18);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.58, 10), darkIronMat);
    pipe.position.y = 0.28;
    pipe.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 6, 12), copperTrimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.56;
    const ventGlow = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), blitzEyeMat);
    ventGlow.rotation.x = -Math.PI / 2;
    ventGlow.position.y = 0.57;
    stack.add(pipe, collar, ventGlow);
    blitzStacks.add(stack);
  }
  torso.add(blitzStacks);

  // Dark Recessed Iron Cowl Cavity + Spherical Brass Head + Bright Glowing Cyan Eyes
  const cowlRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 16), darkIronMat);
  cowlRing.position.set(0, 0.72, 0.44);
  const cowlBack = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), hoseMat);
  cowlBack.position.set(0, 0.72, 0.32);
  torso.add(cowlRing, cowlBack);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.48);
  torso.add(headGroup);

  const headDome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), brassMat);
  headDome.castShadow = true;
  headGroup.add(headDome);

  for (const sx of [-1, 1]) {
    const eyeSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 10), darkIronMat);
    eyeSocket.rotation.x = Math.PI / 2;
    eyeSocket.position.set(sx * 0.095, 0.02, 0.205);
    const eyeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), blitzEyeMat);
    eyeOrb.position.set(sx * 0.095, 0.02, 0.22);
    headGroup.add(eyeSocket, eyeOrb);
  }

  // Twin Spiked Dark-Iron Shoulder Pauldrons
  const buildSpikedPauldron = (sx: number) => {
    const pauldron = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), darkIronMat);
    shell.scale.set(1.1, 0.9, 1.05);
    shell.castShadow = true;
    pauldron.add(shell);

    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.032, 6, 14), copperTrimMat);
    trimRing.rotation.x = Math.PI / 2;
    pauldron.add(trimRing);

    const spikeAngles = [-0.55, 0, 0.55];
    for (const a of spikeAngles) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), darkIronMat);
      spike.position.set(sx * 0.14, 0.28, Math.sin(a) * 0.24);
      spike.rotation.set(a * 0.6, 0, sx * -0.45);
      pauldron.add(spike);
    }
    return pauldron;
  };

  // Right Arm + MASSIVE Articulated Rocket Fist with 4 Knuckle Lightning Coils!
  const orb = new THREE.Group();
  orb.position.set(-0.78, 0.82, 0.04);
  torso.add(orb);
  const rPauldron = buildSpikedPauldron(-1);
  rPauldron.position.set(-0.04, 0.08, 0);
  orb.add(rPauldron);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.42, 8), brassMat);
  rUpper.position.set(-0.04, -0.22, 0.02);
  rUpper.castShadow = true;
  orb.add(rUpper);

  const hand = new THREE.Group();
  hand.position.set(-0.04, -0.46, 0.04);
  orb.add(hand);

  const rCable = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 8), hoseMat);
  rCable.position.set(0, -0.1, 0.02);
  hand.add(rCable);

  const blitzRocketFist = new THREE.Group();
  blitzRocketFist.position.set(0, -0.34, 0.08);
  hand.add(blitzRocketFist);

  const rFistCore = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), darkIronMat);
  rFistCore.castShadow = true;
  blitzRocketFist.add(rFistCore);

  // 4 Curled Golden-Brass Knuckle Plates + Hextech Lightning Coils!
  for (let k = 0; k < 4; k++) {
    const ox = -0.165 + k * 0.11;
    const fingerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.34, 0.14), brassMat);
    fingerPlate.position.set(ox, -0.04, 0.23);
    fingerPlate.castShadow = true;
    const coilStem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 6), darkIronMat);
    coilStem.position.set(ox, 0.23, 0.12);
    const coilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.045, 8), blitzCoilMat);
    coilCap.position.set(ox, 0.3, 0.12);
    blitzRocketFist.add(fingerPlate, coilStem, coilCap);
  }
  const rThumb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.22), brassMat);
  rThumb.position.set(0.26, -0.06, 0.16);
  rThumb.rotation.z = -0.35;
  blitzRocketFist.add(rThumb);

  const sg = new THREE.Group();
  blitzRocketFist.add(sg);

  // Left Arm + Heavy Pincer Fist
  const leftArm = new THREE.Group();
  leftArm.position.set(0.78, 0.82, 0.04);
  torso.add(leftArm);
  const lPauldron = buildSpikedPauldron(1);
  lPauldron.position.set(0.04, 0.08, 0);
  leftArm.add(lPauldron);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.42, 8), brassMat);
  lUpper.position.set(0.04, -0.22, 0.02);
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const leftHand = new THREE.Group();
  leftHand.position.set(0.04, -0.46, 0.04);
  leftArm.add(leftHand);

  const lForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 8), darkIronMat);
  lForearm.position.set(0, -0.14, 0.02);
  const lFist = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.34), brassMat);
  lFist.position.set(0, -0.36, 0.06);
  lFist.castShadow = true;
  for (let k = 0; k < 3; k++) {
    const lCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.06, 6), blitzCoilMat);
    lCoil.position.set(-0.09 + k * 0.09, -0.22, 0.2);
    leftHand.add(lCoil);
  }
  leftHand.add(lForearm, lFist);

  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.56, 1),
    new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    }),
  );
  shieldMesh.position.y = 1.5;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'blitzcrank',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    shieldMesh,
    blitzRocketFist,
    blitzStacks,
    blitzCoilMat,
    blitzEyeMat,
  };
}

function buildXinZhaoModel(root: THREE.Group, _team: number): ChampRig {
  const mats = getYasuoMaterials();

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8c4d4,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.72,
  });
  const demaciaBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.58,
    metalness: 0.1,
  });
  const royalDeepBlueMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.66,
    metalness: 0.08,
  });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.22,
    metalness: 0.9,
    clearcoat: 0.55,
  });
  const darkHairMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.52,
    metalness: 0.14,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.34,
    metalness: 0.28,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x3b2316,
    roughness: 0.76,
    metalness: 0.06,
  });
  const xinGemMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x2563eb,
    emissiveIntensity: 1.45,
    roughness: 0.15,
    metalness: 0.25,
  });
  const xinSpearGlowMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.92,
  });
  const skinMat = mats.skin.clone();
  skinMat.color.setHex(0xdfa788);

  // Legs with armored Demacian greaves & knee plates
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.18, 0.72, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.18, 0.72, 0);
  const buildLeg = (leg: THREE.Group, isLeft: boolean) => {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.28, 6, 12), royalDeepBlueMat);
    thigh.position.y = -0.18;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.38, 12), darkSteelMat);
    shin.position.y = -0.5;
    const knee = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 1), steelMat);
    knee.scale.set(0.95, 1.15, 0.7);
    knee.position.set(0, -0.34, 0.09);
    const kneeRim = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 14), goldTrimMat);
    kneeRim.position.set(0, -0.34, 0.12);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), leatherMat);
    boot.position.set(0, -0.68, 0.06);
    const greaveTrim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.12), goldTrimMat);
    greaveTrim.position.set(0, -0.63, 0.14);
    if (isLeft) thigh.rotation.z = -0.04;
    else thigh.rotation.z = 0.04;
    leg.add(thigh, shin, knee, kneeRim, boot, greaveTrim);
    leg.traverse(o => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
  };
  buildLeg(leftLeg, true);
  buildLeg(rightLeg, false);
  root.add(leftLeg, rightLeg);

  // Torso: Brushed steel breastplate, diagonal blue surcoat, gold braided collar, waist tassets & sash
  const torso = new THREE.Group();
  torso.position.y = 1.12;
  root.add(torso);

  const chestCore = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.24, 0.66, 14), steelMat);
  chestCore.scale.set(1.14, 1, 0.78);
  chestCore.position.y = 0.08;
  chestCore.castShadow = true;
  torso.add(chestCore);

  // Diagonal Demacian royal-blue chest drape across cuirass
  const surcoat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.46), demaciaBlueMat);
  surcoat.position.set(0.02, 0.06, 0.02);
  surcoat.rotation.z = -0.38;
  torso.add(surcoat);

  // Upturned High Royal-Blue & Gold Demacian Collar
  const collarBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.25, 0.26, 14, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    demaciaBlueMat,
  );
  collarBack.material.side = THREE.DoubleSide;
  collarBack.position.set(0, 0.43, -0.02);
  torso.add(collarBack);
  const collarGoldRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.275, 0.024, 8, 22, Math.PI * 1.54),
    goldTrimMat,
  );
  collarGoldRim.rotation.x = Math.PI / 2;
  collarGoldRim.rotation.z = Math.PI * 0.72;
  collarGoldRim.position.set(0, 0.56, -0.02);
  torso.add(collarGoldRim);
  // Gold braided rope trim at neck base
  const goldRope = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 8, 20), goldTrimMat);
  goldRope.rotation.x = Math.PI / 2;
  goldRope.position.set(0, 0.36, 0.03);
  torso.add(goldRope);

  // Golden Waist Belt + Steel Side Tassets (Faulds) + Front Royal Surcoat Flap
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.265, 0.12, 14), goldTrimMat);
  belt.scale.set(1.12, 1, 0.82);
  belt.position.y = -0.24;
  torso.add(belt);
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldTrimMat);
  buckle.position.set(0, -0.24, 0.23);
  torso.add(buckle);

  const buildTasset = (side: number) => {
    const t = new THREE.Group();
    t.position.set(side * 0.27, -0.28, 0);
    t.rotation.z = side * -0.34;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.34), steelMat);
    plate.position.y = -0.14;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.04, 0.35), goldTrimMat);
    rim.position.y = -0.28;
    t.add(plate, rim);
    return t;
  };
  torso.add(buildTasset(1), buildTasset(-1));

  const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.04), demaciaBlueMat);
  frontFlap.position.set(0, -0.44, 0.19);
  frontFlap.rotation.x = -0.14;
  torso.add(frontFlap);

  // Flowing Waist Sash Ribbons
  const scarfTails = new THREE.Group();
  scarfTails.position.set(0.16, -0.25, -0.16);
  const sash1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.64, 0.03), royalDeepBlueMat);
  sash1.position.set(0.06, -0.3, -0.12);
  sash1.rotation.set(0.32, 0.2, 0.25);
  const sash2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.03), goldTrimMat);
  sash2.position.set(-0.08, -0.24, -0.14);
  sash2.rotation.set(0.28, -0.15, -0.22);
  scarfTails.add(sash1, sash2);
  torso.add(scarfTails);

  // Head + Sharp Resolute Features + Dark Spiky Hair + Iconic White Forelock + Sweeping Ponytail
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0.02);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.105, 0.14, 10), skinMat);
  neck.userData.isSkin = true;
  neck.position.y = -0.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 14), skinMat);
  head.userData.isSkin = true;
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 0.08;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.18), skinMat);
  jaw.userData.isSkin = true;
  jaw.position.set(0, 0.0, 0.04);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.06), darkHairMat);
  brow.position.set(0, 0.115, 0.165);
  headGroup.add(neck, head, jaw, brow);

  // Hair cap & spiky crown
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), darkHairMat);
  hairCap.position.set(0, 0.1, -0.015);
  hairCap.rotation.x = -0.22;
  headGroup.add(hairCap);
  // Sweeping iconic silver-white forelock streak!
  const whiteLock = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), silverHairMat);
  whiteLock.position.set(0.08, 0.21, 0.14);
  whiteLock.rotation.set(0.85, 0.22, -0.52);
  const darkSpike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), darkHairMat);
  darkSpike.position.set(-0.07, 0.22, 0.12);
  darkSpike.rotation.set(0.8, -0.2, 0.45);
  headGroup.add(whiteLock, darkSpike);

  // High-tied flowing dark ponytail
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.22, -0.17);
  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), goldTrimMat);
  hairTie.rotation.x = Math.PI / 2.6;
  const tailUpper = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.56, 8), darkHairMat);
  tailUpper.position.set(0, 0.02, -0.26);
  tailUpper.rotation.x = -Math.PI * 0.58;
  const tailLower = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.52, 8), darkHairMat);
  tailLower.position.set(0, -0.18, -0.5);
  tailLower.rotation.x = -Math.PI * 0.72;
  ponytail.add(hairTie, tailUpper, tailLower);
  headGroup.add(ponytail);

  // Asymmetric Large Layered Left Steel Pauldron (+X) with Glowing Sapphire Crystal
  const leftArm = new THREE.Group();
  leftArm.position.set(0.4, 0.3, 0);
  torso.add(leftArm);

  const pauldronBase = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), steelMat);
  pauldronBase.scale.set(1.22, 0.9, 1.12);
  pauldronBase.position.set(0.06, 0.05, 0);
  pauldronBase.rotation.z = -0.38;
  const pauldronWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.34), steelMat);
  pauldronWing.position.set(0.14, 0.13, 0);
  pauldronWing.rotation.z = 0.26;
  const pauldronBlueInlay = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), demaciaBlueMat);
  pauldronBlueInlay.position.set(0.08, 0.08, 0.02);
  pauldronBlueInlay.rotation.z = -0.35;
  const pauldronGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), xinGemMat);
  pauldronGem.position.set(0.04, 0.01, 0.2);
  pauldronGem.scale.set(0.9, 1.35, 0.65);
  leftArm.add(pauldronBase, pauldronWing, pauldronBlueInlay, pauldronGem);

  const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 6, 10), royalDeepBlueMat);
  lUpper.position.set(0.04, -0.16, 0);
  const leftHand = new THREE.Group();
  leftHand.position.set(0.05, -0.34, 0);
  const lGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.24, 10), steelMat);
  lGauntlet.position.y = -0.06;
  const lCuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.016, 6, 12), goldTrimMat);
  lCuff.rotation.x = Math.PI / 2;
  lCuff.position.y = 0.04;
  const lPalm = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  lPalm.userData.isSkin = true;
  lPalm.position.set(0, -0.2, 0.02);
  leftHand.add(lGauntlet, lCuff, lPalm);
  leftArm.add(lUpper, leftHand);

  // Right Arm (-X) + Three-Talon Demacian Long Spear!
  const orb = new THREE.Group();
  orb.position.set(0, 0.24, 0);
  torso.add(orb);

  const rShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), steelMat);
  rShoulder.position.set(-0.38, 0.06, 0);
  const rShoulderTrim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 6, 14), goldTrimMat);
  rShoulderTrim.rotation.y = Math.PI / 2;
  rShoulderTrim.position.set(-0.36, 0.06, 0);
  orb.add(rShoulder, rShoulderTrim);

  const hand = new THREE.Group();
  hand.position.set(-0.38, -0.22, 0.04);
  orb.add(hand);

  const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 6, 10), skinMat);
  rUpper.userData.isSkin = true;
  rUpper.position.y = 0.14;
  const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.24, 10), goldTrimMat);
  rBracer.position.y = -0.02;
  const rFist = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), skinMat);
  rFist.userData.isSkin = true;
  rFist.position.y = -0.15;
  hand.add(rUpper, rBracer, rFist);

  // High-Quality Sculpted Three-Talon Demacian Spear (natural diagonal combat grip)
  const spear = new THREE.Group();
  spear.position.set(0.02, -0.14, 0.05);
  spear.rotation.set(Math.PI * 0.28, 0.14, -0.34);
  hand.add(spear);

  const shaftMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.48, metalness: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 3.35, 12), shaftMat);
  shaft.position.y = 0.52;
  shaft.castShadow = true;
  spear.add(shaft);

  // Decorative spiral & ring bindings along shaft
  for (let w = 0; w < 6; w++) {
    const wrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.039, 0.039, 0.11, 12),
      w % 2 === 0 ? silverHairMat : goldTrimMat,
    );
    wrap.position.y = -0.68 + w * 0.44;
    wrap.rotation.z = w % 2 === 0 ? 0.12 : -0.12;
    spear.add(wrap);
  }
  const pommelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.1, 10), goldTrimMat);
  pommelCollar.position.y = -1.16;
  const pommelSpike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 8), steelMat);
  pommelSpike.rotation.x = Math.PI;
  pommelSpike.position.y = -1.32;
  spear.add(pommelCollar, pommelSpike);

  // Ornate Winged Demacian Gold Crossguard + Sapphire Socket
  const guardHub = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.068, 0.2, 10), goldTrimMat);
  guardHub.position.y = 2.16;
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.24, 0.16);
  wingShape.quadraticCurveTo(0.18, 0.24, 0.06, 0.12);
  wingShape.lineTo(0, 0.08);
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -0.02);
  const guardWingR = new THREE.Mesh(wingGeo, goldTrimMat);
  guardWingR.position.set(0.05, 2.12, 0);
  const guardWingL = new THREE.Mesh(wingGeo, goldTrimMat);
  guardWingL.scale.x = -1;
  guardWingL.position.set(-0.05, 2.12, 0);
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), xinGemMat);
  guardGem.position.set(0, 2.18, 0.07);
  guardGem.scale.set(0.85, 1.35, 0.7);
  spear.add(guardHub, guardWingR, guardWingL, guardGem);

  // Sculpted Central Leaf Spearhead (ExtrudeGeometry) + Raised Gold Fuller Spine
  const centerShape = new THREE.Shape();
  centerShape.moveTo(0, 0);
  centerShape.quadraticCurveTo(0.145, 0.22, 0.095, 0.56);
  centerShape.lineTo(0, 0.98);
  centerShape.lineTo(-0.095, 0.56);
  centerShape.quadraticCurveTo(-0.145, 0.22, 0, 0);
  const centerGeo = new THREE.ExtrudeGeometry(centerShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  centerGeo.translate(0, 0, -0.014);
  const centerBlade = new THREE.Mesh(centerGeo, xinSpearGlowMat);
  centerBlade.position.y = 2.24;
  centerBlade.castShadow = true;

  const centerRidge = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.62, 6), goldTrimMat);
  centerRidge.position.y = 2.55;
  spear.add(centerBlade, centerRidge);

  // Twin Sculpted Outer Crescent Talons Flanking the Central Blade
  const talonShape = new THREE.Shape();
  talonShape.moveTo(0.04, 0);
  talonShape.quadraticCurveTo(0.24, 0.16, 0.21, 0.56);
  talonShape.lineTo(0.11, 0.48);
  talonShape.quadraticCurveTo(0.14, 0.2, 0.04, 0.08);
  const talonGeo = new THREE.ExtrudeGeometry(talonShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.009,
    bevelSegments: 2,
  });
  talonGeo.translate(0, 0, -0.011);
  const rightTalon = new THREE.Mesh(talonGeo, xinSpearGlowMat);
  rightTalon.position.set(0.04, 2.22, 0);
  const leftTalon = new THREE.Mesh(talonGeo, xinSpearGlowMat);
  leftTalon.scale.x = -1;
  leftTalon.position.set(-0.04, 2.22, 0);
  spear.add(leftTalon, rightTalon);

  // Flowing Dynamic Royal Blue + Gold Spear Ribbons Below Crossguard
  const xinRibbonGroup = new THREE.Group();
  xinRibbonGroup.position.set(0, 2.04, -0.04);
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.54, 0.016), demaciaBlueMat);
  rib1.position.set(0.08, -0.25, -0.04);
  rib1.rotation.set(0.24, 0.18, 0.32);
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.016), goldTrimMat);
  rib2.position.set(-0.07, -0.22, -0.05);
  rib2.rotation.set(0.2, -0.22, -0.28);
  xinRibbonGroup.add(rib1, rib2);
  spear.add(xinRibbonGroup);

  const sg = new THREE.Group();
  sg.visible = false;
  root.add(sg);

  // Golden-Azure Crescent Guard Barrier Ring (5.2u R Shield Zone)
  const xinGuardRing = new THREE.Group();
  xinGuardRing.position.y = 0.16;
  xinGuardRing.visible = false;
  const ringMain = new THREE.Mesh(
    new THREE.RingGeometry(5.04, 5.26, 48),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ringMain.rotation.x = -Math.PI / 2;
  const barrierWall = new THREE.Mesh(
    new THREE.CylinderGeometry(5.18, 5.18, 1.05, 42, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  barrierWall.position.y = 0.52;
  xinGuardRing.add(ringMain, barrierWall);
  root.add(xinGuardRing);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.25, wireframe: true }),
  );
  shieldMesh.position.y = 1.25;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'xinzhao',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    ponytail,
    scarfTails,
    shieldMesh,
    bladeMat: xinSpearGlowMat,
    xinGuardRing,
    xinSpearGlowMat,
    xinGemMat,
    xinRibbonGroup,
  };
}

function buildAatroxModel(root: THREE.Group, team: number): ChampRig {
  const darkIronMat = new THREE.MeshPhysicalMaterial({
    color: 0x20242c,
    roughness: 0.34,
    metalness: 0.86,
    clearcoat: 0.35,
  });
  const bloodFleshMat = new THREE.MeshStandardMaterial({
    color: 0x5c1118,
    roughness: 0.56,
    metalness: 0.18,
  });
  const deepCrimsonMat = new THREE.MeshStandardMaterial({
    color: 0x88131d,
    roughness: 0.45,
    metalness: 0.22,
    emissive: 0x450a0a,
    emissiveIntensity: 0.32,
  });
  const ashSkinMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.62,
    metalness: 0.08,
  });
  const aatroxHeartMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xff4500,
    emissiveIntensity: 1.85,
    roughness: 0.2,
    metalness: 0.25,
  });
  const aatroxEyeMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xff2a1f,
    emissiveIntensity: 2.35,
    roughness: 0.15,
  });
  const aatroxSwordMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e1b22,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.85,
    clearcoat: 0.55,
  });
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.42,
    metalness: 0.15,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });

  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.15, 32),
    new THREE.MeshBasicMaterial({ color: TC[team], side: THREE.DoubleSide, transparent: true, opacity: 0.86 }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  root.add(baseRing);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.98, 26),
    new THREE.MeshBasicMaterial({ color: 0x050305, transparent: true, opacity: 0.48 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  // Towering Muscular Legs & Talon Greaves
  const buildDarkinLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.25, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.36, 8, 12), bloodFleshMat);
    thigh.position.y = -0.18;
    const kneeHorn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), darkIronMat);
    kneeHorn.position.set(0, -0.34, 0.16);
    kneeHorn.rotation.x = 0.55;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.46, 8), darkIronMat);
    shin.position.y = -0.58;
    const talonFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.38), darkIronMat);
    talonFoot.position.set(0, -0.82, 0.08);
    leg.add(thigh, kneeHorn, shin, talonFoot);
    return leg;
  };
  const leftLeg = buildDarkinLeg(1);
  const rightLeg = buildDarkinLeg(-1);
  root.add(leftLeg, rightLeg);

  // Massive Crimson-Veined Torso & Jagged Obsidian Plates
  const torso = new THREE.Group();
  torso.position.set(0, 1.32, 0);
  root.add(torso);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.42, 10), bloodFleshMat);
  waist.position.y = -0.22;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.28, 0.64, 10), deepCrimsonMat);
  chest.scale.set(1.22, 1.0, 0.82);
  chest.position.y = 0.18;
  chest.castShadow = true;
  torso.add(waist, chest);

  // Obsidian Pectoral Armor Plates + Molten Living Heart Core Fissure
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.22), darkIronMat);
    pec.position.set(side * 0.22, 0.24, 0.22);
    pec.rotation.set(-0.14, side * -0.22, side * -0.18);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.28), darkIronMat);
    rib.position.set(side * 0.16, -0.02, 0.15);
    rib.rotation.z = side * -0.24;
    torso.add(pec, rib);
  }
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), aatroxHeartMat);
  chestCore.position.set(0, 0.18, 0.31);
  chestCore.scale.set(0.68, 1.65, 0.52);
  torso.add(chestCore);

  // Dark-Iron Waist Tassets & Skirt Plates
  for (const side of [-1, 1]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.36), darkIronMat);
    tasset.position.set(side * 0.31, -0.34, 0);
    tasset.rotation.z = side * -0.3;
    torso.add(tasset);
  }

  // Giant Ragged Crimson Demonic Banner Wings (Animated & Expands in R!)
  const aatroxWings = new THREE.Group();
  aatroxWings.position.set(0, 0.32, -0.28);
  torso.add(aatroxWings);

  const buildWingHalf = (side: number) => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.22, 0.05, -0.02);
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.quadraticCurveTo(0.85, 0.95, 1.78, 1.15);
    wingShape.lineTo(1.42, 0.48);
    wingShape.lineTo(1.68, 0.14);
    wingShape.lineTo(1.12, -0.04);
    wingShape.lineTo(1.26, -0.52);
    wingShape.lineTo(0.65, -0.34);
    wingShape.lineTo(0.42, -0.68);
    wingShape.lineTo(0, -0.22);
    const wingGeo = new THREE.ShapeGeometry(wingShape);
    const membrane = new THREE.Mesh(wingGeo, wingMembraneMat);
    membrane.scale.x = side;
    membrane.rotation.y = side * -0.34;
    const boneUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 1.85, 7), darkIronMat);
    boneUpper.position.set(side * 0.72, 0.56, 0.04);
    boneUpper.rotation.set(-0.18, side * -0.28, side * -0.94);
    const wingSpur = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 6), darkIronMat);
    wingSpur.position.set(side * 1.46, 1.02, -0.18);
    wingSpur.rotation.z = side * -0.95;
    wg.add(membrane, boneUpper, wingSpur);
    return wg;
  };
  aatroxWings.add(buildWingHalf(1), buildWingHalf(-1));

  // Sweeping Curved Horned Darkin Helm + Pale Ash Jaw + Glowing Crimson Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.62, 0.04);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.18, 10), bloodFleshMat);
  neck.position.y = -0.06;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.2), ashSkinMat);
  jaw.userData.isSkin = true;
  jaw.position.set(0, 0.03, 0.04);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), darkIronMat);
  skull.position.set(0, 0.14, 0.0);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.14), darkIronMat);
  visor.position.set(0, 0.13, 0.14);
  headGroup.add(neck, jaw, skull, visor);

  const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.026, 0.04), aatroxEyeMat);
  lEye.position.set(0.065, 0.115, 0.195);
  lEye.rotation.z = 0.22;
  const rEye = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.026, 0.04), aatroxEyeMat);
  rEye.position.set(-0.065, 0.115, 0.195);
  rEye.rotation.z = -0.22;
  headGroup.add(lEye, rEye);

  // Iconic Sweeping Curved Dark-Iron Crown Horns
  const hornShape = new THREE.Shape();
  hornShape.moveTo(0, 0);
  hornShape.quadraticCurveTo(0.22, 0.26, 0.24, 0.68);
  hornShape.lineTo(0.11, 0.44);
  hornShape.quadraticCurveTo(0.08, 0.22, -0.02, 0.08);
  const hornGeo = new THREE.ExtrudeGeometry(hornShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  hornGeo.translate(0, 0, -0.027);
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, darkIronMat);
    horn.scale.x = side;
    horn.position.set(side * 0.08, 0.14, 0.02);
    horn.rotation.set(-0.18, side * 0.2, side * 0.16);
    const cheekGuard = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), darkIronMat);
    cheekGuard.position.set(side * 0.13, -0.01, 0.12);
    cheekGuard.rotation.set(0.4, 0, side * 2.4);
    headGroup.add(horn, cheekGuard);
  }

  // Jagged Horned Left Pauldron & Armored Left Gauntlet (+X)
  const leftArm = new THREE.Group();
  leftArm.position.set(0.52, 0.36, 0);
  torso.add(leftArm);

  const lPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), darkIronMat);
  lPauldron.scale.set(1.25, 0.95, 1.15);
  lPauldron.rotation.z = -0.34;
  const lPauldronHorn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 6), darkIronMat);
  lPauldronHorn.position.set(0.18, 0.22, 0);
  lPauldronHorn.rotation.z = -0.58;
  const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), bloodFleshMat);
  lUpper.position.set(0.04, -0.18, 0);
  const leftHand = new THREE.Group();
  leftHand.position.set(0.05, -0.42, 0);
  const lGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.34, 8), darkIronMat);
  lGauntlet.position.y = -0.1;
  const lClaw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 5), darkIronMat);
  lClaw.rotation.x = Math.PI;
  lClaw.position.set(0, -0.32, 0.03);
  leftHand.add(lGauntlet, lClaw);
  leftArm.add(lPauldron, lPauldronHorn, lUpper, leftHand);

  // Right Arm (-X) + Colossal Darkin Greatsword with Blazing Living Heart Hilt!
  const orb = new THREE.Group();
  orb.position.set(0, 0.28, 0);
  torso.add(orb);

  const rPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), darkIronMat);
  rPauldron.scale.set(1.25, 0.95, 1.15);
  rPauldron.position.set(-0.52, 0.08, 0);
  rPauldron.rotation.z = 0.34;
  const rPauldronHorn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.42, 6), darkIronMat);
  rPauldronHorn.position.set(-0.68, 0.26, 0);
  rPauldronHorn.rotation.z = 0.58;
  orb.add(rPauldron, rPauldronHorn);

  const hand = new THREE.Group();
  hand.position.set(-0.52, -0.34, 0.04);
  orb.add(hand);

  const rUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.28, 6, 10), bloodFleshMat);
  rUpper.position.y = 0.16;
  const rGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.105, 0.34, 8), darkIronMat);
  rGauntlet.position.y = -0.06;
  hand.add(rUpper, rGauntlet);

  // Colossal Darkin Greatsword
  const aatroxSword = new THREE.Group();
  aatroxSword.position.set(-0.02, -0.22, 0.08);
  aatroxSword.rotation.set(Math.PI * 0.44, 0, 0.12);
  hand.add(aatroxSword);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.72, 8), darkIronMat);
  hilt.position.y = -0.15;
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), darkIronMat);
  pommel.rotation.x = Math.PI;
  pommel.position.y = -0.58;
  aatroxSword.add(hilt, pommel);

  // Living Molten Heart Core Socket + Curved Thorn Quillons
  const heartGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), aatroxHeartMat);
  heartGem.position.set(0, 0.34, 0);
  heartGem.scale.set(0.85, 1.38, 0.72);
  aatroxSword.add(heartGem);

  const quillonShape = new THREE.Shape();
  quillonShape.moveTo(0.06, 0);
  quillonShape.quadraticCurveTo(0.38, 0.06, 0.34, 0.44);
  quillonShape.lineTo(0.22, 0.24);
  quillonShape.quadraticCurveTo(0.18, 0.1, 0.06, 0.14);
  const quillonGeo = new THREE.ExtrudeGeometry(quillonShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  quillonGeo.translate(0, 0, -0.025);
  const qRight = new THREE.Mesh(quillonGeo, darkIronMat);
  qRight.position.y = 0.24;
  const qLeft = new THREE.Mesh(quillonGeo, darkIronMat);
  qLeft.scale.x = -1;
  qLeft.position.y = 0.24;
  aatroxSword.add(qRight, qLeft);

  // Massive Notched Serrated Darkin Blade + Molten Vein Core
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.16, 0.44);
  bladeShape.lineTo(0.16, 0.44);
  bladeShape.lineTo(0.25, 1.18);
  bladeShape.lineTo(0.15, 1.34);
  bladeShape.lineTo(0.28, 1.98);
  bladeShape.lineTo(0.0, 2.74);
  bladeShape.lineTo(-0.28, 1.98);
  bladeShape.lineTo(-0.15, 1.34);
  bladeShape.lineTo(-0.25, 1.18);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.024);
  const blade = new THREE.Mesh(bladeGeo, aatroxSwordMat);
  blade.castShadow = true;

  const bladeCoreVein = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.78, 0.088), aatroxHeartMat);
  bladeCoreVein.position.y = 1.42;
  aatroxSword.add(blade, bladeCoreVein);

  const sg = new THREE.Group();
  sg.visible = false;
  root.add(sg);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.22, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.24, wireframe: true }),
  );
  shieldMesh.position.y = 1.35;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'aatrox',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    shieldMesh,
    bladeMat: aatroxSwordMat,
    aatroxWings,
    aatroxHeartMat,
    aatroxEyeMat,
    aatroxSwordMat,
  };
}

function buildKaynModel(root: THREE.Group, team: number): ChampRig {
  const isRed = team === 1;
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a48c, roughness: 0.62, metalness: 0.04 });
  const kaynArmorMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x262936 : 0x334155,
    roughness: 0.34,
    metalness: 0.85,
  });
  const kaynArmCorruptMat = new THREE.MeshStandardMaterial({
    color: 0x3b0a12,
    emissive: 0x991b1b,
    emissiveIntensity: 0.45,
    roughness: 0.46,
    metalness: 0.25,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x161421 : 0x131b2e,
    roughness: 0.78,
    metalness: 0.08,
  });
  const kaynHairMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0b1120,
    emissiveIntensity: 0.12,
    roughness: 0.6,
    metalness: 0.1,
  });
  const streakMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const kaynEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 1.55,
    roughness: 0.16,
  });
  const kaynBladeMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
    roughness: 0.22,
    metalness: 0.9,
  });
  const darkShaftMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.38, metalness: 0.82 });

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.36 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Legs & flowing assassin hakama trousers
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.23, 0.95, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.56, 8), clothMat);
    thigh.position.y = -0.26;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.095, 0.44, 8), kaynArmorMat);
    shin.position.y = -0.68;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.34), darkShaftMat);
    boot.position.set(0, -0.89, 0.06);
    leg.add(thigh, shin, boot);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  // Bare muscular torso + waist sash + asymmetric Darkin chest corruption
  const torso = new THREE.Group();
  torso.position.y = 1.24;
  root.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.25, 0.68, 10), skinMat);
  chest.scale.set(1.16, 1, 0.78);
  chest.position.y = 0.22;
  chest.castShadow = true;

  const pecL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.21, 0.14), kaynArmCorruptMat);
  pecL.position.set(0.15, 0.34, 0.2);
  pecL.rotation.z = -0.15;
  const pecR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), skinMat);
  pecR.position.set(-0.15, 0.34, 0.2);
  pecR.rotation.z = 0.12;

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.18, 10), clothMat);
  belt.scale.set(1.1, 1, 0.85);
  belt.position.y = -0.14;
  const medalL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), kaynArmorMat);
  medalL.rotation.z = Math.PI / 2;
  medalL.position.set(0.28, -0.13, 0.12);
  const medalR = medalL.clone();
  medalR.position.x = -0.28;

  const sashFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.06), clothMat);
  sashFront.position.set(0, -0.34, 0.21);
  sashFront.rotation.x = -0.1;
  torso.add(chest, pecL, pecR, belt, medalL, medalR, sashFront);

  // Asymmetric Jagged Gunmetal Pauldron on Left Shoulder (sx = +1)
  const pauldron = new THREE.Group();
  pauldron.position.set(0.46, 0.48, 0.02);
  const pPlate1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.38), kaynArmorMat);
  pPlate1.rotation.z = -0.32;
  const pSpike1 = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.36, 5), kaynArmorMat);
  pSpike1.position.set(0.12, 0.18, -0.02);
  pSpike1.rotation.z = -0.58;
  const pSpike2 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 5), kaynBladeMat);
  pSpike2.position.set(0.22, 0.08, 0.08);
  pSpike2.rotation.z = -0.95;
  pauldron.add(pPlate1, pSpike1, pSpike2);
  torso.add(pauldron);

  // Hidden Shadow Assassin Mantle Cloak (toggled when kaynForm === 'shadow')
  const kaynShadowCloak = new THREE.Group();
  kaynShadowCloak.visible = false;
  kaynShadowCloak.position.set(0, 0.36, -0.22);
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.35,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const mantle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.24), cloakMat);
  const tailL = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 5), cloakMat);
  tailL.position.set(0.22, -0.62, -0.12);
  tailL.rotation.x = 0.25;
  tailL.rotation.z = 0.16;
  const tailR = tailL.clone();
  tailR.position.x = -0.22;
  tailR.rotation.z = -0.16;
  kaynShadowCloak.add(mantle, tailL, tailR);
  torso.add(kaynShadowCloak);

  // Head + Spiked Hair + Electric Blue Lock + Long Braided Ponytail + Darkin Eye
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0.03);
  torso.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 14, 12), skinMat);
  head.scale.set(0.92, 1.06, 0.98);

  // Human Right Eye + Crimson Darkin Left Eye
  const eyeHuman = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.025, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
  );
  eyeHuman.position.set(-0.078, 0.02, 0.205);
  const eyeDarkin = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.045), kaynEyeMat);
  eyeDarkin.position.set(0.078, 0.02, 0.205);

  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.242, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), kaynHairMat);
  hairCrown.position.set(0, 0.04, -0.02);
  const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 5), kaynHairMat);
  spike1.position.set(0, 0.28, 0.02);
  spike1.rotation.x = -0.35;
  const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 5), kaynHairMat);
  spike2.position.set(0.11, 0.24, -0.04);
  spike2.rotation.set(-0.3, 0, -0.42);
  const blueLock = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.26, 5), streakMat);
  blueLock.position.set(-0.12, 0.12, 0.16);
  blueLock.rotation.set(0.42, 0, 0.35);

  // Braided Long Hair Tail (`ponytail` rig ref so it sways smoothly in animate!)
  const ponytail = new THREE.Group();
  ponytail.position.set(-0.06, 0.04, -0.22);
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.42, 7), kaynHairMat);
  b1.position.set(0, -0.18, -0.08);
  b1.rotation.x = 0.45;
  const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.46, 6), kaynHairMat);
  b2.position.set(0, -0.52, -0.22);
  b2.rotation.x = Math.PI + 0.32;
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 10), streakMat);
  tie.position.set(0, -0.36, -0.14);
  ponytail.add(b1, b2, tie);

  // Hidden Rhaast Darkin Horned Crown (toggled visible when kaynForm === 'rhaast')
  const kaynHornGroup = new THREE.Group();
  kaynHornGroup.visible = false;
  const buildHorn = (sx: number) => {
    const h = new THREE.Group();
    const base = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.44, 6), kaynArmorMat);
    base.position.set(sx * 0.22, 0.22, 0.02);
    base.rotation.set(-0.15, 0, -sx * 0.65);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.42, 6), kaynBladeMat);
    tip.position.set(sx * 0.36, 0.46, 0.08);
    tip.rotation.set(0.28, 0, sx * 0.22);
    h.add(base, tip);
    return h;
  };
  kaynHornGroup.add(buildHorn(1), buildHorn(-1));

  headGroup.add(head, eyeHuman, eyeDarkin, hairCrown, spike1, spike2, blueLock, ponytail, kaynHornGroup);

  // Arms: Right Bare Muscular Arm, Left Darkin-Corrupted Clawed Gauntlet
  const leftArm = new THREE.Group();
  leftArm.position.set(0.45, 0.4, 0.02);
  torso.add(leftArm);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.42, 8), kaynArmCorruptMat);
  lUpper.position.y = -0.2;
  const lGauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.36, 8), kaynArmorMat);
  lGauntlet.position.y = -0.52;
  const leftHand = new THREE.Group();
  leftHand.position.set(0, -0.7, 0.04);
  const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 4), kaynBladeMat);
  claw.position.set(0, -0.06, 0.05);
  claw.rotation.x = Math.PI * 0.72;
  leftHand.add(claw);
  leftArm.add(lUpper, lGauntlet, leftHand);

  const orb = new THREE.Group();
  orb.position.set(-0.45, 0.4, 0.02);
  torso.add(orb);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.09, 0.42, 8), skinMat);
  rUpper.position.y = -0.2;
  const rBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.32, 8), kaynArmorMat);
  rBracer.position.y = -0.5;
  const hand = new THREE.Group();
  hand.position.set(0, -0.68, 0.06);
  orb.add(rUpper, rBracer, hand);

  // Living Darkin Scythe (Rhaast) with Giant Crescent Blade & Glowing Crimson Eye
  const scythe = new THREE.Group();
  scythe.position.set(0.06, -0.05, 0.08);
  scythe.rotation.set(Math.PI * 0.46, 0, -0.15);
  hand.add(scythe);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 2.05, 8), darkShaftMat);
  shaft.position.y = 0.48;
  const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 5), kaynArmorMat);
  pommel.position.y = -0.62;
  pommel.rotation.x = Math.PI;
  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.24, 8), kaynArmorMat);
  neckCollar.position.y = 1.48;
  scythe.add(shaft, pommel, neckCollar);

  // Living Unblinking Darkin Eye Orb Embedded at Scythe Socket
  const eyeSocket = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), kaynArmorMat);
  eyeSocket.position.set(0, 1.56, 0);
  const darkinEyeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), kaynEyeMat);
  darkinEyeSphere.position.set(0.075, 1.56, 0);
  const slitIris = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.16, 0.025),
    new THREE.MeshBasicMaterial({ color: 0x090205 }),
  );
  slitIris.position.set(0.18, 1.56, 0);
  scythe.add(eyeSocket, darkinEyeSphere, slitIris);

  // Sculpted Curved Crescent Reaper Blade
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 1.42);
  bladeShape.quadraticCurveTo(0.45, 1.88, 0.96, 1.48);
  bladeShape.quadraticCurveTo(1.26, 1.05, 1.12, 0.28);
  bladeShape.quadraticCurveTo(0.95, 0.85, 0.65, 1.24);
  bladeShape.quadraticCurveTo(0.32, 1.48, 0, 1.26);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.022);
  const reaperBlade = new THREE.Mesh(bladeGeo, kaynBladeMat);
  reaperBlade.castShadow = true;

  const backHorn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 5), kaynArmorMat);
  backHorn.position.set(-0.18, 1.66, 0);
  backHorn.rotation.z = 0.92;
  scythe.add(reaperBlade, backHorn);

  const sg = new THREE.Group();
  sg.visible = false;
  root.add(sg);

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.24, wireframe: true }),
  );
  shieldMesh.position.y = 1.3;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  return {
    kind: 'kayn',
    torso,
    orb,
    headGroup,
    hand,
    sg,
    ponytail,
    leftArm,
    leftHand,
    leftLeg,
    rightLeg,
    shieldMesh,
    bladeMat: kaynBladeMat,
    kaynBladeMat,
    kaynEyeMat,
    kaynHairMat,
    kaynHornGroup,
    kaynShadowCloak,
    kaynArmorMat,
    kaynArmCorruptMat,
  };
}

function applySkinToRig(root: THREE.Group, rig: ChampRig, skin: SkinDef) {
  if (!skin || skin.tag === 'base') return;

  rig.skinAccent = skin.accent3d;
  rig.skinTrim = skin.trim3d;
  rig.skinPrimary = skin.primary3d;
  rig.skinCloak = skin.cloak3d;
  rig.skinTag = skin.tag;
  rig.skinId = skin.id;

  const maps = getSkinPbrMaps(skin);
  const clonedMap = new Map<THREE.Material, THREE.Material>();
  const hairSet = new Set<THREE.Object3D>();
  const cloakSet = new Set<THREE.Object3D>();
  const emissiveMats: THREE.MeshStandardMaterial[] = [];

  if (rig.ponytail) {
    rig.ponytail.traverse(ch => hairSet.add(ch));
  }
  if (rig.scarfTails) {
    rig.scarfTails.traverse(ch => cloakSet.add(ch));
  }

  const hsl = { h: 0, s: 0, l: 0 };
  const isFleshTone = (m: THREE.MeshStandardMaterial, mesh?: THREE.Object3D): boolean => {
    if (mesh?.userData?.isSkin) return true;
    m.color.getHSL(hsl);
    return m.metalness < 0.14 && hsl.s >= 0.14 && hsl.s <= 0.68 && hsl.h <= 0.12 && hsl.l >= 0.44 && hsl.l <= 0.89;
  };

  // Detect hair meshes nested directly inside headGroup (e.g. Garen, Diana, Sylas, Volibear, Yone, Akali)
  if (rig.headGroup) {
    rig.headGroup.traverse(ch => {
      if (!(ch instanceof THREE.Mesh) || !(ch.material instanceof THREE.MeshStandardMaterial)) return;
      if (ch.material.emissiveIntensity >= 0.5) return;
      if (ch.material.metalness >= 0.25) return;
      if (isFleshTone(ch.material, ch)) return;
      // Exclude facial blindfolds/masks on Yone/Akali/Pyke except top/back hair caps, brows, tufts
      if (ch.position.y >= 0.03 || ch.position.z <= -0.01) {
        hairSet.add(ch);
      }
    });
  }

  const skinTintCol = new THREE.Color(skin.skin);
  const needsStylizedSkinTint =
    skin.tag === 'empyrean' ||
    skin.tag === 'darkstar' ||
    skin.tag === 'nightbringer' ||
    skin.tag === 'infernal' ||
    skin.tag === 'project' ||
    skin.tag === 'spirit';

  const isIridescentTheme =
    skin.tag === 'empyrean' ||
    skin.tag === 'kda' ||
    skin.tag === 'starguardian' ||
    skin.tag === 'darkstar' ||
    skin.tag === 'spirit' ||
    skin.tag === 'lunar' ||
    skin.tag === 'winter';

  const upgradePhysical = (src: THREE.MeshStandardMaterial): THREE.MeshPhysicalMaterial => {
    if (src instanceof THREE.MeshPhysicalMaterial) {
      return src.clone();
    }
    const pm = new THREE.MeshPhysicalMaterial({
      color: src.color.clone(),
      roughness: src.roughness,
      metalness: src.metalness,
      emissive: src.emissive.clone(),
      emissiveIntensity: src.emissiveIntensity,
      map: src.map,
      transparent: src.transparent,
      opacity: src.opacity,
      side: src.side,
    });
    return pm;
  };

  const cloneMat = (mat: THREE.Material, mesh: THREE.Mesh): THREE.Material => {
    const existing = clonedMap.get(mat);
    if (existing) return existing;

    if (mat instanceof THREE.MeshStandardMaterial) {
      // 1. Weapons / Blades (with distinct Yone Azakana left blade vs mortal blade!)
      if (mat === rig.bladeMat || mat === rig.leftBladeMat) {
        const pm = upgradePhysical(mat);
        const isYoneDemonBlade = rig.kind === 'yone' && mat === rig.leftBladeMat;
        pm.map = maps.bladeMap;
        pm.bumpMap = maps.bumpMap;
        pm.bumpScale = 0.032;
        pm.roughnessMap = maps.roughnessMap;
        if (isYoneDemonBlade) {
          pm.color.setHex(skin.accent3d).lerp(new THREE.Color(0xffffff), 0.18);
          pm.emissive.setHex(skin.accent3d);
          pm.emissiveIntensity = 1.05;
        } else {
          pm.color.setHex(0xf8fafc).lerp(new THREE.Color(skin.accent3d), 0.42);
          pm.emissive.setHex(skin.accent3d);
          pm.emissiveIntensity = Math.max(0.68, pm.emissiveIntensity);
        }
        pm.metalness = 0.9;
        pm.roughness = 0.14;
        pm.clearcoat = 1.0;
        pm.clearcoatRoughness = 0.07;
        if (isIridescentTheme) {
          pm.iridescence = 0.72;
          pm.iridescenceIOR = 1.35;
        }
        clonedMap.set(mat, pm);
        return pm;
      }

      // 2. Emissive Runes / Eyes / Glowing Accents
      if (mat.emissiveIntensity >= 0.55) {
        const m = mat.clone();
        m.color.setHex(skin.accent3d);
        m.emissive.setHex(skin.accent3d);
        m.emissiveIntensity = Math.max(1.55, m.emissiveIntensity);
        emissiveMats.push(m);
        clonedMap.set(mat, m);
        return m;
      }

      // 3. Hair / Manes / Fur (keep silver temple highlights subtly bright on Darius)
      if (hairSet.has(mesh)) {
        const m = mat.clone();
        mat.color.getHSL(hsl);
        m.map = null;
        if (rig.kind === 'darius' && hsl.l > 0.45 && hsl.s < 0.25) {
          m.color.setHex(skin.trim3d).lerp(new THREE.Color(skin.hair3d), 0.35);
        } else {
          m.color.setHex(skin.hair3d);
        }
        m.roughness = 0.58;
        clonedMap.set(mat, m);
        return m;
      }

      // 4. Flesh tones (preserved for natural skins, lightly stylized for cyber/void/demon skins)
      if (isFleshTone(mat, mesh)) {
        const m = mat.clone();
        if (needsStylizedSkinTint) {
          m.color.lerp(skinTintCol, skin.tag === 'empyrean' || skin.tag === 'darkstar' ? 0.58 : 0.36);
        }
        clonedMap.set(mat, m);
        return m;
      }

      // 5. Flowing Cloaks / Scarves / Banners / Blindfolds -> Physical Silk Sheen + Textile Weave + Bump
      if (cloakSet.has(mesh) || mat === rig.leeBlindfoldMat) {
        const pm = upgradePhysical(mat);
        pm.map = maps.clothMap;
        pm.bumpMap = maps.bumpMap;
        pm.bumpScale = 0.022;
        pm.color.setHex(skin.cloak3d);
        pm.emissive.setHex(skin.accent3d);
        pm.emissiveIntensity = 0.16;
        pm.roughness = 0.72;
        pm.sheen = 0.9;
        pm.sheenRoughness = 0.42;
        pm.sheenColor = new THREE.Color(skin.accent3d);
        if (isIridescentTheme) pm.iridescence = 0.45;
        clonedMap.set(mat, pm);
        return pm;
      }

      mat.color.getHSL(hsl);

      // 6. Metallic Armor Plates & Trim (fixed luminance threshold so dark-steel primaries transform cleanly!)
      if (mat.metalness >= 0.42) {
        const pm = upgradePhysical(mat);
        pm.map = maps.armorMap;
        pm.bumpMap = maps.bumpMap;
        pm.bumpScale = 0.036;
        pm.roughnessMap = maps.roughnessMap;

        const isGoldOrWarmTrim = hsl.h >= 0.06 && hsl.h <= 0.18 && hsl.s >= 0.3;
        if (isGoldOrWarmTrim) {
          pm.color.setHex(skin.trim3d);
          pm.emissive.setHex(skin.trim3d);
          pm.emissiveIntensity = 0.18;
          pm.metalness = 0.92;
          pm.roughness = 0.2;
          pm.clearcoat = 0.85;
        } else if (hsl.l >= 0.21) {
          pm.color.setHex(skin.primary3d);
          pm.emissive.setHex(skin.accent3d);
          pm.emissiveIntensity = 0.08;
          pm.metalness = 0.82;
          pm.roughness = 0.25;
          pm.clearcoat = 0.7;
          pm.clearcoatRoughness = 0.12;
          if (isIridescentTheme) {
            pm.iridescence = 0.65;
            pm.iridescenceIOR = 1.32;
          }
        } else {
          pm.color.setHex(skin.secondary3d);
          pm.metalness = 0.68;
          pm.roughness = 0.4;
          pm.clearcoat = 0.25;
        }
        clonedMap.set(mat, pm);
        return pm;
      }

      // 7. Cloth / Leather / Secondary Non-Metal Surfaces
      const pm = upgradePhysical(mat);
      pm.bumpMap = maps.bumpMap;
      pm.bumpScale = 0.025;
      if (hsl.l < 0.22) {
        pm.map = maps.clothMap;
        pm.color.setHex(skin.secondary3d);
        pm.roughness = 0.66;
      } else if (hsl.l > 0.64 && hsl.s < 0.26) {
        pm.map = maps.armorMap;
        pm.color.setHex(skin.trim3d);
        pm.emissive.setHex(skin.trim3d);
        pm.emissiveIntensity = 0.14;
        pm.metalness = 0.45;
        pm.roughness = 0.34;
        pm.clearcoat = 0.45;
      } else {
        pm.map = maps.clothMap;
        pm.color.setHex(skin.primary3d);
        pm.sheen = 0.65;
        pm.sheenRoughness = 0.5;
        pm.sheenColor = new THREE.Color(skin.trim3d);
      }
      clonedMap.set(mat, pm);
      return pm;
    }

    const m = mat.clone();
    if (m instanceof THREE.MeshBasicMaterial) {
      m.color.setHex(skin.accent3d);
    }
    clonedMap.set(mat, m);
    return m;
  };

  root.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj === rig.shieldMesh) {
      const sm = obj.material;
      if (sm instanceof THREE.MeshBasicMaterial) sm.color.setHex(skin.accent3d);
      return;
    }
    // Keep team-colored ground ring & shadow intact
    if (
      obj.parent === root &&
      obj.position.y <= 0.16 &&
      (obj.geometry instanceof THREE.RingGeometry ||
        obj.geometry instanceof THREE.CircleGeometry ||
        obj.geometry instanceof THREE.TorusGeometry)
    ) {
      return;
    }
    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(mm => cloneMat(mm, obj));
    } else if (obj.material) {
      obj.material = cloneMat(obj.material, obj);
    }
  });

  if (rig.bladeMat && clonedMap.has(rig.bladeMat)) {
    rig.bladeMat = clonedMap.get(rig.bladeMat) as THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  }
  if (rig.leftBladeMat && clonedMap.has(rig.leftBladeMat)) {
    rig.leftBladeMat = clonedMap.get(rig.leftBladeMat) as THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  }
  if (rig.q3Aura) {
    rig.q3Aura.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshBasicMaterial) {
        ch.material.color.setHex(skin.accent3d);
      }
    });
  }
  if (rig.dianaWOrbs) {
    rig.dianaWOrbs.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        ch.material.color.setHex(skin.accent3d);
        ch.material.emissive.setHex(skin.accent3d);
      }
    });
  }
  if (rig.voliIceSpikes) {
    rig.voliIceSpikes.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        ch.material.color.setHex(skin.trim3d);
        ch.material.emissive.setHex(skin.accent3d);
        ch.material.emissiveIntensity = 0.95;
      }
    });
  }
  if (rig.voliClawGlowMats) {
    rig.voliClawGlowMats = rig.voliClawGlowMats.map(cm => (clonedMap.get(cm) as THREE.MeshStandardMaterial) ?? cm);
  }

  if (rig.kind === 'zac' && rig.zacSlimeMats) {
    const newSlimeMats: THREE.MeshPhysicalMaterial[] = [];
    rig.zacSlimeMats.forEach((sm, idx) => {
      const upgraded = (clonedMap.get(sm) as THREE.MeshPhysicalMaterial) ?? sm;
      upgraded.color.setHex(idx === 0 ? skin.primary3d : skin.secondary3d);
      upgraded.emissive.setHex(idx === 0 ? skin.cloak3d : skin.accent3d);
      upgraded.emissiveIntensity = idx === 0 ? 0.42 : 0.55;
      upgraded.roughness = 0.1;
      upgraded.clearcoat = 1.0;
      upgraded.clearcoatRoughness = 0.04;
      upgraded.transmission = idx === 0 ? 0.34 : 0.16;
      upgraded.thickness = 1.1;
      upgraded.ior = 1.38;
      upgraded.iridescence = skin.tag === 'empyrean' ? 1.0 : 0.35;
      upgraded.bumpMap = maps.bumpMap;
      upgraded.bumpScale = 0.028;
      upgraded.needsUpdate = true;
      newSlimeMats.push(upgraded);
    });
    rig.zacSlimeMats = newSlimeMats;
  }

  if (rig.hecEFlame) {
    rig.hecEFlame.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshBasicMaterial) {
        ch.material.color.setHex(skin.accent3d);
      }
    });
  }
  if (rig.panthPlumeGroup) {
    rig.panthPlumeGroup.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        ch.material.color.setHex(skin.hair3d);
        ch.material.emissive.setHex(skin.hair3d);
        ch.material.emissiveIntensity = 0.9;
      }
    });
  }
  if (rig.panthShieldCoreMat && clonedMap.has(rig.panthShieldCoreMat)) {
    rig.panthShieldCoreMat = clonedMap.get(rig.panthShieldCoreMat) as THREE.MeshStandardMaterial;
  }
  if (rig.panthEShieldWall) {
    let idx = 0;
    rig.panthEShieldWall.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshBasicMaterial) {
        ch.material.color.setHex(idx === 0 ? skin.accent3d : skin.trim3d);
        idx++;
      }
    });
  }
  if (rig.settRightFistMat && clonedMap.has(rig.settRightFistMat)) {
    rig.settRightFistMat = clonedMap.get(rig.settRightFistMat) as THREE.MeshStandardMaterial;
  }
  if (rig.settLeftFistMat && clonedMap.has(rig.settLeftFistMat)) {
    rig.settLeftFistMat = clonedMap.get(rig.settLeftFistMat) as THREE.MeshStandardMaterial;
  }
  if (rig.settHairGlowMat && clonedMap.has(rig.settHairGlowMat)) {
    rig.settHairGlowMat = clonedMap.get(rig.settHairGlowMat) as THREE.MeshStandardMaterial;
  }
  if (rig.settRightFistGlow && rig.settRightFistGlow.material instanceof THREE.MeshBasicMaterial) {
    rig.settRightFistGlow.material.color.setHex(skin.accent3d);
  }
  if (rig.settLeftFistGlow && rig.settLeftFistGlow.material instanceof THREE.MeshBasicMaterial) {
    rig.settLeftFistGlow.material.color.setHex(skin.trim3d);
  }
  if (rig.yiBladeGlowMat && clonedMap.has(rig.yiBladeGlowMat)) {
    rig.yiBladeGlowMat = clonedMap.get(rig.yiBladeGlowMat) as THREE.MeshStandardMaterial;
  }
  if (rig.yiGoggleMats) {
    rig.yiGoggleMats = rig.yiGoggleMats.map(gm => {
      const m = (clonedMap.get(gm) as THREE.MeshStandardMaterial) ?? gm;
      m.color.setHex(skin.accent3d);
      m.emissive.setHex(skin.accent3d);
      return m;
    });
  }
  if (rig.yiSwordAura && rig.yiSwordAura.material instanceof THREE.MeshBasicMaterial) {
    rig.yiSwordAura.material.color.setHex(skin.trim3d);
  }
  if (rig.yiMeditateAura) {
    let idx = 0;
    rig.yiMeditateAura.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshBasicMaterial) {
        ch.material.color.setHex(idx === 0 ? skin.accent3d : skin.trim3d);
        idx++;
      }
    });
  }
  if (rig.leeFistAuras) {
    for (const fa of rig.leeFistAuras) {
      if (fa.material instanceof THREE.MeshBasicMaterial) {
        fa.material.color.setHex(skin.accent3d);
      }
    }
  }
  if (rig.viegoHeartMat && clonedMap.has(rig.viegoHeartMat)) {
    rig.viegoHeartMat = clonedMap.get(rig.viegoHeartMat) as THREE.MeshStandardMaterial;
  }
  if (rig.viegoBladeAura && rig.viegoBladeAura.material instanceof THREE.MeshBasicMaterial) {
    rig.viegoBladeAura.material.color.setHex(skin.accent3d);
  }
  if (rig.viegoPossessAura && rig.viegoPossessAura.material instanceof THREE.MeshBasicMaterial) {
    rig.viegoPossessAura.material.color.setHex(skin.accent3d);
  }
  if (rig.viegoCrown) {
    rig.viegoCrown.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial) {
        ch.material.color.setHex(skin.trim3d);
        ch.material.emissive.setHex(skin.accent3d);
      }
    });
  }
  if (rig.xinSpearGlowMat && clonedMap.has(rig.xinSpearGlowMat)) {
    rig.xinSpearGlowMat = clonedMap.get(rig.xinSpearGlowMat) as THREE.MeshStandardMaterial;
  }
  if (rig.xinGemMat && clonedMap.has(rig.xinGemMat)) {
    rig.xinGemMat = clonedMap.get(rig.xinGemMat) as THREE.MeshStandardMaterial;
  }
  if (rig.aatroxHeartMat && clonedMap.has(rig.aatroxHeartMat)) {
    rig.aatroxHeartMat = clonedMap.get(rig.aatroxHeartMat) as THREE.MeshStandardMaterial;
  }
  if (rig.aatroxEyeMat && clonedMap.has(rig.aatroxEyeMat)) {
    rig.aatroxEyeMat = clonedMap.get(rig.aatroxEyeMat) as THREE.MeshStandardMaterial;
  }
  if (rig.aatroxSwordMat && clonedMap.has(rig.aatroxSwordMat)) {
    rig.aatroxSwordMat = clonedMap.get(rig.aatroxSwordMat) as THREE.MeshStandardMaterial;
  }
  if (rig.aatroxWings) {
    rig.aatroxWings.traverse(ch => {
      if (ch instanceof THREE.Mesh && ch.material instanceof THREE.MeshStandardMaterial && ch.material.transparent) {
        ch.material.color.setHex(skin.cloak3d);
        ch.material.emissive.setHex(skin.accent3d);
      }
    });
  }
  if (rig.kaynBladeMat && clonedMap.has(rig.kaynBladeMat)) {
    rig.kaynBladeMat = clonedMap.get(rig.kaynBladeMat) as THREE.MeshStandardMaterial;
  }
  if (rig.kaynEyeMat && clonedMap.has(rig.kaynEyeMat)) {
    rig.kaynEyeMat = clonedMap.get(rig.kaynEyeMat) as THREE.MeshStandardMaterial;
  }
  if (rig.kaynHairMat && clonedMap.has(rig.kaynHairMat)) {
    rig.kaynHairMat = clonedMap.get(rig.kaynHairMat) as THREE.MeshStandardMaterial;
  }
  if (rig.kaynArmorMat && clonedMap.has(rig.kaynArmorMat)) {
    rig.kaynArmorMat = clonedMap.get(rig.kaynArmorMat) as THREE.MeshStandardMaterial;
  }
  if (rig.kaynArmCorruptMat && clonedMap.has(rig.kaynArmCorruptMat)) {
    rig.kaynArmCorruptMat = clonedMap.get(rig.kaynArmCorruptMat) as THREE.MeshStandardMaterial;
  }

  rig.skinEmissiveMats = emissiveMats;
  attachSkinAccessories(root, rig, skin);
}

export function buildChampionModel(root: THREE.Group, team: number, id: ChampId, skin?: SkinDef): ChampRig {
  const rig =
    id === 'yasuo'
      ? buildYasuoModel(root, team)
      : id === 'yone'
        ? buildYoneModel(root, team)
        : id === 'diana'
          ? buildDianaModel(root, team)
          : id === 'pyke'
            ? buildPykeModel(root, team)
            : id === 'akali'
              ? buildAkaliModel(root, team)
              : id === 'mordekaiser'
                ? buildMordekaiserModel(root, team)
                : id === 'sylas'
                  ? buildSylasModel(root, team)
                  : id === 'volibear'
                    ? buildVolibearModel(root, team)
                    : id === 'zac'
                      ? buildZacModel(root, team)
                      : id === 'hecarim'
                        ? buildHecarimModel(root, team)
                        : id === 'darius'
                          ? buildDariusModel(root, team)
                          : id === 'pantheon'
                            ? buildPantheonModel(root, team)
                            : id === 'sett'
                              ? buildSettModel(root, team)
                              : id === 'missfortune'
                                ? buildMissFortuneModel(root, team)
                                : id === 'leblanc'
                                  ? buildLeblancModel(root, team)
                                  : id === 'lucian'
                                    ? buildLucianModel(root, team)
                                    : id === 'masteryi'
                                      ? buildMasterYiModel(root, team)
                                      : id === 'leesin'
                                        ? buildLeeSinModel(root, team)
                                        : id === 'viego'
                                          ? buildViegoModel(root, team)
                                          : id === 'blitzcrank'
                                            ? buildBlitzcrankModel(root, team)
                                            : id === 'xinzhao'
                                              ? buildXinZhaoModel(root, team)
                                              : id === 'aatrox'
                                                ? buildAatroxModel(root, team)
                                                : id === 'kayn'
                                                  ? buildKaynModel(root, team)
                                                  : buildGarenModel(root, team);
  if (skin && skin.tag !== 'base') {
    applySkinToRig(root, rig, skin);
  }
  return rig;
}

export function buildTowerModel(
  root: THREE.Group,
  team: number,
  isNexus: boolean,
): { crystal: THREE.Object3D; ring?: THREE.Object3D } {
  const isRed = team === 1;
  const stoneMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x2c242c : 0x7d8392,
    roughness: 0.78,
    metalness: 0.14,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x1a141c : 0x464e60,
    roughness: 0.82,
    metalness: 0.18,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: isRed ? 0xb47b3a : 0xe0bc5b,
    roughness: 0.28,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const glowHex = isRed ? 0xff3b3b : 0x38bdf8;
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: isRed ? 0xff4d4d : 0x60a5fa,
    emissive: glowHex,
    emissiveIntensity: 1.55,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 0.9,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.6,
    roughness: 0.25,
  });

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  if (isNexus) {
    // LoL NEXUS: Tiered octagonal citadel dais, 4 curved converging pylons, massive faceted crystal & dual halo rings
    const dais1 = addMesh(new THREE.CylinderGeometry(3.4, 3.85, 0.65, 8), darkStoneMat, 0, 0.32, 0);
    dais1.rotation.y = Math.PI / 8;
    addMesh(new THREE.CylinderGeometry(2.65, 3.2, 0.7, 8), stoneMat, 0, 0.95, 0);
    addMesh(new THREE.CylinderGeometry(1.6, 2.2, 0.55, 8), trimMat, 0, 1.5, 0);

    // Glowing arcane conduit ring around dais
    addMesh(new THREE.TorusGeometry(2.95, 0.09, 6, 32), runeMat, 0, 0.7, 0, Math.PI / 2);

    // 4 Swept Nexus Pylon Buttresses
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const pylon = new THREE.Group();
      pylon.rotation.y = ang;
      const baseP = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 0.95), stoneMat);
      baseP.position.set(0, 1.85, 2.45);
      baseP.rotation.x = 0.22;
      baseP.castShadow = true;
      const capP = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.65, 4), trimMat);
      capP.position.set(0, 3.25, 1.98);
      capP.rotation.x = 0.45;
      capP.castShadow = true;
      const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 0.14), runeMat);
      runeStrip.position.set(0, 2.1, 2.02);
      runeStrip.rotation.x = 0.22;
      pylon.add(baseP, capP, runeStrip);
      root.add(pylon);
    }

    // Massive levitating Nexus Crystal
    const crystal = new THREE.Group();
    crystal.position.set(0, 4.15, 0);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), crystalMat);
    core.scale.set(0.88, 1.32, 0.88);
    core.castShadow = true;
    crystal.add(core);
    root.add(crystal);

    // Orbiting dual arcane halo rings
    const ring = new THREE.Group();
    ring.position.set(0, 4.15, 0);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.08, 6, 28), trimMat);
    r1.rotation.x = 1.1;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.06, 6, 24), runeMat);
    r2.rotation.y = 0.8;
    r2.rotation.x = -0.7;
    ring.add(r1, r2);
    root.add(ring);

    return { crystal, ring };
  }

  // LoL OUTER/INNER TURRET: Carved octagonal stone plinth, tapered tower column, twin winged buttresses & glowing turret crystal
  addMesh(new THREE.CylinderGeometry(1.75, 2.05, 0.55, 8), darkStoneMat, 0, 0.28, 0);
  addMesh(new THREE.CylinderGeometry(1.38, 1.68, 0.55, 8), trimMat, 0, 0.78, 0);

  // Main carved obelisk shaft
  addMesh(new THREE.CylinderGeometry(1.05, 1.32, 2.55, 8), stoneMat, 0, 2.25, 0);

  // Vertical glowing rune strips on 4 sides
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const strip = addMesh(
      new THREE.BoxGeometry(0.14, 1.85, 0.14),
      runeMat,
      Math.sin(a) * 1.14,
      2.25,
      Math.cos(a) * 1.14,
      0,
      a,
      0,
    );
    strip.castShadow = false;
  }

  // Upper turret crown platform
  addMesh(new THREE.CylinderGeometry(1.42, 1.08, 0.65, 8), darkStoneMat, 0, 3.8, 0);
  addMesh(new THREE.TorusGeometry(1.38, 0.085, 6, 16), trimMat, 0, 4.08, 0, Math.PI / 2);

  // Twin iconic LoL winged/horned upper buttresses flanking the floating turret crystal
  for (const sx of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(sx * 1.18, 4.25, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 0.62), stoneMat);
    arm.position.set(sx * 0.16, 0.62, 0);
    arm.rotation.z = sx * (isRed ? -0.18 : 0.22);
    arm.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), trimMat);
    tip.position.set(sx * 0.3, 1.65, 0);
    tip.rotation.z = sx * (isRed ? -0.26 : 0.12);
    tip.castShadow = true;
    wing.add(arm, tip);
    root.add(wing);
  }

  // Floating rotating Turret Crystal
  const crystal = new THREE.Group();
  crystal.position.set(0, 5.18, 0);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), crystalMat);
  gem.scale.set(0.85, 1.38, 0.85);
  gem.castShadow = true;
  crystal.add(gem);
  root.add(crystal);

  // Rotating arcane ring beneath crystal
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 6, 20), runeMat);
  ring.position.set(0, 4.42, 0);
  ring.rotation.x = Math.PI / 2;
  root.add(ring);

  return { crystal, ring };
}

export function buildInhibitorModel(
  root: THREE.Group,
  team: number,
): { crystal: THREE.Object3D; ring?: THREE.Object3D } {
  const isRed = team === 1;
  const stoneMat = new THREE.MeshStandardMaterial({
    color: isRed ? 0x2c242c : 0x6f7788,
    roughness: 0.78,
    metalness: 0.16,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: isRed ? 0xc2833c : 0xe0bc5b,
    roughness: 0.26,
    metalness: 0.88,
    clearcoat: 0.35,
  });
  const glowHex = isRed ? 0xff4040 : 0x38bdf8;
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: isRed ? 0xff5a5a : 0x60a5fa,
    emissive: glowHex,
    emissiveIntensity: 1.65,
    roughness: 0.12,
    metalness: 0.2,
    clearcoat: 0.9,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.5,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 0.45, 8), stoneMat);
  base.position.y = 0.22;
  base.receiveShadow = base.castShadow = true;
  root.add(base);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.1, 6, 24), trimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  root.add(rim);

  const floorGlow = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.85, 24), runeMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = 0.46;
  root.add(floorGlow);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const claw = new THREE.Group();
    claw.rotation.y = a;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.65, 0.52), stoneMat);
    post.position.set(0, 1.08, 1.72);
    post.rotation.x = 0.32;
    post.castShadow = true;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 4), trimMat);
    tip.position.set(0, 1.98, 1.38);
    tip.rotation.x = 0.65;
    tip.castShadow = true;
    claw.add(post, tip);
    root.add(claw);
  }

  const crystal = new THREE.Group();
  crystal.position.y = 1.95;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), crystalMat);
  gem.scale.set(0.9, 1.25, 0.9);
  gem.castShadow = true;
  crystal.add(gem);
  root.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.055, 6, 22), runeMat);
  ring.position.y = 1.95;
  ring.rotation.x = Math.PI / 2;
  root.add(ring);

  return { crystal, ring };
}

export interface MinionRig {
  kind: number;
  body: THREE.Group;
  weaponPivot?: THREE.Group;
  wheels?: THREE.Group[];
  barrel?: THREE.Group;
  orb?: THREE.Mesh;
}

export interface MonsterRig {
  coreOrb?: THREE.Object3D;
  body?: THREE.Group;
  limbs?: THREE.Object3D[];
  leftWing?: THREE.Group;
  rightWing?: THREE.Group;
  jaw?: THREE.Group;
  dragonMats?: {
    primary: THREE.MeshStandardMaterial;
    wing: THREE.MeshStandardMaterial;
    belly: THREE.MeshStandardMaterial;
    glow: THREE.MeshStandardMaterial;
    auraRing?: THREE.MeshBasicMaterial;
  };
}

interface TeamMinionMats {
  cloak: THREE.MeshStandardMaterial;
  cloakDark: THREE.MeshStandardMaterial;
  gold: THREE.MeshPhysicalMaterial;
  steel: THREE.MeshPhysicalMaterial;
  darkFace: THREE.MeshStandardMaterial;
  eye: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  orb: THREE.MeshStandardMaterial;
  bronze: THREE.MeshPhysicalMaterial;
}

const minionMatCache: Record<number, TeamMinionMats> = {};

function getMinionMaterials(team: number): TeamMinionMats {
  if (minionMatCache[team]) return minionMatCache[team];
  const isRed = team === 1;
  const primaryHex = isRed ? '#b82522' : '#2154c4';
  const darkHex = isRed ? '#6c1315' : '#132d6b';
  const trimHex = isRed ? '#d49a3a' : '#e0b850';

  const cloakTex = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = primaryHex;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = darkHex;
    for (let y = 0; y < s; y += 16) {
      ctx.fillRect(0, y, s, 3);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let x = 0; x < s; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, s - 14, s, 14);
  });

  const eyeCol = isRed ? 0xff9a2e : 0x4ae4ff;
  const orbCol = isRed ? 0xff4d2a : 0x38bdf8;

  const mats: TeamMinionMats = {
    cloak: new THREE.MeshStandardMaterial({
      map: cloakTex,
      roughness: 0.78,
      metalness: 0.08,
    }),
    cloakDark: new THREE.MeshStandardMaterial({
      color: isRed ? 0x5c1114 : 0x12295c,
      roughness: 0.85,
      metalness: 0.06,
    }),
    gold: new THREE.MeshPhysicalMaterial({
      color: isRed ? 0xc88a32 : 0xdcb44c,
      roughness: 0.28,
      metalness: 0.88,
      clearcoat: 0.3,
    }),
    steel: new THREE.MeshPhysicalMaterial({
      color: 0x9aa6b8,
      roughness: 0.25,
      metalness: 0.88,
    }),
    darkFace: new THREE.MeshStandardMaterial({
      color: 0x090b12,
      roughness: 0.96,
      metalness: 0.0,
    }),
    eye: new THREE.MeshStandardMaterial({
      color: eyeCol,
      emissive: eyeCol,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x5e3b20,
      roughness: 0.85,
      metalness: 0.05,
    }),
    orb: new THREE.MeshStandardMaterial({
      color: orbCol,
      emissive: orbCol,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.1,
    }),
    bronze: new THREE.MeshPhysicalMaterial({
      color: isRed ? 0x614438 : 0x4c586c,
      roughness: 0.34,
      metalness: 0.86,
      clearcoat: 0.25,
    }),
  };
  minionMatCache[team] = mats;
  return mats;
}

function addMinionShadowAndRing(root: THREE.Group, team: number, r = 0.62) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(r, 18),
    new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.84, r * 0.96, 20),
    new THREE.MeshBasicMaterial({
      color: TC[team],
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  root.add(ring);
}

function buildHoodedHead(mats: TeamMinionMats, bentWizardTip = false): THREE.Group {
  const head = new THREE.Group();

  // Dark shadowed void inside hood
  const faceVoid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mats.darkFace);
  faceVoid.scale.set(0.95, 0.95, 0.88);
  head.add(faceVoid);

  // Two bright glowing eyes peeking from darkness
  const eyeGeo = new THREE.BoxGeometry(0.085, 0.048, 0.05);
  const eyeL = new THREE.Mesh(eyeGeo, mats.eye);
  eyeL.position.set(-0.085, 0.02, 0.21);
  eyeL.rotation.z = 0.18;
  const eyeR = new THREE.Mesh(eyeGeo, mats.eye);
  eyeR.position.set(0.085, 0.02, 0.21);
  eyeR.rotation.z = -0.18;
  head.add(eyeL, eyeR);

  // Hood cowl wrapping back & top
  const cowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 12, 10, -Math.PI * 0.15, Math.PI * 1.3, 0, Math.PI * 0.85),
    mats.cloak,
  );
  cowl.rotation.y = Math.PI * 0.5;
  cowl.rotation.z = 0.22;
  cowl.castShadow = true;
  head.add(cowl);

  // Hood gold brim arch
  const brim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.032, 6, 14, Math.PI * 1.35), mats.gold);
  brim.position.set(0, 0.02, 0.08);
  brim.rotation.z = -0.2;
  head.add(brim);

  // Pointed curved wizard-like hood peak
  const peakBase = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.44, 9), mats.cloak);
  peakBase.position.set(0, 0.3, -0.08);
  peakBase.rotation.x = -0.45;
  peakBase.castShadow = true;
  head.add(peakBase);

  if (bentWizardTip) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), mats.cloakDark);
    tip.position.set(0, 0.48, -0.32);
    tip.rotation.x = -1.25;
    tip.castShadow = true;
    head.add(tip);
  } else {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.14), mats.gold);
    crest.position.set(0, 0.3, -0.02);
    crest.rotation.x = -0.35;
    head.add(crest);
  }

  return head;
}

export function buildMinionModel(root: THREE.Group, team: number, kind: number): MinionRig {
  const mats = getMinionMaterials(team);
  const body = new THREE.Group();
  root.add(body);

  if (kind === 0) {
    // MELEE MINION: Hooded warrior with layered pauldrons, kite shield, and spiked halberd
    addMinionShadowAndRing(root, team, 0.62);

    // Boots
    const bootGeo = new THREE.BoxGeometry(0.16, 0.14, 0.26);
    const bootL = new THREE.Mesh(bootGeo, mats.cloakDark);
    bootL.position.set(-0.15, 0.08, 0.04);
    const bootR = new THREE.Mesh(bootGeo, mats.cloakDark);
    bootR.position.set(0.15, 0.08, 0.04);
    body.add(bootL, bootR);

    // Armored tunic skirt
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.72, 10), mats.cloak);
    robe.position.y = 0.5;
    robe.castShadow = true;
    body.add(robe);

    // Gold chest collar & belt
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 10), mats.gold);
    belt.position.y = 0.56;
    body.add(belt);

    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.22, 10), mats.cloakDark);
    mantle.position.y = 0.82;
    body.add(mantle);

    // Shoulder pauldrons with gold trim
    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), mats.gold);
      pauldron.position.set(sx * 0.35, 0.88, 0);
      pauldron.rotation.z = sx * -0.4;
      pauldron.castShadow = true;
      body.add(pauldron);
    }

    // Hooded Head
    const head = buildHoodedHead(mats, false);
    head.position.set(0, 1.12, 0.03);
    body.add(head);

    // Left Arm + Ornate Kite Shield
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(-0.42, 0.68, 0.16);
    shieldGroup.rotation.y = 0.35;
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.22, 0.28);
    shieldShape.lineTo(0.22, 0.28);
    shieldShape.lineTo(0.24, -0.05);
    shieldShape.lineTo(0, -0.34);
    shieldShape.lineTo(-0.24, -0.05);
    shieldShape.closePath();
    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    const shieldBase = new THREE.Mesh(shieldGeo, mats.cloakDark);
    shieldBase.castShadow = true;
    const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.09), mats.gold);
    shieldRim.position.set(0, 0.22, 0.03);
    const shieldBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mats.gold);
    shieldBoss.position.set(0, 0.02, 0.08);
    shieldGroup.add(shieldBase, shieldRim, shieldBoss);
    body.add(shieldGroup);

    // Right Arm + Spiked Halberd/Axe
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.4, 0.78, 0.08);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6), mats.wood);
    shaft.position.set(0, 0.25, 0.22);
    shaft.rotation.x = 0.35;
    shaft.castShadow = true;
    const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.28), mats.steel);
    axeHead.position.set(0, 0.78, 0.44);
    axeHead.rotation.x = 0.35;
    axeHead.castShadow = true;
    const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 4), mats.gold);
    spearTip.position.set(0, 0.98, 0.48);
    spearTip.rotation.x = 0.35;
    weaponPivot.add(shaft, axeHead, spearTip);
    body.add(weaponPivot);

    return { kind, body, weaponPivot };
  }

  if (kind === 1) {
    // CASTER MINION: Bent-tip sorcerer hood, flowing robe, crystal arcane staff
    addMinionShadowAndRing(root, team, 0.58);

    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.45, 0.86, 10), mats.cloak);
    robe.position.y = 0.45;
    robe.castShadow = true;
    body.add(robe);

    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.24, 10), mats.cloakDark);
    shawl.position.y = 0.84;
    body.add(shawl);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 6, 14), mats.gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.92;
    body.add(collar);

    const head = buildHoodedHead(mats, true);
    head.position.set(0, 1.15, 0.03);
    body.add(head);

    // Staff & Glowing Orb
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.38, 0.72, 0.14);

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 1.65, 6), mats.wood);
    staff.position.set(0, 0.35, 0.12);
    staff.rotation.x = 0.22;
    staff.castShadow = true;
    weaponPivot.add(staff);

    // Ornate gold cradle prongs at top of staff
    const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 6, 12, Math.PI * 1.3), mats.gold);
    cradle.position.set(0, 1.24, 0.3);
    cradle.rotation.z = -Math.PI * 0.15;
    weaponPivot.add(cradle);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 1), mats.orb);
    orb.position.set(0, 1.26, 0.3);
    weaponPivot.add(orb);

    body.add(weaponPivot);
    return { kind, body, weaponPivot, orb };
  }

  if (kind === 3) {
    // SUPER MINION: Towering armored colossus with winged pauldrons, glowing visor, chest core & twin siege gauntlets
    addMinionShadowAndRing(root, team, 1.05);
    body.scale.setScalar(1.32);

    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.28), mats.bronze);
    legL.position.set(-0.22, 0.21, 0);
    const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.28), mats.bronze);
    legR.position.set(0.22, 0.21, 0);
    body.add(legL, legR);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.36, 0.82, 8), mats.cloak);
    torso.position.y = 0.82;
    torso.castShadow = true;
    body.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.5, 0.56), mats.bronze);
    chestPlate.position.set(0, 0.92, 0.04);
    chestPlate.castShadow = true;
    body.add(chestPlate);

    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.orb);
    coreOrb.position.set(0, 0.92, 0.33);
    body.add(coreOrb);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 5), mats.gold);
      pauldron.position.set(sx * 0.55, 1.18, 0);
      pauldron.rotation.z = sx * -0.85;
      pauldron.castShadow = true;
      body.add(pauldron);
    }

    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.38, 8), mats.bronze);
    helm.position.set(0, 1.38, 0.04);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.1), mats.eye);
    visor.position.set(0, 1.38, 0.26);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 4), mats.gold);
    horn.position.set(0, 1.68, 0.04);
    body.add(helm, visor, horn);

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0, 0.92, 0.16);
    for (const sx of [-1, 1]) {
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.42), mats.steel);
      fist.position.set(sx * 0.62, -0.05, 0.28);
      fist.castShadow = true;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.48, 4), mats.gold);
      blade.rotation.x = Math.PI / 2;
      blade.position.set(sx * 0.62, -0.05, 0.64);
      weaponPivot.add(fist, blade);
    }
    body.add(weaponPivot);
    return { kind, body, weaponPivot, orb: coreOrb };
  }

  // CANNON (SIEGE) MINION: Wheeled Siege Carriage + Bronze Barrel + Mini Gunner
  addMinionShadowAndRing(root, team, 0.96);

  // Wooden chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.32, 1.36), mats.wood);
  chassis.position.set(0, 0.42, 0);
  chassis.castShadow = true;
  body.add(chassis);

  // Iron & gold side armor rails
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.22), mats.cloakDark);
    rail.position.set(sx * 0.45, 0.56, 0.02);
    rail.castShadow = true;
    body.add(rail);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.24), mats.gold);
    trim.position.set(sx * 0.45, 0.74, 0.02);
    body.add(trim);
  }

  // Front armored battering shield crest
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.12), mats.cloak);
  frontPlate.position.set(0, 0.56, 0.7);
  frontPlate.rotation.x = -0.22;
  frontPlate.castShadow = true;
  body.add(frontPlate);

  const frontCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mats.gold);
  frontCrest.scale.set(1.2, 1.2, 0.45);
  frontCrest.position.set(0, 0.58, 0.77);
  body.add(frontCrest);

  // 4 Spoked Siege Wheels
  const wheels: THREE.Group[] = [];
  const wheelOffsets: [number, number][] = [
    [-0.54, 0.44],
    [0.54, 0.44],
    [-0.54, -0.44],
    [0.54, -0.44],
  ];
  wheelOffsets.forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.28, wz);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 16), mats.steel);
    rim.rotation.y = Math.PI / 2;
    rim.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 8), mats.gold);
    hub.rotation.z = Math.PI / 2;
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.05), mats.wood);
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.44), mats.wood);
    wg.add(rim, hub, sp1, sp2);
    body.add(wg);
    wheels.push(wg);
  });

  // Heavy Sculpted Cannon Barrel (LatheGeometry)
  const barrel = new THREE.Group();
  barrel.position.set(0, 0.78, 0.05);
  const barrelPts = [
    new THREE.Vector2(0, -0.58),
    new THREE.Vector2(0.24, -0.56),
    new THREE.Vector2(0.26, -0.15),
    new THREE.Vector2(0.21, 0.35),
    new THREE.Vector2(0.26, 0.62),
    new THREE.Vector2(0.19, 0.66),
    new THREE.Vector2(0.14, 0.52),
    new THREE.Vector2(0, 0.52),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelPts, 14);
  barrelGeo.rotateX(Math.PI / 2);
  const barrelMesh = new THREE.Mesh(barrelGeo, mats.bronze);
  barrelMesh.rotation.x = -0.18;
  barrelMesh.castShadow = true;
  barrel.add(barrelMesh);

  const coreBand = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 6, 16), mats.orb);
  coreBand.position.set(0, 0.02, 0.05);
  coreBand.rotation.x = -0.18;
  barrel.add(coreBand);

  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.038, 6, 16), mats.gold);
  muzzleRing.position.set(0, 0.11, 0.56);
  muzzleRing.rotation.x = -0.18;
  barrel.add(muzzleRing);
  body.add(barrel);

  // Cute Mini Gunner standing on back platform
  const gunner = new THREE.Group();
  gunner.position.set(0, 0.62, -0.52);
  const gRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.44, 8), mats.cloak);
  gRobe.position.y = 0.22;
  const gHead = buildHoodedHead(mats, false);
  gHead.scale.setScalar(0.75);
  gHead.position.set(0, 0.56, 0);
  gunner.add(gRobe, gHead);
  body.add(gunner);

  return { kind, body, wheels, barrel };
}

let monsterTextures: {
  mossStone: THREE.CanvasTexture;
  toadSkin: THREE.CanvasTexture;
  crabShell: THREE.CanvasTexture;
  wolfFur: THREE.CanvasTexture;
  magmaBark: THREE.CanvasTexture;
  crimsonFeathers: THREE.CanvasTexture;
  krugRock: THREE.CanvasTexture;
  dragonScale: THREE.CanvasTexture;
} | null = null;

function getMonsterTextures() {
  if (monsterTextures) return monsterTextures;

  const mossStone = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#5a665a';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#414f41' : i % 3 === 1 ? '#6e7b6a' : '#4a6b3d';
      ctx.fillRect(Math.random() * s, Math.random() * s, 4 + Math.random() * 10, 4 + Math.random() * 8);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.22, 0, Math.PI * 1.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.5, s * 0.5, s * 0.1, 0.4, Math.PI * 1.9);
    ctx.stroke();
  });

  const toadSkin = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#6c4724';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#503418' : '#7f5b2d';
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, 3 + Math.random() * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const crabShell = makeCanvasTex(128, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#1a5a52');
    grad.addColorStop(0.75, '#2b8a7a');
    grad.addColorStop(1, '#a3e635');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.35)';
    ctx.lineWidth = 3;
    for (let y = 16; y < s; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
  });

  const wolfFur = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#292d3b';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(130, 140, 175, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 200; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 8, y + 10);
      ctx.stroke();
    }
  });

  const magmaBark = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#471e16';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#31120c' : '#66281c';
      ctx.fillRect(Math.random() * s, 0, 3 + Math.random() * 6, s);
    }
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const x = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + (Math.random() - 0.5) * 14, s * 0.5);
      ctx.lineTo(x + (Math.random() - 0.5) * 14, s);
      ctx.stroke();
    }
  });

  const crimsonFeathers = makeCanvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#991b1b');
    g.addColorStop(0.55, '#dc2626');
    g.addColorStop(1, '#f59e0b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 10; y < s; y += 14) {
      for (let x = (y % 28 === 0 ? 0 : 10); x < s; x += 20) {
        ctx.beginPath();
        ctx.arc(x, y, 9, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
    }
  });

  const krugRock = makeCanvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#8b734e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#695638' : i % 3 === 1 ? '#ab9063' : '#52442c';
      ctx.fillRect(Math.random() * s, Math.random() * s, 5 + Math.random() * 11, 5 + Math.random() * 9);
    }
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(12, 24);
    ctx.lineTo(s * 0.45, s * 0.55);
    ctx.lineTo(s - 14, s * 0.48);
    ctx.stroke();
  });

  const dragonScale = makeCanvasTex(128, (ctx, s) => {
    // High-contrast neutral grayscale diamond scales so element tinting keeps crisp scale relief
    ctx.fillStyle = '#cfcfcf';
    ctx.fillRect(0, 0, s, s);
    const step = 16;
    for (let row = 0; row <= s / step; row++) {
      for (let col = 0; col <= s / step; col++) {
        const cx = col * step + (row % 2 ? step * 0.5 : 0);
        const cy = row * step;
        ctx.fillStyle = (row + col) % 2 ? '#ededed' : '#b8b8b8';
        ctx.beginPath();
        ctx.moveTo(cx, cy - step * 0.55);
        ctx.lineTo(cx + step * 0.55, cy);
        ctx.lineTo(cx, cy + step * 0.55);
        ctx.lineTo(cx - step * 0.55, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }, 2, 2);

  monsterTextures = { mossStone, toadSkin, crabShell, wolfFur, magmaBark, crimsonFeathers, krugRock, dragonScale };
  return monsterTextures;
}

export function buildMonsterModel(m: THREE.Group, k: string, d: MonsterDef): MonsterRig {
  const c = d.col;
  const tex = getMonsterTextures();
  const rig: MonsterRig = {};
  const P = (g: THREE.BufferGeometry, col: number, x: number, y: number, z: number, e = 0) =>
    m.add(at(mk(g, col, e), x, y, z));

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(d.r * 0.95, 22),
    new THREE.MeshBasicMaterial({ color: 0x04070e, transparent: true, opacity: 0.44, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  m.add(shadow);

  if (k === 'blue') {
    // BLUE SENTINEL (파랑 파수꾼) — Mossy ancient stone golem with glowing cyan inner core, back arcane orb & rune gauntlets
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x677564,
      map: tex.mossStone,
      roughness: 0.88,
      metalness: 0.06,
      flatShading: true,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x414d43,
      roughness: 0.92,
      metalness: 0.05,
      flatShading: true,
    });
    const cyanCoreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.1,
      roughness: 0.15,
    });

    const addStone = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Thick pillar legs + glowing knee cores
    for (const sx of [-1, 1]) {
      addStone(new THREE.BoxGeometry(0.66, 0.95, 0.72), darkStoneMat, sx * 0.62, 0.48, 0.05, 0, sx * 0.12, 0);
      addStone(new THREE.SphereGeometry(0.2, 8, 6), cyanCoreMat, sx * 0.62, 0.86, 0.36);
    }

    // Glowing arcane energy cavity inside torso
    addStone(new THREE.SphereGeometry(0.95, 14, 12), cyanCoreMat, 0, 1.65, 0.05);

    // Armored faceted stone chest plate & waist
    addStone(new THREE.DodecahedronGeometry(0.98, 0), stoneMat, 0, 1.5, 0.22, 0.1, 0, 0);
    addStone(new THREE.BoxGeometry(1.45, 0.85, 0.9), darkStoneMat, 0, 1.25, -0.05);

    // Massive Asymmetric Shoulder Pauldrons
    const shL = addStone(new THREE.DodecahedronGeometry(0.84, 0), stoneMat, -1.32, 2.25, 0.04, 0.18, 0.25, 0.28);
    shL.scale.set(0.92, 1.15, 0.98);
    const shR = addStone(new THREE.DodecahedronGeometry(0.82, 0), stoneMat, 1.32, 2.22, 0.04, 0.18, -0.25, -0.28);
    shR.scale.set(0.92, 1.12, 0.98);

    // Collar rocky spikes framing the back crater
    addStone(new THREE.ConeGeometry(0.54, 1.1, 5), stoneMat, -0.72, 2.75, -0.25, -0.25, 0, 0.25);
    addStone(new THREE.ConeGeometry(0.54, 1.1, 5), stoneMat, 0.72, 2.75, -0.25, -0.25, 0, -0.25);

    // Iconic Floating Swirling Blue Energy Orb in Back Crater
    const coreOrbGroup = new THREE.Group();
    coreOrbGroup.position.set(0, 2.68, -0.45);
    const innerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), cyanCoreMat);
    const orbRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.8 }),
    );
    orbRing.rotation.x = Math.PI * 0.38;
    coreOrbGroup.add(innerOrb, orbRing);
    m.add(coreOrbGroup);
    rig.coreOrb = coreOrbGroup;

    // Small Flat-Topped Cylindrical Mossy Head with Glowing Cyan Eye Slit
    addStone(new THREE.CylinderGeometry(0.38, 0.42, 0.56, 7), stoneMat, 0, 2.48, 0.45, 0.18, 0, 0);
    addStone(new THREE.CylinderGeometry(0.4, 0.38, 0.14, 7), darkStoneMat, 0, 2.74, 0.42, 0.18, 0, 0);
    addStone(new THREE.SphereGeometry(0.14, 8, 6), cyanCoreMat, 0, 2.46, 0.82);

    // Massive Stone Boulder Gauntlets/Arms
    for (const sx of [-1, 1]) {
      const armUpper = addStone(new THREE.BoxGeometry(0.58, 0.92, 0.58), darkStoneMat, sx * 1.48, 1.45, 0.15, -0.15, 0, sx * -0.1);
      armUpper.castShadow = true;
      const fist = addStone(new THREE.DodecahedronGeometry(0.68, 0), stoneMat, sx * 1.54, 0.78, 0.34, 0, sx * 0.4, 0);
      fist.scale.set(0.95, 1.12, 1.05);
    }
  } else if (k === 'wolf') {
    // GREATER MURK WOLF (어스름 늑대) — Two-headed dark slate-violet beast with bone jaws & jagged purple mane
    const furMat = new THREE.MeshStandardMaterial({
      color: 0x2e3242,
      map: tex.wolfFur,
      roughness: 0.82,
      metalness: 0.06,
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0x4c1d52,
      roughness: 0.76,
      metalness: 0.1,
      flatShading: true,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd9e1eb,
      roughness: 0.52,
      metalness: 0.05,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0xc026d3,
      emissiveIntensity: 2.0,
    });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Muscular arched wolf torso & haunches
    const torso = addPart(new THREE.CapsuleGeometry(0.52, 1.05, 6, 10), furMat, 0, 0.95, -0.05, Math.PI / 2, 0, 0);
    torso.scale.set(1.18, 1.0, 0.92);

    // Jagged Violet Dorsal Fur Cape / Spikes
    const cape = addPart(new THREE.BoxGeometry(1.15, 0.45, 1.15), maneMat, 0, 1.24, 0.15, -0.18, 0, 0);
    cape.scale.set(1.05, 0.9, 1.05);
    for (let i = 0; i < 4; i++) {
      addPart(new THREE.ConeGeometry(0.18, 0.52, 5), maneMat, (i % 2 ? 0.34 : -0.34), 1.48, 0.3 - i * 0.25, -0.75, 0, (i % 2 ? -0.3 : 0.3));
    }

    // Twin Fierce Wolf Heads side-by-side!
    for (const sx of [-1, 1]) {
      const hx = sx * 0.36;
      const head = new THREE.Group();
      head.position.set(hx, 1.15, 0.85);
      head.rotation.y = sx * 0.18;
      head.rotation.x = 0.1;

      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.55), furMat);
      skull.castShadow = true;
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 6), boneMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.04, 0.42);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.42), boneMat);
      jaw.position.set(0, -0.16, 0.32);

      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), maneMat);
      earL.position.set(-0.15, 0.3, -0.1);
      earL.rotation.set(-0.45, 0, 0.2);
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), maneMat);
      earR.position.set(0.15, 0.3, -0.1);
      earR.rotation.set(-0.45, 0, -0.2);

      const eye1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
      eye1.position.set(-0.12, 0.06, 0.24);
      const eye2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), eyeMat);
      eye2.position.set(0.12, 0.06, 0.24);

      head.add(skull, snout, jaw, earL, earR, eye1, eye2);
      m.add(head);
    }

    // 4 Muscular Legs & Claws
    const legCoords: [number, number][] = [
      [-0.45, 0.55],
      [0.45, 0.55],
      [-0.4, -0.62],
      [0.4, -0.62],
    ];
    legCoords.forEach(([lx, lz]) => {
      addPart(new THREE.CylinderGeometry(0.16, 0.11, 0.85, 7), furMat, lx, 0.45, lz, lz > 0 ? -0.15 : 0.2, 0, 0);
      addPart(new THREE.BoxGeometry(0.2, 0.1, 0.28), boneMat, lx, 0.06, lz + 0.08);
    });

    // Twin-tipped Bushy Tail
    addPart(new THREE.ConeGeometry(0.22, 0.95, 7), furMat, -0.12, 0.95, -1.15, -1.05, 0, 0.18);
    addPart(new THREE.ConeGeometry(0.18, 0.82, 7), maneMat, 0.14, 0.92, -1.12, -1.1, 0, -0.2);
  } else if (k === 'wolfS') {
    // LESSER MURK WOLF (새끼 늑대) — Golden-ochre fur with fluffy cream face ruff
    const goldFur = new THREE.MeshStandardMaterial({ color: 0xc27a27, roughness: 0.82 });
    const darkFur = new THREE.MeshStandardMaterial({ color: 0x633c17, roughness: 0.86 });
    const creamRuff = new THREE.MeshStandardMaterial({ color: 0xf7e1ad, roughness: 0.78, flatShading: true });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.8 });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    addPart(new THREE.CapsuleGeometry(0.36, 0.72, 6, 8), goldFur, 0, 0.68, 0, Math.PI / 2, 0, 0);
    addPart(new THREE.BoxGeometry(0.5, 0.24, 0.7), darkFur, 0, 0.88, -0.05);

    // Cream spiky face ruff collar
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPart(
        new THREE.ConeGeometry(0.16, 0.38, 5),
        creamRuff,
        Math.cos(a) * 0.28,
        0.86 + Math.sin(a) * 0.24,
        0.48,
        0.5,
        0,
        -a + Math.PI / 2,
      );
    }

    // Little snout, ears & glowing amber eyes
    addPart(new THREE.SphereGeometry(0.28, 8, 7), creamRuff, 0, 0.86, 0.56);
    addPart(new THREE.ConeGeometry(0.14, 0.34, 6), goldFur, 0, 0.82, 0.82, Math.PI / 2, 0, 0);
    addPart(new THREE.ConeGeometry(0.09, 0.26, 4), darkFur, -0.18, 1.12, 0.5, -0.35, 0, 0.25);
    addPart(new THREE.ConeGeometry(0.09, 0.26, 4), darkFur, 0.18, 1.12, 0.5, -0.35, 0, -0.25);
    addPart(new THREE.SphereGeometry(0.05, 6, 6), eyeMat, -0.11, 0.9, 0.78);
    addPart(new THREE.SphereGeometry(0.05, 6, 6), eyeMat, 0.11, 0.9, 0.78);

    // 4 Paws & Bushy Tail
    [
      [-0.26, 0.35],
      [0.26, 0.35],
      [-0.24, -0.4],
      [0.24, -0.4],
    ].forEach(([lx, lz]) => {
      addPart(new THREE.CylinderGeometry(0.1, 0.08, 0.55, 6), darkFur, lx, 0.3, lz);
    });
    addPart(new THREE.ConeGeometry(0.18, 0.75, 6), goldFur, 0, 0.85, -0.78, -0.95, 0, 0);
  } else if (k === 'gromp') {
    // GROMP (그롬프) — Wide-jawed mottled toad with grumpy eyes, lower ivory tusks & glowing purple/teal mushrooms!
    const toadMat = new THREE.MeshStandardMaterial({
      color: 0x78502c,
      map: tex.toadSkin,
      roughness: 0.78,
      metalness: 0.04,
    });
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4e5932, roughness: 0.84 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xbfa368, roughness: 0.8 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf4e8c1, roughness: 0.35 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0xa3e635, emissiveIntensity: 1.9 });
    const purpleCap = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0x6d28d9,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
    const tealCap = new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.7 });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Plump wide toad body & throat sac
    const body = addPart(new THREE.SphereGeometry(1.18, 14, 12), toadMat, 0, 0.95, -0.1);
    body.scale.set(1.12, 0.82, 1.18);
    const backHump = addPart(new THREE.SphereGeometry(0.95, 12, 10), oliveMat, 0, 1.15, -0.32);
    backHump.scale.set(1.08, 0.78, 1.1);
    const belly = addPart(new THREE.SphereGeometry(0.88, 12, 10), bellyMat, 0, 0.68, 0.45);
    belly.scale.set(1.05, 0.65, 0.85);

    // Chunky Overhanging Brow & Wide Jaw
    const brow = addPart(new THREE.BoxGeometry(1.45, 0.56, 1.05), toadMat, 0, 1.28, 0.66, 0.14, 0, 0);
    brow.scale.set(1.0, 0.9, 1.0);
    const jaw = addPart(new THREE.BoxGeometry(1.36, 0.32, 0.92), bellyMat, 0, 0.82, 0.72, 0.05, 0, 0);
    jaw.castShadow = true;

    // Grumpy Narrowed Glow Eyes + Lower Ivory Tusks
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.18, 8, 6), eyeMat, sx * 0.48, 1.22, 1.12);
      addPart(new THREE.BoxGeometry(0.32, 0.1, 0.22), toadMat, sx * 0.48, 1.35, 1.12, 0, 0, sx * -0.25);
      addPart(new THREE.ConeGeometry(0.11, 0.38, 6), tuskMat, sx * 0.48, 1.02, 1.14, 0.2, 0, sx * -0.15);
    }

    // Bioluminescent Mushrooms on back & shoulders
    const shrooms: [number, number, number, number, boolean][] = [
      [-0.78, 1.56, 0.12, 0.34, true],
      [-0.52, 1.75, -0.45, 0.42, true],
      [0.65, 1.65, -0.25, 0.38, false],
      [0.85, 1.4, 0.2, 0.28, true],
      [0.12, 1.88, -0.58, 0.45, false],
      [-0.25, 1.68, -0.82, 0.26, true],
    ];
    shrooms.forEach(([mx, my, mz, r, isPurple]) => {
      addPart(new THREE.CylinderGeometry(r * 0.28, r * 0.38, r * 1.1, 6), stemMat, mx, my - r * 0.4, mz);
      const cap = addPart(
        new THREE.SphereGeometry(r, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
        isPurple ? purpleCap : tealCap,
        mx,
        my,
        mz,
      );
      cap.scale.set(1.15, 0.72, 1.15);
    });

    // Stubby webbed legs
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.45, 8, 6), oliveMat, sx * 1.05, 0.45, -0.45);
      addPart(new THREE.CylinderGeometry(0.24, 0.28, 0.6, 8), toadMat, sx * 0.85, 0.32, 0.55);
    }
  } else if (k === 'crab') {
    // RIFT SCUTTLER (바위게) — Overlapping jade/teal carapace plates, glowing chartreuse antennae & eyes, 6 jointed legs
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x268275,
      map: tex.crabShell,
      roughness: 0.38,
      metalness: 0.14,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    });
    const darkShellMat = new THREE.MeshStandardMaterial({ color: 0x164a45, roughness: 0.55, metalness: 0.1 });
    const limeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xd9f99d,
      emissive: 0xa3e635,
      emissiveIntensity: 1.85,
      roughness: 0.25,
    });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // 4 Tiered Overlapping Leaf-Carapace Segments
    const tiers = [
      { z: 0.42, y: 0.76, sx: 1.02, sy: 0.44, sz: 0.72, rx: -0.1 },
      { z: 0.02, y: 0.8, sx: 0.94, sy: 0.42, sz: 0.68, rx: -0.14 },
      { z: -0.38, y: 0.74, sx: 0.76, sy: 0.36, sz: 0.58, rx: -0.18 },
      { z: -0.74, y: 0.62, sx: 0.52, sy: 0.28, sz: 0.48, rx: -0.22 },
    ];
    tiers.forEach(t => {
      const seg = addPart(new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), shellMat, 0, t.y, t.z, t.rx);
      seg.scale.set(t.sx, t.sy, t.sz);
      // Side armored ridge fins
      for (const sx of [-1, 1]) {
        const fin = addPart(new THREE.ConeGeometry(0.18, 0.42, 4), shellMat, sx * t.sx * 0.78, t.y - 0.12, t.z - 0.15, -1.2, 0, sx * -0.6);
        fin.scale.set(0.6, 1, 1.2);
      }
    });

    // Pointed tail spike
    addPart(new THREE.ConeGeometry(0.24, 0.55, 5), darkShellMat, 0, 0.52, -1.08, -Math.PI * 0.52, 0, 0);

    // Small Forward Head & Glowing Chartreuse Eyes
    addPart(new THREE.SphereGeometry(0.42, 10, 8), darkShellMat, 0, 0.66, 0.92);
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.095, 6, 6), limeGlowMat, sx * 0.24, 0.72, 1.22);
      addPart(new THREE.ConeGeometry(0.08, 0.24, 4), darkShellMat, sx * 0.16, 0.5, 1.28, 1.3, 0, sx * 0.2);

      // Iconic Long Sweeping Curved Antennae with glowing yellow-green tips!
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.22, 0.82, 0.96),
        new THREE.Vector3(sx * 0.45, 1.28, 0.42),
        new THREE.Vector3(sx * 0.62, 1.42, -0.35),
        new THREE.Vector3(sx * 0.72, 1.28, -0.95),
      ]);
      const antenna = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 14, 0.055, 6, false), shellMat);
      antenna.castShadow = true;
      m.add(antenna);

      const antTip = addPart(new THREE.ConeGeometry(0.085, 0.26, 6), limeGlowMat, sx * 0.74, 1.22, -1.06, -1.8, 0, sx * -0.15);
      antTip.castShadow = false;
    }

    // 6 Jointed Armored Crab Legs
    const limbs: THREE.Object3D[] = [];
    for (const lz of [0.45, 0.0, -0.42]) {
      for (const sx of [-1, 1]) {
        const legGrp = new THREE.Group();
        legGrp.position.set(sx * 0.68, 0.55, lz);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.14), darkShellMat);
        upper.position.set(sx * 0.2, -0.05, 0);
        upper.rotation.z = sx * -0.35;
        const lower = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 5), shellMat);
        lower.position.set(sx * 0.42, -0.34, 0);
        lower.rotation.z = sx * 0.18;
        lower.rotation.x = Math.PI;
        legGrp.add(upper, lower);
        m.add(legGrp);
        limbs.push(legGrp);
      }
    }
    rig.limbs = limbs;
  } else if (k === 'red') {
    // RED BRAMBLEBACK (붉은 덩굴정령) — Sculpted ancient magma-bark treant matching Blue Sentinel quality
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x7c2d12,
      map: tex.magmaBark,
      roughness: 0.88,
      metalness: 0.06,
      flatShading: true,
    });
    const darkBarkMat = new THREE.MeshStandardMaterial({ color: 0x451a12, roughness: 0.92, flatShading: true });
    const emberCoreMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xea580c,
      emissiveIntensity: 2.1,
      roughness: 0.18,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      flatShading: true,
    });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Gnarled root legs + glowing magma knee sap
    for (const sx of [-1, 1]) {
      addPart(new THREE.CylinderGeometry(0.42, 0.56, 1.0, 7), darkBarkMat, sx * 0.62, 0.5, 0.05, 0, sx * 0.15, 0);
      addPart(new THREE.SphereGeometry(0.18, 8, 6), emberCoreMat, sx * 0.62, 0.88, 0.36);
    }

    // Glowing molten magma heart cavity inside chest
    addPart(new THREE.SphereGeometry(0.92, 14, 12), emberCoreMat, 0, 1.66, 0.04);

    // Armored cracked bark chest plates
    const chest = addPart(new THREE.DodecahedronGeometry(1.02, 0), barkMat, 0, 1.54, 0.2, 0.12, 0, 0);
    chest.scale.set(1.06, 0.98, 0.88);
    addPart(new THREE.BoxGeometry(1.42, 0.85, 0.86), darkBarkMat, 0, 1.25, -0.06);

    // Swirling Floating Fire Sap Core in Back Cradle (matches Blue Sentinel's orb!)
    const coreOrbGroup = new THREE.Group();
    coreOrbGroup.position.set(0, 2.66, -0.42);
    const innerOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 1), emberCoreMat);
    const emberRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 }),
    );
    emberRing.rotation.x = Math.PI * 0.38;
    coreOrbGroup.add(innerOrb, emberRing);
    m.add(coreOrbGroup);
    rig.coreOrb = coreOrbGroup;

    // Sculpted Treant Head with Fierce Glowing Golden Eyes & Crown Foliage
    addPart(new THREE.CylinderGeometry(0.4, 0.46, 0.62, 7), barkMat, 0, 2.45, 0.42, 0.15, 0, 0);
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.14, 8, 6), emberCoreMat, sx * 0.2, 2.48, 0.8);
      // Twisted Antler Horns
      const horn = addPart(new THREE.ConeGeometry(0.18, 0.95, 5), darkBarkMat, sx * 0.45, 2.95, 0.28, -0.25, 0, sx * -0.45);
      horn.castShadow = true;
      // Fiery Crimson Bramble Bush Shoulder Canopies
      const canopy = addPart(new THREE.DodecahedronGeometry(0.74, 0), leafMat, sx * 1.32, 2.34, 0.04, 0.2, sx * 0.3, sx * 0.25);
      canopy.scale.set(1.05, 0.82, 1.0);
      addPart(new THREE.DodecahedronGeometry(0.48, 0), barkMat, sx * 1.15, 2.02, 0.02);
    }

    // Massive Gnarled Bramble Boulder Fists & Forearms
    const limbs: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const armGrp = new THREE.Group();
      armGrp.position.set(sx * 1.44, 1.72, 0.12);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.9, 0.52), darkBarkMat);
      upper.position.y = -0.35;
      const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64, 0), barkMat);
      fist.position.set(0, -0.95, 0.18);
      fist.scale.set(0.95, 1.1, 1.05);
      const knuckleEmber = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), emberCoreMat);
      knuckleEmber.position.set(0, -0.95, 0.52);
      armGrp.add(upper, fist, knuckleEmber);
      m.add(armGrp);
      limbs.push(armGrp);
    }
    rig.limbs = limbs;
  } else if (k === 'raptor') {
    // CRIMSON RAPTOR (칼날부리) — Crested feathered predator with hooked beak, wing fans & taloned legs
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      map: tex.crimsonFeathers,
      roughness: 0.72,
      metalness: 0.08,
    });
    const darkPlumeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78, flatShading: true });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.38, metalness: 0.22 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.9 });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Arched avian body & breast
    const body = addPart(new THREE.SphereGeometry(0.62, 12, 10), featherMat, 0, 1.1, 0, -0.3, 0, 0);
    body.scale.set(0.9, 0.92, 1.32);
    const neck = addPart(new THREE.CylinderGeometry(0.24, 0.34, 0.62, 8), featherMat, 0, 1.48, 0.44, 0.45, 0, 0);
    neck.castShadow = true;

    // Raptor Head, Swept Crimson Crest Feathers & Hooked Beak
    const skull = addPart(new THREE.SphereGeometry(0.3, 10, 8), darkPlumeMat, 0, 1.78, 0.64);
    skull.scale.set(0.88, 0.92, 1.18);
    addPart(new THREE.ConeGeometry(0.16, 0.66, 5), beakMat, 0, 1.72, 1.02, Math.PI * 0.56, 0, 0);
    for (let c = 0; c < 3; c++) {
      addPart(new THREE.ConeGeometry(0.11 - c * 0.02, 0.68 - c * 0.12, 4), featherMat, 0, 2.02 - c * 0.08, 0.42 - c * 0.18, -0.85, 0, 0);
    }
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.065, 6, 6), eyeMat, sx * 0.18, 1.82, 0.8);
    }

    // Feathered Wing Fans (animated!) & Tail Plumes
    const limbs: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group();
      wg.position.set(sx * 0.48, 1.24, 0.08);
      for (let f = 0; f < 3; f++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75 - f * 0.14, 0.08, 0.34), f % 2 ? darkPlumeMat : featherMat);
        blade.position.set(sx * (0.42 - f * 0.06), 0.04, -f * 0.22);
        blade.rotation.set(0.15, sx * (0.28 * f), sx * -0.18);
        blade.castShadow = true;
        wg.add(blade);
      }
      m.add(wg);
      limbs.push(wg);
    }
    rig.limbs = limbs;

    for (let t = -1; t <= 1; t++) {
      addPart(new THREE.ConeGeometry(0.13, 0.85, 4), darkPlumeMat, t * 0.16, 1.14, -0.88, -1.2, t * 0.22, 0);
    }
    for (const sx of [-1, 1]) {
      addPart(new THREE.CylinderGeometry(0.08, 0.06, 0.72, 6), beakMat, sx * 0.25, 0.42, 0.04, -0.12, 0, 0);
      addPart(new THREE.BoxGeometry(0.22, 0.07, 0.34), beakMat, sx * 0.25, 0.05, 0.14);
    }
  } else if (k === 'krug') {
    // ANCIENT KRUG (돌거북) — Basalt & sandstone rock golem with glowing amber magma seams & asymmetric boulder smashers
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xa68b5b,
      map: tex.krugRock,
      roughness: 0.9,
      metalness: 0.08,
      flatShading: true,
    });
    const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x5c4c34, roughness: 0.94, flatShading: true });
    const amberGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.95,
      roughness: 0.2,
    });

    const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      m.add(mesh);
      return mesh;
    };

    // Glowing magma fissure heart inside rock carapace
    addPart(new THREE.SphereGeometry(0.78, 10, 8), amberGlowMat, 0, 1.18, 0);
    const carapace = addPart(new THREE.DodecahedronGeometry(1.06, 0), rockMat, 0, 1.18, -0.05, 0.18, 0.3, 0);
    carapace.scale.set(1.12, 0.95, 1.08);
    // Back crystalline amber & basalt ridges
    for (let i = -1; i <= 1; i++) {
      addPart(new THREE.ConeGeometry(0.28, 0.65 - Math.abs(i) * 0.12, 5), darkRockMat, i * 0.42, 1.98, -0.2, -0.3, 0, i * -0.2);
    }
    // Chunky stone brow + amber eyes
    addPart(new THREE.BoxGeometry(0.95, 0.45, 0.72), darkRockMat, 0, 1.38, 0.76, 0.14, 0, 0);
    for (const sx of [-1, 1]) {
      addPart(new THREE.SphereGeometry(0.12, 6, 6), amberGlowMat, sx * 0.28, 1.38, 1.1);
      addPart(new THREE.CylinderGeometry(0.32, 0.36, 0.62, 6), darkRockMat, sx * 0.5, 0.34, 0.05);
    }
    const limbs: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(sx * 1.15, 1.24, 0.18);
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(sx > 0 ? 0.66 : 0.54, 0), rockMat);
      boulder.position.set(sx * 0.12, -0.45, 0.18);
      boulder.scale.set(1.0, 1.15, 1.0);
      boulder.castShadow = true;
      arm.add(boulder);
      m.add(arm);
      limbs.push(arm);
    }
    rig.limbs = limbs;
  } else {
    // ELEMENTAL DRAGON (원소 드래곤) — High-detail articulated dragon tinted dynamically by DragonElement
    const elDef = DRAGON_DEFS.infernal;
    const primaryMat = new THREE.MeshStandardMaterial({
      color: elDef.primary3d,
      map: tex.dragonScale,
      roughness: 0.56,
      metalness: 0.18,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: elDef.wing3d,
      roughness: 0.48,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: elDef.belly3d,
      roughness: 0.62,
      metalness: 0.12,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: elDef.glow3d,
      emissive: elDef.glow3d,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    });

    const addPart = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    const body = new THREE.Group();
    m.add(body);
    rig.body = body;

    // Muscular Dragon Chest & Torso + Belly Armor + Elemental Chest Heart
    const chest = addPart(body, new THREE.SphereGeometry(1.18, 16, 12), primaryMat, 0, 1.95, 0.25);
    chest.scale.set(1.06, 0.98, 1.38);
    const abdomen = addPart(body, new THREE.SphereGeometry(0.92, 14, 10), primaryMat, 0, 1.72, -1.05);
    abdomen.scale.set(0.95, 0.88, 1.25);
    const chestPlate = addPart(body, new THREE.SphereGeometry(0.94, 12, 10), bellyMat, 0, 1.66, 0.42);
    chestPlate.scale.set(0.92, 0.72, 1.18);

    const coreOrb = new THREE.Group();
    coreOrb.position.set(0, 1.92, 1.18);
    const heartGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), glowMat);
    const auraRingMat = new THREE.MeshBasicMaterial({
      color: elDef.glow3d,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const heartRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 24), auraRingMat);
    heartRing.rotation.x = Math.PI * 0.35;
    coreOrb.add(heartGem, heartRing);
    body.add(coreOrb);
    rig.coreOrb = coreOrb;

    // S-Curved Neck + Dorsal Elemental Spines
    const neck = addPart(body, new THREE.CylinderGeometry(0.44, 0.72, 1.65, 10), primaryMat, 0, 2.72, 1.18, 0.56, 0, 0);
    neck.castShadow = true;
    for (let i = 0; i < 6; i++) {
      const f = i / 5;
      addPart(
        body,
        new THREE.ConeGeometry(0.15 - f * 0.04, 0.55 - f * 0.14, 4),
        glowMat,
        0,
        2.55 - f * 0.18,
        0.55 - f * 0.45,
        -0.45,
        0,
        0,
      );
    }

    // Fierce Sculpted Dragon Head, Nasal Horn, Twin Swept Crown Horns & Hinged Jaw
    const head = new THREE.Group();
    head.position.set(0, 3.38, 1.72);
    body.add(head);

    const skull = addPart(head, new THREE.BoxGeometry(0.84, 0.68, 1.12), primaryMat, 0, 0.08, 0.12);
    skull.scale.set(1.0, 0.95, 1.0);
    const snout = addPart(head, new THREE.ConeGeometry(0.42, 1.1, 6), primaryMat, 0, 0.04, 0.92, Math.PI * 0.52, 0, 0);
    snout.scale.set(0.9, 1.0, 0.72);
    addPart(head, new THREE.ConeGeometry(0.11, 0.45, 4), bellyMat, 0, 0.28, 1.15, 0.3, 0, 0);

    const jawGrp = new THREE.Group();
    jawGrp.position.set(0, -0.18, 0.25);
    addPart(jawGrp, new THREE.BoxGeometry(0.56, 0.2, 0.96), bellyMat, 0, -0.04, 0.46);
    head.add(jawGrp);
    rig.jaw = jawGrp;

    for (const sx of [-1, 1]) {
      // Swept Main Crown Horns + Ear Frills + Glowing Slit Eyes
      addPart(head, new THREE.ConeGeometry(0.16, 1.15, 6), bellyMat, sx * 0.36, 0.56, -0.32, -0.68, sx * 0.18, sx * -0.28);
      addPart(head, new THREE.ConeGeometry(0.1, 0.64, 5), glowMat, sx * 0.44, 0.18, -0.38, -0.95, sx * 0.35, sx * -0.3);
      addPart(head, new THREE.SphereGeometry(0.13, 8, 6), glowMat, sx * 0.34, 0.16, 0.55);
    }

    // Twin Massive Articulated Dragon Wings (Left & Right)
    const buildWing = (sx: number): THREE.Group => {
      const wg = new THREE.Group();
      wg.position.set(sx * 0.92, 2.52, 0.15);
      // Wing shoulder & main bone spar
      addPart(wg, new THREE.CylinderGeometry(0.14, 0.18, 2.35, 7), primaryMat, sx * 1.1, 0.48, -0.08, 0, 0, sx * -1.16);
      addPart(wg, new THREE.CylinderGeometry(0.08, 0.12, 2.25, 6), primaryMat, sx * 2.85, 0.72, -0.35, 0.15, 0, sx * -1.42);
      addPart(wg, new THREE.ConeGeometry(0.12, 0.52, 5), bellyMat, sx * 2.1, 1.05, 0.12, 0.35, 0, sx * -0.45);
      // Inner & outer translucent wing membranes
      const memIn = addPart(wg, new THREE.BoxGeometry(2.1, 0.05, 1.65), wingMat, sx * 1.15, 0.34, -0.78, 0.12, sx * -0.16, sx * 0.12);
      memIn.castShadow = false;
      const memOut = addPart(wg, new THREE.BoxGeometry(2.3, 0.05, 1.45), wingMat, sx * 2.95, 0.62, -0.92, 0.15, sx * -0.35, sx * 0.06);
      memOut.castShadow = false;
      // Wing finger ribs
      for (let r = 0; r < 3; r++) {
        addPart(
          wg,
          new THREE.CylinderGeometry(0.04, 0.06, 1.85, 5),
          primaryMat,
          sx * (1.7 + r * 0.65),
          0.46,
          -0.88 - r * 0.08,
          Math.PI * 0.46,
          sx * (0.28 + r * 0.22),
          0,
        );
      }
      body.add(wg);
      return wg;
    };
    rig.leftWing = buildWing(-1);
    rig.rightWing = buildWing(1);

    // Segmented Spiked Tail curving gracefully behind
    for (let t = 0; t < 5; t++) {
      const f = t / 4;
      const rSeg = 0.52 - f * 0.34;
      const tz = -1.78 - t * 0.72;
      const ty = 1.45 - Math.sin(f * Math.PI) * 0.25 + f * 0.35;
      addPart(body, new THREE.SphereGeometry(rSeg, 10, 8), primaryMat, 0, ty, tz);
      addPart(body, new THREE.ConeGeometry(0.1, 0.38, 4), glowMat, 0, ty + rSeg + 0.1, tz, -0.35, 0, 0);
    }
    addPart(body, new THREE.ConeGeometry(0.32, 0.85, 4), glowMat, 0, 1.82, -5.15, -Math.PI * 0.52, 0, 0);

    // 4 Muscular Clawed Dragon Legs
    const legPos: [number, number, number][] = [
      [-1, 0.72, 1.05],
      [1, 0.72, 1.05],
      [-1, -1.05, 1.12],
      [1, -1.05, 1.12],
    ];
    for (const [sx, lz, scY] of legPos) {
      addPart(body, new THREE.CylinderGeometry(0.28, 0.2, 1.15 * scY, 7), primaryMat, sx * 0.86, 0.75, lz, lz > 0 ? -0.18 : 0.22, 0, sx * 0.12);
      addPart(body, new THREE.BoxGeometry(0.38, 0.16, 0.46), bellyMat, sx * 0.92, 0.1, lz + 0.12);
    }

    rig.dragonMats = { primary: primaryMat, wing: wingMat, belly: bellyMat, glow: glowMat, auraRing: auraRingMat };
  }

  m.scale.setScalar(d.s);
  return rig;
}

export function updateDragonElementVisual(rig: MonsterRig | undefined, el: DragonElement) {
  if (!rig?.dragonMats) return;
  const def = DRAGON_DEFS[el];
  rig.dragonMats.primary.color.setHex(def.primary3d);
  rig.dragonMats.wing.color.setHex(def.wing3d);
  rig.dragonMats.belly.color.setHex(def.belly3d);
  rig.dragonMats.glow.color.setHex(def.glow3d);
  rig.dragonMats.glow.emissive.setHex(def.glow3d);
  if (rig.dragonMats.auraRing) {
    rig.dragonMats.auraRing.color.setHex(def.glow3d);
  }
}

export interface JunglePetRig {
  group: THREE.Group;
  body: THREE.Group;
  tail?: THREE.Group;
  legs: THREE.Object3D[];
  haloRing: THREE.Mesh;
}

export function buildJunglePetModel(petId: JunglePetId): JunglePetRig {
  const def = JUNGLE_PETS[petId];
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.56;
  group.add(body);

  const spiritMat = new THREE.MeshPhysicalMaterial({
    color: def.primary3d,
    emissive: def.primary3d,
    emissiveIntensity: 0.95,
    roughness: 0.16,
    metalness: 0.1,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: def.glow3d,
    emissive: def.glow3d,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });

  // Ground spirit glow ring
  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.52, 24),
    new THREE.MeshBasicMaterial({
      color: def.glow3d,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.05;
  group.add(haloRing);

  const legs: THREE.Object3D[] = [];
  const tail = new THREE.Group();

  if (petId === 'wolf') {
    // Scorchclaw Wolf Pup (fiery orange spirit canine)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), spiritMat);
    torso.scale.set(0.88, 0.85, 1.38);
    body.add(torso);
    const mane = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 7), glowMat);
    mane.rotation.x = -0.7;
    mane.position.set(0, 0.2, 0.15);
    body.add(mane);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), spiritMat);
    head.position.set(0, 0.18, 0.36);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), glowMat);
    snout.rotation.x = Math.PI * 0.52;
    snout.position.set(0, 0.14, 0.58);
    body.add(head, snout);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 5), glowMat);
      ear.position.set(sx * 0.14, 0.4, 0.32);
      ear.rotation.z = sx * -0.25;
      body.add(ear);
    }
    tail.position.set(0, 0.08, -0.38);
    const tailPlume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), glowMat);
    tailPlume.rotation.x = -0.95;
    tailPlume.position.set(0, 0.14, -0.18);
    tail.add(tailPlume);
    body.add(tail);
  } else if (petId === 'fox') {
    // Gustwalker Sky Fox (sleek cyan lightning-eared spirit fox)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), spiritMat);
    torso.scale.set(0.82, 0.78, 1.42);
    body.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), spiritMat);
    head.position.set(0, 0.18, 0.35);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), glowMat);
    snout.rotation.x = Math.PI * 0.5;
    snout.position.set(0, 0.14, 0.56);
    body.add(head, snout);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 5), glowMat);
      ear.position.set(sx * 0.14, 0.46, 0.24);
      ear.rotation.set(-0.35, 0, sx * -0.28);
      body.add(ear);
    }
    tail.position.set(0, 0.1, -0.34);
    for (const sx of [-1, 1]) {
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 6), glowMat);
      wisp.rotation.set(-1.15, sx * 0.26, 0);
      wisp.position.set(sx * 0.1, 0.18, -0.22);
      tail.add(wisp);
    }
    body.add(tail);
  } else {
    // Mossstomper Jade Frog/Toad (horned emerald spirit amphibian)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), spiritMat);
    torso.scale.set(1.12, 0.78, 1.15);
    body.add(torso);
    const backGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), glowMat);
    backGem.position.set(0, 0.26, -0.06);
    body.add(backGem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), spiritMat);
    head.scale.set(1.18, 0.85, 1.0);
    head.position.set(0, 0.14, 0.3);
    body.add(head);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), glowMat);
      eye.position.set(sx * 0.15, 0.26, 0.36);
      const wingEar = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), glowMat);
      wingEar.position.set(sx * 0.24, 0.36, 0.1);
      wingEar.rotation.set(-0.45, 0, sx * -0.45);
      body.add(eye, wingEar);
    }
  }

  for (const [lx, lz] of [
    [-0.18, 0.22],
    [0.18, 0.22],
    [-0.2, -0.22],
    [0.2, -0.22],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.28, 6), glowMat);
    leg.position.set(lx, -0.26, lz);
    body.add(leg);
    legs.push(leg);
  }

  return { group, body, tail, legs, haloRing };
}
