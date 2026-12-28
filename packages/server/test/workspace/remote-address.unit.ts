import { describe, expect, test } from 'vitest';
import { leadToTheSame } from '../../src/workspace/remote-address.js';

const same = (one: string, other: string, from = '/code/switchyard') =>
  leadToTheSame({ address: one, from }, { address: other, from });

describe('two remotes', () => {
  test('lead to the same repository, however each is written', () => {
    const written = [
      'git@github.com:quietloop/switchyard.git',
      'git@github.com:quietloop/switchyard',
      'github.com:quietloop/switchyard.git',
      'https://github.com/quietloop/switchyard',
      'https://github.com/quietloop/switchyard.git',
      'https://github.com/quietloop/switchyard/',
      'https://dana:secret@github.com/quietloop/switchyard.git',
      'https://GitHub.com/QuietLoop/Switchyard',
      'ssh://git@github.com/quietloop/switchyard.git',
      'ssh://git@github.com:22/quietloop/switchyard.git',
      'git://github.com/quietloop/switchyard.git',
    ];

    for (const other of written)
      expect([other, same(written[0] ?? '', other)]).toEqual([other, true]);
  });

  test('lead to different ones when the host, the owner or the name is another', () => {
    const one = 'git@github.com:quietloop/switchyard.git';
    for (const other of [
      'git@gitlab.com:quietloop/switchyard.git',
      'git@github.com:somebody/switchyard.git',
      'git@github.com:quietloop/switchyard-2.git',
      'git@github.com:quietloop/switchyard/more.git',
      '/github.com/quietloop/switchyard.git',
      'https://github.com.evil.example/quietloop/switchyard',
      'https://github.com@evil.example/quietloop/switchyard',
      'https://',
      '',
    ]) {
      expect([other, same(one, other)]).toEqual([other, false]);
    }
  });

  test('that are paths lead to the folder they name, from the repository that has them', () => {
    expect(same('/srv/switchyard.git', 'file:///srv/switchyard')).toBe(true);
    expect(same('../remotes/switchyard.git', '/code/remotes/switchyard.git')).toBe(true);
    const elsewhere = { address: '../remotes/switchyard.git', from: '/other/switchyard' };
    expect(leadToTheSame({ ...elsewhere, from: '/code/switchyard' }, elsewhere)).toBe(false);
  });
});
