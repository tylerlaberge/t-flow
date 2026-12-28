import { z } from 'zod';

/**
 * A model as a person names it: an id, an alias, or whatever a cloud provider calls it. Only
 * Claude Code knows which names mean something, so any single word will do. It becomes an
 * argument of a command, so it never begins like an option.
 */
export const ModelName = z
  .string({ error: 'must name a model, such as opus or claude-opus-5-6' })
  .trim()
  .regex(/^[\p{L}\d]\S*$/u, 'must name a model in one word, such as opus or claude-opus-5-6')
  .max(200, 'is too long to be the name of a model');
