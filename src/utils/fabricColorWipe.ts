import gsap from 'gsap'
import * as THREE from 'three'
import { fabricMapFor } from './fabricColor.ts'
import { leaseTexture } from './textureLease.ts'

/** GPU texture blend in model height, independent of the atlas UV layout. */
export function createFabricColorWipe(root: THREE.Object3D, height: number, invalidate: () => void = () => {}) {
  const materials = new Set<THREE.MeshStandardMaterial>()
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      if (material instanceof THREE.MeshStandardMaterial && material.map) materials.add(material)
    }
  })

  const records = Array.from(materials, (material) => {
    const originalCompile = material.onBeforeCompile
    const originalCacheKey = material.customProgramCacheKey
    const baseKey = originalCacheKey.call(material)
    const from = { value: material.map }
    const progress = { value: 1 }
    let requested = material.map
    const releases = new Map<THREE.Texture, () => void>()
    if (material.map) releases.set(material.map, leaseTexture(material.map))

    material.onBeforeCompile = (shader, renderer) => {
      originalCompile.call(material, shader, renderer)
      shader.uniforms.fabricFrom = from
      shader.uniforms.fabricProgress = progress
      shader.uniforms.fabricBottom = { value: -height * 0.5 }
      // The handles are unchanged. Start the visible sweep at the fabric rim.
      shader.uniforms.fabricTop = { value: height * 0.18 }
      shader.vertexShader = `varying float vFabricHeight;\n${shader.vertexShader}`.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvFabricHeight = (modelMatrix * vec4(transformed, 1.0)).y;',
      )
      shader.fragmentShader = `
        varying float vFabricHeight;
        uniform sampler2D fabricFrom;
        uniform float fabricProgress;
        uniform float fabricBottom;
        uniform float fabricTop;
        ${shader.fragmentShader}
      `.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace(
        'vec4 sampledDiffuseColor = texture2D( map, vMapUv );',
        `vec4 sampledDiffuseColor = texture2D(map, vMapUv);
        float fabricHeight = clamp((vFabricHeight - fabricBottom) / max(fabricTop - fabricBottom, 0.0001), 0.0, 1.0);
        float fabricEdge = mix(1.08, -0.08, fabricProgress);
        float fabricBlend = smoothstep(fabricEdge - 0.04, fabricEdge + 0.04, fabricHeight);
        sampledDiffuseColor = mix(texture2D(fabricFrom, vMapUv), sampledDiffuseColor, fabricBlend);`,
      ))
    }
    material.customProgramCacheKey = () => `${baseKey}:fabric-height-wipe-v1`
    material.needsUpdate = true

    return {
      setColor(colorId: string, animate: boolean) {
        const next = fabricMapFor(material, colorId)
        if (!next) return
        if (!releases.has(next)) releases.set(next, leaseTexture(next))
        requested = next
        gsap.killTweensOf(progress)
        if (!animate) {
          material.map = next
          from.value = next
          progress.value = 1
          invalidate()
          return
        }
        if (progress.value === 1 && material.map === next) return
        // Rapid toggles reverse the existing front without snapping pixels.
        const reversing = progress.value < 1 && from.value === next
        if (!reversing && material.map !== next) {
          from.value = material.map
          material.map = next
          progress.value = 0
        }
        const destination = reversing ? 0 : 1
        gsap.to(progress, {
          value: destination,
          duration: Math.max(0.2, Math.abs(destination - progress.value) * 1.25),
          ease: 'power1.inOut',
          onUpdate: invalidate,
          onComplete: () => {
            material.map = next
            from.value = next
            progress.value = 1
            invalidate()
          },
        })
      },
      dispose() {
        gsap.killTweensOf(progress)
        material.map = requested
        material.onBeforeCompile = originalCompile
        material.customProgramCacheKey = originalCacheKey
        material.needsUpdate = true
        releases.forEach((release) => release())
        releases.clear()
      },
    }
  })

  return {
    setColor(colorId: string, animate: boolean) { records.forEach((record) => record.setColor(colorId, animate)) },
    dispose() { records.forEach((record) => record.dispose()) },
  }
}
