import type { KnownAs } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Modal } from '../../components/dialog/modal';
import { Icon } from '../../components/icon/icon';
import { BroughtList } from './brought-list';

/** What a click outside the question does where it cannot be left for later: nothing. */
const stay = () => {};

/**
 * The question whether the human trusts a repository, over whatever view is open. With no other
 * repository it cannot be put away: it is answered, or T-Flow is stopped. The focus does not begin
 * on its button: a key pressed too early answers nothing.
 */
export const TrustDialog = observer(function TrustDialog() {
  const { trust } = useStores();
  return (
    <Modal onDismiss={trust.canPutOff ? trust.putOff : stay}>
      <div
        className="tf-dialog tf-ticks"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trust-title"
        aria-describedby="trust-text"
      >
        <div className="tf-dialog__head">
          <h2 className="tf-dialog__title" id="trust-title">
            Do you trust this repository?
          </h2>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it takes the focus, so that the keys scroll what there is to read. */}
        <div className="tf-dialog__body tf-trust" tabIndex={0} data-autofocus>
          <div className="tf-confirm" id="trust-text">
            <p>
              Agents will work in <b>{trust.repository}</b>, at <code>{trust.directory}</code>, as
              Claude Code would: with this repository's instructions, hooks and MCP servers.
            </p>
            <p>
              They act with your own rights on this machine. Hooks and MCP servers run by themselves
              as soon as an agent starts.
            </p>
            <p>T-Flow asks this once, and not again when these files change.</p>
          </div>
          {trust.mayBe && <MayBeKnown known={trust.mayBe} />}
          <BroughtList />
          {trust.refusal && (
            <p className="tf-add__refusal" role="alert">
              {trust.refusal}
            </p>
          )}
        </div>
        <div className="tf-dialog__foot">
          {trust.canPutOff ? (
            <>
              {/* With two answers beside it there is no room for more words. */}
              <p className="tf-dialog__foot-note">
                {trust.mayBe === null && 'Nothing runs in it until you trust it.'}
              </p>
              <button className="tf-btn" type="button" onClick={trust.putOff}>
                Not now
              </button>
            </>
          ) : (
            <p className="tf-dialog__foot-note">
              If you do not trust it, stop T-Flow: <code>t-flow stop</code>
            </p>
          )}
          <Answers />
        </div>
      </div>
    </Modal>
  );
});

/** That it may be one of the board, come back: what the human has to know to say whether it is. */
const MayBeKnown = observer(function MayBeKnown({ known }: { known: KnownAs }) {
  const { trust } = useStores();
  return (
    <section className="tf-trust__known" aria-label="It may be one you know">
      <p>
        It may be a new copy of <b>{known.name}</b>, which was in <code>{known.directory}</code>.{' '}
        {trust.unfinishedThere}
      </p>
      <p>
        If it is, its work goes on here, with its files and what its agents know. Say so only if you
        made this copy yourself, in <code>{trust.directory}</code>. Anybody can name the same
        remote.
      </p>
    </section>
  );
});

/** The one answer that gives trust, or the two where it may be a repository of the board. */
const Answers = observer(function Answers() {
  const { trust } = useStores();
  if (trust.mayBe === null) {
    return (
      <button
        className="tf-btn tf-btn--chrome"
        type="button"
        disabled={!trust.canGive}
        onClick={trust.give}
      >
        <Icon name="check" />
        Trust this repository
      </button>
    );
  }
  return (
    <>
      <button className="tf-btn" type="button" disabled={!trust.canGive} onClick={trust.give}>
        Trust it as another repository
      </button>
      <button
        className="tf-btn tf-btn--chrome"
        type="button"
        disabled={!trust.canGive}
        onClick={trust.giveAsTheSame}
      >
        <Icon name="check" />
        Trust it, and go on with its work
      </button>
    </>
  );
});
