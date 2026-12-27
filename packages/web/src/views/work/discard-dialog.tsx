import { observer } from 'mobx-react-lite';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { useWork } from './work-context';

/** The question asked before work is discarded, naming what will go. */
export const DiscardDialog = observer(function DiscardDialog() {
  const { discard, work } = useWork();
  if (!discard.isAsking || !work) return null;
  return (
    <Modal onDismiss={discard.keep}>
      <div
        className="tf-dialog tf-dialog--narrow tf-ticks"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discard-title"
        aria-describedby="discard-text"
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="discard-title">
            Stop and discard this work?
          </h2>
        </header>
        <div className="tf-dialog__body tf-confirm" id="discard-text">
          <p>
            <b>{work.title}</b> stops now, and leaves the board for good.
          </p>
          <p>
            Its worktree is removed, and its branch <code>{work.branch}</code> with it unless it
            holds commits. Uncommitted changes in its worktree are lost.
          </p>
        </div>
        <footer className="tf-dialog__foot">
          <span className="tf-dialog__foot-note" />
          <button className="tf-btn" type="button" onClick={discard.keep}>
            Keep it
          </button>
          <button className="tf-btn tf-btn--fail" type="button" onClick={discard.confirm}>
            <Icon name="trash" />
            Stop and discard
          </button>
        </footer>
      </div>
    </Modal>
  );
});
