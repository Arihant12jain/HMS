// Helpers for the backend's zone-less LocalDateTime strings.
// Never use Date#toISOString() for wire values: it converts to UTC and would shift the slot.

const pad = (n: number) => String(n).padStart(2, '0');

/** Accepts "YYYY-MM-DDTHH:mm[:ss[.SSS]]" or a Jackson array [y,M,d,h,m,s]. Returns a local Date. */
export function parseLocal(value: unknown): Date | null {
  if (value == null) return null;
  if (value instanceof Date) return value;
  if (Array.isArray(value)) {
    const [y, mo, d, h = 0, mi = 0, s = 0] = value.map(Number);
    return new Date(y, mo - 1, d, h, mi, s);
  }
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return null;
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m;
  return new Date(+y, +mo - 1, +d, +h, +mi, +s);
}

/** Local Date → "YYYY-MM-DDTHH:mm:ss" (no zone). */
export function toLocalIso(date: Date): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** Normalise whatever the backend sent into the canonical "YYYY-MM-DDTHH:mm:ss" form. */
export function normalizeLocalIso(value: unknown): string {
  const d = parseLocal(value);
  return d ? toLocalIso(d) : String(value ?? '');
}

/** Local Date → "YYYY-MM-DD". */
export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const longDateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

export function formatDate(value: unknown): string {
  const d = parseLocal(value);
  return d ? dateFmt.format(d) : '—';
}

export function formatLongDate(value: unknown): string {
  const d = parseLocal(value);
  return d ? longDateFmt.format(d) : '—';
}

export function formatTime(value: unknown): string {
  const d = parseLocal(value);
  return d ? timeFmt.format(d) : '—';
}

export function formatRange(start: unknown, end: unknown): string {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** "HH:mm" → locale time string (for clinic opening/closing hours). */
export function formatClock(hhmm?: string | null): string {
  if (!hhmm) return '—';
  const m = hhmm.match(/^(\d{1,2}):(\d{2})/);
  if (!m) return hhmm;
  const d = new Date();
  d.setHours(+m[1], +m[2], 0, 0);
  return timeFmt.format(d);
}
