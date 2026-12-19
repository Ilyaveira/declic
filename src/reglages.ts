// Réglages et données : sons, questions écartées, signalements, sauvegarde, verrouillage.
import * as banque from "./banque";
import * as mem from "./memoire";
import { categorie } from "./categories";
import { h, ecran, toast } from "./dom";
import { nav } from "./nav";

export function ouvrirReglages(): void {
  const ecartees = mem.ecartees().map((id) => banque.trouver(id)).filter((q) => q !== undefined);
  const sigs = mem.signalements();

  const texteSignalements = () => sigs.map((s) => {
    const q = banque.trouver(s.id);
    return `- [${s.id}] ${q ? q.q : "(question inconnue)"}\n  Problème : ${s.type}${s.texte ? `\n  Précisions : ${s.texte}` : ""}\n  Le ${new Date(s.date).toLocaleDateString("fr-FR")}`;
  }).join("\n");

  const fichier = h("input", { type: "file", accept: "application/json,.json", class: "cache" });
  fichier.addEventListener("change", async () => {
    const f = fichier.files?.[0];
    if (!f) return;
    if (!confirm("Remplacer la progression de ce téléphone par celle du fichier ?")) return;
    toast(mem.importer(await f.text()) ? "Progression restaurée." : "Fichier non reconnu.");
    ouvrirReglages();
  });

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: () => nav.accueil() }, "← Accueil"), h("h1", {}, "Réglages")),
    h("section", { class: "carte" },
      h("label", { class: "coche" },
        h("input", { type: "checkbox", checked: mem.prefs().sons, onchange: (e: Event) => mem.changerPrefs({ sons: (e.target as HTMLInputElement).checked }) }),
        " Sons (bonne réponse, gong des anecdotes…)")),
    h("section", { class: "carte" },
      h("h2", {}, `Questions écartées (${ecartees.length})`),
      ecartees.length
        ? h("ul", { class: "liste-simple" }, ecartees.map((q) => h("li", {},
          h("span", {}, `${categorie(q!.cat).icone} ${q!.q}`),
          h("button", { class: "petit-bouton", onclick: () => { mem.ecarter(q!.id, false); ouvrirReglages(); } }, "Rétablir"))))
        : h("p", { class: "petit" }, "Aucune. En solo, « Sans intérêt, ne plus me la poser » écarte une question.")),
    h("section", { class: "carte" },
      h("h2", {}, `Signalements (${sigs.length})`),
      sigs.length
        ? [h("pre", { class: "pre" }, texteSignalements()),
          h("div", { class: "actions" },
            h("button", { class: "secondaire", onclick: async () => {
              try { await navigator.clipboard.writeText(`Signalements Déclic :\n${texteSignalements()}`); toast("Copié : collez-le dans un message."); }
              catch { toast("Copie impossible : sélectionnez le texte à la main."); }
            } }, "Copier pour les transmettre"),
            h("button", { class: "petit-bouton", onclick: () => { if (confirm("Effacer tous les signalements ?")) { mem.viderSignalements(); ouvrirReglages(); } } }, "Effacer"))]
        : h("p", { class: "petit" }, "Aucun. Le bouton ⚑ Signaler, après une réponse, note une erreur ou une question douteuse.")),
    h("section", { class: "carte" },
      h("h2", {}, "Sauvegarde"),
      h("p", { class: "petit" }, "La progression est enregistrée dans ce téléphone seulement. Vider les données du navigateur l'efface : faites une sauvegarde de temps en temps."),
      h("div", { class: "actions" },
        h("button", { class: "secondaire", onclick: () => {
          const url = URL.createObjectURL(new Blob([mem.exporter()], { type: "application/json" }));
          const a = h("a", { href: url, download: `declic-sauvegarde-${new Date().toISOString().slice(0, 10)}.json` });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        } }, "Télécharger une sauvegarde"),
        h("button", { class: "secondaire", onclick: () => fichier.click() }, "Restaurer"), fichier)),
    h("section", { class: "carte" },
      h("h2", {}, "Zone sensible"),
      h("div", { class: "actions" },
        banque.estOuverte() && h("button", { class: "petit-bouton", onclick: () => { if (confirm("Oublier le mot secret sur ce téléphone ? Il faudra le retaper.")) { banque.verrouiller(); nav.accueil(); } } }, "Verrouiller les cartes"),
        h("button", { class: "petit-bouton danger", onclick: () => { if (confirm("Effacer toute la progression du solo ? (pensez à télécharger une sauvegarde avant)")) { mem.remettreAZero(); toast("Progression remise à zéro."); ouvrirReglages(); } } }, "Remettre la progression à zéro"))),
    h("section", { class: "carte petit" },
      h("p", {}, "Questions des cartes : « Questions pour un·e photographe — Le photo quiz », © Pyramyd éditions 2025 (textes : Mathieu Oui). Transcription chiffrée, réservée à un usage privé."),
      h("p", {}, "Compléments et questions marqués « Déclic » : rédigés pour l'appli, toujours avec leurs sources."),
      h("p", {}, "Images : Wikimedia Commons, uniquement des œuvres libres (domaine public ou CC0), avec leur crédit et un lien vers leur page."),
      h("p", {}, `Déclic v${__VERSION__}`)),
  );
}
