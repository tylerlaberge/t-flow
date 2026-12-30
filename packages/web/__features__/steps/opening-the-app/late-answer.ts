import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** Where the app asks for each thing. */
const ADDRESSES = new Map([
  ['work', '/api/work'],
  ['flows', '/api/flows'],
  ['project', '/api/project'],
  ['repositories', '/api/repositories'],
]);

function addressOf(what: string): string {
  const address = ADDRESSES.get(what);
  if (address === undefined) throw new Error(`The app never asks about "${what}" as it opens.`);
  return address;
}

/** One answer of T-Flow's that is held back until the scenario lets it go, and what the app asked for meanwhile. */
export class LateAnswer {
  private held: { what: string; letGo: () => void } | null = null;
  /** Each project that was asked for: `?in=ledger`, or nothing where no repository was named. */
  readonly projectsAskedFor: string[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** To be said before the app opens. */
  async holdBack(what: string): Promise<void> {
    const { page } = await this.world.app();
    const path = addressOf(what);
    const mayCome = new Promise<void>((letGo) => {
      this.held = { what, letGo };
    });
    await page.route(
      (url) => url.pathname === path,
      async (route) => {
        await mayCome;
        await route.continue();
      },
    );
    page.on('request', (request) => {
      const { pathname, search } = new URL(request.url());
      if (pathname === addressOf('project')) this.projectsAskedFor.push(search);
    });
  }

  letGo(what: string): void {
    if (this.held?.what !== what) throw new Error(`The answer about the ${what} is not held back.`);
    this.held.letGo();
  }
}
