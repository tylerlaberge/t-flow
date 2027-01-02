/** The icons of the design that the app draws. Each is a mask over the current text color. */
export type IconName =
  | 'agent'
  | 'arrow-left'
  | 'arrow-right'
  | 'arrow-up'
  | 'branch'
  | 'check'
  | 'chevron-down'
  | 'chevron-right'
  | 'clock'
  | 'copy'
  | 'cycle'
  | 'download'
  | 'edit'
  | 'external'
  | 'file'
  | 'flow'
  | 'folder'
  | 'image'
  | 'issue'
  | 'link'
  | 'lock'
  | 'message'
  | 'more'
  | 'offline'
  | 'paperclip'
  | 'pause'
  | 'play'
  | 'plus'
  | 'pr'
  | 'queue'
  | 'refresh'
  | 'return'
  | 'save'
  | 'search'
  | 'sidebar'
  | 'stop'
  | 'subagent'
  | 'terminal'
  | 'think'
  | 'todo'
  | 'trash'
  | 'upload'
  | 'video'
  | 'warning'
  | 'x';

interface IconProps {
  name: IconName;
  size?: 'xs' | 'sm' | 'lg' | 'xl' | '2xl';
  className?: string;
  /** What it stands for, where the words beside it do not say that: a screen reader reads it out. */
  label?: string;
}

/** An icon. It says nothing by itself unless it has a label: the words beside it, or its button's name, do. */
export function Icon({ name, size, className, label }: IconProps) {
  const classes = ['tf-icon', `tf-icon--${name}`, size ? `tf-icon--${size}` : '', className ?? ''];
  const drawn = classes.filter(Boolean).join(' ');
  return label === undefined ? (
    <i className={drawn} aria-hidden="true" />
  ) : (
    <i className={drawn} role="img" aria-label={label} />
  );
}
