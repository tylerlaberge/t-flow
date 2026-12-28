import type { Flow, FlowsProblem, Stage, Step } from '@t-flow/contract';
import { parse } from 'yaml';
import { z } from 'zod';
import { ZodIssues } from '../errors/zod-issues.js';
import { freeId } from '../text/free-id.js';
import { Slug } from '../text/slug.js';
import { FlowsDocumentSchema, type WrittenFlow, type WrittenStep } from './flows-document.js';
import { NEVER_GOES_BACK, stageIdOf } from './stage-ids.js';

/** What reading a flows file came to: its flows, or what is wrong with it. */
export type FlowsReading = { valid: true; flows: Flow[] } | { valid: false; problem: FlowsProblem };

/** The flows of a file, by the ids as they are written: a number may be one. */
const InOrder = z.map(z.unknown(), z.unknown());

/** Where in the text each flow is. An object would name those first whose ids are numbers. */
function placesOfFlows(text: string): (id: string) => number {
  const { data } = InOrder.safeParse(parse(text, { mapAsMap: true }));
  const flows = InOrder.safeParse(data?.get('flows')).data ?? new Map<unknown, unknown>();
  const ids = [...flows.keys()].map(String);
  return (id) => ids.indexOf(id);
}

/** Reads the text of a flows file into flows, or into every problem it has, each named by where it is. */
export class FlowsReader {
  /** `fileName` is the file as the developer knows it: `~/.t-flow/flows.yaml`. */
  constructor(private readonly fileName: string) {}

  read(text: string): FlowsReading {
    let document: unknown;
    try {
      document = parse(text);
    } catch (error) {
      const why = error instanceof Error ? error.message : String(error);
      return this.notValid(`${this.fileName} is not valid YAML.`, [why]);
    }
    // A file with nothing but comments in it says nothing: it holds no flows.
    const parsed = FlowsDocumentSchema.safeParse(document ?? { flows: {} });
    if (!parsed.success) {
      return this.notValid(`${this.fileName} is not valid.`, new ZodIssues(parsed.error).lines);
    }
    const place = placesOfFlows(text);
    const written = Object.entries(parsed.data.flows).sort(([a], [b]) => place(a) - place(b));
    const marked = (written.find(([, flow]) => flow.default === true) ?? written[0])?.[0];
    return {
      valid: true,
      flows: written.map(([id, flow]) => this.flowOf(id, flow, id === marked)),
    };
  }

  private notValid(message: string, issues: string[]): FlowsReading {
    return { valid: false, problem: { message, issues } };
  }

  private flowOf(id: string, written: WrittenFlow, isDefault: boolean): Flow {
    const stepIds = new Set<string>();
    const stages: Stage[] = written.stages.map((stage) => ({
      id: stageIdOf(stage),
      name: stage.name,
      steps: stage.steps.map((step) => this.stepOf(step, written, stepIds)),
    }));
    return {
      id,
      name: written.name,
      description: written.description ?? '',
      default: isDefault,
      // A flow that names no input takes a description: it needs nothing but words.
      input: written.input ?? 'description',
      model: written.model ?? null,
      repositories: written.repositories ?? null,
      stages,
    };
  }

  private stepOf(written: WrittenStep, flow: WrittenFlow, taken: Set<string>): Step {
    return {
      id: this.idOf(written, taken),
      name: written.name,
      by: written.by,
      guidance: written.guidance ?? '',
      changesReturnTo: written.by === 'human' ? this.returnOf(written, flow) : null,
    };
  }

  /** The stage a gate sends work back to: its own, else its flow's, else the flow's first. */
  private returnOf(gate: WrittenStep, flow: WrittenFlow): string | null {
    const first = flow.stages[0];
    const target = gate.changes_return_to ?? flow.changes_return_to ?? (first && stageIdOf(first));
    return target === undefined || target === NEVER_GOES_BACK ? null : target;
  }

  /** An id that no other step of the flow has. */
  private idOf(written: WrittenStep, taken: Set<string>): string {
    const id = freeId(written.id ?? new Slug(written.name).text, taken);
    taken.add(id);
    return id;
  }
}
