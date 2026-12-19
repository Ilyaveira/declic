type Enfant = Node | string | number | null | undefined | false;
type Attributs = Record<string, string | boolean | number | ((e: Event) => void) | undefined>;

/** Petit utilitaire de création d'éléments, sans innerHTML (tout texte est inséré comme texte). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attributs = {},
  ...enfants: (Enfant | Enfant[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [cle, val] of Object.entries(attrs)) {
    if (val === undefined || val === false) continue;
    if (typeof val === "function") el.addEventListener(cle.replace(/^on/, ""), val);
    else if (val === true) el.setAttribute(cle, "");
    else el.setAttribute(cle, String(val));
  }
  for (const e of enfants.flat()) if (e !== null && e !== undefined && e !== false) el.append(typeof e === "number" ? String(e) : e);
  return el;
}

const app = (): HTMLElement => document.getElementById("app")!;

/** Remplace tout l'écran. */
export function ecran(...enfants: (Enfant | Enfant[])[]): void {
  app().replaceChildren(...enfants.flat().filter((e): e is Node | string => e !== null && e !== undefined && e !== false).map((e) => (typeof e === "number" ? String(e) : e)));
  window.scrollTo(0, 0);
}

/** Lien externe sûr (https uniquement). */
export function lien(url: string, texte: string): HTMLElement {
  if (!url.startsWith("https://")) return h("span", {}, texte);
  return h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, texte);
}

export function toast(texte: string): void {
  const t = h("div", { class: "toast", role: "status" }, texte);
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

/** Petite boîte de dialogue modale ; renvoie une fonction pour la fermer. */
export function modale(...enfants: (Enfant | Enfant[])[]): () => void {
  const fond = h("div", { class: "modale-fond" });
  const boite = h("div", { class: "modale", role: "dialog", "aria-modal": "true" }, ...enfants);
  fond.append(boite);
  const fermer = () => fond.remove();
  fond.addEventListener("click", (e) => { if (e.target === fond) fermer(); });
  document.body.append(fond);
  return fermer;
}
