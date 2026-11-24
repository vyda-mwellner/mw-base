import { bridges } from './bridges';

const TODAY = '2026-11-28';
const bridgeOn = (date: string, today = TODAY) => bridges(today, []).find((bridge) => bridge.date === date);

describe('bridges', () => {
  it('takes the Thursday after a holiday on Wednesday, Friday and weekend are off anyway', () => {
    expect(bridgeOn('2027-01-06')).toEqual({
      holiday: 'Heilige Drei Könige',
      date: '2027-01-06',
      take: { from: '2027-01-07', to: '2027-01-07' },
      cost: 1,
      stretch: { from: '2027-01-06', to: '2027-01-10' },
      days: 5,
    });
  });

  it('takes Monday to Wednesday before a holiday on Thursday for ten days off', () => {
    expect(bridgeOn('2027-05-06')).toMatchObject({
      take: { from: '2027-05-03', to: '2027-05-05' },
      cost: 3,
      stretch: { from: '2027-04-30', to: '2027-05-09' },
      days: 10,
    });
  });

  it('leaves out holidays on a Friday or a weekend, and those beyond a year', () => {
    const dates = bridges(TODAY, []).map((bridge) => bridge.date);

    expect(dates).toEqual([
      '2027-01-06',
      '2027-03-29',
      '2027-05-06',
      '2027-05-17',
      '2027-05-27',
      '2027-11-01',
    ]);
  });

  it('leaves out a holiday a vacation already touches', () => {
    const dates = bridges(TODAY, [{ from: '2027-01-07', to: '2027-01-07' }]).map((bridge) => bridge.date);

    expect(dates).not.toContain('2027-01-06');
  });

  it('names two holidays in a row once, by the first', () => {
    const christmas = bridges('2029-12-01', []).filter((bridge) => bridge.date.startsWith('2029-12'));

    expect(christmas).toEqual([
      expect.objectContaining({
        holiday: '1. Weihnachtstag',
        take: { from: '2029-12-27', to: '2029-12-27' },
      }),
    ]);
  });
});
