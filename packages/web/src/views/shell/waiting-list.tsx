import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { AppLink } from '../../components/link/app-link';
import { StepNode } from '../../components/node/step-node';

/** The list the pill opens: each thing waiting, oldest first, saying what to do. */
export const WaitingList = observer(function WaitingList() {
  const { attention, here, repositories } = useStores();
  /** The repository of what waits, after the work, where it is not the one the app was opened in. */
  const elsewhere = (id: string) => {
    const repository = here.elsewhere(id);
    return repository && ` · ${repositories.labelOf(repository)}`;
  };
  return (
    <section className="tf-pop tf-attn-pop" aria-label="Waiting on you">
      <div className="tf-pop__head">
        <span className="tf-caps">Waiting on you · oldest first</span>
        <span>
          <span className="tf-kbd">N</span> next
        </span>
      </div>
      {attention.items.map((item) => (
        <AppLink
          key={item.id}
          className="tf-attn-pop__item"
          href={item.href}
          onClick={attention.closeList}
        >
          <StepNode doer={item.doer} stateClass={item.nodeClass} />
          <span>
            <span className="tf-attn-pop__what">{item.todo}</span>
            <br />
            <span className="tf-attn-pop__where">
              {item.where}
              {elsewhere(item.repository)}
            </span>
          </span>
          <span className="tf-clock">{item.clock}</span>
        </AppLink>
      ))}
      {attention.mayAskToNotify && (
        <p className="tf-attn-pop__notify">
          <span>Be told when something waits while you are in another window.</span>
          <button
            className="tf-btn tf-btn--sm"
            type="button"
            onClick={attention.allowNotifications}
          >
            Notify me
          </button>
        </p>
      )}
    </section>
  );
});
