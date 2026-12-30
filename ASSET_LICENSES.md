# Asset provenance

- `src/StreetCartScene.js` — newly authored procedural Three.js geometry, generated canvas signage, plaster, brick, tile roof, glass and palette. No imported art, textures, third-party models, brand logos or purchased assets. Fictional shops/signage only.
- `vendor/three.module.js` — existing bundled Three.js revision 170, header `Copyright 2010–2024 Three.js Authors`, SPDX MIT. Upstream: https://github.com/mrdoob/three.js/tree/r170. Existing dependency retained unchanged.
- `index.html` — pre-existing Google Fonts references Fredoka and Plus Jakarta Sans; local fallback fonts available. Verify distribution/embedding terms before bundling native local fonts. No new font downloads introduced.
- `src/AudioManager.js` — existing procedural Web Audio. No newly generated audio or third-party audio assets in this slice.
- Existing legacy project art and backups retained. Provenance beyond code metadata not independently established; audit before importing/distributing any external assets.
