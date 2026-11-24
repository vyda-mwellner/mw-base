import { Component, computed, inject, signal } from '@angular/core';

import { injectFrameLoop } from '../../../ui/frame-loop';
import { injectSheetKeys } from '../../../ui/sheet-keys';
import { injectHush, Sound } from '../../../ui/sound';
import { Toasts } from '../../../ui/toasts';
import { beatOf, BREATH_PATTERNS, breathAt, breathMinutes } from '../../domain/breathing';
import { TRACK as LOUNGE } from '../../../radio/stations/lounge';

const SMALL = 12;
const GROWTH = 22;

/** The lounger: two minutes of breathing along with a circle. Nothing to win, nothing to count. */
@Component({
  templateUrl: './breathing-sheet.html',
  styleUrl: './breathing-sheet.scss',
  host: { '(document:keydown.space)': 'space($event)', '(document:visibilitychange)': 'hidden()' },
})
export class BreathingSheet {
  private readonly sound = inject(Sound);
  private readonly toasts = inject(Toasts);

  protected readonly pattern = signal(BREATH_PATTERNS[0]);
  private readonly elapsed = signal(0);
  private startedAt = 0;
  protected readonly running = signal(false);
  protected readonly step = computed(() => breathAt(this.pattern(), this.elapsed()));
  protected readonly radius = computed(() => SMALL + GROWTH * (this.running() ? this.step().size : 0));
  protected readonly label = computed(() => (this.running() ? this.step().label : 'Bereit'));
  protected readonly left = computed(() =>
    this.running()
      ? `noch ${this.step().cyclesLeft} Atemzüge`
      : `${this.pattern().cycles} Atemzüge, ${breathMinutes(this.pattern())} Minuten`,
  );
  protected readonly action = computed(() => (this.running() ? 'Aufhören' : 'Anfangen'));
  /** E goes to the pattern after the chosen one, round and round. */
  protected readonly patterns = computed(() => {
    const chosen = BREATH_PATTERNS.indexOf(this.pattern());
    return BREATH_PATTERNS.map((each, index) => ({
      pattern: each,
      beat: beatOf(each),
      chosen: index === chosen,
      key: index === (chosen + 1) % BREATH_PATTERNS.length ? 'e' : null,
    }));
  });

  constructor() {
    injectSheetKeys(() => [
      { keys: ['Q', 'Leertaste'], label: this.action() },
      ...(this.running() ? [] : [{ keys: ['E'], label: 'Muster wechseln' }]),
    ]);
    injectFrameLoop(() => {
      if (this.running()) this.advance();
    });
    injectHush(this.running, LOUNGE);
  }

  protected toggle(): void {
    if (this.running()) {
      this.stop();
      return;
    }
    this.elapsed.set(0);
    this.startedAt = performance.now();
    this.running.set(true);
    this.sound.play('breathe-in', this.step().seconds, this.pattern().volume);
  }

  protected space(event: Event): void {
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    event.preventDefault();
    this.toggle();
  }

  /** Behind another window no frame is drawn and the circle stands still: the round ends instead. */
  protected hidden(): void {
    if (document.hidden && this.running()) this.stop();
  }

  private stop(): void {
    this.running.set(false);
    this.elapsed.set(0);
  }

  // By the clock and not by the frames: a window that draws few of them would breathe too slowly.
  private advance(): void {
    const before = this.step();
    this.elapsed.set((performance.now() - this.startedAt) / 1000);
    const after = this.step();
    if (after.done) {
      this.stop();
      this.sound.play('done');
      this.toasts.success('Atemübung geschafft');
    } else if (after.phase !== before.phase) {
      const { volume } = this.pattern();
      if (after.label === 'Einatmen') this.sound.play('breathe-in', after.seconds, volume);
      if (after.label === 'Ausatmen') this.sound.play('breathe-out', after.seconds, volume);
    }
  }
}
