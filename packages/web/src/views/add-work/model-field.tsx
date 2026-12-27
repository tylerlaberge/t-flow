import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The model the work's agent will run with. The first line stands for picking none. */
export const ModelField = observer(function ModelField() {
  const { modelChoice } = useStores().addWork;
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-model">
        Model
      </label>
      <span className="tf-select">
        <select
          className="tf-input"
          id="add-work-model"
          value={modelChoice.picked}
          onChange={(event) => modelChoice.pick(event.target.value)}
        >
          {modelChoice.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="tf-select__mark">
          <Icon name="chevron-down" size="sm" />
        </span>
      </span>
      {modelChoice.about && <span className="tf-field__hint">{modelChoice.about}</span>}
    </div>
  );
});
