import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The flows file: where it is, how to change a flow, and what is wrong with it when it is not valid. */
export const FlowsFile = observer(function FlowsFile() {
  const { flowsView } = useStores();
  const problem = flowsView.problem;
  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; this is a group of things to read. */}
      <div className="tf-config" role="group" aria-label="The flows file">
        <Icon name="file" size="xl" />
        <p className="tf-config__text">
          <span className="tf-config__path">{flowsView.file}</span>
          <br />
          {flowsView.isEmpty
            ? 'T-Flow writes this file when you add the first flow. You can also write it yourself.'
            : 'Edit this file to change a flow. T-Flow reads it again when you save. Work already on the board keeps the flow it started with.'}
        </p>
        {flowsView.count !== null && (
          <span className={flowsView.isEmpty ? 'tf-config__state is-empty' : 'tf-config__state'}>
            {!flowsView.isEmpty && <Icon name="check" size="sm" />}
            {flowsView.count}
          </span>
        )}
        <button
          className="tf-btn tf-btn--sm"
          type="button"
          disabled={flowsView.pathOnDisk === null}
          onClick={flowsView.copyPath}
        >
          <Icon name="copy" size="sm" />
          Copy path
        </button>
      </div>
      {problem && (
        <div className="tf-banner tf-banner--offline" role="alert">
          <Icon name="warning" className="tf-banner__icon" />
          <div className="tf-banner__body">
            <p>
              <span className="tf-banner__title">{problem.title}</span>
              {problem.message} {problem.until}
            </p>
            <ul>
              {problem.issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
});
