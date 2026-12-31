import { makeAutoObservable, reaction } from 'mobx';
import { SIDE_TABS, type SideTab, WORK_TABS, type WorkTab } from '../router/route';
import type { RouterStore } from '../router/router-store';
import type { ComposerStore } from '../session/composer-store';
import type { RoomStore } from '../shell/room-store';
import type { WorkReading } from '../works/work-reading';
import type { AttachmentsStore } from './attachments-store';
import type { GateStore } from './gate-store';
import { type HandoffView, noticeOf } from './handoff-view';
import type { PastStore } from './past-store';

const TAB_LABELS: Record<WorkTab, string> = {
  session: 'Session',
  handoff: 'Handoff',
  attachments: 'Attachments',
  details: 'Details',
  history: 'History',
};

/** A tab of a piece of work, as its button shows it. */
export interface TabButton {
  id: WorkTab;
  label: string;
  /** A count beside the label, when there is something to count. */
  count: number | null;
  isSelected: boolean;
  /** True for the tab where something waits on the human: it is drawn in amber. */
  isYours: boolean;
}

interface PaneParts {
  gate: Pick<GateStore, 'said' | 'isOpen' | 'mode' | 'note'>;
  past: Pick<PastStore, 'findHandoff' | 'lastHandoff'>;
  files: Pick<AttachmentsStore, 'pick'>;
  composer: Pick<ComposerStore, 'isInHand' | 'hasDraft'>;
}

/**
 * The side pane of a piece of work: which of its four tabs shows, and what the Handoff tab
 * shows. The tab is the one the address names, or else the one that fits where the work stands.
 *
 * Where the window has room for one pane, the session is a tab before those four, and what is open is
 * the only one to be seen. The other pane stays as it is behind it, so nothing in either is lost.
 */
export class SidePaneStore {
  /** A handoff of the past the human opened from the history or the session. */
  private pinnedHandoff: string | null = null;
  /** The tab that the human had picked before they picked the session: it is back once both have room. */
  private pickedBefore: SideTab | null = null;
  /** True while the session keeps the room for what the human writes there, though another tab would have it. */
  private isKeptForWriting = false;
  private stops: (() => void)[] = [];

  constructor(
    private readonly router: Pick<RouterStore, 'workTab' | 'pickTab' | 'visits'>,
    private readonly room: Pick<RoomStore, 'hasOnePane'>,
    private readonly parts: PaneParts,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /**
   * Two things would put another pane before the human in the middle of a message to the agent: a window that
   * is made narrow, and a step that comes to be theirs. It stays, until they pick a tab or a link to the work.
   */
  mount(): void {
    const { composer, gate } = this.parts;
    this.stops = [
      reaction(
        () => this.room.hasOnePane,
        (hasOnePane) => this.keepForWriting(hasOnePane && composer.isInHand),
      ),
      reaction(
        () => this.isYourTurn,
        (isYourTurn) => isYourTurn && this.keepForWriting(this.isAboutToWrite),
      ),
      reaction(
        () => this.router.visits,
        () => this.keepForWriting(false),
      ),
      reaction(
        () => `${gate.mode} ${gate.note}`,
        () => !this.room.hasOnePane && this.router.workTab === 'session' && this.forgetSession(),
      ),
    ];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  /** The tab that is open. */
  get tab(): WorkTab {
    if (!this.room.hasOnePane) return this.sideTab;
    if (this.isKeptForWriting) return 'session';
    return this.router.workTab ?? (this.isYourTurn ? 'handoff' : 'session');
  }

  /**
   * The tab of the side pane, in view or behind the session: the one the address names, or else the one
   * that fits, which is Handoff at a gate and Details otherwise.
   */
  get sideTab(): SideTab {
    const fitting = this.isYourTurn ? 'handoff' : 'details';
    const named = this.router.workTab;
    return (named === 'session' ? this.pickedBefore : named) ?? fitting;
  }

  /** The one pane that is in view. `null`: there is room for both. */
  get front(): 'session' | 'side' | null {
    if (!this.room.hasOnePane) return null;
    return this.tab === 'session' ? 'session' : 'side';
  }

  /** True while there is room for one pane, and this tab is not the one that has it. */
  hides(tab: WorkTab): boolean {
    return this.room.hasOnePane && this.tab !== tab;
  }

  get tabs(): TabButton[] {
    const work = this.read()?.work;
    const files = work?.attachments ?? 0;
    return this.shownTabs.map((id) => ({
      id,
      label: TAB_LABELS[id],
      count: id === 'attachments' && files > 0 ? files : null,
      isSelected: id === this.tab,
      isYours:
        (id === 'handoff' && this.isYourTurn) || (id === 'session' && work?.state === 'asking'),
    }));
  }

  /** The pane is wide when there is something to read, and narrow when it only informs. */
  get isForReading(): boolean {
    return this.sideTab === 'handoff' || this.sideTab === 'attachments';
  }

  /** Picks a tab, and keeps it in the address so a reload opens it again. */
  pickTab(tab: WorkTab): void {
    if (tab === 'handoff' && this.tab !== 'handoff') this.pinnedHandoff = null;
    this.open(tab);
  }

  /** Picks a tab of the side pane by its place, from 1: the number keys. */
  pickTabAt(place: number): boolean {
    const tab = SIDE_TABS[place - 1];
    if (!tab) return false;
    this.pickTab(tab);
    return true;
  }

  /** Moves to the tab beside the open one, coming round at the ends: the arrow keys. */
  stepTab(by: 1 | -1): void {
    const tabs = this.shownTabs;
    const next = tabs[(tabs.indexOf(this.tab) + by + tabs.length) % tabs.length];
    if (next) this.pickTab(next);
  }

  /** Puts the session in view, for something that leads into it. */
  showSession(): void {
    if (this.room.hasOnePane) this.pickTab('session');
  }

  /** Opens a handoff in the Handoff tab: from the history, or from its card in the session. */
  showHandoff(handoffId: string): void {
    this.pinnedHandoff = handoffId;
    this.open('handoff');
  }

  /** Back from a handoff of the past to what the tab shows by itself. */
  unpinHandoff(): void {
    this.pinnedHandoff = null;
  }

  /** Opens a file in the Attachments tab. */
  showFile(fileId: string): void {
    this.parts.files.pick(fileId);
    this.pickTab('attachments');
  }

  /** What the Handoff tab shows: a decision just made, a handoff of the past, the open gate, or why none. */
  get handoffView(): HandoffView | null {
    const reading = this.read();
    if (!reading) return null;
    const { gate, past } = this.parts;
    const open = reading.work.handoff;
    if (gate.said) return { kind: 'decided', outcome: gate.said };
    const pinned = this.pinnedHandoff ? past.findHandoff(this.pinnedHandoff) : null;
    if (pinned && pinned.id !== open?.id) {
      return { kind: 'earlier', handoff: pinned, gateIsOpen: gate.isOpen };
    }
    if (open && reading.hasHandoffToJudge) return { kind: 'gate', handoff: open };
    if (reading.isHumansOwnStep) return { kind: 'own-step' };
    return { kind: 'nothing', notice: noticeOf(reading), last: past.lastHandoff };
  }

  /** True while the work stands at a step of the human's. */
  private get isYourTurn(): boolean {
    return this.read()?.work.state === 'waiting';
  }

  /**
   * True where the session was the pane in view until the step came to be the human's, with something written in
   * the box, or only the cursor in it where the session was kept for that. Another tab that is in view stays,
   * whatever the human left in the box behind it.
   */
  private get isAboutToWrite(): boolean {
    const { composer } = this.parts;
    if (this.isKeptForWriting) return composer.hasDraft || composer.isInHand;
    return composer.hasDraft && (this.router.workTab ?? 'session') === 'session';
  }

  private get shownTabs(): readonly WorkTab[] {
    return this.room.hasOnePane ? WORK_TABS : SIDE_TABS;
  }

  private open(tab: WorkTab): void {
    const named = this.router.workTab;
    if (tab === 'session' && named !== 'session') this.pickedBefore = named;
    this.isKeptForWriting = false;
    this.router.pickTab(tab);
  }

  /**
   * The session that was picked in a narrow window is in front again once the window is narrow again. Not over a
   * decision that the human turned to meanwhile, in the tab beside it: the address names the session no longer.
   */
  private forgetSession(): void {
    this.router.pickTab(this.pickedBefore);
    this.pickedBefore = null;
  }

  private keepForWriting(isKept: boolean): void {
    this.isKeptForWriting = isKept;
  }
}
