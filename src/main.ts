// ═══════════════════════════════════
//  TYPES
// ═══════════════════════════════════

type Member = {
  key:        string;
  name:       string;
  role:       string;
  about:      string;
  skills:     string[];
  avatar:     string;
  formation:  string;
  experience: string;
  video:      string;
  audio:      string;
};

// ═══════════════════════════════════
//  DONNÉES
// ═══════════════════════════════════

const members: Member[] = [
  {
    key:        "kv",
    name:       "KENGNE VIANNEY",
    role:       "Frontend Developer",
    about:      "Passionné de développement web et mobile. J'aime créer des interfaces intuitives et performantes.",
    skills:     ["HTML", "CSS", "TypeScript", "React"],
    avatar:     "KV",
    formation:  "Licence Informatique — IUT Ngaoundéré, 2024",
    experience: "Stage développement frontend chez StartupCM (2023)",
    video:      "assets/videos/kv.mp4",
    audio:      "assets/audio/kv.mp3"
  },
  {
    key:        "alice",
    name:       "Alice Dupont",
    role:       "UI Designer",
    about:      "Designer UX/UI avec une passion pour les interfaces accessibles et élégantes.",
    skills:     ["CSS", "Figma", "UI/UX", "Accessibilité"],
    avatar:     "AD",
    formation:  "DUT Multimédia — IUT Paris, 2023",
    experience: "Freelance design UI pour 5 projets clients (2022–2024)",
    video:      "assets/videos/alice.mp4",
    audio:      "assets/audio/alice.mp3"
  },
  {
    key:        "john",
    name:       "John Doe",
    role:       "Backend Developer",
    about:      "Expert Node.js et bases de données. Je construis des APIs robustes et scalables.",
    skills:     ["Node.js", "MongoDB", "Express", "REST API"],
    avatar:     "JD",
    formation:  "Master Informatique — Université de Yaoundé I, 2024",
    experience: "Développeur backend chez TechCorp (2023–2024)",
    video:      "assets/videos/john.mp4",
    audio:      "assets/audio/john.mp3"
  },
  {
    key:        "m4",
    name:       "Marie Claire",
    role:       "Frontend Dev",
    about:      "Développeuse frontend curieuse, toujours à la recherche des nouvelles tendances web.",
    skills:     ["HTML", "CSS", "JavaScript", "Vue.js"],
    avatar:     "MC",
    formation:  "Licence Informatique — ESSTIC, 2024",
    experience: "Stage frontend chez WebAgency (2023)",
    video:      "assets/videos/m4.mp4",
    audio:      "assets/audio/m4.mp3"
  },
  {
    key:        "m5",
    name:       "Paul Martin",
    role:       "Mobile Developer",
    about:      "Développeur mobile spécialisé Flutter et React Native. J'adore créer des apps fluides.",
    skills:     ["Flutter", "Dart", "React Native", "Firebase"],
    avatar:     "PM",
    formation:  "BTS Développement — Lycée Technique, 2023",
    experience: "Développement de 3 applications mobiles publiées (2023–2024)",
    video:      "assets/videos/m5.mp4",
    audio:      "assets/audio/m5.mp3"
  },
  {
    key:        "m6",
    name:       "Sophie N",
    role:       "UI/UX Designer",
    about:      "Je conçois des expériences utilisateur centrées sur les besoins réels des gens.",
    skills:     ["Figma", "Adobe XD", "Prototypage", "Design System"],
    avatar:     "SN",
    formation:  "Licence Design Graphique — ISMA, 2024",
    experience: "UX Designer chez DigitalAgency (2023–2024)",
    video:      "assets/videos/m6.mp4",
    audio:      "assets/audio/m6.mp3"
  },
  {
    key:        "m7",
    name:       "Kevin A",
    role:       "Full Stack Developer",
    about:      "Développeur fullstack polyvalent. Je maîtrise aussi bien le front que le back.",
    skills:     ["React", "Node.js", "PostgreSQL", "Docker"],
    avatar:     "KA",
    formation:  "Master Génie Logiciel — ENSP Yaoundé, 2024",
    experience: "Fullstack developer chez InnovateCM (2023–2024)",
    video:      "assets/videos/m7.mp4",
    audio:      "assets/audio/m7.mp3"
  },
  {
    key:        "m8",
    name:       "Jean Duval",
    role:       "Node.js Developer",
    about:      "Spécialiste backend Node.js, microservices et architectures cloud.",
    skills:     ["Node.js", "AWS", "Microservices", "TypeScript"],
    avatar:     "JD",
    formation:  "Licence Réseaux & Télécoms — IUT Douala, 2024",
    experience: "Backend developer chez CloudSolutions (2024)",
    video:      "assets/videos/m8.mp4",
    audio:      "assets/audio/m8.mp3"
  }
];

// ═══════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════

function showHome(): void {
  document.getElementById("home-view")!.hidden = false;
  document.getElementById("cv-view")!.hidden   = true;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showCV(): void {
  document.getElementById("home-view")!.hidden = true;
  document.getElementById("cv-view")!.hidden   = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ═══════════════════════════════════
//  CHARGER UN CV
// ═══════════════════════════════════

function loadCV(m: Member): void {
  // Nom et rôle
  (document.getElementById("cv-name") as HTMLElement).textContent  = m.name;
  (document.getElementById("cv-role") as HTMLElement).textContent  = m.role;
  (document.getElementById("cv-about") as HTMLElement).textContent = m.about;
  (document.getElementById("cv-avatar") as HTMLElement).textContent = m.avatar;

  // Compétences
  const skillsEl = document.getElementById("cv-skills")!;
  skillsEl.innerHTML = "";
  m.skills.forEach(skill => {
    const span = document.createElement("span");
    span.textContent = skill;
    skillsEl.appendChild(span);
  });

  // Formation & Expérience
  (document.getElementById("cv-formation") as HTMLElement).textContent  = m.formation;
  (document.getElementById("cv-experience") as HTMLElement).textContent = m.experience;

  // Médias
  const video = document.getElementById("cv-video") as HTMLVideoElement;
  const audio = document.getElementById("cv-audio") as HTMLAudioElement;

  video.src = m.video;
  audio.src = m.audio;

  // Recharger les médias avec la nouvelle source
  video.load();
  audio.load();
}

// ═══════════════════════════════════
//  SIDEBAR — mettre à jour l'actif
// ═══════════════════════════════════

function setActive(key: string): void {
  document.querySelectorAll(".sidebar-list li").forEach(li => {
    li.classList.toggle("active", li.getAttribute("data-key") === key);
  });
}

// ═══════════════════════════════════
//  INITIALISATION
// ═══════════════════════════════════

function init(): void {
  const sidebar = document.getElementById("sidebar")!;
  const cards   = document.querySelectorAll(".member-card");

  // ── Cartes de l'accueil ──────────────────────────────────
  cards.forEach((card, index) => {
    const btn = card.querySelector("button")!;
    btn.addEventListener("click", () => {
      const m = members[index];
      showCV();
      loadCV(m);
      setActive(m.key);
    });
  });

  // ── Sidebar ──────────────────────────────────────────────
  members.forEach((m, index) => {
    const li = document.createElement("li");
    li.textContent = m.name;
    li.setAttribute("data-key", m.key);

    li.addEventListener("click", () => {
      loadCV(m);
      setActive(m.key);
      // Si on est sur la page accueil, aller au CV
      if (!document.getElementById("cv-view")!.hidden === false) {
        showCV();
      }
    });

    sidebar.appendChild(li);

    // Charger le premier membre par défaut
    if (index === 0) {
      loadCV(m);
      setActive(m.key);
    }
  });

  // ── Bouton retour ────────────────────────────────────────
  document.getElementById("btn-back")!
    .addEventListener("click", showHome);
}

// Lancer quand le DOM est prêt
document.addEventListener("DOMContentLoaded", init);