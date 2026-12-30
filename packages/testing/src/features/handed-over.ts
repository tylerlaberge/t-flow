import type { DataTable } from 'quickpickle';
import type { HandoffInput } from '../agent/puppet-agent.js';
import type { Link } from '../api/types.js';

/** A link as a scenario writes it: `plan.md: https://acme.dev/plan.md`. */
function linkIn(text: string): Link {
  const at = text.indexOf(': ');
  if (at === -1) throw new Error(`"${text}" is no link: write its label, a colon and its address.`);
  return { label: text.slice(0, at), url: text.slice(at + 2) };
}

/** What an agent hands over, as a scenario writes it: a row each for its title, brief, summary and links. */
export function handedOverIn(table: DataTable): HandoffInput & { links: Link[] } {
  const handoff: HandoffInput & { links: Link[] } = { title: '', links: [] };
  for (const [what, value = ''] of table.raw()) {
    if (what === 'title' || what === 'brief' || what === 'summary') handoff[what] = value;
    else if (what === 'link') handoff.links.push(linkIn(value));
    else throw new Error(`A handoff has no "${what}".`);
  }
  return handoff;
}
