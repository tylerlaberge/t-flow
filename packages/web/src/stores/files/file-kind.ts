/** How a file is shown: played, drawn, read as text, or only offered for download. */
export type FileKind = 'recording' | 'picture' | 'text' | 'other';

const TEXT_TYPES = ['application/json', 'application/sql', 'application/xml', 'application/yaml'];

/** Endings of files that are text whatever a server calls them: logs, notes, queries, code. */
const TEXT_ENDINGS = ['log', 'txt', 'md', 'sql', 'json', 'yaml', 'yml', 'csv', 'diff', 'patch'];

export function fileKind(file: { mediaType: string; name: string }): FileKind {
  if (file.mediaType.startsWith('video/')) return 'recording';
  if (file.mediaType.startsWith('image/')) return 'picture';
  const ending = file.name.split('.').at(-1)?.toLowerCase() ?? '';
  const isText =
    file.mediaType.startsWith('text/') ||
    TEXT_TYPES.includes(file.mediaType) ||
    TEXT_ENDINGS.includes(ending);
  return isText ? 'text' : 'other';
}

/** The icon that stands for a kind of file. */
export function fileIcon(kind: FileKind): 'video' | 'image' | 'file' {
  switch (kind) {
    case 'recording':
      return 'video';
    case 'picture':
      return 'image';
    case 'text':
    case 'other':
      return 'file';
    default:
      return kind satisfies never;
  }
}
