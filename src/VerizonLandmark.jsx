import { useEffect, useMemo, useState } from 'react'
import { Html, useAnimations, useCursor, useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { verizonExperience } from './data/experiences.js'

export default function VerizonLandmark({ position = [0, 0, 0], scale = 1, onSelect }) {
    const asset = useGLTF('./models/verizon-network-observatory.glb')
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
        onSelect?.(verizonExperience)
    }
    return <group position={position} scale={scale}>
        <RigidBody type="fixed" colliders={false} friction={0.7}>
            <primitive object={scene} dispose={null} onClick={select}
                onPointerOver={event => { event.stopPropagation(); setHovered(true) }}
                onPointerOut={() => setHovered(false)} />
            <CuboidCollider args={[2.2, 0.15, 1.75]} position={[0, 0.15, 0]} />
            <CuboidCollider args={[2.1, 0.13, 1.65]} position={[0, 0.43, 0]} />
            <CuboidCollider args={[1.2, 0.13, 0.225]} position={[0, 0.13, 1.9]} />
            <CuboidCollider args={[0.35, 0.2, 0.35]} position={[-1.4, 0.75, -0.55]} />
            <CuboidCollider args={[0.11, 1.325, 0.11]} position={[-1.4, 2.125, -0.55]} />
            <CuboidCollider args={[0.53, 0.13, 0.53]} position={[-0.9, 0.69, 0.85]} />
            <CuboidCollider args={[0.325, 0.08, 0.325]} position={[0.6, 0.64, -0.85]} />
        </RigidBody>
        <Html position={[0, 0.85, 2.2]} center distanceFactor={9} zIndexRange={[10, 0]}>
            <button className="landmark-label landmark-label--verizon" onClick={select} aria-label="Explore Verizon experience">
                <span className="landmark-label-dot" /> Explore Verizon <span aria-hidden="true">↗</span>
            </button>
        </Html>
    </group>
}
