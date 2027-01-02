import { observer } from 'mobx-react-lite';
import { useId, useRef } from 'react';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import type { BoardRow } from '../../stores/board/board-row';
import { RepositoryMark } from './repository-mark';
import { RowFlow } from './row-flow';
import { RowLinks } from './row-links';
import { useCursorFocus } from './use-cursor-focus';
import { useStacking } from './use-stacking';

/** A finished piece of work, in one line: out of the way, and still a way in. */
export const DoneRowView = observer(function DoneRowView({ row }: { row: BoardRow }) {
  const titleId = useId();
  const article = useRef<HTMLElement>(null);
  const title = useCursorFocus(row.id);
  useStacking(article, row.timeline.rowColumns);

  return (
    <article className="tf-row tf-row--done" aria-labelledby={titleId} ref={article}>
      <span className="tf-row__state">
        <StepNode doer="human" stateClass="is-done" name={row.reading.standing.markName} />
      </span>
      <div className="tf-row__id">
        <h3 className="tf-row__title" id={titleId}>
          <AppLink href={row.href} ref={title}>
            {row.title}
          </AppLink>
        </h3>
      </div>
      <TimelineView timeline={row.timeline} size="row" headingLevel={4} />
      <div className="tf-row__now">
        <RowFlow reading={row.reading} title={title} />
        <RepositoryMark id={row.repository} />
        <RowLinks row={row} />
      </div>
      <div className="tf-row__clock">
        <span className="tf-clock">{row.clock.value}</span>
      </div>
      <div className="tf-row__act">
        <span className="tf-row__ending">{row.ending}</span>
      </div>
    </article>
  );
});
