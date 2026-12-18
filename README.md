# Komorebi · 木漏れ日

[![Komorebi in spring, with a pink cherry tree and Sumi outside the shop](web/komorebi.jpg)](https://komorebi-plant-shop.vercel.app/)

**[Explore the shop](https://komorebi-plant-shop.vercel.app/)** · [Download the one-minute film](https://github.com/dannystuart/komorebi-plant-shop/releases/download/v1.0.0/Komorebi-Blush.mp4) · [Get the offline shop](https://github.com/dannystuart/komorebi-plant-shop/releases/download/v1.0.0/Komorebi.html)

Komorebi is a miniature 3D plant shop. Shake the cherry tree, walk through the red curtain, then head upstairs to make a pot. Come back after sunset to see the lanterns glow.

## Visit the shop

Open [the live shop](https://komorebi-plant-shop.vercel.app/) in a recent version of Chrome or Safari. Give it a moment to set up the shop. For an offline visit, download **Komorebi.html** and open it in your browser. The file includes the sounds, type, artwork and lighting.

| Try this | What happens |
| --- | --- |
| Drag, scroll or pinch | Turn and zoom. Hold Shift and drag, or slide two fingers, to move the view. |
| Tap a plant | Watch it dance. New plants earn flower coins. Double-tap a detail to look closer. |
| Tap the front doorway or press Enter | Go inside or leave. |
| Tap the garden door behind the counter | Swing it open or shut. Tap the stone step while it’s open to walk through. |
| Tap the floor, use W A S D or the round pad | Walk. Drag or use the arrows to look around. Q and E lower or raise your head. |
| Tap the big wooden sign | Visit the workshop upstairs. Look behind you for the balcony. |
| Press 1 to 8 or use the view menu | Jump to a favourite spot. Try 7 for the back garden or 8 for the window. The square brackets cycle through the views. R resets the camera. |
| Tap the palette beside the camera outside | Try six background colours. Choose + to mix your own. Sage brings back the original green. Your choice carries over to photos. |
| Open the clock | Change the time and brightness. T plays a full day in three minutes. |
| Press C | Drag the divider to compare direct light with the full scene. L switches reflected light on or off. |
| Press P | Take a clean photo. The HDR option keeps extra detail in highlights on supported devices. |
| Press B, M or H | Open your bag, switch sound on or off, or find help and picture quality. Escape closes a panel. |

Start with 25 flower coins. Try turning one of the four window pots in your hands. Buy a favourite with coins and look for it beside Sumi, the shopkeeper. No real money changes hands.

Making a pot upstairs is free. Pick a shape, glaze and painted pattern, then turn the wheel. Leave the finished piece there or display it outside. The workshop keeps one design at a time. The three friends hidden around the building unlock an extra glaze. Try it after sunset.

The shop remembers your coins, finds, purchases, latest pot and background colour in the same browser where storage is allowed. Moving the file, changing browsers or clearing saved data may start a new collection. Private browsing can forget your progress when you close the window.

## The miniature

The first of four supplied images set the opening angle, proportions, peach and jade palette, blossom canopy and cat-eared shopkeeper. The other three informed the side and rear elevations. A fifth illustration inspired the celadon background, cedar blinds, red maples and orange parasol. Find a pine bonsai by the till and another on the garden bench. Where those views disagree, the shop has one consistent floor plan. The sign reads 木漏れ日, the shop’s name.

Three generated studies explored the shop floor, the pottery table and an upstairs workshop. The two floors, terrace and all the objects you can inspect are modelled in code. The interiors share the exterior footprint. The garden step, tools and plants sit on the same paved base. The lane, stepping stones and distant houses beyond that edge are scenery.

I used the displays at [Kakusen-en](https://en.japantravel.com/tokyo/kakusen-en/38678) to study spacing and plant silhouettes, and photographs of [Botanize](https://tokosie.jp/green/6096/) to study daylight on leaves and ceramics. The [Hanacho catalogue](https://hanacho.theshop.jp/) and [Tokyo 99 photographs](https://qdymag.com/news/445) helped with the scale of individual objects. These photographs are visual references only.

## Rebuilding the experience

The rest of this guide is for anyone editing the project. This copy includes the prepared artwork and lighting, so the normal build requires only Node and pnpm. Tested with Node 24.4.1 and pnpm 10.29.3.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm build
```

Open `dist/index.html` directly. You can rename it to `Komorebi.html`. To edit the shop with live updates, use `pnpm dev`. Vite serves it locally at [127.0.0.1 on port 5267](http://127.0.0.1:5267/). Work from local storage so large generated files stay available.

Use `pnpm build:web` to build the hosted version in `web-dist`. Run `pnpm exec vite preview --mode web` to try it locally. The hosted version loads the lighting in parallel and caches unchanged assets between visits. Vercel reads the build settings from `vercel.json`. If you publish your own copy, change the site address in `vite.config.ts` so the link preview points to your site.

### Where to edit

| Area | Starting point |
| --- | --- |
| Scene layout and creation order | `src/world/world.ts` |
| Rolled edges, turned profiles and other geometry | `src/world/clay.ts` |
| Building, rooms and planting | `src/world/plan.ts`, `building.ts`, `interior.ts`, `loft.ts`, `garden.ts`, `spring.ts` and `botany.ts` |
| Collectibles and wheel | `src/world/pottery.ts`, `wheel.ts` and `src/engine/throw.ts` |
| Camera transitions and navigation | `src/engine/camera.ts` and `controls.ts` |
| Events, sound, animation and progress | `src/engine/shop.ts`, `garden-sounds.ts`, `motion.ts`, `petals.ts` and `journal.ts` |
| Lighting, shadows and display | `scripts/transport.cpp`, `src/engine/sky.ts`, `renderer.ts`, `shading.ts` and `contact.ts` |
| Menus and controls | `src/interface` |
| Graphics and lettering | `scripts/art.ts` and `src/world/art.ts` |

Run `pnpm art` to redraw the print and material atlases and rebuild the Japanese sign outlines. The four small bag thumbnails are included under `assets`. Recalculate the light after any change to geometry, normals, base colours, source positions or mesh ordering. A matching vertex count alone cannot verify that an old lighting table still fits.

### Light transport

Three.js handles geometry buffers, cameras and WebGL 2 drawing. The shop uses its own light solver, material shaders, soft shadow sampling, contact shading and colour transform.

1. The offline solver builds a bounding volume hierarchy over the shop at rest. The release model draws up to 2,996,748 triangles, with 1,895,295 vertices and 38 local sources, including the porch lamp. The draw list omits collapsed sign faces using the same area cutoff as the solver. It traces 384 cosine-weighted directions per vertex, samples light visibility, then propagates diffuse colour between surfaces for six bounces.
2. Ten independent source fields describe the sky, five sun positions, moon and three groups of local lights. Separate direct terms make the comparison view possible. The solver packs the results into 40 bytes per vertex before compression.
3. The running shop mixes these fields with the clock and lamp controls. Direct sun and moon direction, soft shadows and material highlights update live. The garden door has separate open and closed lighting. A second solve with the leaf rotated around its hinge is saved as a sparse set of differences. The renderer blends those values by how far the opening is exposed. The other moving objects retain their resting indirect light. Their shadow lookups follow the pose used to draw the cached shadow, so small movements do not expose stale bands across the surfaces. Window and lamp reflections are approximate.
4. On compatible devices the renderer keeps light in half-float HDR until the display pass. The browser shows a tone-mapped image. Save a PNG for a finished picture or an OpenEXR for scene-linear half-float RGB, with sRGB primaries and a D65 white point. Devices without floating-point render targets use a lower-range fallback and omit the HDR button.

To recalculate the lighting, install a C++17 compiler and run `pnpm bake` followed by `pnpm build`. Allow several GB of working memory for the full solve. Temporary files go to `.checks/bake` unless `BAKE_DIR` is set. The release command uses 384 rays for each door position, 5 workers and 6 bounces. For a faster draft use `sh scripts/bake.sh 96 5 4`. Both commands replace `assets/glow.gz` and `assets/garden.gz`. Restore or rebuild both files from the same run before release.

### Movement and rest

At a fixed elevation and zoom the orbit uses the same target, distance and field of view all the way around. Its framing reserves the room Sumi and the displayed pot need at their closest approach.

After the camera and interactions settle, the renderer holds the lit shop and its depth. It then draws only petals, fireflies or dust over that image at about 30 frames per second. Each particle tests the stored depth so it can pass behind a branch or the roof. Sumi and the leaves resume from the same pose as soon as the view changes. Reduced motion and still night interiors need no further draws. The day cycle stays live when playing. Hiding the tab suspends drawing and sound.

### Checks and captures

Run these from the project root after building. Browser checks use Playwright and an installed copy of Chrome by default. The WebKit check needs `pnpm exec playwright install webkit` once. The transport check uses the C++17 compiler. Set `PICS` to a folder to keep screenshots from the main interaction test.

```sh
pnpm test
W=390 H=844 D=2 M=1 pnpm test
WEBKIT=1 pnpm test
pnpm test:spring
pnpm test:garden
M=1 W=390 H=844 D=2 pnpm test:garden
pnpm test:fit
pnpm test:sign
pnpm test:clock
pnpm test:light
pnpm test:transport
pnpm performance
```

- The interaction test explores the building, purchases the collection, finds the hidden friends, works the wheel and checks saved progress. The narrow-screen run simulates touch on a phone.
- The spring check drags through full turns with and without a displayed pot. It measures vertical drift on wide and narrow screens, tries all six backgrounds and a custom colour, reloads and checks rest and wake behaviour.
- The sign check recreates twelve camera positions from the film and reads the light values before the glow effect. It catches single-frame flashes and black squares on the lettering.
- The lighting test compares the split view to direct and reflected frames and independently reads the exported EXR. The transport test isolates a floor lit by reflection from differently coloured surfaces.
- The garden test operates the door from each side, crosses the step and checks the camera path. The fit check samples moving plants and swinging lanterns against nearby surfaces and tests walking through the garden and balcony doors at three frame rates. The clock check scrubs the full day on desktop and narrow displays, measuring the position and width of both sliders.
- With `pnpm dev` running in another terminal, use `pnpm visibility` to compare 232 views and door positions with and without geometry rejection. Every pixel should match. Use `pnpm test:sway` to compare the moving cacti against a control with shadows redrawn every frame.
- The movement check reports frame counts, frames per second, median interval, 95th percentile and long gaps for both animation callbacks and presented frames. To omit the recording pass use `node scripts/movement.mjs '{"noCast":true}'`. When the device stays busy, Auto reduces edge sampling and limits pixel density. The model stays intact, and photos still use the full resolution and sampling rate. Load, display size and graphics hardware affect results.
- `pnpm gallery` renders twenty-six stills and a sheet with all six backgrounds in `.checks/gallery`. `pnpm tour` renders the 60-second film and its original soundtrack in `.checks/film`. Run `pnpm tour:blush` for the same shots with a pink opening in `.checks/blush`. The pink fades as the camera enters the shop. Blush keeps the score and omits the two tree sounds. To hear that mix separately, `node scripts/tour.mjs sound blush` writes stereo audio to `.checks/sound/spring.f32` at 44.1 kHz. Both films require FFmpeg with libx264 and AAC. Set `W`, `H` and `FPS` for smaller previews.
- To make a draggable comparison with a previous build, run `node scripts/compare.mjs /path/to/earlier.html` after building. The two copies must support `?studio`. The output in `.checks/comparison` includes the camera-matched stills and synchronised orbit clips. This capture also requires FFmpeg.
- The optional `?studio` query exposes the camera and shop to the capture scripts. The separate `?test` rig in `src/studio.ts` is available in development only.

Third-party software and type licences are in [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt) and embedded in the standalone page.
