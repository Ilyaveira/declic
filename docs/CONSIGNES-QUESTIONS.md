# Consignes de rédaction des questions Déclic (v3)

## Le public
Philippe, passionné de photo, pratique surtout le **numérique**, fait beaucoup de **vélo** (souvent pour photographier) et aime **cuisiner**. Les questions doivent lui apprendre des choses, sans pédanterie, et rester jouables à plusieurs.

## Format (JSON)
Fichier `{"questions": [ … ]}`. Chaque question :
```json
{
  "id": "tec-001", "cat": "technique", "origine": "declic",
  "q": "Texte de la question ?",
  "choix": ["Choix A.", "Choix B.", "Choix C."],
  "bonne": 1, "points": 5,
  "complement": {
    "texte": "2 à 4 phrases « Pour aller plus loin » : on explique la réponse et on ajoute une anecdote ou une nuance.",
    "sources": [{ "titre": "Site : titre de la page", "url": "https://…" }],
    "verification": "page"
  },
  "image": { "url": "https://upload.wikimedia.org/…", "page": "https://commons.wikimedia.org/wiki/File:…", "credit": "Auteur, source", "licence": "domaine public" }
}
```
- `image` est facultative (voir plus bas). Pas de champ `carte`.
- `bonne` : 0 = A, 1 = B, 2 = C. **Répartir les bonnes réponses** entre A, B et C (à peu près un tiers chacune).
- `points` : 3 = accessible à un amateur curieux, 5 = passionné, 10 = pointu. Viser environ 40 % de 3, 40 % de 5, 20 % de 10.
- Style des cartes du jeu : français soigné, question courte, 3 choix courts et **plausibles** (pas de choix absurde, sauf un clin d'œil de temps en temps), ponctuation française (espace avant « ? », guillemets « »), choix terminés par un point.

## Pièges de forme
- La bonne réponse ne doit pas être nettement plus longue ou plus précise que les autres choix.

## Rigueur (non négociable)
1. **Tout fait** (question, bonne réponse, complément) doit être appuyé par une page **réellement ouverte et lue en entier** (WebFetch, ou `curl` puis extraction du texte). `verification` vaut toujours `"page"`. Pas lu = pas de question.
2. **Jamais d'URL inventée** ni reconstituée de mémoire : seulement des URL ouvertes. 1 à 3 sources par question, de préférence fiables (Wikipédia FR/EN, musées, institutions, fabricants, presse reconnue, Service-public.fr). Légifrance, le musée Albert-Kahn, Canon et TIME bloquent les robots : ne pas contourner leurs protections, trouver une autre source.
3. **Une seule bonne réponse indiscutable**. Les mauvais choix doivent être clairement faux d'après les sources. Éviter les faits qui changent vite (records, « le plus récent », prix) ou les dater explicitement (« en 2024 »).
4. **Pas de doublon** avec les 200 questions de la boîte (`/home/user/declic-cartes/cartes.json`, à lire pour comparer, **sans jamais en recopier le texte**) ni avec les autres fichiers de `/home/user/declic-cartes/declic/`.
5. Questions **intemporelles et utiles** : comprendre, pratiquer, découvrir. Pas de questions sur le statut d'auto-entrepreneur ou d'autres sujets de gestion (l'utilisatrice les trouve sans intérêt).

## Images (catégories « Images célèbres » et « Peinture et photographie » surtout)
- Seulement depuis **Wikimedia Commons**, et seulement si l'œuvre est **libre en France** : auteur mort depuis plus de 70 ans (avant 1956), ou licence CC0, CC BY, CC BY-SA. **Refuser** les marques valables aux seuls États-Unis (PD-US-not renewed, PD-US-no notice, PD-1996…) et les œuvres récentes.
- Vérifier avec l'API : `https://commons.wikimedia.org/w/api.php?action=query&titles=File:NOM&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&format=json`. Prendre `thumburl` (commence par `https://upload.wikimedia.org/`) pour `url`, la page `https://commons.wikimedia.org/wiki/File:NOM` pour `page`, l'auteur (`Artist`, sans HTML) et l'origine pour `credit`, et convertir `LicenseShortName` en `domaine public`, `CC0`, `CC BY` ou `CC BY-SA` (garder la version dans `credit`, ex. « Auteur, CC BY-SA 4.0 »).
- Si l'image n'est pas libre : pas d'image, la question reste possible (texte seul), avec un lien vers une page officielle dans les sources.
- Une question avec image doit pouvoir s'appuyer sur l'image (« Qui a pris cette photographie ? », « Quel procédé… ? »), sans que la réponse soit écrite dans l'image.

- Le crédit s'affiche avec la question : il ne doit pas donner la réponse (pas de « qui a pris cette photo ? » si l'auteur est crédité).
- Si l'API renvoie une miniature sur `thumb.wikimedia.org`, utiliser la même adresse sur `upload.wikimedia.org`. Pour un TIFF, prendre la variante `lossy-page1-…tif.jpg`, plus légère.
- Wikimedia limite le nombre de requêtes (erreur 429) : regrouper les fichiers dans une seule requête et espacer les appels.

## Vérification
`node /home/user/declic/scripts/valider-declic.mjs <fichier.json>` doit afficher ✓.
