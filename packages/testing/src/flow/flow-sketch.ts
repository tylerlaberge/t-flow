/** One step of a flow, as a scenario writes it in a table. What it leaves empty, the file leaves out. */
export interface StepSketch {
  stage: string;
  step: string;
  /** `agent` or `human`. */
  by: string;
  guidance: string;
  /** What the step has for `changes_return_to`. */
  returnsTo: string;
}

/** A flow as a scenario sketches it. */
export interface FlowSketch {
  /** What the file has it under. */
  id: string;
  name: string;
  /** The lines the flow has besides its name and its stages: `input`, `repositories`, `default`. */
  lines: Record<string, string>;
  steps: StepSketch[];
}

/** The text of the flows file that holds these flows, in this order. */
export function flowsFileOf(flows: readonly FlowSketch[]): string {
  return ['flows:', ...flows.flatMap(linesOf), ''].join('\n');
}

function linesOf({ id, name, lines, steps }: FlowSketch): string[] {
  const stages = [...new Set(steps.map(({ stage }) => stage))];
  return [
    `  ${id}:`,
    `    name: ${quoted(name)}`,
    ...Object.entries(lines)
      .filter(([, value]) => value !== '')
      .map(([key, value]) => `    ${key}: ${asWritten(key, value)}`),
    '    stages:',
    ...stages.flatMap((stage) => [
      `      - name: ${quoted(stage)}`,
      '        steps:',
      ...steps.filter((step) => step.stage === stage).map((step) => `          - ${lineOf(step)}`),
    ]),
  ];
}

function lineOf({ step, by, guidance, returnsTo }: StepSketch): string {
  const parts = [
    `by: ${by}`,
    `name: ${quoted(step)}`,
    ...(guidance === '' ? [] : [`guidance: ${quoted(guidance)}`]),
    ...(returnsTo === '' ? [] : [`changes_return_to: ${returnsTo}`]),
  ];
  return `{ ${parts.join(', ')} }`;
}

/** A value as the file has it: a list for `repositories`, `true` for a flow that is marked `default`. */
function asWritten(key: string, value: string): string {
  if (key === 'repositories') return `[${value}]`;
  if (key === 'default') return value === 'yes' ? 'true' : value;
  return quoted(value);
}

/** JSON's quotes are YAML's too. */
const quoted = (text: string) => JSON.stringify(text);
