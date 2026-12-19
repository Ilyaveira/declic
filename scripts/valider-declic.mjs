// Vérifie un fichier de questions Déclic : node scripts/valider-declic.mjs chemin.json [chemin2.json…]
import { readFileSync } from "node:fs";
import { validerBanque } from "./banque-regles.mjs";
let total = 0, ko = 0;
for (const f of process.argv.slice(2)) {
  const b = JSON.parse(readFileSync(f, "utf8"));
  const erreurs = validerBanque(b);
  for (const q of b.questions ?? []) {
    if (q.origine !== "declic") erreurs.push(`${q.id} : origine doit valoir « declic »`);
    else if (q.complement?.verification !== "page") erreurs.push(`${q.id} : verification doit valoir « page » (source lue en entier)`);
  }
  total += b.questions?.length ?? 0; ko += erreurs.length;
  console.log(erreurs.length ? `✗ ${f}\n- ${erreurs.join("\n- ")}` : `✓ ${f} : ${b.questions.length} questions`);
}
process.exit(ko ? 1 : 0);
