import { makeAutoObservable } from 'mobx';
import type { Keyboard, KeyPress } from '../../services/browser/keyboard';
import type { Clock } from '../../services/time/clock';
import type { AddFlowStore } from '../add-flow/add-flow-store';
import type { AddRepositoryStore } from '../add-repository/add-repository-store';
import type { AddWorkStore } from '../add-work/add-work-store';
import type { AttentionStore } from '../attention/attention-store';
import type { BoardStore } from '../board/board-store';
import type { ErrorsStore } from '../errors/errors-store';
import type { RouterStore } from '../router/router-store';
import type { TrustStore } from '../trust/trust-store';
import type { WorkStore } from '../work/work-store';
import type { ShellStore } from './shell-store';

/** One line of the sheet of keys. */
export interface KeyLine {
  keys: string[];
  does: string;
}

/** The keys, as the sheet lists them. */
export const KEY_LINES: KeyLine[] = [
  { keys: ['N'], does: 'Next thing waiting' },
  { keys: ['A'], does: 'Add work' },
  { keys: ['G', 'B'], does: 'Go to the board' },
  { keys: ['G', 'F'], does: 'Go to Flows' },
  { keys: ['J', 'K'], does: 'Move along the rows of the board' },
  { keys: ['↵'], does: 'Open the row in focus' },
  {
    keys: ['1', '2', '3', '4'],
    does: 'Pick a tab of a piece of work, or an answer when the agent asks',
  },
  { keys: ['⌘↵'], does: 'Approve at a gate, or send the form that is open' },
  { keys: ['esc'], does: 'Interrupt the agent, or shut what is open' },
  { keys: ['?'], does: 'This sheet' },
];

/** How long G waits for the key that says where to go. */
const GO_WAITS = 1500;

interface ShortcutStores {
  trust: Pick<TrustStore, 'isAsked'>;
  shell: Pick<ShellStore, 'keysAreOpen' | 'openKeys' | 'closeKeys'>;
  errors: Pick<ErrorsStore, 'isOpen' | 'close'>;
  router: Pick<RouterStore, 'route' | 'show'>;
  attention: Pick<AttentionStore, 'listIsOpen' | 'closeList' | 'openNext'>;
  addWork: Pick<AddWorkStore, 'isOpen' | 'open' | 'close' | 'start'>;
  addRepository: Pick<AddRepositoryStore, 'isOpen' | 'close' | 'send'>;
  addFlow: Pick<AddFlowStore, 'isOpen' | 'close' | 'goOn'>;
  board: Pick<BoardStore, 'moveCursor'>;
  /** The piece of work that is open, when one is. */
  openWork: () => WorkStore | null;
}

/**
 * The keyboard shortcuts: a key anywhere on the page, turned into what it does. A key typed
 * into a box is only a letter, and while a dialog is open only the keys that end it work. No key
 * ends the question whether the repository is trusted, so while it is asked none does anything.
 */
export class ShortcutsStore {
  /** True just after G, while the next key says where to go. */
  private isGoing = false;
  private stopWaiting: (() => void) | null = null;
  private stop: (() => void) | null = null;

  constructor(
    private readonly keyboard: Pick<Keyboard, 'onPress'>,
    private readonly clock: Pick<Clock, 'after'>,
    private readonly stores: ShortcutStores,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stop = this.keyboard.onPress(this.press);
  }

  dispose(): void {
    this.stop?.();
    this.stop = null;
  }

  /** Takes a key. Answers true when the key did something. */
  press = (press: KeyPress): boolean => {
    if (this.stores.trust.isAsked) return false;
    if (press.key === 'Escape') return this.escape();
    if (press.withCommand) return press.key === 'Enter' && this.commandEnter();
    if (press.typing || this.dialogIsOpen) return false;
    if (this.isGoing) return this.goTo(press.key.toLowerCase());
    return this.plainKey(press.key);
  };

  private get work(): WorkStore | null {
    return this.stores.openWork();
  }

  private get dialogIsOpen(): boolean {
    const { shell, errors, addWork, addRepository, addFlow } = this.stores;
    if (shell.keysAreOpen || errors.isOpen) return true;
    if (addWork.isOpen || addRepository.isOpen || addFlow.isOpen) return true;
    return this.work?.discard.isAsking ?? false;
  }

  /** Escape shuts whatever is open, innermost first. With nothing open it interrupts the agent. */
  private escape(): boolean {
    const { shell, errors, addWork, addRepository, addFlow, attention } = this.stores;
    const work = this.work;
    if (work?.discard.isAsking) work.discard.keep();
    else if (work?.discard.menuIsOpen) work.discard.closeMenu();
    else if (shell.keysAreOpen) shell.closeKeys();
    else if (errors.isOpen) errors.close();
    else if (addRepository.isOpen) addRepository.close();
    else if (addWork.isOpen) addWork.close();
    else if (addFlow.isOpen) addFlow.close();
    else if (attention.listIsOpen) attention.closeList();
    else if (work?.composer.canInterrupt) void work.composer.interrupt();
    else return false;
    return true;
  }

  /** Command and Enter send the form that is open, or decide at the open gate. */
  private commandEnter(): boolean {
    if (this.stores.addRepository.isOpen) {
      this.stores.addRepository.send();
      return true;
    }
    if (this.stores.addWork.isOpen) {
      void this.stores.addWork.start();
      return true;
    }
    if (this.stores.addFlow.isOpen) {
      this.stores.addFlow.goOn();
      return true;
    }
    const work = this.work;
    if (!work || this.dialogIsOpen) return false;
    // Where there is one pane, the first press brings a decision that is behind another tab into view.
    if (work.gate.isOpen && work.pane.hides('handoff')) {
      work.pane.pickTab('handoff');
      return true;
    }
    return work.gate.commandEnter();
  }

  private plainKey(key: string): boolean {
    const { shell, attention, addWork, board, router } = this.stores;
    switch (key.toLowerCase()) {
      case '?':
        shell.openKeys();
        return true;
      case 'a':
        addWork.open();
        return true;
      case 'n':
        attention.openNext();
        return true;
      case 'g':
        this.awaitWhere();
        return true;
      case 'j':
      case 'k':
        if (router.route.view !== 'board') return false;
        board.moveCursor(key.toLowerCase() === 'j' ? 1 : -1);
        return true;
      default:
        return this.digit(key);
    }
  }

  /** A number answers the agent's question while that can be seen, or else picks a tab of the open work. */
  private digit(key: string): boolean {
    const work = this.work;
    const place = Number(key);
    if (!work || !Number.isInteger(place) || place < 1) return false;
    const options = work.reading?.work.question?.options ?? [];
    const option = options[place - 1];
    if (options.length > 0 && !work.pane.hides('session')) {
      if (option) void work.answer(option.label);
      return option !== undefined;
    }
    return work.pane.pickTabAt(place);
  }

  private awaitWhere(): void {
    this.isGoing = true;
    this.stopWaiting?.();
    this.stopWaiting = this.clock.after(GO_WAITS, this.stopGoing);
  }

  private stopGoing = (): void => {
    this.isGoing = false;
    this.stopWaiting?.();
    this.stopWaiting = null;
  };

  private goTo(key: string): boolean {
    this.stopGoing();
    if (key === 'f') this.stores.router.show({ view: 'flows' });
    else if (key === 'b') this.stores.router.show({ view: 'board' });
    else return false;
    return true;
  }
}
