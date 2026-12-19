// Défis photo en contexte : avant une sortie ou un voyage, on choisit ses défis (et on peut en ajouter),
// puis on les coche au fil du trajet. Un « carnet » par sortie, conservé sur le téléphone.
import * as mem from "./memoire";
import * as sons from "./sons";
import { h, ecran, modale, toast } from "./dom";
import { nav } from "./nav";
import { CONTEXTES, MISSIONS, NOM_PARTOUT, type Contexte } from "./missions";

interface Defi { titre: string; astuce?: string; perso?: boolean; fait?: number }
interface Carnet { id: string; titre: string; contextes: Contexte[]; cree: number; termine?: number; defis: Defi[] }

const CLE = "carnets";
const lire = (): Carnet[] => mem.lireJeu<Carnet[]>(CLE, []);
const ecrire = (c: Carnet[]) => mem.ecrireJeu(CLE, c);
const trouver = (id: string) => lire().find((c) => c.id === id);
function modifier(id: string, f: (c: Carnet) => void): void {
  const tous = lire();
  const c = tous.find((x) => x.id === id);
  if (c) { f(c); ecrire(tous); }
}
const faits = (c: Carnet) => c.defis.filter((d) => d.fait).length;
const dateCourte = (t: number) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const icones = (c: Carnet) => c.contextes.map((x) => CONTEXTES.find((k) => k.id === x)?.icone ?? "").join(" ");

/** Sous-titre du bouton de l'accueil. */
export function resumeDefis(): string {
  const enCours = lire().filter((c) => !c.termine);
  if (!enCours.length) return "Préparez vos défis avant une sortie ou un voyage";
  const c = enCours[0];
  return `En cours : ${c.titre} (${faits(c)}/${c.defis.length})`;
}

const barre = (titre: string, retour: () => void) =>
  h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, titre));

function jauge(c: Carnet): HTMLElement {
  const n = faits(c), t = c.defis.length;
  return h("div", { class: "jauge", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": t, "aria-valuenow": n },
    h("div", { style: `width:${t ? (100 * n) / t : 0}%` }), h("span", {}, `${n} / ${t} défis réalisés`));
}

/* ---------- Liste des carnets ---------- */
export function ouvrirDefis(): void {
  const tous = lire().sort((a, b) => b.cree - a.cree);
  const enCours = tous.filter((c) => !c.termine);
  const finis = tous.filter((c) => c.termine);
  const ligne = (c: Carnet) => h("button", { class: "ligne-carnet", onclick: () => ouvrirCarnet(c.id) },
    h("span", { class: "lc-titre" }, `${icones(c)} ${c.titre}`),
    h("span", { class: "lc-sous" }, `${faits(c)}/${c.defis.length} défis · ${c.termine ? `terminé le ${dateCourte(c.termine)}` : `créé le ${dateCourte(c.cree)}`}`));
  ecran(
    barre("Défis photo", () => nav.accueil()),
    h("section", { class: "carte" },
      h("p", {}, "Avant une sortie ou un voyage, décrivez-le en une phrase, choisissez vos défis photo (ou inventez les vôtres), puis cochez-les au fil du trajet."),
      h("button", { class: "cta", onclick: () => nouveauCarnet() }, "＋ Préparer une sortie")),
    enCours.length > 0 && h("section", { class: "carte" }, h("h2", {}, "En cours"), enCours.map(ligne)),
    finis.length > 0 && h("section", { class: "carte" },
      h("details", {}, h("summary", {}, `Sorties terminées (${finis.length})`), finis.map(ligne))),
  );
}

/* ---------- Création : contexte ---------- */
function nouveauCarnet(): void {
  const titre = h("input", { type: "text", maxlength: 80, placeholder: "Ex. : 3 jours de road trip à vélo avec les copains" });
  const choisis = new Set<Contexte>();
  const puces = h("div", { class: "puces" }, CONTEXTES.map((k) => {
    const b = h("button", { class: "puce", "aria-pressed": "false", onclick: () => {
      if (choisis.has(k.id)) choisis.delete(k.id); else choisis.add(k.id);
      b.classList.toggle("on", choisis.has(k.id));
      b.setAttribute("aria-pressed", String(choisis.has(k.id)));
    } }, `${k.icone} ${k.nom}`);
    return b;
  }));
  ecran(
    barre("Préparer une sortie", ouvrirDefis),
    h("section", { class: "carte" },
      h("label", { class: "champ" }, "La sortie, en une phrase", titre),
      h("p", { class: "champ-titre" }, "Le contexte (plusieurs choix possibles)"),
      puces,
      h("p", { class: "petit" }, `Les défis « ${NOM_PARTOUT.icone} ${NOM_PARTOUT.nom} » (lumière, cadrage…) sont toujours proposés en plus.`)),
    h("button", { class: "cta", onclick: () => {
      const t = titre.value.trim();
      if (!t) { toast("Décrivez la sortie en quelques mots."); titre.focus(); return; }
      choisirDefis(t, CONTEXTES.map((k) => k.id).filter((id) => choisis.has(id)));
    } }, "Voir les défis proposés →"),
  );
  titre.focus();
}

/* ---------- Création : choix des défis ---------- */
function choisirDefis(titre: string, contextes: Contexte[]): void {
  const groupes = [...contextes, "partout" as Contexte].map((ctx) => ({
    ctx,
    nom: ctx === "partout" ? `${NOM_PARTOUT.icone} ${NOM_PARTOUT.nom}` : (() => { const k = CONTEXTES.find((x) => x.id === ctx)!; return `${k.icone} ${k.nom}`; })(),
    missions: MISSIONS.filter((m) => m.ctx === ctx),
  }));
  const coches = new Set<string>();
  const perso: string[] = [];
  const compteur = h("p", { class: "compteur" });
  const majCompteur = () => { compteur.textContent = `${coches.size + perso.length} défi${coches.size + perso.length > 1 ? "s" : ""} choisi${coches.size + perso.length > 1 ? "s" : ""} · conseil : entre 5 et 12`; };
  const listePerso = h("ul", { class: "liste-perso" });
  const majPerso = () => listePerso.replaceChildren(...perso.map((p, i) => h("li", {}, `✍️ ${p} `,
    h("button", { class: "petit-bouton", "aria-label": `Retirer ${p}`, onclick: () => { perso.splice(i, 1); majPerso(); majCompteur(); } }, "✕"))));
  const saisie = h("input", { type: "text", maxlength: 100, placeholder: "Ex. : une photo de chaque col franchi" });
  const ajouter = () => {
    const v = saisie.value.trim();
    if (!v) return;
    perso.push(v); saisie.value = ""; majPerso(); majCompteur();
  };
  saisie.addEventListener("keydown", (e) => { if (e.key === "Enter") ajouter(); });
  majCompteur();

  ecran(
    barre("Choisir ses défis", nouveauCarnet),
    h("p", { class: "info" }, `« ${titre} »`),
    groupes.map((g) => h("section", { class: "carte" },
      h("h2", {}, g.nom),
      h("div", { class: "liste-coches" }, g.missions.map((m) => h("label", { class: "coche defi-choix" },
        h("input", { type: "checkbox", onchange: (e: Event) => { (e.target as HTMLInputElement).checked ? coches.add(m.titre) : coches.delete(m.titre); majCompteur(); } }),
        h("span", {}, h("b", {}, m.titre), h("small", {}, m.astuce))))))),
    h("section", { class: "carte" },
      h("h2", {}, "✍️ Mes propres défis"),
      h("div", { class: "rangee" }, saisie, h("button", { class: "secondaire", onclick: ajouter }, "Ajouter")),
      listePerso),
    h("div", { class: "pied-collant" }, compteur,
      h("button", { class: "cta", onclick: () => {
        if (!coches.size && !perso.length) { toast("Choisissez au moins un défi."); return; }
        const defis: Defi[] = [
          ...MISSIONS.filter((m) => coches.has(m.titre)).map((m) => ({ titre: m.titre, astuce: m.astuce })),
          ...perso.map((p) => ({ titre: p, perso: true })),
        ];
        const c: Carnet = { id: `c${Date.now()}`, titre, contextes, cree: Date.now(), defis };
        ecrire([...lire(), c]);
        sons.declic();
        ouvrirCarnet(c.id);
      } }, "Créer le carnet")),
  );
}

/* ---------- Le carnet pendant la sortie ---------- */
function ouvrirCarnet(id: string): void {
  const c = trouver(id);
  if (!c) { ouvrirDefis(); return; }
  const basculer = (i: number) => {
    let toutFini = false;
    modifier(id, (x) => {
      const d = x.defis[i];
      d.fait = d.fait ? undefined : Date.now();
      toutFini = x.defis.every((y) => y.fait);
      if (d.fait) sons.declic();
    });
    if (toutFini) { sons.fanfare(); toast("Tous les défis sont réalisés, bravo !"); }
    ouvrirCarnet(id);
  };
  ecran(
    barre(c.titre, ouvrirDefis),
    h("section", { class: "carte" },
      h("p", { class: "petit" }, `${icones(c)} Créé le ${dateCourte(c.cree)}${c.termine ? ` · terminé le ${dateCourte(c.termine)}` : ""}`),
      jauge(c)),
    h("section", { class: "carte" },
      h("ul", { class: "liste-defis" }, c.defis.map((d, i) => h("li", { class: d.fait ? "fait" : "" },
        h("button", { class: "case", "aria-pressed": String(!!d.fait), "aria-label": d.fait ? `Décocher : ${d.titre}` : `Cocher : ${d.titre}`, onclick: () => basculer(i) }, d.fait ? "✓" : ""),
        h("div", {},
          h("span", { class: "defi-titre" }, d.perso ? `✍️ ${d.titre}` : d.titre),
          d.astuce && h("details", {}, h("summary", {}, "Astuce"), h("p", { class: "petit" }, d.astuce)),
          d.fait && h("small", { class: "date-fait" }, `Réalisé le ${dateCourte(d.fait)}`)))))),
    h("button", { class: "secondaire", onclick: () => ajouterDefi(id) }, "＋ Ajouter un défi"),
    c.termine
      ? h("button", { class: "secondaire", onclick: () => { modifier(id, (x) => { x.termine = undefined; }); ouvrirCarnet(id); } }, "Rouvrir ce carnet")
      : h("button", { class: "secondaire", onclick: () => { modifier(id, (x) => { x.termine = Date.now(); }); toast("Carnet rangé dans les sorties terminées."); ouvrirDefis(); } }, "La sortie est finie : ranger le carnet"),
    h("button", { class: "lien-bouton", onclick: () => {
      if (!confirm(`Supprimer le carnet « ${c.titre} » ?`)) return;
      ecrire(lire().filter((x) => x.id !== id));
      ouvrirDefis();
    } }, "Supprimer ce carnet"),
  );
}

function ajouterDefi(id: string): void {
  const c = trouver(id);
  if (!c) return;
  const deja = new Set(c.defis.map((d) => d.titre));
  const proposes = MISSIONS.filter((m) => (m.ctx === "partout" || c.contextes.includes(m.ctx)) && !deja.has(m.titre));
  const saisie = h("input", { type: "text", maxlength: 100, placeholder: "Votre défi" });
  const fermer = modale(
    h("h2", {}, "Ajouter un défi"),
    h("div", { class: "rangee" }, saisie, h("button", { class: "cta", onclick: () => {
      const v = saisie.value.trim();
      if (!v) return;
      modifier(id, (x) => { x.defis.push({ titre: v, perso: true }); });
      fermer(); ouvrirCarnet(id);
    } }, "Ajouter")),
    proposes.length > 0 && h("p", { class: "petit" }, "Ou piochez parmi les défis proposés :"),
    h("ul", { class: "liste-simple" }, proposes.map((m) => h("li", {},
      h("button", { class: "lien-bouton", onclick: () => {
        modifier(id, (x) => { x.defis.push({ titre: m.titre, astuce: m.astuce }); });
        fermer(); ouvrirCarnet(id);
      } }, `＋ ${m.titre}`)))),
    h("button", { class: "secondaire", onclick: () => fermer() }, "Fermer"),
  );
  saisie.focus();
}
