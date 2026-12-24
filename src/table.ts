// Jeux sur un seul téléphone, sans réseau : mode animateur et « chacun son tour ».
// Le solo n'est pas touché (ni boîtes de Leitner, ni statistiques) ; seules les dates de passage en groupe sont notées,
// pour proposer d'abord les questions jamais ou le moins récemment jouées à plusieurs.
import type { CatId, Question } from "./types";
import * as banque from "./banque";
import * as mem from "./memoire";
import * as sons from "./sons";
import { CATEGORIES, LETTRES } from "./categories";
import { h, ecran, toast } from "./dom";
import { enteteCarte, boutonChoix, blocComplement, sansPoint } from "./carte";
import { ouvrirSignalement } from "./question";

const melanger = <T,>(t: T[]): T[] => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- Tirage commun ---------- */
/** Tirage par tour de catégories (aucune ne revient avant que les autres soient passées), questions les moins récemment jouées en groupe d'abord. */
function tirage(cats: CatId[]) {
  const deja = new Set<string>();
  let file: CatId[] = [];
  const dispo = (c: CatId) => banque.parCategorie(c).filter((q) => !deja.has(q.id) && !mem.estEcartee(q.id));
  const classer = (qs: Question[]) => qs.map((q) => ({ q, cle: mem.vueEnGroupe(q.id) + Math.random() * 1000 })).sort((a, b) => a.cle - b.cle).map((x) => x.q);
  const prochaineCat = (n: number): CatId | null => {
    for (let essai = 0; essai < 2; essai++) {
      if (!file.length) file = melanger(cats.filter((c) => dispo(c).length >= n));
      const c = file.shift();
      if (c) return c;
    }
    return null;
  };
  /** n questions d'une même catégorie, de même valeur si possible (pour que chacun ait une question comparable). */
  return (n: number): Question[] | null => {
    const c = prochaineCat(n);
    if (!c) return null;
    const qs = classer(dispo(c));
    const memes = qs.filter((q) => q.points === qs[0].points);
    const choisies = (memes.length >= n ? memes : qs).slice(0, n);
    for (const q of choisies) deja.add(q.id);
    mem.noterVuesGroupe(choisies.map((q) => q.id));
    return melanger(choisies);
  };
}

/* ---------- Réglages partagés ---------- */
interface Prefs { cats: CatId[]; joueurs: string[]; nb: number }
const CLE = "table";
const lirePrefs = (): Prefs => {
  const p = mem.lireJeu<Partial<Prefs>>(CLE, {});
  const avecQuestions = CATEGORIES.filter((c) => banque.parCategorie(c.id).length).map((c) => c.id);
  // Par défaut : tout sauf Profession, qui intéresse moins l'oncle (docs/SPEC.md).
  const cats = (p.cats ?? avecQuestions.filter((c) => c !== "profession")).filter((c) => avecQuestions.includes(c));
  return { cats: cats.length ? cats : avecQuestions, joueurs: p.joueurs ?? [], nb: p.nb ?? 5 };
};
const ecrirePrefs = (p: Prefs) => mem.ecrireJeu(CLE, p);

function choixCategories(p: Prefs): HTMLElement {
  const dispo = CATEGORIES.filter((c) => banque.parCategorie(c.id).length);
  const zone = h("div", { class: "puces" });
  const maj = () => zone.replaceChildren(
    h("button", { class: `puce ${p.cats.length === dispo.length ? "on" : ""}`, onclick: () => { p.cats = p.cats.length === dispo.length ? [] : dispo.map((c) => c.id); maj(); } }, "Toutes"),
    ...dispo.map((c) => h("button", {
      class: `puce ${p.cats.includes(c.id) ? "on" : ""}`,
      onclick: () => { p.cats = p.cats.includes(c.id) ? p.cats.filter((x) => x !== c.id) : [...p.cats, c.id]; maj(); },
    }, `${c.icone} ${c.court}`)));
  maj();
  return h("section", { class: "carte" }, h("h2", {}, "Catégories"), zone);
}

/* ---------- Mode animateur ---------- */
export function ouvrirAnimateur(retour: () => void): void {
  const p = lirePrefs();
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, "🎤 Animateur")),
    h("section", { class: "carte regles" },
      h("p", {}, "Un seul téléphone. L'animateur lit à voix haute la question et les 3 choix ; tout le monde répond en même temps, à voix haute."),
      h("p", {}, "La réponse reste cachée jusqu'au bouton « Voir la réponse » : l'animateur peut donc jouer aussi. Pas de points : on joue pour le plaisir, aussi longtemps qu'on veut.")),
    choixCategories(p),
    h("button", { class: "cta", onclick: () => {
      if (!p.cats.length) { toast("Choisissez au moins une catégorie."); return; }
      ecrirePrefs(p);
      animer(p.cats, retour);
    } }, "▶ Commencer"),
  );
}

function animer(cats: CatId[], retour: () => void): void {
  const tirer = tirage(cats);
  let n = 0, jouees = 0;
  const fin = () => {
    ecran(
      h("header", { class: "barre" }, h("h1", {}, "🎤 Fin de la partie")),
      h("section", { class: "carte centre" }, h("p", {}, jouees ? `${jouees} question${jouees > 1 ? "s" : ""} jouée${jouees > 1 ? "s" : ""}. Merci !` : "Aucune question jouée.")),
      h("button", { class: "cta", onclick: () => animer(cats, retour) }, "Nouvelle partie"),
      h("button", { class: "secondaire", onclick: retour }, "Retour"),
    );
  };
  const suivante = (compter: boolean) => {
    const [q] = tirer(1) ?? [];
    if (!q) { toast("Plus de question dans ces catégories."); fin(); return; }
    if (compter) n++;
    const choix = q.choix.map((t, k) => boutonChoix(k, t, { disabled: true }));
    const zone = h("div", { class: "apres" });
    const reveler = () => {
      jouees++;
      choix[q.bonne].classList.add("bon");
      sons.juste();
      zone.replaceChildren(
        h("p", { class: "verdict ok" }, `Réponse : ${LETTRES[q.bonne]}. ${sansPoint(q.choix[q.bonne])}.`),
        blocComplement(q) ?? "",
        h("div", { class: "actions" },
          h("button", { class: "cta", onclick: () => suivante(true) }, "Question suivante →"),
          h("button", { class: "petit-bouton", onclick: () => ouvrirSignalement(q) }, "⚑ Signaler")),
      );
      zone.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    zone.append(h("div", { class: "actions" },
      h("button", { class: "cta", onclick: reveler }, "👀 Voir la réponse"),
      h("button", { class: "secondaire", onclick: () => { n--; suivante(true); } }, "Passer")));
    ecran(
      h("header", { class: "barre" }, h("button", { class: "retour", onclick: fin }, "🏁 Terminer"), h("span", { class: "progression" }, `Question ${n}`)),
      h("article", { class: "carte jeu" }, enteteCarte(q), h("div", { class: "choix-liste" }, choix)),
      zone,
    );
  };
  suivante(true);
}

/* ---------- Chacun son tour ---------- */
export function ouvrirChacunSonTour(retour: () => void): void {
  const p = lirePrefs();
  const liste = h("ul", { class: "liste-perso" });
  const saisie = h("input", { type: "text", maxlength: 20, placeholder: "Prénom d'un joueur" });
  const maj = () => liste.replaceChildren(...p.joueurs.map((n, i) => h("li", {}, `${i + 1}. ${n} `,
    h("button", { class: "petit-bouton", "aria-label": `Retirer ${n}`, onclick: () => { p.joueurs.splice(i, 1); maj(); } }, "✕"))));
  const ajouter = () => {
    const v = saisie.value.trim();
    if (!v) return;
    if (p.joueurs.length >= 6) { toast("6 joueurs au maximum."); return; }
    p.joueurs.push(v); saisie.value = ""; maj(); saisie.focus();
  };
  saisie.addEventListener("keydown", (e) => { if (e.key === "Enter") ajouter(); });
  maj();
  const nb = h("div", { class: "segment" });
  const majNb = () => nb.replaceChildren(...[5, 10, 15].map((v) => h("button", { class: p.nb === v ? "on" : "", onclick: () => { p.nb = v; majNb(); } }, String(v))));
  majNb();
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, "👫 Chacun son tour")),
    h("section", { class: "carte regles" },
      h("p", {}, "Un seul téléphone, qu'on se passe. À chaque manche, chacun reçoit une question de la même catégorie et, si possible, de même valeur. Bonne réponse = les points de la question."),
      h("p", { class: "petit" }, "Idéal à deux. Les réponses ne comptent pas dans les statistiques du quiz solo.")),
    h("section", { class: "carte" }, h("h2", {}, "Joueurs"),
      h("div", { class: "rangee" }, saisie, h("button", { class: "secondaire", onclick: ajouter }, "Ajouter")), liste),
    h("section", { class: "carte" }, h("h2", {}, "Questions par joueur"), nb),
    choixCategories(p),
    h("button", { class: "cta", onclick: () => {
      if (saisie.value.trim()) ajouter();
      if (p.joueurs.length < 2) { toast("Il faut au moins 2 joueurs."); return; }
      if (!p.cats.length) { toast("Choisissez au moins une catégorie."); return; }
      ecrirePrefs(p);
      jouerTour([...p.joueurs], p.nb, p.cats, retour);
    } }, "▶ Commencer"),
  );
}

function jouerTour(joueurs: string[], nb: number, cats: CatId[], retour: () => void): void {
  const tirer = tirage(cats);
  const scores = joueurs.map(() => 0);
  let manche = 0, j = 0;
  let qs: Question[] = [];
  const tableau = () => h("ul", { class: "scores" }, joueurs.map((n, k) => h("li", { class: k === j ? "moi" : "" },
    h("span", { class: "nom" }, n), h("span", { class: "score" }, scores[k]))));
  const fin = () => {
    const max = Math.max(...scores);
    const gagnants = joueurs.filter((_, k) => scores[k] === max);
    sons.fanfare();
    const ordre = joueurs.map((n, k) => ({ n, s: scores[k] })).sort((a, b) => b.s - a.s);
    ecran(
      h("header", { class: "barre" }, h("h1", {}, "🏆 Résultat")),
      h("section", { class: "carte centre" }, h("p", { class: "verdict ok" },
        gagnants.length > 1 ? `Égalité : ${gagnants.join(" et ")} !` : `Bravo ${gagnants[0]} !`)),
      h("section", { class: "carte" }, h("ul", { class: "scores" }, ordre.map((x) => h("li", {}, h("span", { class: "nom" }, x.n), h("span", { class: "score" }, x.s))))),
      h("button", { class: "cta", onclick: () => jouerTour(joueurs, nb, cats, retour) }, "Rejouer"),
      h("button", { class: "secondaire", onclick: retour }, "Retour"),
    );
  };
  const tour = () => {
    if (j === 0) {
      if (manche >= nb) { fin(); return; }
      const t = tirer(joueurs.length);
      if (!t) { toast("Plus assez de questions dans ces catégories."); fin(); return; }
      qs = t; manche++;
    }
    const q = qs[j];
    const zone = h("div", { class: "apres" });
    const choix = q.choix.map((t, k) => boutonChoix(k, t, { onclick: () => choisir(k) }));
    const dernier = manche >= nb && j === joueurs.length - 1;
    const choisir = (k: number) => {
      choix.forEach((b, x) => { b.disabled = true; if (x === q.bonne) b.classList.add("bon"); else if (x === k) b.classList.add("mauvais"); });
      const juste = k === q.bonne;
      if (juste) scores[j] += q.points;
      juste ? sons.juste() : sons.faux();
      const suivant = joueurs[(j + 1) % joueurs.length];
      zone.replaceChildren(
        h("p", { class: juste ? "verdict ok" : "verdict ko" },
          juste ? `✓ Bravo ${joueurs[j]} ! +${q.points} points` : `✗ Raté. La réponse était ${LETTRES[q.bonne]}. ${sansPoint(q.choix[q.bonne])}.`),
        blocComplement(q) ?? "",
        h("div", { class: "actions" },
          h("button", { class: "cta", onclick: () => { j = (j + 1) % joueurs.length; tour(); } }, dernier ? "Voir le résultat →" : `Au tour de ${suivant} →`),
          h("button", { class: "petit-bouton", onclick: () => ouvrirSignalement(q) }, "⚑ Signaler")),
      );
      zone.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    ecran(
      h("header", { class: "barre" }, h("button", { class: "retour", onclick: () => { if (confirm("Arrêter la partie ?")) fin(); } }, "✕"),
        h("span", { class: "progression" }, `Manche ${manche}/${nb}`)),
      h("p", { class: "au-tour" }, `À ${joueurs[j]} de répondre`),
      h("article", { class: "carte jeu" }, enteteCarte(q), h("div", { class: "choix-liste" }, choix)),
      zone,
      h("section", { class: "carte" }, tableau()),
    );
  };
  tour();
}
