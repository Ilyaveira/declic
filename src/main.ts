import "./style.css";
import * as banque from "./banque";
import { h, ecran } from "./dom";
import { nav } from "./nav";
import { ouvrirAtelier } from "./solo";
import { ouvrirGroupe } from "./groupe";
import { ouvrirReglages } from "./reglages";
import { declic } from "./sons";
import { carteQuestionDuJour } from "./modes";

function logo(): HTMLElement {
  return h("div", { class: "logo", "aria-hidden": "true" }, h("div", { class: "diaph" }));
}

function accueil(): void {
  const ouverte = banque.estOuverte();
  const phrase = h("input", { type: "password", placeholder: "Mot secret", autocomplete: "current-password", autocapitalize: "none" });
  const erreur = h("p", { class: "erreur", role: "alert" });
  const essayer = async () => {
    if (!phrase.value.trim()) return;
    erreur.textContent = "Vérification…";
    const r = await banque.deverrouiller(phrase.value);
    if (r === "ok") { declic(); accueil(); }
    else erreur.textContent = r === "faux" ? "Ce n'est pas le bon mot secret." : "Impossible de charger les cartes : vérifiez la connexion.";
  };
  phrase.addEventListener("keydown", (e) => { if (e.key === "Enter") void essayer(); });

  ecran(
    h("header", { class: "entete" }, logo(), h("h1", {}, "Déclic"), h("p", { class: "accroche" }, "Le quiz des passionnés de photo")),
    ouverte
      ? h("button", { class: "grand-bouton atelier", onclick: () => ouvrirAtelier() },
        h("span", { class: "gb-titre" }, "🎓 L'Atelier"), h("span", { class: "gb-sous" }, "Seul : révisions, Grand Tour, contre-la-montre…"))
      : h("section", { class: "carte" },
        h("h2", {}, "Déverrouiller les cartes"),
        h("p", { class: "petit" }, "Les questions du jeu sont protégées. Tapez le mot secret qui vous a été donné avec l'appli (une seule fois sur ce téléphone)."),
        h("div", { class: "rangee" }, phrase, h("button", { class: "cta", onclick: () => void essayer() }, "Ouvrir")),
        erreur),
    ouverte && carteQuestionDuJour(),
    ouverte
      ? h("button", { class: "grand-bouton groupe", onclick: () => ouvrirGroupe() },
        h("span", { class: "gb-titre" }, "👥 À plusieurs"), h("span", { class: "gb-sous" }, "Bluff, Il sait ou pas ? · avec les cartes ou dans l'appli"))
      : h("button", { class: "lien-bouton invite", onclick: () => ouvrirGroupe() }, "Invité à une partie ? Rejoindre sans code"),
    h("button", { class: "lien-bouton", onclick: () => ouvrirReglages() }, "⚙️ Réglages et sauvegarde"),
  );
}

nav.definirAccueil(accueil);
ecran(h("header", { class: "entete" }, logo(), h("h1", {}, "Déclic")));
banque.demarrer().finally(accueil);

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => { void navigator.serviceWorker.register("./sw.js"); });
}
