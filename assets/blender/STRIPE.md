# Stripe connection engine

A faceted infrastructure sculpture in violet, lavender, porcelain, indigo and
cyan. Two slanted portals carry four circulating packets around a rotating stack
of routing tiles. Two floating endpoint blocks suggest ready connections.
This is an artistic interpretation of the portfolio's core infrastructure work,
not a diagram of Stripe's internal systems.

## Rebuild

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/blender/create_stripe.py
node scripts/test-stripe.mjs
```

The script saves `stripe-connection-engine.blend` with editable geometry,
animation actions and studio lighting, plus `public/models/stripe-connection-engine.glb`
relative to the repository root. Runtime export excludes studio lights and camera.

The GLB is 182 KB, 2,284 triangles and 13 mesh primitives. Static geometry is
joined by material; all seven eight-second loops use one Three.js animation mixer.
No textures, per-frame React updates or moving physics bodies are required.

## Scene integration

`src/StripeLandmark.jsx` accepts position and uniform scale from
`src/Level.jsx`. All four monuments share a row at Z = -1.6, ordered IMC,
Stripe, Zip and Verizon. Foundation widths are normalized to 3.6 world units,
with centers spaced 4.4 units apart. Visuals and colliders scale together.
Click the geometry or Explore Stripe to open its experience card.

Click the sculpture or Explore Stripe to open its purple experience card.
Escape, close and Back to exploring dismiss it. Player input pauses while the
card is open. Experience facts are shared with the résumé through
`src/data/experiences.js`. The camera sits farther back to frame the growing
collection of landmarks.
