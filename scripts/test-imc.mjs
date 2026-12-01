// Verify the shipped GLB's animation bindings and seamless loops with Three.js.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three-stdlib'
import { imcExperience } from '../src/data/experiences.js'

const bytes = fs.readFileSync(new URL('../public/models/imc-market-engine.glb', import.meta.url))
const asset = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
const mixer = new AnimationMixer(asset.scene)
assert.equal(asset.animations.length, 5)
const moving = ['IMCCore', 'IMCPackets', 'IMCQuote0', 'IMCQuote1', 'IMCQuote2'].map(name => {
    const node = asset.scene.getObjectByName(name)
    assert.ok(node, `Missing animated node ${name}`)
    return node
})
for (const clip of asset.animations) {
    assert.ok(Math.abs(clip.duration - 8) < 0.0001)
    mixer.clipAction(clip).play()
}
mixer.update(0)
const initial = moving.map(node => ({ position: node.position.clone(), rotation: node.quaternion.clone() }))
mixer.update(1)
assert.ok(moving[0].quaternion.angleTo(initial[0].rotation) > 0.5, 'Core should turn')
assert.ok(moving[1].quaternion.angleTo(initial[1].rotation) > 0.5, 'Packets should orbit')
for (let i = 2; i < moving.length; i++) {
    assert.ok(moving[i].position.distanceTo(initial[i].position) > 0.01, 'Quote columns should move')
}
mixer.update(7)
moving.forEach((node, i) => {
    assert.ok(node.position.distanceTo(initial[i].position) < 0.0001, 'Loop should return to its starting position')
    assert.ok(node.quaternion.angleTo(initial[i].rotation) < 0.0001, 'Loop should return to its starting rotation')
})
assert.equal(imcExperience.company, 'IMC Trading')
assert.equal(imcExperience.skills[0], 'C++')
console.log('PASS IMC asset: all five animations move and loop seamlessly; shared portfolio data present')
mixer.stopAllAction()
mixer.uncacheRoot(asset.scene)
