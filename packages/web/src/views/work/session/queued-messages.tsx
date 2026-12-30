import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { useWork } from '../work-context';

/** Messages the agent has not read yet, each with when it goes in, and ways to send it now or take it back. */
export const QueuedMessages = observer(function QueuedMessages() {
  const { session, canAct } = useWork();
  if (session.queued.length === 0) return null;
  const { sendingNow } = session;
  return (
    <ul className="tf-queued" aria-label="Queued messages">
      {session.queued.map((message) => (
        <li className="tf-queued__item" key={message.id}>
          <span className="tf-tag tf-tag--you">Queued</span>
          <span className="tf-queued__text">{message.text}</span>
          <span className="tf-queued__when">{session.queuedGoesIn}</span>
          {sendingNow && (
            <button
              className="tf-btn tf-btn--sm"
              type="button"
              title={sendingNow.inWords}
              disabled={!canAct}
              onClick={() => session.sendNow(message)}
            >
              {sendingNow.label}
            </button>
          )}
          <button
            className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
            type="button"
            aria-label="Take this message back"
            disabled={!canAct}
            onClick={() => session.takeBack(message)}
          >
            <Icon name="x" size="sm" />
          </button>
        </li>
      ))}
    </ul>
  );
});
