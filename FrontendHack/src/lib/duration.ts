// Clinic.slotLength is a java.time.Duration. Spring Boot's Jackson writes it as an
// ISO-8601 string ("PT30M") and reads a bare number as SECONDS, so always send ISO.

export function toIsoMinutes(minutes: number): string {
  return `PT${Math.max(1, Math.round(minutes))}M`;
}

/** Accepts "PT30M", "PT1H15M", "PT1800S" or numeric seconds (e.g. 1800 / 1800.0). Returns minutes. */
export function parseDurationMinutes(value: unknown, fallback = 30): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return Math.round(value / 60) || fallback;
  }
  if (typeof value === 'string') {
    const m = value.match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
    if (m) {
      const mins = Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0) + Number(m[3] ?? 0) / 60;
      if (mins > 0) return Math.round(mins);
    }
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return Math.round(n / 60) || fallback;
  }
  return fallback;
}
