export type MediaKind = 'image' | 'video' | 'audio';

const EXTENSION_MAP: Record<MediaKind, string[]> = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
  video: ['mp4', 'webm', 'mov', 'm4v'],
  audio: ['mp3', 'wav', 'ogg', 'm4a', 'aac'],
};

const ASSET_FOLDER: Record<MediaKind, string> = {
  image: 'images',
  video: 'videos',
  audio: 'audio',
};

export interface FileDescriptor {
  fileName: string;
  kind: MediaKind;
  extension: string;
  path: string;
}

export function sanitizeFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    ?.replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-\./g, '.')
    .toLowerCase() || '';
}

export function getFileExtension(fileName: string): string {
  const cleanName = sanitizeFileName(fileName);
  const dotIndex = cleanName.lastIndexOf('.');

  if (dotIndex === -1) {
    return '';
  }

  return cleanName.slice(dotIndex + 1).toLowerCase();
}

export function inferMediaKind(fileName: string): MediaKind | null {
  const extension = getFileExtension(fileName);

  for (const kind of Object.keys(EXTENSION_MAP) as MediaKind[]) {
    if (EXTENSION_MAP[kind].includes(extension)) {
      return kind;
    }
  }

  return null;
}

export function isSupportedMediaFile(fileName: string): boolean {
  return inferMediaKind(fileName) !== null;
}

export function resolveAssetPath(kind: MediaKind, fileName: string): string {
  const safeName = sanitizeFileName(fileName);
  const folder = ASSET_FOLDER[kind];

  if (!safeName) {
    return `assets/${folder}`;
  }

  return `assets/${folder}/${safeName}`;
}

export function describeFile(fileName: string): FileDescriptor | null {
  const kind = inferMediaKind(fileName);

  if (!kind) {
    return null;
  }

  const sanitized = sanitizeFileName(fileName);

  return {
    fileName: sanitized,
    kind,
    extension: getFileExtension(sanitized),
    path: resolveAssetPath(kind, sanitized),
  };
}