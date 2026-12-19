// Catalogue des défis photo proposés selon le contexte d'une sortie ou d'un voyage.
// Contenu écrit pour Déclic : conseils de pratique, pas de faits à sourcer.

export type Contexte = "partout" | "velo" | "voyage" | "ville" | "nature" | "eau" | "table" | "proches";

/** « partout » n'est pas proposé au choix : ses défis s'ajoutent toujours aux contextes choisis. */
export const CONTEXTES: { id: Exclude<Contexte, "partout">; nom: string; icone: string }[] = [
  { id: "velo", nom: "À vélo", icone: "🚴" },
  { id: "voyage", nom: "Voyage, road trip", icone: "🧳" },
  { id: "ville", nom: "En ville", icone: "🏙️" },
  { id: "nature", nom: "Nature, randonnée", icone: "🌲" },
  { id: "eau", nom: "Mer, lac, rivière", icone: "🌊" },
  { id: "table", nom: "À table, en cuisine", icone: "🍽️" },
  { id: "proches", nom: "Entre amis, en famille", icone: "👥" },
];
export const NOM_PARTOUT = { nom: "Partout", icone: "🎯" };

export interface Mission { ctx: Contexte; titre: string; astuce: string }

export const MISSIONS: Mission[] = [
  // Partout : lumière, composition, regard
  { ctx: "partout", titre: "Un contre-jour", astuce: "Placez le soleil derrière le sujet ; sous-exposez un peu pour garder la silhouette." },
  { ctx: "partout", titre: "Une ombre portée qui raconte quelque chose", astuce: "En début ou fin de journée, les ombres s'allongent : cherchez celle qui devient le sujet." },
  { ctx: "partout", titre: "Un reflet", astuce: "Flaque, vitrine, rétroviseur : cadrez le reflet plutôt que l'objet." },
  { ctx: "partout", titre: "La lumière dorée", astuce: "Dans l'heure après le lever ou avant le coucher du soleil, la lumière est chaude et rasante." },
  { ctx: "partout", titre: "Une ligne qui guide l'œil", astuce: "Route, rambarde, sillon : faites-la partir d'un coin du cadre vers le sujet." },
  { ctx: "partout", titre: "Un cadre dans le cadre", astuce: "Porte, fenêtre, branches, arche : encadrez le sujet avec un élément du décor." },
  { ctx: "partout", titre: "Une symétrie parfaite", astuce: "Centrez franchement : ici, la règle des tiers ne s'applique pas." },
  { ctx: "partout", titre: "Beaucoup d'espace vide", astuce: "Un petit sujet dans un grand vide (ciel, champ, mur) : c'est le vide qui crée l'émotion." },
  { ctx: "partout", titre: "Une répétition de motifs", astuce: "Piquets, fenêtres, tuiles… puis cherchez l'élément qui casse le rythme." },
  { ctx: "partout", titre: "Un point de vue inhabituel", astuce: "À ras du sol, ou appareil levé au-dessus de la tête." },
  { ctx: "partout", titre: "Un détail que personne ne remarque", astuce: "Approchez-vous jusqu'à ce que le sujet remplisse le cadre." },
  { ctx: "partout", titre: "Une texture", astuce: "Écorce, pierre, rouille, mousse : une lumière rasante fait ressortir le relief." },
  { ctx: "partout", titre: "Quelque chose de rouge", astuce: "Une seule touche de couleur vive dans une scène neutre attire tout le regard." },
  { ctx: "partout", titre: "Une photo en noir et blanc pensée comme telle", astuce: "Cherchez les contrastes et les formes, pas les couleurs ; réglez l'écran en monochrome pour composer." },
  { ctx: "partout", titre: "La même scène à deux heures différentes", astuce: "Même cadrage, matin et soir : la lumière change tout." },
  // Vélo
  { ctx: "velo", titre: "Le vélo dans le paysage", astuce: "Posez-le sur un tiers du cadre, le paysage autour, plutôt que de le centrer." },
  { ctx: "velo", titre: "La route qui serpente", astuce: "Depuis un point haut, cadrez les lacets comme une ligne directrice." },
  { ctx: "velo", titre: "Un détail du vélo", astuce: "Chaîne, plateau, guidoline, ombre de la roue : cadrez très serré." },
  { ctx: "velo", titre: "Le panneau du col ou du village", astuce: "Le classique des cyclistes : soignez l'arrière-plan pour qu'il raconte le lieu." },
  { ctx: "velo", titre: "Un filé", astuce: "Suivez un cycliste à 1/30 s en pivotant avec lui : le sujet net, le fond qui file." },
  { ctx: "velo", titre: "Un copain en plein effort", astuce: "Prenez de l'avance, posez-vous dans une côte et attendez qu'il arrive dans la lumière." },
  { ctx: "velo", titre: "Le groupe vu de dos", astuce: "Les cyclistes qui s'éloignent sur la route : une image qui raconte le voyage." },
  { ctx: "velo", titre: "La pause", astuce: "Gourde, banc, café en terrasse : racontez le moment de repos." },
  { ctx: "velo", titre: "Les vélos garés ensemble", astuce: "Contre un mur ou un arbre : cherchez les lignes et les répétitions des cadres et des roues." },
  { ctx: "velo", titre: "La route depuis la selle", astuce: "À l'arrêt, appareil au niveau du guidon : le point de vue du cycliste." },
  // Voyage, road trip
  { ctx: "voyage", titre: "Le premier matin", astuce: "Levez-vous avant les autres : lumière douce et lieux encore vides." },
  { ctx: "voyage", titre: "Le lieu en une seule image", astuce: "Cherchez l'image qui résume l'endroit : clocher, place, enseigne, habitant." },
  { ctx: "voyage", titre: "Une carte, un panneau, un plan", astuce: "Mettez le repère en premier plan net, le paysage flou derrière." },
  { ctx: "voyage", titre: "Le chemin parcouru", astuce: "Retournez-vous : la route derrière soi raconte autant que celle devant." },
  { ctx: "voyage", titre: "Un habitant à son travail", astuce: "Demandez-lui la permission, puis laissez-le reprendre son geste avant de déclencher." },
  { ctx: "voyage", titre: "L'endroit où l'on dort", astuce: "Tente, chambre, gîte : l'image du soir, à la lumière d'une lampe." },
  { ctx: "voyage", titre: "Une série de trois photos", astuce: "Trois images qui se répondent (portes, enseignes, bancs…) à assembler au retour." },
  { ctx: "voyage", titre: "Le dernier soir", astuce: "Coucher de soleil, verre levé, bagages bouclés : l'image de fin du carnet." },
  // Ville
  { ctx: "ville", titre: "Un passant dans un rayon de lumière", astuce: "Trouvez la zone éclairée, cadrez, puis attendez que quelqu'un y entre." },
  { ctx: "ville", titre: "Une enseigne ou une inscription amusante", astuce: "Cadrez serré pour que le texte se lise, ou large pour le mettre en situation." },
  { ctx: "ville", titre: "Une architecture en contre-plongée", astuce: "Collez-vous au pied de l'immeuble et visez le ciel." },
  { ctx: "ville", titre: "Une vitrine et son reflet", astuce: "Superposez l'intérieur et la rue reflétée : deux images en une." },
  { ctx: "ville", titre: "Le mouvement de la foule", astuce: "Appareil posé, vitesse lente (1/8 s) : les passants deviennent des traînées." },
  { ctx: "ville", titre: "Un escalier", astuce: "Vu d'en haut ou d'en bas, ses lignes font tout le travail." },
  { ctx: "ville", titre: "La ville la nuit", astuce: "Juste après le coucher du soleil, le ciel bleu équilibre les lumières des rues." },
  // Nature, randonnée
  { ctx: "nature", titre: "Le paysage avec un premier plan fort", astuce: "Approchez un rocher ou une fleur très près de l'objectif pour donner de la profondeur." },
  { ctx: "nature", titre: "Un arbre remarquable", astuce: "Tournez autour : choisissez le côté où sa forme se détache le mieux sur le ciel." },
  { ctx: "nature", titre: "Un animal", astuce: "Mettez au point sur l'œil ; attendez qu'il regarde vers le côté ouvert du cadre." },
  { ctx: "nature", titre: "Une fleur sur un fond flou", astuce: "Grande ouverture (petit nombre f/), approchez-vous, éloignez la fleur du fond." },
  { ctx: "nature", titre: "Un sous-bois tacheté de soleil", astuce: "Le contraste est fort : protégez les hautes lumières, quitte à boucher les ombres." },
  { ctx: "nature", titre: "Le ciel comme sujet", astuce: "Horizon tout en bas du cadre, laissez les nuages occuper l'image." },
  { ctx: "nature", titre: "Le brouillard ou la brume", astuce: "Tôt le matin : les plans successifs s'estompent, cherchez les silhouettes." },
  { ctx: "nature", titre: "Un randonneur minuscule", astuce: "Le compagnon tout petit dans un immense paysage : l'échelle saute aux yeux." },
  // Mer, lac, rivière
  { ctx: "eau", titre: "L'eau en mouvement, toute lisse", astuce: "Vitesse lente (1/4 s ou moins), appareil posé : l'eau devient soyeuse." },
  { ctx: "eau", titre: "L'eau figée", astuce: "Vitesse rapide (1/1000 s) sur une vague ou une cascade : chaque goutte nette." },
  { ctx: "eau", titre: "Un reflet parfait sur l'eau calme", astuce: "Tôt le matin, sans vent ; essayez de couper l'image en deux, reflet compris." },
  { ctx: "eau", titre: "Un bateau ou une barque", astuce: "Petit dans le cadre, avec beaucoup d'eau autour." },
  { ctx: "eau", titre: "L'horizon parfaitement droit", astuce: "Activez la grille de l'écran ; placez l'horizon au tiers haut ou bas, jamais au milieu par hasard." },
  { ctx: "eau", titre: "Ce qui traîne sur la plage ou la berge", astuce: "Coquillage, bois flotté, corde : une nature morte trouvée telle quelle." },
  // À table, en cuisine
  { ctx: "table", titre: "Le plat vu du dessus", astuce: "Appareil bien parallèle à la table, lumière d'une fenêtre sur le côté." },
  { ctx: "table", titre: "Les mains de celui qui cuisine", astuce: "Cadrez sur le geste : couper, pétrir, verser." },
  { ctx: "table", titre: "La vapeur d'un plat chaud", astuce: "Elle se voit à contre-jour, devant un fond sombre." },
  { ctx: "table", titre: "Les ingrédients avant la recette", astuce: "Alignez-les comme une nature morte, sur une planche ou un torchon." },
  { ctx: "table", titre: "La table après le repas", astuce: "Verres à moitié vides, miettes, serviettes froissées : l'image raconte la soirée." },
  { ctx: "table", titre: "Un marché", astuce: "Les étals de couleur, puis un détail : une main qui pèse, une ardoise de prix." },
  // Entre amis, en famille
  { ctx: "proches", titre: "Un portrait sans pose", astuce: "Attendez que la personne oublie l'appareil : le vrai sourire vient après la photo « officielle »." },
  { ctx: "proches", titre: "Un éclat de rire", astuce: "Mode rafale au moment de la blague : il y aura forcément la bonne image." },
  { ctx: "proches", titre: "Le portrait de groupe… original", astuce: "Tout le monde allongé en étoile vu d'en haut, ou en file indienne sur un chemin." },
  { ctx: "proches", titre: "Un portrait à la lumière d'une fenêtre", astuce: "La personne face à la fenêtre, de trois quarts : la plus belle lumière, gratuite." },
  { ctx: "proches", titre: "Un geste typique de quelqu'un", astuce: "Lacer ses chaussures, ajuster ses lunettes : le geste dit plus qu'un visage." },
  { ctx: "proches", titre: "Un autoportrait avec la bande", astuce: "Retardateur et appareil posé, plutôt que le bras tendu." },
];
