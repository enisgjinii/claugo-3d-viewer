import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import sharp from 'sharp'

function readGlb(file) {
  const raw = fs.readFileSync(file)
  const jsonSize = raw.readUInt32LE(12)
  return { json: JSON.parse(raw.subarray(20, 20 + jsonSize).toString()), bin: raw.subarray(28 + jsonSize) }
}
function view(document, index) {
  const v = document.json.bufferViews[index]
  return document.bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)
}
function hash(data) { return crypto.createHash('sha256').update(data).digest('hex') }
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'claugo-opt-'))
const summary = []
try {
  for (const name of ['Qanta_Hapur', 'Qanta_Claugo']) {
    const input = `public/models/claugo/original/${name}.glb`
    const output = `public/models/claugo/optimized/${name}.glb`
    const codecOutput = path.join(temp, `${name}.glb`)
    execFileSync(process.execPath, ['node_modules/@gltf-transform/cli/bin/cli.js', 'webp', input, codecOutput, '--lossless', 'true', '--effort', '90'], { stdio: 'inherit' })
    const original = readGlb(input)
    const converted = readGlb(codecOutput)
    const replacements = new Map()
    for (const image of original.json.images) {
      const next = converted.json.images.find((candidate) => candidate.name === image.name)
      if (!next || next.mimeType !== 'image/webp') throw new Error(`Missing lossless WebP: ${image.name}`)
      const pixelsBefore = await sharp(view(original, image.bufferView)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const pixelsAfter = await sharp(view(converted, next.bufferView)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      if (JSON.stringify(pixelsBefore.info) !== JSON.stringify(pixelsAfter.info) || !pixelsBefore.data.equals(pixelsAfter.data)) throw new Error(`Pixels changed: ${image.name}`)
      replacements.set(image.bufferView, view(converted, next.bufferView))
      image.mimeType = 'image/webp'
    }
    // Retain the ORIGINAL Draco streams and every non-image buffer verbatim.
    // The CLI is used only to encode images; its re-encoded geometry is discarded.
    const chunks = []
    let offset = 0
    original.json.bufferViews.forEach((v, index) => {
      const bytes = replacements.get(index) ?? view(original, index)
      if (!replacements.has(index) && !bytes.equals(view(original, index))) throw new Error('Geometry changed')
      v.byteOffset = offset
      v.byteLength = bytes.length
      v.buffer = 0
      chunks.push(bytes)
      const pad = (4 - bytes.length % 4) % 4
      if (pad) chunks.push(Buffer.alloc(pad))
      offset += bytes.length + pad
    })
    original.json.textures.forEach((texture) => {
      texture.extensions ??= {}
      texture.extensions.EXT_texture_webp = { source: texture.source }
      delete texture.source
    })
    for (const field of ['extensionsUsed', 'extensionsRequired']) original.json[field] = Array.from(new Set([...(original.json[field] ?? []), 'EXT_texture_webp']))
    original.json.buffers = [{ byteLength: offset }]
    const jsonRaw = Buffer.from(JSON.stringify(original.json))
    const json = Buffer.concat([jsonRaw, Buffer.alloc((4 - jsonRaw.length % 4) % 4, 32)])
    const bin = Buffer.concat(chunks)
    const header = Buffer.alloc(20)
    header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + bin.length, 8)
    header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16)
    const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(bin.length, 0); binHeader.writeUInt32LE(0x004e4942, 4)
    fs.mkdirSync(path.dirname(output), { recursive: true })
    fs.writeFileSync(output, Buffer.concat([header, json, binHeader, bin]))
    const source = readGlb(input), result = readGlb(output)
    source.json.bufferViews.forEach((v, index) => {
      if (!replacements.has(index) && !view(source, index).equals(view(result, index))) throw new Error(`Buffer ${index} changed`)
    })
    const before = fs.statSync(input).size, after = fs.statSync(output).size
    summary.push({ name, before, after, reductionPercent: +(100 * (1 - after / before)).toFixed(2), originalSha256: hash(fs.readFileSync(input)), optimizedSha256: hash(fs.readFileSync(output)), pixels: 'identical RGBA', geometry: 'identical original compressed buffers', resolution: 'unchanged 4096x4096' })
  }
} finally { fs.rmSync(temp, { recursive: true, force: true }) }
fs.mkdirSync('delivery/qa', { recursive: true })
fs.writeFileSync('delivery/qa/optimization.json', JSON.stringify(summary, null, 2) + '\n')
console.log(JSON.stringify(summary, null, 2))
