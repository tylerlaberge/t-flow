import { observer } from 'mobx-react-lite';
import { type ChangeEvent, type DragEvent, useState } from 'react';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The files that will go with the work: a place to drop them, and the ones added so far. */
export const FilesField = observer(function FilesField() {
  const { addWork } = useStores();
  const [isOver, setOver] = useState(false);

  const browse = (event: ChangeEvent<HTMLInputElement>) => {
    void addWork.attach([...(event.target.files ?? [])]);
    event.target.value = '';
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void addWork.attach([...event.dataTransfer.files]);
  };

  return (
    <div className="tf-field">
      <span className="tf-field__label">Attachments</span>
      <label
        className={isOver ? 'tf-drop is-over' : 'tf-drop'}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
      >
        <Icon name="paperclip" />
        <span>
          Drop files here, paste a screenshot, or <u>browse</u>. The agent can read them.
        </span>
        <input type="file" multiple hidden onChange={browse} />
      </label>
      {addWork.files.length > 0 && (
        <ul className="tf-files" aria-label="Attachments">
          {addWork.files.map((file) => (
            <li className="tf-file" key={file.id}>
              <Icon name="file" size="sm" />
              {file.name}
              <span className="tf-file__size">{addWork.sizeOf(file)}</span>
              <button
                className="tf-file__x"
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => addWork.takeOff(file)}
              >
                <Icon name="x" size="xs" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
