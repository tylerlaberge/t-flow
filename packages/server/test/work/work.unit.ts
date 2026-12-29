import { describe, expect, test } from 'vitest';
import { Refusal } from '../../src/errors/refusal.js';
import { FROM_A_LINK, WorkBench } from './work-bench.js';

/** The code of the refusal that `act` is met with. */
function refusalOf(act: () => void): string | undefined {
  try {
    act();
  } catch (error) {
    if (error instanceof Refusal) return error.code;
    throw error;
  }
  return undefined;
}

describe('new work', () => {
  test('starts on its first step, and its agent is told the work and the step', () => {
    const { work, told, places } = WorkBench.begun();

    expect(work.state).toBe('working');
    expect(places.running).toBe(1);
    expect(told).toHaveLength(1);
    expect(told[0]).toContain('Rate-limit the events API');
    expect(told[0]).toContain('Hold each key to 600 requests a minute.');
    expect(told[0]).toContain('Build · Write it');
    expect(told[0]).toContain('Write the change.');
  });

  test('queues when no place is free, and its agent is told nothing until it starts', () => {
    const bench = WorkBench.begun(0);
    const whileQueued = { state: bench.work.state, told: [...bench.told] };

    bench.work.start();

    expect(whileQueued).toEqual({ state: 'queued', told: [] });
    expect(bench.work.state).toBe('working');
    expect(bench.told[0]).toContain('Build · Write it');
  });
});

describe('work from a link', () => {
  test('takes the title its agent gives it, and another once the agent knows better', () => {
    const { work } = WorkBench.begun(1, FROM_A_LINK);

    work.isNamed('Refund a payment twice');
    work.isNamed(' Refuse to refund a payment twice ');

    expect(work.record.title).toBe('Refuse to refund a payment twice');
    expect(work.record.branch).toBe('tf/rate-limit-the-events-api');
  });

  test('keeps the title it has when it is given none that will do', () => {
    const { work } = WorkBench.begun(1, FROM_A_LINK);

    expect(() => work.isNamed('One\nTwo')).toThrow('A title is one line');

    expect(work.record.title).toBe('PAY-123');
  });
});

describe('work described in words', () => {
  test('has the title the human gave it: its agent may not give it another', () => {
    const { work } = WorkBench.begun();

    expect(() => work.isNamed('Slow down')).toThrow(
      expect.objectContaining({ code: 'named_by_human' }),
    );

    expect(work.record.title).toBe('Rate-limit the events API');
  });
});

describe('the links of a piece of work', () => {
  const change = (number: number, name = `PR #${number}`) =>
    ({ url: `https://acme.dev/${number}`, kind: 'change', site: 'github', name }) as const;

  test('are what it came from, then each its agent hands over, once and in order', () => {
    const { work } = WorkBench.begun(1, FROM_A_LINK);

    work.isLinkedTo([change(441), change(442), change(441)]);
    work.isLinkedTo([change(443), change(442, 'another name')]);

    expect(work.record.links.map((link) => link.name)).toEqual([
      'PAY-123',
      'PR #441',
      'PR #442',
      'PR #443',
    ]);
  });

  test('are the same where a site takes them for the same, however they are written', () => {
    const { work } = WorkBench.begun();
    const page = { ...change(1), kind: 'page', site: null } as const;

    work.isLinkedTo([change(441), { ...change(441), url: 'https://ACME.dev/441' }]);
    work.isLinkedTo([
      { ...page, url: 'https://acme.dev/a' },
      { ...page, url: 'https://acme.dev/A' },
    ]);

    expect(work.record.links.map((link) => link.url)).toEqual([
      'https://acme.dev/441',
      'https://acme.dev/a',
      'https://acme.dev/A',
    ]);
  });
});

describe('a handoff', () => {
  test('before another step of the agent’s moves straight on to it', () => {
    const bench = WorkBench.begun();

    bench.work.handOver({ id: 'handoff-1', title: 'Written' });

    expect(bench.work.state).toBe('working');
    expect(bench.step).toBe('Check it');
    expect(bench.told.at(-1)).toContain('Run the checks.');
    expect(bench.work.record.gateHandoff).toBeNull();
  });

  test('before a step of the human’s opens a gate on what was handed over, and frees the place', () => {
    const bench = WorkBench.atTheGate();

    expect(bench.work.state).toBe('waiting');
    expect(bench.step).toBe('Judge it');
    expect(bench.work.record.gateHandoff).toBe('handoff-2');
    expect(bench.places.running).toBe(0);
  });

  test('is refused while the human is deciding', () => {
    const { work } = WorkBench.atTheGate();

    expect(refusalOf(() => work.handOver({ id: 'handoff-3', title: 'Again' }))).toBe('not_working');
  });
});

describe('approving', () => {
  test('gives the handoff that was judged, and moves on to a step of the human’s own', () => {
    const bench = WorkBench.atTheGate();

    const judged = bench.work.approve('Good.');

    expect(judged).toBe('handoff-2');
    expect(bench.work.state).toBe('waiting');
    expect(bench.step).toBe('Ship it');
    expect(bench.work.record.gateHandoff).toBeNull();
  });

  test('the last step finishes the work: its agent goes, and its worktree', () => {
    const bench = WorkBench.atTheGate();
    bench.work.approve(null);

    bench.work.approve(null);

    expect(bench.work.state).toBe('done');
    expect(bench.work.record).toMatchObject({ position: null, worktree: null });
    expect(bench.transcript.of('marker').at(-1)).toBe('done');
    expect(bench.followed.slice(-2)).toEqual(['dismiss', 'release-worktree']);
  });

  test('is refused when no step of the human’s is open', () => {
    const { work } = WorkBench.begun();

    expect(refusalOf(() => work.approve(null))).toBe('not_waiting');
  });
});

describe('requesting changes', () => {
  test('goes back to the stage the gate names, as the next cycle, and tells the agent why', () => {
    const bench = WorkBench.atTheGate();

    bench.work.requestChanges('Use a token bucket.');

    expect(bench.work.record).toMatchObject({
      state: 'working',
      cycle: 2,
      sentBack: { from: 'Judge it', to: 'Build', inCycle: 1 },
    });
    expect(bench.step).toBe('Write it');
    expect(bench.told.at(-1)).toContain('Use a token bucket.');
    expect(bench.told.at(-1)).toContain('Judge it');
  });

  test('leaves the steps of the new cycle still to do', () => {
    const bench = WorkBench.atTheGate();

    bench.work.requestChanges('Use a token bucket.');

    const started = bench.work.record.stepTimes.map((times) => times !== null);
    expect(started).toEqual([true, false, false, false]);
  });

  test('needs a note, and a step that may go back', () => {
    const atGate = WorkBench.atTheGate();
    const atLastStep = WorkBench.atTheGate();
    atLastStep.work.approve(null);

    expect(refusalOf(() => atGate.work.requestChanges('  '))).toBe('note_required');
    expect(refusalOf(() => atLastStep.work.requestChanges('Not yet.'))).toBe('cannot_go_back');
    expect(atGate.work.state).toBe('waiting');
  });
});

describe('pausing and resuming', () => {
  test('pausing frees the place and stops the agent; resuming tells it to carry on', () => {
    const bench = WorkBench.begun();

    bench.work.pause();
    const whilePaused = { state: bench.work.state, running: bench.places.running };
    bench.work.resume();

    expect(whilePaused).toEqual({ state: 'paused', running: 0 });
    expect(bench.work.state).toBe('working');
    expect(bench.told.at(-1)).toContain('paused');
    expect(bench.followed).toEqual(['instruct', 'interrupt', 'instruct']);
  });

  test('an agent paused while it asks goes back to asking, and is told nothing new', () => {
    const bench = WorkBench.begun();
    bench.work.asks({ kind: 'question', question: 'Per key?', detail: null, options: [] });
    const toldBefore = bench.told.length;

    bench.work.pause();
    bench.work.resume();

    expect(bench.work.state).toBe('asking');
    expect(bench.work.openQuestion().question).toBe('Per key?');
    expect(bench.told).toHaveLength(toldBefore);
  });

  test('a resume queues when the place has gone to other work', () => {
    const bench = WorkBench.begun();
    bench.work.pause();
    bench.places.take();

    bench.work.resume();

    expect(bench.work.record).toMatchObject({ state: 'queued', queueTicket: 1 });
  });

  test('only an agent that runs can be paused, and only held work resumed', () => {
    const atGate = WorkBench.atTheGate();
    const working = WorkBench.begun();

    expect(refusalOf(() => atGate.work.pause())).toBe('not_running');
    expect(refusalOf(() => working.work.resume())).toBe('not_paused');
  });
});

describe('a failure', () => {
  test('stops the work with its error and frees the place; a retry tells the agent the error', () => {
    const bench = WorkBench.begun();

    bench.work.fail('API error 529: overloaded.');
    const failed = { ...bench.work.record };
    bench.work.retry();

    expect(failed).toMatchObject({ state: 'failed', failure: 'API error 529: overloaded.' });
    expect(bench.work.record).toMatchObject({ state: 'working', failure: null });
    expect(bench.told.at(-1)).toContain('API error 529: overloaded.');
    expect(bench.transcript.of('marker').slice(-2)).toEqual([
      'failed (API error 529: overloaded.)',
      'retried',
    ]);
  });

  test('of an agent that could not be told something has the retry tell it that after all', () => {
    const bench = WorkBench.atTheGate();
    bench.work.requestChanges('Use a token bucket.');
    const [untold] = bench.instructed.slice(-1);

    bench.work.fail('Its worktree is gone.', untold);
    bench.work.retry();

    expect(bench.instructed.at(-1)).toEqual(untold);
    expect(bench.told.at(-1)).toContain('Use a token bucket.');
    expect(bench.work.record.briefing).toBeNull();
  });

  test('keeps all that its agent could not be told, in the order in which it was said', () => {
    const bench = WorkBench.begun();
    const said = (text: string) => ({ text, holdsOutsideText: false });

    bench.work.fail('Its worktree is gone.', said('Go on.'));
    bench.work.fail('Its worktree is gone.', said('Mind the changelog.'));
    bench.work.fail('Its worktree is gone.', { text: '> @/etc/hosts', holdsOutsideText: true });
    bench.work.fail('Its worktree is gone.');
    const markers = bench.transcript.of('marker').filter((marker) => marker.startsWith('failed'));
    bench.work.retry();

    expect(markers).toHaveLength(1);
    expect(bench.instructed.at(-1)).toEqual({
      text: 'Go on.\n\nMind the changelog.\n\n> @/etc/hosts',
      holdsOutsideText: true,
    });
  });

  test('of an agent that was paused before it could be told something has it told once resumed', () => {
    const bench = WorkBench.atTheGate();
    bench.work.requestChanges('Use a token bucket.');
    const [untold] = bench.instructed.slice(-1);
    bench.work.pause();

    bench.work.fail('Its worktree is gone.', untold);
    const { state } = bench.work;
    bench.work.resume();

    expect(state).toBe('paused');
    expect(bench.instructed.at(-1)).toEqual(untold);
  });

  test('is gone on from in another worktree, in place of the agent of the old one', () => {
    const bench = WorkBench.begun();
    bench.work.fail('Its worktree is gone.');
    const workspace = { branch: 'tf/one', worktree: '/new/tf-one', baseCommit: 'def456' };

    bench.work.retry({ kind: 'anew', workspace, leftAt: '/old/tf-one' });

    expect(bench.work.record).toMatchObject({ ...workspace, state: 'working' });
    expect(bench.followed.slice(-2)).toEqual(['dismiss', 'instruct']);
    const told = bench.told.at(-1);
    expect(told).toContain('worktree was made anew from the branch tf/one. It is at /new/tf-one');
    expect(told).toContain('still at /old/tf-one');
  });

  test('stays one when there is nowhere to go on: no agent is told a thing, and no place is taken', () => {
    const bench = WorkBench.begun();
    bench.work.fail('Its worktree is gone.');
    const told = bench.told.length;

    bench.work.retry({ kind: 'lost', why: 'The branch is gone too.' });

    expect(bench.work.record).toMatchObject({
      state: 'failed',
      failure: 'The branch is gone too.',
    });
    expect(bench.told).toHaveLength(told);
    expect(bench.places.running).toBe(0);
    expect(refusalOf(() => bench.work.retry())).toBeUndefined();
  });

  test('is what becomes of work whose worktree went while the server was stopped', () => {
    const bench = WorkBench.begun();
    bench.work.startsTool({ call: 'call-1', tool: 'Bash', title: 'pnpm test', parent: null });
    const told = bench.told.length;

    bench.work.lostItsWorktree('Its worktree is gone.');

    expect(bench.work.record).toMatchObject({
      state: 'failed',
      failure: 'Its worktree is gone.',
      command: null,
    });
    expect(bench.told).toHaveLength(told);
    expect(bench.places.running).toBe(0);
  });

  test('only failed work can be retried', () => {
    const { work } = WorkBench.begun();

    expect(refusalOf(() => work.retry())).toBe('not_failed');
  });
});

describe('between the agent and the human', () => {
  test('a question holds the place until it is answered with one of its options', () => {
    const bench = WorkBench.begun();
    const options = [{ label: 'Per key', description: null }];
    bench.work.asks({ kind: 'question', question: 'Per key?', detail: null, options });

    const refused = refusalOf(() => bench.work.answer({ option: 'Something else' }));
    bench.work.answer({ option: 'Per key' });

    expect(refused).toBe('invalid_input');
    expect(bench.places.running).toBe(1);
    expect(bench.work.state).toBe('working');
    expect(bench.transcript.of('answered')).toEqual(['Per key']);
    expect(bench.followed.at(-1)).toBe('answer');
  });

  test('an answer goes back with what the runtime knows its question by', () => {
    const bench = WorkBench.begun();
    const draft = { kind: 'permission', question: 'Write ci.yml', detail: null } as const;
    const options = [{ label: 'Allow once', description: null }];

    const told = bench.work.asks({ ...draft, options, reference: 'call-7f3a' });
    bench.work.answer({ option: 'Allow once' });

    expect(told).not.toHaveProperty('reference');
    expect(bench.followUps.all.at(-1)).toMatchObject({
      kind: 'answer',
      question: { question: 'Write ci.yml', reference: 'call-7f3a' },
    });
  });

  test('a message is the answer while the agent asks', () => {
    const bench = WorkBench.begun();
    bench.work.asks({ kind: 'question', question: 'Per key?', detail: null, options: [] });

    bench.work.read({ id: 'message-1', text: 'Per key.', attachments: [], files: [] });

    expect(bench.work.state).toBe('working');
    expect(bench.transcript.of('answered')).toEqual(['Per key.']);
    expect(bench.transcript.of('message')).toEqual([]);
  });

  test('an agent that stops before its step is done waits for a reply, with the last thing it said', () => {
    const bench = WorkBench.begun();
    bench.work.says('One request per letter, or one for all?');

    bench.work.agentStopped();
    const asked = bench.work.openQuestion();
    bench.work.read({ id: 'message-1', text: 'One for all.', attachments: [], files: [] });

    expect(asked).toMatchObject({
      kind: 'reply',
      question: 'One request per letter, or one for all?',
    });
    expect(bench.work.state).toBe('working');
    expect(bench.transcript.of('message')).toEqual(['One for all.']);
  });

  test('an agent cannot read while a tool call runs, and can again once it ends', () => {
    const bench = WorkBench.begun();
    const call = { call: 'call-1', tool: 'Bash', title: 'pnpm test', parent: null };

    bench.work.startsTool(call);
    const whileRunning = bench.work.canRead;
    bench.work.finishesTool({
      call: 'call-1',
      result: null,
      output: null,
      diff: null,
      failed: false,
    });

    expect(whileRunning).toBe(false);
    expect(bench.work.canRead).toBe(true);
  });

  test('interrupting leaves the work waiting for the human’s next message', () => {
    const bench = WorkBench.begun();

    bench.work.interrupt();

    expect(bench.work.state).toBe('asking');
    expect(bench.work.openQuestion()).toMatchObject({ kind: 'reply', options: [] });
    expect(bench.transcript.of('marker').at(-1)).toBe('interrupted');
  });
});

describe('after the server stopped', () => {
  test('an agent that was working goes on by itself, and is told that the server restarted', () => {
    const bench = WorkBench.begun();

    bench.work.recover();

    expect(bench.work.record).toMatchObject({ state: 'working', resumed: true });
    expect(bench.told.at(-1)).toContain('restarted');
    expect(bench.told.at(-1)).toContain('Write it');
  });

  test('an agent in the middle of a command waits for the human, and names the command when resumed', () => {
    const bench = WorkBench.begun();
    bench.work.startsTool({ call: 'call-1', tool: 'Bash', title: 'docker build .', parent: null });

    bench.work.recover();
    const found = { state: bench.work.state, running: bench.places.running };
    bench.work.resume();

    expect(found).toEqual({ state: 'interrupted', running: 0 });
    expect(bench.work.record).toMatchObject({ state: 'working', resumed: true, command: null });
    expect(bench.told.at(-1)).toContain('Bash docker build .');
  });

  test('a tool call cut off at a gate holds no message back afterwards', () => {
    const bench = WorkBench.atTheGate();
    bench.work.read({ id: 'message-1', text: 'Why Redis?', attachments: [], files: [] });
    bench.work.startsTool({ call: 'call-1', tool: 'Read', title: 'src/limiter.ts', parent: null });

    bench.work.recover();

    expect(bench.work.state).toBe('waiting');
    expect(bench.work.canRead).toBe(true);
  });

  test('work at a gate is left as it was', () => {
    const bench = WorkBench.atTheGate();
    const toldBefore = bench.told.length;

    bench.work.recover();

    expect(bench.work.record).toMatchObject({ state: 'waiting', resumed: false });
    expect(bench.told).toHaveLength(toldBefore);
  });
});

describe('an agent that could not hear something, since its repository had just gone', () => {
  const said = (text: string) => ({ text, holdsOutsideText: false });

  test('hears it as its work is taken up again, once and not twice', () => {
    const bench = WorkBench.begun();

    bench.work.couldNotHear(said('The human wrote: Per key.'));
    bench.work.couldNotHear(said('The human wrote: Mind the changelog.'));
    bench.work.recover();
    const [hears] = bench.told.slice(-1);
    bench.work.recover();

    expect(hears).toContain('restarted');
    expect(hears).toContain('Per key.\n\nThe human wrote: Mind the changelog.');
    expect(bench.told.at(-1)).not.toContain('Per key.');
  });

  test('is not given its step twice, when that was what it could not hear', () => {
    const bench = WorkBench.atTheGate();
    bench.work.requestChanges('Use a token bucket.');
    const [untold = said('nothing')] = bench.instructed.slice(-1);

    bench.work.couldNotHear(untold);
    bench.work.recover();

    const hears = bench.told.at(-1) ?? '';
    expect(hears).toContain('Use a token bucket.');
    expect(hears.split('Your step now')).toHaveLength(2);
  });

  test('hears it in its turn, when there is no place for it', () => {
    const bench = WorkBench.begun();
    bench.work.couldNotHear(said('The human wrote: Per key.'));

    bench.work.recover(false);
    expect(bench.work.state).toBe('queued');
    bench.work.startNow();

    expect(bench.told.at(-1)).toContain('Per key.');
  });

  test('hears it at a gate as well, where its work goes on waiting for the human', () => {
    const bench = WorkBench.atTheGate();
    bench.work.couldNotHear(said('The human wrote: Why Redis?'));

    bench.work.recover();
    bench.work.recover();

    expect(bench.work.state).toBe('waiting');
    expect(bench.told.filter((text) => text.includes('Why Redis?'))).toHaveLength(1);
    expect(bench.instructed.at(-1)?.text).toContain('Why Redis?');
  });

  test('hears it after a Retry, when its worktree is gone too', () => {
    const bench = WorkBench.begun();
    bench.work.couldNotHear(said('The human wrote: Per key.'));

    bench.work.lostItsWorktree('Its worktree is gone.');
    bench.work.retry();

    expect(bench.told.at(-1)).toContain('Per key.');
  });
});

describe('work that waits at a gate', () => {
  // What the gate says is the human's to do, so no instruction with its step may reach the agent.
  test('has its agent told no step, whatever happens to it there', () => {
    const bench = WorkBench.atTheGate();
    const told = bench.told.length;

    bench.work.recover();
    bench.work.fail('API error 529: overloaded.');
    bench.work.reachedLimit({ which: 'weekly', resetsAt: null });
    bench.work.goOnAfterLimit(false);
    bench.work.lostItsWorktree('Its worktree is gone.');
    const refused = [
      refusalOf(() => bench.work.pause()),
      refusalOf(() => bench.work.resume()),
      refusalOf(() => bench.work.interrupt()),
      refusalOf(() => bench.work.retry()),
      refusalOf(() => bench.work.startNow()),
    ];

    expect(bench.work.state).toBe('waiting');
    expect(bench.told).toHaveLength(told);
    expect(refused).toEqual([
      'not_running',
      'not_paused',
      'not_running',
      'not_failed',
      'not_queued',
    ]);
  });
});

describe('work whose worktree was made anew at a gate', () => {
  const workspace = { branch: 'tf/limit', worktree: '/anew/tf-limit', baseCommit: 'c0ffee' };
  const anew = { kind: 'anew', workspace, leftAt: null } as const;

  test('has its old agent let go, and the new one told where it is and that the work waits', () => {
    const bench = WorkBench.atTheGate();
    const before = bench.followed.length;

    bench.work.isAt(anew);

    expect(bench.work.record).toMatchObject({ ...workspace, state: 'waiting' });
    expect(bench.followed.slice(before)).toEqual(['dismiss', 'instruct']);
    expect(bench.told.at(-1)).toContain('It is at /anew/tf-limit');
    expect(bench.told.at(-1)).toContain('The work waits for the human now');
    expect(bench.told.at(-1)).not.toContain('Your step now');
    expect(bench.instructed.at(-1)?.holdsOutsideText).toBe(true);
  });

  test('stays as it is when it is at no gate any more, or its worktree was there', () => {
    const bench = WorkBench.begun();
    const { worktree } = bench.work.record;

    bench.work.isAt(anew);
    const atTheGate = WorkBench.atTheGate();
    const told = atTheGate.told.length;
    atTheGate.work.isAt({ kind: 'there' });

    expect(bench.work.record.worktree).toBe(worktree);
    expect(bench.told).toHaveLength(1);
    expect(atTheGate.told).toHaveLength(told);
  });
});

describe('a limit of the plan that is reached', () => {
  const limit = { which: '5-hour', resetsAt: '2999-01-01T00:00:00.000Z' } as const;

  test('cuts off nothing the agent was told: it carries on with its step once the limit has reset', () => {
    const bench = WorkBench.begun();

    bench.work.reachedLimit(limit);
    bench.places.open();
    bench.work.goOnAfterLimit(true);

    expect(bench.work.record).toMatchObject({ state: 'working', planLimit: null });
    expect(bench.told.at(-1)).toContain('Write it');
  });

  test('is not taken for open again because an agent that was not refused is still talking', () => {
    const bench = WorkBench.begun();
    bench.places.close(limit, new Date());

    bench.work.says('The limiter is in place.');

    expect(bench.places.hold).not.toBeNull();
  });

  test('is open again as soon as an agent that was refused does something', () => {
    const bench = WorkBench.begun();
    bench.work.reachedLimit(limit);

    bench.work.startsTool({ call: 'call-1', tool: 'Read', title: 'src/limiter.ts', parent: null });

    expect(bench.places.hold).toBeNull();
    expect(bench.work.record.planLimit).toBeNull();
  });

  test('at a gate leaves the gate open, and says that the message was not answered', () => {
    const bench = WorkBench.atTheGate();
    bench.work.read({ id: 'message-1', text: 'Why Redis?', attachments: [], files: [] });

    bench.work.reachedLimit(limit);

    expect(bench.work.record).toMatchObject({ state: 'waiting', planLimit: null });
    expect(bench.transcript.of('marker').at(-1)).toContain('your message was not answered');
    expect(bench.places.hold).not.toBeNull();
  });
});

describe('work that is paused while it is queued', () => {
  test('is told what it waited to be told once it is resumed, and nothing of the pause', () => {
    const bench = WorkBench.begun(0);

    bench.work.pause();
    const whilePaused = bench.work.state;
    bench.work.resume();
    bench.work.start();

    expect(whilePaused).toBe('paused');
    expect(bench.told).toHaveLength(1);
    expect(bench.told[0]).toContain('Build · Write it');
  });

  test('goes to the back of the queue when it is resumed and no place is free', () => {
    const bench = WorkBench.begun(0);
    const ticket = bench.work.record.queueTicket ?? 0;

    bench.work.pause();
    bench.work.resume();

    expect(bench.work.state).toBe('queued');
    expect(bench.work.record.queueTicket).toBeGreaterThan(ticket);
  });

  test('has no agent to interrupt, and holds no place to give up', () => {
    const bench = WorkBench.begun(0);

    bench.work.pause();

    expect(bench.places.running).toBe(0);
    expect(refusalOf(() => bench.work.pause())).toBe('not_running');
  });
});

describe('when more agents hold a place than there may be, as when boards come together', () => {
  const options = [{ label: 'Per key', description: null }];
  const question = { kind: 'question', question: 'Per key?', detail: null, options } as const;

  test('work that an agent was on queues, and goes on in its turn as after any restart', () => {
    const bench = WorkBench.begun();

    bench.work.recover(false);
    const found = { ...bench.work.record };
    const heldThen = bench.places.running;
    bench.work.start();

    expect(found).toMatchObject({ state: 'queued', resumed: true, queueTicket: 1 });
    expect(heldThen).toBe(0);
    expect(bench.transcript.of('marker')).toContain('server-restarted');
    expect(bench.told.at(-1)).toContain('restarted');
    expect(bench.work.state).toBe('working');
  });

  test('one that waited for a limit of the plan queues too, with what it is told after the limit', () => {
    const bench = WorkBench.begun();
    bench.work.reachedLimit({ which: '5-hour', resetsAt: '2999-01-01T00:00:00.000Z' });

    bench.work.recover(false);
    const { state, planLimit } = bench.work.record;
    bench.places.open();
    bench.work.start();

    expect([state, planLimit]).toEqual(['queued', null]);
    expect(bench.told.at(-1)).toContain('limit');
  });

  test('a question stays in front of the human', () => {
    const bench = WorkBench.begun();
    bench.work.asks(question);

    bench.work.recover(false);

    expect(bench.work.state).toBe('asking');
    expect(bench.work.openQuestion().question).toBe('Per key?');
  });

  test('an answer waits with the work in the queue, and reaches the agent when its turn comes', () => {
    const bench = WorkBench.begun(1);
    bench.work.asks(question);
    bench.places.take();

    bench.work.answer({ option: 'Per key' });
    const waiting = { state: bench.work.state, held: bench.places.running };
    const reachedIt = bench.followed.includes('answer');
    const again = refusalOf(() => bench.work.answer({ option: 'Per key' }));
    bench.work.start();

    expect(waiting).toEqual({ state: 'queued', held: 1 });
    expect(reachedIt).toBe(false);
    expect(again).toBe('no_question');
    expect(bench.transcript.of('answered')).toEqual(['Per key']);
    expect(bench.work.state).toBe('working');
    expect(bench.followUps.all.at(-1)).toMatchObject({
      kind: 'answer',
      question: { question: 'Per key?' },
      answer: { option: 'Per key' },
    });
    expect(bench.work.record.question).toBeNull();
  });

  test('an answer to work that was paused, or queues with its question open, is kept with it', () => {
    const paused = WorkBench.begun(1);
    paused.work.asks(question);
    paused.work.pause();
    const queued = WorkBench.begun(1);
    queued.work.asks(question);
    queued.work.pause();
    queued.places.take();
    queued.work.resume();

    for (const [bench, state] of [
      [paused, 'paused'],
      [queued, 'queued'],
    ] as const) {
      const held = bench.places.running;
      bench.work.answer({ option: 'Per key' });
      expect([bench.work.state, bench.places.running]).toEqual([state, held]);
      expect(bench.followed).not.toContain('answer');
    }

    paused.work.resume();
    expect(paused.work.state).toBe('working');
    expect(paused.followUps.all.at(-1)).toMatchObject({ answer: { option: 'Per key' } });
  });

  test('a reply waits as well, and is read once there is a place', () => {
    const bench = WorkBench.begun(1);
    bench.work.agentStopped();
    bench.places.take();

    const couldRead = bench.work.canRead;
    bench.work.hasMail();
    const whileQueued = bench.work.state;
    bench.places.give();
    bench.work.start();

    expect([couldRead, whileQueued]).toEqual([false, 'queued']);
    expect(bench.work.state).toBe('asking');
    expect(bench.work.canRead).toBe(true);
  });

  test('an agent that the human started beyond the limit keeps its place, and costs nobody theirs', () => {
    const bench = WorkBench.begun(0);
    bench.work.startNow();
    bench.work.asks(question);

    bench.work.answer({ option: 'Per key' });

    expect(bench.work.record).toMatchObject({ state: 'working', overLimit: true });
    expect(bench.places.areEnough).toBe(true);
    bench.work.pause();
    expect(bench.work.record.overLimit).toBe(false);
    expect(bench.places.running).toBe(0);
  });
});
