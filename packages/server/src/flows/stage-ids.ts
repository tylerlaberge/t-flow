import { Slug } from '../text/slug.js';

/** What a gate writes in `changes_return_to` to say that it never sends work back. */
export const NEVER_GOES_BACK = 'none';

/** The id of a stage: the one it was given, or one made from its name. */
export function stageIdOf(stage: { id?: string | undefined; name: string }): string {
  return stage.id ?? new Slug(stage.name).text;
}
