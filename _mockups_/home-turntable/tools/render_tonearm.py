"""Render the 3D tonearm sprites (唱臂 B 版) with Blender (bpy, Cycles).

Run (needs `pip install bpy==5.3.0`, Python 3.13): python tools/render_tonearm.py   (from _mockups_/home-turntable)
Output: src/textures/arm-3d.webp (arm-local, pivot at origin, arm along +x) and base-3d.webp (不轉嘅底座).
Geometry mirrors src/realism/tonearm.js (ARM_REAL) so the sprite lines up with the SVG version.
"""
import math
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / 'src' / 'textures'
U = 0.01  # 一個設計單位 = 0.01 Blender 單位
PX_PER_UNIT = 3  # 3× 屏
SAMPLES = 96
WEBP_QUALITY = 86

ARM = {'len': 640, 'base': 92, 'bend': -1}
CURVE = {'drop': 30, 'ctrl_back': 20}
REAL = {
    'tube': 22, 'straight': 0.74, 'bulge': 28, 'ctrl1': 0.84, 'ctrl1_y': 34, 'head_tangent': 40,
    'cw_from': -152, 'cw_to': -66, 'cw_r': 40, 'stub_to': -12, 'stub_r': 14,
    'yoke_half': 38, 'yoke_r': 14, 'ball': 21, 'collar': 18, 'head_w': 64, 'head_h': 46, 'head_d': 24,
}
SPRITE = {'x': -200, 'y': -120, 'w': 900, 'h': 240}
BASE_SPRITE_HALF = ARM['base'] * 1.3
SCREW_AT, SCREW_R = 0.72, 8


def v(x: float, y: float, z: float = 0) -> Vector:
    """SVG 座標（y 向下）→ Blender（y 向上）。"""
    return Vector((x * U, -y * U, z * U))


def head_pose() -> tuple[float, float, float]:
    head_x = ARM['len'] - 58
    head_y = ARM['bend'] * CURVE['drop']
    deg = math.degrees(math.atan2(head_y, CURVE['ctrl_back']))
    return head_x, head_y, deg


def reset() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('world')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.5, 0.49, 0.47, 1)
    bg.inputs['Strength'].default_value = 0.55
    scene.world = world


def metal(name: str, color=(0.82, 0.82, 0.83), rough=0.24, aniso=0.55, radial=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = 1.0
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Anisotropic'].default_value = aniso
    if radial:  # 車床同心紋：切線沿圓周
        tangent = nodes.new('ShaderNodeTangent')
        tangent.direction_type = 'RADIAL'
        tangent.axis = 'Z'
        mat.node_tree.links.new(tangent.outputs['Tangent'], bsdf.inputs['Tangent'])
    return mat


def graphite():
    mat = bpy.data.materials.new('graphite')
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (0.03, 0.03, 0.035, 1)
    bsdf.inputs['Roughness'].default_value = 0.35
    bsdf.inputs['Metallic'].default_value = 0.3
    return mat


def bevel(obj, width: float, segments: int = 4) -> None:
    mod = obj.modifiers.new('bevel', 'BEVEL')
    mod.width = width * U
    mod.segments = segments
    obj.modifiers.new('smooth', 'WEIGHTED_NORMAL')
    bpy.ops.object.shade_smooth()


def cylinder(name, r, length, at: Vector, axis: str, mat, bevel_w=2.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r * U, depth=length * U, location=at)
    obj = bpy.context.object
    obj.name = name
    if axis == 'x':
        obj.rotation_euler = (0, math.pi / 2, 0)
    elif axis == 'y':
        obj.rotation_euler = (math.pi / 2, 0, 0)
    obj.data.materials.append(mat)
    bevel(obj, bevel_w)
    return obj


def tube(mat) -> None:
    head_x, head_y, deg = head_pose()
    k = REAL['head_tangent']
    c2 = (head_x - k * math.cos(math.radians(deg)), head_y - k * math.sin(math.radians(deg)))
    z = REAL['tube'] / 2
    curve = bpy.data.curves.new('tube', 'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = REAL['tube'] / 2 * U
    curve.bevel_resolution = 12
    spline = curve.splines.new('BEZIER')
    spline.bezier_points.add(2)
    p0, p1, p2 = spline.bezier_points
    straight_end = (ARM['len'] * REAL['straight'], REAL['bulge'])
    p0.co = v(0, 0, z)
    p0.handle_left = v(-10, -0.6, z)
    p0.handle_right = v(straight_end[0] / 3, straight_end[1] / 3, z)
    p1.co = v(*straight_end, z)
    p1.handle_left = v(straight_end[0] * 2 / 3, straight_end[1] * 2 / 3, z)
    p1.handle_right = v(ARM['len'] * REAL['ctrl1'], REAL['ctrl1_y'], z)
    p2.co = v(head_x, head_y, z)
    p2.handle_left = v(*c2, z)
    p2.handle_right = v(head_x + 10 * math.cos(math.radians(deg)), head_y + 10 * math.sin(math.radians(deg)), z)
    obj = bpy.data.objects.new('tube', curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)


def headshell(mat_metal, mat_dark) -> None:
    head_x, head_y, deg = head_pose()
    rot = -math.radians(deg)
    w, h, d = REAL['head_w'], REAL['head_h'], REAL['head_d']
    centre = Vector((head_x * U, -head_y * U, d / 2 * U))
    along = Vector((math.cos(rot), math.sin(rot), 0))
    bpy.ops.mesh.primitive_cube_add(size=1, location=centre + along * (w / 2 * U))
    body = bpy.context.object
    body.scale = (w * U, h * U, d * U)
    body.rotation_euler = (0, 0, rot)
    body.data.materials.append(mat_dark)
    bevel(body, 4)
    collar = cylinder('collar', REAL['tube'] * 0.62, REAL['collar'], centre - along * (REAL['collar'] / 2 * U - 2 * U), 'x', mat_metal, 1.5)
    collar.rotation_euler = (0, math.pi / 2, rot)


def arm_scene() -> None:
    steel = metal('steel')
    cw_len = REAL['cw_to'] - REAL['cw_from']
    cylinder('counterweight', REAL['cw_r'], cw_len, v((REAL['cw_from'] + REAL['cw_to']) / 2, 0, REAL['cw_r']), 'x', steel, 4)
    stub_len = REAL['stub_to'] - REAL['cw_to']
    cylinder('stub', REAL['stub_r'], stub_len, v((REAL['cw_to'] + REAL['stub_to']) / 2, 0, REAL['tube'] / 2), 'x', steel)
    cylinder('yoke', REAL['yoke_r'], REAL['yoke_half'] * 2, v(0, 0, REAL['ball']), 'y', steel, 3)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=REAL['ball'] * U, location=v(0, 0, REAL['ball']))
    bpy.context.object.data.materials.append(steel)
    bpy.ops.object.shade_smooth()
    tube(steel)
    headshell(steel, graphite())


def base_scene() -> None:
    plate = metal('plate', rough=0.2, aniso=0.8, radial=True)
    cylinder('plate', ARM['base'], 14, v(0, 0, 7), 'z', plate, 4)
    screw = metal('screw', rough=0.3, aniso=0)
    for i in range(4):
        a = math.radians(45 + i * 90)
        r = ARM['base'] * SCREW_AT
        cylinder(f'screw{i}', SCREW_R, 4, v(r * math.cos(a), r * math.sin(a), 15), 'z', screw, 1.5)


def lights() -> None:
    def area(name, at, energy, size):
        light = bpy.data.lights.new(name, 'AREA')
        light.energy = energy
        light.size = size
        obj = bpy.data.objects.new(name, light)
        obj.location = at
        bpy.context.collection.objects.link(obj)
        direction = Vector((0, 0, 0)) - obj.location
        obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    # 金屬靠反射：細啲、斜啲嘅燈條先有明暗；正上方留暗
    area('key', Vector((-3, -5, 3)), 700, 2.5)  # 左上（arm-local +y 向光，Blender -y）
    area('fill', Vector((4, 5, 2.5)), 160, 4)
    area('strip', Vector((2, -6, 1.5)), 350, 1.2)


def camera(cx: float, cy: float, width: float, height: float) -> None:
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(width, height) * U
    obj = bpy.data.objects.new('cam', cam)
    obj.location = v(cx, cy, 1000)
    bpy.context.collection.objects.link(obj)
    scene = bpy.context.scene
    scene.camera = obj
    scene.render.resolution_x = int(width * PX_PER_UNIT)
    scene.render.resolution_y = int(height * PX_PER_UNIT)


def render(name: str) -> None:
    png = OUT / f'{name}.png'
    bpy.context.scene.render.filepath = str(png)
    bpy.ops.render.render(write_still=True)
    webp = OUT / f'{name}.webp'
    Image.open(png).save(webp, 'WEBP', quality=WEBP_QUALITY, method=6)
    png.unlink()
    print(f'{webp.name}: {webp.stat().st_size // 1024} KB')


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    reset()
    arm_scene()
    lights()
    camera(SPRITE['x'] + SPRITE['w'] / 2, SPRITE['y'] + SPRITE['h'] / 2, SPRITE['w'], SPRITE['h'])
    render('arm-3d')
    reset()
    base_scene()
    lights()
    camera(0, 0, BASE_SPRITE_HALF * 2, BASE_SPRITE_HALF * 2)
    render('base-3d')


if __name__ == '__main__':
    main()
