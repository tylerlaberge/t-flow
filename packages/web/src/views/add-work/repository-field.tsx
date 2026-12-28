import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository the work goes to. With only one there is nothing to pick. */
export const RepositoryField = observer(function RepositoryField() {
  const { addWork } = useStores();
  const { repositoryChoice } = addWork;
  if (!repositoryChoice.isOffered) return null;
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-repository">
        Repository
      </label>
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
    </div>
  );
});
