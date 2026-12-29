import { observer } from 'mobx-react-lite';
import { useId, useRef } from 'react';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import { TurnTag } from '../../components/turn/turn-tag';
import type { BoardRow } from '../../stores/board/board-row';
import { RepositoryMark } from './repository-mark';
import { RowActionView, RowPauseView } from './row-action-view';
import { useCursorFocus } from './use-cursor-focus';
import { useStacking } from './use-stacking';

/** One row of the board: a piece of work that reads, left to right, as a sentence. */
export const BoardRowView = observer(function BoardRowView({ row }: { row: BoardRow }) {
  const titleId = useId();
  const article = useRef<HTMLElement>(null);
  const title = useCursorFocus(row.id);
  const { reading, live, clock } = row;
  useStacking(article);

  return (
    <article className={`tf-row is-${row.tone}`} aria-labelledby={titleId} ref={article}>
      <span className="tf-row__state">
        <StepNode
          doer={reading.doer}
          stateClass={reading.standing.nodeClass}
          name={reading.standing.markName}
          size="md"
        />
      </span>
      <div className="tf-row__id">
        <h3 className="tf-row__title" id={titleId}>
          <AppLink href={row.href} ref={title}>
            {row.title}
          </AppLink>
        </h3>
        <p className="tf-row__meta tf-row__meta--wraps">
          <RepositoryMark id={row.repository} />
          {reading.issue && (
            <span className="tf-ref">
              <Icon name="issue" />
              {reading.issue}
            </span>
          )}
          <span className="tf-row__flow">{reading.work.flow.name}</span>
          {row.model && <span title="The model its agent runs with">{row.model}</span>}
          <span title={row.age.inWords}>
            {row.age.isRunning && <Icon name="clock" />} {row.age.text}
          </span>
          {reading.cycleChip && (
            <span className="tf-cycle" title={reading.changesRequested ?? undefined}>
              <Icon name="cycle" />
              {reading.cycleChip}
            </span>
          )}
        </p>
      </div>
      <TimelineView timeline={row.timeline} size="row" headingLevel={4} />
      <div className="tf-row__now">
        <p className="tf-row__step">
          <TurnTag label={row.turn.label} tone={row.turn.tone} />
          <span>{row.stepLine}</span>
          {row.wasResumed && <span className="tf-tag tf-tag--agent">Resumed</span>}
        </p>
        {live && (
          <span className={`tf-live ${live.tone}`.trim()} title={live.inFull ?? undefined}>
            {live.text}
          </span>
        )}
      </div>
      <div className="tf-row__clock">
        <span className="tf-clock">{clock.value}</span>{' '}
        <span className="tf-row__clock-label">{clock.label}</span>
      </div>
      <div className="tf-row__act">
        <RowActionView row={row} />
        <RowPauseView row={row} />
      </div>
    </article>
  );
});
