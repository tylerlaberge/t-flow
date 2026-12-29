import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** Said in place of the board while T-Flow was never opened in a repository: there is nowhere to work. */
export const NoRepository = observer(function NoRepository() {
  const { addRepository } = useStores();
  return (
    <>
      <div className="tf-empty__lede">
        <h1 className="tf-empty__title">No repository yet.</h1>
        <p className="tf-empty__text">
          Every piece of work is done in a repository. Add one by its folder. Run{' '}
          <code>t-flow start</code> in a git repository, and it is on this board as well.
        </p>
      </div>
      <div className="tf-empty__actions">
        <button
          className="tf-btn tf-btn--chrome tf-btn--lg"
          type="button"
          onClick={() => addRepository.open()}
        >
          <Icon name="plus" size="lg" />
          Add a repository
        </button>
      </div>
    </>
  );
});
