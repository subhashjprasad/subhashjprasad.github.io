import { useEffect, useMemo, useState } from 'react'
import { Html, useAnimations, useCursor, useGLTF } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { zipExperience } from './data/experiences.js'

export default function ZipLandmark({ position = [0, 0, 0], scale = 1, onSelect }) {
    const asset = useGLTF('./models/zip-document-mill.glb')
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
        onSelect?.(zipExperience)
    }
    return <group position={position} scale={scale}>
        <RigidBody type="fixed" colliders={false} friction={0.7}>
            <primitive object={scene} dispose={null} onClick={select}
                onPointerOver={event => { event.stopPropagation(); setHovered(true) }}
                onPointerOut={() => setHovered(false)} />
            <CuboidCollider args={[2.2, 0.15, 1.75]} position={[0, 0.15, 0]} />
            <CuboidCollider args={[2.1, 0.13, 1.65]} position={[0, 0.43, 0]} />
            <CuboidCollider args={[1.2, 0.13, 0.225]} position={[0, 0.13, 1.9]} />
            <CuboidCollider args={[0.25, 1.05, 0.35]} position={[-1.55, 1.6, -0.55]} />
            <CuboidCollider args={[0.25, 1.05, 0.35]} position={[1.55, 1.6, -0.55]} />
            <CuboidCollider args={[1.825, 0.24, 0.36]} position={[0, 2.98, -0.55]} rotation={[0, 0, Math.PI / 20]} />
            <CuboidCollider args={[0.55, 0.11, 0.4]} position={[1.25, 0.69, 0.9]} />
            <CuboidCollider args={[0.475, 0.1, 0.4]} position={[-1.3, 0.68, 0.95]} />
        </RigidBody>
        <Html position={[0, 0.85, 2.2]} center distanceFactor={9} zIndexRange={[10, 0]}>
            <button className="landmark-label landmark-label--zip" onClick={select} aria-label="Explore Zip experience">
                <span className="landmark-label-dot" /> Explore Zip <span aria-hidden="true">↗</span>
            </button>
        </Html>
    </group>
}
