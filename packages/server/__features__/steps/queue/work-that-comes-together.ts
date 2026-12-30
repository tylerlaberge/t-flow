import type { ApiClient } from '@t-flow/testing/api/api-client';
import type { Work } from '@t-flow/testing/api/types';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type RecordedAnswers, RecordedBoard } from '@t-flow/testing/project/recorded-board';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import { z } from 'zod';
import { Listening } from '../sessions/listening.js';
import { Places } from '../starting/places.js';

/** The states in which an agent has its place. */
const WITH_A_PLACE = ['working', 'asking'];

/** An event of the board, as far as it counts agents. */
const OfTheAgents = z.object({ agents: z.object({ running: z.number() }) });

/** More turns than the work of both boards could take. */
const TOO_MANY_TURNS = 12;

const hasAPlace = ({ state }: Work) => WITH_A_PLACE.includes(state);

/** Work that wants an agent: one is on it, or it queues for one. */
export const isForAnAgent = (work: Work) => hasAPlace(work) || work.state === 'queued';

/** The boards that an earlier version kept in the repositories, and how their agents go on on the one board. */
export class WorkThatComesTogether {
  private readonly left = new Map<string, RecordedAnswers>();
  /** The titles of the work whose agents had a place, one after the other. */
  readonly hadAPlace: string[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Leaves the board of the repository in this folder, which the human trusts, and gives its work. */
  async leftIn(folder: 'switchyard' | 'ledger'): Promise<Work[]> {
    if (this.left.size === 0) this.world.startsWith({ fromBefore: true, trusts: false });
    const project = await this.projectIn(folder);
    const board = await RecordedBoard.read(folder);
    await board.leaveIn(project);
    const answers = await board.answersIn(project);
    this.left.set(folder, answers);
    for (const work of answers.work) this.world.work.add(work);
    return answers.work;
  }

  /** A piece of work as that version told of it, and what its session said. */
  before(title: string) {
    for (const { work, sessions } of this.left.values()) {
      const found = work.find((one) => one.title === title);
      if (found) return { work: found, session: sessions[found.id]?.entries ?? [] };
    }
    throw new Error(`No board of an earlier version has the work "${title}".`);
  }

  /** Whoever has a place gets an answer or hands over, again and again, until nobody has one. */
  async allGoOn(): Promise<void> {
    const { api, agents } = await this.world.tFlow();
    for (let turn = 0; turn < TOO_MANY_TURNS; turn += 1) {
      const [now, another] = (await api.listWork()).filter(hasAPlace);
      if (another) throw new Error(`"${another.title}" has a place beside "${now?.title}".`);
      if (!now) return;
      if (this.hadAPlace.at(-1) !== now.title) this.hadAPlace.push(now.title);
      if (now.state === 'asking') await api.answer(now.id, { text: 'Go on.' });
      else await agents.of(now).handsOver({ title: 'Handed over' });
    }
    throw new Error(`Agents still have places after ${TOO_MANY_TURNS} turns.`);
  }

  /** The most agents that had a place at once since the app began to listen, by all that it was told. */
  async mostAtOnce(): Promise<number> {
    const { api } = await this.world.tFlow();
    const told = this.world.its(Listening).all('project');
    const counts = told.map((data) => OfTheAgents.parse(data).agents.running);
    return Math.max(...counts, await runningNow(api));
  }

  private async projectIn(folder: 'switchyard' | 'ledger'): Promise<TempProject> {
    if (folder === 'ledger') return this.world.its(Places).ledger();
    return (await this.world.repository()).project;
  }
}

async function runningNow(api: ApiClient): Promise<number> {
  const counted = (await api.project()).agents.running;
  return Math.max(counted, (await api.listWork()).filter(hasAPlace).length);
}
