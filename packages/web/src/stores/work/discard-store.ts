import { makeAutoObservable } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import type { RouterStore } from '../router/router-store';

/**
 * Stopping and discarding a piece of work: the menu it hides under, the question asked first,
 * and the deed itself, which leads back to the board.
 */
export class DiscardStore {
  menuIsOpen = false;
  /** True while the human is asked whether to discard the work. */
  isAsking = false;

  constructor(
    private readonly workId: string,
    private readonly api: Pick<TFlowApi, 'removeWork'>,
    private readonly router: Pick<RouterStore, 'go'>,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  toggleMenu(): void {
    this.menuIsOpen = !this.menuIsOpen;
  }

  closeMenu(): void {
    this.menuIsOpen = false;
  }

  ask(): void {
    this.menuIsOpen = false;
    this.isAsking = true;
  }

  keep(): void {
    this.isAsking = false;
  }

  /** Stops the agent and discards the work, then goes back to the board. */
  async confirm(): Promise<void> {
    try {
      await this.api.removeWork(this.workId);
      this.keep();
      this.router.go('/');
    } catch {
      // The server refused or is out of reach: the work stays, and so does its page.
      this.keep();
    }
  }
}
