import type { Flows, ServerError } from '@t-flow/contract';
import type { WorkRepository } from '../board/work.repository.js';
import type { WorkViews } from '../board/work-views.js';
import type { News } from '../moves/news.js';
import type { ProjectSummary } from '../project/project-summary.js';
import type { Repositories } from '../repositories/repositories.js';
import type { Mailbox } from '../session/mailbox.js';
import type { EventStream } from './event-stream.js';

/** Tells the app what changed, once it is saved: each as an event of the stream it follows. */
export class Announcer {
  private lastProject = '';

  constructor(
    private readonly stream: EventStream,
    private readonly works: WorkRepository,
    private readonly views: WorkViews,
    private readonly mailbox: Mailbox,
    private readonly project: ProjectSummary,
    private readonly repositories: Pick<Repositories, 'shown' | 'namedOrOnly'>,
  ) {}

  /** Tells what a move changed: the lines written, then each piece of work as it now stands. */
  announce(news: News): void {
    for (const { work, entry } of news.entries) {
      this.stream.publish({ type: 'session', data: { work, entry } });
    }
    for (const work of news.queues) {
      this.stream.publish({ type: 'session', data: { work, queued: this.mailbox.queuedOf(work) } });
    }
    this.tellWorks(news.works);
    for (const id of news.removed) this.stream.publish({ type: 'removed', data: { id } });
    this.projectIfChanged();
  }

  /** Tells that the heavy commands of these pieces of work moved, which no move is behind. */
  heavyMoved(works: Iterable<string>): void {
    this.tellWorks(works);
    this.projectIfChanged();
  }

  /** Tells that a piece of work is in another worktree now, which no move is behind. */
  workMoved(work: string): void {
    this.tellWorks([work]);
  }

  flowsChanged(flows: Flows): void {
    this.stream.publish({ type: 'flows', data: flows });
  }

  /** Tells of an error that was written to the terminal. */
  wentWrong(error: ServerError): void {
    this.stream.publish({ type: 'server-error', data: error });
  }

  /** Tells of every repository there is. Those of `otherwise` have their work on hold now, or no more. */
  repositoriesChanged(otherwise: readonly string[]): void {
    this.stream.publish({
      type: 'repositories',
      data: { repositories: this.repositories.shown },
    });
    for (const repository of otherwise) {
      this.tellWorks(this.works.ofRepository(repository).map(({ id }) => id));
    }
    this.projectIfChanged();
  }

  /** The project is told only when something the app's frame shows has changed. */
  projectIfChanged(): void {
    const project = this.project.now(this.repositories.namedOrOnly(undefined));
    const told = JSON.stringify(project);
    if (told === this.lastProject) return;
    this.lastProject = told;
    this.stream.publish({ type: 'project', data: project });
  }

  private tellWorks(ids: Iterable<string>): void {
    for (const id of ids) {
      const work = this.works.find(id);
      if (work) this.stream.publish({ type: 'work', data: this.views.of(work) });
    }
  }
}
