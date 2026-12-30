import React from 'react';
import { staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export type BgName =
  | 'bg_street.png'
  | 'bg_classroom.png'
  | 'bg_restaurant.png'
  | 'bg_rooftop.png'
  | 'bg_bathroom.png'
  | 'bg_alley.png';

/**
 * Clamp pan translation so:
 * 1) Never expose black borders on any edge
 * 2) Bottom-right watermark (starting around x=0.894, y=0.941) is ALWAYS kept outside the 1080x1920 frame!
 * Math with transformOrigin (0.42, 0.45):
 *   x'(u) = 0.42 + (u - 0.42) * s + tx / 1080
 *   y'(v) = 0.45 + (v - 0.45) * s + ty / 1920
 */
export function clampBgTransform(scaleRaw: number, txRaw: number, tyRaw: number) {
  const s = Math.max(1.18, Math.min(1.30, scaleRaw));
  // Border clamps (pixel coordinates)
  const maxTx = 0.42 * (s - 1) * 1080;
  const minTx = -0.58 * (s - 1) * 1080;
  const maxTy = 0.45 * (s - 1) * 1920;
  const minTy = -0.55 * (s - 1) * 1920;
  // Watermark bottom edge clamp: keep source y=0.935 mapped >= 1.015 (safely below frame bottom)
  const wmMaxTy = (0.45 + (0.935 - 0.45) * s - 1.015) * 1920;
  const tx = Math.max(minTx, Math.min(maxTx, txRaw));
  const ty = Math.max(minTy, Math.min(maxTy, Math.min(tyRaw, wmMaxTy)));
  return { scale: s, tx, ty };
}

export interface CinematicBgProps {
  src: BgName;
  scale: number;
  tx?: number;
  ty?: number;
  /** Depth-of-field separation behind foreground character/prop */
  dof?: boolean;
  /** Extra brightness modifier (e.g. dark street outro) */
  brightness?: number;
  /** Optional blur override in px when dof is true */
  blurPx?: number;
  /** Soft dark radial vignette strength 0..1 */
  vignette?: number;
  /** Optional inner overlay locked inside the SAME transformed coordinate space (e.g., bathroom mirror reflection!) */
  lockedChild?: React.ReactNode;
}

export const CinematicBg: React.FC<CinematicBgProps> = ({
  src,
  scale,
  tx = 0,
  ty = 0,
  dof = false,
  brightness,
  blurPx = 2.5,
  vignette = 0.56,
  lockedChild,
}) => {
  const c = clampBgTransform(scale, tx, ty);
  const bVal = brightness ?? (dof ? 0.76 : 0.94);
  const filterStr = dof
    ? `blur(${blurPx}px) brightness(${bVal.toFixed(2)}) contrast(1.06)`
    : `brightness(${bVal.toFixed(2)}) contrast(1.03)`;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#07080D' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '42% 45%',
          transform: `translate(${c.tx.toFixed(2)}px, ${c.ty.toFixed(2)}px) scale(${c.scale.toFixed(4)})`,
          willChange: 'transform',
        }}
      >
        <img
          src={staticFile(`frozen2d/bgs/${src}`)}
          alt=""
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '42% 45%',
            filter: filterStr,
            display: 'block',
          }}
        />
        {lockedChild}
      </div>

      {/* Soft cinematic radial vignette for depth separation */}
      {vignette > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(ellipse 72% 62% at 50% 44%, rgba(0,0,0,0) 38%, rgba(4,6,12,${vignette.toFixed(2)}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};

// ------------------------------------------------------------------ Frozen Rain (pure crisp 2D)
const RAIN_SEEDS = Array.from({ length: 42 }, (_, i) => {
  const r = (k: number) => {
    const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    x: r(1) * 1160 - 40,
    y: r(2) * 1980 - 30,
    len: 36 + r(3) * 86,
    w: 2.2 + r(4) * 3.0,
    op: 0.28 + r(5) * 0.46,
    isDrop: i % 3 === 0,
    rad: 4.5 + r(6) * 7.5,
    phase: r(7) * Math.PI * 2,
  };
});

export const FrozenRain: React.FC<{
  /** 0 = falling fast, 1 = completely frozen mid-air */
  freezeAmount: number;
  parallaxX?: number;
  parallaxY?: number;
  opacity?: number;
}> = ({ freezeAmount, parallaxX = 0, parallaxY = 0, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // When freezeAmount < 1, rain streams down steeply; at 1 it locks crisp with only subtle glossy hover!
  const speed = (1 - freezeAmount) * 1900;

  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        transform: `translate(${(parallaxX * 1.35).toFixed(2)}px, ${(parallaxY * 1.35).toFixed(2)}px)`,
      }}
    >
      {RAIN_SEEDS.map((d, idx) => {
        const yRaw = (d.y + t * speed + Math.sin(t * 0.9 + d.phase) * 3.5 * freezeAmount) % 2040;
        const y = yRaw - 60;
        const x = d.x - (yRaw * 0.14 * (1 - freezeAmount));
        if (d.isDrop && freezeAmount > 0.25) {
          return (
            <g key={idx} opacity={d.op * freezeAmount} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
              <ellipse cx={0} cy={0} rx={d.rad * 0.72} ry={d.rad * 1.15} fill="rgba(218, 240, 255, 0.42)" stroke="rgba(240, 250, 255, 0.85)" strokeWidth={2} />
              <circle cx={-d.rad * 0.2} cy={-d.rad * 0.35} r={d.rad * 0.28} fill="#FFFFFF" opacity={0.9} />
            </g>
          );
        }
        return (
          <line
            key={idx}
            x1={x}
            y1={y}
            x2={x - d.len * 0.16}
            y2={y + d.len * (freezeAmount > 0.6 ? 0.85 : 1.15)}
            stroke="#DCEEFF"
            strokeWidth={d.w}
            strokeLinecap="round"
            opacity={d.op}
          />
        );
      })}
    </svg>
  );
};

// ------------------------------------------------------------------ Frozen Dust / Atmospheric Motes
const DUST_SEEDS = Array.from({ length: 34 }, (_, i) => {
  const r = (k: number) => {
    const x = Math.sin((i + 1) * 91.7 + k * 213.3) * 19532.317;
    return x - Math.floor(x);
  };
  return {
    x: r(1) * 1080,
    y: r(2) * 1800,
    rad: 2.2 + r(3) * 5.2,
    op: 0.24 + r(4) * 0.50,
    phase: r(5) * Math.PI * 2,
    speed: 0.35 + r(6) * 0.55,
  };
});

export const FrozenDust: React.FC<{
  color?: string;
  parallaxX?: number;
  parallaxY?: number;
  opacity?: number;
}> = ({ color = '#FFF2CF', parallaxX = 0, parallaxY = 0, opacity = 0.85 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        transform: `translate(${(parallaxX * 1.35).toFixed(2)}px, ${(parallaxY * 1.35).toFixed(2)}px)`,
      }}
    >
      {DUST_SEEDS.map((m, i) => {
        const x = m.x + Math.sin(t * m.speed + m.phase) * 8;
        const y = m.y + Math.cos(t * m.speed * 0.8 + m.phase) * 6;
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={m.rad}
            fill={color}
            opacity={m.op * (0.75 + 0.25 * Math.sin(t * 1.8 + m.phase))}
          />
        );
      })}
    </svg>
  );
};

// ------------------------------------------------------------------ Alley Mist Layer (soft pure CSS gradients, zero turbulence!)
export const AlleyMist: React.FC<{ parallaxX?: number; opacity?: number }> = ({
  parallaxX = 0,
  opacity = 0.65,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drift = Math.sin((frame / fps) * 0.38) * 32;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity,
        transform: `translateX(${(parallaxX * 1.35 + drift).toFixed(1)}px)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -200,
          right: -200,
          top: '44%',
          height: 520,
          background:
            'radial-gradient(ellipse 60% 45% at 48% 55%, rgba(168, 194, 210, 0.30) 0%, rgba(135, 160, 180, 0.14) 45%, rgba(0,0,0,0) 78%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -200,
          right: -200,
          top: '56%',
          height: 440,
          background:
            'radial-gradient(ellipse 52% 42% at 62% 50%, rgba(255, 62, 74, 0.14) 0%, rgba(100, 30, 38, 0.06) 50%, rgba(0,0,0,0) 80%)',
        }}
      />
    </div>
  );
};

// ------------------------------------------------------------------ Sleek Holographic Wrist Timer
export const WristTimer: React.FC<{
  text: string;
  glitch?: boolean;
  scale?: number;
  width?: number;
  label?: string;
}> = ({ text, glitch = false, scale = 1, width = 230, label }) => {
  const frame = useCurrentFrame();

  // Glitch happens ONLY inside this small hologram pill — NEVER flashes the whole screen!
  const glitchTick = Math.floor(frame / 2);
  const glitchModes = ['59:59', '88:88', '5?:59', 'E8:88', '88:00', '59:88'];
  const displayText = glitch ? glitchModes[glitchTick % glitchModes.length] : text;
  const jitterX = glitch ? Math.sin(frame * 17.3) * 5.5 : 0;
  const jitterY = glitch ? Math.cos(frame * 13.7) * 2.5 : 0;
  const redFlicker = glitch ? 0.72 + (frame % 3 === 0 ? 0.28 : 0.06) : 1;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: `translate(${jitterX.toFixed(1)}px, ${jitterY.toFixed(1)}px) scale(${scale})`,
        transformOrigin: '50% 50%',
        opacity: redFlicker,
      }}
    >
      {/* Subtle projection beam from wrist */}
      <div
        style={{
          padding: '12px 22px',
          minWidth: width,
          borderRadius: 16,
          background: glitch
            ? 'rgba(58, 6, 12, 0.88)'
            : 'rgba(22, 6, 10, 0.82)',
          border: `3px solid ${glitch ? '#FF4D4D' : '#FF2E3D'}`,
          boxShadow: glitch
            ? '0 0 26px rgba(255, 45, 55, 0.88), inset 0 0 18px rgba(255, 60, 60, 0.42)'
            : '0 0 22px rgba(255, 34, 52, 0.72), inset 0 0 14px rgba(255, 40, 56, 0.28)',
          textAlign: 'center',
          fontFamily: 'Inter, monospace, sans-serif',
          fontWeight: 900,
          letterSpacing: '0.06em',
          color: '#FF3B47',
          textShadow: '0 0 14px rgba(255, 40, 52, 0.95)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {label && (
          <div style={{ fontSize: 16, letterSpacing: '0.18em', color: '#FF9DA4', marginBottom: 2 }}>
            {label}
          </div>
        )}
        <div style={{ fontSize: 52, lineHeight: 1 }}>{displayText}</div>
        {/* Subtle horizontal hologram scanline strip */}
        {glitch && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: `${(frame * 23) % 100}%`,
              height: 5,
              background: 'rgba(255, 190, 190, 0.65)',
            }}
          />
        )}
      </div>
      {/* Little triangular projection emitter tip */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '14px solid transparent',
          borderRight: '14px solid transparent',
          borderTop: '16px solid rgba(255, 46, 61, 0.75)',
          marginTop: -1,
        }}
      />
    </div>
  );
};

// ------------------------------------------------------------------ Cartoon Falling Coffee Cup ECU Prop
export const CoffeeCupProp: React.FC<{ scale?: number; tilt?: number }> = ({
  scale = 1,
  tilt = 132,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const floatY = Math.sin((frame / fps) * 1.9) * 8;

  return (
    <svg
      width={720}
      height={760}
      viewBox="-360 -380 720 760"
      style={{
        overflow: 'visible',
        transform: `translateY(${floatY.toFixed(1)}px) scale(${scale})`,
        filter: 'drop-shadow(0px 26px 40px rgba(0,0,0,0.58)) drop-shadow(-8px -6px 18px rgba(255, 196, 108, 0.35))',
      }}
    >
      {/* Frozen liquid splash arcs emerging directly from the cup mouth */}
      <g>
        <path
          d="M -78 46 C -152 84 -208 66 -232 146 C -172 162 -112 118 -46 92 Z"
          fill="#4A2716"
          stroke="#141418"
          strokeWidth={8}
          strokeLinejoin="round"
        />
        <path
          d="M -22 68 C -10 156 84 226 178 166 C 122 146 66 108 16 56 Z"
          fill="#5B311B"
          stroke="#141418"
          strokeWidth={8}
          strokeLinejoin="round"
        />
        <path
          d="M -42 92 C -46 188 8 258 -18 308 C 28 274 52 212 2 96 Z"
          fill="#3E1F10"
          stroke="#141418"
          strokeWidth={8}
          strokeLinejoin="round"
        />
        {/* Glossy crema highlight arcs */}
        <path d="M -178 110 Q -140 94 -100 90" fill="none" stroke="#C6976A" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
        <path d="M 48 138 Q 92 168 134 162" fill="none" stroke="#C6976A" strokeWidth={7} strokeLinecap="round" opacity={0.85} />
        {/* Individual suspended droplets */}
        {[
          { x: -245, y: 185, r: 16 },
          { x: -165, y: 215, r: 22 },
          { x: -85, y: 248, r: 13 },
          { x: 108, y: 248, r: 20 },
          { x: 205, y: 210, r: 15 },
          { x: 235, y: 112, r: 18 },
          { x: -218, y: 38, r: 12 },
          { x: 64, y: 300, r: 14 },
        ].map((d, i) => (
          <g key={i} transform={`translate(${d.x}, ${d.y})`}>
            <circle cx={0} cy={0} r={d.r} fill="#4D2916" stroke="#141418" strokeWidth={7} />
            <circle cx={-d.r * 0.3} cy={-d.r * 0.32} r={d.r * 0.28} fill="#E4C19B" />
          </g>
        ))}
      </g>

      {/* Tilted takeaway coffee cup */}
      <g transform={`rotate(${tilt})`}>
        {/* Cup body */}
        <path
          d="M -92 -135 L 92 -135 L 68 128 L -68 128 Z"
          fill="#F7F3EC"
          stroke="#141418"
          strokeWidth={10}
          strokeLinejoin="round"
        />
        {/* Kraft cardboard sleeve */}
        <path
          d="M -85 -46 L 85 -46 L 76 58 L -76 58 Z"
          fill="#C98C52"
          stroke="#141418"
          strokeWidth={9}
          strokeLinejoin="round"
        />
        {/* Cute cup logo circle */}
        <circle cx={0} cy={6} r={24} fill="#F5B82E" stroke="#141418" strokeWidth={6} />
        {/* Rim & popped-off lid hovering slightly */}
        <rect x={-102} y={-152} width={204} height={24} rx={8} fill="#ECE6DC" stroke="#141418" strokeWidth={9} />
        <g transform="translate(24, -206) rotate(14)">
          <path
            d="M -102 22 L -94 -8 L 94 -8 L 102 22 Z"
            fill="#F7F3EC"
            stroke="#141418"
            strokeWidth={9}
            strokeLinejoin="round"
          />
          <rect x={-78} y={-24} width={156} height={18} rx={6} fill="#FFFFFF" stroke="#141418" strokeWidth={9} />
        </g>
      </g>
    </svg>
  );
};

// ------------------------------------------------------------------ ANSWERS Stamped Paper Prop
export const AnswersPaperProp: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <svg width={180} height={220} viewBox="0 0 180 220" style={{ transform: `scale(${scale})`, overflow: 'visible' }}>
    <rect x={8} y={10} width={160} height={198} rx={8} fill="#F8F4EA" stroke="#141418" strokeWidth={7} />
    <line x1={30} y1={46} x2={146} y2={46} stroke="#9A948A" strokeWidth={6} strokeLinecap="round" />
    <line x1={30} y1={72} x2={132} y2={72} stroke="#9A948A" strokeWidth={6} strokeLinecap="round" />
    <line x1={30} y1={98} x2={140} y2={98} stroke="#9A948A" strokeWidth={6} strokeLinecap="round" />
    <line x1={30} y1={164} x2={122} y2={164} stroke="#9A948A" strokeWidth={6} strokeLinecap="round" />
    {/* Bold red rubber stamp */}
    <g transform="translate(88, 128) rotate(-14)">
      <rect x={-64} y={-22} width={128} height={44} rx={6} fill="rgba(255,46,56,0.14)" stroke="#E32636" strokeWidth={6} />
      <text
        x={0}
        y={8}
        textAnchor="middle"
        fontFamily="Inter, Arial, sans-serif"
        fontWeight={900}
        fontSize={24}
        fill="#E32636"
        letterSpacing="0.06em"
      >
        ANSWERS
      </text>
    </g>
  </svg>
);

// ------------------------------------------------------------------ Alley Puddle Expanding White Ripples
export const PuddleRipples: React.FC<{
  cx: number;
  cy: number;
  localFrame: number;
  active: boolean;
}> = ({ cx, cy, localFrame, active }) => {
  if (!active || localFrame < 0) return null;
  const rings = [0, 18, 36]; // staggered crisp ripples matching "*step... step...*"

  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      {rings.map((offset, idx) => {
        const rf = localFrame - offset;
        if (rf < 0) return null;
        const cycle = (rf % 54) / 54;
        const rx = 28 + cycle * 240;
        const ry = 9 + cycle * 72;
        const op = (1 - cycle) * 0.92;
        return (
          <g key={idx}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={6 * (1 - cycle * 0.55)}
              opacity={op}
            />
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx * 0.72}
              ry={ry * 0.72}
              fill="none"
              stroke="#C9ECFF"
              strokeWidth={3.5 * (1 - cycle * 0.5)}
              opacity={op * 0.75}
            />
          </g>
        );
      })}
    </svg>
  );
};
