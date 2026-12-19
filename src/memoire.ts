// Tout ce que l'appli retient, sur l'appareil seulement (localStorage). Rien n'est envoyé ailleurs.
import type { CatId, Question } from "./types";
import { CATEGORIES } from "./categories";

const CLE = "declic:v1";
const JOUR = 86_400_000;
/** Répétition espacée (boîtes de Leitner) : délai avant de revoir une question, selon sa boîte (1 à 5). */
export const DELAIS_JOURS = [0, 0, 1, 3, 7, 21];
export const BOITE_MAITRISE = 4;

export interface Suivi { boite: number; vues: number; justes: number; derniere: string; prochaine: string }
export interface Reponse { id: string; juste: boolean; date: string }
export interface Signalement { id: string; type: string; texte: string; date: string }
export interface Prefs { sons: boolean; nom: string; catsSolo: CatId[]; anecdote: number }

interface Memoire {
  v: 1;
  suivis: Record<string, Suivi>;
  journal: Reponse[];
  ecartees: string[];
  signalements: Signalement[];
  prefs: Prefs;
  defiRecord: number | null;
  groupeVues: Record<string, number>;
  /** État et records des modes de jeu solo (question du jour, Grand Tour…), par clé. */
  jeux: Record<string, unknown>;
}

const vierge = (): Memoire => ({
  v: 1, suivis: {}, journal: [], ecartees: [], signalements: [],
  prefs: { sons: true, nom: "", catsSolo: CATEGORIES.map((c) => c.id), anecdote: 30 },
  defiRecord: null, groupeVues: {}, jeux: {},
});

function lire(): Memoire {
  try {
    const brut = localStorage.getItem(CLE);
    if (brut) {
      const m = JSON.parse(brut) as Memoire;
      const v = vierge();
      return { ...v, ...m, prefs: { ...v.prefs, ...m.prefs } };
    }
  } catch { /* données illisibles : on repart de zéro plutôt que de bloquer l'app */ }
  return vierge();
}

let m = lire();
function sauver(): void {
  try { localStorage.setItem(CLE, JSON.stringify(m)); } catch { /* stockage plein : on continue sans planter */ }
}

export const prefs = (): Prefs => m.prefs;
export function changerPrefs(p: Partial<Prefs>): void { m.prefs = { ...m.prefs, ...p }; sauver(); }

export const suivi = (id: string): Suivi | undefined => m.suivis[id];
export const journal = (): Reponse[] => m.journal;
export const ecartees = (): string[] => m.ecartees;
export const estEcartee = (id: string) => m.ecartees.includes(id);

/** Enregistre une réponse en solo et fait avancer (ou reculer) la question dans les boîtes. */
export function repondre(id: string, juste: boolean, maintenant = Date.now()): Suivi {
  const s = m.suivis[id] ?? { boite: 0, vues: 0, justes: 0, derniere: "", prochaine: "" };
  s.vues++;
  if (juste) { s.justes++; s.boite = Math.min(5, Math.max(1, s.boite) + 1); } else s.boite = 1;
  s.derniere = new Date(maintenant).toISOString();
  s.prochaine = new Date(maintenant + DELAIS_JOURS[s.boite] * JOUR).toISOString();
  m.suivis[id] = s;
  m.journal.push({ id, juste, date: s.derniere });
  if (m.journal.length > 20_000) m.journal = m.journal.slice(-20_000);
  sauver();
  return s;
}

export function ecarter(id: string, oui: boolean): void {
  m.ecartees = m.ecartees.filter((x) => x !== id);
  if (oui) m.ecartees.push(id);
  sauver();
}

export function signaler(sig: Omit<Signalement, "date">): void {
  m.signalements.push({ ...sig, date: new Date().toISOString() });
  sauver();
}
export const signalements = (): Signalement[] => m.signalements;
export function viderSignalements(): void { m.signalements = []; sauver(); }

export const defiRecord = () => m.defiRecord;
export function noterDefi(nbQuestions: number): boolean {
  const record = m.defiRecord === null || nbQuestions < m.defiRecord;
  if (record) { m.defiRecord = nbQuestions; sauver(); }
  return record;
}

export function noterVuesGroupe(ids: string[]): void {
  const t = Date.now();
  for (const id of ids) m.groupeVues[id] = t;
  sauver();
}
export const vueEnGroupe = (id: string): number => m.groupeVues[id] ?? 0;

/** Questions jouables en solo : catégories actives, non écartées. */
export function jouables(toutes: Question[]): Question[] {
  return toutes.filter((q) => m.prefs.catsSolo.includes(q.cat) && !m.ecartees.includes(q.id));
}

export function aRevoir(qs: Question[], maintenant = Date.now()): Question[] {
  return qs
    .filter((q) => { const s = m.suivis[q.id]; return s && Date.parse(s.prochaine) <= maintenant; })
    .sort((a, b) => Date.parse(m.suivis[a.id].prochaine) - Date.parse(m.suivis[b.id].prochaine));
}
export const nouvelles = (qs: Question[]) => qs.filter((q) => !m.suivis[q.id]);

/** Prochaine date de révision parmi les questions déjà vues. */
export function prochaineRevision(qs: Question[]): number | null {
  const ds = qs.map((q) => m.suivis[q.id]).filter((s): s is Suivi => !!s).map((s) => Date.parse(s.prochaine));
  return ds.length ? Math.min(...ds) : null;
}

export function lireJeu<T>(cle: string, defaut: T): T {
  const v = m.jeux[cle];
  return v === undefined ? defaut : (v as T);
}
export function ecrireJeu<T>(cle: string, val: T): void { m.jeux[cle] = val; sauver(); }

/* ---------- Sauvegarde / restauration ---------- */
export function exporter(): string { return JSON.stringify({ app: "declic", ...m }, null, 1); }
export function importer(texte: string): boolean {
  try {
    const d = JSON.parse(texte);
    if (d.app !== "declic" || d.v !== 1 || typeof d.suivis !== "object") return false;
    delete d.app;
    m = { ...vierge(), ...d, prefs: { ...vierge().prefs, ...d.prefs } };
    sauver();
    return true;
  } catch { return false; }
}
export function remettreAZero(): void {
  const p = m.prefs;
  m = vierge();
  m.prefs = p;
  sauver();
}
