# Guide complet du binôme 1 : Socle technique

Ce document décrit l'architecture, la structure et les bonnes pratiques pour les fichiers du binôme 1.

## Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Fichiers du binôme 1](#fichiers-du-binôme-1)
3. [Structure HTML](#structure-html)
4. [Point d'entrée TypeScript](#point-dentrée-typescript)
5. [Styles globaux](#styles-globaux)
6. [Flux de chargement](#flux-de-chargement)
7. [Bonnes pratiques](#bonnes-pratiques)
8. [Intégration avec autres binômes](#intégration-avec-autres-binômes)

---

## Vue d'ensemble

Le binôme 1 pose le **socle technique** de l'application. Votre responsabilité est de :

✅ Fournir une page HTML structurée et valide  
✅ Initialiser l'application TypeScript  
✅ Définir les styles de base et le responsive  
✅ Préparer les conteneurs pour les autres binômes  
✅ Garantir que le projet démarre sans erreur  

**Principes clés :**
- **Un seul point d'entrée** : `main.ts`
- **Pas de logique applicative** : juste l'infrastructure
- **Séparation claire** : HTML, CSS, TypeScript distincts
- **Pas de modification du modèle de données** : c'est du binôme 2

---

## Fichiers du binôme 1

### 1. `index.html`

**Rôle** : Page d'entrée de l'application.

**Responsabilités :**
- Fournir la structure HTML minimale
- Définir les conteneurs DOM pour les autres binômes
- Charger les styles et les scripts

**Structure de base :**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CV Refait - Application de CV</title>
  <link rel="stylesheet" href="styles/main.css">
</head>
<body>
  <!-- Conteneur principal -->
  <div id="app" class="app">
    
    <!-- Zone pour le header (binôme 3) -->
    <header id="app-header" class="app-header" role="banner">
      <!-- Sera rempli par Header.ts -->
    </header>

    <!-- Zone principale de contenu -->
    <main id="app-main" class="app-main" role="main">
      
      <!-- Vue liste (binôme 3) -->
      <section id="view-list" class="view-list">
        <!-- Sera rempli par MemberList.ts -->
      </section>

      <!-- Vue détail (binôme 3) -->
      <section id="view-detail" class="view-detail" style="display: none;">
        <!-- Sera rempli par CvViewer.ts -->
      </section>

      <!-- Vue éditeur (binôme 4) -->
      <section id="view-editor" class="view-editor" style="display: none;">
        <!-- Sera rempli par CvEditor.ts -->
      </section>

    </main>

    <!-- Zone pour le pied de page -->
    <footer id="app-footer" class="app-footer" role="contentinfo">
      <p>&copy; 2026 CV Refait. Tous droits réservés.</p>
    </footer>

  </div>

  <!-- Chargement du script TypeScript compilé -->
  <script type="module" src="dist/src/main.js"></script>
</body>
</html>
```

**Points importants :**

| Élément | Pourquoi |
|---------|---------|
| `<meta charset="UTF-8">` | Supporte les caractères accentués |
| `<meta viewport>` | Responsive sur mobile |
| `id="app"` | Conteneur principal pour l'initialisation |
| `role="banner"`, `role="main"` | Accessibilité (a11y) |
| `type="module"` | Import ES6 dans le navigateur |
| `dist/src/main.js` | Chemin vers le main.ts compilé |

**Sections à ne pas toucher :**
- ❌ Ajouter de la logique JavaScript dans le HTML
- ❌ Modifier les IDs des conteneurs sans coordination
- ❌ Importer directement du TypeScript (utiliser le compilé)

---

### 2. `src/main.ts`

**Rôle** : Point d'entrée de l'application.

**Responsabilités :**
- Initialiser le DOM
- Créer et assembler les composants
- Déclencher le bootstrap de l'application

**Structure de base :**

```typescript
// src/main.ts

// Import des services (binôme 2)
import { MemberService } from './services/MemberService';

// Import des composants (binôme 3)
import { Header } from './components/Header';
import { MemberList } from './components/MemberList';
import { CvViewer } from './components/CvViewer';

// Import de l'éditeur (binôme 4)
import { CvEditor } from './components/CvEditor';

// Initialiser l'application
async function bootstrap(): Promise<void> {
  console.log('Application démarrage...');

  // 1. Vérifier que le DOM est chargé
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootstrap());
    return;
  }

  try {
    // 2. Initialiser les services
    console.log('Chargement des données...');
    const members = await MemberService.getAllMembers();

    // 3. Récupérer les conteneurs
    const headerContainer = document.getElementById('app-header');
    const listContainer = document.getElementById('view-list');
    const detailContainer = document.getElementById('view-detail');
    const editorContainer = document.getElementById('view-editor');

    if (!headerContainer || !listContainer) {
      throw new Error('Conteneurs DOM non trouvés');
    }

    // 4. Créer les composants
    const header = new Header();
    header.render(headerContainer);

    const memberList = new MemberList(members);
    memberList.render(listContainer);

    // 5. Ajouter les listeners pour la navigation
    window.addEventListener('member-selected', (event: any) => {
      const memberId = event.detail.memberId;
      showDetail(memberId, detailContainer, editorContainer);
    });

    window.addEventListener('edit-member', (event: any) => {
      const memberId = event.detail.memberId;
      showEditor(memberId, editorContainer);
    });

    console.log('Application prête !');
  } catch (error) {
    console.error('Erreur au démarrage :', error);
    showErrorPage();
  }
}

// Fonctions utilitaires de navigation
function showDetail(memberId: string, detailContainer: HTMLElement, editorContainer: HTMLElement): void {
  // Masquer l'éditeur et afficher le détail
  editorContainer.style.display = 'none';
  detailContainer.style.display = 'block';

  // Charger et afficher le détail (binôme 3)
  const viewer = new CvViewer(memberId);
  viewer.render(detailContainer);
}

function showEditor(memberId: string, editorContainer: HTMLElement): void {
  // Afficher l'éditeur
  editorContainer.style.display = 'block';

  // Créer l'éditeur (binôme 4)
  const editor = new CvEditor(memberId);
  editor.render(editorContainer);
}

function showErrorPage(): void {
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = `
      <div class="error-page">
        <h1>Erreur au démarrage</h1>
        <p>L'application n'a pas pu démarrer. Veuillez recharger la page.</p>
      </div>
    `;
  }
}

// Lancer le bootstrap
bootstrap().catch(console.error);
```

**Points importants :**

```typescript
// ✅ BON : Initialisation sécurisée
async function bootstrap(): Promise<void> {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootstrap());
    return;
  }
  // ...
}

// ❌ MAUVAIS : Synchrone, risque d'erreur
function bootstrap(): void {
  const container = document.getElementById('app');  // Peut être null !
}
```

**Flux d'exécution :**

```
1. HTML parsé → DOM construit
2. <script type="module"> chargé
3. main.ts compilé exécuté
4. bootstrap() appelé
5. Vérification : DOM prêt ?
   - Non → attendre DOMContentLoaded
   - Oui → initialiser
6. Services → Composants → Render
7. Event listeners → Navigation
8. Application prête ✅
```

---

### 3. `styles/main.css`

**Rôle** : Styles globaux de l'application.

**Responsabilités :**
- Layout principal (flexbox, grid)
- Responsive design
- Cohérence visuelle
- Reset/normalisation

**Structure de base :**

```css
/* === Reset et base === */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  font-size: 16px;
  scroll-behavior: smooth;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
  line-height: 1.6;
  color: #333;
  background-color: #f5f5f5;
}

/* === Layout principal === */
.app {
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100vh;
  max-width: 1400px;
  margin: 0 auto;
}

.app-header {
  background-color: #fff;
  border-bottom: 1px solid #ddd;
  padding: 1rem 2rem;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.app-main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
  padding: 2rem;
}

.app-footer {
  background-color: #333;
  color: #fff;
  text-align: center;
  padding: 2rem;
  margin-top: auto;
}

/* === Vues (binôme 3) === */
.view-list {
  display: grid;
  gap: 1rem;
}

.view-detail {
  display: grid;
  gap: 1rem;
}

.view-editor {
  display: grid;
  gap: 1rem;
  background-color: #fff;
  padding: 2rem;
  border-radius: 8px;
}

/* === Responsive === */
@media (min-width: 768px) {
  .app-main {
    grid-template-columns: 1fr 2fr;
  }
}

@media (max-width: 600px) {
  .app-header {
    padding: 1rem;
  }

  .app-main {
    padding: 1rem;
  }
}

/* === Composants du binôme 4 === */
.cv-editor {
  background-color: #fff;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.cv-editor__field {
  display: grid;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.cv-editor__field span {
  font-weight: 600;
  font-size: 0.95rem;
}

.cv-editor__field input,
.cv-editor__field textarea {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-family: inherit;
}

.cv-editor__field textarea {
  resize: vertical;
  min-height: 120px;
}

.cv-editor__errors {
  background-color: #fee;
  border-left: 4px solid #c33;
  padding: 1rem;
  margin-bottom: 1rem;
  border-radius: 4px;
  list-style: none;
}

.cv-editor__errors li {
  color: #c33;
  margin-bottom: 0.5rem;
}

.cv-editor__actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.cv-editor__actions button {
  flex: 1;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: background-color 0.2s;
}

.cv-editor__actions button[type="submit"] {
  background-color: #007bff;
  color: white;
}

.cv-editor__actions button[type="submit"]:hover {
  background-color: #0056b3;
}

.cv-editor__actions button[type="button"] {
  background-color: #6c757d;
  color: white;
}

.cv-editor__actions button[type="button"]:hover {
  background-color: #5a6268;
}

/* === Utilitaires === */
.hidden {
  display: none !important;
}

.error-page {
  display: grid;
  place-items: center;
  min-height: 100vh;
  text-align: center;
}

.error-page h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
  color: #c33;
}
```

**Principes de CSS :**

```css
/* ✅ BON : Classes réutilisables */
.cv-editor { /* Conteneur */ }
.cv-editor__field { /* Élément */ }
.cv-editor__actions { /* Modificateur */ }

/* ❌ MAUVAIS : Trop spécifique */
.app .app-main .view-editor form label input { }

/* ✅ BON : Mobile first */
@media (min-width: 768px) { /* Puis desktop */ }

/* ❌ MAUVAIS : Desktop first */
@media (max-width: 768px) { /* Hard à maintenir */ }
```

---

## Structure HTML

### Hiérarchie des conteneurs

```
<body>
  <div id="app" class="app">
    
    <header id="app-header">
      <!-- Binôme 3 : Header -->
    </header>

    <main id="app-main">
      <section id="view-list">
        <!-- Binôme 3 : MemberList + MemberCard -->
      </section>
      
      <section id="view-detail">
        <!-- Binôme 3 : CvViewer + BioVideoSection -->
      </section>
      
      <section id="view-editor">
        <!-- Binôme 4 : CvEditor -->
      </section>
    </main>

    <footer id="app-footer">
      <!-- Contenu pied de page -->
    </footer>

  </div>

  <script type="module" src="dist/src/main.js"></script>
</body>
```

### Affichage/Masquage des vues

```typescript
// À implémentir dans main.ts ou un Router

function showView(viewName: 'list' | 'detail' | 'editor'): void {
  const views = ['view-list', 'view-detail', 'view-editor'];
  
  views.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.style.display = (id === `view-${viewName}`) ? 'block' : 'none';
    }
  });
}

// Utilisation
showView('list');    // Affiche la liste
showView('detail');  // Affiche le détail
showView('editor');  // Affiche l'éditeur
```

---

## Point d'entrée TypeScript

### Responsabilités de main.ts

```typescript
// 1. Initialisation
bootstrap();

// 2. Chargement des services
await MemberService.init();

// 3. Création des composants
const header = new Header();

// 4. Rendu dans le DOM
header.render(container);

// 5. Event listeners
window.addEventListener('...');

// 6. Gestion des erreurs
try {
  // ...
} catch (error) {
  console.error('Erreur :', error);
}
```

### Pattern à suivre

```typescript
// ✅ BON
async function bootstrap(): Promise<void> {
  try {
    // Étapes
    console.log('Étape 1...');
    console.log('Étape 2...');
    console.log('Application prête !');
  } catch (error) {
    console.error('Erreur :', error);
    showErrorPage();
  }
}

// ❌ MAUVAIS
function bootstrap(): void {
  // Pas async = pas d'await
  const services = MemberService.getAllMembers();  // Risque !
}
```

---

## Styles globaux

### Conventions CSS

```css
/* Nomenclature BEM */
.block-name { }
.block-name__element { }
.block-name--modifier { }

/* Exemple */
.cv-editor { }
.cv-editor__field { }
.cv-editor__field--wide { }

/* Breakpoints cohérents */
@media (min-width: 640px) { /* mobile */ }
@media (min-width: 768px) { /* tablet */ }
@media (min-width: 1024px) { /* desktop */ }
```

### Variables CSS (optionnel)

```css
:root {
  --color-primary: #007bff;
  --color-error: #c33;
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 2rem;
  --radius-sm: 4px;
  --radius-md: 8px;
}

.button {
  background-color: var(--color-primary);
  padding: var(--space-md);
  border-radius: var(--radius-md);
}
```

---

## Flux de chargement

```
┌──────────────────────────────────────┐
│ 1. HTML parsé par le navigateur      │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│ 2. <link rel="stylesheet"> chargé    │
│    CSS applié au DOM                 │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│ 3. <script type="module"> détecté    │
│    main.ts compilé téléchargé        │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│ 4. bootstrap() appelé                │
│    - DOM prêt ?                      │
│    - Services initialisés            │
│    - Composants créés                │
└────────────┬─────────────────────────┘
             │
             ↓
┌──────────────────────────────────────┐
│ 5. Événements attachés               │
│    Application interactive ✅        │
└──────────────────────────────────────┘
```

---

## Bonnes pratiques

### 1. Ne pas ajouter de logique applicative

```typescript
// ❌ MAUVAIS : Logique métier dans main.ts
async function bootstrap(): Promise<void> {
  const members = await fetch('/api/members');
  const filtered = members.filter(m => m.age > 18);
  // Trop de logique pour le binôme 1 !
}

// ✅ BON : Déléguer au binôme 2
async function bootstrap(): Promise<void> {
  const members = await MemberService.getAdultMembers();
  // MemberService gère la logique
}
```

### 2. Respecter la séparation des responsabilités

```
Binôme 1 (Vous)    : HTML, CSS, initialisation
Binôme 2           : Services, données, logique
Binôme 3           : Composants visuels
Binôme 4           : Éditeur, validation, fichiers
```

### 3. Pas de modifications du DOM après init

```typescript
// ❌ MAUVAIS : Modifier le DOM en main.ts
function bootstrap(): void {
  const list = document.getElementById('view-list');
  list.innerHTML = '...';  // C'est du binôme 3 !
}

// ✅ BON : Passer les conteneurs aux composants
function bootstrap(): void {
  const list = new MemberList();
  list.render(document.getElementById('view-list'));
}
```

### 4. Gestion des erreurs

```typescript
// ✅ BON : Fallback vers une page d'erreur
async function bootstrap(): Promise<void> {
  try {
    // Initialisation
  } catch (error) {
    console.error('Erreur :', error);
    showErrorPage();
  }
}

// Affichage propre de l'erreur
function showErrorPage(): void {
  const app = document.getElementById('app');
  if (app) {
    app.innerHTML = `
      <div class="error-page">
        <h1>Erreur</h1>
        <p>L'application n'a pas pu démarrer.</p>
      </div>
    `;
  }
}
```

### 5. Tests du responsive

```html
<!-- Dans index.html, tester sur multiple viewports -->
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<!-- Ou utiliser DevTools du navigateur -->
<!-- F12 → Toggle device toolbar → Tester 320px, 768px, 1024px -->
```

---

## Intégration avec autres binômes

### Avec Binôme 2 (Services)

```typescript
// main.ts utilise les services du binôme 2
import { MemberService } from './services/MemberService';

async function bootstrap(): Promise<void> {
  // Initialiser les services
  await MemberService.init();
  
  // Récupérer les données
  const members = await MemberService.getAllMembers();
}
```

**À coordonner :**
- ✅ Noms des IDs des conteneurs
- ✅ Événements personnalisés (ex: `member-selected`)
- ✅ Format des données retournées

### Avec Binôme 3 (Composants)

```typescript
// main.ts crée et rend les composants du binôme 3
import { Header } from './components/Header';
import { MemberList } from './components/MemberList';

const header = new Header();
header.render(document.getElementById('app-header'));

const list = new MemberList(members);
list.render(document.getElementById('view-list'));
```

**À coordonner :**
- ✅ Conteneurs HTML (IDs, classes)
- ✅ Constructeurs des composants
- ✅ Styles CSS (main.css doit être compatible)
- ✅ Navigation entre vues

### Avec Binôme 4 (Éditeur)

```typescript
// main.ts gère l'ouverture/fermeture de l'éditeur
window.addEventListener('edit-member', (event: any) => {
  const memberId = event.detail.memberId;
  const editorContainer = document.getElementById('view-editor');
  editorContainer.style.display = 'block';
  
  // Le binôme 4 rend l'éditeur
  new CvEditor(memberId).render(editorContainer);
});
```

**À coordonner :**
- ✅ Conteneur `view-editor`
- ✅ Événement `edit-member`
- ✅ Styles pour le formulaire

---

## Checklist de livraison

- [ ] `index.html` contient tous les conteneurs nécessaires
- [ ] `main.ts` initialise l'app sans erreur
- [ ] `styles/main.css` applique le layout principal
- [ ] Bootstrap fonctionne : `npm run build && npm start`
- [ ] Responsive design validé (320px, 768px, 1024px)
- [ ] Pas de logique applicative dans le binôme 1
- [ ] Événements personnalisés documentés
- [ ] Gestion des erreurs présente
- [ ] Pas de modifications du DOM après init
- [ ] Conteneurs IDs cohérents avec autres binômes

---

## Ressources

- [../README.md](../README.md) - Plan du projet
- [../FICHIERS_DETAILLES.md](../FICHIERS_DETAILLES.md) - Détail technique
- [INTEGRATION_GUIDE.md](../docs/INTEGRATION_GUIDE.md) - Comment intégrer le binôme 4

