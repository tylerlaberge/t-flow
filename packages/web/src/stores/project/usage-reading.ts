// How tokens and money are written: `1.84M`, `96k`, `$7.42`.

const trimmed = (value: number, digits: number) => String(Number(value.toFixed(digits)));

/** A count of tokens, short: `1.84M`, `96k`, `2.1k`, `840`. */
export function tokens(count: number): string {
  if (count >= 1_000_000) return `${trimmed(count / 1_000_000, 2)}M`;
  if (count >= 10_000) return `${Math.round(count / 1000)}k`;
  if (count >= 1000) return `${trimmed(count / 1000, 1)}k`;
  return String(count);
}

/** A cost in dollars: `$7.42`. */
export function dollars(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
