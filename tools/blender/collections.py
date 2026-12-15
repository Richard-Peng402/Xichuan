"""Build a compact, editable catalogue from the baked meshes supplied by collections.mjs."""
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(sys.argv[sys.argv.index('--') + 1])
DOC = json.loads((ROOT / 'scene.json').read_text(encoding='utf-8'))
TITLE = DOC['theme'] + '建筑集'
LABELS = {'buildings': '建筑', 'public': '场地', 'plants': '树木', 'glass': '玻璃', 'cars': '车辆'}
COLOR_NAME = '建筑色'
MESH_CACHE = {}
COUNTS = {'lots': len(DOC['lots']), 'triangles': 0, 'quads': 0, 'vertices': 0, 'surfaces': 0}


def collection(parent, title):
    child = bpy.data.collections.new(title)
    parent.children.link(child)
    return child


def put(group, name, data, location, parent=None):
    obj = bpy.data.objects.new(name, data)
    group.objects.link(obj)
    obj.parent = parent
    obj.location = location
    if data is None:
        obj.empty_display_type = 'PLAIN_AXES'
        obj.empty_display_size = .18
    return obj


def point(x, y, z):
    return x, -z, y


def colors(mesh, rgba):
    attr = mesh.color_attributes.new(name=COLOR_NAME, type='BYTE_COLOR', domain='CORNER')
    if isinstance(rgba, tuple):
        rgba = np.tile(rgba, (len(mesh.loops), 1))
    attr.data.foreach_set('color', np.ascontiguousarray(rgba, dtype='f4').ravel())
    mesh.color_attributes.active_color_index = 0
    mesh.color_attributes.render_color_index = 0
    mesh.materials.append(FINISH)


def read_mesh(index, title):
    if index in MESH_CACHE:
        return MESH_CACHE[index]
    info = DOC['meshes'][index]
    nv = info['count']
    data = (ROOT / info['file']).read_bytes()
    xyz = np.frombuffer(data, '<f4', count=3*nv).reshape((-1, 3))[:, [0, 2, 1]].copy()
    xyz[:, 1] *= -1
    rgba = np.frombuffer(data, 'u1', count=4*nv, offset=12*nv).reshape((-1, 4))
    ix = np.frombuffer(data, '<u4', count=info['triangles']*3, offset=16*nv).reshape((-1, 3))
    smooth = np.frombuffer(data, '?', offset=16*nv+12*len(ix))
    assert len(ix) == info['triangles'] and np.isfinite(xyz).all()
    COUNTS['triangles'] += len(ix)

    # Weld identical coordinates without discarding face-corner colours.
    # Keep the original vertex order so the file also compresses well.
    _, first, inv = np.unique(xyz.view('V12').ravel(), return_index=True, return_inverse=True)
    order = np.argsort(first)
    inverse = np.empty(len(order), dtype='i4')
    inverse[order] = np.arange(len(order), dtype='i4')
    welded = inverse[inv.ravel()]
    xyz = np.ascontiguousarray(xyz[first[order]])
    ordered = np.sort(welded[ix], axis=1)
    ok = (ordered[:, 0] != ordered[:, 1]) & (ordered[:, 1] != ordered[:, 2])
    _, take = np.unique(ordered[ok].view('V12').ravel(), return_index=True)
    take = np.sort(take)
    ix, smooth = ix[ok][take], smooth[ok][take]

    # Recover authored planar quads, never crossing a source seam. Curved
    # roofing, chamfers and staggered street plantings keep their triangles.
    matched = np.flatnonzero((ix[1:, 0] == ix[:-1, 0]) & (ix[1:, 1] == ix[:-1, 2]))
    if len(matched):
        A, B, C = xyz[welded[ix[matched]]].transpose((1, 0, 2))
        D = xyz[welded[ix[matched+1, 2]]]
        n, m = np.cross(B-A, C-A), np.cross(C-A, D-A)
        dot = np.einsum('ij,ij->i', n, m)
        limit = .999997 * np.linalg.norm(n, axis=1) * np.linalg.norm(m, axis=1)
        matched = matched[dot > limit]
        matched = matched[np.diff(np.r_[-2, matched]) > 1]
    # Neighbouring blocks can have one coincident panel with opposite
    # diagonals. Detect these after joining, once the four corners match.
    quads = np.column_stack([ix[matched], ix[matched+1, 2]])
    signatures = np.sort(welded[quads], axis=1).view('V16').ravel()
    _, first_quads = np.unique(signatures, return_index=True)
    repeated = np.delete(matched, first_quads)
    used = np.ones(ix.size, dtype=bool)
    used[matched*3+3] = False
    used[matched*3+4] = False
    sizes = np.full(len(ix), 3, dtype='i4')
    sizes[matched], sizes[matched+1] = 4, 0
    if len(repeated):
        used[repeated[:, None]*3 + np.arange(6)] = False
        sizes[repeated] = 0
    corners = ix.ravel()[used]
    offsets = np.cumsum(sizes[sizes > 0], dtype='i4')
    starts = np.roll(offsets, 1)
    starts[0] = 0
    assert offsets[-1] == len(corners)

    mesh = bpy.data.meshes.new(title)
    mesh.vertices.add(len(xyz))
    mesh.vertices.foreach_set('co', xyz.ravel())
    mesh.loops.add(len(corners))
    mesh.loops.foreach_set('vertex_index', welded[corners])
    mesh.polygons.add(len(starts))
    mesh.polygons.foreach_set('loop_start', starts)
    mesh.polygons.foreach_set('use_smooth', smooth[sizes > 0])
    mesh.update(calc_edges=True)
    colors(mesh, rgba[corners].astype('f4') / 255)
    assert not mesh.validate(verbose=True, clean_customdata=False), title
    mesh.update()
    COUNTS['vertices'] += len(xyz)
    COUNTS['surfaces'] += len(starts)
    COUNTS['quads'] += len(first_quads)
    MESH_CACHE[index] = mesh
    return mesh


def load_font():
    paths = ['/System/Library/Fonts/STHeiti Light.ttc', '/System/Library/Fonts/PingFang.ttc',
             '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 'C:/Windows/Fonts/msyh.ttc']
    for path in paths:
        if Path(path).is_file():
            return bpy.data.fonts.load(path)
    return None


def text_mesh(content):
    if content in TEXTS:
        return TEXTS[content]
    curve = bpy.data.curves.new('题签', 'FONT')
    curve.body, curve.font = content, FONT
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.resolution_u = 2
    # Freeze outlines, leaving no external font, image or script dependency.
    source = put(ANNOTATIONS, '字样', curve, (0, 0, 0))
    deps = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(source.evaluated_get(deps), depsgraph=deps)
    mesh.name = content
    bpy.data.objects.remove(source, do_unlink=True)
    bpy.data.curves.remove(curve)
    assert len(mesh.polygons) > 0, content
    colors(mesh, (1, .902, .669, 1))
    vertices = np.empty((len(mesh.vertices), 3), dtype='f4')
    mesh.vertices.foreach_get('co', vertices.ravel())
    minimum, maximum = vertices.min(axis=0), vertices.max(axis=0)
    vertices -= (minimum + maximum) / 2
    mesh.vertices.foreach_set('co', vertices.ravel())
    mesh.update()
    TEXTS[content] = (mesh, *(maximum - minimum)[:2])
    return TEXTS[content]


def inscription(group, text, location, w, h, tilt, yaw=0, parent=None):
    if not FONT:
        label = put(group, text, None, location, parent)
        label.show_name = True
        return label
    data, width, height = text_mesh(text)
    label = put(group, text, data, location, parent)
    label.rotation_euler = (tilt, 0, yaw)
    scale = min(w / width, h / height)
    label.scale = (scale, scale, scale)
    return label


def title_card(lot, x, y):
    width = max(24, min(lot['w']*.96, 37))
    line = lot['code'] + '   ' + lot['name'] + '   /   ' + lot['purpose']
    origin = (x, y - lot['d'] / 2 - 3.38, 1.48)
    board = put(ANNOTATIONS, lot['code']+' · 展签', CARD, origin)
    board.scale = (width, 3.46, 1)
    board.rotation_euler.x = .712
    pos = (origin[0], origin[1]-.033, origin[2]+.039)
    label = inscription(ANNOTATIONS, line, pos, width-1.673, 2.141, .712)
    return board, label


def model(lot, x, y):
    code, desc = lot['code'], lot['family']
    title = code + ' · ' + lot['name'] + ' · ' + lot['purpose']
    if desc not in FAMILIES:
        FAMILIES[desc] = collection(LIBRARY, '%02d · '%(lot['group']+1) + desc)
    group = collection(FAMILIES[desc], title)
    group.instance_offset = (x, y, 0)
    group.asset_mark()
    group.asset_data.description = desc + ' / ' + lot['name'] + ' / ' + lot['purpose']
    for tag in [DOC['theme'], desc, lot['purpose']]:
        group.asset_data.tags.new(tag)
    root = put(group, title, None, (x, y, 0))
    root['建筑编号'] = lot['id']
    root['用途'] = lot['purpose']
    root['系列'] = desc
    root['地块宽深（米）'] = [lot['w'], lot['d']]
    root['几何版本'] = lot['bake']
    if lot['type'] in ('villa', 'residence', 'shop', 'office'):
        root['层数'] = lot['floors']
    for part in lot['parts']:
        name = code+' · '+LABELS.get(part['layer'], part['layer'])
        idx = part['mesh']
        data = read_mesh(idx, name)
        for t in part['poses']:
            obj = put(group, name, data, point(t['x'], t['y'], t['z']), root)
            obj.scale = (t['s'],)*3
            obj.rotation_euler.z = t['ry']
            for plate in DOC['meshes'][idx]['plates']:
                caption = lot['name'] if plate['role'] == 'shop' else plate['text']
                angle = plate['heading']
                pos = point(plate['x']+.012*math.sin(angle), plate['y'], plate['z']+.012*math.cos(angle))
                inscription(group, caption, pos, plate['w']*.9, plate['h']*.87, math.pi/2, angle, obj)
    return list(group.objects) + list(title_card(lot, x, y))

def bounds(objects):
    return [ob.matrix_world @ Vector(p) for ob in objects if ob.type == 'MESH' for p in ob.bound_box]


def frame(label, number, pts, eye, margin=1.115):
    # Fit each view to its actual footprint. Depth clipping excludes nearby
    # models from the close views even with a tall spire in the same row.
    lens = bpy.data.cameras.new(label)
    lens.type = 'ORTHO'
    rot = (-Vector(eye)).to_track_quat('-Z', 'Y')
    local = np.array([rot.inverted() @ p for p in pts])
    low, high = local.min(axis=0), local.max(axis=0)
    dx, dy, dz = high - low
    distance = max(98, dz*.5+27)
    scale = max(dx, dy * SCENE.render.resolution_x / SCENE.render.resolution_y)
    lens.ortho_scale = scale * margin
    lens.clip_start, lens.clip_end = max(.1, distance-dz*.5-3), distance+dz*.5+3
    eye = rot @ (Vector((low+high)*.5) + Vector((0, 0, distance)))
    camera = put(CAMERAS, label, lens, eye)
    camera.rotation_euler = rot.to_euler()
    camera.hide_set(True)
    SCENE.timeline_markers.new(label, frame=number).camera = camera
    return camera


def closeup_angles(clusters):
    # Keep pitched roofs and tall towers isolated in each close-up. Project
    # all neighbouring bounds through the same camera volume used by frame.
    aspect = SCENE.render.resolution_x / SCENE.render.resolution_y
    angles = [None] * len(clusters)
    for yaw in [.584, .463, .33, .21]:
        eye = (yaw, -1, .816)
        basis = np.array((-Vector(eye)).to_track_quat('-Z', 'Y').to_matrix())
        boxes = [np.array(cluster) @ basis for cluster in clusters]
        lo = np.array([p.min(axis=0) for p in boxes])
        hi = np.array([p.max(axis=0) for p in boxes])
        for i, (l, h) in enumerate(zip(lo, hi)):
            if angles[i] is not None:
                continue
            dx, dy, dz = h-l
            half = max(dx, dy*aspect)*.5*1.115
            radius = np.array([half, half/aspect, dz*.5+3.01])
            centre = (h+l)*.5
            overlap = np.all((lo < centre+radius) & (hi > centre-radius), axis=1)
            if overlap.sum() == 1:
                angles[i] = eye
    assert all(angles), 'Need more clearance around a close-up camera'
    return angles


def lighting():
    world = bpy.data.worlds.new('柔和天光')
    world.use_nodes = True
    bg = world.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (.667, .782, .827, 1)
    bg.inputs[1].default_value = .891
    SCENE.world = world
    sun = bpy.data.lights.new('日照', 'SUN')
    sun.energy, sun.angle = 2.155, .202
    sun.color = (1, .863, .73)
    obj = put(CAMERAS, '日照', sun, (12, -52, 173))
    obj.rotation_euler = Vector((.374, .712, -.942)).to_track_quat('-Z', 'Y').to_euler()
    obj.hide_set(True)
    SCENE.view_settings.view_transform = 'Standard'
    SCENE.render.engine = 'CYCLES'
    SCENE.cycles.samples = 12
    SCENE.cycles.use_denoising = True
    SCENE.render.resolution_x = 2100
    SCENE.render.resolution_y = 1440
    SCENE.render.resolution_percentage = 100
    SCENE.render.image_settings.file_format = 'PNG'
    SCENE.render.filepath = '//预览/' + TITLE


def setup_views():
    for area in bpy.context.screen.areas:
        if area.type != 'VIEW_3D':
            continue
        space = area.spaces.active
        space.clip_start, space.clip_end = .1, 5000
        space.shading.type = 'SOLID'
        space.shading.color_type = 'VERTEX'
        space.shading.light = 'STUDIO'
        space.shading.background_type = 'VIEWPORT'
        space.shading.background_color = (.162, .194, .204)
        space.shading.show_cavity = True
        space.overlay.show_floor = False
        space.overlay.show_axis_x = False
        space.overlay.show_axis_y = False
        space.overlay.show_cursor = False
        space.overlay.show_extras = False
        space.overlay.show_relationship_lines = False
        view = space.region_3d
        view.view_distance = SCENE.camera.data.ortho_scale*.621
        view.view_location = (0, 0, 4)
        view.view_rotation = SCENE.camera.rotation_euler.to_quaternion()
        view.view_perspective = 'CAMERA'
        view.view_camera_zoom = 8


def make_finish():
    mat = bpy.data.materials.new('建筑 · 角点色')
    mat.use_nodes = True
    tree = mat.node_tree
    color = tree.nodes.new('ShaderNodeVertexColor')
    color.layer_name = COLOR_NAME
    color.location = (-479, 335)
    bsdf = tree.nodes.get('Principled BSDF')
    tree.links.new(color.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .687
    return mat


def make_card():
    geo = bpy.data.meshes.new('展签底板')
    geo.from_pydata([(-.5, -.5, 0), (.5, -.5, 0), (.5, .5, 0), (-.5, .5, 0)], [], [(0, 1, 2, 3)])
    geo.update()
    colors(geo, (.018, .083, .087, 1))
    return geo


def gallery():
    lots = DOC['lots']
    total = len(lots)
    lighting()
    columns, pitch = min(10, total), DOC.get('pitch', 108)
    rows = math.ceil(total/columns)
    pieces = []
    for i, lot in enumerate(lots):
        x = (i%columns - (columns-1)*.5)*pitch
        y = (i//columns - (rows-1)*.5)*pitch
        pieces.append(model(lot, x, y))
    bpy.context.view_layer.update()
    SCENE.frame_start, SCENE.frame_end = 1, total+1
    overview = frame('总览 · '+TITLE, 1, bounds(SCENE.objects), (.061, -1, 1.469), 1.046)
    clusters = [bounds(p) for p in pieces]
    angles = closeup_angles(clusters)
    for i, lot in enumerate(lots):
        frame(lot['code']+' · '+lot['name'], i+2, clusters[i], angles[i])
    SCENE.camera = overview
    SCENE.frame_set(1)
    setup_views()
    info = bpy.data.texts.new('使用说明')
    info.write(TITLE+'\n\n第 1 帧为总览。第 2 帧起按编号逐栋查看。\n'
               '在相机视图用时间轴切换，或在大纲视图展开分组并单独编辑建筑、场地和树木。\n'
               '每栋建筑的集合都已标记为资产。可从资产浏览器拖入其他场景。\n'
               '隐藏“名称与用途”集合即可关闭全部展签。材质从“建筑色”角点属性取色。\n\n')
    for i, lot in enumerate(lots):
        info.write(f"{i+2:02} 帧    {lot['code']}   {lot['name']}   {lot['family']}   {lot['purpose']}\n")
    path = str(ROOT / 'collection.blend')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    # Verify persistence of the editable model, asset metadata and timeline.
    bpy.ops.wm.open_mainfile(filepath=path, load_ui=False)
    scene = bpy.context.scene
    assets = [c for c in bpy.data.collections if c.asset_data]
    assert len(assets) == total
    assert len(scene.timeline_markers) == total+1
    assert all(m.camera is not None for m in scene.timeline_markers)
    assert all(any(obj.type=='MESH' and obj.data.polygons for obj in c.objects) for c in assets)
    assert all(m.color_attributes.get(COLOR_NAME) is not None for m in bpy.data.meshes)
    assert not bpy.data.libraries
    scene.frame_set(total+1)
    assert scene.camera.name.startswith(lots[-1]['code'])
    scene.frame_set(1)
    assert scene.camera.name.startswith('总览')
    if '--preview' in sys.argv:
        scene.frame_set(2 if total==1 else 1)
        scene.render.resolution_percentage = 42 if total==1 else 80
        scene.cycles.samples = 3
        scene.render.filepath = str(ROOT / 'preview.png')
        bpy.ops.render.render(write_still=True)
    (ROOT / 'verified.json').write_text(json.dumps(COUNTS))


bpy.ops.wm.read_factory_settings(use_empty=True)
SCENE = bpy.context.scene
SCENE.name = TITLE
SCENE.unit_settings.system = 'METRIC'
LIBRARY = collection(SCENE.collection, TITLE)
ANNOTATIONS = collection(SCENE.collection, '名称与用途')
CAMERAS = collection(SCENE.collection, '镜头与日光')
FAMILIES = {}
TEXTS = {}
FONT = load_font()
FINISH = make_finish()
CARD = make_card()
gallery()
