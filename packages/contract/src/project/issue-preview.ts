/** A GitHub issue, read before work is added from it. */
export interface IssuePreview {
  repository: string;
  number: number;
  title: string;
  body: string;
  url: string;
  state: 'open' | 'closed';
  labels: string[];
  comments: number;
  /** The branch that work added from this issue would get, unless the human names another. */
  branch: string;
}
