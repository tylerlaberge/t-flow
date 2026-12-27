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
  | 'folder'
  | 'image'
  | 'issue'
  | 'lock'
  | 'merge'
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
}

/** An icon. It says nothing by itself: the words beside it, or its button's name, do. */
export function Icon({ name, size, className }: IconProps) {
  const classes = ['tf-icon', `tf-icon--${name}`, size ? `tf-icon--${size}` : '', className ?? ''];
  return <i className={classes.filter(Boolean).join(' ')} aria-hidden="true" />;
}
