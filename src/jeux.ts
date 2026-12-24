// Moteur des parties de Bluff à plusieurs téléphones. Pur : aucun accès au réseau ni à l'écran.
// L'hôte garde l'état complet ; chaque téléphone ne reçoit que sa « vue » (jamais la réponse avant l'heure).
import type { CatId, Question } from "./types";

export type Mode = "bluff";
/** appli : les questions s'affichent sur les téléphones ; cartes : un lecteur lit une vraie carte. */
export type Source = "appli" | "cartes";

export interface Joueur { cid: string; nom: string; score: number; enLigne: boolean }
export interface Reglages {
  mode: Mode;
  source: Source;
  nb: number;
  cats: CatId[];
  /** Bluff, mode appli : ajouter les 2 mauvais choix de la carte comme leurres. */
  leurresMaison: boolean;
  /** Bluff : joueur expert, qui ne gagne que 1 point (au lieu de 2) en trouvant la vraie réponse. */
  expert: string;
  /** Durée du chrono à anecdotes, en secondes (0 = désactivé). */
  anecdote: number;
}

export interface OptionBluff { id: string; texte: string; vrai: boolean; maison: boolean; auteurs: string[] }
export interface MancheBluff {
  type: "bluff";
  etape: "ecrire" | "voter" | "resultat";
  lecteur: string | null;
  vrai: string | null;
  leurres: Record<string, string>;
  /** Mode cartes : joueurs dont le « leurre » était en fait la bonne réponse. */
  trouveurs: string[];
  options: OptionBluff[];
  votes: Record<string, string>;
  gains: Record<string, number>;
}
export type Manche = MancheBluff;

export interface Etat {
  phase: "salon" | "jeu" | "fin";
  joueurs: Joueur[];
  reglages: Reglages;
  qs: Question[];
  i: number;
  manche: Manche | null;
  anecdote: { cid: string; fin: number } | null;
  message: string;
}

export interface Contexte { tirer(n: number, cats: CatId[]): Question[]; maintenant(): number }

export const GAINS = { trouver: 2, trouverExpert: 1, pieger: 1 } as const;
export const HOTE = "host";

export function nouvelEtat(nomHote: string, source: Source): Etat {
  return {
    phase: "salon",
    joueurs: [{ cid: HOTE, nom: nomHote || "Hôte", score: 0, enLigne: true }],
    reglages: { mode: "bluff", source, nb: 10, cats: [], leurresMaison: true, expert: "", anecdote: 30 },
    qs: [], i: 0, manche: null, anecdote: null, message: "",
  };
}

/* ---------- Outils ---------- */
const melanger = <T,>(t: T[]): T[] => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sansPoint = (s: string) => s.replace(/\s*\.\s*$/, "").trim();
const ARTICLES = /^(le|la|les|l|un|une|des|du|de|d|au|aux|a|en)\s+/;
/** Comparaison tolérante : accents, majuscules, ponctuation et article initial ignorés. */
export function normaliser(s: string): string {
  let t = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (let k = 0; k < 3 && ARTICLES.test(t); k++) t = t.replace(ARTICLES, "");
  return t;
}
const nettoyer = (s: unknown, max = 80) => sansPoint(String(s ?? "").replace(/\s+/g, " ").trim()).slice(0, max);
const nomDe = (e: Etat, cid: string) => e.joueurs.find((j) => j.cid === cid)?.nom ?? "?";
export const presents = (e: Etat) => e.joueurs.filter((j) => j.enLigne);

export function minimumJoueurs(r: Pick<Reglages, "source">): number {
  return r.source === "cartes" ? 3 : 2;
}

/** Qui lit la carte (mode cartes) pour la question i : chacun son tour. */
function lecteurDe(e: Etat): string | null {
  if (e.reglages.source !== "cartes") return null;
  const p = presents(e).map((j) => j.cid);
  return p[e.i % (p.length || 1)] ?? null;
}

function nouvelleManche(e: Etat): void {
  e.anecdote = null;
  e.manche = { type: "bluff", etape: "ecrire", lecteur: lecteurDe(e), vrai: e.reglages.source === "appli" ? sansPoint(e.qs[e.i].choix[e.qs[e.i].bonne]) : null, leurres: {}, trouveurs: [], options: [], votes: {}, gains: {} };
}

/** Nombre de manches de la partie (mode cartes : fixé par le réglage ; mode appli : questions tirées). */
const nbManches = (e: Etat) => (e.reglages.source === "appli" ? e.qs.length : e.reglages.nb);

/* ---------- Bluff ---------- */
const ecrivains = (e: Etat, m: MancheBluff) => presents(e).filter((j) => j.cid !== m.lecteur).map((j) => j.cid);

function versVote(e: Etat, m: MancheBluff): void {
  const opts: Omit<OptionBluff, "id">[] = [];
  const vrai = m.vrai ?? "";
  opts.push({ texte: vrai, vrai: true, maison: false, auteurs: [] });
  m.trouveurs = [];
  for (const [cid, t] of Object.entries(m.leurres)) {
    const deja = opts.find((o) => normaliser(o.texte) === normaliser(t));
    if (deja?.vrai) m.trouveurs.push(cid);
    else if (deja) deja.auteurs.push(cid);
    else opts.push({ texte: t, vrai: false, maison: false, auteurs: [cid] });
  }
  if (e.reglages.source === "appli") {
    const q = e.qs[e.i];
    const autres = q.choix.map(sansPoint).filter((_, k) => k !== q.bonne);
    // Leurres de la carte : toujours s'il y a peu de propositions, sinon selon le réglage.
    if (e.reglages.leurresMaison || opts.length < 3)
      for (const t of autres) if (!opts.some((o) => normaliser(o.texte) === normaliser(t))) opts.push({ texte: t, vrai: false, maison: true, auteurs: [] });
  }
  m.options = melanger(opts).map((o, k) => ({ ...o, id: `o${k}` }));
  m.etape = "voter";
  verifierVotes(e, m);
}

/** Votants : ceux qui écrivaient, sauf ceux qui ont trouvé la vraie réponse en écrivant (mode cartes). */
const votants = (e: Etat, m: MancheBluff) => ecrivains(e, m).filter((c) => !m.trouveurs.includes(c));

function verifierVotes(e: Etat, m: MancheBluff): void {
  if (m.etape === "voter" && votants(e, m).every((c) => m.votes[c])) resultatBluff(e, m);
}

function resultatBluff(e: Etat, m: MancheBluff): void {
  const g: Record<string, number> = {};
  const ajouter = (cid: string, n: number) => { g[cid] = (g[cid] ?? 0) + n; };
  const trouver = (cid: string) => (cid === e.reglages.expert ? GAINS.trouverExpert : GAINS.trouver);
  for (const cid of m.trouveurs) ajouter(cid, trouver(cid));
  for (const [cid, id] of Object.entries(m.votes)) {
    const o = m.options.find((x) => x.id === id);
    if (!o) continue;
    if (o.vrai) ajouter(cid, trouver(cid));
    else for (const a of o.auteurs) if (a !== cid) ajouter(a, GAINS.pieger);
  }
  m.gains = g;
  for (const j of e.joueurs) j.score += g[j.cid] ?? 0;
  m.etape = "resultat";
}

/* ---------- Actions ---------- */
export type Action =
  | { t: "nom"; nom: string }
  | { t: "reglages"; r: Partial<Reglages> }
  | { t: "demarrer" }
  | { t: "leurre"; texte: string }
  | { t: "vrai"; texte: string }
  | { t: "vote"; id: string }
  | { t: "passer" }
  | { t: "suivante" }
  | { t: "anecdote" }
  | { t: "anecdoteFin" }
  | { t: "salon" }
  | { t: "retirer"; cid: string };

/** Applique l'action d'un joueur. Renvoie un message à afficher à ce joueur seulement, le cas échéant. */
export function appliquer(e: Etat, cid: string, a: Action, ctx: Contexte): string | void {
  const hote = cid === HOTE;
  const moi = e.joueurs.find((j) => j.cid === cid);
  if (!moi || !a || typeof a !== "object") return;
  const m = e.manche;

  switch (a.t) {
    case "nom": {
      const n = nettoyer(a.nom, 20);
      if (n) moi.nom = n;
      return;
    }
    case "reglages": {
      if (!hote || e.phase !== "salon") return;
      const r = a.r, g = e.reglages;
      if (r.mode === "bluff") g.mode = r.mode;
      if (r.source === "appli" || r.source === "cartes") g.source = r.source;
      if (typeof r.nb === "number" && [5, 10, 15, 20].includes(r.nb)) g.nb = r.nb;
      if (Array.isArray(r.cats)) g.cats = r.cats.filter((c): c is CatId => typeof c === "string").slice(0, 20);
      if (typeof r.leurresMaison === "boolean") g.leurresMaison = r.leurresMaison;
      if (typeof r.expert === "string" && (r.expert === "" || e.joueurs.some((j) => j.cid === r.expert))) g.expert = r.expert;
      if (typeof r.anecdote === "number" && [0, 30, 45, 60].includes(r.anecdote)) g.anecdote = r.anecdote;
      return;
    }
    case "demarrer": {
      if (!hote || (e.phase !== "salon" && e.phase !== "fin")) return;
      if (presents(e).length < minimumJoueurs(e.reglages)) { e.message = `Il faut au moins ${minimumJoueurs(e.reglages)} joueurs pour ce mode.`; return; }
      if (e.reglages.source === "appli") {
        e.qs = ctx.tirer(e.reglages.nb, e.reglages.cats);
        if (!e.qs.length) { e.message = "Aucune question disponible : déverrouillez les cartes ou choisissez « Avec les cartes »."; return; }
      } else e.qs = [];
      e.message = "";
      for (const j of e.joueurs) j.score = 0;
      e.i = 0;
      e.phase = "jeu";
      nouvelleManche(e);
      return;
    }
    case "leurre": {
      if (m?.type !== "bluff" || m.etape !== "ecrire" || cid === m.lecteur) return;
      const t = nettoyer(a.texte);
      if (!t) return;
      if (e.reglages.source === "appli" && m.vrai && normaliser(t) === normaliser(m.vrai))
        return "C'est la bonne réponse ! Bravo… mais invente plutôt un leurre crédible.";
      m.leurres[cid] = t;
      if (ecrivains(e, m).every((c) => m.leurres[c]) && m.vrai) versVote(e, m);
      return;
    }
    case "vrai": {
      if (m?.type !== "bluff" || m.etape !== "ecrire" || cid !== m.lecteur) return;
      const t = nettoyer(a.texte);
      if (!t) return;
      m.vrai = t;
      if (ecrivains(e, m).every((c) => m.leurres[c])) versVote(e, m);
      return;
    }
    case "vote": {
      if (m?.type !== "bluff" || m.etape !== "voter" || !votants(e, m).includes(cid)) return;
      const o = m.options.find((x) => x.id === a.id);
      if (!o || o.auteurs.includes(cid)) return;
      m.votes[cid] = o.id;
      verifierVotes(e, m);
      return;
    }
    case "passer": {
      // L'hôte débloque une étape quand quelqu'un traîne ou s'est déconnecté.
      if (!hote || !m) return;
      if (m.etape === "ecrire") {
        if (!m.vrai) { e.message = "Le lecteur doit d'abord saisir la vraie réponse."; return; }
        versVote(e, m);
      } else if (m.etape === "voter") resultatBluff(e, m);
      e.message = "";
      return;
    }
    case "suivante": {
      if (!m || m.etape !== "resultat" || !(hote || cid === m.lecteur)) return;
      e.i++;
      if (e.i >= nbManches(e)) { e.phase = "fin"; e.manche = null; e.anecdote = null; }
      else nouvelleManche(e);
      return;
    }
    case "anecdote": {
      if (!m || m.etape !== "resultat" || !e.reglages.anecdote || e.anecdote) return;
      e.anecdote = { cid, fin: ctx.maintenant() + e.reglages.anecdote * 1000 };
      return;
    }
    case "anecdoteFin": {
      if (e.anecdote && (e.anecdote.cid === cid || hote)) e.anecdote = null;
      return;
    }
    case "salon": {
      if (hote && e.phase === "fin") { e.phase = "salon"; e.message = ""; }
      return;
    }
    case "retirer": {
      const j = e.joueurs.find((x) => x.cid === a.cid);
      if (hote && j && !j.enLigne && j.cid !== HOTE) {
        e.joueurs = e.joueurs.filter((x) => x !== j);
        relancer(e);
      }
      return;
    }
  }
}

/** Arrivée (ou retour) d'un joueur. */
export function arrivee(e: Etat, cid: string, nom: string): void {
  const j = e.joueurs.find((x) => x.cid === cid);
  const n = nettoyer(nom, 20) || `Joueur ${e.joueurs.length + 1}`;
  if (j) { j.enLigne = true; j.nom = n; }
  else e.joueurs.push({ cid, nom: n, score: 0, enLigne: true });
}

/** Départ d'un joueur : on ne bloque pas la partie s'il était le dernier attendu. */
export function depart(e: Etat, cid: string): void {
  const j = e.joueurs.find((x) => x.cid === cid);
  if (j) j.enLigne = false;
  relancer(e);
}

function relancer(e: Etat): void {
  const m = e.manche;
  if (!m) return;
  if (m.etape === "ecrire" && m.vrai && ecrivains(e, m).every((c) => m.leurres[c])) versVote(e, m);
  else verifierVotes(e, m);
}

/** Fin automatique du chrono à anecdotes. Renvoie vrai si l'état a changé. */
export function tic(e: Etat, maintenant: number): boolean {
  if (e.anecdote && maintenant >= e.anecdote.fin) { e.anecdote = null; return true; }
  return false;
}

/* ---------- Vue d'un joueur ---------- */
export interface VueQuestion { cat: CatId | null; q: string | null; points: number; choix: string[] | null; bonne: number | null; image?: Question["image"] }
export interface Vue {
  phase: Etat["phase"];
  moi: string;
  hote: boolean;
  joueurs: { cid: string; nom: string; score: number; enLigne: boolean; gain: number; statut: string }[];
  reglages: Reglages;
  message: string;
  numero: number;
  total: number;
  question: VueQuestion | null;
  bluff: null | {
    etape: MancheBluff["etape"];
    lecteur: string | null;
    jeSuisLecteur: boolean;
    vraiSaisi: boolean;
    monLeurre: string | null;
    options: { id: string; texte: string; aMoi: boolean; vrai?: boolean; maison?: boolean; auteurs?: string[]; votants?: string[] }[];
    monVote: string | null;
    jeVote: boolean;
    jaiTrouve: boolean;
    trouveurs: string[];
    vrai: string | null;
  };
  anecdote: { cid: string; nom: string; restantMs: number } | null;
  minimum: number;
}

export function vue(e: Etat, cid: string, maintenant: number): Vue {
  const m = e.manche;
  const q = e.reglages.source === "appli" && e.phase === "jeu" ? e.qs[e.i] : null;
  const resultat = m?.etape === "resultat";
  const v: Vue = {
    phase: e.phase, moi: cid, hote: cid === HOTE,
    joueurs: e.joueurs.map((j) => ({ cid: j.cid, nom: j.nom, score: j.score, enLigne: j.enLigne, gain: resultat ? (m!.gains[j.cid] ?? 0) : 0, statut: statut(e, j.cid) })),
    reglages: e.reglages, message: cid === HOTE ? e.message : "",
    numero: e.i + 1, total: nbManches(e),
    question: null, bluff: null,
    anecdote: e.anecdote ? { cid: e.anecdote.cid, nom: nomDe(e, e.anecdote.cid), restantMs: Math.max(0, e.anecdote.fin - maintenant) } : null,
    minimum: minimumJoueurs(e.reglages),
  };
  if (!m) return v;

  if (q) v.question = { cat: q.cat, q: q.q, points: q.points, choix: resultat ? q.choix : null, bonne: resultat ? q.bonne : null, image: q.image };
  v.bluff = {
    etape: m.etape, lecteur: m.lecteur, jeSuisLecteur: cid === m.lecteur, vraiSaisi: !!m.vrai,
    monLeurre: m.leurres[cid] ?? null,
    options: m.etape === "ecrire" ? [] : m.options.map((o) => ({
      id: o.id, texte: o.texte, aMoi: o.auteurs.includes(cid),
      ...(resultat ? { vrai: o.vrai, maison: o.maison, auteurs: o.auteurs, votants: Object.entries(m.votes).filter(([, id]) => id === o.id).map(([c]) => c) } : {}),
    })),
    monVote: m.votes[cid] ?? null,
    jeVote: m.etape === "voter" && votants(e, m).includes(cid),
    jaiTrouve: m.trouveurs.includes(cid),
    trouveurs: resultat ? m.trouveurs : [],
    vrai: resultat || cid === m.lecteur ? m.vrai : null,
  };
  return v;
}

/** Petit statut affiché à côté de chaque joueur (qui a répondu, qui on attend). */
function statut(e: Etat, cid: string): string {
  const m = e.manche;
  if (!m) return "";
  if (cid === m.lecteur) return m.etape === "ecrire" ? (m.vrai ? "📖 lecteur ✓" : "📖 lecteur…") : "📖 lecteur";
  if (m.etape === "ecrire") return m.leurres[cid] ? "✓" : "✍️…";
  if (m.etape === "voter") return m.trouveurs.includes(cid) ? "🎯" : m.votes[cid] ? "✓" : "🤔…";
  return "";
}
