import { Slug } from '../text/slug.js';

const PREFIX = 'tf/';
const MOST_CHARACTERS = 60;

/**
 * The branch T-Flow names for a piece of work: `tf/`, and its title in a few words, short enough
 * to read. Work that came from a link has the link's name for a title then: `tf/pay-123`.
 */
export class BranchName {
  private readonly words: Slug;

  constructor(title: string) {
    const slug = new Slug(title);
    this.words = slug.text ? slug : new Slug('work');
  }

  /**
   * The name itself for the first, and for the nth that name with the number after it:
   * `tf/bump-node-to-22`, `tf/bump-node-to-22-2`. Never past the length a branch stays readable at.
   */
  nth(nth: number): string {
    const number = nth === 1 ? '' : `-${nth}`;
    const room = MOST_CHARACTERS - PREFIX.length - number.length;
    return `${PREFIX}${this.words.cut(room)}${number}`;
  }
}
