import type { AskedCall } from '@t-flow/contract';
import { PlainText } from '../../../../components/plain-text/plain-text';
import { type AskedText, askedTexts, whyAsked } from '../../../../stores/session/asked-call';

const TONES: Record<AskedText['tone'], string> = {
  added: 'tf-asked__text is-add',
  removed: 'tf-asked__text is-del',
  plain: 'tf-asked__text',
};

/** What a permission would allow beyond the line that names it, and why Claude Code asks. */
export function AskedCallView({ call }: { call: AskedCall }) {
  return (
    <>
      {askedTexts(call).map(({ label, text, note, tone }) => (
        <figure key={label} className="tf-asked">
          <figcaption className="tf-caps">{label}</figcaption>
          {text !== '' && (
            <div className={TONES[tone]}>
              <PlainText text={text} />
            </div>
          )}
          {note && <p className="tf-asked__note">{note}</p>}
        </figure>
      ))}
      {whyAsked(call).map(({ label, text }) => (
        <p key={label} className="tf-asked__why">
          {label}: <PlainText text={text} />
        </p>
      ))}
    </>
  );
}
