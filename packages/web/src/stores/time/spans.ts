// How long things took and when they happened, in the few forms the app shows them.

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** A time of the contract, an ISO 8601 string, as milliseconds. */
export function timeOf(iso: string): number {
  return Date.parse(iso);
}

/** How long, in a word: `12s`, `4m`, `1h 31m`. */
export function spell(milliseconds: number): string {
  const span = Math.max(0, milliseconds);
  if (span < MINUTE) return `${Math.floor(span / SECOND)}s`;
  if (span < HOUR) return `${Math.floor(span / MINUTE)}m`;
  return `${Math.floor(span / HOUR)}h ${twoDigits(Math.floor((span % HOUR) / MINUTE))}m`;
}

/** How long until something, in a word: as `spell`, and `1d 15h` past a day. */
export function spellAhead(milliseconds: number): string {
  if (milliseconds < DAY) return spell(milliseconds);
  return `${Math.floor(milliseconds / DAY)}d ${Math.floor((milliseconds % DAY) / HOUR)}h`;
}

/** How long, to the second: `3m 12s`, and `1h 31m` past the hour. */
export function spellExactly(milliseconds: number): string {
  const span = Math.max(0, milliseconds);
  if (span < MINUTE || span >= HOUR) return spell(span);
  return `${Math.floor(span / MINUTE)}m ${twoDigits(Math.floor((span % MINUTE) / SECOND))}s`;
}

/** A clock that runs: `06:12` in minutes and seconds, and `1h 31m` past the hour. */
export function stopwatch(milliseconds: number): string {
  const span = Math.max(0, milliseconds);
  if (span >= HOUR) return spell(span);
  return `${twoDigits(Math.floor(span / MINUTE))}:${twoDigits(Math.floor((span % MINUTE) / SECOND))}`;
}

/** The time of day something happened: `14:07`. */
export function timeOfDay(at: number): string {
  const date = new Date(at);
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

/** The time of day to the second: `14:02:31`. */
export function timeOfDayExactly(at: number): string {
  return `${timeOfDay(at)}:${twoDigits(new Date(at).getSeconds())}`;
}

/** The day something happened, where that was before today: `Fri Jan 01 2027`. `today`: its first moment. */
export function dayBefore(at: number, today: number): string | null {
  return at < today ? new Date(at).toDateString() : null;
}

/** The first moment of the day a time falls on. */
export function startOfDay(at: number): number {
  const date = new Date(at);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}
