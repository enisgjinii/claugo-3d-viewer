export type ProductView = 'open' | 'closed'

/**
 * Phase 1 renders `default` (the open tote). Later modes reuse the same
 * camera and model rig; they are not separate viewers.
 */
export type PresentationMode =
  | 'default'
  | 'open'
  | 'organizer'
  | 'organizerExtracted'
  | 'whatFitsInside'

export interface ProductColor {
  id: string
  label: string
  /** Solid swatch shown in the picker. */
  swatch: string
}

export interface ProductState {
  view: ProductView
  color: string
  organizerVisible: boolean
  presentation: PresentationMode
}

export type CameraView = 'hero' | 'front' | 'side' | 'interior' | 'detail'
