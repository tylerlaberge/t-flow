import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { DoneRowView } from './done-row-view';

/** Finished work, folded away under one line that opens to one-line rows. */
export const DoneSection = observer(function DoneSection() {
  const { board } = useStores();
  const headingId = useId();
  return (
    <section className="tf-section tf-section--done" aria-labelledby={headingId}>
      <header className="tf-section__head">
        <h2 className="tf-section__heading" id={headingId}>
          <button
            className="tf-section__toggle"
            type="button"
            aria-expanded={board.doneIsOpen}
            onClick={board.toggleDone}
          >
            <Icon name="chevron-right" size="sm" />
            <span className="tf-section__title">Done today</span>
          </button>{' '}
          <span className="tf-count">{board.doneCount}</span>
        </h2>
        <span className="tf-section__rule" />
        {board.earlierCount > 0 && (
          <span className="tf-section__hint">
            {board.earlierCount} earlier ·{' '}
            <button type="button" onClick={board.toggleEarlier}>
              {board.showsEarlier ? 'hide them' : 'show all'}
            </button>
          </span>
        )}
      </header>
      {board.doneIsOpen && (
        <div className="tf-rows">
          {board.doneRows.map((row) => (
            <DoneRowView key={row.id} row={row} />
          ))}
        </div>
      )}
    </section>
  );
});
