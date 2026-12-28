# AZURE RUSH — commandes et compatibilité

## Jouer en mobilité (tactile)

Les commandes tactiles sont affichées sur les appareils à écran tactile :

- **Joystick analogique à gauche** : diriger le véhicule/personnage vers la gauche ou la droite. L'inclinaison horizontale détermine l'intensité de la direction.
- **JUMP** : sauter.
- **BOOST** : activer le boost lorsqu'il reste de la jauge.
- **Ⅱ PAUSE** : ouvrir le menu pause plein écran (v0.6.0).

Le joystick virtuel est destiné au joueur 1. Son entrée est fusionnée avec les commandes clavier et les manettes physiques.

Les événements Pointer et les événements tactiles (touchstart, touchmove, touchend, touchcancel) sont pris en charge dans le code. La sensibilité et l'inversion de la direction se règlent dans l'onglet Réglages du menu pause et sont mémorisées sur l'appareil.

Conseil de test : lancer une course, déplacer le stick franchement à gauche puis à droite et vérifier que Pip/TOY RACER se décale sur la piste. Relâcher le stick doit recentrer le curseur et neutraliser la direction.

## Clavier — solo

| Action | Commande |
|---|---|
| Gauche / droite | Flèches ← → ou A / D |
| Saut | Espace |
| Boost | Maj (Shift) ou X |
| Pause / reprise | Échap |

## Clavier — deux joueurs (PC)

Le mode deux joueurs utilise un écran partagé et deux caméras indépendantes.

| Action | Joueur 1 | Joueur 2 |
|---|---|---|
| Gauche / droite | A / D | ← / → |
| Saut | W | ↑ |
| Boost | Maj (Shift) | Entrée |

Le mode deux joueurs est réservé au PC dans l'interface actuelle.

## Manettes — Gamepad API

Le jeu interroge les manettes via l'API standard navigator.getGamepads().

- **Joueur 1** : première manette détectée (index 0).
- **Joueur 2** : deuxième manette détectée (index 1), en mode deux joueurs.
- Direction : axe horizontal du stick gauche (zone morte 0,20) ou croix directionnelle gauche/droite.
- Saut : bouton A (index 0) ou Y (index 3).
- Boost : boutons B (index 1), X (index 2), gâchette droite (index 7) ou RB (index 5).

- Pause / reprise : bouton START (index 9, mapping standard).

La correspondance dépend du navigateur et du profil standard exposé par le pilote. Une manette Xbox 360 est utilisable si Windows et le navigateur la présentent avec un mapping standard. Le jeu affiche une notification lors de la connexion ou déconnexion d'une manette.

## Modes et contenu

- **Solo** : une course.
- **Deux joueurs** : course simultanée sur le même circuit, écran partagé.
- **Garage** : Pip, TOY RACER, NEON GT et FROST BUGGY.
- **Figures aériennes** : en saut, diriger à gauche ou à droite pour déclencher une rotation et gagner des points à la réception.
- **Pouvoirs** : bouclier (absorbe un choc), aimant (élargit la collecte des rings) et turbo (vitesse maximale temporairement augmentée).
- **Défis** : Classique, Time Attack et Ring Hunt (25 rings). Le meilleur chrono est mémorisé localement par niveau et défi.
- **Ghost racer** : la meilleure trajectoire personnelle est enregistrée sur l'appareil et affichée comme un véhicule fantôme translucide lors de la tentative suivante, pour comparer sa trajectoire.
- **Circuit** : distance augmentée de 200 % (environ 3 fois la longueur initiale), quatre loopings verticaux et virages amples.
- **Tremplins** : 12 rampes réparties sur le parcours, élargies à 11,45 unités pour couvrir presque toute la largeur de piste (11,6 unités). Elles déclenchent une impulsion de saut au franchissement.
- **Obstacles** : les anciens carrés rouges sont remplacés par 54 amas de rochers irréguliers. Leur échelle globale a été portée à 1,55 (soit +55 %), sans modifier les règles de collision.
- **Finale** : feux d'artifice restaurés en v0.5.0, en overlay plein écran aux couleurs de la médaille, relancés à l'affichage des résultats, avec bruitages d'explosion synchronisés (désactivables avec le son).
- **Environnements** : bâtiments néon, cristaux glacés, arches rocheuses ou colonnes de ruines sont ajoutés selon le circuit.
- **Niveaux** : Azure Coast, Neon Bay, Frostline, Red Canyon et Emerald Ruins. Les niveaux proposent cinq ambiances visuelles ; leurs tracés ne sont pas encore cinq circuits indépendants.

## v0.6.2 — menu pause, éclairage et soutien

- **Menu pause plein écran (v0.6.0)** : la scène, le chrono et le fantôme sont figés. Onglets Course (progression, temps, score, rings, meilleur combo, record, médaille, écart fantôme), Contrôles, Réglages (volumes musique/effets, qualité AUTO/FLUIDITÉ/BEAUTÉ, sensibilité et inversion de la direction, mémorisés sur l'appareil) et Sortie (recommencer ou menu principal, avec confirmation). REPRENDRE reste toujours visible en bas de l'écran.
- **Éclairage (v0.6.1)** : `OutputPass` (ACES + sRGB), exposition 0,9, bloom resserré, reflets de piste réduits.
- **Soutien facultatif (v0.6.2)** : bouton cœur « Soutenir via PayPal » à l'accueil et dans l'onglet Sortie du menu pause, ouvert dans un nouvel onglet. Le jeu reste gratuit, aucun contenu n'est conditionné au soutien.
- **Badge de version** : le menu affiche « V0.6.2 · SOUTIEN PAYPAL » (`version.json` 0.6.2) ; le contrôle anti-cache recharge une fois la page si un ancien build est servi.

## v0.5.0 — piste jouet, partage et version

- **Piste jouet orange pleine** : piste entièrement orange plastique brillant, murs latéraux relevés, rails jaunes épais, connecteurs de segments colorés, portiques booster mécaniques, blocs et crayons géants. **TOY RACER est le véhicule par défaut.**
- **Carte postale — MAIL + PNG** : à l'écran de résultats, le bouton principal envoie en un tap un mail avec la carte postale PNG en pièce jointe, objet « Regarde mon record ! », résultat et liens vers le jeu et le portail GAME-DOCK. Replis : MAIL OBJET + LIENS (mailto) et PNG SEUL.
- **Badge de version** : le menu affiche « V0.5.0 · PISTE JOUET ORANGE · MAIL + FEUX » ; un contrôle anti-cache (`version.json`) recharge une fois la page si Safari/Pages sert un ancien build.
- **Musique** : les 5 pistes Mikael Hellman sont hébergées dans le dépôt ; si un MP3 est absent ou illisible, une musique de secours WebAudio prend le relais automatiquement.

## Dépannage rapide

1. Vérifier que la course a bien démarré (les commandes ne pilotent pas le menu).
2. Sur mobile, vérifier que les commandes tactiles sont visibles au bas de l'écran.
3. Sur PC, vérifier que la manette apparaît dans les paramètres de contrôleurs du navigateur/du système.
4. Après une publication, fermer l'ancien onglet puis recharger complètement la page, et vérifier le badge de version au menu (V0.6.2) pour récupérer les derniers fichiers.
