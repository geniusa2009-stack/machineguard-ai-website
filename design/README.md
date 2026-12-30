# MachineGuard engineering scene
The motor/pump assembly is original parametric geometry authored in Blender 4.3.2, not an AI image or a third-party manufacturer model. It is an illustrative assembly, not an engineering manufacturing drawing.
- `machine-source.blend`: editable assembled scene, lights and camera.
- `build_machine.py`: regenerates the model, five views, and animated glTF from scratch.
- `render_views.py`: renders five views directly from the editable source file.
- `../assets/machine/machine.glb`: actual animated 3D model, loaded only on user request.
- `../assets/machine/*.webp`: Cycles studio renders, compressed for web delivery.
Run from the repository root:
```bash
blender -b -P design/build_machine.py -- assets/machine
blender -b design/machine-source.blend -P design/render_views.py -- assets/machine
for p in assets/machine/*.png; do magick "$p" -strip -quality 87 "${p%.png}.webp"; done
```
The monitoring data and equipment model are illustrative, not an actual equipment integration.
