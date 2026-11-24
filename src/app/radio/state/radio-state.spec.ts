import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Figure } from '../../house/state/figure';
import { Sound, type Track } from '../../ui/sound';
import type { Station } from '../domain/radio';
import { RadioState } from './radio-state';

const MINUTE = 60_000;
const TRACK: Track = { file: new Uint8Array(), from: 0, seconds: 1 };
const STATION: Station = { id: 'test', label: 'Test', load: () => Promise.resolve(TRACK) };

function radio(roomId: string) {
  const room = signal<{ id: string } | null>({ id: roomId });
  const sound = { radio: vi.fn(), play: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: Figure, useValue: { room } },
      { provide: Sound, useValue: sound },
    ],
  });
  return { state: TestBed.inject(RadioState), room, sound };
}

describe('RadioState', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      now: new Date('2026-11-29T10:00:00'),
      toFake: ['Date', 'setInterval', 'clearInterval'],
    });
  });
  afterEach(() => vi.useRealTimers());

  it('plays the station in the office until its time is up', async () => {
    const { state, sound } = radio('buero');

    await state.start(STATION, 30);
    TestBed.tick();

    expect(sound.radio).toHaveBeenLastCalledWith(TRACK, Date.now() + 30 * MINUTE);
    expect(state.note()).toBe('Test, noch 30 Min.');
  });

  it('pauses when the figure leaves the office and keeps the time that is left', async () => {
    const { state, room, sound } = radio('buero');
    await state.start(STATION, 60);
    TestBed.tick();

    vi.advanceTimersByTime(20 * MINUTE);
    room.set({ id: 'balkon' });
    TestBed.tick();
    vi.advanceTimersByTime(45 * MINUTE);

    expect(sound.radio).toHaveBeenLastCalledWith(null);
    expect(state.on()).toMatchObject({ heard: false, left: 40 * MINUTE });
  });

  it('goes on from where it paused when the figure comes back', async () => {
    const { state, room, sound } = radio('buero');
    await state.start(STATION, 60);
    TestBed.tick();
    vi.advanceTimersByTime(20 * MINUTE);
    room.set(null);
    TestBed.tick();
    vi.advanceTimersByTime(45 * MINUTE);

    room.set({ id: 'buero' });
    TestBed.tick();

    expect(sound.radio).toHaveBeenLastCalledWith(TRACK, Date.now() + 40 * MINUTE);
    expect(state.on()).toMatchObject({ heard: true, left: 40 * MINUTE });
  });

  it('waits for the figure when it is switched on from elsewhere', async () => {
    const { state, sound } = radio('wohnzimmer');

    await state.start(STATION, 30);
    TestBed.tick();

    expect(sound.radio).not.toHaveBeenCalledWith(TRACK, expect.anything());
    expect(state.on()).toMatchObject({ heard: false, left: 30 * MINUTE });
  });

  it('switches itself off with a sound when the time is up', async () => {
    const { state, sound } = radio('buero');
    await state.start(STATION, 30);
    TestBed.tick();

    vi.advanceTimersByTime(30 * MINUTE + 1000);
    TestBed.tick();

    expect(state.on()).toBeNull();
    expect(sound.play).toHaveBeenCalledWith('done');
    expect(sound.radio).toHaveBeenLastCalledWith(null);
  });

  it('is switched off by hand', async () => {
    const { state, sound } = radio('buero');
    await state.start(STATION, 30);
    TestBed.tick();

    state.stop();
    TestBed.tick();

    expect(state.on()).toBeNull();
    expect(sound.radio).toHaveBeenLastCalledWith(null);
  });
});
