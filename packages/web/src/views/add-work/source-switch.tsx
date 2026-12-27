import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon, type IconName } from '../../components/icon/icon';
import type { WorkSourceChoice } from '../../stores/add-work/add-work-store';

const SOURCES: { id: WorkSourceChoice; label: string; icon: IconName }[] = [
  { id: 'issue', label: 'GitHub issue', icon: 'issue' },
  { id: 'described', label: 'Describe it', icon: 'message' },
];

/** The two ways to say what the work is: a GitHub issue, or the human's own words. */
export const SourceSwitch = observer(function SourceSwitch() {
  const { addWork } = useStores();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame; these are two buttons side by side.
    <div className="tf-seg" role="group" aria-label="Where the work comes from">
      {SOURCES.map((source) => (
        <button
          key={source.id}
          className={addWork.source === source.id ? 'tf-seg__opt is-on' : 'tf-seg__opt'}
          type="button"
          aria-pressed={addWork.source === source.id}
          onClick={() => addWork.choose(source.id)}
        >
          <Icon name={source.icon} size="sm" />
          {source.label}
        </button>
      ))}
    </div>
  );
});
