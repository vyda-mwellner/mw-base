import { addDays, weekday } from '../../engine/days';
import { holidays, type Vacation, workdaysBetween } from './calendar';

/** A holiday on one of my workdays and the vacation that turns it into the most days off per day taken. */
export interface Bridge {
  readonly holiday: string;
  readonly date: string;
  /** From the first to the last workday to take: the free days in between cost nothing. */
  readonly take: Vacation;
  readonly cost: number;
  readonly stretch: Vacation;
  readonly days: number;
}

/** Days in a row that are all off or all workdays of mine. */
interface Run {
  readonly off: boolean;
  readonly from: string;
  readonly to: string;
  readonly days: number;
}

interface Chain {
  readonly first: number;
  readonly last: number;
  readonly cost: number;
  readonly days: number;
}

const LOOK_AHEAD_DAYS = 365;
/** A whole week of Monday to Thursday is a vacation, not a bridge. */
const MAX_COST = 3;
const THURSDAY = 4;

function runsBetween(first: string, last: string, vacations: readonly Vacation[]): Run[] {
  const runs: Run[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) {
    const off = workdaysBetween(day, day, vacations).left === 0;
    const run = runs.at(-1);
    if (run?.off === off) runs[runs.length - 1] = { ...run, to: day, days: run.days + 1 };
    else runs.push({ off, from: day, to: day, days: 1 });
  }
  return runs;
}

const better = (chain: Chain, best: Chain | null): boolean => {
  if (!best) return true;
  const [mine, theirs] = [chain.days * best.cost, best.days * chain.cost];
  return mine > theirs || (mine === theirs && chain.days > best.days);
};

/** The free runs around the one at `at` joined by workdays taken off, the most days off per day taken. */
function bestChain(runs: readonly Run[], at: number): Chain | null {
  let best: Chain | null = null;
  for (let first = at, before = 0; first >= 0; first -= 2) {
    if (first < at) before += runs[first + 1].days;
    if (before > MAX_COST) break;
    for (let last = at, after = 0; last < runs.length; last += 2) {
      if (last > at) after += runs[last - 1].days;
      const cost = before + after;
      if (cost > MAX_COST) break;
      const days = runs.slice(first, last + 1).reduce((sum, run) => sum + run.days, 0);
      const chain = { first, last, cost, days };
      if (cost > 0 && better(chain, best)) best = chain;
    }
  }
  return best;
}

/** The holidays of the coming year on Monday to Thursday that no vacation touches yet, each with its bridge. */
export function bridges(today: string, vacations: readonly Vacation[]): Bridge[] {
  const first = addDays(today, 1);
  const end = addDays(first, LOOK_AHEAD_DAYS);
  // Past the end by a bridge and a weekend, so a stretch that begins in time is not cut short.
  const runs = runsBetween(first, addDays(end, MAX_COST + 7), vacations);
  const year = Number(first.slice(0, 4));
  const upcoming = [...holidays(year), ...holidays(year + 1)]
    .filter(([, date]) => date >= first && date <= end && weekday(date) >= 1 && weekday(date) <= THURSDAY)
    .sort(([, a], [, b]) => a.localeCompare(b));
  const found = new Map<string, Bridge>();
  for (const [holiday, date] of upcoming) {
    const at = runs.findIndex((run) => run.from <= date && date <= run.to);
    const run = runs[at];
    if (vacations.some((vacation) => vacation.from <= run.to && vacation.to >= run.from)) continue;
    const chain = bestChain(runs, at);
    if (!chain) continue;
    const key = `${chain.first}-${chain.last}`;
    if (found.has(key)) continue;
    found.set(key, {
      holiday,
      date,
      take: { from: runs[chain.first + 1].from, to: runs[chain.last - 1].to },
      cost: chain.cost,
      stretch: { from: runs[chain.first].from, to: runs[chain.last].to },
      days: chain.days,
    });
  }
  return [...found.values()];
}
