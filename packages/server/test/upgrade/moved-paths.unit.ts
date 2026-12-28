import { describe, expect, test } from 'vitest';
import { withNewPlaces } from '../../src/upgrade/moved-paths.js';

const files = new Map([
  ['f1', 'failing run.log'],
  ['f2', 'sketch.png'],
]);
const placeOf = (id: string) => {
  const name = files.get(id);
  return name === undefined ? null : { name, path: `/home/dana/.t-flow/x/${id}/${name}` };
};
const moved = (text: string) => withNewPlaces(text, placeOf);

describe('a text that says where files are', () => {
  test('says where they are now, whatever folder they were in', () => {
    const old = [
      '/code/switchyard/.git/t-flow/files',
      '/code/my repo: old/.git/t-flow/files',
      '/code/switchyard/.t-flow/state/files',
      '/srv/switchyard.git/t-flow/files',
    ];
    for (const folder of old) {
      expect(
        moved(
          `Files:\n- failing run.log: ${folder}/f1/failing run.log\n- sketch.png: ${folder}/f2/sketch.png\n\nGo.`,
        ),
      ).toBe(
        'Files:\n- failing run.log: /home/dana/.t-flow/x/f1/failing run.log\n- sketch.png: /home/dana/.t-flow/x/f2/sketch.png\n\nGo.',
      );
    }
    expect(moved('Bash cat /code/switchyard/.git/t-flow/files/f2/sketch.png | wc')).toBe(
      'Bash cat /home/dana/.t-flow/x/f2/sketch.png | wc',
    );
  });

  // What an agent ran is shown to the human, who judges it by what it says.
  test('loses nothing of a command that has other paths and colons before that of the file', () => {
    const old = '/code/switchyard/.git/t-flow/files/f2/sketch.png';
    const now = '/home/dana/.t-flow/x/f2/sketch.png';
    for (const command of [
      'Bash echo "error: /x" > /tmp/out && cat FILE',
      'Bash docker run -v data: /tmp/a: /tmp/b FILE',
      'Bash cat a: /b "FILE" \'FILE\' --log=FILE',
      'Bash wc -l <FILE >FILE',
      'Bash echo "$(cat FILE)" `cat FILE` $(</tmp/a) (FILE)',
      'Bash printf "- one: %s" /etc/hosts FILE',
    ]) {
      expect(moved(command.replaceAll('FILE', old))).toBe(command.replaceAll('FILE', now));
    }
  });

  test('is left as it is where it names no such file', () => {
    for (const text of [
      '',
      'Nothing is named.',
      '- log: /code/.git/t-flow/files/f9/failing run.log',
      '- log: /code/.git/t-flow/files/f1/another.log',
      '/files/',
      'files/f1/failing run.log',
    ]) {
      expect(moved(text)).toBe(text);
    }
  });

  test('is read in no time, however long somebody made it', () => {
    const began = performance.now();
    for (const text of [
      ' /files/f1/'.repeat(200_000),
      '/files/f1/failing run.log'.repeat(100_000),
      `${'x'.repeat(2_000_000)}/files/f1/failing run.log`,
    ]) {
      moved(text);
    }
    expect(performance.now() - began).toBeLessThan(2_000);
  });
});
