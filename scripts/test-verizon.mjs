import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { verizonExperience } from '../src/data/experiences.js'

const bytes = fs.readFileSync(new URL('../public/models/verizon-network-observatory.glb', import.meta.url))
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
const mixer = new AnimationMixer(asset.scene)
const names = ['VerizonAntenna', 'VerizonSweep', 'VerizonPacket0', 'VerizonPacket1', 'VerizonPacket2']
const moving = names.map(name => {
    const node = asset.scene.getObjectByName(name)
    assert.ok(node, `Missing animation node ${name}`)
    return node
})
assert.equal(asset.animations.length, 5)
for (const clip of asset.animations) {
    assert.ok(Math.abs(clip.duration - 8) < .0001)
    mixer.clipAction(clip).play()
}
mixer.update(0)
const initial = moving.map(node => ({position: node.position.clone(), rotation: node.quaternion.clone()}))
mixer.update(1)
for (let i = 0; i < 2; i++) {
    assert.ok(moving[i].quaternion.angleTo(initial[i].rotation) > .5, `${names[i]} should rotate`)
}
for (let i = 2; i < moving.length; i++) {
    assert.ok(moving[i].position.distanceTo(initial[i].position) > .1, `${names[i]} should travel`)
}
mixer.update(6.999)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < .01, 'No position jump at wrap')
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < .01, 'No rotation jump at wrap')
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
assert.equal(verizonExperience.company, 'Verizon')
assert.deepEqual(verizonExperience.skills, ['Java', 'Neo4j', 'GraphQL', 'MongoDB', 'PostgreSQL'])
console.log(`PASS Verizon: five seamless animations; ${triangles} triangles, ${primitives} primitives, ${bytes.length} bytes`)
mixer.stopAllAction()
mixer.uncacheRoot(asset.scene)
