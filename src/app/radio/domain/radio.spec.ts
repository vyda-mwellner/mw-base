import { type Airing, attended, leftAt, radioNote } from './radio';

const MINUTE = 60_000;
const airing = (left: number, since: number | null): Airing => ({
  station: { id: 'lounge', label: 'Lounge', load: () => Promise.reject(new Error('not loaded here')) },
  track: { file: new Uint8Array(), from: 0, seconds: 1 },
  minutes: 60,
  left,
  since,
});

describe('leftAt', () => {
  it('counts down while the radio is heard', () => {
    expect(leftAt(airing(60 * MINUTE, 1000), 1000 + 20 * MINUTE)).toBe(40 * MINUTE);
  });

  it('stands still while the radio pauses', () => {
    expect(leftAt(airing(40 * MINUTE, null), 99 * MINUTE)).toBe(40 * MINUTE);
  });

  it('never goes below nothing', () => {
    expect(leftAt(airing(MINUTE, 0), 5 * MINUTE)).toBe(0);
  });
});

describe('attended', () => {
  it('keeps what is left when the figure leaves the room', () => {
    expect(attended(airing(60 * MINUTE, 0), false, 20 * MINUTE)).toMatchObject({
      left: 40 * MINUTE,
      since: null,
    });
  });

  it('goes on from what was left when the figure comes back', () => {
    const back = attended(airing(40 * MINUTE, null), true, 90 * MINUTE);

    expect(back).toMatchObject({ left: 40 * MINUTE, since: 90 * MINUTE });
    expect(leftAt(back, 100 * MINUTE)).toBe(30 * MINUTE);
  });

  it('changes nothing while the figure stays where it is', () => {
    const on = airing(60 * MINUTE, 0);

    expect(attended(on, true, 20 * MINUTE)).toBe(on);
  });
});

describe('radioNote', () => {
  it('says that the radio is off', () => {
    expect(radioNote(null, 0)).toBe('Aus');
  });

  it('names the station and the minutes left, rounded up', () => {
    expect(radioNote(airing(60 * MINUTE, 0), 90_000)).toBe('Lounge, noch 59 Min.');
  });
});
