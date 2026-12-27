import { describe, expect, test } from 'vitest';
import { ByteRange } from '../../src/attachments/byte-range.js';

describe('the range of a file a player asks for', () => {
  test('from one byte to another, both counted in', () => {
    const range = ByteRange.of('bytes=100-199', 6000);

    expect(range).toMatchObject({ start: 100, end: 199, length: 100 });
  });

  test('from a byte to the end, and the last bytes of the file', () => {
    expect(ByteRange.of('bytes=5900-', 6000)).toMatchObject({ start: 5900, end: 5999 });
    expect(ByteRange.of('bytes=-500', 6000)).toMatchObject({ start: 5500, end: 5999 });
  });

  test('is cut at the end of the file', () => {
    expect(ByteRange.of('bytes=5900-9999', 6000)).toMatchObject({ start: 5900, end: 5999 });
  });

  test('cannot be met when it starts past the end', () => {
    expect(ByteRange.of('bytes=9000-9999', 6000)).toBe('unsatisfiable');
  });

  test('is none when no range is asked for, or one this does not read', () => {
    expect(ByteRange.of(undefined, 6000)).toBeNull();
    expect(ByteRange.of('bytes=0-1,5-6', 6000)).toBeNull();
  });

  test('says what it carries, for the answer', () => {
    const range = ByteRange.of('bytes=100-199', 6000);

    expect(range instanceof ByteRange && range.contentRange(6000)).toBe('bytes 100-199/6000');
  });
});
