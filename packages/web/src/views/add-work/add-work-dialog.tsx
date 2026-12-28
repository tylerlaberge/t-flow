import { observer } from 'mobx-react-lite';
import type { ClipboardEvent, FormEvent } from 'react';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { BranchLine } from './branch-line';
import { FilesField } from './files-field';
import { FlowPicker } from './flow-picker';
import { IssueField } from './issue-field';
import { ModelField } from './model-field';
import { RepositoryField } from './repository-field';

/** The Add work form: where the work goes, which flow it follows, what that flow takes, what goes with it. */
export const AddWorkDialog = observer(function AddWorkDialog() {
  const { addWork } = useStores();
  if (!addWork.isOpen) return null;

  const start = (event: FormEvent) => {
    event.preventDefault();
    void addWork.start();
  };

  /** A screenshot pasted anywhere in the form goes with the work. */
  const paste = (event: ClipboardEvent) => {
    const files = [...event.clipboardData.files];
    if (files.length > 0) void addWork.attach(files);
  };

  return (
    <Modal onDismiss={addWork.close}>
      <form
        className="tf-dialog tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-work-title"
        onSubmit={start}
        onPaste={paste}
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="add-work-title">
            Add work
          </h2>
          <span className="tf-topbar__spacer" />
          <button
            className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
            type="button"
            aria-label="Close"
            onClick={addWork.close}
          >
            <Icon name="x" />
          </button>
        </header>
        <div className="tf-dialog__body">
          <RepositoryField />
          <FlowPicker />
          {addWork.input === 'issue' ? <IssueField /> : <DescriptionField />}
          <div className="tf-field">
            <label className="tf-field__label" htmlFor="add-work-note">
              Anything to add for the agent <span className="tf-field__aside">(optional)</span>
            </label>
            <textarea
              className="tf-textarea"
              id="add-work-note"
              rows={2}
              value={addWork.note}
              onChange={(event) => addWork.writeNote(event.target.value)}
            />
          </div>
          <FilesField />
          <ModelField />
          <BranchLine />
          {addWork.refusal && (
            <p className="tf-add__refusal" role="alert">
              {addWork.refusal}
            </p>
          )}
        </div>
        <footer className="tf-dialog__foot">
          <p className="tf-dialog__foot-note" role="status">
            {addWork.whenItStarts && (
              <>
                <Icon name="queue" size="sm" /> {addWork.whenItStarts}
              </>
            )}
          </p>
          <button className="tf-btn" type="button" onClick={addWork.close}>
            Cancel
          </button>
          <button className="tf-btn tf-btn--chrome" type="submit" disabled={!addWork.canStart}>
            Start work <span className="tf-kbd tf-kbd--on-plate">⌘↵</span>
          </button>
        </footer>
      </form>
    </Modal>
  );
});

/** The work in the human's own words. Its first line is its title. */
const DescriptionField = observer(function DescriptionField() {
  const { addWork } = useStores();
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-description">
        Describe the work
      </label>
      <textarea
        className="tf-textarea"
        id="add-work-description"
        rows={5}
        data-autofocus
        value={addWork.description}
        onChange={(event) => addWork.writeDescription(event.target.value)}
      />
      <span className="tf-field__hint">The first line becomes its title.</span>
    </div>
  );
});
