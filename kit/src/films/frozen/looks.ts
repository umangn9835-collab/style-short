// Distinct moody cinematic Looks for "Sketched Fate" — Time Froze for 1 Hour.
// Lifted plum/indigo blacks keep dark scenes readable on mobile screens while letting the
// bright amber-yellow hoodie protagonist and glowing red wrist timer POP unmistakably.
import * as THREE from 'three';
import { Grade } from '../../engine/core';

export type EnvKind = 'rain' | 'warm' | 'rooftop' | 'bath' | 'alley';

export interface SkyLook {
  top: string;
  horizon: string;
  bottom: string;
  clouds: number;
  cloudCol: string;
  stars: number;
  moon: number;
  bands: number;
}

export interface Look {
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  envKind: EnvKind;
  env: number;
  key: number;
  keyColor: string;
  keyDir: THREE.Vector3;
  fog: string;
  fogDensity: number;
  clear: string;
  tint: [number, number, number];
  ink: number;
  bloom: number;
  bloomThreshold: number;
  grade: Partial<Grade>;
  shadow: [number, number, number];
  sky: SkyLook;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();

export const RAIN_STREET: Look = {
  hemiSky: '#6b86d6',
  hemiGround: '#2f2948',
  hemi: 0.95,
  envKind: 'rain',
  env: 0.82,
  key: 1.5,
  keyColor: '#bcd0ff',
  keyDir: V(-0.4, 0.72, 0.56),
  fog: '#213163',
  fogDensity: 0.020,
  clear: '#192652',
  tint: [0.84, 0.86, 0.92],
  ink: 0.94,
  bloom: 0.28,
  bloomThreshold: 1.24,
  grade: { exposure: 1.02, lift: 0.08, gain: 0.96, sat: 1.26, contrast: 1.07, gamma: 0.94, liftTint: [0.88, 0.90, 1.18] },
  shadow: [0, 0, 18],
  sky: { top: '#0e1a4a', horizon: '#3652a8', bottom: '#213163', clouds: 0.35, cloudCol: '#384c8f', stars: 0.4, moon: 0.0, bands: 0.4 },
};

export const CLASSROOM: Look = {
  hemiSky: '#ffd9ad',
  hemiGround: '#4a382e',
  hemi: 0.86,
  envKind: 'warm',
  env: 0.62,
  key: 1.95,
  keyColor: '#ffe2b0',
  keyDir: V(0.75, 0.58, 0.32),
  fog: '#3d3030',
  fogDensity: 0.015,
  clear: '#2e2226',
  tint: [0.86, 0.84, 0.80],
  ink: 0.92,
  bloom: 0.22,
  bloomThreshold: 1.32,
  grade: { exposure: 1.0, lift: 0.09, gain: 0.95, sat: 1.14, contrast: 1.04, gamma: 0.92, liftTint: [1.02, 0.92, 1.06] },
  shadow: [60, 0, 10],
  sky: { top: '#4a6ea8', horizon: '#d6a87e', bottom: '#7a5a4e', clouds: 0.3, cloudCol: '#fff0d8', stars: 0, moon: 0, bands: 0 },
};

export const RESTAURANT: Look = {
  hemiSky: '#8c4c48',
  hemiGround: '#291518',
  hemi: 0.62,
  envKind: 'warm',
  env: 0.55,
  key: 1.1,
  keyColor: '#ffd4a0',
  keyDir: V(-0.3, 0.82, 0.5),
  fog: '#2c1722',
  fogDensity: 0.022,
  clear: '#211018',
  tint: [0.88, 0.82, 0.76],
  ink: 0.94,
  bloom: 0.30,
  bloomThreshold: 1.24,
  grade: { exposure: 1.06, lift: 0.088, gain: 0.96, sat: 1.18, contrast: 1.06, gamma: 0.92, liftTint: [1.08, 0.84, 1.04] },
  shadow: [120, 0, 9],
  sky: { top: '#181020', horizon: '#3a1a28', bottom: '#211018', clouds: 0, cloudCol: '#000000', stars: 0, moon: 0, bands: 0 },
};

export const ROOFTOP: Look = {
  hemiSky: '#4e6cd8',
  hemiGround: '#282040',
  hemi: 0.82,
  envKind: 'rooftop',
  env: 0.82,
  key: 1.45,
  keyColor: '#c2d0ff',
  keyDir: V(-0.25, 0.45, -0.85),
  fog: '#1c2a5e',
  fogDensity: 0.008,
  clear: '#121d48',
  tint: [0.82, 0.84, 0.92],
  ink: 0.92,
  bloom: 0.32,
  bloomThreshold: 1.25,
  grade: { exposure: 1.04, lift: 0.075, gain: 0.96, sat: 1.28, contrast: 1.07, gamma: 0.94, liftTint: [0.85, 0.88, 1.22] },
  shadow: [180, 0, 14],
  sky: { top: '#0b143b', horizon: '#324a9c', bottom: '#1c2a5e', clouds: 0.25, cloudCol: '#3d51a6', stars: 1.0, moon: 1.0, bands: 0.5 },
};

export const BATHROOM: Look = {
  hemiSky: '#88adc8',
  hemiGround: '#232838',
  hemi: 0.8,
  envKind: 'bath',
  env: 0.64,
  key: 1.2,
  keyColor: '#ffe7c4',
  keyDir: V(0.15, 0.82, 0.55),
  fog: '#1e2c3e',
  fogDensity: 0.022,
  clear: '#152030',
  tint: [0.84, 0.86, 0.90],
  ink: 0.95,
  bloom: 0.26,
  bloomThreshold: 1.24,
  grade: { exposure: 1.02, lift: 0.08, gain: 0.96, sat: 1.15, contrast: 1.08, gamma: 0.93, liftTint: [0.88, 0.96, 1.12] },
  shadow: [240, 0, 8],
  sky: { top: '#111b2a', horizon: '#24344c', bottom: '#152030', clouds: 0, cloudCol: '#000000', stars: 0, moon: 0, bands: 0 },
};

export const ALLEY: Look = {
  hemiSky: '#46529a',
  hemiGround: '#1a1526',
  hemi: 0.62,
  envKind: 'alley',
  env: 0.55,
  key: 1.05,
  keyColor: '#9fb4ff',
  keyDir: V(0.15, 0.55, -0.82),
  fog: '#141730',
  fogDensity: 0.044,
  clear: '#0c0e1e',
  tint: [0.80, 0.82, 0.92],
  ink: 0.96,
  bloom: 0.36,
  bloomThreshold: 1.18,
  grade: { exposure: 1.08, lift: 0.075, gain: 0.97, sat: 1.25, contrast: 1.12, gamma: 0.94, liftTint: [0.84, 0.86, 1.22] },
  shadow: [300, 0, 14],
  sky: { top: '#060818', horizon: '#1c244f', bottom: '#0e1124', clouds: 0.2, cloudCol: '#1f2854', stars: 0.6, moon: 0.4, bands: 0.3 },
};

export const TRIM: Partial<Grade> = {
  exposure: 1.06,
  gamma: 0.95,
  lift: 1.0,
  contrast: 1.04,
  sat: 1.06,
};

export function buildEnvs(renderer: THREE.WebGLRenderer): Record<EnvKind, THREE.Texture> {
  const make = (top: string, hor: string, gnd: string, glows: [THREE.Vector3, string, number, number][]) => {
    const s = new THREE.Scene();
    const dome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(hor) }, uGnd: { value: new THREE.Color(gnd) } },
      vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `uniform vec3 uTop,uHor,uGnd; varying vec3 vD;
        void main(){ float y=normalize(vD).y;
        vec3 c=y>0.0?mix(uHor,uTop,pow(y,0.55)):mix(uHor,uGnd,smoothstep(0.0,0.14,-y));
        gl_FragColor=vec4(c,1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), dome));
    for (const [dir, col, sz, intensity] of glows) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(sz, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(intensity) }));
      m.position.copy(dir).setLength(40);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.03).texture;
    pm.dispose();
    return tex;
  };
  return {
    rain: make('#122258', '#3e5cb0', '#181c36', [[V(-0.4, 0.7, 0.6), '#d2dcff', 3, 2.8], [V(0.8, 0.25, 0.3), '#ffc266', 2.5, 1.8]]),
    warm: make('#4a2d24', '#8e5a38', '#241816', [[V(0, 0.7, 0.2), '#ffbe78', 5, 2.6], [V(0.8, 0.3, 0.3), '#ffd8a0', 3.5, 1.8]]),
    rooftop: make('#0c1744', '#3955aa', '#1a2040', [[V(-0.25, 0.45, -0.85), '#dce4ff', 3, 3.0], [V(0.7, 0.1, -0.4), '#ffbe66', 3, 1.6]]),
    bath: make('#1a2b42', '#4a6a8c', '#1c222e', [[V(0, 0.7, 0.6), '#fff0d4', 4, 2.4]]),
    alley: make('#080b1f', '#1f2854', '#10101e', [[V(0.2, 0.6, -0.8), '#9fb6ff', 2.5, 2.0], [V(-0.5, 0.4, -0.5), '#ff3b4a', 2.0, 1.4]]),
  };
}
