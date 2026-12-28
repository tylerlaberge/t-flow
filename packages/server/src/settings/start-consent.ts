import { CannotStart } from '../errors/cannot-start.js';
import type { Settings } from './settings.js';

/** Set to 1 by T-Flow's own tests, for the servers they start. */
const PUPPETS_LET_IN = 'T_FLOW_PUPPET';

/** What whoever starts T-Flow says themselves, which no file can say for them. */
export interface SaidAtStart {
  /** They typed `--allow-bypass`. */
  allowsBypass: boolean;
  /** The environment they started T-Flow in. */
  environment: Readonly<Record<string, string | undefined>>;
}

/**
 * The settings that the settings file cannot put in force alone. No repository brings the file, but
 * an agent runs as the developer and can write to it, and two of its settings would hand over the
 * machine: agents with no permission checks, in every repository, and the puppets of T-Flow's own
 * tests, which run any command they are sent. Each needs a word from whoever starts T-Flow as well.
 */
export class StartConsent {
  constructor(
    /** The settings file as the developer knows it: `~/.t-flow/settings.yaml`. */
    private readonly settingsFile: string,
    private readonly said: SaidAtStart,
  ) {}

  /** Refuses to start with a setting that nothing but the file asks for. */
  check(settings: Settings): void {
    const { runtime, permissions } = settings.agents;
    if (runtime === 'puppet' && this.said.environment[PUPPETS_LET_IN] !== '1') {
      throw new CannotStart(this.whyNoPuppets);
    }
    if (permissions === 'bypass' && !this.said.allowsBypass) {
      throw new CannotStart(this.whyNoBypass);
    }
  }

  /** What to tell whoever starts T-Flow about settings they have allowed. `null`: nothing. */
  warning(settings: Settings): string | null {
    if (settings.agents.permissions !== 'bypass') return null;
    return 'Agents run with no permission checks: they do anything on this machine without asking you.';
  }

  private get whyNoPuppets(): string {
    return [
      `T-Flow did not start: ${this.settingsFile} sets agents.runtime to puppet.`,
      '',
      "The puppet agents are for T-Flow's own tests, and do no work.",
      'Take that line out of the file, and T-Flow runs Claude.',
    ].join('\n');
  }

  private get whyNoBypass(): string {
    return [
      `T-Flow did not start: ${this.settingsFile} sets agents.permissions to bypass.`,
      '',
      'Under bypass, agents run with no permission checks: they run any command and change any file',
      'on this machine without asking you, in every repository you start T-Flow in. Your agents can',
      'write to that file as you can, so an agent may have written it, and not you.',
      '',
      'If you mean it, run:',
      '  t-flow start --allow-bypass',
      'If you do not, set agents.permissions to auto in the file, or take that line out.',
    ].join('\n');
  }
}
