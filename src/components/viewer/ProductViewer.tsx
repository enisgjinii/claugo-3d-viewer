import { Canvas } from '@react-three/fiber'
import { useProgress, useGLTF } from '@react-three/drei'
import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CLAUGO_PRODUCT, modelUrlForView } from '../../config/product.ts'
import { VIEWER } from '../../config/viewer.ts'
import { useResponsiveViewer } from '../../hooks/useResponsiveViewer.ts'
import type { ProductState, ProductView } from '../../types/product.ts'
import { ProductScene } from './ProductScene.tsx'
import { ViewerDebug } from './ViewerDebug.tsx'
import { ViewerLoadError, ViewerLoader } from './ViewerLoader.tsx'
import { ViewerToolbar } from './ViewerToolbar.tsx'
import '../../styles/viewer.css'

const CANVAS_LABEL =
  'Interactive 3D product viewer of the CLAUGO tote. Drag to rotate. Scroll or pinch to zoom.'

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function configureRenderer(gl: THREE.WebGLRenderer): void {
  gl.outputColorSpace = THREE.SRGBColorSpace
  gl.toneMapping = THREE.ACESFilmicToneMapping
  gl.toneMappingExposure = VIEWER.exposure
  gl.setClearColor(0x000000, 0)
  const canvas = gl.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('role', 'application')
  canvas.setAttribute('aria-label', CANVAS_LABEL)
}

export function ProductViewer() {
  const stageRef = useRef<HTMLElement>(null)
  const { isMobile, reducedMotion } = useResponsiveViewer()
  const [webglReady] = useState(supportsWebGL)
  const [product, setProduct] = useState<ProductState>({
    view: CLAUGO_PRODUCT.defaultView,
    color: CLAUGO_PRODUCT.colors[0]?.id ?? 'authored',
    organizerVisible: false,
    presentation: CLAUGO_PRODUCT.defaultPresentation,
  })
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [resetToken, setResetToken] = useState(0)
  const [hintsVisible, setHintsVisible] = useState(true)
  const [fullscreen, setFullscreen] = useState(false)
  const fullscreenSupported = typeof document !== 'undefined' && document.fullscreenEnabled
  const { progress, active } = useProgress()
  const modelUrl = modelUrlForView(product.view)

  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback((error: Error) => setLoadError(error), [])
  const resetCamera = useCallback(() => setResetToken((token) => token + 1), [])

  const selectView = useCallback((view: ProductView) => {
    setLoadError(null)
    setReady(false)
    setProduct((current) => ({ ...current, view }))
  }, [])

  const retry = useCallback(() => {
    useGLTF.clear(modelUrl)
    setLoadError(null)
    setReady(false)
    setAttempt((value) => value + 1)
  }, [modelUrl])

  const toggleFullscreen = useCallback(async () => {
    const node = stageRef.current
    if (!node || !document.fullscreenEnabled) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await node.requestFullscreen()
    } catch (error) {
      if (import.meta.env.DEV) console.warn('[claugo] fullscreen unavailable', error)
    }
  }, [])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const dismiss = () => setHintsVisible(false)
    node.addEventListener('pointerdown', dismiss)
    node.addEventListener('wheel', dismiss, { passive: true })
    return () => {
      node.removeEventListener('pointerdown', dismiss)
      node.removeEventListener('wheel', dismiss)
    }
  }, [])

  const showLoader = webglReady && !loadError && (!ready || active)
  const showError = !webglReady || loadError !== null

  return (
    <main
      ref={stageRef}
      className="stage"
      data-view={product.view}
      data-presentation={product.presentation}
      data-color={product.color}
    >
      <header className="top-bar">
        <div className="brand">
          <p className="wordmark">CLAUGO</p>
          <p className="eyebrow">Interactive Product Preview</p>
        </div>
      </header>

      <div className="canvas-host">
        {showError ? (
          <ViewerLoadError onRetry={webglReady ? retry : undefined} />
        ) : (
          <Canvas
            key={attempt}
            dpr={[VIEWER.dpr[0], VIEWER.dpr[1]]}
            shadows="percentage"
            gl={{
              antialias: true,
              alpha: true,
              powerPreference: 'high-performance',
            }}
            camera={{
              fov: VIEWER.fov,
              position: [0.8, 1.15, 8],
              near: 0.05,
              far: 100,
            }}
            onCreated={({ gl }) => configureRenderer(gl)}
          >
            <ProductScene
              url={modelUrl}
              presentation={product.presentation}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              resetToken={resetToken}
              resetKey={attempt}
              onReady={handleReady}
              onError={handleError}
            />
          </Canvas>
        )}
        <ViewerLoader visible={showLoader} progress={active || !ready ? progress : 100} />
      </div>

      <ViewerToolbar
        isMobile={isMobile}
        hintsVisible={hintsVisible && !showError}
        fullscreen={fullscreen}
        fullscreenSupported={fullscreenSupported}
        onToggleFullscreen={() => void toggleFullscreen()}
      />

      {import.meta.env.DEV ? (
        <ViewerDebug view={product.view} onView={selectView} onResetCamera={resetCamera} />
      ) : null}
    </main>
  )
}
