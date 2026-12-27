import { describe, expect, test } from 'vitest';
import { FlowCourse } from '../../src/flows/flow-course.js';
import { twoStageFlow } from '../fakes/flows.js';

const course = new FlowCourse(twoStageFlow());
const named = (name: string) => {
  const place = course.places.find((candidate) => candidate.step.name === name);
  if (!place) throw new Error(`The flow has no step "${name}".`);
  return place;
};

describe('moving through a flow', () => {
  test('its steps are in the order of its stages', () => {
    expect(course.places.map((place) => `${place.stage.name} · ${place.step.name}`)).toEqual([
      'Build · Write it',
      'Build · Check it',
      'Build · Judge it',
      'Ship · Ship it',
    ]);
  });

  test('the step after one is the next of its stage, then the first of the next stage', () => {
    expect(course.after(named('Write it'))?.step.name).toBe('Check it');
    expect(course.after(named('Judge it'))?.step.name).toBe('Ship it');
  });

  test('nothing comes after the last step', () => {
    expect(course.after(course.last)).toBeNull();
  });

  test('a request for changes leads to the first step of the stage the gate names', () => {
    expect(course.returnFrom(named('Judge it'))?.step.name).toBe('Write it');
  });

  test('a step that never goes back leads nowhere', () => {
    expect(course.returnFrom(named('Ship it'))).toBeNull();
    expect(course.returnFrom(named('Write it'))).toBeNull();
  });
});
