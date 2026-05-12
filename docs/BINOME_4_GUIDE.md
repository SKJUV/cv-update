# Guide complet du binôme 4 : Édition, validation et gestion des fichiers

Ce document décrit l'architecture, l'utilisation et les bonnes pratiques pour les fichiers du binôme 4.

## Table des matières

1. [Architecture générale](#architecture-générale)
2. [Les fichiers du binôme 4](#les-fichiers-du-binôme-4)
3. [Flux de données](#flux-de-données)
4. [Guide d'utilisation par cas](#guide-dutilisation-par-cas)
5. [Bonnes pratiques](#bonnes-pratiques)
6. [Pièges à éviter](#pièges-à-éviter)

---

## Architecture générale

Le binôme 4 gère trois responsabilités distinctes :

```
CvEditor (formulaire)
    ↓
    ├─→ Validator (vérifie et normalise)
    │   └─→ ValidationResult<NormalizedCvDraft>
    │
    └─→ FileHandler (résout les chemins médias)
        └─→ FileDescriptor
```

**Principes clés :**
- **Validator** : aucune dépendance au DOM ni aux fichiers ; logique pure
- **FileHandler** : aucune dépendance au DOM ni à la validation ; utilitaires de chemins
- **CvEditor** : orchestre l'UI, relie Validator et FileHandler, ne modifie jamais directement les données

---

## Les fichiers du binôme 4

### 1. `src/utils/Validator.ts`

**Rôle** : Valider et normaliser les données des CV.

**Types principaux :**

```typescript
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
  // Tous les champs optionnels deviennent obligatoires (avec valeur par défaut '')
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

export interface ValidationResult<T> {
  valid: boolean;
  value: T | null;        // Non-null si valid === true
  issues: ValidationIssue[];
}

export interface ValidationIssue {
  field: string;
  message: string;
}
```

**Fonctions principales :**

#### `validateCvDraft(draft: Partial<CvDraft>): ValidationResult<NormalizedCvDraft>`

Valide un brouillon de CV. Retourne `valid = true` seulement si :
- `name` est non vide
- `email` (si fourni) suit le pattern standard
- `website`, `image`, `video`, `audio` (si fournis) sont des URLs ou des chemins valides

**Exemple :**

```typescript
import { validateCvDraft } from './src/utils/Validator';

const draft = {
  name: 'Alice Dupont',
  email: 'alice@example.com',
  website: 'https://alice.dev',
  skills: ['TypeScript', 'React'],
};

const result = validateCvDraft(draft);

if (result.valid && result.value) {
  console.log('CV valide !', result.value);
  // Accès garanti aux propriétés (toutes non-null)
  console.log(result.value.bio);  // '' (chaîne vide, pas undefined)
} else {
  console.error('Erreurs :', result.issues);
  // Exemple d'output :
  // [
  //   { field: 'email', message: 'Adresse e-mail invalide.' }
  // ]
}
```

#### `normalizeDraft(draft: Partial<CvDraft>): NormalizedCvDraft`

Normalise un brouillon sans valider strictement. **Utile pour lire des données partielles.**

- Élimine les espaces inutiles
- Fusionne les listes avec doublons
- Fournit des valeurs par défaut

**Exemple :**

```typescript
const partial = { name: '  Bob  ', skills: ['  Python', 'Python  '] };
const normalized = normalizeDraft(partial);

console.log(normalized.name);    // 'Bob'
console.log(normalized.skills);  // ['Python'] (dédupliqué)
console.log(normalized.email);   // '' (par défaut)
```

#### `splitMultilineList(value: string): string[]`

Divise une chaîne multi-ligne ou séparée par des délimiteurs en liste.

```typescript
const input = 'JavaScript, TypeScript\nIndexedDB; CSS\n  React  ';
const result = splitMultilineList(input);
console.log(result);  // ['JavaScript', 'TypeScript', 'IndexedDB', 'CSS', 'React']
```

**Délimiteurs acceptés :** `;`, `,`, ou sauts de ligne.

#### `stringifyList(items: string[] | undefined): string`

Inverse de `splitMultilineList`. Retourne les éléments séparés par des sauts de ligne.

```typescript
const skills = ['TypeScript', 'Node.js', 'IndexedDB'];
const text = stringifyList(skills);
console.log(text);
// Output:
// TypeScript
// Node.js
// IndexedDB
```

#### `isNonEmptyText(value: unknown): value is string`

Prédicat pour vérifier qu'une valeur est une chaîne non vide (après trim).

```typescript
if (isNonEmptyText(user.bio)) {
  console.log('Bio fournie :', user.bio);
} else {
  console.log('Bio vide ou invalide.');
}
```

**Règles de normalisation :**

| Entrée | Normalisation | Résultat |
|--------|---------------|----------|
| `'  Hello  '` | Trim + espaces multiples → simple | `'Hello'` |
| `['  A  ', '', '  B  ']` | Filtre les vides | `['A', 'B']` |
| `'hello@EXAMPLE.COM'` | Email non modifié | Valide |
| `'https://example.com'` | URL acceptée | Valide |
| `'/images/portrait.png'` | Chemin local accepté | Valide |
| `'assets/images/photo.png'` | Chemin assets accepté | Valide |
| `'ftp://example.com'` | Protocole rejeté | **Invalide** |

---

### 2. `src/utils/FileHandler.ts`

**Rôle** : Gérer les noms de fichiers et résoudre les chemins vers les médias.

**Types principaux :**

```typescript
export type MediaKind = 'image' | 'video' | 'audio';

export interface FileDescriptor {
  fileName: string;      // Nom normalisé (ex: 'portrait.png')
  kind: MediaKind;       // Type détecté
  extension: string;     // Extension minuscule (ex: 'png')
  path: string;          // Chemin vers assets (ex: 'assets/images/portrait.png')
}
```

**Fonctions principales :**

#### `sanitizeFileName(fileName: string): string`

Nettoie un nom de fichier : supprime les caractères invalides, normalise en minuscules.

```typescript
console.log(sanitizeFileName('Mon CV 2026!!.pdf'));
// Output: 'mon-cv-2026.pdf'

console.log(sanitizeFileName('C:\\Users\\Alice\\photo.PNG'));
// Output: 'photo.png' (extrait le dernier élément du chemin)

console.log(sanitizeFileName('  image---très-cool.JPG  '));
// Output: 'image-tres-cool.jpg'
```

**Transformations appliquées :**
1. Trim des espaces
2. Extraction du dernier élément de chemin (\\, /)
3. Remplacement des caractères invalides par `-`
4. Fusion des `-` multiples
5. Suppression des `-` en début/fin
6. Suppression des `-` avant les points (ex : `cv-.pdf` → `cv.pdf`)
7. Conversion en minuscules

#### `getFileExtension(fileName: string): string`

Extrait l'extension d'un fichier normalisé.

```typescript
console.log(getFileExtension('portrait.png'));
// Output: 'png'

console.log(getFileExtension('mon-cv.pdf'));
// Output: 'pdf'

console.log(getFileExtension('fichier_sans_extension'));
// Output: ''
```

#### `inferMediaKind(fileName: string): MediaKind | null`

Détecte le type de média selon l'extension.

```typescript
console.log(inferMediaKind('portrait.PNG'));
// Output: 'image'

console.log(inferMediaKind('intro.mp4'));
// Output: 'video'

console.log(inferMediaKind('ambient.mp3'));
// Output: 'audio'

console.log(inferMediaKind('document.pdf'));
// Output: null (type non supporté)
```

**Extensions supportées :**

| Type | Extensions |
|------|-----------|
| image | jpg, jpeg, png, gif, webp, svg |
| video | mp4, webm, mov, m4v |
| audio | mp3, wav, ogg, m4a, aac |

#### `resolveAssetPath(kind: MediaKind, fileName: string): string`

Construit le chemin complet dans le dossier `assets/`.

```typescript
console.log(resolveAssetPath('image', 'Portrait.PNG'));
// Output: 'assets/images/portrait.png'

console.log(resolveAssetPath('video', 'Intro.mp4'));
// Output: 'assets/videos/intro.mp4'

console.log(resolveAssetPath('audio', 'Ambient.mp3'));
// Output: 'assets/audio/ambient.mp3'
```

#### `describeFile(fileName: string): FileDescriptor | null`

Analyse un fichier et retourne un descripteur complet, ou `null` si non supporté.

```typescript
const descriptor = describeFile('portrait.PNG');
console.log(descriptor);
// Output:
// {
//   fileName: 'portrait.png',
//   kind: 'image',
//   extension: 'png',
//   path: 'assets/images/portrait.png'
// }

const unsupported = describeFile('document.pdf');
console.log(unsupported);
// Output: null
```

#### `isSupportedMediaFile(fileName: string): boolean`

Vérifie si le fichier est un type supporté.

```typescript
console.log(isSupportedMediaFile('photo.jpg'));
// Output: true

console.log(isSupportedMediaFile('video.zip'));
// Output: false
```

---

### 3. `src/components/CvEditor.ts`

**Rôle** : Fournir un formulaire interactif pour éditer un CV.

**Types principaux :**

```typescript
export interface CvEditorOptions {
  onSave?: (draft: NormalizedCvDraft) => void;  // Appelé si validation réussie
  onCancel?: () => void;                        // Appelé si annulation
}

export class CvEditor {
  constructor(initialDraft: Partial<CvDraft> = {}, options: CvEditorOptions = {});
  render(container: HTMLElement): HTMLFormElement;
  getDraft(): NormalizedCvDraft;
  setDraft(nextDraft: Partial<CvDraft>): void;
}

export function createCvEditor(
  container: HTMLElement,
  initialDraft?: Partial<CvDraft>,
  options?: CvEditorOptions
): CvEditor;
```

**Exemple complet d'utilisation :**

```typescript
import { createCvEditor } from './src/components/CvEditor';
import { NormalizedCvDraft } from './src/utils/Validator';

// 1. Préparer le conteneur DOM
const editorContainer = document.getElementById('editor');

// 2. Créer l'éditeur avec des callbacks
const editor = createCvEditor(
  editorContainer,
  {
    name: 'Ada Lovelace',
    headline: 'Informaticienne pionnière',
    email: 'ada@example.com',
    skills: ['Analytique', 'Mathématiques'],
  },
  {
    onSave: (draft: NormalizedCvDraft) => {
      console.log('CV sauvegardé :', draft);
      // Appel API ou stockage
      saveCvToDatabase(draft);
    },
    onCancel: () => {
      console.log('Édition annulée');
      // Retourner à la vue précédente
      showListView();
    },
  }
);

// 3. Accéder au brouillon actuel
const current = editor.getDraft();
console.log(current.name);

// 4. Modifier le brouillon par code (optionnel)
editor.setDraft({
  headline: 'Nouvelle accroche',
  skills: ['TypeScript', 'IndexedDB'],
});
```

**Fonctionnement du formulaire :**

Le formulaire contient les champs suivants :

| Champ | Type | Requis | Notes |
|-------|------|--------|-------|
| Nom | text | ✅ | Validation : non vide |
| Titre | text | | Optionnel |
| E-mail | email | | Validation : format email (si fourni) |
| Téléphone | tel | | Optionnel |
| Localisation | text | | Optionnel |
| Site web | url | | Validation : URL ou chemin valide (si fourni) |
| Image | text | | Chemin ou URL |
| Vidéo | text | | Chemin ou URL |
| Audio | text | | Chemin ou URL |
| Bio | textarea | | Multi-ligne |
| Compétences | textarea | | Multi-ligne, séparées par `,`, `;` ou sauts de ligne |
| Points forts | textarea | | Multi-ligne |

**Comportement du bouton "Enregistrer" :**

1. Récupère les valeurs du formulaire
2. Normalise les chemins médias via `FileHandler`
3. Valide via `Validator.validateCvDraft()`
4. Si valide : appelle `onSave(draft)` et masque les erreurs
5. Si invalide : affiche la liste des erreurs en rouge

**Styles CSS appliqués :**

```css
.cv-editor { /* Conteneur du formulaire */ }
.cv-editor__field { /* Un champ du formulaire */ }
.cv-editor__field--wide { /* Champ étendu (bio, compétences, etc.) */ }
.cv-editor__errors { /* Liste des erreurs */ }
.cv-editor__hint { /* Texte d'aide */ }
.cv-editor__actions { /* Conteneur des boutons */ }
```

**Intégration avec d'autres services :**

```typescript
import { CvEditor } from './src/components/CvEditor';
import { MemberService } from './src/services/MemberService';

class CvManager {
  async openEditorForMember(memberId: string, container: HTMLElement) {
    // 1. Charger les données depuis le service
    const member = await MemberService.getMemberById(memberId);

    // 2. Créer l'éditeur
    const editor = createCvEditor(container, member, {
      onSave: async (draft) => {
        try {
          // 3. Sauvegarder via le service
          await MemberService.updateMember(memberId, draft);
          console.log('Membre mis à jour');
        } catch (error) {
          console.error('Erreur lors de la sauvegarde', error);
        }
      },
    });
  }
}
```

---

## Flux de données

### Scenario : Édition d'un CV existant

```
┌─────────────────────────────────────────────────────┐
│ 1. CvEditor.render(container)                       │
│    → Crée les champs HTML                           │
│    → Remplit avec initialDraft normalisé            │
└────────────────┬────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────┐
│ 2. Utilisateur saisit et soumet le formulaire       │
│    → Exemple : path image = "portrait.png"          │
└────────────────┬────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────┐
│ 3. CvEditor.readForm() + FileHandler.describeFile() │
│    → "portrait.png" → describeFile()                │
│       {                                             │
│         fileName: "portrait.png",                   │
│         kind: "image",                              │
│         extension: "png",                           │
│         path: "assets/images/portrait.png"          │
│       }                                             │
│    → Remplace "portrait.png" par "assets/..."       │
└────────────────┬────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────┐
│ 4. validateCvDraft(readFormResult)                  │
│    → Valide email, URLs, champ name requis         │
│    → Normalise espaces, listes                      │
└────────────────┬────────────────────────────────────┘
                 │
    ┌────────────┴────────────┐
    │                         │
    ↓ valid = false          ↓ valid = true
    │                         │
    │ renderErrors()          │ onSave(draft)
    │ (affiche liste)         │ (callback utilisateur)
    │                         │
    └────────────┬────────────┘
                 │
                 ↓
         ┌──────────────────┐
         │ Fin du processus │
         └──────────────────┘
```

---

## Guide d'utilisation par cas

### Cas 1 : Créer un nouveau CV

```typescript
import { createCvEditor } from './src/components/CvEditor';

const container = document.getElementById('cv-editor');

createCvEditor(container, {}, {
  onSave: async (draft) => {
    const response = await fetch('/api/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const newMember = await response.json();
    console.log('Nouveau membre créé :', newMember);
  },
});
```

### Cas 2 : Modifier un CV existant

```typescript
import { MemberService } from './src/services/MemberService';
import { createCvEditor } from './src/components/CvEditor';

async function editMember(memberId: string) {
  const member = await MemberService.getMemberById(memberId);
  const container = document.getElementById('cv-editor');

  createCvEditor(container, member, {
    onSave: async (draft) => {
      await MemberService.updateMember(memberId, draft);
      alert('Membre mis à jour !');
    },
    onCancel: () => {
      showMemberDetail(memberId);
    },
  });
}
```

### Cas 3 : Valider une entrée sans formulaire

```typescript
import { validateCvDraft } from './src/utils/Validator';

const userInput = {
  name: 'Charlie',
  email: 'charlie@example.com',
  website: 'https://charlie.dev',
};

const result = validateCvDraft(userInput);

if (result.valid && result.value) {
  // Stocker directement
  console.log('Données valides :', result.value);
} else {
  // Afficher les erreurs
  result.issues.forEach(issue => {
    console.error(`Erreur dans ${issue.field} : ${issue.message}`);
  });
}
```

### Cas 4 : Traiter une liste de compétences depuis un formulaire

```typescript
import { splitMultilineList, stringifyList } from './src/utils/Validator';

// Récupérer du textarea
const skillsText = document.getElementById('skills-textarea').value;
// Exemple : "JavaScript\n  TypeScript, CSS\nReact"

// Diviser en liste propre
const skills = splitMultilineList(skillsText);
console.log(skills);  // ['JavaScript', 'TypeScript', 'CSS', 'React']

// Récupérer une liste depuis la base
const storedSkills = ['Node.js', 'Express', 'MongoDB'];

// Reconvertir en textarea
const textForDisplay = stringifyList(storedSkills);
document.getElementById('skills-textarea').value = textForDisplay;
```

### Cas 5 : Gérer un fichier uploadé

```typescript
import { describeFile, isSupportedMediaFile, sanitizeFileName } from './src/utils/FileHandler';

function handleFileUpload(file: File) {
  // Vérifier le support
  if (!isSupportedMediaFile(file.name)) {
    console.error('Type de fichier non supporté');
    return;
  }

  // Analyser le fichier
  const descriptor = describeFile(file.name);
  console.log(`Type : ${descriptor.kind}`);
  console.log(`Chemin de destination : ${descriptor.path}`);

  // Sauvegarder avec le nom normalisé
  const formData = new FormData();
  formData.append('file', file, descriptor.fileName);
  formData.append('destination', descriptor.path);

  fetch('/api/upload', { method: 'POST', body: formData });
}
```

---

## Bonnes pratiques

### 1. Toujours valider avant de sauvegarder

```typescript
// ❌ MAUVAIS
const draft = readFormInputs();
await saveToDB(draft);  // Pas de validation !

// ✅ BON
const result = validateCvDraft(readFormInputs());
if (result.valid && result.value) {
  await saveToDB(result.value);
} else {
  displayErrors(result.issues);
}
```

### 2. Utiliser `describeFile` pour normaliser les chemins

```typescript
// ❌ MAUVAIS
const imagePath = userInput.imagePath;  // Peut être "Portrait.PNG" ou "C:\Photos\pic.jpg"
draft.image = imagePath;

// ✅ BON
const descriptor = describeFile(userInput.imagePath);
if (descriptor && descriptor.kind === 'image') {
  draft.image = descriptor.path;  // Toujours "assets/images/..."
} else {
  console.error('Fichier image invalide');
}
```

### 3. Séparer logique et présentation

```typescript
// ❌ MAUVAIS : Validator mixe logique et affichage
function validateAndShow(draft) {
  const result = validateCvDraft(draft);
  if (!result.valid) {
    document.getElementById('errors').innerHTML = result.issues.map(...);
  }
}

// ✅ BON : Validator reste pur, CvEditor gère l'affichage
const result = validateCvDraft(draft);
if (result.valid) {
  this.options.onSave?.(result.value);
} else {
  this.renderErrors(errorElement, result.issues);
}
```

### 4. Utiliser `normalizeDraft` pour les données partielles

```typescript
// ❌ MAUVAIS : Risque undefined
const member = {
  name: 'Alice',
  skills: undefined,
};
const bio = member.bio;  // undefined ❌

// ✅ BON : Utiliser normalizeDraft
const member = normalizeDraft({
  name: 'Alice',
  skills: undefined,
});
const bio = member.bio;  // '' (chaîne vide) ✅
```

### 5. Réutiliser `splitMultilineList` et `stringifyList`

```typescript
// Pour traiter les listes depuis des textareas
const textarea = document.getElementById('skills');

// Lecture
const skills = splitMultilineList(textarea.value);

// Écriture (depuis une source externe)
textarea.value = stringifyList(externalSkillsArray);
```

### 6. Nommer les fichiers proprement

```typescript
// ❌ MAUVAIS
const fileName = 'Mon-super-CV---2026!!!!.pdf';  // Caractères invalides

// ✅ BON
const fileName = sanitizeFileName('Mon-super-CV---2026!!!!.pdf');
// Résultat : 'mon-super-cv-2026.pdf'
```

---

## Pièges à éviter

### 1. Ne pas oublier que `NormalizedCvDraft` garantit les non-null

```typescript
// ❌ DANGEREUX
const result = validateCvDraft(draft);
if (result.valid) {
  // Pas sûr !
  console.log(result.value.skills);  // Pourrait être undefined
}

// ✅ SÛR
if (result.valid && result.value) {
  // Maintenant result.value ne peut pas être null
  console.log(result.value.skills);  // Array<string> garanti
}
```

### 2. Ne pas modifier `NormalizedCvDraft` directement

```typescript
// ❌ MAUVAIS
result.value.name = '  spaces  ';  // Désormais dénormalisé !

// ✅ BON
const updated = normalizeDraft({ ...result.value, name: '  spaces  ' });
// updated.name = 'spaces' (ré-normalisé)
```

### 3. Les extensions supportées sont limitées

```typescript
// ❌ Cette extension ne passera pas
const descriptor = describeFile('video.mov');
if (!descriptor) {
  console.log('Format non supporté');
  // → `.mov` n'est PAS dans les extensions vidéo de FileHandler
}

// ✅ Vérifier les formats acceptés
// image: jpg, jpeg, png, gif, webp, svg
// video: mp4, webm, mov, m4v  (mov est accepté !)
// audio: mp3, wav, ogg, m4a, aac
```

### 4. Les URLs doivent commencer par un protocole ou un chemin

```typescript
// ❌ INVALIDE
const result = validateCvDraft({
  name: 'Bob',
  website: 'example.com',  // Pas de https:// !
});
// → website sera marqué invalide

// ✅ VALIDE
const result = validateCvDraft({
  name: 'Bob',
  website: 'https://example.com',  // Ou '/mon-site', './assets/...', '../parent'
});
```

### 5. Les caractères spéciaux dans les noms de fichiers

```typescript
// Caractères transformés
sanitizeFileName('photo-été.jpg');       // 'photo-te.jpg'
sanitizeFileName('CV (2026).pdf');       // 'cv-2026.pdf'
sanitizeFileName('file__NAME.txt');      // 'file-name.txt'

// Le tiret `-` est le seul caractère spécial conservé
sanitizeFileName('mon-cv.pdf');          // 'mon-cv.pdf'
```

### 6. Ne pas mélanger Validator et FileHandler

```typescript
// ❌ CONFUSION
const descriptor = describeFile(email);  // Pas du tout le rôle de FileHandler !

// ✅ CLAIR
const validationResult = validateCvDraft({ email });
const fileDescriptor = describeFile(fileName);

// Chacun sa responsabilité :
// - Validator : valider les champs CV
// - FileHandler : gérer les noms et chemins de fichiers
```

---

## Résumé des interdépendances

```
┌─────────────────────────────────────────────┐
│ Member Service (Binôme 2)                   │
│ (lit/écrit Member via IndexedDB)            │
└──────────────────┬──────────────────────────┘
                   │
                   ↓
┌─────────────────────────────────────────────┐
│ CvEditor (Binôme 4)                         │
│ - Crée le formulaire                        │
│ - Capture les entrées utilisateur           │
│ - Oriente vers Validator et FileHandler     │
└──────┬──────────────────────────────────────┘
       │
       ├──────────────────────┬────────────────────────┐
       ↓                      ↓                        ↓
┌──────────────────┐  ┌──────────────────┐  ┌────────────────────┐
│ Validator        │  │ FileHandler      │  │ CvViewer (Binôme 3)│
│ - Valide         │  │ - Normalise      │  │ (affiche)          │
│ - Normalise      │  │ - Résout chemins │  │                    │
│ (données)        │  │ (fichiers)       │  │                    │
└──────────────────┘  └──────────────────┘  └────────────────────┘

Aucune dépendance en sortie : Validator et FileHandler ne
connaissent pas CvEditor, CvViewer, ni Member Service.
```

---

## Checklist d'implémentation

- [ ] Importer `CvEditor` et `createCvEditor` pour créer un formulaire
- [ ] Utiliser `validateCvDraft` avant chaque sauvegarde
- [ ] Utiliser `describeFile` pour tous les chemins de fichiers
- [ ] Utiliser `splitMultilineList` et `stringifyList` pour les listes
- [ ] Appliquer les callbacks `onSave` et `onCancel` correctement
- [ ] Vérifier que `NormalizedCvDraft` n'a aucune propriété `undefined`
- [ ] Tester avec des fichiers aux noms exotiques (accents, caractères spéciaux)
- [ ] Tester avec des emails mal formatés
- [ ] Tester avec des URLs sans protocole
- [ ] Valider les tests smoke : `npm test`

---

## Ressources

- **Types** : [src/utils/Validator.ts](../src/utils/Validator.ts)
- **Fonctions utilitaires** : [src/utils/FileHandler.ts](../src/utils/FileHandler.ts)
- **Formulaire** : [src/components/CvEditor.ts](../src/components/CvEditor.ts)
- **Tests** : [tests/smoke.test.ts](../tests/smoke.test.ts)

