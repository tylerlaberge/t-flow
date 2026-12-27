import { observer } from 'mobx-react-lite';
import { type ChangeEvent, type KeyboardEvent, useId, useLayoutEffect, useRef } from 'react';
import { Icon } from '../../../components/icon/icon';
import { useWork } from '../work-context';

/**
 * The box to write to the agent, with the files to send and the controls that stop or hold it.
 * Enter sends, Shift and Enter make a new line.
 */
export const Composer = observer(function Composer() {
  const { composer } = useWork();
  const inputId = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const text = composer.text;

  // The box grows with what is written in it, up to the height its style allows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `text` is what changed, not what is read.
  useLayoutEffect(() => {
    if (!input.current) return;
    input.current.style.height = 'auto';
    input.current.style.height = `${input.current.scrollHeight}px`;
  }, [text]);

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void composer.send();
  };

  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    void composer.attach([...(event.target.files ?? [])]);
    event.target.value = '';
  };

  return (
    <div className="tf-composer">
      <div className="tf-composer__box">
        <label className="tf-sr" htmlFor={inputId}>
          {composer.label}
        </label>
        {composer.files.length > 0 && (
          <ul className="tf-files tf-composer__files" aria-label="Files to send">
            {composer.files.map((file) => (
              <li className="tf-file" key={file.id}>
                <Icon name="paperclip" size="sm" />
                {file.name}
                <button
                  className="tf-file__x"
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => composer.takeOff(file)}
                >
                  <Icon name="x" size="xs" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <textarea
          className="tf-composer__input"
          id={inputId}
          ref={input}
          rows={1}
          placeholder={composer.placeholder}
          disabled={composer.isDisabled}
          value={text}
          onChange={(event) => composer.write(event.target.value)}
          onKeyDown={sendOnEnter}
        />
        {composer.refusal && <p className="tf-composer__refusal">{composer.refusal}</p>}
        <div className="tf-composer__bar">
          <button
            className="tf-btn tf-btn--sm tf-btn--icon tf-btn--quiet"
            type="button"
            aria-label="Attach a file"
            title="Attach a file"
            disabled={composer.isDisabled}
            onClick={() => picker.current?.click()}
          >
            <Icon name="paperclip" />
          </button>
          <input type="file" multiple hidden ref={picker} onChange={attach} />
          <span className="tf-composer__hint">
            <span className="tf-kbd">↵</span> {composer.sendLabel.toLowerCase()} ·{' '}
            <span className="tf-kbd">⇧↵</span> new line
          </span>
          <span className="tf-composer__spacer" />
          {composer.canInterrupt && (
            <button
              className="tf-btn tf-btn--sm tf-btn--outline-fail"
              type="button"
              title="Stop what it is doing now. It waits for your next message."
              disabled={composer.isDisabled}
              onClick={composer.interrupt}
            >
              <Icon name="stop" size="xs" />
              Interrupt <span className="tf-kbd">esc</span>
            </button>
          )}
          {composer.canPause && (
            <button
              className="tf-btn tf-btn--sm"
              type="button"
              title="Hold the agent. Frees its place for queued work."
              disabled={composer.isDisabled}
              onClick={composer.pause}
            >
              <Icon name="pause" size="sm" />
              Pause
            </button>
          )}
          {composer.canResume && (
            <button
              className="tf-btn tf-btn--sm"
              type="button"
              disabled={composer.isDisabled}
              onClick={composer.resume}
            >
              <Icon name="play" size="sm" />
              Resume
            </button>
          )}
          <button
            className="tf-btn tf-btn--sm tf-btn--chrome"
            type="button"
            disabled={composer.isDisabled}
            onClick={composer.send}
          >
            <Icon name="arrow-up" size="sm" />
            {composer.sendLabel}
          </button>
        </div>
      </div>
    </div>
  );
});
