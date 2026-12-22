# AZURE RUSH

**An original high-speed 3D arcade runner built with Three.js.**

A bright tropical archipelago, suspended coastal tracks, a vertical loop and Pip — a tiny coral-and-ivory crawler robot with a cyan visor and a big attitude.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Production build: `npm run build`.

## Controls

- **Left / Right** or **A / D**: steer
- **Space**: jump
- **Shift** or **X**: boost
- **Escape**: pause
- Touch controls appear on touch devices.

## Stack

- Three.js **0.188.0**
- Vite **8.4.5**
- JSZip for extracting CC0 PBR archives
- Custom arcade movement and track-relative physics
- WebAudio procedural engine and feedback SFX

## CC0 PBR materials (loaded and used in-game)

The game downloads 1K JPG PBR archives from ambientCG at runtime and extracts their real color, normal and roughness maps with JSZip:

- [Rock 054](https://ambientcg.com/view?id=Rock054) — CC0; rock/island surfaces.
- [Concrete 042 D](https://ambientcg.com/view?id=Concrete042D) — CC0; road surface.
- [Metal 052 A](https://ambientcg.com/view?id=Metal052A) — CC0; rails and metal details.

ambientCG publishes these assets under CC0, including commercial use. The project does not ship modified copies of the archives; maps are fetched from ambientCG.

## Audio

The current prototype uses original WebAudio synthesis for the engine, ring pickup, jump, boost and collision cues. A royalty-free Pixabay whoosh is documented as an audio direction/reference: [Whoosh Effect — DRAGON-STUDIO](https://pixabay.com/sound-effects/film-special-effects-whoosh-effect-405447/), available under the Pixabay Content License. A downloadable MP3 asset will be bundled in a later audio pass once its direct media file and redistribution conditions are verified.

## Performance approach

- One draw call for the main road mesh and instanced cliff rocks.
- Moderate shadow-map resolution and capped device pixel ratio.
- Procedural sky, ocean shader and lightweight hero rig.
- No static-image backgrounds: the environment is real-time 3D geometry and shaders.

## Status

Prototype foundation / first playable pass. Browser build and gameplay tuning still need QA on the target PC (BigPCdeFred was offline during initial implementation). This is a separate source project; GAME-DOCK will only receive a validated distribution build.

## License

Game source: MIT. Third-party PBR assets remain CC0 at ambientCG. Pixabay audio reference remains under the Pixabay Content License.
