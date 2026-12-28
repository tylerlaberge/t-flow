import { observer } from 'mobx-react-lite';
import type { MouseEvent } from 'react';
import { Icon } from '../../../components/icon/icon';
import { StepNode } from '../../../components/node/step-node';
import { addressOfWork } from '../../../stores/router/route';
import type { HistoryLap, HistoryLine } from '../../../stores/work/history-line';
import { useWork } from '../work-context';

/** The History tab: each cycle of the work, newest first, with the human's notes quoted. */
export const HistoryTab = observer(function HistoryTab() {
  const { past } = useWork();
  return (
    <div className="tf-pane__body">
      <div className="tf-history">
        {past.laps.map((lap) => (
          <Lap key={lap.cycle} lap={lap} />
        ))}
      </div>
    </div>
  );
});

function Lap({ lap }: { lap: HistoryLap }) {
  return (
    <section className="tf-lap" aria-label={lap.name}>
      <header className="tf-lap__head">
        {lap.isCurrent ? (
          <span className="tf-cycle">
            <Icon name="cycle" />
            {lap.name}
          </span>
        ) : (
          <span className="tf-tag">{lap.name}</span>
        )}{' '}
        <span className="tf-dim">{lap.summary}</span>
      </header>
      <ol className="tf-events">
        {lap.lines.map((line) => (
          <Event key={line.key} line={line} />
        ))}
      </ol>
    </section>
  );
}

const Event = observer(function Event({ line }: { line: HistoryLine }) {
  const work = useWork();
  const judged = line.judged;

  const openJudged = (event: MouseEvent) => {
    event.preventDefault();
    if (judged) work.pane.showHandoff(judged);
  };

  return (
    <li className={line.nodeClass === 'is-done' ? 'tf-event is-done' : 'tf-event'}>
      <StepNode doer={line.doer} stateClass={line.nodeClass} />
      <p className="tf-event__what">
        <b>{line.lead}</b>
        {line.rest}
        {judged && (
          <a href={addressOfWork(work.id, 'handoff')} onClick={openJudged}>
            handoff
          </a>
        )}
      </p>
      <span className="tf-event__time">{line.time}</span>
      {line.note && <p className="tf-event__note">{line.note}</p>}
    </li>
  );
});
