import assert from 'node:assert/strict';
import { describeFile, inferMediaKind, resolveAssetPath, sanitizeFileName } from '../src/utils/FileHandler';
import { normalizeDraft, splitMultilineList, stringifyList, validateCvDraft } from '../src/utils/Validator';
const validDraft = validateCvDraft({
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    website: 'https://example.com',
    skills: ['TypeScript', '  ', 'IndexedDB'],
    highlights: ['First programmer', 'Analytical engine'],
});
assert.equal(validDraft.valid, true);
assert.equal(validDraft.value?.name, 'Ada Lovelace');
assert.deepEqual(validDraft.value?.skills, ['TypeScript', 'IndexedDB']);
const invalidDraft = validateCvDraft({ name: '', email: 'not-an-email', website: 'ftp://example.com' });
assert.equal(invalidDraft.valid, false);
assert.ok(invalidDraft.issues.some((issue) => issue.field === 'name'));
assert.ok(invalidDraft.issues.some((issue) => issue.field === 'email'));
assert.ok(invalidDraft.issues.some((issue) => issue.field === 'website'));
assert.equal(inferMediaKind('portrait.PNG'), 'image');
assert.equal(resolveAssetPath('image', 'portrait.PNG'), 'assets/images/portrait.png');
assert.equal(sanitizeFileName('Mon CV 2026!!.pdf'), 'mon-cv-2026.pdf');
assert.deepEqual(describeFile('intro.mp4'), {
    fileName: 'intro.mp4',
    kind: 'video',
    extension: 'mp4',
    path: 'assets/videos/intro.mp4',
});
assert.deepEqual(splitMultilineList('JavaScript, TypeScript\nIndexedDB; CSS'), ['JavaScript', 'TypeScript', 'IndexedDB', 'CSS']);
assert.equal(stringifyList(['A', 'B']), 'A\nB');
const normalized = normalizeDraft({ name: '  Grace Hopper  ', skills: [' Navy ', 'COBOL'] });
assert.equal(normalized.name, 'Grace Hopper');
assert.deepEqual(normalized.skills, ['Navy', 'COBOL']);
