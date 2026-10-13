# CLAUGO Tote — interactive product viewer

Studio viewer for the CLAUGO tote with open/closed models, five animated camera views, zoom controls, optional turntable, and responsive product presentation. Organizer and Shopify integration remain future work.

## Architecture

```
src/app/App.tsx                         page shell
src/components/viewer/ProductViewer.tsx layout, loading, fullscreen, debug
src/components/viewer/ProductScene.tsx  scene composition and framing inputs
src/components/viewer/ProductModel.tsx  glTF load, material color space, centering
src/components/viewer/ViewerCamera.tsx  pose, near/far, reset, load ease
src/components/viewer/ViewerControls.tsx orbit limits and touch mapping
src/components/viewer/ViewerLighting.tsx analytic studio lights and contact shadow
src/components/viewer/ViewerLoader.tsx  progress and load error
src/components/viewer/ViewerErrorBoundary.tsx
src/components/viewer/ViewerDebug.tsx   dev-only open / closed / reset
src/config/product.ts                   names, model paths, colour slots
src/config/viewer.ts                    framing and renderer limits
src/utils/model.ts                      bounds, camera distance, material samplers
src/types/product.ts                    view, presentation, product state
```

`ProductState` already carries `view`, `color`, `organizerVisible`, and a presentation mode (`default`, `open`, `organizer`, `organizerExtracted`, `whatFitsInside`). Phase 1 only renders `default` on the open model. Later phases should add poses inside `frameProduct()` and visibility inside `ProductModel` instead of replacing the viewer.

The camera pose is computed from the measured bounding box. `ViewerCamera` applies that pose. `ViewerControls` only supplies orbit input. A later timeline can write a new pose into the same camera without swapping the canvas.

## Commands

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
npm run inspect:models
```

`npm run dev` serves the viewer at `http://localhost:5173` unless that port is already taken.

## Assets

Original files are copied, never modified. Runtime paths:

| Role | URL |
| --- | --- |
| Open tote (Phase 1) | `/models/claugo/original/Qanta_Hapur.glb` |
| Closed tote | `/models/claugo/original/Qanta_Claugo.glb` |
| Staged textures | `/textures/claugo/original/` |

Both GLBs require `KHR_draco_mesh_compression`. The Draco decoder is local at `/draco/` so the viewer does not fetch a CDN. Only the open model is preloaded. The closed model loads on demand when Closed tote is selected.

`public/models/claugo/optimized/` and `public/textures/claugo/optimized/` are reserved. Do not replace the original runtime paths until an optimized copy is visually checked.

Production includes both GLBs. Unused external PNGs are omitted from `dist`; each model uses its embedded maps.

The optional FBX was left in place and is not part of the web app:

`/Users/enisgjini/Documents/transfer-01a10329/Qanta_Claugo.fbx`

### Replace a GLB

1. Copy the new file into `public/models/claugo/original/`. Do not overwrite a file you still need; add a new name if the delivery is a revision.
2. Point `CLAUGO_PRODUCT.models.open` or `.closed` in `src/config/product.ts` at that path.
3. Keep Draco, or the existing decoder will not be used and the file must be uncompressed.
4. Run `npm run inspect:models` and check the viewer. The app recenters and frames whatever bounding box it measures. It does not bake transforms into the file.

### Add a second colour

`CLAUGO_PRODUCT.colors` lists Ink (authored texture) and Cognac (`#874829`). The left swatches switch colors without moving the product or camera. Cognac recolors the blue print accents, preserving the dark ground and neutral details. Variants retain native 4K detail and use independent image sources to preserve reversible switching. Desktop hover exposes copyable color codes.

### Organizer, later

Keep `organizerVisible` false for customers. When the pouch is a named mesh or a second glTF, show it from `ProductModel` and aim `PresentationMode` `'organizer'` / `'organizerExtracted'` from `editorialAim()` in `src/utils/model.ts`. “See what fits inside” is the `'whatFitsInside'` pose, not a new page.

## Rendering notes

- Renderer: antialias, sRGB output, ACES, DPR capped at 2.
- Reflections come from four local softbox Lightformers captured into a 256px environment once per model state. No network HDR is required.
- Imported materials are preserved. Colour maps stay sRGB. Normal, roughness, metalness, and specular-intensity maps stay linear.
- The open GLB embeds diffuse and metallic-roughness only. It has no normal map. The external `qanta_normal.png` matches the closed file’s embedded normal and a different vertex count, so it is not applied to the open mesh.
- Contact shadows settle over 90 frames after loading. Optional slow turntable rotates the camera and stops on orbit interaction.
- `prefers-reduced-motion` disables damping, camera/model animation, and turntable.

## Optimization

Do not crush the GLBs just to lower the file size. The open file is about 4.1 MB because the mesh is Draco-compressed, but it still embeds 4096 PNG textures (diffuse plus metallic-roughness). The closed file is about 28 MB, mostly an uncompressed 4096 normal. GPU memory for each 4096 RGBA image is large on phones.

A later pass can write KTX2 / Basis or resized maps into `optimized/`, then switch the runtime path only after a side-by-side check of leather, stitching, and hardware. Keep normals, UVs, and topology.

## Deployment

The app is a static Vite build. On Vercel, set the framework to Vite, output directory `dist`, and leave the install command as `npm install`. No server, auth, or environment variables are required for Phase 1.

Shopify comes later: ship this viewer as a theme section or app embed, keep variant choice in product metafields, and leave cart and checkout on Shopify. Do not add a cart button in this preview.

## Inspection

The compact bottom dock contains an open/closed switch and an expandable camera panel with Overview/Front/Side/Interior/Detail. The panel supports Escape, outside-click dismissal, arrow-key navigation, and focus restoration. Zoom, reset, and turntable controls are public. Interior automatically selects the open model. Reset restores Overview and stops rotation.

## Brand opening

`ViewerOpening.tsx` runs a GSAP timeline once per viewer mount: six masked slices reveal the official logo on a dark stage, then the logo moves into the live header while the curtain lifts. The reveal lasts about 2.1 seconds, followed by a 1.15-second handoff; it waits for model readiness before the handoff. The viewer loads behind the overlay and stays inert until the opening ends. Model and color changes do not replay it. Reduced motion uses a short fade without the slice reveal or logo travel. GSAP contexts are reverted on unmount.

The canvas fills the complete `100dvh` stage at every breakpoint. Header, color, camera, and utility controls float over it; camera framing keeps the overview proportional without reserving canvas strips for controls.

Color changes use `fabricColorWipe.ts`: a GSAP-driven shader uniform blends the original and selected 4K maps along model height, with a feathered edge travelling down the fabric in about 1.25 seconds. Rapid toggles reverse the active front; reduced motion and initial model loads apply the selected texture immediately. Controllers restore shader hooks and cancel tweens when switching models.

## Color comparison

Compare in the bottom dock opens two real canvases, side by side on desktop and stacked on portrait mobile. Each pane owns a cloned model and independent materials, while sharing immutable source geometry and cached color textures. Comparison shows the selected color beside the other available color, with all color selectors hidden. Portrait mobile keeps only reset and fullscreen utility buttons, plus the compact inspection dock. `comparisonRig.ts` synchronizes camera position, target, and orientation without React updates per frame, transferring control to whichever pane receives input. Camera presets, zoom buttons, reset, open/closed state, and turntable remain shared. Done returns to the single viewer with the left pane's color. Comparison caps DPR at 1.5 on desktop and 1 on mobile.
