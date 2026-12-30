// Six rich painted 3D sets for "Sketched Fate" — What If Time Froze for 1 Hour?
// Placed along X in 60 m intervals so sets never overlap or bleed into each other:
//   Set A (x =   0): Rainy downtown street — frozen raindrops, falling coffee cup hero prop, neon stores, clock "12:00 PM"
//   Set B (x =  60): Frozen classroom — chalkboard, sunlit window shafts, desks, floating paper plane, "ANSWER KEY"
//   Set C (x = 120): Five-star restaurant — moody burgundy room, glowing chandelier, candlelit table, frozen wine pour, steak
//   Set D (x = 180): Billionaire's rooftop — glass terrace, lounge chair, sprawling glowing city skyline, moon, helipad
//   Set E (x = 240): Day 40 bathroom mirror — tiled walls, vanity lights, frozen faucet droplet, "DAY 40" calendar, mirror frame
//   Set F (x = 300): Day 41 dark alley — narrow brick canyon, neon EXIT sign, puddle footstep ripples, fog planes, "12:04 PM"
import * as THREE from 'three';
import { boxUVs, canvasTexture, paint, planeUVs } from '../../engine/paint';
import { rng } from '../../engine/util';

const R = rng(101);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SET_X = {
  street: 0,
  class: 60,
  rest: 120,
  roof: 180,
  bath: 240,
  alley: 300,
} as const;

export const SPOT = {
  streetHero: V(0, 0, 1.5),
  coffee: V(0.58, 0.24, 2.25),
  classHero: V(60 - 0.55, 0, 0.25),
  classDesk: V(60.0, 0.92, -0.75),
  restHero: V(120 - 0.8, 0, 0.35),
  restTable: V(120, 0.82, 0.15),
  roofHero: V(180, 0, 1.65),
  bathHero: V(240, 0, 0.9),
  bathMirror: V(240, 1.58, -1.78),
  alleyHero: V(300, 0, 2.6),
  alleySil: V(300, 0, -4.6),
  alleyPuddle: V(300, 0.02, -2.0),
};

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}

function box(w: number, h: number, d: number, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, x: number, y: number, z: number, shadow = true) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUVs(g, w, h, d, R);
  return mesh(g, m, parent, x, y, z, shadow);
}

function neonSign(text: string, fg: string, bg: string, w: number, h: number, fontPx = 76) {
  const cw = 512;
  const ch = Math.round(512 * (h / w));
  const tex = canvasTexture(cw, ch, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = fg;
    c.lineWidth = 10;
    c.strokeRect(10, 10, cw - 20, ch - 20);
    c.fillStyle = fg;
    c.font = `900 ${fontPx}px Inter`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, cw / 2, ch / 2 + 2);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(fg),
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

function buildRaindrops(parent: THREE.Object3D, cx: number, count: number, spreadX: number, spreadZ: number, height: number, seed: number, color = '#d6eaff') {
  const r = rng(seed);
  const geo = new THREE.CylinderGeometry(0.015, 0.008, 0.34, 6);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0.08, 0, 0.05);
  q.setFromEuler(e);
  for (let i = 0; i < count; i++) {
    const x = cx + (r() - 0.5) * spreadX;
    const y = 0.25 + r() * height;
    const z = (r() - 0.5) * spreadZ;
    const s = 0.72 + r() * 1.15;
    m.compose(V(x, y, z), q, V(s, s * (0.75 + r() * 0.85), s));
    inst.setMatrixAt(i, m);
  }
  inst.layers.set(1); // crisp translucent raindrops without messy ink outlines
  parent.add(inst);
  return inst;
}

export interface FrozenWorld {
  coffeeGroup: THREE.Group;
  alleyRipples: THREE.Mesh[];
  alleyFogSheets: THREE.Mesh[];
  alleyLampLight: THREE.PointLight;
  wristGlowLight: THREE.PointLight;
  wristHoloGroup: THREE.Group;
  wristHoloMat: THREE.MeshBasicMaterial;
  wristHoloCanvas: HTMLCanvasElement;
  wristHoloCtx: CanvasRenderingContext2D;
  wristHoloTex: THREE.CanvasTexture;
}

export function buildWorld(scene: THREE.Scene): FrozenWorld {
  const root = new THREE.Group();
  scene.add(root);

  // =========================================================================
  // SET A: RAINY DOWNTOWN STREET (x = 0)
  // =========================================================================
  const street = new THREE.Group();
  root.add(street);
  const asphalt = paint('slabs', { base: '#2c3144', seed: 11, rough: 0.35, bump: 0.9, grime: 0.2 });
  const sidewalkMat = paint('stone', { base: '#62697f', seed: 12, rough: 0.55, grime: 0.25 });
  const gRoad = new THREE.PlaneGeometry(46, 54);
  planeUVs(gRoad, 46, 54);
  gRoad.rotateX(-Math.PI / 2);
  mesh(gRoad, asphalt, street, 0, -0.02, -4, false);

  // Sidewalks flanking both sides + crosswalk stripes
  box(42, 0.14, 12, sidewalkMat, street, 0, 0.0, 2.0, false);
  const curb = new THREE.MeshStandardMaterial({ color: '#454a5c', roughness: 0.7 });
  box(42, 0.16, 0.35, curb, street, 0, 0.01, -4.0, false);
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#d8deea', roughness: 0.65 });
  for (let i = -5; i <= 5; i++) {
    box(0.8, 0.02, 4.2, stripeMat, street, i * 1.9, -0.005, -7.2, false);
  }
  // Yellow dashed road lines
  const yellowLine = new THREE.MeshStandardMaterial({ color: '#f0b83a', roughness: 0.6 });
  for (let i = -8; i <= 8; i++) {
    box(2.0, 0.02, 0.18, yellowLine, street, i * 3.8, -0.005, -11.5, false);
  }

  // Painted brick & concrete city buildings lining the back & sides
  const bldgBricks = [
    paint('brick', { base: '#4a3d56', seed: 21, grime: 0.35 }),
    paint('brick', { base: '#3d4862', seed: 22, grime: 0.3 }),
    paint('plaster', { base: '#50566e', seed: 23, grime: 0.35 }),
    paint('stone', { base: '#3e4458', seed: 24, grime: 0.3 }),
  ];
  const winGlowWarm = new THREE.MeshStandardMaterial({ color: '#e6b872', emissive: '#c4832c', emissiveIntensity: 0.72, roughness: 0.3 });
  const winGlowCool = new THREE.MeshStandardMaterial({ color: '#7098cc', emissive: '#3466aa', emissiveIntensity: 0.55, roughness: 0.3 });
  const winDim = new THREE.MeshStandardMaterial({ color: '#1b2236', roughness: 0.35 });

  const bldgSpecs: [number, number, number, number, number][] = [
    [-11, -18, 7, 13, 6],
    [-4, -18.5, 6.5, 16, 6],
    [3, -18, 7, 14, 6],
    [10, -18.5, 7.5, 18, 6],
    [-11, -1.5, 5.5, 12, 8],
    [10.5, -1.5, 5.5, 11, 8],
    [0, -2.6, 12, 10, 4.5], // Hero backdrop building behind sidewalk
  ];
  bldgSpecs.forEach(([bx, bz, bw, bh, bd], bi) => {
    box(bw, bh, bd, bldgBricks[bi % bldgBricks.length], street, bx, bh / 2, bz);
    // Cornice ledge
    box(bw + 0.3, 0.35, bd + 0.3, curb, street, bx, bh + 0.1, bz);
    // Window grid on front face (leave hero backdrop lower sign band clean!)
    const cols = Math.max(2, Math.floor(bw / 1.9));
    const rows = Math.max(2, Math.floor((bh - 3.2) / 2.2));
    const isHero = bi === bldgSpecs.length - 1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wy = 3.2 + r * 2.1;
        if (isHero && wy < 6.4) continue;
        const wx = bx - (cols - 1) * 0.8 + c * 1.6;
        const wz = bz + bd / 2 + 0.04;
        const pick = R();
        const wm = pick < 0.35 ? winGlowWarm : pick < 0.55 ? winGlowCool : winDim;
        mesh(new THREE.PlaneGeometry(0.95, 1.3), wm, street, wx, wy, wz, false);
      }
    }
  });

  // Hero street storefront awning + unobstructed neon "CAFE" + digital street clock "12:00 PM"
  const awningMat = new THREE.MeshStandardMaterial({ color: '#9c2c38', roughness: 0.6 });
  const awning = box(5.8, 0.18, 1.4, awningMat, street, 0, 2.95, 0.18);
  awning.rotation.x = 0.28;
  const cafeSign = neonSign('CAFE', '#ffbe55', '#1d1220', 2.0, 0.62, 118);
  cafeSign.position.set(-0.95, 3.85, -0.32);
  street.add(cafeSign);
  const clockSign = neonSign('12:00 PM', '#ff4455', '#120810', 1.85, 0.62, 86);
  clockSign.position.set(1.15, 3.85, -0.32);
  street.add(clockSign);

  // Sidewalk warm streetlamps
  const iron = new THREE.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.45, metalness: 0.5 });
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff3cc', emissive: '#ffbb55', emissiveIntensity: 2.6, roughness: 0.2 });
  for (const lx of [-3.9, 3.9]) {
    mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 10), iron, street, lx, 1.9, -2.5);
    mesh(new THREE.SphereGeometry(0.24, 14, 10), lampGlass, street, lx, 3.9, -2.5, false);
    const pt = new THREE.PointLight('#ffb858', 18, 16, 2);
    pt.position.set(lx, 3.7, -2.0);
    scene.add(pt);
  }

  // Soft city blue taxi parked on street frozen behind hero
  const taxi = new THREE.Group();
  taxi.position.set(-2.6, 0.0, -6.2);
  taxi.rotation.y = 0.18;
  street.add(taxi);
  box(3.8, 0.85, 1.75, new THREE.MeshStandardMaterial({ color: '#d8a62a', roughness: 0.4 }), taxi, 0, 0.65, 0);
  box(2.1, 0.65, 1.55, new THREE.MeshStandardMaterial({ color: '#c49622', roughness: 0.4 }), taxi, -0.1, 1.32, 0);
  const headLight = new THREE.MeshStandardMaterial({ color: '#fff7d4', emissive: '#fff0a0', emissiveIntensity: 2.8 });
  mesh(new THREE.SphereGeometry(0.14, 10, 8), headLight, taxi, 1.88, 0.68, 0.55, false);
  mesh(new THREE.SphereGeometry(0.14, 10, 8), headLight, taxi, 1.88, 0.68, -0.55, false);
  for (const [wx, wz] of [[-1.15, 0.86], [1.15, 0.86], [-1.15, -0.86], [1.15, -0.86]]) {
    const wh = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), iron, taxi, wx, 0.32, wz);
    wh.rotation.x = Math.PI / 2;
  }

  // HERO PROP: Falling Coffee Cup stopped inches above pavement with frozen arcing splash!
  const coffeeGroup = new THREE.Group();
  coffeeGroup.position.copy(SPOT.coffee);
  street.add(coffeeGroup);
  const cupBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.082, 0.27, 16),
    new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.45 })
  );
  cupBody.rotation.z = 0.62;
  cupBody.rotation.x = 0.25;
  cupBody.castShadow = true;
  coffeeGroup.add(cupBody);
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.106, 0.094, 0.11, 16),
    new THREE.MeshStandardMaterial({ color: '#8f5b34', roughness: 0.7 })
  );
  sleeve.rotation.copy(cupBody.rotation);
  coffeeGroup.add(sleeve);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.122, 0.036, 16),
    new THREE.MeshStandardMaterial({ color: '#1b1a20', roughness: 0.4 })
  );
  lid.position.set(-0.18, 0.16, 0.06);
  lid.rotation.set(0.4, 0.2, 1.05);
  coffeeGroup.add(lid);
  const coffeeMat = new THREE.MeshStandardMaterial({ color: '#643418', emissive: '#281004', emissiveIntensity: 0.18, roughness: 0.18 });
  // Crisp individual frozen coffee droplets fanning out mid-splash!
  const dropOffsets: [number, number, number, number][] = [
    [-0.14, 0.13, 0.04, 0.036], [-0.24, 0.22, -0.02, 0.032], [-0.34, 0.28, 0.06, 0.026],
    [-0.44, 0.22, -0.05, 0.022], [-0.52, 0.11, 0.03, 0.019], [-0.29, 0.08, 0.10, 0.025],
    [-0.38, 0.14, -0.09, 0.021], [-0.18, 0.29, 0.02, 0.018], [-0.46, 0.33, 0.04, 0.015],
    [-0.58, 0.26, -0.02, 0.014], [-0.26, -0.02, -0.06, 0.019], [-0.41, -0.01, 0.07, 0.016],
  ];
  for (const [dx, dy, dz, rad] of dropOffsets) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), coffeeMat);
    drop.position.set(dx, dy, dz);
    drop.scale.set(1.25, 0.85, 0.9);
    coffeeGroup.add(drop);
  }
  // Small dark pool reflection on pavement right below cup
  const spillShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 18),
    new THREE.MeshBasicMaterial({ color: '#0d0c16', transparent: true, opacity: 0.48, depthWrite: false })
  );
  spillShadow.rotation.x = -Math.PI / 2;
  spillShadow.position.set(SPOT.coffee.x, 0.08, SPOT.coffee.z);
  spillShadow.layers.set(1);
  street.add(spillShadow);

  // 280 suspended frozen raindrops in 3D street space
  buildRaindrops(street, 0, 280, 14, 16, 6.5, 404, '#d8eeff');

  // =========================================================================
  // SET B: FROZEN CLASSROOM (x = 60)
  // =========================================================================
  const cls = new THREE.Group();
  root.add(cls);
  const cx = SET_X.class;
  const floorWood = paint('wood', { base: '#7d5b42', seed: 31, grime: 0.15 });
  const plasterWarm = paint('plaster', { base: '#c4b89f', seed: 32, grime: 0.25 });
  const deskWood = paint('wood', { base: '#9e7048', seed: 33, grime: 0 });
  const gClsFloor = new THREE.PlaneGeometry(14, 14);
  planeUVs(gClsFloor, 14, 14);
  gClsFloor.rotateX(-Math.PI / 2);
  mesh(gClsFloor, floorWood, cls, cx, 0, 0, false);
  // Back wall + left window wall + right wall
  box(14, 5.2, 0.3, plasterWarm, cls, cx, 2.6, -4.5);
  box(0.3, 5.2, 14, plasterWarm, cls, cx - 5.2, 2.6, 0);
  box(0.3, 5.2, 14, plasterWarm, cls, cx + 5.2, 2.6, 0);
  // Big glowing sunlit window on right wall
  const winSun = new THREE.MeshStandardMaterial({ color: '#fff3d4', emissive: '#ffd58c', emissiveIntensity: 1.5, roughness: 0.2 });
  mesh(new THREE.PlaneGeometry(4.4, 2.6), winSun, cls, cx + 5.0, 2.6, -0.5, false).rotation.y = -Math.PI / 2;
  // Chalkboard with crisp drawn text
  const boardTex = canvasTexture(1024, 512, (c) => {
    const cw = 1024, ch = 512;
    c.fillStyle = '#1f3e32';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#6c4d32';
    c.lineWidth = 22;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = 'rgba(245,248,240,0.92)';
    c.font = '700 72px Inter';
    c.textAlign = 'center';
    c.fillText('FINAL EXAM — 12:00', cw / 2, 130);
    c.font = '700 54px Inter';
    c.fillStyle = 'rgba(240,220,160,0.88)';
    c.fillText('1) B   2) D   3) A   4) C', cw / 2, 260);
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(160, 345);
    c.lineTo(864, 345);
    c.stroke();
    c.font = '700 44px Inter';
    c.fillStyle = 'rgba(255,140,140,0.9)';
    c.fillText('EYES ON YOUR PAPER', cw / 2, 420);
  });
  mesh(new THREE.PlaneGeometry(5.6, 2.4), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 }), cls, cx, 2.45, -4.3, false);

  // Teacher's desk + glowing white ANSWER KEY sheet
  box(2.5, 0.86, 1.15, deskWood, cls, cx, 0.43, -0.75);
  const paperTex = canvasTexture(256, 320, (c) => {
    const cw = 256, ch = 320;
    c.fillStyle = '#fffdf2';
    c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#18141c';
    c.lineWidth = 6;
    c.strokeRect(8, 8, cw - 16, ch - 16);
    c.fillStyle = '#e62435';
    c.font = '900 32px Inter';
    c.textAlign = 'center';
    c.fillText('ANSWERS', cw / 2, 62);
    c.fillStyle = '#1f1c24';
    c.font = '700 28px Inter';
    c.fillText('1. B  2. A', cw / 2, 130);
    c.fillText('3. D  4. C', cw / 2, 185);
    c.fillText('5. A  6. B', cw / 2, 240);
  });
  const ansSheet = mesh(new THREE.PlaneGeometry(0.46, 0.58), new THREE.MeshStandardMaterial({ map: paperTex, emissive: '#fff8e0', emissiveIntensity: 0.35 }), cls, cx + 0.15, 0.88, -0.58, false);
  ansSheet.rotation.x = -Math.PI / 2;
  ansSheet.rotation.z = -0.18;

  // Student desks framing foreground/sides
  for (const [dx, dz] of [[-2.4, 1.9], [2.4, 1.8], [-2.5, 3.8], [2.3, 3.7]]) {
    box(1.3, 0.72, 0.75, deskWood, cls, cx + dx, 0.36, dz);
  }
  // Frozen paper airplane suspended mid-air!
  const plane = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.48, 3),
    new THREE.MeshStandardMaterial({ color: '#faf6ef', roughness: 0.5 })
  );
  plane.position.set(cx + 1.1, 2.05, 0.4);
  plane.rotation.set(0.35, -0.4, -1.2);
  cls.add(plane);

  // Warm window light pool
  const clsPt = new THREE.PointLight('#ffdca6', 18, 14, 2);
  clsPt.position.set(cx + 2.8, 3.2, -0.2);
  scene.add(clsPt);

  // =========================================================================
  // SET C: FIVE-STAR RESTAURANT (x = 120)
  // =========================================================================
  const rest = new THREE.Group();
  root.add(rest);
  const rx = SET_X.rest;
  const wallBurg = paint('plaster', { base: '#5c242e', seed: 41, grime: 0.25 });
  const floorCheck = paint('tiles', { base: '#34242a', seed: 42, grime: 0.1 });
  const gRestFloor = new THREE.PlaneGeometry(14, 14);
  planeUVs(gRestFloor, 14, 14);
  gRestFloor.rotateX(-Math.PI / 2);
  mesh(gRestFloor, floorCheck, rest, rx, 0, 0, false);
  box(14, 5.6, 0.3, wallBurg, rest, rx, 2.8, -4.5);
  box(0.3, 5.6, 14, wallBurg, rest, rx - 5.2, 2.8, 0);
  box(0.3, 5.6, 14, wallBurg, rest, rx + 5.2, 2.8, 0);

  // Ornate glowing chandelier overhead
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e5b84b', metalness: 0.65, roughness: 0.3 });
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff5d4', emissive: '#ffbe55', emissiveIntensity: 2.8 });
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 8), goldMat, rest, rx, 4.7, 0.1);
  mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 24), goldMat, rest, rx, 3.85, 0.1).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat, rest, rx + Math.cos(a) * 0.75, 3.98, 0.1 + Math.sin(a) * 0.75, false);
  }
  const restPt = new THREE.PointLight('#ffbf70', 22, 13, 2);
  restPt.position.set(rx, 3.4, 0.4);
  scene.add(restPt);

  // Wall sconces + framed gold mirror
  for (const sx of [-2.4, 2.4]) {
    mesh(new THREE.SphereGeometry(0.13, 10, 8), bulbMat, rest, rx + sx, 2.6, -4.2, false);
    const spt = new THREE.PointLight('#ffaa55', 8, 8, 2);
    spt.position.set(rx + sx, 2.6, -3.7);
    scene.add(spt);
  }
  const fiveStar = neonSign('★ ★ ★ ★ ★', '#ffd166', '#2c1218', 3.4, 0.72, 76);
  fiveStar.position.set(rx, 3.2, -4.28);
  rest.add(fiveStar);

  // Round dining table with crisp white tablecloth, sizzling steak, candle, frozen red wine pour!
  mesh(new THREE.CylinderGeometry(0.98, 1.04, 0.78, 24), new THREE.MeshStandardMaterial({ color: '#faf6ef', roughness: 0.7 }), rest, rx, 0.39, 0.15);
  mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.25 }), rest, rx - 0.18, 0.81, 0.25);
  // Steak
  mesh(new THREE.BoxGeometry(0.34, 0.07, 0.24), new THREE.MeshStandardMaterial({ color: '#5c2618', roughness: 0.5 }), rest, rx - 0.18, 0.86, 0.25);
  // Silver cloche dome floating mid-lift!
  mesh(new THREE.SphereGeometry(0.27, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d4dbe6', metalness: 0.7, roughness: 0.22 }), rest, rx - 0.18, 1.24, 0.25);
  // Wine bottle tilted & pouring a frozen crimson stream into glass!
  const bottle = mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.36, 12), new THREE.MeshStandardMaterial({ color: '#1b3828', roughness: 0.25 }), rest, rx + 0.52, 1.38, 0.02);
  bottle.rotation.z = 1.15;
  const wineStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.012, 0.44, 8),
    new THREE.MeshStandardMaterial({ color: '#aa1428', emissive: '#6e0818', emissiveIntensity: 0.55, roughness: 0.1 })
  );
  wineStream.position.set(rx + 0.33, 1.14, 0.02);
  wineStream.rotation.z = 0.08;
  rest.add(wineStream);
  // Wine glass
  mesh(new THREE.CylinderGeometry(0.06, 0.02, 0.14, 12), new THREE.MeshStandardMaterial({ color: '#e6eef8', transparent: true, opacity: 0.55, roughness: 0.1 }), rest, rx + 0.31, 0.92, 0.02, false);
  // Candle
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10), new THREE.MeshStandardMaterial({ color: '#fff4dc', roughness: 0.5 }), rest, rx + 0.08, 0.9, -0.18);
  mesh(new THREE.SphereGeometry(0.05, 8, 8), bulbMat, rest, rx + 0.08, 1.07, -0.18, false);

  // Background tables for depth
  for (const [bx, bz] of [[-3.1, -2.5], [3.1, -2.5]]) {
    mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.76, 16), new THREE.MeshStandardMaterial({ color: '#e8dfd6', roughness: 0.8 }), rest, rx + bx, 0.38, bz);
    mesh(new THREE.SphereGeometry(0.06, 8, 8), bulbMat, rest, rx + bx, 0.94, bz, false);
  }

  // =========================================================================
  // SET D: BILLIONAIRE'S ROOFTOP (x = 180)
  // =========================================================================
  const roof = new THREE.Group();
  root.add(roof);
  const rfx = SET_X.roof;
  const roofTile = paint('slabs', { base: '#394058', seed: 51, grime: 0.18 });
  const gRoof = new THREE.PlaneGeometry(18, 16);
  planeUVs(gRoof, 18, 16);
  gRoof.rotateX(-Math.PI / 2);
  mesh(gRoof, roofTile, roof, rfx, 0, 0, false);

  // Glowing golden helipad circle on terrace
  const heliRing = new THREE.Mesh(
    new THREE.RingGeometry(2.1, 2.35, 36),
    new THREE.MeshBasicMaterial({ color: '#ffbe44', side: THREE.DoubleSide })
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(rfx, 0.02, 1.2);
  heliRing.layers.set(1);
  roof.add(heliRing);

  // Modern parapet ledge + sleek glowing cyan edge strip + glass railing
  box(18, 0.45, 0.55, curb, roof, rfx, 0.22, -4.2);
  const stripCyan = new THREE.MeshStandardMaterial({ color: '#6fd8f2', emissive: '#22a6d4', emissiveIntensity: 0.95 });
  box(17.8, 0.06, 0.08, stripCyan, roof, rfx, 0.48, -3.95, false);
  const glassRail = new THREE.MeshStandardMaterial({ color: '#88b4f0', transparent: true, opacity: 0.22, roughness: 0.1 });
  mesh(new THREE.PlaneGeometry(18, 1.0), glassRail, roof, rfx, 0.96, -4.1, false);
  // Modern lounge sofa / rooftop edge bench
  box(3.0, 0.55, 1.1, new THREE.MeshStandardMaterial({ color: '#2b2e42', roughness: 0.6 }), roof, rfx - 2.6, 0.27, 0.5);
  box(3.0, 0.55, 0.25, new THREE.MeshStandardMaterial({ color: '#222436', roughness: 0.6 }), roof, rfx - 2.6, 0.72, 0.95);

  // Towering 3D night city skyline wrapping around behind rooftop with crisp repeating glowing window grids!
  const skyWinTex = (seed: number, tint: string) => {
    const tex = canvasTexture(256, 512, (c) => {
      const rr = rng(seed);
      c.fillStyle = tint;
      c.fillRect(0, 0, 256, 512);
      for (let y = 14; y < 498; y += 28) {
        for (let x = 14; x < 242; x += 28) {
          const lit = rr();
          if (lit > 0.56) c.fillStyle = lit > 0.80 ? '#ffd87a' : '#7acfff';
          else c.fillStyle = 'rgba(10,14,32,0.75)';
          c.fillRect(x, y, 16, 16);
        }
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.24, 0.16);
    return tex;
  };
  const skyMats = [
    [91, '#1d2648'], [92, '#252c54'], [93, '#171f3a'],
  ].map(([sd, tint]) => {
    const t = skyWinTex(sd as number, tint as string);
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#e8e8ff', emissiveIntensity: 0.72, roughness: 0.55 });
  });
  for (let i = 0; i < 24; i++) {
    const ang = -Math.PI * 0.92 + (i / 23) * Math.PI * 0.84;
    const dist = 22 + R() * 22;
    const bx = rfx + Math.cos(ang) * dist;
    const bz = -4 + Math.sin(ang) * dist;
    const bw = 3.2 + R() * 3.8;
    const bh = 14 + R() * 28;
    box(bw, bh, bw, skyMats[i % 3], roof, bx, bh / 2 - 14, bz, false);
  }

  // Rooftop rim light
  const roofPt = new THREE.PointLight('#ffca72', 14, 14, 2);
  roofPt.position.set(rfx + 1.5, 3.2, 2.2);
  scene.add(roofPt);

  // =========================================================================
  // SET E: DAY 40 BATHROOM MIRROR (x = 240)
  // =========================================================================
  const bath = new THREE.Group();
  root.add(bath);
  const bx = SET_X.bath;
  const tileWall = paint('tiles', { base: '#506478', seed: 61, grime: 0.22 });
  const tileFloor = paint('tiles', { base: '#2c3648', seed: 62, grime: 0.12 });
  const gBathFloor = new THREE.PlaneGeometry(10, 10);
  planeUVs(gBathFloor, 10, 10);
  gBathFloor.rotateX(-Math.PI / 2);
  mesh(gBathFloor, tileFloor, bath, bx, 0, 0, false);
  // Wall with cutout effect: dark vanity wall behind mirror
  box(10, 4.8, 0.3, tileWall, bath, bx, 2.4, -2.1);
  box(0.3, 4.8, 10, tileWall, bath, bx - 4.0, 2.4, 0);
  box(0.3, 4.8, 10, tileWall, bath, bx + 4.0, 2.4, 0);

  // Vanity counter + sink + chrome faucet + frozen water drop!
  box(3.8, 0.88, 1.15, new THREE.MeshStandardMaterial({ color: '#3b323e', roughness: 0.6 }), bath, bx, 0.44, -1.25);
  box(3.9, 0.08, 1.22, new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.25 }), bath, bx, 0.90, -1.25);
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 12), new THREE.MeshStandardMaterial({ color: '#ccd6e2', metalness: 0.8, roughness: 0.2 }), bath, bx, 1.07, -1.55);
  // Frozen hanging droplet
  mesh(new THREE.SphereGeometry(0.032, 10, 8), new THREE.MeshStandardMaterial({ color: '#ccf0ff', emissive: '#88ddff', emissiveIntensity: 0.6, roughness: 0.05 }), bath, bx, 1.02, -1.36, false);

  // Large framed mirror backdrop (recessed slate glass where reflection actor stands cleanly!)
  const mirrorFrameMat = new THREE.MeshStandardMaterial({ color: '#1b202e', roughness: 0.35, metalness: 0.4 });
  box(2.55, 0.14, 0.16, mirrorFrameMat, bath, bx, 2.66, -1.85);
  box(2.55, 0.14, 0.16, mirrorFrameMat, bath, bx, 1.18, -1.85);
  box(0.14, 1.62, 0.16, mirrorFrameMat, bath, bx - 1.22, 1.92, -1.85);
  box(0.14, 1.62, 0.16, mirrorFrameMat, bath, bx + 1.22, 1.92, -1.85);
  // Mirror backing surface (soft cool reflective slate so white cartoon head + grey hair POP!)
  const mirrorBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.34, 1.38),
    new THREE.MeshBasicMaterial({ color: '#243448' })
  );
  mirrorBack.position.set(bx, 1.92, -1.91);
  bath.add(mirrorBack);

  // Glowing Hollywood vanity light bulbs above mirror
  const vBulb = new THREE.MeshStandardMaterial({ color: '#fff6e0', emissive: '#ffdf9e', emissiveIntensity: 2.8 });
  for (let i = -2; i <= 2; i++) {
    mesh(new THREE.SphereGeometry(0.095, 12, 10), vBulb, bath, bx + i * 0.52, 2.85, -1.8, false);
  }
  const bathPt = new THREE.PointLight('#ffecd2', 16, 10, 2);
  bathPt.position.set(bx, 2.55, -0.6);
  scene.add(bathPt);

  // Crisp "DAY 40" wall calendar beside mirror!
  const day40Sign = neonSign('DAY 40', '#ff5260', '#161b2a', 1.15, 0.72, 120);
  day40Sign.position.set(bx + 2.05, 2.2, -1.88);
  bath.add(day40Sign);

  // =========================================================================
  // SET F: DAY 41 DARK ALLEY (x = 300)
  // =========================================================================
  const alley = new THREE.Group();
  root.add(alley);
  const ax = SET_X.alley;
  const alleyBrick = paint('brick', { base: '#2c2940', seed: 71, grime: 0.45 });
  const alleyCob = paint('cobbles', { base: '#34364a', seed: 72, grime: 0.35, bump: 1.3 });
  const gAlleyFloor = new THREE.PlaneGeometry(12, 28);
  planeUVs(gAlleyFloor, 12, 28);
  gAlleyFloor.rotateX(-Math.PI / 2);
  mesh(gAlleyFloor, alleyCob, alley, ax, 0, -3, false);

  // Tall claustrophobic brick walls rising high on both sides + back wall
  box(0.5, 11, 26, alleyBrick, alley, ax - 3.0, 5.5, -3);
  box(0.5, 11, 26, alleyBrick, alley, ax + 3.0, 5.5, -3);
  box(7, 11, 0.5, alleyBrick, alley, ax, 5.5, -13);

  // Fire escape platforms & dumpsters for rich dark silhouettes
  const metal = new THREE.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.5, metalness: 0.5 });
  for (const fy of [3.4, 6.2]) {
    box(1.1, 0.14, 3.6, metal, alley, ax - 2.3, fy, -4.5);
  }
  box(1.2, 1.15, 2.0, new THREE.MeshStandardMaterial({ color: '#243a34', roughness: 0.6 }), alley, ax + 2.1, 0.57, -2.5);
  box(1.0, 0.95, 0.9, metal, alley, ax - 2.1, 0.47, 0.8);

  // Neon "EXIT" sign glowing red + digital clock "12:04 PM"
  const exitSign = neonSign('EXIT', '#ff2a3c', '#18080e', 1.4, 0.58, 120);
  exitSign.position.set(ax + 2.7, 3.4, -3.5);
  exitSign.rotation.y = -Math.PI / 2;
  alley.add(exitSign);

  const alleyClock = neonSign('12:04 PM', '#ff3b4a', '#10060a', 2.0, 0.65, 88);
  alleyClock.position.set(ax, 3.6, -12.6);
  alley.add(alleyClock);

  // Overhead moody alley lamp throwing eerie pool behind the silhouette!
  mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), lampGlass, alley, ax, 5.3, -6.4, false);
  const alleyLampLight = new THREE.PointLight('#a6c2ff', 28, 18, 2);
  alleyLampLight.position.set(ax, 4.9, -6.2);
  scene.add(alleyLampLight);

  // Second subtle red accent bounce behind silhouette
  const alleyRedBounce = new THREE.PointLight('#ff1e30', 14, 12, 2);
  alleyRedBounce.position.set(ax + 1.8, 2.8, -4.0);
  scene.add(alleyRedBounce);

  // Concentric animated puddle ripples for echoing footsteps!
  const alleyRipples: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rm = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 36),
      new THREE.MeshBasicMaterial({ color: '#9cd6ff', transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
    );
    rm.rotation.x = -Math.PI / 2;
    rm.position.set(ax, 0.03, -2.0);
    rm.layers.set(1);
    alley.add(rm);
    alleyRipples.push(rm);
  }

  // Drifting translucent fog layers in the alley depth
  const fogTex = canvasTexture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(120,145,215,0.42)');
    g.addColorStop(0.55, 'rgba(70,85,145,0.18)');
    g.addColorStop(1, 'rgba(20,25,55,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const alleyFogSheets: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 4.4),
      new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, opacity: 0.36, depthWrite: false })
    );
    f.position.set(ax + (i % 2 === 0 ? -0.4 : 0.4), 1.45 + i * 0.25, -3.2 - i * 1.4);
    f.layers.set(1);
    alley.add(f);
    alleyFogSheets.push(f);
  }

  // Frozen rain hanging dead-still in the dark alley too!
  buildRaindrops(alley, ax, 140, 5.4, 15, 6.2, 808, '#9ec4ff');

  // -------------------------------------------------------------------------
  // Floating High-Res Red Wrist Timer Hologram (used for EXTREME close-ups!)
  // -------------------------------------------------------------------------
  const wristHoloCanvas = document.createElement('canvas');
  wristHoloCanvas.width = 768;
  wristHoloCanvas.height = 320;
  const wristHoloCtx = wristHoloCanvas.getContext('2d')!;
  const wristHoloTex = new THREE.CanvasTexture(wristHoloCanvas);
  wristHoloTex.colorSpace = THREE.SRGBColorSpace;
  const wristHoloMat = new THREE.MeshBasicMaterial({
    map: wristHoloTex,
    transparent: true,
    depthWrite: true,
  });
  const wristHoloGroup = new THREE.Group();
  const holoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.25), wristHoloMat);
  holoPlane.layers.set(1);
  wristHoloGroup.add(holoPlane);
  wristHoloGroup.visible = false;
  root.add(wristHoloGroup);

  const wristGlowLight = new THREE.PointLight('#ff1f33', 0, 5, 2);
  scene.add(wristGlowLight);

  return {
    coffeeGroup,
    alleyRipples,
    alleyFogSheets,
    alleyLampLight,
    wristGlowLight,
    wristHoloGroup,
    wristHoloMat,
    wristHoloCanvas,
    wristHoloCtx,
    wristHoloTex,
  };
}
