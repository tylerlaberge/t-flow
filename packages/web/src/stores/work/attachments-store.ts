import type { Attachment } from '@t-flow/contract';
import { makeAutoObservable, observable, reaction } from 'mobx';
import type { TFlowApi } from '../../services/api/t-flow-api';
import { type FileKind, fileKind } from '../files/file-kind';
import { fileSize } from '../files/file-size';
import type { LinkStore } from '../link/link-store';
import type { WorkReading } from '../works/work-reading';

/** Whose files the list shows. */
export type FileFilter = 'all' | 'agent' | 'you';

const FILTERS: Record<FileFilter, { label: string; keeps: (file: Attachment) => boolean }> = {
  all: { label: 'All', keeps: () => true },
  agent: { label: 'From the agent', keeps: (file) => file.by === 'agent' },
  you: { label: 'From you', keeps: (file) => file.by === 'you' },
};

/** The most text of a file that is read to show it in place. */
const MOST_TEXT = 512 * 1024;

/** One file of a piece of work, as the list and the large view show it. */
export interface FileCard {
  id: string;
  name: string;
  url: string;
  kind: FileKind;
  /** `LOG · 14 KB` */
  badge: string;
  size: string;
  /** Who added it: Agent or You. */
  who: 'Agent' | 'You';
  /** At which stage: "Develop · cycle 1", or "when adding the work". */
  where: string;
  caption: string | null;
  isPicked: boolean;
  /** Its text, for a file that is shown as text and has been read. */
  text: string | null;
}

/**
 * The files of a piece of work: what the human added and what the agent attached as proof.
 * One is picked and shown large. The list is read again whenever the work's count changes.
 */
export class AttachmentsStore {
  filter: FileFilter = 'all';
  /** The file the human picked. `null`: the app picks the newest recording. */
  pickedId: string | null = null;
  isAdding = false;
  private files: Attachment[] = [];
  private readonly texts = observable.map<string, string>();
  private stops: (() => void)[] = [];

  constructor(
    private readonly workId: string,
    private readonly api: Pick<TFlowApi, 'attachments' | 'attach' | 'attachmentText'>,
    private readonly link: Pick<LinkStore, 'whenLinked' | 'canAct'>,
    private readonly read: () => WorkReading | null,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  mount(): void {
    this.stops = [
      this.link.whenLinked(() => void this.load()),
      reaction(
        () => this.read()?.work.attachments,
        () => void this.load(),
      ),
      reaction(
        () => this.pickedFile,
        (file) => void this.readText(file),
        { fireImmediately: true },
      ),
    ];
  }

  dispose(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
  }

  get isEmpty(): boolean {
    return this.files.length === 0;
  }

  get canAdd(): boolean {
    return this.link.canAct && !this.isAdding;
  }

  /** All, From the agent, From you: each with how many files it keeps. */
  get filters(): { id: FileFilter; label: string; count: number; isOn: boolean }[] {
    const ids: FileFilter[] = ['all', 'agent', 'you'];
    return ids.map((id) => ({
      id,
      label: FILTERS[id].label,
      count: this.files.filter(FILTERS[id].keeps).length,
      isOn: id === this.filter,
    }));
  }

  /** The files the filter keeps, oldest first. */
  get shown(): FileCard[] {
    return this.files.filter(FILTERS[this.filter].keeps).map(this.card);
  }

  /** The file shown large. */
  get picked(): FileCard | null {
    return this.pickedFile ? this.card(this.pickedFile) : null;
  }

  show(filter: FileFilter): void {
    this.filter = filter;
  }

  pick(id: string): void {
    this.pickedId = id;
  }

  /** Adds files to the work, as the human's. */
  async add(files: File[]): Promise<void> {
    this.adding(true);
    try {
      for (const file of files) await this.api.attach(this.workId, file);
      await this.load();
    } catch {
      // The server refused or is out of reach: the list keeps showing what is there.
    } finally {
      this.adding(false);
    }
  }

  /** The picked file, or to begin with the newest recording, or else the newest file. */
  private get pickedFile(): Attachment | null {
    const picked = this.files.find((file) => file.id === this.pickedId);
    if (picked) return picked;
    const recordings = this.files.filter((file) => fileKind(file) === 'recording');
    return recordings.at(-1) ?? this.files.at(-1) ?? null;
  }

  private card = (file: Attachment): FileCard => {
    const kind = fileKind(file);
    const extension = file.name.includes('.') ? (file.name.split('.').at(-1) ?? '') : '';
    return {
      id: file.id,
      name: file.name,
      url: file.url,
      kind,
      badge: `${extension.toUpperCase()} · ${fileSize(file.size)}`,
      size: fileSize(file.size),
      who: file.by === 'agent' ? 'Agent' : 'You',
      where: file.stage === null ? 'when adding the work' : `${file.stage} · cycle ${file.cycle}`,
      caption: file.caption,
      isPicked: file.id === this.pickedFile?.id,
      text: this.texts.get(file.id) ?? null,
    };
  };

  private async load(): Promise<void> {
    try {
      this.take(await this.api.attachments(this.workId));
    } catch {
      // As above: what was read stays on the page.
    }
  }

  private take(files: Attachment[]): void {
    this.files = files;
  }

  private keepText(file: Attachment, text: string): void {
    this.texts.set(file.id, text);
  }

  private adding(isAdding: boolean): void {
    this.isAdding = isAdding;
  }

  /** Reads a picked text file once, so it can be shown as its text. */
  private async readText(file: Attachment | null): Promise<void> {
    if (!file || fileKind(file) !== 'text' || file.size > MOST_TEXT || this.texts.has(file.id))
      return;
    try {
      this.keepText(file, await this.api.attachmentText(file));
    } catch {
      // It stays a file to download.
    }
  }
}
