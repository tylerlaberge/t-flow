import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { BoardSectionView } from './board-section-view';
import { DoneSection } from './done-section';
import { FirstRun } from './first-run';

/** The board: every piece of work as a row, in three sections. The app's home. */
export const BoardView = observer(function BoardView() {
  const { board } = useStores();
  return (
    <main className="tf-board">
      {board.isEmpty ? (
        <FirstRun />
      ) : (
        <div className="tf-board__inner">
          {board.sections.map((section) => (
            <BoardSectionView key={section.name} section={section} />
          ))}
          {board.hasDone && <DoneSection />}
        </div>
      )}
    </main>
  );
});
