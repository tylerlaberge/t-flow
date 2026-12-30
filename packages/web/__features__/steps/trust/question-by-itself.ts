import { AppStores } from '../../../src/app/app-stores';
import { ApiRefusal } from '../../../src/services/api/api-refusal';
import { FakeServices } from '../../fakes/services';
import { World } from '../../fakes/world';

/** The app, open on a repository that brings nothing and that nobody has trusted yet, in no browser. */
export class QuestionByItself {
  /** For each key that was pressed, whether the app took it. */
  readonly taken: boolean[] = [];
  readonly services: FakeServices;
  readonly stores: AppStores;
  private readonly there = new World();

  constructor() {
    this.there.project.trust = {
      isGiven: false,
      brings: {
        hooks: [],
        mcpServers: [],
        otherSettings: [],
        worktreesOutside: null,
        unreadable: [],
      },
    };
    this.services = new FakeServices(this.there.answers);
    this.stores = new AppStores(this.services);
  }

  open(): void {
    this.stores.mount();
  }

  press(key: string): void {
    this.taken.push(this.services.keyboard.press(key));
  }

  /** From now on T-Flow does not take the answer, and says this. */
  willRefuse(why: string): void {
    this.services.api.trust = async () => {
      throw new ApiRefusal(500, 'internal_error', why);
    };
  }

  /** T-Flow tells the app what it says of the repository now. */
  saysThatItIsTrusted(): void {
    const data = { ...this.there.project, trust: { isGiven: true, brings: null } };
    this.services.events.say({ id: '1', type: 'project', data });
  }
}
