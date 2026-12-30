# Changelog

## 2026-12-30 — first master-blueprint vertical slice (P0/P1)

- Recorded the active repository entry point, original checkpoint and actual implementation gaps in PROJECT_STATUS.md; prioritized BACKLOG.md.
- Added a dedicated, original procedural Street Cart diorama instead of adding walls to the old café: timber kiosk, service opening, equipment, storefronts, road and park. Street stations now have clean locked worktops and recognizable equipment. The legacy environment remains for later locations.
- Responsive landscape camera, drawer-aware framing, animated customers/staff and ambient pedestrian/vehicle detail. Existing station IDs, locations, prices, costs, progression and player saves retained.
- Added save recovery and durable offline earnings staging/claim; reset requires confirmation. Clear obsolete runtime orders at reset or location transition.
- Added 10 automated save/station/economy tests, verified the manual brew/serve/upgrade/reload browser flow and legacy fixture. Drawer content and order overlays no longer rebuild on every update; enlarged main landscape controls. No paid assets/services, Android rollout, store publication, or live ad/billing changes.

- Owner refinement: premium cream/brass/teal buttons, more detailed procedural roof/plaster/brick/glass textures, physical seating/decor/storage upgrades, actual espresso kiosk expansion, temporary scaffolding and construction feedback, role-stable staff with rank badges. Used SimCity BuildIt as a broad development/progression reference only; no EA assets. Verified purchase/reload and extra compact-landscape browser capture.

## 2026-12-30 — P1 realism pass

- Replaced placeholder street surface textures with offline CC0 photographic albedo and normal maps, added an HDR daylight reflection probe, and improved glass/metal response and directional shadows.
- Added a perspective management camera, extended the street and background architecture, detailed vehicles, trees, coffee equipment and storefronts. Reworked street characters to adult proportions with articulated limbs. Retained the original legacy location visuals and all gameplay/save IDs.
- Batched non-interactive static scenery by materials/shadow flags; separate moving objects and upgrade groups remain intact. Native-device performance and photoreal asset/model quality remain review gates.

## 2026-12-30 — P1 café management interface

- Reworked the HUD into compact business resource bars with original coin, gem and cart illustrations; isolated management tool buttons sit alongside the café world instead of one oversized pill. Replaced emoji navigation, row-card art and order bubbles with original shaded café equipment, staff, property, food and tool SVGs. No competitor artwork was copied.
- Rebuilt the management drawer and consistent settings, Empire, boosts and reward menus using subdued green enamel, pale steel/ivory, brass accents, readable labels, bulk controls, dedicated equipment imagery and clear disabled states. The manager can navigate with physical touch targets, and compact landscape still scrolls without covering the whole scene.
- Preserved simulation, progression, saved values, prices, location art, ad mocks and existing controls. Added browser UI regression through all five tabs, purchases, settings, four Empire tabs, boost popover, compact landscape and reload. Tested with optional on-demand rendering in software WebGL; real-device performance is not claimed.
