// Règles de la banque de questions (en clair). Utilisé par chiffrer.mjs avant tout chiffrement.
// Préfixe d'id → catégorie. Les 5 premières viennent de la boîte, les 4 suivantes sont propres à Déclic.
export const CATS = {
  his: "histoire", cel: "celebres", mat: "materiel", pro: "profession", uni: "univers",
  tec: "technique", cmp: "composition", lab: "labo",
  img: "images", pei: "peinture", soc: "societe", jus: "justice", ia: "ia",
  vel: "velo", cui: "cuisine",
};
const DE_LA_BOITE = ["histoire", "celebres", "materiel", "profession", "univers"];

export function validerBanque(banque) {
  const erreurs = [];
  if (!banque || !Array.isArray(banque.questions)) return ["Fichier invalide : tableau « questions » absent."];
  const vus = new Set();
  for (const [n, q] of banque.questions.entries()) {
    const ou = q && q.id ? q.id : `#${n + 1}`;
    const err = (m) => erreurs.push(`${ou} : ${m}`);
    if (!q || typeof q !== "object") { err("pas un objet"); continue; }
    const m = /^(his|cel|mat|pro|uni|tec|cmp|lab|img|pei|soc|jus|ia|vel|cui)-\d{3}$/.exec(q.id ?? "");
    if (!m) err("id attendu sous la forme <préfixe>-001 (voir CATS)");
    else if (CATS[m[1]] !== q.cat) err(`cat « ${q.cat} » incohérente avec le préfixe de l'id (${CATS[m[1]]})`);
    if (vus.has(q.id)) err("id en double");
    vus.add(q.id);
    if (!Object.values(CATS).includes(q.cat)) err(`catégorie inconnue « ${q.cat} »`);
    if (typeof q.q !== "string" || !q.q.trim()) err("question vide");
    if (!Array.isArray(q.choix) || q.choix.length !== 3 || q.choix.some((c) => typeof c !== "string" || !c.trim()))
      err("il faut exactement 3 choix non vides");
    if (![0, 1, 2].includes(q.bonne)) err("bonne doit valoir 0 (A), 1 (B) ou 2 (C)");
    if (![3, 5, 10].includes(q.points)) err("points doit valoir 3, 5 ou 10");
    const origine = q.origine ?? "boite";
    if (!["boite", "declic"].includes(origine)) err("origine doit valoir « boite » ou « declic »");
    if (origine === "boite" && !DE_LA_BOITE.includes(q.cat)) err("une question de la boîte ne peut pas être dans une catégorie Déclic");
    if (origine === "declic" && !q.complement) err("une question écrite pour Déclic doit avoir un complément sourcé");
    if (q.image !== undefined) {
      const i = q.image;
      if (typeof i.url !== "string" || !i.url.startsWith("https://upload.wikimedia.org/")) err("image : seules les images de Wikimedia Commons sont acceptées");
      if (typeof i.page !== "string" || !i.page.startsWith("https://commons.wikimedia.org/")) err("image : lien vers la page Commons manquant");
      if (typeof i.credit !== "string" || !i.credit.trim()) err("image : crédit manquant");
      if (!["domaine public", "CC0", "CC BY", "CC BY-SA"].includes(i.licence)) err(`image : licence « ${i.licence} » non admise (domaine public, CC0, CC BY, CC BY-SA)`);
    }
    if (q.complement !== undefined) {
      const c = q.complement;
      if (typeof c.texte !== "string" || !c.texte.trim()) err("complément : texte vide");
      if (!Array.isArray(c.sources) || c.sources.length === 0) err("complément : au moins une source (jamais de complément sans source)");
      else for (const s of c.sources) {
        if (typeof s.titre !== "string" || !s.titre.trim()) err("complément : source sans titre");
        if (typeof s.url !== "string" || !s.url.startsWith("https://")) err(`complément : URL non https « ${s.url} »`);
      }
      if (!["page", "extrait"].includes(c.verification)) err("complément : verification doit valoir « page » ou « extrait »");
    }
  }
  return erreurs;
}

// Même normalisation que dans l'app (src/banque.ts) : majuscules, espaces et accents composés sans effet.
export const normaliserPhrase = (p) => p.normalize("NFC").trim().toLowerCase();
