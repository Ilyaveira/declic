// Statistiques du solo : progression par catégorie, par difficulté, dans le temps, points faibles.
import * as banque from "./banque";
import * as mem from "./memoire";
import { CATEGORIES, categorie } from "./categories";
import { h, ecran } from "./dom";

const pct = (n: number, d: number) => (d ? Math.round((100 * n) / d) : null);
const txtPct = (v: number | null) => (v === null ? "—" : `${v} %`);
const cleJour = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export function ouvrirStats(retour: () => void): void {
  const qs = mem.jouables(banque.toutes());
  const ids = new Set(qs.map((q) => q.id));
  const journal = mem.journal().filter((r) => ids.has(r.id));
  const justes = journal.filter((r) => r.juste).length;
  const vues = qs.filter((q) => mem.suivi(q.id)).length;
  const maitrisees = qs.filter((q) => (mem.suivi(q.id)?.boite ?? 0) >= mem.BOITE_MAITRISE).length;

  // Série : jours consécutifs avec au moins une réponse, jusqu'à aujourd'hui (ou hier).
  const jours = new Set(mem.journal().map((r) => cleJour(Date.parse(r.date))));
  let serie = 0;
  let t = Date.now();
  if (!jours.has(cleJour(t))) t -= 86_400_000;
  while (jours.has(cleJour(t))) { serie++; t -= 86_400_000; }

  ecran(
    h("header", { class: "barre" }, h("button", { class: "retour", onclick: retour }, "← Retour"), h("h1", {}, "Statistiques")),
    h("section", { class: "carte" },
      h("div", { class: "chiffres" },
        h("div", {}, h("strong", {}, `${vues}/${qs.length}`), h("span", {}, "questions vues")),
        h("div", {}, h("strong", {}, txtPct(pct(justes, journal.length))), h("span", {}, "de réussite")),
        h("div", {}, h("strong", {}, maitrisees), h("span", {}, "maîtrisées")),
        h("div", {}, h("strong", {}, serie), h("span", {}, serie > 1 ? "jours d'affilée" : "jour d'affilée"))),
      h("p", { class: "petit" }, `Maîtrisée = réussie au moins ${mem.BOITE_MAITRISE - 1} fois de suite, à intervalles croissants (méthode de Leitner).`)),
    blocCategories(qs, journal),
    blocDifficulte(qs, journal),
    blocJours(journal),
    blocPointsFaibles(journal),
  );
}

function blocCategories(qs: ReturnType<typeof mem.jouables>, journal: mem.Reponse[]): HTMLElement {
  const catDe = new Map(qs.map((q) => [q.id, q.cat]));
  const lignes = CATEGORIES.filter((c) => mem.prefs().catsSolo.includes(c.id) && qs.some((q) => q.cat === c.id)).map((c) => {
    const dansCat = qs.filter((q) => q.cat === c.id);
    const nMait = dansCat.filter((q) => (mem.suivi(q.id)?.boite ?? 0) >= mem.BOITE_MAITRISE).length;
    const nVues = dansCat.filter((q) => mem.suivi(q.id)).length;
    const rep = journal.filter((r) => catDe.get(r.id) === c.id);
    const reussite = pct(rep.filter((r) => r.juste).length, rep.length);
    const total = dansCat.length || 1;
    return h("div", { class: "ligne-stat" },
      h("div", { class: "ligne-titre" }, h("span", {}, `${c.icone} ${c.court}`), h("span", { class: "petit" }, `${txtPct(reussite)} de réussite`)),
      h("div", { class: "barre-seg", title: `${nMait} maîtrisées, ${nVues - nMait} en cours, ${dansCat.length - nVues} jamais vues` },
        h("span", { class: "seg-mait", style: `width:${(100 * nMait) / total}%` }),
        h("span", { class: "seg-cours", style: `width:${(100 * (nVues - nMait)) / total}%` })),
      h("div", { class: "petit" }, dansCat.length ? `${nMait} maîtrisées · ${nVues - nMait} en cours · ${dansCat.length - nVues} jamais vues` : "Pas encore de questions"));
  });
  return h("section", { class: "carte" },
    h("h2", {}, "Par catégorie"),
    h("div", { class: "legende" }, h("span", { class: "pastille seg-mait" }), "maîtrisées", h("span", { class: "pastille seg-cours" }), "en cours", h("span", { class: "pastille seg-vide" }), "jamais vues"),
    lignes);
}

function blocDifficulte(qs: ReturnType<typeof mem.jouables>, journal: mem.Reponse[]): HTMLElement {
  const pts = new Map(qs.map((q) => [q.id, q.points]));
  const niveaux: [number, string][] = [[3, "3 points (facile)"], [5, "5 points (moyen)"], [10, "10 points (difficile)"]];
  return h("section", { class: "carte" },
    h("h2", {}, "Par difficulté"),
    niveaux.map(([p, nom]) => {
      const rep = journal.filter((r) => pts.get(r.id) === p);
      const v = pct(rep.filter((r) => r.juste).length, rep.length);
      return h("div", { class: "ligne-stat" },
        h("div", { class: "ligne-titre" }, h("span", {}, nom), h("span", {}, `${txtPct(v)}`, h("small", { class: "petit" }, ` (${rep.length} réponses)`))),
        h("div", { class: "barre-seg" }, h("span", { class: "seg-mait", style: `width:${v ?? 0}%` })));
    }));
}

/** Barres empilées sur 30 jours : réponses justes et ratées par jour. Touchez une barre pour le détail. */
function blocJours(journal: mem.Reponse[]): HTMLElement {
  const N = 30;
  const aujourdhui = new Date(); aujourdhui.setHours(12, 0, 0, 0);
  const jours = Array.from({ length: N }, (_, k) => {
    const t = aujourdhui.getTime() - (N - 1 - k) * 86_400_000;
    return { cle: cleJour(t), t, ok: 0, ko: 0 };
  });
  const index = new Map(jours.map((j) => [j.cle, j]));
  for (const r of journal) { const j = index.get(cleJour(Date.parse(r.date))); if (j) r.juste ? j.ok++ : j.ko++; }
  const max = Math.max(1, ...jours.map((j) => j.ok + j.ko));
  const W = 300, H = 120, pas = W / N, larg = pas - 2;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H + 16}`);
  svg.setAttribute("class", "graphe");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Réponses justes et ratées par jour, sur 30 jours");
  const detail = h("p", { class: "petit detail-jour" }, "Touchez une barre pour voir le détail du jour.");
  const rect = (x: number, y: number, w: number, hh: number, cls: string) => {
    const r = document.createElementNS(ns, "rect");
    r.setAttribute("x", String(x)); r.setAttribute("y", String(y)); r.setAttribute("width", String(w)); r.setAttribute("height", String(Math.max(0, hh)));
    r.setAttribute("rx", "1.5"); r.setAttribute("class", cls);
    return r;
  };
  // Ligne de base
  const base = document.createElementNS(ns, "line");
  base.setAttribute("x1", "0"); base.setAttribute("x2", String(W)); base.setAttribute("y1", String(H)); base.setAttribute("y2", String(H)); base.setAttribute("class", "axe");
  svg.append(base);
  jours.forEach((j, k) => {
    const x = k * pas + 1;
    const hOk = (j.ok / max) * (H - 4), hKo = (j.ko / max) * (H - 4);
    const g = document.createElementNS(ns, "g");
    if (j.ok) g.append(rect(x, H - hOk, larg, hOk, "barre-ok"));
    if (j.ko) g.append(rect(x, H - hOk - hKo - (j.ok ? 1.5 : 0), larg, hKo, "barre-ko"));
    const cible = rect(k * pas, 0, pas, H, "cible");
    const date = new Date(j.t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
    cible.addEventListener("click", () => { detail.textContent = j.ok + j.ko ? `${date} : ${j.ok} justes, ${j.ko} ratées (${pct(j.ok, j.ok + j.ko)} %)` : `${date} : pas de jeu`; });
    g.append(cible);
    svg.append(g);
  });
  for (const [k, lib] of [[0, "il y a 30 j"], [N - 1, "aujourd'hui"]] as const) {
    const tx = document.createElementNS(ns, "text");
    tx.setAttribute("x", String(k === 0 ? 0 : W)); tx.setAttribute("y", String(H + 13)); tx.setAttribute("text-anchor", k === 0 ? "start" : "end"); tx.setAttribute("class", "graduation");
    tx.textContent = lib;
    svg.append(tx);
  }
  const total = jours.reduce((s, j) => s + j.ok + j.ko, 0);
  return h("section", { class: "carte" },
    h("h2", {}, "Les 30 derniers jours"),
    h("div", { class: "legende" }, h("span", { class: "pastille barre-ok" }), "justes", h("span", { class: "pastille barre-ko" }), "ratées", h("span", { class: "petit" }, ` · ${total} réponses`)),
    svg, detail,
    h("details", {}, h("summary", {}, "Voir en tableau"),
      h("table", { class: "tableau" }, h("thead", {}, h("tr", {}, h("th", {}, "Jour"), h("th", {}, "Justes"), h("th", {}, "Ratées"))),
        h("tbody", {}, jours.filter((j) => j.ok + j.ko).reverse().map((j) => h("tr", {},
          h("td", {}, new Date(j.t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })), h("td", {}, j.ok), h("td", {}, j.ko)))))));
}

function blocPointsFaibles(journal: mem.Reponse[]): HTMLElement {
  const rates = new Map<string, number>();
  for (const r of journal) if (!r.juste) rates.set(r.id, (rates.get(r.id) ?? 0) + 1);
  const top = [...rates.entries()]
    .filter(([id]) => (mem.suivi(id)?.boite ?? 0) < mem.BOITE_MAITRISE)
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, n]) => ({ q: banque.trouver(id), n }))
    .filter((x) => x.q);
  return h("section", { class: "carte" },
    h("h2", {}, "Points faibles"),
    top.length
      ? h("ul", { class: "bilan-liste" }, top.map(({ q, n }) => h("li", { class: "ko" }, h("span", {}, `✗ ${n}`), " ", `${categorie(q!.cat).icone} ${q!.q}`)))
      : h("p", { class: "petit" }, "Aucune question ratée à retravailler pour l'instant."),
    top.length > 0 && h("p", { class: "petit" }, "Elles reviennent en priorité dans les sessions du jour."));
}
