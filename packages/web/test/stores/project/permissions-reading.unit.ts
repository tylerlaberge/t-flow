import { describe, expect, test } from 'vitest';
import { PermissionsReading } from '../../../src/stores/project/permissions-reading';

describe('what agents may do without asking', () => {
  test('is a warning under bypass, and under no other setting', () => {
    expect(new PermissionsReading('bypass').isWarning).toBe(true);
    for (const setting of ['auto', 'accept-edits', 'ask'] as const) {
      expect(new PermissionsReading(setting).isWarning).toBe(false);
    }
  });

  test('is named by its setting, and told in a sentence of its own for each', () => {
    const settings = ['auto', 'accept-edits', 'ask', 'bypass'] as const;
    const readings = settings.map((setting) => new PermissionsReading(setting));

    expect(readings.map((reading) => reading.name)).toEqual([...settings]);
    expect(new Set(readings.map((reading) => reading.inWords)).size).toBe(settings.length);
  });
});
