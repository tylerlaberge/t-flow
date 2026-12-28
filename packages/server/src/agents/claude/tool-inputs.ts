import { isAbsolute, relative } from 'node:path';
import type { Excerpt } from '@t-flow/contract';
import { z } from 'zod';

// What each tool that is known is called with, as far as it is shown.
const BashInput = z.object({ command: z.string() });
const BashPurpose = z.object({ description: z.string() });
const FileInput = z.object({ file_path: z.string() });
const NotebookInput = z.object({ notebook_path: z.string() });
const AgentInput = z.object({ description: z.string(), subagent_type: z.string().optional() });
const SearchInput = z.object({ pattern: z.string(), path: z.string().optional() });
const SkillInput = z.object({ skill: z.string() });
const FetchInput = z.object({ url: z.string() });
const QueryInput = z.object({ query: z.string() });
const WriteChange = z.object({ content: z.string() });
const EditChange = z.object({ old_string: z.string(), new_string: z.string() });
const NotebookChange = z.object({ new_source: z.string() });

/**
 * How much of a text a call would write is shown before it is allowed. Each text is cut by itself,
 * so that none can push another out of sight. A command is never cut, nor is an unknown input.
 */
const MOST_WRITTEN_CHARACTERS = 20_000;

/** Something shown of a call, and the fields of its input that this tells. */
interface Telling<Shown> {
  shown: Shown;
  tells: readonly string[];
}

/** What a call does to the text of a file. */
export interface TextChange {
  removes: Excerpt | null;
  adds: Excerpt | null;
}

const NO_CHANGE: Telling<TextChange> = { shown: { removes: null, adds: null }, tells: [] };

/** The whole of a call, in the parts it is shown in. */
export interface WholeInput extends TextChange {
  words: string;
  /** What the agent itself says the call is for, when it says so. */
  purpose: string | null;
  /** Every field that no other part tells, as JSON. */
  rest: string | null;
}

/**
 * Reads what a tool of Claude Code's is called with. A tool that is known is read by its own
 * fields. Of any other nobody can say which field matters, so its whole input is shown: no field
 * is ever picked out of it for having a name another tool uses.
 */
export class ToolInputs {
  constructor(
    /** The agent's worktree: paths inside it are shown from there. */
    private readonly worktree: string,
  ) {}

  /** What the tool was called with, in the words that tell most: a command, a path, a pattern. */
  wordsOf(tool: string, input: unknown): string {
    return this.wordsTold(tool, input).shown;
  }

  /** Everything the tool was called with. Whatever the words do not tell is among the rest. */
  wholeOf(tool: string, input: unknown): WholeInput {
    const words = this.wordsTold(tool, input);
    const purpose = this.purposeTold(tool, input);
    const change = this.changeTold(tool, input);
    const told = new Set([...words.tells, ...purpose.tells, ...change.tells]);
    return {
      words: words.shown.trim(),
      purpose: purpose.shown,
      ...change.shown,
      rest: this.restOf(input, told),
    };
  }

  /** The one file a call changes, for a file tool: it changes that file and nothing else. */
  fileChangedBy(tool: string, input: unknown): string | null {
    switch (tool) {
      case 'Edit':
      case 'Write':
        return FileInput.safeParse(input).data?.file_path ?? null;
      case 'NotebookEdit':
        return NotebookInput.safeParse(input).data?.notebook_path ?? null;
      default:
        return null;
    }
  }

  private wordsTold(tool: string, input: unknown): Telling<string> {
    return this.ownWordsOf(tool, input) ?? this.asWritten(input);
  }

  /** A known tool by its own fields. `null`: it is not known, or not called with what it takes. */
  private ownWordsOf(tool: string, input: unknown): Telling<string> | null {
    switch (tool) {
      case 'Bash': {
        const run = BashInput.safeParse(input).data;
        return run ? { shown: run.command, tells: ['command'] } : null;
      }
      case 'Read':
      case 'Edit':
      case 'Write': {
        const file = FileInput.safeParse(input).data;
        return file ? { shown: this.fromWorktree(file.file_path), tells: ['file_path'] } : null;
      }
      case 'NotebookEdit': {
        const file = NotebookInput.safeParse(input).data;
        if (!file) return null;
        return { shown: this.fromWorktree(file.notebook_path), tells: ['notebook_path'] };
      }
      case 'Task':
      case 'Agent': {
        const asked = AgentInput.safeParse(input).data;
        if (!asked) return null;
        return {
          shown: `${asked.subagent_type ?? 'general-purpose'} · ${asked.description}`,
          tells: ['subagent_type', 'description'],
        };
      }
      case 'Grep':
      case 'Glob': {
        const search = SearchInput.safeParse(input).data;
        if (!search) return null;
        const { pattern, path } = search;
        return {
          shown: path ? `${pattern} in ${this.fromWorktree(path)}` : pattern,
          tells: ['pattern', 'path'],
        };
      }
      case 'Skill': {
        const asked = SkillInput.safeParse(input).data;
        return asked ? { shown: asked.skill, tells: ['skill'] } : null;
      }
      case 'WebFetch': {
        const page = FetchInput.safeParse(input).data;
        return page ? { shown: page.url, tells: ['url'] } : null;
      }
      case 'WebSearch':
      case 'ToolSearch': {
        const asked = QueryInput.safeParse(input).data;
        return asked ? { shown: asked.query, tells: ['query'] } : null;
      }
      default:
        return null;
    }
  }

  private purposeTold(tool: string, input: unknown): Telling<string | null> {
    const said = tool === 'Bash' ? BashPurpose.safeParse(input).data?.description.trim() : null;
    return said ? { shown: said, tells: ['description'] } : { shown: null, tells: [] };
  }

  private changeTold(tool: string, input: unknown): Telling<TextChange> {
    switch (tool) {
      case 'Write': {
        const change = WriteChange.safeParse(input).data;
        if (!change) return NO_CHANGE;
        const adds = this.beginningOf(change.content);
        return { shown: { removes: null, adds }, tells: ['content'] };
      }
      case 'Edit': {
        const change = EditChange.safeParse(input).data;
        if (!change) return NO_CHANGE;
        const removes = change.old_string === '' ? null : this.beginningOf(change.old_string);
        const adds = this.beginningOf(change.new_string);
        return { shown: { removes, adds }, tells: ['old_string', 'new_string'] };
      }
      case 'NotebookEdit': {
        const change = NotebookChange.safeParse(input).data;
        if (!change) return NO_CHANGE;
        const adds = this.beginningOf(change.new_source);
        return { shown: { removes: null, adds }, tells: ['new_source'] };
      }
      default:
        return NO_CHANGE;
    }
  }

  private restOf(input: unknown, told: ReadonlySet<string>): string | null {
    const untold = this.fieldsOf(input).filter(([field]) => !told.has(field));
    return untold.length === 0 ? null : JSON.stringify(Object.fromEntries(untold), null, 2);
  }

  /** The whole input, which leaves nothing for the rest. */
  private asWritten(input: unknown): Telling<string> {
    const written = JSON.stringify(input) ?? '';
    const tells = this.fieldsOf(input).map(([field]) => field);
    return { shown: written === '{}' ? '' : written, tells };
  }

  private fieldsOf(input: unknown): [string, unknown][] {
    return typeof input === 'object' && input !== null ? Object.entries(input) : [];
  }

  private beginningOf(text: string): Excerpt {
    return {
      text: text.slice(0, MOST_WRITTEN_CHARACTERS),
      more: Math.max(0, text.length - MOST_WRITTEN_CHARACTERS),
    };
  }

  /** A path as it is shown: from the worktree when it is inside it. */
  private fromWorktree(path: string): string {
    if (!isAbsolute(path)) return path;
    const inWorktree = relative(this.worktree, path);
    return inWorktree === '' || inWorktree.startsWith('..') || isAbsolute(inWorktree)
      ? path
      : inWorktree;
  }
}
