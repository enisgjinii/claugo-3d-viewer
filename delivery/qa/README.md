# CLAUGO delivery verification evidence

This folder is internal engineering evidence. The customer ZIP includes the readiness matrix and blocker note, not development screenshots, logs or this folder.

- `asset-search.json`: bounded repository/Desktop/Downloads/Documents asset search. No genuine organizer, native CLAUGO Blender project or second supplied color reference was found.
- `original-asset-summary.json`, model inspection text: actual supplied GLB nodes, meshes and maps.
- `optimization.json`: transfer sizes, SHA-256, identical decoded RGBA and original compressed geometry preservation. Original assets are untouched.
- `visual-optimization-comparison.json`: real original/optimized render comparison. Open pixels matched exactly; closed differences were minor browser decoding/render rounding (mean about 0.059 per channel).
- `shopify-theme-check.json` and `.txt`: actual Shopify CLI Theme Check, zero offenses. This does not establish live client theme installation.
- `browser-qa.json`: full production-build viewport matrix, Chromium and Playwright WebKit, with actual versions, console output and results. Tests cover loading, camera presets/interior, orbit, zoom, reset, color/open/closed switching, comparison, fullscreen where supported, focus, reduced motion, query validation and idle draw counts.
- `mobile-layout-qa.json`: regression after the supplied Android-browser screenshots, covering all seven requested sizes plus 360 x 638 and 740 x 390. Checks the compact control row, More/Escape, camera menu, interior/reset, colors, both model states and comparison in Chromium/WebKit. This supplements the earlier full interaction matrix.
- `mobile-framing-checks.json`: 288 projected bounding-corner checks using the actual GLB bounds and node transforms, with default controls, expanded camera menu and expanded More tools. The full canvas is retained; measured control clearance determines its camera projection.
- `smoke-qa.json`: rendered pixel changes for zoom and turntable, rapid color reversibility, explicit keyboard menu/arrow/Escape/Tab behavior, and no-WebGL fallback. Supplemental to the viewport matrix.
- `package-verification.json`: ZIP integrity/checksums and extracted runtime source build using the installed lockfile dependencies.
- `production-npm-audit.json`: zero production dependency findings. Baseline full audit records three high-severity development-tool chain entries through glTF CLI/micromatch/braces. No compatible patched braces release was available at audit time; an unrelated major tool downgrade was not applied.

`node scripts/verify-runtime.mjs` covers safe query choices, shared texture ownership/idempotent cleanup, independent comparison materials, and camera/target/quaternion synchronization from the right pane.

## Browser/device limits

Google Chrome is not installed locally; Chromium is the tested Chrome engine. WebKit 26.5 is browser-engine automation, not an executed native Safari acceptance test. Native Safari exists but the desktop was locked and could not be automated. Mobile touch is emulated. Chromium 390 x 844 executes a CDP touch pinch; mobile WebKit does not expose multi-touch automation here, so its zoom event and touch tap are checked, with physical pinch acceptance pending. Unsupported fullscreen is reported rather than counted as entered.

Known non-fatal warnings: upstream `THREE.Clock` deprecation; screenshot readback can produce GPU ReadPixels performance messages; the approximately 395 kB gzip viewer bundle exceeds the configured chunk warning. No actual runtime exceptions or failed asset requests are permitted in passing reports.

## GPU memory limits

Lossless WebP reduces network payload, not decoded 4096 RGBA maps. Each map with mipmaps is approximately 85 MiB. Open uses two maps; closed uses three; generated Cognac adds a diffuse map after use. Comparison has two independent WebGL contexts, so GPU uploads can duplicate even though CPU images and source geometry are shared. Mobile comparison DPR is capped at 1, idle drawing stops, and leases release unused GPU allocations. Physical mobile GPU memory acceptance remains pending. These measures do not justify a claim that all older phones are certified.

## Post-push verification

The authenticated Vercel project/deployment check and public production browser check happen after the delivery commit. Their live result is reported in the final response and saved as an ignored local evidence file, avoiding a commit/deployment verification loop. The canonical documented preview is the unsuffixed repository-name project: `https://claugo-3d-viewer.vercel.app/`. The `-7juk` project is a duplicate linked to the same main branch and is reported separately.
