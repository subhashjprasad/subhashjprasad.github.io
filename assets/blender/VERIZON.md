# Verizon network observatory

A red, graphite and white landmark inspired by the portfolio's network topology
visualization work. A three-sided antenna rotates above a suspended graph of
faceted endpoints. Three packets follow closed routes along its edges, while a
diagnostic console sweeps below. This is an artistic interpretation, not a
depiction of Verizon's internal infrastructure.

## Rebuild and validate

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/blender/create_verizon.py
node scripts/test-verizon.mjs
```

The generator saves `assets/blender/verizon-network-observatory.blend` and
`public/models/verizon-network-observatory.glb` relative to the repository root.
The Blender file contains editable geometry, actions and studio lighting; the
runtime export excludes the studio camera and lights.

Five eight-second loops animate `VerizonAntenna`, `VerizonSweep` and
`VerizonPacket0` through `VerizonPacket2`. Assemblies are joined by material:
the GLB is 154 KB, 1,876 triangles and 10 mesh primitives. One animation mixer
plays all clips; no textures or moving physics bodies are required.

## Portfolio integration

`src/VerizonLandmark.jsx` accepts position and uniform scale from
`src/Level.jsx`. All four monuments share a row at Z = -1.6, ordered IMC,
Stripe, Zip and Verizon. Foundation widths are normalized to 3.6 world units,
with centers spaced 4.4 units apart. Visuals and colliders scale together.
Click the geometry or Explore Verizon to open its experience card.

Click the structure or Explore Verizon to open its red-and-white experience
card. Escape and the close/return buttons dismiss it. Player input pauses while
reading. Facts are shared with the résumé through `src/data/experiences.js`.
