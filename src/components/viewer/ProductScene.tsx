import { Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { VIEWER } from '../../config/viewer.ts'
import type { PresentationMode } from '../../types/product.ts'
import { frameProduct, type ModelFit } from '../../utils/model.ts'
import { ProductModel } from './ProductModel.tsx'
import { ViewerCamera } from './ViewerCamera.tsx'
import { ViewerControls } from './ViewerControls.tsx'
import { ViewerErrorBoundary } from './ViewerErrorBoundary.tsx'
import { ViewerLighting } from './ViewerLighting.tsx'

interface ProductSceneProps {
  url: string
  presentation: PresentationMode
  isMobile: boolean
  reducedMotion: boolean
  resetToken: number
  resetKey: number
  onReady: () => void
  onError: (error: Error) => void
}

export function ProductScene({
  url,
  presentation,
  isMobile,
  reducedMotion,
  resetToken,
  resetKey,
  onReady,
  onError,
}: ProductSceneProps) {
  const size = useThree((state) => state.size)
  const [fit, setFit] = useState<ModelFit | null>(null)
  const [fittedUrl, setFittedUrl] = useState(url)
  if (fittedUrl !== url) {
    setFittedUrl(url)
    setFit(null)
  }
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const onInteractRef = useRef<(() => void) | null>(null)
  const margin = isMobile ? VIEWER.mobileMargin : VIEWER.desktopMargin

  const handleFit = useCallback(
    (next: ModelFit) => {
      setFit(next)
      onReady()
    },
    [onReady],
  )

  const pose = useMemo(() => {
    if (!fit || size.width < 2 || size.height < 2) return null
    return frameProduct(fit, size.width / size.height, presentation, {
      margin,
      fov: VIEWER.fov,
    })
  }, [fit, margin, presentation, size.height, size.width])

  return (
    <>
      <ViewerLighting fit={fit} isMobile={isMobile} />
      <ViewerErrorBoundary key={resetKey} onError={onError}>
        <Suspense fallback={null}>
          <ProductModel key={url} url={url} onFit={handleFit} />
        </Suspense>
      </ViewerErrorBoundary>
      <ViewerControls
        pose={pose}
        reducedMotion={reducedMotion}
        controlsRef={controlsRef}
        onInteractRef={onInteractRef}
      />
      <ViewerCamera
        pose={pose}
        subjectKey={url}
        resetToken={resetToken}
        reducedMotion={reducedMotion}
        controlsRef={controlsRef}
        onInteractRef={onInteractRef}
      />
    </>
  )
}
