/** A block of code in Markdown, whose fences stand at the margin. One further in is part of a flow. */
const FENCED = /^```[^\n]*\n([\s\S]*?)^```/gm;
const BEGINS = /^flows:/m;

/**
 * What Claude answered when it was asked for a flow. It is asked for the YAML alone, and may put it
 * in a block of code, or say something around it, all the same.
 */
export class FlowAnswer {
  constructor(private readonly text: string) {}

  /** The part of the answer that is the flow, or the whole of it when no part looks like one. */
  get yaml(): string {
    const blocks = [...this.text.matchAll(FENCED)].map(([, inside]) => inside ?? '');
    const fenced = blocks.find((inside) => BEGINS.test(inside));
    if (fenced !== undefined) return fenced;
    const begins = this.text.search(BEGINS);
    return begins === -1 ? this.text : this.text.slice(begins);
  }
}
