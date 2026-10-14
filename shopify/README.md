# CLAUGO Shopify section

Status: **Shopify integration package ready for installation.** It has not been installed or validated in the client theme. No client store/theme identifier or authorized theme access was supplied.

The section embeds the existing hosted viewer. It does not alter the cart, checkout, product form, theme JavaScript, or Shopify variants.

## Installation

1. Open Shopify Admin.
2. Go to Online Store.
3. Open Themes. Work on a duplicate of the intended theme first.
4. Select Edit Code.
5. Under Sections, add a section named `claugo-3d-viewer`.
6. Paste the contents of `sections/claugo-3d-viewer.liquid` and save.
7. Open the Theme Editor, select the intended product template, and add **CLAUGO 3D product viewer**.
8. Set the viewer URL and desktop/mobile heights.
9. Save, preview on desktop/mobile, then publish only when the store owner approves.

For Online Store 2.0 JSON product templates, the preset is available through Add section. Older Liquid product templates require the theme developer to insert the section manually. Full width applies inside the theme section container; a theme-level constrained parent may need its existing full-width placement setting.

## Production URL

Canonical documented preview: https://claugo-3d-viewer.vercel.app/

Vercel inspection confirmed this project and the duplicate `claugo-3d-viewer-7juk` both deploy `enisgjinii/claugo-3d-viewer` main. The unsuffixed project/domain matches the repository name and is used consistently in this package; client designation of a store production domain is still pending. Duplicate: https://claugo-3d-viewer-7juk.vercel.app/

The iframe uses the canonical URL when the URL field is blank. Enter an HTTPS URL; insecure/arbitrary code schemes do not render. Fullscreen is allowed by the iframe, subject to browser support. Loading is eager for early sections and lazy below them. CSS is scoped to this section instance.

Supported initial choices:

- `?color=ink` or `?color=cognac`
- `?view=open` or `?view=closed`
- Example: `https://claugo-3d-viewer.vercel.app/?color=ink&view=open`

Unknown choices fall back to open/Ink. Arbitrary model URLs, script input, and unknown options are ignored. Initial values are read on page load; there is no Shopify variant synchronization without real variant IDs.

Cognac is a programmatically generated print-color preview. It is not an authenticated second client-supplied material texture. Obtain client approval/reference before treating it as production color accuracy.

## Installation verification still required

Verify the actual product template, iframe loading, desktop/mobile heights, fullscreen, touch/zoom, and that the existing product form/cart still work. Capture the installed store URL. An iframe harness or local Theme Check is not proof of live Shopify installation.

Reference: https://shopify.dev/docs/storefronts/themes/architecture/sections/section-schema
