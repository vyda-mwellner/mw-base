interface Fact {
  readonly label: string;
  readonly value: string;
}

/** One way to read what was pasted: what it turns into, ready to copy, and what can be said about it. */
export interface Reading {
  readonly title: string;
  readonly text: string;
  readonly facts: readonly Fact[];
}

const EXACT = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'medium' });
const RELATIVE = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });
const UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
] as const;

const JWT = /^(?:Bearer\s+)?([\w-]+)\.([\w-]+)\.[\w-]*$/;
const EPOCH = /^\d{10}(?:\d{3})?$/;
const ISO_MOMENT =
  /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const GERMAN_MOMENT = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const BASE64 = /^(?:[A-Za-z0-9+/]+={0,2}|[A-Za-z0-9_-]+)$/;
const READABLE = /^(?:[^\p{Cc}]|[\t\n\r])*$/u;
const CLAIMS = [
  ['exp', 'Läuft ab'],
  ['iat', 'Ausgestellt'],
  ['nbf', 'Gilt ab'],
] as const;

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

function jsonFrom(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function relative(moment: Date, now: Date): string {
  const seconds = Math.round((moment.getTime() - now.getTime()) / 1000);
  const [unit, size] = UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? UNITS[3];
  return RELATIVE.format(Math.trunc(seconds / size), unit);
}

const when = (moment: Date, now: Date): string => `${EXACT.format(moment)} · ${relative(moment, now)}`;

/** Base64 and its URL form, padded or not; null unless it decodes to text in UTF-8. */
function decodeBase64(text: string): string | null {
  const plain = text.replace(/-/g, '+').replace(/_/g, '/');
  if (plain.length % 4 === 1) return null;
  try {
    const bytes = Uint8Array.from(atob(plain.padEnd(Math.ceil(plain.length / 4) * 4, '=')), (char) =>
      char.charCodeAt(0),
    );
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

const encodeBase64 = (text: string): string =>
  btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(''));

function jwtOf(text: string, now: Date): Reading[] {
  const match = JWT.exec(text);
  if (!match) return [];
  const [header, payload] = [match[1], match[2]].map((part) => jsonFrom(decodeBase64(part) ?? ''));
  if (!isRecord(header) || !isRecord(payload)) return [];
  const facts = CLAIMS.flatMap(([claim, label]) => {
    const seconds = payload[claim];
    return typeof seconds === 'number' ? [{ label, value: when(new Date(seconds * 1000), now) }] : [];
  });
  return [
    { title: 'JWT-Payload', text: pretty(payload), facts },
    { title: 'JWT-Header', text: pretty(header), facts: [] },
  ];
}

function epochOf(text: string, now: Date): Reading[] {
  if (!EPOCH.test(text)) return [];
  const millis = text.length === 13;
  const moment = new Date(millis ? Number(text) : Number(text) * 1000);
  return [
    {
      title: millis ? 'Zeitstempel in Millisekunden' : 'Zeitstempel in Sekunden',
      text: moment.toISOString(),
      facts: [{ label: 'Lokal', value: when(moment, now) }],
    },
  ];
}

/** A day or a moment as typed; without a zone it is meant here, where `Date` would read a bare day as UTC. */
function momentFrom(text: string): Date | null {
  const iso = ISO_MOMENT.exec(text);
  if (iso?.[7]) {
    const moment = new Date(text.replace(' ', 'T'));
    return Number.isNaN(moment.getTime()) ? null : moment;
  }
  const german = GERMAN_MOMENT.exec(text);
  const parts = iso
    ? iso.slice(1, 7)
    : german && [german[3], german[2], german[1], german[4], german[5], german[6]];
  if (!parts) return null;
  const [year, month, day, hour, minute, second] = parts.map((part) => Number(part ?? 0));
  const moment = new Date(year, month - 1, day, hour, minute, second);
  return moment.getMonth() === month - 1 && moment.getDate() === day ? moment : null;
}

function momentOf(text: string): Reading[] {
  const moment = momentFrom(text);
  if (!moment) return [];
  return [
    {
      title: 'Epoch in Sekunden',
      text: String(Math.floor(moment.getTime() / 1000)),
      facts: [
        { label: 'Millisekunden', value: String(moment.getTime()) },
        { label: 'UTC', value: moment.toISOString() },
      ],
    },
  ];
}

function jsonOf(text: string): Reading[] {
  if (!/^[[{]/.test(text)) return [];
  const value = jsonFrom(text);
  if (value === undefined) return [];
  return text.includes('\n')
    ? [{ title: 'JSON in einer Zeile', text: JSON.stringify(value), facts: [] }]
    : [{ title: 'JSON formatiert', text: pretty(value), facts: [] }];
}

function base64Of(text: string): Reading[] {
  // A PEM block or a wrapped secret breaks its lines; a sentence with spaces is no Base64.
  const compact = text.replace(/[\r\n]+/g, '');
  if (compact.length < 4 || EPOCH.test(compact) || !BASE64.test(compact)) return [];
  const decoded = decodeBase64(compact);
  if (decoded === null || !READABLE.test(decoded)) return [];
  const json = /^\s*[[{]/.test(decoded) ? jsonFrom(decoded) : undefined;
  return [{ title: 'Base64 dekodiert', text: json === undefined ? decoded : pretty(json), facts: [] }];
}

function urlOf(text: string): Reading[] {
  if (!/%[0-9A-Fa-f]{2}/.test(text)) return [];
  try {
    return [{ title: 'URL dekodiert', text: decodeURIComponent(text), facts: [] }];
  } catch {
    return [];
  }
}

function encodingsOf(text: string): Reading[] {
  const url = encodeURIComponent(text);
  return [
    { title: 'Als Base64', text: encodeBase64(text), facts: [] },
    ...(url === text ? [] : [{ title: 'URL-kodiert', text: url, facts: [] }]),
  ];
}

/** Everything the pasted text can be read as, what it decodes to first and what it encodes to last. */
export function readingsOf(input: string, now: Date): Reading[] {
  const text = input.trim();
  if (!text) return [];
  return [
    ...jwtOf(text, now),
    ...epochOf(text, now),
    ...momentOf(text),
    ...jsonOf(text),
    ...base64Of(text),
    ...urlOf(text),
    ...encodingsOf(text),
  ];
}
