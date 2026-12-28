import { z } from 'zod';

/** What a command that asks for a turn says of itself. */
export const TurnRequest = z.object({ work: z.string().min(1), command: z.string().min(1) });

/** What it is told, a line of JSON each: that it waits, if it must, and then that it may run. */
export const TurnMessage = z.discriminatedUnion('turn', [
  z.object({ turn: z.literal('waits'), running: z.number(), limit: z.number() }),
  z.object({ turn: z.literal('comes') }),
]);

export type TurnMessage = z.output<typeof TurnMessage>;
