# Swinging hammer

`swinging-hammer.blend` is the editable source, with separate `HammerSupport` and
`HammerRotor` objects. `HammerSpin` is a linear, looping 360-degree rotation over
72 frames at 30 FPS (2.4 seconds). Geometry uses broad single-step bevels, flat
faces, and four solid nonmetallic materials to fit the dinosaur's simple style.

Rebuild with Blender 5.2:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/blender/create_hammer.py
```

The script saves this `.blend`, exports `public/models/swinging-hammer.glb`, and
renders a studio preview to `/tmp/swinging-hammer-preview.png`.

## Game integration

`src/SwingingHammer.jsx` mounts the asset to the left of the spawn point. Rapier
drives the rotor and colliders together at a fixed physics timestep; the GLB
animation is not played on top of the physics rotation. The head has one box
collider including the end caps; the handle, axle, posts, feet, and base also
have simple box colliders.

`src/hammerPhysics.js` holds the dimensions, revolution period, and impact logic.
A head impact gets a mass-scaled launch assist after 120 ms, allowing the
physical strike to move the dinosaur clear of the descending head first.
A per-body cooldown prevents its two colliders awarding two kicks at once.
The player uses continuous collision detection and respawns upright below y=-8.

If the Blender geometry changes, update the corresponding collider dimensions.
Verify the physical impacts with `node scripts/test-hammer.mjs` and run the Vite
build. Then inspect the asset and movement in the browser.
