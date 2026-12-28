import type { Todo } from '../agent-runtime.js';

/** How Claude Code names the state of a task. */
type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'deleted';

const STATE_OF: Record<Exclude<TaskStatus, 'deleted'>, Todo['state']> = {
  pending: 'pending',
  in_progress: 'current',
  completed: 'done',
};

/**
 * The agent's todo list. Claude Code keeps it with one of two sets of tools: one that writes the
 * whole list at once, and one that creates and updates a task at a time. Either way this holds
 * the list as it stands.
 */
export class TodoBoard {
  private tasks = new Map<string, Todo>();

  /** The agent wrote its whole list anew. */
  rewrite(todos: readonly { content: string; status: Exclude<TaskStatus, 'deleted'> }[]): Todo[] {
    this.tasks = new Map(
      todos.map((todo, place) => [
        String(place),
        { text: todo.content, state: STATE_OF[todo.status] },
      ]),
    );
    return this.list;
  }

  /** The agent added a task, which is still to do. */
  add(id: string, subject: string): Todo[] {
    this.tasks.set(id, { text: subject, state: 'pending' });
    return this.list;
  }

  /** The agent changed a task: its state, its words, or both. Deleting takes it off the list. */
  change(
    id: string,
    change: { status?: TaskStatus | undefined; subject?: string | undefined },
  ): Todo[] {
    const task = this.tasks.get(id);
    if (!task) return this.list;
    if (change.status === 'deleted') this.tasks.delete(id);
    else {
      this.tasks.set(id, {
        text: change.subject ?? task.text,
        state: change.status ? STATE_OF[change.status] : task.state,
      });
    }
    return this.list;
  }

  private get list(): Todo[] {
    return [...this.tasks.values()];
  }
}
