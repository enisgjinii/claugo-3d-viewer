import * as THREE from 'three'

const leases = new WeakMap<THREE.Texture, number>()

/** Release GPU allocations only after the last live scene using a map leaves. */
export function leaseTexture(texture: THREE.Texture): () => void {
  leases.set(texture, (leases.get(texture) ?? 0) + 1)
  let active = true
  return () => {
    if (!active) return
    active = false
    const remaining = (leases.get(texture) ?? 1) - 1
    if (remaining > 0) leases.set(texture, remaining)
    else {
      leases.delete(texture)
      // Image data stays in the loader/variant cache and can be uploaded again.
      texture.dispose()
    }
  }
}

export function leaseSceneTextures(root: THREE.Object3D): () => void {
  const textures = new Set<THREE.Texture>()
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value)
    }
  })
  const release = Array.from(textures, leaseTexture)
  return () => release.forEach((dispose) => dispose())
}
