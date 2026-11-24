import { Component, computed, inject, signal } from '@angular/core';

import { injectSheetKeys } from '../../../ui/sheet-keys';
import { injectTask } from '../../../ui/task';
import { clock, RADIO_MINUTES, STATIONS } from '../../domain/radio';
import { RadioState } from '../../state/radio-state';

/** The radio in the office: a station and a time to pick, and what is left of it while it plays. */
@Component({
  templateUrl: './radio-sheet.html',
  styleUrl: './radio-sheet.scss',
})
export class RadioSheet {
  protected readonly state = inject(RadioState);
  protected readonly task = injectTask();

  protected readonly stations = STATIONS;
  protected readonly durations = RADIO_MINUTES;
  protected readonly station = signal(STATIONS[0]);
  protected readonly minutes = signal<number>(RADIO_MINUTES[0]);

  protected readonly view = computed(() => {
    const on = this.state.on();
    if (!on)
      return {
        kind: 'off',
        headline: 'Aus',
        clock: clock(this.minutes() * 60_000),
        line: this.station().label,
        fill: '0%',
      };
    return {
      kind: on.heard ? 'on' : 'paused',
      headline: on.heard ? 'Läuft' : 'Pause',
      clock: clock(on.left),
      line: on.heard ? on.station.label : `${on.station.label}, weiter im Büro`,
      fill: `${Math.round((1 - on.left / (on.minutes * 60_000)) * 100)}%`,
    };
  });

  constructor() {
    injectSheetKeys(() =>
      this.state.on()
        ? [{ keys: ['Q'], label: 'Ausschalten' }]
        : [
            { keys: ['Q'], label: 'Einschalten' },
            { keys: ['E'], label: 'Sender' },
            { keys: ['R'], label: 'Dauer' },
          ],
    );
  }

  protected pick(id: string): void {
    this.station.set(STATIONS.find((station) => station.id === id) ?? STATIONS[0]);
  }

  protected start(): Promise<void> {
    return this.task.run(() => this.state.start(this.station(), this.minutes()));
  }
}
