import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { AppLink } from '../../components/link/app-link';

interface NoFlowsProps {
  headingLevel: 1 | 2;
  /** The repository that no flow is for, where there are flows for others. */
  repository?: string | null;
}

/** Said in place of flows, on the board and on the Flows view, while there is none to follow. */
export const NoFlows = observer(function NoFlows({ headingLevel, repository }: NoFlowsProps) {
  const { addFlow } = useStores();
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <>
      <div className="tf-empty__lede">
        <Heading className="tf-empty__title">
          {repository ? `No flow for ${repository} yet.` : 'No flows yet.'}
        </Heading>
        <p className="tf-empty__text">
          {repository
            ? 'The flows you have are for other repositories. Describe one for here, or for every repository, and Claude writes it.'
            : 'A flow is the stages a piece of work goes through, and the gates where it waits for you. Describe one, and Claude writes it.'}
        </p>
      </div>
      <div className="tf-empty__actions">
        <button
          className="tf-btn tf-btn--chrome tf-btn--lg"
          type="button"
          disabled={!addFlow.canOpen}
          onClick={addFlow.open}
        >
          <Icon name="plus" size="lg" />
          Add a flow
        </button>
        {repository && (
          <AppLink className="tf-btn tf-btn--lg" href="/flows">
            See your flows
          </AppLink>
        )}
      </div>
    </>
  );
});
