// Modes de jeu solo : question du jour, contre-la-montre, menu dégustation, défi de la sortie, Grand Tour.
import type { Question } from "./types";
import * as banque from "./banque";
import * as mem from "./memoire";
import * as sons from "./sons";
import { categorie } from "./categories";
import { h, ecran, toast } from "./dom";
import { nav } from "./nav";
import { enteteCarte, boutonChoix } from "./carte";
import { afficherQuestion } from "./question";
import { MISSIONS, THEMES } from "./missions";

const melanger = <T,>(t: T[]): T[] => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const auHasard = <T,>(t: T[]): T => t[Math.floor(Math.random() * t.length)];
const cleJour = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const hier = () => cleJour(Date.now() - 86_400_000);
const pool = () => mem.jouables(banque.toutes());

/** Tire une question : d'abord les jamais vues, puis les dues, puis n'importe laquelle ; filtre facultatif. */
function tirerUne(filtre: (q: Question) => boolean = () => true, exclues = new Set<string>()): Question | null {
  const qs = pool().filter((q) => !exclues.has(q.id));
  const ok = qs.filter(filtre);
  const base = ok.length ? ok : qs;
  if (!base.length) return null;
  const neuves = mem.nouvelles(base);
  if (neuves.length) return auHasard(neuves);
  const dues = mem.aRevoir(base);
  return dues.length ? dues[0] : auHasard(base);
}

const barre = (titre: string, quitter: () => void) =>
  h("header", { class: "barre" }, h("button", { class: "retour", onclick: quitter }, "← Retour"), h("h1", {}, titre));

/* =================== Question du jour =================== */
interface Qdj { date: string; id: string; juste: boolean | null }
interface Serie { derniere: string; n: number; record: number }

function qdjDuJour(): Qdj | null {
  const aujourdhui = cleJour();
  const q0 = mem.lireJeu<Qdj | null>("qdj", null);
  if (q0 && q0.date === aujourdhui && banque.trouver(q0.id)) return q0;
  const q = tirerUne();
  if (!q) return null;
  const n: Qdj = { date: aujourdhui, id: q.id, juste: null };
  mem.ecrireJeu("qdj", n);
  return n;
}

export function serieQdj(): Serie {
  const s = mem.lireJeu<Serie>("qdj-serie", { derniere: "", n: 0, record: 0 });
  // Série rompue si ni aujourd'hui ni hier.
  return s.derniere === cleJour() || s.derniere === hier() ? s : { ...s, n: 0 };
}

/** Carte de l'écran d'accueil. */
export function carteQuestionDuJour(): HTMLElement | null {
  const qdj = qdjDuJour();
  if (!qdj) return null;
  const s = serieQdj();
  const faite = qdj.juste !== null;
  return h("button", { class: `carte qdj ${faite ? "faite" : ""}`, onclick: () => jouerQuestionDuJour() },
    h("span", { class: "qdj-titre" }, "🗓️ Question du jour"),
    h("span", { class: "petit" },
      faite ? `${qdj.juste ? "✓ Réussie" : "✗ Ratée"} · revenez demain` : "Une question, chaque jour",
      s.n > 0 ? ` · série : ${s.n} jour${s.n > 1 ? "s" : ""} 🔥` : ""));
}

export function jouerQuestionDuJour(): void {
  const qdj = qdjDuJour();
  const q = qdj && banque.trouver(qdj.id);
  if (!qdj || !q) return;
  if (qdj.juste !== null) {
    // Déjà jouée : on montre la réponse, sans compter une nouvelle tentative.
    ecran(barre("Question du jour", () => nav.accueil()),
      h("article", { class: "carte jeu" }, enteteCarte(q), h("div", { class: "choix-liste" }, q.choix.map((t, n) => boutonChoix(n, t, { disabled: true, class: `choix ${n === q.bonne ? "bon" : ""}` })))),
      h("p", { class: qdj.juste ? "verdict ok" : "verdict ko" }, qdj.juste ? "✓ Vous l'avez réussie aujourd'hui." : "✗ Ratée aujourd'hui. Elle reviendra en révision."),
      h("p", { class: "petit" }, `Série : ${serieQdj().n} jour(s) · record : ${serieQdj().record}`),
      h("button", { class: "cta", onclick: () => nav.accueil() }, "Retour"));
    return;
  }
  afficherQuestion(q, "Question du jour", () => nav.accueil(), (juste) => {
    mem.ecrireJeu("qdj", { ...qdj, juste });
    const s = mem.lireJeu<Serie>("qdj-serie", { derniere: "", n: 0, record: 0 });
    const n = s.derniere === hier() ? s.n + 1 : s.derniere === cleJour() ? s.n : 1;
    mem.ecrireJeu("qdj-serie", { derniere: cleJour(), n, record: Math.max(s.record, n) });
  }, () => nav.accueil());
}

/* =================== Course chronométrée (contre-la-montre, étape CLM du Tour) =================== */
interface Resultat { q: Question; juste: boolean }

function courseChrono(titre: string, dureeS: number, max: number | null, tirer: (exclues: Set<string>) => Question | null, quitter: () => void, fin: (r: Resultat[]) => void): void {
  const res: Resultat[] = [];
  const vues = new Set<string>();
  const finT = Date.now() + dureeS * 1000;
  let fini = false;
  const temps = h("div", { class: "jauge chrono" }, h("div", { style: "width:100%" }), h("span", {}, ""));
  const majTemps = () => {
    const reste = Math.max(0, finT - Date.now());
    (temps.firstChild as HTMLElement).style.width = `${(100 * reste) / (dureeS * 1000)}%`;
    (temps.lastChild as HTMLElement).textContent = `⏱️ ${Math.ceil(reste / 1000)} s · ${res.filter((r) => r.juste).length} justes`;
    if (reste <= 0) terminer();
  };
  const minuteur = setInterval(majTemps, 200);
  const terminer = () => { if (fini) return; fini = true; clearInterval(minuteur); sons.gong(); fin(res); };
  const sortir = () => { fini = true; clearInterval(minuteur); quitter(); };

  const suivante = () => {
    if (fini) return;
    if (max !== null && res.length >= max) { terminer(); return; }
    if (vues.size >= pool().length) vues.clear();
    const q = tirer(vues);
    if (!q) { terminer(); return; }
    vues.add(q.id);
    const choix = q.choix.map((t, n) => boutonChoix(n, t, { onclick: () => repondre(n) }));
    function repondre(n: number) {
      if (fini) return;
      choix.forEach((b, k) => { b.disabled = true; if (k === q!.bonne) b.classList.add("bon"); else if (k === n) b.classList.add("mauvais"); });
      const juste = n === q!.bonne;
      juste ? sons.juste() : sons.faux();
      mem.repondre(q!.id, juste);
      res.push({ q: q!, juste });
      setTimeout(suivante, juste ? 450 : 1100);
    }
    ecran(h("header", { class: "barre" }, h("button", { class: "retour", onclick: sortir }, "✕"), h("span", { class: "progression" }, titre + (max ? ` · ${res.length + 1}/${max}` : ""))),
      temps, h("article", { class: "carte jeu" }, enteteCarte(q), h("div", { class: "choix-liste" }, choix)));
    majTemps();
  };
  suivante();
}

/* =================== Contre-la-montre =================== */
interface RecordClm { justes: number; points: number; date: string }
const DUREE_CLM = 180;

export function ouvrirContreLaMontre(retour: () => void): void {
  const rec = mem.lireJeu<RecordClm | null>("clm-record", null);
  ecran(barre("Contre-la-montre", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, "⏱️"),
      h("p", {}, `${DUREE_CLM / 60} minutes pour un maximum de bonnes réponses. Pas de pénalité pour une erreur, mais elle coûte du temps !`),
      rec ? h("p", { class: "info" }, `🏆 Record : ${rec.justes} bonnes réponses (${rec.points} points)`) : h("p", { class: "petit" }, "Pas encore de record.")),
    h("button", { class: "cta", disabled: !pool().length, onclick: () => courseChrono("Contre-la-montre", DUREE_CLM, null, (ex) => tirerUne(() => true, ex), retour, (r) => finClm(r, retour)) }, "Top départ !"));
}

function finClm(r: Resultat[], retour: () => void): void {
  const justes = r.filter((x) => x.juste).length;
  const points = r.filter((x) => x.juste).reduce((s, x) => s + x.q.points, 0);
  const rec = mem.lireJeu<RecordClm | null>("clm-record", null);
  const record = !rec || justes > rec.justes || (justes === rec.justes && points > rec.points);
  if (record) { mem.ecrireJeu("clm-record", { justes, points, date: cleJour() }); sons.fanfare(); }
  ecran(barre("Contre-la-montre", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, justes),
      h("p", {}, `bonnes réponses sur ${r.length} (${points} points)`),
      record ? h("p", { class: "verdict ok" }, "🏆 Nouveau record !") : h("p", { class: "petit" }, `Record : ${rec!.justes} bonnes réponses.`)),
    h("button", { class: "cta", onclick: () => ouvrirContreLaMontre(retour) }, "Rejouer"),
    h("button", { class: "secondaire", onclick: retour }, "Retour"));
}

/* =================== Menu dégustation =================== */
const SERVICES = [
  { nom: "Entrée", icone: "🥗", points: 3 },
  { nom: "Plat", icone: "🍲", points: 5 },
  { nom: "Dessert", icone: "🍰", points: 10 },
] as const;
const RANGS: [number, string][] = [[0, "Commis"], [1, "Chef de partie"], [3, "Second de cuisine"], [6, "Chef"], [10, "Chef étoilé ⭐"], [20, "Chef doublement étoilé ⭐⭐"], [35, "Chef triplement étoilé ⭐⭐⭐"]];
const rang = (etoiles: number) => [...RANGS].reverse().find(([n]) => etoiles >= n)![1];

export function ouvrirMenu(retour: () => void): void {
  const etoiles = mem.lireJeu<number>("menu-etoiles", 0);
  ecran(barre("Menu dégustation", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, "🍽️"),
      h("p", {}, "Composez votre menu : à chaque service, choisissez votre spécialité. Entrée à 3 points, plat à 5, dessert à 10. Un menu sans faute vaut une étoile."),
      h("p", { class: "info" }, `${etoiles} étoile${etoiles > 1 ? "s" : ""} · ${rang(etoiles)}`)),
    h("button", { class: "cta", disabled: !pool().length, onclick: () => service(0, [], retour) }, "Passer en cuisine"));
}

function service(k: number, faits: Resultat[], retour: () => void): void {
  if (k >= SERVICES.length) { finMenu(faits, retour); return; }
  const s = SERVICES[k];
  const exclues = new Set(faits.map((f) => f.q.id));
  const dispo = pool().filter((q) => !exclues.has(q.id));
  const auBonPrix = dispo.filter((q) => q.points === s.points);
  const cats = melanger([...new Set((auBonPrix.length ? auBonPrix : dispo).map((q) => q.cat))]).slice(0, 2);
  ecran(barre("Menu dégustation", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, s.icone),
      h("h2", {}, `${s.nom} (${s.points} points)`),
      h("p", {}, "Choisissez votre spécialité :")),
    h("div", { class: "grille-cats" }, cats.map((c) => {
      const cat = categorie(c);
      return h("button", { class: "puce-cat", style: `--cat:${cat.couleur};--cat-texte:${cat.texte}`, onclick: () => {
        const q = tirerUne((x) => x.cat === c && x.points === s.points, exclues) ?? tirerUne((x) => x.cat === c, exclues);
        if (!q) { toast("Plus de question dans cette catégorie."); return; }
        const entete = h("div", { class: "menu-entete" }, SERVICES.map((sv, n) => h("span", { class: n < k ? (faits[n].juste ? "ok" : "ko") : n === k ? "en-cours" : "" }, `${sv.icone} ${sv.nom}`)));
        afficherQuestion(q, `${s.icone} ${s.nom}`, retour, (juste) => faits.push({ q, juste }), () => service(k + 1, faits, retour), entete);
      } }, h("span", {}, `${cat.icone} ${cat.court}`));
    })));
}

function finMenu(faits: Resultat[], retour: () => void): void {
  const reussis = faits.filter((f) => f.juste).length;
  const parfait = reussis === SERVICES.length;
  let etoiles = mem.lireJeu<number>("menu-etoiles", 0);
  const avant = rang(etoiles);
  if (parfait) { etoiles++; mem.ecrireJeu("menu-etoiles", etoiles); sons.fanfare(); }
  const promu = rang(etoiles) !== avant;
  ecran(barre("Menu dégustation", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, parfait ? "⭐" : reussis ? "🍽️" : "🔥"),
      h("p", { class: parfait ? "verdict ok" : "" }, parfait ? "Menu parfait : une étoile de plus !" : reussis ? `${reussis} service${reussis > 1 ? "s" : ""} réussi${reussis > 1 ? "s" : ""} sur 3. Le guide repassera !` : "Tout est brûlé… on recommence ?"),
      h("ul", { class: "bilan-liste" }, faits.map((f, n) => h("li", { class: f.juste ? "ok" : "ko" }, h("span", {}, f.juste ? "✓" : "✗"), ` ${SERVICES[n].icone} ${f.q.q}`))),
      h("p", { class: "info" }, `${etoiles} étoile${etoiles > 1 ? "s" : ""} · ${rang(etoiles)}`),
      promu && h("p", { class: "verdict ok" }, `Promotion : ${rang(etoiles)} !`)),
    h("button", { class: "cta", onclick: () => service(0, [], retour) }, "Nouveau menu"),
    h("button", { class: "secondaire", onclick: retour }, "Retour"));
}

/* =================== Défi de la sortie =================== */
interface Sortie { date: string; missions: number[]; faites: boolean[]; changees: boolean[] }
interface BilanSorties { sorties: number; missions: number }

function tirerMissions(exclues: number[] = []): number[] {
  // Une mission par thème différent, au hasard.
  const themes = melanger(Object.keys(THEMES)).slice(0, 3);
  return themes.map((t) => auHasard(MISSIONS.map((m, i) => ({ m, i })).filter((x) => x.m.theme === t && !exclues.includes(x.i))).i);
}

export function ouvrirSortie(retour: () => void): void {
  const s = mem.lireJeu<Sortie | null>("sortie", null);
  const bilan = mem.lireJeu<BilanSorties>("sorties-bilan", { sorties: 0, missions: 0 });
  if (!s) {
    ecran(barre("Défi de la sortie", retour),
      h("section", { class: "carte centre" },
        h("p", { class: "geant" }, "🚴📷"),
        h("p", {}, "Avant de partir à vélo, tirez 3 missions photo. Au retour, cochez celles que vous avez réussies."),
        bilan.sorties > 0 && h("p", { class: "info" }, `${bilan.sorties} sortie${bilan.sorties > 1 ? "s" : ""} · ${bilan.missions} mission${bilan.missions > 1 ? "s" : ""} réussie${bilan.missions > 1 ? "s" : ""}`)),
      h("button", { class: "cta", onclick: () => {
        mem.ecrireJeu<Sortie>("sortie", { date: cleJour(), missions: tirerMissions(), faites: [false, false, false], changees: [false, false, false] });
        sons.declic();
        ouvrirSortie(retour);
      } }, "Tirer mes 3 missions"));
    return;
  }
  const maj = (p: Partial<Sortie>) => { mem.ecrireJeu("sortie", { ...s, ...p }); ouvrirSortie(retour); };
  ecran(barre("Défi de la sortie", retour),
    h("p", { class: "petit" }, `Sortie du ${new Date(s.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}`),
    s.missions.map((i, k) => {
      const m = MISSIONS[i];
      return h("section", { class: `carte mission ${s.faites[k] ? "faite" : ""}` },
        h("p", { class: "petit" }, THEMES[m.theme]),
        h("h2", {}, m.titre),
        h("p", {}, "💡 ", m.astuce),
        h("div", { class: "actions" },
          h("button", { class: s.faites[k] ? "cta" : "secondaire", onclick: () => { const f = [...s.faites]; f[k] = !f[k]; if (f[k]) sons.declic(); maj({ faites: f }); } }, s.faites[k] ? "✓ Réussie !" : "Je l'ai faite"),
          !s.changees[k] && !s.faites[k] && h("button", { class: "petit-bouton", onclick: () => {
            const autres = MISSIONS.map((x, j) => ({ x, j })).filter(({ x, j }) => x.theme === m.theme && !s.missions.includes(j));
            if (!autres.length) return;
            const ms = [...s.missions]; ms[k] = auHasard(autres).j;
            const c = [...s.changees]; c[k] = true;
            maj({ missions: ms, changees: c });
          } }, "🎲 Changer (1 fois)")));
    }),
    h("button", { class: "cta", onclick: () => {
      const n = s.faites.filter(Boolean).length;
      mem.ecrireJeu("sorties-bilan", { sorties: bilan.sorties + 1, missions: bilan.missions + n });
      mem.ecrireJeu("sortie", null);
      if (n === 3) sons.fanfare();
      toast(n === 3 ? "Sans-faute ! Bravo 🏆" : `Sortie enregistrée : ${n}/3 missions.`);
      ouvrirSortie(retour);
    } }, "Terminer la sortie"),
    h("button", { class: "lien-bouton", onclick: () => { if (confirm("Abandonner ces missions sans les compter ?")) { mem.ecrireJeu("sortie", null); ouvrirSortie(retour); } } }, "Annuler cette sortie"));
}

/* =================== Le Grand Tour =================== */
type TypeEtape = "plaine" | "vallonnee" | "montagne" | "clm";
const TYPES: Record<TypeEtape, { nom: string; icone: string; points: number | null }> = {
  plaine: { nom: "Plaine", icone: "🛣️", points: 3 },
  vallonnee: { nom: "Vallonnée", icone: "〰️", points: 5 },
  montagne: { nom: "Montagne", icone: "⛰️", points: 10 },
  clm: { nom: "Contre-la-montre", icone: "⏱️", points: null },
};
const PARCOURS: TypeEtape[] = [
  "plaine", "plaine", "vallonnee", "plaine", "clm", "vallonnee", "montagne",
  "plaine", "montagne", "plaine", "vallonnee", "montagne", "plaine", "clm",
  "montagne", "vallonnee", "plaine", "montagne", "montagne", "clm", "plaine",
];
const QUESTIONS_PAR_ETAPE = 5;
const DUREE_CLM_ETAPE = 75;
/** Coureurs virtuels (inventés) : probabilité de bonne réponse selon le terrain. */
const RIVAUX = [
  { nom: "Le Rouleur", taux: { plaine: 0.75, vallonnee: 0.6, montagne: 0.4, clm: 0.75 } },
  { nom: "Le Grimpeur", taux: { plaine: 0.55, vallonnee: 0.6, montagne: 0.65, clm: 0.45 } },
  { nom: "Le Sprinteur", taux: { plaine: 0.85, vallonnee: 0.5, montagne: 0.3, clm: 0.55 } },
];
const MOI = "Vous";
/** « de Le Sprinteur » → « du Sprinteur ». */
const de = (nom: string) => (nom.startsWith("Le ") ? `du ${nom.slice(3)}` : `de ${nom}`);

interface Coureur { nom: string; total: number; pois: number; vert: number }
interface Tour { etape: number; coureurs: Coureur[]; journal: { etape: number; type: TypeEtape; justes: number; points: number; rivaux: number[] }[] }
interface Palmares { tours: number; jaune: number; pois: number; vert: number }

const nouveauTour = (): Tour => ({ etape: 0, coureurs: [MOI, ...RIVAUX.map((r) => r.nom)].map((nom) => ({ nom, total: 0, pois: 0, vert: 0 })), journal: [] });
const leader = (t: Tour, cle: "total" | "pois" | "vert") => [...t.coureurs].sort((a, b) => b[cle] - a[cle])[0].nom;

function maillots(t: Tour, nom: string): string {
  return (leader(t, "total") === nom ? "🟡" : "") + (t.coureurs.some((c) => c.pois > 0) && leader(t, "pois") === nom ? "🔴" : "") + (t.coureurs.some((c) => c.vert > 0) && leader(t, "vert") === nom ? "🟢" : "");
}

function classement(t: Tour): HTMLElement {
  const tries = [...t.coureurs].sort((a, b) => b.total - a.total);
  return h("ol", { class: "podium" }, tries.map((c, k) => h("li", { class: c.nom === MOI ? "moi" : "" },
    h("span", {}, `${k + 1}.`), h("span", { class: "nom" }, c.nom, " ", maillots(t, c.nom)), h("span", { class: "score" }, `${c.total} pts`))));
}

export function ouvrirTour(retour: () => void): void {
  const t = mem.lireJeu<Tour>("tour", nouveauTour());
  const pal = mem.lireJeu<Palmares>("tour-palmares", { tours: 0, jaune: 0, pois: 0, vert: 0 });
  if (t.etape >= PARCOURS.length) { finTour(t, retour); return; }
  const type = PARCOURS[t.etape];
  ecran(barre("Le Grand Tour", retour),
    h("section", { class: "carte" },
      h("p", { class: "petit" }, `Étape ${t.etape + 1} sur ${PARCOURS.length}`),
      h("h2", {}, `${TYPES[type].icone} Étape ${TYPES[type].nom.toLowerCase()}`),
      h("p", {}, type === "clm" ? `${QUESTIONS_PAR_ETAPE} questions en ${DUREE_CLM_ETAPE} secondes, toutes difficultés.` : `${QUESTIONS_PAR_ETAPE} questions à ${TYPES[type].points} points.`),
      h("div", { class: "parcours" }, PARCOURS.map((p, k) => h("span", { class: k < t.etape ? "passee" : k === t.etape ? "actuelle" : "", title: TYPES[p].nom }, TYPES[p].icone))),
      h("button", { class: "cta", disabled: !pool().length, onclick: () => courirEtape(t, retour) }, "Prendre le départ")),
    h("section", { class: "carte" },
      h("h2", {}, "Classement général"),
      classement(t),
      h("p", { class: "petit" }, "🟡 Maillot jaune : le plus de points. 🔴 À pois : le plus de points en montagne. 🟢 Vert : le plus d'étapes à 4 bonnes réponses ou plus. Les rivaux sont des coureurs virtuels."),
      h("p", { class: "petit" }, "Une étape par jour, comme sur le vrai Tour… ou plus si l'envie vous prend !")),
    pal.tours > 0 && h("p", { class: "petit centre" }, `Palmarès : ${pal.tours} Tour${pal.tours > 1 ? "s" : ""} couru${pal.tours > 1 ? "s" : ""} · 🟡 ${pal.jaune} · 🔴 ${pal.pois} · 🟢 ${pal.vert}`),
    t.etape > 0 && h("button", { class: "lien-bouton", onclick: () => { if (confirm("Abandonner ce Tour et repartir de la première étape ?")) { mem.ecrireJeu("tour", nouveauTour()); ouvrirTour(retour); } } }, "Abandonner le Tour"));
}

function courirEtape(t: Tour, retour: () => void): void {
  const type = PARCOURS[t.etape];
  const pts = TYPES[type].points;
  const filtre = (q: Question) => pts === null || q.points === pts;
  const terminer = (res: Resultat[]) => resultatEtape(t, type, res, retour);
  if (type === "clm") {
    courseChrono(`Étape ${t.etape + 1} · CLM`, DUREE_CLM_ETAPE, QUESTIONS_PAR_ETAPE, (ex) => tirerUne(filtre, ex), () => ouvrirTour(retour), (res) => {
      // Les questions non répondues à temps comptent comme ratées.
      terminer(res);
    });
    return;
  }
  const res: Resultat[] = [];
  const vues = new Set<string>();
  const suivante = () => {
    if (res.length >= QUESTIONS_PAR_ETAPE) { terminer(res); return; }
    const q = tirerUne(filtre, vues);
    if (!q) { terminer(res); return; }
    vues.add(q.id);
    const entete = h("div", { class: "menu-entete" }, Array.from({ length: QUESTIONS_PAR_ETAPE }, (_, k) => h("span", { class: k < res.length ? (res[k].juste ? "ok" : "ko") : k === res.length ? "en-cours" : "" }, k < res.length ? (res[k].juste ? "✓" : "✗") : "●")));
    afficherQuestion(q, `${TYPES[type].icone} Étape ${t.etape + 1} · ${res.length + 1}/${QUESTIONS_PAR_ETAPE}`, () => ouvrirTour(retour), (juste) => res.push({ q, juste }), suivante, entete);
  };
  suivante();
}

function resultatEtape(t: Tour, type: TypeEtape, res: Resultat[], retour: () => void): void {
  const justes = res.filter((r) => r.juste).length;
  const points = res.filter((r) => r.juste).reduce((s, r) => s + r.q.points, 0);
  // Les rivaux affrontent des questions de même valeur.
  const valeurs = Array.from({ length: QUESTIONS_PAR_ETAPE }, (_, k) => res[k]?.q.points ?? TYPES[type].points ?? 5);
  const rivaux = RIVAUX.map((r) => {
    let p = 0, j = 0;
    for (const v of valeurs) if (Math.random() < r.taux[type]) { p += v; j++; }
    return { p, j };
  });
  const perf = [{ p: points, j: justes }, ...rivaux];
  t.coureurs.forEach((c, k) => {
    c.total += perf[k].p;
    if (type === "montagne") c.pois += perf[k].p;
    if (perf[k].j >= 4) c.vert += 1;
  });
  const gagnant = perf.reduce((best, x, k) => (x.p > perf[best].p ? k : best), 0);
  t.journal.push({ etape: t.etape + 1, type, justes, points, rivaux: rivaux.map((r) => r.p) });
  t.etape += 1;
  mem.ecrireJeu("tour", t);
  if (gagnant === 0 && points > 0) sons.fanfare();
  ecran(barre(`Étape ${t.etape}`, () => ouvrirTour(retour)),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, gagnant === 0 && points > 0 ? "🏆" : TYPES[type].icone),
      h("p", { class: gagnant === 0 && points > 0 ? "verdict ok" : "" }, gagnant === 0 && points > 0 ? "Victoire d'étape !" : `Victoire ${de(t.coureurs[gagnant].nom)}.`),
      h("p", {}, `Vous : ${justes}/${QUESTIONS_PAR_ETAPE} bonnes réponses, ${points} points.`),
      h("ul", { class: "bilan-liste" }, RIVAUX.map((r, k) => h("li", {}, h("span", {}, "🚴"), ` ${r.nom} : ${rivaux[k].p} points`)))),
    h("section", { class: "carte" }, h("h2", {}, "Classement général"), classement(t)),
    h("button", { class: "cta", onclick: () => ouvrirTour(retour) }, t.etape >= PARCOURS.length ? "Arrivée finale →" : "Retour au Tour"));
}

function finTour(t: Tour, retour: () => void): void {
  const pal = mem.lireJeu<Palmares>("tour-palmares", { tours: 0, jaune: 0, pois: 0, vert: 0 });
  const gagnes = { jaune: leader(t, "total") === MOI, pois: leader(t, "pois") === MOI, vert: leader(t, "vert") === MOI };
  sons.fanfare();
  ecran(barre("Arrivée du Grand Tour", retour),
    h("section", { class: "carte centre" },
      h("p", { class: "geant" }, gagnes.jaune ? "🟡" : "🏁"),
      h("p", { class: "verdict ok" }, gagnes.jaune ? "Vous remportez le Grand Tour !" : `${leader(t, "total")} remporte le Grand Tour.`),
      h("p", {}, [gagnes.pois && "Maillot à pois 🔴", gagnes.vert && "Maillot vert 🟢"].filter(Boolean).join(" · ") || "Pas de maillot distinctif cette fois.")),
    h("section", { class: "carte" }, h("h2", {}, "Classement final"), classement(t)),
    h("button", { class: "cta", onclick: () => {
      mem.ecrireJeu("tour-palmares", { tours: pal.tours + 1, jaune: pal.jaune + Number(gagnes.jaune), pois: pal.pois + Number(gagnes.pois), vert: pal.vert + Number(gagnes.vert) });
      mem.ecrireJeu("tour", nouveauTour());
      ouvrirTour(retour);
    } }, "Enregistrer et repartir pour un nouveau Tour"));
}

export const resumeTour = (): string => {
  const t = mem.lireJeu<Tour>("tour", nouveauTour());
  return t.etape === 0 ? "21 étapes, 3 maillots" : `Étape ${Math.min(t.etape + 1, PARCOURS.length)}/21 · ${maillots(t, MOI) || "à l'attaque !"}`;
};
export const resumeClm = (): string => { const r = mem.lireJeu<RecordClm | null>("clm-record", null); return r ? `Record : ${r.justes} en 3 min` : "3 minutes chrono"; };
export const resumeMenu = (): string => { const e = mem.lireJeu<number>("menu-etoiles", 0); return `${e} ⭐ · ${rang(e)}`; };
export const resumeSortie = (): string => (mem.lireJeu<Sortie | null>("sortie", null) ? "Sortie en cours !" : "3 missions pour votre balade");
