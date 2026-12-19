// Affichage d'une question façon carte du jeu, réutilisé en solo et en groupe.
import type { Question } from "./types";
import { categorie, LETTRES } from "./categories";
import { h, lien } from "./dom";

/** Bandeau de catégorie + points, puis image éventuelle et texte de la question. */
export function enteteCarte(q: Pick<Question, "cat" | "points" | "q" | "image">, sansPoints = false): HTMLElement {
  const c = categorie(q.cat);
  return h("div", { class: "carte-q" },
    h("div", { class: "bandeau", style: `--cat:${c.couleur};--cat-texte:${c.texte}` },
      h("span", {}, `${c.icone} ${c.nom}`),
      !sansPoints && h("span", { class: "points" }, `${q.points} pts`)),
    q.image && image(q.image),
    h("p", { class: "enonce" }, q.q));
}

function image(i: NonNullable<Question["image"]>): HTMLElement {
  let essais = 0;
  const img = h("img", { src: i.url, alt: "", loading: "lazy" });
  // Image hébergée par Wikimedia (pas en cache hors connexion) : une nouvelle tentative, puis un message à la place.
  img.addEventListener("error", () => {
    if (essais++ < 1) { setTimeout(() => { img.src = i.url; }, 2000); return; }
    img.replaceWith(h("p", { class: "image-absente" }, "Image non chargée (connexion ?) : voir la source ci-dessous."));
  });
  return h("figure", { class: "image-libre" }, img,
    h("figcaption", {}, `${i.credit} · ${i.licence} · `, lien(i.page, "source")));
}

export const sansPoint = (s: string) => s.replace(/\s*\.\s*$/, "");

/** Bouton de choix « A. texte ». */
export function boutonChoix(i: number, texte: string, attrs: Record<string, string | boolean | ((e: Event) => void) | undefined> = {}): HTMLButtonElement {
  return h("button", { class: "choix", ...attrs }, h("b", {}, `${LETTRES[i]}.`), " ", sansPoint(texte));
}

/** Bloc « Pour aller plus loin », toujours sourcé et distingué du contenu des cartes. */
export function blocComplement(q: Question): HTMLElement | null {
  if (!q.complement) return null;
  const c = q.complement;
  return h("section", { class: "complement" },
    h("h3", {}, "Pour aller plus loin ", h("span", { class: "etiquette" }, "complément Déclic")),
    h("p", {}, c.texte),
    h("ul", { class: "sources" }, c.sources.map((s) => h("li", {}, lien(s.url, s.titre)))),
    c.verification === "extrait" && h("p", { class: "petit" }, "Vérifié sur un extrait de recherche, pas sur la page complète."));
}
