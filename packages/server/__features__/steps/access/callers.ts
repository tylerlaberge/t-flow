import { ApiClient } from '@t-flow/testing/api/api-client';
import type { TFlowWorld } from '@t-flow/testing/features/t-flow-world';

/** A caller that found T-Flow on this machine, and shows this for its key. `null`: it shows nothing. */
export async function callerWith(world: TFlowWorld, key: string | null): Promise<ApiClient> {
  const { server } = await world.tFlow();
  const cookie = key === null ? null : { name: server.cookie.name, value: key };
  return new ApiClient({ url: server.url, cookie });
}

export const stranger = (world: TFlowWorld) => callerWith(world, null);
