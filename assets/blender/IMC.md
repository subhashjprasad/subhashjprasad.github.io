# IMC market engine

An abstract landmark for the IMC Trading internship: a floating faceted core,
tilted order orbit, three moving quote columns, and an asymmetric angular frame.
Five solid matte colors (navy, petrol, amber, ivory, coral) and broad facets match
the dinosaur and hammer's simple geometric style.

## Assets

- `imc-market-engine.blend`: editable geometry, five looping animation actions,
  studio camera and lights.
- `../../public/models/imc-market-engine.glb`: runtime export, about 205 KB and
  2,860 triangles. Static architecture is joined to reduce draw calls.
- `create_imc.py`: reproducible generation script for Blender 5.2.

Run from the repository root:

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/blender/create_imc.py
```

The export has five eight-second loops: `IMCCoreLoop`, `IMCPacketsLoop`, and
`IMCQuote0Loop` through `IMCQuote2Loop`. The web scene plays these animations with
one animation mixer. Moving elements are decorative; simple fixed colliders
cover the foundation, step, pedestal, and main frame. Blender uses Z-up; the GLB
export uses Y-up.

## Portfolio integration

`src/IMCLandmark.jsx` accepts position and uniform scale from
`src/Level.jsx`. All four monuments share a row at Z = -1.6, ordered IMC,
Stripe, Zip and Verizon. Foundation widths are normalized to 3.6 world units,
with centers spaced 4.4 units apart. Visuals and colliders scale together.
Click the geometry or Explore IMC to open its experience card.

The experience facts live in `src/data/experiences.js` and are shared with the
existing résumé portfolio. The sculptural design is an artistic interpretation,
not a depiction of IMC's internal systems.
