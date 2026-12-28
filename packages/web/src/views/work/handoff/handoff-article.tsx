import type { Handoff } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { Markdown } from '../../../components/markdown/markdown';
import { StepNode } from '../../../components/node/step-node';
import { TurnTag } from '../../../components/turn/turn-tag';
import { timeOf, timeOfDay } from '../../../stores/time/spans';
import { useWork } from '../work-context';

interface HandoffHeadProps {
  handoff: Handoff;
  /** The line over the title: "Handoff · Plan · Approve the plan", "Last handoff". */
  kicker: string;
  /** True for a handoff that is not waiting to be judged. */
  isPast?: boolean;
}

const DECISIONS = { approved: 'You approved', 'changes-requested': 'You requested changes' };

/** The head of a handoff: which gate, the agent's title, who and when, and its links. */
export function HandoffHead({ handoff, kicker, isPast = false }: HandoffHeadProps) {
  const where = isPast ? `${kicker} · ${handoff.stage} · ${handoff.step}` : kicker;
  return (
    <header className="tf-handoff__head">
      <p className={isPast ? 'tf-caps tf-handoff__kicker is-past' : 'tf-caps tf-handoff__kicker'}>
        <StepNode doer="human" stateClass={isPast ? 'is-done' : 'is-waiting'} size="xs" />
        {where}
      </p>
      <h2 className="tf-handoff__title">{handoff.title}</h2>
      <p className="tf-handoff__meta">
        <TurnTag label="Agent" tone="agent" />{' '}
        <span>
          handed off {timeOfDay(timeOf(handoff.at))} · cycle {handoff.cycle}
        </span>
        {handoff.decision && (
          <span className="tf-tag tf-tag--chrome">{DECISIONS[handoff.decision.kind]}</span>
        )}
      </p>
      {handoff.decision?.note && <p className="tf-handoff__note">{handoff.decision.note}</p>}
      {handoff.links.length > 0 && (
        <ul className="tf-handoff__links" aria-label="Links">
          {handoff.links.map((link) => (
            <li key={link.url}>
              <a className="tf-ref tf-ref--chip" href={link.url} target="_blank" rel="noreferrer">
                <span>{link.label}</span>
                <Icon name="external" size="xs" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}

/** The body of a handoff: the agent's summary, and the files handed over with it. */
export const HandoffBody = observer(function HandoffBody({ handoff }: { handoff: Handoff }) {
  const work = useWork();
  return (
    <div className="tf-handoff__body">
      <article aria-label="The agent's summary">
        <Markdown text={handoff.summary} />
      </article>
      {handoff.attachments.length > 0 && (
        <section>
          <h3 className="tf-caps tf-block__title">
            Handed over with it · {handoff.attachments.length}
          </h3>
          <ul className="tf-handoff__files" aria-label="Handed over with it">
            {handoff.attachments.map((file) => (
              <li key={file.id}>
                <button
                  className="tf-ref tf-ref--chip"
                  type="button"
                  title="Open in Attachments"
                  onClick={() => work.pane.showFile(file.id)}
                >
                  <Icon name="file" />
                  <span>{file.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
});
