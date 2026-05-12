import { describeFile, isSupportedMediaFile, resolveAssetPath, sanitizeFileName } from '../utils/FileHandler';
import { CvDraft, NormalizedCvDraft, normalizeDraft, splitMultilineList, stringifyList, validateCvDraft } from '../utils/Validator';

export interface CvEditorOptions {
  onSave?: (draft: NormalizedCvDraft) => void;
  onCancel?: () => void;
}

type FieldName = keyof Omit<NormalizedCvDraft, 'skills' | 'highlights'>;

export class CvEditor {
  private draft: NormalizedCvDraft;

  private options: CvEditorOptions;

  constructor(initialDraft: Partial<CvDraft> = {}, options: CvEditorOptions = {}) {
    this.draft = normalizeDraft(initialDraft);
    this.options = options;
  }

  setDraft(nextDraft: Partial<CvDraft>): void {
    this.draft = normalizeDraft({ ...this.draft, ...nextDraft });
  }

  getDraft(): NormalizedCvDraft {
    return this.draft;
  }

  render(container: HTMLElement): HTMLFormElement {
    container.innerHTML = '';

    const form = document.createElement('form');
    form.className = 'cv-editor';

    const title = document.createElement('h2');
    title.textContent = 'Modifier le CV';
    form.appendChild(title);

    const errorList = document.createElement('ul');
    errorList.className = 'cv-editor__errors';
    errorList.hidden = true;
    form.appendChild(errorList);

    const fields = [
      ['name', 'Nom', 'text'],
      ['headline', 'Titre', 'text'],
      ['email', 'E-mail', 'email'],
      ['phone', 'Téléphone', 'tel'],
      ['location', 'Localisation', 'text'],
      ['website', 'Site web', 'url'],
      ['image', 'Image', 'text'],
      ['video', 'Vidéo', 'text'],
      ['audio', 'Audio', 'text'],
    ] as const;

    const inputs = new Map<string, HTMLInputElement | HTMLTextAreaElement>();

    for (const [field, label, type] of fields) {
      const wrapper = document.createElement('label');
      wrapper.className = 'cv-editor__field';

      const caption = document.createElement('span');
      caption.textContent = label;
      wrapper.appendChild(caption);

      const input = document.createElement('input');
      input.type = type;
      input.name = field;
      input.value = this.draft[field as FieldName] ?? '';
      wrapper.appendChild(input);

      inputs.set(field, input);
      form.appendChild(wrapper);
    }

    const bioField = document.createElement('label');
    bioField.className = 'cv-editor__field cv-editor__field--wide';
    const bioCaption = document.createElement('span');
    bioCaption.textContent = 'Bio';
    bioField.appendChild(bioCaption);
    const bioInput = document.createElement('textarea');
    bioInput.name = 'bio';
    bioInput.rows = 6;
    bioInput.value = this.draft.bio;
    bioField.appendChild(bioInput);
    inputs.set('bio', bioInput);
    form.appendChild(bioField);

    const skillsField = this.createTextareaField('Compétences', 'skills', stringifyList(this.draft.skills), inputs, 4);
    const highlightsField = this.createTextareaField('Points forts', 'highlights', stringifyList(this.draft.highlights), inputs, 4);

    form.appendChild(skillsField);
    form.appendChild(highlightsField);

    const mediaHint = document.createElement('p');
    mediaHint.className = 'cv-editor__hint';
    mediaHint.textContent = 'Les champs image, vidéo et audio acceptent un chemin local ou une URL.';
    form.appendChild(mediaHint);

    const actions = document.createElement('div');
    actions.className = 'cv-editor__actions';

    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.textContent = 'Enregistrer';

    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.textContent = 'Annuler';
    cancelButton.addEventListener('click', () => {
      this.options.onCancel?.();
    });

    actions.append(saveButton, cancelButton);
    form.appendChild(actions);

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      const nextDraft = this.readForm(inputs);
      const validation = validateCvDraft(nextDraft);

      if (!validation.valid || !validation.value) {
        this.renderErrors(errorList, validation.issues);
        return;
      }

      errorList.hidden = true;
      errorList.innerHTML = '';
      this.draft = validation.value;
      this.options.onSave?.(validation.value);
    });

    container.appendChild(form);
    return form;
  }

  private createTextareaField(
    label: string,
    name: 'skills' | 'highlights',
    value: string,
    inputs: Map<string, HTMLInputElement | HTMLTextAreaElement>,
    rows: number,
  ): HTMLLabelElement {
    const wrapper = document.createElement('label');
    wrapper.className = 'cv-editor__field cv-editor__field--wide';

    const caption = document.createElement('span');
    caption.textContent = label;
    wrapper.appendChild(caption);

    const textarea = document.createElement('textarea');
    textarea.name = name;
    textarea.rows = rows;
    textarea.value = value;
    wrapper.appendChild(textarea);

    inputs.set(name, textarea);
    return wrapper;
  }

  private readForm(inputs: Map<string, HTMLInputElement | HTMLTextAreaElement>): Partial<CvDraft> {
    const readValue = (name: string): string => inputs.get(name)?.value.trim() ?? '';

    const imageValue = readValue('image');
    const videoValue = readValue('video');
    const audioValue = readValue('audio');

    const image = this.normalizeMediaValue(imageValue, 'image');
    const video = this.normalizeMediaValue(videoValue, 'video');
    const audio = this.normalizeMediaValue(audioValue, 'audio');

    return {
      id: this.draft.id,
      name: readValue('name'),
      headline: readValue('headline'),
      bio: readValue('bio'),
      email: readValue('email'),
      phone: readValue('phone'),
      location: readValue('location'),
      website: readValue('website'),
      image,
      video,
      audio,
      skills: splitMultilineList(readValue('skills')),
      highlights: splitMultilineList(readValue('highlights')),
    };
  }

  private normalizeMediaValue(value: string, kind: 'image' | 'video' | 'audio'): string {
    if (!value) {
      return '';
    }

    if (isSupportedMediaFile(value)) {
      const descriptor = describeFile(value);

      if (descriptor) {
        return descriptor.path;
      }
    }

    if (/^(https?:\/\/|\/|\.\.\/|\.\/)/i.test(value)) {
      return value;
    }

    return resolveAssetPath(kind, sanitizeFileName(value));
  }

  private renderErrors(list: HTMLUListElement, issues: { field: string; message: string }[]): void {
    list.innerHTML = '';
    list.hidden = issues.length === 0;

    for (const issue of issues) {
      const item = document.createElement('li');
      item.textContent = `${issue.field}: ${issue.message}`;
      list.appendChild(item);
    }
  }
}

export function createCvEditor(container: HTMLElement, initialDraft: Partial<CvDraft> = {}, options: CvEditorOptions = {}): CvEditor {
  const editor = new CvEditor(initialDraft, options);
  editor.render(container);
  return editor;
}