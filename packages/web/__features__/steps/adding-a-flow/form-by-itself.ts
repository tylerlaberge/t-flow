import type { Flow, FlowDraft } from '@t-flow/contract';
import { AddFlowStore } from '../../../src/stores/add-flow/add-flow-store';
import { quickFix } from '../../fakes/flows';

/** A request for a flow that waits until a scenario says what comes of it. */
interface Request {
  until: AbortSignal;
  answer(draft: FlowDraft): void;
  fail(error: Error): void;
}

/** A server that answers a request for a flow when a scenario says so. */
class SlowServer {
  readonly requests: Request[] = [];

  draftFlow(_described: unknown, until: AbortSignal): Promise<FlowDraft> {
    return new Promise((answer, fail) => {
      this.requests.push({ until, answer, fail });
    });
  }

  async addFlow(): Promise<Flow> {
    throw new Error('No scenario of this form by itself adds a flow.');
  }
}

/** The Add a flow form with no page, and the one request for a flow that was made in it. */
export class FormByItself {
  private readonly server = new SlowServer();
  readonly form = new AddFlowStore(this.server, {
    link: { canAct: true },
    here: { naming: null },
    models: { nameOf: (model) => model },
  });
  private asked: Promise<void> | null = null;

  ask(): void {
    this.form.open();
    this.form.write('A quick fix.');
    this.asked = this.form.ask();
    if (!this.form.isWriting) throw new Error('The form did not ask for the flow.');
  }

  get request(): Request {
    const [request] = this.server.requests;
    if (!request) throw new Error('The form asked for no flow.');
    return request;
  }

  /** Until the form has heard what came of its request, and done with that what it does. */
  async hears(): Promise<void> {
    await this.asked;
  }

  async getsTheFlow(): Promise<void> {
    this.request.answer({ yaml: 'flows: ...', flow: quickFix });
    await this.hears();
  }

  async hearsOf(failure: Error): Promise<void> {
    this.request.fail(failure);
    await this.hears();
  }
}
