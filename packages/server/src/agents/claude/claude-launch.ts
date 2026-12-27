import type { Options } from '@anthropic-ai/claude-agent-sdk';
import type { Permissions as PermissionsSetting } from '../../settings/settings.js';
import type { AgentAssignment } from '../agent-runtime.js';
import { Briefing } from './briefing.js';
import type { Permissions } from './permissions.js';
import { TFlowTools } from './t-flow-tools.js';

/** What every Claude agent of a server is started with. */
export interface ClaudeSetup {
  permissions: PermissionsSetting;
  /** T-Flow's own Claude Code plugin, whose skills and agents every agent gets. `null`: none here. */
  plugin: string | null;
  /** Folders outside its worktree that an agent may read: where T-Flow keeps attached files. */
  readable: string[];
}

/** The Claude Code session a process runs on: one Claude Code has to go on from, or a new one. */
export interface SessionToRunOn {
  id: string;
  exists: boolean;
}

/**
 * How Claude Code is started for one agent: as the developer's own would be in that worktree,
 * with the repository's CLAUDE.md, skills and settings, and with what T-Flow adds to it.
 */
export class ClaudeLaunch {
  constructor(
    private readonly setup: ClaudeSetup,
    private readonly assignment: AgentAssignment,
    private readonly permissions: Permissions,
  ) {}

  /** The options of a process of the agent's, on this session and with these tools of T-Flow's. */
  options(session: SessionToRunOn, tools: TFlowTools): Options {
    const { plugin, readable } = this.setup;
    const { model } = this.assignment;
    const mode = this.permissions.mode;
    return {
      cwd: this.assignment.worktree,
      title: this.assignment.title,
      // With none named, Claude Code picks, as it would for the developer.
      ...(model === null ? {} : { model }),
      // The developer's own settings, the project's, and the ones they keep out of git.
      settingSources: ['user', 'project', 'local'],
      systemPrompt: {
        type: 'preset',
        preset: 'claude_code',
        append: new Briefing(this.setup.permissions).text,
      },
      plugins: plugin === null ? [] : [{ type: 'local', path: plugin }],
      mcpServers: { [TFlowTools.SERVER]: tools.server },
      additionalDirectories: readable,
      permissionMode: mode,
      allowDangerouslySkipPermissions: mode === 'bypassPermissions',
      // Where auto mode's check cannot run, the call is put to the human and not just refused.
      askWhenAutoModeCannotCheck: this.permissions.leavesItToAutoMode,
      canUseTool: this.permissions.decide,
      thinking: { type: 'adaptive', display: 'summarized' },
      ...(session.exists ? { resume: session.id } : { sessionId: session.id }),
    };
  }
}
