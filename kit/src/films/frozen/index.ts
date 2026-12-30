// Sketched Fate: "What If Time Froze for 1 Hour Every Day—Only for You?"
import { FilmDef, Word } from '../../types';
import { END_TIME, Film } from './film';
import wordsData from './words.json';
import linesData from './lines.json';

interface LineTime { i: number; s: number; e: number }
const L = linesData as LineTime[];

export const frozen: FilmDef = {
  id: 'Frozen',
  duration: END_TIME,
  words: wordsData as Word[],
  // Comic speed lines burst on key shock beats: rain freeze, Day 40 grey hair shock, silhouette reveal!
  bursts: [
    { a: L[1].s, b: L[1].s + 0.42, cx: 0.5, cy: 0.35 },
    { a: L[12].s, b: L[12].s + 0.48, cx: 0.5, cy: 0.36 },
    { a: L[20].s + 0.1, b: L[20].s + 0.52, cx: 0.5, cy: 0.38 },
  ],
  captions: {
    words: 2,
    minHold: 0.45,
    y: 0.72,
    lead: 0.08,
    font: 'CapSans',
    weight: 900,
    size: 82,
    color: '#FCFCFA',
    stroke: 10,
    strokeColor: '#0A0810',
    shadow: '0px 6px 14px rgba(0,0,0,0.72)',
    popIn: true,
    accentRed: ['59:59', '00:42:10', '12:00', '12:04', 'GLITCHING', 'ECHO', 'AGES', 'FREEZE', 'FREEZES'],
    accentAmber: ['YOU', 'HOUR', 'UNTOUCHABLE', 'HAIR', 'DAY', '1', '4', '7', '10', '40', '41'],
  },
  voice: 'frozen/voice.wav',
  create: (canvas, o) => Film.create(canvas, o),
};
