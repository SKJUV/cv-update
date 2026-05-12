"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeFileName = sanitizeFileName;
exports.getFileExtension = getFileExtension;
exports.inferMediaKind = inferMediaKind;
exports.isSupportedMediaFile = isSupportedMediaFile;
exports.resolveAssetPath = resolveAssetPath;
exports.describeFile = describeFile;
const EXTENSION_MAP = {
    image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'],
    video: ['mp4', 'webm', 'mov', 'm4v'],
    audio: ['mp3', 'wav', 'ogg', 'm4a', 'aac'],
};
const ASSET_FOLDER = {
    image: 'images',
    video: 'videos',
    audio: 'audio',
};
function sanitizeFileName(fileName) {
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
function getFileExtension(fileName) {
    const cleanName = sanitizeFileName(fileName);
    const dotIndex = cleanName.lastIndexOf('.');
    if (dotIndex === -1) {
        return '';
    }
    return cleanName.slice(dotIndex + 1).toLowerCase();
}
function inferMediaKind(fileName) {
    const extension = getFileExtension(fileName);
    for (const kind of Object.keys(EXTENSION_MAP)) {
        if (EXTENSION_MAP[kind].includes(extension)) {
            return kind;
        }
    }
    return null;
}
function isSupportedMediaFile(fileName) {
    return inferMediaKind(fileName) !== null;
}
function resolveAssetPath(kind, fileName) {
    const safeName = sanitizeFileName(fileName);
    const folder = ASSET_FOLDER[kind];
    if (!safeName) {
        return `assets/${folder}`;
    }
    return `assets/${folder}/${safeName}`;
}
function describeFile(fileName) {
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
