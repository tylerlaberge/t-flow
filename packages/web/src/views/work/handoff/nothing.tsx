import type { Handoff } from '@t-flow/contract';
import type { Notice } from '../../../stores/work/handoff-view';
import { HandoffBody, HandoffHead } from './handoff-article';

/** Shown when no gate is open: why, and the last handoff, read only, for reference. */
export function Nothing({ notice, last }: { notice: Notice; last: Handoff | null }) {
  return (
    <div className="tf-handoff">
      <p className="tf-handoff__none tf-notice">
        <b>{notice.lead}</b>
        {notice.lines.map((line) => (
          <span key={line}> {line}</span>
        ))}
      </p>
      {last && (
        <section className="tf-handoff__past" aria-label="Last handoff">
          <HandoffHead handoff={last} kicker="Last handoff" isPast />
          <HandoffBody handoff={last} />
        </section>
      )}
    </div>
  );
}
