import type { AskedCall, Excerpt } from '@t-flow/contract';

/** One text that a permission shows under its call: what would be written, taken out, or passed on. */
export interface AskedText {
  label: string;
  text: string;
  /** How much of it is not shown. `null`: all of it is. */
  note: string | null;
  tone: 'added' | 'removed' | 'plain';
}

/** Something Claude Code says of why it asks. */
export interface AskedReason {
  label: string;
  text: string;
}

const inWords = (count: number) => count.toLocaleString('en-US');
const counted = (count: number, thing: string) =>
  `${inWords(count)} ${count === 1 ? thing : `${thing}s`}`;

/**
 * How much there is to read, so that what is below the fold does not go unnoticed. The lines alone
 * would not tell: a whole script fits on one.
 */
function sizeOf({ text, more }: Excerpt): string {
  if (text === '') return 'nothing';
  const lines = text.replace(/\n$/, '').split('\n').length;
  const characters = text.length + more;
  return [
    `${more > 0 ? 'more than ' : ''}${counted(lines, 'line')}`,
    counted(characters, 'character'),
  ].join(', ');
}

function written(verb: string, excerpt: Excerpt, tone: AskedText['tone']): AskedText {
  const { text, more } = excerpt;
  const note =
    more === 0
      ? null
      : `These are the first ${inWords(text.length)} characters. ${inWords(more)} more are not shown.`;
  return { label: `${verb} ${sizeOf(excerpt)}`, text, note, tone };
}

/** What a person reads under the call before they allow it. With the call, it is all there is. */
export function askedTexts({ removes, adds, rest }: AskedCall): AskedText[] {
  return [
    ...(removes ? [written('Replaces', removes, 'removed')] : []),
    ...(adds ? [written(removes ? 'With' : 'Writes', adds, 'added')] : []),
    ...(rest ? [{ label: 'Called with', text: rest, note: null, tone: 'plain' } as const] : []),
  ];
}

/** Why Claude Code asks and does not decide by itself, as far as it says. */
export function whyAsked({ reason, blockedPath }: AskedCall): AskedReason[] {
  return [
    ...(reason ? [{ label: 'Claude Code asks because', text: reason }] : []),
    ...(blockedPath ? [{ label: 'It is about the path', text: blockedPath }] : []),
  ];
}
