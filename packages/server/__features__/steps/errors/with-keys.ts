import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import { z } from 'zod';
import { filledIn } from '../starting/filled-in.js';

/** What a T-Flow that runs has noted for its heavy commands. */
const Note = z.object({ turnKey: z.string().min(1) });

/**
 * Text with the keys of this T-Flow in their places: `{key}` is the one that the human's browser shows, and
 * `{turn key}` the one by which a heavy command asks for its turn.
 */
export async function withKeys(world: TFlowWorld, text: string): Promise<string> {
  const { project } = await world.tFlow();
  const { turnKey } = Note.parse(JSON.parse(await project.home.read('server.json')));
  return (await filledIn(world, text)).replaceAll('{turn key}', () => turnKey);
}
