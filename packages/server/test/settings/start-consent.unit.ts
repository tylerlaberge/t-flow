import { describe, expect, test } from 'vitest';
import { CannotStart } from '../../src/errors/cannot-start.js';
import type { Settings } from '../../src/settings/settings.js';
import { StartConsent } from '../../src/settings/start-consent.js';

const settings = (agents: Partial<Settings['agents']>): Settings => ({
  agents: {
    runtime: 'claude',
    limit: 4,
    model: null,
    permissions: 'auto',
    heavy: null,
    ...agents,
  },
  worktrees: { directory: '/repo/.t-flow/worktrees' },
});

/** Who starts T-Flow, by what they typed and by the environment they started it in. */
const starting = (allowsBypass: boolean, environment: Record<string, string> = {}) =>
  new StartConsent('.t-flow/settings.yaml', { allowsBypass, environment });

describe('settings that need no word of the person who starts T-Flow', () => {
  test('are let through, with nothing to tell', () => {
    for (const permissions of ['auto', 'accept-edits', 'ask'] as const) {
      const consent = starting(false);

      expect(() => consent.check(settings({ permissions }))).not.toThrow();
      expect(consent.warning(settings({ permissions }))).toBeNull();
    }
  });
});

describe('bypass', () => {
  test('is refused unless the person allowed it', () => {
    const bypass = settings({ permissions: 'bypass' });

    expect(() => starting(false).check(bypass)).toThrow(CannotStart);
    expect(() => starting(true).check(bypass)).not.toThrow();
  });

  test('is told of once it is allowed, and nothing else is', () => {
    expect(starting(true).warning(settings({ permissions: 'bypass' }))).toContain(
      'no permission checks',
    );
    expect(starting(true).warning(settings({ permissions: 'auto' }))).toBeNull();
  });

  test('is not allowed by the environment', () => {
    const consent = starting(false, { T_FLOW_PUPPET: '1' });

    expect(() => consent.check(settings({ permissions: 'bypass' }))).toThrow(CannotStart);
  });
});

describe('puppets', () => {
  const puppets = settings({ runtime: 'puppet' });

  test('are let in by an environment that says 1, and by no other word', () => {
    expect(() => starting(false, { T_FLOW_PUPPET: '1' }).check(puppets)).not.toThrow();
    for (const said of ['', '0', 'true', 'no']) {
      expect(() => starting(false, { T_FLOW_PUPPET: said }).check(puppets)).toThrow(CannotStart);
    }
    expect(() => starting(false).check(puppets)).toThrow(CannotStart);
  });

  test('are not let in by the word that allows bypass', () => {
    expect(() => starting(true).check(puppets)).toThrow(CannotStart);
  });
});
