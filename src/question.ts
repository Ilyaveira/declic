// Affichage d'une question jouée seul, avec verdict, complément, signalement et « écarter ».
import type { Question } from "./types";
import * as mem from "./memoire";
import * as sons from "./sons";
import { h, ecran, modale, toast } from "./dom";
import { enteteCarte, boutonChoix, blocComplement, sansPoint } from "./carte";

export /** Affiche une question ; `repondu` est appelé au choix, `ensuite` au bouton « Suivante ». */
function afficherQuestion(q: Question, progression: string, quitter: () => void, repondu: (juste: boolean) => void, ensuite: () => void, extra?: HTMLElement): void {
  const zone = h("div", { class: "apres" });
  const choix = q.choix.map((t, n) => boutonChoix(n, t, { onclick: () => choisir(n) }));
  function choisir(n: number) {
    choix.forEach((b, k) => { b.disabled = true; if (k === q.bonne) b.classList.add("bon"); else if (k === n) b.classList.add("mauvais"); });
    const juste = n === q.bonne;
    juste ? sons.juste() : sons.faux();
    const s = mem.repondre(q.id, juste);
    repondu(juste);
    const delai = mem.DELAIS_JOURS[s.boite];
    zone.replaceChildren(
      h("p", { class: juste ? "verdict ok" : "verdict ko" },
        juste ? `✓ Bonne réponse ! +${q.points} points` : `✗ Raté. La réponse était ${"ABC"[q.bonne]}. ${sansPoint(q.choix[q.bonne])}.`),
      h("p", { class: "petit" }, delai === 0 ? "Cette question reviendra dès la prochaine session." : `Cette question reviendra dans ${delai} jour${delai > 1 ? "s" : ""}.`),
      blocComplement(q) ?? "",
      h("div", { class: "actions" },
        h("button", { class: "cta", onclick: ensuite }, "Suivante →"),
        h("button", { class: "petit-bouton", onclick: () => ouvrirSignalement(q) }, "⚑ Signaler"),
        h("button", { class: "petit-bouton", onclick: (e: Event) => {
          mem.ecarter(q.id, true);
          (e.target as HTMLButtonElement).replaceWith(h("span", { class: "petit" }, "Question écartée (rétablir dans Réglages)"));
        } }, "🚫 Sans intérêt, ne plus me la poser")),
    );
    zone.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: quitter }, "✕ Quitter"), h("span", { class: "progression" }, progression)),
    extra ?? null,
    h("article", { class: "carte jeu" }, enteteCarte(q), h("div", { class: "choix-liste" }, choix)),
    zone,
  );
}


/* ---------- Signalement ---------- */
export function ouvrirSignalement(q: Question): void {
  const types = [
    "La réponse attendue est fausse",
    "La question est ambiguë ou dépassée",
    "Texte mal recopié (faute, mot manquant)",
    "Le complément est faux ou mal sourcé",
    "Autre",
  ];
  let type = types[0];
  const texte = h("textarea", { rows: 3, placeholder: "Précisions (facultatif) : ce qui ne va pas, la bonne réponse, une source…" });
  const fermer = modale(
    h("h2", {}, "Signaler un problème"),
    h("p", { class: "petit" }, q.q),
    h("div", { class: "liste-coches" }, types.map((t, n) => h("label", { class: "coche" },
      h("input", { type: "radio", name: "type-sig", checked: n === 0, onchange: () => { type = t; } }), ` ${t}`))),
    texte,
    h("div", { class: "actions" },
      h("button", { class: "cta", onclick: () => {
        mem.signaler({ id: q.id, type, texte: texte.value.trim() });
        fermer();
        toast("Signalement noté. Retrouvez-le dans Réglages › Signalements.");
      } }, "Enregistrer"),
      h("button", { class: "secondaire", onclick: () => fermer() }, "Annuler")),
  );
}
