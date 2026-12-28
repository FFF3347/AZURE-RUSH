# AZURE RUSH — historique des versions

État réel au 2026-12-28 : **v0.6.3** sur main (badge « V0.6.3 · OBJET MAIL CORRIGÉ », `version.json` et `package.json` 0.6.3), publiée sur GitHub Pages à chaque push sur main. Aucune pull request ouverte (PR n°1 à n°9 fermées ; n°2 à n°9 fusionnées, n°1 fermée sans fusion).

## v0.6.3 — 2026-12-28 (PR n°9, fusion `5139b98`)

- Objet mail carte postale garanti « Regarde mon record ! » : bouton MAIL · OBJET GARANTI via mailto, MAIL + PNG conservé avec objet copié à coller si l'application mail laisse le champ vide.

## v0.6.2 — 2026-12-28 (PR n°8, fusion `5f7b7cb`)

- Bouton cœur « Soutenir via PayPal » à l'accueil et dans l'onglet Sortie du menu pause, nouvel onglet, mention « Facultatif. Le jeu reste gratuit. »
- Aucun contenu de jeu conditionné au soutien.

## v0.6.1 — 2026-12-28 (PR n°7, fusion `115eab8`)

- Éclairage corrigé : `OutputPass` en fin de post-traitement (ACES + sRGB), exposition 0,9, bloom resserré, reflets d'environnement de la piste réduits (`envMapIntensity` 0,3).
- Libellés « En mobilité » dans le menu pause.

## v0.6.0 — 2026-12-28 (PR n°7, fusion `115eab8`)

- Menu pause plein écran, scène/chrono/fantôme figés : onglets Course, Contrôles, Réglages, Sortie ; REPRENDRE mis en avant en permanence.
- Réglages mémorisés sur l'appareil : volumes musique/effets, qualité AUTO/FLUIDITÉ/BEAUTÉ, sensibilité et inversion de la direction.
- Ouverture par bouton Ⅱ PAUSE, Échap ou START à la manette.

## v0.5.0 — 2026-12-26 (PR n°5, fusion `b1cf659` ; documentation PR n°6)

- Piste jouet orange pleine, murs latéraux relevés, rails jaunes épais, TOY RACER par défaut.
- Carte postale MAIL + PNG en un tap (objet « Regarde mon record ! », liens jeu + GAME-DOCK), replis mailto et PNG seul.
- Feux d'artifice d'arrivée restaurés en overlay plein écran aux couleurs de la médaille.

## v0.4.1 — 2026-12-26 (PR n°4)

- Badge de version et contrôle anti-cache `version.json` ; audio en mobilité renforcé, musique de secours WebAudio en repli seulement.

## v0.4.0 — 2026-12-26 (PR n°3)

- Challenge complet : fantôme, médailles, combos ; carte postale par mail ; premier lot piste jouet.

## v0.3.3 / v0.3.2 / v0.3.1 / v0.3.0 — 2026-12-26 (PR n°3)

- Partage carte postale corrigé (PNG nommé, non vide) ; identité pseudo + véhicule ; feux d'artifice selon médaille ; qualité un bouton mémorisée ; flèche d'objectif.
- Carte postale de fin PNG 1200 × 630 ; médailles bronze/argent/or et combos jusqu'à ×5.

## v0.2.3 — 2026-12-25 (PR n°2)

- Durcissement du build et des assets auto-hébergés ; loopings raccordés, tremplins balayés, turbos double chevron, campagne 5 stages.
- Musiques Mikael Hellman CC BY 4.0 (MP3 320 kb/s), fondus WebAudio audibles en mobilité, bruitages discrets.

## Reste à construire

- Cinq tracés indépendants (les cinq ambiances partagent encore le même circuit).
- Practice par tronçons, records filtrés et classement fantôme local : proposition non retenue à ce stade.
