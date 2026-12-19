// Le quiz solo : sessions de 10 questions (répétition espacée), par catégorie, avec statistiques.
import type { CatId, Question } from "./types";
import * as banque from "./banque";
import * as mem from "./memoire";
import * as sons from "./sons";
import { CATEGORIES, categorie } from "./categories";
import { h, ecran, modale, toast } from "./dom";
import { nav } from "./nav";
import { afficherQuestion } from "./question";
import { ouvrirStats } from "./stats";

const TAILLE_SESSION = 10;
const melanger = <T,>(t: T[]): T[] => { const a = [...t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dateCourte = (t: number) => new Date(t).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Session : d'abord les questions à revoir (les plus en retard), puis des nouvelles en alternant les catégories. */
function composerSession(qs: Question[]): Question[] {
  const dues = mem.aRevoir(qs).slice(0, TAILLE_SESSION);
  const parCat = new Map<CatId, Question[]>();
  for (const q of melanger(mem.nouvelles(qs))) parCat.set(q.cat, [...(parCat.get(q.cat) ?? []), q]);
  const nouvelles: Question[] = [];
  const cats = melanger([...parCat.keys()]);
  while (nouvelles.length + dues.length < TAILLE_SESSION && cats.some((c) => parCat.get(c)!.length)) {
    for (const c of cats) { const q = parCat.get(c)!.pop(); if (q && nouvelles.length + dues.length < TAILLE_SESSION) nouvelles.push(q); }
  }
  return [...dues, ...nouvelles];
}

export function ouvrirQuiz(): void {
  const qs = mem.jouables(banque.toutes());
  const dues = mem.aRevoir(qs).length;
  const neuves = mem.nouvelles(qs).length;
  const session = composerSession(qs);
  const prochaine = mem.prochaineRevision(qs);

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: () => nav.accueil() }, "← Accueil"), h("h1", {}, "Le quiz")),
    h("section", { class: "carte" },
      h("div", { class: "chiffres" },
        h("div", {}, h("strong", {}, dues), h("span", {}, "à revoir")),
        h("div", {}, h("strong", {}, neuves), h("span", {}, "jamais vues")),
        h("div", {}, h("strong", {}, qs.filter((q) => (mem.suivi(q.id)?.boite ?? 0) >= mem.BOITE_MAITRISE).length), h("span", {}, "maîtrisées"))),
      session.length
        ? h("button", { class: "cta", onclick: () => jouerSession(session, "Quiz", ouvrirQuiz) },
          `▶ Lancer le quiz (${session.length} questions)`)
        : h("p", { class: "info" }, "✓ Tout est à jour !", prochaine ? ` Prochaine révision : ${dateCourte(prochaine)}.` : ""),
      !session.length && qs.length > 0 && h("button", { class: "secondaire", onclick: () => jouerSession(melanger(qs).slice(0, TAILLE_SESSION), "Révision libre", ouvrirQuiz) }, "Réviser quand même (questions au hasard)")),
    h("section", { class: "carte" },
      h("h2", {}, "Par catégorie"),
      h("div", { class: "grille-cats" },
        CATEGORIES.filter((c) => mem.prefs().catsSolo.includes(c.id) && banque.parCategorie(c.id).length > 0).map((c) => {
          const dansCat = qs.filter((q) => q.cat === c.id);
          const maitrisees = dansCat.filter((q) => (mem.suivi(q.id)?.boite ?? 0) >= mem.BOITE_MAITRISE).length;
          return h("button", {
            class: "puce-cat", style: `--cat:${c.couleur};--cat-texte:${c.texte}`, disabled: dansCat.length === 0,
            onclick: () => {
              const s = composerSession(dansCat);
              jouerSession(s.length ? s : melanger(dansCat).slice(0, TAILLE_SESSION), c.nom, ouvrirQuiz);
            },
          }, h("span", {}, `${c.icone} ${c.court}`), h("small", {}, dansCat.length ? `${maitrisees}/${dansCat.length} maîtrisées` : "toutes écartées"));
        })),
      CATEGORIES.some((c) => !banque.parCategorie(c.id).length) && h("p", { class: "petit" }, "D'autres catégories arrivent : technique, composition, images célèbres, peinture, société, justice, IA, vélo, cuisine…")),
    h("button", { class: "secondaire", onclick: () => ouvrirStats(ouvrirQuiz) }, "📊 Mes statistiques"),
    h("button", { class: "lien-bouton", onclick: () => choisirCategories() }, "Choisir les catégories du quiz"),
  );
}

function choisirCategories(): void {
  const actives = new Set(mem.prefs().catsSolo);
  const fermer = modale(
    h("h2", {}, "Catégories du quiz"),
    h("p", { class: "petit" }, "Les catégories décochées n'apparaissent plus dans le quiz ni dans les statistiques."),
    h("div", { class: "liste-coches" }, CATEGORIES.map((c) => h("label", { class: "coche" },
      h("input", { type: "checkbox", checked: actives.has(c.id), onchange: (e: Event) => { (e.target as HTMLInputElement).checked ? actives.add(c.id) : actives.delete(c.id); } }),
      ` ${c.icone} ${c.nom}`, !c.boite && h("small", {}, " (questions Déclic, à venir)")))),
    h("button", { class: "cta", onclick: () => {
      if (!actives.size) { toast("Gardez au moins une catégorie."); return; }
      mem.changerPrefs({ catsSolo: CATEGORIES.map((c) => c.id).filter((id) => actives.has(id)) });
      fermer(); ouvrirQuiz();
    } }, "Valider"),
  );
}

/* ---------- Session de questions ---------- */
interface Bilan { q: Question; juste: boolean }

function jouerSession(liste: Question[], titre: string, retour: () => void): void {
  const bilan: Bilan[] = [];
  let i = 0;
  const suivante = () => {
    if (i >= liste.length) { finSession(titre, bilan, retour); return; }
    const q = liste[i];
    afficherQuestion(q, `${titre} · ${i + 1}/${liste.length}`, retour, (juste) => { bilan.push({ q, juste }); }, () => { i++; suivante(); });
  };
  suivante();
}

function finSession(titre: string, bilan: Bilan[], retour: () => void): void {
  const justes = bilan.filter((b) => b.juste).length;
  const points = bilan.filter((b) => b.juste).reduce((s, b) => s + b.q.points, 0);
  if (bilan.length && justes / bilan.length >= 0.7) sons.fanfare();
  ecran(
    h("header", { class: "barre" }, h("h1", {}, titre)),
    h("section", { class: "carte" },
      h("div", { class: "chiffres" },
        h("div", {}, h("strong", {}, `${justes}/${bilan.length}`), h("span", {}, "justes")),
        h("div", {}, h("strong", {}, points), h("span", {}, "points"))),
      h("ul", { class: "bilan-liste" }, bilan.map((b) => h("li", { class: b.juste ? "ok" : "ko" },
        h("span", {}, b.juste ? "✓" : "✗"), " ", `${categorie(b.q.cat).icone} ${b.q.q}`)))),
    h("button", { class: "cta", onclick: retour }, "Retour au quiz"),
  );
}
