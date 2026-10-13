import type { PresentationMode, ProductColor, ProductView } from '../types/product.ts'

/**
 * Single source for product paths and variant metadata.
 * Runtime loads the original GLBs. Nothing in `original/` is rewritten.
 */
export const CLAUGO_PRODUCT = {
  name: 'CLAUGO Tote',
  models: {
    open: '/models/claugo/original/Qanta_Hapur.glb',
    closed: '/models/claugo/original/Qanta_Claugo.glb',
  },
  /**
   * External maps staged for a future correction pass.
   * The open GLB already embeds diffuse and metallic-roughness. The open mesh
   * does not share topology with the closed mesh, so these files are not bound
   * on top of the imported materials.
   */
  textures: {
    diffuse: '/textures/claugo/original/qanta_diffuse.png',
    metalness: '/textures/claugo/original/qanta_metalness.png',
    normal: '/textures/claugo/original/qanta_normal.png',
    roughness: '/textures/claugo/original/qanta_roughness.png',
  },
  defaultView: 'open' satisfies ProductView,
  defaultPresentation: 'default' satisfies PresentationMode,
  colors: [
    {
      id: 'authored',
      label: 'Authored material',
    },
  ] satisfies readonly ProductColor[],
  // TODO: Insert the second real colour variant here when a material, texture
  // set, or alternate GLB is supplied. Do not invent a placeholder swatch.
} as const

export function modelUrlForView(view: ProductView): string {
  if (import.meta.env.DEV && view === 'closed') return CLAUGO_PRODUCT.models.closed
  return CLAUGO_PRODUCT.models.open
}
