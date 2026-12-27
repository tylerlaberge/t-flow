import { Icon } from '../../components/icon/icon';
import { StepNode } from '../../components/node/step-node';
import { TurnTag } from '../../components/turn/turn-tag';
import type { GoesBack, StepRow } from '../../stores/flows/flows-view-store';

/** Where a request for changes at a step leads, as the last cell of its row. */
function GoesBackCell({ goesBack }: { goesBack: GoesBack }) {
  switch (goesBack.kind) {
    case 'no-gate':
      return <span className="tf-dim">no gate</span>;
    case 'cannot':
      return <span className="tf-dim">cannot go back</span>;
    case 'to':
      return (
        <span className="tf-back">
          <Icon name="return" size="sm" />
          back to <b>{goesBack.stage}</b>
        </span>
      );
    default:
      return goesBack satisfies never;
  }
}

/** A flow's steps, spelled out: its stage, who does it, what the agent is told, where changes return. */
export function StepsTable({ steps }: { steps: StepRow[] }) {
  return (
    <table className="tf-steps">
      <thead>
        <tr>
          <th>Stage</th>
          <th>Who</th>
          <th>Step</th>
          <th>What the agent is told, or what you judge</th>
          <th>If you request changes</th>
        </tr>
      </thead>
      <tbody>
        {steps.map((step) => (
          <tr key={step.key}>
            {step.stage && (
              <td className="tf-steps__stage" rowSpan={step.stage.steps}>
                {step.stage.name}
                <small>stage {step.stage.number}</small>
              </td>
            )}
            <td className="tf-steps__who">
              <span>
                <StepNode doer={step.doer} stateClass="" />
                <TurnTag label={step.who} tone={step.doer === 'agent' ? 'agent' : 'you'} />
              </span>
            </td>
            <td className="tf-steps__name">{step.name}</td>
            <td className={step.doer === 'human' ? 'tf-steps__guide is-gate' : 'tf-steps__guide'}>
              {step.guidance}
            </td>
            <td className="tf-steps__back">
              <GoesBackCell goesBack={step.goesBack} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
