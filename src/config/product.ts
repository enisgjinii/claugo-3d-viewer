import type { PresentationMode, ProductColor, ProductView } from '../types/product.ts'

/**
 * Single source for product paths and variant metadata.
 * Runtime loads validated lossless texture-optimized copies. Originals are untouched.
 */
export const CLAUGO_PRODUCT = {
  name: 'CLAUGO Tote',
  models: {
    open: '/models/claugo/optimized/Qanta_Hapur.glb',
    closed: '/models/claugo/optimized/Qanta_Claugo.glb',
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
      id: 'ink',
      label: 'Ink',
      swatch: '#14181e',
    },
    {
      id: 'cognac',
      label: 'Cognac',
      swatch: '#874829',
    },
  ] satisfies readonly ProductColor[],
} as const

export function modelUrlForView(view: ProductView): string {
  if (view === 'closed') return CLAUGO_PRODUCT.models.closed
  return CLAUGO_PRODUCT.models.open
}
