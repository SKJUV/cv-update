# Documentation du Binôme 4 : Index

Bienvenue dans la documentation complète du binôme 4. Voici comment trouver ce que vous cherchez.

## 📚 Documents disponibles

### [BINOME_4_GUIDE.md](./BINOME_4_GUIDE.md)
**Le guide complet pour comprendre et utiliser les fichiers du binôme 4.**

**Contenu :**
- Architecture générale
- Description détaillée de chaque fichier (Validator, FileHandler, CvEditor)
- Types et interfaces
- Flux de données complet
- Cas d'usage pratiques
- Bonnes pratiques
- Pièges à éviter
- Checklist d'implémentation

**Quand le lire ?**
- ✅ Première fois que vous utilisez le binôme 4
- ✅ Vous débogez un problème de validation
- ✅ Vous ne comprenez pas comment fonctionne CvEditor
- ✅ Vous avez besoin d'exemples de code

### [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
**Guide pour les autres binômes : comment intégrer le binôme 4 dans votre travail.**

**Contenu par équipe :**

**Binôme 1 (Socle technique) :**
- Structure HTML requise
- Organisation des conteneurs
- Gestion des assets

**Binôme 2 (Données) :**
- Alignement des types
- Intégration au service MemberService
- Schéma IndexedDB

**Binôme 3 (Affichage) :**
- Comment afficher les données du binôme 4
- Intégration du formulaire de modification
- Gestion des URLs et chemins

**Contenu partagé :**
- Flux complet d'intégration (diagramme)
- Contraintes et hypothèses
- Checklist d'intégration par binôme
- Erreurs courantes et solutions

**Quand le lire ?**
- ✅ Vous êtes du binôme 1, 2 ou 3
- ✅ Vous intégrez le travail du binôme 4
- ✅ Vous ne savez pas comment utiliser CvEditor
- ✅ Vous avez une erreur d'intégration

### [DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)
**Guide pour diagnostiquer et résoudre les problèmes.**

**Contenu :**
- Erreurs TypeScript courantes
- Problèmes de validation
- Problèmes de fichiers
- Problèmes d'affichage (UI)
- Problèmes de performance
- Testing et debugging

**Quand le lire ?**
- ✅ Vous avez une erreur et ne savez pas pourquoi
- ✅ Quelque chose ne fonctionne pas comme attendu
- ✅ Vous avez un warning TypeScript
- ✅ Vous voulez optimiser la performance

---

## 🎯 Navigation rapide par besoin

### Je suis nouveau et je veux comprendre le binôme 4
→ **[BINOME_4_GUIDE.md](./BINOME_4_GUIDE.md)** - Sections :
- Architecture générale
- Les fichiers du binôme 4

### Je suis du binôme 1 et je dois intégrer
→ **[INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)** - Section :
- Pour le Binôme 1 (Socle technique)

### Je suis du binôme 2 et je dois intégrer
→ **[INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)** - Section :
- Pour le Binôme 2 (Données et persistance)

### Je suis du binôme 3 et je dois intégrer
→ **[INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)** - Section :
- Pour le Binôme 3 (Affichage)

### Je veux des exemples de code
→ **[BINOME_4_GUIDE.md](./BINOME_4_GUIDE.md)** - Sections :
- Validator : voir tous les exemples de `validateCvDraft()`
- FileHandler : voir tous les exemples de `sanitizeFileName()`, etc.
- CvEditor : voir l'exemple complet d'utilisation

### J'ai une erreur TypeScript
→ **[DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)** - Section :
- Erreurs TypeScript courantes

### La validation rejette mes données
→ **[DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)** - Section :
- Problèmes de validation

### Les fichiers ne sont pas reconnus
→ **[DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)** - Section :
- Problèmes de fichiers

### L'interface du formulaire ne fonctionne pas
→ **[DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)** - Section :
- Problèmes d'affichage (UI)

### L'application est lente
→ **[DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)** - Section :
- Problèmes de performance

### Je veux modifier le binôme 4
→ ⚠️ **N'oubliez pas :** Le binôme 4 fournit un contrat. Les modifications affectent tous les utilisateurs. Coordonnez avec les autres binômes avant de changer :
- Types (Validator, FileHandler)
- Extensions supportées (FileHandler)
- Règles de validation (Validator)
- Apparence CSS (CvEditor)

---

## 📋 Référence rapide

### Types principaux

```typescript
import {
  // Validator
  CvDraft,
  NormalizedCvDraft,
  ValidationResult,
  ValidationIssue,
  validateCvDraft,
  normalizeDraft,
  splitMultilineList,
  stringifyList,
} from './src/utils/Validator';

import {
  // FileHandler
  MediaKind,
  FileDescriptor,
  sanitizeFileName,
  getFileExtension,
  inferMediaKind,
  isSupportedMediaFile,
  resolveAssetPath,
  describeFile,
} from './src/utils/FileHandler';

import {
  // CvEditor
  CvEditor,
  CvEditorOptions,
  createCvEditor,
} from './src/components/CvEditor';
```

### Extension supportées

| Type | Extensions |
|------|-----------|
| image | jpg, jpeg, png, gif, webp, svg |
| video | mp4, webm, mov, m4v |
| audio | mp3, wav, ogg, m4a, aac |

### Champs de NormalizedCvDraft

- `id?: string` - Identifiant unique
- `name: string` - Obligatoire, non-vide
- `headline: string` - Titre / accroche
- `bio: string` - Description libre
- `email: string` - Email validé ou vide
- `phone: string` - Numéro de téléphone
- `location: string` - Localisation
- `website: string` - URL ou chemin validé
- `image: string` - Chemin asset ou URL
- `video: string` - Chemin asset ou URL
- `audio: string` - Chemin asset ou URL
- `skills: string[]` - Liste de compétences
- `highlights: string[]` - Points forts

---

## ⚡ Utilisation rapide

### Valider un CV

```typescript
import { validateCvDraft } from './src/utils/Validator';

const result = validateCvDraft({
  name: 'Alice',
  email: 'alice@example.com',
  website: 'https://alice.dev',
});

if (result.valid && result.value) {
  console.log('Données valides:', result.value);
  // Sauvegarder...
} else {
  console.error('Erreurs:', result.issues);
}
```

### Créer un formulaire

```typescript
import { createCvEditor } from './src/components/CvEditor';

createCvEditor(
  document.getElementById('editor'),
  { name: 'Alice' },
  {
    onSave: (draft) => console.log('Sauvegardé:', draft),
    onCancel: () => console.log('Annulé'),
  }
);
```

### Gérer un fichier

```typescript
import { describeFile } from './src/utils/FileHandler';

const descriptor = describeFile('portrait.png');
if (descriptor) {
  console.log(descriptor.path);  // 'assets/images/portrait.png'
}
```

---

## 🔗 Fichiers source

- **Validator** : [src/utils/Validator.ts](../src/utils/Validator.ts)
- **FileHandler** : [src/utils/FileHandler.ts](../src/utils/FileHandler.ts)
- **CvEditor** : [src/components/CvEditor.ts](../src/components/CvEditor.ts)
- **Tests** : [tests/smoke.test.ts](../tests/smoke.test.ts)

---

## 💡 Conseils d'apprentissage

1. **Commencez par la structure :** Lisez [Architecture générale](./BINOME_4_GUIDE.md#architecture-générale) pour comprendre comment les 3 fichiers interagissent.

2. **Explorez les types :** Comprenez `CvDraft` vs `NormalizedCvDraft` - c'est la clé.

3. **Testez localement :** Ouvrez `tests/smoke.test.ts` et lancez `npm test` pour voir les cas de test.

4. **Construisez un exemple :** Créez un petit projet avec CvEditor et comprenez le flux de validation.

5. **Débogez progressivement :** Si quelque chose casse, consultez [DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md).

---

## ❓ FAQ

**Q: Puis-je modifier le binôme 4 pour ajouter un champ ?**
R: Techniquement oui, mais cela change le contrat. Coordonnez d'abord avec les autres binômes.

**Q: Pourquoi la validation normalise-t-elle les données ?**
R: Pour garantir une cohérence. Les données en base doivent être propres et prévisibles.

**Q: Que se passe-t-il si je ne valide pas ?**
R: Vous risquez de stocker des données invalides, corruption d'affichage, erreurs métier.

**Q: Puis-je bypasser la validation ?**
R: Techniquement oui, mais c'est une mauvaise idée. Utilisez `normalizeDraft()` pour les données de confiance.

**Q: Comment ajouter une extension de fichier supportée ?**
R: Modifiez `EXTENSION_MAP` dans `FileHandler.ts`. Coordonnez avec les autres binômes.

---

## 📞 Support

Pour les questions ou problèmes :
1. Cherchez dans ces documents
2. Vérifiez [DEBUGGING_GUIDE.md](./DEBUGGING_GUIDE.md)
3. Lancez les tests : `npm test`
4. Contactez le binôme 4 avec le contexte spécifique

---

**Dernière mise à jour :** 12 mai 2026  
**Version du binôme 4 :** 1.0.0 (stable)

