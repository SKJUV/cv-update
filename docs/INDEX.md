# Documentation Maître : Index et Architecture

Bienvenue dans la documentation complète du projet "CV Refait". Ce document vous guide à travers l'architecture, les dépendances, et le flux de travail.

## Vue d'ensemble du projet

**Objectif :** Une application web permettant de créer, éditer et afficher des CV.

**Technologie :** TypeScript compilé en JavaScript, DOM natif, IndexedDB, pas de framework.

**Équipe :** 4 binômes, chacun responsable d'une partie.

---

## Structure des 4 binômes

### 🏗️ Binôme 1 : Socle technique

**Responsabilité :** Infrastructure et orchestration

**Fichiers clés :**
- `index.html` - Structure HTML
- `src/main.ts` - Point d'entrée, navigation
- `styles/main.css` - Styles globaux
- `tsconfig.json` - Configuration TypeScript

**Rôle :**
- Fournir les conteneurs HTML
- Initialiser l'application
- Orchestrer la navigation entre vues
- Écouter et router les événements

**Documentation :** [docs/INTEGRATION_BINOME_1.md](INTEGRATION_BINOME_1.md)

---

### 💾 Binôme 2 : Données et persistance

**Responsabilité :** Gestion des données et base de données

**Fichiers clés :**
- `src/models/Member.ts` - Définition des types
- `src/services/IndexedDBService.ts` - Accès à la BD
- `src/services/MemberService.ts` - API métier

**Rôle :**
- Charger/sauvegarder les CV via IndexedDB
- Valider les données via le Validator du B4
- Émettre des événements après modifications
- Fournir les données aux autres binômes

**Documentation :** [docs/INTEGRATION_BINOME_2.md](INTEGRATION_BINOME_2.md)

---

### 🎨 Binôme 3 : Affichage et composants

**Responsabilité :** Interface utilisateur et composants

**Fichiers clés :**
- `src/components/Header.ts` - Barre de navigation
- `src/components/MemberList.ts` - Liste/grille
- `src/components/MemberCard.ts` - Carte d'un membre
- `src/components/CvViewer.ts` - Détail d'un CV
- `src/components/BioVideoSection.ts` - Section bio + média

**Rôle :**
- Afficher les données de manière visuelle
- Créer les événements pour les interactions utilisateur
- Assurer le responsive design
- Fournir les styles pour les composants

**Documentation :** [docs/INTEGRATION_BINOME_3.md](INTEGRATION_BINOME_3.md)

---

### ✏️ Binôme 4 : Édition et validation

**Responsabilité :** Édition des CV et validation des données

**Fichiers clés :**
- `src/utils/Validator.ts` - Validation et normalisation
- `src/utils/FileHandler.ts` - Gestion des fichiers média
- `src/components/CvEditor.ts` - Formulaire d'édition

**Rôle :**
- Créer et éditer les CV
- Valider les données saisies
- Gérer et normaliser les fichiers média
- Émettre des événements après enregistrement

**Documentation :** [docs/binome-4-GUIDE.md](binome-4-GUIDE.md)

---

## Diagramme des dépendances

```
Binôme 1 (Socle)
    ↓ utilise
    ├── Binôme 2 (Données)
    │   └── utilise → Binôme 4 (Validator)
    ├── Binôme 3 (Affichage)
    │   ├── utilise → Binôme 2 (types + services)
    │   └── émet → événements vers B1
    └── Binôme 4 (Édition)
        ├── utilise → Binôme 2 (MemberService)
        └── émet → événements vers B1

Flux de données : B2 (données) → B3 (affichage) → événements → B1 (orchestration)
Flux de sauvegarde : B4 (saisie) → B4 (validation) → B2 (persistance)
```

---

## Flux de travail complet

### Scénario 1 : Consulter la liste des CV

```
1. Utilisateur ouvre l'app
   ↓
2. main.ts initialise
   ↓
3. MemberService.getAllMembers() charge depuis IndexedDB
   ↓
4. MemberList.render() affiche les cartes
   ↓
5. Fin : Utilisateur voit la liste
```

**Binômes impliqués :** B1 → B2 → B3

---

### Scénario 2 : Consulter le détail d'un CV

```
1. Utilisateur clique sur une carte
   ↓
2. MemberCard émet 'member-selected' event
   ↓
3. main.ts l'écoute
   ↓
4. showView('detail') affiche le conteneur
   ↓
5. CvViewer.render() charge et affiche le CV
   ↓
6. Fin : Utilisateur voit le détail
```

**Binômes impliqués :** B3 → B1 → B2 → B3

---

### Scénario 3 : Éditer un CV

```
1. Utilisateur clique sur "Modifier"
   ↓
2. CvViewer émet 'edit-member' event
   ↓
3. main.ts l'écoute
   ↓
4. showView('editor') affiche le formulaire
   ↓
5. CvEditor.render() affiche le formulaire pré-rempli
   ↓
6. Utilisateur remplit et clique "Enregistrer"
   ↓
7. CvEditor valide via Validator.validateCvDraft()
   ↓
8. Si valide : MemberService.updateMember() sauvegarde
   ↓
9. CvEditor émet 'member-saved' event
   ↓
10. main.ts l'écoute et rafraîchit la liste
   ↓
11. Fin : CV sauvegardé et affiché
```

**Binômes impliqués :** B3 → B1 → B4 → B4 (Validator) → B2 → B1 → B3

---

### Scénario 4 : Créer un nouveau CV

```
1. Utilisateur clique sur "Ajouter un CV"
   ↓
2. MemberList émet 'create-member' event
   ↓
3. main.ts l'écoute
   ↓
4. showView('editor') affiche un formulaire vierge
   ↓
5. CvEditor.render() avec draft vide
   ↓
6. Utilisateur remplit et clique "Enregistrer"
   ↓
7. CvEditor valide et crée via MemberService.createMember()
   ↓
8. MemberService émet 'member-saved'
   ↓
9. main.ts rafraîchit la liste
   ↓
10. Fin : Nouveau CV créé et affiché
```

**Binômes impliqués :** B3 → B1 → B4 → B2 → B1 → B3

---

## Architecture des couches

```
┌─────────────────────────────────────┐
│  Couche Présentation (Binôme 3)     │
│  ├─ Header                          │
│  ├─ MemberList                      │
│  ├─ MemberCard                      │
│  ├─ CvViewer                        │
│  └─ BioVideoSection                 │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│  Couche Édition (Binôme 4)          │
│  ├─ CvEditor                        │
│  ├─ Validator                       │
│  └─ FileHandler                     │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│  Couche Métier (Binôme 2)           │
│  ├─ MemberService                   │
│  └─ IndexedDBService                │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│  Couche Données                     │
│  └─ IndexedDB                       │
└─────────────────────────────────────┘

Orchestration : Binôme 1 (main.ts)
```

---

## Type Member : Contrat central

Tous les binômes utilisent ce type :

```typescript
interface Member {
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

**Champs obligatoires :**
- `id` : Identifiant unique
- `name` : Nom (validé)
- `skills` : Array de compétences (peut être vide)
- `highlights` : Array de points forts (peut être vide)

---

## Événements de communication

Tous les événements passent par `window.dispatchEvent()` :

### Événements du Binôme 3

```typescript
// Sélectionner un membre
'member-selected'     { memberId: string }

// Éditer un membre
'edit-member'         { memberId: string }

// Créer un nouveau
'create-member'

// Retour à la liste
'view-list'

// Rafraîchir les données
'refresh-data'
```

### Événements du Binôme 2

```typescript
// Membre sauvegardé
'member-saved'        { memberId: string }

// Membre supprimé
'member-deleted'      { memberId: string }
```

### Écoute dans Binôme 1

```typescript
// main.ts
window.addEventListener('member-selected', handler);
window.addEventListener('edit-member', handler);
window.addEventListener('view-list', handler);
window.addEventListener('create-member', handler);
window.addEventListener('member-saved', handler);
window.addEventListener('refresh-data', handler);
```

---

## IDs HTML requis

Le binôme 1 DOIT créer ces conteneurs :

```html
<div id="app-header"></div>     <!-- Header du B3 -->
<div id="view-list"></div>      <!-- MemberList du B3 -->
<div id="view-detail"></div>    <!-- CvViewer du B3 -->
<div id="view-editor"></div>    <!-- CvEditor du B4 -->
```

---

## Process de développement recommandé

### Phase 1 : Socle (Binôme 1)

- [ ] Créer `index.html` avec les conteneurs
- [ ] Créer `main.ts` avec `init()` et `showView()`
- [ ] Créer `main.css` avec layout global
- [ ] Configurer `tsconfig.json`
- [ ] npm build et vérifier la compilation

### Phase 2 : Modèles (Binôme 2)

- [ ] Définir `Member.ts`
- [ ] Implémenter `IndexedDBService`
- [ ] Implémenter `MemberService`
- [ ] Tester : charger/sauvegarder au moins un membre

### Phase 3 : Affichage (Binôme 3)

- [ ] Implémenter `Header.ts`
- [ ] Implémenter `MemberList.ts` et `MemberCard.ts`
- [ ] Implémenter `CvViewer.ts`
- [ ] Implémenter `BioVideoSection.ts`
- [ ] Ajouter styles dans `main.css`
- [ ] Tester : affichage d'une liste

### Phase 4 : Édition (Binôme 4)

- [ ] Implémenter `Validator.ts`
- [ ] Implémenter `FileHandler.ts`
- [ ] Implémenter `CvEditor.ts`
- [ ] Intégrer avec `MemberService`
- [ ] Tester : créer et éditer

### Phase 5 : Intégration

- [ ] Brancher tous les événements dans `main.ts`
- [ ] Tester le workflow complet
- [ ] Corriger les bugs

---

## Checklist de livraison

Chaque binôme DOIT livrer :

### Binôme 1
- [ ] `index.html` avec conteneurs corrects
- [ ] `main.ts` avec `init()` et navigation
- [ ] `main.css` avec styles globaux
- [ ] `tsconfig.json` correctement configuré
- [ ] npm build sans erreurs

### Binôme 2
- [ ] `Member.ts` avec tous les champs
- [ ] `IndexedDBService.ts` avec CRUD complet
- [ ] `MemberService.ts` avec validation + événements
- [ ] Tests : charger/créer/éditer fonctionne

### Binôme 3
- [ ] `Header.ts` affiche et navigue
- [ ] `MemberList.ts` affiche la liste
- [ ] `MemberCard.ts` affiche les cartes
- [ ] `CvViewer.ts` affiche les détails
- [ ] `BioVideoSection.ts` affiche média
- [ ] Styles dans `main.css`
- [ ] Responsive design (320px, 768px, 1024px)

### Binôme 4
- [ ] `Validator.ts` valide et normalise
- [ ] `FileHandler.ts` gère les fichiers
- [ ] `CvEditor.ts` crée/édite
- [ ] Intégration avec `MemberService`
- [ ] Tests : validation, fichiers, édition

---

## Testing stratégie

### Tests unitaires (Binôme 4)

```bash
npm test  # Lance tests/smoke.test.ts
```

Couvre :
- Validation des données
- Normalisation du texte
- Gestion des fichiers
- Listage des données

### Tests manuels

```bash
npm run build
npm run dev
# Ouvrir http://localhost:...
# Tester les scenarios 1-4 ci-dessus
```

---

## Ressources et références

### Guides par binôme

- 📖 [docs/binome-1-GUIDE.md](binome-1-GUIDE.md) - Socle technique
- 📖 [docs/INTEGRATION_BINOME_1.md](INTEGRATION_BINOME_1.md) - Comment on utilise B1
- 📖 [docs/binome-2-GUIDE.md](binome-2-GUIDE.md) - Données et persistance
- 📖 [docs/INTEGRATION_BINOME_2.md](INTEGRATION_BINOME_2.md) - Comment on utilise B2
- 📖 [docs/binome-3-GUIDE.md](binome-3-GUIDE.md) - Affichage et composants
- 📖 [docs/INTEGRATION_BINOME_3.md](INTEGRATION_BINOME_3.md) - Comment on utilise B3
- 📖 [docs/binome-4-GUIDE.md](binome-4-GUIDE.md) - Édition et validation
- 📖 [docs/INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) - Intégration complète

### Guides spécialisés

- 🐛 [docs/DEBUGGING_GUIDE.md](DEBUGGING_GUIDE.md) - Dépannage
- ✅ [docs/README.md](README.md) - FAQ

### Fichiers techniques

- [../../README.md](../../README.md) - Vue générale
- [../../FICHIERS_DETAILLES.md](../../FICHIERS_DETAILLES.md) - Détails techniques
- [../../package.json](../../package.json) - Dépendances

---

## FAQ générale

### Comment commencer ?

1. Lire ce document
2. Lire le guide de votre binôme
3. Lire les guides d'intégration
4. Commencer à coder

### Comment tester mon code ?

```bash
npm install        # Installer les dépendances
npm run build      # Compiler TypeScript
npm test           # Lancer les tests
npm run dev        # Lancer en local
```

### Comment déboguer ?

Voir [docs/DEBUGGING_GUIDE.md](DEBUGGING_GUIDE.md)

### J'ai une erreur TypeScript

1. Vérifier que `tsconfig.json` est correct
2. Vérifier les imports
3. Lancer `npm run build` pour voir l'erreur complète
4. Voir [docs/DEBUGGING_GUIDE.md](DEBUGGING_GUIDE.md#erreurs-typescript)

### Comment communiquer entre binômes ?

Via les **événements** et les **types** :
- Événements : `window.dispatchEvent(new CustomEvent(...))`
- Types : Le type `Member` est central

### À quoi sert le binôme 4 pour les autres ?

- **Validator** : Valide les données avant sauvegarde (B2 l'utilise)
- **FileHandler** : Gère les fichiers média (B3 et B4 l'utilisent)
- **CvEditor** : Formulaire d'édition (B1 l'utilise via B3)

---

## Contacts et responsabilités

| Binôme | Responsabilités | Contact |
|--------|-----------------|---------|
| 1 | Socle, orchestration | Structure HTML, main.ts, styles globaux |
| 2 | Données, IndexedDB | Modèles, services, persistance |
| 3 | Affichage, UX | Composants, événements, UI |
| 4 | Édition, validation | Formulaires, validation, fichiers |

---

## Prochaines étapes

1. **Chaque binôme** lit son guide complet
2. **Chaque binôme** lis les guides d'intégration des autres
3. **Binôme 1** démarre la base (HTML + main.ts)
4. **Binôme 2** implémente les modèles et services
5. **Binôme 3** crée les composants d'affichage
6. **Binôme 4** crée l'édition et validation
7. **Tous** testent l'intégration

---

**Dernière mise à jour :** 2024  
**Version :** 1.0  
**Statut :** Complet

