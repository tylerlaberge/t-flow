interface TurnTagProps {
  label: string;
  /** `agent`, `you`, `fail`, or `none` for work that is held. */
  tone: string;
}

/** The small tag that says whose turn it is: Agent, You, Failed, Queued. */
export function TurnTag({ label, tone }: TurnTagProps) {
  return <span className={`tf-turn tf-turn--${tone}`}>{label}</span>;
}
