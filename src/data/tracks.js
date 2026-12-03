/**
 * 13 original procedural music tracks for Cluck Rush V2-G (100% Web Audio synthesized).
 * Each track defines BPM, scale (Hz), 16-step melody/bass/percussion patterns, and timbre.
 */

const C_MAJ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const G_MAJ = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88];
const D_MIN = [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33];
const A_MIN = [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0];
const F_MAJ = [174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0];
const E_MIX = [164.81, 185.0, 207.65, 220.0, 246.94, 293.66, 329.63, 369.99];

export const TRACKS = [
  {
    id: 'menu_theme',
    title: 'Porch Swing Morning',
    bpm: 96,
    region: null,
    wave: 'triangle',
    bassWave: 'sine',
    scale: C_MAJ,
    melody: [0, -1, 2, 4, 5, -1, 4, 2, 3, -1, 2, 1, 0, -1, 4, -1],
    bass: [0, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1, 0, -1, 3, -1],
    perc: [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0],
  },
  {
    id: 'hoedown_sprint',
    title: 'Hoedown Sprint',
    bpm: 138,
    region: 'meadow',
    wave: 'triangle',
    bassWave: 'sine',
    scale: C_MAJ,
    melody: [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 0],
    bass: [0, -1, 3, -1, 0, -1, 4, -1, 3, -1, 0, -1, 4, -1, 3, -1],
    perc: [1, 0, 2, 0, 1, 2, 2, 0, 1, 0, 2, 0, 1, 0, 2, 2],
  },
  {
    id: 'barn_dance_polka',
    title: 'Barn Dance Polka',
    bpm: 146,
    region: 'meadow',
    wave: 'sawtooth',
    bassWave: 'triangle',
    scale: G_MAJ,
    melody: [4, 5, 4, 2, 0, 2, 4, 5, 7, 5, 4, 2, 3, 2, 1, 0],
    bass: [0, 4, 0, 4, 3, 4, 3, 4, 0, 4, 0, 4, 2, 3, 4, 0],
    perc: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
  },
  {
    id: 'sunrise_banjo',
    title: 'Sunrise Banjo',
    bpm: 128,
    region: 'meadow',
    wave: 'triangle',
    bassWave: 'sine',
    scale: G_MAJ,
    melody: [0, 3, 4, 7, 5, 4, 3, 2, 0, 2, 4, 5, 4, 3, 2, -1],
    bass: [0, -1, -1, 3, 0, -1, 4, -1, 3, -1, 0, -1, 2, -1, 0, -1],
    perc: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0],
  },
  {
    id: 'midday_shuffle',
    title: 'Midday Shuffle',
    bpm: 132,
    region: 'meadow',
    wave: 'square',
    bassWave: 'triangle',
    scale: F_MAJ,
    melody: [0, -1, 2, 3, 5, 3, 2, 0, 4, -1, 5, 7, 5, 4, 2, 1],
    bass: [0, 0, -1, 2, 3, 3, -1, 4, 0, 0, -1, 3, 4, -1, 2, 0],
    perc: [1, 0, 2, 2, 1, 0, 2, 0, 1, 0, 2, 2, 1, 2, 2, 0],
  },
  {
    id: 'harvest_waltz',
    title: 'Harvest Waltz',
    bpm: 124,
    region: 'autumn',
    wave: 'triangle',
    bassWave: 'sine',
    scale: F_MAJ,
    melody: [4, 5, 7, 5, 4, 2, 3, 4, 5, 4, 2, 0, 2, 3, 4, -1],
    bass: [0, -1, 3, 0, -1, 3, 2, -1, 4, 2, -1, 4, 0, -1, 3, -1],
    perc: [1, 0, 0, 2, 0, 0, 1, 0, 0, 2, 0, 0, 1, 0, 2, 0],
  },
  {
    id: 'stormy_fiddle',
    title: 'Stormy Fiddle',
    bpm: 152,
    region: 'alpine',
    wave: 'sawtooth',
    bassWave: 'triangle',
    scale: D_MIN,
    melody: [0, 2, 4, 7, 6, 4, 2, 4, 0, 3, 5, 7, 5, 3, 2, 0],
    bass: [0, 0, 4, 4, 3, 3, 2, 2, 0, 0, 5, 5, 4, 4, 0, 0],
    perc: [1, 2, 1, 2, 1, 1, 2, 2, 1, 2, 1, 2, 1, 2, 1, 2],
  },
  {
    id: 'moonlit_chase',
    title: 'Moonlit Chase',
    bpm: 140,
    region: 'autumn',
    wave: 'sine',
    bassWave: 'triangle',
    scale: A_MIN,
    melody: [0, 4, 3, 2, 0, 5, 4, 2, 7, 5, 4, 3, 2, 1, 0, -1],
    bass: [0, -1, 0, -1, 3, -1, 3, -1, 4, -1, 2, -1, 0, -1, 4, -1],
    perc: [1, 0, 2, 0, 1, 2, 0, 2, 1, 0, 2, 0, 1, 2, 2, 0],
  },
  {
    id: 'winter_sleigh',
    title: 'Winter Sleigh',
    bpm: 142,
    region: 'winter',
    wave: 'sine',
    bassWave: 'triangle',
    scale: C_MAJ,
    melody: [7, 5, 4, 5, 7, 7, 7, -1, 5, 4, 2, 4, 5, 5, 5, -1],
    bass: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 2, -1, 0, -1, 3, -1],
    perc: [2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2],
  },
  {
    id: 'dusty_trail',
    title: 'Dusty Trail',
    bpm: 134,
    region: 'ranch',
    wave: 'sawtooth',
    bassWave: 'sine',
    scale: E_MIX,
    melody: [0, 0, 3, 4, 5, 4, 3, 0, 7, 5, 4, 3, 2, 0, 3, 0],
    bass: [0, -1, 0, 4, 3, -1, 3, 4, 0, -1, 0, 5, 4, -1, 3, 0],
    perc: [1, 0, 2, 0, 1, 0, 1, 2, 1, 0, 2, 0, 1, 2, 2, 0],
  },
  {
    id: 'alpine_yodel',
    title: 'Alpine Yodel',
    bpm: 144,
    region: 'alpine',
    wave: 'triangle',
    bassWave: 'sine',
    scale: G_MAJ,
    melody: [0, 7, 4, 7, 5, 7, 4, 2, 3, 7, 5, 7, 4, 5, 2, 0],
    bass: [0, -1, 4, -1, 3, -1, 4, -1, 0, -1, 4, -1, 2, -1, 0, -1],
    perc: [1, 0, 2, 0, 1, 0, 2, 2, 1, 0, 2, 0, 1, 0, 2, 0],
  },
  {
    id: 'lavender_afternoon',
    title: 'Lavender Afternoon',
    bpm: 122,
    region: 'lavender',
    wave: 'sine',
    bassWave: 'sine',
    scale: F_MAJ,
    melody: [0, 2, 4, 7, 5, 4, 2, -1, 3, 5, 7, 5, 4, 2, 0, -1],
    bass: [0, -1, -1, 4, 2, -1, -1, 4, 3, -1, -1, 4, 0, -1, 3, -1],
    perc: [1, 0, 0, 2, 0, 0, 2, 0, 1, 0, 0, 2, 0, 0, 2, 0],
  },
  {
    id: 'chiptune_chicken',
    title: 'Chiptune Chicken',
    bpm: 156,
    region: null,
    wave: 'square',
    bassWave: 'square',
    scale: C_MAJ,
    melody: [0, 4, 7, 5, 4, 7, 5, 2, 0, 3, 5, 7, 5, 3, 4, 0],
    bass: [0, 0, 4, 4, 3, 3, 5, 5, 0, 0, 2, 2, 4, 4, 0, 0],
    perc: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
  },
  {
    id: 'cluck_disco',
    title: 'Cluck Disco',
    bpm: 124,
    region: null,
    wave: 'sawtooth',
    bassWave: 'triangle',
    scale: A_MIN,
    melody: [0, -1, 4, 5, 7, -1, 5, 4, 3, -1, 5, 4, 2, -1, 4, 0],
    bass: [0, 7, 0, 7, 3, 5, 3, 5, 4, 7, 4, 7, 2, 5, 4, 0],
    perc: [1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2],
  },
];

export function getTrackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[1];
}

/**
 * Resolve which track should play given user music preference, mode, and active region.
 * @param {string} pref - 'auto' | 'shuffle' | 'off' | trackId
 * @param {'menu'|'run'|'paused'} mode
 * @param {string} regionId
 * @param {number} [shuffleIndex=0]
 */
export function resolveActiveTrack(pref, mode, regionId, shuffleIndex = 0) {
  if (pref === 'off' || mode === 'paused') return null;
  if (pref && pref !== 'auto' && pref !== 'shuffle') {
    return getTrackById(pref);
  }
  if (mode === 'menu') return getTrackById('menu_theme');
  if (pref === 'shuffle') {
    const runTracks = TRACKS.filter((t) => t.id !== 'menu_theme');
    return runTracks[Math.abs(shuffleIndex) % runTracks.length];
  }
  // Auto: match region's signature track
  const match = TRACKS.find((t) => t.region === regionId);
  return match || getTrackById('hoedown_sprint');
}
