import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import type { Remedy } from '../../stores/add-work/linked-repository-store';

/** That the link is of a repository the work is not going to by itself, and what can be done about it. */
export const LinkNote = observer(function LinkNote() {
  const { note } = useStores().addWork.repositoryChoice;
  if (note === null) return null;
  return (
    <div className="tf-add__elsewhere" role="note" aria-label="The repository of the link">
      <p>{note.text}</p>
      {note.remedy && <PutRight remedy={note.remedy} />}
    </div>
  );
});

function PutRight({ remedy }: { remedy: Remedy }) {
  const { addRepository, trust } = useStores();
  if (remedy.to === 'add') {
    return (
      <button
        className="tf-btn tf-btn--sm"
        type="button"
        onClick={() => addRepository.open(remedy.folder)}
      >
        Add it…
      </button>
    );
  }
  return (
    <button
      className="tf-btn tf-btn--sm"
      type="button"
      onClick={() => void trust.ask(remedy.repository)}
    >
      Trust…
    </button>
  );
}
