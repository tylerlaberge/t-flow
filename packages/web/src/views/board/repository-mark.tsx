import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository a row's work is in. One that is another than the app was opened in stands out. */
export const RepositoryMark = observer(function RepositoryMark({ id }: { id: string }) {
  const { here, repositories } = useStores();
  const repository = repositories.find(id);
  if (!repository) return null;
  const elsewhere = here.isElsewhere(id) ? ' tf-row__repository--elsewhere' : '';
  return (
    <span
      className={`tf-ref tf-row__repository${elsewhere}`}
      title={`Works in ${repository.directory}`}
    >
      <Icon name="folder" />
      <span>{repositories.labelOf(repository)}</span>
    </span>
  );
});
