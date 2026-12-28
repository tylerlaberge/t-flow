import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { BroughtList } from './brought-list';

/** The one thing a click outside the question does: nothing. It is answered, or T-Flow is stopped. */
const stay = () => {};

/**
 * The question whether the human trusts this repository, over whatever view is open. It cannot be
 * put away, and the focus does not begin on its button: a key pressed too early answers nothing.
 */
export const TrustDialog = observer(function TrustDialog() {
  const { trust } = useStores();
  return (
    <Modal onDismiss={stay}>
      <div
        className="tf-dialog tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trust-title"
        aria-describedby="trust-text"
      >
        <header className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="trust-title">
            Do you trust this repository?
          </h2>
        </header>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it takes the focus, so that the keys scroll what there is to read. */}
        <div className="tf-dialog__body tf-trust" tabIndex={0} data-autofocus>
          <div className="tf-confirm" id="trust-text">
            <p>
              Agents will work in <b>{trust.repository}</b> as Claude Code would: with this
              repository's instructions, hooks and MCP servers, and with the flows and settings of
              its <code>.t-flow</code> folder.
            </p>
            <p>
              They act with your own rights on this machine. Hooks and MCP servers run by themselves
              as soon as an agent starts.
            </p>
            <p>T-Flow asks this once, and not again when these files change.</p>
          </div>
          <BroughtList />
          {trust.refusal && (
            <p className="tf-add__refusal" role="alert">
              {trust.refusal}
            </p>
          )}
        </div>
        <footer className="tf-dialog__foot">
          <p className="tf-dialog__foot-note">
            If you do not trust it, stop T-Flow: <code>t-flow stop</code>
          </p>
          <button
            className="tf-btn tf-btn--chrome"
            type="button"
            disabled={!trust.canGive}
            onClick={trust.give}
          >
            <Icon name="check" />
            Trust this repository
          </button>
        </footer>
      </div>
    </Modal>
  );
});
