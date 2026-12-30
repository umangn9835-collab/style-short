// Minimalist "Sketched Fate" 2D cartoon rig inside 3D three.js sets.
// STRICT VISUAL LOCK:
// - Big smooth white/light circle head, thick dark ink outline, subtle flat cel crescent shade
// - NO realistic nose, NO ears, NO comic cross-hatching, NO noisy cloth weave
// - Simple expressive oval eyes + thick eyebrows + clean line/shape mouth
// - Protagonist ("YOU"): bright amber-yellow hoodie (#ffb81c) with drawstrings + kangaroo pocket
// - Frozen crowds: muted slate-blue/grey coats so the amber hoodie pops against every frame
// - Dark Silhouette: solid void-black hooded figure with cool rim edge, thin eerie eyes, glowing red wrist timer
import * as THREE from 'three';
import { clamp01 } from '../../engine/util';

export type MinFace = 'neutral' | 'shock' | 'smirk' | 'worried' | 'determined' | 'happy' | 'smug' | 'frozen' | 'silhouette';
export type MinArms = 'down' | 'wrist' | 'reach' | 'walk' | 'hips' | 'sit' | 'eat' | 'hold_paper' | 'up' | 'silhouette_step' | 'phone' | 'sip';

export interface MinSpec {
  hoodie: string; // main flat color of torso/hoodie
  hoodieShade?: string; // clean flat cel shade
  headColor?: string;
  outlineColor?: string;
  isSilhouette?: boolean;
  isHoodie?: boolean; // draw hood ring, strings, pocket
  isCoat?: boolean; // simpler muted coat/sweater for frozen crowds/teacher
  height?: number;
  seed?: number;
}

export interface MinPose {
  face: MinFace;
  arms?: MinArms;
  armsFrom?: MinArms;
  armsK?: number;
  turn?: number; // -1..1 shifts face left/right
  look?: number; // -1..1 pupil horizontal
  lookY?: number; // -1..1 pupil vertical
  bob?: number;
  lean?: number;
  tilt?: number;
  walk?: number;
  blink?: boolean;
  greyHair?: number; // 0..1 silver-grey hair streaks & tired eye lines (Day 40 mirror!)
  timerText?: string; // e.g. '59:59', '39:??', '00:42:10'
  timerGlitch?: number; // 0..1 chromatic jitter & flicker bars
  holdingPaper?: boolean;
  holdingFork?: boolean;
  emanata?: number; // 0..1 cartoon shock/alert lines
  frozenTint?: number; // 0..1 subtle cool frost halo for frozen crowd NPCs
  squash?: number;
}

const INK = '#121018';
const W = 560;
const H = 1040;
const RES = 2; // 1120x2080 canvas: crisp ink outlines even in close-ups
const FEET = 1005;
const HEAD_R = 148;
const HEAD_Y = 310;
const T_TOP = 448;
const T_BOT = 708;

const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export class MinimalActor {
  readonly mesh: THREE.Mesh;
  readonly blob: THREE.Mesh;
  readonly colorMat: THREE.ShaderMaterial;
  readonly normalMat: THREE.ShaderMaterial;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  readonly height: number;
  private last = '';

  constructor(readonly spec: MinSpec) {
    const cv = document.createElement('canvas');
    cv.width = W * RES;
    cv.height = H * RES;
    this.ctx = cv.getContext('2d')!;
    this.ctx.setTransform(RES, 0, 0, RES, 0, 0);
    this.tex = new THREE.CanvasTexture(cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;

    this.height = (spec.height ?? 1.62) * (H / (FEET - (HEAD_Y - HEAD_R)));
    const width = this.height * (W / H);
    const geo = new THREE.PlaneGeometry(width, this.height);
    geo.translate(0, this.height / 2 - this.height * ((H - FEET) / H), 0);

    this.colorMat = new THREE.ShaderMaterial({
      uniforms: {
        map: { value: this.tex },
        uTint: { value: new THREE.Color(1, 1, 1) },
        uRim: { value: new THREE.Color(0, 0, 0) },
        uGlowBoost: { value: 1.0 },
      },
      vertexShader: vert,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        uniform vec3 uTint;
        uniform vec3 uRim;
        uniform float uGlowBoost;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(map, vUv);
          if (c.a < 0.45) discard;
          // Preserve ONLY vivid neon-red timer pixels above tinting so they bloom cleanly!
          float isRedGlow = step(0.55, c.r) * (1.0 - smoothstep(0.18, 0.42, c.g)) * (1.0 - smoothstep(0.18, 0.42, c.b));
          vec3 base = c.rgb * uTint;
          // Slight rim lift for dark silhouette separation
          float edge = smoothstep(0.45, 0.9, abs(vUv.x - 0.5) * 2.0);
          base += uRim * edge * 0.28;
          vec3 outCol = mix(base, c.rgb * 1.65 * uGlowBoost, isRedGlow);
          gl_FragColor = vec4(outCol, 1.0);
        }`,
      side: THREE.DoubleSide,
    });

    this.normalMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: this.tex } },
      vertexShader: vert,
      fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv;
        void main() { if (texture2D(map, vUv).a < 0.45) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }`,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geo, this.colorMat);
    this.mesh.userData.normalMaterial = this.normalMat;
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.tex,
      alphaTest: 0.45,
    });

    // Ground contact shadow blob
    const bc = document.createElement('canvas');
    bc.width = bc.height = 128;
    const b = bc.getContext('2d')!;
    const gr = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(8,6,16,0.56)');
    gr.addColorStop(1, 'rgba(8,6,16,0)');
    b.fillStyle = gr;
    b.fillRect(0, 0, 128, 128);
    this.blob = new THREE.Mesh(
      new THREE.PlaneGeometry(width * 0.85, width * 0.36),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false })
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.layers.set(1);
  }

  place(x: number, y: number, z: number, camera: THREE.Camera, flip = false) {
    this.mesh.position.set(x, y, z);
    this.blob.position.set(x, y + 0.015, z + 0.02);
    const c = camera.position;
    this.mesh.rotation.set(0, Math.atan2(c.x - x, c.z - z), 0);
    this.mesh.scale.x = flip ? -1 : 1;
    this.mesh.visible = true;
    this.blob.visible = true;
  }

  hide() {
    this.mesh.visible = false;
    this.blob.visible = false;
    this.mesh.position.set(0, -500, 0);
  }

  draw(p: MinPose) {
    const key = JSON.stringify(p);
    if (key === this.last) return;
    this.last = key;

    const c = this.ctx;
    const s = this.spec;
    const outline = s.outlineColor ?? (s.isSilhouette ? '#2b3456' : INK);
    const headCol = s.headColor ?? (s.isSilhouette ? '#090910' : '#e6e4de');
    const isSil = !!s.isSilhouette;

    c.setTransform(RES, 0, 0, RES, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';

    const sq = p.squash ?? 1;
    c.translate(W / 2, p.bob ?? 0);
    c.translate(0, FEET);
    c.rotate(p.lean ?? 0);
    c.scale(1 / Math.sqrt(sq), sq);
    c.translate(0, -FEET);

    // --------------------------------------------------------- LEGS (clean stickman)
    const legX = 36;
    const wk = p.walk;
    const sitting = p.arms === 'sit';
    for (const side of [-1, 1]) {
      let hx = side * legX * 0.85;
      let hy = T_BOT - 12;
      let kx = side * (legX + 4);
      let ky = sitting ? T_BOT + 70 : (T_BOT + FEET) / 2;
      let fx = side * (legX + 12);
      let fy = sitting ? FEET - 105 : FEET - 16;
      if (wk !== undefined) {
        const a = Math.sin((wk + (side > 0 ? 0.5 : 0)) * Math.PI * 2);
        fx += a * 58;
        fy -= Math.max(0, -Math.cos((wk + (side > 0 ? 0.5 : 0)) * Math.PI * 2)) * 34;
        kx += a * 34 + 6;
      }
      c.strokeStyle = isSil ? '#0b0b14' : INK;
      c.lineWidth = isSil ? 22 : 18;
      c.beginPath();
      c.moveTo(hx, hy);
      c.quadraticCurveTo(kx, ky, fx, fy);
      c.stroke();
      if (isSil) {
        c.strokeStyle = outline;
        c.lineWidth = 4;
        c.stroke();
      }
      // simple sleek shoe
      c.fillStyle = isSil ? '#090910' : INK;
      c.beginPath();
      c.ellipse(fx + side * 14, fy + 4, 34, 15, side * 0.06, 0, Math.PI * 2);
      c.fill();
      if (!isSil && s.isHoodie) {
        // tiny amber-white sneaker sole stripe pops when walking
        c.fillStyle = '#f8f8f6';
        c.beginPath();
        c.roundRect(fx - 12 + side * 12, fy + 10, 50, 7, 3);
        c.fill();
      }
    }

    // --------------------------------------------------------- ARM POSES
    const arms = p.arms ?? 'down';
    const shY = T_TOP + 54;
    const armCol = isSil ? '#0b0b14' : s.isHoodie ? s.hoodie : INK;
    const armOf = (side: number, pose: MinArms): [number, number, number, number] => {
      switch (pose) {
        case 'wrist':
          // Raises left/right wrist cleanly in front to show glowing red timer!
          return side > 0 ? [126, T_TOP - 32, 168, T_TOP + 98] : [-124, T_BOT - 38, -138, T_TOP + 130];
        case 'reach':
          return side > 0 ? [216, T_TOP + 42, 152, T_TOP + 88] : [-120, T_BOT - 40, -130, T_TOP + 130];
        case 'hold_paper':
          return side > 0 ? [168, T_TOP + 34, 156, T_TOP + 124] : [-122, T_BOT - 38, -132, T_TOP + 130];
        case 'hips':
          return [side * 126, T_TOP + 162, side * 150, T_TOP + 96];
        case 'up':
          return [side * 176, HEAD_Y - 126, side * 184, T_TOP - 16];
        case 'eat':
          return side > 0 ? [108, HEAD_Y + 86, 156, T_TOP + 76] : [-112, T_TOP + 148, -142, T_TOP + 100];
        case 'sit':
          return side > 0 ? [136, T_TOP + 166, 148, T_TOP + 112] : [-136, T_TOP + 166, -148, T_TOP + 112];
        case 'phone':
          return side > 0 ? [92, T_TOP + 38, 136, T_TOP + 114] : [-118, T_BOT - 44, -128, T_TOP + 130];
        case 'sip':
          return side > 0 ? [84, HEAD_Y + 62, 142, T_TOP + 82] : [-118, T_BOT - 44, -128, T_TOP + 130];
        case 'silhouette_step':
          return side > 0 ? [152, T_TOP - 18, 178, T_TOP + 96] : [-128, T_BOT - 18, -140, T_TOP + 128];
        case 'walk': {
          const swing = Math.sin(((wk ?? 0) + (side > 0 ? 0 : 0.5)) * Math.PI * 2) * 44;
          return [side * 124 + swing * 0.4, T_BOT - 54 - Math.abs(swing) * 0.35, side * 134, T_TOP + 122];
        }
        default:
          return [side * 122, T_BOT - 40, side * 132, T_TOP + 126];
      }
    };

    const drawArm = (side: number) => {
      let [hx, hy, ex, ey] = armOf(side, arms);
      const k = p.armsFrom !== undefined ? clamp01(p.armsK ?? 1) : 1;
      if (k < 1 && p.armsFrom) {
        const [hx0, hy0, ex0, ey0] = armOf(side, p.armsFrom);
        const e = k * k * (3 - 2 * k);
        hx = hx0 + (hx - hx0) * e;
        hy = hy0 + (hy - hy0) * e;
        ex = ex0 + (ex - ex0) * e;
        ey = ey0 + (ey - ey0) * e;
      }
      const sx = side * 90;

      // Hoodie sleeves get thick inked amber tubes; regular NPCs get simple stick arms
      if (s.isHoodie || isSil) {
        c.strokeStyle = outline;
        c.lineWidth = 40;
        c.beginPath();
        c.moveTo(sx, shY);
        c.quadraticCurveTo(ex, ey, hx, hy);
        c.stroke();

        c.strokeStyle = armCol;
        c.lineWidth = 22;
        c.beginPath();
        c.moveTo(sx, shY);
        c.quadraticCurveTo(ex, ey, hx, hy);
        c.stroke();
      } else {
        c.strokeStyle = INK;
        c.lineWidth = 17;
        c.beginPath();
        c.moveTo(sx, shY);
        c.quadraticCurveTo(ex, ey, hx, hy);
        c.stroke();
      }

      // Simple round cartoon hand dot
      c.fillStyle = isSil ? '#0b0b14' : INK;
      c.beginPath();
      c.arc(hx, hy, 18, 0, Math.PI * 2);
      c.fill();

      // Optional props in right hand
      if (side > 0 && p.holdingPaper) {
        c.save();
        c.translate(hx + 22, hy - 18);
        c.rotate(0.22);
        c.fillStyle = '#fffdf5';
        c.strokeStyle = INK;
        c.lineWidth = 7;
        c.beginPath();
        c.roundRect(-36, -50, 72, 92, 5);
        c.fill();
        c.stroke();
        c.fillStyle = '#ff2a3a';
        c.font = '900 22px Inter';
        c.textAlign = 'center';
        c.fillText('A+', 0, -18);
        c.strokeStyle = '#333';
        c.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(-22, -2 + i * 11);
          c.lineTo(22, -2 + i * 11);
          c.stroke();
        }
        c.restore();
      }

      if (side > 0 && arms === 'phone') {
        c.save();
        c.translate(hx + 6, hy - 12);
        c.rotate(-0.2);
        c.fillStyle = '#181c28';
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.roundRect(-14, -26, 28, 52, 5);
        c.fill();
        c.stroke();
        c.fillStyle = '#6ec8ff';
        c.fillRect(-10, -20, 20, 36);
        c.restore();
      }

      if (side > 0 && p.holdingFork) {
        c.save();
        c.translate(hx + 6, hy - 6);
        c.rotate(-0.7);
        c.strokeStyle = '#d8e0ec';
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(0, 12);
        c.lineTo(0, -48);
        c.stroke();
        c.lineWidth = 4;
        for (const dx of [-8, 0, 8]) {
          c.beginPath();
          c.moveTo(dx, -48);
          c.lineTo(dx, -66);
          c.stroke();
        }
        c.restore();
      }

      // Draw glowing red digital wrist timer floating above right wrist!
      if (side > 0 && p.timerText) {
        this.drawWristTimer(hx, hy - 48, p.timerText, p.timerGlitch ?? 0);
      }
    };

    const drawFront = arms === 'wrist' || arms === 'eat' || arms === 'phone' || arms === 'sip' || arms === 'hold_paper' || arms === 'silhouette_step';
    if (!drawFront) {
      drawArm(-1);
      drawArm(1);
    }

    // --------------------------------------------------------- TORSO (flat cel-shaded hoodie / coat)
    const tw = isSil ? 114 : s.isHoodie ? 104 : 88;
    const bw = isSil ? 128 : s.isHoodie ? 108 : 94;
    const torsoPath = () => {
      c.beginPath();
      c.moveTo(-tw, T_TOP + 34);
      c.quadraticCurveTo(-tw, T_TOP, -tw + 38, T_TOP);
      c.lineTo(tw - 38, T_TOP);
      c.quadraticCurveTo(tw, T_TOP, tw, T_TOP + 34);
      c.lineTo(bw, T_BOT - 24);
      c.quadraticCurveTo(bw, T_BOT + 8, bw - 34, T_BOT + 8);
      c.lineTo(-bw + 34, T_BOT + 8);
      c.quadraticCurveTo(-bw, T_BOT + 8, -bw, T_BOT - 24);
      c.closePath();
    };
    torsoPath();
    c.fillStyle = s.hoodie;
    c.fill();

    // Clean flat cel shadow band on right edge (zero cross-hatching!)
    c.save();
    torsoPath();
    c.clip();
    c.fillStyle = s.hoodieShade ?? (isSil ? '#05050a' : '#d69000');
    c.beginPath();
    c.moveTo(tw * 0.35, T_TOP - 10);
    c.quadraticCurveTo(tw * 0.25, (T_TOP + T_BOT) / 2, bw * 0.15, T_BOT + 20);
    c.lineTo(bw + 40, T_BOT + 20);
    c.lineTo(tw + 40, T_TOP - 10);
    c.closePath();
    c.fill();

    if (s.isHoodie && !isSil) {
      // Soft top highlight on hoodie shoulder
      c.fillStyle = 'rgba(255,244,195,0.42)';
      c.beginPath();
      c.ellipse(-tw * 0.45, T_TOP + 32, 46, 22, -0.35, 0, Math.PI * 2);
      c.fill();
      // Kangaroo pocket
      c.strokeStyle = INK;
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(-66, T_BOT - 12);
      c.lineTo(-54, T_BOT - 82);
      c.lineTo(54, T_BOT - 82);
      c.lineTo(66, T_BOT - 12);
      c.stroke();
      // Bottom ribbed cuff band
      c.fillStyle = s.hoodieShade ?? '#d69000';
      c.fillRect(-bw - 10, T_BOT - 18, (bw + 10) * 2, 34);
      c.strokeStyle = INK;
      c.lineWidth = 8;
      c.beginPath();
      c.moveTo(-bw, T_BOT - 18);
      c.lineTo(bw, T_BOT - 18);
      c.stroke();
      // Clean white hoodie drawstrings
      c.strokeStyle = '#fff9ec';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(-24, T_TOP + 12);
      c.lineTo(-28, T_TOP + 98);
      c.moveTo(24, T_TOP + 12);
      c.lineTo(26, T_TOP + 86);
      c.stroke();
      c.strokeStyle = INK;
      c.lineWidth = 4;
      c.stroke();
    } else if (s.isCoat && !isSil) {
      // Simple vertical coat lapel seam
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, T_TOP);
      c.lineTo(0, T_BOT + 8);
      c.stroke();
    }
    c.restore();

    torsoPath();
    c.strokeStyle = outline;
    c.lineWidth = isSil ? 11 : 14;
    c.stroke();

    if (drawFront) {
      drawArm(-1);
      drawArm(1);
    }

    // --------------------------------------------------------- HEAD (big smooth circle, NO nose, NO ears!)
    c.save();
    c.translate(0, HEAD_Y);
    c.rotate(p.tilt ?? 0);

    // Optional hood silhouette collar behind head for amber protagonist or dark silhouette
    if (s.isHoodie && !isSil) {
      c.fillStyle = s.hoodie;
      c.strokeStyle = INK;
      c.lineWidth = 12;
      c.beginPath();
      c.ellipse(0, HEAD_R - 8, 92, 32, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    if (isSil) {
      // Menacing pointed outer hood framing the dark face
      c.fillStyle = '#090910';
      c.strokeStyle = outline;
      c.lineWidth = 10;
      c.beginPath();
      c.arc(0, 0, HEAD_R + 30, Math.PI * 0.72, Math.PI * 2.28);
      c.lineTo(HEAD_R + 18, HEAD_R + 18);
      c.lineTo(-HEAD_R - 18, HEAD_R + 18);
      c.closePath();
      c.fill();
      c.stroke();
    }

    const headPath = () => {
      c.beginPath();
      c.arc(0, 0, HEAD_R, 0, Math.PI * 2);
    };
    headPath();
    c.fillStyle = headCol;
    c.fill();

    // Subtle single clean cel-shade crescent on right side (NO hatching!)
    c.save();
    headPath();
    c.clip();
    if (!isSil) {
      const turn = p.turn ?? 0;
      c.fillStyle = (p.frozenTint ?? 0) > 0 ? 'rgba(130,165,215,0.22)' : 'rgba(198,204,224,0.34)';
      c.beginPath();
      c.arc(54 - turn * 20, -24, HEAD_R * 1.05, 0, Math.PI * 2);
      c.rect(HEAD_R * 2, -HEAD_R * 2, -HEAD_R * 4, HEAD_R * 4);
      c.fill('evenodd');

      // Day 40 grey hair streaks on temples/top!
      const gh = clamp01(p.greyHair ?? 0);
      if (gh > 0.01) {
        c.globalAlpha = gh;
        c.fillStyle = '#8b92a3';
        c.strokeStyle = '#333846';
        c.lineWidth = 9;
        c.beginPath();
        c.moveTo(-HEAD_R * 0.92, -HEAD_R * 0.42);
        c.quadraticCurveTo(-HEAD_R * 0.42, -HEAD_R * 1.12, HEAD_R * 0.35, -HEAD_R * 0.96);
        c.quadraticCurveTo(HEAD_R * 0.05, -HEAD_R * 0.56, -HEAD_R * 0.42, -HEAD_R * 0.44);
        c.quadraticCurveTo(-HEAD_R * 0.72, -HEAD_R * 0.32, -HEAD_R * 0.92, -HEAD_R * 0.42);
        c.closePath();
        c.fill();
        c.stroke();
        // Bold silver-white highlight streak
        c.fillStyle = '#d8dee8';
        c.beginPath();
        c.moveTo(-88, -90);
        c.quadraticCurveTo(-30, -138, 22, -118);
        c.quadraticCurveTo(-18, -90, -68, -78);
        c.closePath();
        c.fill();
        // Right temple grey streak
        c.fillStyle = '#8f96a8';
        c.strokeStyle = '#333846';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(HEAD_R * 0.42, -HEAD_R * 0.88);
        c.quadraticCurveTo(HEAD_R * 0.98, -HEAD_R * 0.50, HEAD_R * 0.88, -HEAD_R * 0.06);
        c.quadraticCurveTo(HEAD_R * 0.58, -HEAD_R * 0.40, HEAD_R * 0.42, -HEAD_R * 0.88);
        c.closePath();
        c.fill();
        c.stroke();
        c.globalAlpha = 1;
      }
    }
    c.restore();

    headPath();
    c.strokeStyle = outline;
    c.lineWidth = isSil ? 8 : 16;
    c.stroke();

    // --------------------------------------------------------- SIMPLE EXPRESSIVE FACE
    this.drawFace(p, isSil);
    c.restore();

    // Optional emanata shock rays above head
    if ((p.emanata ?? 0) > 0.01) {
      const k = clamp01(p.emanata ?? 0);
      c.strokeStyle = isSil ? '#ff2a3a' : INK;
      c.lineWidth = 10;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.92 + (i / 5) * Math.PI * 0.84;
        const r0 = HEAD_R + 28;
        const r1 = r0 + 48 * k;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, HEAD_Y + Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * r1, HEAD_Y + Math.sin(a) * r1);
        c.stroke();
      }
    }

    c.restore();
    this.tex.needsUpdate = true;
  }

  private drawFace(p: MinPose, isSil: boolean) {
    const c = this.ctx;
    const tx = (p.turn ?? 0) * 44;
    const lk = (p.look ?? 0) * 8;
    const ly = (p.lookY ?? 0) * 6;
    const ex = 44;
    const ey = 4;

    if (isSil || p.face === 'silhouette') {
      // Eerie thin glowing pale-red slit eyes in pure darkness
      for (const side of [-1, 1]) {
        c.save();
        c.shadowColor = '#ff2233';
        c.shadowBlur = 18;
        c.fillStyle = '#ffdde0';
        c.beginPath();
        c.ellipse(tx + side * 42 + lk, ey - 10 + ly, 20, 6.5, side * 0.14, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      return;
    }

    c.fillStyle = INK;
    c.strokeStyle = INK;

    const ovalEyes = (rx = 12, ry = 18, lid = 0) => {
      for (const side of [-1, 1]) {
        const x = tx + side * ex + lk;
        const y = ey + ly;
        c.beginPath();
        if (p.blink) {
          c.ellipse(x, y + 4, rx + 4, 4, 0, 0, Math.PI * 2);
        } else {
          c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        }
        c.fill();
        if (!p.blink && ry >= 14) {
          // crisp tiny white sparkle dot
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(x - 3, y - 6, 3.8, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = INK;
        }
        if (lid > 0 && !p.blink) {
          c.fillStyle = this.spec.headColor ?? '#fbfaf6';
          c.fillRect(x - rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 * lid + 4);
          c.fillStyle = INK;
          c.lineWidth = 8;
          c.beginPath();
          c.moveTo(x - rx - 8, y - ry + ry * 2 * lid);
          c.lineTo(x + rx + 8, y - ry + ry * 2 * lid);
          c.stroke();
        }
      }
    };

    const brows = (inner: number, outer: number, y = -38, w = 13) => {
      c.lineWidth = w;
      c.strokeStyle = INK;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(tx + side * 20, y + inner);
        c.lineTo(tx + side * 66, y + outer);
        c.stroke();
      }
    };

    // Subtle tired under-eye lines when aging on Day 40
    if ((p.greyHair ?? 0) > 0.3 && !p.blink) {
      c.strokeStyle = 'rgba(72,78,96,0.55)';
      c.lineWidth = 4.5;
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(tx + side * ex, ey + 18, 18, 0.25, Math.PI - 0.25);
        c.stroke();
      }
      c.strokeStyle = INK;
    }

    switch (p.face) {
      case 'shock':
        for (const side of [-1, 1]) {
          const x = tx + side * ex;
          c.fillStyle = '#ffffff';
          c.lineWidth = 8;
          c.beginPath();
          c.arc(x, ey - 2, 26, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.fillStyle = INK;
          c.beginPath();
          c.arc(x + lk, ey - 2 + ly, 8.5, 0, Math.PI * 2);
          c.fill();
        }
        brows(-14, -4, -56, 13);
        c.fillStyle = '#2e1218';
        c.beginPath();
        c.ellipse(tx, 70, 16, 22, 0, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 7;
        c.stroke();
        break;
      case 'smirk':
        ovalEyes(12, 17, 0.15);
        brows(2, -8, -38, 13);
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(tx - 20, 66);
        c.quadraticCurveTo(tx + 8, 76, tx + 28, 52);
        c.stroke();
        break;
      case 'smug':
        ovalEyes(12, 16, 0.42);
        brows(-4, 6, -34, 13);
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(tx - 20, 68);
        c.quadraticCurveTo(tx + 6, 74, tx + 26, 56);
        c.stroke();
        break;
      case 'happy':
        c.lineWidth = 10;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.arc(tx + side * ex, ey + 10, 16, Math.PI * 1.12, Math.PI * 1.88);
          c.stroke();
        }
        brows(-8, -2, -44, 12);
        c.fillStyle = '#3d161d';
        c.beginPath();
        c.arc(tx, 54, 34, 0, Math.PI);
        c.closePath();
        c.fill();
        c.lineWidth = 7;
        c.stroke();
        break;
      case 'worried':
        ovalEyes(12, 18);
        brows(-18, 10, -40, 13);
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(tx - 22, 72);
        c.quadraticCurveTo(tx, 56, tx + 22, 72);
        c.stroke();
        break;
      case 'determined':
        ovalEyes(12, 17, 0.25);
        brows(14, -8, -38, 14);
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(tx - 20, 68);
        c.lineTo(tx + 22, 62);
        c.stroke();
        break;
      case 'frozen':
        ovalEyes(11, 16);
        brows(-2, -2, -36, 11);
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(tx - 14, 66);
        c.lineTo(tx + 14, 66);
        c.stroke();
        break;
      default:
        ovalEyes(12, 18);
        brows(0, -2, -38, 12);
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(tx - 16, 66);
        c.lineTo(tx + 16, 66);
        c.stroke();
        break;
    }
  }

  private drawWristTimer(hx: number, hy: number, text: string, glitch: number) {
    const c = this.ctx;
    c.save();
    c.translate(hx + 6, hy);
    const jitterX = glitch > 0 ? Math.sin(glitch * 91.7) * 14 * glitch : 0;
    const jitterY = glitch > 0 ? Math.cos(glitch * 133.1) * 6 * glitch : 0;
    c.translate(jitterX, jitterY);

    // Outer red bloom halo
    const g = c.createRadialGradient(0, 0, 10, 0, 0, 96);
    g.addColorStop(0, 'rgba(255,28,44,0.75)');
    g.addColorStop(0.55, 'rgba(255,18,32,0.28)');
    g.addColorStop(1, 'rgba(255,18,32,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 96, 0, Math.PI * 2);
    c.fill();

    // Sleek dark holo pill
    const pw = text.length > 5 ? 196 : 154;
    c.fillStyle = 'rgba(18,4,8,0.88)';
    c.strokeStyle = '#ff2a3c';
    c.lineWidth = 6;
    c.beginPath();
    c.roundRect(-pw / 2, -30, pw, 60, 14);
    c.fill();
    c.stroke();

    // Crisp glowing red digital text
    c.font = '900 38px Inter';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (glitch > 0.2) {
      c.fillStyle = 'rgba(0,255,255,0.65)';
      c.fillText(text, -5 * glitch, 2);
    }
    c.fillStyle = '#ff3848';
    c.fillText(text, 0, 2);
    c.restore();
  }
}
