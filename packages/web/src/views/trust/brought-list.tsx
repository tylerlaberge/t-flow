import { observer } from 'mobx-react-lite';
import type { ReactNode } from 'react';
import { useStores } from '../../app/app-context';
import { PlainText } from '../../components/plain-text/plain-text';

/** What the repository brings: each thing that runs by itself with its command, as it is written. */
export const BroughtList = observer(function BroughtList() {
  const { trust } = useStores();
  const { brings, permissions } = trust;
  if (!brings) return null;
  return (
    <>
      {trust.bringsNoCommands && <p>It brings no hooks and no MCP servers.</p>}
      <Group name="Hooks">
        {brings.hooks.map(({ file, event, runs }) => (
          <Command key={`${file} ${event} ${runs}`} name={event} file={file} runs={runs} />
        ))}
      </Group>
      <Group name="MCP servers">
        {brings.mcpServers.map(({ file, name, runs }) => (
          <Command key={`${name} ${runs}`} name={name} file={file} runs={runs} />
        ))}
      </Group>
      <Group name="Could not be read">
        {brings.unreadable.map(({ file, why }) => (
          <li key={`${file} ${why}`} className="tf-trust__warning">
            <code>{file}</code>: {why}. Look at it yourself first.
          </li>
        ))}
      </Group>
      <Group name="Other Claude Code settings">
        {brings.otherSettings.map(({ file, names }) => (
          <li key={file}>
            <code>{file}</code> sets <PlainText text={names.join(', ')} />
          </li>
        ))}
      </Group>
      <Group name="T-Flow's settings">
        {permissions && (
          <li className={permissions.isWarning ? 'tf-trust__warning' : undefined}>
            <code>permissions {permissions.name}</code>: {permissions.inWords}
          </li>
        )}
        {brings.worktreesOutside && (
          <li>
            The agents' worktrees go outside the repository, in{' '}
            <PlainText text={brings.worktreesOutside} />
          </li>
        )}
      </Group>
    </>
  );
});

/** Things of one kind under their name. Of a kind there is nothing of, nothing is said. */
function Group({ name, children }: { name: string; children: ReactNode[] }) {
  if (children.flat().filter(Boolean).length === 0) return null;
  return (
    <section className="tf-trust__group">
      <h3 className="tf-caps">{name}</h3>
      <ul aria-label={name}>{children}</ul>
    </section>
  );
}

function Command({ name, file, runs }: { name: string; file: string; runs: string }) {
  return (
    <li>
      <p className="tf-trust__name">
        <b>
          <PlainText text={name} />
        </b>{' '}
        <code>{file}</code>
      </p>
      <p className="tf-ask__cmd">
        <PlainText text={runs} />
      </p>
    </li>
  );
}
