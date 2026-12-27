import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { KEY_LINES } from '../../stores/shell/shortcuts-store';

/** The sheet of keyboard shortcuts, opened with the question mark. */
export const KeysSheet = observer(function KeysSheet() {
  const { shell } = useStores();
  if (!shell.keysAreOpen) return null;
  return (
    <Modal onDismiss={shell.closeKeys}>
      <div
        className="tf-dialog tf-dialog--narrow tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="keys-title"
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="keys-title">
            Keys
          </h2>
          <span className="tf-topbar__spacer" />
          <button
            className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
            type="button"
            aria-label="Close"
            onClick={shell.closeKeys}
          >
            <Icon name="x" />
          </button>
        </header>
        <dl className="tf-dialog__body tf-keys">
          {KEY_LINES.map((line) => (
            <div key={line.does} style={{ display: 'contents' }}>
              <dt>
                {line.keys.map((key) => (
                  <span className="tf-kbd" key={key}>
                    {key}
                  </span>
                ))}
              </dt>
              <dd>{line.does}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Modal>
  );
});
