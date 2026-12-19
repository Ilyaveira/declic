// Chiffre la banque en clair (dépôt privé) vers public/cartes.enc.json (dépôt public).
// Usage : DECLIC_PHRASE="mot secret" node scripts/chiffrer.mjs ../declic-cartes/cartes.json ../declic-cartes/declic/*.json
// Plusieurs fichiers possibles : leurs questions sont fusionnées puis validées ensemble (ids uniques).
// AES-GCM 256 bits, clé dérivée du mot secret par PBKDF2-SHA-256.
import { readFileSync, writeFileSync } from "node:fs";
import { validerBanque, normaliserPhrase } from "./banque-regles.mjs";

const ITERATIONS = 300_000;
const chemins = process.argv.slice(2);
const phrase = process.env.DECLIC_PHRASE;
if (!chemins.length || !phrase) {
  console.error('Usage : DECLIC_PHRASE="mot secret" node scripts/chiffrer.mjs cartes.json [declic/*.json…]');
  process.exit(1);
}
const fichiers = chemins.map((c) => JSON.parse(readFileSync(c, "utf8")));
const banque = { version: Math.max(...fichiers.map((f) => f.version ?? 1)), questions: fichiers.flatMap((f) => f.questions ?? []) };
const erreurs = validerBanque(banque);
if (erreurs.length) {
  console.error(`✗ ${erreurs.length} erreur(s) dans la banque :\n- ` + erreurs.join("\n- "));
  process.exit(1);
}
// On ne garde que ce dont l'app a besoin (les notes de transcription restent dans le dépôt privé).
const questions = banque.questions.map(({ note: _note, ...q }) => q);
const clair = new TextEncoder().encode(JSON.stringify({ version: banque.version, questions }));

const b64 = (u8) => Buffer.from(u8).toString("base64");
const sel = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(normaliserPhrase(phrase)), "PBKDF2", false, ["deriveKey"]);
const cle = await crypto.subtle.deriveKey(
  { name: "PBKDF2", hash: "SHA-256", salt: sel, iterations: ITERATIONS },
  base, { name: "AES-GCM", length: 256 }, false, ["encrypt"],
);
const donnees = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cle, clair));
const paquet = { v: 1, iter: ITERATIONS, sel: b64(sel), iv: b64(iv), nb: questions.length, donnees: b64(donnees) };
writeFileSync(new URL("../public/cartes.enc.json", import.meta.url), JSON.stringify(paquet) + "\n");
const parCat = {};
for (const q of questions) parCat[q.cat] = (parCat[q.cat] ?? 0) + 1;
console.log(`✓ ${questions.length} questions chiffrées → public/cartes.enc.json`, parCat);
