import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { CameraView, PresentationMode } from '../types/product.ts'
import { VIEWER } from '../config/viewer.ts'

export interface ModelFit {
  size: THREE.Vector3
  center: THREE.Vector3
  radius: number
  /** Translation that places the bounding-box centre at the world origin. */
  offset: THREE.Vector3
}

export interface CameraPose {
  position: THREE.Vector3
  target: THREE.Vector3
  near: number
  far: number
  distance: number
  minDistance: number
  maxDistance: number
  minPolarAngle: number
  maxPolarAngle: number
  fov: number
}

export interface FrameOptions {
  margin: number
  fov: number
  cameraView?: CameraView
}

const COLOR_MAPS = ['map', 'emissiveMap'] as const
const LINEAR_MAPS = [
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
] as const

/**
 * Recenters a loaded scene without writing back to the GLB. Call this before
 * the object is parented under a transformed group.
 */
export function measureObject(object: THREE.Object3D): ModelFit {
  // Measure in the object's own space. A parent transform (including one left
  // over from a strict-mode remount) must not change the recenter offset.
  const parent = object.parent
  parent?.remove(object)
  object.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(object)
  if (parent) parent.add(object)
  if (box.isEmpty()) {
    throw new Error('The 3D product has no measurable geometry.')
  }
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const sphere = new THREE.Sphere()
  box.getBoundingSphere(sphere)
  return {
    size,
    center,
    radius: Math.max(sphere.radius, 0.001),
    offset: center.clone().negate(),
  }
}

const PHASE_ONE_AIM = { phi: 1.02, theta: 0.5, targetLift: 0 } as const

function editorialAim(presentation: PresentationMode): { phi: number; theta: number; targetLift: number } {
  switch (presentation) {
    case 'organizer':
    case 'organizerExtracted':
    case 'whatFitsInside':
      // Phase 2 replaces this shared aim with pouch and interior poses.
      return PHASE_ONE_AIM
    case 'default':
    case 'open':
      return PHASE_ONE_AIM
    default: {
      const unknown: never = presentation
      throw new Error(`Unknown presentation: ${String(unknown)}`)
    }
  }
}

/**
 * Fits a perspective camera to the measured product so handles and the body
 * stay inside the viewport on both desktop and portrait screens.
 */
export function frameProduct(fit: ModelFit, aspect: number, presentation: PresentationMode, options: FrameOptions): CameraPose {
  const safeAspect = Math.max(aspect, 0.2)
  const views = {
    hero: editorialAim(presentation),
    front: { phi: 1.35, theta: 0, targetLift: 0 },
    side: { phi: 1.25, theta: Math.PI / 2, targetLift: 0 },
    interior: { phi: 0.38, theta: 0.35, targetLift: -0.08 },
    detail: { phi: 1.4, theta: 0.12, targetLift: -0.08 },
  }
  const { phi, theta, targetLift } = views[options.cameraView ?? 'hero']
  const fov = options.fov
  const vFov = THREE.MathUtils.degToRad(fov)
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect)
  // Sphere fit stays inside the frame at a three-quarter angle. An axis-aligned
  // face fit clips the near corner of the tote.
  const limitingFov = Math.min(vFov, hFov)
  const zoom = options.cameraView === 'detail' ? 0.48 : options.cameraView === 'interior' ? 0.78 : 1
  const distance = (fit.radius * options.margin * zoom) / Math.sin(limitingFov / 2)
  const target = new THREE.Vector3(0, fit.size.y * targetLift, 0)
  const offset = new THREE.Vector3(
    distance * Math.sin(phi) * Math.sin(theta),
    distance * Math.cos(phi),
    distance * Math.sin(phi) * Math.cos(theta),
  )

  return {
    position: target.clone().add(offset),
    target,
    near: Math.max(distance / 250, fit.radius * 0.008),
    far: Math.max(distance * 24, fit.radius * 40),
    distance,
    minDistance: fit.radius * VIEWER.minDistanceFactor,
    maxDistance: distance * VIEWER.maxDistanceFactor,
    minPolarAngle: VIEWER.polarMin,
    maxPolarAngle: VIEWER.polarMax,
    fov,
  }
}

function applyTextureColorSpace(texture: THREE.Texture | null, colorSpace: THREE.ColorSpace, anisotropy: number): void {
  if (!texture) return
  texture.colorSpace = colorSpace
  texture.anisotropy = anisotropy
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
}

/**
 * Keeps imported glTF materials intact and only corrects sampler color spaces.
 * sRGB for colour, linear / no-color for data maps.
 */
export function prepareGltfMaterials(root: THREE.Object3D, anisotropy: number): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.castShadow = true
    child.receiveShadow = true
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      for (const key of COLOR_MAPS) applyTextureColorSpace(material[key], THREE.SRGBColorSpace, anisotropy)
      for (const key of LINEAR_MAPS) applyTextureColorSpace(material[key], THREE.NoColorSpace, anisotropy)
      if (material instanceof THREE.MeshPhysicalMaterial) {
        // The open atlas exports a factor of 2, producing clipped plastic-like
        // highlights. Keep authored maps, with an energy-conserving specular tint.
        material.specularColor.setRGB(
          THREE.MathUtils.clamp(material.specularColor.r, 0, 1),
          THREE.MathUtils.clamp(material.specularColor.g, 0, 1),
          THREE.MathUtils.clamp(material.specularColor.b, 0, 1),
        )
        applyTextureColorSpace(material.specularIntensityMap, THREE.NoColorSpace, anisotropy)
        applyTextureColorSpace(material.specularColorMap, THREE.SRGBColorSpace, anisotropy)
      }
      material.needsUpdate = true
    }
  })
}

/** Share immutable geometry/maps, but keep each viewer material independent. */
export function cloneProductScene(source: THREE.Object3D): THREE.Object3D {
  const copy = clone(source)
  const copies = new Map<THREE.Material, THREE.Material>()
  copy.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    const copyMaterial = (source: THREE.Material) => {
      const cached = copies.get(source)
      if (cached) return cached
      const next = source.clone()
      if (source instanceof THREE.MeshStandardMaterial && next instanceof THREE.MeshStandardMaterial) {
        const original = source.userData.originalMap instanceof THREE.Texture ? source.userData.originalMap : source.map
        next.map = original
        next.userData = { ...source.userData, originalMap: original }
      }
      copies.set(source, next)
      return next
    }
    child.material = Array.isArray(child.material) ? child.material.map(copyMaterial) : copyMaterial(child.material)
  })
  return copy
}
