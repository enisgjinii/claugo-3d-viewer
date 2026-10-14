import assert from 'node:assert/strict'
import * as THREE from 'three'
import { initialProduct } from '../src/utils/initialProduct.ts'
import { leaseTexture, leaseSceneTextures } from '../src/utils/textureLease.ts'
import { cloneProductScene } from '../src/utils/model.ts'
import { createComparisonRig } from '../src/utils/comparisonRig.ts'

assert.equal(initialProduct('?color=cognac&view=closed').color, 'cognac')
assert.equal(initialProduct('?color=cognac&view=closed').view, 'closed')
assert.deepEqual(initialProduct('?color=javascript:alert(1)&view=evil&model=https://evil.example'), initialProduct(''))
const texture = new THREE.Texture()
let disposals = 0
texture.addEventListener('dispose', () => disposals++)
const releaseA = leaseTexture(texture), releaseB = leaseTexture(texture)
releaseA(); releaseA()
assert.equal(disposals, 0, 'A surviving scene must keep shared GPU allocations alive')
releaseB()
assert.equal(disposals, 1)
leaseTexture(texture)()
assert.equal(disposals, 2, 'A cached texture can be leased and uploaded again')

const source = new THREE.Group()
const material = new THREE.MeshStandardMaterial({map: texture})
const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material)
source.add(mesh)
const left = cloneProductScene(source), right = cloneProductScene(source)
const a = left.children[0], b = right.children[0]
assert.notEqual(a.material, b.material, 'Comparison panes must own their material state')
assert.equal(a.geometry, b.geometry)
assert.equal(a.material.map, b.material.map)
const leaveLeft = leaseSceneTextures(left), leaveRight = leaseSceneTextures(right)
leaveLeft(); assert.equal(disposals, 2)
leaveRight(); assert.equal(disposals, 3)

function peer() {
  return {controls:{current:{target:new THREE.Vector3(),object:new THREE.PerspectiveCamera(),update(){}}},interrupt:{current:()=>{}}}
}
const rig = createComparisonRig(), p0 = peer(), p1 = peer()
const unregister0 = rig.register(0, p0), unregister1 = rig.register(1, p1)
rig.interact(1, true)
p1.controls.current.target.set(1, 2, 3)
p1.controls.current.object.position.set(4, 5, 6)
p1.controls.current.object.rotation.set(.2, .3, .4)
rig.sync(1)
assert(p0.controls.current.target.equals(p1.controls.current.target))
assert(p0.controls.current.object.position.equals(p1.controls.current.object.position))
assert(p0.controls.current.object.quaternion.equals(p1.controls.current.object.quaternion))
assert.equal(p0.controls.current.enableDamping, false)
unregister0(); unregister1()
a.material.dispose(); b.material.dispose(); material.dispose(); mesh.geometry.dispose()
console.log('PASS query allowlist, shared texture leases, comparison material isolation and camera synchronization')
