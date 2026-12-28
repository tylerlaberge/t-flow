import type { Actor } from '@t-flow/contract';

interface StepNodeProps {
  /** Who does the step: a circle for the agent, a diamond for the human. */
  doer: Actor;
  /** The class that draws its state. Empty: a hollow outline. */
  stateClass: string;
  /** The node in words. With a name it is an image a screen reader hears; without, decoration. */
  name?: string;
  /** `xs` and `sm` inside a line of text, `md` and `xl` for a node standing alone. */
  size?: 'xs' | 'sm' | 'md' | 'xl';
}

/** A node of a timeline: its shape says who does the step, its fill and glyph say its state. */
export function StepNode({ doer, stateClass, name, size }: StepNodeProps) {
  const sized = size ? `tf-node--${size}` : '';
  const classes = ['tf-node', sized, `tf-node--${doer}`, stateClass].filter(Boolean).join(' ');
  if (name === undefined) return <i className={classes} aria-hidden="true" />;
  return <i className={classes} role="img" aria-label={name} title={name} />;
}
