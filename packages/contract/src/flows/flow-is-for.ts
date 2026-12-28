import type { Flow } from './flow.js';

/**
 * Whether a flow is for a repository, by the name that has: `owner/name` from its remote, or its folder's
 * without one. A flow names a repository whole or by the last part, in letters of any case. One that
 * names none is for every repository.
 *
 * It decides what is offered, and is no safeguard: a repository chooses its remote, and so its name.
 */
export function flowIsFor(
  { repositories }: Pick<Flow, 'repositories'>,
  repository: string,
): boolean {
  if (repositories === null) return true;
  const whole = asCompared(repository);
  const last = whole.slice(whole.lastIndexOf('/') + 1);
  return repositories.map(asCompared).some((named) => named === whole || named === last);
}

/** A disk may write the letters of a folder's name in another way than a person types them. */
const asCompared = (name: string) => name.normalize('NFC').toLowerCase();
