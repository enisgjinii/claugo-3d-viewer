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
  topInset: number
  bottomInset: number
}

/**
 * Owns the camera pose. ViewerControls only supplies orbit input, so a later
 * phase can animate `pose` without replacing the viewer.
 */
export function ViewerCamera({ pose, subjectKey, resetToken, reducedMotion, controlsRef, onInteractRef, topInset, bottomInset }: ViewerCameraProps) {
  const invalidate = useThree((state) => state.invalidate)
  const camera = useThree((state) => state.camera)
  const size = useThree((state) => state.size)
  const ease = useRef<EaseState | null>(null)
  const posePending = useRef(true)
  const initialized = useRef(false)
  const previousFrame = useRef<{ intent: string; distance: number } | null>(null)

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    if (topInset || bottomInset) {
      const available = Math.max(size.height - topInset - bottomInset, 80)
      // Keep a full-size canvas, but frame around the unobstructed area.
      camera.setViewOffset(size.width, available, 0, -topInset, size.width, size.height)
    } else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    invalidate()
  }, [bottomInset, camera, invalidate, size.height, size.width, topInset])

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
    invalidate()
  }, [invalidate, pose, reducedMotion, resetToken, subjectKey])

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
      const intent = `${subjectKey}:${resetToken}`
      const previous = previousFrame.current
      const reframing = initialized.current && previous?.intent === intent
      const destination = reframing
        ? pose.target.clone().add(camera.position.clone().sub(controls.target).multiplyScalar(pose.distance / previous.distance))
        : pose.position
      previousFrame.current = { intent, distance: pose.distance }
      const previousTarget = controls.target.clone()
      const immediate = reducedMotion || reframing
      const from = initialized.current && !immediate ? camera.position.clone() : immediate
        ? destination
        : pose.target.clone().add(destination.clone().sub(pose.target).multiplyScalar(1.06))
      const fromTarget = initialized.current && !reducedMotion ? previousTarget : pose.target.clone()
      controls.target.copy(fromTarget)
      camera.position.copy(from)
      controls.update()
      initialized.current = true
      ease.current = immediate ? null : {
        from: from.clone(), to: destination.clone(),
        fromTarget, toTarget: pose.target.clone(), start: performance.now(),
      }
      if (immediate) controls.enableDamping = !reducedMotion
      else invalidate()
      return
    }

    const current = ease.current
    if (!current || !controls) return
    controls.enableDamping = false
    invalidate()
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
