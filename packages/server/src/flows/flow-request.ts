import type { DescribeFlow, Flow, FlowsProblem } from '@t-flow/contract';
import { EXAMPLE_FLOW } from './example-flow.js';
import { FLOWS_MANUAL } from './flows-manual.js';

/** An answer of Claude's that T-Flow could not run, and why. */
export interface RefusedAnswer {
  answer: string;
  problem: FlowsProblem;
}

/**
 * What Claude is asked when the human describes a flow. It is all Claude is given: it reads no
 * file, uses no tool and remembers nothing, so whatever a flow needs is said here.
 */
export class FlowRequest {
  constructor(
    private readonly described: DescribeFlow,
    /** The flows the repository has already. */
    private readonly flows: readonly Flow[],
  ) {}

  /** The request, and what was wrong with the last answer to it, if there was one. */
  text(refused: RefusedAnswer | null): string {
    return [
      this.task,
      this.format,
      this.advice,
      this.others,
      this.description,
      ...(this.described.revises ? [this.revision(this.described.revises)] : []),
      ...(refused ? [this.correction(refused)] : []),
      'Answer with the YAML of the flow alone, from the line `flows:` on, with one flow under it. No words before or after it.',
    ].join('\n\n');
  }

  private get task(): string {
    return `Write a flow for T-Flow, from a person's description of it.

T-Flow runs Claude Code agents. Each agent has one piece of work, in a git worktree and on a branch of its own, and takes it through the stages of a flow. A step of the agent's begins when T-Flow tells the agent its guidance, and ends when the agent hands its work over. A step of the person's is a gate: the work waits there until they approve it, or ask for changes, which sends it back to an earlier stage.`;
  }

  private get format(): string {
    return `# How a flow is written

A flow is one entry of a YAML file. These comments stand at the top of that file:

${FLOWS_MANUAL}
This is a whole file with one flow in it:

${this.fenced(EXAMPLE_FLOW)}`;
  }

  private get advice(): string {
    return `# How to write a good one

- Follow the description. Make the stages, the steps and the gates it asks for, and no others. Where it leaves something open, choose the simplest thing that fits.
- Where it names no step of the person's at all, end with one: they confirm the result.
- Put a step of the person's right after the agent's step that they judge. Its guidance says what they judge, in a sentence that begins with "You".
- The guidance of an agent's step is all the agent is told when the step begins, besides the work itself. Say in one to four sentences what to do, what not to do, and what to hand over. Speak to the agent: "Read the issue and the code it touches." The agent remembers its earlier steps.
- Every agent can start the t-flow:code-reviewer agent, which reviews the diff of a branch. Use it where the description asks for a review by an agent. Name no other tool, agent or skill unless the description does.
- Give the flow a name of one to three words that none of the other flows has, and a description of one sentence that says which work it is for.
- Write \`input: issue\` only for work that starts from a GitHub issue.
- Name a model only when the description does. Never write \`default\`.
- Quote a text that holds a colon followed by a space.`;
  }

  private get others(): string {
    if (this.flows.length === 0) return '# The other flows\n\nThere are no flows yet.';
    const lines = this.flows.map(({ name, description }) =>
      description ? `- ${name}: ${description}` : `- ${name}`,
    );
    return `# The other flows\n\n${lines.join('\n')}`;
  }

  private get description(): string {
    return `# The description\n\n<description>\n${this.described.description}\n</description>`;
  }

  private revision({ yaml, changes }: { yaml: string; changes: string }): string {
    return `# What to change

You wrote this flow from the description:

${this.fenced(yaml)}

The person wants it changed. Write the whole flow again with these changes, and leave the rest as it is:

<changes>
${changes}
</changes>`;
  }

  private correction({ answer, problem }: RefusedAnswer): string {
    return `# Your last answer

You answered with this, and T-Flow cannot run it:

<answer>
${answer.trim()}
</answer>

What is wrong with it, each problem by where it is:

${[problem.message, ...problem.issues].map((line) => `- ${line}`).join('\n')}

Write the whole flow again, with that put right.`;
  }

  private fenced(yaml: string): string {
    return `\`\`\`yaml\n${yaml.trimEnd()}\n\`\`\``;
  }
}
