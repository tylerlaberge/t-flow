import {
  type AnchorHTMLAttributes,
  createContext,
  type ImgHTMLAttributes,
  useContext,
} from 'react';
import ReactMarkdown, { type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownProps {
  text: string;
  /** Smaller type, for a body that is not the main thing on its surface. */
  small?: boolean;
  className?: string;
}

/** Whether what is drawn is already inside a link. */
const InLink = createContext(false);

/** A link an agent or an issue wrote: it opens beside the app, never in place of it. */
function OutsideLink({
  node: _node,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & ExtraProps) {
  return (
    <a {...props} target="_blank" rel="noreferrer">
      <InLink value={true}>{children}</InLink>
    </a>
  );
}

/**
 * An image an agent or an issue wrote, as a link to it. Drawn as a picture, the browser would ask
 * its address for it unasked, and an address can carry out what the agent knows, or tell a
 * stranger that their issue is being read. One inside a link, as a badge is, is that link's text.
 */
function ImageAsLink({ src, alt }: ImgHTMLAttributes<HTMLImageElement>) {
  const isInLink = useContext(InLink);
  const name = alt || src || 'image';
  // An address of a kind no link may have has been taken away.
  if (isInLink || !src) return name;
  return <OutsideLink href={src}>{name}</OutsideLink>;
}

const COMPONENTS = { a: OutsideLink, img: ImageAsLink };

/**
 * Markdown, drawn: what an agent says, a handoff's summary, an issue's body. Markup written
 * into the text is shown as text and never run.
 */
export function Markdown({ text, small, className }: MarkdownProps) {
  const classes = ['tf-md', small ? 'tf-md--sm' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <div className={classes}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
