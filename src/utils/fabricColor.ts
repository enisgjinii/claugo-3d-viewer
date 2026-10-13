import * as THREE from 'three'
import { CLAUGO_PRODUCT } from '../config/product.ts'

const AUTHORED_COLOR_ID = CLAUGO_PRODUCT.colors[0].id
const MAX_EDGE = 4096
// Recolor the authored blue print, preserving the dark ground and leather.
const BAKE_VERSION = '6'
const variantCache = new WeakMap<CanvasImageSource, Map<string, THREE.Texture>>()

interface FabricMaterialData {
  originalMap?: THREE.Texture
}

function sourceSize(image: CanvasImageSource): { width: number; height: number } {
  if (image instanceof HTMLImageElement) return { width: image.naturalWidth, height: image.naturalHeight }
  if (image instanceof HTMLCanvasElement || image instanceof ImageBitmap) return { width: image.width, height: image.height }
  if (typeof OffscreenCanvas !== 'undefined' && image instanceof OffscreenCanvas) {
    return { width: image.width, height: image.height }
  }
  return { width: 0, height: 0 }
}

/** Recolors the blue accent with continuous coverage at antialiased edges. */
function bakeVariant(source: THREE.Texture, hex: string): THREE.Texture {
  const image = source.image as CanvasImageSource
  const size = sourceSize(image)
  const longest = Math.max(size.width, size.height)
  const scale = longest > MAX_EDGE ? MAX_EDGE / longest : 1
  const width = Math.max(1, Math.round(size.width * scale))
  const height = Math.max(1, Math.round(size.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return source

  context.drawImage(image, 0, 0, width, height)
  const frame = context.getImageData(0, 0, width, height)
  const pixels = frame.data
  const groundR = Number.parseInt(hex.slice(1, 3), 16)
  const groundG = Number.parseInt(hex.slice(3, 5), 16)
  const groundB = Number.parseInt(hex.slice(5, 7), 16)

  for (let index = 0; index < pixels.length; index += 4) {
    const r = pixels[index]
    const g = pixels[index + 1]
    const b = pixels[index + 2]
    // Blue chroma identifies the print without a spatial mask that can cut
    // holes in ribbons or bleed into adjacent leather and stitching.
    const blueChroma = Math.min(b - r, (g - r) * 2)
    if (blueChroma <= 0 || b <= 90) continue
    const coverage = THREE.MathUtils.smoothstep(blueChroma, 0, 18)
    const shade = Math.min(1, b / 220)
    pixels[index] = Math.round(r + (groundR * shade - r) * coverage)
    pixels[index + 1] = Math.round(g + (groundG * shade - g) * coverage)
    pixels[index + 2] = Math.round(b + (groundB * shade - b) * coverage)
  }

  context.putImageData(frame, 0, 0)
  // Clone the sampler and UV transform as well as retaining native atlas detail.
  const next = source.clone()
  // Texture.clone() shares Source; isolate it before assigning variant pixels.
  next.source = new THREE.TextureSource(canvas)
  next.colorSpace = THREE.SRGBColorSpace
  next.generateMipmaps = true
  next.minFilter = THREE.LinearMipmapLinearFilter
  next.magFilter = THREE.LinearFilter
  next.needsUpdate = true
  return next
}

function variantFor(source: THREE.Texture, hex: string): THREE.Texture {
  const image = source.image as CanvasImageSource
  let byColor = variantCache.get(image)
  if (!byColor) {
    byColor = new Map()
    variantCache.set(image, byColor)
  }
  const key = `${BAKE_VERSION}:${hex}`
  const cached = byColor.get(key)
  if (cached) return cached
  const baked = bakeVariant(source, hex)
  byColor.set(key, baked)
  return baked
}

export function fabricMapFor(material: THREE.MeshStandardMaterial, colorId: string): THREE.Texture | null {
  if (!material.map) return null
  const variant = CLAUGO_PRODUCT.colors.find((color) => color.id === colorId) ?? CLAUGO_PRODUCT.colors[0]
  const data = material.userData as FabricMaterialData
  if (!data.originalMap) data.originalMap = material.map
  const original = data.originalMap
  if (!original.image || sourceSize(original.image as CanvasImageSource).width < 2) return original
  return variant.id === AUTHORED_COLOR_ID ? original : variantFor(original, variant.swatch)
}

export function applyFabricColor(root: THREE.Object3D, colorId: string): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      const map = fabricMapFor(material, colorId)
      if (map) material.map = map
    }
  })
}
