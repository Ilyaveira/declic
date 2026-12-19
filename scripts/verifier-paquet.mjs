// Vérifie que le paquet chiffré est présent et bien formé (la CI n'a jamais les cartes en clair).
import { readFileSync } from "node:fs";

let p;
try {
  p = JSON.parse(readFileSync(new URL("../public/cartes.enc.json", import.meta.url), "utf8"));
} catch (e) {
  console.error("✗ public/cartes.enc.json absent ou illisible :", e.message);
  process.exit(1);
}
const b64 = /^[A-Za-z0-9+/]+=*$/;
const ok = p.v === 1 && Number.isInteger(p.iter) && p.iter >= 100_000 && Number.isInteger(p.nb) && p.nb > 0
  && [p.sel, p.iv, p.donnees].every((s) => typeof s === "string" && b64.test(s));
if (!ok) {
  console.error("✗ public/cartes.enc.json mal formé.");
  process.exit(1);
}
console.log(`✓ Paquet chiffré présent : ${p.nb} questions.`);
