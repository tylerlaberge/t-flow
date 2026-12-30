import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';
import type { TempProject } from '@t-flow/testing/project/temp-project';
import type { TFlowServer } from '@t-flow/testing/server/t-flow-server';

/**
 * Text as a scenario has it, with `{address}` and `{key}` in the places of what is another each time: where
 * this T-Flow listens, and its key.
 */
export function inPlaces(text: string, server: Pick<TFlowServer, 'url' | 'key'>): string {
  return text.replaceAll('{address}', () => server.url).replaceAll('{key}', () => server.key);
}

/**
 * Text with the folders of the scenario in their places: `{home}` is the home of the human, `{repository}` the
 * folder of the repository, and `{beside}` the one that both are in.
 */
export function withFolders(text: string, project: TempProject): string {
  return text
    .replaceAll('{home}', () => project.outside('home'))
    .replaceAll('{repository}', () => project.directory)
    .replaceAll('{beside}', () => project.outside('.'));
}

/** Both, of the T-Flow that is started in the repository of the scenario. */
export async function filledIn(world: TFlowWorld, text: string): Promise<string> {
  const { server, project } = await world.repository();
  return withFolders(inPlaces(text, server), project);
}
