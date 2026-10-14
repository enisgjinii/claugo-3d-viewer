import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import { frameProduct } from '../src/utils/model.ts'
import { VIEWER } from '../src/config/viewer.ts'

let checks = 0
for (const name of ['Qanta_Hapur', 'Qanta_Claugo']) {
  const raw = fs.readFileSync(`public/models/claugo/optimized/${name}.glb`)
  const json = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString())
  const node = json.nodes[0]
  const accessor = json.accessors[json.meshes[node.mesh].primitives[0].attributes.POSITION]
  const transform = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(node.translation ?? [0, 0, 0]), new THREE.Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]), new THREE.Vector3().fromArray(node.scale ?? [1, 1, 1]))
  const box = new THREE.Box3()
  for (const x of [accessor.min[0], accessor.max[0]]) for (const y of [accessor.min[1], accessor.max[1]]) for (const z of [accessor.min[2], accessor.max[2]]) box.expandByPoint(new THREE.Vector3(x, y, z).applyMatrix4(transform))
  const fit = {size:box.getSize(new THREE.Vector3()),center:box.getCenter(new THREE.Vector3()),radius:box.getBoundingSphere(new THREE.Sphere()).radius,offset:box.getCenter(new THREE.Vector3()).negate()}
  const centered = box.clone().translate(fit.offset)
  for (const [width, height] of [[768,1024],[430,932],[390,844],[375,667],[360,638],[740,390]]) {
    for (const [top, bottom] of [[114,80],[114,150],[166,80]]) {
      const available = Math.max(80, height-top-bottom)
      const pose = frameProduct(fit,width/available,'default',{margin:VIEWER.mobileMargin,fov:28,cameraView:'hero'})
      const camera = new THREE.PerspectiveCamera(28,width/height,pose.near,pose.far)
      camera.position.copy(pose.position);camera.lookAt(pose.target);camera.setViewOffset(width,available,0,-top,width,height);camera.updateMatrixWorld(true)
      for (const x of [centered.min.x,centered.max.x]) for (const y of [centered.min.y,centered.max.y]) for (const z of [centered.min.z,centered.max.z]) {
        const p = new THREE.Vector3(x,y,z).project(camera)
        const screenY=(1-p.y)*height/2
        assert(screenY>top && screenY<height-bottom,`${name} ${width}x${height}: ${screenY} outside ${top}..${height-bottom}`)
        assert(p.x>-1&&p.x<1,`${name} horizontal clipping`)
        checks++
      }
    }
  }
}
console.log(`PASS ${checks} projected model-bound corners clear mobile controls, open camera panels and More tools`)
