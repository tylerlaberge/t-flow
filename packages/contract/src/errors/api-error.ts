/** Why the API said no, in a word a caller can act on. */
export type ErrorCode =
  | 'invalid_input'
  | 'not_found'
  | 'unknown_flow'
  | 'flow_not_written'
  | 'flows_not_valid'
  | 'claude_unavailable'
  | 'unknown_upload'
  | 'branch_exists'
  | 'no_commits'
  | 'note_required'
  | 'cannot_go_back'
  | 'not_waiting'
  | 'not_working'
  | 'not_running'
  | 'not_paused'
  | 'not_failed'
  | 'not_queued'
  | 'no_question'
  | 'named_by_human'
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
    /**
     * For an error that T-Flow did not foresee: what it said, and where in T-Flow it came from. Only who shows
     * T-Flow's key is told.
     */
    details?: string;
  };
}
