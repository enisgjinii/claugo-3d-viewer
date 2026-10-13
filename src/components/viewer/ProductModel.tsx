import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import { CLAUGO_PRODUCT } from '../../config/product.ts'
import { VIEWER } from '../../config/viewer.ts'
import { measureObject, prepareGltfMaterials, type ModelFit } from '../../utils/model.ts'

useGLTF.setDecoderPath(VIEWER.dracoDecoderPath)
useGLTF.preload(CLAUGO_PRODUCT.models.open, VIEWER.dracoDecoderPath, false)

interface ProductModelProps {
  url: string
  onFit: (fit: ModelFit) => void
}

export function ProductModel({ url, onFit }: ProductModelProps) {
  const gltf = useGLTF(url, VIEWER.dracoDecoderPath, false)
  const gl = useThree((state) => state.gl)
  const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const fit = useMemo(() => {
    prepareGltfMaterials(gltf.scene, anisotropy)
    return measureObject(gltf.scene)
  }, [anisotropy, gltf.scene])

  useLayoutEffect(() => {
    onFit(fit)
    if (import.meta.env.DEV) {
      const materials: string[] = []
      gltf.scene.traverse((child) => {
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
  }, [fit, onFit, url])

  return (
    <group rotation={[0, VIEWER.modelYaw, 0]}>
      <group position={[fit.offset.x, fit.offset.y, fit.offset.z]}>
        <primitive object={gltf.scene} />
      </group>
    </group>
  )
}
