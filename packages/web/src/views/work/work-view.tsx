import { observer } from 'mobx-react-lite';
import { useState } from 'react';
import { useStores } from '../../app/app-context';
import { DiscardDialog } from './discard-dialog';
import { NoSuchWork } from './no-such-work';
import { SessionPane } from './session/session-pane';
import { SidePane } from './side-pane';
import { WorkContext } from './work-context';
import { WorkHeader } from './work-header';
import { WorkRail } from './work-rail';

/**
 * One piece of work, opened. The board folds into a rail on the left. The rest is the work: its
 * header and large timeline, the agent's session, and a side pane with four tabs.
 */
export const WorkView = observer(function WorkView() {
  const work = useStores().openWork;
  // Whether the rail is folded to a strip is only how the page is laid out: it stays here.
  const [railIsFolded, setRailFolded] = useState(false);
  if (!work) return null;
  if (work.isMissing) return <NoSuchWork />;
  return (
    <WorkContext value={work}>
      <div className={railIsFolded ? 'tf-work is-rail-folded' : 'tf-work'}>
        <WorkRail isFolded={railIsFolded} onFold={() => setRailFolded(!railIsFolded)} />
        <main className="tf-work__main">
          {work.work && (
            <>
              <WorkHeader />
              <div className={work.pane.isForReading ? 'tf-panes is-reading' : 'tf-panes'}>
                <SessionPane />
                <SidePane />
              </div>
            </>
          )}
        </main>
      </div>
      <DiscardDialog />
    </WorkContext>
  );
});
