# Déclic

**Le quiz des passionnés de photo** : seul pour apprendre, à plusieurs pour s'amuser.

## Modes

- **Le quiz (solo)** : 352 questions (200 de la boîte, 152 écrites et sourcées pour Déclic, dans 15 catégories) ; 10 questions en répétition espacée (boîtes de Leitner), ou par catégorie ; statistiques (par catégorie, par difficulté, sur 30 jours, points faibles), questions écartables, signalement d'erreurs.
- **Défis photo** : avant une sortie ou un voyage, on choisit des défis selon le contexte (vélo, voyage, ville, nature…), on peut en ajouter, et on les coche au fil du trajet.
- **À plusieurs, sur un seul téléphone** :
  - **Animateur** : quelqu'un lit la question et les choix, tout le monde répond à voix haute, puis on révèle la réponse et le « Pour aller plus loin ».
  - **Chacun son tour** : on se passe le téléphone (idéal à deux), avec les points et un classement.
  - **Feuille de score** pour jouer avec la boîte (100 points et les 5 catégories).
- **À plusieurs, chacun sur son téléphone** (code de salle de 4 lettres, sans compte) :
  - **Bluff** : on invente de fausses réponses crédibles, puis on vote pour la vraie.
  - Bluff se joue **avec les vraies cartes** (un lecteur lit à voix haute) ou **dans l'appli**.
  - **Chrono à anecdotes** : 30 s pour raconter, puis gong.
  - Un invité rejoint en tapant le code de la partie directement sur l'écran d'accueil, sans mot secret.

## Les cartes et les droits d'auteur

Les questions de la boîte *Questions pour un·e photographe* (© Pyramyd éditions 2025) **ne sont jamais en clair dans ce dépôt public**. Elles sont dans `public/cartes.enc.json`, chiffrées (AES-GCM 256, clé dérivée d'un mot secret par PBKDF2-SHA-256). Le mot secret se tape une fois sur le téléphone. La version lisible est dans un dépôt privé séparé.

Mettre à jour les cartes :

```bash
DECLIC_PHRASE="le mot secret" npm run chiffrer -- ../declic-cartes/cartes.json ../declic-cartes/declic/*.json
```

Le script valide la banque (`scripts/banque-regles.mjs`) avant de chiffrer. Ensuite, incrémenter `declic-vN` dans `public/sw.js`.

## Développement

```bash
npm install
npm run dev        # serveur local
npm run build      # vérification du paquet + types + build dans dist/
```

- Mode en ligne : [PeerJS](https://peerjs.com) 1.5.5 (MIT). Mise en relation par le service gratuit de PeerJS (sans garantie de disponibilité), puis liaison directe WebRTC. Pour tester en local : `?peer=127.0.0.1:9000` avec un PeerServer local.
- La progression reste dans le navigateur (localStorage) ; rien n'est envoyé à un serveur.

## Déploiement

Chaque push sur `main` vérifie puis déploie sur GitHub Pages (Settings → Pages → Source : « GitHub Actions »).
