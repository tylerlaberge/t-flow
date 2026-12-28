import { spawn } from 'node:child_process';
import { once } from 'node:events';
import type { AgentAssignment } from '../agent-runtime.js';

/**
 * The shell of a puppet: it really runs a command, in the worktree and with what T-Flow gives an
 * agent's shell, as Claude's does. What it started goes on by itself, whatever becomes of the
 * puppet or the server.
 */
export class PuppetShell {
  constructor(private readonly assignment: Pick<AgentAssignment, 'worktree' | 'shell'>) {}

  /** Starts a command, and returns without waiting for its end. */
  async start(command: string): Promise<void> {
    const { worktree, shell } = this.assignment;
    const lines = shell === undefined ? command : `. "$PUPPET_STARTUP"\n${command}`;
    const running = spawn('/bin/sh', ['-c', lines], {
      cwd: worktree,
      env: { ...process.env, ...shell?.environment, PUPPET_STARTUP: shell?.startup },
      stdio: 'ignore',
      detached: true,
    });
    await once(running, 'spawn');
    running.unref();
  }
}
