// Missions photo du « Défi de la sortie » : contenu écrit pour Déclic (conseils de pratique, pas de faits à sourcer).
export interface Mission { theme: "lumiere" | "composition" | "sujet" | "velo"; titre: string; astuce: string }

export const THEMES: Record<Mission["theme"], string> = { lumiere: "💡 Lumière", composition: "📐 Composition", sujet: "👁️ Sujet", velo: "🚴 Vélo" };

export const MISSIONS: Mission[] = [
  // Lumière
  { theme: "lumiere", titre: "Un contre-jour", astuce: "Placez le soleil derrière le sujet ; sous-exposez un peu pour garder la silhouette." },
  { theme: "lumiere", titre: "Une ombre portée qui raconte quelque chose", astuce: "En début ou fin de journée, les ombres s'allongent : cherchez celle qui devient le sujet." },
  { theme: "lumiere", titre: "Un reflet", astuce: "Flaque, vitrine, rivière, rétroviseur : cadrez le reflet plutôt que l'objet." },
  { theme: "lumiere", titre: "La lumière dorée", astuce: "Dans l'heure après le lever ou avant le coucher du soleil, la lumière est chaude et rasante." },
  { theme: "lumiere", titre: "Une tache de lumière dans l'ombre", astuce: "Exposez pour la zone éclairée : le reste plonge dans le noir et isole le sujet." },
  { theme: "lumiere", titre: "Une scène tout en bleu", astuce: "Une couleur dominante unifie l'image (clin d'œil au cyanotype)." },
  { theme: "lumiere", titre: "Un sous-bois tacheté de soleil", astuce: "Le contraste est fort : protégez les hautes lumières, quitte à boucher les ombres." },
  { theme: "lumiere", titre: "Le ciel comme sujet", astuce: "Mettez l'horizon tout en bas du cadre et laissez les nuages occuper l'image." },
  // Composition
  { theme: "composition", titre: "Une ligne qui guide l'œil", astuce: "Route, rambarde, sillon : faites-la partir d'un coin du cadre vers le sujet." },
  { theme: "composition", titre: "La règle des tiers", astuce: "Placez le sujet sur une des intersections de la grille 3 × 3 (activez la grille de l'écran)." },
  { theme: "composition", titre: "Un cadre dans le cadre", astuce: "Porte, fenêtre, branches, arche de pont : encadrez le sujet avec un élément du décor." },
  { theme: "composition", titre: "Une symétrie parfaite", astuce: "Centrez franchement : ici, la règle des tiers ne s'applique pas." },
  { theme: "composition", titre: "Un premier plan fort", astuce: "Approchez un élément très près de l'objectif pour donner de la profondeur au paysage." },
  { theme: "composition", titre: "Beaucoup d'espace vide", astuce: "Un petit sujet dans un grand vide (ciel, champ, mur) : c'est le vide qui crée l'émotion." },
  { theme: "composition", titre: "Une répétition de motifs", astuce: "Piquets, arbres alignés, tuiles… puis cherchez l'élément qui casse le rythme." },
  { theme: "composition", titre: "Une diagonale", astuce: "Inclinez votre regard, pas l'horizon : trouvez une diagonale naturelle dans la scène." },
  { theme: "composition", titre: "Un point de vue inhabituel", astuce: "Photographiez à ras du sol, ou au-dessus de la tête, appareil à bout de bras." },
  { theme: "composition", titre: "Une photo en format vertical", astuce: "Arbres, clochers, routes qui montent : le format vertical renforce la hauteur." },
  // Sujet
  { theme: "sujet", titre: "Un détail que personne ne remarque", astuce: "Approchez-vous jusqu'à ce que le sujet remplisse le cadre." },
  { theme: "sujet", titre: "Une texture", astuce: "Écorce, pierre, rouille, mousse : une lumière rasante fait ressortir le relief." },
  { theme: "sujet", titre: "Un panneau ou une inscription amusante", astuce: "Cadrez serré pour que le texte se lise, ou large pour le mettre en situation." },
  { theme: "sujet", titre: "Un animal", astuce: "Mettez au point sur l'œil ; attendez qu'il regarde vers le côté ouvert du cadre." },
  { theme: "sujet", titre: "Une fleur avec un arrière-plan flou", astuce: "Grande ouverture (petit nombre f/), approchez-vous, et éloignez la fleur du fond." },
  { theme: "sujet", titre: "Le mouvement de l'eau", astuce: "Vitesse lente (1/15 s ou moins), appareil posé sur un muret ou sur le vélo." },
  { theme: "sujet", titre: "Un village en une seule image", astuce: "Cherchez l'image qui résume le lieu : clocher, place, enseigne, habitant." },
  { theme: "sujet", titre: "Quelque chose de rouge", astuce: "Une seule touche de couleur vive dans une scène neutre attire tout le regard." },
  // Vélo
  { theme: "velo", titre: "Votre vélo dans le paysage", astuce: "Posez-le sur le tiers du cadre, le paysage autour, plutôt que de le centrer." },
  { theme: "velo", titre: "La route qui serpente", astuce: "Depuis un point haut (col, belvédère), cadrez les lacets comme une ligne directrice." },
  { theme: "velo", titre: "Un détail du vélo", astuce: "Chaîne, plateau, guidoline, ombre de la roue : cadrez très serré." },
  { theme: "velo", titre: "Un panneau de col ou de village", astuce: "Le classique des cyclistes : soignez l'arrière-plan pour qu'il raconte l'altitude." },
  { theme: "velo", titre: "Un filé", astuce: "Suivez un cycliste ou une voiture à 1/30 s en pivotant : le sujet net, le fond qui file." },
  { theme: "velo", titre: "La pause", astuce: "Gourde, banc, café en terrasse : racontez le moment de repos de la sortie." },
];
