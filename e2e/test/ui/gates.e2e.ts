import { expect, test } from '../../testers/fixtures.js';

// At a gate the human judges what the agent handed over. One surface serves every gate: the
// agent's summary, its links and files, and under them, always in view, the decision: Approve,
// or Request changes with a note. A step that is the human's alone uses the same surface with
// one action.

const PLAN = {
  title: 'Plan: rate-limit the events API per API key',
  brief: 'Token bucket in Redis, 5 files, 2 open questions',
  summary: [
    '## Goal',
    '',
    'Hold `POST /v1/events` to **600 requests a minute** per API key.',
    '',
    '## Approach',
    '',
    '1. Token bucket in Redis, one bucket per key.',
    '2. A guard on the events controller only.',
    '',
    '| File | Change |',
    '|---|---|',
    '| `src/ratelimit/rate-limit.guard.ts` | new: the guard and its headers |',
  ].join('\n'),
  links: [{ label: 'plan.md', url: 'https://github.com/quietloop/switchyard/blob/tf/412/plan.md' }],
};

test.describe('the handoff', () => {
  test('is headed by the gate it waits at and the agent’s title', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver(PLAN);

    await app.openWork(work);

    await expect(app.work.handoff.kicker).toHaveText('Handoff · Plan · Approve the plan');
    await expect(app.work.handoff.title).toHaveText('Plan: rate-limit the events API per API key');
    await expect(app.work.panel).toContainText('Agent handed off');
    await expect(app.work.panel).toContainText('cycle 1');
  });

  test('shows the agent’s summary drawn from its markdown: headings, lists, code, a table', async ({
    app,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver(PLAN);

    await app.openWork(work);

    const summary = app.work.handoff.summary;
    await expect(summary.getByRole('heading', { name: 'Goal' })).toBeVisible();
    await expect(summary.getByRole('heading', { name: 'Approach' })).toBeVisible();
    await expect(summary.locator('strong')).toHaveText('600 requests a minute');
    await expect(summary.getByRole('listitem')).toHaveCount(2);
    await expect(summary.getByRole('table').getByRole('columnheader')).toHaveText([
      'File',
      'Change',
    ]);
  });

  test('never runs markup an agent wrote into its summary', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver({
      title: 'Plan',
      summary:
        'Before <img src=x onerror="document.title=\'run\'"> after <script>document.title="run"</script>',
    });

    await app.openWork(work);

    await expect(app.work.handoff.summary).toContainText('Before');
    await expect(app.work.handoff.summary.locator('img, script')).toHaveCount(0);
    await expect(app.page).not.toHaveTitle('run');
  });

  test('shows its links, which open in a new tab', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver(PLAN);

    await app.openWork(work);

    const link = app.work.handoff.link('plan.md');
    await expect(link).toHaveAttribute(
      'href',
      'https://github.com/quietloop/switchyard/blob/tf/412/plan.md',
    );
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('shows the files handed over with it, each a way to its attachment', async ({
    app,
    works,
    agents,
    samples,
  }) => {
    const work = await works.addAt('Run the code-review agent');
    const agent = agents.of(work);
    await agent.writes('review-findings.md', '# Findings\n');
    await agent.writes('recordings/replay.webm', await samples.bytes(samples.recording));
    await agent.handsOver({
      title: 'Code review: 3 findings, 2 fixed',
      attachments: ['review-findings.md', 'recordings/replay.webm'],
    });
    await app.openWork(work);
    await expect(app.work.handoff.files).toContainText(['review-findings.md', 'replay.webm']);

    await app.work.handoff.files.filter({ hasText: 'replay.webm' }).getByRole('button').click();

    await expect(app.work.tab('Attachments')).toHaveAttribute('aria-selected', 'true');
    await expect(app.work.attachments.picked).toContainText('replay.webm');
  });

  test('arrives without a reload when the agent hands over', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await app.openWork(work);

    await agents.of(work).handsOver(PLAN);

    await expect(app.work.handoff.title).toHaveText('Plan: rate-limit the events API per API key');
    await expect(app.work.handoff.approve).toBeVisible();
  });
});

test.describe('the decision', () => {
  test('says where each choice leads', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');

    await app.openWork(work);

    await expect(app.work.handoff.whereItLeads).toContainText(
      'Approve starts TDD · Write the tests first.',
    );
    await expect(app.work.handoff.whereItLeads).toContainText(
      'Request changes returns to Plan, as cycle 2.',
    );
  });

  test('says when approving leads to a step of the human’s own', async ({ app, works }) => {
    const work = await works.addAt('Approve the code');

    await app.openWork(work);

    await expect(app.work.handoff.whereItLeads).toContainText(
      'Approve moves on to Merge, which is yours.',
    );
  });

  test('names the stage a gate of its own returns to', async ({ app, works }) => {
    const work = await works.addAt('Approve the security review', { flow: 'hardened-change' });

    await app.openWork(work);

    await expect(app.work.handoff.whereItLeads).toContainText(
      'Request changes returns to Implement, as cycle 2.',
    );
  });

  test('stays in view while a long handoff scrolls', async ({ app, works, agents }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver({
      title: 'Plan',
      summary: Array(200).fill('A long line of the plan.').join('\n\n'),
    });

    await app.openWork(work);
    await app.work.handoff.summary
      .getByText('A long line of the plan.')
      .last()
      .scrollIntoViewIfNeeded();

    await expect(app.work.handoff.approve).toBeInViewport();
    await expect(app.work.handoff.requestChanges).toBeInViewport();
  });
});

test.describe('approving', () => {
  test('moves the work on, and says what the agent is starting', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);

    await app.work.handoff.approve.click();

    await expect(app.work.handoff.outcome).toHaveText(
      'Approved. The agent is starting TDD · Write the tests first.',
    );
    await expect(app.work.turn('Agent')).toBeVisible();
    await expect(app.work.timeline.all).toHaveAccessibleName(
      'GitHub issue flow: stage 2 of 5, TDD. Agent working: Write the tests first.',
    );
    expect((await api.work(work.id)).step).toBe('Write the tests first');
  });

  test('takes an optional note, which reaches the agent', async ({ app, works, agents }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);

    await app.work.handoff.note.fill('Good. Let requests through when Redis is down.');
    await app.work.handoff.approve.click();

    await expect(app.work.handoff.outcome).toBeVisible();
    expect(await agents.of(work).lastTold()).toContain(
      'Good. Let requests through when Redis is down.',
    );
  });

  test('works from the keyboard with Command and Enter', async ({ app, api, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);
    await expect(app.work.handoff.approve).toBeVisible();

    await app.page.keyboard.press('ControlOrMeta+Enter');

    await expect(app.work.handoff.outcome).toContainText('Approved.');
    expect((await api.work(work.id)).state).toBe('working');
  });

  test('offers the next thing waiting, oldest first', async ({ app, works }) => {
    const first = await works.addAt('Approve the plan');
    const second = await works.addAt('Review the tests', {
      description: 'CSV export for the delivery log',
    });
    await app.openWork(first);

    await app.work.handoff.approve.click();
    await expect(app.work.handoff.next).toHaveText('Next: Review the tests');
    await app.work.handoff.next.click();

    await expect(app.work.title).toHaveText(second.title);
    await expect(app.work.handoff.approve).toBeVisible();
  });

  test('offers nothing next when nothing else waits', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.openWork(work);

    await app.work.handoff.approve.click();

    await expect(app.work.handoff.outcome).toBeVisible();
    await expect(app.work.handoff.next).toBeHidden();
  });
});

test.describe('requesting changes', () => {
  test('asks for a note first, and says what will happen', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');
    await app.openWork(work);

    await app.work.handoff.requestChanges.click();

    await expect(app.work.handoff.note).toBeFocused();
    await expect(app.work.handoff.whereItLeads).toContainText(
      'Asking for changes sends this work back to Plan and starts cycle 2.',
    );
    await expect(app.work.handoff.sendBack).toHaveText('Send back to Plan');
    await expect(app.work.handoff.sendBack).toBeDisabled();
  });

  test('sends the work back once there is a note', async ({ app, api, works, agents }) => {
    const work = await works.addAt('Review the tests');
    await app.openWork(work);
    await app.work.handoff.requestChanges.click();

    await app.work.handoff.note.fill('Replays must keep their key.');
    await app.work.handoff.sendBack.click();

    await expect(app.work.handoff.outcome).toHaveText(
      'Sent back to Plan. Cycle 2 has started, opening with your note.',
    );
    await expect(app.work.cycle).toHaveText('Cycle 2');
    await expect(app.work.timeline.all).toHaveAccessibleName(
      'GitHub issue flow, cycle 2: stage 1 of 5, Plan. Agent working: Write the plan.',
    );
    expect((await api.work(work.id)).cycle).toBe(2);
    expect(await agents.of(work).lastTold()).toContain('Replays must keep their key.');
  });

  test('a note written before pressing Request changes is kept', async ({ app, works }) => {
    const work = await works.addAt('Review the tests');
    await app.openWork(work);
    await app.work.handoff.note.fill('Replays must keep their key.');

    await app.work.handoff.requestChanges.click();

    await expect(app.work.handoff.note).toHaveValue('Replays must keep their key.');
    await expect(app.work.handoff.sendBack).toBeEnabled();
  });

  test('Cancel returns to the two choices, and nothing is sent', async ({ app, api, works }) => {
    const work = await works.addAt('Review the tests');
    await app.openWork(work);
    await app.work.handoff.requestChanges.click();

    await app.work.handoff.cancel.click();

    await expect(app.work.handoff.approve).toBeVisible();
    await expect(app.work.handoff.requestChanges).toBeVisible();
    expect((await api.work(work.id)).cycle).toBe(1);
  });
});

test.describe('a step that is the human’s alone', () => {
  test('shows the flow’s guidance and one action, with no request for changes', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Merge');

    await app.openWork(work);

    await expect(app.work.handoff.kicker).toHaveText('Your step · Merge');
    await expect(app.work.handoff.guidance).toHaveText(
      'You merge the pull request, then mark the work done.',
    );
    await expect(app.work.handoff.markAsDone).toBeVisible();
    await expect(app.work.handoff.requestChanges).toBeHidden();
    await expect(app.work.handoff.approve).toBeHidden();
  });

  test('puts the pull request beside the action', async ({ app, works, agents }) => {
    const work = await works.addAt('Run the code-review agent');
    await agents.of(work).handsOver({
      title: 'Code review: no findings',
      links: [{ label: 'pull request', url: 'https://github.com/quietloop/switchyard/pull/441' }],
    });
    await works.walkTo(work, 'Merge');

    await app.openWork(work);

    await expect(app.work.panel.getByRole('link', { name: 'Open PR #441' })).toHaveAttribute(
      'href',
      'https://github.com/quietloop/switchyard/pull/441',
    );
  });

  test('Mark as done finishes the work', async ({ app, api, works }) => {
    const work = await works.addAt('Merge');
    await app.openWork(work);

    await app.work.handoff.markAsDone.click();

    await expect(app.work.turn('Done')).toBeVisible();
    await expect(app.work.timeline.all).toHaveAccessibleName(
      'GitHub issue flow: all 5 stages done.',
    );
    expect((await api.work(work.id)).state).toBe('done');
  });

  test('a last step that follows the agent’s is a gate like any other: it has a handoff to judge', async ({
    app,
    works,
  }) => {
    const work = await works.addAt('Sign off and merge', { flow: 'hardened-change' });

    await app.openWork(work);

    await expect(app.work.handoff.kicker).toHaveText(
      'Handoff · Release sign-off · Sign off and merge',
    );
    await expect(app.work.handoff.title).toHaveText('Run the load profile: handed over');
    await expect(app.work.handoff.approve).toBeVisible();
    await expect(app.work.handoff.requestChanges).toBeVisible();
    await expect(app.work.handoff.markAsDone).toBeHidden();
    await expect(app.work.handoff.whereItLeads).toContainText('Approve finishes the work.');
  });
});

test.describe('when no gate is open', () => {
  test('the Handoff tab says so, and what the next handoff will be', async ({ app, works }) => {
    const work = await works.addAt('Implement');
    await app.openWork(work, 'handoff');

    await expect(app.work.handoff.nothingWaiting).toBeVisible();
    await expect(app.work.panel).toContainText('The agent is on Develop · Implement.');
    await expect(app.work.panel).toContainText('Its next gate is Review · Approve the code.');
    await expect(app.work.handoff.approve).toBeHidden();
  });

  test('the last handoff stays readable, with what the human decided', async ({
    app,
    api,
    works,
    agents,
  }) => {
    const work = await works.add('Rate-limit the events API per API key');
    await agents.of(work).handsOver(PLAN);
    await api.approve(work.id, 'Good.');

    await app.openWork(work, 'handoff');

    const last = app.work.handoff.lastHandoff;
    await expect(last).toContainText('Plan: rate-limit the events API per API key');
    await expect(last).toContainText('You approved');
    await expect(last).toContainText('Good.');
  });

  test('before any handoff there is nothing to show', async ({ app, works }) => {
    const work = await works.add('Rate-limit the events API per API key');

    await app.openWork(work, 'handoff');

    await expect(app.work.handoff.nothingWaiting).toBeVisible();
    await expect(app.work.handoff.lastHandoff).toBeHidden();
  });
});

test.describe('an approval that is refused', () => {
  test('says why, in the color of what went wrong', async ({ app, works }) => {
    const work = await works.addAt('Approve the plan');
    await app.page.route('**/api/work/*/approve', (route) =>
      route.fulfill({
        status: 409,
        json: { error: { code: 'not_waiting', message: 'This work waits for nobody.' } },
      }),
    );
    await app.openWork(work);

    await app.work.handoff.approve.click();

    const why = app.page.getByText('This work waits for nobody.');
    await expect(why).toHaveCSS('color', 'rgb(255, 93, 120)');
    await expect(why).toHaveCSS('border-left-width', '0px');
  });
});
