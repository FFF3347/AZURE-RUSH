# AZURE RUSH

**Un jeu de course arcade 3D original, rapide et jouable sur PC et mobile, construit avec Three.js.**

[**Jouer à AZURE RUSH**](https://fff3347.github.io/AZURE-RUSH/)

Pip, un petit robot coureur, fonce sur des pistes suspendues au-dessus d'un archipel. Le jeu propose une course solo, un mode deux joueurs sur PC, cinq ambiances de niveau et le choix entre Pip et une mini-voiture TOY RACER.

## Fonctionnalités

- Course 3D temps réel avec Three.js, tracé allongé de 200 % (+200 %, soit environ trois fois la distance initiale), quatre loopings verticaux, virages amples, obstacles, anneaux et boosts.
- **12 tremplins pleine largeur** : rampes de 11,45 unités sur une piste de 11,6 unités, elles déclenchent une impulsion de saut au passage sur toute leur largeur visible (détection balayée, impossible à traverser sans sauter), avec figures aériennes et bonus de réception.
- **Obstacles rocheux** : 54 amas de pierres irrégulières remplacent les anciens blocs rouges ; leur taille a été augmentée de 55 % pour une meilleure lisibilité en course.
- **3 pouvoirs temporaires** : bouclier anti-collision, aimant à rings et turbo.
- **3 modes** : Classique, Time Attack et Ring Hunt (objectif 25 rings), avec meilleur chrono mémorisé par niveau et mode.
- **Ghost racer** : fantôme de la meilleure course personnelle, enregistré localement par niveau (avec reprise des anciens fantômes par véhicule) puis rejoué lors de la tentative suivante, écart en direct affiché au HUD (+ devant / − derrière) et bilan à l'arrivée.
- **v0.6.2 — Soutien PayPal facultatif** : bouton cœur « Soutenir via PayPal » à l'accueil et dans l'onglet Sortie du menu pause (nouvel onglet, mention « Facultatif. Le jeu reste gratuit. »). Aucun contenu de jeu n'est conditionné au soutien. Badge « V0.6.2 · SOUTIEN PAYPAL », `version.json` 0.6.2.
- **v0.6.1 — Éclairage corrigé** : `OutputPass` en fin de chaîne de post-traitement (ACES + conversion sRGB), exposition abaissée à 0,9, bloom resserré et reflets d'environnement de la piste réduits (`envMapIntensity` 0,3) pour retrouver les couleurs orange pleines de la v0.5.0. Libellés « En mobilité » dans le menu pause.
- **v0.6.0 — Menu pause plein écran** : scène, chrono et fantôme figés derrière le menu ; onglets Course (progression, temps, score, rings, meilleur combo, record, médaille, écart fantôme), Contrôles (En mobilité / clavier / manette), Réglages (volumes musique et effets, qualité AUTO/FLUIDITÉ/BEAUTÉ, sensibilité et inversion de la direction, tous mémorisés sur l'appareil) et Sortie (recommencer ou menu principal, avec confirmation). Actions permanentes en bas : REPRENDRE mis en avant, RECOMMENCER, MENU. Ouverture par le bouton Ⅱ PAUSE en course, Échap au clavier ou START à la manette.
- **v0.5.0 — Piste jouet pleine + mail + feux restaurés** : piste entièrement orange plastique brillant avec murs latéraux relevés, rails jaunes épais, connecteurs de segments colorés, portiques booster mécaniques à roues latérales, blocs et crayons géants façon chambre de jeu, TOY RACER par défaut. Feux d'artifice d'arrivée restaurés en overlay plein écran aux couleurs de la médaille (cause : points WebGL attachés à une caméra absente de la scène, quasi invisibles), relancés à l'affichage des résultats. Carte postale : bouton principal MAIL + PNG en un tap (objet « Regarde mon record ! », résultat et liens jeu + GAME-DOCK, PNG validé en pièce jointe), repli MAIL OBJET + LIENS (mailto) et PNG SEUL.
- **v0.4.1 — Cache + son corrigés** : badge de version visible au menu, contrôle anti-cache (`version.json` + rechargement unique avec `?v=`) pour que Safari/Pages ne serve plus l'ancien build, bandes latérales orange pleine largeur sur la piste jouet. Audio : déverrouillage iOS renforcé et musique de secours WebAudio automatique si le MP3 du stage est absent ou illisible (assets binaires vérifiés présents dans le dépôt distant le 2026-12-26 : 5 MP3 Mikael Hellman, HDRI, 9 textures PBR et 5 fonts woff2 ; la musique de secours ne sert donc qu'en repli si un MP3 est absent ou illisible).
- **v0.4.0 — Piste jouet + carte postale mail** : lot visuel original esprit piste de jouet (rails orange brillants, bande centrale crème, anneaux orange autour des 4 loopings, piliers supports plastiques bleus/orange sous la piste suspendue, roues arrière XXL et échappements chromés sur les mini-racers), aucun logo ni asset de marque. Carte postale : bouton MAIL ouvrant un mail pré-rempli objet « Regarde mon record ! », résultat et liens jeu + portail GAME-DOCK ; PARTAGER reste en fichier PNG seul (compatibilité Outlook iOS v0.3.3) avec objet/résultat/liens copiés dans le presse-papiers à coller dans le mail ; liens aussi imprimés sur l’image.
- **v0.3.3 — Partage carte postale corrigé** : Outlook iOS recevait un fichier vide « no_name » quand le PNG était partagé avec titre et texte. Le fichier est désormais préconstruit et validé (PNG non vide, nom explicite `azure-rush-<niveau>-carte-postale.png`, taille affichée), partagé en fichier seul dans le geste du tap, texte du résultat copié dans le presse-papiers, téléchargement automatique en repli si le partage de fichier est indisponible.
- **v0.3.2 — Lot rapide** : identité immédiate (pseudo + nom du véhicule, bouton Passer, modifiable au menu, affichée aux résultats, sur le fantôme et la carte postale), feux d'artifice aux couleurs de la médaille sans bloquer les boutons, qualité en un bouton AUTO → FLUIDITÉ → BEAUTÉ mémorisée, flèche d'objectif en bord d'écran avec distance quand la cible sort du champ, gestes tactiles rappelés au menu.
- **v0.3.1 — Carte postale de fin** : à l’écran d’arrivée, bouton « Carte postale » générant une image PNG 1200 × 630 (capture de la scène, niveau, score, rings, chrono, combo, médaille et rang), partageable via la feuille de partage native (en mobilité) ou téléchargeable. Idée inspirée d’Amsterdam Schaatsen, visuel et code originaux, aucun asset tiers.
- **v0.3.0 — Challenge** : médailles bronze / argent / or par niveau, mémorisées localement et affichées sur les cartes du menu (bronze = finir, argent = 18 rings ou moins de 175 s, or = 25 rings et moins de 170 s) ; combos : rings, turbos, tremplins et figures enchaînés en moins de 4 s font monter le multiplicateur de score jusqu'à ×5, une collision sans bouclier casse la chaîne ; HUD combo + écart fantôme, meilleur combo et médaille à l'écran de résultats.
- **Décors dédiés** : skyline néon, cristaux de glace, arches du canyon et ruines de jungle selon le niveau.
- **v0.2.3** : fondus entre niveaux réellement audibles en mobilité (musique routée par des gains WebAudio, Safari ignorant `HTMLAudioElement.volume`) : fondu descendant de 1,6 s à l'écran de résultats, fondu montant de 1,8 s au niveau suivant, fondu croisé en cas d'enchaînement rapide. Bruitages discrets ajoutés/renforcés : moteur et vent selon la vitesse et le boost, turbo, tremplin, rings, réception, collisions, arrivée et clics d'interface.
- **v0.2.2** : bande-son enregistrée pleine qualité (MP3 320 kb/s stéréo, décodage float32) — « Powers Rising » réintroduite sur Azure Coast et quatre pistes comparables du même compositeur sur les autres stages, fondu descendant puis montant entre niveaux. La musique procédurale 8 bits de la v0.2.1 est retirée.
- **v0.2.1** : bords de route respectés hors bifurcations, décor replacé hors de la chaussée, transitions de cascades (saut, figure, réception, inclinaison) adoucies.
- **Arrivée et campagne** : portique d'arrivée à damier, ligne d'arrivée, décélération en roue libre après le franchissement, feux d'artifice, écran de résultats (rang S/A/B/C, chrono, rings, score) et enchaînement des 5 stages dans l'ordre Azure Coast → Neon Bay → Frostline → Red Canyon → Emerald Ruins, progression mémorisée localement.
- **Turbos en double chevron** jaune pulsé, lisibles de loin, remplaçant l'ancien rectangle lumineux.
- Grand final avec feux d'artifice au premier plan et explosions sonores WebAudio.
- **5 ambiances** : Azure Coast, Neon Bay, Frostline, Red Canyon et Emerald Ruins. Il s'agit actuellement de variantes d'ambiance visuelle, pas encore de cinq tracés indépendants.
- **Garage à 4 véhicules** : Pip, TOY RACER, NEON GT et FROST BUGGY.
- **Solo** et **deux joueurs sur PC**, avec écran partagé et caméras indépendantes.
- Commandes clavier, manettes via Gamepad API et commandes tactiles sur les appareils compatibles.
- Pipeline de rendu adaptatif : éclairage d'environnement HDRI (Poly Haven) avec repli studio procédural, matériaux PBR, cartes normales et de rugosité procédurales, réflexions IBL via PMREM, ombres PCF et ombres de contact.
- Post-traitement : ACES Filmic, bloom subtil, flou directionnel piloté par le déplacement caméra et anticrénelage SMAA. Le mode Éco désactive les effets coûteux ; les profils supérieurs les activent progressivement.
- Profils graphiques Auto, Éco, Équilibré et Élevé, adaptés au type d'appareil.
- Bande-son enregistrée 320 kb/s (une piste par stage) ; effets sonores et moteur générés en WebAudio.

## Jouer

Version en ligne : https://fff3347.github.io/AZURE-RUSH/

En mobilité, ouvrir le lien dans le navigateur, démarrer une course et utiliser le joystick virtuel à gauche ainsi que les boutons JUMP et BOOST à droite ; le bouton Ⅱ PAUSE ouvre le menu pause plein écran.

Sur PC, le mode deux joueurs est disponible depuis l'écran d'accueil. Les commandes détaillées sont documentées dans **[docs/CONTROLS.md](docs/CONTROLS.md)**.

> **Commandes tactiles :** le joystick tactile est câblé sur l'entrée de direction et prend en charge les événements Pointer et Touch. Après une publication, fermer l'ancien onglet puis recharger la page et vérifier le badge « V0.6.2 · SOUTIEN PAYPAL » au menu.

## Commandes — aperçu

| Action | Solo clavier |
|---|---|
| Diriger | Flèches ← → ou A / D |
| Sauter | Espace |
| Booster | Maj (Shift) ou X |
| Pause | Échap (ou bouton Ⅱ PAUSE en mobilité, START à la manette) |

Voir le [guide complet des commandes et manettes](docs/CONTROLS.md), notamment pour le mode deux joueurs et les manettes Xbox compatibles Gamepad API.

## Développement local

Prérequis : Node.js 22 recommandé.

```bash
npm install
npm run dev
```

Vite affiche l'adresse locale à ouvrir dans le navigateur.

Vérification syntaxique et compilation de production :

```bash
npm run check
npm run build
npm run preview
```

## Stack technique

- Three.js 0.188.0 (RGBELoader, PMREM, EffectComposer, UnrealBloomPass, SMAA, OutputPass)
- Vite 8.4.5
- JavaScript ES modules
- WebAudio pour les effets sonores
- GitHub Actions et GitHub Pages pour le build et le déploiement

## Matériaux et crédits

Les matériaux PBR proviennent d'ambientCG (licence CC0) et sont hébergés dans le dépôt (`public/assets/pbr/`), sans téléchargement tiers au runtime :

- [Rock 054](https://ambientcg.com/view?id=Rock054) — roches et îles.
- [Concrete 042 D](https://ambientcg.com/view?id=Concrete042D) — chaussée.
- [Metal 052 A](https://ambientcg.com/view?id=Metal052A) — rails et détails métalliques.

Chaque stage a sa piste enregistrée de Mikael Hellman (CC BY 4.0, MP3 320 kb/s stéréo hébergé dans le dépôt, niveaux sonores alignés autour de −14,5 LUFS), avec fondu descendant puis montant lors du changement de niveau : Azure Coast « Powers Rising », Neon Bay « Synthwave Love », Frostline « Vinterlands », Red Canyon « Embers of Triumph », Emerald Ruins « Earth ». Détails et licences dans [ASSETS.md](ASSETS.md).

## Build et publication

Chaque push sur main déclenche le workflow GitHub Actions :

1. installation reproductible des dépendances (`npm ci`, lockfile commité) ;
2. contrôle syntaxique avec npm run check ;
3. compilation avec npm run build ;
4. publication de l'artefact sur GitHub Pages.

[Voir les exécutions du workflow](https://github.com/FFF3347/AZURE-RUSH/actions).

## Pipeline graphique — limites techniques

Le rendu utilise une HDRI convertie en environnement PMREM pour l'éclairage indirect et les reflets des matériaux PBR. La HDRI Poly Haven (CC0) est hébergée dans le dépôt ; si son chargement local échoue, un environnement studio généré localement prend le relais.

Le flou de vitesse est une approximation basée sur le mouvement de la caméra, et non un buffer de vélocité par pixel. Les ombres de contact des pilotes sont des blobs doux complétés par les ombres directionnelles PCF. SMAA fournit un anticrénelage spatial ; le TAA accumulatif n'est pas activé, car l'historique temporel peut produire du ghosting sur une caméra de course rapide. Les reflets IBL sont physiquement basés sur l'environnement, mais ne sont pas des réflexions ray-tracées ni du screen-space reflection. En écran partagé, le post-traitement est volontairement contourné pour préserver les performances.

## État du projet

Version courante : **v0.6.2** (badge « V0.6.2 · SOUTIEN PAYPAL », `version.json` 0.6.2, `package.json` 0.6.2), fusionnée sur main le 2026-12-28 (PR n°8, commit de fusion `5f7b7cb`, commit de la version `cf4386d`). La v0.6.0 (menu pause) et la v0.6.1 (éclairage) ont été fusionnées le même jour (PR n°7, commit de fusion `115eab8`). Historique détaillé dans [CHANGELOG.md](CHANGELOG.md).

Prototype jouable en évolution. La compilation et le déploiement automatisés sont en place (chaque push sur main publie sur GitHub Pages). Le mode deux joueurs est conçu pour PC ; la compatibilité effective d'une manette dépend aussi du mapping fourni par le système et le navigateur. Les cinq ambiances partagent encore un même tracé : cinq circuits indépendants restent à construire.

AZURE RUSH est un dépôt de production indépendant. Son intégration dans GAME-DOCK intervient après validation de la version distribuée.

## Licence

Code du jeu : MIT. Les matériaux tiers conservent leurs licences respectives ; voir [ASSETS.md](ASSETS.md).
