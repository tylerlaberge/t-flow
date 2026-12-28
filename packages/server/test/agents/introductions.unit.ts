import type { Attachment } from '@t-flow/contract';
import { expect, test } from 'vitest';
import { Introductions } from '../../src/agents/introductions.js';
import { Instructions } from '../../src/work/instructions.js';
import { WorkBench } from '../work/work-bench.js';

const file = (name: string, by: Attachment['by']): Attachment => ({
  id: name,
  name,
  mediaType: 'text/plain',
  size: 1,
  by,
  stage: null,
  cycle: 1,
  caption: null,
  url: `/api/attachments/${name}`,
});

test('an agent whose session is gone is told its step, and the files that you gave it, not its own', () => {
  const { record, place } = new WorkBench().work;
  const attachments = {
    ofWork: () => [file('log.txt', 'you'), file('recording.webm', 'agent')],
    forAgent: (repository: string, { id, name }: { id: string; name: string }) => ({
      name,
      path: `/files-for-agents/${repository}/${id}/${name}`,
    }),
  };
  const introductions = new Introductions({ find: () => record }, attachments, new Instructions());

  const { text } = introductions.of(record.id);

  expect(text).toContain('- log.txt: /files-for-agents/switchyard/log.txt/log.txt');
  expect(text).not.toContain('recording.webm');
  expect(text).toContain(`Your step now: ${place.stage.name} · ${place.step.name}`);
});

test('an agent whose session is gone while its work waits at your gate is not told to do your step', () => {
  const { record } = WorkBench.atTheGate().work;
  const introductions = new Introductions(
    { find: () => record },
    { ofWork: () => [], forAgent: () => ({ name: '', path: '' }) },
    new Instructions(),
  );

  const { text } = introductions.of(record.id);

  expect(text).toContain('The work waits for the human now, at "Build · Judge it"');
  expect(text).not.toContain('Your step now');
});
