import type { UsageLevel } from '../../stores/project/usage-level';

const TONES: Record<UsageLevel['tone'], string> = { plain: '', low: ' is-low', out: ' is-out' };

/** A small bar that fills as something is used up, with its name, its reading and small print. */
export function UsageMeter({ level }: { level: UsageLevel }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <meter> draws only its bar, and hides the words inside it.
    <span
      className={`tf-usage${TONES[level.tone]}`}
      role="meter"
      aria-label={level.name}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={level.percent}
      aria-valuetext={level.inWords}
      title={`${level.name}: ${level.inWords}`}
    >
      {level.label}{' '}
      <span className="tf-usage__bar">
        <i className="tf-usage__fill" style={{ width: `${level.percent}%` }} />
      </span>{' '}
      <b className="tf-usage__reading">{level.reading}</b>
      {level.small && ` ${level.small}`}
    </span>
  );
}
