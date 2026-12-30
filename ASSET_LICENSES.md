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
