import { observer } from 'mobx-react-lite';
import { type FormEvent, useEffect, useRef } from 'react';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';

/** The question which folder to put on the board. It stands over the Add work form, which waits for it. */
export const AddRepositoryDialog = observer(function AddRepositoryDialog() {
  const { addRepository } = useStores();
  if (!addRepository.isOpen) return null;
  const { told } = addRepository;

  const send = (event: FormEvent) => {
    event.preventDefault();
    addRepository.send();
  };

  return (
    <Modal onDismiss={addRepository.close}>
      <form
        className="tf-dialog tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-repository-title"
        onSubmit={send}
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="add-repository-title">
            Add a repository
          </h2>
        </header>
        <div className="tf-dialog__body">{told.length > 0 ? <Told /> : <FolderField />}</div>
        <footer className="tf-dialog__foot">
          <span className="tf-topbar__spacer" />
          {told.length > 0 ? (
            <button className="tf-btn tf-btn--chrome" type="submit">
              Go on
            </button>
          ) : (
            <>
              <button className="tf-btn" type="button" onClick={addRepository.close}>
                Cancel
              </button>
              <button
                className="tf-btn tf-btn--chrome"
                type="submit"
                disabled={!addRepository.canAdd}
              >
                Add
              </button>
            </>
          )}
        </footer>
      </form>
    </Modal>
  );
});

const FolderField = observer(function FolderField() {
  const { folder, refusal, write } = useStores().addRepository;
  const box = useRef<HTMLInputElement>(null);

  // The box opens with the beginning of a path in it, and one types on from there.
  useEffect(() => {
    const end = box.current?.value.length ?? 0;
    box.current?.setSelectionRange(end, end);
  }, []);

  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-repository-folder">
        Folder
      </label>
      <input
        className={refusal ? 'tf-input tf-input--mono is-invalid' : 'tf-input tf-input--mono'}
        id="add-repository-folder"
        autoComplete="off"
        spellCheck={false}
        data-autofocus
        ref={box}
        value={folder}
        onChange={(event) => write(event.target.value)}
      />
      <span className="tf-field__hint">
        Where the repository is on this machine. T-Flow asks whether you trust it before any agent
        runs there.
      </span>
      {refusal && (
        <p className="tf-add__refusal tf-add__refusal--lines" role="alert">
          {refusal}
        </p>
      )}
    </div>
  );
});

/** What came of adding it that the human should know: what was moved, and what is not read. */
const Told = observer(function Told() {
  const { told } = useStores().addRepository;
  return (
    <ul className="tf-add__told" aria-label="What came of it">
      {told.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
});
