// L'Atelier : le mode solo pour apprendre (répétition espacée), avec le défi des 100 points.
import type { CatId, Question } from "./types";
import * as banque from "./banque";
import * as mem from "./memoire";
import * as sons from "./sons";
import { CATEGORIES, categorie } from "./categories";
import { h, ecran, modale, toast } from "./dom";
import { nav } from "./nav";
import { afficherQuestion } from "./question";
import { ouvrirStats } from "./stats";
import { ouvrirContreLaMontre, ouvrirMenu, ouvrirSortie, ouvrirTour, jouerQuestionDuJour, resumeClm, resumeMenu, resumeSortie, resumeTour, serieQdj } from "./modes";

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

export function ouvrirAtelier(): void {
  const qs = mem.jouables(banque.toutes());
  const dues = mem.aRevoir(qs).length;
  const neuves = mem.nouvelles(qs).length;
  const session = composerSession(qs);
  const prochaine = mem.prochaineRevision(qs);

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: () => nav.accueil() }, "← Accueil"), h("h1", {}, "L'Atelier")),
    h("section", { class: "carte" },
      h("div", { class: "chiffres" },
        h("div", {}, h("strong", {}, dues), h("span", {}, "à revoir")),
        h("div", {}, h("strong", {}, neuves), h("span", {}, "jamais vues")),
        h("div", {}, h("strong", {}, qs.filter((q) => (mem.suivi(q.id)?.boite ?? 0) >= mem.BOITE_MAITRISE).length), h("span", {}, "maîtrisées"))),
      session.length
        ? h("button", { class: "cta", onclick: () => jouerSession(session, "Session du jour", ouvrirAtelier) },
          `▶ Session du jour (${session.length} questions)`)
        : h("p", { class: "info" }, "✓ Tout est à jour !", prochaine ? ` Prochaine révision : ${dateCourte(prochaine)}.` : ""),
      !session.length && qs.length > 0 && h("button", { class: "secondaire", onclick: () => jouerSession(melanger(qs).slice(0, TAILLE_SESSION), "Révision libre", ouvrirAtelier) }, "Réviser quand même (questions au hasard)")),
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
              jouerSession(s.length ? s : melanger(dansCat).slice(0, TAILLE_SESSION), c.nom, ouvrirAtelier);
            },
          }, h("span", {}, `${c.icone} ${c.court}`), h("small", {}, dansCat.length ? `${maitrisees}/${dansCat.length} maîtrisées` : "toutes écartées"));
        })),
      CATEGORIES.some((c) => !banque.parCategorie(c.id).length) && h("p", { class: "petit" }, "D'autres catégories arrivent : technique, composition, images célèbres, peinture, société, justice, IA, vélo, cuisine…")),
    h("section", { class: "carte" },
      h("h2", {}, "Jeux"),
      h("div", { class: "grille-jeux" },
        jeu("🗓️", "Question du jour", serieQdj().n ? `Série : ${serieQdj().n} 🔥` : "Une par jour", () => jouerQuestionDuJour(), qs.length > 0),
        jeu("⏱️", "Contre-la-montre", resumeClm(), () => ouvrirContreLaMontre(ouvrirAtelier), qs.length > 0),
        jeu("🚴", "Le Grand Tour", resumeTour(), () => ouvrirTour(ouvrirAtelier), qs.length > 0),
        jeu("🍽️", "Menu dégustation", resumeMenu(), () => ouvrirMenu(ouvrirAtelier), qs.length > 0),
        jeu("💯", "Défi 100 points", mem.defiRecord() !== null ? `Record : ${mem.defiRecord()} questions` : "Le plus vite possible", () => jouerDefi(qs), qs.length > 0),
        jeu("📷", "Défi de la sortie", resumeSortie(), () => ouvrirSortie(ouvrirAtelier), true))),
    h("button", { class: "secondaire", onclick: () => ouvrirStats(ouvrirAtelier) }, "📊 Mes statistiques"),
    h("button", { class: "lien-bouton", onclick: () => choisirCategories() }, "Choisir les catégories du solo"),
  );
}

function jeu(icone: string, titre: string, sous: string, ouvrir: () => void, actif: boolean): HTMLElement {
  return h("button", { class: "tuile-jeu", disabled: !actif, onclick: ouvrir },
    h("span", { class: "tuile-icone" }, icone), h("span", { class: "tuile-titre" }, titre), h("span", { class: "tuile-sous" }, sous));
}

function choisirCategories(): void {
  const actives = new Set(mem.prefs().catsSolo);
  const fermer = modale(
    h("h2", {}, "Catégories du solo"),
    h("p", { class: "petit" }, "Les catégories décochées n'apparaissent plus dans l'Atelier ni dans les statistiques."),
    h("div", { class: "liste-coches" }, CATEGORIES.map((c) => h("label", { class: "coche" },
      h("input", { type: "checkbox", checked: actives.has(c.id), onchange: (e: Event) => { (e.target as HTMLInputElement).checked ? actives.add(c.id) : actives.delete(c.id); } }),
      ` ${c.icone} ${c.nom}`, !c.boite && h("small", {}, " (questions Déclic, à venir)")))),
    h("button", { class: "cta", onclick: () => {
      if (!actives.size) { toast("Gardez au moins une catégorie."); return; }
      mem.changerPrefs({ catsSolo: CATEGORIES.map((c) => c.id).filter((id) => actives.has(id)) });
      fermer(); ouvrirAtelier();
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
    h("button", { class: "cta", onclick: retour }, "Retour à l'Atelier"),
  );
}

/* ---------- Défi 100 points ---------- */
function jouerDefi(qs: Question[]): void {
  let total = 0, nb = 0;
  const utilisees = new Set<string>();
  let ordre: CatId[] = [];
  const tirer = (): Question => {
    if (!ordre.length) ordre = melanger([...new Set(qs.map((q) => q.cat))]);
    const cat = ordre.shift()!;
    const dispo = qs.filter((q) => q.cat === cat && !utilisees.has(q.id));
    const pool = dispo.length ? dispo : qs.filter((q) => !utilisees.has(q.id));
    const q = pool.length ? pool[Math.floor(Math.random() * pool.length)] : qs[Math.floor(Math.random() * qs.length)];
    utilisees.add(q.id);
    return q;
  };
  const tour = () => {
    if (total >= 100) {
      const record = mem.noterDefi(nb);
      sons.fanfare();
      ecran(
        h("header", { class: "barre" }, h("h1", {}, "Défi 100 points")),
        h("section", { class: "carte centre" },
          h("p", { class: "geant" }, `${nb}`),
          h("p", {}, `questions pour atteindre ${total} points.`),
          record ? h("p", { class: "verdict ok" }, "🏆 Nouveau record !") : h("p", { class: "petit" }, `Record : ${mem.defiRecord()} questions.`)),
        h("button", { class: "cta", onclick: () => jouerDefi(qs) }, "Rejouer"),
        h("button", { class: "secondaire", onclick: ouvrirAtelier }, "Retour à l'Atelier"),
      );
      return;
    }
    const q = tirer();
    const jauge = h("div", { class: "jauge", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": total },
      h("div", { style: `width:${Math.min(100, total)}%` }), h("span", {}, `${total} / 100 points · question ${nb + 1}`));
    afficherQuestion(q, "Défi 100 points", ouvrirAtelier, (juste) => { nb++; if (juste) total += q.points; }, tour, jauge);
  };
  tour();
}

