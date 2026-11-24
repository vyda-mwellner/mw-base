import type { Track } from '../../ui/sound';

/** The radio stands in the office and is heard there only: out of the room it pauses, and so does its time. */
export const RADIO_ROOM = 'buero';
export const RADIO_MINUTES = [30, 60, 90] as const;

/** One loop that goes round for as long as the radio is on; its file is fetched when it is first tuned in. */
export interface Station {
  readonly id: string;
  readonly label: string;
  readonly load: () => Promise<Track>;
}

export const STATIONS: readonly Station[] = [
  { id: 'piano', label: 'Piano', load: () => import('../stations/piano').then((m) => m.TRACK) },
  { id: 'fokus', label: 'Fokus', load: () => import('../stations/fokus').then((m) => m.TRACK) },
  { id: 'lofi', label: 'Lo-Fi', load: () => import('../stations/lofi').then((m) => m.TRACK) },
  { id: 'lounge', label: 'Lounge', load: () => import('../stations/lounge').then((m) => m.TRACK) },
];

export interface Airing {
  readonly station: Station;
  readonly track: Track;
  readonly minutes: number;
  /** Milliseconds still to play, as of `since`. */
  readonly left: number;
  /** Since when it has been heard without a break; null while it pauses. */
  readonly since: number | null;
}

export const leftAt = (airing: Airing, now: number): number =>
  Math.max(0, airing.since === null ? airing.left : airing.left - (now - airing.since));

/** The figure came into the room of the radio or left it: the time runs on only while it is heard. */
export function attended(airing: Airing, here: boolean, now: number): Airing {
  if (here === (airing.since !== null)) return airing;
  return { ...airing, left: leftAt(airing, now), since: here ? now : null };
}

export function radioNote(airing: Airing | null, now: number): string {
  if (!airing) return 'Aus';
  return `${airing.station.label}, noch ${Math.ceil(leftAt(airing, now) / 60_000)} Min.`;
}

/** Minutes and seconds, rounded up: a radio that still plays never shows 00:00. */
export function clock(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
