// Real Rapier collision checks, using the same dimensions and launch code as the scene.
// Run: node scripts/test-hammer.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import RAPIER from '@dimforge/rapier3d-compat'
import { HAMMER, hammerRotation, createHammerImpacts } from '../src/hammerPhysics.js'

await RAPIER.init()

const asset = fs.readFileSync(new URL('../public/models/swinging-hammer.glb', import.meta.url))
const gltf = JSON.parse(asset.subarray(20, 20 + asset.readUInt32LE(12)))
assert.ok(gltf.nodes.some(node => node.name === 'HammerSupport'))
const rotorNode = gltf.nodes.find(node => node.name === 'HammerRotor')
assert.ok(Math.abs(rotorNode.translation[1] - HAMMER.pivotHeight) < 0.00001)
const headNode = gltf.nodes.find(node => node.name === 'Head')
assert.ok(Math.abs(headNode.translation[1] + HAMMER.radius) < 0.00001)
const spin = gltf.animations.find(animation => animation.name === 'HammerSpin')
assert.ok(spin, 'Export must retain the reusable animation clip')
const times = gltf.accessors[spin.samplers[0].input]
assert.ok(Math.abs(times.max[0] - times.min[0] - HAMMER.period) < 0.00001)
console.log('PASS GLB nodes, pivot, head position, and animation duration')

for (const [x, z] of [[0, -0.8], [0, 0], [0, 0.8], [2, 0]]) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
    const events = new RAPIER.EventQueue(true)
    const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.1, 10).setTranslation(0, -0.1, 0), floor)
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.55, 0.12, 0.7).setTranslation(0, 0.12, 0), floor)
    const hammer = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()
        .setTranslation(0, HAMMER.pivotHeight, 0))
    const head = world.createCollider(RAPIER.ColliderDesc.cuboid(...HAMMER.headHalfExtents)
        .setTranslation(0, -HAMMER.radius, 0).setRestitution(0.5)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS), hammer)
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.12, 1.15, 0.14)
        .setTranslation(0, -1.15, 0), hammer)
    const player = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.3, z).setGravityScale(3).setCcdEnabled(true)
        .setAngularDamping(10).setCanSleep(false))
    const playerColliders = new Set([
        world.createCollider(RAPIER.ColliderDesc.cuboid(0.2, 0.2, 0.35)
            .setTranslation(0, 0.2, -0.15).setFriction(0).setRestitution(0.6), player).handle,
        world.createCollider(RAPIER.ColliderDesc.cuboid(0.1, 0.2, 0.15)
            .setTranslation(0, 0.5, 0.35).setFriction(0).setRestitution(0.6), player).handle,
    ])
    // Begin overhead so the dinosaur settles before the first sweep.
    let angle = Math.PI
    hammer.setRotation(hammerRotation(angle, {}), true)
    const impacts = createHammerImpacts()
    let hits = 0
    let maxHeight = 0
    let maxVerticalSpeed = 0
    for (let frame = 0; frame < 240; frame++) {
        const time = frame / 60
        impacts.step(time)
        angle = (angle + world.timestep * Math.PI * 2 / HAMMER.period) % (Math.PI * 2)
        hammer.setNextKinematicRotation(hammerRotation(angle, {}))
        const origin = player.translation()
        origin.y -= 0.1
        const hit = world.castRay(new RAPIER.Ray(origin, { x: 0, y: -1, z: 0 }),
            10, true, undefined, undefined, undefined, player)
        player.setLinearDamping(hit && hit.toi < 0.15 ? 6 : 0)
        world.step(events)
        events.drainCollisionEvents((a, b, started) => {
            const isPlayerHit = (a === head.handle && playerColliders.has(b)) ||
                (b === head.handle && playerColliders.has(a))
            if (started && isPlayerHit && impacts.hit(player, angle, time)) {
                hits++
            }
        })
        maxHeight = Math.max(maxHeight, player.translation().y)
        maxVerticalSpeed = Math.max(maxVerticalSpeed, player.linvel().y)
    }
    if (x === 2) {
        assert.equal(hits, 0, 'A dinosaur outside the sweep must not get a launch assist')
        assert.ok(maxHeight < 0.4, 'A nearby dinosaur was launched without contact')
    } else {
        assert.ok(hits > 0, `No head impact at z=${z}`)
        assert.ok(maxVerticalSpeed > 5, `Weak launch at z=${z}: ${maxVerticalSpeed}`)
        assert.ok(maxHeight > 1, `Dinosaur never launched high enough at z=${z}: ${maxHeight}`)
    }
    console.log(`PASS x=${x}, z=${z}: ${hits} impact(s), peak upward speed ${maxVerticalSpeed.toFixed(2)}, height ${maxHeight.toFixed(2)}`)
    events.free()
    world.free()
}
