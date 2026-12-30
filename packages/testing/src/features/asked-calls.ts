import type { DataTable } from 'quickpickle';
import type { AskedCall, Excerpt } from '../api/types.js';
import { asWritten } from './characters.js';

const NOT_TOLD = /^(?<text>.*) \(and (?<more>\d+) characters more\)$/s;

/** A text of the call. One that T-Flow was told in part alone says how much more there is. */
function excerptIn(written: string): Excerpt {
  const { text = written, more = '0' } = NOT_TOLD.exec(written)?.groups ?? {};
  return { text: asWritten(text), more: Number(more) };
}

/**
 * What a call that an agent asks to be allowed holds beyond its one line, as a scenario writes it: a row
 * for each thing that there is.
 */
export function askedCallIn(table: DataTable): AskedCall {
  const call: AskedCall = {
    removes: null,
    adds: null,
    rest: null,
    reason: null,
    blockedPath: null,
  };
  for (const [what, value = ''] of table.raw()) {
    if (what === 'takes out') call.removes = excerptIn(value);
    else if (what === 'puts in') call.adds = excerptIn(value);
    else if (what === 'is made with') call.rest = value;
    else if (what === 'Claude Code asks because') call.reason = value;
    else if (what === 'is about the path') call.blockedPath = value;
    else throw new Error(`A call that an agent asks for tells no "${what}".`);
  }
  return call;
}
