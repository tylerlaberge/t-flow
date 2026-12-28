import type { EntryOf } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { Fold } from '../../../../components/fold/fold';
import { Icon } from '../../../../components/icon/icon';
import { Markdown } from '../../../../components/markdown/markdown';
import { StepNode } from '../../../../components/node/step-node';
import { PlainText } from '../../../../components/plain-text/plain-text';
import { timeOf, timeOfDay } from '../../../../stores/time/spans';
import { useWork } from '../../work-context';
import { AskedCallView } from './asked-call-view';

type QuestionEntryProps = { entry: EntryOf<'question'> };

/**
 * A question of the agent's, where it was asked. While it is open it is a card with its answers
 * as buttons. Once answered it folds to a one-line record that opens to what was asked.
 */
export const QuestionEntry = observer(function QuestionEntry({ entry }: QuestionEntryProps) {
  // An agent that stopped to wait for a reply asked nothing new: its last words are just above.
  if (entry.question.kind === 'reply') return null;
  return entry.answer === null ? <OpenQuestion entry={entry} /> : <Answered entry={entry} />;
});

const OpenQuestion = observer(function OpenQuestion({ entry }: QuestionEntryProps) {
  const work = useWork();
  const { question } = entry;
  const isPermission = question.kind === 'permission';
  const isTheOpenOne = work.work?.question?.id === question.id;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is a card in the log.
    <div
      className="tf-ask"
      role="group"
      aria-label={isPermission ? 'Permission' : 'The agent asks'}
    >
      <p className="tf-caps tf-ask__kicker">
        <StepNode doer="agent" stateClass="is-asking" size="sm" />
        {isPermission ? 'Permission' : 'The agent asks'}
      </p>
      {isPermission ? (
        <>
          <p className="tf-ask__title">Let the agent run this?</p>
          <p className="tf-ask__cmd">
            <PlainText text={question.question} />
          </p>
          {question.call && <AskedCallView call={question.call} />}
        </>
      ) : (
        <p className="tf-ask__title">{question.question}</p>
      )}
      {question.detail && <Markdown text={question.detail} small className="tf-ask__body" />}
      {question.options.length > 0 && (
        <div className="tf-ask__options">
          {question.options.map((option, place) => (
            <button
              key={option.label}
              className={place === 0 ? 'tf-btn tf-btn--you' : 'tf-btn tf-btn--outline-you'}
              type="button"
              title={option.description ?? undefined}
              disabled={!work.canAct || !isTheOpenOne}
              onClick={() => work.answer(option.label)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      <p className="tf-ask__hint">
        {isPermission
          ? 'Deny, and say what to do instead, in the box below.'
          : 'Or answer in your own words below.'}
        {question.options.map((option, place) => (
          <span key={option.label}>
            {' '}
            <span className="tf-kbd">{place + 1}</span>
          </span>
        ))}
        {question.options.length > 0 && ' pick an answer.'}
      </p>
    </div>
  );
});

const Answered = observer(function Answered({ entry }: QuestionEntryProps) {
  const { session } = useWork();
  const { question } = entry;
  return (
    <Fold
      className="tf-ask is-answered"
      summaryClassName="tf-ask__answered"
      isOpen={session.isOpen(entry.id)}
      onToggle={() => session.toggle(entry.id)}
      summary={
        <>
          <Icon name="check" size="sm" />
          <span>
            You answered: <b>{entry.answer}</b>
          </span>
          <span className="tf-dim">
            {question.kind === 'permission' ? 'a permission' : 'a question'} ·{' '}
            {timeOfDay(timeOf(entry.at))}
          </span>
        </>
      }
    >
      <p className="tf-ask__title">
        <PlainText text={question.question} />
      </p>
      {question.call && <AskedCallView call={question.call} />}
      {question.detail && <p className="tf-ask__detail">{question.detail}</p>}
    </Fold>
  );
});
