/** Why the API said no, in a word a caller can act on. */
export type ErrorCode =
  | 'invalid_input'
  | 'not_found'
  | 'unknown_flow'
  | 'flow_not_written'
  | 'flows_not_valid'
  | 'claude_unavailable'
  | 'unknown_upload'
  | 'issue_not_found'
  | 'github_unavailable'
  | 'branch_exists'
  | 'note_required'
  | 'cannot_go_back'
  | 'not_waiting'
  | 'not_working'
  | 'not_running'
  | 'not_paused'
  | 'not_failed'
  | 'not_queued'
  | 'no_question'
  | 'work_done'
  | 'already_delivered'
  | 'outside_worktree'
  | 'file_not_found'
  | 'not_this_server'
  | 'no_key'
  | 'not_trusted'
  | 'repository_needed'
  | 'unknown_repository'
  | 'repository_not_there'
  | 'cannot_open'
  | 'internal_error';

/** The body of every refusal. */
export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    /** Each thing wrong with the input, when there are several. */
    issues?: string[];
  };
}
