import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { zipExperience } from '../src/data/experiences.js'

const bytes = fs.readFileSync(new URL('../public/models/zip-document-mill.glb', import.meta.url))
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
const mixer = new AnimationMixer(asset.scene)
const moving = ['ZipCarousel', 'ZipStamp', 'ZipInbox'].map(name => {
    const node = asset.scene.getObjectByName(name)
    assert.ok(node, `Missing animation node ${name}`)
    return node
})
assert.equal(asset.animations.length, 3)
for (const clip of asset.animations) {
    assert.ok(Math.abs(clip.duration - 8) < 0.0001)
    mixer.clipAction(clip).play()
}
mixer.update(0)
const initial = moving.map(node => ({position: node.position.clone(), rotation: node.quaternion.clone()}))
mixer.update(1)
assert.ok(moving[0].quaternion.angleTo(initial[0].rotation) > .5, 'Carousel turns')
for (let i = 1; i < moving.length; i++) {
    assert.ok(moving[i].position.distanceTo(initial[i].position) > .01, 'Stamp and inbox move')
}
mixer.update(6.999)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < .01, 'No jump approaching loop boundary')
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < .01)
})
mixer.update(.001)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < .0001)
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < .0001)
})
let triangles = 0, primitives = 0
asset.scene.traverse(node => {
    if (!node.isMesh) return
    triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3
    primitives += Math.max(1, node.geometry.groups.length)
})
assert.ok(bytes.length < 300_000)
assert.ok(triangles < 5000)
assert.ok(primitives <= 16)
assert.equal(zipExperience.company, 'Zip')
assert.deepEqual(zipExperience.skills, ['Python', 'PostgreSQL', 'Braintrust', 'LaunchDarkly'])
console.log(`PASS Zip: three seamless animations; ${triangles} triangles, ${primitives} primitives, ${bytes.length} bytes`)
mixer.stopAllAction()
mixer.uncacheRoot(asset.scene)
