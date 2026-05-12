# Guide d'intégration du binôme 2 : Données et persistance

Ce guide explique **comment les autres binômes utilisent le code du binôme 2** et comment l'intégrer.

## Résumé

Le binôme 2 fournit :
- **Member.ts** : Définition des types Member
- **IndexedDBService.ts** : Gestion de la base de données locale
- **MemberService.ts** : API métier pour charger/sauvegarder les membres

Les autres binômes utilisent `MemberService` pour accéder aux données.

---

## Dépendances : Qui dépend du binôme 2 ?

```
Binôme 2 (Données)
├── Binôme 1 (Socle) - main.ts utilise MemberService
├── Binôme 3 (Affichage) - Composants reçoivent des Member
└── Binôme 4 (Édition) - CvEditor modifie et sauvegarde via MemberService
```

**Ordre d'exécution :**
1. Binôme 2 initialise IndexedDB et MemberService
2. Binôme 1 initialise et appelle MemberService.getAllMembers()
3. Binômes 3 et 4 utilisent les données

---

## Ce que le binôme 2 DOIT fournir

### 1. `src/models/Member.ts`

Type/interface définissant la structure d'un CV.

```typescript
// src/models/Member.ts

export interface Member {
  id: string;
  name: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  bio?: string;
  image?: string;
  video?: string;
  audio?: string;
  website?: string;
  skills: string[];
  highlights: string[];
}
```

**Point clé :** Tous les champs optionnels SAUF :
- `id` : Identifiant unique
- `name` : Obligatoire pour les validations
- `skills` : Toujours un array (même vide)
- `highlights` : Toujours un array (même vide)

### 2. `src/services/IndexedDBService.ts`

Wrapper autour d'IndexedDB.

```typescript
// src/services/IndexedDBService.ts

export class IndexedDBService {
  private static db: IDBDatabase | null = null;

  // Initialiser la BD
  static async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('CVDatabase', 1);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains('members')) {
          db.createObjectStore('members', { keyPath: 'id' });
        }
      };

      request.onsuccess = (event: any) => {
        this.db = event.target.result;
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Impossible d\'initialiser IndexedDB'));
      };
    });
  }

  // Ajouter ou mettre à jour
  static async put(member: Member): Promise<void> {
    const tx = this.db!.transaction('members', 'readwrite');
    const store = tx.objectStore('members');
    return new Promise((resolve, reject) => {
      store.put(member);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Impossible de sauvegarder'));
    });
  }

  // Récupérer un
  static async get(id: string): Promise<Member | null> {
    const tx = this.db!.transaction('members', 'readonly');
    const store = tx.objectStore('members');
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Impossible de charger'));
    });
  }

  // Récupérer tous
  static async getAll(): Promise<Member[]> {
    const tx = this.db!.transaction('members', 'readonly');
    const store = tx.objectStore('members');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Impossible de charger'));
    });
  }

  // Supprimer
  static async delete(id: string): Promise<void> {
    const tx = this.db!.transaction('members', 'readwrite');
    const store = tx.objectStore('members');
    return new Promise((resolve, reject) => {
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error('Impossible de supprimer'));
    });
  }
}
```

### 3. `src/services/MemberService.ts`

API métier pour les membres.

```typescript
// src/services/MemberService.ts
import { Member } from '../models/Member';
import { IndexedDBService } from './IndexedDBService';
import { validateCvDraft, normalizeDraft } from '../utils/Validator';

export class MemberService {
  // Initialiser le service
  static async init(): Promise<void> {
    await IndexedDBService.init();
  }

  // Tous les membres
  static async getAllMembers(): Promise<Member[]> {
    return await IndexedDBService.getAll();
  }

  // Un membre par ID
  static async getMemberById(id: string): Promise<Member> {
    const member = await IndexedDBService.get(id);
    if (!member) {
      throw new Error(`Membre ${id} non trouvé`);
    }
    return member;
  }

  // Créer un nouveau membre
  static async createMember(draft: any): Promise<Member> {
    // Valider
    const result = validateCvDraft(draft);
    if (!result.valid) {
      throw new Error(`Validation échouée : ${result.issues.map(i => i.message).join(', ')}`);
    }

    // Normaliser
    const normalized = normalizeDraft(draft);

    // Créer l'objet
    const member: Member = {
      id: `member-${Date.now()}`,
      name: normalized.name,
      headline: normalized.headline,
      email: normalized.email,
      phone: normalized.phone,
      location: normalized.location,
      bio: normalized.bio,
      image: normalized.image,
      video: normalized.video,
      audio: normalized.audio,
      website: normalized.website,
      skills: normalized.skills,
      highlights: normalized.highlights,
    };

    // Sauvegarder
    await IndexedDBService.put(member);

    // Émettre l'événement
    window.dispatchEvent(
      new CustomEvent('member-saved', {
        detail: { memberId: member.id }
      })
    );

    return member;
  }

  // Mettre à jour un membre
  static async updateMember(id: string, draft: any): Promise<Member> {
    // Charger le membre existant
    const member = await this.getMemberById(id);

    // Valider
    const result = validateCvDraft(draft);
    if (!result.valid) {
      throw new Error(`Validation échouée : ${result.issues.map(i => i.message).join(', ')}`);
    }

    // Normaliser
    const normalized = normalizeDraft(draft);

    // Mettre à jour
    const updated: Member = {
      ...member,
      name: normalized.name,
      headline: normalized.headline,
      email: normalized.email,
      phone: normalized.phone,
      location: normalized.location,
      bio: normalized.bio,
      image: normalized.image,
      video: normalized.video,
      audio: normalized.audio,
      website: normalized.website,
      skills: normalized.skills,
      highlights: normalized.highlights,
    };

    // Sauvegarder
    await IndexedDBService.put(updated);

    // Émettre l'événement
    window.dispatchEvent(
      new CustomEvent('member-saved', {
        detail: { memberId: updated.id }
      })
    );

    return updated;
  }

  // Supprimer un membre
  static async deleteMember(id: string): Promise<void> {
    await IndexedDBService.delete(id);
    window.dispatchEvent(
      new CustomEvent('member-deleted', {
        detail: { memberId: id }
      })
    );
  }
}
```

---

## Comment les autres binômes utilisent le binôme 2

### Binôme 1 (Socle)

```typescript
// main.ts (binôme 1)

import { MemberService } from './services/MemberService';

async function init(): Promise<void> {
  // 1. Initialiser le service
  await MemberService.init();

  // 2. Charger les données
  const members = await MemberService.getAllMembers();

  // 3. Les passer aux composants
  const list = new MemberList(members);
  list.render(container);
}
```

### Binôme 3 (Affichage)

```typescript
// components/CvViewer.ts (binôme 3)

import { MemberService } from '../services/MemberService';
import { Member } from '../models/Member';

export class CvViewer {
  private member: Member | null = null;

  async render(container: HTMLElement): Promise<void> {
    // Charger un membre spécifique
    this.member = await MemberService.getMemberById(memberId);

    // Afficher
    const html = `<h1>${this.member.name}</h1>...`;
    container.innerHTML = html;
  }
}
```

### Binôme 4 (Édition)

```typescript
// components/CvEditor.ts (binôme 4)

import { MemberService } from '../services/MemberService';

export class CvEditor {
  async onSave(draft: any): Promise<void> {
    if (this.isNewMember) {
      // Créer
      await MemberService.createMember(draft);
    } else {
      // Mettre à jour
      await MemberService.updateMember(this.memberId, draft);
    }
  }
}
```

---

## Points d'intégration clés

### L'API de MemberService

Les trois méthodes principales :

```typescript
// Charger tous les membres
const members = await MemberService.getAllMembers();
// Retourne: Member[]

// Charger un membre
const member = await MemberService.getMemberById('id-123');
// Retourne: Member

// Créer ou mettre à jour
await MemberService.createMember(draft);
await MemberService.updateMember('id-123', draft);
// Émettent: 'member-saved' event
```

### Les événements de communication

Le binôme 2 DOIT émettre :

```typescript
// Après sauvegarde
window.dispatchEvent(
  new CustomEvent('member-saved', {
    detail: { memberId: 'id-123' }
  })
);

// Après suppression
window.dispatchEvent(
  new CustomEvent('member-deleted', {
    detail: { memberId: 'id-123' }
  })
);
```

### Le type Member

Utilisé partout :

```typescript
export interface Member {
  id: string;
  name: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  bio?: string;
  image?: string;
  video?: string;
  audio?: string;
  website?: string;
  skills: string[];
  highlights: string[];
}
```

---

## Initialisation du binôme 2

Au démarrage de l'app (dans main.ts du binôme 1) :

```typescript
import { MemberService } from './services/MemberService';

async function init(): Promise<void> {
  // 1. CRITIQUE : Initialiser le service
  await MemberService.init();

  // 2. Ensuite, charger les données
  const members = await MemberService.getAllMembers();

  // 3. Passer aux composants
  // ...
}
```

---

## Intégration avec Binôme 4 (Validator)

Le binôme 2 utilise le Validator du binôme 4 :

```typescript
// MemberService.ts
import { validateCvDraft, normalizeDraft } from '../utils/Validator';

// Avant de sauvegarder
const result = validateCvDraft(draft);
if (!result.valid) {
  throw new Error(`Erreur : ${result.issues[0].message}`);
}

// Normaliser les données
const normalized = normalizeDraft(draft);
```

---

## Checklist pour le binôme 2

### Modèles (Member.ts)
- [ ] `Member` interface avec tous les champs
- [ ] `id` obligatoire
- [ ] `name` obligatoire
- [ ] `skills` et `highlights` toujours array
- [ ] Autres champs optionnels

### IndexedDBService
- [ ] `init()` crée la base de données
- [ ] `put(member)` sauvegarde
- [ ] `get(id)` charge un
- [ ] `getAll()` charge tous
- [ ] `delete(id)` supprime

### MemberService
- [ ] `init()` initialise IndexedDB
- [ ] `getAllMembers()` retourne array
- [ ] `getMemberById(id)` retourne Member
- [ ] `createMember(draft)` crée et émet 'member-saved'
- [ ] `updateMember(id, draft)` met à jour et émet 'member-saved'
- [ ] `deleteMember(id)` supprime et émet 'member-deleted'
- [ ] Validation avant sauvegarde (utiliser Validator du B4)
- [ ] Normalisation avant sauvegarde (utiliser Validator du B4)

---

## Troubleshooting

### Erreur : "IndexedDB not supported"

```
SecurityError: The operation is insecure.
```

**Cause :** IndexedDB nécessite un contexte sécurisé (HTTPS ou localhost)  
**Solution :** 
- En développement : utiliser `http://localhost:...`
- En production : HTTPS obligatoire

### Erreur : "Member not found"

```
Error: Membre id-123 non trouvé
```

**Cause :** L'ID n'existe pas en base  
**Solution :** Vérifier l'ID avant d'appeler `getMemberById()`

```typescript
// ✅ BON : Vérifier d'abord
const members = await MemberService.getAllMembers();
const member = members.find(m => m.id === id);
if (!member) {
  console.log('Pas trouvé');
} else {
  // Utiliser
}
```

### Validation échoue toujours

```
Error: Validation échouée : le champ "name" est obligatoire
```

**Cause :** Le draft n'a pas tous les champs requis  
**Solution :** S'assurer que le draft a `name` et autres champs obligatoires

```typescript
// ❌ MAUVAIS
const draft = { email: 'test@example.com' };
await MemberService.createMember(draft);  // Échoue

// ✅ BON
const draft = {
  name: 'John Doe',
  email: 'test@example.com',
  skills: [],
  highlights: []
};
await MemberService.createMember(draft);
```

### L'événement 'member-saved' n'est pas écouté

**Cause :** Le listener n'est pas configuré avant l'appel  
**Solution :** S'assurer que le listener est configuré dans main.ts (binôme 1)

```typescript
// main.ts
window.addEventListener('member-saved', (event: any) => {
  console.log('Membre sauvegardé:', event.detail.memberId);
  // Rafraîchir la vue
});
```

---

## Références

- [../../src/models/Member.ts](../../src/models/Member.ts) - Exemple Member.ts
- [../../src/services/IndexedDBService.ts](../../src/services/IndexedDBService.ts) - Exemple IndexedDBService.ts
- [../../src/services/MemberService.ts](../../src/services/MemberService.ts) - Exemple MemberService.ts
- [binome-1-GUIDE.md](binome-1-GUIDE.md) - Binôme 1 (socle)
- [binome-3-GUIDE.md](binome-3-GUIDE.md) - Binôme 3 (affichage)
- [binome-4-GUIDE.md](binome-4-GUIDE.md) - Binôme 4 (édition)

