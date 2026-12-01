# Zip document mill

A playful interpretation of the portfolio's AI document-processing work: six
paper sheets on a rotating carousel, a pumping stamp, a floating inbox and a
mint output stack. Orange, apricot, ivory and aubergine match the portfolio's
Zip theme and the world's simple faceted style. The sculpture does not depict
Zip's actual internal architecture.

## Rebuild and validate

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python assets/blender/create_zip.py
node scripts/test-zip.mjs
```

The generator saves `assets/blender/zip-document-mill.blend` and
`public/models/zip-document-mill.glb` relative to the repository root. The
editable Blender file includes studio lighting and a camera; the runtime GLB
contains only the sculpture. Its three eight-second actions are `ZipCarouselLoop`,
`ZipStampLoop` and `ZipInboxLoop`.

The export is 203 KB, 2,552 triangles and 13 mesh primitives. Each assembly is
joined by material, and one animation mixer plays all actions. No image textures
or animated physics bodies are needed.

## Website

`src/ZipLandmark.jsx` accepts position and uniform scale from
`src/Level.jsx`. All four monuments share a row at Z = -1.6, ordered IMC,
Stripe, Zip and Verizon. Foundation widths are normalized to 3.6 world units,
with centers spaced 4.4 units apart. Visuals and colliders scale together.
Click the geometry or Explore Zip to open its experience card.

Click the geometry or Explore Zip to open the orange-and-cream experience card.
The native dialog supports Escape and close/return buttons; player input is
disabled while reading. Facts come from the existing portfolio and are shared
through `src/data/experiences.js`.
