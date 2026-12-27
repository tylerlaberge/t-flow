import { observer } from 'mobx-react-lite';
import { Fold } from '../../../../components/fold/fold';
import { Icon } from '../../../../components/icon/icon';
import { toolIcon, toolOutcome } from '../../../../stores/session/tool-look';
import type { ToolCall } from '../../../../stores/session/transcript';
import { useWork } from '../../work-context';
import { DiffView } from './diff-view';

/**
 * A tool call: one line, named for the tool and what it was called with, that opens to what it
 * printed, the diff it made, and the calls a subagent it started made inside it.
 */
export const ToolCallView = observer(function ToolCallView({ call }: { call: ToolCall }) {
  const { session } = useWork();
  const { entry, inside } = call;
  const outcome = toolOutcome(entry.state, entry.result);
  const classes = [
    'tf-tool',
    entry.state === 'running' ? 'is-running' : '',
    inside.length > 0 ? 'tf-tool--sub' : '',
  ];
  const isEmpty = !entry.diff && !entry.output && inside.length === 0;
  return (
    <Fold
      className={classes.filter(Boolean).join(' ')}
      summaryClassName="tf-tool__line"
      name={`${entry.tool} ${entry.title}`}
      isOpen={session.isOpen(entry.id)}
      onToggle={() => session.toggle(entry.id)}
      summary={
        <>
          <Icon name={toolIcon(entry.tool)} /> <span className="tf-tool__verb">{entry.tool}</span>{' '}
          <span className="tf-tool__arg">{entry.title}</span>{' '}
          <span className={`tf-tool__result ${outcome.tone}`.trim()}>{outcome.text}</span>
          <span className="tf-tool__time" />
          <Icon name="chevron-right" size="sm" className="tf-tool__chev" />
        </>
      }
    >
      <div className="tf-tool__body">
        {entry.diff && <DiffView path={entry.title} diff={entry.diff} />}
        {entry.output && <pre className="tf-term">{entry.output}</pre>}
        {inside.length > 0 && (
          <div className="tf-tools">
            {inside.map((inner) => (
              <ToolCallView key={inner.entry.id} call={inner} />
            ))}
          </div>
        )}
        {isEmpty && <pre className="tf-term is-dim">It printed nothing.</pre>}
      </div>
    </Fold>
  );
});
