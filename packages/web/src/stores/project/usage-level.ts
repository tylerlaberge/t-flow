/** How much of something is used, as a meter shows it. */
export interface UsageLevel {
  /** What it is of, in full: `5-hour limit`. */
  name: string;
  /** The same in a word: `5h`. */
  label: string;
  /** From 0 to 100. */
  percent: number;
  /** What stands beside the bar: `28%`. */
  reading: string;
  /** `low`: little is left. `out`: nothing is. */
  tone: 'plain' | 'low' | 'out';
  /** Small print after the reading: `resets in 3h 00m`. */
  small: string | null;
  /** All of it in words, for who does not see the bar, and for a pointer resting on it. */
  inWords: string;
}
