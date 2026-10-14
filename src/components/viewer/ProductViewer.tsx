import { Canvas } from '@react-three/fiber'
import { useProgress, useGLTF } from '@react-three/drei'
import { useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CLAUGO_PRODUCT, modelUrlForView } from '../../config/product.ts'
import { VIEWER } from '../../config/viewer.ts'
import { useResponsiveViewer } from '../../hooks/useResponsiveViewer.ts'
import { useViewerClearance } from '../../hooks/useViewerClearance.ts'
import type { CameraView, ProductState, ProductView } from '../../types/product.ts'
import { ProductScene } from './ProductScene.tsx'
import { initialProduct } from '../../utils/initialProduct.ts'
import { createComparisonRig } from '../../utils/comparisonRig.ts'
import { ViewerColors } from './ViewerColors.tsx'
import { RotateCcw, Rotate3d, Plus, Minus } from 'lucide-react'
import { ViewerCameraMenu } from './ViewerCameraMenu.tsx'
import { ViewerOpening } from './ViewerOpening.tsx'
import { ViewerFab } from './ViewerFab.tsx'
import { ViewerLoadError, ViewerLoader } from './ViewerLoader.tsx'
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
  const viewerRef = useRef<HTMLDivElement>(null)
  const headerLogoRef = useRef<HTMLImageElement>(null)
  const [openingComplete, setOpeningComplete] = useState(false)
  const completeOpening = useCallback(() => setOpeningComplete(true), [])
  const { isMobile, reducedMotion } = useResponsiveViewer()
  const [webglReady] = useState(supportsWebGL)
  const [product, setProduct] = useState<ProductState>(() => initialProduct(window.location.search))
  const [comparing, setComparing] = useState(false)
  const [rightColor, setRightColor] = useState<string>(CLAUGO_PRODUCT.colors[1].id)
  const [rightReady, setRightReady] = useState(false)
  const [comparisonRig] = useState(createComparisonRig)
  const handleRightReady = useCallback(() => setRightReady(true), [])
  const [cameraView, setCameraView] = useState<CameraView>('hero')
  const [rotating, setRotating] = useState(false)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<Error | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [resetToken, setResetToken] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [viewIntro, setViewIntro] = useState(false)
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const fullscreenSupported = typeof document !== 'undefined' && document.fullscreenEnabled
  const { progress, active } = useProgress()
  const modelUrl = modelUrlForView(product.view)

  const handleReady = useCallback(() => setReady(true), [])
  const handleError = useCallback((error: Error) => setLoadError(error), [])
  const stopRotation = useCallback(() => setRotating(false), [])
  const resetCamera = useCallback(() => {
    setCameraView('hero')
    setRotating(false)
    setResetToken((token) => token + 1)
  }, [])
  const toggleCompare = () => {
    setToolsOpen(false)
    setComparing((value) => !value)
    setRightReady(false)
    setRightColor(CLAUGO_PRODUCT.colors.find((color) => color.id !== product.color)?.id ?? CLAUGO_PRODUCT.colors[0].id)
    setRotating(false)
    setCameraView('hero')
    setViewIntro(false)
    setResetToken((token) => token + 1)
  }
  const selectCamera = (view: CameraView) => {
    setCameraView(view)
    setRotating(false)
    setResetToken((token) => token + 1)
    if (view === 'interior' && product.view !== 'open') {
      selectView('open')
      setCameraView('interior')
    }
  }
  const zoom = (direction: number) => {
    const canvas = stageRef.current?.querySelector('canvas')
    canvas?.dispatchEvent(new WheelEvent('wheel', { deltaY: direction * 120, bubbles: true, cancelable: true }))
  }

  const selectColor = useCallback((color: string) => {
    setProduct((current) => ({ ...current, color }))
  }, [])

  const selectView = useCallback((view: ProductView) => {
    if (view === product.view) return
    setRotating(false)
    setCameraView('hero')
    setViewIntro(true)
    setLoadError(null)
    setReady(false)
    setRightReady(false)
    setProduct((current) => ({ ...current, view }))
  }, [product.view])

  const retry = useCallback(() => {
    useGLTF.clear(modelUrl)
    setLoadError(null)
    setReady(false)
    setRightReady(false)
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
    stageRef.current?.querySelectorAll('canvas').forEach((canvas, index) => {
      canvas.setAttribute('aria-label', comparing ? `${index === 0 ? 'Left' : 'Right'} comparison. ${CANVAS_LABEL}` : CANVAS_LABEL)
    })
  }, [comparing])

  const showLoader = webglReady && !loadError && (!ready || (comparing && !rightReady) || active)
  const showError = !webglReady || loadError !== null
  const clearance = useViewerClearance(stageRef, isMobile && !showLoader && !showError,
    `${cameraMenuOpen}:${toolsOpen}:${comparing}:${openingComplete}:${showLoader}`)

  return (
    <main
      ref={stageRef}
      className="stage"
      data-view={product.view}
      data-presentation={product.presentation}
      data-color={product.color}
      data-opening={!openingComplete}
      data-comparing={comparing}
    >
      <div ref={viewerRef} className="viewer-shell" inert={!openingComplete ? true : undefined}>
        <header className="top-bar">
          <img ref={headerLogoRef} className="brand-logo" src="/brand/claugo-logo.webp" alt="CLAUGO" width={321} height={57} />
        </header>

        <div className={comparing ? "canvas-host is-comparing" : "canvas-host"}>
          {showError ? (
            <ViewerLoadError onRetry={webglReady ? retry : undefined} />
          ) : (
            (comparing ? [0, 1] : [0]).map((pane) => (
              <div key={pane} className="compare-pane" data-pane={pane}>
                <Canvas
                  key={`${attempt}:${pane}`}
                  dpr={[1, comparing ? (isMobile ? 1 : 1.5) : VIEWER.dpr[1]]}
                  shadows="percentage"
                  frameloop="demand"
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
                  onCreated={({ gl }) => {
                    configureRenderer(gl)
                    if (comparing) gl.domElement.setAttribute('aria-label', `${pane === 0 ? 'Left' : 'Right'} comparison. ${CANVAS_LABEL}`)
                  }}
                >
                  <ProductScene
                    url={modelUrl}
                    comparison={comparing ? { rig: comparisonRig, pane } : undefined}
                    clearance={clearance}
                    cameraView={cameraView}
                    rotating={rotating}
                    onInteraction={stopRotation}
                    colorId={pane === 0 ? product.color : rightColor}
                    intro={viewIntro}
                    presentation={product.presentation}
                    isMobile={isMobile}
                    reducedMotion={reducedMotion}
                    resetToken={resetToken}
                    resetKey={attempt}
                    onReady={pane === 0 ? handleReady : handleRightReady}
                    onError={handleError}
                  />
                </Canvas>

              </div>
            ))
          )}
          <ViewerLoader visible={showLoader} progress={active || !ready ? progress : 100} />
        </div>

        {showError || showLoader ? null : (
          <>
            <ViewerCameraMenu comparing={comparing} onCompare={toggleCompare} value={cameraView} onChange={selectCamera} view={product.view} onView={selectView} onExpandedChange={setCameraMenuOpen} />
            {comparing ? null : <ViewerColors value={product.color} onChange={selectColor} />}
            <ViewerFab
              fullscreen={fullscreen}
              fullscreenSupported={fullscreenSupported}
              onToggleFullscreen={() => void toggleFullscreen()}
              expanded={toolsOpen}
              onExpandedChange={setToolsOpen}
              comparing={comparing}
            >
              <div className="tools-extra" role="group" aria-label="Zoom and rotation">
              <button className="fab-icon tool-zoom" type="button" aria-label="Zoom in" title="Zoom in" onClick={() => zoom(-1)}><Plus size={18} /></button>
              <button className="fab-icon tool-zoom" type="button" aria-label="Zoom out" title="Zoom out" onClick={() => zoom(1)}><Minus size={18} /></button>
              <button className="fab-icon tool-rotate" type="button" aria-label="Rotate automatically" title="Rotate automatically" aria-pressed={rotating} disabled={reducedMotion} onClick={() => setRotating((value) => !value)}><Rotate3d size={18} /></button>
              </div>
              <button className="fab-icon" type="button" aria-label="Reset camera" title="Reset camera" onClick={resetCamera}><RotateCcw size={18} /></button>
            </ViewerFab>
          </>
        )}
      </div>
      {openingComplete ? null : (
        <ViewerOpening
          ready={!showLoader || showError}
          reducedMotion={reducedMotion}
          logoTarget={headerLogoRef}
          viewerTarget={viewerRef}
          onComplete={completeOpening}
        />
      )}
    </main>
  )
}
