# Asset provenance

- `src/StreetCartScene.js`, `src/StreetCharacter.js`, `src/StreetMaterials.js` — authored procedural Three.js geometry, signs, character models, leaf cards and generated fallback daylight environment. Original fictional storefronts; no imported competitor imagery or models.
- `assets/materials/` — free, locally bundled Poly Haven CC0 photographic surfaces and lighting, compressed for mobile. [Poly Haven license](https://polyhaven.com/license). Original author credits and precise source URLs, SHA-256 checksums and dimensions of derived assets are in `assets/materials/manifest.json`:
  - [Red Brick](https://polyhaven.com/a/red_brick) — Rob Tuytel.
  - [Asphalt Track](https://polyhaven.com/a/asphalt_track) — Dimitrios Savva.
  - [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) — Charlotte Baglioni.
  - [Wood Planks](https://polyhaven.com/a/wood_planks) — Amal Kumar.
  - [Clay Roof Tiles 03](https://polyhaven.com/a/clay_roof_tiles_03) — Amal Kumar.
  - [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) — Rob Tuytel.
  - [Rocky Ridge Pure Sky](https://polyhaven.com/a/rocky_ridge_puresky) — Greg Zaal and Jarod Guest. Derived low-resolution HDR reflection probe and tone-mapped background.
- `vendor/three.module.js` — existing bundled Three.js revision 170, header Copyright 2010–2024 Three.js Authors, SPDX MIT. Upstream: https://github.com/mrdoob/three.js/tree/r170.
- `index.html` — pre-existing Google Fonts references Fredoka and Plus Jakarta Sans; local fallback fonts available. Verify distribution/embedding terms before bundling native local fonts.
- `src/AudioManager.js` — existing procedural Web Audio. No newly generated audio or third-party audio assets in this slice.
- Existing legacy project art and backups retained. Provenance beyond code metadata not independently established; audit before importing/distributing any external assets.

- `assets/ui/icons.svg` — original internally authored vector artwork for BrewRush management controls, currency, detailed food, café equipment and other tools; no external icon pack or competitor assets. Locally bundled, no network dependency.
