import type { CatId } from "./types";

export type Famille = "boite" | "pratique" | "culture" | "passions";
export const FAMILLES: Record<Famille, string> = { boite: "La boîte", pratique: "Pratique", culture: "Culture et société", passions: "Passions" };
export interface Categorie { id: CatId; nom: string; court: string; icone: string; couleur: string; texte: string; famille: Famille; boite: boolean }

// Couleurs reprises des cartes du jeu pour les 5 catégories de la boîte.
export const CATEGORIES: Categorie[] = [
  // La boîte (cartes Pyramyd)
  { id: "histoire", nom: "Histoire de la photographie", court: "Histoire", icone: "📖", couleur: "#f0b400", texte: "#1a1400", famille: "boite", boite: true },
  { id: "celebres", nom: "Photographes célèbres", court: "Photographes", icone: "🌟", couleur: "#2f6db5", texte: "#ffffff", famille: "boite", boite: true },
  { id: "materiel", nom: "Matériel et procédés", court: "Matériel", icone: "🎞️", couleur: "#2e8b3a", texte: "#ffffff", famille: "boite", boite: true },
  { id: "profession", nom: "Profession photographe", court: "Profession", icone: "💼", couleur: "#e3342f", texte: "#ffffff", famille: "boite", boite: true },
  { id: "univers", nom: "Univers de la photographie", court: "Univers", icone: "🖼️", couleur: "#c2185b", texte: "#ffffff", famille: "boite", boite: true },
  // Pratique : comment on fait une photo
  { id: "technique", nom: "Technique de prise de vue", court: "Technique", icone: "⚙️", couleur: "#5c6bc0", texte: "#ffffff", famille: "pratique", boite: false },
  { id: "composition", nom: "Composition et regard", court: "Composition", icone: "📐", couleur: "#00897b", texte: "#ffffff", famille: "pratique", boite: false },
  { id: "labo", nom: "Labo et tirage", court: "Labo", icone: "🧪", couleur: "#b71c1c", texte: "#ffffff", famille: "pratique", boite: false },
  // Culture et société : ce que la photo est, fait et change
  { id: "images", nom: "Images célèbres", court: "Images", icone: "🏛️", couleur: "#6d4c41", texte: "#ffffff", famille: "culture", boite: false },
  { id: "peinture", nom: "Peinture et photographie", court: "Peinture", icone: "🎨", couleur: "#8e5bb5", texte: "#ffffff", famille: "culture", boite: false },
  { id: "societe", nom: "Photo et société", court: "Société", icone: "📰", couleur: "#37474f", texte: "#ffffff", famille: "culture", boite: false },
  { id: "justice", nom: "Photo et justice", court: "Justice", icone: "⚖️", couleur: "#455a9c", texte: "#ffffff", famille: "culture", boite: false },
  { id: "ia", nom: "Photo et IA", court: "IA", icone: "🤖", couleur: "#0277bd", texte: "#ffffff", famille: "culture", boite: false },
  // Passions, croisées avec la photo
  { id: "velo", nom: "Vélo et photo", court: "Vélo", icone: "🚴", couleur: "#f9a825", texte: "#1a1400", famille: "passions", boite: false },
  { id: "cuisine", nom: "Cuisine et photo", court: "Cuisine", icone: "🍳", couleur: "#d84315", texte: "#ffffff", famille: "passions", boite: false },
];

const PAR_ID = new Map(CATEGORIES.map((c) => [c.id, c]));
export const categorie = (id: CatId): Categorie => PAR_ID.get(id) ?? CATEGORIES[0];
export const LETTRES = ["A", "B", "C"] as const;
