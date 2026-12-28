import { expect, test } from '../../testers/fixtures.js';

// The session is what the agent is doing, shown as a Claude Code session shows it: prose, tool
// calls that fold to a line and open to their output, diffs, thinking, the todo list. It streams
// as it happens. Under it is a composer to message the agent, interrupt it, or pause it.

test.describe('watching the agent', () => {
  test('what it says appears as it says it', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);

    await agents
      .of(work)
      .says('Before I plan, I will read how a request reaches the events route.');

    await expect(app.work.session.log).toContainText(
      'Before I plan, I will read how a request reaches the events route.',
    );
  });

  test('its prose is drawn from markdown', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).says('The guard runs **after authentication**, in `RateLimitGuard`.');

    await app.openWork(work);

    const said = app.work.session.said('The guard runs');
    await expect(said.locator('strong')).toHaveText('after authentication');
    await expect(said.locator('code')).toHaveText('RateLimitGuard');
  });

  test('the line over the transcript says what it is doing', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);
    await expect(app.work.session.status).toContainText('working · Implement');

    await agents.of(work).handsOver({ title: 'Implemented' });
    await agents.of(work).handsOver({ title: 'Code review: no findings' });

    await expect(app.work.session.status).toContainText('waiting on you');
  });

  test('a long session opens on its newest lines, and follows new ones', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).saysLines(80);
    await app.openWork(work);
    await expect(app.work.session.log.getByText('Line 80 of 80.')).toBeInViewport();

    await agents.of(work).says('And one more line.');

    await expect(app.work.session.log.getByText('And one more line.')).toBeInViewport();
  });

  test('scrolling up stops the following, and Follow takes it up again', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).saysLines(80);
    await app.openWork(work);
    await app.work.session.log.getByText('Line 1 of 80.').scrollIntoViewIfNeeded();

    await agents.of(work).says('A line written while reading above.');
    await expect(
      app.work.session.log.getByText('A line written while reading above.'),
    ).toBeAttached();
    await expect(
      app.work.session.log.getByText('A line written while reading above.'),
    ).not.toBeInViewport();
    await app.work.session.follow.click();

    await expect(
      app.work.session.log.getByText('A line written while reading above.'),
    ).toBeInViewport();
  });
});

test.describe('tool calls', () => {
  test('a call is one line: the tool, what it was called with, and its result', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).runs(
      { tool: 'Bash', title: 'pnpm vitest run src/dlq --reporter=dot' },
      {
        result: 'exit 1 · 2 failed, 9 passed',
        failed: true,
        output: 'FAIL  src/dlq/dlq.repository.test.ts > list',
      },
    );

    await app.openWork(work);

    const line = app.work.session.toolLine('Bash pnpm vitest run src/dlq --reporter=dot');
    await expect(line).toContainText('exit 1 · 2 failed, 9 passed');
    await expect(
      app.work.session.log.getByText('FAIL  src/dlq/dlq.repository.test.ts > list'),
    ).toBeHidden();
  });

  test('opens to its output, and shuts again', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).runs(
      { tool: 'Bash', title: 'pnpm vitest run src/dlq' },
      {
        result: 'exit 1 · 2 failed, 9 passed',
        output: 'FAIL  src/dlq/dlq.repository.test.ts > list',
      },
    );
    await app.openWork(work);
    const line = app.work.session.toolLine('Bash pnpm vitest run src/dlq');

    await line.click();
    await expect(
      app.work.session.log.getByText('FAIL  src/dlq/dlq.repository.test.ts > list'),
    ).toBeVisible();
    await line.click();

    await expect(
      app.work.session.log.getByText('FAIL  src/dlq/dlq.repository.test.ts > list'),
    ).toBeHidden();
  });

  test('a running call says it is running, then shows its result', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run src/dlq' });
    await app.openWork(work);
    const line = app.work.session.toolLine('Bash pnpm vitest run src/dlq');
    await expect(line).toContainText('running');

    await call.finishes({ result: 'exit 0 · 11 passed' });

    await expect(line).toContainText('exit 0 · 11 passed');
    await expect(line).not.toContainText('running');
  });

  test('an edit opens to its diff, added and removed lines told apart', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).runs(
      { tool: 'Edit', title: 'src/dlq/dlq.repository.ts' },
      {
        result: '+2 −1',
        diff: [
          '@@ -54,3 +54,4 @@ export class DlqRepository {',
          '   async list(filter: DlqFilter = {}) {',
          '-    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
          '+    if (!filter.endpointId) return this.db.query(LIST_ALL, []);',
          '+    return this.db.query(LIST_BY_ENDPOINT, [filter.endpointId.value]);',
          '   }',
        ].join('\n'),
      },
    );
    await app.openWork(work);

    await app.work.session.toolLine('Edit src/dlq/dlq.repository.ts').click();

    const diff = app.work.session.diff('src/dlq/dlq.repository.ts');
    await expect(diff.getByRole('row', { name: /^Added/ })).toHaveCount(2);
    await expect(diff.getByRole('row', { name: /^Removed/ })).toHaveCount(1);
    await expect(diff).toContainText('if (!filter.endpointId) return this.db.query(LIST_ALL, []);');
  });

  test('a subagent’s calls sit inside the call that started it', async ({ app, works, agents }) => {
    const work = await works.addAt('Run the code-review agent');
    const agent = agents.of(work);
    const reviewer = await agent.starts({
      tool: 'Agent',
      title: 'code-reviewer · Review the diff against main',
    });
    await agent.runs({ tool: 'Read', title: 'src/export/csv-stream.ts', inside: reviewer });
    await reviewer.finishes({ result: '3 findings' });
    await app.openWork(work);
    const outer = app.work.session.tool('Agent code-reviewer · Review the diff against main');
    await expect(outer.getByText('Read src/export/csv-stream.ts')).toBeHidden();

    await app.work.session.toolLine('Agent code-reviewer · Review the diff against main').click();

    await expect(outer.getByText('Read src/export/csv-stream.ts')).toBeVisible();
  });

  test('a long run of calls folds into one line that opens', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    const agent = agents.of(work);
    await agent.runsEach([
      { tool: 'Read', title: 'src/events/a.ts' },
      { tool: 'Read', title: 'src/events/b.ts' },
      { tool: 'Read', title: 'src/events/c.ts' },
      { tool: 'Read', title: 'src/events/d.ts' },
      { tool: 'Read', title: 'src/events/e.ts' },
      { tool: 'Read', title: 'src/events/f.ts' },
    ]);
    await agent.says('There is no limiter anywhere in the API today.');
    await app.openWork(work);
    await expect(app.work.session.foldedCalls).toHaveText(/^6 tool calls/);

    await app.work.session.foldedCalls.click();

    await expect(app.work.session.tool('Read src/events/a.ts')).toBeVisible();
  });

  test('Fold all shuts every call that is open', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents
      .of(work)
      .runs({ tool: 'Bash', title: 'pnpm lint' }, { output: 'Checked 212 files.' });
    await app.openWork(work);
    await app.work.session.toolLine('Bash pnpm lint').click();
    await expect(app.work.session.log.getByText('Checked 212 files.')).toBeVisible();

    await app.work.session.foldAll.click();

    await expect(app.work.session.log.getByText('Checked 212 files.')).toBeHidden();
  });

  test('thinking folds to a line that says how long, and opens', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).thinks(12, 'If the worker dedupes on the key, a replay must reuse it.');
    await app.openWork(work);
    const thought = app.work.session.thought(12);
    await expect(thought.getByText('a replay must reuse it')).toBeHidden();

    await thought.locator('summary').click();

    await expect(thought.getByText('a replay must reuse it')).toBeVisible();
  });
});

test.describe('markers', () => {
  test('rule the log where a step began and where the human decided', async ({
    app,
    api,
    works,
  }) => {
    const work = await works.addAt('Approve the plan');
    await api.approve(work.id, 'Good. Keep it per API key.');

    await app.openWork(work);

    await expect(app.work.session.marker('Plan · Write the plan')).toBeVisible();
    await expect(app.work.session.marker('You approved: Approve the plan')).toContainText(
      'Good. Keep it per API key.',
    );
    await expect(app.work.session.marker('TDD · Write the tests first')).toBeVisible();
  });

  test('say which cycle a step belongs to, from the second on', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await api.requestChanges(work.id, 'Use a token bucket.');

    await app.openWork(work);

    await expect(
      app.work.session.marker('You requested changes: Approve the plan · back to Plan'),
    ).toContainText('Use a token bucket.');
    await expect(app.work.session.marker('Plan · Write the plan · cycle 2')).toBeVisible();
  });

  test('open to what the agent was told at that step', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);
    const told = app.work.session.told('Plan · Write the plan');
    await expect(told.getByText('Read the issue and the code it touches.')).toBeHidden();

    await told.locator('summary').click();

    await expect(told.getByText('Read the issue and the code it touches.')).toBeVisible();
  });

  test('the handoff stands in the log as a card that opens it', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver({ title: 'Plan: a bucket per API key' });
    await app.openWork(work);
    await app.work.tab('Details').click();

    await app.work.session
      .handedOff('Plan: a bucket per API key')
      .getByRole('button', { name: 'Open' })
      .click();

    await expect(app.work.tab('Handoff')).toHaveAttribute('aria-selected', 'true');
  });
});

test.describe('the todo strip', () => {
  test('shows the agent’s progress in a line, and opens to the list', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).plans([
      { text: 'Add the replay_of column', state: 'done' },
      { text: 'Cap a replay at 500 deliveries', state: 'current' },
      { text: 'Update the OpenAPI spec', state: 'pending' },
    ]);
    await app.openWork(work);
    const strip = app.work.session.todoStrip;
    await expect(strip).toHaveAccessibleName('Todo 1/3: Cap a replay at 500 deliveries');

    await strip.locator('summary').click();

    await expect(strip.getByRole('listitem')).toHaveText([
      'Add the replay_of column',
      'Cap a replay at 500 deliveries',
      'Update the OpenAPI spec',
    ]);
  });

  test('is not there until the agent writes a list', async ({ app, works }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work);

    await expect(app.work.session.log).toBeVisible();
    await expect(app.work.session.todoStrip).toBeHidden();
  });
});

test.describe('messaging the agent', () => {
  test('a message sent between tool calls appears in the transcript as the human’s', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.session.say('Cap a single replay at 500 deliveries.');

    await expect(app.work.session.message('Cap a single replay at 500 deliveries.')).toBeVisible();
    await expect(app.work.session.composer).toHaveValue('');
    expect(await agents.of(work).heard()).toEqual(['Cap a single replay at 500 deliveries.']);
  });

  test('while the agent works, the composer says the message will queue', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Implement');

    await app.openWork(work);

    await expect(app.work.session.composer).toHaveAttribute(
      'placeholder',
      'Message the agent. It is working, so your message will queue.',
    );
    await expect(app.work.session.send('Queue')).toBeVisible();
  });

  test('a message sent while a tool call runs is shown as queued, with when it goes in', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    await app.openWork(work);

    await app.work.session.say('Also add the endpoint filter to the OpenAPI spec.');

    await expect(app.work.session.queued).toHaveCount(1);
    await expect(app.work.session.queued).toContainText(
      'Also add the endpoint filter to the OpenAPI spec.',
    );
    await expect(app.work.session.queued).toContainText('goes in after this tool call');
  });

  test('a queued message moves into the transcript when the agent reads it', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    await app.openWork(work);
    await app.work.session.say('Also add the endpoint filter to the OpenAPI spec.');
    await expect(app.work.session.queued).toHaveCount(1);

    await call.finishes({ result: 'exit 0' });

    await expect(app.work.session.queued).toHaveCount(0);
    await expect(
      app.work.session.message('Also add the endpoint filter to the OpenAPI spec.'),
    ).toBeVisible();
  });

  test('a queued message can be taken back', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    const call = await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    await app.openWork(work);
    await app.work.session.say('Also add the endpoint filter to the OpenAPI spec.');

    await app.work.session.takeBack('Also add the endpoint filter to the OpenAPI spec.').click();
    await expect(app.work.session.queued).toHaveCount(0);
    await call.finishes({ result: 'exit 0' });

    await expect(app.work.session.toolLine('Bash pnpm vitest run')).toContainText('exit 0');
    expect(await agents.of(work).heard()).toEqual([]);
  });

  test('Shift and Enter make a new line, and do not send', async ({ app, works, agents }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.session.composer.fill('First line');
    await app.work.session.composer.press('Shift+Enter');
    await app.work.session.composer.pressSequentially('second line');

    await expect(app.work.session.composer).toHaveValue('First line\nsecond line');
    expect(await agents.of(work).heard()).toEqual([]);
  });

  test('a file can go with a message', async ({ app, api, works, samples }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.session.fileInput.setInputFiles(samples.screenshot);
    await expect(app.work.session.attached('degraded-badge-sketch.png')).toBeVisible();
    await app.work.session.say('The badge should look like this.');

    await expect(app.work.session.message('The badge should look like this.')).toContainText(
      'degraded-badge-sketch.png',
    );
    expect(await api.attachments(work.id)).toMatchObject([
      { name: 'degraded-badge-sketch.png', by: 'you' },
    ]);
  });

  test('at a gate the composer asks, and sends at once', async ({ app, works, agents }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);
    await expect(app.work.session.log).toContainText('The agent is idle until you decide.');
    await expect(app.work.session.send('Send')).toBeVisible();

    await app.work.session.say('Why Redis and not an in-memory bucket?');

    await expect(app.work.session.message('Why Redis and not an in-memory bucket?')).toBeVisible();
    expect(await agents.of(work).heard()).toEqual(['Why Redis and not an in-memory bucket?']);
  });

  test('finished work has no composer', async ({ app, works }) => {
    const work = await works.finish(await works.add('Bump Node to 22', { flow: 'quick-fix' }));

    await app.openWork(work);

    await expect(app.work.session.log).toBeVisible();
    await expect(app.work.session.composer).toBeHidden();
  });
});

test.describe('interrupting and pausing', () => {
  test('Interrupt stops the agent, marks the moment, and the composer waits for a message', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).starts({ tool: 'Bash', title: 'pnpm vitest run' });
    await app.openWork(work);

    await app.work.session.interrupt.click();

    await expect(
      app.work.session.marker('Interrupted by you · the agent waits for your next message'),
    ).toBeVisible();
    await expect(app.work.session.toolLine('Bash pnpm vitest run')).toContainText('interrupted');
    await expect(app.work.session.send('Send')).toBeVisible();
  });

  test('Escape interrupts too', async ({ app, api, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);
    await expect(app.work.session.interrupt).toBeVisible();

    await app.page.keyboard.press('Escape');

    await expect(app.work.session.marker(/^Interrupted by you/)).toBeVisible();
    expect((await api.work(work.id)).state).toBe('asking');
  });

  test('Interrupt is offered only while the agent works', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');

    await app.openWork(work);

    await expect(app.work.session.composer).toBeVisible();
    await expect(app.work.session.interrupt).toBeHidden();
  });

  test('Pause holds the agent and Resume sets it going, each marked in the log', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work);

    await app.work.session.pause.click();
    await expect(app.work.session.marker('Paused by you')).toBeVisible();
    await expect(app.work.session.status).toContainText('paused');
    await app.work.session.resume.click();

    await expect(app.work.session.marker('Resumed by you')).toBeVisible();
    await expect(app.work.session.status).toContainText('working · Implement');
  });
});

test.describe('a failure', () => {
  test('is marked in the log with its error, and can be retried from there', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.addAt('Implement');
    await agents.of(work).fails('API error 529: overloaded. Gave up after 5 retries.');
    await app.openWork(work);
    const failed = app.work.session.marker(
      'Failed · API error 529: overloaded. Gave up after 5 retries.',
    );
    await expect(failed).toBeVisible();

    await failed.getByRole('button', { name: 'Retry from here' }).click();

    await expect(app.work.session.status).toContainText('working · Implement');
  });
});
