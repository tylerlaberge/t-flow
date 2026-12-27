import type { AnchorHTMLAttributes } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownProps {
  text: string;
  /** Smaller type, for a body that is not the main thing on its surface. */
  small?: boolean;
  className?: string;
}

/** A link an agent or an issue wrote: it opens beside the app, never in place of it. */
function OutsideLink(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a {...props} target="_blank" rel="noreferrer" />;
}

/**
 * Markdown, drawn: what an agent says, a handoff's summary, an issue's body. Markup written
 * into the text is shown as text and never run.
 */
export function Markdown({ text, small, className }: MarkdownProps) {
  const classes = ['tf-md', small ? 'tf-md--sm' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: OutsideLink }}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
