import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { z } from 'zod';
import { Listening } from '../sessions/listening.js';

/** The states in which an agent has its place. */
const WITH_A_PLACE = ['working', 'asking'];

/** An event of the board, as far as it counts agents. */
const OfTheAgents = z.object({ agents: z.object({ running: z.number() }) });

/** The agents of work that comes to the board from several places at once. */
export class WorkThatComesTogether {
  constructor(private readonly world: TFlowWorld) {}

  /** The most agents that had a place at once since the app began to listen, by all that it was told. */
  async mostAtOnce(): Promise<number> {
    const { api } = await this.world.tFlow();
    const told = this.world.its(Listening).all('project');
    const counts = told.map((data) => OfTheAgents.parse(data).agents.running);
    const withAPlace = (await api.listWork()).filter(({ state }) => WITH_A_PLACE.includes(state));
    return Math.max(...counts, (await api.project()).agents.running, withAPlace.length);
  }
}
