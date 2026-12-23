"""Draw landing-assets/coastline.svg from Natural Earth (public domain).

Usage: python tools/make-coastline.py ne_10m_land.geojson ne_10m_minor_islands.geojson
Data: https://github.com/nvkelso/natural-earth-vector (geojson/)
"""

import json
import math
import sys
from pathlib import Path

LON0, LAT0 = math.radians(20), math.radians(78.6)
WIDTH, MARGIN, TOLERANCE = 1000, 20, 0.6
TOWN = (15.63, 78.22)  # Longyearbyen


def project(lon, lat):
    """Lambert azimuthal equal-area, centred on Svalbard."""
    lon, lat = math.radians(lon) - LON0, math.radians(lat)
    k = math.sqrt(
        2 / (1 + math.sin(LAT0) * math.sin(lat) + math.cos(LAT0) * math.cos(lat) * math.cos(lon))
    )
    x = k * math.cos(lat) * math.sin(lon)
    y = k * (math.cos(LAT0) * math.sin(lat) - math.sin(LAT0) * math.cos(lat) * math.cos(lon))
    return x, -y


def simplify(points, tolerance):
    """Douglas-Peucker."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    length = math.hypot(x2 - x1, y2 - y1)

    def distance(p):
        if length == 0:
            return math.hypot(p[0] - x1, p[1] - y1)
        return abs((x2 - x1) * (y1 - p[1]) - (x1 - p[0]) * (y2 - y1)) / length

    index = max(range(1, len(points) - 1), key=lambda i: distance(points[i]))
    if distance(points[index]) <= tolerance:
        return [points[0], points[-1]]
    return simplify(points[: index + 1], tolerance)[:-1] + simplify(points[index:], tolerance)


def rings(path):
    for feature in json.loads(Path(path).read_text(encoding="utf-8"))["features"]:
        geometry = feature["geometry"]
        polygons = geometry["coordinates"]
        for polygon in [polygons] if geometry["type"] == "Polygon" else polygons:
            for ring in polygon:
                if all(9 < p[0] < 35 and 76 < p[1] < 81.2 for p in ring):
                    yield [project(p[0], p[1]) for p in ring]


shapes = [ring for source in sys.argv[1:] for ring in rings(source)]
xs, ys = [p[0] for s in shapes for p in s], [p[1] for s in shapes for p in s]
scale = (WIDTH - 2 * MARGIN) / (max(xs) - min(xs))
height = round((max(ys) - min(ys)) * scale + 2 * MARGIN)


def place(point):
    return (point[0] - min(xs)) * scale + MARGIN, (point[1] - min(ys)) * scale + MARGIN


paths = []
for shape in sorted(shapes, key=len, reverse=True):
    points = simplify([place(p) for p in shape], TOLERANCE)
    if len(points) > 3:
        d = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in points[:-1]) + "Z"
        paths.append(f'<path pathLength="1" d="{d}"/>')

x, y = place(project(*TOWN))
svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height}">
<style>
path{{fill:#9fb9cc;fill-opacity:.07;stroke:#c9d9e5;stroke-width:1.5;stroke-linejoin:round;stroke-dasharray:1;animation:draw 2.6s cubic-bezier(.65,0,.2,1) both}}
circle{{animation:show .4s 2.2s both}}
@keyframes draw{{from{{stroke-dashoffset:1;fill-opacity:0}}to{{stroke-dashoffset:0}}}}
@keyframes show{{from{{opacity:0}}}}
@media (prefers-reduced-motion:reduce){{path,circle{{animation:none}}}}
</style>
{chr(10).join(paths)}
<circle cx="{x:.1f}" cy="{y:.1f}" r="16" fill="none" stroke="#f0744f" stroke-width="1.5"/>
<circle cx="{x:.1f}" cy="{y:.1f}" r="6" fill="#f0744f"/>
</svg>
"""
out = Path(__file__).resolve().parent.parent / "landing-assets" / "coastline.svg"
out.write_text(svg, encoding="utf-8", newline="\n")
print(f"{len(paths)} shapes, {WIDTH}x{height}, {len(svg)} bytes, town at {x:.0f},{y:.0f}")
