# Déclic — consignes pour Claude

- Lire `docs/SPEC.md` avant toute modification : décisions actées de l'utilisatrice.
- **Jamais de texte des cartes Pyramyd en clair dans ce dépôt public** (ni code, ni test, ni commit, ni issue). Elles vivent dans le dépôt privé `declic-cartes` et n'arrivent ici que chiffrées via `npm run chiffrer`.
- Questions et compléments écrits pour Déclic : jamais de source ni d'URL inventée, seulement des pages vues ; `"verification": "extrait"` si seul un extrait de moteur de recherche a été lu.
- Images : uniquement domaine public ou licence libre (Wikimedia Commons), crédit et licence obligatoires ; une œuvre protégée = lien vers une page officielle, pas d'affichage.
- `npm run build` avant chaque commit ; incrémenter `declic-vN` dans `public/sw.js` quand les fichiers servis changent.
- Contenu et code en français.
