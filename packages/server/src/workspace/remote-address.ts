import { resolve } from 'node:path';

/** `https://github.com/owner/name`, `ssh://git@host/path`, `file:///srv/name.git`. */
const WITH_A_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
/** `git@github.com:owner/name.git`: how ssh writes an address, with nothing but a colon before the path. */
const AS_SSH_HAS_IT = /^(?:[^@/\s]+@)?([^:/\s]+):(.+)$/;

/**
 * Whether two remotes lead to the same repository, however each is written: by ssh or by https, with
 * somebody's name and password in it or without, with `.git` at its end or not. It says no more than
 * that: whoever has a repository can write any address in it.
 *
 * `from`: the folder of the repository that has it, for an address that is a path.
 */
export function leadToTheSame(
  one: { address: string; from: string },
  other: { address: string; from: string },
): boolean {
  return leadsTo(one.address, one.from) === leadsTo(other.address, other.from);
}

function leadsTo(address: string, from: string): string {
  if (WITH_A_SCHEME.test(address)) {
    if (!URL.canParse(address)) return address;
    const { protocol, hostname, pathname } = new URL(address);
    return written(protocol === 'file:' ? '' : hostname, pathname);
  }
  const [, host, path] = AS_SSH_HAS_IT.exec(address) ?? [];
  if (host !== undefined && path !== undefined) return written(host, path);
  return written('', resolve(from, address));
}

/** Most hosts take no notice of the case of letters, and a human is asked about what is found. */
function written(host: string, path: string): string {
  const bare = path.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
  return `${host}/${bare}`.toLowerCase();
}
