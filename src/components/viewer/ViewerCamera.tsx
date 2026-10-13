import { useThree, useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { VIEWER } from '../../config/viewer.ts'
import type { CameraPose } from '../../utils/model.ts'

interface EaseState {
  from: THREE.Vector3
  to: THREE.Vector3
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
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
  const initialized = useRef(false)

  useLayoutEffect(() => {
    onInteractRef.current = () => {
      ease.current = null
      const controls = controlsRef.current
      if (controls) controls.enableDamping = !reducedMotion
    }
    return () => {
      onInteractRef.current = null
    }
  }, [controlsRef, onInteractRef, reducedMotion])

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
      const previousTarget = controls.target.clone()
      const from = initialized.current && !reducedMotion ? camera.position.clone() : reducedMotion
        ? destination
        : pose.target.clone().add(destination.clone().sub(pose.target).multiplyScalar(1.06))
      const fromTarget = initialized.current && !reducedMotion ? previousTarget : pose.target.clone()
      controls.target.copy(fromTarget)
      camera.position.copy(from)
      controls.update()
      initialized.current = true
      ease.current = reducedMotion ? null : {
        from: from.clone(), to: destination.clone(),
        fromTarget, toTarget: pose.target.clone(), start: performance.now(),
      }
      if (reducedMotion) controls.enableDamping = false
      return
    }

    const current = ease.current
    if (!current || !controls) return
    controls.enableDamping = false
    const t = Math.min(1, (performance.now() - current.start) / VIEWER.easeInMs)
    const eased = 1 - (1 - t) ** 3
    camera.position.lerpVectors(current.from, current.to, eased)
    controls.target.lerpVectors(current.fromTarget, current.toTarget, eased)
    controls.update()
    if (t >= 1) {
      ease.current = null
      controls.enableDamping = !reducedMotion
    }
  }, -2)

  return null
}
