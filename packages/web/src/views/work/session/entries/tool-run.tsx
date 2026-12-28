import { observer } from 'mobx-react-lite';
import { Icon } from '../../../../components/icon/icon';
import type { TranscriptItem } from '../../../../stores/session/transcript';
import { useWork } from '../../work-context';
import { ToolCallView } from './tool-call-view';

type Run = Extract<TranscriptItem, { kind: 'calls' }>;

/** A run of tool calls. A long run that is over is one line, which opens to its calls. */
export const ToolRun = observer(function ToolRun({ run }: { run: Run }) {
  const { session } = useWork();
  if (run.folds) {
    return (
      <button className="tf-fold" type="button" onClick={() => session.unfold(run.id)}>
        <Icon name="chevron-right" size="sm" />
        <span>{run.summary}</span>
      </button>
    );
  }
  return (
    <div className="tf-tools">
      {run.calls.map((call) => (
        <ToolCallView key={call.entry.id} call={call} />
      ))}
    </div>
  );
});
