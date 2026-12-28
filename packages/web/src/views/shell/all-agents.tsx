import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** Pause all and Resume all, each there while there is anything for it to do. */
export const AllAgents = observer(function AllAgents() {
  const { allAgents } = useStores();
  const { pauses, resumes, canAct } = allAgents;
  if (pauses === null && resumes === null) return null;
  const both = pauses !== null && resumes !== null;
  return (
    <span className={both ? 'tf-allagents is-both' : 'tf-allagents'}>
      {resumes !== null && (
        <button
          className="tf-btn tf-btn--sm"
          type="button"
          title={resumes}
          disabled={!canAct}
          onClick={allAgents.resume}
        >
          <Icon name="play" size="sm" />
          <span className="tf-allagents__word">Resume all</span>
        </button>
      )}
      {pauses !== null && (
        <button
          className="tf-btn tf-btn--sm"
          type="button"
          title={pauses}
          disabled={!canAct}
          onClick={allAgents.pause}
        >
          <Icon name="pause" size="sm" />
          <span className="tf-allagents__word">Pause all</span>
        </button>
      )}
    </span>
  );
});
