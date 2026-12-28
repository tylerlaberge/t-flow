import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';
import type { BoardRow } from '../../stores/board/board-row';

/** The control at the end of a row: a way into the work, or a deed done from the row. */
export const RowActionView = observer(function RowActionView({ row }: { row: BoardRow }) {
  const { board, trust } = useStores();
  const action = row.action;
  switch (action.kind) {
    case 'open':
      return (
        <AppLink className="tf-btn tf-btn--you tf-btn--sm" href={row.href}>
          {action.icon && <Icon name={action.icon} size="sm" />}
          {action.label}
        </AppLink>
      );
    case 'deed': {
      const button = (
        <button
          className={
            action.weight === 'primary' ? 'tf-btn tf-btn--you tf-btn--sm' : 'tf-btn tf-btn--sm'
          }
          type="button"
          disabled={!board.canAct}
          onClick={() => board.act(row, action.deed)}
        >
          {action.icon && <Icon name={action.icon} size="sm" />}
          {action.label}
        </button>
      );
      return action.weight === 'quiet' ? <span className="tf-row__quick">{button}</span> : button;
    }
    case 'message':
      return (
        <span className="tf-row__quick">
          <button
            className="tf-btn tf-btn--sm tf-btn--icon"
            type="button"
            aria-label="Message the agent"
            title="Message"
            onClick={() => board.message(row)}
          >
            <Icon name="message" />
          </button>
        </span>
      );
    case 'trust':
      return (
        <button
          className="tf-btn tf-btn--sm"
          type="button"
          disabled={!board.canAct}
          onClick={() => trust.ask(row.repository)}
        >
          Trust…
        </button>
      );
    case 'none':
      return null;
    default:
      return action satisfies never;
  }
});

/** Pauses the row's own agent, or work that waits for one. It shows on every such row, always. */
export const RowPauseView = observer(function RowPauseView({ row }: { row: BoardRow }) {
  const { board } = useStores();
  if (row.pauses === null) return null;
  return (
    <button
      className="tf-btn tf-btn--sm tf-btn--icon"
      type="button"
      aria-label={`Pause ${row.pauses}`}
      title="Pause"
      disabled={!board.canAct}
      onClick={() => board.pause(row)}
    >
      <Icon name="pause" />
    </button>
  );
});
