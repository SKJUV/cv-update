# Guide d'intégration du binôme 1 : Socle technique

Ce guide explique **comment les autres binômes utilisent le code du binôme 1** et comment l'intégrer.

## Résumé

Le binôme 1 fournit :
- **index.html** : Structure HTML de base, conteneurs pour les vues
- **main.ts** : Point d'entrée, orchestration des vues et événements
- **main.css** : Styles globaux, variables CSS, layout
- **tsconfig.json** : Configuration TypeScript

Les autres binômes s'appuient sur le socle du binôme 1 pour initialiser leurs composants et services.

---

## Dépendances : Qui dépend du binôme 1 ?

```
Binôme 1 (Socle)
├── Binôme 2 (Données) - MemberService utilise IndexedDB
├── Binôme 3 (Affichage) - Composants rendus dans conteneurs HTML
└── Binôme 4 (Édition) - CvEditor rendu dans conteneur HTML
```

**Ordre d'exécution :**
1. Binôme 1 initialise l'HTML et main.ts
2. Binômes 2, 3, 4 initialisent leurs modules
3. main.ts orchestre tout avec les événements

---

## Ce que le binôme 1 DOIT fournir

### 1. `index.html`

Structure avec conteneurs pour les trois vues.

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
  <div id="app-header"></div>
  <main id="app">
    <!-- Vue 1: Liste -->
    <div id="view-list"></div>

    <!-- Vue 2: Détail -->
    <div id="view-detail"></div>

    <!-- Vue 3: Édition -->
    <div id="view-editor"></div>
  </main>
  <script src="dist/src/main.js"></script>
</body>
</html>
```

**Point clé :** Les IDs des conteneurs DOIVENT correspondre à `main.ts` :
- `app-header` → Header du binôme 3
- `view-list` → MemberList du binôme 3
- `view-detail` → CvViewer du binôme 3
- `view-editor` → CvEditor du binôme 4

### 2. `main.ts`

Orchestration et initialisation.

```typescript
// main.ts

import { Header } from './components/Header';
import { MemberList } from './components/MemberList';
import { CvViewer } from './components/CvViewer';
import { MemberService } from './services/MemberService';

// Initialisation
async function init(): Promise<void> {
  // 1. Charger les membres
  const members = await MemberService.getAllMembers();

  // 2. Afficher le header
  const header = new Header();
  header.render(document.getElementById('app-header')!);

  // 3. Afficher la liste
  const list = new MemberList(members);
  list.render(document.getElementById('view-list')!);

  // 4. Masquer les autres vues
  const views = {
    list: document.getElementById('view-list'),
    detail: document.getElementById('view-detail'),
    editor: document.getElementById('view-editor'),
  };

  Object.values(views).forEach(el => {
    if (el) el.style.display = 'none';
  });

  views.list!.style.display = 'block';
}

// Navigation
function showView(view: 'list' | 'detail' | 'editor'): void {
  const views = {
    list: document.getElementById('view-list'),
    detail: document.getElementById('view-detail'),
    editor: document.getElementById('view-editor'),
  };

  Object.values(views).forEach(el => {
    if (el) el.style.display = 'none';
  });

  if (views[view]) {
    views[view]!.style.display = 'block';
  }
}

// Événements du binôme 3 (affichage)
window.addEventListener('member-selected', (event: any) => {
  showView('detail');
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
});

window.addEventListener('edit-member', (event: any) => {
  showView('editor');
  // Binôme 4 gère le rendu du CvEditor
});

window.addEventListener('view-list', () => {
  showView('list');
});

// Événements du binôme 2 (données)
window.addEventListener('member-saved', async (event: any) => {
  // Rafraîchir la liste après sauvegarde
  const members = await MemberService.getAllMembers();
  const list = new MemberList(members);
  list.render(document.getElementById('view-list')!);

  // Retour à la détail
  showView('detail');
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
});

window.addEventListener('refresh-data', async () => {
  const members = await MemberService.getAllMembers();
  const list = new MemberList(members);
  list.render(document.getElementById('view-list')!);
  showView('list');
});

// Lancer
init().catch(err => {
  console.error('Erreur d\'initialisation', err);
  document.getElementById('app')!.innerHTML = '<p>Erreur : impossible de charger l\'application</p>';
});
```

### 3. `main.css`

Styles globaux et variables.

```css
/* Variables */
:root {
  --color-primary: #007bff;
  --color-success: #28a745;
  --color-danger: #dc3545;
  --color-text: #333;
  --color-text-light: #666;
  --color-border: #ddd;
  --color-bg: #f8f9fa;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 2rem;
  --radius: 4px;
}

/* Reset */
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 1rem;
  line-height: 1.5;
  color: var(--color-text);
  background-color: #fff;
}

/* Layout */
#app {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  min-height: calc(100vh - 80px);
}

/* Responsif */
@media (max-width: 768px) {
  #app {
    padding: var(--spacing-md);
  }
}
```

### 4. `tsconfig.json`

Configuration TypeScript.

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020", "DOM"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["node"],
    "moduleResolution": "node"
  },
  "include": ["src/**/*", "tests/**/*"],
  "exclude": ["node_modules"]
}
```

---

## Comment les autres binômes utilisent le socle

### Binôme 2 (Données)

```typescript
// services/MemberService.ts (binôme 2)

// Émet l'événement après sauvegarde
// Le binôme 1 l'écoute et navighe
window.dispatchEvent(
  new CustomEvent('member-saved', {
    detail: { memberId }
  })
);
```

### Binôme 3 (Affichage)

```typescript
// components/MemberCard.ts (binôme 3)

// Émet un événement
// Le binôme 1 l'écoute et appelle showView()
window.dispatchEvent(
  new CustomEvent('member-selected', {
    detail: { memberId }
  })
);
```

### Binôme 4 (Édition)

```typescript
// components/CvEditor.ts (binôme 4)

// Émet l'événement après sauvegarde
window.dispatchEvent(
  new CustomEvent('member-saved', {
    detail: { memberId }
  })
);

// Le binôme 1 l'écoute et rafraîchit
```

---

## Points d'intégration clés

### Les 6 IDs HTML

Le binôme 1 DOIT créer ces conteneurs :

```html
<div id="app-header"></div>     <!-- Binôme 3 y rend Header -->
<div id="view-list"></div>      <!-- Binôme 3 y rend MemberList -->
<div id="view-detail"></div>    <!-- Binôme 3 y rend CvViewer -->
<div id="view-editor"></div>    <!-- Binôme 4 y rend CvEditor -->
```

### Les 5 événements de communication

Que le binôme 1 DOIT écouter :

```typescript
// Binôme 3 émet
'member-selected'     // detail: { memberId }
'edit-member'         // detail: { memberId }
'view-list'           // Pas de détail
'create-member'       // Pas de détail

// Binôme 2 émet
'member-saved'        // detail: { memberId }
'refresh-data'        // Pas de détail
```

---

## Ordre des scripts

1. **JavaScript compilé du binôme 1** (`main.js`) en dernier
2. Tous les autres modules doivent être chargés avant

```html
<!-- Au fond du body -->
<script src="dist/src/main.js"></script>
```

---

## Checklist pour le binôme 1

### HTML
- [ ] `index.html` existe
- [ ] Conteneurs avec IDs : `app-header`, `view-list`, `view-detail`, `view-editor`
- [ ] Appelle `dist/src/main.js` en dernier

### TypeScript (main.ts)
- [ ] `init()` charge les membres et affiche la liste
- [ ] `showView()` cache/affiche les vues
- [ ] Écoute : `member-selected`
- [ ] Écoute : `edit-member`
- [ ] Écoute : `view-list`
- [ ] Écoute : `member-saved`
- [ ] Écoute : `refresh-data`

### CSS (main.css)
- [ ] Variables CSS globales
- [ ] Styles de reset
- [ ] Layout `#app` centré et max-width
- [ ] Responsive design

### Configuration (tsconfig.json)
- [ ] `"lib": ["ES2020", "DOM"]` pour les types DOM
- [ ] `"outDir": "./dist"` pour la compilation
- [ ] `"module": "commonjs"` compatible avec Node.js

---

## Troubleshooting

### Erreur : "Container not found"

```
TypeError: Cannot read property 'appendChild' of null
```

**Cause :** L'ID du conteneur n'existe pas dans index.html  
**Solution :** Vérifier que index.html a `id="app-header"`, `id="view-list"`, etc.

### Erreur : "showView is not defined"

```
ReferenceError: showView is not defined
```

**Cause :** `showView()` est privée ou importée incorrectement  
**Solution :** Exporter `showView` ou la rendre accessible via `window`

### Vue ne s'affiche pas après événement

**Cause :** `showView()` n'est pas appelée avant le rendu  
**Solution :** S'assurer que showView() est dans le listener d'événement

```typescript
// ❌ MAUVAIS
window.addEventListener('member-selected', (event: any) => {
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
  // Oups, pas de showView()
});

// ✅ BON
window.addEventListener('member-selected', (event: any) => {
  showView('detail');  // ← Important
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
});
```

---

## Références

- [../../index.html](../../index.html) - Exemple HTML
- [../../src/main.ts](../../src/main.ts) - Exemple main.ts
- [../../styles/main.css](../../styles/main.css) - Exemple CSS
- [binome-2-GUIDE.md](binome-2-GUIDE.md) - Binôme 2
- [binome-3-GUIDE.md](binome-3-GUIDE.md) - Binôme 3
- [binome-4-GUIDE.md](binome-4-GUIDE.md) - Binôme 4

