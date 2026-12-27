import type { EntryOf } from '@t-flow/contract';
import { Markdown } from '../../../../components/markdown/markdown';

/** Something the agent said, drawn from its markdown. */
export function AgentSaid({ entry }: { entry: EntryOf<'text'> }) {
  return (
    <article className="tf-msg tf-msg--agent" aria-label="Agent">
      <Markdown text={entry.text} />
    </article>
  );
}
