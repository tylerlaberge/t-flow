import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The branch the work will get, in a box the human can rename it in, and where it starts from. */
export const BranchLine = observer(function BranchLine() {
  const { addWork } = useStores();
  return (
    <p className="tf-add__branch">
      <label className="tf-ref" htmlFor="add-work-branch">
        <Icon name="branch" />
        Branch
      </label>
      <input
        className="tf-input tf-input--mono"
        id="add-work-branch"
        autoComplete="off"
        spellCheck={false}
        placeholder="named from the title when the work starts"
        value={addWork.branch}
        onChange={(event) => addWork.writeBranch(event.target.value)}
      />
      <span>
        {addWork.baseBranch && (
          <>
            from <span className="tf-mono">{addWork.baseBranch}</span>,{' '}
          </>
        )}
        in a worktree of its own
      </span>
    </p>
  );
});
