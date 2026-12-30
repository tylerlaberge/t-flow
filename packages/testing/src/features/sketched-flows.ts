import { type FlowSketch, flowsFileOf } from '../flow/flow-sketch.js';
import type { TFlowWorld } from './t-flow-world.js';

/** The flows that a scenario sketches in tables, and the flows file that holds them. */
export class SketchedFlows {
  private readonly flows: FlowSketch[] = [];

  constructor(private readonly world: TFlowWorld) {}

  /** Has T-Flow start with this flow in its file, after those sketched before it. */
  startWith(flow: Omit<FlowSketch, 'id'>): void {
    const id = flow.name.toLowerCase().replaceAll(' ', '-');
    this.flows.push({ id, ...flow });
    this.world.startsWith({ flows: { written: flowsFileOf(this.flows) } });
  }

  /** Saves the file with another value in one line of a flow, while T-Flow runs. The flow keeps its id. */
  async change(name: string, line: string, value: string): Promise<void> {
    const flow = this.flows.find((one) => one.name === name);
    if (!flow) throw new Error(`No step before this one sketches the flow "${name}".`);
    if (line === 'name') flow.name = value;
    else flow.lines[line] = value;
    const { project } = await this.world.tFlow();
    await project.writeFlows(flowsFileOf(this.flows));
  }

  /** What T-Flow has now for a line of a flow, which it calls as a scenario does. */
  async lineOf(name: string, line: string): Promise<string> {
    const { api } = await this.world.tFlow();
    const flow = (await api.flows()).flows.find((one) => one.name === name);
    const said = new Map<string, unknown>(Object.entries(flow ?? {})).get(line);
    return Array.isArray(said) ? said.join(', ') : String(said);
  }
}
