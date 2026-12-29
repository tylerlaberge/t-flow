import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository a row's work is in. */
export const RepositoryMark = observer(function RepositoryMark({ id }: { id: string }) {
  const { repositories } = useStores();
  const repository = repositories.find(id);
  if (!repository) return null;
  return (
    <span className="tf-ref tf-row__repository" title={`Works in ${repository.directory}`}>
      <Icon name="folder" />
      <span>{repositories.labelOf(repository)}</span>
    </span>
  );
});
