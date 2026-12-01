// Check real exported animation tracks, not generator assumptions.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { stripeExperience } from '../src/data/experiences.js'

const bytes = fs.readFileSync(new URL('../public/models/stripe-connection-engine.glb', import.meta.url))
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
const mixer = new AnimationMixer(asset.scene)
const names = ['StripeRouter', ...Array.from({length: 4}, (_, i) => `StripePacket${i}`), 'StripeEndpoint0', 'StripeEndpoint1']
const moving = names.map(name => {
    const node = asset.scene.getObjectByName(name)
    assert.ok(node, `Missing animated node ${name}`)
    return node
})
assert.equal(asset.animations.length, 7)
for (const clip of asset.animations) {
    assert.ok(Math.abs(clip.duration - 8) < 0.0001)
    mixer.clipAction(clip).play()
}
mixer.update(0)
const initial = moving.map(node => ({position: node.position.clone(), rotation: node.quaternion.clone()}))
mixer.update(1)
assert.ok(moving[0].quaternion.angleTo(initial[0].rotation) > 0.5, 'Router should turn')
for (let i = 1; i < moving.length; i++) {
    assert.ok(moving[i].position.distanceTo(initial[i].position) > 0.01, `${names[i]} should move`)
}
// Sample just before the wrap as well as the exact loop boundary.
mixer.update(6.999)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < 0.01, 'No position jump at loop boundary')
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < 0.01, 'No rotation jump at loop boundary')
})
mixer.update(0.001)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < 0.0001)
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < 0.0001)
})
let triangles = 0, draws = 0
asset.scene.traverse(node => {
    if (!node.isMesh) return
    triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3
    draws += Math.max(1, node.geometry.groups.length)
})
assert.ok(bytes.length < 300_000, 'Keep the asset below 300 KB')
assert.ok(triangles < 4000, 'Keep the sculpture low polygon')
assert.ok(draws <= 16, 'Merge static meshes to limit draw calls')
assert.equal(stripeExperience.company, 'Stripe')
assert.deepEqual(stripeExperience.skills, ['Go', 'Ruby', 'Grafana'])
console.log(`PASS Stripe: seven seamless animations; ${triangles} triangles, ${draws} primitives, ${bytes.length} bytes`)
mixer.stopAllAction()
mixer.uncacheRoot(asset.scene)
