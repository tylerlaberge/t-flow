import { makeAutoObservable } from 'mobx';
import { WORK_TABS, type WorkTab } from '../router/route';
import type { RouterStore } from '../router/router-store';
import type { WorkReading } from '../works/work-reading';
import type { AttachmentsStore } from './attachments-store';
import type { GateStore } from './gate-store';
import { type HandoffView, noticeOf } from './handoff-view';
import type { PastStore } from './past-store';

const TAB_LABELS: Record<WorkTab, string> = {
  handoff: 'Handoff',
  attachments: 'Attachments',
  details: 'Details',
  history: 'History',
};

/** A tab of the side pane, as its button shows it. */
export interface TabButton {
  id: WorkTab;
  label: string;
  /** A count beside the label, when there is something to count. */
  count: number | null;
  isSelected: boolean;
  /** True for the Handoff tab while a gate is open: it is drawn in amber. */
  isYours: boolean;
}

interface PaneParts {
  gate: Pick<GateStore, 'said' | 'isOpen'>;
  past: Pick<PastStore, 'findHandoff' | 'lastHandoff'>;
  files: Pick<AttachmentsStore, 'pick'>;
}

/**
 * The side pane of a piece of work: which of its four tabs shows, and what the Handoff tab
 * shows. The tab is the one the address names, or else the one that fits where the work stands.
 */
export class SidePaneStore {
  /** A handoff of the past the human opened from the history or the session. */
  private pinnedHandoff: string | null = null;

  constructor(
    private readonly router: Pick<RouterStore, 'workTab' | 'pickTab'>,
    private readonly parts: PaneParts,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  /** The tab the address names, or else the one that fits: Handoff at a gate, Details otherwise. */
  get tab(): WorkTab {
    const fitting = this.read()?.work.state === 'waiting' ? 'handoff' : 'details';
    return this.router.workTab ?? fitting;
  }

  get tabs(): TabButton[] {
    const work = this.read()?.work;
    const files = work?.attachments ?? 0;
    return WORK_TABS.map((id) => ({
      id,
      label: TAB_LABELS[id],
      count: id === 'attachments' && files > 0 ? files : null,
      isSelected: id === this.tab,
      isYours: id === 'handoff' && work?.state === 'waiting',
    }));
  }

  /** The pane is wide when there is something to read, and narrow when it only informs. */
  get isForReading(): boolean {
    return this.tab === 'handoff' || this.tab === 'attachments';
  }

  /** Picks a tab, and keeps it in the address so a reload opens it again. */
  pickTab(tab: WorkTab): void {
    if (tab === 'handoff' && this.tab !== 'handoff') this.pinnedHandoff = null;
    this.router.pickTab(tab);
  }

  /** Picks a tab by its place, from 1: the number keys. */
  pickTabAt(place: number): boolean {
    const tab = WORK_TABS[place - 1];
    if (!tab) return false;
    this.pickTab(tab);
    return true;
  }

  /** Moves to the tab beside the open one, coming round at the ends: the arrow keys. */
  stepTab(by: 1 | -1): void {
    const at = WORK_TABS.indexOf(this.tab);
    const next = WORK_TABS[(at + by + WORK_TABS.length) % WORK_TABS.length];
    if (next) this.pickTab(next);
  }

  /** Opens a handoff in the Handoff tab: from the history, or from its card in the session. */
  showHandoff(handoffId: string): void {
    this.pinnedHandoff = handoffId;
    this.router.pickTab('handoff');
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
}
