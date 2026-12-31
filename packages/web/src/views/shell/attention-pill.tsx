import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { WaitingList } from './waiting-list';

/** The pill that counts what waits on the human, and opens its list. */
export const AttentionPill = observer(function AttentionPill() {
  const { attention, works } = useStores();
  // Until the work was read, nobody knows whether anything waits.
  if (!works.loaded) return null;
  return (
    <div className="tf-attn-wrap">
      <button
        className={attention.isClear ? 'tf-attn is-clear' : 'tf-attn'}
        type="button"
        aria-haspopup="true"
        aria-expanded={attention.listIsOpen}
        onClick={attention.toggleList}
      >
        <i className="tf-attn__mark" aria-hidden="true" />
        {!attention.isClear && <span className="tf-attn__num">{attention.count}</span>}
        {!attention.isClear && ' '}
        <span className="tf-topbar__word">{attention.pillWords}</span>
      </button>
      {attention.listIsOpen && (
        <>
          <div className="tf-backdrop" aria-hidden="true" onClick={attention.closeList} />
          <WaitingList />
        </>
      )}
    </div>
  );
});
