import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository a row's work is in. Short of room, its owner gives way before its own name does. */
export const RepositoryMark = observer(function RepositoryMark({ id }: { id: string }) {
  const { repositories } = useStores();
  const repository = repositories.find(id);
  if (!repository) return null;
  const { owner, name } = repositories.labelPartsOf(repository);
  return (
    <span className="tf-ref tf-row__repository" title={`Works in ${repository.directory}`}>
      <Icon name="folder" />
      <span className="tf-row__repository-label">
        {owner && <span>{owner}</span>}
        <span>{name}</span>
      </span>
    </span>
  );
});
