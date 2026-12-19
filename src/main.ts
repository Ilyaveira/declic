import "./style.css";
import * as banque from "./banque";
import * as mem from "./memoire";
import { h, ecran } from "./dom";
import { nav } from "./nav";
import { ouvrirQuiz } from "./solo";
import { ouvrirGroupe, rejoindrePartie } from "./groupe";
import { ouvrirDefis, resumeDefis } from "./defis";
import { ouvrirReglages } from "./reglages";
import { declic } from "./sons";

/** Code de partie : 4 lettres (voir reseau.ts). */
const CODE_PARTIE = /^[a-z]{4}$/i;

function logo(): HTMLElement {
  return h("div", { class: "logo", "aria-hidden": "true" }, h("div", { class: "diaph" }));
}

const entete = () => h("header", { class: "entete" }, logo(), h("h1", {}, "Déclic"), h("p", { class: "accroche" }, "Le quiz des passionnés de photo"));

function accueil(message = ""): void {
  if (!banque.estOuverte()) { accueilVerrouille(message); return; }
  ecran(
    entete(),
    message && h("div", { class: "alerte" }, message),
    h("button", { class: "grand-bouton atelier", onclick: () => ouvrirQuiz() },
      h("span", { class: "gb-titre" }, "🎓 Le quiz"), h("span", { class: "gb-sous" }, "Seul, à son rythme, avec ses statistiques")),
    h("button", { class: "grand-bouton defis", onclick: () => ouvrirDefis() },
      h("span", { class: "gb-titre" }, "📷 Défis photo"), h("span", { class: "gb-sous" }, resumeDefis())),
    h("button", { class: "grand-bouton groupe", onclick: () => ouvrirGroupe() },
      h("span", { class: "gb-titre" }, "👥 À plusieurs"), h("span", { class: "gb-sous" }, "Bluff, Il sait ou pas ? · avec les cartes ou dans l'appli")),
    h("button", { class: "lien-bouton", onclick: () => ouvrirReglages() }, "⚙️ Réglages et sauvegarde"),
  );
}

/**
 * Accueil sans mot secret : un seul champ. On essaie d'abord le mot secret ;
 * si ce n'est pas lui et que la saisie a la forme d'un code de partie, on propose de rejoindre la partie.
 */
function accueilVerrouille(message: string): void {
  const saisie = h("input", { type: "text", placeholder: "Mot secret ou code de partie", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "aria-label": "Mot secret ou code de partie" });
  const erreur = h("p", { class: "erreur", role: "alert" }, message);
  const valider = async () => {
    const v = saisie.value.trim();
    if (!v) return;
    erreur.textContent = "Vérification…";
    const r = await banque.deverrouiller(v);
    if (r === "ok") { declic(); accueil(); return; }
    if (CODE_PARTIE.test(v)) { demanderPrenom(v.toUpperCase()); return; }
    erreur.textContent = r === "faux"
      ? "Ce n'est ni le mot secret, ni un code de partie (4 lettres)."
      : "Impossible de charger les cartes : vérifiez la connexion.";
  };
  saisie.addEventListener("keydown", (e) => { if (e.key === "Enter") void valider(); });

  ecran(
    entete(),
    h("section", { class: "carte" },
      h("h2", {}, "Bienvenue !"),
      h("p", { class: "petit" }, "Tapez le mot secret de l'appli pour ouvrir les cartes (une seule fois sur ce téléphone), ou le code de 4 lettres de la partie à laquelle on vous invite."),
      h("div", { class: "rangee" }, saisie, h("button", { class: "cta", onclick: () => void valider() }, "Valider")),
      erreur),
    h("button", { class: "lien-bouton", onclick: () => ouvrirReglages() }, "⚙️ Réglages et sauvegarde"),
  );
  saisie.focus();
}

function demanderPrenom(code: string): void {
  const nom = h("input", { type: "text", maxlength: 20, placeholder: "Votre prénom", value: mem.prefs().nom, autocomplete: "given-name" });
  const erreur = h("p", { class: "erreur", role: "alert" });
  const go = () => {
    const n = nom.value.trim();
    if (!n) { erreur.textContent = "Indiquez votre prénom : il s'affichera chez les autres joueurs."; nom.focus(); return; }
    rejoindrePartie(code, n);
  };
  nom.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  ecran(
    entete(),
    h("section", { class: "carte" },
      h("h2", {}, `Rejoindre la partie ${code}`),
      h("label", { class: "champ" }, "Votre prénom", nom),
      h("button", { class: "cta", onclick: go }, "Rejoindre"),
      erreur),
    h("button", { class: "secondaire", onclick: () => accueil() }, "← Ce n'est pas le bon code"),
  );
  if (!nom.value) nom.focus();
}

nav.definirAccueil(accueil);
ecran(h("header", { class: "entete" }, logo(), h("h1", {}, "Déclic")));
banque.demarrer().finally(() => accueil());

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => { void navigator.serviceWorker.register("./sw.js"); });
}
