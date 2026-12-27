import type { IssuePreview } from '@t-flow/contract';
import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import { Icon } from '../../components/icon/icon';
import { Markdown } from '../../components/markdown/markdown';

const commentsOf = (count: number) =>
  count === 0 ? 'no comments' : `${count} ${count === 1 ? 'comment' : 'comments'}`;

/** The issue's link or number, and under it the issue as GitHub has it. */
export const IssueField = observer(function IssueField() {
  const { lookup } = useStores().addWork;
  return (
    <div className="tf-field">
      <label className="tf-field__label" htmlFor="add-work-issue">
        Issue link or number
      </label>
      <div className="tf-add__issue-row">
        <input
          className={
            lookup.problem ? 'tf-input tf-input--mono is-invalid' : 'tf-input tf-input--mono'
          }
          id="add-work-issue"
          autoComplete="off"
          // biome-ignore lint/a11y/noAutofocus: the form was opened to be written in.
          autoFocus
          value={lookup.typed}
          onChange={(event) => lookup.write(event.target.value)}
        />
        {lookup.preview && (
          <span className="tf-add__fetch">
            <Icon name="check" size="sm" />
            fetched
          </span>
        )}
      </div>
      {lookup.preview && <IssuePreviewView issue={lookup.preview} />}
      {lookup.problem && (
        <p className="tf-add__refusal" role="alert">
          {lookup.problem}
        </p>
      )}
    </div>
  );
});

/** The issue as fetched from GitHub: its title, where it is, its labels and its body. */
function IssuePreviewView({ issue }: { issue: IssuePreview }) {
  return (
    <section className="tf-issue" aria-label="The issue">
      <div className="tf-issue__head">
        <h3 className="tf-issue__title">{issue.title}</h3>
        <a className="tf-ref" href={issue.url} target="_blank" rel="noreferrer">
          <span>Open on GitHub</span>
          <Icon name="external" size="xs" />
        </a>
        <p className="tf-issue__meta">
          <span className="tf-ref">
            <Icon name="issue" />
            {issue.repository}#{issue.number}
          </span>
          <span className={issue.state === 'open' ? 'tf-tag tf-tag--ok' : 'tf-tag'}>
            {issue.state === 'open' ? 'Open' : 'Closed'}
          </span>
          {issue.labels.map((label) => (
            <span className="tf-label" key={label}>
              {label}
            </span>
          ))}
          <span>{commentsOf(issue.comments)}</span>
        </p>
      </div>
      {issue.body.trim() !== '' && <Markdown text={issue.body} small className="tf-issue__body" />}
    </section>
  );
}
