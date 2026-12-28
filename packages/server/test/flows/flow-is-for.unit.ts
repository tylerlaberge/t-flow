import { flowIsFor } from '@t-flow/contract';
import { describe, expect, test } from 'vitest';
import { FlowSchema } from '../../src/flows/flow.schema.js';
import { FlowsReader } from '../../src/flows/flows-reader.js';
import { twoStageFlow } from '../fakes/flows.js';

const isFor = (repositories: string[] | null, repository: string) =>
  flowIsFor({ repositories }, repository);

describe('a flow and a repository', () => {
  test('go together when the flow names it whole, or by the last part, in any case', () => {
    for (const named of [
      'quietloop/switchyard',
      'switchyard',
      'SwitchYard',
      'QuietLoop/Switchyard',
    ]) {
      expect([named, isFor(['ledger', named], 'quietloop/switchyard')]).toEqual([named, true]);
    }
  });

  test('do not when it names a part of the name, another owner, or more than there is', () => {
    for (const named of ['switch', 'quietloop', 'somebody/switchyard', 'quietloop/switchyard-2']) {
      expect([named, isFor([named], 'quietloop/switchyard')]).toEqual([named, false]);
    }
    // A repository with no remote is called what its folder is, and nobody says whose it is.
    expect(isFor(['quietloop/switchyard'], 'switchyard')).toBe(false);
    expect(isFor(['switchyard'], 'switchyard')).toBe(true);
  });

  test('always do when it names none', () => {
    expect(isFor(null, 'quietloop/switchyard')).toBe(true);
  });

  test('are compared by their letters, however a disk writes these', () => {
    expect(isFor(['möbel'], 'möbel'.normalize('NFD'))).toBe(true);
  });
});

describe('the repositories a flow may name', () => {
  const read = (written: string) =>
    new FlowsReader('flows.yaml').read(
      `flows:\n  one:\n    name: One\n    repositories: ${written}\n    stages:\n      - name: Do\n        steps:\n          - { by: agent, name: Do it, guidance: Do it. }\n`,
    );

  test('are names as GitHub gives them, and as folders have them', () => {
    const names = [
      'quietloop/switchyard',
      '~dana/switchyard',
      'switchyard',
      'a.b-c_d',
      'my repo!',
      'möbel',
      "'2048'",
    ];
    const reading = read(`[${names.join(', ')}]`);

    expect(reading.valid && reading.flows[0]?.repositories).toEqual([
      ...names.slice(0, -1),
      '2048',
    ]);
  });

  test('are no addresses, paths or numbers: the problem says where, and what to write', () => {
    for (const written of [
      'https://github.com/quietloop/switchyard',
      "'git@github.com:quietloop/switchyard.git'",
      'quietloop/switchyard.git',
      '/code/switchyard',
      '~/code/switchyard',
      '~/switchyard',
      '../switchyard',
      'a/b/c',
      "''",
      '2048',
    ]) {
      const reading = read(`[ledger, ${written}]`);
      const issues = reading.valid ? [] : reading.problem.issues;
      expect([written, issues.length]).toEqual([written, 1]);
      expect(issues[0]).toMatch(/^flows\.one\.repositories.*1.*: must be a name/);
    }
  });
});

test('work that was added before flows named repositories follows one that is for every one', () => {
  const { repositories: _, ...before } = twoStageFlow();

  expect(FlowSchema.parse(before).repositories).toBeNull();
});
