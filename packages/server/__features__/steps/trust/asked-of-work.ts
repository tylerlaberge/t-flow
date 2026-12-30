import { ApiRefusal } from '@t-flow/testing/api/api-client';
import type { StartedTFlow, TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { SampleFiles } from '@t-flow/testing/project/sample-files';

/** All that anybody can ask of a piece of work which changes it, in the words of a scenario. */
const REQUESTS: Record<string, (tFlow: StartedTFlow, id: string) => Promise<unknown>> = {
  'approve it': ({ api }, id) => api.approve(id),
  'ask for changes': ({ api }, id) => api.requestChanges(id, 'Smaller.'),
  'allow the call once': ({ api }, id) => api.answer(id, { option: 'Allow once' }),
  'tell its agent "Go on."': ({ api }, id) => api.say(id, 'Go on.'),
  'take back a message': ({ api }, id) => api.takeBack(id, { id: 'm1' }),
  'send a queued message now': ({ api }, id) => api.sendNow(id, { id: 'm1' }),
  'pause it': ({ api }, id) => api.pause(id),
  'resume it': ({ api }, id) => api.resume(id),
  'interrupt its agent': ({ api }, id) => api.interrupt(id),
  'retry it': ({ api }, id) => api.retry(id),
  'start it now': ({ api }, id) => api.startNow(id),
  'attach the file': ({ api }, id) => api.attach(id, new SampleFiles().log),
  'discard it': ({ api }, id) => api.removeWork(id),
  'take in that its agent speaks': ({ agents }, id) => agents.of({ id }).says('Working.'),
};

/** What T-Flow answered to one of the requests: how it refused it. */
interface Answered {
  to: string;
  status: number;
  code: string;
}

/** Many things that were asked of work, one after the other, and how each was refused. */
export class AskedOfWork {
  readonly answers: Answered[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Asks for this of the work that has this title. It fails when that is not refused. */
  async ask(title: string, to: string): Promise<void> {
    const request = REQUESTS[to];
    if (!request) throw new Error(`Nobody can ask of work to "${to}".`);
    const { status, code } = await refusalOf(
      request(await this.world.tFlow(), this.world.work.called(title)),
    );
    this.answers.push({ to, status, code });
  }
}

async function refusalOf(request: Promise<unknown>): Promise<ApiRefusal> {
  try {
    await request;
  } catch (error) {
    if (error instanceof ApiRefusal) return error;
    throw error;
  }
  throw new Error('T-Flow did as it was asked.');
}
