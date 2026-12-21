export type MonumentId =
  | "argent"
  | "geoprice"
  | "git-thing"
  | "vetolib"
  | "lichii"
  | "work";

export type MonumentDef = {
  id: MonumentId;
  title: string;
  blurb: string;
  href: string;
  accent: string;
};

export const MONUMENTS: MonumentDef[] = [
  {
    id: "argent",
    title: "Où va mon argent",
    blurb:
      "Explorateur du budget public français : chiffres sourcés, lisibles sans jargon, avec un simulateur en préparation.",
    href: "https://ou-va-mon-argent.fr",
    accent: "#d4a84a",
  },
  {
    id: "geoprice",
    title: "GeoPrice",
    blurb:
      "Extension Chrome qui compare le prix d’un hôtel Booking.com selon le pays — même chambre, parfois 10 à 25 % d’écart.",
    href: "https://www.geoprice.fr",
    accent: "#3d9ad1",
  },
  {
    id: "git-thing",
    title: "do-the-git-thing",
    blurb:
      "Skill d’agent : aligner un prompt flou dans les mots du métier, puis prouver la plus petite boucle qui tourne.",
    href: "https://github.com/nbonelli/do-the-git-thing",
    accent: "#6b8f3c",
  },
  {
    id: "vetolib",
    title: "VetoLib",
    blurb:
      "Projet public du roster : compagnon / soin, avec une touche chaleureuse inspirée des voyages en Colombie.",
    href: "https://github.com/nbonelli",
    accent: "#d46a8a",
  },
  {
    id: "lichii",
    title: "Lichii",
    blurb:
      "Contributions open source Vulkan/C++ sur l’émulateur expérimental Lichii — rendu bas niveau par plaisir technique.",
    href: "https://github.com/nbonelli/Lichii",
    accent: "#c94b4b",
  },
  {
    id: "work",
    title: "Expériences Pro",
    blurb:
      "LegalPlace (2 mois) : facturation électronique via PDP pour la conformité française. Cetelem : refonte de la webapp mobile du parcours de crédit. Theodo FinTech : Software Engineer, CCAR-F 848/1000.",
    href: "https://www.linkedin.com/in/nathan-bonelli",
    accent: "#3a5f8a",
  },
];
