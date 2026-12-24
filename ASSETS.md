# Third-party assets and credits

## PBR surfaces — ambientCG (CC0 1.0)

The 1K JPG color, normal (GL) and roughness maps are self-hosted in `public/assets/pbr/` (extracted once from the ambientCG archives, no runtime download, no JSZip). If a local map fails to load, the procedural material is kept.

- Rock 054: https://ambientcg.com/view?id=Rock054 — rock/island material.
- Concrete 042 D: https://ambientcg.com/view?id=Concrete042D — concrete roadway.
- Metal 052 A: https://ambientcg.com/view?id=Metal052A — metallic trim/rails.

ambientCG confirms that its assets are released under CC0, including commercial use: https://docs.ambientcg.com/license/

## Music

- “Powers Rising” — Mikael Hellman & Lennart 3000, 3:18, instrumental cinematic electronic / synthwave with driving percussion, bass and electric-guitar layers.
- Used as the in-game background soundtrack, self-hosted at `public/assets/audio/powers-rising.mp3` (downloaded once from the artist's official MP3 host). The required credit is also displayed in the game menu. Playback starts from the player's Start action, loops during a run, pauses with the game, and follows the sound toggle.
- Licence: Creative Commons Attribution 4.0 (CC BY 4.0), including commercial games. Required credit: “Powers Rising” by Mikael Hellman — licensed under CC BY 4.0.
- Track and licence: https://mikaelhellman.com/tracks/powers-rising/
- Licence certificate: https://mikaelhellman.com/tracks/powers-rising/license.pdf
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

## Sound effects

The sea-wind bed, engine loop, jump, boost, pickup and collision cues remain generated at runtime with WebAudio. These are sound effects, not the music soundtrack.

## HDRI environment — Poly Haven (CC0 1.0)

- Studio Small 09, 1K HDR, self-hosted at `public/assets/hdri/studio_small_09_1k.hdr`.
- Source: https://polyhaven.com/a/studio_small_09 — Poly Haven assets are CC0: https://polyhaven.com/license
- If the local HDRI fails to load, a procedural RoomEnvironment fallback is used.

## Fonts — Barlow Condensed & DM Sans (SIL OFL 1.1)

- Self-hosted woff2 (latin subset) in `src/assets/fonts/`, bundled by Vite; no Google Fonts request at runtime.
- Barlow Condensed: https://fonts.google.com/specimen/Barlow+Condensed — DM Sans: https://fonts.google.com/specimen/DM+Sans
- Both are licensed under the SIL Open Font License 1.1: https://openfontlicense.org/
