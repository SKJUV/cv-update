# Guide d'intégration du binôme 4 pour les autres équipes

Ce document explique comment utiliser et intégrer les composants du binôme 4 dans votre travail.

## Pour le Binôme 1 (Socle technique)

### Qu'avez-vous besoin de faire ?

Le binôme 1 doit :
1. Fournir un conteneur DOM pour le formulaire du binôme 4
2. Intégrer les assets (images, vidéos, audio) dans `index.html`
3. Charger `main.ts` qui bootstrap l'application

### Exemple d'intégration dans `index.html`

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CV Refait</title>
  <link rel="stylesheet" href="styles/main.css">
</head>
<body>
  <!-- Zone pour l'affichage de la liste des CVs -->
  <div id="app-list"></div>

  <!-- Zone pour l'éditeur du binôme 4 -->
  <div id="app-editor" style="display: none;"></div>

  <!-- Zone pour l'affichage détaillé (binôme 3) -->
  <div id="app-viewer"></div>

  <!-- Bootstrap TypeScript -->
  <script type="module" src="dist/src/main.js"></script>
</body>
</html>
```

### Chargement des assets

L'éditeur du binôme 4 gère les chemins `assets/images/`, `assets/videos/`, `assets/audio/`. Assurez-vous que la structure existe :

```
assets/
  ├── images/        (créé par binôme 4)
  ├── videos/        (créé par binôme 4)
  └── audio/         (créé par binôme 4)
```

**Rien à faire pour le binôme 1** : les chemins sont gérés automatiquement par `FileHandler`.

---

## Pour le Binôme 2 (Données et persistance)

### Qu'avez-vous besoin de faire ?

Le binôme 2 doit :
1. Définir le type `Member` qui extend ou inclut `NormalizedCvDraft`
2. Accepter les données normalisées du binôme 4 dans `MemberService`
3. Persister via IndexedDB

### Alignement des types

```typescript
// src/models/Member.ts (Binôme 2)
import { NormalizedCvDraft } from '../utils/Validator';

export interface Member extends NormalizedCvDraft {
  // Vos champs additionnels si nécessaire
  createdAt: number;
  updatedAt: number;
  archived?: boolean;
}
```

### Intégration du service

```typescript
// src/services/MemberService.ts (Binôme 2)
import { NormalizedCvDraft } from '../utils/Validator';
import { Member } from '../models/Member';
import { IndexedDBService } from './IndexedDBService';

export class MemberService {
  // Sauvegarder un CV éditée (données du binôme 4)
  static async saveCv(draft: NormalizedCvDraft): Promise<Member> {
    const member: Member = {
      ...draft,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    
    return IndexedDBService.saveMember(member);
  }

  // Charger pour édition
  static async getMemberForEdit(id: string): Promise<Partial<NormalizedCvDraft>> {
    const member = await IndexedDBService.getMember(id);
    return {
      id: member.id,
      name: member.name,
      headline: member.headline,
      bio: member.bio,
      email: member.email,
      phone: member.phone,
      location: member.location,
      website: member.website,
      image: member.image,
      video: member.video,
      audio: member.audio,
      skills: member.skills,
      highlights: member.highlights,
    };
  }
}
```

### Schéma IndexedDB

```typescript
// Assurez-vous que votre store IndexedDB accepte tous les champs de NormalizedCvDraft
const dbName = 'CvRefaitDB';
const storeName = 'members';

// Clés minimales requises :
// - id (primary key)
// - name
// - headline, bio, email, phone, location, website
// - image, video, audio (URLs ou chemins assets/)
// - skills, highlights (arrays)
```

**Important** : N'acceptez que `NormalizedCvDraft` validé du binôme 4. Ne faites jamais confiance aux données brutes d'un formulaire.

---

## Pour le Binôme 3 (Affichage)

### Qu'avez-vous besoin de faire ?

Le binôme 3 doit :
1. Afficher les données d'un `Member` (qui hérite de `NormalizedCvDraft`)
2. Fournir un bouton "Modifier" qui ouvre l'éditeur du binôme 4
3. Gérer l'affichage des médias (image, vidéo, audio)

### Exemple de CvViewer utilisant les données du binôme 4

```typescript
// src/components/CvViewer.ts (Binôme 3)
import { NormalizedCvDraft } from '../utils/Validator';

export class CvViewer {
  private member: NormalizedCvDraft;

  constructor(member: NormalizedCvDraft) {
    this.member = member;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';

    const article = document.createElement('article');
    article.className = 'cv-viewer';

    // Afficher l'image du binôme 4 (chemin normalisé)
    if (this.member.image) {
      const img = document.createElement('img');
      img.src = this.member.image;  // Ex: 'assets/images/portrait.png'
      img.alt = `Photo de ${this.member.name}`;
      article.appendChild(img);
    }

    // Afficher le nom (garanti non-vide par le binôme 4)
    const heading = document.createElement('h1');
    heading.textContent = this.member.name;
    article.appendChild(heading);

    // Afficher le titre
    if (this.member.headline) {
      const subtitle = document.createElement('h2');
      subtitle.textContent = this.member.headline;
      article.appendChild(subtitle);
    }

    // Afficher les compétences (array garanti par le binôme 4)
    if (this.member.skills.length > 0) {
      const skillsSection = document.createElement('section');
      skillsSection.className = 'cv-viewer__skills';

      const skillsHeading = document.createElement('h3');
      skillsHeading.textContent = 'Compétences';
      skillsSection.appendChild(skillsHeading);

      const skillsList = document.createElement('ul');
      for (const skill of this.member.skills) {
        const li = document.createElement('li');
        li.textContent = skill;
        skillsList.appendChild(li);
      }
      skillsSection.appendChild(skillsList);
      article.appendChild(skillsSection);
    }

    // Afficher la vidéo (chemin normalisé par le binôme 4)
    if (this.member.video) {
      const videoSection = document.createElement('section');
      videoSection.className = 'cv-viewer__video';

      const video = document.createElement('video');
      video.src = this.member.video;  // Ex: 'assets/videos/intro.mp4'
      video.controls = true;
      videoSection.appendChild(video);
      article.appendChild(videoSection);
    }

    // Ajouter un bouton "Modifier"
    const editButton = document.createElement('button');
    editButton.textContent = 'Modifier ce CV';
    editButton.addEventListener('click', () => {
      // Déclencher l'ouverture de l'éditeur du binôme 4
      window.dispatchEvent(
        new CustomEvent('edit-member', { detail: { memberId: this.member.id } })
      );
    });
    article.appendChild(editButton);

    container.appendChild(article);
  }
}
```

### Intégration avec le formulaire du binôme 4

```typescript
// Quelque part dans le code du binôme 3
import { CvViewer } from './CvViewer';
import { createCvEditor } from './CvEditor';

export class MemberDetailView {
  async showMember(memberId: string) {
    // 1. Charger les données via le binôme 2
    const member = await MemberService.getMemberById(memberId);

    // 2. Afficher la vue détaillée
    const viewerContainer = document.getElementById('viewer');
    const viewer = new CvViewer(member);
    viewer.render(viewerContainer);

    // 3. Écouter le clic sur "Modifier"
    window.addEventListener('edit-member', (event: any) => {
      if (event.detail.memberId === memberId) {
        this.openEditor(member);
      }
    });
  }

  openEditor(member: NormalizedCvDraft) {
    // 4. Créer l'éditeur du binôme 4
    const editorContainer = document.getElementById('editor');
    editorContainer.style.display = 'block';

    createCvEditor(editorContainer, member, {
      onSave: async (draft) => {
        // 5. Sauvegarder via le binôme 2
        await MemberService.saveCv(draft);

        // 6. Rafraîchir la vue
        editorContainer.style.display = 'none';
        this.showMember(member.id!);
      },
      onCancel: () => {
        editorContainer.style.display = 'none';
      },
    });
  }
}
```

### Points d'attention pour l'affichage des médias

```typescript
// ✅ CORRECT : Accepter les chemins du binôme 4
const imgElement = document.createElement('img');
imgElement.src = member.image;  // Peut être :
                                 // - 'assets/images/photo.png'
                                 // - 'https://example.com/photo.png'
                                 // - '/autre/chemin.png'
                                 // - ''

// ✅ CORRECT : Vérifier si le chemin existe avant afficher
if (member.image) {
  // Afficher l'image
}

// ❌ INCORRECT : Assumeur un format spécifique
if (member.image.startsWith('assets/')) {
  // Risque si c'est une URL externe !
}
```

---

## Flux complet d'intégration

```
┌─────────────────────────────────────────────────────────────┐
│ Binôme 1 : Page HTML + conteneurs                          │
└──────────────────────┬──────────────────────────────────────┘
                       │
         ┌─────────────┴──────────────┐
         │                            │
         ↓                            ↓
    ┌──────────────┐         ┌──────────────────┐
    │ Binôme 2     │         │ Binôme 3         │
    │ Services     │ ◄─────► │ Affichage (View) │
    │ IndexedDB    │         │ (CvViewer)       │
    └──────────────┘         └────────┬─────────┘
         ▲                            │
         │                            │ Clique "Modifier"
         │                            ↓
         │                    ┌──────────────────┐
         │                    │ Binôme 4         │
         │                    │ CvEditor         │
         │                    │ (formulaire)     │
         │                    └────────┬─────────┘
         │                             │
         │ Valide + Normalise          │
         │ Validator + FileHandler     │
         │                             │
         │                    ┌────────┴──────────┐
         │                    │ onSave callback   │
         └────────────────────┤ saveCv(draft)    │
                              └───────────────────┘
```

---

## Contraintes et hypothèses

### Ce que le binôme 4 GARANTIT

- ✅ `NormalizedCvDraft.name` est toujours non vide
- ✅ Tous les champs optionnels sont normalisés en `''` (chaîne vide) ou `[]` (array vide)
- ✅ Les URLs et chemins ont validé un pattern basique
- ✅ Les noms de fichiers sont sains (pas de `..`, caractères invalides, etc.)
- ✅ Les listes (`skills`, `highlights`) ne contiennent jamais de chaînes vides

### Ce que le binôme 4 NE GARANTIT PAS

- ❌ Que les URLs pointent vers des ressources valides (403, 404, etc.)
- ❌ Que les chemins `assets/` existent physiquement
- ❌ Que les données soient métier valides (ex: email inexistant dans le contexte)
- ❌ L'ordre des champs ou la structure JSON (peuvent changer entre versions)

### Implications

**Binôme 2 :** Vous devez ajouter votre propre validation métier (ex: vérifier l'unicité de l'email).

**Binôme 3 :** Vous devez gérer les erreurs de chargement de ressources (images cassées, vidéos indisponibles).

---

## Checklist d'intégration

### Binôme 1
- [ ] `index.html` contient `<div id="app-editor"></div>`
- [ ] `index.html` charge `main.ts` via `<script type="module">`
- [ ] `styles/main.css` existe (même vide)
- [ ] Dossiers `assets/images/`, `assets/videos/`, `assets/audio/` existent

### Binôme 2
- [ ] Type `Member` accepte `NormalizedCvDraft`
- [ ] `MemberService.saveCv()` accepte un `NormalizedCvDraft`
- [ ] `IndexedDBService` stocke tous les champs de `NormalizedCvDraft`
- [ ] Les données sauvegardées peuvent être lues et éditées à nouveau

### Binôme 3
- [ ] `CvViewer` affiche les champs de `NormalizedCvDraft`
- [ ] Un événement ou callback déclenche l'ouverture de l'éditeur
- [ ] Les chemins `assets/` et URLs externes sont traités correctement
- [ ] Les listes vides n'affichent pas de sections (ex: pas de "Compétences" si vide)

---

## Exemples d'erreurs courantes et leurs solutions

### Erreur : "Property 'email' does not exist on type 'Member'"

```typescript
// ❌ CAUSE
interface Member {
  id: string;
  name: string;
  // Manque les champs du binôme 4
}

// ✅ SOLUTION
import { NormalizedCvDraft } from '../utils/Validator';

interface Member extends NormalizedCvDraft {
  createdAt: number;
}
```

### Erreur : "Cannot read property 'skills' of null"

```typescript
// ❌ CAUSE
if (member.skills) {
  member.skills.forEach(...);  // Risque si skills est undefined
}

// ✅ SOLUTION
if (Array.isArray(member.skills) && member.skills.length > 0) {
  member.skills.forEach(...);
}

// OU (plus simple, puisque le binôme 4 garantit [] par défaut)
for (const skill of member.skills || []) {
  // ...
}
```

### Erreur : "Image doesn't load from 'portrait.png'"

```typescript
// ❌ CAUSE : Accès direct au nom de fichier
img.src = fileName;  // 'portrait.png' → erreur 404

// ✅ SOLUTION : Utiliser le chemin normalisé du binôme 4
img.src = member.image;  // 'assets/images/portrait.png'
```

### Erreur : "Email validation failed on save"

```typescript
// ❌ CAUSE : Binôme 4 a validé, mais pas assez
const result = validateCvDraft(draft);
if (result.valid && result.value) {
  // Binôme 4 a juste vérifié le format email
  // Pas l'unicité !
}

// ✅ SOLUTION : Ajouter votre propre validation au Binôme 2
async function saveMember(draft: NormalizedCvDraft) {
  // 1. Validation du binôme 4 (déjà passée)
  
  // 2. Validation métier du binôme 2
  if (draft.email) {
    const exists = await db.members
      .where('email')
      .equals(draft.email)
      .first();
    
    if (exists && exists.id !== draft.id) {
      throw new Error('Email déjà utilisé');
    }
  }
  
  // 3. Sauvegarder
  await IndexedDBService.saveMember(draft);
}
```

---

## Conclusion

Le binôme 4 fournit :
- **Un formulaire robuste** (`CvEditor`)
- **Une validation basique** (`Validator`)
- **Une gestion des fichiers** (`FileHandler`)

Les autres binômes doivent :
- **Binôme 1** : Fournir l'infrastructure HTML
- **Binôme 2** : Intégrer au stockage et ajouter la validation métier
- **Binôme 3** : Afficher les données de manière lisible et déclencher l'édition

Ensemble, ça forme une application cohérente et maintenable.

