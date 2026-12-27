import { isAbsolute, relative, sep } from 'node:path';
import { z } from 'zod';

/** How a tool call ended, as the session shows it. */
export interface ToolOutcome {
  /** A few words: `exit 0`, `+2 −1`, `12 lines`. */
  result: string | null;
  output: string | null;
  /** A unified diff, for a tool that changed a file. */
  diff: string | null;
  failed: boolean;
}

/** What Claude Code gives back of a tool call: what the model reads, and the tool's own account. */
export interface ToolReturn {
  failed: boolean;
  /** What the model reads of the result. */
  text: string;
  /** The tool's own account of what it did, shaped by the tool. */
  detail: unknown;
}

const MOST_OUTPUT_CHARACTERS = 60_000;
const MOST_TITLE_CHARACTERS = 200;

const Hunks = z.array(
  z.object({
    oldStart: z.number(),
    oldLines: z.number(),
    newStart: z.number(),
    newLines: z.number(),
    lines: z.array(z.string()),
  }),
);

// What each tool is called with, as far as a title needs it.
const BashInput = z.object({ command: z.string(), description: z.string().optional() });
const FileInput = z.object({ file_path: z.string() });
const NotebookInput = z.object({ notebook_path: z.string() });
const AgentInput = z.object({ description: z.string(), subagent_type: z.string().optional() });
const SearchInput = z.object({ pattern: z.string(), path: z.string().optional() });
const SkillInput = z.object({ skill: z.string() });
const FetchInput = z.object({ url: z.string() });
const QueryInput = z.object({ query: z.string() });

// What each tool says of what it did, as far as a result needs it.
const BashDetail = z.object({
  stdout: z.string(),
  stderr: z.string(),
  interrupted: z.boolean().optional(),
});
const EditDetail = z.object({
  structuredPatch: Hunks,
  content: z.string().optional(),
  type: z.string().optional(),
});
const ReadDetail = z.object({ file: z.object({ numLines: z.number() }) });
const AgentDetail = z.object({
  totalToolUseCount: z.number(),
  totalDurationMs: z.number(),
  content: z.array(z.object({ text: z.string().optional() })).optional(),
});

/** The tools that change one file, and say so with a patch. */
const FILE_CHANGERS = new Set(['Edit', 'Write', 'NotebookEdit']);
/** Claude Code calls its subagent tool `Task` in some builds and `Agent` in others. */
const SUBAGENT_TOOLS = new Set(['Task', 'Agent']);

/**
 * Turns a tool call of Claude Code's into the lines a session shows of it: the tool's name, what
 * it was called with in a line, and how it ended in a few words. It knows the tools that have a
 * shape worth a line of their own, and shows any other by what it was called with.
 */
export class ToolLines {
  constructor(
    /** The agent's worktree: paths inside it are shown from there. */
    private readonly worktree: string,
  ) {}

  /** The tool's name, as Claude Code names it to a person. */
  nameOf(tool: string): string {
    return SUBAGENT_TOOLS.has(tool) ? 'Agent' : tool;
  }

  /** What the tool was called with, in a line: a command, a path, a pattern. */
  titleOf(tool: string, input: unknown): string {
    return this.inALine(this.wordsOf(tool, input));
  }

  /** What the tool was called with, whole: what a person reads before they allow it. */
  wholeCallOf(tool: string, input: unknown): string {
    return this.wordsOf(tool, input).trim();
  }

  /** What the agent itself says the call is for, when it says so. */
  purposeOf(tool: string, input: unknown): string | null {
    if (tool !== 'Bash') return null;
    return BashInput.safeParse(input).data?.description?.trim() || null;
  }

  /** True for a call that changes one file of the worktree with a file tool, and nothing else. */
  changesOnlyAFileOfTheWorktree(tool: string, input: unknown): boolean {
    if (!FILE_CHANGERS.has(tool)) return false;
    const path =
      FileInput.safeParse(input).data?.file_path ??
      NotebookInput.safeParse(input).data?.notebook_path;
    if (path === undefined || !isAbsolute(path)) return false;
    const inWorktree = relative(this.worktree, path);
    const outside = inWorktree === '' || inWorktree === '..' || inWorktree.startsWith(`..${sep}`);
    // Git's own folder and Claude Code's settings are the worktree's, but not the work's to change unasked.
    const guarded = inWorktree.split(sep).some((part) => part === '.git' || part === '.claude');
    return !outside && !isAbsolute(inWorktree) && !guarded;
  }

  outcomeOf(tool: string, returned: ToolReturn): ToolOutcome {
    const { failed, text, detail } = returned;
    const plain: ToolOutcome = {
      result: failed ? 'failed' : null,
      output: this.cut(text),
      diff: null,
      failed,
    };
    if (tool === 'Bash') return this.commandOutcome(returned) ?? plain;
    if (failed) return plain;
    if (FILE_CHANGERS.has(tool)) return this.changeOutcome(tool, detail) ?? plain;
    if (tool === 'Read') {
      const read = ReadDetail.safeParse(detail).data;
      return read ? { ...plain, result: `${read.file.numLines} lines`, output: null } : plain;
    }
    if (SUBAGENT_TOOLS.has(tool)) {
      const ran = AgentDetail.safeParse(detail).data;
      if (!ran) return plain;
      const seconds = Math.round(ran.totalDurationMs / 1000);
      const said = ran.content?.map((block) => block.text ?? '').join('\n') ?? text;
      return {
        ...plain,
        result: `${ran.totalToolUseCount} tool calls · ${seconds}s`,
        output: this.cut(said),
      };
    }
    return plain;
  }

  private wordsOf(tool: string, input: unknown): string {
    const file = FileInput.safeParse(input).data ?? undefined;
    if (file) return this.shown(file.file_path);
    switch (tool) {
      case 'Bash':
        return BashInput.safeParse(input).data?.command ?? this.asWritten(input);
      case 'NotebookEdit':
        return this.shown(
          NotebookInput.safeParse(input).data?.notebook_path ?? this.asWritten(input),
        );
      case 'Task':
      case 'Agent': {
        const asked = AgentInput.safeParse(input).data;
        return asked
          ? `${asked.subagent_type ?? 'general-purpose'} · ${asked.description}`
          : this.asWritten(input);
      }
      case 'Grep':
      case 'Glob': {
        const search = SearchInput.safeParse(input).data;
        if (!search) return this.asWritten(input);
        return search.path ? `${search.pattern} in ${this.shown(search.path)}` : search.pattern;
      }
      case 'Skill':
        return SkillInput.safeParse(input).data?.skill ?? this.asWritten(input);
      case 'WebFetch':
        return FetchInput.safeParse(input).data?.url ?? this.asWritten(input);
      case 'WebSearch':
      case 'ToolSearch':
        return QueryInput.safeParse(input).data?.query ?? this.asWritten(input);
      default:
        return this.asWritten(input);
    }
  }

  /** A command says how it ended by its exit code, which Claude Code tells only when it is not 0. */
  private commandOutcome({ failed, text, detail }: ToolReturn): ToolOutcome | null {
    const ran = BashDetail.safeParse(detail).data;
    const printed = ran ? [ran.stdout, ran.stderr].filter(Boolean).join('\n') : text;
    const code = /^Exit code (\d+)/.exec(text)?.[1];
    let result = failed ? 'failed' : 'exit 0';
    if (code !== undefined) result = `exit ${code}`;
    else if (ran?.interrupted) result = 'interrupted';
    return { result, output: this.cut(printed) || null, diff: null, failed };
  }

  /** A change to a file says how many lines it added and took away, and shows them. */
  private changeOutcome(tool: string, detail: unknown): ToolOutcome | null {
    const change = EditDetail.safeParse(detail).data;
    if (!change) return null;
    const wholeFile =
      tool === 'Write' && change.structuredPatch.length === 0 && change.content !== undefined;
    const lines = wholeFile
      ? this.linesOf(change.content ?? '').map((line) => `+${line}`)
      : change.structuredPatch.flatMap((hunk) => hunk.lines);
    const added = lines.filter((line) => line.startsWith('+')).length;
    const removed = lines.filter((line) => line.startsWith('-')).length;
    const diff = wholeFile
      ? [`@@ -0,0 +1,${lines.length} @@`, ...lines].join('\n')
      : change.structuredPatch
          .map((hunk) =>
            [
              `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`,
              ...hunk.lines,
            ].join('\n'),
          )
          .join('\n');
    return { result: `+${added} −${removed}`, output: null, diff: diff || null, failed: false };
  }

  /** The lines of a file's text: one that ends with a line break has no empty last line. */
  private linesOf(text: string): string[] {
    const lines = text.split('\n');
    if (lines.at(-1) === '') lines.pop();
    return lines;
  }

  /** A path as the session shows it: from the worktree when it is inside it. */
  private shown(path: string): string {
    if (!isAbsolute(path)) return path;
    const inWorktree = relative(this.worktree, path);
    return inWorktree === '' || inWorktree.startsWith('..') || isAbsolute(inWorktree)
      ? path
      : inWorktree;
  }

  /** What a tool with no title of its own was called with, as it was written. */
  private asWritten(input: unknown): string {
    const written = JSON.stringify(input) ?? '';
    return written === '{}' ? '' : written;
  }

  private inALine(words: string): string {
    const line = words.replace(/\s*\n\s*/g, ' ').trim();
    return line.length > MOST_TITLE_CHARACTERS ? `${line.slice(0, MOST_TITLE_CHARACTERS)}…` : line;
  }

  private cut(text: string): string {
    if (text.length <= MOST_OUTPUT_CHARACTERS) return text;
    return `${text.slice(0, MOST_OUTPUT_CHARACTERS)}\n… (${text.length - MOST_OUTPUT_CHARACTERS} more characters)`;
  }
}
