import { isDeepStrictEqual } from 'node:util';
import type { Flow, FlowDraft, FlowsProblem } from '@t-flow/contract';
import { parse, stringify } from 'yaml';
import { z } from 'zod';
import { freeId } from '../text/free-id.js';
import { Slug } from '../text/slug.js';
import { FlowsReader } from './flows-reader.js';

/** How a flow is written: as a person would by hand, with a long text folded or in lines. */
const AS_BY_HAND = { lineWidth: 100, blockQuote: 'literal', aliasDuplicateObjects: false } as const;

/** The parts of a flow as they were written, under the id it was written with. */
const Written = z.object({
  flows: z
    .record(z.string(), z.record(z.string(), z.unknown()))
    .nullable()
    .transform((flows) => flows ?? {}),
});

/** What reading a flow on its own came to: the flow, or what is wrong with it. */
export type LoneFlowReading =
  { valid: true; flow: LoneFlow } | { valid: false; problem: FlowsProblem };

/**
 * One flow on its own, before it is in the flows file: written as a flows file that holds nothing
 * else. It takes its place among the flows there are: under an id that none of them has, and never
 * as the default in place of the one that is.
 */
export class LoneFlow {
  private static readonly reader = new FlowsReader('The flow');

  private constructor(
    readonly name: string,
    private readonly writtenId: string,
    private readonly parts: Record<string, unknown>,
  ) {}

  /** Reads a flow by every rule of the flows file, and holds it to being one flow. */
  static read(yaml: string): LoneFlowReading {
    const reading = LoneFlow.reader.read(yaml);
    if (!reading.valid) return reading;
    const [written] = Object.entries(Written.parse(parse(yaml) ?? { flows: {} }).flows);
    const [flow] = reading.flows;
    if (!written || !flow || reading.flows.length > 1) {
      return {
        valid: false,
        problem: {
          message: 'The flow is not valid.',
          issues: [`flows: write one flow, and not ${reading.flows.length}`],
        },
      };
    }
    const [id, { default: _never, ...parts }] = written;
    return { valid: true, flow: new LoneFlow(flow.name, id, parts) };
  }

  /**
   * Every flow of a flows file, each on its own under the id it has there. `null`: the file is not
   * valid.
   */
  static each(yaml: string): LoneFlow[] | null {
    const reading = LoneFlow.reader.read(yaml);
    if (!reading.valid) return null;
    const written = Written.parse(parse(yaml) ?? { flows: {} }).flows;
    return reading.flows.map(({ id, name }) => {
      const { default: _never, ...parts } = written[id] ?? {};
      return new LoneFlow(name, id, parts);
    });
  }

  /** The id it was written with. */
  get id(): string {
    return this.writtenId;
  }

  /** The same flow under another name. */
  called(name: string): LoneFlow {
    return new LoneFlow(name, this.writtenId, { ...this.parts, name });
  }

  /** Whether the two say the same, word for word, whatever their ids are. */
  isSameAs(other: LoneFlow): boolean {
    return isDeepStrictEqual(this.parts, other.parts);
  }

  /** The id the flow gets among these: made from its name, and one that none of them has. */
  idAmong(flows: readonly Pick<Flow, 'id'>[]): string {
    const wanted = new Slug(this.name).text || new Slug(this.writtenId).text || 'flow';
    return freeId(wanted, new Set(flows.map((flow) => flow.id)));
  }

  /** The flow under this id, as the lines of a flows file that go below `flows:`, from the margin. */
  under(id: string): string {
    return stringify({ [id]: this.parts }, AS_BY_HAND);
  }

  /** The flow as it would be if it were added to these. */
  draftAmong(flows: readonly Flow[]): FlowDraft {
    const id = this.idAmong(flows);
    const yaml = stringify({ flows: { [id]: this.parts } }, AS_BY_HAND);
    const reading = LoneFlow.reader.read(yaml);
    const [flow] = reading.valid ? reading.flows : [];
    if (!flow) throw new Error('A flow that was read could not be read as it is written.');
    return { yaml, flow: { ...flow, default: flows.length === 0 } };
  }
}
