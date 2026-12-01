import { useRapier, RigidBody, CuboidCollider } from '@react-three/rapier'
import { useFrame } from '@react-three/fiber'
import { useKeyboardControls, useGLTF, useAnimations } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

const NO_INPUT = { forward: false, backward: false, leftward: false, rightward: false, jump: false, recover: false }

export default function Player({ controlsEnabled = true } = {}) {
    const body = useRef()
    const [, getKeys] = useKeyboardControls()
    const { rapier, world } = useRapier()
    // Transient controller state must survive renders without causing renders.
    const controller = useRef({ animation: 'idle', previousAction: null, chargeStart: 0, damping: 6,
        recoverPressed: false, ignoreJumpUntilRelease: false })
    const scratch = useMemo(() => ({
        impulse: new THREE.Vector3(),
        torque: new THREE.Vector3(),
        quaternion: new THREE.Quaternion(),
        identity: new THREE.Quaternion(),
        euler: new THREE.Euler(),
        ray: new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }),
        cameraPosition: new THREE.Vector3(),
        smoothedCameraPosition: new THREE.Vector3(0, 5, 5),
        smoothedCameraTarget: new THREE.Vector3(),
    }), [rapier])

    const reset = (position = { x: 0, y: 1, z: 0 }, rotation = { x: 0, y: 0, z: 0, w: 1 }) => {
        body.current.setTranslation(position, true)
        body.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
        body.current.setAngvel({ x: 0, y: 0, z: 0 }, true)
        body.current.setRotation(rotation, true)
        const control = controller.current
        control.previousAction?.fadeOut(0.5)
        idleAnimation.reset().fadeIn(0.5).play()
        control.animation = 'idle'
        control.previousAction = idleAnimation
        control.chargeStart = 0
        control.ignoreJumpUntilRelease = getKeys().jump
    }

    useFrame((state, delta) => {
        if (!body.current || delta <= 0) return
        const bodyPosition = body.current.translation()
        const control = controller.current
        // Reading a portfolio card should not move or charge the dinosaur.
        if (!controlsEnabled && control.animation === 'charging') {
            control.previousAction?.fadeOut(0.5)
            idleAnimation.reset().fadeIn(0.5).play()
            control.animation = 'idle'
            control.previousAction = idleAnimation
            control.chargeStart = 0
        }
        const { forward, backward, leftward, rightward, jump: jumpHeld, recover } = controlsEnabled ? getKeys() : NO_INPUT
        const recoverNow = recover && !control.recoverPressed
        control.recoverPressed = !!recover
        if (!jumpHeld) control.ignoreJumpUntilRelease = false
        const jump = jumpHeld && !control.ignoreJumpUntilRelease

        if (recoverNow) {
            // The platform spans -10..10 on X/Z, with its surface at y=0.
            const offPlatform = Math.abs(bodyPosition.x) > 10 || Math.abs(bodyPosition.z) > 10 || bodyPosition.y < -0.5
            if (offPlatform) {
                reset()
            } else {
                // Preserve the horizontal heading while removing pitch and roll.
                const facing = new THREE.Vector3(0, 0, 1).applyQuaternion(body.current.rotation())
                const heading = Math.atan2(facing.x, facing.z)
                const upright = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading)
                reset({
                    x: THREE.MathUtils.clamp(bodyPosition.x, -9.4, 9.4),
                    y: Math.max(bodyPosition.y, 0.75),
                    z: THREE.MathUtils.clamp(bodyPosition.z, -9.4, 9.4),
                }, upright)
            }
            return
        }
        // Hammer launches can leave the platform; return upright for another go.
        if (bodyPosition.y < -8) {
            reset()
            return
        }
        if (!control.previousAction) control.previousAction = idleAnimation
        const { impulse, torque, quaternion, euler: eulerRot, ray,
            cameraPosition, smoothedCameraPosition, smoothedCameraTarget } = scratch
        impulse.set(0, 0, 0)
        torque.set(0, 0, 0)

        const torqueStrength = 0.4 * delta
        const initial_speed = 1.5 * delta

        quaternion.copy(body.current.rotation())
        eulerRot.setFromQuaternion(quaternion)

        const zChangeBefore = ((quaternion.angleTo(scratch.identity) / Math.PI) - 0.5) * 2 * initial_speed
        const xChangeBefore = (eulerRot.y / (Math.PI / 2)) * initial_speed
        const speed = initial_speed - (Math.abs(Math.abs(zChangeBefore) - Math.abs(xChangeBefore)) * 0.3)

        const zChange = (zChangeBefore / initial_speed) * speed
        const xChange = (xChangeBefore / initial_speed) * speed

        const flipped = Math.abs(eulerRot.z) > 0.5 && Math.abs(eulerRot.z) < 2.64

        // Check if the character is on the ground
        ray.origin.x = bodyPosition.x
        ray.origin.y = bodyPosition.y - 0.1
        ray.origin.z = bodyPosition.z
        const hit = world.castRay(ray, 0.15, true, undefined, undefined, undefined, body.current)

        const isOnGround = !!hit && hit.toi < 0.15

        const damping = isOnGround ? 6 : 0
        if (control.damping !== damping) {
            body.current.setLinearDamping(damping)
            control.damping = damping
        }

        if (jump && !flipped) {
            if (control.animation !== "charging") {
                chargeAnimation.timeScale = 3
                control.previousAction.fadeOut(0.5)
                chargeAnimation.reset().fadeIn(0.5).play()
                chargeAnimation.clampWhenFinished = true
                chargeAnimation.setLoop(THREE.LoopOnce, 1)
                control.animation = "charging"
                control.previousAction = chargeAnimation
                control.chargeStart = state.clock.elapsedTime
            }
        } else if (control.animation === "charging") {
            const chargeDuration = state.clock.elapsedTime - control.chargeStart
            // Reuse this frame's ground query when releasing a charged jump.
            if (isOnGround && !flipped) {
                impulse.y = 1 + chargeDuration
                body.current.applyImpulse(impulse)
                impulse.y = 0
            }
            control.previousAction.fadeOut(0.5)
            idleAnimation.reset().fadeIn(0.5).play()
            control.animation = "idle"
            control.previousAction = idleAnimation
        } else {
        
            if (forward && !flipped) {
                impulse.x += xChange
                impulse.z -= zChange

                if (control.animation !== "walking_forward") {
                    walkingAnimation.timeScale = 3
                    control.previousAction.fadeOut(0.5)
                    walkingAnimation.reset().fadeIn(0.5).play()
                    control.animation = "walking_forward"
                    control.previousAction = walkingAnimation
                }
            } else if (control.animation === "walking_forward") {
                control.previousAction.fadeOut(0.5)
                idleAnimation.reset().fadeIn(0.5).play()
                control.animation = "idle"
                control.previousAction = idleAnimation
            }

            if (rightward && !flipped) {
                torque.y -= torqueStrength

                if (control.animation !== "walking_right" && !forward && !backward) {
                    walkingSideAnimation.timeScale = -3
                    control.previousAction.fadeOut(0.5)
                    walkingSideAnimation.reset().fadeIn(0.5).play()
                    control.animation = "walking_right"
                    control.previousAction = walkingSideAnimation
                }
            } else if (control.animation === "walking_right") {
                control.previousAction.fadeOut(0.5)
                idleAnimation.reset().fadeIn(0.5).play()
                control.animation = "idle"
                control.previousAction = idleAnimation
            }

            if (backward && !flipped) {
                impulse.x -= xChange
                impulse.z += zChange

                if (control.animation !== "walking_backward") {
                    walkingAnimation.timeScale = -3
                    control.previousAction.fadeOut(0.5)
                    walkingAnimation.reset().fadeIn(0.5).play()
                    control.animation = "walking_backward"
                    control.previousAction = walkingAnimation
                }
            } else if (control.animation === "walking_backward") {
                control.previousAction.fadeOut(0.5)
                idleAnimation.reset().fadeIn(0.5).play()
                control.animation = "idle"
                control.previousAction = idleAnimation
            }

            if (leftward && !flipped) {
                torque.y += torqueStrength

                if (control.animation !== "walking_left" && !forward && !backward) {
                    walkingSideAnimation.timeScale = 3
                    control.previousAction.fadeOut(0.5)
                    walkingSideAnimation.reset().fadeIn(0.5).play()
                    control.animation = "walking_left"
                    control.previousAction = walkingSideAnimation
                }
            } else if (control.animation === "walking_left") {
                control.previousAction.fadeOut(0.5)
                idleAnimation.reset().fadeIn(0.5).play()
                control.animation = "idle"
                control.previousAction = idleAnimation
            }
        }

        const currentVelocity = body.current.linvel()
        if (!flipped) {
            const currentSpeed = Math.sqrt(currentVelocity.x ** 2 + currentVelocity.z ** 2)
            const maxSpeed = 1.3
            if (currentSpeed < maxSpeed && (impulse.x !== 0 || impulse.z !== 0)) {
                body.current.applyImpulse(impulse)
            }
            if (torque.y !== 0) body.current.applyTorqueImpulse(torque)
        }

        const maxFallSpeed = -20
        if (currentVelocity.y < maxFallSpeed) {
            // Movement only changes X/Z, so preserve its resulting velocity here.
            const clampedVelocity = body.current.linvel()
            clampedVelocity.y = maxFallSpeed
            body.current.setLinvel(clampedVelocity)
        }

        cameraPosition.set(bodyPosition.x, bodyPosition.y + 10, bodyPosition.z + 12)

        smoothedCameraPosition.lerp(cameraPosition, 5 * delta)
        smoothedCameraTarget.lerp(bodyPosition, 5 * delta)

        state.camera.position.copy(smoothedCameraPosition)
        state.camera.lookAt(smoothedCameraTarget)
    })

    const dino = useGLTF('./Dino/Dino.glb')

    useLayoutEffect(() => {
        dino.scene.traverse(child => {
            if (child.isMesh) child.castShadow = true
        })
    }, [dino.scene])

    const animations = useAnimations(dino.animations, dino.scene)
    const walkingAnimation = animations.actions.walk
    const idleAnimation = animations.actions.idle
    const walkingSideAnimation = animations.actions.side
    const chargeAnimation = animations.actions.charge

    return (
        <RigidBody
            ref={body}
            canSleep={false}
            ccd
            colliders={false}
            restitution={0.6}
            friction={0}  
            linearDamping={6}
            angularDamping={10}
            position={[0, 1, 0]}
            gravityScale={3}
        >
            <primitive object={dino.scene} scale={0.1} />
            <CuboidCollider args={[0.2, 0.2, 0.35]} position={[0, 0.2, -0.15]} castShadow />
            <CuboidCollider args={[0.1, 0.2, 0.15]} position={[0, 0.5, 0.35]} castShadow />
        </RigidBody>
    )
}
