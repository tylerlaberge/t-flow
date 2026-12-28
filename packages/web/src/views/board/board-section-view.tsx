import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import type { BoardSection } from '../../stores/board/board-store';
import { BoardRowView } from './board-row-view';

/** One section of the board: its heading with its count, then its rows. */
export const BoardSectionView = observer(function BoardSectionView(props: {
  section: BoardSection;
}) {
  const { section } = props;
  const headingId = useId();
  return (
    <section
      className={section.isYours ? 'tf-section tf-section--you' : 'tf-section'}
      aria-labelledby={headingId}
    >
      <header className="tf-section__head">
        <h2 className="tf-section__heading" id={headingId}>
          <span className="tf-section__title">{section.name}</span>{' '}
          <span className={section.isYours ? 'tf-count tf-count--you' : 'tf-count'}>
            {section.count}
          </span>
        </h2>
        <span className="tf-section__rule" />
        <span className="tf-section__hint">
          {section.hint}
          {section.isYours && (
            <>
              {' · '}
              <span className="tf-kbd">N</span> opens the next
            </>
          )}
        </span>
      </header>
      <div className="tf-rows">
        {section.rows.map((row) => (
          <BoardRowView key={row.id} row={row} />
        ))}
      </div>
    </section>
  );
});
