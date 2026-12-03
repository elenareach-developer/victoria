"""Ажурная серьга-листик для 3D-печати.

Генерирует:
  leaf_earring.stl       — одна серьга
  leaf_earring_pair.stl  — пара (вторая зеркальная), готовая к печати
  preview.png            — превью

Запуск:  python3 leaf_earring.py
Зависимости: pip install shapely trimesh mapbox_earcut manifold3d matplotlib
"""
import math
from pathlib import Path

import numpy as np
import trimesh
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

OUT = Path(__file__).parent

# ---------- параметры (мм) ----------
LENGTH = 50.0        # длина листа без ушка
WIDTH = 32.0         # ширина листа
RIM = 1.6            # ширина ободка
MIDRIB = 1.5         # ширина центральной жилки
VEIN = 1.1           # ширина боковых жилок
TWIG = 0.8           # мелкие веточки
H_BASE = 1.4         # толщина жилок
H_TOP = 1.9          # толщина ободка и центральной жилки (рельеф)
RING_R = 2.4         # внешний радиус ушка
HOLE_R = 1.0         # отверстие под швензу (Ø2 мм)
N_VEINS = 7          # боковых жилок с каждой стороны


def half_width(t):
    """Полуширина листа в зависимости от t∈[0,1] (0 — кончик, 1 — черешок)."""
    base = math.sin(math.pi * t) ** 0.75
    skew = 1 + 0.18 * (t - 0.5)          # чуть шире к верху, как у оригинала
    return WIDTH / 2 * base * skew


def midline_x(t):
    return 1.2 * math.sin(math.pi * t) - 0.6 * t   # лёгкий изгиб


def outline(n=400):
    right, left = [], []
    for i in range(n + 1):
        t = i / n
        y = t * LENGTH
        w = half_width(t)
        # мелкие зубчики по краю
        tooth = 0.45 * abs(math.sin(t * math.pi * 14)) * math.sin(math.pi * t)
        cx = midline_x(t)
        right.append((cx + w + tooth, y))
        left.append((cx - w - tooth, y))
    return Polygon(right + left[::-1]).buffer(0.25).buffer(-0.25)


def edge_point(side, t):
    return (midline_x(t) + side * (half_width(t) - RIM / 2), t * LENGTH)


def bezier(p0, p1, p2, n=30):
    pts = []
    for k in range(n + 1):
        s = k / n
        x = (1 - s) ** 2 * p0[0] + 2 * (1 - s) * s * p1[0] + s * s * p2[0]
        y = (1 - s) ** 2 * p0[1] + 2 * (1 - s) * s * p1[1] + s * s * p2[1]
        pts.append((x, y))
    return LineString(pts)


def vein(side, t0, rise):
    """Изогнутая боковая жилка: от центральной вверх-наружу до ободка."""
    p0 = (midline_x(t0), t0 * LENGTH)
    p2 = edge_point(side, min(t0 + rise, 0.97))
    # контрольная точка — наружу и чуть ниже: жилка выгибается дугой
    p1 = (p0[0] + (p2[0] - p0[0]) * 0.65, p0[1] + (p2[1] - p0[1]) * 0.25)
    return bezier(p0, p1, p2)


def build_2d():
    leaf = outline()
    inner = leaf.buffer(-RIM)
    rim = leaf.difference(inner)

    mid = LineString([(midline_x(t), t * LENGTH) for t in np.linspace(0.02, 1.0, 80)])
    midrib = mid.buffer(MIDRIB / 2, cap_style="round")

    veins, twigs = [], []
    for side in (+1, -1):
        for i in range(N_VEINS):
            t0 = 0.08 + i * 0.112 + (0.05 if side < 0 else 0)
            if t0 > 0.85:
                continue
            rise = 0.20 - 0.06 * t0
            v = vein(side, t0, rise)
            veins.append(v.buffer(VEIN / 2))
            # маленькая веточка от жилки к краю (как на оригинале)
            if 0.12 < t0 < 0.75:
                p = v.interpolate(0.55, normalized=True)
                q = edge_point(side, t0 + rise * 0.35)
                twigs.append(LineString([(p.x, p.y), q]).buffer(TWIG / 2))

    lacy = unary_union(veins + twigs).intersection(inner.buffer(0.3))
    low = unary_union([lacy, rim, midrib]).intersection(leaf)
    high = unary_union([rim, midrib.intersection(leaf)])

    # ушко сверху
    top = (midline_x(1.0), LENGTH + RING_R - 0.6)
    ring = Point(top).buffer(RING_R, 64)
    neck = LineString([(midline_x(0.97), 0.97 * LENGTH), top]).buffer(1.2)
    hole = Point(top).buffer(HOLE_R, 64)
    ring_shape = unary_union([ring, neck]).difference(hole)

    low = unary_union([low, ring_shape]).difference(hole)
    high = unary_union([high, ring_shape]).difference(hole)
    return low, high


def extrude(geom, h):
    polys = [geom] if geom.geom_type == "Polygon" else list(geom.geoms)
    meshes = [trimesh.creation.extrude_polygon(p, h) for p in polys if p.area > 0.01]
    return trimesh.util.concatenate(meshes)


def build_mesh():
    low, high = build_2d()
    m = trimesh.boolean.union([extrude(low, H_BASE), extrude(high, H_TOP)], engine="manifold")
    m.apply_translation(-m.bounds[0] * [1, 1, 0])
    return m, low


def main():
    m, low = build_mesh()
    m.export(OUT / "leaf_earring.stl")

    twin = m.copy()
    twin.apply_transform(trimesh.transformations.reflection_matrix([0, 0, 0], [1, 0, 0]))
    twin.invert()
    twin.apply_translation([-twin.bounds[0][0] + m.bounds[1][0] + 6, 0, 0])
    pair = trimesh.util.concatenate([m, twin])
    pair.export(OUT / "leaf_earring_pair.stl")

    ext = m.extents
    print(f"Размер: {ext[0]:.1f} × {ext[1]:.1f} × {ext[2]:.1f} мм, "
          f"watertight={m.is_watertight}, объём={m.volume/1000:.2f} см³")

    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    fig = plt.figure(figsize=(10, 6), dpi=150)
    ax1 = fig.add_subplot(1, 2, 1)
    geoms = [low] if low.geom_type == "Polygon" else list(low.geoms)
    for g in geoms:
        ax1.fill(*g.exterior.xy, color="#1aa38a")
        for r in g.interiors:
            ax1.fill(*r.xy, color="white")
    ax1.set_aspect("equal"); ax1.axis("off"); ax1.set_title("Вид сверху")

    ax2 = fig.add_subplot(1, 2, 2, projection="3d")
    tri = m.vertices[m.faces]
    col = Poly3DCollection(tri, facecolor="#1aa38a", edgecolor="none")
    light = np.clip(np.abs(m.face_normals @ np.array([0.3, -0.5, 0.8])), 0.3, 1)
    col.set_facecolor([(0.1 * l, 0.64 * l, 0.54 * l) for l in light])
    ax2.add_collection3d(col)
    b = m.bounds
    ax2.set_xlim(b[0][0], b[1][0]); ax2.set_ylim(b[0][1], b[1][1]); ax2.set_zlim(0, b[1][2])
    ax2.set_box_aspect((m.extents[0], m.extents[1], m.extents[2] * 2))
    ax2.view_init(elev=55, azim=-75); ax2.axis("off"); ax2.set_title("3D")
    plt.tight_layout()
    plt.savefig(OUT / "preview.png", facecolor="white")


if __name__ == "__main__":
    main()
