import { Refusal } from '../errors/refusal.js';

const NUMBER = /^#?(\d+)$/;
const LINK = /^https:\/\/github\.com\/([^/\s]+\/[^/\s]+)\/issues\/(\d+)\/?(?:[?#]\S*)?$/;

/** What the human gave to name an issue: its number, `#` and its number, or its link. */
export class IssueReference {
  private constructor(
    readonly number: number,
    /** `owner/name`, when a link named it. `null`: the repository T-Flow runs in. */
    readonly repository: string | null,
    /** The link itself, when one was given. */
    private readonly link: string | null,
  ) {}

  static parse(given: string | number): IssueReference {
    const text = String(given).trim();
    const number = NUMBER.exec(text);
    if (number?.[1]) return new IssueReference(Number(number[1]), null, null);
    const link = LINK.exec(text);
    if (link?.[1] && link[2]) return new IssueReference(Number(link[2]), link[1], text);
    throw new Refusal(
      'invalid_input',
      `"${text}" names no issue: give its number, or its link on GitHub.`,
    );
  }

  /** What `gh issue view` takes to find it. */
  get forGh(): string {
    return this.link ?? String(this.number);
  }
}
