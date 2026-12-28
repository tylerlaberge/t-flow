import { z } from 'zod';

/** A column that holds JSON text: read back through the schema of what was stored in it. */
export function jsonColumn<Schema extends z.ZodType>(schema: Schema) {
  return z
    .string()
    .transform((text): unknown => JSON.parse(text))
    .pipe(schema);
}

/** A column that holds a yes or a no as 1 or 0. */
export const flagColumn = z.number().transform((value) => value !== 0);
