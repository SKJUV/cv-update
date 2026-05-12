export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ValidationResult<T> {
  valid: boolean;
  value: T | null;
  issues: ValidationIssue[];
}

export interface CvDraft {
  id?: string;
  name: string;
  headline?: string;
  bio?: string;
  email?: string;
  phone?: string;
  location?: string;
  website?: string;
  image?: string;
  video?: string;
  audio?: string;
  skills?: string[];
  highlights?: string[];
}

export interface NormalizedCvDraft extends CvDraft {
  name: string;
  headline: string;
  bio: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  image: string;
  video: string;
  audio: string;
  skills: string[];
  highlights: string[];
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_PATTERN = /^(https?:\/\/|\/|assets\/|\.\.\/|\.\/)[^\s]+$/i;

function normalizeText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().replace(/\s+/g, ' ');
}

function normalizeList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeText(item))
    .filter((item) => item.length > 0);
}

function validateUrlLike(value: string, field: string, issues: ValidationIssue[]): string {
  if (value.length === 0) {
    return '';
  }

  if (!URL_PATTERN.test(value)) {
    issues.push({
      field,
      message: `${field} doit être une URL, un chemin assets/ ou un chemin local valide.`,
    });
  }

  return value;
}

export function isNonEmptyText(value: unknown): value is string {
  return typeof value === 'string' && normalizeText(value).length > 0;
}

export function validateCvDraft(draft: Partial<CvDraft>): ValidationResult<NormalizedCvDraft> {
  const issues: ValidationIssue[] = [];
  const name = normalizeText(draft.name);
  const headline = normalizeText(draft.headline);
  const bio = normalizeText(draft.bio);
  const email = normalizeText(draft.email);
  const phone = normalizeText(draft.phone);
  const location = normalizeText(draft.location);
  const website = normalizeText(draft.website);
  const image = normalizeText(draft.image);
  const video = normalizeText(draft.video);
  const audio = normalizeText(draft.audio);
  const skills = normalizeList(draft.skills);
  const highlights = normalizeList(draft.highlights);

  if (!name) {
    issues.push({ field: 'name', message: 'Le nom est obligatoire.' });
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    issues.push({ field: 'email', message: 'Adresse e-mail invalide.' });
  }

  validateUrlLike(website, 'website', issues);
  validateUrlLike(image, 'image', issues);
  validateUrlLike(video, 'video', issues);
  validateUrlLike(audio, 'audio', issues);

  const normalized: NormalizedCvDraft = {
    id: draft.id ? normalizeText(draft.id) : undefined,
    name,
    headline,
    bio,
    email,
    phone,
    location,
    website,
    image,
    video,
    audio,
    skills,
    highlights,
  };

  return {
    valid: issues.length === 0,
    value: issues.length === 0 ? normalized : null,
    issues,
  };
}

export function splitMultilineList(value: string): string[] {
  return value
    .split(/[\n,;]/g)
    .map((item) => normalizeText(item))
    .filter((item) => item.length > 0);
}

export function stringifyList(items: string[] | undefined): string {
  return normalizeList(items).join('\n');
}

export function normalizeDraft(draft: Partial<CvDraft>): NormalizedCvDraft {
  const validated = validateCvDraft(draft);

  if (validated.value) {
    return validated.value;
  }

  return {
    id: draft.id ? normalizeText(draft.id) : undefined,
    name: normalizeText(draft.name),
    headline: normalizeText(draft.headline),
    bio: normalizeText(draft.bio),
    email: normalizeText(draft.email),
    phone: normalizeText(draft.phone),
    location: normalizeText(draft.location),
    website: normalizeText(draft.website),
    image: normalizeText(draft.image),
    video: normalizeText(draft.video),
    audio: normalizeText(draft.audio),
    skills: normalizeList(draft.skills),
    highlights: normalizeList(draft.highlights),
  };
}