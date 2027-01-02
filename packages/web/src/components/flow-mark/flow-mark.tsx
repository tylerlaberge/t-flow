import type { MouseEventHandler } from 'react';
import { Icon } from '../icon/icon';

interface FlowMarkProps {
  name: string;
  /** For a pointer resting on it, which finds all of a name there that is cut short. */
  inWords: string;
  /** What a press with any button does, where the flow lies over something to press. The keyboard has that itself. */
  onPress?: MouseEventHandler;
}

/** Which flow a piece of work follows. It looks the same wherever it stands, and whoever has the turn. */
export function FlowMark({ name, inWords, onPress }: FlowMarkProps) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it is no control, and only hands on a press that it would be in the way of.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard reaches what it lies over without it.
    <span className="tf-flowmark" title={inWords} onClick={onPress} onAuxClick={onPress}>
      <Icon name="flow" label="Flow" />
      <span className="tf-flowmark__name">{name}</span>
    </span>
  );
}
