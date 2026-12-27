import type { EntryOf } from '@t-flow/contract';
import { Icon } from '../../../../components/icon/icon';

/** The moment the agent rewrote its todo list, as a line among its calls. The list itself is in the strip below. */
export function TodosLine({ entry }: { entry: EntryOf<'todos'> }) {
  const done = entry.items.filter((item) => item.state === 'done').length;
  const current = entry.items.find((item) => item.state === 'current');
  return (
    <div className="tf-tools">
      <div className="tf-tool">
        <p className="tf-tool__line tf-tool__line--still">
          <Icon name="todo" /> <span className="tf-tool__verb">Todos</span>{' '}
          <span className="tf-tool__arg">{current?.text}</span>{' '}
          <span className="tf-tool__result">
            {done} of {entry.items.length} done
          </span>
          <span className="tf-tool__time" />
          <span />
        </p>
      </div>
    </div>
  );
}
