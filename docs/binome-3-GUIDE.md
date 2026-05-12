# Guide complet du binôme 3 : Affichage et composants visuels

Ce document décrit l'architecture, la structure et les bonnes pratiques pour les fichiers du binôme 3.

## Table des matières

1. [Vue d'ensemble](#vue-densemble)
2. [Fichiers du binôme 3](#fichiers-du-binôme-3)
3. [Architecture des composants](#architecture-des-composants)
4. [Chaque composant détaillé](#chaque-composant-détaillé)
5. [Navigation entre vues](#navigation-entre-vues)
6. [Responsive design](#responsive-design)
7. [Bonnes pratiques](#bonnes-pratiques)
8. [Intégration avec autres binômes](#intégration-avec-autres-binômes)

---

## Vue d'ensemble

Le binôme 3 gère **l'affichage et l'interface utilisateur**. Votre responsabilité est de :

✅ Créer des composants visuels propres et réutilisables  
✅ Transformer les données en interface lisible  
✅ Assurer la navigation fluide entre les vues  
✅ Garantir le responsive design  
✅ Éviter la logique applicative (la laisser au binôme 2)  

**Principes clés :**
- **Composants purs** : reçoivent des données, affichent
- **Pas de stockage** : laisser ça au binôme 2
- **Pas de validation** : laisser ça au binôme 4
- **DOM réactif** : affichage cohérent selon l'état
- **Accessibilité** : aria labels, semantic HTML

---

## Fichiers du binôme 3

### Structure générale

```
src/components/
  ├── Header.ts              // Barre de navigation
  ├── MemberList.ts          // Liste/grille des membres
  ├── MemberCard.ts          // Carte d'un membre
  ├── CvViewer.ts            // Vue détaillée d'un CV
  └── BioVideoSection.ts     // Section bio + vidéo
```

### 1. `src/components/Header.ts`

**Rôle** : Barre de navigation et titre.

**Responsabilités :**
- Afficher le titre de l'application
- Navigation entre vues
- Actions globales (refresh, settings, etc.)

**Exemple d'implémentation :**

```typescript
// src/components/Header.ts

export class Header {
  render(container: HTMLElement): void {
    container.innerHTML = '';

    const header = document.createElement('header');
    header.className = 'header';

    // Logo/Titre
    const title = document.createElement('h1');
    title.className = 'header__title';
    title.textContent = 'CV Refait';
    header.appendChild(title);

    // Navigation
    const nav = document.createElement('nav');
    nav.className = 'header__nav';
    nav.setAttribute('role', 'navigation');

    const homeLink = document.createElement('button');
    homeLink.className = 'header__nav-link';
    homeLink.textContent = 'Accueil';
    homeLink.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('view-list'));
    });
    nav.appendChild(homeLink);

    const refreshBtn = document.createElement('button');
    refreshBtn.className = 'header__nav-link';
    refreshBtn.textContent = 'Rafraîchir';
    refreshBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('refresh-data'));
    });
    nav.appendChild(refreshBtn);

    header.appendChild(nav);
    container.appendChild(header);
  }
}
```

**CSS à ajouter dans `styles/main.css` :**

```css
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #fff;
  border-bottom: 1px solid #ddd;
  padding: 1rem 2rem;
}

.header__title {
  font-size: 1.5rem;
  margin: 0;
  color: #333;
}

.header__nav {
  display: flex;
  gap: 1rem;
}

.header__nav-link {
  padding: 0.5rem 1rem;
  background: none;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.header__nav-link:hover {
  background-color: #f0f0f0;
}
```

---

### 2. `src/components/MemberList.ts`

**Rôle** : Afficher la liste ou grille des membres.

**Responsabilités :**
- Afficher les cartes de chaque membre
- Permettre la sélection
- Ajouter un nouveau membre

**Exemple d'implémentation :**

```typescript
// src/components/MemberList.ts
import { Member } from '../models/Member';
import { MemberCard } from './MemberCard';

export class MemberList {
  private members: Member[];

  constructor(members: Member[]) {
    this.members = members;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';

    const list = document.createElement('div');
    list.className = 'member-list';

    // Bouton d'ajout
    const addBtn = document.createElement('button');
    addBtn.className = 'member-list__add-btn';
    addBtn.textContent = '➕ Ajouter un CV';
    addBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('create-member'));
    });
    list.appendChild(addBtn);

    // Liste des cartes
    const grid = document.createElement('div');
    grid.className = 'member-list__grid';

    for (const member of this.members) {
      const card = new MemberCard(member);
      const cardContainer = document.createElement('div');
      card.render(cardContainer);
      grid.appendChild(cardContainer);
    }

    if (this.members.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'member-list__empty';
      empty.textContent = 'Aucun CV pour le moment.';
      grid.appendChild(empty);
    }

    list.appendChild(grid);
    container.appendChild(list);
  }

  setMembers(members: Member[]): void {
    this.members = members;
  }
}
```

**CSS :**

```css
.member-list {
  display: grid;
  gap: 2rem;
}

.member-list__add-btn {
  padding: 1rem 2rem;
  background-color: #28a745;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: background-color 0.2s;
}

.member-list__add-btn:hover {
  background-color: #218838;
}

.member-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 2rem;
}

.member-list__empty {
  grid-column: 1 / -1;
  text-align: center;
  color: #999;
  padding: 2rem;
}
```

---

### 3. `src/components/MemberCard.ts`

**Rôle** : Carte visuelle d'un membre.

**Responsabilités :**
- Résumer les infos principales
- Permettre la sélection
- Afficher l'image (si disponible)

**Exemple d'implémentation :**

```typescript
// src/components/MemberCard.ts
import { Member } from '../models/Member';

export class MemberCard {
  private member: Member;

  constructor(member: Member) {
    this.member = member;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';

    const card = document.createElement('article');
    card.className = 'member-card';
    card.addEventListener('click', () => {
      window.dispatchEvent(
        new CustomEvent('member-selected', {
          detail: { memberId: this.member.id },
        })
      );
    });

    // Image
    if (this.member.image) {
      const img = document.createElement('img');
      img.src = this.member.image;
      img.alt = `Photo de ${this.member.name}`;
      img.className = 'member-card__image';
      img.onerror = () => {
        img.src = 'assets/images/default-avatar.png';
      };
      card.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'member-card__image-placeholder';
      placeholder.textContent = '📷';
      card.appendChild(placeholder);
    }

    // Contenu
    const content = document.createElement('div');
    content.className = 'member-card__content';

    const name = document.createElement('h2');
    name.className = 'member-card__name';
    name.textContent = this.member.name;
    content.appendChild(name);

    if (this.member.headline) {
      const headline = document.createElement('p');
      headline.className = 'member-card__headline';
      headline.textContent = this.member.headline;
      content.appendChild(headline);
    }

    if (this.member.skills.length > 0) {
      const skills = document.createElement('p');
      skills.className = 'member-card__skills';
      skills.textContent = this.member.skills.slice(0, 3).join(', ');
      if (this.member.skills.length > 3) {
        skills.textContent += ` +${this.member.skills.length - 3}`;
      }
      content.appendChild(skills);
    }

    const btn = document.createElement('button');
    btn.className = 'member-card__action';
    btn.textContent = 'Voir détails →';
    content.appendChild(btn);

    card.appendChild(content);
    container.appendChild(card);
  }
}
```

**CSS :**

```css
.member-card {
  display: grid;
  gap: 1rem;
  background-color: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.member-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.member-card__image {
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.member-card__image-placeholder {
  width: 100%;
  height: 200px;
  display: grid;
  place-items: center;
  background-color: #f0f0f0;
  font-size: 4rem;
}

.member-card__content {
  padding: 1.5rem;
  display: grid;
  gap: 0.5rem;
}

.member-card__name {
  margin: 0;
  font-size: 1.25rem;
  color: #333;
}

.member-card__headline {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
}

.member-card__skills {
  margin: 0;
  color: #999;
  font-size: 0.85rem;
}

.member-card__action {
  padding: 0.75rem;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.member-card__action:hover {
  background-color: #0056b3;
}
```

---

### 4. `src/components/CvViewer.ts`

**Rôle** : Vue détaillée d'un CV.

**Responsabilités :**
- Afficher toutes les infos d'un membre
- Navigation fluide
- Bouton d'édition

**Exemple d'implémentation :**

```typescript
// src/components/CvViewer.ts
import { MemberService } from '../services/MemberService';
import { Member } from '../models/Member';
import { BioVideoSection } from './BioVideoSection';

export class CvViewer {
  private member: Member | null = null;
  private memberId: string;

  constructor(memberId: string) {
    this.memberId = memberId;
  }

  async render(container: HTMLElement): Promise<void> {
    container.innerHTML = '<p>Chargement...</p>';

    try {
      this.member = await MemberService.getMemberById(this.memberId);
      this.displayMember(container);
    } catch (error) {
      container.innerHTML = '<p>Erreur : impossible de charger le CV</p>';
      console.error(error);
    }
  }

  private displayMember(container: HTMLElement): void {
    if (!this.member) return;

    container.innerHTML = '';

    const viewer = document.createElement('article');
    viewer.className = 'cv-viewer';

    // Header avec image et titre
    const header = document.createElement('div');
    header.className = 'cv-viewer__header';

    if (this.member.image) {
      const img = document.createElement('img');
      img.src = this.member.image;
      img.alt = `Photo de ${this.member.name}`;
      img.className = 'cv-viewer__image';
      header.appendChild(img);
    }

    const titleSection = document.createElement('div');
    titleSection.className = 'cv-viewer__title-section';

    const name = document.createElement('h1');
    name.textContent = this.member.name;
    titleSection.appendChild(name);

    if (this.member.headline) {
      const headline = document.createElement('h2');
      headline.className = 'cv-viewer__headline';
      headline.textContent = this.member.headline;
      titleSection.appendChild(headline);
    }

    const contactInfo = document.createElement('div');
    contactInfo.className = 'cv-viewer__contact';

    if (this.member.email) {
      const email = document.createElement('p');
      email.textContent = `📧 ${this.member.email}`;
      contactInfo.appendChild(email);
    }

    if (this.member.phone) {
      const phone = document.createElement('p');
      phone.textContent = `☎️ ${this.member.phone}`;
      contactInfo.appendChild(phone);
    }

    if (this.member.location) {
      const location = document.createElement('p');
      location.textContent = `📍 ${this.member.location}`;
      contactInfo.appendChild(location);
    }

    titleSection.appendChild(contactInfo);
    header.appendChild(titleSection);
    viewer.appendChild(header);

    // Section bio + vidéo
    if (this.member.bio || this.member.video) {
      const bioSection = new BioVideoSection(this.member);
      const bioContainer = document.createElement('section');
      bioContainer.className = 'cv-viewer__bio-section';
      bioSection.render(bioContainer);
      viewer.appendChild(bioContainer);
    }

    // Compétences
    if (this.member.skills.length > 0) {
      const skillsSection = document.createElement('section');
      skillsSection.className = 'cv-viewer__skills';

      const skillsTitle = document.createElement('h3');
      skillsTitle.textContent = 'Compétences';
      skillsSection.appendChild(skillsTitle);

      const skillsList = document.createElement('ul');
      for (const skill of this.member.skills) {
        const li = document.createElement('li');
        li.textContent = skill;
        skillsList.appendChild(li);
      }
      skillsSection.appendChild(skillsList);
      viewer.appendChild(skillsSection);
    }

    // Points forts
    if (this.member.highlights.length > 0) {
      const highlightsSection = document.createElement('section');
      highlightsSection.className = 'cv-viewer__highlights';

      const highlightsTitle = document.createElement('h3');
      highlightsTitle.textContent = 'Points forts';
      highlightsSection.appendChild(highlightsTitle);

      const highlightsList = document.createElement('ul');
      for (const highlight of this.member.highlights) {
        const li = document.createElement('li');
        li.textContent = highlight;
        highlightsList.appendChild(li);
      }
      highlightsSection.appendChild(highlightsList);
      viewer.appendChild(highlightsSection);
    }

    // Actions
    const actions = document.createElement('div');
    actions.className = 'cv-viewer__actions';

    const backBtn = document.createElement('button');
    backBtn.textContent = '← Retour';
    backBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('view-list'));
    });
    actions.appendChild(backBtn);

    const editBtn = document.createElement('button');
    editBtn.textContent = '✏️ Modifier';
    editBtn.className = 'cv-viewer__edit-btn';
    editBtn.addEventListener('click', () => {
      window.dispatchEvent(
        new CustomEvent('edit-member', {
          detail: { memberId: this.member!.id },
        })
      );
    });
    actions.appendChild(editBtn);

    viewer.appendChild(actions);
    container.appendChild(viewer);
  }
}
```

**CSS :**

```css
.cv-viewer {
  background-color: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.cv-viewer__header {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2rem;
  padding: 2rem;
  border-bottom: 1px solid #eee;
}

.cv-viewer__image {
  width: 150px;
  height: 150px;
  border-radius: 8px;
  object-fit: cover;
}

.cv-viewer__title-section {
  display: grid;
  gap: 1rem;
}

.cv-viewer__headline {
  color: #666;
  font-size: 1.1rem;
  margin: 0;
}

.cv-viewer__contact {
  display: grid;
  gap: 0.5rem;
  font-size: 0.95rem;
}

.cv-viewer__skills,
.cv-viewer__highlights {
  padding: 2rem;
  border-top: 1px solid #eee;
}

.cv-viewer__skills h3,
.cv-viewer__highlights h3 {
  margin-top: 0;
}

.cv-viewer__skills ul,
.cv-viewer__highlights ul {
  display: grid;
  gap: 0.5rem;
  list-style-position: inside;
}

.cv-viewer__actions {
  display: flex;
  gap: 1rem;
  padding: 2rem;
  border-top: 1px solid #eee;
}

.cv-viewer__edit-btn {
  background-color: #007bff;
  color: white;
}

.cv-viewer__actions button {
  flex: 1;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.cv-viewer__actions button:hover {
  background-color: #f0f0f0;
}

.cv-viewer__edit-btn:hover {
  background-color: #0056b3;
}

@media (max-width: 768px) {
  .cv-viewer__header {
    grid-template-columns: 1fr;
  }

  .cv-viewer__image {
    width: 100%;
    max-width: 200px;
  }
}
```

---

### 5. `src/components/BioVideoSection.ts`

**Rôle** : Section bio et vidéo de présentation.

**Responsabilités :**
- Afficher la bio en texte formaté
- Lire la vidéo (si disponible)

**Exemple d'implémentation :**

```typescript
// src/components/BioVideoSection.ts
import { Member } from '../models/Member';

export class BioVideoSection {
  private member: Member;

  constructor(member: Member) {
    this.member = member;
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';

    const section = document.createElement('section');
    section.className = 'bio-video-section';

    // Bio
    if (this.member.bio) {
      const bioDiv = document.createElement('div');
      bioDiv.className = 'bio-video-section__bio';

      const bioTitle = document.createElement('h3');
      bioTitle.textContent = 'Bio';
      bioDiv.appendChild(bioTitle);

      const bioText = document.createElement('p');
      bioText.textContent = this.member.bio;
      bioDiv.appendChild(bioText);

      section.appendChild(bioDiv);
    }

    // Vidéo
    if (this.member.video) {
      const videoDiv = document.createElement('div');
      videoDiv.className = 'bio-video-section__video';

      const videoTitle = document.createElement('h3');
      videoTitle.textContent = 'Vidéo de présentation';
      videoDiv.appendChild(videoTitle);

      const video = document.createElement('video');
      video.src = this.member.video;
      video.controls = true;
      video.style.width = '100%';
      video.style.maxWidth = '500px';
      videoDiv.appendChild(video);

      section.appendChild(videoDiv);
    }

    // Audio
    if (this.member.audio) {
      const audioDiv = document.createElement('div');
      audioDiv.className = 'bio-video-section__audio';

      const audioTitle = document.createElement('h3');
      audioTitle.textContent = 'Présentation audio';
      audioDiv.appendChild(audioTitle);

      const audio = document.createElement('audio');
      audio.src = this.member.audio;
      audio.controls = true;
      audio.style.width = '100%';
      audioDiv.appendChild(audio);

      section.appendChild(audioDiv);
    }

    container.appendChild(section);
  }
}
```

**CSS :**

```css
.bio-video-section {
  display: grid;
  gap: 2rem;
  padding: 2rem;
  border-top: 1px solid #eee;
}

.bio-video-section__bio,
.bio-video-section__video,
.bio-video-section__audio {
  display: grid;
  gap: 1rem;
}

.bio-video-section h3 {
  margin: 0;
  font-size: 1.1rem;
}

.bio-video-section__bio p {
  margin: 0;
  line-height: 1.6;
  color: #555;
}

.bio-video-section__video video,
.bio-video-section__audio audio {
  max-width: 100%;
  border-radius: 4px;
}
```

---

## Architecture des composants

```
MemberList
  ├── MemberCard
  │     └── onClick → "member-selected" event
  │
  ├── CvViewer
  │     ├── BioVideoSection
  │     └── onClick → "edit-member" event
  │
  └── Header
        └── Navigation globale
```

### Pattern de communication

```typescript
// Binôme 3 (affichage) → Événements personnalisés
window.dispatchEvent(
  new CustomEvent('member-selected', {
    detail: { memberId: 'id-123' }
  })
);

// Binôme 1 (main.ts) → Écoute et navigation
window.addEventListener('member-selected', (event: any) => {
  showView('detail');
  new CvViewer(event.detail.memberId).render(container);
});
```

---

## Navigation entre vues

### Flux complet

```
Accueil (MemberList)
    ↓ Clique sur une carte
    ↓ event: member-selected
    ↓
Vue détail (CvViewer)
    ↓ Clique sur "Modifier"
    ↓ event: edit-member
    ↓
Éditeur (CvEditor - binôme 4)
    ↓ Clique "Enregistrer" ou "Annuler"
    ↓
Retour à détail
    ↓ Clique "Retour"
    ↓
Accueil
```

### Implémentation dans main.ts

```typescript
// main.ts (binôme 1)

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

// Listener pour navigation
window.addEventListener('member-selected', (event: any) => {
  showView('detail');
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
});

window.addEventListener('edit-member', (event: any) => {
  showView('editor');
  // Binôme 4 gère le rendu
});

window.addEventListener('view-list', () => {
  showView('list');
});
```

---

## Responsive design

### Breakpoints recommandés

```css
/* Mobile */
@media (max-width: 640px) {
  .member-list__grid {
    grid-template-columns: 1fr;
  }
}

/* Tablet */
@media (min-width: 641px) and (max-width: 1024px) {
  .member-list__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* Desktop */
@media (min-width: 1025px) {
  .member-list__grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

### Tester le responsive

```
Utiliser DevTools du navigateur :
- F12 → Toggle device toolbar
- Tester à 320px (mobile), 768px (tablet), 1024px (desktop)
- Vérifier lisibilité et interactions
```

---

## Bonnes pratiques

### 1. Composants purs

```typescript
// ✅ BON : Composant reçoit des données, affiche
class MemberCard {
  constructor(member: Member) {
    this.member = member;
  }

  render(container: HTMLElement): void {
    // Afficher les données du member
  }
}

// ❌ MAUVAIS : Composant charge ses propres données
class MemberCard {
  async render(): Promise<void> {
    const data = await fetch('/api/member');
    // Mélange logique et affichage
  }
}
```

### 2. Pas de manipulation directe du DOM

```typescript
// ❌ MAUVAIS
document.body.innerHTML += '<div>...</div>';

// ✅ BON
const container = document.getElementById('app');
const newEl = document.createElement('div');
container.appendChild(newEl);
```

### 3. Gestion des images manquantes

```typescript
// ✅ BON : Fallback vers placeholder
const img = document.createElement('img');
img.src = member.image;
img.onerror = () => {
  img.src = 'assets/images/default-avatar.png';
};

// ❌ MAUVAIS : Rien faire = image cassée
const img = document.createElement('img');
img.src = member.image;
```

### 4. Événements personnalisés pour la communication

```typescript
// ✅ BON : Événement découplé
window.dispatchEvent(
  new CustomEvent('member-selected', {
    detail: { memberId: id }
  })
);

// ❌ MAUVAIS : Couplage serré
this.callback(id);
```

### 5. Accessibilité

```typescript
// ✅ BON : Sémantique et labels
const nav = document.createElement('nav');
nav.setAttribute('role', 'navigation');

const btn = document.createElement('button');
btn.setAttribute('aria-label', 'Ajouter un CV');

// ❌ MAUVAIS : Div sans sémantique
const div = document.createElement('div');
div.onclick = () => { /* action */ };
```

---

## Intégration avec autres binômes

### Avec Binôme 1 (Socle)

```typescript
// main.ts (binôme 1) crée les composants du binôme 3
const header = new Header();
header.render(document.getElementById('app-header'));

const list = new MemberList(members);
list.render(document.getElementById('view-list'));
```

**À coordonner :**
- ✅ IDs des conteneurs
- ✅ Styles pour le layout

### Avec Binôme 2 (Données)

```typescript
// Binôme 3 utilise les données du binôme 2
const members = await MemberService.getAllMembers();
const list = new MemberList(members);
```

**À coordonner :**
- ✅ Types `Member`
- ✅ Événements pour rafraîchissement

### Avec Binôme 4 (Éditeur)

```typescript
// Après édition, émettre un événement
window.addEventListener('member-saved', (event: any) => {
  // Rafraîchir la vue détail
  const viewer = new CvViewer(event.detail.memberId);
  viewer.render(document.getElementById('view-detail')!);
});
```

**À coordonner :**
- ✅ Événement `member-saved` après enregistrement
- ✅ Styles CSS compatibles (couleurs, espacements)

---

## Checklist de livraison

- [ ] `Header.ts` affiche titre et navigation
- [ ] `MemberList.ts` affiche la liste des membres
- [ ] `MemberCard.ts` affiche chaque carte proprement
- [ ] `CvViewer.ts` affiche tous les champs du détail
- [ ] `BioVideoSection.ts` affiche bio, vidéo, audio
- [ ] Navigation entre vues fonctionne
- [ ] Responsive design validé (320px, 768px, 1024px)
- [ ] Images manquantes : fallback placeholder
- [ ] Événements personnalisés pour communication
- [ ] Pas de logique métier (laisser au binôme 2)
- [ ] Pas de validation (laisser au binôme 4)
- [ ] Accessibilité : aria labels, semantic HTML

---

## Ressources

- [../../README.md](../../README.md) - Plan du projet
- [../../FICHIERS_DETAILLES.md](../../FICHIERS_DETAILLES.md) - Détail technique
- [../binome-4-GUIDE.md](../binome-4-GUIDE.md) - Types et validation
- [../binome-2-GUIDE.md](../binome-2-GUIDE.md) - Services et données

