import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';

/** The repository a row's work is in, where that is another than the one the app was opened in. */
export const RepositoryMark = observer(function RepositoryMark({ id }: { id: string }) {
  const { here, repositories } = useStores();
  const elsewhere = here.elsewhere(id);
  if (!elsewhere) return null;
  return (
    <span className="tf-ref tf-row__repository" title={`Works in ${elsewhere.directory}`}>
      <Icon name="folder" />
      <span>{repositories.labelOf(elsewhere)}</span>
    </span>
  );
});
