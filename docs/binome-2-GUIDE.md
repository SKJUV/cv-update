# Guide complet du binôme 2 : Données et persistance

Ce document décrit l'architecture, la structure et les bonnes pratiques pour les fichiers du binôme 2.

## Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Fichiers du binôme 2](#fichiers-du-binôme-2)
3. [Modèle de données](#modèle-de-données)
4. [Service IndexedDB](#service-indexeddb)
5. [Service métier](#service-métier)
6. [CRUD complet](#crud-complet)
7. [Bonnes pratiques](#bonnes-pratiques)
8. [Intégration avec autres binômes](#intégration-avec-autres-binômes)

---

## Vue d'ensemble

Le binôme 2 gère la **donnée et la persistance**. Votre responsabilité est de :

✅ Définir le type `Member` (contrat central)  
✅ Implémenter l'accès à IndexedDB  
✅ Fournir les opérations métier (CRUD)  
✅ Garantir la cohérence des données  
✅ Éviter la duplication ou les modifications sans coordination  

**Principes clés :**
- **Un seul lieu de vérité** : le modèle `Member`
- **Pas de logique UI** : les services ne manipulent pas le DOM
- **Validation métier** : au-delà de ce que le binôme 4 valide
- **Transactions propres** : gérer les erreurs IndexedDB

---

## Fichiers du binôme 2

### 1. `src/models/Member.ts`

**Rôle** : Définir le type central de l'application.

**Responsabilités :**
- Décrire tous les champs d'un membre
- Étendre `NormalizedCvDraft` du binôme 4
- Ajouter les métadonnées

**Structure de base :**

```typescript
// src/models/Member.ts
import { NormalizedCvDraft } from '../utils/Validator';

export interface Member extends NormalizedCvDraft {
  // Champs hérités du binôme 4 :
  // id, name, headline, bio, email, phone, location, website
  // image, video, audio, skills, highlights

  // Métadonnées du binôme 2 :
  createdAt: number;        // Timestamp de création
  updatedAt: number;        // Timestamp de dernière modif
  archived?: boolean;       // Soft delete
  notes?: string;           // Commentaires internes
}

export interface CreateMemberInput extends Partial<Member> {
  name: string;  // Obligatoire pour créer
}

export interface UpdateMemberInput extends Partial<Member> {
  // Tous les champs optionnels pour update
}

export function isValidMember(obj: unknown): obj is Member {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }

  const m = obj as any;
  return (
    typeof m.id === 'string' &&
    typeof m.name === 'string' &&
    typeof m.createdAt === 'number' &&
    typeof m.updatedAt === 'number'
  );
}
```

**Points importants :**

```typescript
// ✅ BON : Étendre NormalizedCvDraft
interface Member extends NormalizedCvDraft {
  createdAt: number;
}

// ❌ MAUVAIS : Dupliquer les champs
interface Member {
  id: string;
  name: string;  // Déjà dans NormalizedCvDraft !
  email: string;
  createdAt: number;
}
```

**Implication pour les autres binômes :**

```typescript
// Binôme 3 peut utiliser Member directement
const member: Member = await MemberService.getMemberById(id);
// Accès garanti à tous les champs du binôme 4 + métadonnées

// Binôme 4 peut retourner NormalizedCvDraft pour édition
const draft: NormalizedCvDraft = { name: 'Alice', ... };
// Compatible avec Member (peut être assigné)
```

---

### 2. `src/services/IndexedDBService.ts`

**Rôle** : Couche technique d'accès à IndexedDB.

**Responsabilités :**
- Gérer l'ouverture/fermeture de la base
- Exécuter les transactions
- Gérer les erreurs de la base
- Pas de logique métier

**Structure de base :**

```typescript
// src/services/IndexedDBService.ts
import { Member } from '../models/Member';

const DB_NAME = 'CvRefaitDB';
const DB_VERSION = 1;
const STORE_NAME = 'members';

export class IndexedDBService {
  private static db: IDBDatabase | null = null;

  // Initialiser la base de données
  static async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        console.error('Erreur IndexedDB :', request.error);
        reject(request.error);
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('IndexedDB initialisé');
        resolve();
      };

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        // Créer le store si inexistant
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          
          // Créer les index pour les requêtes rapides
          store.createIndex('name', 'name', { unique: false });
          store.createIndex('email', 'email', { unique: true });
          store.createIndex('createdAt', 'createdAt', { unique: false });
          
          console.log('Store créé avec index');
        }
      };
    });
  }

  // Lire un membre
  static async getMember(id: string): Promise<Member | null> {
    const store = this.getStore('readonly');
    
    return new Promise((resolve, reject) => {
      const request = store.get(id);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  // Lire tous les membres
  static async getAllMembers(): Promise<Member[]> {
    const store = this.getStore('readonly');
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  // Créer ou mettre à jour
  static async saveMember(member: Member): Promise<void> {
    const store = this.getStore('readwrite');
    
    return new Promise((resolve, reject) => {
      const request = store.put(member);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  // Supprimer (soft delete)
  static async deleteMember(id: string): Promise<void> {
    const store = this.getStore('readwrite');
    
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  // Rechercher par email
  static async getMemberByEmail(email: string): Promise<Member | null> {
    const store = this.getStore('readonly');
    const index = store.index('email');
    
    return new Promise((resolve, reject) => {
      const request = index.get(email);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result || null);
    });
  }

  // Récupérer un store transaction
  private static getStore(mode: IDBTransactionMode): IDBObjectStore {
    if (!this.db) {
      throw new Error('IndexedDB non initialisé');
    }
    
    const transaction = this.db.transaction(STORE_NAME, mode);
    return transaction.objectStore(STORE_NAME);
  }
}
```

**Patterns d'utilisation :**

```typescript
// ✅ BON : Utiliser les méthodes du service
const member = await IndexedDBService.getMember('id-1');

// ❌ MAUVAIS : Accéder directement à IndexedDB
const request = indexedDB.open('CvRefaitDB');
// Pas de gestion d'erreur centralisée !

// ✅ BON : Gérer les erreurs
try {
  await IndexedDBService.saveMember(member);
} catch (error) {
  console.error('Impossible de sauvegarder :', error);
}
```

---

### 3. `src/services/MemberService.ts`

**Rôle** : Logique métier et orchestration.

**Responsabilités :**
- CRUD haut niveau
- Validation métier (au-delà du binôme 4)
- Transformations de données
- Règles applicatives

**Structure de base :**

```typescript
// src/services/MemberService.ts
import { Member, CreateMemberInput, UpdateMemberInput } from '../models/Member';
import { IndexedDBService } from './IndexedDBService';
import { NormalizedCvDraft, validateCvDraft } from '../utils/Validator';

export class MemberService {
  // Initialiser au démarrage
  static async init(): Promise<void> {
    await IndexedDBService.init();
    console.log('MemberService initialisé');
  }

  // Créer un nouveau membre
  static async createMember(input: CreateMemberInput): Promise<Member> {
    // 1. Valider via le binôme 4
    const validation = validateCvDraft(input);
    if (!validation.valid || !validation.value) {
      throw new Error('Données invalides : ' + 
        validation.issues.map(i => i.message).join(', ')
      );
    }

    // 2. Validation métier supplémentaire
    if (input.email) {
      const existing = await IndexedDBService.getMemberByEmail(input.email);
      if (existing) {
        throw new Error('Email déjà utilisé');
      }
    }

    // 3. Créer le membre
    const now = Date.now();
    const member: Member = {
      ...validation.value,
      id: `member-${Date.now()}-${Math.random()}`,
      createdAt: now,
      updatedAt: now,
      archived: false,
    };

    // 4. Sauvegarder
    await IndexedDBService.saveMember(member);
    return member;
  }

  // Récupérer un membre
  static async getMemberById(id: string): Promise<Member> {
    const member = await IndexedDBService.getMember(id);
    if (!member) {
      throw new Error(`Membre ${id} non trouvé`);
    }
    return member;
  }

  // Récupérer tous les membres (non archivés)
  static async getAllMembers(): Promise<Member[]> {
    const all = await IndexedDBService.getAllMembers();
    return all.filter(m => !m.archived);
  }

  // Mettre à jour un membre
  static async updateMember(id: string, input: UpdateMemberInput): Promise<Member> {
    // 1. Récupérer le membre existant
    const existing = await this.getMemberById(id);

    // 2. Fusionner les données
    const updated = { ...existing, ...input };

    // 3. Valider via le binôme 4
    const validation = validateCvDraft(updated);
    if (!validation.valid || !validation.value) {
      throw new Error('Données invalides : ' + 
        validation.issues.map(i => i.message).join(', ')
      );
    }

    // 4. Validation métier supplémentaire
    if (input.email && input.email !== existing.email) {
      const other = await IndexedDBService.getMemberByEmail(input.email);
      if (other && other.id !== id) {
        throw new Error('Email déjà utilisé');
      }
    }

    // 5. Mettre à jour et sauvegarder
    const member: Member = {
      ...validation.value,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: Date.now(),
      archived: existing.archived,
    };

    await IndexedDBService.saveMember(member);
    return member;
  }

  // Supprimer (soft delete)
  static async archiveMember(id: string): Promise<void> {
    const member = await this.getMemberById(id);
    member.archived = true;
    member.updatedAt = Date.now();
    await IndexedDBService.saveMember(member);
  }

  // Restaurer un membre archivé
  static async restoreMember(id: string): Promise<Member> {
    const member = await this.getMemberById(id);
    member.archived = false;
    member.updatedAt = Date.now();
    await IndexedDBService.saveMember(member);
    return member;
  }

  // Rechercher par email
  static async getMemberByEmail(email: string): Promise<Member | null> {
    return IndexedDBService.getMemberByEmail(email);
  }

  // Compter les membres
  static async countMembers(): Promise<number> {
    const all = await this.getAllMembers();
    return all.length;
  }
}
```

**Patterns de validation :**

```typescript
// ✅ BON : Valider deux niveaux
static async createMember(input: CreateMemberInput): Promise<Member> {
  // Niveau 1 : Binôme 4 (format, structure)
  const validation = validateCvDraft(input);
  if (!validation.valid) throw new Error('Format invalide');

  // Niveau 2 : Binôme 2 (unicité, règles métier)
  if (input.email) {
    const existing = await IndexedDBService.getMemberByEmail(input.email);
    if (existing) throw new Error('Email déjà utilisé');
  }

  // Créer et sauvegarder
  const member: Member = { ...validation.value, /* ... */ };
  await IndexedDBService.saveMember(member);
}

// ❌ MAUVAIS : Valider deux fois la même chose
static async createMember(input: CreateMemberInput): Promise<Member> {
  const validation1 = validateCvDraft(input);
  const validation2 = validateCvDraft(input);  // Dupliqué !
}
```

---

## Modèle de données

### Structure complète

```typescript
interface Member extends NormalizedCvDraft {
  // Du binôme 4 (hérité) :
  id?: string;
  name: string;          // Obligatoire
  headline: string;      // Défaut: ''
  bio: string;           // Défaut: ''
  email: string;         // Défaut: ''
  phone: string;         // Défaut: ''
  location: string;      // Défaut: ''
  website: string;       // Défaut: ''
  image: string;         // Défaut: '' (chemin asset ou URL)
  video: string;         // Défaut: '' (chemin asset ou URL)
  audio: string;         // Défaut: '' (chemin asset ou URL)
  skills: string[];      // Défaut: []
  highlights: string[];  // Défaut: []

  // Du binôme 2 (ajouté) :
  createdAt: number;     // Timestamp de création
  updatedAt: number;     // Timestamp de modification
  archived?: boolean;    // Soft delete (défaut: false)
  notes?: string;        // Commentaires internes
}
```

### Index IndexedDB

```typescript
// À créer dans onupgradeneeded
const store = db.createObjectStore('members', { keyPath: 'id' });

// Index pour recherches rapides
store.createIndex('name', 'name', { unique: false });
store.createIndex('email', 'email', { unique: true });
store.createIndex('createdAt', 'createdAt', { unique: false });
store.createIndex('updatedAt', 'updatedAt', { unique: false });
```

---

## CRUD complet

### Create (Créer)

```typescript
// Créer un nouveau membre
const newMember = await MemberService.createMember({
  name: 'Alice Dupont',
  email: 'alice@example.com',
  headline: 'Développeuse TypeScript',
  skills: ['TypeScript', 'React', 'Node.js'],
});

console.log(newMember.id);         // Auto-généré
console.log(newMember.createdAt);  // Timestamp
console.log(newMember.updatedAt);  // Timestamp
```

### Read (Lire)

```typescript
// Lire un membre par ID
const member = await MemberService.getMemberById('member-1234567890');

// Lire tous les membres (non archivés)
const all = await MemberService.getAllMembers();

// Rechercher par email
const byEmail = await MemberService.getMemberByEmail('alice@example.com');
```

### Update (Mettre à jour)

```typescript
// Mettre à jour un membre
const updated = await MemberService.updateMember('member-1234567890', {
  headline: 'Nouvelle accroche',
  skills: ['TypeScript', 'React', 'Vue.js'],  // Remplace les anciennes
  phone: '+33612345678',
});

// Attention : updatedAt est automatiquement changé
console.log(updated.updatedAt);  // Nouveau timestamp
```

### Delete (Supprimer)

```typescript
// Soft delete (archiver)
await MemberService.archiveMember('member-1234567890');

// Le membre est marqué archived: true
// Il n'apparaît plus dans getAllMembers()

// Restaurer
await MemberService.restoreMember('member-1234567890');
// archived: false
```

---

## Bonnes pratiques

### 1. Toujours valider via le binôme 4

```typescript
// ✅ BON
const draft = validateCvDraft(input);
if (!draft.valid) throw new Error('Données invalides');

// ❌ MAUVAIS
if (!input.name) throw new Error('Pas de nom');
// N'utilise pas les règles du binôme 4
```

### 2. Ajouter une validation métier

```typescript
// ✅ BON : Deux niveaux
// 1. Format (binôme 4)
const validation = validateCvDraft(input);

// 2. Métier (binôme 2)
if (input.email) {
  const exists = await IndexedDBService.getMemberByEmail(input.email);
  if (exists) throw new Error('Email déjà utilisé');
}

// ❌ MAUVAIS : Validé que format
const member = { ...input };  // Sans vérifier l'unicité
```

### 3. Gestion cohérente des erreurs

```typescript
// ✅ BON : Messages d'erreur clairs
async function createMember(input): Promise<Member> {
  try {
    const validation = validateCvDraft(input);
    if (!validation.valid) {
      throw new Error(
        'Données invalides : ' + 
        validation.issues.map(i => `${i.field} (${i.message})`).join(', ')
      );
    }
  } catch (error) {
    console.error('Erreur création membre :', error);
    throw error;  // Remonter l'erreur
  }
}

// Utilisation
try {
  const member = await MemberService.createMember(input);
} catch (error) {
  console.error(error.message);  // Clair pour l'UI
}
```

### 4. Soft delete vs hard delete

```typescript
// ✅ RECOMMANDÉ : Soft delete (archivage)
await MemberService.archiveMember(id);
// Données conservées, marquées archived: true

// ❌ À ÉVITER : Hard delete
await IndexedDBService.deleteMember(id);
// Données perdues à jamais !
```

### 5. Timestamps automatiques

```typescript
// ✅ BON : createdAt ne change jamais
const member: Member = {
  ...draft,
  id: genId(),
  createdAt: Date.now(),      // Une fois
  updatedAt: Date.now(),      // Pareil au départ
};

// Mise à jour
member.updatedAt = Date.now(); // Change à chaque update
// createdAt reste identique
```

---

## Intégration avec autres binômes

### Avec Binôme 1 (Socle)

```typescript
// main.ts (binôme 1)
import { MemberService } from './services/MemberService';

async function bootstrap(): Promise<void> {
  // Initialiser le service du binôme 2
  await MemberService.init();
  
  // Charger les données
  const members = await MemberService.getAllMembers();
}
```

**À coordonner :**
- ✅ Quand initialiser `MemberService`
- ✅ Gestion des erreurs au démarrage

### Avec Binôme 3 (Affichage)

```typescript
// Binôme 3 utilise les services du binôme 2
import { MemberService } from './services/MemberService';
import { Member } from './models/Member';

class MemberList {
  async loadMembers(): Promise<void> {
    this.members = await MemberService.getAllMembers();
    this.render();
  }

  async deleteMember(id: string): Promise<void> {
    await MemberService.archiveMember(id);
    this.loadMembers();  // Recharger la liste
  }
}
```

**À coordonner :**
- ✅ Types `Member` utilisés partout
- ✅ Événements (ex: `member-selected`)
- ✅ Gestion des erreurs réseau

### Avec Binôme 4 (Éditeur)

```typescript
// Éditeur du binôme 4 envoie un NormalizedCvDraft
// Binôme 2 le reçoit et l'enrichit

const draft: NormalizedCvDraft = {
  name: 'Alice',
  email: 'alice@example.com',
  // ... autres champs du binôme 4
};

// Binôme 2 crée un Member complet
const member: Member = {
  ...draft,
  id: genId(),
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

await IndexedDBService.saveMember(member);
```

**À coordonner :**
- ✅ Le type `Member` extends `NormalizedCvDraft`
- ✅ Validation implicite du binôme 4
- ✅ Métadonnées (createdAt, updatedAt, archived)

---

## Checklist de livraison

- [ ] `Member` interface définie et extends `NormalizedCvDraft`
- [ ] `IndexedDBService` implémente CRUD complet
- [ ] `MemberService` ajoute validation métier
- [ ] Pas de dépendance au DOM
- [ ] Gestion d'erreur cohérente
- [ ] Soft delete implémenté
- [ ] Timestamps (createdAt, updatedAt) gérés
- [ ] Index IndexedDB crés (name, email, dates)
- [ ] Tests CRUD manuels valident tout
- [ ] Documentation à jour

---

## Ressources

- [../../README.md](../../README.md) - Plan du projet
- [../../FICHIERS_DETAILLES.md](../../FICHIERS_DETAILLES.md) - Détail technique
- [../binome-4-GUIDE.md](../binome-4-GUIDE.md) - Validation et types
- [INTEGRATION_GUIDE.md](../docs/INTEGRATION_GUIDE.md) - Vue d'ensemble

