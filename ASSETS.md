# Third-party assets and credits

## PBR surfaces — ambientCG (CC0 1.0)

The 1K JPG color, normal (GL) and roughness maps are self-hosted in `public/assets/pbr/` (extracted once from the ambientCG archives, no runtime download, no JSZip). If a local map fails to load, the procedural material is kept.

- Rock 054: https://ambientcg.com/view?id=Rock054 — rock/island material.
- Concrete 042 D: https://ambientcg.com/view?id=Concrete042D — concrete roadway.
- Metal 052 A: https://ambientcg.com/view?id=Metal052A — metallic trim/rails.

ambientCG confirms that its assets are released under CC0, including commercial use: https://docs.ambientcg.com/license/

## Music — Mikael Hellman (CC BY 4.0)

Five recorded tracks, one per stage, self-hosted in `public/assets/audio/` as
320 kb/s stereo MP3 (44.1 kHz), downloaded once from the artist's official MP3
host. No runtime download. Verified present in the remote repository on 2026-12-26 (5 MP3 in `public/assets/audio/`, the HDRI, 9 PBR maps and 5 woff2 fonts). If a track is missing or unreadable, a WebAudio fallback soundtrack plays instead (added in v0.4.1) so the game is never silent; it is a safety net, not the intended soundtrack. Integrated loudness
is matched across tracks (about −14.5 LUFS each). Playback starts from the
player's Start action, skips each track's quiet intro, loops, pauses/resumes
with the game, follows the sound toggle, and crossfades (fade out, then fade
in) when the stage changes. The credit line is displayed in the game menu.

| Stage | Track | Duration | Source |
|---|---|---|---|
| Azure Coast | “Powers Rising” | 3:18 | https://mikaelhellman.com/tracks/powers-rising/ |
| Neon Bay | “Synthwave Love” | 3:29 | https://www.mikaelhellman.com/tracks/true-love-synthwave/ |
| Frostline | “Vinterlands” | 3:14 | https://www.mikaelhellman.com/tracks/vinterlands-orch/ |
| Red Canyon | “Embers of Triumph” | 2:29 | https://www.mikaelhellman.com/tracks/ashes-of-triumph-hybrid/ |
| Emerald Ruins | “Earth” | 1:59 | https://www.mikaelhellman.com/tracks/earth-hybrid/ |

- Licence for every track: Creative Commons Attribution 4.0 (CC BY 4.0),
  including commercial games; the licence is also embedded in each file's
  metadata. Required credit: music by Mikael Hellman — licensed under
  CC BY 4.0 (track titles above).
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

## Sound effects

The sea-wind bed, engine loop, jump, boost, pickup, collision and finish-fireworks explosion cues remain generated at runtime with WebAudio. These are sound effects, not the music soundtrack.

## HDRI environment — Poly Haven (CC0 1.0)

- Studio Small 09, 1K HDR, self-hosted at `public/assets/hdri/studio_small_09_1k.hdr`.
- Source: https://polyhaven.com/a/studio_small_09 — Poly Haven assets are CC0: https://polyhaven.com/license
- If the local HDRI fails to load, a procedural RoomEnvironment fallback is used.

## Fonts — Barlow Condensed & DM Sans (SIL OFL 1.1)

- Self-hosted woff2 (latin subset) in `src/assets/fonts/`, bundled by Vite; no Google Fonts request at runtime.
- Barlow Condensed: https://fonts.google.com/specimen/Barlow+Condensed — DM Sans: https://fonts.google.com/specimen/DM+Sans
- Both are licensed under the SIL Open Font License 1.1: https://openfontlicense.org/
