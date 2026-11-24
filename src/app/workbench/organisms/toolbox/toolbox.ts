import { afterNextRender, Component, computed, ElementRef, signal, viewChild } from '@angular/core';

import { arm, keyOf, writes } from '../../../ui/key-walk/key-walk';
import { injectTask } from '../../../ui/task';
import { type Reading, readingsOf } from '../../domain/readings';

/** One field for what turns up in a day, a JWT, a timestamp, Base64, read every way it can be. */
@Component({
  selector: 'app-toolbox',
  templateUrl: './toolbox.html',
  styleUrl: './toolbox.scss',
  host: { '(document:keydown)': 'shortcut($event)' },
})
export class Toolbox {
  protected readonly task = injectTask();
  protected readonly text = signal('');
  protected readonly readings = computed(() => readingsOf(this.text(), new Date()));
  private readonly input = viewChild.required<ElementRef<HTMLTextAreaElement>>('input');

  constructor() {
    afterNextRender(() => this.input().nativeElement.focus());
  }

  /** Q goes back into the field, its text selected for a paste over it; U copies a new UUID. */
  protected shortcut(event: KeyboardEvent): void {
    if (event.metaKey || event.ctrlKey || event.altKey || writes(document.activeElement)) return;
    const key = keyOf(event);
    if (key === 'q') {
      event.preventDefault();
      const field = this.input().nativeElement;
      field.focus();
      arm(field);
      field.select();
    } else if (key === 'u') {
      event.preventDefault();
      void this.copyUuid();
    }
  }

  protected copy(reading: Reading): Promise<void> {
    return this.task.run(async () => {
      await navigator.clipboard.writeText(reading.text);
      return `${reading.title} kopiert`;
    });
  }

  protected copyUuid(): Promise<void> {
    return this.task.run(async () => {
      const uuid = crypto.randomUUID();
      await navigator.clipboard.writeText(uuid);
      return `UUID kopiert: ${uuid}`;
    });
  }
}
