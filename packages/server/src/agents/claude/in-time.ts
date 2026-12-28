/** What was promised, or an error when it does not come within this many milliseconds. */
export async function inTime<Result>(promised: Promise<Result>, within: number): Promise<Result> {
  let tooLate: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promised,
      new Promise<never>((_resolve, reject) => {
        tooLate = setTimeout(() => reject(new Error('it did not answer in time')), within);
      }),
    ]);
  } finally {
    clearTimeout(tooLate);
  }
}
