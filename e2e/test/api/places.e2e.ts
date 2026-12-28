import type { ApiClient } from '../../testers/api/api-client.js';
import { expect, test } from '../../testers/fixtures.js';

// Only so many agents work at once, and a place that comes free goes to the work that waited longest.
// Here are the ways in which one was taken twice, or was left to nobody.

test.use({ agentLimit: 1 });

test.describe('an answer to work that is not running', () => {
  /** The answers in the transcript of a piece of work. */
  const answersIn = async (api: ApiClient, id: string) =>
    (await api.session(id)).entries.flatMap((entry) =>
      entry.kind === 'question' ? [entry.answer] : [],
    );

  test('that you paused is kept: the work stays paused, and goes on with the answer once resumed', async ({
    api,
    works,
    agents,
  }) => {
    const asking = await works.add('Encrypt the signing secrets');
    await agents.of(asking).asks('Which key?', ['KMS', 'Vault']);
    await api.pauseAll();
    const other = await works.add('CSV export');
    expect((await api.work(other.id)).state).toBe('working');

    await api.answer(asking.id, { option: 'KMS' });

    expect(await api.work(asking.id)).toMatchObject({ state: 'paused', question: null });
    expect(await answersIn(api, asking.id)).toEqual(['KMS']);
    expect((await api.project()).agents.running).toBe(1);
    await api.resume(asking.id);
    expect((await api.work(asking.id)).state).toBe('queued');
    await agents.of(other).handsOver({ title: 'Exported' });
    await expect.poll(async () => (await api.work(asking.id)).state).toBe('working');
    await agents.of(asking).says('KMS it is.');
  });

  test('that waits for a place with its question open is kept too, and it goes on in its turn', async ({
    api,
    works,
    agents,
  }) => {
    const asking = await works.add('Encrypt the signing secrets');
    await agents.of(asking).asks('Which key?', ['KMS', 'Vault']);
    await api.pause(asking.id);
    const other = await works.add('CSV export');
    await api.resume(asking.id);
    expect(await api.work(asking.id)).toMatchObject({
      state: 'queued',
      question: { question: 'Which key?' },
    });

    await api.answer(asking.id, { option: 'KMS' });

    expect((await api.work(asking.id)).state).toBe('queued');
    expect((await api.project()).agents.running).toBe(1);
    await agents.of(other).handsOver({ title: 'Exported' });
    await expect.poll(async () => (await api.work(asking.id)).state).toBe('working');
  });
});

test.describe('a place that comes free because a repository went away', () => {
  test('goes to the work that waited, though nobody does anything', async ({
    api,
    works,
    ledger,
  }) => {
    const theirs = await ledger.works.add('Round half to even');
    const mine = await works.add('CSV export');
    expect((await api.work(mine.id)).state).toBe('queued');

    await ledger.project.deleteLocalCopy();
    // The app asks how the repositories stand, as when it is opened.
    await expect
      .poll(async () => (await api.repositories()).map(({ standing }) => standing))
      .toEqual(['ready', 'not-there']);

    await expect.poll(async () => (await api.work(mine.id)).state).toBe('working');
    expect((await api.work(theirs.id)).state).toBe('working');
    expect((await api.project()).agents.running).toBe(1);
  });
});
