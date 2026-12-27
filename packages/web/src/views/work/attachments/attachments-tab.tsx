import { observer } from 'mobx-react-lite';
import { type ChangeEvent, useRef } from 'react';
import { Icon } from '../../../components/icon/icon';
import { TurnTag } from '../../../components/turn/turn-tag';
import { fileIcon } from '../../../stores/files/file-kind';
import type { FileCard } from '../../../stores/work/attachments-store';
import { useWork } from '../work-context';
import { PickedFile } from './picked-file';

/**
 * The Attachments tab: the picked file shown large, and under it every file of the work, each
 * with who added it and at which stage.
 */
export const AttachmentsTab = observer(function AttachmentsTab() {
  const { files } = useWork();
  const picker = useRef<HTMLInputElement>(null);

  const add = (event: ChangeEvent<HTMLInputElement>) => {
    void files.add([...(event.target.files ?? [])]);
    event.target.value = '';
  };

  return (
    <div className="tf-pane__body">
      <div className="tf-attach">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; these are buttons in a row. */}
        <div className="tf-attach__bar" role="group" aria-label="Show">
          {!files.isEmpty &&
            files.filters.map((filter) => (
              <button
                key={filter.id}
                className={filter.isOn ? 'tf-chip is-on' : 'tf-chip'}
                type="button"
                aria-pressed={filter.isOn}
                onClick={() => files.show(filter.id)}
              >
                {filter.label} <span>{filter.count}</span>
              </button>
            ))}
          <span className="tf-topbar__spacer" />
          <button
            className="tf-btn tf-btn--sm"
            type="button"
            disabled={!files.canAdd}
            onClick={() => picker.current?.click()}
          >
            <Icon name="upload" size="sm" />
            Add a file
          </button>
          <input type="file" multiple hidden ref={picker} onChange={add} />
        </div>
        {files.isEmpty ? (
          <p className="tf-notice tf-dim">
            <b>No attachments yet.</b>{' '}
            <span>Files you add, and recordings the agent makes as proof, appear here.</span>
          </p>
        ) : (
          <>
            {files.picked && <PickedFile file={files.picked} />}
            <ul className="tf-thumbs" aria-label="Files">
              {files.shown.map((file) => (
                <li key={file.id}>
                  <Thumb file={file} onPick={() => files.pick(file.id)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
});

/** One file in the list: a small picture of it, its name, who added it and at which stage. */
function Thumb({ file, onPick }: { file: FileCard; onPick: () => void }) {
  return (
    <button
      className={file.isPicked ? 'tf-thumb is-picked' : 'tf-thumb'}
      type="button"
      aria-pressed={file.isPicked}
      onClick={onPick}
    >
      <span className="tf-thumb__pic">
        {file.kind === 'picture' ? (
          <img src={file.url} alt="" loading="lazy" />
        ) : (
          <Icon name={fileIcon(file.kind)} size="2xl" />
        )}
        <span className="tf-thumb__kind">{file.badge}</span>
      </span>
      <span className="tf-thumb__text">
        <span className="tf-thumb__name">{file.name}</span>{' '}
        <span className="tf-by">
          <TurnTag label={file.who} tone={file.who === 'Agent' ? 'agent' : 'you'} /> {file.where}
        </span>
      </span>
    </button>
  );
}
