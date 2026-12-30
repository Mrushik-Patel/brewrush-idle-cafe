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

## 2026-12-30 — mobile and location rendering regression

- Removed the active legacy scene switch: all five locations now use detailed, locally rendered environments with location-specific architecture, materials and cabinetry. Cozy Cafe is a brick bakery cutaway, Airport Lounge a glazed terminal and aircraft apron, Rooftop Cafe an elevated pergola and skyline, Beach Resort a boardwalk with scanned sand and reflective rippled water. Station IDs and service-spine interfaces are reused; deeper per-location customer routes remain a subsequent simulation task.
- Added locally bundled CC0 bistro seating, commercial coffee trolley, selected architectural door/window modules and a real foliage-texture card. Each location has its own material finish and visible saved upgrade groups; loading a failed model preserves procedural fallback furniture/openings. Dedicated resources are disposed on location change; shared geometry/materials remain cached.
- Adjusted short landscape framing, touch pan/pinch handoff, optional browser fullscreen and compact HUD. Order bubbles now group same-recipe waiting customers visually (not economically) with an order count; markers are kept clear of top HUD.
- User reported cartoon feel after the first realism screenshot. These changes improve realistic surface/asset detail but **do not claim full photorealism**. Human/vehicle model quality, architectural polish, animations and measured physical-phone performance still need further work.

## 2026-12-30 — staged growth, dining and physical empire

- Real dining: paid customers exclusively reserve available physical chairs, route around the counter/other tables, sit with articulated hips/knees and a cup, sip, stand, release the reservation and leave. The next customers can still use the queue. No duplicate order credit; city change clears transient customers and reservations without touching saved earnings.
- Rebalanced runaway exponential drink prices, stacked multipliers and fictitious throughput. Future auto rate is bounded by actual modeled arrivals and station/barista capacity; retained café earnings are counted once, capped and separated from current activity; expired temporary boosts cannot multiply hours of offline income. Milestone-based recipe, staff, upgrade, city, property, investment and factory gates, bounded station bulk buys, capped VIP cooldown and a longer mission chain make growth gradual. Existing cash, gems, station levels, staff levels, ownership, and claims are retained. Moving cities pays the displayed cost and retains any remaining cash (minimum $50 seed), stores previous local operational levels, and starts the next café's equipment/staff. No automatic reset.
- Empty station sites become equipment only after purchase; physical café wings, prep kiosks and additional equipment/shelving appear at named Espresso milestones, with construction effects.
- New separate 3D Real Estate and Production Districts are available through the Empire tabs; actual owned properties/facilities appear, unowned plots remain empty, facility levels grow footprint/stock/storage/equipment, successful purchases reveal the construction. A clear return button restores the café without interrupting its background simulation.
- Graphics refinement: high-quality clearcoated hard surfaces, subtle emissive signs/lights, articulated elbows and sitting poses, lightweight wind-deformed parasols, actual high-preset planar water reflection with ripple distortion and fade, and distance haze; ordinary phones retain the PBR reflection-probe water and no costly extra reflection pass. This is not full cloth physics, a true volumetric lighting solver, or a photorealistic skinned human/vehicle asset library. Realism remains an owner acceptance gate.

### Real-scale streetscape and skinned pedestrians
- Rebuilt the street's surrounding architecture with upper storeys, repeated real window modules, lintels, balconies, corner pipes, parapets and retail storefronts. Broadened the road, added drain grates and real-size traffic vehicles with curved body panels, wheel rims and glazing. Reworked the kiosk's service wall and cabinetry; all interactive stations and construction state remain in place.
- Added actual CC0 cast-iron street lamps and a photographed urban HDR reflection probe; improved streetscape materials, curved umbrella fabric and irregular foliage crowns.
- Replaced procedural customer, employee and ambient pedestrian shells with textured skinned human meshes, original mocap walk/idle and articulated seated/work poses. The old controls remain as safe fallback and the chair/hip position, customer payment, state and saves are unchanged.
- This is a real-time mobile-oriented visual improvement, not a claim of photorealistic parity with SimCity BuildIt; hardware performance, varied realistic human models and complete venue polish are still open.

### Explorable city fabric and camera
- Street Cart and Cozy Cafe now sit within one locally rendered 134 × 114 m navigable municipality: connected roads, marked intersections, residential and office blocks, rooftop equipment, public parks, a marked car park, moving neighborhood traffic and planted public space. Existing playable cafe footprint, order routes, seat reservations, purchases, economy and save version remain intact.
- Added a city overview HUD button, ground-projected pointer/touch panning, pinch zoom, wheel zoom, larger bounded camera travel, more overhead overview framing and a one-tap reset. Other location and empire camera bounds remain appropriate for their layouts. Directional shadows follow the view, and independently batched block geometry switches to lighter matching facades at overview distance.
- Original geometry and generated facade materials reuse previously licensed cached surface maps and foliage. No extra asset downloads, paid APIs or release. Full city-building economy, photoreal graphical parity and actual Android GPU performance are still open.

## V8.1 — Cozy Café realistic art vertical slice
- Owner's strict realistic direction and subsequent bright, detailed city-reference palette captured in ART_DIRECTION_V81.md. Kept the recoverable prior city checkpoint and did not expand the map.
- Rebuilt Cozy's architectural shell and independent commercial front counter, glass entrance/storefront, full roof/parapet with automatic management cutaway, real-scale preparation and utility zone, sink, refrigeration, cabinet hardware, power sockets, vents, interior seating and display. Added four individually licensed authored GLB models (table, chairs, steel shelf, cake) with embedded PBR textures. Added contact-shadow approximation and realistic lane/crossing/drain/planting detail to its block.
- Existing orders, station positions, saved levels and progression unchanged. Interior seats use measured chair seat-surface raycasts and existing exclusive reservations/routes/payment; path around the café side walls. User-visible tests verify actual indoor seating, sip/stand and release, no double payment.
- Brighter neutral daylight, cool blue glass and restrained vivid urban color; original compact blue/turquoise/porcelain controls, gold action accents. Added Cozy Day/Night/Auto illumination and Ultra rendering quality. At overview, full roof and storefront are visible and order overlays remain hidden until returning to the café.
- No new map extent, no paid assets/API, no main merge or public release. High-end city-sim quality, varied people, hardware profiling and complete V8.1 gate remain open.
