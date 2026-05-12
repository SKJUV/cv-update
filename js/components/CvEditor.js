"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CvEditor = void 0;
exports.createCvEditor = createCvEditor;
const FileHandler_1 = require("../utils/FileHandler");
const Validator_1 = require("../utils/Validator");
class CvEditor {
    constructor(initialDraft = {}, options = {}) {
        this.draft = (0, Validator_1.normalizeDraft)(initialDraft);
        this.options = options;
    }
    setDraft(nextDraft) {
        this.draft = (0, Validator_1.normalizeDraft)({ ...this.draft, ...nextDraft });
    }
    getDraft() {
        return this.draft;
    }
    render(container) {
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
        ];
        const inputs = new Map();
        for (const [field, label, type] of fields) {
            const wrapper = document.createElement('label');
            wrapper.className = 'cv-editor__field';
            const caption = document.createElement('span');
            caption.textContent = label;
            wrapper.appendChild(caption);
            const input = document.createElement('input');
            input.type = type;
            input.name = field;
            input.value = this.draft[field] ?? '';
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
        const skillsField = this.createTextareaField('Compétences', 'skills', (0, Validator_1.stringifyList)(this.draft.skills), inputs, 4);
        const highlightsField = this.createTextareaField('Points forts', 'highlights', (0, Validator_1.stringifyList)(this.draft.highlights), inputs, 4);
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
            const validation = (0, Validator_1.validateCvDraft)(nextDraft);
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
    createTextareaField(label, name, value, inputs, rows) {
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
    readForm(inputs) {
        const readValue = (name) => inputs.get(name)?.value.trim() ?? '';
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
            skills: (0, Validator_1.splitMultilineList)(readValue('skills')),
            highlights: (0, Validator_1.splitMultilineList)(readValue('highlights')),
        };
    }
    normalizeMediaValue(value, kind) {
        if (!value) {
            return '';
        }
        if ((0, FileHandler_1.isSupportedMediaFile)(value)) {
            const descriptor = (0, FileHandler_1.describeFile)(value);
            if (descriptor) {
                return descriptor.path;
            }
        }
        if (/^(https?:\/\/|\/|\.\.\/|\.\/)/i.test(value)) {
            return value;
        }
        return (0, FileHandler_1.resolveAssetPath)(kind, (0, FileHandler_1.sanitizeFileName)(value));
    }
    renderErrors(list, issues) {
        list.innerHTML = '';
        list.hidden = issues.length === 0;
        for (const issue of issues) {
            const item = document.createElement('li');
            item.textContent = `${issue.field}: ${issue.message}`;
            list.appendChild(item);
        }
    }
}
exports.CvEditor = CvEditor;
function createCvEditor(container, initialDraft = {}, options = {}) {
    const editor = new CvEditor(initialDraft, options);
    editor.render(container);
    return editor;
}
