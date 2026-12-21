export type NpcId =
  | "nathan"
  | "argent"
  | "git-thing"
  | "geoprice"
  | "vetolib"
  | "lichii"
  | "work";

export type PortfolioLink = {
  label: string;
  href: string;
};

export type DialogueChoice = {
  id: string;
  label: string;
  reply: string[];
};

export type NpcDefinition = {
  id: NpcId;
  name: string;
  role: string;
  topic: string;
  accent: string;
  shirt: string;
  position: { x: number; z: number };
  lines: string[];
  choices: DialogueChoice[];
  links: PortfolioLink[];
};

export const CONTACT_LINKS: PortfolioLink[] = [
  { label: "GitHub", href: "https://github.com/nbonelli" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/nathan-bonelli" },
  { label: "GeoPrice", href: "https://www.geoprice.fr" },
  { label: "do-the-git-thing", href: "https://github.com/nbonelli/do-the-git-thing" },
  { label: "Où va mon argent", href: "https://github.com/nbonelli/ou-va-mon-argent" },
  { label: "Lichii", href: "https://github.com/nbonelli/Lichii" },
];

const bye: DialogueChoice = {
  id: "bye",
  label: "Merci, à plus !",
  reply: ["Avec plaisir — promène-toi sur l’île, les monuments racontent la suite."],
};

export const NPCS: NpcDefinition[] = [
  {
    id: "nathan",
    name: "Nathan",
    role: "Hôte de l’île",
    topic: "EPITA · Theodo FinTech · CCAR-F",
    accent: "#e8b86d",
    shirt: "#3d7ea6",
    position: { x: 0, z: 4.4 },
    lines: [
      "Bienvenue sur l’île ! Je suis Nathan Bonelli — diplômé de l’EPITA, software engineer chez Theodo FinTech.",
      "Pose-moi une question — ou fais le tour : chaque voisin présente un projet public.",
    ],
    choices: [
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "Diplômé de l’EPITA, puis Theodo FinTech : parcours métier fiables, culture produit forte.",
          "Je suis certifié Claude Certified Architect – Foundations (CCAR-F, 848/1000).",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Garder le craft visible pour les agents et les humains : petites boucles prouvées, zéro jargon inutile.",
          "Et tenir le budget GPU / draw calls sur cette île — ≤ 60 calls, c’est non négociable.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Recruteurs tech : LinkedIn ou GitHub. Clients freelance / PME : décrivez le problème métier, on découpe la plus petite boucle livrable.",
          "Je préfère un brief clair + une preuve visuelle à un mur de slides.",
        ],
      },
      {
        id: "anecdote",
        label: "Une anecdote ?",
        reply: [
          "Papa d’un petit garçon de 2 ans — meilleur coach agile du village.",
          "Et oui : zéro Co-authored-by sur mes dépôts publics.",
        ],
      },
      bye,
    ],
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/nathan-bonelli" },
      { label: "GitHub", href: "https://github.com/nbonelli" },
    ],
  },
  {
    id: "argent",
    name: "Penny",
    role: "Archiviste du village",
    topic: "Où va mon argent",
    accent: "#d9784a",
    shirt: "#c45c3e",
    position: { x: -9.2, z: 1.4 },
    lines: [
      "Où va mon argent rend le budget de l’État lisible — chiffres sourcés, sans jargon.",
    ],
    choices: [
      {
        id: "problem",
        label: "Quel problème ça résout ?",
        reply: [
          "Comprendre où va l’argent public sans tableur de 40 onglets.",
          "Chaque chiffre porte son année, sa source et un badge de fiabilité.",
        ],
      },
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "Explorateur web public, données sourcées, UX claire pour non-experts.",
          "Un simulateur « Mon argent » est en préparation.",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Fiabiliser les sources et les millésimes sans noyer le lecteur.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Le dépôt public : nbonelli/ou-va-mon-argent. Contributions et retours bienvenus.",
        ],
      },
      bye,
    ],
    links: [
      {
        label: "Dépôt GitHub",
        href: "https://github.com/nbonelli/ou-va-mon-argent",
      },
    ],
  },
  {
    id: "git-thing",
    name: "Commit",
    role: "Jardinier des prompts",
    topic: "do-the-git-thing",
    accent: "#6b8f3c",
    shirt: "#4f7a3a",
    position: { x: 9.0, z: 1.0 },
    lines: [
      "do-the-git-thing est le skill de Nathan pour les agents de code.",
    ],
    choices: [
      {
        id: "problem",
        label: "Quel problème ça résout ?",
        reply: [
          "Les prompts flous qui font dériver un agent. On aligne d’abord les mots du métier, puis on prouve la plus petite boucle.",
        ],
      },
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "Skill agent installable : npx skills add nbonelli/do-the-git-thing",
          "Boucle Detect → Split → Align → Build → Evidence → Trust Pyramid.",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Forcer une validation humaine avant le build quand un item reste flou — sans ralentir les fixes clairs.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Installez le skill, branchez-le sur votre bible projet, et gardez des commits atomiques à une raison.",
        ],
      },
      bye,
    ],
    links: [
      {
        label: "Skill GitHub",
        href: "https://github.com/nbonelli/do-the-git-thing",
      },
    ],
  },
  {
    id: "geoprice",
    name: "Geo",
    role: "Voyageuse",
    topic: "GeoPrice",
    accent: "#3d9ad1",
    shirt: "#2f7eae",
    position: { x: -7.2, z: -8.6 },
    lines: [
      "GeoPrice compare le prix Booking.com d’un hôtel selon le pays — directement dans Chrome.",
    ],
    choices: [
      {
        id: "problem",
        label: "Quel problème ça résout ?",
        reply: [
          "Même chambre, mêmes dates, parfois 10 à 25 % d’écart selon le marché.",
          "Plus besoin de jongler avec un VPN juste pour repérer.",
        ],
      },
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "Extension Chrome + site public geoprice.fr. Comparaison côté fiche hôtel.",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Rester fiable quand Booking change son DOM — et garder une UX simple pour les voyageurs.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Testez sur geoprice.fr. Retours produit et partenariats : contact via LinkedIn de Nathan.",
        ],
      },
      bye,
    ],
    links: [{ label: "geoprice.fr", href: "https://www.geoprice.fr" }],
  },
  {
    id: "vetolib",
    name: "Véto",
    role: "Gardienne du dispensaire",
    topic: "VetoLib",
    accent: "#d46a8a",
    shirt: "#b85a78",
    position: { x: 7.4, z: -8.2 },
    lines: [
      "VetoLib fait partie des projets publics de Nathan présentés sur cette île.",
    ],
    choices: [
      {
        id: "problem",
        label: "Quel problème ça résout ?",
        reply: [
          "Un compagnon / parcours soin côté clinique — détails publics uniquement, sans inventer de métriques.",
        ],
      },
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "Produit du roster public. Pour le contexte métier, demande à Nathan sur la place.",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Rester honnête : on ne publie ici que ce qui est public. Pas de clients inventés.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Passe au Quick Portfolio ou écris à Nathan via LinkedIn / GitHub.",
        ],
      },
      bye,
    ],
    links: [],
  },
  {
    id: "lichii",
    name: "Litchi",
    role: "Forgeron C++",
    topic: "Lichii · Vulkan",
    accent: "#c94b4b",
    shirt: "#8e3a3a",
    position: { x: 3.6, z: -12.4 },
    lines: [
      "Lichii est un émulateur expérimental open source — Nathan y contribue côté Vulkan / C++.",
      "Et oui… ce chapeau Gambler, c’est un clin d’œil à Arthur Morgan. Red Dead forever.",
    ],
    choices: [
      {
        id: "hat",
        label: "Ce chapeau… Arthur Morgan ?",
        reply: [
          "Bien vu, partenaire. Gambler hat, bord relevé, corde tressée — fidelity or nothing.",
          "Maintenant retour au Vulkan : les shadow maps n’attendent pas.",
        ],
      },
      {
        id: "problem",
        label: "Quel problème ça résout ?",
        reply: [
          "Rendre le rendu bas niveau plus correct et plus rapide sur un émulateur expérimental.",
        ],
      },
      {
        id: "stack",
        label: "Quelle stack & archi ?",
        reply: [
          "C++ et Vulkan : compatibilité, corrections de renderer, batching ASTC, shadow maps…",
        ],
      },
      {
        id: "challenge",
        label: "Le plus gros défi technique ?",
        reply: [
          "Le plaisir technique sans filet : déboguer du GPU path quand la doc est fine comme une feuille.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Le dépôt public : github.com/nbonelli/Lichii — issues et PRs bienvenues.",
        ],
      },
      bye,
    ],
    links: [{ label: "Dépôt Lichii", href: "https://github.com/nbonelli/Lichii" }],
  },
  {
    id: "work",
    name: "Clara",
    role: "Responsable Expériences Pro",
    topic: "EPITA · LegalPlace · Cetelem · Theodo FinTech",
    accent: "#3a5f8a",
    shirt: "#4a6f9a",
    position: { x: -4.2, z: 8.6 },
    lines: [
      "Parcours de Nathan : diplômé de l’EPITA, puis LegalPlace, Cetelem, et Theodo FinTech. Que veux-tu savoir ?",
    ],
    choices: [
      {
        id: "epita",
        label: "EPITA — le diplôme ?",
        reply: [
          "Nathan est diplômé de l’EPITA.",
          "Ensuite : Software Engineer chez Theodo FinTech, certifié Claude Certified Architect (CCAR-F), missions LegalPlace & Cetelem.",
        ],
      },
      {
        id: "legalplace",
        label: "LegalPlace — c’était quoi ?",
        reply: [
          "Mission de 2 mois chez LegalPlace : mise en place de la gestion des factures électroniques via PDP (Plateforme de Dématérialisation Partenaire).",
          "Objectif : conformité avec la réglementation française sur la facturation électronique.",
        ],
      },
      {
        id: "cetelem",
        label: "Et Cetelem ?",
        reply: [
          "Chez Cetelem : refonte de la webapp mobile pour le parcours de crédit.",
          "Focus fluidité mobile, UX sensible, et fiabilité du parcours de bout en bout.",
        ],
      },
      {
        id: "theodo",
        label: "Theodo FinTech & CCAR-F ?",
        reply: [
          "Diplômé de l’EPITA · Software Engineer chez Theodo FinTech.",
          "Certifié Claude Certified Architect – Foundations (CCAR-F) avec 848/1000.",
        ],
      },
      {
        id: "work-together",
        label: "Comment travailler ensemble ?",
        reply: [
          "Recruteurs : LinkedIn. Clients freelance / PME : un problème métier clair + une contrainte de délai, on découpe.",
        ],
      },
      bye,
    ],
    links: [
      { label: "LinkedIn", href: "https://www.linkedin.com/in/nathan-bonelli" },
    ],
  },
];
