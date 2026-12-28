import type { EntryOf } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { StepNode } from '../../../../components/node/step-node';
import { timeOf, timeOfDay } from '../../../../stores/time/spans';
import { useWork } from '../../work-context';

/** The card that stands in the log where the agent handed its step over. It opens the handoff. */
export const HandedOffCard = observer(function HandedOffCard(props: { entry: EntryOf<'handoff'> }) {
  const { entry } = props;
  const work = useWork();
  const waits = work.work?.handoff?.id === entry.handoff;
  const time = timeOfDay(timeOf(entry.at));
  return (
    <article className="tf-handed" aria-label={`Handed off: ${entry.title}`}>
      <StepNode doer="human" stateClass={waits ? 'is-waiting' : 'is-done'} size="md" />
      <div className="tf-handed__text">
        <p className="tf-handed__title">Handed off: {entry.title}</p>
        <p className="tf-handed__sub">
          {waits
            ? `${work.reading?.stageAndStep} · waiting on you since ${time}`
            : `${entry.stage} · ${entry.step} · ${time}`}
        </p>
      </div>
      <button
        className="tf-btn tf-btn--sm tf-btn--you"
        type="button"
        onClick={() => work.pane.showHandoff(entry.handoff)}
      >
        Open
      </button>
    </article>
  );
});
