/** How Claude Code names an error of the model's API that ended a turn. */
export type ApiFailure =
  | 'authentication_failed'
  | 'oauth_org_not_allowed'
  | 'account_on_hold'
  | 'verification_required'
  | 'billing_error'
  | 'rate_limit'
  | 'overloaded'
  | 'invalid_request'
  | 'model_not_found'
  | 'server_error'
  | 'unknown'
  | 'max_output_tokens'
  | 'cloud_credential_error';

/** What a person can do about each failure. */
const WHAT_TO_DO: Record<ApiFailure, string> = {
  authentication_failed:
    'Claude is not signed in. Sign in to Claude Code, or set ANTHROPIC_API_KEY, then retry.',
  oauth_org_not_allowed:
    'This sign-in may not use Claude Code here. Sign in with another account, then retry.',
  account_on_hold: 'The Claude account is on hold. Put it right with Anthropic, then retry.',
  verification_required: 'The Claude account needs verifying. Run claude to do so, then retry.',
  billing_error:
    'The Claude account has a billing problem. Check its plan or its credits, then retry.',
  rate_limit: 'Claude’s usage limit is reached. Retry once it resets.',
  overloaded: 'Claude is overloaded just now. Retry in a moment.',
  invalid_request: 'Claude refused the request as not valid.',
  model_not_found:
    'This account cannot use the model. It was picked for this work, or it is named in the flow in ~/.t-flow/flows.yaml or in agents.model of ~/.t-flow/settings.yaml.',
  server_error: 'Claude’s servers failed. Retry in a moment.',
  unknown: 'Claude’s API failed.',
  max_output_tokens:
    'The agent’s answer was cut off at the most a model may write at once. Retry, or ask for less at a time.',
  cloud_credential_error:
    'The cloud credentials Claude Code uses are missing or have run out. Renew them, then retry.',
};

/** Whether these words of Claude Code's say that it does not have the session it was to go on from. */
export const saysThereIsNoSession = (said: string) => /no conversation found/i.test(said);

/** Says what went wrong with an agent in words a person can act on. */
export class FailureWords {
  /** An error of the model's API. `said` is what Claude Code itself printed of it. */
  ofApi(failure: ApiFailure, said: string): string {
    const detail = said.trim();
    return detail ? `${WHAT_TO_DO[failure]} (${detail})` : WHAT_TO_DO[failure];
  }

  /** The model declined to go on. */
  ofRefusal(explanation: string | null): string {
    const why = explanation?.trim();
    return why
      ? `The model refused to go on: ${why}`
      : 'The model refused to go on with this work. Say it another way, or pick another model.';
  }

  /** The agent's own process ended when nobody stopped it. `printed` is the last it wrote. */
  ofProcess(why: string, printed: string): string {
    const last = printed.trim();
    return last
      ? `The agent’s Claude Code process ended: ${why}\n${last}`
      : `The agent’s Claude Code process ended: ${why}`;
  }
}
