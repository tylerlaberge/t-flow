import { observer } from 'mobx-react-lite';
import { Icon } from '../../../components/icon/icon';
import type { TodoList } from '../../../stores/session/todo-list';
import { useWork } from '../work-context';

const CLASS_OF_STATE: Record<TodoList['items'][number]['state'], string> = {
  done: 'is-done',
  current: 'is-now',
  pending: '',
};

/** The agent's todo list, as an ordered list with each item's state. */
export function TodoItems({ todos, name }: { todos: TodoList; name?: string }) {
  return (
    <ol className="tf-todo__list" aria-label={name}>
      {todos.items.map((item) => (
        <li key={item.text} className={`tf-todo__item ${CLASS_OF_STATE[item.state]}`.trim()}>
          {item.text}
        </li>
      ))}
    </ol>
  );
}

/** The strip over the composer that shows the agent's todo list in a line, and opens to the list. */
export const TodoStrip = observer(function TodoStrip() {
  const todos = useWork().session.todos;
  if (!todos) return null;
  return (
    <details className="tf-todo" aria-label={todos.name}>
      <summary className="tf-todo__line">
        <Icon name="todo" />
        <span className="tf-caps">Todo</span>
        <span className="tf-todo__count">
          {todos.done}/{todos.total}
        </span>
        <span className="tf-todo__pips" aria-hidden="true">
          {todos.items.map((item) => (
            <i key={item.text} className={CLASS_OF_STATE[item.state] || undefined} />
          ))}
        </span>
        <span className="tf-todo__now">{todos.now}</span>
        <Icon name="chevron-right" size="sm" className="tf-tool__chev" />
      </summary>
      <TodoItems todos={todos} />
    </details>
  );
});
