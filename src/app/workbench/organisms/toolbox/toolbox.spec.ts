import { TestBed } from '@angular/core/testing';

import { Toolbox } from './toolbox';

async function render() {
  const writeText = vi.fn(async () => undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  const fixture = TestBed.createComponent(Toolbox);
  await fixture.whenStable();
  return { fixture, root: fixture.nativeElement as HTMLElement, writeText };
}

describe('Toolbox', () => {
  it('shows every reading of the pasted text and copies one with its button', async () => {
    const { fixture, root, writeText } = await render();
    const input = root.querySelector('textarea')!;

    input.value = '{"a":1}';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const plaques = Array.from(root.querySelectorAll('h2'), (plaque) => plaque.textContent?.trim());
    expect(plaques).toEqual(['JSON formatiert', 'Als Base64', 'URL-kodiert']);

    root.querySelector<HTMLButtonElement>('.wb-copy button')!.click();
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith('{\n  "a": 1\n}');
  });

  it('copies a new UUID with U from outside the field, and types the letter inside it', async () => {
    const { root, writeText } = await render();
    const input = root.querySelector('textarea')!;
    input.blur();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'u', cancelable: true }));
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^[0-9a-f]{8}-[0-9a-f]{4}-4/));

    input.focus();
    const typed = new KeyboardEvent('keydown', { key: 'u', cancelable: true });
    document.dispatchEvent(typed);
    expect(typed.defaultPrevented).toBe(false);
  });
});
