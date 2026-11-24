import { beatOf, BREATH_PATTERNS, breathAt, breathMinutes, breathSeconds } from './breathing';

describe('BREATH_PATTERNS', () => {
  it('are the numbers set by hand, zeros included: Buteyko 4-0-7-8, Box 4-4-4-4 and Ruhig 5-0-5-0', () => {
    expect(BREATH_PATTERNS.map((pattern) => `${pattern.label} ${beatOf(pattern)}`)).toEqual([
      'Buteyko 4-0-7-8',
      'Box 4-4-4-4',
      'Ruhig 5-0-5-0',
    ]);
  });
});

describe('breathAt', () => {
  const [buteyko, box, even] = BREATH_PATTERNS;

  it('fills the lungs in four seconds, empties them in seven without a hold and keeps them empty for eight', () => {
    expect(breathAt(buteyko, 2)).toMatchObject({ label: 'Einatmen', size: 0.5, cyclesLeft: 6 });
    expect(breathAt(buteyko, 4)).toMatchObject({ label: 'Ausatmen', size: 1 });
    expect(breathAt(buteyko, 7.5)).toMatchObject({ label: 'Ausatmen', size: 0.5 });
    expect(breathAt(buteyko, 11)).toMatchObject({ label: 'Halten', size: 0 });
    expect(breathAt(buteyko, 18.9)).toMatchObject({ label: 'Halten', size: 0 });
    expect(breathAt(buteyko, 19)).toMatchObject({ label: 'Einatmen', cyclesLeft: 5 });
  });

  it('counts the seconds of a phase up from one', () => {
    expect(breathAt(buteyko, 0)).toMatchObject({ seconds: 4, count: 1 });
    expect(breathAt(buteyko, 3.9)).toMatchObject({ seconds: 4, count: 4 });
    expect(breathAt(buteyko, 4)).toMatchObject({ seconds: 7, count: 1 });
    expect(breathAt(buteyko, 18.9)).toMatchObject({ seconds: 8, count: 8 });
  });

  it('holds the box with empty lungs as long as with full ones', () => {
    expect(breathAt(box, 6)).toMatchObject({ label: 'Halten', size: 1, count: 3 });
    expect(breathAt(box, 14)).toMatchObject({ label: 'Halten', size: 0, count: 3 });
    expect(breathAt(box, 16)).toMatchObject({ label: 'Einatmen', cyclesLeft: 7 });
  });

  it('goes in and out for five seconds each without a hold', () => {
    expect(breathAt(even, 4.9)).toMatchObject({ label: 'Einatmen', count: 5 });
    expect(breathAt(even, 5)).toMatchObject({ label: 'Ausatmen', size: 1, count: 1 });
    expect(breathAt(even, 10)).toMatchObject({ label: 'Einatmen', size: 0, cyclesLeft: 11 });
  });

  it.each(BREATH_PATTERNS)('is done after two minutes of $label', (pattern) => {
    expect(breathMinutes(pattern)).toBe(2);
    expect(breathAt(pattern, breathSeconds(pattern) - 1).done).toBe(false);
    expect(breathAt(pattern, breathSeconds(pattern)).done).toBe(true);
  });
});
