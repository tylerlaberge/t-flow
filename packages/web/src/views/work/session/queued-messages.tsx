import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import { useWork } from '../work-context';

/** Messages the agent has not read yet, each with when it goes in and a way to take it back. */
export const QueuedMessages = observer(function QueuedMessages() {
  const { session, canAct } = useWork();
  if (session.queued.length === 0) return null;
  return (
    <ul className="tf-queued" aria-label="Queued messages">
      {session.queued.map((message) => (
        <li className="tf-queued__item" key={message.id}>
          <span className="tf-tag tf-tag--you">Queued</span>
          <span className="tf-queued__text">{message.text}</span>
          <span className="tf-queued__when">{session.queuedGoesIn}</span>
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
