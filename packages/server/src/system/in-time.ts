/**
 * What a promise comes to, or something else when that takes too long. Whoever waits goes on: the
 * promise itself is left to end when it will, and nobody hears of it any more.
 */
export function inTimeOr<Result>(
  promise: Promise<Result>,
  milliseconds: number,
  otherwise: Result,
): Promise<Result> {
  let timer: NodeJS.Timeout | undefined;
  const tooLate = new Promise<Result>((resolve) => {
    timer = setTimeout(() => resolve(otherwise), milliseconds);
  });
  return Promise.race([promise, tooLate]).finally(() => clearTimeout(timer));
}
