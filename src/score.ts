// Feuille de score pour la partie classique avec la boîte, sur un seul téléphone posé sur la table.
// Seule règle connue (dos de la boîte) : gagner = au moins 100 points ET une bonne réponse dans chacune des 5 catégories.
// Le reste (ordre de jeu, lecteur…) est laissé aux joueurs : la feuille ne fait que compter.
import type { CatId } from "./types";
import * as mem from "./memoire";
import * as sons from "./sons";
import { CATEGORIES } from "./categories";
import { h, ecran, modale, toast } from "./dom";

const CATS = CATEGORIES.filter((c) => c.boite);
const BUT = 100;

interface Ligne { joueur: number; cat: CatId; points: 3 | 5 | 10 }
interface Partie { joueurs: string[]; lignes: Ligne[]; gagnant?: number }

const CLE = "feuille-score";
const lire = () => mem.lireJeu<Partie | null>(CLE, null);
const ecrire = (p: Partie | null) => mem.ecrireJeu(CLE, p);

const total = (p: Partie, j: number) => p.lignes.filter((l) => l.joueur === j).reduce((s, l) => s + l.points, 0);
const catsFaites = (p: Partie, j: number) => new Set(p.lignes.filter((l) => l.joueur === j).map((l) => l.cat));
const aGagne = (p: Partie, j: number) => total(p, j) >= BUT && catsFaites(p, j).size === CATS.length;

export function ouvrirScore(retour: () => void): void {
  const p = lire();
  if (p) feuille(p, retour); else preparer(retour);
}

function preparer(retour: () => void): void {
  const noms: string[] = [mem.prefs().nom].filter(Boolean);
  const liste = h("ul", { class: "liste-perso" });
  const saisie = h("input", { type: "text", maxlength: 20, placeholder: "Prénom d'un joueur" });
  const maj = () => liste.replaceChildren(...noms.map((n, i) => h("li", {}, `${i + 1}. ${n} `,
    h("button", { class: "petit-bouton", "aria-label": `Retirer ${n}`, onclick: () => { noms.splice(i, 1); maj(); } }, "✕"))));
  const ajouter = () => {
    const v = saisie.value.trim();
    if (!v) return;
    if (noms.length >= 6) { toast("6 joueurs au maximum."); return; }
    noms.push(v); saisie.value = ""; maj(); saisie.focus();
  };
  saisie.addEventListener("keydown", (e) => { if (e.key === "Enter") ajouter(); });
  maj();
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, "Feuille de score")),
    h("section", { class: "carte" },
      h("p", {}, "Pour jouer avec la boîte, un seul téléphone posé sur la table. Règle du dos de la boîte : on gagne avec au moins ", h("b", {}, "100 points"), " et une bonne réponse dans ", h("b", {}, "chacune des 5 catégories"), "."),
      h("p", { class: "petit" }, "Le reste (qui lit, dans quel ordre…) n'est pas précisé par le jeu : à vous de choisir. La feuille ne fait que compter."),
      h("div", { class: "rangee" }, saisie, h("button", { class: "secondaire", onclick: ajouter }, "Ajouter")),
      liste),
    h("button", { class: "cta", onclick: () => {
      if (noms.length < 2) { toast("Il faut au moins 2 joueurs."); return; }
      const p: Partie = { joueurs: [...noms], lignes: [] };
      ecrire(p); feuille(p, retour);
    } }, "Commencer"),
  );
  saisie.focus();
}

function feuille(p: Partie, retour: () => void): void {
  const enregistrer = (j: number, cat: CatId, points: 3 | 5 | 10) => {
    p.lignes.push({ joueur: j, cat, points });
    if (p.gagnant === undefined && aGagne(p, j)) { p.gagnant = j; sons.fanfare(); } else sons.juste();
    ecrire(p); feuille(p, retour);
  };
  const noter = (j: number) => {
    let cat: CatId | null = null;
    const boutonsCat = CATS.map((c) => {
      const b = h("button", { class: "puce-cat", style: `--cat:${c.couleur};--cat-texte:${c.texte}`, "aria-pressed": "false", onclick: () => {
        cat = c.id;
        boutonsCat.forEach((x) => { x.classList.toggle("choisie", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      } }, h("span", {}, `${c.icone} ${c.court}`));
      return b;
    });
    const fermer = modale(
      h("h2", {}, `Bonne réponse de ${p.joueurs[j]}`),
      h("p", { class: "champ-titre" }, "1. La catégorie de la carte"),
      h("div", { class: "grille-cats" }, boutonsCat),
      h("p", { class: "champ-titre" }, "2. Les points de la question"),
      h("div", { class: "rangee points-choix" }, ([3, 5, 10] as const).map((pts) => h("button", { class: "cta", onclick: () => {
        if (!cat) { toast("Choisissez d'abord la catégorie."); return; }
        fermer(); enregistrer(j, cat, pts);
      } }, `${pts} pts`))),
      h("button", { class: "secondaire", onclick: () => fermer() }, "Annuler"),
    );
  };
  const derniere = p.lignes[p.lignes.length - 1];
  const classement = p.joueurs.map((_, j) => j).sort((a, b) => total(p, b) - total(p, a));

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, "Feuille de score")),
    p.gagnant !== undefined && h("div", { class: "alerte victoire" }, `🏆 ${p.joueurs[p.gagnant]} a gagné : ${total(p, p.gagnant)} points et les 5 catégories !`),
    h("p", { class: "petit centre" }, "Touchez un joueur quand il donne une bonne réponse."),
    classement.map((j) => {
      const faites = catsFaites(p, j);
      return h("button", { class: `ligne-score${p.gagnant === j ? " gagnant" : ""}`, onclick: () => noter(j) },
        h("span", { class: "ls-haut" }, h("span", { class: "ls-nom" }, p.joueurs[j]), h("span", { class: "ls-total" }, `${total(p, j)} pts`)),
        h("span", { class: "ls-cats" }, CATS.map((c) => h("span", {
          class: `ls-cat${faites.has(c.id) ? " faite" : ""}`, style: `--cat:${c.couleur}`,
          title: c.nom, "aria-label": `${c.nom} : ${faites.has(c.id) ? "réussie" : "pas encore"}`,
        }, c.icone))));
    }),
    derniere && h("button", { class: "secondaire", onclick: () => {
      p.lignes.pop();
      if (p.gagnant !== undefined && !aGagne(p, p.gagnant)) p.gagnant = undefined;
      ecrire(p); feuille(p, retour);
    } }, `↶ Annuler : ${derniere.points} pts pour ${p.joueurs[derniere.joueur]}`),
    h("button", { class: "lien-bouton", onclick: () => {
      if (!confirm("Effacer cette partie et en commencer une nouvelle ?")) return;
      ecrire(null); preparer(retour);
    } }, "Nouvelle partie"),
  );
}
