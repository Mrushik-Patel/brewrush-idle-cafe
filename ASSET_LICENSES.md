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

## Detailed location assets (30 Dec)
- [Outdoor Table Chair Set 01](https://polyhaven.com/a/outdoor_table_chair_set_01), James Ray Cock, CC0; [Coffee Cart 01](https://polyhaven.com/a/CoffeeCart_01), Joe Seabuhr, CC0; [Modular Urban Apartments Facade](https://polyhaven.com/a/modular_urban_apartments_facade), James Ray Cock, CC0. The first two 1K glTF models are packaged as GLB with 512px texture maps; the facade is a selection of original window/door/trim meshes with repacked accessors and compressed maps. Source MD5, output SHA-256, provenance and modifications are recorded in `assets/models/manifest.json`. No runtime network calls or paid assets.
- [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01), Rob Tuytel, CC0; [Tree Small 02](https://polyhaven.com/a/tree_small_02), Rico Cilliers, CC0. Beach color/normal maps and a cropped opacity/color leaf card from the original tree atlas are bundled locally. Details in `assets/materials/manifest.json`.
- `vendor/GLTFLoader.js`, `vendor/BufferGeometryUtils.js` from [Three.js r170](https://github.com/mrdoob/three.js/tree/r170/examples/jsm), MIT, local import-path adjustment only. License retained as `vendor/THREE-LICENSE.txt`.
- Generated wave normals and surf curves, building/venue geometry, aircraft, foliage placement and character meshes are original programmatic assets.

- `vendor/Reflector.js` — original Three.js r170 example object from https://github.com/mrdoob/three.js/blob/r170/examples/jsm/objects/Reflector.js; MIT, existing `vendor/THREE-LICENSE.txt`. BrewRush defines its own ripple/fade shader variant in `src/DetailedLocations.js`; no third-party paid shader or source assets.

## Real-scale street refinement
- [Street Lamp 01](https://polyhaven.com/a/street_lamp_01), Josh Dean, CC0; actual cast-iron model with original geometry and baked 512px PBR texture maps.
- [Wide Street 02](https://polyhaven.com/a/wide_street_02), Sergej Majboroda, CC0; the original HDR photo is reduced in linear space to a 256x128 reflection/illumination probe. The existing sky remains the background.
- [vsim MakeHuman character library](https://github.com/kunalkushwaha/vsim/blob/main/packages/assets/library/CREDITS.md), MakeHuman/MPFB 2 (CC0 generated body, skin, clothing, shoes). The included `suited.glb` is geometry-decimated and texture-optimized; its walk derives from CMU Graphics Lab Motion Capture Database subject 07 trial 01 (free for all uses); other clips are vsim-authored (MIT; copied `vendor/VSIM-LICENSE.txt`). Runtime shirt tinting and hair/hat additions are original. Original data hashes are recorded in the asset manifests.
- `vendor/SkeletonUtils.js` is from [Three.js r170](https://github.com/mrdoob/three.js/blob/r170/examples/jsm/utils/SkeletonUtils.js), MIT (existing `vendor/THREE-LICENSE.txt`).

### V8.1 Cozy Café authored models
All four models below are independently verified CC0 on their respective original asset pages (https://polyhaven.com/license). Original glTF and included dependency MD5 values plus processed GLB SHA-256 and preparation are recorded in `assets/models/cozy-source-manifest.json`. Meshes and AO/roughness/metalness/normal/diffuse channels kept; textures downsampled and embedded offline to limit download.
- Strawberry Chocolate Cake — Kuutti Siitonen, https://polyhaven.com/a/strawberry_chocolate_cake
- Steel Frame Shelves 02 — James Ray Cock, https://polyhaven.com/a/steel_frame_shelves_02
- Dining Chair 02 — James Ray Cock, https://polyhaven.com/a/dining_chair_02
- Round Wooden Table 01 — Ulan Cabanilla, https://polyhaven.com/a/round_wooden_table_01

### V8.2 bright architectural and landscape materials
New scans individually verified CC0 from Poly Haven: White Plaster 02 (Rob Tuytel, https://polyhaven.com/a/white_plaster_02), Marble Tiles 02 (Amal Kumar, https://polyhaven.com/a/marble_tiles_02), Leafy Grass (Charlotte Baglioni, https://polyhaven.com/a/leafy_grass). Original MD5 and processed maps/SHA-256 in assets/materials/manifest.json. Source diffuse color normalized toward clean pale architectural surfaces or maintained green grass; independent normal and roughness maps preserved. All files offline and 512 px; no paid API.
