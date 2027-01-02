/** Far more than there ever are behind one another, unless they go round in a circle. */
const MOST_BEHIND = 10;

/** All that an error says of itself: what went wrong and where, and then the same of the error behind it. */
export function storyOf(error: Error): string {
  const story: string[] = [];
  for (let one: unknown = error; one instanceof Error; one = one.cause) {
    if (story.length > MOST_BEHIND) break;
    story.push(one.stack ?? `${one.name}: ${one.message}`);
  }
  return story.join('\nIt came from this:\n');
}
