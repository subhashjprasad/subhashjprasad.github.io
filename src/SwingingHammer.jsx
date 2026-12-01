import { useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody, useBeforePhysicsStep } from '@react-three/rapier'
import { HAMMER, hammerRotation, createHammerImpacts } from './hammerPhysics.js'

export default function SwingingHammer({ position = [-4, 0, 1] }) {
    const body = useRef()
    const angle = useRef(0)
    const elapsed = useRef(0)
    const impacts = useMemo(createHammerImpacts, [])
    const rotation = useRef({ x: 0, y: 0, z: 0, w: 1 })
    const { nodes } = useGLTF('./models/swinging-hammer.glb')
    const [support, rotor] = useMemo(() => {
        const support = nodes.HammerSupport.clone(true)
        const rotor = nodes.HammerRotor.clone(true)
        rotor.position.set(0, 0, 0)
        rotor.quaternion.identity()
        for (const object of [support, rotor]) {
            object.traverse(child => {
                if (child.isMesh) {
                    child.castShadow = true
                    child.receiveShadow = true
                }
            })
        }
        return [support, rotor]
    }, [nodes])

    useBeforePhysicsStep(world => {
        if (!body.current) return
        elapsed.current += world.timestep
        impacts.step(elapsed.current)
        angle.current = (angle.current + world.timestep * Math.PI * 2 / HAMMER.period) % (Math.PI * 2)
        body.current.setNextKinematicRotation(hammerRotation(angle.current, rotation.current))
    })

    const onHeadHit = ({ other }) => {
        // The dinosaur has two colliders: award just one kick per impact.
        impacts.hit(other.rigidBody, angle.current, elapsed.current)
    }

    return <group position={position}>
        <RigidBody type="fixed" colliders={false} friction={0.6}>
            <primitive object={support} dispose={null} />
            <CuboidCollider args={[1.55, 0.12, 0.7]} position={[0, 0.12, 0]} />
            {[-1.15, 1.15].map(x => <group key={x}>
                <CuboidCollider args={[0.15, 1.56, 0.2]} position={[x, 1.68, 0]} />
                <CuboidCollider args={[0.25, 0.15, 0.425]} position={[x, 0.36, 0]} />
            </group>)}
            <CuboidCollider args={[1.4, 0.16, 0.16]} position={[0, HAMMER.pivotHeight, 0]} />
        </RigidBody>
        <RigidBody ref={body} type="kinematicPosition" colliders={false}
            position={[0, HAMMER.pivotHeight, 0]} friction={0.2} restitution={0.5}>
            {/* Physics drives the visible rotor and colliders together. */}
            <primitive object={rotor} dispose={null} />
            <CuboidCollider args={[0.25, 0.3, 0.3]} />
            <CuboidCollider args={[0.12, 1.15, 0.14]} position={[0, -1.15, 0]} />
            <CuboidCollider args={HAMMER.headHalfExtents} position={[0, -HAMMER.radius, 0]}
                onCollisionEnter={onHeadHit} />
        </RigidBody>
    </group>
}
