// "Sketched Fate" — What If Time Froze for 1 Hour Every Day—Only for You?
// 24 fast-paced shots (~1.5-2.5 s per cut) locking strictly to Kokoro narration line times (lines.json).
// Uses the repo's exact Core renderer (normal/depth ink pass, adaptive motion blur, bloom, DOF, ACES grade)
// with our custom MinimalActor 2D stickman/round-head rig in bright amber-yellow hoodie.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { MinimalActor, MinPose } from './actors';
import { ALLEY, BATHROOM, buildEnvs, CLASSROOM, EnvKind, Look, RAIN_STREET, RESTAURANT, ROOFTOP, TRIM } from './looks';
import { buildWorld, FrozenWorld, SET_X, SPOT } from './world';
import linesData from './lines.json';

interface LineTime { i: number; text: string; s: number; e: number; voice: string }
const L = linesData as LineTime[];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const END_TIME = L[L.length - 1].e + 0.55;

export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }

interface Shot {
  id: string;
  a: number;
  b: number;
  look: Look;
  dissolve?: boolean;
  cam: (t: number) => Cam;
  act: (t: number, f: Film) => void;
  hand?: number;
  aperture?: number;
  blur?: number;
  shutterMax?: number;
  grade?: (t: number) => Partial<Grade>;
  holo?: (t: number) => { pos: THREE.Vector3; text: string; glitch?: number; scale?: number } | null;
}

const D = 7 / 30; // snappy 7-frame dissolve only for dramatic transitions

function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic) {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}

function handheld(c: Cam, t: number, k = 1) {
  const d = c.pos.distanceTo(c.tgt);
  const a = 0.0055 * k;
  const yaw = (noise1(t * 2.5, 21) + 0.5 * noise1(t * 5.2, 22)) * a;
  const pitch = (noise1(t * 2.3, 23) + 0.5 * noise1(t * 4.8, 24)) * a * 0.8;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, yaw * d).addScaledVector(u, pitch * d);
  c.roll = (c.roll ?? 0) + noise1(t * 1.4, 25) * 0.0045 * k;
  return c;
}

function impactShake(c: Cam, t: number, t0: number, amp = 0.035, decay = 7.0) {
  if (t < t0) return c;
  const k = Math.exp(-(t - t0) * decay) * amp;
  if (k < 0.001) return c;
  c.roll = (c.roll ?? 0) + Math.sin(t * 78) * k * 0.9;
  c.tgt = c.tgt.clone().add(V(Math.sin(t * 95) * k, Math.cos(t * 83) * k, 0));
  return c;
}

function makeShots(): Shot[] {
  const T = (i: number) => L[i].s;
  const E = (i: number) => L[i].e;
  const glitchTxt = (t: number) => {
    const seq = ['39:??', '4?:01', '88:88', '39:1!', '00:??', '40:00'];
    return seq[Math.floor(t * 11) % seq.length];
  };

  return [
    // ==================== COLD OPEN (0:00) ====================
    {
      id: '00_street_noon_freeze',
      a: 0, b: T(2), look: RAIN_STREET, hand: 0.7, blur: 2,
      cam: (t) => impactShake({
        pos: move(t, 0, T(2), V(1.9, 2.35, 8.6), V(0.55, 1.55, 6.2), easeOutCubic),
        tgt: move(t, 0, T(2), V(0.2, 1.9, -0.5), V(0.15, 1.45, 1.2), easeOutCubic),
        fov: lerp(54, 48, remap(t, 0, T(2))),
      }, t, T(1), 0.04, 5.5),
      act: (t, f) => {
        f.put('you', SPOT.streetHero, { face: t < T(1) ? 'neutral' : 'shock', arms: t < T(1) ? 'walk' : 'up', armsFrom: 'down', armsK: smoothstep(T(1) - 0.1, T(1) + 0.35, t), emanata: t >= T(1) ? 0.85 : 0 });
        f.put('npc1', V(-1.8, 0, 0.9), { face: 'frozen', arms: 'walk', walk: 0.18, frozenTint: 1 });
        f.put('npc2', V(1.9, 0, 0.5), { face: 'frozen', arms: 'phone', frozenTint: 1 });
      },
    },
    {
      id: '01_coffee_cup_low_angle',
      a: T(2), b: T(3), look: RAIN_STREET, hand: 0.8, aperture: 2.2, blur: 2,
      cam: (t) => ({
        pos: move(t, T(2), T(3), V(1.85, 0.36, 4.15), V(1.18, 0.42, 3.35), easeInOutSine),
        tgt: SPOT.coffee.clone().add(V(-0.18, 0.12, -0.1)),
        fov: lerp(46, 40, remap(t, T(2), T(3))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.streetHero, { face: 'shock', arms: 'reach', turn: 0.4, look: 0.6, lookY: 0.7 });
        f.put('npc1', V(-1.9, 0, 0.8), { face: 'frozen', arms: 'walk', walk: 0.18, frozenTint: 1 });
        f.put('npc2', V(2.1, 0, 0.3), { face: 'frozen', arms: 'phone', frozenTint: 1 });
      },
    },
    {
      id: '02_wrist_timer_5959_ecu',
      a: T(3), b: T(4), look: RAIN_STREET, hand: 0.5, aperture: 2.0, shutterMax: 0.3,
      cam: (t) => ({
        pos: move(t, T(3), T(4), V(0.55, 1.44, 4.15), V(0.42, 1.40, 3.65), easeOutCubic),
        tgt: V(0.18, 1.24, 1.6),
        fov: lerp(46, 40, remap(t, T(3), T(4))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.streetHero, { face: 'shock', arms: 'wrist', emanata: 0.6, look: 0.5 });
        f.put('npc2', V(2.0, 0, 0.2), { face: 'frozen', arms: 'phone', frozenTint: 1 });
      },
      holo: (t) => ({ pos: V(0.28, 1.06, 2.05), text: '59:59', scale: 0.88 + 0.04 * Math.sin(t * 6) }),
    },
    {
      id: '03_street_only_for_you',
      a: T(4), b: T(5), look: RAIN_STREET, hand: 0.75, blur: 2,
      cam: (t) => ({
        pos: move(t, T(4), T(5), V(-1.65, 1.05, 4.8), V(1.35, 1.38, 4.6), easeInOutSine),
        tgt: V(0.0, 1.25, 1.5),
        fov: 48,
      }),
      act: (_t, f) => {
        f.put('you', SPOT.streetHero, { face: 'smirk', arms: 'wrist', timerText: '59:59' });
        f.put('npc1', V(-1.9, 0, 0.8), { face: 'frozen', arms: 'walk', walk: 0.18, frozenTint: 1 });
        f.put('npc2', V(2.0, 0, 0.3), { face: 'frozen', arms: 'phone', frozenTint: 1 });
        f.put('npc3', V(-0.9, 0, -1.3), { face: 'frozen', arms: 'sip', frozenTint: 1 });
      },
    },

    // ==================== ACT 1: FUN / WISH ====================
    {
      id: '04_day1_frozen_crowds',
      a: T(5), b: T(6), look: RAIN_STREET, hand: 0.9, blur: 2,
      cam: (t) => {
        const x = lerp(-1.8, 1.8, remap(t, T(5), T(6)));
        return { pos: V(x * 0.85, 1.32, 5.6), tgt: V(x * 0.45, 1.15, 1.2), fov: 50 };
      },
      act: (t, f) => {
        const x = lerp(-1.9, 1.65, remap(t, T(5), T(6)));
        f.put('you', V(x, 0, 1.85), { face: 'happy', arms: 'walk', walk: t * 2.1, turn: 0.35 });
        f.put('npc1', V(-1.35, 0, 0.6), { face: 'frozen', arms: 'walk', walk: 0.3, frozenTint: 1 });
        f.put('npc2', V(0.25, 0, 0.4), { face: 'frozen', arms: 'phone', frozenTint: 1 });
        f.put('npc3', V(1.6, 0, 0.85), { face: 'frozen', arms: 'sip', frozenTint: 1 });
      },
    },
    {
      id: '05_day4_classroom_wide',
      a: T(6), b: T(6) + 1.15, look: CLASSROOM, hand: 0.7, blur: 2,
      cam: (t) => ({
        pos: move(t, T(6), T(6) + 1.15, V(SET_X.class + 2.4, 2.0, 4.7), V(SET_X.class + 1.1, 1.65, 3.3), easeOutCubic),
        tgt: V(SET_X.class - 0.1, 1.35, -1.3),
        fov: 52,
      }),
      act: (_t, f) => {
        f.put('you', SPOT.classHero, { face: 'smirk', arms: 'reach', turn: 0.45 });
        f.put('teacher', V(SET_X.class + 0.9, 0, -1.65), { face: 'frozen', arms: 'up', frozenTint: 1 });
        f.put('npc1', V(SET_X.class - 2.3, 0, 1.65), { face: 'frozen', arms: 'sit', frozenTint: 1 });
      },
    },
    {
      id: '06_day4_grab_answers',
      a: T(6) + 1.15, b: T(7), look: CLASSROOM, hand: 0.8, aperture: 1.8,
      cam: (t) => ({
        pos: move(t, T(6) + 1.15, T(7), V(SET_X.class - 0.35, 1.54, 4.55), V(SET_X.class - 0.15, 1.50, 3.95), easeInOutSine),
        tgt: V(SET_X.class - 0.12, 1.36, -0.45),
        fov: lerp(52, 48, remap(t, T(6) + 1.15, T(7))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.classHero.clone().add(V(0.18, 0, 0.2)), { face: 'smug', arms: 'hold_paper', holdingPaper: true, turn: 0.2 });
        f.put('teacher', V(SET_X.class + 0.78, 0, -1.65), { face: 'frozen', arms: 'up', frozenTint: 1 });
      },
    },
    {
      id: '07_day7_restaurant_wide',
      a: T(7), b: T(7) + 1.15, look: RESTAURANT, hand: 0.6, blur: 2,
      cam: (t) => ({
        pos: move(t, T(7), T(7) + 1.15, V(SET_X.rest + 2.3, 1.9, 4.6), V(SET_X.rest + 1.15, 1.5, 3.3), easeOutCubic),
        tgt: V(SET_X.rest, 1.18, 0.0),
        fov: 50,
      }),
      act: (_t, f) => {
        f.put('you', SPOT.restHero, { face: 'happy', arms: 'eat', holdingFork: true, turn: 0.35 });
        f.put('npc2', V(SET_X.rest + 1.15, 0, -0.25), { face: 'frozen', arms: 'reach', frozenTint: 1 });
      },
    },
    {
      id: '08_day7_restaurant_cu',
      a: T(7) + 1.15, b: T(8), look: RESTAURANT, hand: 0.55, aperture: 1.8,
      cam: (t) => ({
        pos: move(t, T(7) + 1.15, T(8), V(SET_X.rest + 0.15, 1.44, 3.1), V(SET_X.rest - 0.1, 1.4, 2.65), easeInOutSine),
        tgt: V(SET_X.rest - 0.38, 1.24, 0.2),
        fov: 44,
      }),
      act: (_t, f) => {
        f.put('you', SPOT.restHero, { face: 'happy', arms: 'eat', holdingFork: true, turn: 0.2 });
        f.put('npc2', V(SET_X.rest + 1.2, 0, -0.25), { face: 'frozen', arms: 'reach', frozenTint: 1 });
      },
    },
    {
      id: '09_day10_rooftop_epic',
      a: T(8), b: T(9), look: ROOFTOP, hand: 0.5, blur: 2,
      cam: (t) => ({
        pos: move(t, T(8), T(9), V(SET_X.roof + 3.8, 2.25, 6.2), V(SET_X.roof - 1.2, 1.45, 5.2), easeInOutSine),
        tgt: move(t, T(8), T(9), V(SET_X.roof, 1.25, 0.2), V(SET_X.roof + 0.15, 1.65, -2.8), easeInOutSine),
        fov: lerp(54, 48, remap(t, T(8), T(9))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.roofHero, { face: 'smug', arms: 'hips', turn: 0.2 });
      },
    },
    {
      id: '10_untouchable_low',
      a: T(9), b: T(10), look: ROOFTOP, hand: 0.75,
      cam: (t) => ({
        pos: move(t, T(9), T(10), V(SET_X.roof + 1.15, 0.9, 4.6), V(SET_X.roof + 0.65, 1.08, 3.6), easeOutCubic),
        tgt: V(SET_X.roof, 1.42, 1.5),
        fov: lerp(46, 40, remap(t, T(9), T(10))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.roofHero, { face: 'smirk', arms: 'wrist', timerText: '59:59', turn: -0.1 });
      },
    },

    // ==================== ACT 2: TOO MUCH / ESCALATION ====================
    {
      id: '11_day40_bath_intro',
      a: T(10), b: T(11), look: BATHROOM, dissolve: true, hand: 0.65,
      cam: (t) => ({
        pos: move(t, T(10), T(11), V(SET_X.bath - 1.45, 1.68, 3.65), V(SET_X.bath - 0.75, 1.64, 2.7), easeOutCubic),
        tgt: V(SET_X.bath + 0.25, 1.68, -1.7),
        fov: 50,
      }),
      act: (_t, f) => {
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'neutral', arms: 'down', greyHair: 0.85 });
        f.put('you', V(SET_X.bath - 0.65, 0, 1.35), { face: 'neutral', arms: 'down', turn: 0.3 });
      },
    },
    {
      id: '12_day40_mirror_glance',
      a: T(11), b: T(12), look: BATHROOM, hand: 0.7, aperture: 1.8,
      cam: (t) => ({
        pos: move(t, T(11), T(12), V(SET_X.bath + 0.42, 1.82, 1.45), V(SET_X.bath + 0.12, 1.8, 0.65), easeInOutSine),
        tgt: V(SET_X.bath, 1.72, -1.85),
        fov: lerp(46, 40, remap(t, T(11), T(12))),
      }),
      act: (_t, f) => {
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'worried', arms: 'down', greyHair: 1.0 });
      },
    },
    {
      id: '13_grey_hair_shock_ecu',
      a: T(12), b: T(13), look: BATHROOM, hand: 0.9, shutterMax: 0.25,
      cam: (t) => impactShake({
        pos: move(t, T(12), T(13), V(SET_X.bath, 1.82, 0.85), V(SET_X.bath, 1.82, 0.32), easeOutCubic),
        tgt: V(SET_X.bath, 1.72, -1.85),
        fov: lerp(44, 38, remap(t, T(12), T(13))),
      }, t, T(12), 0.03, 6.0),
      act: (_t, f) => {
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'shock', arms: 'up', greyHair: 1.0, emanata: 0.9 });
      },
    },
    {
      id: '14_ages_your_body',
      a: T(13), b: T(14), look: BATHROOM, hand: 0.8,
      cam: (t) => ({
        pos: move(t, T(13), T(14), V(SET_X.bath - 0.15, 1.78, 0.4), V(SET_X.bath - 0.85, 1.68, 1.7), easeInOutSine),
        tgt: V(SET_X.bath, 1.68, -1.85),
        fov: lerp(40, 48, remap(t, T(13), T(14))),
      }),
      act: (_t, f) => {
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'worried', arms: 'wrist', greyHair: 1.0, timerText: '40:12', timerGlitch: 0.25 });
        f.put('you', V(SET_X.bath + 1.05, 0, 0.7), { face: 'worried', arms: 'down', greyHair: 0.8, lean: -0.05 });
      },
    },
    {
      id: '15_forty_stolen_hours',
      a: T(14), b: T(15), look: BATHROOM, hand: 0.75, aperture: 2.0,
      cam: (t) => ({
        pos: move(t, T(14), T(15), V(SET_X.bath + 0.65, 1.78, 1.05), V(SET_X.bath + 0.28, 1.78, 0.42), easeInOutSine),
        tgt: V(SET_X.bath, 1.74, -1.85),
        fov: 40,
      }),
      act: (_t, f) => {
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'worried', arms: 'down', greyHair: 1.0 });
      },
    },
    {
      id: '16_timer_glitch_ecu',
      a: T(15), b: T(16), look: BATHROOM, hand: 1.3, shutterMax: 0.35,
      cam: (t) => impactShake({
        pos: move(t, T(15), T(16), V(SET_X.bath + 0.42, 1.56, 1.35), V(SET_X.bath + 0.25, 1.54, 0.85), easeOutCubic),
        tgt: V(SET_X.bath + 0.08, 1.52, -1.6),
        fov: lerp(46, 40, remap(t, T(15), T(16))),
      }, t, T(15) + 0.35, 0.045, 5.5),
      act: (_t, f) => {
        // Hide duplicate mini 2D timer so only the sharp glitching holo timer shows!
        f.put('mirrorYou', V(SET_X.bath, 0.42, -1.85), { face: 'shock', arms: 'wrist', greyHair: 1.0 });
      },
      holo: (t) => ({
        pos: V(SET_X.bath + 0.16, 1.5, -1.15),
        text: glitchTxt(t),
        glitch: 0.95,
        scale: 1.02 + Math.sin(t * 40) * 0.05,
      }),
      grade: (t) => ({ flash: Math.max(0, Math.sin(t * 36) * 0.14 - 0.08) }),
    },

    // ==================== ACT 3: DARK TWIST / CLIFFHANGER ====================
    {
      id: '17_day41_alley_1204',
      a: T(16), b: T(17), look: ALLEY, dissolve: true, hand: 0.6, blur: 2,
      cam: (t) => ({
        pos: move(t, T(16), T(17), V(SET_X.alley + 0.55, 3.3, 7.4), V(SET_X.alley + 0.15, 1.65, 5.2), easeOutCubic),
        tgt: V(SET_X.alley, 1.6, -4.8),
        fov: lerp(54, 48, remap(t, T(16), T(17))),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.alleyHero, { face: 'worried', arms: 'down', greyHair: 0.85 });
      },
    },
    {
      id: '18_city_dead_still',
      a: T(17), b: T(18), look: ALLEY, hand: 0.7,
      cam: (t) => ({
        pos: move(t, T(17), T(18), V(SET_X.alley - 1.45, 1.45, 5.2), V(SET_X.alley + 1.15, 1.4, 4.9), easeInOutSine),
        tgt: V(SET_X.alley, 1.32, 1.8),
        fov: 46,
      }),
      act: (_t, f) => {
        f.put('you', SPOT.alleyHero, { face: 'worried', arms: 'wrist', timerText: '55:42', greyHair: 0.85, look: -0.6 });
      },
    },
    {
      id: '19_alley_footstep_ripples',
      a: T(18), b: T(20), look: ALLEY, hand: 0.85,
      cam: (t) => ({
        pos: move(t, T(18), T(20), V(SET_X.alley - 0.55, 0.92, 2.2), V(SET_X.alley - 0.2, 0.72, 0.4), easeInOutSine),
        tgt: V(SET_X.alley, 0.62, -4.5),
        fov: lerp(50, 42, remap(t, T(18), T(20))),
      }),
      act: (t, f) => {
        // Animate concentric wet puddle ripples synced with echoing footsteps!
        f.world.alleyRipples.forEach((rm, i) => {
          const period = 0.65;
          const phase = ((t - T(19) - i * 0.22) % period + period) % period;
          const active = t >= T(18) + 0.4;
          const s = 0.6 + phase * 3.8;
          rm.scale.set(s, s, 1);
          (rm.material as THREE.MeshBasicMaterial).opacity = active ? Math.max(0, (1 - phase / period) * 0.75) : 0;
        });
        const z = lerp(-7.8, -5.8, remap(t, T(18), T(20)));
        f.put('sil', V(SET_X.alley, 0, z), { face: 'silhouette', arms: 'walk', walk: t * 0.7 });
      },
    },
    {
      id: '20_silhouette_steps_out',
      a: T(20), b: T(21), look: ALLEY, hand: 0.8, blur: 2,
      cam: (t) => impactShake({
        pos: move(t, T(20), T(21), V(SET_X.alley + 0.25, 1.32, 0.65), V(SET_X.alley + 0.08, 1.38, -0.45), easeOutCubic),
        tgt: V(SET_X.alley, 1.35, -4.0),
        fov: lerp(48, 42, remap(t, T(20), T(21))),
      }, t, T(20) + 0.12, 0.04, 4.5),
      act: (t, f) => {
        const z = lerp(-5.6, -3.5, remap(t, T(20), T(21)));
        f.put('sil', V(SET_X.alley, 0, z), { face: 'silhouette', arms: 'silhouette_step', walk: t * 0.65, timerText: '00:42:10' });
      },
    },
    {
      id: '21_silhouette_timer_004210_ecu',
      a: T(21), b: T(22), look: ALLEY, hand: 0.55, aperture: 1.8, shutterMax: 0.3,
      cam: (t) => ({
        pos: move(t, T(21), T(22), V(SET_X.alley + 0.16, 1.50, -0.35), V(SET_X.alley + 0.10, 1.48, -0.82), easeOutCubic),
        tgt: V(SET_X.alley + 0.06, 1.42, -3.4),
        fov: lerp(48, 42, remap(t, T(21), T(22))),
      }),
      act: (_t, f) => {
        f.put('sil', V(SET_X.alley, 0, -3.4), { face: 'silhouette', arms: 'silhouette_step' });
      },
      holo: (t) => ({
        pos: V(SET_X.alley + 0.16, 1.15, -2.75),
        text: '00:42:10',
        scale: 0.96 + 0.03 * Math.sin(t * 9),
      }),
    },
    {
      id: '22_silhouette_whisper_cu',
      a: T(22), b: T(23), look: ALLEY, hand: 0.35, aperture: 2.2,
      cam: (t) => ({
        pos: move(t, T(22), T(23), V(SET_X.alley - 0.08, 1.56, -0.85), V(SET_X.alley, 1.58, -1.45), easeInOutSine),
        tgt: V(SET_X.alley, 1.52, -3.4),
        fov: lerp(42, 34, remap(t, T(22), T(23))),
      }),
      act: (_t, f) => {
        f.put('sil', V(SET_X.alley, 0, -3.4), { face: 'silhouette', arms: 'silhouette_step', timerText: '00:42:10' });
      },
      grade: (t) => ({ sat: 1.32, contrast: 1.15, exposure: lerp(1.06, 1.16, remap(t, T(22), E(22))) }),
    },

    // ==================== OUTRO COMMENT BAIT ====================
    {
      id: '23_outro_question_hook',
      a: T(23), b: END_TIME, look: RAIN_STREET, hand: 0.75, blur: 2,
      cam: (t) => ({
        pos: move(t, T(23), END_TIME, V(-0.65, 1.32, 4.2), V(1.1, 1.9, 6.4), easeOutCubic),
        tgt: move(t, T(23), END_TIME, V(0.0, 1.36, 1.5), V(0.0, 1.45, 1.4), easeOutCubic),
        fov: lerp(44, 50, remap(t, T(23), END_TIME)),
      }),
      act: (_t, f) => {
        f.put('you', SPOT.streetHero, { face: 'shock', arms: 'wrist', timerText: '59:59', emanata: 0.55 });
        f.put('npc1', V(-1.8, 0, 0.8), { face: 'frozen', arms: 'walk', walk: 0.18, frozenTint: 1 });
        f.put('npc2', V(1.9, 0, 0.4), { face: 'frozen', arms: 'phone', frozenTint: 1 });
        f.put('sil', V(0.0, 0, -4.8), { face: 'silhouette', arms: 'down' });
      },
    },
  ];
}

function blendObj(a: object, b: object, k: number): object {
  const A = a as Record<string, unknown>;
  const B = b as Record<string, unknown>;
  const o: Record<string, unknown> = { ...(k < 0.5 ? A : B) };
  for (const key of Object.keys(B)) {
    const x = A[key];
    const y = B[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (Array.isArray(x) && Array.isArray(y) && key !== 'shadow') o[key] = y.map((v: number, i: number) => lerp(x[i] as number, v, k));
    else if (typeof x === 'string' && typeof y === 'string' && /^#[0-9a-f]{6}$/i.test(x) && /^#[0-9a-f]{6}$/i.test(y)) o[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3) o[key] = x.clone().lerp(y, k).normalize();
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !(x instanceof THREE.Vector3)) o[key] = blendObj(x, y, k);
  }
  return o;
}

type Who = 'you' | 'mirrorYou' | 'sil' | 'npc1' | 'npc2' | 'npc3' | 'teacher';

export class Film {
  core: Core;
  scene = new THREE.Scene();
  world: FrozenWorld;
  sky = new Sky();
  cast: Record<Who, MinimalActor>;
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  fog = new THREE.FogExp2('#000000', 0.01);
  env: Record<EnvKind, THREE.Texture>;
  readonly shots: Shot[];
  private placed = new Set<Who>();
  private redraw = true;
  private curT = 0;
  private lastHolo = '';
  private lastShadowKey = '';
  private probeCams = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()];

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    return new Film(canvas, o);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    this.core = new Core(canvas, o);
    this.shots = makeShots();
    this.env = buildEnvs(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0005;
    this.key.shadow.normalBias = 0.03;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 110;
    this.sky.mat.uniforms.uMoonDir.value.copy(V(-0.22, 0.34, -0.92).normalize());

    this.world = buildWorld(s);

    // STRICT SKETCHED FATE CAST:
    // Protagonist ("YOU"): bright amber-yellow hoodie popping against dark moody 3D sets
    this.cast = {
      you: new MinimalActor({ hoodie: '#ffb81c', hoodieShade: '#d98c00', isHoodie: true, height: 1.66, seed: 1 }),
      mirrorYou: new MinimalActor({ hoodie: '#ffb81c', hoodieShade: '#d98c00', isHoodie: true, height: 1.66, seed: 1 }),
      sil: new MinimalActor({ hoodie: '#090912', hoodieShade: '#05050a', outlineColor: '#485b92', isSilhouette: true, height: 1.82, seed: 9 }),
      npc1: new MinimalActor({ hoodie: '#4b556e', hoodieShade: '#363f54', isCoat: true, headColor: '#d8e0ef', height: 1.64, seed: 2 }),
      npc2: new MinimalActor({ hoodie: '#596075', hoodieShade: '#424758', isCoat: true, headColor: '#d4dce9', height: 1.60, seed: 3 }),
      npc3: new MinimalActor({ hoodie: '#3f5066', hoodieShade: '#2e3c4d', isCoat: true, headColor: '#d5dfed', height: 1.68, seed: 4 }),
      teacher: new MinimalActor({ hoodie: '#45605c', hoodieShade: '#314542', isCoat: true, headColor: '#dce3e0', height: 1.70, seed: 5 }),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s);
  }

  put(who: Who, p: THREE.Vector3, pose: MinPose, flip = false) {
    const a = this.cast[who];
    a.place(p.x, p.y, p.z, this.core.camera, flip);
    if (this.redraw) {
      const frozen = who.startsWith('npc') || who === 'teacher';
      a.draw(frozen ? pose : this.alive(who, pose));
    }
    this.placed.add(who);
  }

  private alive(who: Who, pose: MinPose): MinPose {
    const T = this.curT;
    const ph = who === 'sil' ? 4.2 : 1.3;
    const slow = who === 'sil' ? 0.55 : 1.0;
    return {
      ...pose,
      tilt: (pose.tilt ?? 0) + 0.032 * Math.sin(T * 1.5 * slow + ph),
      lean: (pose.lean ?? 0) + 0.015 * Math.sin(T * 1.1 * slow + ph),
      bob: (pose.bob ?? 0) + 2.2 * Math.sin(T * 2.2 * slow + ph),
      blink: pose.blink || (who !== 'sil' && pose.face !== 'shock' && (T + ph) % 3.1 < 0.09),
    };
  }

  private updateHolo(cfg: { pos: THREE.Vector3; text: string; glitch?: number; scale?: number } | null) {
    const w = this.world;
    if (!cfg) {
      w.wristHoloGroup.visible = false;
      w.wristGlowLight.intensity = 0;
      return;
    }
    w.wristHoloGroup.visible = true;
    w.wristHoloGroup.position.copy(cfg.pos);
    w.wristHoloGroup.lookAt(this.core.camera.position);
    const s = cfg.scale ?? 0.72;
    w.wristHoloGroup.scale.set(s, s, s);
    w.wristGlowLight.position.copy(cfg.pos).add(V(0, 0, 0.2));
    w.wristGlowLight.intensity = 8.5;

    const g = cfg.glitch ?? 0;
    const key = `${cfg.text}_${g.toFixed(1)}_${Math.floor(this.curT * 12)}`;
    if (key === this.lastHolo) return;
    this.lastHolo = key;

    const c = w.wristHoloCtx;
    const cw = w.wristHoloCanvas.width;
    const ch = w.wristHoloCanvas.height;
    c.clearRect(0, 0, cw, ch);

    // Vivid glowing red backdrop aura that fades 100% smoothly to zero before touching canvas edge!
    c.save();
    c.translate(cw / 2, ch / 2);
    c.scale(1.0, 0.42);
    const grad = c.createRadialGradient(0, 0, 24, 0, 0, cw * 0.46);
    grad.addColorStop(0, 'rgba(255,20,38,0.68)');
    grad.addColorStop(0.55, 'rgba(255,10,24,0.20)');
    grad.addColorStop(1, 'rgba(255,0,20,0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, cw * 0.46, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Sleek dark holographic bezel pill with generous padding so glow never clips to a rectangle edge
    c.fillStyle = 'rgba(14,2,6,0.92)';
    c.strokeStyle = '#ff293b';
    c.lineWidth = 10;
    c.beginPath();
    c.roundRect(110, 74, cw - 220, ch - 148, 34);
    c.fill();
    c.stroke();

    // Digital text with chromatic glitch bars when glitching!
    c.font = '900 104px Inter';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (g > 0.2) {
      const dx = Math.sin(this.curT * 95) * 12 * g;
      c.fillStyle = 'rgba(0,255,255,0.72)';
      c.fillText(cfg.text, cw / 2 - dx, ch / 2 + 4);
      c.fillStyle = 'rgba(255,0,80,0.65)';
      c.fillText(cfg.text, cw / 2 + dx, ch / 2 - 4);
      c.fillStyle = 'rgba(255,255,255,0.5)';
      c.fillRect(126, ch * 0.38 + (Math.sin(this.curT * 50) * 24), cw - 252, 8);
    }
    c.fillStyle = '#ff3648';
    c.fillText(cfg.text, cw / 2, ch / 2 + 4);
    w.wristHoloTex.needsUpdate = true;
  }

  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const S = this.shots;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const inD = s.dissolve ? D / 2 : 0;
      const outD = S[i + 1]?.dissolve ? D / 2 : 0;
      if (t < s.a - inD || t >= s.b + outD) continue;
      let w = 1;
      if (inD > 0 && t < s.a + inD) w = remap(t, s.a - inD, s.a + inD);
      if (outD > 0 && t > s.b - outD) w = Math.min(w, 1 - remap(t, s.b - outD, s.b + outD));
      if (w > 0.001) out.push([s, w]);
    }
    if (!out.length) out.push([S[S.length - 1], 1]);
    return out;
  }

  private setLook(look: Look, cam: Cam) {
    const s = this.scene;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    s.environment = this.env[look.envKind];
    s.environmentIntensity = look.env;
    this.key.color.set(look.keyColor);
    this.key.intensity = look.key;
    const [cx, cz, half] = look.shadow;
    this.key.target.position.set(cx, 0, cz);
    this.key.position.set(cx, 0, cz).addScaledVector(look.keyDir, 50);
    const sc = this.key.shadow.camera;
    if (sc.right !== half) {
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.updateProjectionMatrix();
    }
    this.fog.color.set(look.fog);
    this.fog.density = look.fogDensity;
    const u = this.sky.mat.uniforms;
    const k = look.sky;
    u.uTop.value.set(k.top);
    u.uHorizon.value.set(k.horizon);
    u.uBottom.value.set(k.bottom);
    u.uCloudCol.value.set(k.cloudCol);
    [u.uClouds.value, u.uStars.value, u.uMoon.value, u.uBands.value, u.uRanges.value] = [k.clouds, k.stars, k.moon, k.bands, 0];
    this.sky.mesh.position.copy(cam.pos);

    for (const [name, a] of Object.entries(this.cast)) {
      const tint = (a.colorMat.uniforms.uTint.value as THREE.Color);
      if (name === 'sil') {
        tint.setRGB(1, 1, 1);
        (a.colorMat.uniforms.uRim.value as THREE.Color).set('#6b88cc');
      } else if (name.startsWith('npc') || name === 'teacher') {
        tint.setRGB(look.tint[0] * 0.80, look.tint[1] * 0.86, look.tint[2] * 1.0);
        (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0);
      } else {
        // Keep protagonist head crisp & readable (zero bloom blowout!) while amber hoodie glows warm!
        tint.setRGB(look.tint[0] * 0.90, look.tint[1] * 0.88, look.tint[2] * 0.84);
        (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0);
      }
    }
  }

  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    if (c.roll) q.rotateZ(c.roll);
    q.updateMatrixWorld();
  }

  private shutterPx(shot: Shot, t0: number, t1: number) {
    const { W: w, H } = this.core;
    const [a, b] = this.probeCams;
    for (const [q, tt] of [[a, t0], [b, t1]] as [THREE.PerspectiveCamera, number][]) {
      q.aspect = w / H;
      this.aim(q, handheld(shot.cam(tt), tt, shot.hand ?? 1));
    }
    let px = 0;
    for (const nx of [-0.7, 0, 0.7])
      for (const ny of [-0.7, 0, 0.7])
        for (const d of [2.5, 6, 14]) {
          const v = V(nx, ny, 0.5).unproject(a).sub(a.position).normalize().multiplyScalar(d).add(a.position);
          const p0 = v.clone().project(a);
          const p1 = v.clone().project(b);
          if (Math.abs(p1.z) <= 1) px = Math.max(px, Math.hypot(((p1.x - p0.x) * w) / 2, ((p1.y - p0.y) * H) / 2));
        }
    return px;
  }

  private renderShot(shot: Shot, t: number, weight: number) {
    const cam = handheld(shot.cam(t), t, shot.hand ?? 1);
    this.aim(this.core.camera, cam);
    this.placed.clear();
    this.curT = t;
    // Animate subtle drifting alley fog sheets
    this.world.alleyFogSheets.forEach((fm, idx) => {
      fm.position.x = SET_X.alley + Math.sin(t * 0.4 + idx * 1.9) * 0.65;
    });
    // Subtle flickering overhead alley lamp during Day 41 climax!
    this.world.alleyLampLight.intensity = 28 + Math.sin(t * 17) * 3.5 + (Math.sin(t * 31) > 0.92 ? -10 : 0);

    // Reset puddle ripples unless current shot animates them
    if (!shot.id.includes('ripple')) {
      this.world.alleyRipples.forEach((rm) => {
        (rm.material as THREE.MeshBasicMaterial).opacity = 0;
      });
    }

    shot.act(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.updateHolo(shot.holo ? shot.holo(t) : null);
    this.sky.mat.uniforms.uTime.value = t * 0.0; // sky clouds frozen in time!
    this.setLook(shot.look, cam);
    this.scene.updateMatrixWorld();
    const shKey = `${shot.look.shadow.join(',')}_${shot.id.slice(0, 2)}`;
    const needShadow = shKey !== this.lastShadowKey;
    if (needShadow) this.lastShadowKey = shKey;
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(shot.look.clear),
      ink: shot.look.ink,
      inkFar: 60,
      bloom: shot.look.bloom,
      bloomThreshold: shot.look.bloomThreshold,
      focus: cam.pos.distanceTo(cam.tgt),
      aperture: shot.aperture ?? 0,
      updateShadow: needShadow,
    });
  }

  frame(t: number, fps: number, quality: number) {
    const shots = this.shotsAt(t);
    const two = shots.length === 2;
    this.core.begin();
    shots.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      let n = quality > 0 ? shot.blur ?? 2 : 1;
      const fast = quality > 0 ? smoothstep(25, 70, this.shutterPx(shot, t - 0.5 / fps, t + 0.5 / fps)) : 0;
      const shutter = Math.min(shot.shutterMax ?? 1, lerp(0.15, 0.3, fast)) / fps;
      if (n > 1) n = Math.max(n, Math.min(8, Math.ceil(this.shutterPx(shot, t - shutter / 2, t + shutter / 2) / 9)));
      for (let s = 0; s < n; s++) {
        this.redraw = s === 0;
        this.renderShot(shot, n > 1 ? t + ((s + 0.5) / n - 0.5) * shutter : t, (two ? 1 : w) / n);
      }
    });
    this.core.setLayer(0);
    const gradeOf = (s0: Shot): Grade => {
      const g: Grade = { ...DEFAULT_GRADE, ...s0.look.grade, ...(s0.grade ? s0.grade(t) : {}) };
      for (const k of ['exposure', 'gamma', 'lift', 'contrast', 'sat'] as const) g[k] = (g[k] ?? 1) * (TRIM[k] ?? 1);
      return g;
    };
    if (two) {
      const [[s0, w0], [s1, w1]] = shots;
      this.core.finish(gradeOf(s0), gradeOf(s1), w1 / Math.max(1e-6, w0 + w1));
    } else this.core.finish(gradeOf(shots[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
