import { CLAUGO_PRODUCT } from '../config/product.ts'
import type { ProductState, ProductView } from '../types/product.ts'

/** Only known product choices are accepted; URLs and code are never evaluated. */
export function initialProduct(search: string): ProductState {
  const params = new URLSearchParams(search)
  const requestedColor = params.get('color')
  const color = CLAUGO_PRODUCT.colors.find((entry) => entry.id === requestedColor)?.id ?? CLAUGO_PRODUCT.colors[0].id
  const requestedView = params.get('view')
  const view: ProductView = requestedView === 'closed' ? 'closed' : 'open'
  return { view, color, organizerVisible: false, presentation: CLAUGO_PRODUCT.defaultPresentation }
}
