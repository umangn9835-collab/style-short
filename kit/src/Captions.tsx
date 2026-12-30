// The captions, set per film (FilmDef.captions) from the reference's teardown. The defaults are the worked example's
// reference, measured with reverse-video: one word at a time, 0.13 s ahead of the voice, centred at 70.4% of the
// height, white #FCFCFA in a heavy grotesque (Archivo Black, open licence), cap height about 55 px, a thin near-black
// outline and a soft drop shadow, the transcript's own case and punctuation.
// The cold test's reference (another channel) used three words at 78.2% in a bold sans: { words: 3, y: 0.782,
// lead: 0.1, font: 'Inter', weight: 700, size: 72, stroke: 5 }. A group never runs across a comma or a full stop.
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { CaptionStyle, Word } from './types';

export const DEFAULT_CAPTIONS: CaptionStyle = {
  words: 1,
  minHold: 0.65,
  y: 0.704,
  lead: 0.13,
  font: 'CapSans',
  weight: 900,
  size: 74,
  color: '#FCFCFA',
  stroke: 6,
  strokeColor: '#080606',
  shadow: '0px 4px 8px rgba(0,0,0,0.55)',
};

interface Group {
  s: number;
  e: number;
  text: string;
}

/** words in groups of `per`, broken at punctuation; a group that would be gone in under minHold takes one more */
function groups(words: Word[], per: number, minHold: number): Group[] {
  const out: Group[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (!cur.length) return;
    out.push({ s: cur[0].s, e: cur[cur.length - 1].e, text: cur.map((w) => w.w + w.p).join(' ').replace(/["“”]/g, '') });
    cur = [];
  };
  for (let i = 0; i < words.length; i++) {
    cur.push(words[i]);
    if (per > 1 && /[.,!?;:]/.test(words[i].p)) {
      flush();
      continue;
    }
    if (cur.length >= per) {
      const nxt = words[i + 1];
      if (per > 1 && nxt && cur.length < per + 1 && nxt.s - cur[0].s < minHold) continue;
      flush();
    }
  }
  flush();
  return out;
}

export const Captions: React.FC<{ words: Word[]; style?: Partial<CaptionStyle> }> = ({ words, style }) => {
  const c = { ...DEFAULT_CAPTIONS, ...style };
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  const gs = React.useMemo(() => groups(words, c.words, c.minHold), [words, c.words, c.minHold]);
  let active: Group | null = null;
  for (let i = 0; i < gs.length; i++) {
    const on = gs[i].s - c.lead;
    const off = i + 1 < gs.length ? Math.max(gs[i + 1].s - c.lead, gs[i].e) : gs[i].e + 0.6;
    if (t >= on && t < off) active = gs[i];
  }
  if (!active) return null;

  // Bouncy pop-in scale (110ms) when popIn is enabled
  let popScale = 1;
  if (c.popIn) {
    const dt = Math.max(0, t - (active.s - c.lead));
    const u = Math.min(1, dt / 0.13);
    popScale = u < 0.55 ? 0.72 + (u / 0.55) * 0.40 : 1.12 - ((u - 0.55) / 0.45) * 0.12;
  }

  const redSet = new Set((c.accentRed ?? []).map((x) => x.toUpperCase()));
  const amberSet = new Set((c.accentAmber ?? []).map((x) => x.toUpperCase()));
  const tokens = active.text.split(' ');
  const pickColor = (tok: string) => {
    const clean = tok.replace(/^[.,!?;:—"“”]+|[.,!?;:—"“”]+$/g, '').toUpperCase();
    if (redSet.has(clean)) return '#ff3848';
    if (amberSet.has(clean)) return '#ffcc2b';
    return c.color;
  };

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          top: height * c.y,
          transform: `translateY(-50%) scale(${popScale.toFixed(3)})`,
          textAlign: 'center',
          fontFamily: c.font,
          fontWeight: c.weight,
          fontSize: c.size,
          lineHeight: 1.06,
          letterSpacing: c.font === 'CapSans' ? '-0.02em' : '0.005em',
          color: c.color,
          WebkitTextStroke: c.stroke ? `${c.stroke}px ${c.strokeColor}` : undefined,
          paintOrder: 'stroke fill',
          textShadow: c.shadow,
          whiteSpace: c.words > 1 ? 'nowrap' : undefined,
        }}
      >
        {c.accentRed || c.accentAmber
          ? tokens.map((tok, i) => (
              <span key={i} style={{ color: pickColor(tok) }}>
                {i > 0 ? ' ' : ''}
                {tok}
              </span>
            ))
          : active.text}
      </div>
    </AbsoluteFill>
  );
};
