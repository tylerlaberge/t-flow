import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';
import { TimelineView } from '../../components/timeline/timeline-view';
import type { BoardRow } from '../../stores/board/board-row';
import { RepositoryMark } from './repository-mark';
import { useCursorFocus } from './use-cursor-focus';

/** A finished piece of work, in one line: out of the way, and still a way in. */
export const DoneRowView = observer(function DoneRowView({ row }: { row: BoardRow }) {
  const titleId = useId();
  const title = useCursorFocus(row.id);
  const { reading, pullRequest } = row;

  return (
    <article className="tf-row tf-row--done" aria-labelledby={titleId}>
      <span className="tf-row__state">
        <StepNode doer="human" stateClass="is-done" name={reading.standing.markName} />
      </span>
      <div className="tf-row__id">
        <h3 className="tf-row__title" id={titleId}>
          <AppLink href={row.href} ref={title}>
            {row.title}
          </AppLink>
        </h3>
        {reading.issue && (
          <p className="tf-row__meta">
            <span className="tf-ref">
              <Icon name="issue" />
              {reading.issue}
            </span>
          </p>
        )}
      </div>
      <TimelineView timeline={row.timeline} size="row" headingLevel={4} />
      <div className="tf-row__now">
        <RepositoryMark id={row.repository} />
        {pullRequest && (
          <a className="tf-ref" href={pullRequest.href} target="_blank" rel="noreferrer">
            <Icon name="merge" />
            <span>{pullRequest.text}</span>
            <Icon name="external" size="xs" />
          </a>
        )}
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
