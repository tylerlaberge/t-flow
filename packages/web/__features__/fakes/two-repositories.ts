import type { Flow, KnownRepository, LinkPreview, RepositoryStanding } from '@t-flow/contract';
import { AppStores } from '../../src/app/app-stores';
import { Clock } from '../../src/services/time/clock';
import { quickFix } from './flows';
import { type Answers, FakeServices } from './services';
import { NOON } from './works';
import { World } from './world';

/** The issue that a test starts work from. It is in `quietloop/ledger`. */
export const ISSUE = 'https://github.com/quietloop/ledger/issues/12';

export const repository = (
  id: string,
  standing: RepositoryStanding = 'ready',
  name = `quietloop/${id}`,
): KnownRepository => ({ id, name, directory: `/code/${id}`, standing });

/** What the server makes of the issue. `known`: which repositories of the board it is of. */
export const previewOf = (known: string[], branch: string | null = 'tf/12'): LinkPreview => ({
  url: ISSUE,
  site: 'github',
  kind: 'ticket',
  name: '#12',
  branch,
  repository: { name: 'quietloop/ledger', known },
});

/** A clock on which nobody has to wait for what comes later. */
class HastyClock extends Clock {
  override now(): number {
    return NOON;
  }

  override every(): () => void {
    return () => undefined;
  }

  override after(_ms: number, call: () => void): () => void {
    let isOff = false;
    queueMicrotask(() => {
      if (!isOff) call();
    });
    return () => {
      isOff = true;
    };
  }
}

class HastyServices extends FakeServices {
  override readonly clock = new HastyClock();
}

/** Where the server is asked about the issue, for work in this repository. */
export const askedOf = (id: string | null) =>
  `/api/link?url=${encodeURIComponent(ISSUE)}${id === null ? '' : `&in=${id}`}`;

export const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** The app, opened at an address over these repositories, with flows that take a link. */
export async function openOver(
  address: string,
  known: KnownRepository[],
  answers: Answers,
  flows: Flow[] = [{ ...quickFix, input: 'link', default: true }],
) {
  const world = new World();
  world.flows.flows = flows;
  world.works.splice(0);
  world.repositories.splice(0, world.repositories.length, ...known);
  const { project, answers: usual } = world;
  for (const { id, name, directory, standing } of known) {
    const trust = { isGiven: standing === 'ready', brings: null };
    const its = { ...project, repository: name, directory, baseBranch: `main-of-${id}`, trust };
    Object.assign(usual, {
      [`/api/project?in=${id}`]: its,
      [`/api/models?in=${id}`]: world.models,
      ...(known.length === 1 && { '/api/project': its }),
    });
  }
  if (known.length !== 1) {
    usual['/api/project'] = { ...project, repository: null, directory: null, trust: null };
  }
  const services = new HastyServices({ ...usual, ...answers }, address);
  const stores = new AppStores(services);
  stores.mount();
  await settle();
  return { stores, services };
}
