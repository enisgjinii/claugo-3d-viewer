import { OrbitControls } from '@react-three/drei'
import { useLayoutEffect, type RefObject } from 'react'
import { TOUCH } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { VIEWER } from '../../config/viewer.ts'
import type { CameraPose } from '../../utils/model.ts'

interface ViewerControlsProps {
  rotating: boolean
  onInteraction: () => void
  pose: CameraPose | null
  reducedMotion: boolean
  controlsRef: RefObject<OrbitControlsImpl | null>
  onInteractRef: RefObject<(() => void) | null>
}

export function ViewerControls({ pose, rotating, onInteraction, reducedMotion, controlsRef, onInteractRef }: ViewerControlsProps) {
  useLayoutEffect(() => {
    const controls = controlsRef.current
    if (!controls || !pose) return
    controls.enableDamping = !reducedMotion
    controls.dampingFactor = VIEWER.dampingFactor
    controls.minDistance = pose.minDistance
    controls.maxDistance = pose.maxDistance
    controls.minPolarAngle = pose.minPolarAngle
    controls.maxPolarAngle = pose.maxPolarAngle
    controls.enablePan = false
    controls.autoRotate = rotating && !reducedMotion
    controls.rotateSpeed = VIEWER.rotateSpeed
    controls.zoomSpeed = VIEWER.zoomSpeed
    controls.update()
  }, [controlsRef, pose, reducedMotion, rotating])

  if (!pose) return null

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping={!reducedMotion}
      dampingFactor={VIEWER.dampingFactor}
      rotateSpeed={VIEWER.rotateSpeed}
      zoomSpeed={VIEWER.zoomSpeed}
      minDistance={pose.minDistance}
      maxDistance={pose.maxDistance}
      minPolarAngle={pose.minPolarAngle}
      maxPolarAngle={pose.maxPolarAngle}
      minAzimuthAngle={-Infinity}
      maxAzimuthAngle={Infinity}
      autoRotate={rotating && !reducedMotion}
      autoRotateSpeed={0.55}
      enableZoom
      zoomToCursor={false}
      touches={{
        ONE: TOUCH.ROTATE,
        TWO: TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        onInteractRef.current?.()
        onInteraction()
      }}
    />
  )
}
