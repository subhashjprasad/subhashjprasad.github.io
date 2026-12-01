import { useEffect, useMemo, useState } from 'react'
import { Html, useAnimations, useCursor, useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { stripeExperience } from './data/experiences.js'

export default function StripeLandmark({ position = [0, 0, 0], scale = 1, onSelect }) {
    const asset = useGLTF('./models/stripe-connection-engine.glb')
    const scene = useMemo(() => {
        const clone = asset.scene.clone(true)
        clone.traverse(child => {
            if (child.isMesh) { child.castShadow = true; child.receiveShadow = true }
        })
        return clone
    }, [asset.scene])
    const { actions } = useAnimations(asset.animations, scene)
    const [hovered, setHovered] = useState(false)
    useCursor(hovered)
    useEffect(() => {
        const clips = Object.values(actions)
        clips.forEach(action => action.reset().play())
        return () => clips.forEach(action => action.stop())
    }, [actions])
    const select = event => {
        event.stopPropagation()
        setHovered(false)
        onSelect?.(stripeExperience)
    }
    return <group position={position} scale={scale}>
        <RigidBody type="fixed" colliders={false} friction={0.7}>
            <primitive object={scene} dispose={null} onClick={select}
                onPointerOver={event => { event.stopPropagation(); setHovered(true) }}
                onPointerOut={() => setHovered(false)} />
            <CuboidCollider args={[2.2, 0.15, 1.65]} position={[0, 0.15, 0]} />
            <CuboidCollider args={[2.1, 0.13, 1.55]} position={[0, 0.43, 0]} />
            <CuboidCollider args={[1.2, 0.13, 0.2]} position={[0, 0.13, 1.77]} />
            <CuboidCollider args={[1.125, 0.18, 0.25]} position={[-0.3, 0.74, -0.48]} />
            <CuboidCollider args={[1.125, 0.18, 0.25]} position={[-0.65, 0.74, 0.35]} />
            <CuboidCollider args={[0.25, 0.25, 0.25]} position={[-1.55, 0.8, 0.87]} />
            <CuboidCollider args={[0.25, 0.25, 0.25]} position={[1.55, 0.8, 0.87]} />
        </RigidBody>
        <Html position={[0, 0.85, 2.12]} center distanceFactor={9} zIndexRange={[10, 0]}>
            <button className="landmark-label landmark-label--stripe" onClick={select}
                aria-label="Explore Stripe experience">
                <span className="landmark-label-dot" /> Explore Stripe <span aria-hidden="true">↗</span>
            </button>
        </Html>
    </group>
}
