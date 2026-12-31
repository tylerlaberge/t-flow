/** The tabs of the pane beside the session of a piece of work, in the order they are drawn. */
export const SIDE_TABS = ['handoff', 'attachments', 'details', 'history'] as const;

export type SideTab = (typeof SIDE_TABS)[number];

/** All of its tabs, where the window has room for one pane: the session is then a tab as well. */
export const WORK_TABS = ['session', ...SIDE_TABS] as const;

export type WorkTab = (typeof WORK_TABS)[number];

/** Where the app is: one of its three views. */
export type Route =
  | { view: 'board' }
  | { view: 'flows' }
  /** `tab` is the tab the address names. `null`: the app picks the one that fits the work. */
  | { view: 'work'; id: string; tab: WorkTab | null };

function isWorkTab(name: string | null): name is WorkTab {
  return WORK_TABS.some((tab) => tab === name);
}

/** Reads an address, as in `/work/w1?tab=history`. An address that names no view is the board. */
export function routeOf(address: string): Route {
  const url = new URL(address, 'http://t-flow.local');
  const [first, second] = url.pathname.split('/').filter(Boolean);
  if (first === 'flows' && second === undefined) return { view: 'flows' };
  if (first === 'work' && second !== undefined) {
    const tab = url.searchParams.get('tab');
    return { view: 'work', id: decodeURIComponent(second), tab: isWorkTab(tab) ? tab : null };
  }
  return { view: 'board' };
}

export function addressOf(route: Route): string {
  switch (route.view) {
    case 'board':
      return '/';
    case 'flows':
      return '/flows';
    case 'work': {
      const path = `/work/${encodeURIComponent(route.id)}`;
      return route.tab ? `${path}?tab=${route.tab}` : path;
    }
    default:
      return route satisfies never;
  }
}

/** The address of a piece of work, for a link to it. */
export function addressOfWork(id: string, tab: WorkTab | null = null): string {
  return addressOf({ view: 'work', id, tab });
}
