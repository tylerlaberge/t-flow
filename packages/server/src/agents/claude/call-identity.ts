import { createHash } from 'node:crypto';

/**
 * Names a tool call by its tool and its whole input: two calls have the same name only when they
 * would do the same. It is short however long the input, and says nothing of what is in it. The
 * order of the fields is not part of it, since the model may write them in another when it makes
 * a call again.
 */
export function identityOf(tool: string, input: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify([tool, input], fieldsInOrder))
    .digest('hex');
}

function fieldsInOrder(_field: string, value: unknown): unknown {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value;
  return Object.fromEntries(Object.entries(value).sort(([one], [other]) => (one < other ? -1 : 1)));
}
