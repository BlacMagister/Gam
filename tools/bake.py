"""Bake a striated height field to tangent normals and cavity AO; sculpt specimen LODs."""
import bpy as b, math as m, os
b.ops.wm.read_factory_settings(use_empty=True)
root=os.path.abspath('public')
N=128
def h(x,y):
    return m.sin(2*m.pi*12*x/N+2*m.cos(y*2*m.pi/N))*.22+.09*m.sin(2*m.pi*(y*9+x*5)/N)
for name in ['normal','ao']:
    im=b.data.images.new(name,N,N)
    im.colorspace_settings.name='Non-Color'
    pixels=[]
    for j in range(N):
        for i in range(N):
            dx,dy=h(i-1,j)-h(i+1,j),h(i,j-1)-h(i,j+1)
            nz=1/m.sqrt(1+dx*dx+dy*dy)
            pixels.extend([.5+.5*nz*dx,.5+.5*nz*dy,.5+.5*nz,1] if name=='normal' else [.78+h(i,j)*.6]*3+[1])
    im.pixels=pixels
    im.filepath_raw=root+'/'+name+'.png'
    im.file_format='PNG'
    im.save()
mat=b.data.materials.new('wet')
mat.use_nodes=True
nodes=mat.node_tree.nodes
link=mat.node_tree.links.new
vc=nodes.new('ShaderNodeVertexColor')
vc.layer_name='Color'
link(vc.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
tex=nodes.new('ShaderNodeTexImage')
tex.image=b.data.images['normal']
nm=nodes.new('ShaderNodeNormalMap')
link(tex.outputs[0],nm.inputs['Color'])
link(nm.outputs[0],nodes['Principled BSDF'].inputs['Normal'])
for name in ['Muscle','Heart','Liver','Lung','Gut','Bone']:
    b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20)
    o=b.context.object
    o.name=name
    c=o.data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    for v in o.data.vertices:
        x,y,z=v.co
        r=.42+.018*m.sin(19*x+4*y)*m.cos(z*7)
        if name=='Bone':r=.18+.32*abs(y)**4
        if name=='Gut':r+=.075*m.cos(y*15)
        if name=='Liver':y*=.65+.21*x
        if name=='Muscle':x*=.8
        if name in ('Heart','Lung'):
            y-=.33*m.exp(-x*x*13)*max(0,y)
            x*=1+.3*y if name=='Heart' else .8
        v.co=(x*r,y*.46,z*r*.72)
        shade=.65+.32*m.cos(x*16+y*7)
        c.data[v.index].color=(1,shade,shade,1)
    o.data.materials.append(mat)
b.ops.export_scene.gltf(filepath=root+'/raw.glb',export_format='GLB')
