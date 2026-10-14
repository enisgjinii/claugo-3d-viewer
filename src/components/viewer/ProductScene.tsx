import { Suspense, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { ComparisonRig } from '../../utils/comparisonRig.ts'
import { VIEWER } from '../../config/viewer.ts'
import type { CameraView, PresentationMode } from '../../types/product.ts'
import { frameProduct, type ModelFit } from '../../utils/model.ts'
import { ProductModel } from './ProductModel.tsx'
import { ViewerCamera } from './ViewerCamera.tsx'
import { ViewerControls } from './ViewerControls.tsx'
import { ViewerErrorBoundary } from './ViewerErrorBoundary.tsx'
import { ViewerLighting } from './ViewerLighting.tsx'

interface ProductSceneProps {
  url: string
  comparison?: { rig: ComparisonRig; pane: number }
  cameraView: CameraView
  rotating: boolean
  onInteraction: () => void
  colorId: string
  intro: boolean
  presentation: PresentationMode
  isMobile: boolean
  reducedMotion: boolean
  resetToken: number
  resetKey: number
  onReady: () => void
  onError: (error: Error) => void
  clearance: { top: number; bottom: number; height: number }
}

export function ProductScene({
  url,
  comparison,
  cameraView,
  rotating,
  onInteraction,
  colorId,
  intro,
  presentation,
  isMobile,
  reducedMotion,
  resetToken,
  resetKey,
  onReady,
  onError,
  clearance,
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
  const rig = comparison?.rig
  const pane = comparison?.pane ?? 0
  useLayoutEffect(() => {
    if (!rig) return
    return rig.register(pane, { controls: controlsRef, interrupt: onInteractRef })
  }, [pane, rig])
  useFrame(() => rig?.sync(pane))
  const stacked = Boolean(rig && isMobile && clearance.height >= 521)
  const topInset = isMobile ? (stacked && pane === 1 ? 16 : clearance.top) : 0
  const bottomInset = isMobile ? (stacked && pane === 0 ? 16 : clearance.bottom) : 0
  const usableHeight = Math.max(size.height - topInset - bottomInset, 80)
  const margin = isMobile ? VIEWER.mobileMargin : rig ? 0.98 : VIEWER.desktopMargin

  const handleFit = useCallback(
    (next: ModelFit) => {
      setFit(next)
      onReady()
    },
    [onReady],
  )

  const pose = useMemo(() => {
    if (!fit || size.width < 2 || size.height < 2) return null
    return frameProduct(fit, size.width / usableHeight, presentation, {
      margin,
      fov: VIEWER.fov,
      cameraView,
    })
  }, [cameraView, fit, margin, presentation, usableHeight, size.height, size.width])

  return (
    <>
      <ViewerLighting key={url} fit={fit} isMobile={isMobile} />
      <ViewerErrorBoundary key={resetKey} onError={onError}>
        <Suspense fallback={null}>
          <ProductModel key={url} url={url} colorId={colorId} intro={intro} reducedMotion={reducedMotion} onFit={handleFit} />
        </Suspense>
      </ViewerErrorBoundary>
      <ViewerControls
        rotating={rotating && (!rig || rig.isLeader(pane))}
        onInteraction={() => {
          rig?.interact(pane, !reducedMotion)
          onInteraction()
        }}
        pose={pose}
        reducedMotion={reducedMotion}
        controlsRef={controlsRef}
        onInteractRef={onInteractRef}
      />
      <ViewerCamera
        pose={pose}
        subjectKey={`${url}:${cameraView}:${presentation}`}
        topInset={topInset}
        bottomInset={bottomInset}
        resetToken={resetToken}
        reducedMotion={reducedMotion}
        controlsRef={controlsRef}
        onInteractRef={onInteractRef}
      />
    </>
  )
}
