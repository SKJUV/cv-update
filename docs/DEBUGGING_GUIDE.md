# Guide de maintenance et debugging du binôme 4

Ce document aide à diagnostiquer et corriger les problèmes courants lors de l'utilisation du binôme 4.

## Table des matières

1. [Erreurs TypeScript courantes](#erreurs-typescript-courantes)
2. [Problèmes de validation](#problèmes-de-validation)
3. [Problèmes de fichiers](#problèmes-de-fichiers)
4. [Problèmes d'affichage (UI)](#problèmes-daffichage-ui)
5. [Problèmes de performance](#problèmes-de-performance)
6. [Testing et debugging](#testing-et-debugging)

---

## Erreurs TypeScript courantes

### 1. "Property 'X' does not exist on type 'NormalizedCvDraft'"

**Symptôme :**
```
src/services/MemberService.ts:42:15 - error TS2339: Property 'custom' does not exist on type 'NormalizedCvDraft'.
```

**Cause :** Vous essayez d'accéder à une propriété qui n'existe pas dans `NormalizedCvDraft`.

**Solution :**

```typescript
// ❌ MAUVAIS
const custom = member.custom;

// ✅ BON
// Option 1 : Utiliser une propriété qui existe
const name = member.name;

// Option 2 : Étendre le type
interface Member extends NormalizedCvDraft {
  custom?: string;  // Ajout de vos propres champs
}
```

### 2. "Cannot assign type 'string | undefined' to type 'string'"

**Symptôme :**
```
const name: string = member.name;  // TS2322 error
```

**Cause :** Vous assignez une valeur nullable à un type strict.

**Solution :**

```typescript
// ❌ MAUVAIS
const name: string = externalData.name;  // Peut être undefined

// ✅ BON
// Option 1 : Utiliser NormalizedCvDraft (pas de undefined)
const normalized = normalizeDraft(externalData);
const name: string = normalized.name;  // Garanti non-undefined

// Option 2 : Ajouter un type nullable
const name: string | undefined = externalData.name;

// Option 3 : Valider d'abord
const result = validateCvDraft(externalData);
if (result.valid && result.value) {
  const name: string = result.value.name;  // Safe !
}
```

### 3. "Type 'any' is not allowed"

**Symptôme :**
```
Parameter 'draft' implicitly has an 'any' type.
```

**Cause :** Vous n'avez pas typé un paramètre.

**Solution :**

```typescript
// ❌ MAUVAIS
function editMember(draft) {  // draft est any !
  // ...
}

// ✅ BON
import { CvDraft, NormalizedCvDraft } from '../utils/Validator';

function editMember(draft: Partial<CvDraft>) {
  // ...
}

function saveMember(draft: NormalizedCvDraft) {
  // Draft est garantie valide et normalisée
}
```

---

## Problèmes de validation

### 1. "La validation rejette mon email"

**Symptôme :**
```typescript
const result = validateCvDraft({
  name: 'Alice',
  email: 'alice@example',  // Pas de TLD
});
console.log(result.valid);  // false
```

**Cause :** L'email doit avoir un format standard `user@domain.tld`.

**Solution :**

```typescript
// Pattern accepté : /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Exemples valides :
// - alice@example.com ✅
// - user.name@domain.co.uk ✅
// - test+tag@example.fr ✅

// Exemples invalides :
// - alice@example ❌ (pas de TLD)
// - alice@.com ❌ (pas de domain)
// - alice @example.com ❌ (espace)

// ✅ Solution
const result = validateCvDraft({
  name: 'Alice',
  email: 'alice@example.com',  // Format complet
});
console.log(result.valid);  // true
```

### 2. "La validation rejette mon URL"

**Symptôme :**
```typescript
const result = validateCvDraft({
  name: 'Bob',
  website: 'example.com',  // Pas de protocole
});
console.log(result.issues);
// [{ field: 'website', message: 'website doit être une URL ou un chemin...' }]
```

**Cause :** L'URL doit commencer par un protocole ou un chemin valide.

**Solution :**

```typescript
// Pattern accepté : /^(https?:\/\/|\/|assets\/|\.\.\/|\.\/)[^\s]+$/i

// Exemples valides :
// - https://example.com ✅
// - http://example.com ✅
// - /my-page ✅
// - ./relative/path ✅
// - ../parent/path ✅
// - assets/images/photo.png ✅

// Exemples invalides :
// - example.com ❌ (pas de protocole)
// - ftp://example.com ❌ (protocole non supporté)
// - example.com/path ❌ (pas de protocole)

// ✅ Solution
const result = validateCvDraft({
  name: 'Bob',
  website: 'https://example.com',  // Ajouter https://
});
console.log(result.valid);  // true
```

### 3. "Pourquoi 'name' est obligatoire ?"

**Réponse :** C'est une décision du design du binôme 4. Chaque CV doit avoir un nom.

**Si vous devez contourner :**

```typescript
// Réfléchir à deux fois !
// Mais si c'est vraiment nécessaire :

// Option 1 : Ajouter une règle métier au binôme 2
const result = validateCvDraft({ name: 'Anonymous' });  // Nom par défaut
if (result.valid && result.value) {
  // ...
}

// Option 2 : Modifier Validator.ts (NOT RECOMMENDED sans coordination)
// Cela changerait le contrat pour tous les utilisateurs !
```

### 4. "Les espaces sont supprimés"

**Symptôme :**
```typescript
const result = validateCvDraft({
  name: '  Alice  ',
  bio: 'Multiple   spaces',
});
console.log(result.value.name);    // 'Alice'
console.log(result.value.bio);     // 'Multiple spaces'
```

**Raison :** C'est intentionnel. La normalisation supprime les espaces inutiles.

**Si vous besoin de préserver les espaces :**

```typescript
// ❌ Ce n'est PAS supporté
// Le binôme 4 normalise toujours

// ✅ Stockez les espaces ailleurs
const member = {
  ...draft,
  rawBio: userInput.bio,  // Version non normalisée (attention : validation à faire !)
};
```

---

## Problèmes de fichiers

### 1. "Mon fichier n'est pas reconnu"

**Symptôme :**
```typescript
const descriptor = describeFile('video.mov');
console.log(descriptor);  // null
```

**Cause :** L'extension n'est pas dans la liste supportée.

**Solution :**

```typescript
// Extensions supportées :
// image: jpg, jpeg, png, gif, webp, svg
// video: mp4, webm, mov, m4v
// audio: mp3, wav, ogg, m4a, aac

// ✅ Vérifier l'extension
console.log(inferMediaKind('video.mp4'));  // 'video'
console.log(inferMediaKind('audio.wav'));  // 'audio'

// Si vous avez besoin d'autres formats, c'est une modification
// qui doit être proposée et coordonnée (change le contrat !).
```

### 2. "Les caractères spéciaux disparaissent"

**Symptôme :**
```typescript
console.log(sanitizeFileName('Mon CV été 2026!.pdf'));
// Output: 'mon-cv-te-2026.pdf'
// Les accents sont supprimés !
```

**Cause :** `sanitizeFileName` remplace les caractères non-ASCII par `-`.

**Solution :**

```typescript
// Comportement attendu : normaliser les noms pour la compatibilité
// Les accents ne sont pas portables sur tous les systèmes

// ✅ Si vous avez besoin de l'original
const original = 'Mon CV été 2026!.pdf';
const sanitized = sanitizeFileName(original);
// Conserver 'original' ailleurs si nécessaire
const member = {
  image: sanitized,        // 'mon-cv-te-2026.pdf'
  imageOriginalName: original,  // Votre propre champ
};
```

### 3. "Le chemin asset commence par 'assets/' mais mon serveur l'a ailleurs"

**Symptôme :**
```typescript
// Binôme 4 retourne :
// 'assets/images/portrait.png'

// Mais votre serveur l'attend à :
// '/uploads/portrait.png'
```

**Solution :**

Gérez cette transformation dans le binôme 2 ou 3, pas dans le binôme 4 :

```typescript
// src/services/MemberService.ts (Binôme 2)
function mapAssetPath(path: string): string {
  if (path.startsWith('assets/')) {
    // Remapper selon votre infrastructure
    return '/api/uploads' + path.replace('assets', '');
  }
  return path;  // URL externe, garder tel quel
}

// Utilisation
const member = await IndexedDBService.getMember(id);
const displayUrl = mapAssetPath(member.image);
```

### 4. "Mon application reçoit 'EACCES: permission denied'"

**Cause :** Tentative d'écrire dans un répertoire sans permissions.

**Solution :**

```typescript
// Le binôme 4 retourne des CHEMINS, pas des opérations de fichier
// C'est au binôme 2 de gérer l'upload/stockage

// ✅ Bon workflow :
// 1. Binôme 4 : retourne 'assets/images/portrait.png'
// 2. Binôme 2 : reçoit le fichier via formData
// 3. Binôme 2 : écrit dans le bon répertoire
// 4. Binôme 3 : affiche depuis le chemin normalisé
```

---

## Problèmes d'affichage (UI)

### 1. "Le formulaire ne s'affiche pas"

**Symptôme :**
```typescript
const container = document.getElementById('editor');
if (!container) {
  console.error('Conteneur null !');
}
```

**Solutions :**

```typescript
// 1. Vérifier que le HTML existe
// <div id="editor"></div>

// 2. Vérifier que le JS s'exécute après le DOM
// Bonne pratique : charger le script en fin de body

// 3. Vérifier qu'on utilise le bon ID
const container = document.getElementById('app-editor');  // Pas 'editor' !

// 4. Vérifier que le conteneur est visible
container.style.display = 'block';  // Si c'était display: none

// 5. Vérifier le z-index
container.style.zIndex = '1000';  // Si caché sous autre élément
```

### 2. "Le formulaire affiche des erreurs bizarres"

**Symptôme :**
```
email: Adresse e-mail invalide.
website: website doit être une URL ou un chemin assets/ ou un chemin local valide.
```

**Solution :**

```typescript
// Affichage des erreurs détaillées pour déboguer
const result = validateCvDraft(draft);
result.issues.forEach(issue => {
  console.log(`${issue.field}: ${issue.message}`);
  console.log(`Valeur entrée: ${draft[issue.field]}`);
});

// ✅ Exemple de débugage
if (result.issues.some(i => i.field === 'email')) {
  const emailValue = draft.email;
  console.log('Email que le binôme 4 a rejeté :', emailValue);
  console.log('Pattern attendu : /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/');
  console.log('Test :', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue));
}
```

### 3. "Les compétences s'affichent sur une seule ligne"

**Symptôme :**
```
skills: "TypeScript Node.js React"  // Doit être ["TypeScript", "Node.js", "React"]
```

**Cause :** Vous avez une chaîne au lieu d'une array, ou vous n'avez pas utilisé `splitMultilineList`.

**Solution :**

```typescript
import { splitMultilineList } from '../utils/Validator';

// ❌ MAUVAIS
const skills = userInput.split(' ');  // Peut échouer sur "C++"

// ✅ BON
const skills = splitMultilineList(userInput);
// Accepte : "TypeScript\nNode.js,React;C++"
// Retourne : ["TypeScript", "Node.js", "React", "C++"]
```

### 4. "L'image du CV ne charge pas"

**Symptôme :**
```html
<img src="assets/images/portrait.png" />
<!-- Erreur 404 dans la console -->
```

**Solutions :**

```typescript
// 1. Vérifier que le fichier existe
// assets/images/portrait.png doit exister physiquement

// 2. Vérifier le chemin
console.log(member.image);  // Doit être 'assets/images/...'

// 3. Ajouter un fallback
const img = document.createElement('img');
img.src = member.image;
img.onerror = () => {
  img.src = 'assets/images/default-avatar.png';  // Image par défaut
};

// 4. Vérifier la base URL
// Si l'app est sur https://example.com/app/
// le chemin 'assets/images/...' devient
// https://example.com/app/assets/images/...
// Doit être correct sur le serveur !
```

---

## Problèmes de performance

### 1. "Le formulaire remet à zéro quand je change de champ"

**Cause :** Mauvaise gestion de l'état.

**Solution :**

```typescript
// ❌ MAUVAIS
class CvEditor {
  render(container) {
    const form = document.createElement('form');
    form.addEventListener('change', () => {
      // Re-rendre le formulaire entier !
      this.render(container);  // Perte des données
    });
  }
}

// ✅ BON
class CvEditor {
  render(container) {
    const form = document.createElement('form');
    const inputs = new Map();
    
    form.addEventListener('change', (e) => {
      // Juste mettre à jour la valeur en mémoire
      inputs.get(e.target.name).value = e.target.value;
    });
  }
}
```

### 2. "L'application ralentit quand je valide"

**Cause :** La validation est appelée trop souvent (ex: sur chaque keystroke).

**Solution :**

```typescript
// ❌ MAUVAIS
input.addEventListener('input', (e) => {
  const result = validateCvDraft(getDraftFromForm());
  // Validé 100 fois à la seconde !
});

// ✅ BON : Utiliser un debounce
function debounce(fn, delay) {
  let timeoutId;
  return function(...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

input.addEventListener('input', debounce(() => {
  const result = validateCvDraft(getDraftFromForm());
  // Validé seulement après 300ms d'inactivité
}, 300));

// OU : Valider seulement à la soumission
form.addEventListener('submit', () => {
  const result = validateCvDraft(getDraftFromForm());
});
```

### 3. "sanitizeFileName est lent sur gros fichiers"

**Cause :** Vous appelez `sanitizeFileName` sur un gros array.

**Solution :**

```typescript
// ❌ MAUVAIS
const files = largeArray.map(f => sanitizeFileName(f.name));
// O(n) - acceptable

// ✅ BON : Utiliser un cache si possible
const cache = new Map<string, string>();

function sanitizeFileNameCached(name: string): string {
  if (cache.has(name)) {
    return cache.get(name)!;
  }
  const result = sanitizeFileName(name);
  cache.set(name, result);
  return result;
}
```

---

## Testing et debugging

### 1. "Comment tester le binôme 4 ?"

```typescript
// Lancer les tests smoke
npm test

// Exemple de test personnalisé
import { validateCvDraft } from './src/utils/Validator';

function testValidation() {
  const testCases = [
    {
      input: { name: 'Alice', email: 'alice@example.com' },
      expected: true,
      description: 'CV valide',
    },
    {
      input: { name: '', email: 'alice@example.com' },
      expected: false,
      description: 'Nom vide',
    },
  ];

  for (const tc of testCases) {
    const result = validateCvDraft(tc.input);
    const pass = result.valid === tc.expected;
    console.log(`${pass ? '✓' : '✗'} ${tc.description}`);
  }
}

testValidation();
```

### 2. "Comment déboguer une validation complexe ?"

```typescript
// Utiliser console.log avec des points de contrôle
function validateCvDraftDebug(draft: Partial<CvDraft>) {
  console.log('Input draft:', draft);
  
  const name = normalizeText(draft.name);
  console.log('Normalized name:', name);
  
  const issues: ValidationIssue[] = [];
  
  if (!name) {
    issues.push({ field: 'name', message: 'Le nom est obligatoire.' });
    console.log('Name validation failed');
  }
  
  if (issues.length > 0) {
    console.log('Validation issues:', issues);
  }
  
  return { valid: issues.length === 0, value: /* ... */, issues };
}
```

### 3. "Le smoke test échoue, comment diagnostiquer ?"

```bash
# Lancer le test avec output détaillé
npm test 2>&1 | head -50

# Ou compiler en mode verbose
npx tsc --listFilesOnly
npx tsc --pretty false

# Ou exécuter directement
node dist/tests/smoke.test.js
```

### 4. "Comment vérifier que le formulaire fonctionne ?"

```typescript
// Test manuel dans le console
const container = document.getElementById('editor');
const editor = createCvEditor(container, { name: 'Test' }, {
  onSave: (draft) => console.log('Saved:', draft),
  onCancel: () => console.log('Cancelled'),
});

// Vérifier l'état
console.log(editor.getDraft());
```

---

## Checklist de debugging

- [ ] Avez-vous typé correctement ? (`NormalizedCvDraft` vs `Partial<CvDraft>`)
- [ ] Avez-vous appelé `validateCvDraft()` avant d'utiliser les données ?
- [ ] Avez-vous vérifié que `result.valid && result.value` ?
- [ ] Avez-vous utilisé `describeFile()` pour les chemins de fichiers ?
- [ ] Avez-vous utilisé `sanitizeFileName()` pour les noms ?
- [ ] Avez-vous utilisé `splitMultilineList()` pour les listes ?
- [ ] Les conteneurs DOM existent-ils (`getElementById` non-null) ?
- [ ] Les dépendances npm sont-elles installées ? (`npm install`)
- [ ] Le TypeScript compile-t-il ? (`npm run build`)
- [ ] Les tests passent-ils ? (`npm test`)

---

## Ressources

- Documentation complète : [docs/BINOME_4_GUIDE.md](./BINOME_4_GUIDE.md)
- Guide d'intégration : [docs/INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
- Tests : [tests/smoke.test.ts](../tests/smoke.test.ts)
- Source : [src/utils/Validator.ts](../src/utils/Validator.ts), [src/utils/FileHandler.ts](../src/utils/FileHandler.ts)

