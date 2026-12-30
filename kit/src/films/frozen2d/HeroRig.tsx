import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type HeroPose =
  | 'neutral'
  | 'shocked_back'
  | 'curious_forward'
  | 'inspect_wrist'
  | 'smug'
  | 'hands_behind_head'
  | 'sneaky_peek'
  | 'horrified'
  | 'panic_turn';

export type RimTone = 'amber' | 'sun' | 'candle' | 'dusk' | 'cool' | 'red';

const RIM_COLORS: Record<RimTone, string> = {
  amber: 'rgba(255, 198, 108, 0.72)',
  sun: 'rgba(255, 226, 152, 0.72)',
  candle: 'rgba(255, 172, 84, 0.78)',
  dusk: 'rgba(255, 176, 128, 0.68)',
  cool: 'rgba(130, 188, 232, 0.68)',
  red: 'rgba(255, 58, 76, 0.78)',
};

const TINT_OVERLAY: Record<RimTone, string> = {
  amber: 'rgba(255, 188, 96, 0.06)',
  sun: 'rgba(255, 220, 130, 0.06)',
  candle: 'rgba(255, 150, 60, 0.09)',
  dusk: 'rgba(120, 150, 210, 0.08)',
  cool: 'rgba(85, 135, 180, 0.14)',
  red: 'rgba(255, 38, 56, 0.13)',
};

interface PoseParams {
  bodyRot: number;
  bodyY: number;
  bodyX: number;
  headRot: number;
  headY: number;
  backArmRot: number;
  frontArmRot: number;
  frontForearmRot: number;
  browLiftL: number;
  browTiltL: number;
  browLiftR: number;
  browTiltR: number;
  eyeScaleY: number;
  pupilScale: number;
  pupilX: number;
  pupilY: number;
  mouthType: 'neutral' | 'smug' | 'shock' | 'gasp' | 'sneaky' | 'tense';
}

const POSE_TABLE: Record<HeroPose, PoseParams> = {
  neutral: {
    bodyRot: 0, bodyY: 0, bodyX: 0,
    headRot: 0, headY: 0,
    backArmRot: 8, frontArmRot: -6, frontForearmRot: 0,
    browLiftL: 0, browTiltL: 0, browLiftR: 0, browTiltR: 0,
    eyeScaleY: 1, pupilScale: 1, pupilX: 0, pupilY: 0,
    mouthType: 'neutral',
  },
  shocked_back: {
    bodyRot: -7, bodyY: 12, bodyX: -14,
    headRot: -5, headY: -4,
    backArmRot: -36, frontArmRot: -38, frontForearmRot: -28,
    browLiftL: -18, browTiltL: -10, browLiftR: -18, browTiltR: 10,
    eyeScaleY: 1.28, pupilScale: 0.58, pupilX: 2, pupilY: -2,
    mouthType: 'shock',
  },
  curious_forward: {
    bodyRot: 6, bodyY: 10, bodyX: 12,
    headRot: 7, headY: 4,
    backArmRot: 14, frontArmRot: -18, frontForearmRot: -16,
    browLiftL: -6, browTiltL: 10, browLiftR: -12, browTiltR: -4,
    eyeScaleY: 0.94, pupilScale: 1.08, pupilX: 6, pupilY: 2,
    mouthType: 'neutral',
  },
  inspect_wrist: {
    bodyRot: -2, bodyY: 4, bodyX: -6,
    headRot: 10, headY: 6,
    backArmRot: 14, frontArmRot: -62, frontForearmRot: -52,
    browLiftL: -12, browTiltL: -6, browLiftR: -12, browTiltR: 6,
    eyeScaleY: 1.12, pupilScale: 0.85, pupilX: 8, pupilY: 5,
    mouthType: 'shock',
  },
  smug: {
    bodyRot: -2, bodyY: 2, bodyX: 0,
    headRot: -4, headY: -2,
    backArmRot: 12, frontArmRot: -10, frontForearmRot: -8,
    browLiftL: -4, browTiltL: 8, browLiftR: -10, browTiltR: -10,
    eyeScaleY: 0.78, pupilScale: 1.0, pupilX: 4, pupilY: -1,
    mouthType: 'smug',
  },
  hands_behind_head: {
    bodyRot: -3, bodyY: 0, bodyX: 0,
    headRot: -5, headY: -4,
    backArmRot: -125, frontArmRot: -122, frontForearmRot: 68,
    browLiftL: -6, browTiltL: 6, browLiftR: -10, browTiltR: -8,
    eyeScaleY: 0.74, pupilScale: 1.0, pupilX: 3, pupilY: -2,
    mouthType: 'smug',
  },
  sneaky_peek: {
    bodyRot: 8, bodyY: 22, bodyX: 8,
    headRot: 5, headY: 6,
    backArmRot: -18, frontArmRot: -48, frontForearmRot: -24,
    browLiftL: 2, browTiltL: 16, browLiftR: -4, browTiltR: -16,
    eyeScaleY: 0.76, pupilScale: 0.96, pupilX: 10, pupilY: 2,
    mouthType: 'sneaky',
  },
  horrified: {
    bodyRot: -5, bodyY: 10, bodyX: -8,
    headRot: -2, headY: -2,
    backArmRot: -24, frontArmRot: -30, frontForearmRot: -32,
    browLiftL: -20, browTiltL: -16, browLiftR: -20, browTiltR: 16,
    eyeScaleY: 1.36, pupilScale: 0.44, pupilX: 0, pupilY: 0,
    mouthType: 'gasp',
  },
  panic_turn: {
    bodyRot: 5, bodyY: 6, bodyX: 8,
    headRot: 12, headY: -2,
    backArmRot: -30, frontArmRot: -26, frontForearmRot: -22,
    browLiftL: -18, browTiltL: -14, browLiftR: -18, browTiltR: 14,
    eyeScaleY: 1.32, pupilScale: 0.48, pupilX: 12, pupilY: -1,
    mouthType: 'gasp',
  },
};

function lerp(a: number, b: number, u: number) {
  return a + (b - a) * u;
}

export interface HeroRigProps {
  pose: HeroPose;
  prevPose?: HeroPose;
  /** Local frame inside current shot for smooth spring() transition */
  poseFrame?: number;
  rimTone?: RimTone;
  aged?: boolean;
  /** 0..1 syllable-driven mouth open amplitude */
  mouthOpen?: number;
  /** Mirror horizontally (facing left vs right) */
  flipX?: boolean;
  /** Scale multiplier for framing (chest-up, medium, reflection) */
  scale?: number;
  /** Optional trembling amplitude in px (for horror shock) */
  tremble?: number;
  /** Optional wrist prop slot rendered attached to front hand */
  wristSlot?: React.ReactNode;
  /** Optional held prop slot rendered on front arm (e.g. ANSWERS paper) */
  handProp?: React.ReactNode;
  /** Hide lower edge nicely behind a table/desk or mirror */
  style?: React.CSSProperties;
  /** Disable drop shadow when rendering inside clipped mirror */
  inMirror?: boolean;
  /** Offset blink phase so mirror/cuts don't blink on frame 0 */
  blinkOffset?: number;
  /** Explicit eye look direction override */
  lookX?: number;
  lookY?: number;
}

export const INK = '#141418';
const HEAD_FILL = '#F7F3EC';
const HOODIE_MAIN = '#F5B82E';
const HOODIE_SHADE = '#D49416';
const HOODIE_DARK = '#1E1A14';
const HAIR_FILL = '#1E1C22';

export const HeroRig: React.FC<HeroRigProps> = ({
  pose,
  prevPose,
  poseFrame = 999,
  rimTone = 'amber',
  aged = false,
  mouthOpen = 0,
  flipX = false,
  scale = 1,
  tremble = 0,
  wristSlot,
  handProp,
  style,
  inMirror = false,
  blinkOffset = 17,
  lookX,
  lookY,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Smooth spring pose blend
  const sp = prevPose
    ? spring({ frame: poseFrame, fps, config: { damping: 14, stiffness: 165, mass: 0.75 } })
    : 1;
  const A = POSE_TABLE[prevPose ?? pose];
  const B = POSE_TABLE[pose];

  const bRot = lerp(A.bodyRot, B.bodyRot, sp);
  const bY = lerp(A.bodyY, B.bodyY, sp);
  const bX = lerp(A.bodyX, B.bodyX, sp);
  const hRot = lerp(A.headRot, B.headRot, sp);
  const hY = lerp(A.headY, B.headY, sp);
  const baRot = lerp(A.backArmRot, B.backArmRot, sp);
  const faRot = lerp(A.frontArmRot, B.frontArmRot, sp);
  const ffRot = lerp(A.frontForearmRot, B.frontForearmRot, sp);

  const browLiftL = lerp(A.browLiftL, B.browLiftL, sp);
  const browTiltL = lerp(A.browTiltL, B.browTiltL, sp);
  const browLiftR = lerp(A.browLiftR, B.browLiftR, sp);
  const browTiltR = lerp(A.browTiltR, B.browTiltR, sp);

  const eyeBaseY = lerp(A.eyeScaleY, B.eyeScaleY, sp);
  const pupilScale = lerp(A.pupilScale, B.pupilScale, sp);
  const px = lookX !== undefined ? lookX : lerp(A.pupilX, B.pupilX, sp);
  const py = lookY !== undefined ? lookY : lerp(A.pupilY, B.pupilY, sp);

  // Continuous 30fps breathing sine-bob
  const breath = Math.sin((frame / fps) * 2.15) * 4.5;
  const headBreath = Math.sin((frame / fps) * 2.15 - 0.5) * 2.2;
  const armSway = Math.sin((frame / fps) * 1.45) * 1.8;

  // Periodic automatic eye-blinks every ~2.8s (84 frames @ 30fps)
  const blinkCycle = (frame + blinkOffset) % 84;
  let blinkMul = 1;
  if (blinkCycle === 0 || blinkCycle === 4) blinkMul = 0.45;
  else if (blinkCycle >= 1 && blinkCycle <= 3) blinkMul = 0.08;
  // Don't blink during peak horrified stare
  if (pose === 'horrified') blinkMul = 1;
  const eyeScaleY = eyeBaseY * blinkMul;

  // Subtle deterministic horror micro-tremble
  const trX = tremble > 0 ? Math.sin(frame * 2.9) * tremble : 0;
  const trY = tremble > 0 ? Math.cos(frame * 3.7) * tremble * 0.7 : 0;

  const rim = RIM_COLORS[rimTone];
  const tint = TINT_OVERLAY[rimTone];

  // Head colors slightly cooler/tired in Day 40 mirror
  const headColor = aged ? '#E7E4E0' : HEAD_FILL;
  const headShadow = aged ? '#C8C8D0' : '#E2D9C9';

  // Build mouth path driven by pose + audio mouthOpen envelope
  const mAmt = Math.max(0, Math.min(1, mouthOpen));
  const mouthType = B.mouthType;

  const renderMouth = () => {
    if (mouthType === 'gasp') {
      const h = 19 + mAmt * 10;
      return (
        <g transform="translate(0, 62)">
          <ellipse cx={0} cy={2} rx={17} ry={h} fill="#2A1419" stroke={INK} strokeWidth={6} />
          <path d="M -9 -10 Q 0 -13 9 -10" stroke="#F7F3EC" strokeWidth={5} strokeLinecap="round" fill="none" />
          <ellipse cx={0} cy={h - 6} rx={9} ry={5} fill="#B84B59" />
        </g>
      );
    }
    if (mouthType === 'shock') {
      const h = 11 + mAmt * 8;
      return (
        <g transform="translate(0, 62)">
          <ellipse cx={0} cy={0} rx={13} ry={h} fill="#2A1419" stroke={INK} strokeWidth={6} />
        </g>
      );
    }
    if (mouthType === 'smug') {
      return (
        <g transform="translate(0, 58)">
          {mAmt > 0.18 ? (
            <path
              d={`M -20 4 Q 4 ${10 + mAmt * 10} 26 -8 Q 6 ${22 + mAmt * 10} -20 4 Z`}
              fill="#2A1419"
              stroke={INK}
              strokeWidth={6}
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M -18 4 Q 6 12 27 -7"
              fill="none"
              stroke={INK}
              strokeWidth={7}
              strokeLinecap="round"
            />
          )}
        </g>
      );
    }
    if (mouthType === 'sneaky') {
      return (
        <g transform="translate(2, 58)">
          <path
            d="M -22 3 Q 2 14 25 -4 Q 6 2 -22 3 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
        </g>
      );
    }
    // Neutral / speaking
    if (mAmt > 0.22) {
      return (
        <g transform="translate(0, 59)">
          <ellipse cx={0} cy={1} rx={15 + mAmt * 4} ry={5 + mAmt * 11} fill="#2A1419" stroke={INK} strokeWidth={6} />
        </g>
      );
    }
    return (
      <g transform="translate(0, 59)">
        <path d="M -15 2 Q 0 7 15 1" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      </g>
    );
  };

  // Rim light drop-shadow integrates character cleanly into painted background
  const filterStyle = inMirror
    ? `drop-shadow(0px 0px 10px ${rim})`
    : `drop-shadow(-6px -4px 12px ${rim}) drop-shadow(0px 18px 28px rgba(0,0,0,0.45))`;

  return (
    <div
      style={{
        position: 'absolute',
        width: 560,
        height: 760,
        pointerEvents: 'none',
        transform: `translate(${trX.toFixed(2)}px, ${trY.toFixed(2)}px) scale(${flipX ? -scale : scale}, ${scale})`,
        transformOrigin: '50% 100%',
        filter: filterStyle,
        ...style,
      }}
    >
      <svg
        width={560}
        height={760}
        viewBox="0 0 560 760"
        style={{ overflow: 'visible' }}
      >
        {/* Root body pivot near bottom center */}
        <g
          transform={`translate(${280 + bX}, ${720 + bY + breath * 0.55}) rotate(${bRot})`}
        >
          {/* BACK ARM LAYER */}
          {pose !== 'hands_behind_head' && (
          <g
            transform={`translate(-108, -280) rotate(${baRot - armSway})`}
          >
            {/* Shoulder + sleeve */}
            <path
              d="M 10 -24 C -42 -12 -64 46 -58 140 C -54 202 -42 256 -28 292 L 32 282 C 26 226 30 148 36 86 C 42 28 32 -16 10 -24 Z"
              fill={HOODIE_SHADE}
              stroke={INK}
              strokeWidth={7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Cuff */}
            <path
              d="M -28 282 L 34 274 L 30 302 L -22 308 Z"
              fill="#C08210"
              stroke={INK}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            {/* Cartoon mitt hand */}
            <ellipse
              cx={4}
              cy={326}
              rx={26}
              ry={24}
              fill={headColor}
              stroke={INK}
              strokeWidth={7}
            />
          </g>
          )}

          {/* TORSO / HOODIE LAYER */}
          <g transform={`translate(0, ${-breath * 0.35})`}>
            {/* Hoodie base silhouette extending cleanly past bottom edge */}
            <path
              d="M -112 -286
                 C -136 -272 -152 -200 -146 -110
                 L -132 420
                 L 132 420
                 L 146 -110
                 C 152 -200 136 -272 112 -286
                 C 74 -310 -74 -310 -112 -286 Z"
              fill={HOODIE_MAIN}
              stroke={INK}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            {/* Subtle left/right shading fold so hoodie has 2.5D volume */}
            <path
              d="M -146 -110 L -132 420 L -82 420 L -98 -182 C -104 -226 -96 -264 -76 -292 L -112 -286 C -136 -272 -152 -200 -146 -110 Z"
              fill={HOODIE_SHADE}
              opacity={0.55}
            />
            {/* Subtle rim highlight along top-right shoulder matching scene light */}
            <path
              d="M 46 -296 C 84 -292 114 -276 130 -240"
              fill="none"
              stroke={rim}
              strokeWidth={6}
              strokeLinecap="round"
              opacity={0.75}
            />
            {/* Kangaroo pocket crease hint */}
            <path
              d="M -88 -54 Q 0 -36 88 -54 L 106 38 Q 0 54 -106 38 Z"
              fill={HOODIE_SHADE}
              opacity={0.28}
              stroke={INK}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            {/* Collar & dark inner hood fold */}
            <path
              d="M -84 -294 C -56 -248 56 -248 84 -294 C 72 -324 -72 -324 -84 -294 Z"
              fill={HOODIE_DARK}
              stroke={INK}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            <path
              d="M -68 -292 C -46 -262 46 -262 68 -292"
              fill="none"
              stroke={HOODIE_SHADE}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.55}
            />
            {/* Crisp white drawstrings */}
            <path
              d="M -28 -276 Q -34 -216 -24 -172"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={9}
              strokeLinecap="round"
            />
            <path
              d="M -28 -276 Q -34 -216 -24 -172"
              fill="none"
              stroke={INK}
              strokeWidth={3.5}
              strokeLinecap="round"
              opacity={0.18}
            />
            <circle cx={-24} cy={-168} r={6} fill="#FFFFFF" stroke={INK} strokeWidth={4} />

            <path
              d="M 28 -276 Q 36 -222 28 -182"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={9}
              strokeLinecap="round"
            />
            <circle cx={28} cy={-178} r={6} fill="#FFFFFF" stroke={INK} strokeWidth={4} />

            {/* Subtle neck */}
            <rect
              x={-26}
              y={-330}
              width={52}
              height={46}
              rx={16}
              fill={headShadow}
              stroke={INK}
              strokeWidth={7}
            />
          </g>

          {/* HEAD LAYER (round viral 2D cartoon head — NO nose, NO ears, NO hatching) */}
          <g transform={`translate(0, ${-428 + hY + headBreath}) rotate(${hRot})`}>
            {/* Back hair rim */}
            <path
              d="M -112 -18 C -128 -114 -56 -160 12 -156 C 88 -152 132 -98 118 -8 Z"
              fill={HAIR_FILL}
              stroke={INK}
              strokeWidth={7}
              strokeLinejoin="round"
            />

            {/* Main smooth round head */}
            <ellipse
              cx={0}
              cy={0}
              rx={110}
              ry={108}
              fill={headColor}
              stroke={INK}
              strokeWidth={7}
            />
            {/* Soft cel-shadow crescent on lower-left */}
            <path
              d="M -100 10 C -84 78 -34 104 22 104 C -28 96 -74 58 -86 -8 Z"
              fill={headShadow}
              opacity={0.62}
            />
            {/* Scene light tint wash */}
            <ellipse cx={0} cy={0} rx={106} ry={104} fill={tint} />

            {/* Top glossy rim arc matching scene lighting */}
            <path
              d="M 28 -96 C 64 -86 92 -60 100 -24"
              fill="none"
              stroke={rim}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.75}
            />

            {/* HAIR LAYER (clean spiky swoop cartoon silhouette) */}
            <path
              d="M -110 -12
                 C -112 -64 -88 -112 -42 -128
                 C -22 -148 18 -150 48 -134
                 C 86 -122 114 -82 112 -18
                 C 96 -42 78 -62 56 -64
                 C 44 -48 28 -44 12 -58
                 C -8 -44 -28 -48 -42 -66
                 C -66 -58 -88 -40 -110 -12 Z"
              fill={HAIR_FILL}
              stroke={INK}
              strokeWidth={7}
              strokeLinejoin="round"
            />
            {/* Day 40 Mirror GREY HAIR STREAKS */}
            {aged && (
              <g>
                <path
                  d="M -68 -108 Q -42 -96 -34 -68"
                  fill="none"
                  stroke="#B8C1CE"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                <path
                  d="M -18 -126 Q -2 -100 -6 -68"
                  fill="none"
                  stroke="#CDD5DF"
                  strokeWidth={10}
                  strokeLinecap="round"
                />
                <path
                  d="M 38 -122 Q 48 -98 40 -70"
                  fill="none"
                  stroke="#B8C1CE"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
                <path
                  d="M 76 -92 Q 86 -72 80 -48"
                  fill="none"
                  stroke="#CFD6E0"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* DAY 40 TIRED UNDER-EYE LINES */}
            {aged && (
              <g opacity={0.78}>
                <path d="M -60 28 Q -38 38 -16 28" fill="none" stroke="#6B7282" strokeWidth={4.5} strokeLinecap="round" />
                <path d="M -52 38 Q -38 44 -24 38" fill="none" stroke="#7E8696" strokeWidth={3} strokeLinecap="round" />
                <path d="M 16 28 Q 38 38 60 28" fill="none" stroke="#6B7282" strokeWidth={4.5} strokeLinecap="round" />
                <path d="M 24 38 Q 38 44 52 38" fill="none" stroke="#7E8696" strokeWidth={3} strokeLinecap="round" />
              </g>
            )}

            {/* EYES LAYER */}
            {/* Left Eye */}
            <g transform="translate(-38, 0)">
              <g transform={`scale(1, ${eyeScaleY.toFixed(3)})`}>
                <ellipse
                  cx={0}
                  cy={0}
                  rx={20}
                  ry={22}
                  fill="#FFFFFF"
                  stroke={INK}
                  strokeWidth={6}
                />
                {eyeScaleY > 0.25 && (
                  <g transform={`translate(${px}, ${py}) scale(${pupilScale.toFixed(3)})`}>
                    <circle cx={0} cy={0} r={10.5} fill={INK} />
                    <circle cx={-3.5} cy={-4} r={3.5} fill="#FFFFFF" />
                  </g>
                )}
              </g>
            </g>
            {/* Right Eye */}
            <g transform="translate(38, 0)">
              <g transform={`scale(1, ${eyeScaleY.toFixed(3)})`}>
                <ellipse
                  cx={0}
                  cy={0}
                  rx={20}
                  ry={22}
                  fill="#FFFFFF"
                  stroke={INK}
                  strokeWidth={6}
                />
                {eyeScaleY > 0.25 && (
                  <g transform={`translate(${px}, ${py}) scale(${pupilScale.toFixed(3)})`}>
                    <circle cx={0} cy={0} r={10.5} fill={INK} />
                    <circle cx={-3.5} cy={-4} r={3.5} fill="#FFFFFF" />
                  </g>
                )}
              </g>
            </g>

            {/* BROWS LAYER */}
            <g transform={`translate(-38, ${-30 + browLiftL}) rotate(${browTiltL})`}>
              <path d="M -22 0 Q 0 -7 22 0" fill="none" stroke={INK} strokeWidth={8.5} strokeLinecap="round" />
            </g>
            <g transform={`translate(38, ${-30 + browLiftR}) rotate(${browTiltR})`}>
              <path d="M -22 0 Q 0 -7 22 0" fill="none" stroke={INK} strokeWidth={8.5} strokeLinecap="round" />
            </g>

            {/* MOUTH LAYER */}
            {renderMouth()}
          </g>

          {/* FRONT ARM LAYER (pivoted shoulder + smooth forearm elbow pivot) */}
          {pose === 'hands_behind_head' ? (
            <g>
              {/* Left relaxed elbow behind head */}
              <path
                d="M -112 -276 C -218 -296 -232 -404 -102 -454 L -88 -404 C -162 -376 -160 -330 -96 -312 Z"
                fill={HOODIE_SHADE}
                stroke={INK}
                strokeWidth={7}
                strokeLinejoin="round"
              />
              {/* Right relaxed elbow behind head */}
              <path
                d="M 112 -276 C 218 -296 232 -404 102 -454 L 88 -404 C 162 -376 160 -330 96 -312 Z"
                fill={HOODIE_MAIN}
                stroke={INK}
                strokeWidth={7}
                strokeLinejoin="round"
              />
            </g>
          ) : (
            <g transform={`translate(112, -268) rotate(${faRot + armSway})`}>
              {/* Upper sleeve with rounded shoulder cap */}
              <circle cx={0} cy={0} r={30} fill={HOODIE_MAIN} stroke={INK} strokeWidth={7} />
              <path
                d="M -26 -4 C 24 -8 48 34 44 122 L -14 126 C -20 68 -26 24 -26 -4 Z"
                fill={HOODIE_MAIN}
                stroke={INK}
                strokeWidth={7}
                strokeLinejoin="round"
              />
              {/* Hide inner shoulder seam cleanly */}
              <ellipse cx={-2} cy={4} rx={24} ry={22} fill={HOODIE_MAIN} />
              {/* Elbow joint round cap */}
              <circle cx={16} cy={120} r={28} fill={HOODIE_MAIN} stroke={INK} strokeWidth={7} />
              {/* Forearm pivoted at elbow */}
              <g transform={`translate(16, 120) rotate(${ffRot})`}>
                <path
                  d="M -26 -4 L 26 -6 L 22 146 L -22 148 Z"
                  fill={HOODIE_MAIN}
                  stroke={INK}
                  strokeWidth={7}
                  strokeLinejoin="round"
                />
                {/* Smooth elbow overlap fill */}
                <circle cx={0} cy={0} r={24} fill={HOODIE_MAIN} />
                {/* Wrist cuff */}
                <path
                  d="M -24 134 L 24 132 L 22 162 L -20 162 Z"
                  fill={HOODIE_SHADE}
                  stroke={INK}
                  strokeWidth={7}
                  strokeLinejoin="round"
                />
                {/* Hand */}
                <ellipse
                  cx={2}
                  cy={182}
                  rx={27}
                  ry={24}
                  fill={headColor}
                  stroke={INK}
                  strokeWidth={7}
                />
                {/* Optional held prop (e.g. ANSWERS paper) */}
                {handProp && (
                  <g transform={`translate(-8, 178) rotate(${-(faRot + ffRot + bRot)})`}>
                    {handProp}
                  </g>
                )}
                {/* Optional glowing red wrist hologram timer */}
                {wristSlot && (
                  <g transform={`translate(0, 122) rotate(${-(faRot + ffRot + bRot)})`}>
                    {wristSlot}
                  </g>
                )}
              </g>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
