import React, { useEffect, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import timing from './timing.json';
import { HeroRig } from './HeroRig';
import { SilhouetteRig } from './SilhouetteRig';
import {
  AlleyMist,
  AnswersPaperProp,
  CinematicBg,
  CoffeeCupProp,
  FrozenDust,
  FrozenRain,
  PuddleRipples,
  WristTimer,
} from './SceneLayers';
import { SafeCaptions, SafeTopBadge, WordItem } from './SafeHud';

// Pure 2D — ZERO Three.js, ZERO WebGL, ZERO SwiftShader, ZERO SVG turbulence/displacement filters.

interface LineTiming {
  i: number;
  id: string;
  act: string;
  tts: string;
  text: string;
  s: number;
  e: number;
  pauseAfter: number;
  voice: string;
  whisper: boolean;
}

const LINES = timing.lines as LineTiming[];
const WORDS = timing.words as WordItem[];
const MOUTH_ENV = timing.mouthEnv as number[];
export const FROZEN2D_FRAMES = timing.frames;
export const FROZEN2D_DURATION = timing.duration;

const BY_ID: Record<string, LineTiming> = Object.fromEntries(LINES.map((l) => [l.id, l]));

let fontPromise: Promise<void> | null = null;
function ensureFonts(): Promise<void> {
  if (!fontPromise) {
    const faces = [
      new FontFace('Inter', `url(${staticFile('fonts/Inter-Bold.ttf')}) format('truetype')`, { weight: '700' }),
      new FontFace('Inter', `url(${staticFile('fonts/Inter-Black.ttf')}) format('truetype')`, { weight: '900' }),
    ];
    fontPromise = Promise.all(faces.map((f) => f.load())).then((loaded) => {
      for (const ff of loaded) (document.fonts as unknown as { add: (x: FontFace) => void }).add(ff);
    });
  }
  return fontPromise;
}

// ------------------------------------------------------------------ 22-Cut Viral Shot List
interface ShotDef {
  id: string;
  s: number;
  e: number;
}

function buildShots(): ShotDef[] {
  const S = (id: string) => BY_ID[id].s;
  const end = FROZEN2D_DURATION;
  return [
    { id: 'c01_street_snap',       s: 0,                e: S('co_2') },
    { id: 'c02_street_freeze',     s: S('co_2'),        e: S('co_3') },
    { id: 'c03_coffee_ecu',        s: S('co_3'),        e: S('co_4') },
    { id: 'c04_hero_wrist',        s: S('co_4'),        e: S('co_5') },
    { id: 'c05_hero_power',        s: S('co_5'),        e: S('a1_1') },
    { id: 'c06_street_stride',     s: S('a1_1'),        e: S('a1_2') },
    { id: 'c07_classroom_wide',    s: S('a1_2'),        e: S('a1_2') + 1.35 },
    { id: 'c08_classroom_peek',    s: S('a1_2') + 1.35, e: S('a1_3') },
    { id: 'c09_restaurant_wide',   s: S('a1_3'),        e: S('a1_3') + 1.25 },
    { id: 'c10_restaurant_hero',   s: S('a1_3') + 1.25, e: S('a1_4') },
    { id: 'c11_rooftop_wide',      s: S('a1_4'),        e: S('a1_4') + 1.25 },
    { id: 'c12_rooftop_hero',      s: S('a1_4') + 1.25, e: S('a1_5') },
    { id: 'c13_rooftop_tight',     s: S('a1_5'),        e: S('a2_1') },
    { id: 'c14_bath_establish',    s: S('a2_1'),        e: S('a2_2') },
    { id: 'c15_mirror_day40',      s: S('a2_2'),        e: S('a2_4') },
    { id: 'c16_mirror_tight',      s: S('a2_4'),        e: S('a2_5') },
    { id: 'c17_timer_glitch',      s: S('a2_5'),        e: S('a3_1') },
    { id: 'c18_alley_still',       s: S('a3_1'),        e: S('a3_3') },
    { id: 'c19_alley_ripple',      s: S('a3_3'),        e: S('a3_4') },
    { id: 'c20_alley_silhouette',  s: S('a3_4'),        e: S('a3_5') },
    { id: 'c21_twist_004210',      s: S('a3_5'),        e: S('out_1') },
    { id: 'c22_outro_hook',        s: S('out_1'),       e: end },
  ];
}

const SHOTS = buildShots();

// Bathroom mirror exact perspective inner-glass quad (measured directly from bg_bathroom.png)
const MIRROR_CLIP = 'polygon(26.6% 24.4%, 88.3% 17.1%, 88.3% 55.6%, 26.6% 53.6%)';

/** Crisp wooden foreground desk edge for classroom sneaky peek */
const ClassroomDeskEdge: React.FC = () => (
  <svg
    width={1080}
    height={360}
    viewBox="0 0 1080 360"
    style={{ position: 'absolute', bottom: 0, left: 0, right: 0, pointerEvents: 'none' }}
  >
    <path d="M -20 76 L 1100 44 L 1100 360 L -20 360 Z" fill="#6F4A2B" stroke="#141418" strokeWidth={8} />
    <path d="M -20 76 L 1100 44 L 1100 112 L -20 148 Z" fill="#9A6B40" stroke="#141418" strokeWidth={8} />
    <path d="M -20 148 L 1100 112 L 1100 134 L -20 174 Z" fill="#4A2E1A" />
    <rect x={68} y={32} width={220} height={74} rx={6} fill="#F2ECE0" stroke="#141418" strokeWidth={6} transform="rotate(-3 178 68)" />
    <rect x={78} y={20} width={212} height={68} rx={6} fill="#FCF9F2" stroke="#141418" strokeWidth={6} transform="rotate(2 184 54)" />
  </svg>
);

/** Clean restaurant linen table foreground slice so hero is grounded behind steak & wine */
const RestaurantTableEdge: React.FC = () => (
  <svg
    width={1080}
    height={340}
    viewBox="0 0 1080 340"
    style={{ position: 'absolute', bottom: 0, left: 0, right: 0, pointerEvents: 'none' }}
  >
    <path d="M -20 68 Q 540 42 1100 70 L 1100 340 L -20 340 Z" fill="#F4EDE2" stroke="#141418" strokeWidth={8} />
    <path d="M -20 68 Q 540 42 1100 70 L 1100 104 Q 540 76 -20 106 Z" fill="#FFF9F0" opacity={0.75} />
    {/* Warm glowing candle */}
    <g transform="translate(540, 48)">
      <ellipse cx={0} cy={-38} rx={78} ry={64} fill="rgba(255, 194, 92, 0.24)" />
      <rect x={-16} y={0} width={32} height={38} rx={6} fill="#FFF3D6" stroke="#141418" strokeWidth={6} />
      <path d="M 0 -54 C 14 -34 12 -12 0 -4 C -12 -12 -14 -34 0 -54 Z" fill="#FFD24C" stroke="#141418" strokeWidth={4} />
    </g>
    {/* Steak plate */}
    <g transform="translate(260, 128)">
      <ellipse cx={0} cy={0} rx={155} ry={46} fill="#FFFFFF" stroke="#141418" strokeWidth={7} />
      <ellipse cx={0} cy={-4} rx={118} ry={30} fill="#F2ECE4" stroke="#D2C8B8" strokeWidth={4} />
      <path d="M -72 -6 C -66 -38 22 -46 68 -16 C 84 2 44 24 -28 22 C -68 18 -80 8 -72 -6 Z" fill="#6F321E" stroke="#141418" strokeWidth={6} />
      <path d="M -42 -12 L 22 4 M -22 -22 L 42 -6 M -52 0 L -2 14" stroke="#3D190E" strokeWidth={5} strokeLinecap="round" />
    </g>
    {/* Red wine glass */}
    <g transform="translate(835, 76)">
      <path d="M -38 -88 C -46 -12 -28 16 0 16 C 28 16 46 -12 38 -88 Z" fill="rgba(235, 244, 255, 0.35)" stroke="#141418" strokeWidth={6} />
      <path d="M -34 -38 C -30 0 -16 12 0 12 C 16 12 30 0 34 -38 Z" fill="#7D1429" />
      <line x1={0} y1={16} x2={0} y2={88} stroke="#141418" strokeWidth={7} />
      <ellipse cx={0} cy={90} rx={36} ry={11} fill="rgba(235,244,255,0.6)" stroke="#141418" strokeWidth={6} />
    </g>
  </svg>
);

/** Crisp glass-railing penthouse ledge for rooftop shot */
const RooftopLedgeEdge: React.FC = () => (
  <svg
    width={1080}
    height={430}
    viewBox="0 0 1080 430"
    style={{ position: 'absolute', bottom: 0, left: 0, right: 0, pointerEvents: 'none' }}
  >
    {/* Translucent glass panel */}
    <rect x={-10} y={76} width={1100} height={190} fill="rgba(130, 178, 224, 0.14)" />
    {/* Diagonal glass sheen */}
    <path d="M 140 76 L 340 76 L 180 266 L -20 266 Z" fill="rgba(255, 232, 200, 0.08)" />
    <path d="M 680 76 L 800 76 L 640 266 L 520 266 Z" fill="rgba(255, 232, 200, 0.07)" />
    {/* Top steel railing */}
    <rect x={-10} y={62} width={1100} height={24} fill="#364152" stroke="#141418" strokeWidth={7} />
    {/* Lower concrete parapet */}
    <rect x={-10} y={248} width={1100} height={200} fill="#252A36" stroke="#141418" strokeWidth={7} />
    <rect x={-10} y={248} width={1100} height={16} fill="#FFB46E" opacity={0.28} />
  </svg>
);

export const Frozen2D: React.FC<{ audio?: boolean }> = ({ audio = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [handle] = useState(() => delayRender('Loading Frozen2D fonts'));

  useEffect(() => {
    ensureFonts()
      .then(() => {
        setFontsLoaded(true);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);

  const t = frame / fps;
  const mouthOpen = MOUTH_ENV[Math.min(MOUTH_ENV.length - 1, Math.max(0, frame))] ?? 0;

  let shot = SHOTS[SHOTS.length - 1];
  for (let i = 0; i < SHOTS.length; i++) {
    if (t >= SHOTS[i].s && t < SHOTS[i].e) {
      shot = SHOTS[i];
      break;
    }
  }
  const lf = Math.max(0, frame - Math.round(shot.s * fps));
  const durF = Math.max(1, Math.round((shot.e - shot.s) * fps));
  const u = Math.max(0, Math.min(1, lf / durF));

  // Shared 1.12x parallax helper offset
  const pxHero = (dx: number) => dx * 1.12;

  const renderShot = () => {
    switch (shot.id) {
      // ---------------------------------------------------------------- COLD OPEN: bg_street.png
      case 'c01_street_snap': {
        const sc = interpolate(u, [0, 1], [1.19, 1.24]);
        const tx = interpolate(u, [0, 1], [-18, 12]);
        const freezeProg = interpolate(t, [0.45, 0.92], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-10} vignette={0.42} />
            <FrozenRain freezeAmount={freezeProg} parallaxX={tx} opacity={0.92} />
            <SafeTopBadge text="12:00 PM" accent="red" pulse />
          </>
        );
      }

      case 'c02_street_freeze': {
        const punch = spring({ frame: lf, fps, config: { damping: 16, stiffness: 180 } });
        const sc = 1.21 + punch * 0.05 + u * 0.03;
        const tx = interpolate(u, [0, 1], [24, -24]);
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-16} vignette={0.46} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={1} />
            <SafeTopBadge text="12:00 PM" accent="red" />
          </>
        );
      }

      case 'c03_coffee_ecu': {
        const sc = interpolate(u, [0, 1], [1.20, 1.27]);
        const tx = interpolate(u, [0, 1], [-22, 18]);
        const pop = spring({ frame: lf, fps, config: { damping: 15, stiffness: 170 } });
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-20} dof vignette={0.62} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={0.65} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 470,
                display: 'flex',
                justifyContent: 'center',
                transform: `translateX(${pxHero(-tx * 0.4).toFixed(1)}px) scale(${(0.92 + pop * 0.14).toFixed(3)})`,
              }}
            >
              <CoffeeCupProp scale={1.18} tilt={134 + Math.sin(u * Math.PI) * 5} />
            </div>
            <SafeTopBadge text="12:00 PM" accent="red" />
          </>
        );
      }

      case 'c04_hero_wrist': {
        const sc = interpolate(u, [0, 1], [1.20, 1.27]);
        const tx = interpolate(u, [0, 1], [16, -16]);
        const timerPop = spring({ frame: Math.max(0, lf - 10), fps, config: { damping: 14, stiffness: 210 } });
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-16} dof vignette={0.58} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={0.72} />
            <HeroRig
              pose="inspect_wrist"
              prevPose="shocked_back"
              poseFrame={lf}
              rimTone="amber"
              scale={1.34}
              mouthOpen={mouthOpen}
              style={{ left: 195 + pxHero(tx * 0.15), bottom: 135 }}
              wristSlot={
                timerPop > 0.05 ? (
                  <g transform={`translate(-10, -118) scale(${(0.65 + timerPop * 0.35).toFixed(3)})`}>
                    <foreignObject x={-135} y={-68} width={270} height={140} style={{ overflow: 'visible' }}>
                      <WristTimer text="59:59" label="LOCKED" width={218} scale={0.95} />
                    </foreignObject>
                  </g>
                ) : null
              }
            />
            <SafeTopBadge text="12:00 PM" accent="red" />
          </>
        );
      }

      case 'c05_hero_power': {
        const sc = interpolate(u, [0, 1], [1.24, 1.30]);
        const tx = interpolate(u, [0, 1], [-18, 14]);
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-20} dof vignette={0.62} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={0.78} />
            <HeroRig
              pose="curious_forward"
              prevPose="inspect_wrist"
              poseFrame={lf}
              rimTone="amber"
              scale={1.48}
              mouthOpen={mouthOpen}
              style={{ left: 260 + pxHero(tx * 0.18), bottom: 110 }}
            />
            <div style={{ position: 'absolute', left: 95, top: 610 }}>
              <WristTimer text="59:59" label="FROZEN HOUR" width={225} scale={0.88} />
            </div>
            <SafeTopBadge text="12:00 PM" accent="amber" />
          </>
        );
      }

      // ---------------------------------------------------------------- ACT 1: FUN / WISH
      case 'c06_street_stride': {
        const sc = interpolate(u, [0, 1], [1.19, 1.25]);
        const tx = interpolate(u, [0, 1], [28, -32]);
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-16} dof vignette={0.54} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={0.75} />
            <HeroRig
              pose="smug"
              prevPose="neutral"
              poseFrame={lf}
              rimTone="amber"
              scale={1.36}
              mouthOpen={mouthOpen}
              style={{ left: 255 + pxHero(tx * 0.25), bottom: 110 }}
            />
            <SafeTopBadge text="DAY 1" accent="amber" startFrame={Math.round(BY_ID['a1_1'].s * fps)} />
          </>
        );
      }

      case 'c07_classroom_wide': {
        const sc = interpolate(u, [0, 1], [1.19, 1.25]);
        const tx = interpolate(u, [0, 1], [-18, 22]);
        return (
          <>
            <CinematicBg src="bg_classroom.png" scale={sc} tx={tx} ty={-14} vignette={0.40} />
            <FrozenDust color="#FFF1C2" parallaxX={tx} opacity={0.95} />
            <SafeTopBadge text="DAY 4" accent="amber" />
          </>
        );
      }

      case 'c08_classroom_peek': {
        const sc = interpolate(u, [0, 1], [1.22, 1.28]);
        const tx = interpolate(u, [0, 1], [18, -16]);
        return (
          <>
            <CinematicBg src="bg_classroom.png" scale={sc} tx={tx} ty={-18} dof vignette={0.54} />
            <FrozenDust color="#FFF1C2" parallaxX={tx} opacity={0.85} />
            <HeroRig
              pose="sneaky_peek"
              prevPose="neutral"
              poseFrame={lf}
              rimTone="sun"
              scale={1.34}
              mouthOpen={mouthOpen}
              style={{ left: 170 + pxHero(tx * 0.2), bottom: 265 }}
            />
            {/* Clearly visible stamped ANSWERS paper held above the desk edge */}
            <div style={{ position: 'absolute', right: 115, bottom: 520, transform: 'rotate(-10deg)' }}>
              <AnswersPaperProp scale={1.22} />
            </div>
            <ClassroomDeskEdge />
            <SafeTopBadge text="DAY 4" accent="amber" />
          </>
        );
      }

      case 'c09_restaurant_wide': {
        const sc = interpolate(u, [0, 1], [1.19, 1.25]);
        const tx = interpolate(u, [0, 1], [20, -18]);
        return (
          <>
            <CinematicBg src="bg_restaurant.png" scale={sc} tx={tx} ty={-12} vignette={0.42} />
            <FrozenDust color="#FFD994" parallaxX={tx} opacity={0.70} />
            <SafeTopBadge text="DAY 7" accent="amber" />
          </>
        );
      }

      case 'c10_restaurant_hero': {
        const sc = interpolate(u, [0, 1], [1.22, 1.28]);
        const tx = interpolate(u, [0, 1], [-16, 16]);
        return (
          <>
            <CinematicBg src="bg_restaurant.png" scale={sc} tx={tx} ty={-16} dof vignette={0.56} />
            <FrozenDust color="#FFD994" parallaxX={tx} opacity={0.78} />
            <HeroRig
              pose="smug"
              prevPose="curious_forward"
              poseFrame={lf}
              rimTone="candle"
              scale={1.34}
              mouthOpen={mouthOpen}
              style={{ left: 260 + pxHero(tx * 0.2), bottom: 295 }}
            />
            <RestaurantTableEdge />
            <SafeTopBadge text="DAY 7" accent="amber" />
          </>
        );
      }

      case 'c11_rooftop_wide': {
        const sc = interpolate(u, [0, 1], [1.19, 1.26]);
        const tx = interpolate(u, [0, 1], [-22, 24]);
        return (
          <>
            <CinematicBg src="bg_rooftop.png" scale={sc} tx={tx} ty={-16} vignette={0.40} />
            <FrozenDust color="#FFD2B0" parallaxX={tx} opacity={0.62} />
            <SafeTopBadge text="DAY 10" accent="amber" />
          </>
        );
      }

      case 'c12_rooftop_hero': {
        const sc = interpolate(u, [0, 1], [1.22, 1.28]);
        const tx = interpolate(u, [0, 1], [20, -18]);
        return (
          <>
            <CinematicBg src="bg_rooftop.png" scale={sc} tx={tx} ty={-20} dof vignette={0.54} />
            <FrozenDust color="#FFD2B0" parallaxX={tx} opacity={0.72} />
            <HeroRig
              pose="hands_behind_head"
              prevPose="smug"
              poseFrame={lf}
              rimTone="dusk"
              scale={1.36}
              mouthOpen={mouthOpen}
              style={{ left: 260 + pxHero(tx * 0.18), bottom: 255 }}
            />
            <RooftopLedgeEdge />
            <SafeTopBadge text="DAY 10" accent="amber" />
          </>
        );
      }

      case 'c13_rooftop_tight': {
        const sc = interpolate(u, [0, 1], [1.24, 1.30]);
        const tx = interpolate(u, [0, 1], [-18, 18]);
        return (
          <>
            <CinematicBg src="bg_rooftop.png" scale={sc} tx={tx} ty={-22} dof vignette={0.60} />
            <FrozenDust color="#FFD2B0" parallaxX={tx} opacity={0.82} />
            <HeroRig
              pose="smug"
              prevPose="hands_behind_head"
              poseFrame={lf}
              rimTone="dusk"
              scale={1.58}
              mouthOpen={mouthOpen}
              style={{ left: 260 + pxHero(tx * 0.2), bottom: 85 }}
            />
            <SafeTopBadge text="DAY 10" accent="amber" />
          </>
        );
      }

      // ---------------------------------------------------------------- ACT 2: ESCALATION / HORROR (bg_bathroom.png)
      case 'c14_bath_establish': {
        const sc = interpolate(u, [0, 1], [1.19, 1.25]);
        const tx = interpolate(u, [0, 1], [-12, 12]);
        return (
          <>
            <CinematicBg src="bg_bathroom.png" scale={sc} tx={tx} ty={-10} vignette={0.56} />
            <FrozenDust color="#A7D4F5" parallaxX={tx} opacity={0.45} />
            <SafeTopBadge text="DAY 40" accent="slate" startFrame={Math.round(BY_ID['a2_1'].s * fps)} />
          </>
        );
      }

      case 'c15_mirror_day40':
      case 'c16_mirror_tight': {
        const isTight = shot.id === 'c16_mirror_tight';
        const sc = isTight
          ? interpolate(u, [0, 1], [1.26, 1.30])
          : interpolate(u, [0, 1], [1.20, 1.26]);
        // Center mirror horizontally into frame so reflection is huge, crisp & hero-focused
        const tx = isTight
          ? interpolate(u, [0, 1], [-52, -46])
          : interpolate(u, [0, 1], [-36, -48]);
        const ty = isTight ? 10 : -8;

        const mirrorReflection = (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: MIRROR_CLIP,
              WebkitClipPath: MIRROR_CLIP,
              pointerEvents: 'none',
            }}
          >
            {/* Subtle cool mirror tint behind reflection */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(155deg, rgba(160, 200, 232, 0.14) 0%, rgba(20, 34, 48, 0.18) 100%)',
              }}
            />
            {/* Hero's Day 40 reflection locked INSIDE the mirror frame! */}
            <HeroRig
              pose="horrified"
              prevPose={isTight ? 'horrified' : 'shocked_back'}
              poseFrame={lf}
              rimTone="cool"
              aged
              inMirror
              tremble={isTight ? 2.4 : 1.1}
              mouthOpen={mouthOpen}
              scale={0.78}
              style={{ left: 325, top: 430 }}
            />
            {/* Crisp diagonal glass sheen over reflection */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'linear-gradient(118deg, rgba(255,255,255,0) 28%, rgba(220,242,255,0.22) 39%, rgba(255,255,255,0) 48%, rgba(220,242,255,0.10) 64%, rgba(255,255,255,0) 70%)',
              }}
            />
          </div>
        );

        return (
          <>
            <CinematicBg
              src="bg_bathroom.png"
              scale={sc}
              tx={tx}
              ty={ty}
              brightness={0.92}
              vignette={0.56}
              lockedChild={mirrorReflection}
            />
            <SafeTopBadge text="DAY 40" accent="slate" />
          </>
        );
      }

      case 'c17_timer_glitch': {
        const sc = interpolate(u, [0, 1], [1.22, 1.29]);
        const tx = interpolate(u, [0, 1], [14, -18]);
        return (
          <>
            <CinematicBg src="bg_bathroom.png" scale={sc} tx={tx} ty={-16} dof vignette={0.68} />
            <HeroRig
              pose="inspect_wrist"
              prevPose="horrified"
              poseFrame={lf}
              rimTone="cool"
              aged
              tremble={2.0}
              mouthOpen={mouthOpen}
              scale={1.34}
              style={{ left: 195 + pxHero(tx * 0.16), bottom: 145 }}
              wristSlot={
                <g transform="translate(-14, -118)">
                  <foreignObject x={-145} y={-72} width={290} height={150} style={{ overflow: 'visible' }}>
                    <WristTimer text="59:59" glitch label="ERROR" width={232} scale={1.04} />
                  </foreignObject>
                </g>
              }
            />
            <SafeTopBadge text="DAY 40" accent="red" pulse />
          </>
        );
      }

      // ---------------------------------------------------------------- ACT 3: DARK TWIST (bg_alley.png)
      case 'c18_alley_still': {
        const sc = interpolate(u, [0, 1], [1.19, 1.25]);
        const tx = interpolate(u, [0, 1], [-12, 10]);
        return (
          <>
            <CinematicBg src="bg_alley.png" scale={sc} tx={tx} ty={-14} vignette={0.58} />
            <AlleyMist parallaxX={tx} opacity={0.72} />
            <SafeTopBadge text="DAY 41 • 12:04 PM" accent="red" startFrame={Math.round(BY_ID['a3_1'].s * fps)} />
          </>
        );
      }

      case 'c19_alley_ripple': {
        const sc = interpolate(u, [0, 1], [1.22, 1.28]);
        const tx = interpolate(u, [0, 1], [10, -10]);
        return (
          <>
            <CinematicBg src="bg_alley.png" scale={sc} tx={tx} ty={-24} vignette={0.60} />
            <AlleyMist parallaxX={tx} opacity={0.62} />
            {/* White ripple rings right on the glowing wet puddle */}
            <PuddleRipples cx={610} cy={1315} localFrame={lf} active />
            {/* Hero whips around in panic in lower-left foreground with face clearly ABOVE captions */}
            <HeroRig
              pose="panic_turn"
              prevPose="horrified"
              poseFrame={lf}
              rimTone="red"
              aged
              tremble={1.6}
              mouthOpen={mouthOpen}
              scale={1.12}
              style={{ left: -15, bottom: 135 }}
            />
            <SafeTopBadge text="DAY 41 • 12:04 PM" accent="red" />
          </>
        );
      }

      case 'c20_alley_silhouette': {
        const sc = interpolate(u, [0, 1], [1.21, 1.28]);
        const tx = interpolate(u, [0, 1], [-10, 12]);
        const emerge = spring({ frame: lf, fps, config: { damping: 18, stiffness: 80 } });
        return (
          <>
            <CinematicBg src="bg_alley.png" scale={sc} tx={tx} ty={-18} dof blurPx={2.2} vignette={0.68} />
            <AlleyMist parallaxX={tx} opacity={0.78} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 245,
                display: 'flex',
                justifyContent: 'center',
                opacity: interpolate(emerge, [0, 0.4, 1], [0.25, 0.85, 1]),
                transform: `translateY(${((1 - emerge) * 44).toFixed(1)}px)`,
              }}
            >
              <SilhouetteRig
                scale={0.98 + emerge * 0.16}
                showTimer={false}
                stepPhase={u}
                style={{ position: 'relative' }}
              />
            </div>
            <AlleyMist parallaxX={-tx * 0.8} opacity={0.34} />
            <SafeTopBadge text="DAY 41 • 12:04 PM" accent="red" />
          </>
        );
      }

      case 'c21_twist_004210': {
        const sc = interpolate(u, [0, 1], [1.24, 1.30]);
        const tx = interpolate(u, [0, 1], [8, -12]);
        const pop = spring({ frame: lf, fps, config: { damping: 16, stiffness: 120 } });
        return (
          <>
            <CinematicBg src="bg_alley.png" scale={sc} tx={tx} ty={-20} dof blurPx={3.0} brightness={0.68} vignette={0.74} />
            <AlleyMist parallaxX={tx} opacity={0.58} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 145,
                display: 'flex',
                justifyContent: 'center',
                transform: `scale(${(0.95 + pop * 0.12).toFixed(3)})`,
              }}
            >
              <SilhouetteRig
                scale={1.26}
                showTimer
                stepPhase={0}
                style={{ position: 'relative' }}
                wristSlot={
                  <foreignObject x={-150} y={-148} width={300} height={155} style={{ overflow: 'visible' }}>
                    <WristTimer text="00:42:10" label="UNKNOWN" width={262} scale={1.0} />
                  </foreignObject>
                }
              />
            </div>
            <SafeTopBadge text="DAY 41 • 12:04 PM" accent="red" pulse />
          </>
        );
      }

      // ---------------------------------------------------------------- OUTRO COMMENT BAIT
      case 'c22_outro_hook':
      default: {
        const sc = interpolate(u, [0, 1], [1.20, 1.29]);
        const tx = interpolate(u, [0, 1], [-16, 16]);
        return (
          <>
            <CinematicBg src="bg_street.png" scale={sc} tx={tx} ty={-16} dof blurPx={3.0} brightness={0.48} vignette={0.78} />
            <FrozenRain freezeAmount={1} parallaxX={tx} opacity={0.58} />
            <HeroRig
              pose="curious_forward"
              prevPose="neutral"
              poseFrame={lf}
              rimTone="amber"
              scale={1.36}
              mouthOpen={mouthOpen}
              lookX={0}
              lookY={0}
              style={{ left: 260, bottom: 130 }}
            />
            <SafeTopBadge text="YOUR TURN" accent="amber" />
          </>
        );
      }
    }
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#05060A', overflow: 'hidden' }}>
      {fontsLoaded && renderShot()}
      {fontsLoaded && <SafeCaptions words={WORDS} />}
      {audio && <Audio src={staticFile('frozen2d/master.wav')} />}
    </AbsoluteFill>
  );
};
