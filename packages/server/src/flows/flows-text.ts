import { isMap, isScalar, parseDocument, type YAMLMap } from 'yaml';
import { FLOWS_MANUAL } from './flows-manual.js';
import type { LoneFlow } from './lone-flow.js';

/**
 * The text of a flows file, and how a flow is put into it. The file is the developer's own: the
 * flow goes after the last one, and every word, comment and space that was there stays.
 */
export class FlowsText {
  /** `null`: there is no file. */
  constructor(private readonly text: string | null) {}

  /** The text with this flow in it, under this id. */
  with(id: string, flow: LoneFlow): string {
    const text = this.text ?? '';
    if (text.trim() === '') return this.begun(FLOWS_MANUAL, id, flow);
    const document = parseDocument(text);
    const { contents } = document;
    if (contents === null || (isScalar(contents) && contents.value === null)) {
      return this.begun(text, id, flow);
    }
    const flows: unknown = document.get('flows', true);
    if (isMap(flows) && flows.items.length > 0 && !flows.flow) {
      return this.after(flows, text, flow.under(id));
    }
    // `flows: {}`, or flows written in braces: there are no lines to put it after.
    const added = parseDocument(flow.under(id)).contents;
    if (isMap(flows) && flows.items.length > 0 && isMap(added)) flows.items.push(...added.items);
    else document.set('flows', added);
    return document.toString({ lineWidth: 0 });
  }

  /** A file that had only comments, or nothing: they stay above its first flow. */
  private begun(above: string, id: string, flow: LoneFlow): string {
    return `${above.trimEnd()}\n\nflows:\n${this.indented(flow.under(id), 2)}`;
  }

  /** Puts the lines of a flow below those of the last one, as far in as the others are. */
  private after(flows: YAMLMap, text: string, lines: string): string {
    const [start, , end] = flows.range ?? [text.length, text.length, text.length];
    const margin = start - (text.lastIndexOf('\n', start - 1) + 1);
    const before = text.slice(0, end).trimEnd();
    const rest = text.slice(end);
    return `${before}\n\n${this.indented(lines, margin)}${rest && `\n${rest}`}`;
  }

  /** Only `\n` begins a line here: a text may hold what other programs take for the end of one. */
  private indented(lines: string, by: number): string {
    return lines.replace(/(^|\n)(?=[^\n])/g, `$1${' '.repeat(by)}`);
  }
}
