// Exercise the actual Player frame callback with real Rapier physics. Hook shims
// let us force a render mid-charge without adding a browser-only test dependency.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import { transformSync } from 'esbuild'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'

await RAPIER.init()
const source = fs.readFileSync(new URL('../src/Player.jsx', import.meta.url), 'utf8')
const compiled = transformSync(source, { loader: 'jsx', format: 'cjs', jsx: 'automatic' }).code

function fixture() {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
    const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
    world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.1, 10).setTranslation(0, -0.1, 0), floor)
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 0.02, 0)
        .setGravityScale(3).setLinearDamping(6).setAngularDamping(10).setCanSleep(false).setCcdEnabled(true))
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.2, 0.2, 0.35).setTranslation(0, 0.2, -0.15), body)
    world.createCollider(RAPIER.ColliderDesc.cuboid(0.1, 0.2, 0.15).setTranslation(0, 0.5, 0.35), body)
    const calls = { ray: 0, damping: 0, impulse: 0, torque: 0, translation: 0, velocity: 0, shadows: 0 }
    for (const [method, counter] of [['setLinearDamping', 'damping'], ['applyImpulse', 'impulse'],
        ['applyTorqueImpulse', 'torque'], ['translation', 'translation'], ['linvel', 'velocity']]) {
        const original = body[method].bind(body)
        body[method] = (...args) => { calls[counter]++; return original(...args) }
    }
    const cast = world.castRay.bind(world)
    let firstRay
    world.castRay = (ray, maxToi, ...args) => {
        calls.ray++
        assert.equal(maxToi, 0.15)
        if (firstRay) assert.equal(ray, firstRay, 'Ground ray must be reused across frames/renders')
        firstRay = ray
        return cast(ray, maxToi, ...args)
    }
    const actions = Object.fromEntries(['idle', 'walk', 'side', 'charge'].map(name => [name, {
        resets: 0,
        reset() { this.resets++; return this },
        fadeIn() { return this }, fadeOut() { return this }, play() { return this }, setLoop() { return this },
    }]))
    const model = { scene: { traverse(fn) { calls.shadows++; fn({ isMesh: true }) } }, animations: [] }
    const hooks = []
    let cursor = 0
    let frame
    const keys = { forward: false, backward: false, leftward: false, rightward: false, jump: false, recover: false }
    const useMemo = (factory, deps) => {
        const index = cursor++
        const old = hooks[index]
        if (!old || deps.some((value, i) => value !== old.deps[i])) hooks[index] = { value: factory(), deps }
        return hooks[index].value
    }
    const react = {
        useRef(value) { const index = cursor++; return hooks[index] ??= { current: value } },
        useMemo,
        useLayoutEffect(effect, deps) { useMemo(effect, deps) },
    }
    const module = { exports: {} }
    vm.runInNewContext(compiled, {
        module, exports: module.exports,
        require(name) {
            if (name === 'react') return react
            if (name === 'react/jsx-runtime') return { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }) }
            if (name === 'three') return THREE
            if (name === '@react-three/fiber') return { useFrame(fn) { frame = fn } }
            if (name === '@react-three/drei') return {
                useKeyboardControls: () => [null, () => keys], useGLTF: () => model,
                useAnimations: () => ({ actions }),
            }
            if (name === '@react-three/rapier') return {
                useRapier: () => ({ rapier: RAPIER, world }), RigidBody: 'body', CuboidCollider: 'collider',
            }
            throw new Error(`Unexpected import ${name}`)
        },
    })
    const render = props => { cursor = 0; module.exports.default(props).props.ref.current = body }
    render()
    const state = { clock: { elapsedTime: 0 }, camera: new THREE.PerspectiveCamera() }
    const tick = (simulate = true) => {
        state.clock.elapsedTime += 1 / 60
        frame(state, 1 / 60)
        if (simulate) world.step()
    }
    return { world, body, calls, keys, actions, tick, render, state }
}

const idle = fixture()
for (let i = 0; i < 120; i++) idle.tick()
assert.equal(idle.calls.ray, 120)
assert.equal(idle.calls.translation, 120)
assert.equal(idle.calls.velocity, 120)
assert.equal(idle.calls.impulse, 0)
assert.equal(idle.calls.torque, 0)
assert.ok(idle.calls.damping < 10, 'Ground damping should not be rewritten every frame')
idle.render()
assert.equal(idle.calls.shadows, 1, 'Shadow setup should not repeat on re-render')
console.log('PASS idle: one reused ray/position/velocity read per frame; no zero-force calls; shadow setup once')
idle.world.free()

const jump = fixture()
for (let i = 0; i < 30; i++) jump.tick()
jump.keys.jump = true
for (let i = 0; i < 60; i++) {
    if (i === 30) jump.render()
    jump.tick()
}
assert.equal(jump.actions.charge.resets, 1, 'A render mid-charge must not restart the animation')
const expectedImpulse = 2 // One-second hold, plus the existing base impulse of one.
const beforeVelocity = jump.body.linvel().y
const beforeRays = jump.calls.ray
jump.keys.jump = false
jump.tick(false)
assert.equal(jump.calls.ray - beforeRays, 1, 'Jump release must share the frame ground query')
assert.ok(Math.abs(jump.body.linvel().y - beforeVelocity - expectedImpulse / jump.body.mass()) < 0.001,
    'A render mid-charge must preserve the full jump charge')
assert.equal(jump.actions.idle.resets, 1)
console.log('PASS charged jump: survives a re-render, preserves charge strength, and uses one ground query')
jump.world.free()

const movement = fixture()
movement.keys.forward = true
movement.tick(false)
assert.ok(movement.body.linvel().z > 0)
assert.equal(movement.actions.walk.timeScale, 3)
movement.render()
movement.tick(false)
assert.equal(movement.actions.walk.resets, 1, 'Holding forward across renders must not restart the walk')
movement.keys.forward = false
movement.keys.rightward = true
movement.tick(false)
assert.equal(movement.actions.side.timeScale, -3)
assert.ok(movement.body.angvel().y < 0)
movement.body.setTranslation({ x: 0, y: 5, z: 0 }, true)
movement.keys.rightward = false
movement.keys.jump = true
movement.tick(false)
movement.keys.jump = false
const impulseCount = movement.calls.impulse
movement.tick(false)
assert.equal(movement.calls.impulse, impulseCount, 'Releasing Space in midair must not add a jump')
movement.body.setTranslation({ x: 0, y: -9, z: 0 }, true)
movement.tick(false)
assert.equal(movement.body.translation().y, 1)
assert.equal(movement.body.rotation().w, 1)
console.log('PASS walking, turning, airborne release, and upright fall recovery')
movement.world.free()

const recovery = fixture()
const tipped = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI))
recovery.body.setTranslation({ x: 3, y: 0.4, z: 2 }, true)
recovery.body.setRotation(tipped, true)
recovery.body.setLinvel({ x: 3, y: -2, z: 1 }, true)
recovery.body.setAngvel({ x: 1, y: 2, z: 3 }, true)
recovery.keys.recover = true
recovery.tick(false)
assert.equal(recovery.body.translation().x, 3)
assert.equal(recovery.body.translation().z, 2)
assert.ok(recovery.body.translation().y >= 0.75)
const upright = recovery.body.rotation()
assert.ok(new THREE.Vector3(0, 1, 0).applyQuaternion(upright).y > 0.999)
assert.ok(Math.abs(Math.atan2(new THREE.Vector3(0, 0, 1).applyQuaternion(upright).x,
    new THREE.Vector3(0, 0, 1).applyQuaternion(upright).z) - 0.7) < 0.00001)
assert.equal(new THREE.Vector3().copy(recovery.body.linvel()).length(), 0)
assert.equal(new THREE.Vector3().copy(recovery.body.angvel()).length(), 0)
// Holding R across a render must not keep teleporting or clearing momentum.
recovery.render()
recovery.body.setLinvel({ x: 2, y: 0, z: 0 }, true)
recovery.tick(false)
assert.equal(recovery.body.linvel().x, 2)
for (const position of [{ x: 11, y: 3, z: 0 }, { x: 0, y: 1, z: -11 }, { x: 3, y: -0.6, z: 2 }]) {
    recovery.keys.recover = false
    recovery.tick(false)
    recovery.body.setTranslation(position, true)
    recovery.keys.recover = true
    recovery.tick(false)
    const spawn = recovery.body.translation()
    assert.equal(spawn.x, 0)
    assert.equal(spawn.y, 1)
    assert.equal(spawn.z, 0)
}
console.log('PASS R recovery: rights an upside-down dinosaur in place, preserves heading, cancels momentum, and respawns off-platform')
recovery.world.free()

const interruptedCharge = fixture()
interruptedCharge.keys.jump = true
interruptedCharge.tick(false)
assert.equal(interruptedCharge.actions.charge.resets, 1)
interruptedCharge.keys.recover = true
interruptedCharge.tick(false)
interruptedCharge.keys.recover = false
for (let i = 0; i < 5; i++) interruptedCharge.tick(false)
assert.equal(interruptedCharge.actions.charge.resets, 1, 'Recovery must cancel charging until Space is released')
interruptedCharge.keys.jump = false
interruptedCharge.tick(false)
assert.equal(interruptedCharge.calls.impulse, 0, 'Recovery must not release a stale charged jump')
interruptedCharge.keys.jump = true
interruptedCharge.tick(false)
assert.equal(interruptedCharge.actions.charge.resets, 2, 'A fresh Space press should charge normally')
console.log('PASS recovery cancels a charged jump safely and permits a fresh charge')
interruptedCharge.world.free()

const readingExperience = fixture()
readingExperience.keys.jump = true
readingExperience.tick(false)
readingExperience.render({ controlsEnabled: false })
readingExperience.keys.forward = true
readingExperience.keys.rightward = true
readingExperience.tick(false)
assert.equal(readingExperience.calls.impulse, 0, 'Reading an experience must not release a charge or move the player')
assert.equal(readingExperience.calls.torque, 0)
readingExperience.keys.jump = false
readingExperience.render({ controlsEnabled: true })
readingExperience.tick(false)
assert.ok(readingExperience.body.linvel().z > 0, 'Movement should resume after closing the experience')
console.log('PASS experience panel disables input and cancels charging without an accidental jump')
readingExperience.world.free()
