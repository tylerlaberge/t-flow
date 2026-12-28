import type { ReactNode } from 'react';
import { Icon } from '../../../components/icon/icon';
import { TurnTag } from '../../../components/turn/turn-tag';
import { fileIcon } from '../../../stores/files/file-kind';
import type { FileCard } from '../../../stores/work/attachments-store';

/** The file itself, as its kind is best shown: played, drawn, read, or only named. */
function stageOf(file: FileCard): ReactNode {
  switch (file.kind) {
    case 'recording':
      return (
        <div className="tf-player__stage">
          {/* biome-ignore lint/a11y/useMediaCaption: a recording of the product on screen has no speech to caption. */}
          <video src={file.url} controls />
        </div>
      );
    case 'picture':
      return (
        <div className="tf-player__stage">
          <img src={file.url} alt={file.name} />
        </div>
      );
    case 'text':
      return (
        <div className="tf-player__stage tf-player__stage--text">
          <pre className="tf-term">{file.text ?? 'Reading the file…'}</pre>
        </div>
      );
    case 'other':
      return (
        <div className="tf-player__stage">
          <span className="tf-player__none">
            <Icon name={fileIcon(file.kind)} size="2xl" />
          </span>
        </div>
      );
    default:
      return file.kind satisfies never;
  }
}

/** The picked file, shown large, with its caption, who added it, and a way to download it. */
export function PickedFile({ file }: { file: FileCard }) {
  return (
    <figure className="tf-player">
      {stageOf(file)}
      <figcaption className="tf-player__caption">
        <span className="tf-player__name">{file.name}</span>
        <span className="tf-by">
          <TurnTag label={file.who} tone={file.who === 'Agent' ? 'agent' : 'you'} /> {file.where} ·{' '}
          {file.size}
        </span>
        {file.caption && <p className="tf-player__note">{file.caption}</p>}
        <a className="tf-btn tf-btn--sm tf-player__get" href={file.url} download={file.name}>
          <Icon name="download" size="sm" />
          Download
        </a>
      </figcaption>
    </figure>
  );
}
