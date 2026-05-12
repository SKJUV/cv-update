# Guide d'intégration du binôme 3 : Affichage et composants

Ce guide explique **comment les autres binômes utilisent le code du binôme 3** et comment l'intégrer.

## Résumé

Le binôme 3 fournit :
- **Header.ts** : Barre de navigation
- **MemberList.ts** : Liste/grille des membres
- **MemberCard.ts** : Carte d'un membre
- **CvViewer.ts** : Vue détaillée d'un CV
- **BioVideoSection.ts** : Section bio + vidéo
- **main.css** : Styles pour tous les composants

Les autres binômes utilisent ces composants pour afficher l'interface.

---

## Dépendances : Qui dépend du binôme 3 ?

```
Binôme 3 (Affichage)
├── Binôme 1 (Socle) - main.ts crée et rend les composants
├── Binôme 2 (Données) - MemberService fournit les données
└── Binôme 4 (Édition) - CvEditor rendu après "edit-member"
```

**Ordre d'exécution :**
1. Binôme 1 initialise l'HTML
2. Binôme 1 crée les composants du binôme 3
3. Binôme 3 affiche les données du binôme 2
4. Clics sur les composants du binôme 3 → événements
5. Binôme 1 écoute les événements et navigue

---

## Ce que le binôme 3 DOIT fournir

### 1. `src/components/Header.ts`

Barre de navigation.

```typescript
// src/components/Header.ts

export class Header {
  render(container: HTMLElement): void {
    container.innerHTML = '';

    const header = document.createElement('header');
    header.className = 'header';

    // Titre
    const title = document.createElement('h1');
    title.className = 'header__title';
    title.textContent = 'CV Refait';
    header.appendChild(title);

    // Navigation
    const nav = document.createElement('nav');
    nav.className = 'header__nav';
    nav.setAttribute('role', 'navigation');

    const homeBtn = document.createElement('button');
    homeBtn.className = 'header__nav-link';
    homeBtn.textContent = 'Accueil';
    homeBtn.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('view-list'));
    });
    nav.appendChild(homeBtn);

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

### 2. `src/components/MemberList.ts`

Liste et grille des membres.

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

    // Grille de cartes
    const grid = document.createElement('div');
    grid.className = 'member-list__grid';

    for (const member of this.members) {
      const card = new MemberCard(member);
      const cardEl = document.createElement('div');
      card.render(cardEl);
      grid.appendChild(cardEl);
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

### 3. `src/components/MemberCard.ts`

Carte visuelle d'un membre.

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
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
      window.dispatchEvent(
        new CustomEvent('member-selected', {
          detail: { memberId: this.member.id }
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

### 4. `src/components/CvViewer.ts`

Vue détaillée d'un CV.

```typescript
// src/components/CvViewer.ts (simplifié)
import { MemberService } from '../services/MemberService';
import { BioVideoSection } from './BioVideoSection';

export class CvViewer {
  private memberId: string;

  constructor(memberId: string) {
    this.memberId = memberId;
  }

  async render(container: HTMLElement): Promise<void> {
    container.innerHTML = '<p>Chargement...</p>';

    try {
      const member = await MemberService.getMemberById(this.memberId);

      container.innerHTML = '';
      const viewer = document.createElement('article');
      viewer.className = 'cv-viewer';

      // Header
      const header = document.createElement('div');
      header.className = 'cv-viewer__header';
      header.innerHTML = `
        <img src="${member.image || 'assets/images/default.png'}" 
             alt="${member.name}" class="cv-viewer__image">
        <div class="cv-viewer__title-section">
          <h1>${member.name}</h1>
          ${member.headline ? `<h2 class="cv-viewer__headline">${member.headline}</h2>` : ''}
          <div class="cv-viewer__contact">
            ${member.email ? `<p>📧 ${member.email}</p>` : ''}
            ${member.phone ? `<p>☎️ ${member.phone}</p>` : ''}
            ${member.location ? `<p>📍 ${member.location}</p>` : ''}
          </div>
        </div>
      `;
      viewer.appendChild(header);

      // Bio/Vidéo
      if (member.bio || member.video || member.audio) {
        const bioSection = new BioVideoSection(member);
        const bioContainer = document.createElement('section');
        bioSection.render(bioContainer);
        viewer.appendChild(bioContainer);
      }

      // Compétences
      if (member.skills.length > 0) {
        const skillsSection = document.createElement('section');
        skillsSection.className = 'cv-viewer__skills';
        skillsSection.innerHTML = `
          <h3>Compétences</h3>
          <ul>${member.skills.map(s => `<li>${s}</li>`).join('')}</ul>
        `;
        viewer.appendChild(skillsSection);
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
      editBtn.className = 'cv-viewer__edit-btn';
      editBtn.textContent = '✏️ Modifier';
      editBtn.addEventListener('click', () => {
        window.dispatchEvent(
          new CustomEvent('edit-member', {
            detail: { memberId: this.memberId }
          })
        );
      });
      actions.appendChild(editBtn);

      viewer.appendChild(actions);
      container.appendChild(viewer);
    } catch (error) {
      container.innerHTML = '<p>Erreur : impossible de charger le CV</p>';
      console.error(error);
    }
  }
}
```

### 5. `src/components/BioVideoSection.ts`

Section bio + vidéo.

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

    if (this.member.bio) {
      const bioDiv = document.createElement('div');
      bioDiv.className = 'bio-video-section__bio';
      bioDiv.innerHTML = `<h3>Bio</h3><p>${this.member.bio}</p>`;
      section.appendChild(bioDiv);
    }

    if (this.member.video) {
      const videoDiv = document.createElement('div');
      videoDiv.className = 'bio-video-section__video';
      const video = document.createElement('video');
      video.src = this.member.video;
      video.controls = true;
      video.style.width = '100%';
      videoDiv.appendChild(video);
      section.appendChild(videoDiv);
    }

    if (this.member.audio) {
      const audioDiv = document.createElement('div');
      audioDiv.className = 'bio-video-section__audio';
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

### 6. `styles/main.css`

Styles globaux pour tous les composants.

```css
/* Variables */
:root {
  --color-primary: #007bff;
  --color-success: #28a745;
  --color-text: #333;
  --color-border: #ddd;
  --spacing-md: 1rem;
  --spacing-lg: 2rem;
}

/* Reset */
* { box-sizing: border-box; }
body { font-family: system-ui; margin: 0; }

/* Layout */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--color-border);
  padding: var(--spacing-md) var(--spacing-lg);
}

.member-list__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: var(--spacing-lg);
  margin-top: var(--spacing-lg);
}

.member-card {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.member-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}

.cv-viewer {
  background: white;
  border-radius: 8px;
  padding: var(--spacing-lg);
}

@media (max-width: 768px) {
  .member-list__grid {
    grid-template-columns: 1fr;
  }
}
```

---

## Comment les autres binômes utilisent le binôme 3

### Binôme 1 (Socle)

```typescript
// main.ts
import { Header } from './components/Header';
import { MemberList } from './components/MemberList';
import { CvViewer } from './components/CvViewer';

async function init(): Promise<void> {
  // Créer et rendre le header
  const header = new Header();
  header.render(document.getElementById('app-header')!);

  // Créer et rendre la liste
  const members = await MemberService.getAllMembers();
  const list = new MemberList(members);
  list.render(document.getElementById('view-list')!);
}
```

### Binôme 2 (Données)

Les composants du binôme 3 utilisent les données du binôme 2 :

```typescript
// MemberList.ts reçoit Member[]
const list = new MemberList(members);

// CvViewer.ts charge via MemberService
const member = await MemberService.getMemberById(id);
```

### Binôme 4 (Édition)

Après édition, le binôme 4 émet un événement que le binôme 3 n'écoute pas directement, mais que le binôme 1 écoute pour rafraîchir l'affichage :

```typescript
// CvEditor.ts (binôme 4) émet 'member-saved'
window.dispatchEvent(new CustomEvent('member-saved', { detail: { memberId } }));

// main.ts (binôme 1) l'écoute et rafraîchit le binôme 3
window.addEventListener('member-saved', () => {
  // Rafraîchir l'affichage
  const list = new MemberList(updatedMembers);
  list.render(document.getElementById('view-list')!);
});
```

---

## Points d'intégration clés

### Les événements que le binôme 3 DOIT émettre

```typescript
// Sélectionner un membre (MemberCard)
'member-selected'
detail: { memberId: string }

// Éditer un membre (CvViewer)
'edit-member'
detail: { memberId: string }

// Créer un nouveau (MemberList)
'create-member'

// Retour à la liste (Header, CvViewer)
'view-list'

// Rafraîchir (Header)
'refresh-data'
```

### Les conteneurs HTML du binôme 1 que le binôme 3 utilise

```html
<div id="app-header"></div>       <!-- Header.render() -->
<div id="view-list"></div>        <!-- MemberList.render() -->
<div id="view-detail"></div>      <!-- CvViewer.render() -->
<div id="view-editor"></div>      <!-- CvEditor.render() (binôme 4) -->
```

### L'ordre de rendu

```typescript
// 1. Header (static)
header.render(document.getElementById('app-header'));

// 2. Liste (au démarrage)
list.render(document.getElementById('view-list'));

// 3. Détail (au clic)
viewer.render(document.getElementById('view-detail'));
// Puis montrer le conteneur
container.style.display = 'block';
```

---

## Responsive design

Le binôme 3 DOIT supporter :
- Mobile : 320px (MemberList = 1 colonne)
- Tablet : 768px (MemberList = 2 colonnes)
- Desktop : 1024px+ (MemberList = 3 colonnes)

```css
@media (max-width: 640px) {
  .member-list__grid {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 641px) and (max-width: 1024px) {
  .member-list__grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1025px) {
  .member-list__grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

---

## Checklist pour le binôme 3

### Composants
- [ ] `Header.ts` affiche titre et navigation
- [ ] `MemberList.ts` affiche la liste des membres
- [ ] `MemberCard.ts` affiche chaque carte
- [ ] `CvViewer.ts` affiche le détail
- [ ] `BioVideoSection.ts` affiche bio/vidéo/audio

### Événements
- [ ] `member-selected` émis au clic sur une carte
- [ ] `edit-member` émis au clic sur "Modifier"
- [ ] `create-member` émis au clic sur "Ajouter"
- [ ] `view-list` émis au clic sur "Retour"
- [ ] `refresh-data` émis au clic sur "Rafraîchir"

### CSS
- [ ] Styles généraux dans main.css
- [ ] Classes BEM pour chaque composant
- [ ] Responsive design (320px, 768px, 1024px)
- [ ] Fallback pour images manquantes

### Intégration
- [ ] Pas de logique métier (laisser au binôme 2)
- [ ] Pas de validation (laisser au binôme 4)
- [ ] Utilise les types du binôme 2 (Member)
- [ ] Écoute les événements du binôme 1

---

## Troubleshooting

### Les composants ne s'affichent pas

**Cause :** Conteneur HTML n'existe pas ou mauvais ID  
**Solution :**
```typescript
// Vérifier que le conteneur existe
const container = document.getElementById('view-list');
if (!container) {
  console.error('Conteneur view-list n\'existe pas');
} else {
  list.render(container);
}
```

### Clics sur les cartes ne font rien

**Cause :** L'événement n'est pas écouté ou écouté mal  
**Solution :** S'assurer que main.ts l'écoute
```typescript
// Dans main.ts
window.addEventListener('member-selected', (event: any) => {
  console.log('Événement reçu:', event.detail);
  // Naviguer
});
```

### Images cassées

**Cause :** URLs invalides  
**Solution :** Ajouter fallback
```typescript
const img = document.createElement('img');
img.onerror = () => {
  img.src = 'assets/images/default-avatar.png';
};
```

---

## Références

- [../../src/components/Header.ts](../../src/components/Header.ts)
- [../../src/components/MemberList.ts](../../src/components/MemberList.ts)
- [../../src/components/MemberCard.ts](../../src/components/MemberCard.ts)
- [../../src/components/CvViewer.ts](../../src/components/CvViewer.ts)
- [../../src/components/BioVideoSection.ts](../../src/components/BioVideoSection.ts)
- [../../styles/main.css](../../styles/main.css)
- [binome-1-GUIDE.md](binome-1-GUIDE.md)
- [binome-2-GUIDE.md](binome-2-GUIDE.md)
- [binome-4-GUIDE.md](binome-4-GUIDE.md)

