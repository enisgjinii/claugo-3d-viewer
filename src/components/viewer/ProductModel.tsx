import { useGLTF } from '@react-three/drei'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { CLAUGO_PRODUCT } from '../../config/product.ts'
import { VIEWER } from '../../config/viewer.ts'
import { createFabricColorWipe } from '../../utils/fabricColorWipe.ts'
import { leaseSceneTextures } from '../../utils/textureLease.ts'
import { cloneProductScene, measureObject, prepareGltfMaterials, type ModelFit } from '../../utils/model.ts'

useGLTF.setDecoderPath(VIEWER.dracoDecoderPath)
useGLTF.preload(CLAUGO_PRODUCT.models.open, VIEWER.dracoDecoderPath, false)

interface ProductModelProps {
  url: string
  colorId: string
  intro: boolean
  reducedMotion: boolean
  onFit: (fit: ModelFit) => void
}

function settleModel(group: THREE.Group, fromYaw: number, fromScale: number, reducedMotion: boolean, invalidate: () => void): void {
  gsap.killTweensOf(group.rotation)
  gsap.killTweensOf(group.scale)
  if (reducedMotion) {
    group.rotation.y = VIEWER.modelYaw
    group.scale.set(1, 1, 1)
    invalidate()
    return
  }
  group.rotation.y = fromYaw
  group.scale.setScalar(fromScale)
  gsap.to(group.rotation, { y: VIEWER.modelYaw, duration: 1.15, ease: 'power3.out', onUpdate: invalidate })
  gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 1.15, ease: 'power3.out', onUpdate: invalidate })
}

export function ProductModel({ url, colorId, intro, reducedMotion, onFit }: ProductModelProps) {
  const gltf = useGLTF(url, VIEWER.dracoDecoderPath, false)
  const scene = useMemo(() => cloneProductScene(gltf.scene), [gltf.scene])
  useEffect(() => {
    const releaseTextures = leaseSceneTextures(scene)
    return () => {
      const materials = new Set<THREE.Material>()
      scene.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return
        for (const material of Array.isArray(child.material) ? child.material : [child.material]) materials.add(material)
      })
      materials.forEach((material) => material.dispose())
      releaseTextures()
    }
  }, [scene])
  const invalidate = useThree((state) => state.invalidate)
  const gl = useThree((state) => state.gl)
  const groupRef = useRef<THREE.Group>(null)
  const colorWipe = useRef<ReturnType<typeof createFabricColorWipe> | null>(null)
  const colorInitialized = useRef(false)
  const anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy())
  const fit = useMemo(() => {
    prepareGltfMaterials(scene, anisotropy)
    return measureObject(scene)
  }, [anisotropy, scene])

  useLayoutEffect(() => {
    const group = groupRef.current
    if (!group) return
    if (intro) settleModel(group, VIEWER.modelYaw - 0.72, 0.9, reducedMotion, invalidate)
    else {
      group.rotation.y = VIEWER.modelYaw
      group.scale.set(1, 1, 1)
    }
    return () => {
      gsap.killTweensOf(group.rotation)
      gsap.killTweensOf(group.scale)
    }
  }, [intro, invalidate, reducedMotion])

  useLayoutEffect(() => {
    const wipe = createFabricColorWipe(scene, fit.size.y, invalidate)
    colorWipe.current = wipe
    colorInitialized.current = false
    return () => {
      wipe.dispose()
      colorWipe.current = null
    }
  }, [fit.size.y, invalidate, scene])

  useLayoutEffect(() => {
    colorWipe.current?.setColor(colorId, colorInitialized.current && !reducedMotion)
    colorInitialized.current = true
  }, [colorId, scene, reducedMotion])

  useLayoutEffect(() => {
    onFit(fit)
    if (import.meta.env.DEV) {
      const materials: string[] = []
      scene.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return
        const list = Array.isArray(child.material) ? child.material : [child.material]
        for (const material of list) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue
          materials.push(
            `${material.name || 'material'} metalness=${material.metalness.toFixed(2)} roughness=${material.roughness.toFixed(2)} normal=${Boolean(material.normalMap)}`,
          )
        }
      })
      console.info('[claugo] model', {
        url,
        size: fit.size.toArray().map((value) => Number(value.toFixed(3))),
        center: fit.center.toArray().map((value) => Number(value.toFixed(3))),
        radius: Number(fit.radius.toFixed(3)),
        materials,
      })
    }
  }, [fit, onFit, scene, url])

  return (
    <group ref={groupRef}>
      <group position={[fit.offset.x, fit.offset.y, fit.offset.z]}>
        <primitive object={scene} dispose={null} />
      </group>
    </group>
  )
}
