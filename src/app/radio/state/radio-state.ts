import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';

import { Figure } from '../../house/state/figure';
import { Sound } from '../../ui/sound';
import { type Airing, attended, leftAt, RADIO_ROOM, radioNote, type Station } from '../domain/radio';

/** The radio in the office: one station for a set time, heard for as long as the figure is in the room. */
@Injectable({ providedIn: 'root' })
export class RadioState {
  private readonly sound = inject(Sound);
  private readonly figure = inject(Figure);

  private readonly airing = signal<Airing | null>(null);
  private readonly now = signal(Date.now());
  private readonly here = computed(() => this.figure.room()?.id === RADIO_ROOM);

  readonly on = computed(() => {
    const airing = this.airing();
    return (
      airing && {
        station: airing.station,
        minutes: airing.minutes,
        left: leftAt(airing, this.now()),
        heard: airing.since !== null,
      }
    );
  });
  /** One line for the room menu. */
  readonly note = computed(() => radioNote(this.airing(), this.now()));

  constructor() {
    const ticks = setInterval(() => {
      const airing = this.airing();
      if (!airing) return;
      const now = Date.now();
      if (leftAt(airing, now) > 0) return this.now.set(now);
      this.airing.set(null);
      this.sound.play('done');
    }, 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(ticks));

    effect(() => {
      const here = this.here();
      untracked(() => this.airing.update((airing) => airing && attended(airing, here, Date.now())));
    });
    effect(() => {
      const airing = this.airing();
      if (airing && airing.since !== null) this.sound.radio(airing.track, airing.since + airing.left);
      else this.sound.radio(null);
    });
  }

  async start(station: Station, minutes: number): Promise<void> {
    const track = await station.load();
    const now = Date.now();
    this.now.set(now);
    this.airing.set({ station, track, minutes, left: minutes * 60_000, since: this.here() ? now : null });
  }

  stop(): void {
    this.airing.set(null);
    this.sound.play('close');
  }
}
