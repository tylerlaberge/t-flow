const ONE_RANGE = /^bytes=(\d*)-(\d*)$/;

/**
 * The part of a file a `Range` header asks for: `bytes=100-199`, `bytes=100-` or `bytes=-500`.
 * A recording's player fetches it a range at a time.
 */
export class ByteRange {
  private constructor(
    readonly start: number,
    /** The last byte, counted in. */
    readonly end: number,
  ) {}

  /**
   * The range a header asks for of a file this long. `null`: the header asks for no range this
   * reads, and the whole file answers. `'unsatisfiable'`: the range is past the file's end.
   */
  static of(header: string | undefined, size: number): ByteRange | null | 'unsatisfiable' {
    const asked = ONE_RANGE.exec(header?.trim() ?? '');
    if (!asked) return null;
    const [, first = '', last = ''] = asked;
    if (first === '' && last === '') return null;
    if (first === '') {
      const length = Math.min(Number(last), size);
      return length === 0 ? 'unsatisfiable' : new ByteRange(size - length, size - 1);
    }
    const start = Number(first);
    const end = last === '' ? size - 1 : Math.min(Number(last), size - 1);
    return start >= size || start > end ? 'unsatisfiable' : new ByteRange(start, end);
  }

  get length(): number {
    return this.end - this.start + 1;
  }

  /** The `Content-Range` of an answer that carries this range of a file this long. */
  contentRange(size: number): string {
    return `bytes ${this.start}-${this.end}/${size}`;
  }
}
