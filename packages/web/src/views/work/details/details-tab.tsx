import { observer } from 'mobx-react-lite';
import { useId } from 'react';
import { Markdown } from '../../../components/markdown/markdown';
import { TurnTag } from '../../../components/turn/turn-tag';
import { TodoItems } from '../session/todo-strip';
import { useWork } from '../work-context';
import { FactRow } from './fact-row';

/** The Details tab: what the agent is on now, what the work is, its facts, and where its time went. */
export const DetailsTab = observer(function DetailsTab() {
  const { details, work, reading, session } = useWork();
  const nowId = useId();
  const workId = useId();
  const factsId = useId();
  const timeId = useId();
  if (!details || !work || !reading) return null;
  const todos = session.todos;
  return (
    <div className="tf-pane__body">
      <div className="tf-details">
        {details.now && (
          <section className="tf-now" aria-labelledby={nowId}>
            <h3 className="tf-caps tf-block__title" id={nowId}>
              Now
            </h3>
            <p className="tf-now__step">
              <TurnTag label={reading.turn.label} tone={reading.turn.tone} />
              {details.now.step}
              <span className="tf-clock">{details.now.clock}</span>
            </p>
            {todos && (
              <TodoItems
                todos={todos}
                name={`The agent's todo list: ${todos.done} of ${todos.total} done`}
              />
            )}
          </section>
        )}
        {details.hasWords && (
          <section aria-labelledby={workId}>
            <h3 className="tf-caps tf-block__title" id={workId}>
              The work
            </h3>
            <Markdown text={work.description} small />
            {work.note && <p className="tf-handoff__note">{work.note}</p>}
          </section>
        )}
        <section aria-labelledby={factsId}>
          <h3 className="tf-caps tf-block__title" id={factsId}>
            Facts
          </h3>
          <dl className="tf-facts">
            {details.facts.map((fact) => (
              <FactRow key={fact.name} fact={fact} />
            ))}
          </dl>
        </section>
        <section aria-labelledby={timeId}>
          <h3 className="tf-caps tf-block__title" id={timeId}>
            Time, this cycle
          </h3>
          <table className="tf-timing">
            <thead>
              <tr>
                <th>Stage</th>
                <th>Agent</th>
                <th>Waiting on you</th>
              </tr>
            </thead>
            <tbody>
              {details.times.map((time) => (
                <tr key={time.stage} className={time.isNow ? 'is-now' : undefined}>
                  <td>{time.stage}</td>
                  <td>{time.agent}</td>
                  <td>{time.waiting}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
});
