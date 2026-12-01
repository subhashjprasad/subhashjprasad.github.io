import { useEffect, useMemo, useState } from 'react'
import { Html, useAnimations, useCursor, useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { imcExperience } from './data/experiences.js'

export default function IMCLandmark({ position = [0, 0, 0], scale = 1, onSelect }) {
    const asset = useGLTF('./models/imc-market-engine.glb')
    const scene = useMemo(() => {
        const clone = asset.scene.clone(true)
        clone.traverse(child => {
            if (child.isMesh) {
                child.castShadow = true
                child.receiveShadow = true
            }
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
        onSelect?.(imcExperience)
    }

    return <group position={position} scale={scale}>
        <RigidBody type="fixed" colliders={false} friction={0.7}>
            <primitive object={scene} dispose={null} onClick={select}
                onPointerOver={event => { event.stopPropagation(); setHovered(true) }}
                onPointerOut={() => setHovered(false)} />
            <CuboidCollider args={[2.4, 0.16, 1.8]} position={[0, 0.16, 0]} />
            <CuboidCollider args={[2.15, 0.14, 1.55]} position={[0, 0.46, 0]} />
            <CuboidCollider args={[1.25, 0.14, 0.275]} position={[0, 0.14, 1.95]} />
            <CuboidCollider args={[0.35, 0.275, 0.35]} position={[-0.25, 0.85, -0.1]} />
            <CuboidCollider args={[0.115, 1.325, 0.115]} position={[-1.75, 1.875, -0.75]} />
            <CuboidCollider args={[1.225, 0.115, 0.115]} position={[0.325, 3.95, -0.75]} />
            <CuboidCollider args={[0.115, 0.425, 0.115]} position={[1.9, 3.075, -0.75]} />
        </RigidBody>
        <Html position={[-0.45, 0.85, 2.3]} center distanceFactor={9} zIndexRange={[10, 0]}>
            <button className="landmark-label" onClick={select} aria-label="Explore IMC Trading experience">
                <span className="landmark-label-dot" /> Explore IMC Trading <span aria-hidden="true">↗</span>
            </button>
        </Html>
    </group>
}
