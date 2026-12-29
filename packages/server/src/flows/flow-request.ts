import type { DescribeFlow, Flow, FlowsProblem } from '@t-flow/contract';
import { inOneLine } from '../text/in-one-line.js';
import { EXAMPLE_FLOW } from './example-flow.js';
import { FLOWS_MANUAL } from './flows-manual.js';

/** More than the longest name GitHub gives, of an owner and a repository together. */
const MOST_OF_A_NAME = 140;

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
    /** The flows the developer has already. */
    private readonly flows: readonly Flow[],
    /** The name of the repository the human asks from. `null`: they are in none. */
    private readonly repository: string | null = null,
  ) {}

  /** The request, and what was wrong with the last answer to it, if there was one. */
  text(refused: RefusedAnswer | null): string {
    return [
      this.task,
      this.format,
      this.advice,
      this.others,
      ...(this.repository === null ? [] : [this.whereTheyAre(this.repository)]),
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

- Follow the description, and add nothing to it. Take from the file above how a flow is written, and not which stages and gates it has: that one has more than most.
- Each thing the description has the agent do after another is a step of its own, even when one agent could do both at once. "It writes a test, then fixes the bug" is two steps.
- Make a step of the person's only where the description says that they approve, review, judge or do something. Where it says so nowhere, end with one: they confirm the result. Between two steps of the agent's there is no gate unless the description puts one there: the agent goes straight on. Before you answer, count the person's steps, and take out each one the description does not ask for.
- Where the description leaves something open, choose the simplest thing that fits.
- Put a step of the person's right after the agent's step that they judge. Its guidance says what they judge, in a sentence that begins with "You".
- The guidance of an agent's step is all the agent is told when the step begins, besides the work itself. Say in one to four sentences what to do, what not to do, and what to hand over. Speak to the agent: "Read the issue and the code it touches." The agent remembers its earlier steps.
- Name no tool, agent or skill unless the description does, and then by the name it has there. An agent has those that the person has in Claude Code.
- Give the flow a name of one to three words that none of the other flows has, and a description of one sentence that says which work it is for.
- Write \`input: link\` only for work that starts from something with a link: an issue, a ticket, a page.
- Name a model only when the description does. Never write \`default\`.
- Name repositories only when the description does: "for this repository" is the one the person is in.
- Quote a text that holds a colon followed by a space.`;
  }

  private get others(): string {
    if (this.flows.length === 0) return '# The other flows\n\nThere are no flows yet.';
    const lines = this.flows.map(({ name, description }) =>
      description ? `- ${name}: ${description}` : `- ${name}`,
    );
    return `# The other flows\n\n${lines.join('\n')}`;
  }

  /** The name is the remote's, which whoever made the repository chose: it is one line, and no more. */
  private whereTheyAre(repository: string): string {
    return `# Where the person is

The person is in the repository ${inOneLine(repository, MOST_OF_A_NAME)}.`;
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
