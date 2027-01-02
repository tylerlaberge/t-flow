import type { MouseEvent as Press, RefObject } from 'react';
import { FlowMark } from '../../components/flow-mark/flow-mark';
import type { WorkReading } from '../../stores/works/work-reading';

interface RowFlowProps {
  reading: WorkReading;
  /** The link that is the row's title, and covers the row. */
  title: RefObject<HTMLAnchorElement | null>;
}

const MIDDLE_BUTTON = 1;

/**
 * The flow that a row's work follows. It lies over the link that covers the row, so that a pointer can rest on it,
 * and hands a press on to that link, with the button and the keys that were held: the browser opens it as it would
 * have. What it has on the menu for a link cannot be handed on, and is there beside the flow.
 */
export function RowFlow({ reading, title }: RowFlowProps) {
  const handOn = ({ button, nativeEvent }: Press) => {
    if (button > MIDDLE_BUTTON) return;
    title.current?.dispatchEvent(new MouseEvent('click', nativeEvent));
  };
  return <FlowMark name={reading.work.flow.name} inWords={reading.flowInWords} onPress={handOn} />;
}
