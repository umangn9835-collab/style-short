import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';

export interface SilhouetteRigProps {
  scale?: number;
  /** Raise wrist showing the red 00:42:10 hologram */
  showTimer?: boolean;
  wristSlot?: React.ReactNode;
  style?: React.CSSProperties;
  /** Subtle approach progress 0..1 */
  stepPhase?: number;
}

export const SilhouetteRig: React.FC<SilhouetteRigProps> = ({
  scale = 1,
  showTimer = true,
  wristSlot,
  style,
  stepPhase = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const breath = Math.sin((frame / fps) * 1.45) * 4;
  const sway = Math.sin(stepPhase * Math.PI * 2) * 2.2;
  const eyePulse = 0.86 + 0.14 * Math.sin((frame / fps) * 3.8);

  return (
    <div
      style={{
        position: 'absolute',
        width: 520,
        height: 880,
        pointerEvents: 'none',
        transform: `scale(${scale})`,
        transformOrigin: '50% 100%',
        WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 76%, rgba(0,0,0,0) 100%)',
        maskImage: 'linear-gradient(to bottom, #000 0%, #000 76%, rgba(0,0,0,0) 100%)',
        filter: 'drop-shadow(0px 0px 18px rgba(255, 38, 56, 0.42)) drop-shadow(0px 20px 36px rgba(0, 0, 0, 0.78))',
        ...style,
      }}
    >
      <svg width={520} height={880} viewBox="0 0 520 880" style={{ overflow: 'visible' }}>
        <g transform={`translate(260, ${850 + breath * 0.4}) rotate(${sway})`}>
          {/* Cloak / Coat body */}
          <path
            d="M -112 -520
               C -168 -470 -196 -340 -204 -180
               L -214 40
               L 214 40
               L 202 -180
               C 192 -340 166 -470 112 -520
               C 64 -556 -64 -556 -112 -520 Z"
            fill="#07070B"
            stroke="#1B0A0E"
            strokeWidth={5}
            strokeLinejoin="round"
          />
          {/* Crisp red neon rim light along right and hood edges */}
          <path
            d="M 104 -522 C 158 -474 188 -342 198 -182 L 208 10"
            fill="none"
            stroke="#FF3347"
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.78}
          />
          <path
            d="M -104 -522 C -158 -474 -186 -342 -196 -182"
            fill="none"
            stroke="#FF3347"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.34}
          />

          {/* Pointed menacing hood */}
          <g transform={`translate(0, ${-560 + breath * 0.6})`}>
            <path
              d="M -116 44
                 C -132 -54 -102 -176 -8 -210
                 C 92 -180 132 -54 118 44
                 C 76 74 -76 74 -116 44 Z"
              fill="#060609"
              stroke="#1C0B0F"
              strokeWidth={5}
              strokeLinejoin="round"
            />
            {/* Red rim along hood edge */}
            <path
              d="M -8 -206 C 84 -176 126 -54 114 38"
              fill="none"
              stroke="#FF3347"
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.85}
            />
            {/* Inner pitch-black void under hood */}
            <path
              d="M -78 24 C -84 -52 -52 -136 0 -144 C 52 -136 84 -52 78 24 C 46 52 -46 52 -78 24 Z"
              fill="#020204"
            />

            {/* SHARP GLOWING CRIMSON SLIT EYES */}
            <g opacity={eyePulse}>
              {/* Left crimson glow */}
              <ellipse cx={-30} cy={-38} rx={24} ry={10} fill="rgba(255,34,54,0.28)" transform="rotate(11 -30 -38)" />
              <path
                d="M -52 -44 L -12 -34 L -18 -27 L -48 -35 Z"
                fill="#FF2A3D"
              />
              <path d="M -46 -40 L -18 -33" stroke="#FFD6DB" strokeWidth={2.5} strokeLinecap="round" />

              {/* Right crimson glow */}
              <ellipse cx={30} cy={-38} rx={24} ry={10} fill="rgba(255,34,54,0.28)" transform="rotate(-11 30 -38)" />
              <path
                d="M 52 -44 L 12 -34 L 18 -27 L 48 -35 Z"
                fill="#FF2A3D"
              />
              <path d="M 46 -40 L 18 -33" stroke="#FFD6DB" strokeWidth={2.5} strokeLinecap="round" />
            </g>
          </g>

          {/* Soft bottom gradient fade so silhouette emerges naturally from alley mist */}
          <defs>
            <linearGradient id="silFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#07070B" stopOpacity="1" />
              <stop offset="76%" stopColor="#07070B" stopOpacity="1" />
              <stop offset="100%" stopColor="#07070B" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Cloak lower mist veil */}
          <rect x={-230} y={-80} width={460} height={150} fill="url(#silFade)" opacity={0} />
          {/* Raised forearm holding glowing red 00:42:10 wrist hologram */}
          {showTimer && (
            <g transform={`translate(-88, ${-396 + breath * 0.4}) rotate(-18)`}>
              <path
                d="M -28 0 C -54 28 -58 76 -40 124 L 6 116 C -2 74 10 38 26 10 Z"
                fill="#07070B"
                stroke="#FF3347"
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
              <path
                d="M -38 112 L 82 88 L 90 128 L -28 152 Z"
                fill="#050508"
                stroke="#220A0F"
                strokeWidth={4}
                strokeLinejoin="round"
              />
              <path d="M 64 92 L 82 88 L 90 128 L 72 132" fill="none" stroke="#FF3347" strokeWidth={4} strokeLinecap="round" />
              {wristSlot && (
                <g transform="translate(88, 62) rotate(18)">
                  {wristSlot}
                </g>
              )}
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
