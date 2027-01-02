import type { MouseEvent as Press, RefObject } from 'react';
import { FlowMark } from '../../components/flow-mark/flow-mark';
import type { WorkReading } from '../../stores/works/work-reading';

interface RowFlowProps {
  reading: WorkReading;
  /** The link that is the row's title, and covers the row. */
  title: RefObject<HTMLAnchorElement | null>;
}

/**
 * The flow that a row's work follows. It lies over the link that covers the row, so that a pointer can rest on it,
 * and hands a press on to that link with the keys that were held: pressed anywhere, a row opens its work.
 */
export function RowFlow({ reading, title }: RowFlowProps) {
  const handOn = ({ nativeEvent }: Press) =>
    title.current?.dispatchEvent(new MouseEvent('click', nativeEvent));
  return <FlowMark name={reading.work.flow.name} inWords={reading.flowInWords} onPress={handOn} />;
}
