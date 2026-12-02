import * as THREE from 'three';
import { PING_DEFS, PingKind } from './types';

function lightenCol(hex: number, amt = 0.55): number {
  return new THREE.Color(hex).lerp(new THREE.Color(0xffffff), amt).getHex();
}

export interface ActiveFX {
  m: THREE.Object3D;
  t: number;
  life: number;
  fn: (k: number, dt: number) => void;
}

function createSlashArcGeometry(innerR: number, outerR: number, arcRad: number, segs = 24): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const angle = (u - 0.5) * arcRad;
    // Taper width near tips for razor-sharp crescent silhouette
    const taper = Math.sin(u * Math.PI);
    const rIn = THREE.MathUtils.lerp(outerR * 0.92, innerR, taper);
    const rOut = outerR;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    positions.push(cos * rIn, 0, sin * rIn);
    positions.push(cos * rOut, 0, sin * rOut);
    uvs.push(u, 0, u, 1);

    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const SLASH_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SLASH_FRAG = `
  uniform float uProgress;
  uniform vec3 uColorCore;
  uniform vec3 uColorEdge;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float head = smoothstep(uProgress - 0.55, uProgress, vUv.x) * (1.0 - smoothstep(uProgress, uProgress + 0.14, vUv.x));
    float radial = smoothstep(0.0, 0.45, vUv.y);
    float core = smoothstep(0.62, 0.95, vUv.y);
    vec3 col = mix(uColorEdge, uColorCore, core);
    float alpha = head * radial * uOpacity;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col * (1.2 + core * 0.8), alpha);
  }
`;

const WINDWALL_VERT = `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Slight forward bow/curve
    pos.z += sin(uv.x * 3.14159) * 0.55 + sin(uv.x * 9.0 - uTime * 5.0) * 0.06;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WINDWALL_FRAG = `
  uniform float uTime;
  uniform float uFade;
  uniform vec3 uColorMain;
  uniform vec3 uColorHigh;
  varying vec2 vUv;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  void main() {
    float edgeX = smoothstep(0.0, 0.1, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
    float edgeY = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    float streak1 = noise(vec2(vUv.x * 7.0 - uTime * 3.2, vUv.y * 14.0));
    float streak2 = noise(vec2(vUv.x * 13.0 + uTime * 2.1, vUv.y * 22.0 + 3.0));
    float bands = smoothstep(0.42, 0.85, streak1 * 0.65 + streak2 * 0.45);
    float rim = smoothstep(0.75, 0.92, vUv.y) * 0.6 + (1.0 - smoothstep(0.0, 0.16, vUv.y)) * 0.9;
    vec3 col = mix(uColorMain, uColorHigh, bands * 0.75 + rim * 0.45);
    float alpha = (0.24 + bands * 0.48 + rim * 0.35) * edgeX * edgeY * uFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

const TORNADO_FRAG = `
  uniform float uTime;
  uniform float uFade;
  uniform vec3 uColorMain;
  uniform vec3 uColorHigh;
  varying vec2 vUv;
  void main() {
    float spiral = sin(vUv.x * 18.8495 + vUv.y * 14.0 - uTime * 16.0) * 0.5 + 0.5;
    float spiral2 = sin(vUv.x * 12.566 - vUv.y * 10.0 - uTime * 11.0) * 0.5 + 0.5;
    float vMask = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
    float intensity = pow(spiral * 0.65 + spiral2 * 0.35, 1.4);
    vec3 col = mix(uColorMain, uColorHigh, intensity);
    float alpha = (0.18 + intensity * 0.72) * vMask * uFade;
    gl_FragColor = vec4(col, alpha);
  }
`;

const slashGeo = createSlashArcGeometry(0.9, 2.75, Math.PI * 0.95, 28);
const bigSlashGeo = createSlashArcGeometry(1.1, 3.65, Math.PI * 1.15, 32);
const fullSpinGeo = createSlashArcGeometry(1.1, 3.55, Math.PI * 1.92, 42);
const yoneCleaveGeo = createSlashArcGeometry(1.2, 5.4, Math.PI * 0.68, 30);

export class FX {
  static scene: THREE.Scene;
  static list: ActiveFX[] = [];

  static bind(scene: THREE.Scene) {
    this.scene = scene;
    this.list = [];
  }

  static add(m: THREE.Object3D, life: number, fn: (k: number, dt: number) => void) {
    if (!this.scene) return;
    this.scene.add(m);
    this.list.push({ m, t: 0, life, fn });
  }

  static update(dt: number) {
    this.list = this.list.filter(f => {
      f.t += dt;
      const k = Math.min(1, f.t / f.life);
      if (f.t >= f.life) {
        this.scene.remove(f.m);
        return false;
      }
      f.fn(k, dt);
      return true;
    });
  }

  static ring(p: THREE.Vector3, r: number, col: number, life = 0.4) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1, 32),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(p.x, 0.18, p.z);
    this.add(m, life, k => {
      m.scale.setScalar(0.3 + r * k);
      m.material.opacity = 1 - k;
    });
  }

  static ball(p: THREE.Vector3, r: number, col: number, life = 0.5) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }),
    );
    m.position.set(p.x, 1, p.z);
    this.add(m, life, k => {
      m.scale.setScalar(0.3 + r * k);
      m.material.opacity = 0.7 * (1 - k);
    });
  }

  static trail(from: THREE.Vector3, to: THREE.Vector3, col: number, life = 0.26, width = 0.38) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.max(0.25, Math.hypot(dx, dz));
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = -Math.atan2(dx, dz);
    m.position.set((from.x + to.x) * 0.5, 0.24, (from.z + to.z) * 0.5);
    this.add(m, life, k => {
      mat.opacity = (1 - k) * 0.72;
      m.scale.x = Math.max(0.15, 1 - k * 0.65);
    });
  }

  static sparks(pos: THREE.Vector3, col: number, count = 6, life = 0.24) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.1, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const list: { m: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.4;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), mat);
      grp.add(m);
      list.push({ m, vx: Math.cos(a) * 3.8, vy: 1.2 + Math.random() * 1.8, vz: Math.sin(a) * 3.8 });
    }
    this.add(grp, life, (k, dt) => {
      mat.opacity = (1 - k) * 0.94;
      for (const s of list) {
        s.m.position.x += s.vx * dt;
        s.m.position.y += s.vy * dt;
        s.m.position.z += s.vz * dt;
        s.m.scale.setScalar(1 - k * 0.6);
      }
    });
  }

  // Yasuo Basic Attack Crescent Slash
  static yasuoSlash(pos: THREE.Vector3, yaw: number, combo: number, crit = false, col?: number, accent?: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.35, pos.z);
    grp.rotation.y = yaw;

    // Tilt per 3-hit combo
    const tilts = [0.42, -0.18, -0.78];
    grp.rotation.z = tilts[combo % 3];
    if (combo % 3 === 1) grp.scale.x = -1;

    const edgeHex = crit ? (accent ?? 0xf59e0b) : (col ?? 0x38bdf8);
    const coreHex = crit ? 0xfff3b0 : col !== undefined ? lightenCol(col, 0.78) : 0xf0fbff;
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(coreHex) },
        uColorEdge: { value: new THREE.Color(edgeHex) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.rotation.y = -Math.PI * 0.5;
    grp.add(mesh);

    // Secondary crisp wind trail
    const outerTrail = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 2.75, 24, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: crit ? 0xfde047 : lightenCol(edgeHex, 0.45),
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outerTrail.rotation.x = -Math.PI / 2;
    outerTrail.rotation.z = -Math.PI * 0.5;
    grp.add(outerTrail);

    this.add(grp, 0.24, k => {
      mat.uniforms.uProgress.value = k * 1.15;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2.2);
      outerTrail.material.opacity = (1 - k) * 0.65;
      grp.scale.setScalar(0.95 + k * 0.18);
      if (combo % 3 === 1) grp.scale.x = -(0.95 + k * 0.18);
    });
  }

  // Yasuo Hit Spark Burst
  static yasuoHitSparks(pos: THREE.Vector3, crit = false, customCol?: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.25, pos.z);
    const col = customCol ?? (crit ? 0xfacc15 : 0x7dd3fc);
    const count = crit ? 14 : 9;
    const sparks: { mesh: THREE.Mesh; dir: THREE.Vector3; sp: number }[] = [];

    for (let i = 0; i < count; i++) {
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, crit ? 0.55 : 0.38),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffffff : col,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const elev = (Math.random() - 0.3) * 1.1;
      const dir = new THREE.Vector3(Math.cos(a), elev, Math.sin(a)).normalize();
      s.lookAt(dir);
      grp.add(s);
      sparks.push({ mesh: s, dir, sp: 4.5 + Math.random() * 4.5 });
    }

    if (crit) {
      const flash = new THREE.Mesh(
        new THREE.RingGeometry(0.2, 1.15, 20),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      flash.rotation.x = -Math.PI / 2;
      grp.add(flash);
    }

    this.add(grp, 0.28, (k, dt) => {
      sparks.forEach(sp => {
        sp.mesh.position.addScaledVector(sp.dir, sp.sp * dt);
        (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - k;
        sp.mesh.scale.z = 1 - k * 0.6;
      });
    });
  }

  // Yasuo Q1 / Q2 Steel Tempest Piercing Thrust
  static yasuoQThrust(pos: THREE.Vector3, dir: THREE.Vector3, range = 5.2, col = 0x38bdf8, accent = 0x7dd3fc) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.2, pos.z);
    const yaw = Math.atan2(dir.x, dir.z);
    grp.rotation.y = yaw;
    const hi = lightenCol(col, 0.72);

    // Piercing spear cone
    const lanceMat = new THREE.MeshBasicMaterial({
      color: hi,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lance = new THREE.Mesh(new THREE.ConeGeometry(0.32, range, 12, 1, true), lanceMat);
    lance.rotation.x = Math.PI / 2;
    lance.position.z = range * 0.5;
    grp.add(lance);

    // Outer sheath
    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.68, range * 0.92, 14, 1, true), outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.z = range * 0.48;
    grp.add(outer);

    // 3 Shockwave rings along thrust axis
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(0.45 + i * 0.16, 0.045, 6, 20),
        new THREE.MeshBasicMaterial({
          color: i === 0 ? 0xffffff : accent,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      r.position.z = 1.1 + i * 1.25;
      grp.add(r);
      rings.push(r);
    }

    // Foot dust kickup ring
    this.ring(pos, 1.8, hi, 0.3);

    this.add(grp, 0.3, k => {
      const s = Math.min(1, k * 3.2);
      lance.scale.set(1 - k * 0.5, s, 1 - k * 0.5);
      outer.scale.set(1 + k * 0.35, s, 1 + k * 0.35);
      lanceMat.opacity = (1 - k) * 0.95;
      outerMat.opacity = (1 - k) * 0.6;
      rings.forEach((r, idx) => {
        r.position.z += 0.18;
        r.scale.setScalar(1 + k * (0.9 + idx * 0.2));
        (r.material as THREE.MeshBasicMaterial).opacity = 1 - k;
      });
    });
  }

  // Yasuo EQ 360 Spin Slash (Beyblade)
  static yasuoEQSpin(pos: THREE.Vector3, radius: number, isStorm: boolean, col = 0x38bdf8, accent = 0x7dd3fc) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.1, pos.z);
    const edgeCol = isStorm ? accent : col;
    const hi = lightenCol(edgeCol, 0.72);

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(isStorm ? 0xffffff : hi) },
        uColorEdge: { value: new THREE.Color(edgeCol) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const spinMesh = new THREE.Mesh(fullSpinGeo, mat);
    spinMesh.scale.setScalar(radius / 3.4);
    grp.add(spinMesh);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.9, isStorm ? 0.16 : 0.09, 8, 36),
      new THREE.MeshBasicMaterial({
        color: lightenCol(edgeCol, 0.45),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);

    if (isStorm) {
      const funnel = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.15, radius * 0.55, 4.2, 20, 1, true),
        new THREE.ShaderMaterial({
          vertexShader: SLASH_VERT,
          fragmentShader: TORNADO_FRAG,
          uniforms: {
            uTime: { value: 0 },
            uFade: { value: 1 },
            uColorMain: { value: new THREE.Color(edgeCol) },
            uColorHigh: { value: new THREE.Color(hi) },
          },
          transparent: true,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      funnel.position.y = 1.6;
      grp.add(funnel);
      this.add(grp, 0.5, (k, dt) => {
        mat.uniforms.uProgress.value = k * 1.2;
        mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
        ring.scale.setScalar(0.8 + k * 0.45);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
        funnel.material.uniforms.uTime.value += dt;
        funnel.material.uniforms.uFade.value = 1 - k;
        funnel.rotation.y += dt * 14;
      });
    } else {
      this.add(grp, 0.34, (k, dt) => {
        mat.uniforms.uProgress.value = k * 1.25;
        mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
        grp.rotation.y += dt * 12;
        ring.scale.setScalar(0.85 + k * 0.3);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
      });
    }
  }

  // Yasuo E Dash Afterimage Wind Trail
  static yasuoDashTrail(from: THREE.Vector3, to: THREE.Vector3, col = 0x38bdf8, accent = 0x60a5fa) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.0, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    // Central wind speed ribbon
    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, len),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ribbon.rotation.x = -Math.PI / 2;
    grp.add(ribbon);

    // Side speed lines
    for (const sx of [-0.55, 0.55]) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, len * 0.9),
        new THREE.MeshBasicMaterial({
          color: lightenCol(col, 0.7),
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      line.position.set(sx, 0.25, 0);
      grp.add(line);
    }

    // 2 Ghost silhouettes along path
    for (let i = 0; i < 2; i++) {
      const ghost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.48, 1.9, 8),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.35 - i * 0.1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      ghost.position.set(0, 0.1, (i - 0.5) * len * 0.45);
      grp.add(ghost);
    }

    this.add(grp, 0.32, k => {
      grp.traverse(child => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity *= 1 - k * 0.12;
        }
      });
      grp.scale.x = 1 - k * 0.5;
    });
  }

  // Yasuo Airborne Knockup Burst
  static airborneBurst(pos: THREE.Vector3) {
    this.ring(pos, 2.2, 0x7dd3fc, 0.45);
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.35, 3.2, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pillar.position.set(pos.x, 1.6, pos.z);
    this.add(pillar, 0.45, (k, dt) => {
      pillar.rotation.y += dt * 10;
      pillar.scale.set(1 + k * 0.4, 1 + k * 0.5, 1 + k * 0.4);
      pillar.material.opacity = (1 - k) * 0.65;
    });
  }

  // Wind Wall Deflect Spark
  static windDeflect(pos: THREE.Vector3) {
    this.ring(pos, 1.5, 0xa5f3fc, 0.25);
    this.ball(pos, 1.2, 0xe0f2fe, 0.22);
  }

  // Yasuo R — Last Breath Omnislash Crisscross & Slam
  static yasuoUltSlash(pos: THREE.Vector3, slashIdx: number, col = 0x38bdf8, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 2.4, pos.z);
    const angles = [
      [0.85, 0.4, 0.5],
      [-0.75, 1.6, -0.6],
      [0.15, -0.8, 0.9],
    ];
    const [rx, ry, rz] = angles[slashIdx % 3];
    grp.rotation.set(rx, ry, rz);

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uColorEdge: { value: new THREE.Color(slashIdx === 2 ? accent : col) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arc = new THREE.Mesh(bigSlashGeo, mat);
    grp.add(arc);

    // Sharp straight line slash beam across center
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.12, 0.12),
      new THREE.MeshBasicMaterial({
        color: lightenCol(col, 0.72),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(beam);

    this.add(grp, 0.35, k => {
      mat.uniforms.uProgress.value = k * 1.3;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      beam.material.opacity = (1 - k) * 0.95;
      beam.scale.y = 1 - k * 0.8;
      grp.scale.setScalar(1.0 + k * 0.25);
    });
  }

  static yasuoUltSlam(pos: THREE.Vector3, col = 0x38bdf8, accent = 0xfef08a) {
    const hi = lightenCol(col, 0.7);
    this.ring(pos, 6.2, col, 0.55);
    this.ring(pos, 4.4, accent, 0.45);
    this.ball(pos, 3.8, lightenCol(col, 0.35), 0.4);

    // Towering shockwave wind dome
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 1.4, 5.2, 24, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: SLASH_VERT,
        fragmentShader: TORNADO_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uFade: { value: 1 },
          uColorMain: { value: new THREE.Color(col) },
          uColorHigh: { value: new THREE.Color(hi) },
        },
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    dome.position.set(pos.x, 2.5, pos.z);
    this.add(dome, 0.55, (k, dt) => {
      dome.material.uniforms.uTime.value += dt * 1.5;
      dome.material.uniforms.uFade.value = 1 - k;
      dome.scale.set(1 + k * 0.5, 1 - k * 0.3, 1 + k * 0.5);
      dome.rotation.y += dt * 12;
    });
  }

  // Yone Dual-Sword Basic Attack Crescent (Steel vs Azakana Demon Blade)
  static yoneSlash(pos: THREE.Vector3, yaw: number, isAzakana: boolean, crit = false, col?: number, accent?: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.35, pos.z);
    grp.rotation.y = yaw;
    grp.rotation.z = isAzakana ? -0.34 : 0.38;
    if (isAzakana) grp.scale.x = -1;

    const azCol = col ?? 0xf43f5e;
    const stCol = accent ?? 0x38bdf8;
    const edgeCol = crit ? 0xf59e0b : isAzakana ? azCol : stCol;
    const coreCol = crit ? 0xfef08a : lightenCol(edgeCol, 0.78);

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(coreCol) },
        uColorEdge: { value: new THREE.Color(edgeCol) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.rotation.y = -Math.PI * 0.5;
    if (isAzakana) mesh.scale.setScalar(1.08);
    grp.add(mesh);

    const outerTrail = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.85, 24, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: isAzakana ? lightenCol(azCol, 0.25) : lightenCol(stCol, 0.45),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outerTrail.rotation.x = -Math.PI / 2;
    outerTrail.rotation.z = -Math.PI * 0.5;
    grp.add(outerTrail);

    this.add(grp, 0.24, k => {
      mat.uniforms.uProgress.value = k * 1.18;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2.1);
      outerTrail.material.opacity = (1 - k) * 0.65;
      const sc = 0.96 + k * 0.2;
      grp.scale.set(isAzakana ? -sc : sc, sc, sc);
    });
  }

  // Yone Q1 / Q2 Mortal Steel Thrust
  static yoneQThrust(pos: THREE.Vector3, dir: THREE.Vector3, range = 5.4, col = 0xf43f5e, accent = 0xf8fafc) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.25, pos.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const lanceMat = new THREE.MeshBasicMaterial({
      color: lightenCol(accent, 0.7),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lance = new THREE.Mesh(new THREE.ConeGeometry(0.28, range, 12, 1, true), lanceMat);
    lance.rotation.x = Math.PI / 2;
    lance.position.z = range * 0.5;
    grp.add(lance);

    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.65, range * 0.9, 14, 1, true), outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.z = range * 0.48;
    grp.add(outer);

    this.ring(pos, 1.7, lightenCol(col, 0.45), 0.28);

    this.add(grp, 0.28, k => {
      const s = Math.min(1, k * 3.5);
      lance.scale.set(1 - k * 0.5, s, 1 - k * 0.5);
      outer.scale.set(1 + k * 0.35, s, 1 + k * 0.35);
      lanceMat.opacity = (1 - k) * 0.95;
      outerMat.opacity = (1 - k) * 0.58;
    });
  }

  // Yone W Spirit Cleave (Wide Azakana Arc)
  static yoneWCleave(pos: THREE.Vector3, dir: THREE.Vector3, range = 5.8, col = 0xf43f5e, accent = 0xa855f7) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.35, pos.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);
    grp.rotation.z = -0.14;

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(lightenCol(col, 0.8)) },
        uColorEdge: { value: new THREE.Color(col) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arc = new THREE.Mesh(yoneCleaveGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    arc.scale.setScalar(range / 5.4);
    grp.add(arc);

    const violetShadow = new THREE.Mesh(
      new THREE.RingGeometry(1.8, range, 24, 1, -Math.PI * 0.34, Math.PI * 0.68),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    violetShadow.rotation.x = -Math.PI / 2;
    violetShadow.rotation.z = -Math.PI * 0.5;
    grp.add(violetShadow);

    this.add(grp, 0.34, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      violetShadow.material.opacity = (1 - k) * 0.52;
      grp.scale.setScalar(0.95 + k * 0.16);
    });
  }

  // Yone E Soul Unbound Rush
  static yoneERush(from: THREE.Vector3, to: THREE.Vector3, col = 0xf43f5e, accent = 0x60a5fa) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.0, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, len),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ribbon.rotation.x = -Math.PI / 2;
    grp.add(ribbon);

    for (const sx of [-0.5, 0.5]) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, len * 0.95),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      line.position.set(sx, 0.3, 0);
      grp.add(line);
    }

    this.add(grp, 0.36, k => {
      ribbon.material.opacity = (1 - k) * 0.6;
      grp.scale.x = 1 - k * 0.5;
    });
  }

  // Yone E Snap Back & Azakana Mark Detonation
  static yoneESnap(from: THREE.Vector3, to: THREE.Vector3, markTargets: THREE.Vector3[], col = 0xf43f5e, accent = 0x38bdf8) {
    this.yoneERush(from, to, col, accent);
    this.ring(to, 2.6, accent, 0.45);
    markTargets.forEach(pos => {
      this.ring(pos, 2.8, col, 0.5);
      this.ball(pos, 2.1, accent, 0.42);
      // X slash mark detonation
      this.yoneSlash(pos, 0.4, true, false, col, accent);
      this.yoneSlash(pos, -1.2, false, false, col, accent);
    });
  }

  // Yone R Fate Sealed Telegraph Corridor
  static yoneUltTelegraph(pos: THREE.Vector3, dir: THREE.Vector3, range = 13.5, duration = 0.38, col = 0xf43f5e) {
    const grp = new THREE.Group();
    const mid = pos.clone().addScaledVector(dir, range * 0.5);
    grp.position.set(mid.x, 0.14, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, range),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    grp.add(floor);

    for (const sx of [-1.65, 1.65]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, range),
        new THREE.MeshBasicMaterial({
          color: lightenCol(col, 0.5),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      rail.position.set(sx, 0.08, 0);
      grp.add(rail);
    }

    this.add(grp, duration, k => {
      floor.material.opacity = 0.22 + k * 0.38;
    });
  }

  // Yone R Fate Sealed Rift Slash
  static yoneUltRift(from: THREE.Vector3, to: THREE.Vector3, col = 0xf43f5e, accent = 0xa855f7) {
    const dir = to.clone().sub(from);
    const len = Math.max(1, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.5, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    // Towering glowing rift wall
    const rift = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 3.2, len),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(rift);

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.2, len * 1.02),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(core);

    // X-cross blades at endpoint
    this.yoneSlash(to, Math.atan2(dir.x, dir.z) + 0.5, true, false, col, accent);
    this.yoneSlash(to, Math.atan2(dir.x, dir.z) - 0.5, false, false, col, accent);
    this.ring(to, 4.6, col, 0.55);
    this.ball(to, 3.2, accent, 0.45);

    this.add(grp, 0.48, k => {
      rift.scale.set(1 + k * 2.4, 1 - k * 0.4, 1);
      rift.material.opacity = (1 - k) * 0.85;
      core.material.opacity = 1 - k;
    });
  }

  // Garen Broadsword Slash & Decisive Strike
  static garenSlash(pos: THREE.Vector3, yaw: number, isQ = false, crit = false, col?: number, accent?: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.38, pos.z);
    grp.rotation.y = yaw;
    grp.rotation.z = isQ ? 0.05 : -0.32;

    const edgeCol = isQ ? (accent ?? 0xf59e0b) : (col ?? 0x60a5fa);
    const coreCol = isQ || crit ? lightenCol(edgeCol, 0.72) : lightenCol(edgeCol, 0.82);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(coreCol) },
        uColorEdge: { value: new THREE.Color(edgeCol) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arc = new THREE.Mesh(isQ ? bigSlashGeo : slashGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    grp.add(arc);

    if (isQ) {
      this.ring(pos, 2.9, edgeCol, 0.42);
      this.ball(pos, 1.8, coreCol, 0.3);
    }

    this.add(grp, isQ ? 0.34 : 0.24, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      grp.scale.setScalar(1.0 + k * 0.22);
    });
  }

  // Garen E Judgment Vortex Ring
  static garenSpinVortex(pos: THREE.Vector3, rad: number, col = 0xf59e0b, accent = 0xfde047) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(lightenCol(accent, 0.55)) },
        uColorEdge: { value: new THREE.Color(col) },
        uOpacity: { value: 0.9 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const spin = new THREE.Mesh(fullSpinGeo, mat);
    spin.scale.setScalar(rad / 3.4);
    grp.add(spin);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rad * 0.92, 0.08, 6, 32),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);

    this.add(grp, 0.36, (k, dt) => {
      mat.uniforms.uProgress.value = k * 1.3;
      mat.uniforms.uOpacity.value = (1 - Math.pow(k, 2)) * 0.9;
      grp.rotation.y += dt * 16;
      ring.scale.setScalar(0.9 + k * 0.2);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.72;
    });
  }

  // Garen R Demacian Justice Ground Rune Seal
  static garenJusticeSeal(pos: THREE.Vector3, duration = 0.85, col = 0x38bdf8, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(4.8, 5.5, 36),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;

    const inner = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.7, 8),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    grp.add(outer, inner);

    this.add(grp, duration, (k, dt) => {
      inner.rotation.z += dt * 3.5;
      outer.scale.setScalar(0.85 + k * 0.2);
      outer.material.opacity = 0.45 + Math.sin(k * Math.PI) * 0.45;
    });
  }

  // Diana Basic Attack & 3rd-Hit Moonsilver Blade Cleave
  static dianaSlash(pos: THREE.Vector3, yaw: number, step: number, isPassive: boolean, col?: number, accent?: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.3, pos.z);
    grp.rotation.y = yaw;
    if (!isPassive) {
      grp.rotation.z = step % 2 === 0 ? 0.36 : -0.34;
      if (step % 2 === 1) grp.scale.x = -1;
    }

    const edgeCol = isPassive ? (col ?? 0xc084fc) : (accent ?? col ?? 0x818cf8);
    const coreCol = isPassive ? 0xffffff : lightenCol(edgeCol, 0.78);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(coreCol) },
        uColorEdge: { value: new THREE.Color(edgeCol) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arc = new THREE.Mesh(isPassive ? fullSpinGeo : slashGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    if (isPassive) arc.scale.setScalar(0.92);
    grp.add(arc);

    if (isPassive) {
      this.ring(pos, 3.2, edgeCol, 0.38);
      this.ball(pos, 1.9, coreCol, 0.28);
    }

    this.add(grp, isPassive ? 0.36 : 0.24, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      const sc = 0.96 + k * 0.22;
      grp.scale.set(!isPassive && step % 2 === 1 ? -sc : sc, sc, sc);
    });
  }

  // Diana Moonlight Mark Ring & W Orb Burst
  static dianaMoonlightMark(pos: THREE.Vector3, col = 0xe9d5ff) {
    this.ring(pos, 1.65, col, 0.4);
  }

  static dianaOrbBurst(pos: THREE.Vector3, col = 0xc4b5fd) {
    this.ring(pos, 2.2, col, 0.32);
    this.ball(pos, 1.45, lightenCol(col, 0.65), 0.26);
  }

  // Diana E Lunar Rush Dash Streak
  static dianaDashTrail(from: THREE.Vector3, to: THREE.Vector3, isReset: boolean, col = 0x818cf8, accent = 0xe9d5ff) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.05, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const ribbon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, len),
      new THREE.MeshBasicMaterial({
        color: isReset ? accent : col,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ribbon.rotation.x = -Math.PI / 2;
    grp.add(ribbon);

    for (const sx of [-0.45, 0.45]) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.07, len * 0.92),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      line.position.set(sx, 0.25, 0);
      grp.add(line);
    }

    this.add(grp, 0.34, k => {
      ribbon.material.opacity = (1 - k) * 0.68;
      grp.scale.x = 1 - k * 0.55;
    });
  }

  // Diana R Moonfall Pull Vortex & Lunar Eruption Pillar
  static dianaMoonfallPull(pos: THREE.Vector3, rad = 6.2, col = 0xc4b5fd) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);

    const outer = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.9, rad, 40),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outer.rotation.x = -Math.PI / 2;

    const innerCrescent = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.2, 28, 1, 0, Math.PI * 1.45),
      new THREE.MeshBasicMaterial({
        color: lightenCol(col, 0.7),
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerCrescent.rotation.x = -Math.PI / 2;
    grp.add(outer, innerCrescent);

    this.add(grp, 0.85, (k, dt) => {
      outer.scale.setScalar(1.05 - k * 0.72);
      outer.material.opacity = 0.85 * (1 - k * 0.3);
      innerCrescent.rotation.z += dt * 7;
      innerCrescent.scale.setScalar(0.8 + k * 0.7);
    });
  }

  static dianaMoonfallBoom(pos: THREE.Vector3, rad = 6.2, col = 0x818cf8, accent = 0xe9d5ff) {
    this.ring(pos, rad * 1.1, accent, 0.6);
    this.ring(pos, rad * 0.75, col, 0.48);
    this.ball(pos, rad * 0.62, lightenCol(col, 0.4), 0.42);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.52, rad * 0.25, 16, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    pillar.position.set(pos.x, 8, pos.z);
    this.add(pillar, 0.55, k => {
      pillar.scale.set(1 + k * 0.45, 1, 1 + k * 0.45);
      pillar.material.opacity = (1 - k) * 0.78;
    });
  }

  // Pyke Basic Attack Abyssal Tear Slash
  static pykeSlash(pos: THREE.Vector3, yaw: number, step: number, crit: boolean, col = 0x0d9488, accent = 0x2dd4bf) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.25, pos.z);
    grp.rotation.y = yaw;
    grp.rotation.z = step % 2 === 0 ? 0.32 : -0.3;
    if (step % 2 === 1) grp.scale.x = -1;

    const edge = crit ? accent : col;
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(crit ? 0xf43f5e : lightenCol(edge, 0.75)) },
        uColorEdge: { value: new THREE.Color(edge) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arc = new THREE.Mesh(slashGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    arc.scale.setScalar(0.95);
    grp.add(arc);

    this.add(grp, 0.22, k => {
      mat.uniforms.uProgress.value = k * 1.28;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      const sc = 0.94 + k * 0.24;
      grp.scale.set(step % 2 === 1 ? -sc : sc, sc, sc);
    });
  }

  // Pyke Q Bone Skewer Hook Pull Wake
  static pykeHookPull(from: THREE.Vector3, to: THREE.Vector3, col = 0x2dd4bf) {
    this.ring(from, 1.9, col, 0.35);
    this.ring(to, 1.7, lightenCol(col, 0.4), 0.35);

    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.15, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const chainMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 8), chainMat);
    chain.rotation.x = Math.PI / 2;
    grp.add(chain);

    this.add(grp, 0.32, k => {
      chainMat.opacity = (1 - k) * 0.92;
      chain.scale.set(1 - k * 0.5, 1, 1 - k * 0.5);
    });
  }

  // Pyke W Ghostwater Dive Shark-Fin & Sea-Mist Ripples
  static pykeDiveRipple(pos: THREE.Vector3, col = 0x0d9488, accent = 0x2dd4bf) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.35, 24),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    r1.rotation.x = -Math.PI / 2;

    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.quadraticCurveTo(0.2, 0.55, -0.15, 0.95);
    finShape.quadraticCurveTo(-0.35, 0.45, -0.45, 0);
    finShape.closePath();
    const fin = new THREE.Mesh(
      new THREE.ShapeGeometry(finShape),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    fin.rotation.y = Math.PI / 2;
    fin.position.y = 0.06;
    grp.add(r1, fin);

    this.add(grp, 0.45, k => {
      r1.scale.setScalar(0.85 + k * 1.15);
      r1.material.opacity = (1 - k) * 0.72;
      fin.material.opacity = (1 - k) * 0.78;
      fin.position.y = 0.06 - k * 0.25;
    });
  }

  // Pyke E Phantom Undertow Dash Wake
  static pykeUndertowDash(from: THREE.Vector3, to: THREE.Vector3, col = 0x14b8a6) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 0.25, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const wake = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, len),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    wake.rotation.x = -Math.PI / 2;
    grp.add(wake);

    this.add(grp, 0.42, k => {
      wake.material.opacity = (1 - k) * 0.65;
      grp.scale.x = 1 - k * 0.45;
    });
  }

  // Pyke E Drowned Phantom Snap-Back Corridor Stun Wave
  static pykePhantomReturn(from: THREE.Vector3, to: THREE.Vector3, col = 0x2dd4bf, accent = 0x5eead4) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 0.65, mid.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);

    const surgeMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.45, len), surgeMat);
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.75, len),
      new THREE.MeshBasicMaterial({
        color: lightenCol(accent, 0.78),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    grp.add(beam, core);

    this.ring(from, 2.2, col, 0.38);
    this.ring(to, 2.4, accent, 0.38);

    this.add(grp, 0.38, k => {
      surgeMat.opacity = (1 - k) * 0.88;
      grp.scale.set(1 + k * 0.35, 1 - k * 0.65, 1);
    });
  }

  // Pyke R Death from Below — Massive Glowing X Abyssal Strike!
  static pykeUltX(pos: THREE.Vector3, executed: boolean, col = 0x2dd4bf, accent = 0xf43f5e) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const colMain = executed ? accent : col;
    const colCore = executed ? lightenCol(accent, 0.72) : lightenCol(col, 0.68);

    const armMat = new THREE.MeshBasicMaterial({
      color: colMain,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: colCore,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (const rotY of [Math.PI / 4, -Math.PI / 4]) {
      const arm = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.05), armMat);
      arm.rotation.x = -Math.PI / 2;
      arm.rotation.z = rotY;
      const coreArm = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 0.36), coreMat);
      coreArm.rotation.x = -Math.PI / 2;
      coreArm.rotation.z = rotY;
      coreArm.position.y = 0.04;
      grp.add(arm, coreArm);
    }

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.85, 32), armMat);
    outerRing.rotation.x = -Math.PI / 2;
    grp.add(outerRing);

    if (executed) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 0.45, 13, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: accent,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      pillar.position.y = 6.5;
      grp.add(pillar);
    }

    this.ball(pos, executed ? 4.4 : 3.1, colMain, 0.42);
    this.add(grp, executed ? 0.65 : 0.48, k => {
      armMat.opacity = (1 - Math.pow(k, 1.5)) * 0.94;
      coreMat.opacity = (1 - Math.pow(k, 1.5)) * 0.98;
      const sc = 0.85 + Math.min(1, k * 2.2) * 0.25;
      grp.scale.set(sc, 1, sc);
    });
  }

  static akaliPassiveSlash(pos: THREE.Vector3, yaw: number, col = 0x10b981, accent = 0xfef08a) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.25, pos.z);
    grp.rotation.y = yaw;
    grp.rotation.z = 0.14;

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(accent) },
        uColorEdge: { value: new THREE.Color(col) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(fullSpinGeo, mat);
    mesh.rotation.y = -Math.PI * 0.5;
    mesh.scale.setScalar(1.05);
    grp.add(mesh);

    this.add(grp, 0.28, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2.0);
      grp.scale.setScalar(0.95 + k * 0.22);
    });
    this.ring(pos, 3.6, lightenCol(col, 0.35), 0.34);
    this.yasuoHitSparks(pos, true, accent);
  }

  static akaliFivePointStrike(pos: THREE.Vector3, yaw: number, col = 0x10b981, accent = 0xa7f3d0) {
    const grp = new THREE.Group();
    grp.position.copy(pos);
    grp.rotation.y = yaw;

    // 5 fanned kunai streaks + cone wave
    const coneMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.25),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(createSlashArcGeometry(1.1, 5.2, Math.PI * 0.56, 26), coneMat);
    arc.position.y = 1.15;
    arc.rotation.y = -Math.PI * 0.5;
    grp.add(arc);

    const tipMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const tipArc = new THREE.Mesh(createSlashArcGeometry(4.15, 5.35, Math.PI * 0.56, 26), tipMat);
    tipArc.position.y = 1.18;
    tipArc.rotation.y = -Math.PI * 0.5;
    grp.add(tipArc);

    const kunais: { mesh: THREE.Group; ang: number }[] = [];
    for (let i = -2; i <= 2; i++) {
      const ang = i * 0.21;
      const kGrp = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.72, 4),
        new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      blade.rotation.x = Math.PI / 2;
      blade.scale.set(1, 1, 0.35);
      const trail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.08, 1.4, 6),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.68;
      kGrp.add(blade, trail);
      kGrp.position.set(Math.sin(ang) * 0.9, 1.2, Math.cos(ang) * 0.9);
      kGrp.rotation.y = ang;
      grp.add(kGrp);
      kunais.push({ mesh: kGrp, ang });
    }

    this.add(grp, 0.32, k => {
      const ease = 1 - Math.pow(1 - k, 2.4);
      coneMat.opacity = (1 - k) * 0.65;
      tipMat.opacity = (1 - k) * 0.92;
      const sc = 0.55 + ease * 0.55;
      arc.scale.setScalar(sc);
      tipArc.scale.setScalar(0.65 + ease * 0.42);
      for (const item of kunais) {
        const d = 0.9 + ease * 4.4;
        item.mesh.position.set(Math.sin(item.ang) * d, 1.2, Math.cos(item.ang) * d);
        item.mesh.scale.setScalar(1 - k * 0.35);
      }
    });
  }

  static akaliDashTrail(from: THREE.Vector3, to: THREE.Vector3, colMain = 0x10b981, colAccent = 0xecfdf5) {
    const dir = to.clone().sub(from);
    const len = Math.max(0.5, dir.length());
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const yaw = Math.atan2(dir.x, dir.z);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.15, mid.z);
    grp.rotation.y = yaw;

    const ribbonMat = new THREE.MeshBasicMaterial({
      color: colMain,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, len), ribbonMat);
    const coreMat = new THREE.MeshBasicMaterial({
      color: colAccent,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, len), coreMat);
    grp.add(ribbon, core);

    this.add(grp, 0.34, k => {
      ribbonMat.opacity = (1 - k) * 0.78;
      coreMat.opacity = (1 - k) * 0.9;
      grp.scale.x = 1 - k * 0.65;
    });
  }

  static akaliMarkRing(pos: THREE.Vector3, col = 0x34d399) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.8, 4.5, 36), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);
    this.add(grp, 0.36, k => {
      ringMat.opacity = (1 - k) * 0.88;
      const sc = 0.72 + k * 0.32;
      grp.scale.set(sc, 1, sc);
    });
  }

  static akaliExecFinisher(pos: THREE.Vector3, yaw: number, isR2: boolean, col = 0x10b981, accent = 0xf43f5e) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.28, pos.z);
    grp.rotation.y = yaw;

    const edge = isR2 ? accent : col;
    const mat1 = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(isR2 ? 0xfef08a : lightenCol(col, 0.75)) },
        uColorEdge: { value: new THREE.Color(edge) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc1 = new THREE.Mesh(bigSlashGeo, mat1);
    arc1.rotation.y = -Math.PI * 0.5;
    arc1.rotation.z = 0.42;
    arc1.scale.setScalar(isR2 ? 1.38 : 1.08);
    grp.add(arc1);

    let mat2: THREE.ShaderMaterial | null = null;
    if (isR2) {
      mat2 = mat1.clone();
      mat2.uniforms.uColorEdge.value = new THREE.Color(col);
      const arc2 = new THREE.Mesh(bigSlashGeo, mat2);
      arc2.rotation.y = -Math.PI * 0.5;
      arc2.rotation.z = -0.45;
      arc2.scale.setScalar(1.32);
      grp.add(arc2);
    }

    this.add(grp, isR2 ? 0.36 : 0.28, k => {
      mat1.uniforms.uProgress.value = k * 1.2;
      mat1.uniforms.uOpacity.value = 1 - Math.pow(k, 2.0);
      if (mat2) {
        mat2.uniforms.uProgress.value = k * 1.2;
        mat2.uniforms.uOpacity.value = 1 - Math.pow(k, 2.0);
      }
      grp.scale.setScalar(0.92 + k * 0.28);
    });

    this.ring(pos, isR2 ? 5.2 : 3.5, edge, isR2 ? 0.44 : 0.3);
    if (isR2) {
      this.ball(pos, 2.8, accent, 0.36);
      this.yasuoHitSparks(pos, true, accent);
    }
    this.yasuoHitSparks(pos, isR2, col);
  }

  static mordeMaceSlash(pos: THREE.Vector3, yaw: number, step: number, crit: boolean, col = 0x14b8a6) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.48, pos.z);
    grp.rotation.y = yaw;
    grp.rotation.z = step % 2 === 0 ? 0.22 : -0.22;
    if (step % 2 === 1) grp.scale.x = -1;

    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(crit ? 0xfef08a : lightenCol(col, 0.72)) },
        uColorEdge: { value: new THREE.Color(col) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(bigSlashGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    arc.scale.setScalar(0.95);
    grp.add(arc);

    this.add(grp, 0.28, k => {
      mat.uniforms.uProgress.value = k * 1.15;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2.0);
      const sc = 0.94 + k * 0.16;
      grp.scale.set(step % 2 === 1 ? -sc : sc, sc, sc);
    });
  }

  static mordeObliterate(pos: THREE.Vector3, yaw: number, isolated: boolean, col = 0x14b8a6, accent = 0x5eead4) {
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const center = pos.clone().addScaledVector(dir, 3.0);
    const grp = new THREE.Group();
    grp.position.set(center.x, 0.12, center.z);
    grp.rotation.y = yaw;

    const fissureMat = new THREE.MeshBasicMaterial({
      color: isolated ? accent : col,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const darkCrackMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).multiplyScalar(0.22).getHex(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    const slamZone = new THREE.Mesh(new THREE.BoxGeometry(isolated ? 2.5 : 2.2, 0.06, 5.4), darkCrackMat);
    const soulBeam = new THREE.Mesh(new THREE.BoxGeometry(isolated ? 1.15 : 0.75, 0.14, 5.6), fissureMat);
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(1.8, isolated ? 2.9 : 2.35, 32),
      new THREE.MeshBasicMaterial({
        color: isolated ? lightenCol(accent, 0.4) : accent,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.z = 0.8;
    grp.add(slamZone, soulBeam, impactRing);

    const maceShock = new THREE.Mesh(
      new THREE.CylinderGeometry(isolated ? 1.85 : 1.3, 0.35, isolated ? 5.8 : 3.6, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: isolated ? accent : col,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    maceShock.position.set(0, isolated ? 2.9 : 1.8, 1.0);
    grp.add(maceShock);

    this.ball(center, isolated ? 3.2 : 2.2, accent, 0.38);
    this.add(grp, 0.48, k => {
      const fade = 1 - Math.pow(k, 1.6);
      fissureMat.opacity = fade * 0.92;
      darkCrackMat.opacity = fade * 0.85;
      (impactRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
      (maceShock.material as THREE.MeshBasicMaterial).opacity = fade * 0.65;
      maceShock.scale.set(1 + k * 0.45, 1, 1 + k * 0.45);
    });
  }

  static mordeDeathsGrasp(origin: THREE.Vector3, dir: THREE.Vector3, range = 9.2, col = 0x0d9488, accent = 0x5eead4) {
    const yaw = Math.atan2(dir.x, dir.z);
    const grp = new THREE.Group();
    grp.position.set(origin.x, 0.14, origin.z);
    grp.rotation.y = yaw;

    const corridorMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const corridor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, range), corridorMat);
    corridor.position.z = range * 0.5;
    grp.add(corridor);

    // Colossal 5-talon iron-spectral claw sweeping backward toward Mordekaiser
    const claw = new THREE.Group();
    const clawMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const palm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.85), clawMat);
    palm.position.y = 0.85;
    claw.add(palm);

    for (let i = -2; i <= 2; i++) {
      const finger = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 5), clawMat);
      finger.position.set(i * 0.46, 0.95, 0.78);
      finger.rotation.x = Math.PI * 0.52;
      claw.add(finger);
    }
    claw.position.z = range;
    grp.add(claw);

    this.add(grp, 0.48, k => {
      const pull = Math.min(1, k * 1.35);
      claw.position.z = THREE.MathUtils.lerp(range, 1.2, pull);
      clawMat.opacity = (1 - Math.pow(k, 2.0)) * 0.95;
      corridorMat.opacity = (1 - k) * 0.48;
    });
  }

  static mordeRealmCast(from: THREE.Vector3, to: THREE.Vector3, col = 0x14b8a6, accent = 0x5eead4) {
    this.ring(from, 5.5, col, 0.55);
    this.ring(to, 4.8, accent, 0.55);
    this.ball(to, 3.6, col, 0.5);
  }

  // LoL-style CS Gold Coin Drop + Arc toward killer
  static csCoinDrop(from: THREE.Vector3, to: THREE.Vector3) {
    const grp = new THREE.Group();
    const start = from.clone();
    const target = to.clone();
    const coinMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), coinMat);
    coin.rotation.x = Math.PI / 2;
    grp.add(coin);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.04, 6, 16), rimMat);
    grp.add(halo);

    const sparks: { m: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), rimMat);
      const a = (i / 6) * Math.PI * 2;
      sparks.push({ m: sp, vx: Math.cos(a) * 2.2, vy: 2.0 + Math.random() * 1.4, vz: Math.sin(a) * 2.2 });
      grp.add(sp);
    }

    grp.position.set(start.x, 0.65, start.z);
    this.add(grp, 0.56, k => {
      const pop = k < 0.35 ? k / 0.35 : 1;
      const pull = k > 0.3 ? (k - 0.3) / 0.7 : 0;
      const easePull = pull * pull;
      grp.position.x = THREE.MathUtils.lerp(start.x, target.x, easePull);
      grp.position.z = THREE.MathUtils.lerp(start.z, target.z, easePull);
      grp.position.y = 0.65 + Math.sin(pop * Math.PI * 0.85) * 1.65 - easePull * 0.35;
      coin.rotation.z += 0.28;
      halo.rotation.y += 0.22;
      const fade = k > 0.78 ? (1 - k) / 0.22 : 1;
      coinMat.opacity = fade;
      rimMat.opacity = fade * 0.9;
      for (const s of sparks) {
        s.m.position.set(s.vx * k * 0.5, s.vy * k * 0.5 - k * k * 1.2, s.vz * k * 0.5);
        s.m.scale.setScalar(Math.max(0.01, 1 - k));
      }
    });
  }

  // LoL Summoner Spell VFX
  static flashBlink(from: THREE.Vector3, to: THREE.Vector3) {
    const burst = (p: THREE.Vector3, isOut: boolean) => {
      const grp = new THREE.Group();
      grp.position.set(p.x, 0.15, p.z);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.35, 24), ringMat);
      disc.rotation.x = -Math.PI / 2;
      grp.add(disc);

      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.75, 2.8, 14, 1, true), coreMat);
      pillar.position.y = 1.4;
      grp.add(pillar);

      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), ringMat);
        shard.position.set(Math.cos(a) * 0.9, 0.9 + (i % 2) * 0.5, Math.sin(a) * 0.9);
        grp.add(shard);
      }

      this.add(grp, 0.38, k => {
        grp.scale.setScalar(isOut ? 1 + k * 0.85 : 1.5 - k * 0.35);
        grp.rotation.y += 0.14;
        ringMat.opacity = (1 - k) * 0.95;
        coreMat.opacity = (1 - k) * 0.72;
      });
    };
    burst(from, true);
    burst(to, false);
  }

  static igniteBurn(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.25, pos.z);
    const mat1 = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mat2 = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35, 6), i % 2 === 0 ? mat1 : mat2);
      flame.position.set(Math.cos(a) * 0.52, 0.65, Math.sin(a) * 0.52);
      grp.add(flame);
    }
    this.add(grp, 0.42, k => {
      grp.position.y = 0.25 + k * 0.95;
      grp.rotation.y += 0.16;
      grp.scale.set(1 - k * 0.3, 1 + k * 0.5, 1 - k * 0.3);
      mat1.opacity = (1 - k) * 0.85;
      mat2.opacity = (1 - k) * 0.9;
    });
  }

  static smiteBolt(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.1, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.58, 12, 8), mat);
    bolt.position.y = 6;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 12, 6), coreMat);
    inner.position.y = 6;
    const crater = new THREE.Mesh(new THREE.RingGeometry(0.7, 2.2, 24), mat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.y = 0.14;
    grp.add(bolt, inner, crater);

    this.add(grp, 0.36, k => {
      mat.opacity = (1 - k) * 0.96;
      coreMat.opacity = (1 - k) * 0.95;
      crater.scale.setScalar(0.6 + k * 0.9);
      bolt.scale.set(1 - k * 0.5, 1, 1 - k * 0.5);
    });
  }

  static healBurst(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.75, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);

    const plusA = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.12), mat);
    plusA.position.y = 1.8;
    const plusB = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 0.12), mat);
    plusB.position.y = 1.8;
    grp.add(plusA, plusB);

    this.add(grp, 0.55, k => {
      ring.scale.setScalar(0.65 + k * 0.9);
      plusA.position.y = 1.5 + k * 1.4;
      plusB.position.y = 1.5 + k * 1.4;
      plusA.rotation.y += 0.12;
      plusB.rotation.y += 0.12;
      mat.opacity = (1 - k) * 0.88;
    });
  }

  static barrierDome(pos: THREE.Vector3) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.48,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 1), mat);
    dome.position.set(pos.x, 1.35, pos.z);
    this.add(dome, 0.65, k => {
      dome.rotation.y += 0.08;
      dome.scale.setScalar(0.92 + Math.sin(k * Math.PI) * 0.22);
      mat.opacity = (1 - k) * 0.55;
    });
  }

  static ghostTrail(pos: THREE.Vector3) {
    this.ring(pos, 2.4, 0x38bdf8, 0.45);
    this.ball(pos, 1.8, 0x7dd3fc, 0.45);
  }

  static exhaustMark(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.18, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.45, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.4, 2.8, 12, 1, true), mat);
    beam.position.y = 1.4;
    grp.add(ring, beam);
    this.add(grp, 0.55, k => {
      ring.scale.setScalar(1.3 - k * 0.5);
      beam.scale.set(1.2 - k * 0.5, 1, 1.2 - k * 0.5);
      mat.opacity = (1 - k) * 0.9;
    });
  }

  static cleanseBurst(pos: THREE.Vector3) {
    this.ring(pos, 2.8, 0x7dd3fc, 0.48);
    this.ring(pos, 1.9, 0xfef08a, 0.42);
    this.ball(pos, 2.1, 0xe0f2fe, 0.45);
  }

  static teleportPillar(pos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.15, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 9, 18, 1, true), mat);
    beam.position.y = 4.5;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.0, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(beam, ring);
    this.add(grp, 1.2, k => {
      beam.rotation.y += 0.1;
      ring.rotation.z -= 0.08;
      mat.opacity = Math.sin(k * Math.PI) * 0.75;
    });
  }

  static clarityWave(pos: THREE.Vector3) {
    this.ring(pos, 4.2, 0x60a5fa, 0.55);
    this.ball(pos, 2.3, 0x93c5fd, 0.5);
  }

  // Sylas VFX
  static sylasPassiveSpin(pos: THREE.Vector3, col = 0xc084fc, accent = 0xfef08a) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);
    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const whipRing = new THREE.Mesh(new THREE.RingGeometry(2.1, 3.35, 32), outerMat);
    whipRing.rotation.x = -Math.PI / 2;
    const coreRing = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.85, 28), innerMat);
    coreRing.rotation.x = -Math.PI / 2;
    grp.add(whipRing, coreRing);

    this.add(grp, 0.34, k => {
      grp.scale.setScalar(0.62 + k * 0.55);
      grp.rotation.y += 0.35;
      outerMat.opacity = (1 - k) * 0.9;
      innerMat.opacity = (1 - k) * 0.88;
    });
  }

  static sylasQChains(origin: THREE.Vector3, target: THREE.Vector3, col = 0xa855f7, accent = 0xd8b4fe) {
    const delta = target.clone().sub(origin).setY(0);
    const len = Math.max(1.5, delta.length());
    const yaw = Math.atan2(delta.x, delta.z);
    const grp = new THREE.Group();
    grp.position.set(origin.x, 0.35, origin.z);
    grp.rotation.y = yaw;

    const chainMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const craterMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (const sx of [-1, 1]) {
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, len), chainMat);
      lash.position.set(sx * 0.45, 0.35, len * 0.5);
      lash.rotation.y = sx * -0.09;
      grp.add(lash);
    }

    const mark = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.35, 28), craterMat);
    mark.rotation.x = -Math.PI / 2;
    mark.position.set(0, -0.2, len);
    grp.add(mark);

    this.add(grp, 0.55, k => {
      chainMat.opacity = k < 0.4 ? 0.92 : (1 - (k - 0.4) / 0.6) * 0.7;
      craterMat.opacity = 0.4 + Math.sin(k * Math.PI * 3) * 0.22;
      mark.scale.setScalar(0.95 + Math.sin(k * Math.PI) * 0.14);
    });
  }

  static sylasQDetonate(pos: THREE.Vector3, col = 0xa855f7, accent = 0xfef08a) {
    this.ring(pos, 3.0, lightenCol(col, 0.25), 0.45);
    this.ring(pos, 2.2, accent, 0.38);
    this.ball(pos, 2.6, col, 0.44);
  }

  static sylasWHeal(from: THREE.Vector3, to: THREE.Vector3, col = 0xa855f7) {
    this.ring(from, 2.1, col, 0.35);
    this.healBurst(to);
  }

  static sylasEDash(pos: THREE.Vector3, col = 0xc084fc) {
    this.ring(pos, 2.2, col, 0.36);
    this.ball(pos, 1.4, lightenCol(col, 0.4), 0.32);
  }

  static sylasHijackTether(from: THREE.Vector3, to: THREE.Vector3, col = 0xa855f7, accent = 0xfef08a) {
    const delta = to.clone().sub(from);
    const len = Math.max(0.8, delta.length());
    const grp = new THREE.Group();
    const mid = from.clone().lerp(to, 0.5);
    grp.position.set(mid.x, 1.3, mid.z);
    grp.lookAt(to.x, 1.3, to.z);

    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.6),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, len, 8), mat);
    beam.rotation.x = Math.PI / 2;
    grp.add(beam);

    this.add(grp, 0.48, k => {
      mat.opacity = (1 - k) * 0.92;
      beam.scale.set(1 + k * 0.5, 1, 1 + k * 0.5);
    });
    this.ring(to, 2.5, col, 0.48);
    this.ring(from, 2.4, accent, 0.45);
  }

  // LoL-style Smart Ping 3D world beacon & expanding floor pulse
  static smartPing(pos: THREE.Vector3, kind: PingKind) {
    const def = PING_DEFS[kind];
    const col = def.hex;

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);

    // Tall vertical ping beam
    const beamMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.36, 14, 12, 1, true), beamMat);
    beam.position.y = 7.0;
    grp.add(beam);

    // Crisp symbol sprite hovering above ground
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 13, 24, 0.86)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = def.color;
    ctx.stroke();

    ctx.fillStyle = def.color;
    ctx.strokeStyle = def.color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (kind === 'danger') {
      ctx.beginPath();
      ctx.moveTo(64, 26);
      ctx.lineTo(98, 92);
      ctx.lineTo(30, 92);
      ctx.closePath();
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('!', 64, 70);
    } else if (kind === 'mia') {
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText('?', 64, 68);
    } else if (kind === 'omw') {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(40, 46);
      ctx.lineTo(64, 70);
      ctx.lineTo(88, 46);
      ctx.moveTo(64, 30);
      ctx.lineTo(64, 68);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 86, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'retreat') {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(68, 68, 22, Math.PI * 1.1, Math.PI * 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(44, 56);
      ctx.lineTo(34, 70);
      ctx.lineTo(52, 70);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'attack') {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(38, 38);
      ctx.lineTo(90, 90);
      ctx.moveTo(90, 38);
      ctx.lineTo(38, 90);
      ctx.stroke();
    } else if (kind === 'assist') {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(46, 94);
      ctx.lineTo(46, 32);
      ctx.lineTo(88, 48);
      ctx.lineTo(46, 64);
      ctx.stroke();
      ctx.fill();
    } else if (kind === 'ward') {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(64, 64, 30, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 64, 9, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(64, 64, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const spMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const sp = new THREE.Sprite(spMat);
    sp.position.y = 3.35;
    sp.scale.set(2.3, 2.3, 1);
    grp.add(sp);

    this.ring(pos, 3.6, col, 0.85);
    this.ring(pos, 2.1, 0xffffff, 0.55);

    this.add(grp, 1.85, (k, dt) => {
      const bounce = Math.sin(k * Math.PI * 4) * (1 - k) * 0.25;
      sp.position.y = 3.25 + bounce + k * 0.4;
      beam.rotation.y += dt * 2.5;
      const fade = k > 0.72 ? (1 - k) / 0.28 : 1;
      beamMat.opacity = 0.65 * fade;
      spMat.opacity = fade;
      if (k > 0.99) tex.dispose();
    });
  }

  // Iconic LoL Thumbs-Up Emote ("따봉" — KeyT)
  static thumbsUpEmote(anchorPos: THREE.Vector3) {
    const grp = new THREE.Group();
    grp.position.set(anchorPos.x, anchorPos.y + 4.4, anchorPos.z);

    // Draw crisp gold & cyan hextech armored gauntlet thumbs-up crest on CanvasTexture
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 160, 160);

    // Sunburst golden crest backdrop
    const bgGrad = ctx.createRadialGradient(80, 80, 10, 80, 80, 74);
    bgGrad.addColorStop(0, 'rgba(254, 243, 199, 0.95)');
    bgGrad.addColorStop(0.52, 'rgba(245, 158, 11, 0.78)');
    bgGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.arc(80, 80, 74, 0, Math.PI * 2);
    ctx.fill();

    // Inner medallion shield
    ctx.beginPath();
    ctx.arc(80, 82, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#0f2744';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    // Stylized Armored Gauntlet Thumbs-Up Silhouette
    ctx.save();
    ctx.translate(80, 84);
    // Cuff
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-26, 2, 16, 26, 4);
    ctx.fill();
    ctx.stroke();
    // Fist & Raised Thumb
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-4, -18);
    ctx.quadraticCurveTo(-2, -36, 7, -34);
    ctx.quadraticCurveTo(15, -31, 11, -10);
    ctx.lineTo(24, -10);
    ctx.quadraticCurveTo(32, -10, 30, 0);
    ctx.quadraticCurveTo(30, 26, 16, 26);
    ctx.lineTo(-10, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Finger ridge details
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(26, 0);
    ctx.moveTo(14, 9);
    ctx.lineTo(26, 9);
    ctx.moveTo(14, 18);
    ctx.lineTo(24, 18);
    ctx.stroke();
    ctx.restore();

    // Sparkle star at thumb tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(92, 26);
    ctx.lineTo(96, 38);
    ctx.lineTo(108, 42);
    ctx.lineTo(96, 46);
    ctx.lineTo(92, 58);
    ctx.lineTo(88, 46);
    ctx.lineTo(76, 42);
    ctx.lineTo(88, 38);
    ctx.closePath();
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.8, 2.8, 1);
    grp.add(sp);

    this.add(grp, 2.0, k => {
      grp.position.set(anchorPos.x, anchorPos.y + 4.35 + Math.sin(Math.min(1, k * 4) * Math.PI * 0.5) * 0.55, anchorPos.z);
      const pop = k < 0.14 ? 0.35 + (k / 0.14) * 0.85 : k < 0.24 ? 1.2 - ((k - 0.14) / 0.1) * 0.2 : 1.0;
      sp.scale.setScalar(2.75 * pop);
      mat.opacity = k > 0.78 ? (1 - k) / 0.22 : 1;
      if (k > 0.99) tex.dispose();
    });
  }

  static voliChainLightning(fromPos: THREE.Vector3, targets: THREE.Vector3[], col = 0x38bdf8) {
    const hi = lightenCol(col, 0.72);
    let prev = fromPos.clone();
    targets.forEach((tgt, idx) => {
      const a = prev.clone();
      const b = tgt.clone();
      const delta = b.clone().sub(a);
      const len = Math.max(0.5, delta.length());
      const grp = new THREE.Group();
      const mid = a.clone().lerp(b, 0.5);
      grp.position.set(mid.x, 1.35 + idx * 0.04, mid.z);
      grp.lookAt(b.x, 1.35, b.z);

      const mat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? hi : col,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      // Jagged 2-segment arc beam
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len * 0.52), mat);
      seg1.position.set(0.18, 0.08, -len * 0.24);
      seg1.rotation.y = 0.16;
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, len * 0.52), mat);
      seg2.position.set(-0.18, -0.05, len * 0.24);
      seg2.rotation.y = -0.16;
      grp.add(seg1, seg2);

      this.add(grp, 0.22, k => {
        mat.opacity = (1 - k) * 0.95;
      });
      this.ring(tgt, 1.3, lightenCol(col, 0.35), 0.2);
      prev = tgt;
    });
  }

  static voliQStunImpact(pos: THREE.Vector3, col = 0x38bdf8, accent = 0xfef08a) {
    this.ring(pos, 2.8, col, 0.36);
    this.ring(pos, 1.8, accent, 0.3);
    this.ball(pos, 2.2, lightenCol(col, 0.35), 0.34);

    const boltMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.72),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.36, 7.5, 6), boltMat);
    bolt.position.set(pos.x, 3.8, pos.z);
    this.add(bolt, 0.26, k => {
      boltMat.opacity = (1 - k) * 0.95;
      bolt.scale.set(1 - k * 0.4, 1, 1 - k * 0.4);
    });
  }

  static voliWBite(pos: THREE.Vector3, empowered: boolean, baseCol = 0x38bdf8, accent = 0xf43f5e) {
    const col = empowered ? accent : baseCol;
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.45, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.56, 4), mat);
        tooth.position.set(i * 0.28, sx * 0.38, 0);
        tooth.rotation.x = sx > 0 ? Math.PI : 0;
        grp.add(tooth);
      }
    }
    this.add(grp, 0.32, k => {
      const clamp = k < 0.35 ? 1 - (k / 0.35) * 0.55 : 0.45;
      grp.scale.set(1.1 + k * 0.25, clamp, 1.1);
      mat.opacity = (1 - k) * 0.95;
    });
    this.ring(pos, empowered ? 2.5 : 1.9, col, 0.32);
    if (empowered) this.ball(pos, 1.7, lightenCol(col, 0.3), 0.28);
  }

  static voliSkySplitterZone(pos: THREE.Vector3, radius: number, duration: number, col = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.08, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.22, radius, 40), ringMat);
    outer.rotation.x = -Math.PI / 2;
    const innerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).multiplyScalar(0.65).getHex(),
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const inner = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), innerMat);
    inner.rotation.x = -Math.PI / 2;
    const pulse = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.22, 32), ringMat);
    pulse.rotation.x = -Math.PI / 2;
    pulse.position.y = 0.03;

    grp.add(outer, inner, pulse);
    this.add(grp, duration, k => {
      pulse.scale.setScalar(0.15 + k * (radius / 0.22));
      innerMat.opacity = 0.16 + k * 0.28;
      outer.rotation.z += 0.03;
    });
  }

  static voliSkySplitterStrike(pos: THREE.Vector3, radius: number, col = 0x38bdf8) {
    const hi = lightenCol(col, 0.55);
    this.ring(pos, radius + 0.5, lightenCol(col, 0.35), 0.48);
    this.ring(pos, radius * 0.72, hi, 0.38);
    this.ball(pos, radius * 0.85, col, 0.42);

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const colMat = new THREE.MeshBasicMaterial({
      color: hi,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.95, 13, 10), colMat);
    pillar.position.y = 6.5;
    grp.add(pillar);
    this.add(grp, 0.4, k => {
      colMat.opacity = (1 - k) * 0.94;
      pillar.scale.set(1 - k * 0.65, 1, 1 - k * 0.65);
    });
  }

  static voliStormbringerSlam(pos: THREE.Vector3, radius: number, col = 0x38bdf8, accent = 0xfbbf24) {
    const hi = lightenCol(col, 0.7);
    this.ring(pos, radius, col, 0.65);
    this.ring(pos, radius * 0.7, hi, 0.52);
    this.ring(pos, radius * 0.45, accent, 0.42);
    this.ball(pos, radius * 0.65, new THREE.Color(col).multiplyScalar(0.7).getHex(), 0.55);

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const shockMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.35),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arc = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.2, 0.18), shockMat);
      arc.position.set(Math.cos(a) * (radius * 0.55), 2.5, Math.sin(a) * (radius * 0.55));
      arc.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.28;
      grp.add(arc);
    }
    this.add(grp, 0.52, k => {
      shockMat.opacity = (1 - k) * 0.85;
      grp.scale.setScalar(0.85 + k * 0.45);
    });
  }

  static towerDisableZap(pos: THREE.Vector3, duration: number) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 2.8, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cage1 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 6, 20), mat);
    cage1.rotation.x = Math.PI * 0.35;
    const cage2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 6, 20), mat);
    cage2.rotation.y = Math.PI * 0.35;
    grp.add(cage1, cage2);
    this.add(grp, duration, k => {
      cage1.rotation.z += 0.07;
      cage2.rotation.x -= 0.06;
      mat.opacity = k > 0.85 ? ((1 - k) / 0.15) * 0.78 : 0.45 + Math.sin(k * Math.PI * 12) * 0.25;
    });
  }

  static zacQStretch(from: THREE.Vector3, to: THREE.Vector3, color = 0x4ade80) {
    const delta = to.clone().sub(from).setY(0);
    const len = Math.max(0.8, delta.length());
    const grp = new THREE.Group();
    const mid = from.clone().lerp(to, 0.5);
    grp.position.set(mid.x, 1.15, mid.z);
    grp.lookAt(to.x, 1.15, to.z);

    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, len, 10), mat);
    arm.rotation.x = Math.PI / 2;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat);
    fist.position.z = len * 0.5;
    grp.add(arm, fist);

    this.add(grp, 0.34, k => {
      mat.opacity = (1 - k) * 0.9;
      arm.scale.set(1 - k * 0.5, 1, 1 - k * 0.5);
      fist.scale.setScalar(1 + k * 0.4);
    });
    this.ring(to, 1.6, color, 0.26);
  }

  static zacQSlam(center: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, color = 0x22c55e) {
    this.zacQStretch(p1, center, color);
    this.zacQStretch(p2, center, color);
    this.ring(center, 3.0, color, 0.42);
    this.ball(center, 2.2, lightenCol(color, 0.45), 0.36);
  }

  static zacWBurst(pos: THREE.Vector3, radius: number, color = 0x22c55e) {
    this.ring(pos, radius, color, 0.34);
    this.ball(pos, radius * 0.72, lightenCol(color, 0.45), 0.3);
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.45, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat);
      drop.position.set(Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8);
      grp.add(drop);
    }
    this.add(grp, 0.36, k => {
      mat.opacity = (1 - k) * 0.88;
      grp.scale.setScalar(1 + k * (radius * 0.75));
      grp.position.y = 0.45 + Math.sin(k * Math.PI) * 1.1;
    });
  }

  static zacELand(pos: THREE.Vector3, radius: number, color = 0x22c55e, accent = 0xc084fc) {
    const hi = lightenCol(color, 0.45);
    this.ring(pos, radius, color, 0.52);
    this.ring(pos, radius * 0.65, accent, 0.42);
    this.ball(pos, radius * 0.78, color, 0.46);
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.2, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: hi,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const splash = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 6), mat);
      splash.position.set(Math.cos(a) * radius * 0.55, 0.5, Math.sin(a) * radius * 0.55);
      splash.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      grp.add(splash);
    }
    this.add(grp, 0.45, k => {
      mat.opacity = (1 - k) * 0.85;
      grp.scale.set(1 + k * 0.45, 1 + Math.sin(k * Math.PI) * 0.9, 1 + k * 0.45);
    });
  }

  static zacRBounce(pos: THREE.Vector3, radius: number, color = 0x22c55e, accent = 0xa855f7) {
    this.ring(pos, radius, color, 0.36);
    this.ring(pos, radius * 0.6, accent, 0.28);
    this.ball(pos, radius * 0.55, lightenCol(color, 0.3), 0.3);
  }

  static zacBlobHeal(pos: THREE.Vector3, color = 0x4ade80) {
    this.ring(pos, 1.75, color, 0.3);
    this.healBurst(pos);
  }

  static zacReviveReform(pos: THREE.Vector3, color = 0x22c55e, accent = 0xc084fc) {
    this.ring(pos, 3.8, color, 0.55);
    this.ring(pos, 2.4, accent, 0.45);
    this.ball(pos, 2.4, lightenCol(color, 0.45), 0.48);
  }

  static junglePetStrike(fromPos: THREE.Vector3, toPos: THREE.Vector3, color: number) {
    const grp = new THREE.Group();
    const start = fromPos.clone().setY(1.0);
    const end = toPos.clone().setY(1.05);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), mat);
    orb.position.copy(start);
    grp.add(orb);
    this.add(grp, 0.24, k => {
      orb.position.lerpVectors(start, end, k);
      orb.position.y += Math.sin(k * Math.PI) * 0.55;
      mat.opacity = 1 - k * 0.35;
    });
    this.ring(toPos, 1.35, color, 0.22);
  }

  static hecQSlash(pos: THREE.Vector3, yaw: number, stacks: number, color = 0x10b981) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.02, pos.z);
    grp.rotation.y = yaw;
    const rad = 3.75;
    const hi = lightenCol(color, 0.5);
    const mat = new THREE.MeshBasicMaterial({
      color: stacks >= 2 ? hi : color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(new THREE.RingGeometry(rad * 0.42, rad, 28, 1, 0, Math.PI * 1.85), mat);
    arc.rotation.x = -Math.PI / 2;
    grp.add(arc);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.88, rad * 1.06, 28),
      new THREE.MeshBasicMaterial({
        color: lightenCol(color, 0.65),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    rim.rotation.x = -Math.PI / 2;
    grp.add(rim);
    this.add(grp, 0.28, k => {
      grp.rotation.y = yaw + k * Math.PI * 2.1;
      const sc = 0.72 + k * 0.36;
      grp.scale.set(sc, 1, sc);
      mat.opacity = (1 - k) * 0.9;
      (rim.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.6;
    });
  }

  static hecWPulse(pos: THREE.Vector3, radius: number, color = 0x10b981, accent = 0x5eead4) {
    this.ring(pos, radius, color, 0.42);
    this.ring(pos, radius * 0.62, accent, 0.34);
  }

  static hecEDashTrail(from: THREE.Vector3, to: THREE.Vector3, color = 0x10b981) {
    const grp = new THREE.Group();
    const delta = to.clone().sub(from).setY(0);
    const dist = Math.max(0.5, delta.length());
    const mid = from.clone().lerp(to, 0.5);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.4, dist), mat);
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.rotation.z = -Math.atan2(delta.x, delta.z);
    ribbon.position.set(mid.x, 0.35, mid.z);
    grp.add(ribbon);
    this.add(grp, 0.35, k => {
      mat.opacity = (1 - k) * 0.8;
    });
  }

  static hecEImpact(pos: THREE.Vector3, dir: THREE.Vector3, color = 0x34d399) {
    const hi = lightenCol(color, 0.55);
    this.ring(pos, 2.9, color, 0.38);
    this.ball(pos, 1.8, hi, 0.28);
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.9, pos.z);
    const yaw = Math.atan2(dir.x, dir.z);
    grp.rotation.y = yaw;
    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(color, 0.65),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 12, 1, true), mat);
    shock.rotation.x = Math.PI / 2;
    grp.add(shock);
    this.add(grp, 0.28, k => {
      const sc = 0.8 + k * 0.9;
      grp.scale.set(sc, sc, sc);
      mat.opacity = (1 - k) * 0.88;
    });
  }

  static hecRCharge(from: THREE.Vector3, to: THREE.Vector3, color = 0x10b981, accent = 0x5eead4) {
    const delta = to.clone().sub(from).setY(0);
    const dist = Math.max(1.0, delta.length());
    const dir = delta.clone().divideScalar(dist);
    const yaw = Math.atan2(dir.x, dir.z);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);

    // Spectral corridor on the ground
    const corrMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const corridor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, dist), corrMat);
    const mid = from.clone().lerp(to, 0.5);
    corridor.rotation.x = -Math.PI / 2;
    corridor.rotation.z = -yaw;
    corridor.position.set(mid.x, 0.14, mid.z);
    this.add(corridor, 0.95, k => {
      corrMat.opacity = (1 - k) * 0.45;
    });

    // 4 Ghostly Spectral Cavalry Riders galloping alongside Hecarim!
    const riderOffsets = [-1.9, -0.95, 0.95, 1.9];
    riderOffsets.forEach((lat, idx) => {
      const rider = new THREE.Group();
      const ghostMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? color : accent,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 6, 8), ghostMat);
      body.rotation.x = Math.PI / 2;
      body.position.y = 0.9;
      const torso = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.95, 6), ghostMat);
      torso.position.set(0, 1.55, 0.25);
      const lance = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.35, 5), ghostMat);
      lance.rotation.x = Math.PI / 2;
      lance.position.set(0.34, 1.45, 0.72);
      rider.add(body, torso, lance);
      rider.rotation.y = yaw;
      const startP = from.clone().addScaledVector(perp, lat).addScaledVector(dir, -0.5 * Math.abs(lat));
      const endP = to.clone().addScaledVector(perp, lat).addScaledVector(dir, 0.8);
      rider.position.copy(startP);
      this.add(rider, 0.62, k => {
        rider.position.lerpVectors(startP, endP, k);
        rider.position.y = Math.abs(Math.sin(k * Math.PI * 4 + idx)) * 0.28;
        ghostMat.opacity = Math.sin(k * Math.PI) * 0.85;
      });
    });

    this.ring(to, 4.6, accent, 0.55);
  }

  static dariusQWindup(followPos: THREE.Vector3, duration = 0.55, col = 0xef4444, accent = 0xfca5a5) {
    const grp = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 4.6, 48), outerMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.12;

    const rimMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const edgeRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.06, 6, 48), rimMat);
    edgeRing.rotation.x = Math.PI / 2;
    edgeRing.position.y = 0.14;

    const innerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).multiplyScalar(0.38).getHex(),
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 2.35, 36), innerMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.11;

    grp.add(outerRing, edgeRing, innerRing);
    grp.position.copy(followPos);
    this.add(grp, duration, k => {
      grp.position.copy(followPos);
      outerMat.opacity = 0.3 + k * 0.55;
      rimMat.opacity = 0.5 + k * 0.45;
      const pulse = 0.92 + k * 0.08;
      outerRing.scale.setScalar(pulse);
      edgeRing.rotation.z = k * Math.PI;
    });
  }

  static dariusQSlash(pos: THREE.Vector3, yaw: number, isMight = false, col = 0xef4444, accent = 0xf87171) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.05, pos.z);
    grp.rotation.y = yaw;

    const activeCol = isMight ? accent : col;
    const bladeMat = new THREE.MeshBasicMaterial({
      color: activeCol,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bladeRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 4.65, 48), bladeMat);
    bladeRing.rotation.x = -Math.PI / 2;
    grp.add(bladeRing);

    const trailMat = new THREE.MeshBasicMaterial({
      color: lightenCol(activeCol, 0.72),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.12, 6, 36, Math.PI * 1.65), trailMat);
    arc.rotation.x = Math.PI / 2;
    arc.position.y = 0.18;
    grp.add(arc);

    this.add(grp, 0.36, k => {
      grp.rotation.y = yaw + k * Math.PI * 2.1;
      const sc = 0.94 + k * 0.12;
      grp.scale.set(sc, 1, sc);
      bladeMat.opacity = (1 - k) * 0.92;
      trailMat.opacity = (1 - k) * 0.85;
    });
    this.ring(pos, 4.65, activeCol, 0.42);
  }

  static dariusWHit(pos: THREE.Vector3, col = 0xf43f5e) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.1, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const slash = new THREE.Mesh(new THREE.RingGeometry(0.4, 2.2, 24, 1, -Math.PI * 0.4, Math.PI * 0.8), mat);
    slash.rotation.set(-Math.PI * 0.25, 0, 0.3);
    grp.add(slash);
    this.add(grp, 0.3, k => {
      const sc = 0.85 + k * 0.8;
      grp.scale.setScalar(sc);
      mat.opacity = (1 - k) * 0.92;
    });
    this.ring(pos, 2.2, col, 0.32);
  }

  static dariusEPull(pos: THREE.Vector3, yaw: number, range = 6.2, angle = Math.PI * 0.34, col = 0xdc2626, accent = 0xfca5a5) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.18, pos.z);
    grp.rotation.y = yaw;

    const coneMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.46,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fan = new THREE.Mesh(
      new THREE.RingGeometry(0.9, range, 24, 1, Math.PI / 2 - angle / 2, angle),
      coneMat,
    );
    fan.rotation.x = -Math.PI / 2;
    grp.add(fan);

    // Three sweeping metallic axe-hook streaks pulling back toward Darius
    const hookMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streaks: THREE.Mesh[] = [];
    for (let i = -1; i <= 1; i++) {
      const a = i * (angle * 0.34);
      const streak = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, range * 0.82), hookMat);
      streak.rotation.y = a;
      streak.position.set(Math.sin(a) * range * 0.48, 0.85, Math.cos(a) * range * 0.48);
      grp.add(streak);
      streaks.push(streak);
    }

    this.add(grp, 0.36, k => {
      coneMat.opacity = (1 - k) * 0.46;
      hookMat.opacity = (1 - k) * 0.88;
      const pull = 1 - k * 0.65;
      streaks.forEach(s => {
        s.scale.z = pull;
      });
    });
  }

  static dariusRDunk(pos: THREE.Vector3, stacks: number, isMight = false, col = 0xdc2626, accent = 0xfca5a5) {
    // Ground guillotine impact cracks & Noxian crest burst
    this.ring(pos, 3.6 + stacks * 0.18, isMight ? accent : col, 0.56);
    this.ring(pos, 2.1, lightenCol(col, 0.72), 0.36);

    // Towering phantom Guillotine Axe slamming down!
    const axe = new THREE.Group();
    axe.position.set(pos.x, 4.6, pos.z);
    const bladeMat = new THREE.MeshBasicMaterial({
      color: stacks >= 5 || isMight ? accent : col,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.72),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 8), rimMat);
    haft.position.y = 1.4;
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 0.65);
    headShape.quadraticCurveTo(1.4, 1.35, 2.25, 2.1);
    headShape.quadraticCurveTo(1.9, 0.8, 1.45, 0);
    headShape.quadraticCurveTo(1.9, -0.8, 2.25, -2.1);
    headShape.quadraticCurveTo(1.4, -1.35, 0, -0.65);
    headShape.closePath();
    const headGeo = new THREE.ShapeGeometry(headShape);
    const blade = new THREE.Mesh(headGeo, bladeMat);
    blade.rotation.y = -Math.PI / 2;
    blade.position.set(0, 0.2, 0.25);
    axe.add(haft, blade);

    this.add(axe, 0.62, k => {
      if (k < 0.28) {
        const drop = k / 0.28;
        axe.position.y = THREE.MathUtils.lerp(4.6, 0.6, drop * drop);
        axe.rotation.x = THREE.MathUtils.lerp(-0.45, 0.28, drop);
      } else {
        axe.position.y = 0.6;
        axe.rotation.x = 0.28;
      }
      const fade = k < 0.45 ? 1 : Math.max(0, 1 - (k - 0.45) / 0.55);
      bladeMat.opacity = fade * 0.94;
      rimMat.opacity = fade * 0.9;
    });

    // Vertical execution shock pillar
    const pillarMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.45, 5.2, 12, 1, true), pillarMat);
    pillar.position.set(pos.x, 2.6, pos.z);
    this.add(pillar, 0.48, k => {
      pillar.scale.set(1 + k * 0.9, 1 + k * 0.35, 1 + k * 0.9);
      pillarMat.opacity = (1 - k) * 0.72;
    });
  }

  static dariusNoxianMight(pos: THREE.Vector3, col = 0xef4444) {
    this.ring(pos, 3.8, col, 0.55);
    this.ball(pos, 2.4, new THREE.Color(col).multiplyScalar(0.8).getHex(), 0.45);
  }

  static pantheonQThrust(pos: THREE.Vector3, yaw: number, emp: boolean, crit = false, col = 0xf59e0b, accent = 0xfef08a) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.18, pos.z);
    grp.rotation.y = yaw;
    const len = emp ? 6.4 : 5.6;
    const coreCol = crit ? 0xfef08a : emp ? accent : col;
    const outerCol = emp ? 0x38bdf8 : crit ? 0xf97316 : col;

    const coneMat = new THREE.MeshBasicMaterial({
      color: coreCol,
      transparent: true,
      opacity: emp ? 0.96 : 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spearFlash = new THREE.Mesh(new THREE.ConeGeometry(emp ? 0.56 : 0.42, len, 10), coneMat);
    spearFlash.rotation.x = Math.PI / 2;
    spearFlash.position.z = len * 0.5 + 0.55;

    const sheathMat = new THREE.MeshBasicMaterial({
      color: outerCol,
      transparent: true,
      opacity: emp ? 0.65 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sheath = new THREE.Mesh(new THREE.ConeGeometry(emp ? 0.92 : 0.68, len * 0.92, 12, 1, true), sheathMat);
    sheath.rotation.x = Math.PI / 2;
    sheath.position.z = len * 0.46 + 0.5;

    const ringMat = new THREE.MeshBasicMaterial({
      color: outerCol,
      transparent: true,
      opacity: emp ? 0.92 : 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock1 = new THREE.Mesh(new THREE.RingGeometry(0.45, emp ? 1.25 : 0.92, 22), ringMat);
    shock1.position.z = 1.4;
    const shock2 = new THREE.Mesh(new THREE.RingGeometry(0.28, emp ? 0.85 : 0.62, 18), ringMat);
    shock2.position.z = 2.9;

    const groundMat = new THREE.MeshBasicMaterial({
      color: emp ? 0xfef08a : col,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const groundLane = new THREE.Mesh(new THREE.PlaneGeometry(emp ? 1.55 : 1.15, len), groundMat);
    groundLane.rotation.x = -Math.PI / 2;
    groundLane.position.set(0, -1.04, len * 0.5 + 0.35);

    grp.add(spearFlash, sheath, shock1, shock2, groundLane);
    this.add(grp, 0.28, k => {
      const ease = 1 - Math.pow(1 - k, 2);
      spearFlash.position.z = len * 0.5 + 0.55 + ease * 1.6;
      sheath.position.z = len * 0.46 + 0.5 + ease * 1.4;
      coneMat.opacity = (1 - k) * (emp ? 0.96 : 0.86);
      sheathMat.opacity = (1 - k) * (emp ? 0.65 : 0.42);
      shock1.scale.setScalar(1 + ease * 1.5);
      shock2.scale.setScalar(0.8 + ease * 1.8);
      ringMat.opacity = (1 - k) * (emp ? 0.92 : 0.68);
      groundMat.opacity = (1 - k) * 0.45;
    });
  }

  static pantheonCritSpark(pos: THREE.Vector3, col = 0xfef08a, accent = 0xf97316) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.35, pos.z);
    const matA = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const matB = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 2; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.8, 4), matA);
      spike.rotation.z = (i === 0 ? 1 : -1) * 0.72;
      grp.add(spike);
    }
    const burstRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.85, 20), matB);
    burstRing.rotation.x = -Math.PI / 2;
    burstRing.position.y = -1.2;
    grp.add(burstRing);
    this.add(grp, 0.34, k => {
      grp.scale.setScalar(0.85 + k * 0.85);
      matA.opacity = 1 - k;
      matB.opacity = (1 - k) * 0.9;
    });
  }

  static pantheonWLeap(from: THREE.Vector3, to: THREE.Vector3, emp: boolean, col = 0xf59e0b, accent = 0x38bdf8) {
    this.ring(from, 2.1, col, 0.34);
    const hitRingCol = emp ? accent : col;
    this.ring(to, emp ? 3.5 : 2.7, hitRingCol, 0.5);
    this.ball(to, emp ? 2.1 : 1.55, hitRingCol, 0.38);

    const grp = new THREE.Group();
    grp.position.set(to.x, 0.14, to.z);
    const waveMat = new THREE.MeshBasicMaterial({
      color: emp ? 0xfef08a : col,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.7, emp ? 2.4 : 1.85, 24), waveMat);
    impactRing.rotation.x = -Math.PI / 2;
    grp.add(impactRing);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.18, emp ? 2.5 : 1.9), waveMat);
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = ang;
      crack.position.set(Math.sin(ang) * 0.95, 0.02, Math.cos(ang) * 0.95);
      grp.add(crack);
    }
    this.add(grp, 0.42, k => {
      const s = 0.75 + k * 0.85;
      grp.scale.set(s, 1, s);
      waveMat.opacity = (1 - k) * 0.88;
    });
  }

  static pantheonEmpWTriple(pos: THREE.Vector3, yaw: number, idx: number, col = 0xfef08a, accent = 0xf59e0b) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.2 + (idx - 1) * 0.14, pos.z);
    grp.rotation.y = yaw + (idx - 1) * 0.16;
    const mat = new THREE.MeshBasicMaterial({
      color: idx === 2 ? col : accent,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 3.6, 6), mat);
    streak.rotation.x = Math.PI / 2;
    streak.position.z = 2.0;
    grp.add(streak);
    this.add(grp, 0.2, k => {
      streak.position.z = 2.0 + k * 1.1;
      mat.opacity = (1 - k) * 0.94;
    });
  }

  static pantheonEJab(pos: THREE.Vector3, yaw: number, emp: boolean, col = 0xf59e0b, accent = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);
    grp.rotation.y = yaw;
    const jabMat = new THREE.MeshBasicMaterial({
      color: emp ? 0xfef08a : col,
      transparent: true,
      opacity: 0.84,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = -1; i <= 1; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.2, 4.1, 6), i === 0 ? jabMat : rimMat);
      sp.rotation.x = Math.PI / 2;
      sp.rotation.z = i * 0.2;
      sp.position.set(i * 0.68, i === 0 ? 0.12 : -0.08, 2.75);
      grp.add(sp);
    }
    this.add(grp, 0.2, k => {
      grp.scale.z = 0.82 + k * 0.58;
      jabMat.opacity = (1 - k) * 0.84;
      rimMat.opacity = (1 - k) * 0.65;
    });
  }

  static pantheonESlam(pos: THREE.Vector3, yaw: number, emp: boolean, col = 0xf59e0b, accent = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);
    grp.rotation.y = yaw;
    const coneMat = new THREE.MeshBasicMaterial({
      color: emp ? accent : col,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fan = new THREE.Mesh(new THREE.RingGeometry(0.65, 5.5, 26, 1, Math.PI / 2 - 0.72, 1.44), coneMat);
    fan.rotation.x = -Math.PI / 2;
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shieldWave = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.16, 8, 24, 1.44), arcMat);
    shieldWave.rotation.x = Math.PI / 2;
    shieldWave.rotation.z = Math.PI / 2 - 0.72;
    shieldWave.position.y = 0.95;
    const shieldWave2 = shieldWave.clone();
    shieldWave2.position.y = 1.42;
    grp.add(fan, shieldWave, shieldWave2);
    this.add(grp, 0.38, k => {
      coneMat.opacity = (1 - k) * 0.68;
      arcMat.opacity = (1 - k) * 0.94;
      const sc = 1 + k * 1.15;
      shieldWave.scale.setScalar(sc);
      shieldWave2.scale.setScalar(0.85 + k * 1.25);
    });
  }

  static pantheonBlockSpark(pos: THREE.Vector3, yaw: number, col = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.28, pos.z);
    grp.rotation.y = yaw;
    const arcMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 8, 20, 1.6), arcMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = Math.PI / 2 - 0.8;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), arcMat);
    spark.position.z = 1.42;
    grp.add(arc, spark);
    this.add(grp, 0.24, k => {
      arc.scale.setScalar(1 + k * 0.55);
      spark.scale.setScalar(1 + k * 1.4);
      arcMat.opacity = (1 - k) * 0.92;
    });
  }

  static pantheonRCharge(pos: THREE.Vector3, col = 0xf59e0b, accent = 0x38bdf8) {
    this.ring(pos, 3.4, col, 0.65);
    this.ball(pos, 2.2, accent, 0.45);
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.5, 8.0, 14, 1, true), mat);
    pillar.position.y = 4.0;
    grp.add(pillar);
    this.add(grp, 0.5, k => {
      pillar.scale.set(1 - k * 0.5, 1 + k * 1.4, 1 - k * 0.5);
      mat.opacity = (1 - k) * 0.82;
    });
  }

  static pantheonRTelegraph(start: THREE.Vector3, end: THREE.Vector3, duration: number, col = 0xf59e0b, accent = 0x38bdf8) {
    const delta = end.clone().sub(start).setY(0);
    const len = Math.max(2.0, delta.length());
    const mid = start.clone().lerp(end, 0.5);
    const yaw = Math.atan2(delta.x, delta.z);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 0.14, mid.z);
    grp.rotation.y = yaw;

    const stripMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(5.6, len), stripMat);
    strip.rotation.x = -Math.PI / 2;

    const edgeMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const sx of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.24, len), edgeMat);
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(sx * 2.8, 0.02, 0);
      grp.add(edge);
    }

    const borderMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.15, 36), borderMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.z = len * 0.5;

    const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 3.6, 36), stripMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.z = len * 0.5;
    innerRing.scale.setScalar(0.15);

    // Falling guiding Comet Spear planting ahead of Pantheon!
    const spear = buildPantheonSpearMesh(col, 0xfef08a).group;
    spear.rotation.x = Math.PI * 0.62;
    spear.position.set(0, 22, -len * 0.3);
    spear.visible = false;

    grp.add(strip, ring, innerRing, spear);
    this.add(grp, duration, k => {
      stripMat.opacity = 0.2 + k * 0.38;
      edgeMat.opacity = 0.45 + k * 0.48;
      borderMat.opacity = 0.55 + Math.sin(k * Math.PI * 10) * 0.35;
      innerRing.scale.setScalar(0.15 + k * 0.85);
      if (k > 0.42) {
        spear.visible = true;
        const drop = Math.min(1, (k - 0.42) / 0.4);
        spear.position.y = THREE.MathUtils.lerp(22, 0.95, drop);
        spear.position.z = THREE.MathUtils.lerp(-len * 0.35, len * 0.44, drop);
      }
    });
  }

  static pantheonRImpact(start: THREE.Vector3, end: THREE.Vector3, col = 0xf59e0b, accent = 0x38bdf8) {
    const delta = end.clone().sub(start).setY(0);
    const len = Math.max(2.0, delta.length());
    const yaw = Math.atan2(delta.x, delta.z);
    const dir = delta.clone().divideScalar(len);

    for (let s = 0; s <= 4; s++) {
      const p = start.clone().addScaledVector(dir, (len * s) / 4);
      this.ring(p, 3.8 + (s === 4 ? 1.8 : 0), s % 2 === 0 ? col : accent, 0.62);
    }
    this.ball(end, 4.8, col, 0.65);
    this.ball(end, 2.9, 0xfef08a, 0.45);

    const flameMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const grp = new THREE.Group();
    const mid = start.clone().lerp(end, 0.5);
    grp.position.set(mid.x, 0.25, mid.z);
    grp.rotation.y = yaw;

    const corridor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.5, len), flameMat);
    corridor.position.y = 0.55;
    const coreStrip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, len * 1.04), coreMat);
    coreStrip.rotation.x = -Math.PI / 2;
    coreStrip.position.y = -0.05;
    const craterRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 4.6, 32), coreMat);
    craterRing.rotation.x = -Math.PI / 2;
    craterRing.position.set(0, -0.03, len * 0.5);

    grp.add(corridor, coreStrip, craterRing);
    this.add(grp, 0.82, k => {
      corridor.scale.y = Math.max(0.05, 1 - k * 0.85);
      flameMat.opacity = (1 - k) * 0.78;
      coreMat.opacity = (1 - k) * 0.9;
      craterRing.scale.setScalar(1 + k * 0.55);
    });
  }

  static settPunchArc(pos: THREE.Vector3, yaw: number, isRight: boolean, empowered: boolean, col = 0xf59e0b, accent = 0xfef08a) {
    const mainCol = empowered ? 0xfef08a : isRight ? col : 0xfde68a;
    const mat = new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: empowered ? 0.92 : isRight ? 0.82 : 0.64,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcMat = new THREE.MeshBasicMaterial({
      color: empowered ? col : accent,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.32, pos.z);
    grp.rotation.y = yaw;

    const punchWave = new THREE.Mesh(
      new THREE.RingGeometry(0.42, isRight || empowered ? 1.48 : 1.15, 22, 1, -Math.PI * 0.34, Math.PI * 0.68),
      mat,
    );
    punchWave.rotation.x = Math.PI / 2;
    punchWave.rotation.z = Math.PI / 2 + (isRight ? -0.18 : 0.18);
    punchWave.position.set(isRight ? -0.25 : 0.25, 0, 1.05);

    const shockCone = new THREE.Mesh(
      new THREE.ConeGeometry(empowered ? 0.66 : isRight ? 0.52 : 0.38, empowered ? 2.15 : 1.6, 12, 1, true),
      arcMat,
    );
    shockCone.rotation.x = -Math.PI / 2;
    shockCone.position.set(isRight ? -0.2 : 0.2, 0, 1.45);

    grp.add(punchWave, shockCone);
    this.add(grp, isRight || empowered ? 0.24 : 0.19, k => {
      const s = 0.85 + k * (empowered ? 1.05 : isRight ? 0.82 : 0.55);
      grp.scale.set(s, s, 0.9 + k * 0.75);
      mat.opacity = (1 - k) * (empowered ? 0.92 : isRight ? 0.82 : 0.64);
      arcMat.opacity = (1 - k) * 0.72;
    });
  }

  static settQBuff(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xfef08a) {
    this.ring(pos, 2.2, accent, 0.34);
    this.ring(pos, 1.4, col, 0.28);
    const mat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const clash = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 1), mat);
    clash.position.set(pos.x, 1.42, pos.z);
    this.add(clash, 0.26, k => {
      clash.scale.setScalar(0.6 + k * 1.9);
      clash.rotation.y += 0.25;
      mat.opacity = (1 - k) * 0.9;
    });
  }

  static settWTelegraph(pos: THREE.Vector3, yaw: number, duration = 0.75, col = 0xf59e0b, accent = 0xfef08a) {
    const len = 7.9;
    const width = 4.6;
    const centerW = 1.56;

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.085, pos.z);
    grp.rotation.y = yaw;

    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerPlane = new THREE.Mesh(new THREE.PlaneGeometry(width, len), outerMat);
    outerPlane.rotation.x = -Math.PI / 2;
    outerPlane.position.z = len * 0.5;

    const centerMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const centerLane = new THREE.Mesh(new THREE.PlaneGeometry(centerW, len * 1.01), centerMat);
    centerLane.rotation.x = -Math.PI / 2;
    centerLane.position.set(0, 0.012, len * 0.5);

    const railMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const leftEdge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len), railMat);
    leftEdge.rotation.x = -Math.PI / 2;
    leftEdge.position.set(-width * 0.5, 0.015, len * 0.5);
    const rightEdge = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len), railMat);
    rightEdge.rotation.x = -Math.PI / 2;
    rightEdge.position.set(width * 0.5, 0.015, len * 0.5);

    const fillBarMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fillWave = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.45), fillBarMat);
    fillWave.rotation.x = -Math.PI / 2;
    fillWave.position.set(0, 0.018, 0.25);

    grp.add(outerPlane, centerLane, leftEdge, rightEdge, fillWave);
    this.add(grp, duration, k => {
      outerMat.opacity = 0.16 + k * 0.24;
      centerMat.opacity = 0.35 + k * 0.55;
      railMat.opacity = 0.65 + Math.sin(k * Math.PI) * 0.35;
      leftEdge.position.x = THREE.MathUtils.lerp(-width * 0.5, -centerW * 0.5, k * 0.45);
      rightEdge.position.x = THREE.MathUtils.lerp(width * 0.5, centerW * 0.5, k * 0.45);
      fillWave.scale.y = Math.max(0.1, (k * len) / 0.45);
      fillWave.position.z = (k * len) * 0.5;
      fillBarMat.opacity = 0.22 + k * 0.35;
    });
  }

  static settWBlast(pos: THREE.Vector3, yaw: number, highGrit: boolean, col = 0xf59e0b, accent = 0xfef08a) {
    const len = 7.9;
    const width = 4.6;
    const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    this.ring(pos, highGrit ? 4.4 : 3.4, accent, 0.45);
    this.ring(pos.clone().addScaledVector(dir, len * 0.55), highGrit ? 4.0 : 3.0, col, 0.45);

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);
    grp.rotation.y = yaw;

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const goldMat = new THREE.MeshBasicMaterial({
      color: highGrit ? accent : col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wingMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Blinding Center True-Damage Beam + Ground Floor Scorch
    const centerBeam = new THREE.Mesh(new THREE.BoxGeometry(1.42, highGrit ? 1.55 : 1.05, len), beamMat);
    centerBeam.position.set(0, 0.72, len * 0.5);
    const floorScorch = new THREE.Mesh(new THREE.PlaneGeometry(width, len * 1.03), wingMat);
    floorScorch.rotation.x = -Math.PI / 2;
    floorScorch.position.set(0, -0.04, len * 0.5);

    // Colossal Travelling Solar Haymaker Fist Wavefront
    const fistGrp = new THREE.Group();
    fistGrp.position.set(0, 1.05, 1.2);
    const fistCore = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 1.8), goldMat);
    const fistKnuckle = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.75, 0.85), beamMat);
    fistKnuckle.position.set(0, 0.12, 0.95);
    const wakeCone = new THREE.Mesh(new THREE.ConeGeometry(width * 0.48, 3.8, 12, 1, true), goldMat);
    wakeCone.rotation.x = Math.PI / 2;
    wakeCone.position.set(0, 0, -1.65);
    fistGrp.add(fistCore, fistKnuckle, wakeCone);

    // Ground Crack Jagged Lines along the Blast
    const cracks: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 2.4), beamMat);
      const sx = i % 2 === 0 ? -1 : 1;
      cr.position.set(sx * (0.65 + (i % 3) * 0.42), -0.02, 1.4 + i * 1.05);
      cr.rotation.y = sx * (0.28 + (i % 2) * 0.16);
      grp.add(cr);
      cracks.push(cr);
    }

    grp.add(centerBeam, floorScorch, fistGrp);
    this.add(grp, 0.62, k => {
      const rush = Math.min(1, k * 2.4);
      fistGrp.position.z = THREE.MathUtils.lerp(1.2, len + 0.6, rush);
      const fScale = (highGrit ? 1.22 : 1.0) * (0.9 + rush * 0.45);
      fistGrp.scale.set(fScale, fScale, 1 + rush * 0.35);
      centerBeam.scale.x = Math.max(0.08, 1 - k * 0.75);
      centerBeam.scale.y = Math.max(0.08, 1 - k * 0.85);
      beamMat.opacity = (1 - k) * 0.96;
      goldMat.opacity = Math.max(0, 1 - k * 1.15) * 0.78;
      wingMat.opacity = (1 - k) * 0.56;
    });
  }

  static settEClap(pos: THREE.Vector3, yaw: number, doubleStun: boolean, col = 0xf59e0b, accent = 0xfef08a) {
    const mainCol = doubleStun ? accent : col;
    this.ring(pos, doubleStun ? 4.4 : 3.4, mainCol, 0.42);
    if (doubleStun) this.ball(pos, 2.3, 0xffffff, 0.36);

    const mat = new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);
    grp.rotation.y = yaw;

    const frontArc = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.35, 22, 1, -Math.PI * 0.4, Math.PI * 0.8), mat);
    frontArc.rotation.x = Math.PI / 2;
    frontArc.rotation.z = Math.PI / 2;
    frontArc.position.z = 3.2;

    const backArc = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.35, 22, 1, -Math.PI * 0.4, Math.PI * 0.8), mat);
    backArc.rotation.x = Math.PI / 2;
    backArc.rotation.z = -Math.PI / 2;
    backArc.position.z = -3.2;

    const clashRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 8, 24), mat);
    clashRing.rotation.x = Math.PI / 2;

    grp.add(frontArc, backArc, clashRing);
    this.add(grp, 0.34, k => {
      const pull = Math.min(1, k * 1.45);
      frontArc.position.z = THREE.MathUtils.lerp(3.6, 0.55, pull);
      backArc.position.z = THREE.MathUtils.lerp(-3.6, -0.55, pull);
      clashRing.scale.setScalar(0.5 + k * (doubleStun ? 2.8 : 2.1));
      mat.opacity = (1 - k) * 0.88;
    });
  }

  static settRLift(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xfef08a) {
    this.ring(pos, 3.2, accent, 0.45);
    this.ball(pos, 2.0, col, 0.34);
  }

  static settRImpact(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xfef08a) {
    this.ring(pos, 5.9, col, 0.72);
    this.ring(pos, 4.1, accent, 0.58);
    this.ring(pos, 2.4, 0xffffff, 0.42);
    this.ball(pos, 4.8, col, 0.65);

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.12, pos.z);

    const pillarMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.85,
      metalness: 0.15,
    });

    const craterRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 5.8, 36), ringMat);
    craterRing.rotation.x = -Math.PI / 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 5.2, 20, 1, true), pillarMat);
    pillar.position.y = 2.6;
    grp.add(craterRing, pillar);

    // 10 Radiating Jagged Ground Fissures & Flying Crater Boulders!
    const shards: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.18;
      const crack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 5.4), ringMat);
      crack.position.set(Math.sin(a) * 2.9, 0.04, Math.cos(a) * 2.9);
      crack.rotation.y = a;
      grp.add(crack);

      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 3) * 0.12, 0), rockMat);
      rock.position.set(Math.sin(a) * 1.4, 0.4, Math.cos(a) * 1.4);
      grp.add(rock);
      shards.push({
        mesh: rock,
        vx: Math.sin(a) * (4.5 + (i % 3) * 1.8),
        vy: 7.5 + (i % 4) * 1.8,
        vz: Math.cos(a) * (4.5 + (i % 3) * 1.8),
      });
    }

    this.add(grp, 0.88, k => {
      const dtSec = k * 0.88;
      craterRing.scale.setScalar(0.6 + k * 0.62);
      pillar.scale.set(1 + k * 0.45, Math.max(0.05, 1 - k * 0.85), 1 + k * 0.45);
      pillarMat.opacity = Math.max(0, (1 - k * 1.15) * 0.78);
      ringMat.opacity = (1 - k) * 0.9;
      shards.forEach(sh => {
        sh.mesh.position.x = sh.vx * dtSec;
        sh.mesh.position.z = sh.vz * dtSec;
        sh.mesh.position.y = Math.max(0.05, 0.4 + sh.vy * dtSec - 9.5 * dtSec * dtSec);
        sh.mesh.rotation.x += 0.12;
        sh.mesh.rotation.z += 0.09;
      });
    });
  }

  static mfMuzzleFlash(
    pos: THREE.Vector3,
    yaw: number,
    isRight: boolean,
    col = 0xfb7185,
    accent = 0xfde047,
  ) {
    const grp = new THREE.Group();
    const side = isRight ? 0.36 : -0.36;
    const fx = pos.x + Math.sin(yaw) * 0.95 + Math.cos(yaw) * side;
    const fz = pos.z + Math.cos(yaw) * 0.95 - Math.sin(yaw) * side;
    grp.position.set(fx, pos.y + 1.38, fz);
    grp.rotation.y = yaw;

    const flashMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), flashMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.75, 6), flareMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.36;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.24, 14), flareMat);
    ring.position.z = 0.12;
    grp.add(core, cone, ring);

    this.add(grp, 0.16, k => {
      const s = 1 + k * 0.9;
      grp.scale.setScalar(s);
      flashMat.opacity = (1 - k) * 0.96;
      flareMat.opacity = (1 - k) * 0.78;
    });
  }

  static mfLoveTapImpact(pos: THREE.Vector3, crit: boolean, col = 0xf43f5e, accent = 0xfde047) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.28, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: crit ? 0xfbbf24 : accent,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flareMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.62, 20), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const starA = new THREE.Mesh(new THREE.OctahedronGeometry(crit ? 0.48 : 0.36, 0), flareMat);
    starA.scale.set(1.4, 0.35, 1.4);
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(crit ? 1.55 : 1.15, 0.12, 0.12), ringMat);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.12, crit ? 1.55 : 1.15, 0.12), ringMat);
    grp.add(ring, starA, crossA, crossB);

    this.add(grp, 0.32, k => {
      const e = 1 - Math.pow(1 - k, 2);
      ring.scale.setScalar(0.8 + e * 1.45);
      starA.scale.setScalar(0.8 + e * 0.95);
      crossA.rotation.z = k * 1.8;
      crossB.rotation.z = k * 1.8;
      ringMat.opacity = (1 - k) * 0.95;
      flareMat.opacity = (1 - k) * 0.9;
    });
  }

  static mfDoubleUpBounce(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    isCrit: boolean,
    col = 0xf43f5e,
    accent = 0xfde047,
  ) {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.max(0.5, Math.hypot(dx, dz));
    const yaw = Math.atan2(dx, dz);
    grp.position.set(fromPos.x, 1.25, fromPos.z);
    grp.rotation.y = yaw;

    const beamMat = new THREE.MeshBasicMaterial({
      color: isCrit ? 0xfbbf24 : col,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, dist, 8), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.z = dist * 0.5;
    const burst = new THREE.Mesh(new THREE.SphereGeometry(isCrit ? 0.52 : 0.36, 10, 8), coreMat);
    burst.position.z = dist;
    grp.add(beam, burst);

    this.add(grp, 0.26, k => {
      beamMat.opacity = (1 - k) * 0.88;
      coreMat.opacity = (1 - k) * 0.95;
      burst.scale.setScalar(0.8 + k * 1.4);
    });
  }

  static mfStrutBurst(pos: THREE.Vector3, col = 0xf43f5e, accent = 0xfde047) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.2, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const windMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.3, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 6, 28), windMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = 0.7;
    grp.add(ring, ribbon);

    this.add(grp, 0.45, k => {
      ring.scale.setScalar(0.85 + k * 1.3);
      ribbon.position.y = 0.4 + k * 1.5;
      ribbon.rotation.z = k * Math.PI * 2.5;
      ringMat.opacity = (1 - k) * 0.92;
      windMat.opacity = (1 - k) * 0.72;
    });
  }

  static mfMakeItRainZone(
    pos: THREE.Vector3,
    radius = 3.8,
    dur = 2.0,
    col = 0xf43f5e,
    accent = 0xfde047,
  ) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fillMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dropMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outer = new THREE.Mesh(new THREE.RingGeometry(radius - 0.18, radius, 40), ringMat);
    outer.rotation.x = -Math.PI / 2;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), fillMat);
    fill.rotation.x = -Math.PI / 2;
    fill.position.y = -0.02;
    grp.add(outer, fill);

    const drops: { mesh: THREE.Mesh; x: number; z: number; phase: number; spd: number }[] = [];
    for (let i = 0; i < 24; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = Math.sqrt((i + 0.5) / 24) * (radius - 0.3);
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 1.35, 5), dropMat);
      drop.position.set(x, 6, z);
      grp.add(drop);
      drops.push({ mesh: drop, x, z, phase: (i * 0.17) % 1, spd: 3.1 + (i % 4) * 0.45 });
    }

    this.add(grp, dur, k => {
      const fade = k > 0.82 ? Math.max(0, 1 - (k - 0.82) / 0.18) : 1;
      ringMat.opacity = 0.85 * fade;
      fillMat.opacity = (0.16 + 0.05 * Math.sin(k * 20)) * fade;
      dropMat.opacity = 0.92 * fade;
      outer.rotation.z = k * 1.4;
      drops.forEach(d => {
        const cycle = (k * d.spd + d.phase) % 1;
        d.mesh.position.y = 7.4 * (1 - cycle);
      });
    });
  }

  static mfBulletTimeVolley(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    range = 14.5,
    angle = Math.PI * 0.34,
    col = 0xf43f5e,
    accent = 0xfde047,
  ) {
    const grp = new THREE.Group();
    const baseYaw = Math.atan2(dir.x, dir.z);
    grp.position.set(pos.x, 1.35, pos.z);
    grp.rotation.y = baseYaw;

    const tracerMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coneMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const fanCone = new THREE.Mesh(
      new THREE.CircleGeometry(range, 20, Math.PI * 0.5 - angle * 0.5, angle),
      coneMat,
    );
    fanCone.rotation.x = -Math.PI / 2;
    fanCone.position.y = -1.1;
    grp.add(fanCone);

    const bullets: { mesh: THREE.Mesh; a: number; dist: number; off: number }[] = [];
    for (let i = 0; i < 9; i++) {
      const t = i / 8 - 0.5;
      const a = t * angle + ((Math.random() - 0.5) * 0.04);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.09, 1.45, 6), tracerMat);
      b.rotation.x = Math.PI / 2;
      b.rotation.z = -a;
      grp.add(b);
      bullets.push({ mesh: b, a, dist: range * (0.92 + Math.random() * 0.14), off: Math.random() * 0.18 });
    }

    this.add(grp, 0.28, k => {
      tracerMat.opacity = (1 - k * 0.7) * 0.95;
      coneMat.opacity = (1 - k) * 0.24;
      bullets.forEach(b => {
        const prog = Math.min(1, k * 1.18 + b.off);
        const r = prog * b.dist;
        b.mesh.position.set(Math.sin(b.a) * r, (Math.random() - 0.5) * 0.16, Math.cos(b.a) * r);
      });
    });
  }

  static lbSigilMark(pos: THREE.Vector3, col = 0xe879f9, mimic = false) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 2.55, pos.z);
    const mainCol = mimic ? 0xf59e0b : col;
    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(mainCol, 0.45),
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(mimic ? 0.34 : 0.27, 0), mat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(mimic ? 0.52 : 0.4, 0.04, 6, 18), mat.clone());
    ring.rotation.x = Math.PI / 2;
    grp.add(gem, ring);
    this.add(grp, 0.45, k => {
      grp.position.y = pos.y + 2.55 + Math.sin(k * Math.PI) * 0.3;
      gem.rotation.y += 0.14;
      ring.rotation.z -= 0.12;
      const s = 1 + k * 0.25;
      grp.scale.setScalar(s);
      mat.opacity = (1 - k) * 0.94;
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
    });
  }

  static lbSigilPop(pos: THREE.Vector3, col = 0xe879f9, mimic = false) {
    const c1 = mimic ? 0xfbbf24 : col;
    const c2 = mimic ? 0xf43f5e : 0xf0abfc;
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.15, pos.z);

    const flashMat = new THREE.MeshBasicMaterial({
      color: lightenCol(c1, 0.7),
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(new THREE.OctahedronGeometry(mimic ? 1.15 : 0.85, 1), flashMat);

    const ringMat = new THREE.MeshBasicMaterial({
      color: c2,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.95;

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20), ringMat.clone());
    ring2.rotation.x = Math.PI * 0.35;

    const shards: { m: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    const shardMat = new THREE.MeshBasicMaterial({
      color: lightenCol(c2, 0.5),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 4), shardMat);
      m.rotation.z = Math.random() * 3;
      grp.add(m);
      shards.push({ m, vx: Math.cos(a) * 5.2, vy: 1.5 + Math.random() * 2.2, vz: Math.sin(a) * 5.2 });
    }

    grp.add(flash, ring, ring2);
    this.add(grp, 0.38, (k, dt) => {
      const s = 1 + k * (mimic ? 2.4 : 1.85);
      flash.scale.setScalar(1 + k * 0.9);
      flashMat.opacity = (1 - k) * 0.96;
      ring.scale.setScalar(s);
      ringMat.opacity = (1 - k) * 0.92;
      ring2.scale.setScalar(1 + k * 1.5);
      ring2.rotation.y += dt * 10;
      (ring2.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.85;
      shardMat.opacity = 1 - k;
      for (const sh of shards) {
        sh.m.position.x += sh.vx * dt;
        sh.m.position.y += sh.vy * dt;
        sh.m.position.z += sh.vz * dt;
        sh.m.rotation.x += dt * 10;
      }
    });
  }

  static lbWDash(from: THREE.Vector3, to: THREE.Vector3, col = 0xe879f9, mimic = false) {
    const mainCol = mimic ? 0xf59e0b : col;
    this.trail(from, to, mainCol, 0.28, mimic ? 0.52 : 0.38);
    const grp = new THREE.Group();
    grp.position.set(to.x, 0.14, to.z);
    const rad = mimic ? 3.6 : 3.25;
    const fillMat = new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: lightenCol(mainCol, 0.65),
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fill = new THREE.Mesh(new THREE.CircleGeometry(rad, 28), fillMat);
    fill.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(rad * 0.82, rad, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.85, rad, 1.4, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: lightenCol(mainCol, 0.4),
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    dome.position.y = 0.65;
    grp.add(fill, ring, dome);
    this.add(grp, 0.36, k => {
      const s = 0.42 + k * 0.65;
      grp.scale.set(s, 1 - k * 0.3, s);
      fillMat.opacity = (1 - k) * 0.38;
      ringMat.opacity = (1 - k) * 0.92;
      (dome.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.35;
    });
  }

  static lbChainSnap(pos: THREE.Vector3, col = 0xe879f9, mimic = false) {
    const c = mimic ? 0xfbbf24 : col;
    this.ring(pos, 1.85, c, 0.34);
    this.lbSigilPop(pos, c, mimic);
  }

  static lbClonePoof(pos: THREE.Vector3, col = 0xe879f9) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y + 1.15, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.55),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shards: { m: THREE.Mesh; vx: number; vy: number; vz: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat);
      m.position.set(Math.cos(a) * 0.35, (i % 3 - 1) * 0.35, Math.sin(a) * 0.35);
      grp.add(m);
      shards.push({ m, vx: Math.cos(a) * 3.8, vy: 1.8 + (i % 4) * 0.6, vz: Math.sin(a) * 3.8 });
    }
    this.add(grp, 0.44, (k, dt) => {
      mat.opacity = (1 - k) * 0.9;
      for (const sh of shards) {
        sh.m.position.x += sh.vx * dt;
        sh.m.position.y += sh.vy * dt;
        sh.m.position.z += sh.vz * dt;
        sh.m.rotation.y += dt * 8;
        sh.m.scale.setScalar(1 - k * 0.55);
      }
    });
  }

  static lucianMuzzleFlash(pos: THREE.Vector3, dir: THREE.Vector3, col = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, pos.y, pos.z);
    grp.rotation.y = Math.atan2(dir.x, dir.z);
    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.68),
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.68, 4), mat);
    spike.rotation.x = Math.PI / 2;
    spike.position.z = 0.24;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mat);
    star.scale.set(1.4, 0.35, 0.8);
    const star2 = star.clone();
    star2.rotation.z = Math.PI / 2;
    grp.add(spike, star, star2);
    this.add(grp, 0.12, k => {
      const s = 1 + k * 0.65;
      grp.scale.setScalar(s);
      mat.opacity = (1 - k) * 0.96;
    });
  }

  static lucianQTelegraph(from: THREE.Vector3, to: THREE.Vector3, col = 0x38bdf8) {
    const dir = to.clone().sub(from).setY(0);
    const len = dir.length() || 1;
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const mat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.55),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.32, len), mat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = -Math.atan2(dir.x, dir.z);
    line.position.set(mid.x, 0.2, mid.z);
    this.add(line, 0.18, k => {
      mat.opacity = (1 - k * 0.5) * 0.72;
      line.scale.x = 1 - k * 0.45;
    });
  }

  static lucianQBeam(from: THREE.Vector3, to: THREE.Vector3, col = 0x38bdf8) {
    const dir = to.clone().sub(from).setY(0);
    const len = Math.max(1, dir.length());
    const yaw = Math.atan2(dir.x, dir.z);
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.18, mid.z);
    grp.rotation.y = yaw;

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const floorMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.45),
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, len, 8), coreMat);
    core.rotation.x = Math.PI / 2;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, len, 10, 1, true), outerMat);
    outer.rotation.x = Math.PI / 2;
    const groundStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.15, len), floorMat);
    groundStrip.rotation.x = -Math.PI / 2;
    groundStrip.position.y = -1.02;

    const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.58, 18), outerMat.clone());
    ring1.position.z = -len * 0.45;
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.52, 18), outerMat.clone());
    ring2.position.z = -len * 0.15;

    grp.add(core, outer, groundStrip, ring1, ring2);
    this.add(grp, 0.28, k => {
      const f = 1 - k;
      core.scale.set(1.2 - k * 0.9, 1, 1.2 - k * 0.9);
      outer.scale.set(1.3 - k * 0.7, 1, 1.3 - k * 0.7);
      coreMat.opacity = f * 0.98;
      outerMat.opacity = f * 0.85;
      floorMat.opacity = f * 0.55;
      ring1.position.z = THREE.MathUtils.lerp(-len * 0.45, len * 0.45, k);
      ring2.position.z = THREE.MathUtils.lerp(-len * 0.2, len * 0.48, k);
      (ring1.material as THREE.MeshBasicMaterial).opacity = f * 0.85;
      (ring2.material as THREE.MeshBasicMaterial).opacity = f * 0.8;
    });
  }

  static lucianWStarBurst(pos: THREE.Vector3, col = 0x38bdf8) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.05, pos.z);
    const armCol = lightenCol(col, 0.55);
    const armMat = new THREE.MeshBasicMaterial({
      color: armCol,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), coreMat);
    grp.add(core);

    const arms: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.2, 4), armMat);
      const a = (i * Math.PI) / 2;
      arm.rotation.order = 'YXZ';
      arm.rotation.y = a;
      arm.rotation.x = Math.PI / 2;
      arm.position.set(Math.sin(a) * 1.6, 0, Math.cos(a) * 1.6);
      grp.add(arm);
      arms.push(arm);
    }

    const groundCross = new THREE.Mesh(
      new THREE.RingGeometry(2.7, 3.4, 24),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    groundCross.rotation.x = -Math.PI / 2;
    groundCross.position.y = -0.9;
    grp.add(groundCross);

    this.add(grp, 0.34, k => {
      const f = 1 - k;
      const s = 0.55 + k * 0.72;
      grp.scale.set(s, 1 - k * 0.25, s);
      armMat.opacity = f * 0.94;
      coreMat.opacity = f * 0.98;
      (groundCross.material as THREE.MeshBasicMaterial).opacity = f * 0.65;
    });
  }

  static lucianWMarkProc(pos: THREE.Vector3, col = 0x38bdf8) {
    this.ring(pos, 1.55, lightenCol(col, 0.5), 0.26);
    this.sparks(pos, lightenCol(col, 0.6), 6, 0.24);
  }

  static lucianEDash(from: THREE.Vector3, to: THREE.Vector3, col = 0x38bdf8) {
    this.trail(from, to, lightenCol(col, 0.45), 0.26, 0.42);
    this.ring(from, 1.1, col, 0.24);
    this.sparks(from, lightenCol(col, 0.6), 6, 0.22);
  }

  static yiSlash(
    pos: THREE.Vector3,
    yaw: number,
    step: number,
    crit = false,
    wujuActive = false,
    col = 0x34d399,
    accent = 0xfacc15,
  ) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.32, pos.z);
    grp.rotation.y = yaw;
    const tilts = [0.36, -0.32, 0.08];
    grp.rotation.z = tilts[step % 3];
    if (step % 2 === 1) grp.scale.x = -1;

    const edgeHex = wujuActive || crit ? accent : col;
    const coreHex = wujuActive ? 0xfef9c3 : lightenCol(col, 0.8);
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(coreHex) },
        uColorEdge: { value: new THREE.Color(edgeHex) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(slashGeo, mat);
    mesh.rotation.y = -Math.PI * 0.5;
    grp.add(mesh);

    const outerMat = new THREE.MeshBasicMaterial({
      color: wujuActive ? 0xfde047 : lightenCol(col, 0.5),
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerTrail = new THREE.Mesh(
      new THREE.RingGeometry(2.35, 2.82, 24, 1, -Math.PI * 0.46, Math.PI * 0.92),
      outerMat,
    );
    outerTrail.rotation.x = -Math.PI / 2;
    outerTrail.rotation.z = -Math.PI * 0.5;
    grp.add(outerTrail);

    this.add(grp, 0.2, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2.1);
      outerMat.opacity = (1 - k) * 0.72;
      const sc = 0.96 + k * 0.22;
      grp.scale.set(step % 2 === 1 ? -sc : sc, sc, sc);
    });
  }

  static yiDoubleStrike(pos: THREE.Vector3, yaw: number, wujuActive = false, col = 0x34d399, accent = 0xfacc15) {
    for (let i = 0; i < 2; i++) {
      const grp = new THREE.Group();
      grp.position.set(pos.x, 1.35, pos.z);
      grp.rotation.y = yaw;
      grp.rotation.z = i === 0 ? 0.58 : -0.58;
      if (i === 1) grp.scale.x = -1;

      const edgeHex = i === 1 || wujuActive ? accent : col;
      const mat = new THREE.ShaderMaterial({
        vertexShader: SLASH_VERT,
        fragmentShader: SLASH_FRAG,
        uniforms: {
          uProgress: { value: 0 },
          uColorCore: { value: new THREE.Color(wujuActive ? 0xfef08a : 0xffffff) },
          uColorEdge: { value: new THREE.Color(edgeHex) },
          uOpacity: { value: 1 },
        },
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(slashGeo, mat);
      arc.rotation.y = -Math.PI * 0.5;
      grp.add(arc);
      this.add(grp, 0.26, k => {
        mat.uniforms.uProgress.value = k * 1.3;
        mat.uniforms.uOpacity.value = 1 - Math.pow(k, 1.9);
        const s = 1.06 + k * 0.26;
        grp.scale.set(i === 1 ? -s : s, s, s);
      });
    }
    this.ring(pos, 2.2, wujuActive ? accent : col, 0.26);
  }

  static yiAlphaStart(pos: THREE.Vector3, col = 0x34d399, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.12, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.65, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;

    const beamMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.72),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 3.2, 10, 1, true), beamMat);
    beam.position.y = 1.6;

    grp.add(ring, beam);
    this.add(grp, 0.28, k => {
      const s = 1.2 - k * 0.85;
      ring.scale.setScalar(Math.max(0.1, s));
      ringMat.opacity = (1 - k) * 0.9;
      beam.scale.set(1 - k * 0.75, 1 + k * 0.9, 1 - k * 0.75);
      beamMat.opacity = (1 - k) * 0.85;
    });
    this.sparks(pos, accent, 8, 0.25);
  }

  static yiAlphaBlinkDash(from: THREE.Vector3, to: THREE.Vector3, col = 0x34d399, accent = 0xfacc15) {
    const delta = to.clone().sub(from).setY(0);
    const len = Math.max(0.5, delta.length());
    const yaw = Math.atan2(delta.x, delta.z);
    const mid = from.clone().add(to).multiplyScalar(0.5);

    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.22, mid.z);
    grp.rotation.y = yaw;

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.86,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trimMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6), coreMat);
    core.rotation.x = Math.PI / 2;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.16, len, 8, 1, true), outerMat);
    outer.rotation.x = Math.PI / 2;
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(0.95, len), trimMat);
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.position.y = -0.95;

    // Phantom speed silhouette halfway along dash
    const ghostMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.4),
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ghost = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.82, 4, 8), ghostMat);
    ghost.rotation.x = 0.45;
    ghost.position.y = -0.15;

    grp.add(core, outer, ribbon, ghost);
    this.add(grp, 0.34, k => {
      const f = 1 - k;
      coreMat.opacity = f * 0.98;
      outerMat.opacity = f * 0.86;
      trimMat.opacity = f * 0.72;
      ghostMat.opacity = f * 0.62;
      core.scale.set(f, 1, f);
      outer.scale.set(0.4 + f * 0.9, 1, 0.4 + f * 0.9);
      ghost.position.z = THREE.MathUtils.lerp(-len * 0.25, len * 0.25, k);
    });
  }

  static yiAlphaImpact(pos: THREE.Vector3, crit = false, wujuActive = false, col = 0x34d399, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.28, pos.z);
    grp.rotation.y = Math.random() * Math.PI;
    const hitCol = wujuActive || crit ? accent : lightenCol(col, 0.45);
    const matA = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const matB = new THREE.MeshBasicMaterial({
      color: hitCol,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const slash1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.24), matA);
    slash1.rotation.z = 0.62;
    const slash2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.36), matB);
    slash2.rotation.z = -0.62;
    grp.add(slash1, slash2);

    this.add(grp, 0.26, k => {
      const f = 1 - k;
      const sc = 0.75 + k * 0.72;
      grp.scale.set(sc, sc, sc);
      matA.opacity = f * 0.95;
      matB.opacity = f * 0.9;
    });
    this.sparks(pos, hitCol, crit ? 10 : 7, 0.26);
    this.ring(pos, crit ? 2.1 : 1.65, col, 0.22);
  }

  static yiAlphaFinish(pos: THREE.Vector3, yaw: number, col = 0x34d399, accent = 0xfacc15) {
    this.ring(pos, 2.5, col, 0.32);
    this.ring(pos, 1.6, accent, 0.25);
    this.yiDoubleStrike(pos, yaw, true, col, accent);
  }

  static yiMeditatePulse(pos: THREE.Vector3, col = 0x34d399, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.55, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;

    const petalMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const petals: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.32, 4), petalMat);
      const a = (i / 6) * Math.PI * 2;
      p.position.set(Math.cos(a) * 1.15, 0.25, Math.sin(a) * 1.15);
      p.rotation.x = -Math.PI / 2;
      p.rotation.z = a;
      grp.add(p);
      petals.push(p);
    }
    grp.add(ring);
    this.add(grp, 0.48, k => {
      const f = 1 - k;
      grp.rotation.y = k * 1.4;
      ring.scale.setScalar(0.8 + k * 0.7);
      ringMat.opacity = f * 0.85;
      petalMat.opacity = f * 0.7;
      for (const p of petals) {
        p.position.y = 0.2 + k * 1.45;
      }
    });
  }

  static yiWujuIgnite(pos: THREE.Vector3, yaw: number, col = 0x34d399, accent = 0xfacc15) {
    this.ring(pos, 2.4, accent, 0.34);
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.35, pos.z);
    grp.rotation.y = yaw;
    const mat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.72, 3.4, 8, 1, true), mat);
    grp.add(flare);
    this.add(grp, 0.32, k => {
      const f = 1 - k;
      flare.scale.set(1 + k * 0.85, 0.8 + k * 0.65, 1 + k * 0.85);
      mat.opacity = f * 0.92;
    });
    this.sparks(pos, col, 10, 0.3);
  }

  static yiHighlanderBurst(pos: THREE.Vector3, isReset = false, col = 0x34d399, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.2, pos.z);
    const domeMat = new THREE.MeshBasicMaterial({
      color: isReset ? accent : col,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isReset ? 0xfef08a : lightenCol(col, 0.5),
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.65, 36), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(dome, ring);
    this.add(grp, isReset ? 0.42 : 0.52, k => {
      const f = 1 - k;
      const sc = 0.85 + k * (isReset ? 2.4 : 3.2);
      dome.scale.setScalar(sc);
      ring.scale.setScalar(0.8 + k * (isReset ? 2.1 : 2.8));
      domeMat.opacity = f * 0.72;
      ringMat.opacity = f * 0.95;
    });
    this.sparks(pos, accent, isReset ? 14 : 18, 0.36);
  }

  static yiHighlanderAfterimage(pos: THREE.Vector3, yaw: number, col = 0x34d399, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    grp.rotation.y = yaw;
    const bodyMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const streakMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.95, 4, 8), bodyMat);
    body.position.y = 1.15;
    body.rotation.x = 0.32;
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 2.2), streakMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.14, -1.0);
    grp.add(body, trail);
    this.add(grp, 0.24, k => {
      const f = 1 - k;
      bodyMat.opacity = f * 0.42;
      streakMat.opacity = f * 0.48;
      grp.scale.setScalar(1 - k * 0.2);
    });
  }

  static nexusImplosion(pos: THREE.Vector3, team: number) {
    const col = team === 1 ? 0xff4a4a : 0x38bdf8;
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.25, pos.z);

    const beamMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.35, 18, 16, 1, true), beamMat);
    beam.position.y = 9.0;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.2, 36), ringMat);
    ring.rotation.x = -Math.PI / 2;

    const coreMat = new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.65),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 12), coreMat);
    core.position.y = 4.2;

    grp.add(beam, ring, core);
    this.add(grp, 1.15, k => {
      ring.scale.setScalar(Math.max(0.15, 1.25 - k * 1.05));
      ringMat.opacity = 0.4 + k * 0.6;
      beam.scale.set(1.2 - k * 0.65, 0.6 + k * 1.1, 1.2 - k * 0.65);
      beamMat.opacity = 0.35 + k * 0.55;
      core.scale.setScalar(0.8 + k * 1.45 + Math.sin(k * 36) * 0.2);
      core.position.y = 4.2 + k * 1.1;
    });
    this.sparks(pos.clone().setY(3.6), col, 24, 0.9);
  }

  static nexusExplosion(pos: THREE.Vector3, team: number) {
    const col = team === 1 ? 0xff4a4a : 0x38bdf8;
    const lightCol = team === 1 ? 0xfca5a5 : 0xbae6fd;

    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.25, pos.z);

    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flash = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 16), flashMat);
    flash.position.y = 4.2;

    const wave1Mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wave1 = new THREE.Mesh(new THREE.RingGeometry(1.4, 3.2, 42), wave1Mat);
    wave1.rotation.x = -Math.PI / 2;

    const wave2Mat = new THREE.MeshBasicMaterial({
      color: lightCol,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wave2 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.9, 36), wave2Mat);
    wave2.rotation.x = -Math.PI / 2;
    wave2.position.y = 0.35;

    const pillarMat = new THREE.MeshBasicMaterial({
      color: lightCol,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 0.9, 28, 16, 1, true), pillarMat);
    pillar.position.y = 14;

    grp.add(flash, wave1, wave2, pillar);
    this.add(grp, 1.65, k => {
      const f = 1 - k;
      flash.scale.setScalar(1 + k * 4.5);
      flashMat.opacity = Math.pow(f, 1.8) * 0.98;
      wave1.scale.setScalar(1 + k * 6.8);
      wave1Mat.opacity = f * 0.94;
      wave2.scale.setScalar(1 + k * 4.6);
      wave2Mat.opacity = f * 0.88;
      pillar.scale.set(1 + k * 1.4, 1 + k * 0.3, 1 + k * 1.4);
      pillarMat.opacity = Math.pow(f, 1.4) * 0.85;
    });

    // Flying crystal shards & stone chunks radiating outward
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 7 + Math.random() * 14;
      const up = 7 + Math.random() * 11;
      const vx = Math.cos(a) * spd;
      const vz = Math.sin(a) * spd;
      const sg = new THREE.Group();
      sg.position.set(pos.x, 4.0, pos.z);
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : i % 2 === 0 ? lightCol : col,
        transparent: true,
        opacity: 0.95,
      });
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28 + Math.random() * 0.42, 0),
        sMat,
      );
      shard.scale.set(0.7, 1.6, 0.7);
      sg.add(shard);
      const rx = (Math.random() - 0.5) * 12;
      const rz = (Math.random() - 0.5) * 12;
      this.add(sg, 1.45, k => {
        const t = k * 1.45;
        sg.position.set(
          pos.x + vx * t,
          Math.max(0.2, 4.0 + up * t - 9.8 * t * t),
          pos.z + vz * t,
        );
        shard.rotation.x += rx * 0.03;
        shard.rotation.z += rz * 0.03;
        sMat.opacity = Math.max(0, 1 - k * 1.05);
      });
    }
    this.sparks(pos.clone().setY(3.2), lightCol, 36, 1.1);
  }

  static leePunch(pos: THREE.Vector3, yaw: number, step: number, crit = false, col = 0xf59e0b, accent = 0xef4444) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.28, pos.z);
    grp.rotation.y = yaw;
    const edge = crit ? 0xfef08a : accent;
    const mat = new THREE.ShaderMaterial({
      vertexShader: SLASH_VERT,
      fragmentShader: SLASH_FRAG,
      uniforms: {
        uProgress: { value: 0 },
        uColorCore: { value: new THREE.Color(0xffffff) },
        uColorEdge: { value: new THREE.Color(edge) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(slashGeo, mat);
    arc.rotation.y = -Math.PI * 0.5;
    grp.rotation.z = step % 2 === 0 ? 0.28 : -0.34;
    if (step % 2 === 1) grp.scale.x = -1;
    grp.add(arc);

    const punchMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shock = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.4, 8, 1, true), punchMat);
    shock.rotation.x = Math.PI / 2;
    shock.position.z = 1.1;
    grp.add(shock);

    this.add(grp, 0.2, k => {
      mat.uniforms.uProgress.value = k * 1.25;
      mat.uniforms.uOpacity.value = 1 - Math.pow(k, 2);
      punchMat.opacity = (1 - k) * 0.78;
      shock.position.z = 0.9 + k * 0.85;
      shock.scale.setScalar(0.85 + k * 0.6);
    });
  }

  static leeSonicHit(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xef4444) {
    this.ring(pos, 2.3, col, 0.34);
    this.ring(pos, 1.35, accent, 0.26);
    this.sparks(pos, col, 10, 0.28);
  }

  static leeKickTrail(from: THREE.Vector3, to: THREE.Vector3, col = 0xf59e0b, accent = 0xef4444) {
    const delta = to.clone().sub(from).setY(0);
    const len = Math.max(0.6, delta.length());
    const yaw = Math.atan2(delta.x, delta.z);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const grp = new THREE.Group();
    grp.position.set(mid.x, 1.15, mid.z);
    grp.rotation.y = yaw;
    const m1 = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m2 = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, len, 8, 1, true), m1);
    core.rotation.x = Math.PI / 2;
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.14, len * 0.95, 8, 1, true), m2);
    aura.rotation.x = Math.PI / 2;
    grp.add(core, aura);
    this.add(grp, 0.3, k => {
      const f = 1 - k;
      m1.opacity = f * 0.82;
      m2.opacity = f * 0.65;
      grp.scale.set(0.6 + f * 0.6, 0.6 + f * 0.6, 1);
    });
  }

  static leeWardDrop(pos: THREE.Vector3, col = 0x34d399) {
    this.ring(pos, 2.2, col, 0.45);
    this.sparks(pos, 0xfef08a, 8, 0.35);
  }

  static leeSafeguardDash(from: THREE.Vector3, to: THREE.Vector3, col = 0xf59e0b, accent = 0xfef08a) {
    this.leeKickTrail(from, to, col, accent);
    this.ring(to, 2.1, col, 0.35);
    this.sparks(to, accent, 10, 0.3);
  }

  static leeIronWill(pos: THREE.Vector3, col = 0xef4444, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.18, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.05, 3.2, 12, 1, true), mat);
    pillar.position.y = 1.6;
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.45, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(pillar, ring);
    this.add(grp, 0.36, k => {
      const f = 1 - k;
      pillar.scale.set(1 + k * 0.5, 0.8 + k * 0.7, 1 + k * 0.5);
      mat.opacity = f * 0.82;
      ring.scale.setScalar(0.8 + k * 1.1);
      ringMat.opacity = f * 0.9;
    });
    this.sparks(pos, accent, 12, 0.3);
  }

  static leeTempest(pos: THREE.Vector3, rad: number, col = 0xf59e0b, accent = 0xfef08a) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);
    const domeMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), domeMat);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1.0, 36), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(dome, ring);
    this.add(grp, 0.42, k => {
      const f = 1 - k;
      const sc = 0.3 + k * rad;
      dome.scale.set(sc, sc * 0.55, sc);
      ring.scale.setScalar(sc);
      domeMat.opacity = f * 0.58;
      ringMat.opacity = f * 0.95;
    });
    this.sparks(pos, col, 16, 0.36);
  }

  static leeCripple(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xef4444) {
    this.ring(pos, 2.2, accent, 0.38);
    this.ring(pos, 1.4, col, 0.28);
    this.sparks(pos, col, 8, 0.3);
  }

  static leeDragonRageKick(from: THREE.Vector3, dir: THREE.Vector3, col = 0xf59e0b, accent = 0xef4444) {
    const yaw = Math.atan2(dir.x, dir.z);
    const grp = new THREE.Group();
    grp.position.set(from.x, 1.25, from.z);
    grp.rotation.y = yaw;

    const coneMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.4, 14, 1, true), coneMat);
    cone.rotation.x = -Math.PI / 2;
    cone.position.z = 2.0;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 8, 22), ringMat);
    r1.position.z = 1.2;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 8, 22), ringMat);
    r2.position.z = 2.5;

    const dragonMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spiritCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.82, 0), dragonMat);
    spiritCore.scale.set(0.9, 0.9, 1.75);
    spiritCore.position.z = 1.4;

    grp.add(cone, r1, r2, spiritCore);
    this.add(grp, 0.44, k => {
      const f = 1 - k;
      cone.scale.set(0.8 + k * 0.9, 1 + k * 0.5, 0.8 + k * 0.9);
      r1.scale.setScalar(0.8 + k * 1.4);
      r2.scale.setScalar(0.8 + k * 1.8);
      spiritCore.position.z = 1.2 + k * 4.2;
      spiritCore.rotation.z += 0.28;
      coneMat.opacity = f * 0.9;
      ringMat.opacity = f * 0.96;
      dragonMat.opacity = f * 0.85;
    });
    this.sparks(from, 0xfef08a, 20, 0.4);
  }

  static leeDragonCollision(pos: THREE.Vector3, col = 0xf59e0b, accent = 0xef4444) {
    this.ring(pos, 3.2, col, 0.36);
    this.ring(pos, 2.0, accent, 0.28);
    this.sparks(pos, 0xfef08a, 14, 0.34);
  }

  static viegoSlash(
    pos: THREE.Vector3,
    yaw: number,
    doubleHit: boolean,
    crit = false,
    col = 0x2dd4bf,
    accent = 0x5eead4,
  ) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.24, pos.z);
    grp.rotation.y = yaw;
    const matA = new THREE.MeshBasicMaterial({
      color: crit ? 0xfef08a : accent,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const matB = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rOut = doubleHit ? 3.55 : 3.05;
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(rOut - 0.72, rOut, 26, 1, -Math.PI * 0.44, Math.PI * 0.88),
      matA,
    );
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = doubleHit ? 0.34 : -0.28;
    const trail = new THREE.Mesh(
      new THREE.RingGeometry(rOut - 1.15, rOut - 0.25, 22, 1, -Math.PI * 0.48, Math.PI * 0.96),
      matB,
    );
    trail.rotation.x = -Math.PI / 2;
    trail.rotation.z = doubleHit ? -0.28 : 0.22;
    grp.add(arc, trail);
    if (doubleHit) {
      const xArc = new THREE.Mesh(
        new THREE.RingGeometry(rOut - 0.55, rOut + 0.15, 22, 1, -Math.PI * 0.36, Math.PI * 0.72),
        matA,
      );
      xArc.rotation.x = -Math.PI / 2 + 0.36;
      grp.add(xArc);
    }
    this.add(grp, doubleHit ? 0.3 : 0.22, k => {
      const f = 1 - k;
      grp.scale.setScalar(0.9 + k * 0.25);
      matA.opacity = f * 0.92;
      matB.opacity = f * 0.65;
    });
    this.sparks(pos.clone().add(new THREE.Vector3(Math.sin(yaw) * 1.4, 0, Math.cos(yaw) * 1.4)), doubleHit ? 0x5eead4 : col, doubleHit ? 14 : 8, 0.26);
  }

  static viegoQThrust(
    pos: THREE.Vector3,
    yaw: number,
    len = 7.8,
    width = 1.4,
    col = 0x2dd4bf,
    accent = 0x99f6e4,
  ) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.08, pos.z);
    grp.rotation.y = yaw;
    const coreMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mistMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const darkMistMat = new THREE.MeshBasicMaterial({
      color: 0x062926,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const bladeGeo = new THREE.ConeGeometry(width * 0.32, len, 4);
    bladeGeo.rotateX(Math.PI / 2);
    const blade = new THREE.Mesh(bladeGeo, coreMat);
    blade.scale.set(1.2, 0.28, 1);
    blade.position.z = len * 0.5;

    const groundWave = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.95, len), mistMat);
    groundWave.rotation.x = -Math.PI / 2;
    groundWave.position.set(0, -0.88, len * 0.5);

    const shadowLane = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.32, len * 1.04), darkMistMat);
    shadowLane.rotation.x = -Math.PI / 2;
    shadowLane.position.set(0, -0.92, len * 0.5);

    const tipRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.78, 18), mistMat);
    tipRing.rotation.x = -Math.PI / 2;
    tipRing.position.set(0, -0.84, len * 0.92);

    grp.add(shadowLane, groundWave, blade, tipRing);
    this.add(grp, 0.34, k => {
      const stretch = Math.min(1, k * 4.2);
      blade.scale.set(1.25 - k * 0.4, 0.28, stretch);
      blade.position.z = len * 0.5 * stretch;
      groundWave.scale.set(1 + k * 0.28, stretch, 1);
      groundWave.position.z = len * 0.5 * stretch;
      tipRing.scale.setScalar(0.6 + k * 1.5);
      const fade = 1 - Math.max(0, (k - 0.3) / 0.7);
      coreMat.opacity = fade * 0.95;
      mistMat.opacity = fade * 0.78;
      darkMistMat.opacity = fade * 0.62;
    });
    this.sparks(
      pos.clone().add(new THREE.Vector3(Math.sin(yaw) * len * 0.55, 0.2, Math.cos(yaw) * len * 0.55)),
      accent,
      16,
      0.32,
    );
  }

  static viegoWBlast(
    from: THREE.Vector3,
    to: THREE.Vector3,
    stunHit: boolean,
    col = 0x2dd4bf,
    accent = 0x5eead4,
  ) {
    this.ring(to, stunHit ? 2.5 : 1.7, accent, 0.32);
    if (stunHit) {
      this.ring(to, 1.4, 0x0f766e, 0.38);
      this.sparks(to, accent, 16, 0.36);
    }
    const grp = new THREE.Group();
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const dist = Math.max(0.4, Math.hypot(dx, dz));
    grp.position.set((from.x + to.x) * 0.5, 0.95, (from.z + to.z) * 0.5);
    grp.rotation.y = Math.atan2(dx, dz);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, dist, 8), mat);
    stream.rotation.x = Math.PI / 2;
    grp.add(stream);
    this.add(grp, 0.28, k => {
      mat.opacity = (1 - k) * 0.72;
      stream.scale.set(1 + k * 0.4, 1, 1 + k * 0.4);
    });
  }

  static viegoMistBurst(pos: THREE.Vector3, radius = 5.4, col = 0x2dd4bf, accent = 0x134e4a) {
    this.ring(pos, radius, col, 0.45);
    this.ring(pos, radius * 0.62, accent, 0.38);
    this.sparks(pos, 0x5eead4, 18, 0.42);
  }

  static viegoPossess(pos: THREE.Vector3, col = 0x2dd4bf, accent = 0x99f6e4) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.12, pos.z);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const crownMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.65, 5.2, 16, 1, true), pillarMat);
    pillar.position.y = 2.6;
    const crown = new THREE.Group();
    crown.position.y = 2.8;
    for (let k = 0; k < 3; k++) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, k === 1 ? 0.9 : 0.65, 4), crownMat);
      spire.position.set((k - 1) * 0.45, k === 1 ? 0.35 : 0.16, 0);
      spire.rotation.z = (k - 1) * -0.22;
      crown.add(spire);
    }
    const baseRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.2, 28), crownMat);
    baseRing.rotation.x = -Math.PI / 2;
    grp.add(pillar, crown, baseRing);
    this.add(grp, 0.6, k => {
      const f = 1 - k;
      pillar.scale.set(1 + k * 0.5, 0.6 + k * 0.9, 1 + k * 0.5);
      crown.position.y = 2.6 + k * 1.4;
      crown.rotation.y = k * 3.5;
      baseRing.scale.setScalar(0.85 + k * 1.4);
      pillarMat.opacity = f * 0.85;
      crownMat.opacity = f * 0.95;
    });
    this.sparks(pos, accent, 24, 0.45);
  }

  static viegoHeartbreaker(pos: THREE.Vector3, radius = 3.9, col = 0x2dd4bf, accent = 0x99f6e4) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const coreMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mistMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const darkMat = new THREE.MeshBasicMaterial({
      color: 0x042f2e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const crater = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.95, 32), darkMat);
    crater.rotation.x = -Math.PI / 2;
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.82, radius * 1.05, 32), coreMat);
    outerRing.rotation.x = -Math.PI / 2;
    const innerRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.35, radius * 0.56, 24), mistMat);
    innerRing.rotation.x = -Math.PI / 2;

    // 3-Pronged Ruined King Crown Sigil Projected onto Ground & Shatter Spikes
    const spikes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.3, 4), i % 2 === 0 ? coreMat : mistMat);
      spike.position.set(Math.cos(ang) * radius * 0.65, 0.9, Math.sin(ang) * radius * 0.65);
      spike.rotation.set(Math.sin(ang) * 0.35, 0, -Math.cos(ang) * 0.35);
      spikes.push(spike);
      grp.add(spike);
    }

    const shockDom = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 1.02, 3.6, 22, 1, true), mistMat);
    shockDom.position.y = 1.8;

    grp.add(crater, outerRing, innerRing, shockDom);
    this.add(grp, 0.62, k => {
      const f = 1 - k;
      outerRing.scale.setScalar(0.75 + k * 0.65);
      innerRing.scale.setScalar(0.6 + k * 0.95);
      shockDom.scale.set(0.85 + k * 0.45, 1 + k * 0.4, 0.85 + k * 0.45);
      spikes.forEach(sp => {
        sp.scale.y = 1.25 - k * 0.75;
      });
      coreMat.opacity = f * 0.95;
      mistMat.opacity = f * 0.82;
      darkMat.opacity = f * 0.78;
    });
    this.sparks(pos, accent, 28, 0.48);
  }

  static blitzPowerFist(pos: THREE.Vector3, col = 0xfacc15, accent = 0x7dd3fc) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arcMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.35, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.88, 2.8, 16, 1, true), arcMat);
    pillar.position.y = 1.4;
    grp.add(ring, pillar);

    this.add(grp, 0.36, k => {
      const f = 1 - k;
      ring.scale.setScalar(0.75 + k * 1.45);
      pillar.scale.set(0.7 + k * 0.8, 0.85 + k * 0.7, 0.7 + k * 0.8);
      ringMat.opacity = f * 0.95;
      arcMat.opacity = f * 0.9;
    });
    this.sparks(pos, col, 18, 0.35);
    this.sparks(pos, accent, 12, 0.3);
  }

  static blitzOverdrive(pos: THREE.Vector3, col = 0x38bdf8, accent = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const steamMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.85, 26), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const wind = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.75, 2.1, 18, 1, true), steamMat);
    wind.position.y = 1.05;
    grp.add(ring, wind);

    this.add(grp, 0.42, k => {
      const f = 1 - k;
      ring.scale.setScalar(0.7 + k * 1.35);
      wind.rotation.y += 0.28;
      wind.scale.setScalar(0.85 + k * 0.75);
      ringMat.opacity = f * 0.92;
      steamMat.opacity = f * 0.82;
    });
    this.sparks(pos, col, 14, 0.32);
  }

  static blitzManaBarrier(pos: THREE.Vector3, col = 0x38bdf8, accent = 0xa78bfa) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.25, pos.z);

    const domeMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 1), domeMat);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.9, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.08;
    grp.add(dome, ring);

    this.add(grp, 0.52, k => {
      const f = 1 - k;
      dome.rotation.y = k * 3.8;
      dome.scale.setScalar(0.8 + k * 0.55);
      ring.scale.setScalar(0.75 + k * 0.85);
      domeMat.opacity = f * 0.58;
      ringMat.opacity = f * 0.9;
    });
    this.sparks(pos, col, 20, 0.38);
  }

  static blitzUltArc(pos: THREE.Vector3, col = 0x60a5fa, accent = 0xc4b5fd) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.14, pos.z);

    const boltMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.32, 6.5, 8), boltMat);
    bolt.position.y = 3.25;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.15, 22), ringMat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(bolt, ring);

    this.add(grp, 0.32, k => {
      const f = 1 - k;
      bolt.scale.set(1 - k * 0.65, 1, 1 - k * 0.65);
      ring.scale.setScalar(0.7 + k * 1.4);
      boltMat.opacity = f * 0.96;
      ringMat.opacity = f * 0.9;
    });
    this.sparks(pos, accent, 14, 0.28);
  }

  static blitzStaticField(pos: THREE.Vector3, radius = 6.0, col = 0x60a5fa, accent = 0xc4b5fd) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.16, pos.z);

    const domeMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.52,
      wireframe: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const floorMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius * 0.84, radius * 1.04, 40), outerMat);
    outerRing.rotation.x = -Math.PI / 2;
    const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.95, 36), floorMat);
    floorDisc.rotation.x = -Math.PI / 2;

    const arcs: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const arc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.4, 0.14), outerMat);
      arc.position.set(Math.cos(ang) * radius * 0.72, 1.15, Math.sin(ang) * radius * 0.72);
      arc.rotation.set(Math.sin(ang) * 0.35, ang, -Math.cos(ang) * 0.35);
      arcs.push(arc);
      grp.add(arc);
    }

    grp.add(sphere, outerRing, floorDisc);
    this.add(grp, 0.48, k => {
      const f = 1 - k;
      const sc = 0.25 + k * 0.82;
      sphere.scale.setScalar(sc);
      sphere.rotation.y = k * 3.2;
      outerRing.scale.setScalar(0.3 + k * 0.78);
      floorDisc.scale.setScalar(0.3 + k * 0.75);
      arcs.forEach((arc, idx) => {
        const ang = (idx / 8) * Math.PI * 2 + k * 1.2;
        arc.position.set(Math.cos(ang) * radius * sc * 0.82, 1.1 * (1 - k * 0.3), Math.sin(ang) * radius * sc * 0.82);
        arc.scale.y = 1.25 - k * 0.75;
      });
      domeMat.opacity = f * 0.55;
      outerMat.opacity = f * 0.94;
      floorMat.opacity = f * 0.35;
    });
    this.sparks(pos, accent, 32, 0.46);
    this.sparks(pos, col, 24, 0.4);
  }

  static xinSweep(pos: THREE.Vector3, yaw: number, wide = false, crit = false, col = 0x3b82f6, trim = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);
    grp.rotation.y = yaw;
    const rad = wide ? 4.8 : crit ? 3.2 : 2.75;
    const arcSpan = wide ? Math.PI * 1.15 : Math.PI * 0.72;
    const slashMat = new THREE.MeshBasicMaterial({
      color: crit || wide ? trim : col,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.42, rad, 26, 1, Math.PI * 0.5 - arcSpan * 0.5, arcSpan),
      slashMat,
    );
    arc.rotation.x = -Math.PI / 2;
    const edge = new THREE.Mesh(
      new THREE.RingGeometry(rad * 0.88, rad * 1.03, 26, 1, Math.PI * 0.5 - arcSpan * 0.5, arcSpan),
      edgeMat,
    );
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = 0.04;
    grp.add(arc, edge);
    this.add(grp, wide ? 0.28 : 0.22, k => {
      const f = 1 - k;
      grp.rotation.y = yaw + (k - 0.5) * (wide ? 1.1 : 0.7);
      grp.scale.setScalar(0.84 + k * 0.28);
      slashMat.opacity = f * 0.92;
      edgeMat.opacity = f * 0.96;
    });
  }

  static xinThrust(origin: THREE.Vector3, dir: THREE.Vector3, len = 11.5, col = 0x38bdf8, trim = 0xfacc15) {
    const grp = new THREE.Group();
    const yaw = Math.atan2(dir.x, dir.z);
    grp.position.set(origin.x, 1.18, origin.z);
    grp.rotation.y = yaw;

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, len, 10), coreMat);
    core.rotation.x = Math.PI / 2;
    core.position.z = len * 0.5;
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, len * 0.98, 12), auraMat);
    aura.rotation.x = Math.PI / 2;
    aura.position.z = len * 0.5;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 8), ringMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = len;
    grp.add(core, aura, tip);

    const collars: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.72, 18), ringMat);
      c.position.z = len * (0.28 + i * 0.28);
      collars.push(c);
      grp.add(c);
    }

    this.add(grp, 0.34, k => {
      const f = 1 - k;
      core.scale.set(1 - k * 0.72, 1, 1 - k * 0.72);
      aura.scale.set(0.8 + k * 0.55, 1, 0.8 + k * 0.55);
      collars.forEach((c, idx) => {
        c.scale.setScalar(0.85 + k * (1.2 + idx * 0.25));
      });
      coreMat.opacity = f * 0.98;
      auraMat.opacity = f * 0.72;
      ringMat.opacity = f * 0.9;
    });
    this.sparks(origin.clone().addScaledVector(dir, len * 0.75), trim, 18, 0.32);
  }

  static xinChargeImpact(from: THREE.Vector3, to: THREE.Vector3, col = 0x2563eb, trim = 0xfacc15) {
    const delta = to.clone().sub(from).setY(0);
    const len = delta.length();
    if (len > 0.25) {
      const mid = from.clone().add(to).multiplyScalar(0.5);
      const streakMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const streak = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, len, 10), streakMat);
      streak.position.set(mid.x, 1.05, mid.z);
      streak.rotation.x = Math.PI / 2;
      streak.rotation.z = -Math.atan2(delta.x, delta.z);
      this.add(streak, 0.26, k => {
        streak.scale.set(1 - k * 0.6, 1, 1 - k * 0.6);
        streakMat.opacity = (1 - k) * 0.78;
      });
    }
    const grp = new THREE.Group();
    grp.position.set(to.x, 0.16, to.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const discMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 3.4, 30), ringMat);
    ring.rotation.x = -Math.PI / 2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.3, 28), discMat);
    disc.rotation.x = -Math.PI / 2;
    grp.add(ring, disc);
    this.add(grp, 0.34, k => {
      const f = 1 - k;
      grp.scale.setScalar(0.38 + k * 0.72);
      ringMat.opacity = f * 0.95;
      discMat.opacity = f * 0.48;
    });
    this.sparks(to, trim, 18, 0.3);
  }

  static xinCrescentR(pos: THREE.Vector3, radius = 5.2, col = 0x3b82f6, trim = 0xfacc15) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.18, pos.z);
    const sweepMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wallMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sweep = new THREE.Mesh(new THREE.RingGeometry(radius * 0.62, radius * 1.06, 44), sweepMat);
    sweep.rotation.x = -Math.PI / 2;
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.98, 2.25, 36, 1, true), wallMat);
    wall.position.y = 1.1;
    grp.add(sweep, wall);
    this.add(grp, 0.44, k => {
      const f = 1 - k;
      sweep.scale.setScalar(0.32 + k * 0.78);
      wall.scale.set(0.42 + k * 0.6, 1 - k * 0.35, 0.42 + k * 0.6);
      wall.rotation.y = k * 3.8;
      sweepMat.opacity = f * 0.96;
      wallMat.opacity = f * 0.45;
    });
    this.sparks(pos, trim, 28, 0.42);
    this.sparks(pos, col, 20, 0.36);
  }

  static xinDeflectSpark(pos: THREE.Vector3, fromPos: THREE.Vector3, trim = 0xfacc15) {
    const dir = fromPos.clone().sub(pos).setY(0);
    if (dir.lengthSq() > 0.01) dir.normalize();
    else dir.set(0, 0, 1);
    const rimPos = pos.clone().addScaledVector(dir, 5.05);
    rimPos.y = 1.2;
    const mat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shieldFlash = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.35, 20), mat);
    shieldFlash.position.copy(rimPos);
    shieldFlash.lookAt(fromPos.x, 1.2, fromPos.z);
    this.add(shieldFlash, 0.24, k => {
      shieldFlash.scale.setScalar(0.75 + k * 0.75);
      mat.opacity = (1 - k) * 0.96;
    });
    this.sparks(rimPos, trim, 10, 0.24);
  }

  static xinHealBurst(pos: THREE.Vector3, col = 0x4ade80) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.2, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.35, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    grp.add(ring);
    this.add(grp, 0.32, k => {
      grp.position.y = 0.2 + k * 1.5;
      ring.scale.setScalar(0.8 + k * 0.65);
      mat.opacity = (1 - k) * 0.85;
    });
    this.sparks(pos, 0xfef08a, 10, 0.28);
  }

  static aatroxPassiveStrike(pos: THREE.Vector3, yaw: number, col = 0xef4444, trim = 0xf97316) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.15, pos.z);
    grp.rotation.y = yaw;
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const arc = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.55, 24, 1, -Math.PI * 0.58, Math.PI * 1.16), mat);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = -Math.PI / 2;
    const coreMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const siphon = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.45, 20), coreMat);
    siphon.rotation.x = -Math.PI / 2;
    siphon.position.y = -0.9;
    grp.add(arc, siphon);
    this.add(grp, 0.3, k => {
      arc.scale.setScalar(0.85 + k * 0.45);
      siphon.scale.setScalar(1.35 - k * 0.65);
      mat.opacity = (1 - k) * 0.96;
      coreMat.opacity = (1 - k) * 0.92;
    });
    this.sparks(pos, trim, 14, 0.3);
  }

  static aatroxQ1(origin: THREE.Vector3, dir: THREE.Vector3, col = 0xdc2626, trim = 0xf97316) {
    const yaw = Math.atan2(dir.x, dir.z);
    const grp = new THREE.Group();
    grp.position.set(origin.x, 0.08, origin.z);
    grp.rotation.y = yaw;

    const baseMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 8.5), baseMat);
    shaft.rotation.x = -Math.PI / 2;
    shaft.position.set(0, 0.02, 4.25);

    // Glowing sweetspot end zone (5.2u ~ 8.5u)
    const sweetMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sweetBox = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 3.3), sweetMat);
    sweetBox.rotation.x = -Math.PI / 2;
    sweetBox.position.set(0, 0.06, 6.85);

    const bladeGeo = new THREE.BoxGeometry(0.26, 1.35, 3.3);
    const bladeRim = new THREE.Mesh(bladeGeo, sweetMat);
    bladeRim.position.set(0, 0.55, 6.85);

    grp.add(shaft, sweetBox, bladeRim);
    this.add(grp, 0.36, k => {
      const f = 1 - k;
      baseMat.opacity = f * 0.68;
      sweetMat.opacity = f * 0.96;
      bladeRim.scale.y = Math.max(0.05, 1.25 - k * 0.9);
      bladeRim.position.y = 0.55 * bladeRim.scale.y;
    });
    const endPos = origin.clone().addScaledVector(dir, 6.9);
    this.sparks(endPos, trim, 18, 0.34);
  }

  static aatroxQ2(origin: THREE.Vector3, dir: THREE.Vector3, col = 0xdc2626, trim = 0xf97316) {
    const yaw = Math.atan2(dir.x, dir.z);
    const grp = new THREE.Group();
    grp.position.set(origin.x, 0.1, origin.z);
    grp.rotation.y = yaw;

    const innerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const innerArc = new THREE.Mesh(new THREE.RingGeometry(0.9, 4.2, 28, 1, -Math.PI * 0.42, Math.PI * 0.84), innerMat);
    innerArc.rotation.x = -Math.PI / 2;
    innerArc.rotation.z = -Math.PI / 2;

    const sweetArc = new THREE.Mesh(new THREE.RingGeometry(4.2, 7.0, 32, 1, -Math.PI * 0.42, Math.PI * 0.84), outerMat);
    sweetArc.rotation.x = -Math.PI / 2;
    sweetArc.rotation.z = -Math.PI / 2;
    sweetArc.position.y = 0.04;

    const slashWall = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 6.8, 0.72, 26, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      outerMat,
    );
    slashWall.position.y = 0.36;

    grp.add(innerArc, sweetArc, slashWall);
    this.add(grp, 0.38, k => {
      const f = 1 - k;
      innerMat.opacity = f * 0.55;
      outerMat.opacity = f * 0.96;
      sweetArc.scale.setScalar(0.92 + k * 0.14);
      slashWall.scale.y = Math.max(0.05, 1.15 - k * 0.95);
    });
    const arcCenter = origin.clone().addScaledVector(dir, 5.4);
    this.sparks(arcCenter, trim, 20, 0.36);
  }

  static aatroxQ3(pos: THREE.Vector3, col = 0xdc2626, trim = 0xf97316) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.08, pos.z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 4.8, 36), outerMat);
    outerRing.rotation.x = -Math.PI / 2;
    const innerCrater = new THREE.Mesh(new THREE.CircleGeometry(2.25, 32), coreMat);
    innerCrater.rotation.x = -Math.PI / 2;
    innerCrater.position.y = 0.04;

    const spikeMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spikes: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.8, 5), spikeMat);
      sp.position.set(Math.cos(a) * 1.45, 0.85, Math.sin(a) * 1.45);
      sp.rotation.z = -Math.cos(a) * 0.25;
      sp.rotation.x = Math.sin(a) * 0.25;
      spikes.push(sp);
      grp.add(sp);
    }

    grp.add(outerRing, innerCrater);
    this.add(grp, 0.44, k => {
      const f = 1 - k;
      outerMat.opacity = f * 0.62;
      coreMat.opacity = f * 0.98;
      spikeMat.opacity = f * 0.92;
      outerRing.scale.setScalar(0.82 + k * 0.34);
      innerCrater.scale.setScalar(0.65 + k * 0.45);
      for (const sp of spikes) {
        sp.scale.y = Math.max(0.05, 1.25 - k * 0.95);
        sp.position.y = 0.85 * sp.scale.y;
      }
    });
    this.sparks(pos, trim, 28, 0.42);
    this.sparks(pos, 0xfef08a, 14, 0.32);
  }

  static aatroxWYank(from: THREE.Vector3, to: THREE.Vector3, col = 0xef4444, trim = 0xf97316) {
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const len = Math.max(0.3, from.distanceTo(to));
    const yaw = Math.atan2(from.x - to.x, from.z - to.z);
    const mat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamGeo = new THREE.CylinderGeometry(0.14, 0.14, len, 6);
    beamGeo.rotateX(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, mat);
    beam.position.set(mid.x, 1.0, mid.z);
    beam.rotation.y = yaw;
    this.add(beam, 0.28, k => {
      mat.opacity = (1 - k) * 0.96;
      beam.scale.set(1 + k * 0.5, 1 + k * 0.5, 1);
    });
    this.ring(to, 2.2, col, 0.32);
    this.sparks(to, trim, 18, 0.32);
  }

  static aatroxRTransform(pos: THREE.Vector3, col = 0xef4444, trim = 0xf97316) {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.12, pos.z);
    const waveMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trimMat = new THREE.MeshBasicMaterial({
      color: trim,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.1, 36), waveMat);
    ring.rotation.x = -Math.PI / 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.2, 4.4, 24, 1, true), trimMat);
    pillar.position.y = 2.1;
    grp.add(ring, pillar);
    this.add(grp, 0.52, k => {
      const f = 1 - k;
      ring.scale.setScalar(0.8 + k * 2.85);
      pillar.scale.set(1 + k * 1.15, 1 + k * 0.3, 1 + k * 1.15);
      waveMat.opacity = f * 0.94;
      trimMat.opacity = f * 0.9;
    });
    this.sparks(pos, trim, 34, 0.48);
    this.sparks(pos, col, 22, 0.4);
  }

  static kaynQSlash(
    pos: THREE.Vector3,
    yaw: number,
    isSpin: boolean,
    form: 'base' | 'shadow' | 'rhaast',
    col = 0xef4444,
    trim = 0x38bdf8,
  ) {
    const mainHex = form === 'shadow' ? 0x38bdf8 : form === 'rhaast' ? 0xef4444 : col;
    const edgeHex = form === 'shadow' ? 0x7dd3fc : form === 'rhaast' ? 0xf97316 : trim;
    const grp = new THREE.Group();
    grp.position.set(pos.x, 1.05, pos.z);
    grp.rotation.y = yaw;
    const m1 = new THREE.MeshBasicMaterial({
      color: mainHex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m2 = new THREE.MeshBasicMaterial({
      color: edgeHex,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const thetaStart = isSpin ? 0 : -Math.PI * 0.55;
    const thetaLen = isSpin ? Math.PI * 2 : Math.PI * 1.1;
    const outerR = isSpin ? 3.8 : 2.65;
    const innerR = isSpin ? 2.15 : 1.1;
    const arc = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 32, 1, thetaStart, thetaLen), m1);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = -Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.RingGeometry(outerR - 0.3, outerR + 0.14, 32, 1, thetaStart, thetaLen), m2);
    rim.rotation.x = -Math.PI / 2;
    rim.rotation.z = -Math.PI / 2;
    rim.position.y = 0.04;
    grp.add(arc, rim);
    this.add(grp, isSpin ? 0.34 : 0.24, k => {
      const f = 1 - k;
      grp.rotation.y = yaw + (isSpin ? k * Math.PI * 1.6 : 0);
      grp.scale.setScalar(0.86 + k * 0.26);
      m1.opacity = f * 0.94;
      m2.opacity = f * 0.86;
    });
    this.sparks(pos, edgeHex, isSpin ? 18 : 10, 0.28);
  }

  static kaynWStrike(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    range: number,
    form: 'base' | 'shadow' | 'rhaast',
    col = 0xef4444,
    trim = 0x38bdf8,
  ) {
    const mainHex = form === 'shadow' ? 0x38bdf8 : form === 'rhaast' ? 0xef4444 : col;
    const edgeHex = form === 'shadow' ? 0xe0f2fe : form === 'rhaast' ? 0xf97316 : trim;
    const yaw = Math.atan2(dir.x, dir.z);
    const grp = new THREE.Group();
    grp.position.set(origin.x, 0.08, origin.z);
    grp.rotation.y = yaw;

    const baseMat = new THREE.MeshBasicMaterial({
      color: mainHex,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const edgeMat = new THREE.MeshBasicMaterial({
      color: edgeHex,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.15, range), baseMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.03, range * 0.5);

    const fissure = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.2, range), edgeMat);
    fissure.position.set(0, 0.45, range * 0.5);
    grp.add(beam, fissure);

    // Shadow Clone hologram if Shadow Assassin
    if (form === 'shadow') {
      const cloneMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cloneBody = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.0, 8), cloneMat);
      cloneBody.position.set(0, 1.0, 0.35);
      grp.add(cloneBody);
    }

    this.add(grp, 0.42, k => {
      const f = 1 - k;
      baseMat.opacity = f * 0.72;
      edgeMat.opacity = f * 0.96;
      fissure.scale.y = Math.max(0.05, 1.3 - k * 1.05);
      fissure.position.y = 0.45 * fissure.scale.y;
    });
    const mid = origin.clone().addScaledVector(dir, range * 0.55);
    this.sparks(mid, edgeHex, 20, 0.34);
  }

  static kaynEShadowAura(pos: THREE.Vector3, form: 'base' | 'shadow' | 'rhaast', col = 0x38bdf8) {
    const c = form === 'shadow' ? 0x38bdf8 : form === 'rhaast' ? 0xef4444 : col;
    this.ring(pos, 2.35, c, 0.36);
    this.sparks(pos, c, 14, 0.3);
  }

  static kaynRInfest(
    pos: THREE.Vector3,
    isExit: boolean,
    dir: THREE.Vector3,
    form: 'base' | 'shadow' | 'rhaast',
    col = 0xef4444,
    trim = 0x38bdf8,
  ) {
    const mainHex = form === 'shadow' ? 0x38bdf8 : form === 'rhaast' ? 0xef4444 : col;
    const edgeHex = form === 'shadow' ? 0xe0f2fe : form === 'rhaast' ? 0xf97316 : trim;
    if (!isExit) {
      const grp = new THREE.Group();
      grp.position.set(pos.x, 2.75, pos.z);
      const m = new THREE.MeshBasicMaterial({
        color: mainHex,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.72, 20), m);
      ring.rotation.x = -Math.PI / 2;
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({
        color: edgeHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      }));
      grp.add(ring, eye);
      this.add(grp, 0.32, k => {
        ring.rotation.z += 0.14;
        eye.rotation.y += 0.2;
        m.opacity = (1 - k) * 0.94;
      });
      return;
    }

    const yaw = Math.atan2(dir.x, dir.z);
    this.ring(pos, 3.8, mainHex, 0.45);
    this.kaynQSlash(pos, yaw, true, form, mainHex, edgeHex);
    this.sparks(pos, edgeHex, 28, 0.42);
  }

  static kaynTransformBurst(pos: THREE.Vector3, form: 'shadow' | 'rhaast') {
    const mainHex = form === 'shadow' ? 0x38bdf8 : 0xef4444;
    const edgeHex = form === 'shadow' ? 0xe0f2fe : 0xf97316;
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0.12, pos.z);
    const waveMat = new THREE.MeshBasicMaterial({
      color: mainHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillarMat = new THREE.MeshBasicMaterial({
      color: edgeHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.9, 36), waveMat);
    ring.rotation.x = -Math.PI / 2;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.9, 5.2, 24, 1, true), pillarMat);
    pillar.position.y = 2.5;
    grp.add(ring, pillar);
    this.add(grp, 0.65, k => {
      const f = 1 - k;
      ring.scale.setScalar(0.85 + k * 3.1);
      pillar.scale.set(1 + k * 0.95, 1 + k * 0.35, 1 + k * 0.95);
      waveMat.opacity = f * 0.95;
      pillarMat.opacity = f * 0.92;
    });
    this.sparks(pos, edgeHex, 36, 0.52);
    this.sparks(pos, mainHex, 24, 0.45);
  }
}

let cachedRecallDotTex: THREE.CanvasTexture | null = null;
function getRecallDotTexture(): THREE.CanvasTexture {
  if (cachedRecallDotTex) return cachedRecallDotTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, S, S);
  const cx = S / 2;
  const cy = S / 2;

  // Soft cyan base glow inside inner disc matching LoL Recall circle
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 98);
  g.addColorStop(0, 'rgba(56, 252, 232, 0.55)');
  g.addColorStop(0.7, 'rgba(20, 230, 210, 0.35)');
  g.addColorStop(1, 'rgba(20, 230, 210, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.fill();

  // Concentric glowing cyan polka-dot rings inside inner circle
  const rings = [14, 30, 48, 66, 84];
  rings.forEach((r, ri) => {
    const count = Math.max(6, Math.round((r / 14) * 6));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ri * 0.25;
      ctx.fillStyle = 'rgba(165, 255, 248, 0.92)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(200, 255, 252, 0.95)';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedRecallDotTex = tex;
  return tex;
}

export function buildRecallEffectMesh(): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  // 1. Inner Dotted Cyan Energy Disc (matches first attachment)
  const dotDiscMat = new THREE.MeshBasicMaterial({
    map: getRecallDotTexture(),
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dotDisc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 36), dotDiscMat);
  dotDisc.rotation.x = -Math.PI / 2;
  dotDisc.position.y = 0.07;
  group.add(dotDisc);

  // 2. Crisp Double Concentric Glowing Cyan Rings
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: 0x5eead4,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerRing = new THREE.Mesh(new THREE.RingGeometry(1.52, 1.72, 40), ringMat1);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.08;

  const ringMat2 = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.28, 44), ringMat2);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.075;

  const outerAura = new THREE.Mesh(
    new THREE.RingGeometry(1.75, 2.65, 44),
    new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  outerAura.rotation.x = -Math.PI / 2;
  outerAura.position.y = 0.065;
  group.add(innerRing, outerRing, outerAura);

  // 3. Iconic Tall Vertical Cyan Light Pillar Shooting Upward
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x99f6e4,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 18, 12, 1, true), beamMat);
  beam.position.y = 9.0;
  group.add(beam);

  const coreBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, 18, 8, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  coreBeam.position.y = 9.0;
  group.add(coreBeam);

  // 4. Rising Cyan Energy Motes
  const motes: { mesh: THREE.Mesh; speed: number; angle: number; rad: number }[] = [];
  const moteGeo = new THREE.SphereGeometry(0.06, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    const a = (i / 8) * Math.PI * 2;
    const rad = 1.2 + (i % 3) * 0.35;
    m.position.set(Math.cos(a) * rad, (i * 0.45) % 3.4, Math.sin(a) * rad);
    group.add(m);
    motes.push({ mesh: m, speed: 1.5 + (i % 3) * 0.45, angle: a, rad });
  }

  let acc = 0;
  return {
    group,
    update: (dt: number) => {
      acc += dt;
      dotDisc.rotation.z += dt * 0.65;
      innerRing.rotation.z -= dt * 1.1;
      outerRing.rotation.z += dt * 0.55;
      const pulse = 1 + Math.sin(acc * 4.5) * 0.05;
      outerAura.scale.setScalar(pulse);
      beam.rotation.y += dt * 1.8;
      for (const mo of motes) {
        mo.angle += dt * 1.2;
        mo.mesh.position.y = (mo.mesh.position.y + dt * mo.speed) % 3.5;
        mo.mesh.position.x = Math.cos(mo.angle) * mo.rad;
        mo.mesh.position.z = Math.sin(mo.angle) * mo.rad;
      }
    },
  };
}

export function buildDianaCrescentMesh(col = 0x818cf8, accent = 0xc4b5fd): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  const arcMat = new THREE.MeshBasicMaterial({
    color: lightenCol(accent, 0.75),
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const arc = new THREE.Mesh(slashGeo, arcMat);
  arc.position.y = 1.15;
  arc.rotation.y = -Math.PI * 0.5;
  arc.scale.setScalar(0.68);
  group.add(arc);

  const coreOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 10),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  coreOrb.position.y = 1.15;
  group.add(coreOrb);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.35, 24),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.25;
  group.add(ring);

  return {
    group,
    update: (dt: number) => {
      arc.rotation.z += dt * 4;
      ring.rotation.z -= dt * 10;
    },
  };
}

export function buildTornadoMesh(col = 0x38bdf8): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const hi = lightenCol(col, 0.75);

  const outerMat = new THREE.ShaderMaterial({
    vertexShader: SLASH_VERT,
    fragmentShader: TORNADO_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
      uColorMain: { value: new THREE.Color(col) },
      uColorHigh: { value: new THREE.Color(hi) },
    },
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const outerFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 0.55, 4.6, 24, 1, true),
    outerMat,
  );
  outerFunnel.position.y = 2.3;
  group.add(outerFunnel);

  const innerFunnel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.28, 4.2, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: hi,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  innerFunnel.position.y = 2.15;
  group.add(innerFunnel);

  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.65 + i * 0.38, 0.055, 6, 28, Math.PI * 1.45),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : col,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    r.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.16 : -0.16);
    r.position.y = 0.55 + i * 0.98;
    group.add(r);
    rings.push(r);
  }

  const baseDust = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 1.9, 24),
    new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.45),
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  baseDust.rotation.x = -Math.PI / 2;
  baseDust.position.y = 0.12;
  group.add(baseDust);

  return {
    group,
    update: (dt: number) => {
      outerMat.uniforms.uTime.value += dt;
      outerFunnel.rotation.y += dt * 12;
      innerFunnel.rotation.y -= dt * 15;
      baseDust.rotation.z += dt * 10;
      rings.forEach((r, idx) => {
        r.rotation.z += dt * (14 + idx * 3);
      });
    },
  };
}

export function buildWindWallMesh(width: number, height: number, col = 0x229ed1): {
  group: THREE.Group;
  update: (dt: number, lifeRatio: number) => void;
} {
  const group = new THREE.Group();
  const hi = lightenCol(col, 0.65);

  const wallMat = new THREE.ShaderMaterial({
    vertexShader: WINDWALL_VERT,
    fragmentShader: WINDWALL_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
      uColorMain: { value: new THREE.Color(col) },
      uColorHigh: { value: new THREE.Color(hi) },
    },
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 28, 6), wallMat);
  curtain.position.y = height * 0.5;
  group.add(curtain);

  // Glowing ground wind-line crest
  const baseLine = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.12, 0.22),
    new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.35),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  baseLine.position.y = 0.1;
  group.add(baseLine);

  // Side wind pillars
  for (const sx of [-width * 0.48, width * 0.48]) {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.24, height * 0.92, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: hi,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    p.position.set(sx, height * 0.46, 0);
    group.add(p);
  }

  return {
    group,
    update: (dt: number, lifeRatio: number) => {
      wallMat.uniforms.uTime.value += dt;
      const fade = lifeRatio < 0.15 ? lifeRatio / 0.15 : 1;
      wallMat.uniforms.uFade.value = fade;
      (baseLine.material as THREE.MeshBasicMaterial).opacity = 0.85 * fade;
    },
  };
}

export function buildYoneGaleMesh(col = 0xf43f5e, accent = 0x38bdf8): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  const waveMat = new THREE.MeshBasicMaterial({
    color: lightenCol(accent, 0.72),
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crescent = new THREE.Mesh(yoneCleaveGeo, waveMat);
  crescent.position.y = 1.25;
  crescent.rotation.y = -Math.PI * 0.5;
  crescent.scale.setScalar(0.75);
  group.add(crescent);

  const demonAura = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 3.6, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  demonAura.position.y = 1.3;
  demonAura.rotation.x = Math.PI / 2;
  group.add(demonAura);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.08, 6, 24),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.position.y = 1.25;
  group.add(ring);

  return {
    group,
    update: (dt: number) => {
      demonAura.rotation.z += dt * 16;
      ring.rotation.z -= dt * 14;
    },
  };
}

export function buildPykeHarpoonMesh(col = 0x2dd4bf): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  const spearMat = new THREE.MeshBasicMaterial({
    color: lightenCol(col, 0.55),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.5, 5), spearMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 1.22, 0.55);
  group.add(tip);

  const barb = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 4), spearMat);
  barb.position.set(0.14, 1.22, 0.15);
  barb.rotation.set(-Math.PI * 0.32, 0, -0.45);
  group.add(barb);

  const tether = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.08, 2.2, 6),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  tether.rotation.x = Math.PI / 2;
  tether.position.set(0, 1.22, -1.1);
  group.add(tether);

  const auraRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.045, 6, 18),
    new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  auraRing.position.set(0, 1.22, 0.25);
  group.add(auraRing);

  return {
    group,
    update: (dt: number) => {
      auraRing.rotation.z += dt * 14;
      tip.rotation.y += dt * 10;
    },
  };
}

export function buildAkaliShurikenMesh(col = 0x10b981): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const star = new THREE.Group();
  star.position.y = 1.25;

  const steelMat = new THREE.MeshBasicMaterial({
    color: lightenCol(col, 0.78),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const jadeMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.68, 4), steelMat);
    const a = (i * Math.PI) / 2;
    blade.position.set(Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32);
    blade.rotation.z = -Math.PI / 2;
    blade.rotation.y = -a;
    blade.scale.set(0.55, 1, 0.75);
    star.add(blade);
  }
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 6, 18), jadeMat);
  coreRing.rotation.x = Math.PI / 2;
  star.add(coreRing);

  const outerGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.74, 20),
    new THREE.MeshBasicMaterial({
      color: lightenCol(col, 0.3),
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  outerGlow.rotation.x = -Math.PI / 2;
  outerGlow.position.y = 1.24;

  group.add(star, outerGlow);
  return {
    group,
    update: (dt: number) => {
      star.rotation.y += dt * 22;
      outerGlow.rotation.z -= dt * 12;
    },
  };
}

export function buildAkaliShroudMesh(radius: number, col = 0x10b981): {
  group: THREE.Group;
  update: (dt: number, lifeRatio: number) => void;
} {
  const group = new THREE.Group();

  const smokeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(col).multiplyScalar(0.16).getHex(),
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
  });
  const jadeSmokeMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: lightenCol(col, 0.3),
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Outer perimeter ring
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(radius - 0.35, radius, 44), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.08;
  group.add(outerRing);

  // Swirling smoke puffs inside shroud donut/cloud
  const puffs: { mesh: THREE.Mesh; baseAng: number; dist: number; spd: number }[] = [];
  const puffGeo = new THREE.SphereGeometry(1.45, 10, 8);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const dist = i % 3 === 0 ? radius * 0.35 : radius * 0.68;
    const m = new THREE.Mesh(puffGeo, i % 2 === 0 ? smokeMat : jadeSmokeMat);
    m.scale.set(1.25, 0.58, 1.25);
    m.position.set(Math.cos(ang) * dist, 0.62 + (i % 3) * 0.24, Math.sin(ang) * dist);
    group.add(m);
    puffs.push({ mesh: m, baseAng: ang, dist, spd: (i % 2 === 0 ? 1 : -1) * 0.65 });
  }

  let acc = 0;
  return {
    group,
    update: (dt: number, lifeRatio: number) => {
      acc += dt;
      const fade = lifeRatio < 0.16 ? lifeRatio / 0.16 : 1;
      smokeMat.opacity = 0.74 * fade;
      jadeSmokeMat.opacity = 0.24 * fade;
      ringMat.opacity = 0.78 * fade;
      outerRing.rotation.z += dt * 0.8;
      for (const p of puffs) {
        const a = p.baseAng + acc * p.spd;
        p.mesh.position.x = Math.cos(a) * p.dist;
        p.mesh.position.z = Math.sin(a) * p.dist;
        p.mesh.position.y = 0.6 + Math.sin(acc * 2.2 + p.baseAng) * 0.18;
      }
    },
  };
}

export function buildMordeRealmArena(radius: number, col = 0x0d9488, accent = 0x5eead4): {
  group: THREE.Group;
  update: (dt: number, lifeRatio: number) => void;
} {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 4.4, 48, 1, true), wallMat);
  wall.position.y = 2.2;
  group.add(wall);

  const rimMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(radius - 0.35, radius + 0.15, 48), rimMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.12;
  group.add(baseRing);

  const topCrown = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.11, 6, 48), rimMat);
  topCrown.rotation.x = Math.PI / 2;
  topCrown.position.y = 4.35;
  group.add(topCrown);

  // 8 Spectral Iron Obelisk Pillars around the Death Realm border
  const pillarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(col).multiplyScalar(0.24).getHex(),
    emissive: col,
    emissiveIntensity: 0.55,
    roughness: 0.45,
    metalness: 0.75,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.45, 5.2, 4), pillarMat);
    obelisk.position.set(Math.cos(a) * radius, 2.6, Math.sin(a) * radius);
    group.add(obelisk);
  }

  return {
    group,
    update: (dt: number, lifeRatio: number) => {
      const fade = lifeRatio < 0.1 ? lifeRatio / 0.1 : 1;
      wallMat.opacity = 0.24 * fade;
      rimMat.opacity = 0.88 * fade;
      wall.rotation.y += dt * 0.28;
      baseRing.rotation.z -= dt * 0.35;
    },
  };
}

export function buildSylasChainMesh(col = 0xa855f7, accent = 0xfde047): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();

  const clawMat = new THREE.MeshBasicMaterial({
    color: lightenCol(col, 0.58),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), clawMat);
  head.position.set(0, 1.22, 0.35);
  group.add(head);

  const linkMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), linkMat);
    link.position.set(0, 1.22, -0.2 - i * 0.42);
    link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
    group.add(link);
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.05, 6, 18),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.position.set(0, 1.22, 0.25);
  group.add(ring);

  return {
    group,
    update: (dt: number) => {
      head.rotation.z += dt * 14;
      ring.rotation.z -= dt * 12;
    },
  };
}

export interface SkillIndicatorSpec {
  shape: 'circle' | 'line' | 'cone' | 'aoe' | 'attack';
  range: number;
  width?: number;
  radius?: number;
  angle?: number;
  color: number;
}

const _ovDir = new THREE.Vector3();

export class SkillRangeOverlay {
  group: THREE.Group;
  private circleRing: THREE.Mesh;
  private circleInnerRing: THREE.Mesh;
  private circleFill: THREE.Mesh;
  private lineGroup: THREE.Group;
  private lineBody: THREE.Mesh;
  private lineArrow: THREE.Mesh;
  private coneMesh: THREE.Mesh;
  private aoeGroup: THREE.Group;
  private aoeOuter: THREE.Mesh;
  private aoeFill: THREE.Mesh;
  private lastSpecKey = '';

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);

    const makeRing = (col: number, op: number) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.955, 1.0, 48),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: op,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.14;
      return m;
    };

    const makeFill = (col: number, op: number) => {
      const m = new THREE.Mesh(
        new THREE.CircleGeometry(1.0, 48),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: op,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.12;
      return m;
    };

    this.circleRing = makeRing(0x38bdf8, 0.85);
    this.circleInnerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.935, 48),
      new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.circleInnerRing.rotation.x = -Math.PI / 2;
    this.circleInnerRing.position.y = 0.135;
    this.circleFill = makeFill(0x38bdf8, 0.14);
    this.group.add(this.circleRing, this.circleInnerRing, this.circleFill);

    this.lineGroup = new THREE.Group();
    this.lineBody = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.lineBody.rotation.x = -Math.PI / 2;
    this.lineBody.position.y = 0.14;
    this.lineArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.0, 3),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.lineArrow.rotation.x = Math.PI / 2;
    this.lineArrow.position.y = 0.16;
    this.lineGroup.add(this.lineBody, this.lineArrow);
    this.group.add(this.lineGroup);

    this.coneMesh = new THREE.Mesh(
      new THREE.CircleGeometry(1, 32, -Math.PI * 0.25, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.coneMesh.rotation.x = -Math.PI / 2;
    this.coneMesh.position.y = 0.14;
    this.group.add(this.coneMesh);

    this.aoeGroup = new THREE.Group();
    this.aoeOuter = makeRing(0x7dd3fc, 0.9);
    this.aoeFill = makeFill(0x38bdf8, 0.22);
    this.aoeGroup.add(this.aoeOuter, this.aoeFill);
    this.group.add(this.aoeGroup);
  }

  hide() {
    this.group.visible = false;
  }

  show(casterPos: THREE.Vector3, aimPos: THREE.Vector3, spec: SkillIndicatorSpec) {
    this.group.visible = true;
    const key = `${spec.shape}:${spec.range}:${spec.width ?? 0}:${spec.radius ?? 0}:${spec.angle ?? 0}:${spec.color}`;

    (this.circleRing.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.circleInnerRing.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.circleFill.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.circleFill.material as THREE.MeshBasicMaterial).opacity = spec.shape === 'attack' ? 0.065 : 0.14;
    (this.lineBody.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.lineArrow.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.coneMesh.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.aoeOuter.material as THREE.MeshBasicMaterial).color.setHex(spec.color);
    (this.aoeFill.material as THREE.MeshBasicMaterial).color.setHex(spec.color);

    this.circleRing.position.set(casterPos.x, 0.14, casterPos.z);
    this.circleInnerRing.position.set(casterPos.x, 0.135, casterPos.z);
    this.circleFill.position.set(casterPos.x, 0.12, casterPos.z);
    this.circleRing.scale.setScalar(spec.range);
    this.circleInnerRing.scale.setScalar(spec.range);
    this.circleFill.scale.setScalar(spec.range);

    this.circleRing.visible = true;
    this.circleInnerRing.visible = spec.shape === 'attack';
    this.circleFill.visible = spec.shape === 'circle' || spec.shape === 'attack';
    this.lineGroup.visible = spec.shape === 'line';
    this.coneMesh.visible = spec.shape === 'cone';
    this.aoeGroup.visible = spec.shape === 'aoe';

    _ovDir.copy(aimPos).sub(casterPos).setY(0);
    const dist = _ovDir.length();
    if (dist > 0.001) _ovDir.divideScalar(dist);
    else _ovDir.set(0, 0, 1);
    const yaw = Math.atan2(_ovDir.x, _ovDir.z);

    if (spec.shape === 'line') {
      const w = spec.width ?? 1.5;
      const len = Math.max(1.2, spec.range);
      this.lineGroup.position.set(casterPos.x, 0, casterPos.z);
      this.lineGroup.rotation.y = yaw;
      this.lineBody.scale.set(w, len, 1);
      this.lineBody.position.z = len * 0.5;
      this.lineArrow.scale.set(w * 0.9, 1.0, 1);
      this.lineArrow.position.z = len;
    } else if (spec.shape === 'cone') {
      if (this.lastSpecKey !== key) {
        const ang = spec.angle ?? Math.PI * 0.45;
        this.coneMesh.geometry.dispose();
        this.coneMesh.geometry = new THREE.CircleGeometry(1, 32, Math.PI * 0.5 - ang * 0.5, ang);
      }
      this.coneMesh.position.set(casterPos.x, 0.14, casterPos.z);
      this.coneMesh.rotation.y = yaw;
      this.coneMesh.scale.setScalar(spec.range);
    } else if (spec.shape === 'aoe') {
      const clamped = Math.min(dist, spec.range);
      const tx = casterPos.x + _ovDir.x * clamped;
      const tz = casterPos.z + _ovDir.z * clamped;
      const rad = spec.radius ?? 2.2;
      this.aoeGroup.position.set(tx, 0, tz);
      this.aoeOuter.scale.setScalar(rad);
      this.aoeFill.scale.setScalar(rad);
    }

    this.lastSpecKey = key;
  }

  dispose() {
    this.group.parent?.remove(this.group);
  }
}

export function buildPantheonSpearMesh(col = 0xf59e0b, accent = 0xfef08a, empowered = false): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: col,
    emissiveIntensity: empowered ? 0.85 : 0.45,
    metalness: 0.85,
    roughness: 0.22,
  });
  const tipMat = new THREE.MeshBasicMaterial({
    color: empowered ? 0xffffff : accent,
    transparent: true,
    opacity: 0.98,
  });
  const wingMat = new THREE.MeshBasicMaterial({
    color: empowered ? accent : 0x38bdf8,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trailMat = new THREE.MeshBasicMaterial({
    color: empowered ? accent : col,
    transparent: true,
    opacity: empowered ? 0.78 : 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.95, 8), shaftMat);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.y = 1.2;

  const head = new THREE.Mesh(new THREE.ConeGeometry(empowered ? 0.3 : 0.24, 1.05, 4), tipMat);
  head.rotation.x = Math.PI / 2;
  head.position.set(0, 1.2, 1.82);

  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.44), shaftMat);
  wingL.position.set(-0.26, 1.2, 1.18);
  wingL.rotation.y = 0.48;
  const wingR = wingL.clone();
  wingR.position.x = 0.26;
  wingR.rotation.y = -0.48;

  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), wingMat);
  starCore.position.set(0, 1.2, 1.28);

  const trail = new THREE.Mesh(new THREE.ConeGeometry(empowered ? 0.46 : 0.34, empowered ? 3.1 : 2.4, 8), trailMat);
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, 1.2, -0.75);

  const wakeRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.58, 16), wingMat);
  wakeRing.position.set(0, 1.2, 0.7);

  group.add(shaft, head, wingL, wingR, starCore, trail, wakeRing);
  return {
    group,
    update: (dt: number) => {
      starCore.rotation.z += dt * 12;
      wakeRing.rotation.z -= dt * 8;
    },
  };
}

export function buildLeblancOrbMesh(col = 0xe879f9, accent = 0xf59e0b, mimic = false): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const mainCol = mimic ? 0xfbbf24 : col;
  const trimCol = mimic ? 0xf43f5e : accent;

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(mimic ? 0.34 : 0.26, 1),
    new THREE.MeshBasicMaterial({
      color: lightenCol(mainCol, 0.55),
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  core.position.y = 1.2;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(mimic ? 0.48 : 0.38, 0.045, 6, 18),
    new THREE.MeshBasicMaterial({
      color: trimCol,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  ring.position.y = 1.2;

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(mimic ? 0.24 : 0.18, 1.15, 8),
    new THREE.MeshBasicMaterial({
      color: mainCol,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 1.2, -0.55);

  group.add(core, ring, tail);
  return {
    group,
    update: (dt: number) => {
      core.rotation.y += dt * 10;
      ring.rotation.z += dt * 12;
      ring.rotation.x += dt * 6;
    },
  };
}

export function buildLeblancPadMesh(col = 0xe879f9, accent = 0xf59e0b, mimic = false): {
  group: THREE.Group;
  update: (dt: number, lifeRatio: number) => void;
} {
  const group = new THREE.Group();
  const c1 = mimic ? 0xfbbf24 : col;
  const c2 = mimic ? 0xf43f5e : accent;

  const baseRingMat = new THREE.MeshBasicMaterial({
    color: lightenCol(c1, 0.4),
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const baseDiscMat = new THREE.MeshBasicMaterial({
    color: c1,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.28, 28), baseRingMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.1;

  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.06, 28), baseDiscMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.08;

  const silhouette = new THREE.Mesh(
    new THREE.ConeGeometry(0.42, 1.55, 6),
    new THREE.MeshBasicMaterial({
      color: c2,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  silhouette.position.y = 0.92;

  const sigil = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    new THREE.MeshBasicMaterial({
      color: lightenCol(c2, 0.55),
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sigil.position.y = 2.05;

  group.add(ring, disc, silhouette, sigil);
  return {
    group,
    update: (dt: number, lifeRatio: number) => {
      ring.rotation.z += dt * 2.8;
      sigil.rotation.y += dt * 4.2;
      sigil.position.y = 1.98 + Math.sin(lifeRatio * Math.PI * 8) * 0.12;
      const fade = lifeRatio < 0.15 ? lifeRatio / 0.15 : 1;
      baseRingMat.opacity = 0.92 * fade;
      baseDiscMat.opacity = 0.28 * fade;
      (silhouette.material as THREE.MeshBasicMaterial).opacity = 0.45 * fade;
      (sigil.material as THREE.MeshBasicMaterial).opacity = 0.92 * fade;
    },
  };
}

export function buildLeblancTetherMesh(col = 0xe879f9, accent = 0xf59e0b, mimic = false): {
  group: THREE.Group;
  updatePos: (from: THREE.Vector3, to: THREE.Vector3, ratio: number) => void;
} {
  const group = new THREE.Group();
  const c1 = mimic ? 0xfbbf24 : col;
  const c2 = mimic ? 0xf43f5e : accent;

  const coreMat = new THREE.MeshBasicMaterial({
    color: lightenCol(c1, 0.55),
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const strandMat = new THREE.MeshBasicMaterial({
    color: c2,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), coreMat);
  beam.rotation.x = Math.PI / 2;
  const auraBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1, 8, 1, true), strandMat);
  auraBeam.rotation.x = Math.PI / 2;

  const links: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const lk = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 6, 12), i % 2 ? strandMat : coreMat);
    links.push(lk);
    group.add(lk);
  }
  group.add(beam, auraBeam);

  return {
    group,
    updatePos: (from: THREE.Vector3, to: THREE.Vector3, ratio: number) => {
      const midX = (from.x + to.x) * 0.5;
      const midZ = (from.z + to.z) * 0.5;
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const dist = Math.max(0.2, Math.hypot(dx, dz));
      group.position.set(midX, 1.18, midZ);
      group.rotation.y = Math.atan2(dx, dz);
      beam.scale.set(1, dist, 1);
      auraBeam.scale.set(1 + (1 - ratio) * 0.7, dist, 1 + (1 - ratio) * 0.7);
      links.forEach((lk, idx) => {
        const f = ((idx + 0.5) / links.length) - 0.5;
        lk.position.z = f * dist;
        lk.rotation.z = ratio * 14 + idx * 0.8;
      });
    },
  };
}

export function buildLucianWStarMesh(col = 0x38bdf8, accent = 0xfde047): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const starMat = new THREE.MeshBasicMaterial({
    color: lightenCol(col, 0.65),
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rimMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
  core.position.y = 1.22;
  const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), starMat);
  cross1.position.y = 1.22;
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.95), rimMat);
  cross2.position.y = 1.22;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 16), rimMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 1.22;

  group.add(core, cross1, cross2, halo);
  return {
    group,
    update: (dt: number) => {
      core.rotation.y += dt * 12;
      cross1.rotation.y += dt * 14;
      cross2.rotation.y += dt * 14;
      halo.rotation.z -= dt * 10;
    },
  };
}

export function buildLucianCullingBoltMesh(col = 0x38bdf8, accent = 0xe0f2fe): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const boltMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.65, 6), boltMat);
  tip.rotation.x = Math.PI / 2;
  tip.position.set(0, 1.18, 0.3);
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.2, 6), glowMat);
  trail.rotation.x = Math.PI / 2;
  trail.position.set(0, 1.18, -0.4);
  group.add(tip, trail);
  return {
    group,
    update: (dt: number) => {
      tip.rotation.y += dt * 16;
    },
  };
}

export function buildLeeSonicWaveMesh(col = 0xf59e0b, accent = 0xfef08a): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const waveMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), coreMat);
  orb.position.y = 1.25;
  const crescent = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.82, 22, 1, -Math.PI * 0.55, Math.PI * 1.1),
    waveMat,
  );
  crescent.rotation.x = -Math.PI / 2;
  crescent.rotation.z = Math.PI * 0.5;
  crescent.position.set(0, 1.25, 0.15);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 6, 18), waveMat);
  halo.position.y = 1.25;
  group.add(orb, crescent, halo);
  return {
    group,
    update: (dt: number) => {
      orb.rotation.y += dt * 10;
      halo.rotation.z += dt * 14;
      halo.rotation.x += dt * 7;
    },
  };
}

export function buildViegoWProjectileMesh(col = 0x2dd4bf, accent = 0x99f6e4): {
  group: THREE.Group;
  update: (dt: number) => void;
} {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mistMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const darkMat = new THREE.MeshBasicMaterial({
    color: 0x042f2e,
    transparent: true,
    opacity: 0.85,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), coreMat);
  core.position.y = 1.18;
  const darkShell = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), darkMat);
  darkShell.position.y = 1.18;
  darkShell.scale.set(0.9, 0.9, 1.35);

  const jawL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), mistMat);
  jawL.position.set(-0.26, 1.18, 0.28);
  jawL.rotation.set(Math.PI / 2, 0, -0.28);
  const jawR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), mistMat);
  jawR.position.set(0.26, 1.18, 0.28);
  jawR.rotation.set(Math.PI / 2, 0, 0.28);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 6, 18), mistMat);
  halo.position.y = 1.18;

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 8), mistMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 1.18, -0.58);

  group.add(darkShell, core, jawL, jawR, halo, tail);
  return {
    group,
    update: (dt: number) => {
      core.rotation.y += dt * 11;
      halo.rotation.z += dt * 13;
      halo.rotation.x += dt * 6;
    },
  };
}

export function buildViegoMistZoneMesh(radius = 5.4, col = 0x2dd4bf, accent = 0x134e4a): {
  group: THREE.Group;
  update: (dt: number, ratio: number) => void;
} {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshBasicMaterial({
    color: 0x041d1c,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mistMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rimMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), baseMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.04;

  const haze = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.88, 32), mistMat);
  haze.rotation.x = -Math.PI / 2;
  haze.position.y = 0.07;

  const rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.24, radius, 40), rimMat);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.09;

  const swirl = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.42, radius * 0.64, 28, 1, 0, Math.PI * 1.45),
    rimMat,
  );
  swirl.rotation.x = -Math.PI / 2;
  swirl.position.y = 0.11;

  const wisps: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), mistMat);
    wisp.scale.set(1.5, 0.55, 1.5);
    wisp.position.set(Math.cos(a) * radius * 0.62, 0.35 + (i % 2) * 0.28, Math.sin(a) * radius * 0.62);
    wisps.push(wisp);
    group.add(wisp);
  }

  group.add(floor, haze, rim, swirl);
  return {
    group,
    update: (dt: number, ratio: number) => {
      swirl.rotation.z += dt * 1.6;
      const fade = Math.min(1, ratio * 4);
      baseMat.opacity = 0.42 * fade;
      mistMat.opacity = (0.28 + Math.sin(ratio * 18) * 0.05) * fade;
      rimMat.opacity = (0.68 + Math.sin(ratio * 14) * 0.12) * fade;
      wisps.forEach((w, idx) => {
        const ang = ratio * 10 + idx * 1.047;
        w.position.y = 0.28 + Math.sin(ang * 1.8) * 0.18;
      });
    },
  };
}

export function buildViegoSoulMesh(col = 0x2dd4bf, accent = 0x99f6e4): {
  group: THREE.Group;
  update: (dt: number, t: number) => void;
} {
  const group = new THREE.Group();
  const soulMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crownMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Ghostly Wraith Husk
  const wispCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), crownMat);
  wispCore.position.y = 1.25;
  const wispVeil = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.55, 10, 1, true), soulMat);
  wispVeil.position.y = 0.85;

  // Floating 3-Pronged Ruined King Crown Above Soul
  const crownGrp = new THREE.Group();
  crownGrp.position.y = 2.08;
  for (let k = 0; k < 3; k++) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.085, k === 1 ? 0.56 : 0.38, 4), crownMat);
    spire.position.set((k - 1) * 0.25, k === 1 ? 0.2 : 0.1, 0);
    spire.rotation.z = (k - 1) * -0.22;
    crownGrp.add(spire);
  }
  const crownArc = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 6, 16, Math.PI * 1.2), crownMat);
  crownArc.rotation.x = Math.PI / 2;
  crownArc.rotation.z = -Math.PI * 0.1;
  crownGrp.add(crownArc);

  const groundRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.15, 24), ringMat);
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.06;

  group.add(wispVeil, wispCore, crownGrp, groundRing);
  return {
    group,
    update: (dt: number, t: number) => {
      wispCore.rotation.y += dt * 3.2;
      crownGrp.rotation.y -= dt * 2.4;
      crownGrp.position.y = 2.08 + Math.sin(t * 4.5) * 0.1;
      const p = 1 + Math.sin(t * 6) * 0.1;
      groundRing.scale.setScalar(p);
    },
  };
}

export function buildBlitzRocketFistMesh(primary = 0xd99b26, col = 0x60a5fa, trim = 0xc4b5fd): {
  group: THREE.Group;
  tetherLine: THREE.Mesh;
  arcLine: THREE.Mesh;
  update: (fromPos: THREE.Vector3, fistPos: THREE.Vector3, dt: number) => void;
} {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: primary, roughness: 0.28, metalness: 0.85 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.78 });
  const coilMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const arcMat = new THREE.MeshBasicMaterial({
    color: trim,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const fistGrp = new THREE.Group();
  fistGrp.position.y = 1.15;

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.46, 0.6), ironMat);
  fistGrp.add(core);
  for (let k = 0; k < 4; k++) {
    const ox = -0.18 + k * 0.12;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.36, 0.24), brassMat);
    plate.position.set(ox, 0, 0.28);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.16, 6), coilMat);
    bolt.position.set(ox, 0.26, 0.08);
    fistGrp.add(plate, bolt);
  }
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.3), brassMat);
  thumb.position.set(0.32, -0.06, 0.14);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 6, 18), arcMat);
  halo.rotation.y = Math.PI / 2;
  fistGrp.add(thumb, halo);
  group.add(fistGrp);

  // Tether + Crackling Electric Arc connecting caster to Rocket Fist!
  const tetherMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.45 });
  const tetherGeo = new THREE.CylinderGeometry(0.07, 0.07, 1, 6);
  tetherGeo.rotateX(Math.PI / 2);
  const tetherLine = new THREE.Mesh(tetherGeo, tetherMat);
  const arcGeo = new THREE.CylinderGeometry(0.11, 0.11, 1, 6);
  arcGeo.rotateX(Math.PI / 2);
  const arcLine = new THREE.Mesh(arcGeo, coilMat);

  return {
    group,
    tetherLine,
    arcLine,
    update: (fromPos: THREE.Vector3, fistPos: THREE.Vector3, dt: number) => {
      group.position.copy(fistPos);
      const dx = fistPos.x - fromPos.x;
      const dz = fistPos.z - fromPos.z;
      const len = Math.max(0.2, Math.hypot(dx, dz));
      const yaw = Math.atan2(dx, dz);
      group.rotation.y = yaw;
      halo.rotation.x += dt * 14;

      const mx = (fromPos.x + fistPos.x) * 0.5;
      const mz = (fromPos.z + fistPos.z) * 0.5;
      tetherLine.position.set(mx, 1.15, mz);
      tetherLine.rotation.set(0, yaw, 0);
      tetherLine.scale.set(1, 1, len);

      arcLine.position.set(mx, 1.18, mz);
      arcLine.rotation.set(0, yaw, 0);
      const pulse = 1 + Math.sin(performance.now() * 0.04) * 0.35;
      arcLine.scale.set(pulse, pulse, len);
    },
  };
}

export function buildAatroxWMesh(col = 0xef4444, trim = 0xf97316): THREE.Group {
  const grp = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({
    color: trim,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.82 });
  const spear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 6), coreMat);
  spear.rotation.x = Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 12), ironMat);
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.15, 6), new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  trail.rotation.x = Math.PI / 2;
  trail.position.z = -0.65;
  grp.add(spear, collar, trail);
  grp.position.y = 1.05;
  return grp;
}

export function buildAatroxChainZoneMesh(radius = 3.8, col = 0xdc2626, trim = 0xf97316): {
  group: THREE.Group;
  tether: THREE.Mesh;
  update: (anchor: THREE.Vector3, targetPos: THREE.Vector3, progress: number) => void;
} {
  const group = new THREE.Group();
  const boxMat = new THREE.MeshBasicMaterial({
    color: col,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rimMat = new THREE.MeshBasicMaterial({
    color: trim,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 4), boxMat);
  fill.rotation.x = -Math.PI / 2;
  fill.rotation.z = Math.PI / 4;
  fill.position.y = 0.05;

  const border = new THREE.Mesh(new THREE.RingGeometry(radius - 0.18, radius + 0.08, 4), rimMat);
  border.rotation.x = -Math.PI / 2;
  border.rotation.z = Math.PI / 4;
  border.position.y = 0.08;

  const progressRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 24), rimMat);
  progressRing.rotation.x = -Math.PI / 2;
  progressRing.position.y = 0.1;

  const tetherGeo = new THREE.CylinderGeometry(0.08, 0.08, 1, 6);
  tetherGeo.rotateX(Math.PI / 2);
  const tether = new THREE.Mesh(tetherGeo, rimMat);

  group.add(fill, border, progressRing);
  return {
    group,
    tether,
    update: (anchor: THREE.Vector3, targetPos: THREE.Vector3, progress: number) => {
      group.position.set(anchor.x, 0.04, anchor.z);
      progressRing.scale.setScalar(0.6 + progress * (radius / 0.85));
      const dx = targetPos.x - anchor.x;
      const dz = targetPos.z - anchor.z;
      const len = Math.max(0.15, Math.hypot(dx, dz));
      const yaw = Math.atan2(dx, dz);
      tether.position.set((anchor.x + targetPos.x) * 0.5, 0.85, (anchor.z + targetPos.z) * 0.5);
      tether.rotation.set(0, yaw, 0);
      tether.scale.set(1, 1, len);
    },
  };
}






