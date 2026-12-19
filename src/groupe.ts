// Parties à plusieurs, chacun sur son téléphone : salon, Bluff, Il sait ou pas ?, chrono à anecdotes.
import type { CatId, Question } from "./types";
import * as banque from "./banque";
import * as mem from "./memoire";
import * as sons from "./sons";
import * as J from "./jeux";
import { creerSalle, rejoindre, type Salle, type Invite } from "./reseau";
import { CATEGORIES, LETTRES } from "./categories";
import { h, ecran, toast } from "./dom";
import { nav } from "./nav";
import { ouvrirScore } from "./score";
import { enteteCarte, boutonChoix, sansPoint } from "./carte";

let role: "hote" | "invite" | null = null;
let etat: J.Etat | null = null;
let salle: Salle | null = null;
let invite: Invite | null = null;
let tictac: ReturnType<typeof setInterval> | null = null;
let derniere: J.Vue | null = null;
let verrouEcran: { release(): Promise<void> } | null = null;
let codeCourant = "";

const NOM_MODE: Record<J.Mode, string> = { bluff: "Bluff", ilsait: "Il sait ou pas ?" };

/* ---------- Écran d'entrée ---------- */
export function ouvrirGroupe(message = ""): void {
  quitterSansNaviguer();
  const nom = h("input", { type: "text", maxlength: 20, placeholder: "Votre prénom", value: mem.prefs().nom, autocomplete: "given-name" });
  const code = h("input", { type: "text", maxlength: 4, placeholder: "CODE", autocomplete: "off", class: "code-saisie", autocapitalize: "characters" });
  const prenom = (): string | null => {
    const n = nom.value.trim();
    if (!n) { toast("Indiquez d'abord votre prénom."); nom.focus(); return null; }
    mem.changerPrefs({ nom: n });
    return n;
  };
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: () => nav.accueil() }, "← Accueil"), h("h1", {}, "À plusieurs")),
    message && h("div", { class: "alerte" }, message),
    h("section", { class: "carte" }, h("label", { class: "champ" }, "Votre prénom", nom)),
    // Sans mot secret, on peut seulement rejoindre (décision de l'utilisatrice, voir docs/SPEC.md).
    banque.estOuverte() && h("section", { class: "carte" },
      h("h2", {}, "Créer une partie"),
      h("p", { class: "petit" }, "Ce téléphone devient l'hôte : il doit rester allumé, l'appli ouverte, jusqu'à la fin. Il faut du réseau sur tous les téléphones."),
      h("button", { class: "cta", onclick: () => { const n = prenom(); if (n) heberger(n); } }, "Créer une partie")),
    h("section", { class: "carte" },
      h("h2", {}, "Rejoindre une partie"),
      h("div", { class: "rangee" }, code,
        h("button", { class: "cta", onclick: () => {
          const n = prenom();
          const c = code.value.trim().toUpperCase();
          if (!n) return;
          if (!/^[A-Z]{4}$/.test(c)) { toast("Le code fait 4 lettres."); return; }
          entrer(c, n);
        } }, "Rejoindre"))),
    banque.estOuverte() && h("section", { class: "carte" },
      h("h2", {}, "Un seul téléphone ?"),
      h("p", { class: "petit" }, "Pour jouer avec la boîte sans que chacun sorte son portable : la feuille de score compte les points et les 5 catégories de chacun."),
      h("button", { class: "secondaire", onclick: () => ouvrirScore(() => ouvrirGroupe()) }, "📝 Feuille de score")),
    h("section", { class: "carte regles" },
      h("h2", {}, "Les jeux"),
      h("p", {}, h("b", {}, "Bluff : "), "on invente de fausses réponses crédibles, puis chacun vote pour celle qu'il croit vraie. Pas besoin de s'y connaître pour gagner !"),
      h("p", {}, h("b", {}, "Il sait ou pas ? : "), "une personne est sur la sellette, les autres parient sur sa réussite."),
      h("p", {}, "On joue soit ", h("b", {}, "avec les vraies cartes"), " (un lecteur les lit à voix haute), soit ", h("b", {}, "dans l'appli"), " (les questions s'affichent sur les téléphones).")),
  );
}

function attente(texte: string): void {
  ecran(h("section", { class: "carte centre" }, h("p", {}, texte), h("div", { class: "sablier" }, "⏳")),
    h("button", { class: "secondaire", onclick: () => retourGroupe() }, "Annuler"));
}

/* ---------- Hôte ---------- */
function tirer(n: number, cats: CatId[]): Question[] {
  const pool = banque.toutes().filter((q) => !cats.length || cats.includes(q.cat));
  return pool
    .map((q) => ({ q, cle: mem.vueEnGroupe(q.id) + Math.random() * 1000 }))
    .sort((a, b) => a.cle - b.cle)
    .slice(0, n)
    .map((x) => x.q);
}
const ctx: J.Contexte = { tirer, maintenant: () => Date.now() };

async function heberger(nom: string): Promise<void> {
  attente("Création de la partie…");
  try {
    etat = J.nouvelEtat(nom, banque.estOuverte() ? "appli" : "cartes");
    salle = await creerSalle({
      hello: (cid, n) => { if (etat) { J.arrivee(etat, cid, n); diffuser(); } },
      action: (cid, a) => {
        if (!etat) return;
        const notice = J.appliquer(etat, cid, a as J.Action, ctx);
        if (notice) salle?.envoyer(cid, { t: "notice", msg: notice });
        diffuser();
      },
      depart: (cid) => { if (etat) { J.depart(etat, cid); diffuser(); } },
      erreur: (msg) => toast(msg),
    });
    role = "hote";
    tictac = setInterval(() => { if (etat && J.tic(etat, Date.now())) diffuser(); }, 400);
    garderEcranAllume();
    diffuser();
  } catch (e) {
    etat = null;
    ouvrirGroupe((e as Error).message);
  }
}

function diffuser(): void {
  if (!etat || !salle) return;
  const t = Date.now();
  for (const cid of salle.connectes()) salle.envoyer(cid, { t: "vue", v: J.vue(etat, cid, t) });
  afficher(J.vue(etat, J.HOTE, t));
}

function agir(a: J.Action): void {
  if (role === "hote" && etat) {
    const avant = etat.phase;
    const notice = J.appliquer(etat, J.HOTE, a, ctx);
    if (notice) toast(notice);
    if (avant !== "jeu" && etat.phase === "jeu" && etat.reglages.source === "appli") mem.noterVuesGroupe(etat.qs.map((q) => q.id));
    diffuser();
  } else invite?.envoyer(a);
}

/* ---------- Invité ---------- */
/** `auto` : une reconnexion automatique est tentée une fois si la liaison tombe (écran mis en veille…). */
async function entrer(code: string, nom: string, auto = true): Promise<void> {
  attente(`Connexion à la partie ${code}…`);
  codeCourant = code;
  try {
    invite = await rejoindre(code, nom, {
      vue: (v) => afficher(v as J.Vue),
      notice: (msg) => toast(msg),
      perdu: (msg) => {
        invite = null;
        role = null;
        if (auto && msg !== "L'hôte a fermé la partie.") { setTimeout(() => void entrer(code, nom, false), 1500); return; }
        ecran(h("section", { class: "carte centre" }, h("p", {}, msg)),
          h("button", { class: "cta", onclick: () => entrer(code, nom) }, "Se reconnecter"),
          h("button", { class: "secondaire", onclick: () => retourGroupe() }, "Retour"));
      },
    });
    role = "invite";
    garderEcranAllume();
    if (!auto) toast("Reconnecté !");
  } catch (e) {
    retourGroupe((e as Error).message);
  }
}

/** Depuis l'accueil : un invité (sans mot secret) rejoint une partie avec son code. */
export function rejoindrePartie(code: string, nom: string): void {
  mem.changerPrefs({ nom });
  void entrer(code, nom);
}

/* ---------- Sortie ---------- */
/** Après un échec ou un abandon : l'écran « À plusieurs » si les cartes sont ouvertes, sinon l'accueil (où l'invité tape le code). */
function retourGroupe(message = ""): void {
  if (banque.estOuverte()) { ouvrirGroupe(message); return; }
  quitterSansNaviguer();
  nav.accueil(message);
}
function quitterSansNaviguer(): void {
  if (tictac) clearInterval(tictac);
  tictac = null;
  salle?.fermer();
  invite?.fermer();
  salle = null; invite = null; etat = null; role = null; derniere = null;
  fermerAnecdote();
  void verrouEcran?.release().catch(() => {});
  verrouEcran = null;
}
function quitter(): void {
  if (role === "hote" && !confirm("Quitter fermera la partie pour tout le monde. Continuer ?")) return;
  quitterSansNaviguer();
  nav.accueil();
}
async function garderEcranAllume(): Promise<void> {
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (wl) verrouEcran = await wl.request("screen");
  } catch { /* non disponible : tant pis */ }
}

/* ---------- Affichage ---------- */
const nomDe = (v: J.Vue, cid: string | null) => (cid ? v.joueurs.find((j) => j.cid === cid)?.nom ?? "?" : "?");

function afficher(v: J.Vue): void {
  const precedente = derniere;
  derniere = v;
  // Les champs de saisie survivent aux rafraîchissements (les autres joueurs agissent pendant qu'on tape).
  const actif = document.activeElement as HTMLInputElement | null;
  const cleActive = actif?.dataset?.brouillon;
  const brouillons = new Map<string, string>();
  document.querySelectorAll<HTMLInputElement>("[data-brouillon]").forEach((el) => brouillons.set(el.dataset.brouillon!, el.value));

  if (v.phase === "salon") rendreSalon(v);
  else if (v.phase === "fin") rendreFin(v);
  else rendreJeu(v, precedente);

  document.querySelectorAll<HTMLInputElement>("[data-brouillon]").forEach((el) => {
    const b = brouillons.get(el.dataset.brouillon!);
    if (b !== undefined && !el.value) el.value = b;
    if (el.dataset.brouillon === cleActive) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  gererAnecdote(v);
  if (precedente && precedente.phase === "jeu" && v.phase === "jeu" && etapeDe(precedente) !== "resultat" && etapeDe(v) === "resultat") {
    const g = v.joueurs.find((j) => j.cid === v.moi)?.gain ?? 0;
    g > 0 ? sons.juste() : sons.declic();
  }
}
const etapeDe = (v: J.Vue) => v.bluff?.etape ?? v.ilsait?.etape ?? "";

function tableauScores(v: J.Vue, avecGains: boolean): HTMLElement {
  const tries = [...v.joueurs].sort((a, b) => b.score - a.score);
  return h("ul", { class: "scores" }, tries.map((j) => h("li", { class: `${j.cid === v.moi ? "moi" : ""} ${j.enLigne ? "" : "absent"}` },
    h("span", { class: "nom" }, j.nom, j.cid === v.moi ? " (vous)" : "", j.enLigne ? "" : " · hors ligne"),
    j.statut && h("span", { class: "statut" }, j.statut),
    avecGains && j.gain > 0 && h("span", { class: "gain" }, `+${j.gain}`),
    h("span", { class: "score" }, j.score))));
}

/* ---------- Salon ---------- */
function regles(r: J.Reglages): HTMLElement {
  const textes: Record<string, string> = {
    "bluff-appli": "Une question s'affiche, sans ses choix. Chacun invente une fausse réponse crédible, puis tout le monde vote pour celle qu'il croit vraie.",
    "bluff-cartes": "À tour de rôle, un lecteur tire une carte, lit la question à voix haute SANS les choix, et tape la bonne réponse dans l'appli. Les autres inventent un leurre, puis votent. Le lecteur ne joue pas cette manche.",
    "ilsait-appli": "Chacun son tour sur la sellette. Tout le monde voit la question ; les autres parient : saura, ou séchera ? Puis la personne sur la sellette répond.",
    "ilsait-cartes": "Un lecteur lit une carte (question et choix) à la personne sur la sellette. Les autres parient sur leur téléphone, puis elle répond à voix haute et le lecteur valide.",
  };
  const points = r.mode === "bluff"
    ? `Trouver la vraie réponse : +${J.GAINS.trouver}${r.expert ? ` (l'expert : +${J.GAINS.trouverExpert})` : ""}. Chaque joueur piégé par votre leurre : +${J.GAINS.pieger}.`
    : `Sellette : les points de la carte (3, 5 ou 10) si c'est juste, un joker par partie. Pari gagné : +${J.GAINS.pari}.`;
  return h("div", { class: "regles" },
    h("p", {}, textes[`${r.mode}-${r.source}`]), h("p", { class: "petit" }, points),
    r.anecdote > 0 && h("p", { class: "petit" }, `🎙️ Après chaque réponse, n'importe qui peut lancer le chrono à anecdotes : ${r.anecdote} secondes pour raconter, puis gong !`));
}

function segment<T extends string | number>(valeur: T, choix: [T, string][], changer: (v: T) => void, actif: boolean, desactives: T[] = []): HTMLElement {
  return h("div", { class: "segment" }, choix.map(([v, lib]) => h("button", {
    class: v === valeur ? "on" : "", disabled: !actif || desactives.includes(v), onclick: () => changer(v),
  }, lib)));
}

function rendreSalon(v: J.Vue): void {
  const r = v.reglages;
  const moi = v.joueurs.find((j) => j.cid === v.moi);
  const changer = (p: Partial<J.Reglages>) => agir({ t: "reglages", r: p });
  const presents = v.joueurs.filter((j) => j.enLigne).length;
  const catsDispo = CATEGORIES.filter((c) => banque.toutes().some((q) => q.cat === c.id));
  const nom = h("input", { type: "text", maxlength: 20, value: moi?.nom ?? "", "data-brouillon": "nom" });

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: quitter }, "✕ Quitter"), h("h1", {}, "Salon")),
    h("section", { class: "carte centre" },
      h("p", { class: "petit" }, "Code de la partie"),
      h("p", { class: "code-salle" }, v.hote ? salle?.code ?? "" : codeAffiche()),
      h("p", { class: "petit" }, "Les autres : Déclic › À plusieurs › Rejoindre, puis ce code.")),
    h("section", { class: "carte" },
      h("h2", {}, `Joueurs (${presents})`),
      h("ul", { class: "scores" }, v.joueurs.map((j) => h("li", { class: `${j.cid === v.moi ? "moi" : ""} ${j.enLigne ? "" : "absent"}` },
        h("span", { class: "nom" }, j.cid === J.HOTE ? "👑 " : "", j.nom, j.cid === v.moi ? " (vous)" : "", j.enLigne ? "" : " · hors ligne"),
        v.hote && !j.enLigne && h("button", { class: "petit-bouton", onclick: () => agir({ t: "retirer", cid: j.cid }) }, "Retirer")))),
      h("div", { class: "rangee" }, nom, h("button", { class: "secondaire", onclick: () => { mem.changerPrefs({ nom: nom.value.trim() }); agir({ t: "nom", nom: nom.value }); } }, "Renommer"))),
    h("section", { class: "carte" },
      h("h2", {}, v.hote ? "Réglages" : "Réglages (choisis par l'hôte)"),
      h("div", { class: "reglage" }, h("span", {}, "Jeu"), segment(r.mode, [["bluff", "Bluff"], ["ilsait", "Il sait ou pas ?"]], (x) => changer({ mode: x }), v.hote)),
      h("div", { class: "reglage" }, h("span", {}, "Questions"), segment(r.source, [["cartes", "Avec les cartes"], ["appli", "Dans l'appli"]], (x) => changer({ source: x }), v.hote, v.hote && !banque.estOuverte() ? ["appli"] : [])),
      v.hote && !banque.estOuverte() && h("p", { class: "petit" }, "« Dans l'appli » demande d'avoir déverrouillé les cartes sur ce téléphone."),
      h("div", { class: "reglage" }, h("span", {}, "Manches"), segment(r.nb, [[5, "5"], [10, "10"], [15, "15"], [20, "20"]], (x) => changer({ nb: x }), v.hote)),
      r.source === "appli" && v.hote && h("div", { class: "reglage" }, h("span", {}, "Catégories"),
        h("div", { class: "puces" }, catsDispo.map((c) => h("button", {
          class: `puce ${r.cats.includes(c.id) ? "on" : ""}`,
          onclick: () => changer({ cats: r.cats.includes(c.id) ? r.cats.filter((x) => x !== c.id) : [...r.cats, c.id] }),
        }, `${c.icone} ${c.court}`))), h("small", { class: "petit" }, r.cats.length ? "" : "Aucune cochée = toutes")),
      r.mode === "bluff" && r.source === "appli" && h("label", { class: "coche" },
        h("input", { type: "checkbox", checked: r.leurresMaison, disabled: !v.hote, onchange: (e: Event) => changer({ leurresMaison: (e.target as HTMLInputElement).checked }) }),
        " Ajouter aussi les faux choix de la carte"),
      r.mode === "bluff" && h("div", { class: "reglage" }, h("span", {}, "Handicap expert"),
        h("select", { disabled: !v.hote, onchange: (e: Event) => changer({ expert: (e.target as HTMLSelectElement).value }) },
          h("option", { value: "", selected: r.expert === "" }, "Personne"),
          v.joueurs.map((j) => h("option", { value: j.cid, selected: r.expert === j.cid }, j.nom)))),
      r.mode === "ilsait" && h("div", { class: "reglage" }, h("span", {}, "Sur la sellette"),
        h("select", { disabled: !v.hote, onchange: (e: Event) => changer({ sellette: (e.target as HTMLSelectElement).value }) },
          h("option", { value: "tour", selected: r.sellette === "tour" }, "Chacun son tour"),
          v.joueurs.map((j) => h("option", { value: j.cid, selected: r.sellette === j.cid }, `Toujours ${j.nom}`)))),
      h("div", { class: "reglage" }, h("span", {}, "Chrono à anecdotes"), segment(r.anecdote, [[0, "Non"], [30, "30 s"], [45, "45 s"], [60, "60 s"]], (x) => changer({ anecdote: x }), v.hote)),
      regles(r)),
    v.message && h("div", { class: "alerte" }, v.message),
    v.hote
      ? h("button", { class: "cta", disabled: presents < v.minimum, onclick: () => agir({ t: "demarrer" }) },
        presents < v.minimum ? `En attente de joueurs (${presents}/${v.minimum} minimum)` : "▶ Lancer la partie")
      : h("p", { class: "info centre" }, `En attente du lancement par ${nomDe(v, J.HOTE)}…`),
  );
}
/** Le code affiché aux invités est celui qu'ils ont tapé. */
const codeAffiche = () => codeCourant;

/* ---------- Jeu ---------- */
function rendreJeu(v: J.Vue, _precedente: J.Vue | null): void {
  const corps = v.bluff ? corpsBluff(v) : corpsIlSait(v);
  const res = etapeDe(v) === "resultat";
  const peutSuivre = v.hote || (v.bluff?.jeSuisLecteur ?? v.ilsait?.jeSuisLecteur ?? false);
  const enAttente = !res && v.hote;
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: quitter }, "✕"),
      h("span", { class: "progression" }, `${NOM_MODE[v.reglages.mode]} · manche ${v.numero}/${v.total}`)),
    corps,
    res && h("div", { class: "actions" },
      v.reglages.anecdote > 0 && !v.anecdote && h("button", { class: "secondaire", onclick: () => agir({ t: "anecdote" }) }, `🎙️ Anecdote (${v.reglages.anecdote} s)`),
      peutSuivre ? h("button", { class: "cta", onclick: () => agir({ t: "suivante" }) }, v.numero >= v.total ? "Voir le classement →" : "Manche suivante →")
        : h("p", { class: "petit" }, `${nomDe(v, J.HOTE)} lance la manche suivante.`)),
    h("section", { class: "carte" }, h("h2", {}, "Scores"), tableauScores(v, res)),
    enAttente && h("button", { class: "lien-bouton", onclick: () => agir({ t: "passer" }) }, "Ne plus attendre les retardataires →"),
    v.message && h("div", { class: "alerte" }, v.message),
  );
}

function carteAppli(v: J.Vue, avecChoix: boolean): HTMLElement | null {
  const q = v.question;
  if (!q || !q.cat || !q.q) return null;
  const choix = avecChoix && q.choix ? h("div", { class: "choix-liste" }, q.choix.map((t, n) => boutonChoix(n, t, {
    disabled: true, class: `choix ${q.bonne === n ? "bon" : ""}`,
  }))) : null;
  return h("article", { class: "carte jeu" }, enteteCarte({ cat: q.cat, points: q.points as 3 | 5 | 10, q: q.q, image: q.image }, v.reglages.mode === "bluff"), choix);
}

function champ(cle: string, placeholder: string, valider: (t: string) => void, libelle: string): HTMLElement {
  const input = h("input", { type: "text", maxlength: 80, placeholder, "data-brouillon": cle, enterkeyhint: "send" });
  const envoyer = () => { const t = input.value.trim(); if (t) { valider(t); input.value = ""; input.blur(); } };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") envoyer(); });
  return h("div", { class: "rangee" }, input, h("button", { class: "cta", onclick: envoyer }, libelle));
}

function corpsBluff(v: J.Vue): HTMLElement[] {
  const b = v.bluff!;
  const cartes = v.reglages.source === "cartes";
  const lecteur = nomDe(v, b.lecteur);
  const out: (HTMLElement | null)[] = [];
  if (b.etape === "ecrire") {
    out.push(carteAppli(v, false));
    if (cartes && b.jeSuisLecteur) {
      out.push(h("section", { class: "carte consigne" },
        h("p", {}, "📖 ", h("b", {}, "C'est vous le lecteur."), " Tirez une carte, annoncez la catégorie et lisez la question à voix haute, ", h("b", {}, "sans les choix"), ". Puis tapez la bonne réponse (la lettre entourée)."),
        b.vrai ? h("p", { class: "verdict ok" }, `✓ Réponse enregistrée : ${b.vrai}`) : null,
        champ("vrai", "La bonne réponse, telle que sur la carte", (t) => agir({ t: "vrai", texte: t }), b.vrai ? "Corriger" : "Valider")));
    } else {
      out.push(h("section", { class: "carte consigne" },
        cartes && h("p", {}, `📖 ${lecteur} lit une carte. Écoutez bien la question…`),
        h("p", {}, "✍️ Inventez une ", h("b", {}, "fausse réponse crédible"), " pour piéger les autres."),
        b.monLeurre ? h("p", { class: "verdict ok" }, `✓ Votre leurre : ${b.monLeurre}`) : null,
        champ("leurre", "Votre leurre", (t) => agir({ t: "leurre", texte: t }), b.monLeurre ? "Changer" : "Valider"),
        cartes && !b.vraiSaisi && h("p", { class: "petit" }, `En attente de la réponse de ${lecteur}…`)));
    }
  } else if (b.etape === "voter") {
    out.push(carteAppli(v, false));
    if (b.jeVote) {
      out.push(h("section", { class: "carte" },
        h("h2", {}, "Quelle est la vraie réponse ?"),
        h("div", { class: "choix-liste" }, b.options.map((o) => h("button", {
          class: `choix ${b.monVote === o.id ? "vote" : ""}`, disabled: o.aMoi,
          onclick: () => agir({ t: "vote", id: o.id }),
        }, o.texte, o.aMoi ? h("small", {}, " (votre leurre)") : null))),
        b.monVote && h("p", { class: "petit" }, "Vote enregistré, vous pouvez encore changer d'avis.")));
    } else {
      out.push(h("section", { class: "carte consigne" },
        b.jaiTrouve ? h("p", { class: "verdict ok" }, "🎯 Votre « leurre » était la bonne réponse ! Les points sont pour vous.") : h("p", {}, "📖 Vous êtes le lecteur de cette manche."),
        h("p", {}, "Les autres votent…"),
        h("ul", { class: "options-lues" }, b.options.map((o) => h("li", {}, o.texte)))));
    }
  } else {
    out.push(carteAppli(v, true));
    out.push(h("section", { class: "carte" },
      h("h2", {}, "Résultat"),
      h("ul", { class: "revelation" }, b.options.map((o) => h("li", { class: o.vrai ? "vrai" : "" },
        h("div", { class: "rev-texte" }, o.vrai ? "✓ " : "", o.texte),
        h("div", { class: "petit" },
          o.vrai ? "La vraie réponse" : o.maison ? "Faux choix de la carte" : `Leurre de ${(o.auteurs ?? []).map((c) => nomDe(v, c)).join(" et ")}`,
          (o.votants ?? []).length ? ` · choisi par ${(o.votants ?? []).map((c) => nomDe(v, c)).join(", ")}` : " · personne")))),
      b.trouveurs.length > 0 && h("p", { class: "petit" }, `🎯 Trouvée en écrivant : ${b.trouveurs.map((c) => nomDe(v, c)).join(", ")}.`)));
  }
  return out.filter((x): x is HTMLElement => !!x);
}

function corpsIlSait(v: J.Vue): HTMLElement[] {
  const s = v.ilsait!;
  const cartes = v.reglages.source === "cartes";
  const sel = nomDe(v, s.sellette);
  const lecteur = nomDe(v, s.lecteur);
  const out: (HTMLElement | null)[] = [];
  const selecteurPoints = () => h("div", { class: "reglage" }, h("span", {}, "Valeur de la carte"),
    segment(s.points, [[3, "3 pts"], [5, "5 pts"], [10, "10 pts"]], (p) => agir({ t: "points", p }), true));
  const q = v.question;

  if (s.etape !== "resultat") {
    if (!cartes && q) {
      // Choix cliquables seulement pour la sellette, au moment de répondre.
      const actif = s.jeSuisSellette && s.etape === "repondre";
      out.push(h("article", { class: "carte jeu" }, enteteCarte({ cat: q.cat!, points: q.points as 3 | 5 | 10, q: q.q!, image: q.image }),
        h("div", { class: "choix-liste" }, (q.choix ?? []).map((t, n) => boutonChoix(n, t, {
          disabled: !actif || s.masque === n, class: `choix ${s.masque === n ? "masque" : ""}`,
          onclick: () => agir({ t: "reponse", i: n }),
        })))));
    }
    if (s.jeSuisSellette) {
      out.push(h("section", { class: "carte consigne sellette" },
        h("p", {}, "🔥 ", h("b", {}, "Vous êtes sur la sellette !")),
        s.etape === "parier"
          ? h("p", {}, cartes ? `${lecteur} va vous lire une carte. ` : "", `Les autres parient… pour l'instant, ${s.compte.sait} pensent que vous savez, ${s.compte.seche} que vous séchez.`)
          : h("p", {}, `${s.compte.sait} pensent que vous savez, ${s.compte.seche} que vous séchez. `, cartes ? "Répondez à voix haute !" : "À vous de répondre !"),
        s.etape === "repondre" && s.jokerDispo && h("button", { class: "secondaire", onclick: () => agir({ t: "joker" }) },
          cartes ? "🃏 Joker : le lecteur élimine une mauvaise réponse" : "🃏 Joker 50/50"),
        s.joker && h("p", { class: "petit" }, cartes ? `🃏 Joker joué : ${lecteur} élimine une mauvaise réponse.` : "🃏 Joker joué : une mauvaise réponse est éliminée.")));
    } else {
      const consigne: (HTMLElement | string | null)[] = [];
      if (cartes && s.jeSuisLecteur) {
        consigne.push(h("p", {}, "📖 ", h("b", {}, "C'est vous le lecteur."), ` Tirez une carte et lisez la question ET les choix à ${sel}. Gardez la réponse pour vous !`));
        consigne.push(selecteurPoints());
        if (s.joker) consigne.push(h("p", { class: "alerte" }, `🃏 ${sel} joue son joker : éliminez une mauvaise réponse à voix haute.`));
      } else if (cartes) consigne.push(h("p", {}, `📖 ${lecteur} lit une carte à ${sel}.`));
      if (s.etape === "parier") {
        consigne.push(h("h2", {}, `${sel} va-t-il·elle trouver ?`));
        consigne.push(h("div", { class: "rangee paris" },
          h("button", { class: `pari ${s.monPari === true ? "on" : ""}`, onclick: () => agir({ t: "pari", sait: true }) }, "👍 Sait"),
          h("button", { class: `pari ${s.monPari === false ? "on" : ""}`, onclick: () => agir({ t: "pari", sait: false }) }, "😅 Sèche")));
        consigne.push(h("p", { class: "petit" }, `Pari gagné : +${J.GAINS.pari}. Vous pouvez changer d'avis tant que tout le monde n'a pas parié.`));
      } else {
        consigne.push(h("p", {}, `🤔 ${sel} réfléchit… Votre pari : `, h("b", {}, s.monPari === null ? "aucun" : s.monPari ? "sait" : "sèche")));
        if (cartes && s.jeSuisLecteur) consigne.push(h("div", { class: "rangee paris" },
          h("button", { class: "pari ok", onclick: () => agir({ t: "verdict", juste: true }) }, "✓ Juste"),
          h("button", { class: "pari ko", onclick: () => agir({ t: "verdict", juste: false }) }, "✗ Faux")));
      }
      out.push(h("section", { class: "carte consigne" }, ...consigne));
    }
  } else {
    if (!cartes && q) {
      out.push(h("article", { class: "carte jeu" }, enteteCarte({ cat: q.cat!, points: q.points as 3 | 5 | 10, q: q.q!, image: q.image }),
        h("div", { class: "choix-liste" }, (q.choix ?? []).map((t, n) => boutonChoix(n, t, {
          disabled: true, class: `choix ${q.bonne === n ? "bon" : s.reponse === n ? "mauvais" : ""}`,
        })))));
    }
    out.push(h("section", { class: "carte" },
      h("p", { class: s.juste ? "verdict ok" : "verdict ko" }, s.juste ? `✓ ${sel} a trouvé ! +${s.points}` : `✗ ${sel} a séché${!cartes && q && q.bonne !== null ? ` : c'était ${LETTRES[q.bonne]}. ${sansPoint(q.choix![q.bonne])}` : ""}.`),
      h("ul", { class: "revelation" }, (s.paris ?? []).map((p) => h("li", { class: p.sait === s.juste ? "vrai" : "" },
        h("div", { class: "rev-texte" }, `${nomDe(v, p.cid)} pariait « ${p.sait ? "sait" : "sèche"} »`),
        h("div", { class: "petit" }, p.sait === s.juste ? `gagné : +${J.GAINS.pari}` : "perdu"))))));
  }
  return out.filter((x): x is HTMLElement => !!x);
}

/* ---------- Fin ---------- */
function rendreFin(v: J.Vue): void {
  const tries = [...v.joueurs].sort((a, b) => b.score - a.score);
  const medaille = (k: number) => ["🥇", "🥈", "🥉"][k] ?? `${k + 1}.`;
  sons.fanfare();
  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: quitter }, "✕ Quitter"), h("h1", {}, "Classement")),
    h("section", { class: "carte" }, h("ol", { class: "podium" }, tries.map((j, k) => h("li", { class: j.cid === v.moi ? "moi" : "" },
      h("span", {}, medaille(k)), h("span", { class: "nom" }, j.nom), h("span", { class: "score" }, `${j.score} pts`))))),
    v.hote
      ? [h("button", { class: "cta", onclick: () => agir({ t: "demarrer" }) }, "Rejouer avec les mêmes réglages"),
        h("button", { class: "secondaire", onclick: () => agir({ t: "salon" }) }, "Changer les réglages")]
      : h("p", { class: "info centre" }, `${nomDe(v, J.HOTE)} peut relancer une partie.`),
  );
}

/* ---------- Chrono à anecdotes ---------- */
let anecdoteCle = "";
let anecdoteFin = 0;
let anecdoteTimer: ReturnType<typeof setInterval> | null = null;
let anecdoteEl: HTMLElement | null = null;

function fermerAnecdote(): void {
  if (anecdoteTimer) clearInterval(anecdoteTimer);
  anecdoteTimer = null;
  anecdoteEl?.remove();
  anecdoteEl = null;
  anecdoteCle = "";
}

function gererAnecdote(v: J.Vue): void {
  const a = v.anecdote;
  if (!a) {
    if (anecdoteEl && anecdoteFin > Date.now() + 500) fermerAnecdote(); // arrêtée avant la fin
    else if (anecdoteEl && !anecdoteTimer) fermerAnecdote();
    return;
  }
  const cle = `${a.cid}-${v.numero}`;
  if (cle === anecdoteCle) return;
  fermerAnecdote();
  anecdoteCle = cle;
  anecdoteFin = Date.now() + a.restantMs;
  const total = v.reglages.anecdote;
  const chiffre = h("div", { class: "anecdote-chiffre" }, String(Math.ceil(a.restantMs / 1000)));
  const anneau = h("div", { class: "anecdote-anneau" }, chiffre);
  const peutArreter = a.cid === v.moi || v.hote;
  anecdoteEl = h("div", { class: "anecdote", role: "timer" },
    h("p", {}, "🎙️ ", h("b", {}, a.cid === v.moi ? "À vous de raconter !" : `${a.nom} raconte…`)),
    anneau,
    peutArreter && h("button", { class: "secondaire", onclick: () => agir({ t: "anecdoteFin" }) }, a.cid === v.moi ? "J'ai fini" : "Arrêter"));
  document.body.append(anecdoteEl);
  let dernierBip = -1;
  anecdoteTimer = setInterval(() => {
    const reste = Math.max(0, anecdoteFin - Date.now());
    const sec = Math.ceil(reste / 1000);
    chiffre.textContent = String(sec);
    anneau.style.setProperty("--part", String(reste / (total * 1000)));
    if (sec <= 5 && sec > 0 && sec !== dernierBip) { dernierBip = sec; sons.bip(); }
    if (reste <= 0) {
      if (anecdoteTimer) clearInterval(anecdoteTimer);
      anecdoteTimer = null;
      sons.gong();
      chiffre.textContent = "🔔";
      anecdoteEl?.classList.add("fini");
      setTimeout(() => { if (anecdoteCle === cle) fermerAnecdote(); }, 1800);
    }
  }, 200);
}
