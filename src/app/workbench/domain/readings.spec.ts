import { readingsOf } from './readings';

const NOW = new Date('2026-11-28T12:00:00Z');
const titles = (text: string) => readingsOf(text, NOW).map((reading) => reading.title);
const reading = (text: string, title: string) => readingsOf(text, NOW).find((each) => each.title === title);
const base64url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

describe('readingsOf', () => {
  it('reads nothing into an empty field', () => {
    expect(readingsOf('  \n', NOW)).toEqual([]);
  });

  it('opens a JWT behind Bearer, with its times in words and the payload first', () => {
    const payload = { sub: 'max', exp: NOW.getTime() / 1000 + 15 * 60, iat: NOW.getTime() / 1000 - 3600 };
    const token = `Bearer ${base64url({ alg: 'RS256' })}.${base64url(payload)}.c2ln`;

    const [first, second] = readingsOf(token, NOW);

    expect(first.title).toBe('JWT-Payload');
    expect(JSON.parse(first.text)).toEqual(payload);
    expect(first.facts.map((fact) => [fact.label, fact.value.split(' · ')[1]])).toEqual([
      ['Läuft ab', 'in 15 Minuten'],
      ['Ausgestellt', 'vor 1 Stunde'],
    ]);
    expect(second).toEqual({ title: 'JWT-Header', text: '{\n  "alg": "RS256"\n}', facts: [] });
  });

  it('reads ten digits as seconds and thirteen as milliseconds since 1970', () => {
    expect(reading('1764331200', 'Zeitstempel in Sekunden')?.text).toBe('2025-11-28T12:00:00.000Z');
    expect(reading('1764331200000', 'Zeitstempel in Millisekunden')?.text).toBe('2025-11-28T12:00:00.000Z');
    expect(reading('1764331200', 'Zeitstempel in Sekunden')?.facts[0].value).toMatch(/· vor 365 Tagen$/);
  });

  it('turns a moment into epoch seconds, local time where no zone is given', () => {
    expect(reading('2026-11-28T12:00:00Z', 'Epoch in Sekunden')?.text).toBe('1795867200');
    expect(reading('28.11.2026 13:00', 'Epoch in Sekunden')?.text).toBe(
      String(new Date(2026, 10, 28, 13, 0).getTime() / 1000),
    );
    expect(reading('2026-11-28', 'Epoch in Sekunden')?.text).toBe(
      String(new Date(2026, 10, 28).getTime() / 1000),
    );
    expect(titles('31.02.2026')).not.toContain('Epoch in Sekunden');
  });

  it('formats JSON in one line and puts formatted JSON back into one', () => {
    expect(reading('{"a":[1,2]}', 'JSON formatiert')?.text).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}');
    expect(reading('{\n  "a": 1\n}', 'JSON in einer Zeile')?.text).toBe('{"a":1}');
  });

  it('decodes Base64 of a secret, also wrapped over lines, and formats JSON in it', () => {
    expect(reading('cGFzc3fDtnJ0', 'Base64 dekodiert')?.text).toBe('passwört');
    expect(reading('eyJ1c2VyIjoi\nbWF4In0=', 'Base64 dekodiert')?.text).toBe('{\n  "user": "max"\n}');
  });

  it('takes no word, number or id for Base64', () => {
    for (const text of ['Test', 'user', '1764331200', '550e8400-e29b-41d4-a716-446655440000', 'Hallo Welt'])
      expect(titles(text), text).not.toContain('Base64 dekodiert');
  });

  it('decodes a URL and encodes any text as Base64 and for a URL, the decoded readings first', () => {
    expect(readingsOf('a%20b%26c', NOW).map(({ title, text }) => [title, text])).toEqual([
      ['URL dekodiert', 'a b&c'],
      ['Als Base64', 'YSUyMGIlMjZj'],
      ['URL-kodiert', 'a%2520b%2526c'],
    ]);
    expect(titles('plain')).toEqual(['Als Base64']);
  });
});
