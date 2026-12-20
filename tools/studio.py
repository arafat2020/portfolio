"""Run after forge.py to light and package the six editable Blender files."""
import bpy
from pathlib import Path
from mathutils import Vector
bpy.context.preferences.filepaths.save_version=0
folder=Path(__file__).resolve().parents[2]/'sources'
for path in sorted(folder.glob('*.blend')):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    scene=bpy.context.scene
    assert len([o for o in scene.objects if o.type=='MESH'])==9
    assert any(tex.packed_file for tex in bpy.data.images)
    if 'Studio' in bpy.data.collections:continue
    scene.world=bpy.data.worlds.new('Dry dock')
    scene.world.color=(.019,.036,.052)
    scene.render.engine='CYCLES'
    scene.cycles.samples=48
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1800
    scene.render.resolution_y=1800
    scene.render.resolution_percentage=100
    studio=bpy.data.collections.new('Studio');scene.collection.children.link(studio)
    def aim(o,xyz,target):
        o.location=xyz
        o.rotation_euler=(Vector(target)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
        studio.objects.link(o)
    for label,pos,size,watts,tint in [
        ('Skylight',(-3,-4,6),4,570,(.77,.86,1)),
        ('Rim',(2,3,4),3,1200,(.55,.78,1)),
        ('Gantry',(-5,1,-1),2,410,(1,.52,.24)),
        ('Fill',(4,-3,1),3,150,(.61,.77,1))]:
        light=bpy.data.lights.new(label,'AREA');light.energy=watts;light.size=size;light.color=tint
        aim(bpy.data.objects.new(label,light),pos,(0,0,0))
    data=bpy.data.cameras.new('Fleet camera');data.lens=49
    scene.camera=bpy.data.objects.new('Fleet camera',data)
    aim(scene.camera,(-4.1,-8.1,-1.27),(0,0,0))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.region_3d.view_perspective='CAMERA'
                area.spaces.active.overlay.show_overlays=False
                area.spaces.active.shading.color_type='MATERIAL'
    for mat in bpy.data.materials:
        if not mat.node_tree:continue
        nt=mat.node_tree
        mix=next((node for node in nt.nodes if node.type=='MIX_RGB'),None)
        if not mix: continue
        ao=nt.nodes.new('ShaderNodeVertexColor');ao.layer_name='Contact';ao.location=(-450,410)
        tint=nt.nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=1;tint.location=(-180,260)
        nt.links.new(mix.outputs[0],tint.inputs[1]);nt.links.new(ao.outputs['Color'],tint.inputs[2])
        nt.links.new(tint.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(path))
    assert bpy.context.scene.camera and any(i.packed_file for i in bpy.data.images)
    print('Validated',path.name,flush=True)
