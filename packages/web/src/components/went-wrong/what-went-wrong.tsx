import { observer } from 'mobx-react-lite';
import { useStores } from '../../app/app-context';
import type { WentWrong } from '../../stores/errors/went-wrong';
import { ErrorDetails } from './error-details';

/**
 * Why something that the human asked for was not done, in the place where they asked. What T-Flow did not
 * foresee has its details as well. Nothing is drawn while nothing went wrong.
 */
export const WhatWentWrong = observer(function WhatWentWrong({ of }: { of: WentWrong }) {
  const { errors } = useStores();
  const { reason, issues, details } = of;
  if (reason === null) return null;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a form's frame, and there is nothing to fill in.
    <div className="tf-wrong" role="group" aria-label="What went wrong">
      <div className="tf-wrong__reason" role="alert">
        <p>{reason}</p>
        {issues.length > 0 && (
          <ul>
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        )}
      </div>
      {details !== null && (
        <ErrorDetails
          details={details}
          isUnfolded={of.isUnfolded}
          onToggle={of.toggle}
          onCopy={() => errors.copy(reason, details)}
        />
      )}
    </div>
  );
});
