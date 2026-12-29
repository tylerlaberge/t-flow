import {
  createSdkMcpServer,
  type McpSdkServerConfigWithInstance,
  tool,
} from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import { Refusal } from '../../errors/refusal.js';
import { MOST_OF_A_TITLE } from '../../work/work-title.js';
import type { AgentListener } from '../agent-runtime.js';
import type { ReportLine } from './report-line.js';

const SERVER = 't-flow';
const OWN_TOOL = new RegExp(`^mcp__${SERVER}__`);

/** What Claude Code hands a tool beside its arguments: among it, which call of the model's this is. */
const CallContext = z.object({ _meta: z.object({ 'claudecode/toolUseId': z.string() }) });

/** What a tool answers the agent with: words, and whether they tell of a failure. */
type ToolAnswer = { content: { type: 'text'; text: string }[]; isError?: boolean };

const HANDED_OVER =
  'Handed over. Your step is done: end your turn now, and wait to be told what comes next.';

/**
 * T-Flow's own tools, as a Claude agent has them: one to hand its step over, one to attach a
 * file as proof, one to give its work a title. They run in this process and tell T-Flow directly. What T-Flow refuses goes
 * back to the agent as the tool's error, in words it can act on.
 */
export class TFlowTools {
  /** The name Claude Code knows the tools' server by. */
  static readonly SERVER = SERVER;

  /** The tools as a server Claude Code can be given. */
  readonly server: McpSdkServerConfigWithInstance;

  constructor(
    private readonly listener: AgentListener,
    private readonly line: ReportLine,
  ) {
    this.server = createSdkMcpServer({
      name: SERVER,
      version: '1000.0.0',
      // The agent cannot finish a step without these: they are never left to be searched for.
      alwaysLoad: true,
      tools: [this.handOver(), this.attach(), this.nameWork()],
    });
  }

  /** True for a tool of T-Flow's own, by the name Claude Code calls it. */
  static owns(toolName: string): boolean {
    return OWN_TOOL.test(toolName);
  }

  private handOver() {
    return tool(
      'hand_over',
      'Hand your step over to T-Flow. This is the only way to finish a step: call it once the step is done, then end your turn.',
      {
        title: z
          .string()
          .describe('What you hand over, in a line: "Plan: rate-limit the events API"'),
        brief: z
          .string()
          .optional()
          .describe('One line for the board: the gist, a count, what is open'),
        summary: z
          .string()
          .optional()
          .describe('What you did and what the human should look at, in Markdown'),
        links: z
          .array(z.object({ label: z.string(), url: z.string() }))
          .optional()
          .describe(
            'Every link that belongs to the work, however many: each pull or merge request you opened, each ticket you made. They stay with the work, and the human follows them from the board',
          ),
        attachments: z
          .array(z.string())
          .optional()
          .describe(
            'Files of your worktree to attach, by path, that you have not attached already',
          ),
      },
      (args, context) =>
        this.told(context, HANDED_OVER, () =>
          this.listener.handedOver({
            title: args.title,
            brief: args.brief ?? null,
            summary: args.summary ?? '',
            links: args.links ?? [],
            attachments: args.attachments ?? [],
          }),
        ),
    );
  }

  private attach() {
    return tool(
      'attach',
      'Attach a file of your worktree to the work, as proof for the human: a recording, a screenshot, a log. T-Flow keeps a copy of the file as it is now.',
      {
        path: z.string().describe('The path of the file in your worktree'),
        caption: z.string().optional().describe('What the file shows, in a sentence'),
      },
      (args, context) =>
        this.told(context, `Attached ${args.path}.`, () =>
          this.listener.attached({ path: args.path, caption: args.caption ?? null }),
        ),
    );
  }

  private nameWork() {
    return tool(
      'name_work',
      'Give the work its title, once you have read what the link that it came from leads to. The human finds the work on the board by it.',
      {
        title: z
          .string()
          .describe(
            `What is to be done, in one line of at most ${MOST_OF_A_TITLE} characters: "Refund a payment twice"`,
          ),
      },
      ({ title }, context) =>
        this.told(context, `The work is called "${title}" now.`, () => this.listener.named(title)),
    );
  }

  /** Tells T-Flow what the agent called for, in its turn, and answers the agent with how it went. */
  private async told(
    context: unknown,
    done: string,
    tell: () => Promise<unknown>,
  ): Promise<ToolAnswer> {
    const call = CallContext.safeParse(context).data?._meta['claudecode/toolUseId'];
    try {
      await this.line.addAfter(call, tell);
      return { content: [{ type: 'text', text: done }] };
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return {
        content: [{ type: 'text', text: `T-Flow refused: ${error.message}` }],
        isError: true,
      };
    }
  }
}
