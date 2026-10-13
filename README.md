# CLAUGO Tote — interactive product viewer

Phase 1 studio viewer for the CLAUGO tote. It shows the open bag, with a full orbit, restrained zoom, and a quiet editorial frame. Closed-bag inspection, the organizer, and Shopify are intentionally not customer features yet.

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
src/components/viewer/ViewerToolbar.tsx fullscreen and gesture hints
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
| Closed tote (dev inspection only) | `/models/claugo/original/Qanta_Claugo.glb` |
| Staged textures | `/textures/claugo/original/` |

Both GLBs require `KHR_draco_mesh_compression`. The Draco decoder is local at `/draco/` so the viewer does not fetch a CDN. Only the open model is preloaded. The closed model loads when Inspection → Closed is used in `npm run dev`.

`public/models/claugo/optimized/` and `public/textures/claugo/optimized/` are reserved. Do not replace the original runtime paths until an optimized copy is visually checked.

Production `vite build` omits the closed GLB and the external PNGs from `dist`. They are not requested by the customer build. `npm run dev` still serves them.

The optional FBX was left in place and is not part of the web app:

`/Users/enisgjini/Documents/transfer-01a10329/Qanta_Claugo.fbx`

### Replace a GLB

1. Copy the new file into `public/models/claugo/original/`. Do not overwrite a file you still need; add a new name if the delivery is a revision.
2. Point `CLAUGO_PRODUCT.models.open` or `.closed` in `src/config/product.ts` at that path.
3. Keep Draco, or the existing decoder will not be used and the file must be uncompressed.
4. Run `npm run inspect:models` and check the viewer. The app recenters and frames whatever bounding box it measures. It does not bake transforms into the file.

### Add a second colour

`CLAUGO_PRODUCT.colors` has one entry, `authored`, which means “use the materials in the GLB”. There is a TODO in `src/config/product.ts`. Add the real variant there — a material name, a texture set, or another GLB path — when it exists. Do not add a fake swatch. The stage already exposes `data-color` for that future control.

### Organizer, later

Keep `organizerVisible` false for customers. When the pouch is a named mesh or a second glTF, show it from `ProductModel` and aim `PresentationMode` `'organizer'` / `'organizerExtracted'` from `editorialAim()` in `src/utils/model.ts`. “See what fits inside” is the `'whatFitsInside'` pose, not a new page.

## Rendering notes

- Renderer: antialias, sRGB output, ACES, DPR capped at 2.
- Reflections come from a local `RoomEnvironment` PMREM, not a network HDR.
- Imported materials are preserved. Colour maps stay sRGB. Normal, roughness, metalness, and specular-intensity maps stay linear.
- The open GLB embeds diffuse and metallic-roughness only. It has no normal map. The external `qanta_normal.png` matches the closed file’s embedded normal and a different vertex count, so it is not applied to the open mesh.
- Contact shadow is subtle and baked for the static product. There is no auto-rotate.
- `prefers-reduced-motion` disables damping and the load ease.

## Optimization

Do not crush the GLBs just to lower the file size. The open file is about 4.1 MB because the mesh is Draco-compressed, but it still embeds 4096 PNG textures (diffuse plus metallic-roughness). The closed file is about 28 MB, mostly an uncompressed 4096 normal. GPU memory for each 4096 RGBA image is large on phones.

A later pass can write KTX2 / Basis or resized maps into `optimized/`, then switch the runtime path only after a side-by-side check of leather, stitching, and hardware. Keep normals, UVs, and topology.

## Deployment

The app is a static Vite build. On Vercel, set the framework to Vite, output directory `dist`, and leave the install command as `npm install`. No server, auth, or environment variables are required for Phase 1.

Shopify comes later: ship this viewer as a theme section or app embed, keep variant choice in product metafields, and leave cart and checkout on Shopify. Do not add a cart button in this preview.

## Inspection

In development, the Inspection panel can show Open, Closed, and Reset camera. That panel is stripped from production builds. Reset is the same action a later camera sequence will call.
