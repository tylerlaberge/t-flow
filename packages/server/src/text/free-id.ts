/** An id that is not taken: the one wanted, or that with a number after it. */
export function freeId(wanted: string, taken: Iterable<string>, sameAs = asItIs): string {
  const all = new Set([...taken].map(sameAs));
  let id = wanted;
  for (let nth = 2; all.has(sameAs(id)); nth += 1) id = `${wanted}-${nth}`;
  return id;
}

const asItIs = (id: string) => id;

/**
 * A name as the least particular disk sees it: many take two that differ only in the case of their
 * letters, or in how an accent is written, for one. For ids that name a folder.
 */
export const asDisksSeeIt = (name: string) =>
  name.normalize('NFD').toUpperCase().toLowerCase().normalize('NFC');
