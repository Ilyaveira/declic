# Déclic — spécification

Appli pour un passionné de photo, à partir du jeu *Questions pour un·e photographe — Le photo quiz* (Pyramyd éditions, 2025 ; ISBN 978-2-35017-629-1).

## Le jeu d'origine (observé sur les cartes)
- 200 questions annoncées, 2 par carte (donc ~100 cartes), 5 catégories : Histoire de la photographie, Photographes célèbres, Matériel et procédés, Profession photographe, Univers de la photographie.
- QCM à 3 choix (A, B, C) ; 3, 5 ou 10 points selon la difficulté ; la bonne lettre est imprimée sur la carte.
- Victoire à 100 points, en répondant dans les 5 catégories (dos de la boîte). Règles détaillées : non vues à ce jour.

## Décisions de l'utilisatrice
- Appli smartphone, PWA sur GitHub Pages (comme Kaléido, Listo, Mot de passe). Les joueurs n'ont pas de compte Claude ; pas d'IA pendant le jeu.
- Droits : dépôt public, cartes chiffrées, déverrouillées par un mot secret ; version lisible dans un dépôt privé.
- Accueil verrouillé (décision du 2026-12-19) : seul le mot secret est demandé ; un petit lien « Invité à une partie ? Rejoindre sans code » permet aux invités de rejoindre (pas de créer) une partie.
- Solo tout numérique, avec statistiques de progression par catégorie. « Profession » l'intéresse moins : pas de questions Déclic dans cette catégorie ; catégories désactivables ; questions écartables.
- Groupe : chacun son téléphone (PeerJS, comme Listo, qui fonctionne sur de vrais téléphones). Modes Bluff et Il sait ou pas ?, en version « avec les cartes » et « dans l'appli ».
- Catégories Déclic ajoutées : Technique de prise de vue, Composition et regard, Images célèbres, Labo et tirage. L'oncle pratique surtout le numérique.
- Images célèbres affichées dans l'appli seulement si libres de droits (Wikimedia Commons) ; sinon lien.
- Ordre : V1 solo + stats + groupe (2 versions) ; V2 arbitre de la partie classique, « Approfondir une carte », missions photo ; V3 questions supplémentaires sourcées.

## Catégories (15, en 4 familles)
- **La boîte** : Histoire de la photographie, Photographes célèbres, Matériel et procédés, Profession photographe, Univers de la photographie.
- **Pratique** (comment on fait une photo) : Technique de prise de vue, Composition et regard, Labo et tirage.
- **Culture et société** (ce que la photo est, fait et change) : Images célèbres (l'image elle-même), Peinture et photographie (représentation du réel avant et après la photo), Photo et société (effets, photojournalisme, témoin de l'Histoire, réseaux sociaux), Photo et justice (preuve, police scientifique, droit à l'image ; aspects juridiques des deepfakes), Photo et IA (images générées, deepfakes, retouche automatique).
- **Passions**, croisées avec la photo (choix de l'utilisatrice) : Vélo et photo, Cuisine et photo.
- Seules les 5 de la boîte ont des questions pour l'instant ; les autres arrivent en V3 (questions sourcées).

## Solo (L'Atelier)
- Boîtes de Leitner 1 à 5 ; délais 0, 1, 3, 7, 21 jours ; erreur → boîte 1 ; maîtrisée = boîte ≥ 4.
- Session du jour : 10 questions, d'abord les questions à revoir (les plus en retard), puis des nouvelles en alternant les catégories.
- Défi 100 points : catégories en rotation, record = moins de questions pour 100 points (adaptation, pas la règle officielle).
- Statistiques : vues, réussite, maîtrisées, série de jours ; par catégorie ; par difficulté (3/5/10) ; 30 derniers jours ; 5 points faibles.
- Question du jour (accueil) : une question par jour, série de jours et record.
- Contre-la-montre : 3 minutes, record en bonnes réponses (puis points).
- Le Grand Tour : 21 étapes (plaine 3 pts, vallonnée 5, montagne 10, contre-la-montre 5 questions en 75 s), 3 rivaux virtuels inventés (taux de réussite par terrain), maillots jaune (points), à pois (points en montagne), vert (étapes à ≥ 4/5) ; palmarès.
- Menu dégustation : entrée 3 pts, plat 5, dessert 10, spécialité au choix parmi 2 catégories ; menu sans faute = 1 étoile ; rangs de Commis à Chef triplement étoilé.
- Défi de la sortie : 3 missions photo de thèmes différents (lumière, composition, sujet, vélo), 1 changement par mission, bilan des sorties. Missions rédigées pour Déclic (`src/missions.ts`).
- Toutes les réponses des modes alimentent la répétition espacée et les statistiques.

## Groupe
- L'hôte garde l'état ; chaque téléphone ne reçoit que sa vue (jamais la réponse avant le résultat). Moteur pur dans `src/jeux.ts`.
- Bluff : vraie réponse +2 (expert désigné : +1) ; +1 par joueur piégé. Mode appli : les faux choix de la carte s'ajoutent (option, forcé si < 3 propositions). Mode cartes : lecteur tournant qui tape la vraie réponse et ne joue pas la manche ; 3 joueurs minimum.
- Il sait ou pas ? : sellette tournante (ou fixe) ; bonne réponse = points de la carte ; pari gagné +3 ; un joker par partie (50/50 dans l'appli, le lecteur élimine une réponse avec les cartes). Sellette absente → manche annulée.
- Chrono à anecdotes (0/30/45/60 s) lancé par n'importe qui au résultat ; bips les 5 dernières secondes, gong à la fin.
- Battement de cœur toutes les 3 s : un téléphone muet 12 s est compté hors ligne ; l'invité retente une reconnexion automatique une fois ; l'hôte peut « ne plus attendre » et retirer un absent.

## Tests réalisés (Chromium, Pixel 7 émulé, PeerServer local)
- Solo : mauvais puis bon mot secret, session de 10, signalement, question écartée, stats, défi (aucune erreur console).
- Groupe à 3 : salon, Bluff dans l'appli (leurres, vote, résultat, anecdote), classement, Il sait ou pas ? avec les cartes (paris, joker, verdict), départ brutal d'un joueur détecté.
- Non testé : vrais téléphones, service cloud PeerJS (inaccessible depuis l'environnement de développement).
