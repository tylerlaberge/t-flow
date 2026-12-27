import { AgentRuntime, type AgentSession, type RuntimeCheck } from '../agent-runtime.js';

const NOT_BUILT =
  'Claude agents are not built yet in this version of T-Flow. Until they are, set agents.runtime to puppet in .t-flow/settings.yaml.';

/**
 * Runs Claude agents through the Claude Agent SDK. Not built yet: it says so in the checks at
 * start-up, and any work that needs an agent fails with the same words.
 */
export class ClaudeRuntime extends AgentRuntime {
  async check(): Promise<RuntimeCheck> {
    return { ok: false, text: 'Claude agents are not built yet' };
  }

  start(): Promise<AgentSession> {
    return Promise.reject(new Error(NOT_BUILT));
  }

  resume(): Promise<AgentSession> {
    return Promise.reject(new Error(NOT_BUILT));
  }
}
