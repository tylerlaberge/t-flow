import { observer } from 'mobx-react-lite';
import { type ChangeEvent, type FocusEvent, type KeyboardEvent, useId, useRef } from 'react';
import { Icon } from '../../../components/icon/icon';
import { WhatWentWrong } from '../../../components/went-wrong/what-went-wrong';
import { useWork } from '../work-context';

/**
 * The box to write to the agent, with the files to send and the controls that stop or hold it.
 * Enter sends, Shift and Enter make a new line.
 */
export const Composer = observer(function Composer() {
  const { composer } = useWork();
  const inputId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const text = composer.text;

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void composer.send();
  };

  const leave = (event: FocusEvent<HTMLTextAreaElement>) => {
    // With another window in front the cursor is still here, and blinks again when this one is back.
    if (document.activeElement !== event.currentTarget) composer.leave();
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
        {/* The box is as high as its text, which this holds a second time, unseen, in the same lines. */}
        <div
          className="tf-composer__fit"
          data-text={text || composer.placeholder}
          data-is-empty={text === '' || undefined}
        >
          <textarea
            className="tf-composer__input"
            id={inputId}
            rows={1}
            placeholder={composer.placeholder}
            disabled={composer.isDisabled}
            value={text}
            onChange={(event) => composer.write(event.target.value)}
            onKeyDown={sendOnEnter}
            onFocus={composer.enter}
            onBlur={leave}
          />
        </div>
        <WhatWentWrong of={composer.wentWrong} />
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
