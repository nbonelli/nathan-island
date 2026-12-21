export type CritterKind = "bug" | "fish";

export type CritterId =
  | "morpho"
  | "scarab"
  | "dragonfly"
  | "ladybug"
  | "firefly"
  | "cricket"
  | "dorade"
  | "bass"
  | "clownfish"
  | "salmon"
  | "manta"
  | "windfish";

export type CritterDef = {
  id: CritterId;
  kind: CritterKind;
  name: string;
  pun: string;
  anecdote: string;
  color: string;
};

export const CRITTERS: CritterDef[] = [
  {
    id: "morpho",
    kind: "bug",
    name: "Papillon Morpho",
    pun: "Ce Morpho a le bleu qui scale : zero to hero en un battement d’ailes.",
    anecdote:
      "Nathan est certifié Claude Certified Architect – Foundations (CCAR-F) avec 848/1000 (après un examen blanc à 660 !).",
    color: "#3d6fe0",
  },
  {
    id: "scarab",
    kind: "bug",
    name: "Scarabée Doré",
    pun: "Doré sur tranche, et sur le tronc — le scarabée qui merge sans conflit.",
    anecdote:
      "Papa d’un petit garçon de 2 ans qui lui apprend la gestion du temps mieux que n’importe quel sprint agile.",
    color: "#d4a84a",
  },
  {
    id: "dragonfly",
    kind: "bug",
    name: "Libellule Émeraude",
    pun: "Elle hover au-dessus de l’étang comme un deploy canary parfaitement vert.",
    anecdote:
      "A passé tout le mois de décembre 2026 en Colombie entre café, montagnes et code à distance.",
    color: "#3cbf7a",
  },
  {
    id: "ladybug",
    kind: "bug",
    name: "Coccinelle Ruby",
    pun: "Petite, spotée, et toujours prête à shipper une PR rouge vif.",
    anecdote:
      "Règle d’or sur ses dépôts : zéro Co-authored-by et des descriptions de PR courtes, directes et humaines.",
    color: "#d94a4a",
  },
  {
    id: "firefly",
    kind: "bug",
    name: "Luciole Solaire",
    pun: "Elle éclaire le sentier sans bloom soup — warm daylight only.",
    anecdote:
      "A conçu Où va mon argent pour rendre le budget de l’État lisible par n’importe qui, sans jargon.",
    color: "#f2e28a",
  },
  {
    id: "cricket",
    kind: "bug",
    name: "Sauterelle enduro",
    pun: "Elle restaure le stamina comme un repas pimenté — Restless Cricket vibes, zéro spoil Hyrule.",
    anecdote:
      "Nathan a trop couru BotW : même ses sprints agile ont une barre d’endurance mentale.",
    color: "#5cd63b",
  },
  {
    id: "dorade",
    kind: "fish",
    name: "Dorade Royale",
    pun: "Dorade qui dorade : elle scale le courant comme un epic bien découpé.",
    anecdote:
      "Traque les millisecondes de rendu : draw calls, layout shifts et scores PageSpeed en conditions réelles.",
    color: "#e8c86a",
  },
  {
    id: "windfish",
    kind: "fish",
    name: "Poisson-Rêve",
    pun: "Le Wind Fish de Koholint ? Non — un rêve qui compile. Réveille l’île, merge la PR.",
    anecdote:
      "Easter egg Link’s Awakening : ailes déployées, bandeau rayé, et une île entière qui tient dans un cartridge.",
    color: "#6b8fd4",
  },
  {
    id: "bass",
    kind: "fish",
    name: "Bar Commun",
    pun: "Le bar commun : rare dans l’étang, mythique dans les conversations.",
    anecdote:
      "Sa citation culte sur les agents IA : « si je dois revenir demander demain si tu as vérifié, c’est moi le cron job ».",
    color: "#6a8aa0",
  },
  {
    id: "clownfish",
    kind: "fish",
    name: "Poisson-Clown",
    pun: "Il fait le show, mais son CI reste sérieux — orange belt, green builds.",
    anecdote:
      "Aime tellement le vin sans snobisme qu’il s’est monté un assistant Sommelier dédié.",
    color: "#f08a2c",
  },
  {
    id: "salmon",
    kind: "fish",
    name: "Saumon Royal",
    pun: "Remonte le flux git à contre-courant, ticket après ticket.",
    anecdote:
      "Déteste se répéter : chaque retour devient une règle durable et un test automatique.",
    color: "#e07070",
  },
  {
    id: "manta",
    kind: "fish",
    name: "Raie Manta Mini",
    pun: "Grande envergure, petit draw call — la Manta qui plane sous le budget GPU.",
    anecdote:
      "Optimise aussi du Vulkan bas niveau en open source (batching ASTC, shadow maps) par pur plaisir technique.",
    color: "#4a6a8a",
  },
];

export const CRITTER_TOTAL = CRITTERS.length;

export function getCritter(id: CritterId): CritterDef {
  const found = CRITTERS.find((c) => c.id === id);
  if (!found) throw new Error(`Critter inconnu: ${id}`);
  return found;
}
