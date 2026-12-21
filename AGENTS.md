# Hamburg Hbf

Three.js station explorer built with Vite. Preserve the current UI unless the task explicitly changes it. The model is illustrative and unsuitable for real-world navigation.

## Layout

- `src/main.js` runs the app and `src/model.js` assembles the station. Other modules sit in `src/` by area:
  - `core/`: batching, materials, lighting and the registration frame.
  - `plans/`: shared footprints, routes and stair openings.
  - `exterior/`: façades, signs and street vehicles.
  - `platforms/`: platforms, canopies, fittings and trains.
  - `interior/`: halls, bridges and interchange.
  - `city/`: CityGML, terrain and street data.
  - `walk/`: walking worlds, collisions and routes.
  - `ui/`: views, dialogs, language and input.
- `checks/` holds the checks, `docs/` the notes, `scripts/` the data builds and `tools/` the photo registration and pixel-art generators. `public/` is served as is.

## Geometry

- Work in metres. Y is up, rails are at Y=0, street and concourses at Y=8. +X points toward Kirchenallee and +Z toward Südsteg. `model.js` applies the 8 m offset to exterior groups. Check local transforms before placing geometry.
- Use `lod3-frame.js` for registration. Check dimensions against the Hamburg LoD3 CityGML and visible details against `images/`. Keep estimated geometry distinct from surveyed data.
- When available, read the relevant `notes` and `status` in `tools/photo-register/registrations.json` and compare the renders in `tools/photo-register/renders/`. For unregistered photos, use filenames, capture order and visible landmarks. Add or adjust poses with `npm run register`.
- DGM1 is unreliable beneath the station and bridges. Respect `terrain-grid.js` exclusions. Keep track beds, decks and tunnels at their modeled levels.
- Edit the relevant façade module. Reuse `workshop.js` batching and shared roof edges. Check joins from above, below and street level.
- Show businesses only as simple, unbranded storefronts that mark their location and footprint. Omit business names, logos, merchandise and shop interiors.
  The PHILIPS sign on the south façade (`south.js`) is a deliberate exception as a well-known landmark. Keep it, and add no other brand signs.

## Interior layout

- Compare EG and 1. OG separately on the [DB station map](https://db.info/hamburg-hbf/karte?gruppe=auto). Check stairs and lifts on the [Wege layer](https://db.info/hamburg-hbf/karte?gruppe=wege). Use annotated plans and `images/interior/` to distinguish walkable floors, enclosed rooms and voids. Map colours alone can be ambiguous.
- Use `wandelhalle-plan.js` for shared footprints and transforms. Join adjacent floor polygons in hall coordinates before rotating them into station coordinates. Use the same layout for visible geometry, walking surfaces and routes.
- EG has four passages to Nordsteg. The western one branches before the gallery stairs, west of the Gleis 13/14 lift. All four mainline lifts open toward Nordsteg.
- On 1. OG, keep the space above the west entrance aisle open. The central crossing continues between two enclosed blocks to the platform-side balcony. Both balcony ends are closed.
- The 13 m passages and 11 m Nordsteg deck extension are estimates. Check the deck edge and mainline stair positions against platform references before using them to place new structure. See the Wandelhalle section in `README.md`.

## Behavior

- `main.js` controls layer visibility. Check both `station(scene)` and the walking variant in `walk-world.js`.
- Keep `paths.js` routes, `stairwells.js` openings, walkable floors and `navigation.js` collisions aligned. Verify entrance markers spawn at their marked positions.
- Preserve camera pose across Exterior and Cutaway, including Platforms in Fly mode. Keep custom shaders compatible with logarithmic depth.

## UI

- Style is Pixel Day, matched to the favicon. Use the tokens in the `:root` of the Pixel Day section at the end of `style.css`. Add no new colours, except transit line colours.
- Layout lives in the rules above that section. The theme section sets only colour, frame, corner, shadow and type. Draw frames with `box-shadow` (`--frame`, `--drop`), never `border`, so boxes keep their size. Keep corners square and shadows hard, with no blur and no gradients. Only the compass, the touch flight stick and the route markers stay round.
- Panels use `--paper` with `--frame` and `--drop`. Add a new panel to the panel `:is()` list instead of styling it separately.
- Buttons come in three tiers. Add each new button to the matching `:is()` list:
  - **Plain:** transparent, `--glass-l` on hover.
  - **Secondary:** `--paper-2` with `--bevel-soft`.
  - **Primary:** `--blue` with `--bevel`. Use at most one per panel.
- Show state with `aria-pressed` or `aria-expanded`. Pressed buttons use `--blue` with `--bevel`. Use white text only on `--blue`, `--slate` or line colours.
- Type: Arial for text, `--mono` for labels, `small`, bearings and distances. Load no web fonts. The only outside request is the live departure feed (`core/departures.js`).
- Map pins are square, `--slate`, with a 2 px `--paper` border and a hard shadow. U-Bahn and S-Bahn pins, route-step chips (`--color`) and the route line keep their line colours. The route overlay blue must match the 3D walk route.
- Generate pixel art (logo, wordmark, favicons) with `node tools/favicons/build.mjs`, which writes to `public/`. Edit the generator, not the files in `public/`. Show pixel art at whole-number scales with `image-rendering:pixelated`: logo 48 px, wordmark 30 px (20 px at ≤740 px). Keep alt text on the wordmark.
- Keep the header height stable. Panels sit at fixed offsets below it, and `frameCutaway` and the cutaway pins measure the `header` bottom.
- Cutaway has no focus bar. Free walk starts from `#entryWalk`. Do not add view-specific bars under the nav.
- Breakpoints: 850, 740 and 600 px, plus `pointer:coarse`. Check every change at 1200×760 and 390×800, including touch controls.
- Icon-only buttons need `aria-label` or `title`. Keep the `:focus-visible` outline.

## Verification

For Wandelhalle or Nordsteg changes, run `node checks/wandelhalle-check.mjs` with Vite running. Inspect the entrance sightlines, passages and gallery from both levels. Use `node checks/free-check.mjs` to check circulation and headroom.

Run `npm run build` and relevant checks. The plain build leaves out the CityGML view and its data; use `npm run build:full` or the dev server to check it. See "Development, build and deployment" in `README.md`. `npm run check:offline` runs the checks that need no server. Browser checks use Chrome and `npm run dev` at `http://localhost:5173`, or `BASE_URL` if set; share their setup through `checks/lib.mjs`. `npm run check:ui` runs the UI checks and `npm run check` runs everything. Run the matching façade check or `node checks/camera-check.mjs`, `node checks/free-check.mjs` and `node checks/walk-check.mjs` as applicable. For UI changes, run `node checks/smoke.mjs` and `node checks/cut-check.mjs`. Screenshot all five views, the route walk, Free walk and the Exterior settings menu, on desktop and mobile. Inspect the changed views visually.
