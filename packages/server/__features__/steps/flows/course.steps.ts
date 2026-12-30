import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { flowsFileOf } from '@t-flow/testing/flow/flow-sketch';
import { type DataTable, Given, Then } from 'quickpickle';
import { expect } from 'vitest';
import { FlowCourse, type Place } from '../../../src/flows/flow-course.js';
import { FlowsReader } from '../../../src/flows/flows-reader.js';

// The way through one flow, with no work on it and no server.

class Way {
  private course: FlowCourse | null = null;

  take(table: DataTable): void {
    const steps = table.hashes().map((row) => ({
      stage: row.stage ?? '',
      step: row.step ?? '',
      by: row.by ?? '',
      guidance: 'Do it.',
      returnsTo: row['changes return to'] ?? '',
    }));
    const text = flowsFileOf([{ id: 'one', name: 'One', lines: {}, steps }]);
    const reading = new FlowsReader('flows.yaml').read(text);
    const [flow] = reading.valid ? reading.flows : [];
    if (!flow) throw new Error('The flow of this scenario did not read.');
    this.course = new FlowCourse(flow);
  }

  get places(): readonly Place[] {
    return this.through.places;
  }

  after(step: string): string | null {
    return this.through.after(this.placeOf(step))?.step.name ?? null;
  }

  returnFrom(step: string): string | null {
    return this.through.returnFrom(this.placeOf(step))?.step.name ?? null;
  }

  private get through(): FlowCourse {
    if (this.course === null) throw new Error('No step before this one tells of a flow.');
    return this.course;
  }

  private placeOf(step: string): Place {
    const place = this.places.find((one) => one.step.name === step);
    if (!place) throw new Error(`The flow has no step "${step}".`);
    return place;
  }
}

Given('a flow with these steps:', (world: TFlowWorld, table: DataTable) => {
  world.its(Way).take(table);
});

Then(
  'work on that flow takes these steps, in this order:',
  (world: TFlowWorld, table: DataTable) => {
    const steps = world.its(Way).places.map(({ stage, step }) => ({
      stage: stage.name,
      step: step.name,
    }));
    expect(steps).toEqual(table.hashes());
  },
);

Then(
  'after the step {string} comes the step {string}',
  (world: TFlowWorld, step: string, next: string) => {
    expect(world.its(Way).after(step)).toBe(next);
  },
);

Then('nothing comes after the step {string}', (world: TFlowWorld, step: string) => {
  expect(world.its(Way).after(step)).toBeNull();
});

Then(
  'a request for changes at the step {string} leads to the step {string}',
  (world: TFlowWorld, step: string, first: string) => {
    expect(world.its(Way).returnFrom(step)).toBe(first);
  },
);

Then(
  'a request for changes at the step {string} leads nowhere',
  (world: TFlowWorld, step: string) => {
    expect(world.its(Way).returnFrom(step)).toBeNull();
  },
);
