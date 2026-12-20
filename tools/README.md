# Titan Protocol model sources

The six editable Blender scenes share a mechanical frame. The armor, equipment, color and optical assemblies vary by unit. The plates are modeled as hard surfaces. The models are static, with separate subassemblies and no animation rig.

Open a .blend file in Blender 5.1 or later. The camera and studio lights are in the Studio collection. Each file includes a packed texture atlas, a Contact vertex color layer for ambient occlusion and non-destructive bevels. Press F12 to render with Cycles.

## Rebuilding

Run from the portfolio root with Python 3.13 and bpy 5.1.2. These commands replace the named generated assets. Save manual edits separately.

```sh
python3.13 -m venv ../blender
../blender/bin/pip install bpy==5.1.2
for name in atlas spectre nexus fortress ronin echo; do
  ../blender/bin/python tools/forge.py "$name"
done
../blender/bin/python tools/studio.py
```

The generator writes editable scenes to ../sources and compressed GLBs to public/models. The GLBs contain named material slots, mesh UVs, normals and vertex colors. The website binds public/fleet/metal.webp and configures the shaders in src/app/(main)/_components/forge.ts. Use the .blend files for editing or exporting to another renderer.

For the website use npm ci --legacy-peer-deps and npm run dev. Open /services and choose Inspect in 3D. The baked previews under public/scene-8.png through public/scene-13.png provide the static fallback.

The decoder files under public/draco are from Google's Draco project, distributed with Three.js. See public/draco/LICENSE.
