export type NpcId =
  | "nathan"
  | "argent"
  | "git-thing"
  | "geoprice"
  | "vetolib"
  | "lichii";

export type PortfolioLink = {
  label: string;
  href: string;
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

export const NPCS: NpcDefinition[] = [
  {
    id: "nathan",
    name: "Nathan",
    role: "Hôte de l’île",
    topic: "Theodo FinTech · CCAR-F",
    accent: "#e8b86d",
    shirt: "#3d7ea6",
    position: { x: 0, z: 4.4 },
    lines: [
      "Bienvenue sur l’île ! Je suis Nathan Bonelli, software engineer chez Theodo FinTech.",
      "Je suis certifié Claude Certified Architect – Foundations (CCAR-F).",
      "Le soir, je construis des jeux et des outils. Fais le tour du village : chaque voisin présente un projet public.",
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
      "Où va mon argent est un explorateur des dépenses publiques françaises.",
      "Chaque chiffre porte son année, sa source et un badge de fiabilité. Un simulateur « Mon argent » est en préparation.",
      "Le dépôt public vit sur GitHub : nbonelli/ou-va-mon-argent.",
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
      "On détecte, on découpe, on traduit le flou dans les mots du métier, puis on prouve la plus petite boucle qui tourne.",
      "Installation : npx skills add nbonelli/do-the-git-thing",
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
      "GeoPrice est une extension Chrome : sur une fiche Booking.com, elle compare le prix d’un hôtel selon le pays.",
      "Même chambre, mêmes dates, parfois un écart de 10 à 25 %. Plus besoin de jongler avec un VPN juste pour repérer.",
      "Le site public : geoprice.fr",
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
      "Passe au Quick Portfolio pour les liens, ou demande à Nathan sur la place si tu veux le contexte.",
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
      "Lichii est un émulateur expérimental open source, écrit en C++.",
      "Nathan y contribue côté rendu Vulkan et C++ : compatibilité, corrections de renderer, travail bas niveau.",
      "Le dépôt public est github.com/nbonelli/Lichii.",
    ],
    links: [{ label: "Dépôt Lichii", href: "https://github.com/nbonelli/Lichii" }],
  },
];
