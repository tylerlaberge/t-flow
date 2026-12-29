import { describe, expect, test } from 'vitest';
import { BranchName } from '../../src/workspace/branch-name.js';

describe('the branch of a piece of work', () => {
  test('is named for its title, in lower case and hyphens', () => {
    const name = new BranchName('Bump Node to 22 & fix the Docker build!');

    expect(name.nth(1)).toBe('tf/bump-node-to-22-fix-the-docker-build');
  });

  test.each([
    ['#412', 'tf/412'],
    ['PR #441', 'tf/pr-441'],
    ['PAY-123', 'tf/pay-123'],
    ['linear.app/acme/issue/ENG-42', 'tf/linear-app-acme-issue-eng-42'],
  ])('is named for the link that work came from: %s', (title, branch) => {
    expect(new BranchName(title).nth(1)).toBe(branch);
  });

  test('is cut at a whole word once it would pass 60 characters', () => {
    const name = new BranchName(
      'Endpoint health: mark an endpoint degraded after 5 consecutive failures and slow its deliveries',
    );

    expect(name.nth(1)).toBe('tf/endpoint-health-mark-an-endpoint-degraded-after-5');
  });

  test('takes a number after it when the name is taken, and still fits', () => {
    const short = new BranchName('Bump Node to 22');
    const long = new BranchName('Endpoint health: mark an endpoint degraded after 5 consecutive');

    expect(short.nth(2)).toBe('tf/bump-node-to-22-2');
    expect(long.nth(12).length).toBeLessThanOrEqual(60);
    expect(long.nth(12)).toMatch(/-12$/);
  });

  test('has a name even when the title has no letter or digit in it', () => {
    expect(new BranchName('???').nth(1)).toBe('tf/work');
  });
});
