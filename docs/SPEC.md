# Déclic — spécification

Appli pour un passionné de photo, à partir du jeu *Questions pour un·e photographe — Le photo quiz* (Pyramyd éditions, 2025 ; ISBN 978-2-35017-629-1).

## Le jeu d'origine (observé sur les cartes)
- 200 questions, 2 par carte, 100 cartes (toutes transcrites le 2026-12-19), 5 catégories : Histoire de la photographie, Photographes célèbres, Matériel et procédés, Profession photographe, Univers de la photographie.
- QCM à 3 choix (A, B, C) ; 3, 5 ou 10 points selon la difficulté ; la bonne lettre est imprimée sur la carte.
- Victoire à 100 points, en répondant dans les 5 catégories (dos de la boîte). Il n'existe pas d'autre règle : la boîte ne contient que les cartes (confirmé par l'utilisatrice le 2026-12-19).

## Décisions de l'utilisatrice
- Appli smartphone, PWA sur GitHub Pages (comme Kaléido, Listo, Mot de passe). Les joueurs n'ont pas de compte Claude ; pas d'IA pendant le jeu.
- Droits : dépôt public, cartes chiffrées, déverrouillées par un mot secret ; version lisible dans un dépôt privé.
- Accueil verrouillé (décision du 2026-12-19, v2) : un seul champ « Mot secret ou code de partie ». On essaie d'abord le mot secret ; sinon, une saisie de 4 lettres est traitée comme un code de partie (prénom demandé, puis connexion). Sans mot secret, on peut rejoindre mais pas créer une partie.
- Cartes dont la réponse imprimée est discutable : on garde la réponse du jeu et on ajoute un complément Déclic qui explique la nuance (5 cartes : sanctions droit à l'image, fondateur de Visa pour l'image, objectif portrait, retrait du prix Troilo, date des Archives de la Planète).
- Solo tout numérique, avec statistiques de progression par catégorie. « Profession » l'intéresse moins : pas de questions Déclic dans cette catégorie ; catégories désactivables ; questions écartables.
- Groupe : chacun son téléphone (PeerJS, comme Listo, qui fonctionne sur de vrais téléphones). Modes Bluff et Il sait ou pas ?, en version « avec les cartes » et « dans l'appli » (Il sait ou pas ? supprimé en V4).
- Catégories Déclic ajoutées : Technique de prise de vue, Composition et regard, Images célèbres, Labo et tirage. L'oncle pratique surtout le numérique.
- Images célèbres affichées dans l'appli seulement si libres de droits (Wikimedia Commons) ; sinon lien.
- Ordre : V1 solo + stats + groupe (2 versions) ; V2 (2026-12-19) simplification du solo, défis photo en contexte, accueil à champ unique, compléments des cartes douteuses ; feuille de score sur un seul téléphone (à la place de l'« arbitre », faute de règle officielle) ; V3 (2026-12-19) : 152 questions Déclic sourcées ; V4 (2026-12-24) : « Il sait ou pas ? » supprimé après un test à deux (pari sans intérêt, trop de manipulations, peu de suspense), ajout du mode animateur et de « Chacun son tour » (un seul téléphone) ; à venir : « Approfondir une carte ».
- Solo (décision v2) : un seul mode quiz, sans jeux annexes (Question du jour, Contre-la-montre, Grand Tour, Menu dégustation, Défi 100 points et Défi de la sortie supprimés : « restons simple »).
- Défis (décision v2) : pas de défis compétitifs ; des défis photo en contexte (« road trip vélo 3 jours avec des copains ») : on choisit des défis proposés selon le contexte, on peut en ajouter, on les coche au fil du voyage.

## Catégories (15, en 4 familles)
- **La boîte** : Histoire de la photographie, Photographes célèbres, Matériel et procédés, Profession photographe, Univers de la photographie.
- **Pratique** (comment on fait une photo) : Technique de prise de vue, Composition et regard, Labo et tirage.
- **Culture et société** (ce que la photo est, fait et change) : Images célèbres (l'image elle-même), Peinture et photographie (représentation du réel avant et après la photo), Photo et société (effets, photojournalisme, témoin de l'Histoire, réseaux sociaux), Photo et justice (preuve, police scientifique, droit à l'image ; aspects juridiques des deepfakes), Photo et IA (images générées, deepfakes, retouche automatique).
- **Passions**, croisées avec la photo (choix de l'utilisatrice) : Vélo et photo, Cuisine et photo.
- Questions Déclic (V3, `declic-cartes/declic/*.json`, consignes dans `docs/CONSIGNES-QUESTIONS.md`) : 12 par nouvelle catégorie, 8 de plus dans Histoire, Photographes, Matériel et Univers, aucune dans Profession ; chacune a un complément sourcé (pages lues en entier).
- Répartition visée : bonnes réponses équilibrées entre A, B et C ; points ≈ 40 % à 3, 40 % à 5, 20 % à 10 ; la bonne réponse ne doit pas être nettement plus longue que les autres choix.
- Images : Wikimedia Commons, libres en France (auteur mort depuis plus de 70 ans, ou CC0) ; crédit et licence affichés ; pas d'image dont le crédit donne la réponse ; image écartée si le statut en France est incertain (ex. « Lever de Terre », NASA). Les images ne sont pas en cache hors connexion : une nouvelle tentative, puis un message à la place.

## Solo (Le quiz)
- Boîtes de Leitner 1 à 5 ; délais 0, 1, 3, 7, 21 jours ; erreur → boîte 1 ; maîtrisée = boîte ≥ 4.
- Lancer le quiz : 10 questions, d'abord les questions à revoir (les plus en retard), puis des nouvelles en alternant les catégories ; ou 10 questions d'une catégorie.
- Statistiques : vues, réussite, maîtrisées, série de jours ; par catégorie ; par difficulté (3/5/10) ; 30 derniers jours ; 5 points faibles.

## Défis photo (`src/defis.ts`, catalogue `src/missions.ts`)
- Un carnet par sortie : titre libre + contextes (vélo, voyage, ville, nature, mer/lac/rivière, table, amis/famille) ; les défis « Partout » (lumière, cadrage) sont toujours proposés.
- Choix par cases à cocher, défis personnels ajoutables (à la création et pendant la sortie), coche datée, jauge, carnet rangé quand la sortie est finie, rouvrable, supprimable.
- Défis rédigés pour Déclic : conseils de pratique, pas de faits à sourcer.

## Groupe
- « À plusieurs » (décision V4, 2026-12-24) : d'abord les jeux sur un seul téléphone (sans réseau), puis Bluff replié en dessous. L'utilisatrice n'est « pas très convaincue » par Bluff : gardé pour l'instant.
- Animateur (`src/table.ts`, inspiré de listo) : un téléphone ; l'animateur lit la question et les 3 choix, tout le monde répond à voix haute ; réponse cachée jusqu'à « Voir la réponse » (l'animateur peut jouer), puis réponse + « Pour aller plus loin » ; pas de points ; questions à l'infini, « Passer », « Terminer ».
- Chacun son tour (`src/table.ts`) : un téléphone qu'on se passe, 2 à 6 joueurs (pensé pour l'oncle et sa femme) ; 5, 10 ou 15 questions par joueur ; à chaque manche, même catégorie et si possible même valeur pour tous ; bonne réponse = points de la question ; complément après chaque réponse ; classement final.
- Tirage commun : tour des catégories choisies (par défaut toutes sauf Profession), questions jamais ou le moins récemment jouées en groupe d'abord ; le solo (boîtes, statistiques) n'est pas touché.
- Feuille de score (`src/score.ts`), dans « À plusieurs » : un seul téléphone, 2 à 6 joueurs ; on touche un joueur, puis la catégorie et les points (3/5/10) d'une bonne réponse ; victoire = au moins 100 points et les 5 catégories (seule règle connue) ; annulation du dernier coup ; partie conservée sur le téléphone. Aucune règle inventée (ordre, lecteur, erreurs : au choix des joueurs).
- Bluff : l'hôte garde l'état ; chaque téléphone ne reçoit que sa vue (jamais la réponse avant le résultat). Moteur pur dans `src/jeux.ts`.
- Bluff : vraie réponse +2 (expert désigné : +1) ; +1 par joueur piégé. Mode appli : les faux choix de la carte s'ajoutent (option, forcé si < 3 propositions). Mode cartes : lecteur tournant qui tape la vraie réponse et ne joue pas la manche ; 3 joueurs minimum.
- Chrono à anecdotes (0/30/45/60 s) lancé par n'importe qui au résultat ; bips les 5 dernières secondes, gong à la fin.
- Battement de cœur toutes les 3 s : un téléphone muet 12 s est compté hors ligne ; l'invité retente une reconnexion automatique une fois ; l'hôte peut « ne plus attendre » et retirer un absent.

## Tests réalisés (Chromium, Pixel 7 émulé, PeerServer local)
- Solo : mauvais puis bon mot secret, session de 10, signalement, question écartée, stats, défi (aucune erreur console).
- Groupe à 3 : salon, Bluff dans l'appli (leurres, vote, résultat, anecdote), classement, Il sait ou pas ? avec les cartes (paris, joker, verdict), départ brutal d'un joueur détecté.
- V2 : accueil (mauvaise saisie, code de partie → prénom, mot secret), quiz par catégorie avec affichage d'un complément, carnet de défis complet (création, choix, défi perso, coches, ajout), échec de connexion d'un invité → retour à l'accueil avec message.
- V3 : les 15 catégories dans le quiz, images chargées en solo, compléments affichés, image transmise aux invités en partie « Il sait ou pas ? » dans l'appli.
- V4 : « À plusieurs » sans Il sait ou pas ? ; animateur (Passer, révélation, complément, Terminer, compteur) ; Chacun son tour à 2 joueurs sur 5 manches (même catégorie et même valeur à chaque manche, classement) ; Bluff toujours lancé à 2 dans l'appli.
- Non testé : vrais téléphones, service cloud PeerJS (inaccessible depuis l'environnement de développement).
