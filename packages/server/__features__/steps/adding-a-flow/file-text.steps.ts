import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { type DataTable, type DocString, Given, Then, When } from 'quickpickle';
import { expect } from 'vitest';
import { FLOWS_MANUAL } from '../../../src/flows/flows-manual.js';
import { FlowsReader } from '../../../src/flows/flows-reader.js';
import { FlowsText } from '../../../src/flows/flows-text.js';
import { LoneFlow } from '../../../src/flows/lone-flow.js';

// The text of a flows file by itself, and a flow that is put into it.

/** A file that holds one flow, under the id "tiny". */
const TINY = `flows:
  tiny:
    name: Tiny
    stages:
      - name: Do
        steps: [{ by: agent, name: Do it, guidance: Do the work. }]
`;

class FileText {
  /** `null`: there is no file. */
  text: string | null = null;

  /** Puts a flow called "Spike" into it, whose one step tells the agent this. */
  putSpike(guidance: string): void {
    const step = { by: 'agent', name: 'Try it', guidance };
    const spike = { name: 'Spike', stages: [{ name: 'Try it', steps: [step] }] };
    // JSON is YAML too.
    const reading = LoneFlow.read(JSON.stringify({ flows: { spike } }));
    if (!reading.valid) throw new Error(reading.problem.issues.join('\n'));
    this.text = new FlowsText(this.text).with('spike', reading.flow);
  }

  get written(): string {
    if (this.text === null) throw new Error('There is no file.');
    return this.text;
  }

  /** The flows in it, by the rules of the flows file. */
  get flows() {
    const reading = new FlowsReader('The file').read(this.written);
    if (!reading.valid) throw new Error(reading.problem.issues.join('\n'));
    return reading.flows;
  }
}

Given('no flows file', (world: TFlowWorld) => {
  world.its(FileText).text = null;
});

Given('a flows file with an empty line alone', (world: TFlowWorld) => {
  world.its(FileText).text = '\n';
});

Given('a flows file that says:', (world: TFlowWorld, text: DocString) => {
  world.its(FileText).text = `${text}\n`;
});

Given('a flows file with the flow "tiny"', (world: TFlowWorld) => {
  world.its(FileText).text = TINY;
});

Given('a flows file with the flow "tiny", whose last line does not end', (world: TFlowWorld) => {
  world.its(FileText).text = TINY.trimEnd();
});

const COMMENTS = '# Ours.\n# Ask Dana first.\n';

Given(
  'a flows file that has two lines of comments, "# Ours." and "# Ask Dana first.", and then nothing more',
  (world: TFlowWorld) => {
    world.its(FileText).text = COMMENTS;
  },
);

Given(
  'a flows file that has two lines of comments, "# Ours." and "# Ask Dana first.", and then {string}',
  (world: TFlowWorld, line: string) => {
    world.its(FileText).text = `${COMMENTS}${line}\n`;
  },
);

When('the flow "Spike" is put into it', (world: TFlowWorld) => {
  world.its(FileText).putSpike('Try the quickest thing.');
});

When('a flow is put into it whose agent is told:', (world: TFlowWorld, guidance: DocString) => {
  world.its(FileText).putSpike(`${guidance}`);
});

Then('the file says:', (world: TFlowWorld, text: DocString) => {
  expect(world.its(FileText).written).toBe(`${text}\n`);
});

Then('the flows in the file are {string} and {string}', (world: TFlowWorld, ...ids: string[]) => {
  expect(world.its(FileText).flows.map((flow) => flow.id)).toEqual(ids);
});

Then('the only flow in the file is {string}', (world: TFlowWorld, id: string) => {
  expect(world.its(FileText).flows.map((flow) => flow.id)).toEqual([id]);
});

Then('the file still has {string}', (world: TFlowWorld, text: string) => {
  expect(world.its(FileText).written).toContain(text);
});

Then('the last line of the file is {string}', (world: TFlowWorld, line: string) => {
  expect(world.its(FileText).written.endsWith(`\n${line}\n`)).toBe(true);
});

Then('the file begins with {string}', (world: TFlowWorld, text: string) => {
  expect(world.its(FileText).written.startsWith(text)).toBe(true);
});

Then('the file begins with these lines:', (world: TFlowWorld, table: DataTable) => {
  const lines = table.raw().map(([line]) => `${line}\n`);
  expect(world.its(FileText).written.startsWith(lines.join(''))).toBe(true);
});

/** It is what stands above the flow in a file that said nothing. */
Then('the file does not say how a flow is written', (world: TFlowWorld) => {
  const said = FLOWS_MANUAL.split('\n').filter((line) => line.length > 1);
  expect(said.filter((line) => world.its(FileText).written.includes(line))).toEqual([]);
});

Then(
  'the agent of the last flow in the file is told:',
  (world: TFlowWorld, guidance: DocString) => {
    const last = world.its(FileText).flows.at(-1);
    expect(last?.stages[0]?.steps[0]?.guidance).toBe(`${guidance}`);
  },
);
