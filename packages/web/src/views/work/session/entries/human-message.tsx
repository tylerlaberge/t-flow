import type { EntryOf } from '@t-flow/contract';
import { Icon } from '../../../../components/icon/icon';
import { Markdown } from '../../../../components/markdown/markdown';
import { TurnTag } from '../../../../components/turn/turn-tag';
import { timeOf, timeOfDay } from '../../../../stores/time/spans';

/** A message of the human's, as the agent read it, with the files that went with it. */
export function HumanMessage({ entry }: { entry: EntryOf<'message'> }) {
  return (
    <article className="tf-msg tf-msg--you" aria-label="You">
      <p className="tf-msg__who">
        <TurnTag label="You" tone="you" />
        <span>{timeOfDay(timeOf(entry.at))}</span>
      </p>
      <Markdown text={entry.text} />
      {entry.attachments.length > 0 && (
        <ul className="tf-files tf-msg__files" aria-label="Files sent with it">
          {entry.attachments.map((file) => (
            <li className="tf-file" key={file.id}>
              <Icon name="paperclip" size="sm" />
              {file.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
