import { OrbitControls } from '@react-three/drei'
import { useLayoutEffect, type RefObject } from 'react'
import { TOUCH } from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { VIEWER } from '../../config/viewer.ts'
import type { CameraPose } from '../../utils/model.ts'

interface ViewerControlsProps {
  pose: CameraPose | null
  reducedMotion: boolean
  controlsRef: RefObject<OrbitControlsImpl | null>
  onInteractRef: RefObject<(() => void) | null>
}

export function ViewerControls({ pose, reducedMotion, controlsRef, onInteractRef }: ViewerControlsProps) {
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
    controls.autoRotate = false
    controls.rotateSpeed = VIEWER.rotateSpeed
    controls.zoomSpeed = VIEWER.zoomSpeed
    controls.update()
  }, [controlsRef, pose, reducedMotion])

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
      autoRotate={false}
      enableZoom
      zoomToCursor={false}
      touches={{
        ONE: TOUCH.ROTATE,
        TWO: TOUCH.DOLLY_PAN,
      }}
      onStart={() => {
        onInteractRef.current?.()
      }}
    />
  )
}
