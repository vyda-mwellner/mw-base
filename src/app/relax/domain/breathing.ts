export interface BreathPattern {
  readonly id: string;
  readonly label: string;
  /** Seconds in, hold, out, hold. A 0 skips the phase and stays in the name: 4-0-7-8 is not 4-7-8. */
  readonly beat: readonly [number, number, number, number];
  /** Set by ear, not by a meter: at the same level the long breath out of Buteyko sounds far louder than the others. */
  readonly volume: number;
  readonly hint: string;
  readonly cycles: number;
}

/** Every pattern takes about two minutes. */
export const BREATH_PATTERNS: readonly BreathPattern[] = [
  {
    id: 'buteyko',
    label: 'Buteyko',
    beat: [4, 0, 7, 8],
    volume: 0.5,
    hint: 'Vier Sekunden ein, sieben aus, acht mit leerer Lunge halten. Die Pause nach dem Ausatmen bringt herunter, gut am Abend.',
    cycles: 6,
  },
  {
    id: 'box',
    label: 'Box',
    beat: [4, 4, 4, 4],
    volume: 1,
    hint: 'Vier ein, vier halten, vier aus, vier halten. Sammelt, gut vor etwas, das Ruhe braucht.',
    cycles: 8,
  },
  {
    id: 'ruhig',
    label: 'Ruhig',
    beat: [5, 0, 5, 0],
    volume: 1,
    hint: 'Fünf Sekunden ein, fünf aus, ohne Halten. Sechs Atemzüge in der Minute, der Takt, in dem Atem und Puls zusammenfinden.',
    cycles: 12,
  },
];

/** `from` and `to` are how full the lungs are at the start and the end of a phase, 0 to 1. */
const BREATH_PHASES = [
  { label: 'Einatmen', from: 0, to: 1 },
  { label: 'Halten', from: 1, to: 1 },
  { label: 'Ausatmen', from: 1, to: 0 },
  { label: 'Halten', from: 0, to: 0 },
] as const;

const cycleOf = (pattern: BreathPattern): number => pattern.beat.reduce((sum, seconds) => sum + seconds, 0);

export const beatOf = (pattern: BreathPattern): string => pattern.beat.join('-');
export const breathSeconds = (pattern: BreathPattern): number => pattern.cycles * cycleOf(pattern);
export const breathMinutes = (pattern: BreathPattern): number => Math.round(breathSeconds(pattern) / 60);

export interface BreathStep {
  readonly phase: number;
  readonly label: string;
  /** How long the phase is, and which of its seconds runs: counted up, as one counts a breath. */
  readonly seconds: number;
  readonly count: number;
  /** How full the lungs are, 0 to 1. */
  readonly size: number;
  readonly cyclesLeft: number;
  readonly done: boolean;
}

export function breathAt(pattern: BreathPattern, elapsed: number): BreathStep {
  if (elapsed >= breathSeconds(pattern)) {
    return { phase: 0, label: 'Fertig', seconds: 0, count: 0, size: 0, cyclesLeft: 0, done: true };
  }
  const cycle = cycleOf(pattern);
  let within = elapsed % cycle;
  const phase = pattern.beat.findIndex((seconds) => {
    if (within < seconds) return true;
    within -= seconds;
    return false;
  });
  const seconds = pattern.beat[phase];
  const { label, from, to } = BREATH_PHASES[phase];
  return {
    phase,
    label,
    seconds,
    count: Math.floor(within) + 1,
    size: from + ((to - from) * within) / seconds,
    cyclesLeft: pattern.cycles - Math.floor(elapsed / cycle),
    done: false,
  };
}
