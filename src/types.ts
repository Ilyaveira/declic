export type CatId =
  | "histoire" | "celebres" | "materiel" | "profession" | "univers"
  | "technique" | "composition" | "labo"
  | "images" | "peinture" | "societe" | "justice" | "ia"
  | "velo" | "cuisine";

export interface Source { titre: string; url: string }

/** Texte « Pour aller plus loin », toujours sourcé. `extrait` : seul un extrait de moteur de recherche a été lu. */
export interface Complement { texte: string; sources: Source[]; verification: "page" | "extrait" }

/** Image libre de droits hébergée sur Wikimedia Commons. */
export interface ImageLibre { url: string; page: string; credit: string; licence: string }

export interface Question {
  id: string;
  cat: CatId;
  /** boite : carte du jeu Pyramyd ; declic : question écrite pour l'appli. */
  origine?: "boite" | "declic";
  carte?: string;
  q: string;
  choix: [string, string, string];
  bonne: 0 | 1 | 2;
  points: 3 | 5 | 10;
  complement?: Complement;
  image?: ImageLibre;
}

export interface Banque { version: number; questions: Question[] }
