import { useThree, useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { VIEWER } from '../../config/viewer.ts'
import type { CameraPose } from '../../utils/model.ts'

interface EaseState {
  from: THREE.Vector3
  to: THREE.Vector3
  start: number
}

interface ViewerCameraProps {
  pose: CameraPose | null
  subjectKey: string
  resetToken: number
  reducedMotion: boolean
  controlsRef: RefObject<OrbitControlsImpl | null>
  onInteractRef: RefObject<(() => void) | null>
}

/**
 * Owns the camera pose. ViewerControls only supplies orbit input, so a later
 * phase can animate `pose` without replacing the viewer.
 */
export function ViewerCamera({ pose, subjectKey, resetToken, reducedMotion, controlsRef, onInteractRef }: ViewerCameraProps) {
  const camera = useThree((state) => state.camera)
  const ease = useRef<EaseState | null>(null)
  const posePending = useRef(true)

  useLayoutEffect(() => {
    onInteractRef.current = () => {
      ease.current = null
    }
    return () => {
      onInteractRef.current = null
    }
  }, [onInteractRef])

  useLayoutEffect(() => {
    posePending.current = true
    ease.current = null
  }, [pose, reducedMotion, resetToken, subjectKey])

  useFrame(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const controls = controlsRef.current

    if (posePending.current && pose && controls) {
      posePending.current = false
      camera.near = pose.near
      camera.far = pose.far
      camera.fov = pose.fov
      camera.updateProjectionMatrix()
      controls.enableDamping = false
      const destination = pose.position
      const from = reducedMotion
        ? destination
        : pose.target.clone().add(destination.clone().sub(pose.target).multiplyScalar(1.06))
      controls.target.copy(pose.target)
      camera.position.copy(from)
      controls.update()
      controls.target.copy(pose.target)
      camera.position.copy(from)
      controls.update()
      ease.current = reducedMotion ? null : { from: from.clone(), to: destination.clone(), start: performance.now() }
      if (reducedMotion) controls.enableDamping = false
      return
    }

    const current = ease.current
    if (!current || !controls) return
    controls.enableDamping = false
    const t = Math.min(1, (performance.now() - current.start) / VIEWER.easeInMs)
    const eased = 1 - (1 - t) ** 3
    camera.position.lerpVectors(current.from, current.to, eased)
    controls.target.copy(pose?.target ?? controls.target)
    controls.update()
    if (t >= 1) {
      ease.current = null
      controls.enableDamping = !reducedMotion
    }
  }, -2)

  return null
}
