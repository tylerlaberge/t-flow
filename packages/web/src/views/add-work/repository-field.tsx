import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository the work goes to, and a way to put another on the board. */
export const RepositoryField = observer(function RepositoryField() {
  const { addWork, addRepository } = useStores();
  const { repositoryChoice } = addWork;
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-repository">
        Repository
      </label>
      <div className="tf-add__repository">
        <span className="tf-select">
          <select
            className="tf-input"
            id="add-work-repository"
            value={repositoryChoice.repository?.id ?? ''}
            onChange={(event) => addWork.pickRepository(event.target.value)}
          >
            {repositoryChoice.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="tf-select__mark">
            <Icon name="chevron-down" size="sm" />
          </span>
        </span>
        <button className="tf-btn" type="button" onClick={() => addRepository.open()}>
          Add a repository…
        </button>
      </div>
    </div>
  );
});
