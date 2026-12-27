import type { EntryOf } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { Icon } from '../../../../components/icon/icon';
import { StepNode } from '../../../../components/node/step-node';
import type { MarkerSign } from '../../../../stores/session/marker-line';
import { timeOf, timeOfDay } from '../../../../stores/time/spans';
import { useWork } from '../../work-context';

function Sign({ sign }: { sign: MarkerSign }) {
  switch (sign.kind) {
    case 'node':
      return <StepNode doer={sign.doer} stateClass={sign.nodeClass} size="xs" />;
    case 'icon':
      return <Icon name={sign.icon} size="xs" />;
    case 'none':
      return null;
    default:
      return sign satisfies never;
  }
}

/** A rule across the log where the work changed hands or the system spoke, with its note. */
export const MarkerView = observer(function MarkerView({ entry }: { entry: EntryOf<'marker'> }) {
  const work = useWork();
  const line = work.session.markers?.write(entry);
  if (!line) return null;
  const canRetry = work.work?.state === 'failed' && work.session.lastFailure === entry.id;
  return (
    <div className="tf-mark" role="note" id={work.session.anchorId(entry.id)}>
      <p className={`tf-marker tf-marker--${line.tone}`}>
        <Sign sign={line.sign} />
        <span>
          {line.before}
          {line.strong && <b>{line.strong}</b>}
          {line.after}
        </span>
        <span className="tf-marker__time">{timeOfDay(timeOf(entry.at))}</span>
      </p>
      {line.note && <p className="tf-marker__note">{line.note}</p>}
      {canRetry && (
        <div className="tf-mark__acts">
          <button
            className="tf-btn tf-btn--sm tf-btn--you"
            type="button"
            disabled={!work.canAct}
            onClick={work.retry}
          >
            <Icon name="refresh" size="sm" />
            Retry from here
          </button>
        </div>
      )}
    </div>
  );
});
