// Keep these dimensions aligned with assets/blender/create_hammer.py.
export const HAMMER = {
    pivotHeight: 3.1,
    radius: 2.3,
    period: 2.4,
    headHalfExtents: [0.835, 0.42, 0.47],
    hitCooldown: 0.8,
    launchDelay: 0.12,
}

export function hammerRotation(angle, target) {
    target.x = Math.sin(angle / 2)
    target.y = 0
    target.z = 0
    target.w = Math.cos(angle / 2)
    return target
}

export function launchFromHammer(body, angle) {
    // A little arcade kick supplements the moving collider. Scale by mass so
    // the launch stays consistent if the dinosaur's colliders change later.
    const mass = body.mass()
    const upwardSpeed = 12 + Math.max(0, Math.sin(angle)) * 3
    body.applyImpulse({
        x: 0,
        y: mass * Math.max(0, upwardSpeed - body.linvel().y),
        z: mass * -Math.cos(angle) * 6,
    }, true)
}

export function createHammerImpacts() {
    const lastHits = new Map()
    const pending = new Map()
    return {
        hit(body, angle, time) {
            if (!body?.isDynamic()) return false
            const previous = lastHits.get(body.handle) ?? -Infinity
            if (time - previous < HAMMER.hitCooldown) return false
            lastHits.set(body.handle, time)
            pending.set(body.handle, { body, angle, at: time + HAMMER.launchDelay })
            return true
        },
        step(time) {
            for (const [handle, launch] of pending) {
                if (time < launch.at) continue
                // Let the physical strike push the character clear before the
                // upward kick, so the descending head cannot pin it to the floor.
                if (launch.body.isValid()) launchFromHammer(launch.body, launch.angle)
                pending.delete(handle)
            }
            for (const [handle, lastHit] of lastHits) {
                if (time - lastHit >= HAMMER.hitCooldown) lastHits.delete(handle)
            }
        },
    }
}
