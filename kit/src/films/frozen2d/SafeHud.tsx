import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export interface WordItem {
  w: string;
  s: number;
  e: number;
  line: string;
  act: string;
  whisper: boolean;
}

const RED_WORDS = new Set([
  '12:00', 'PM', '59:59', 'FREEZES', 'GLITCHING', '00:42:10', '40', '41', '12:04', 'STEP', 'DEAD',
]);
const AMBER_WORDS = new Set([
  'GREY', 'HAIR', 'YOU', 'UNTOUCHABLE', 'FIRST', 'HONEST', 'HOUR', 'FROZEN', 'ANSWERS', 'STEAK', 'ROOFTOP',
]);

function cleanKey(token: string) {
  return token.replace(/[^a-zA-Z0-9:]/g, '').toUpperCase();
}

interface CapGroup {
  s: number;
  e: number;
  words: WordItem[];
  whisper: boolean;
}

/** Group words into snappy 1–3 big punchy words, never crossing sentence breaks or lines. */
function buildGroups(words: WordItem[]): CapGroup[] {
  const groups: CapGroup[] = [];
  let cur: WordItem[] = [];

  const flush = () => {
    if (!cur.length) return;
    groups.push({
      s: cur[0].s,
      e: cur[cur.length - 1].e,
      words: cur,
      whisper: cur[0].whisper,
    });
    cur = [];
  };

  for (let i = 0; i < words.length; i++) {
    const wd = words[i];
    if (cur.length && wd.line !== cur[0].line) flush();

    // Standalone punch words for maximum viral retention
    const k = cleanKey(wd.w);
    const solo = k === '59:59' || k === '00:42:10' || k === 'UNTOUCHABLE' || k === 'GLITCHING' || k === 'FREEZES';
    if (solo) {
      flush();
      groups.push({ s: wd.s, e: wd.e, words: [wd], whisper: wd.whisper });
      continue;
    }

    cur.push(wd);
    const charLen = cur.reduce((a, b) => a + b.w.length, 0);
    const endsPunct = /[.!?,:]$/.test(wd.w);
    if (endsPunct || cur.length >= 3 || (cur.length >= 2 && charLen >= 13)) {
      flush();
    }
  }
  flush();
  return groups;
}

export const SafeTopBadge: React.FC<{
  text: string;
  accent?: 'red' | 'amber' | 'slate';
  pulse?: boolean;
  startFrame?: number;
}> = ({ text, accent = 'red', pulse = false, startFrame = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lf = Math.max(0, frame - startFrame);
  const pop = spring({ frame: lf, fps, config: { damping: 14, stiffness: 220, mass: 0.7 } });

  const dotColor = accent === 'red' ? '#FF3B3B' : accent === 'amber' ? '#FFD23F' : '#9CC9EE';
  const dotOp = pulse ? 0.55 + 0.45 * Math.abs(Math.sin((frame / fps) * 4.5)) : 1;

  return (
    <div
      style={{
        position: 'absolute',
        top: 176, // strictly inside top: 150px..280px YouTube Shorts safe zone!
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        transform: `translateY(${((1 - pop) * -22).toFixed(1)}px) scale(${(0.86 + pop * 0.14).toFixed(3)})`,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 16,
          padding: '15px 34px',
          borderRadius: 999,
          background: 'rgba(10, 12, 18, 0.86)',
          border: '2.5px solid rgba(255, 255, 255, 0.24)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22)',
        }}
      >
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: dotColor,
            boxShadow: `0 0 14px ${dotColor}`,
            opacity: dotOp,
          }}
        />
        <span
          style={{
            fontFamily: 'Inter, Arial, sans-serif',
            fontWeight: 900,
            fontSize: 38,
            letterSpacing: '0.10em',
            color: '#F9FAFC',
            lineHeight: 1,
          }}
        >
          {text}
        </span>
      </div>
    </div>
  );
};

export const SafeCaptions: React.FC<{ words: WordItem[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const groups = React.useMemo(() => buildGroups(words), [words]);

  let active: CapGroup | null = null;
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const lead = 0.04;
    const on = g.s - lead;
    const nxt = groups[i + 1];
    // Don't linger into a long dramatic silence gap (>0.4s)
    const gapToNext = nxt ? nxt.s - g.e : 0.45;
    const off = nxt && gapToNext < 0.35 ? nxt.s - lead : g.e + 0.16;
    if (t >= on && t < off) {
      active = g;
      break;
    }
  }
  if (!active) return null;

  const ageFrames = Math.max(0, (t - (active.s - 0.04)) * fps);
  const pop = spring({
    frame: ageFrames,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.65 },
  });
  const sc = 0.78 + pop * 0.22;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 350, // strictly locked in YouTube Shorts lower-center safe zone (above bottom 280px UI)!
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          maxWidth: 800,
          textAlign: 'center',
          fontFamily: 'Inter, "Arial Black", sans-serif',
          fontWeight: 900,
          fontSize: 78,
          lineHeight: 1.05,
          letterSpacing: '-0.02em',
          textTransform: 'uppercase',
          WebkitTextStroke: '11px #000000',
          paintOrder: 'stroke fill',
          filter: 'drop-shadow(0px 8px 18px rgba(0,0,0,0.72))',
          transform: `scale(${sc.toFixed(3)})`,
          transformOrigin: '50% 50%',
          color: '#FFFFFF',
          fontStyle: active.whisper ? 'italic' : 'normal',
        }}
      >
        {active.words.map((wd, idx) => {
          const k = cleanKey(wd.w);
          let col = active!.whisper ? '#FFD6D9' : '#FFFFFF';
          if (RED_WORDS.has(k)) col = '#FF3B3B';
          else if (AMBER_WORDS.has(k)) col = '#FFD23F';
          return (
            <span key={idx} style={{ color: col }}>
              {idx > 0 ? ' ' : ''}
              {wd.w.toUpperCase()}
            </span>
          );
        })}
      </div>
    </div>
  );
};
