#!/usr/bin/env python3
"""Draws the maps of the capitals lesson: writes src/content/capitalMaps.json.

The outlines come from Natural Earth (public domain, https://www.naturalearthdata.com/),
1:50 million, downloaded once into the folder given as argument:

    python3 scripts/build-capital-maps.py ~/.cache/natural-earth

Each map is projected here (a conic for Canada, equal-area for the rest), cut to its
frame and simplified, so that the page only has SVG paths to show. The ids are those of
src/content/capitals.ts. Only the standard library is needed.
"""
import json, os, sys, urllib.request
from math import cos, hypot, log, pi, radians, sin, sqrt, tan

URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/%s.geojson"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "content", "capitalMaps.json")
W = 800          # width of every map
SIDE = 420       # land kept on each side of the frame: a tall map is shown narrower than its box
TOL = 0.8        # simplification, in units of the map


def conic(lat1, lat2, lat0, lon0):
    a, b, p, l0 = radians(lat1), radians(lat2), radians(lat0), radians(lon0)
    t = lambda v: tan(pi / 4 + v / 2)
    n = log(cos(a) / cos(b)) / log(t(b) / t(a))
    F = cos(a) * t(a) ** n / n
    def f(lon, lat):
        r = F / t(radians(min(lat, 89.9))) ** n
        th = n * (radians(lon) - l0)
        return r * sin(th), r * cos(th) - F / t(p) ** n
    return f


def equal_area(lat0, lon0):
    p, l0 = radians(lat0), radians(lon0)
    def f(lon, lat):
        a, d = radians(lat), radians(lon) - l0
        k = sqrt(2 / max(1e-3, 1 + sin(p) * sin(a) + cos(p) * cos(a) * cos(d)))
        return k * cos(a) * sin(d), -k * (cos(p) * sin(a) - sin(p) * cos(a) * cos(d))
    return f


# For each map: the projection, places [lon, lat] that must fit in the frame, the capitals.
MAPS = {
    "canada": (conic(50, 70, 60, -93), [(-141, 69), (-125, 48), (-82, 41.7), (-52.3, 47), (-75, 83)], {
        "CAN": (45.42, -75.70), "CA-QC": (46.84, -71.25), "CA-ON": (43.70, -79.42), "CA-NB": (45.95, -66.63),
        "CA-NS": (44.65, -63.60), "CA-PE": (46.25, -63.13), "CA-NL": (47.58, -52.68), "CA-MB": (49.88, -97.17),
        "CA-SK": (50.45, -104.62), "CA-AB": (53.55, -113.50), "CA-BC": (48.43, -123.35), "CA-YT": (60.72, -135.05),
        "CA-NT": (62.44, -114.40), "CA-NU": (63.75, -68.50)}),
    "europe": (equal_area(53, 14), [(-24, 65), (-10, 37), (25, 35), (40, 48), (27, 71)], {
        "GBR": (51.50, -0.12), "IRL": (53.33, -6.25), "FRA": (48.87, 2.33), "ESP": (40.40, -3.68), "PRT": (38.72, -9.14),
        "BEL": (50.83, 4.33), "DEU": (52.52, 13.40), "ITA": (41.90, 12.48), "GRC": (37.98, 23.73), "NLD": (52.35, 4.91),
        "CHE": (46.92, 7.47), "AUT": (48.20, 16.37), "CZE": (50.08, 14.47), "HUN": (47.50, 19.08), "POL": (52.25, 21.00),
        "UKR": (50.43, 30.52), "DNK": (55.68, 12.56), "NOR": (59.92, 10.75), "SWE": (59.33, 18.06), "FIN": (60.18, 24.93),
        "ISL": (64.15, -21.95)}),
    "americas": (equal_area(0, -80), [(-124, 48), (-68, -55.5), (-34.5, -7), (-68, 49)], {
        "USA": (38.90, -77.01), "MEX": (19.44, -99.13), "CUB": (23.13, -82.36), "HTI": (18.54, -72.34),
        "JAM": (17.98, -76.77), "COL": (4.60, -74.08), "VEN": (10.50, -66.92), "ECU": (-0.21, -78.50),
        "PER": (-12.05, -77.05), "BRA": (-15.78, -47.92), "CHL": (-33.45, -70.67), "ARG": (-34.60, -58.40),
        "URY": (-34.86, -56.17)}),
    "africa": (equal_area(2, 18), [(-17.5, 15), (51.3, 11), (20, -34.8), (10, 37.4)], {
        "EGY": (30.05, 31.25), "MAR": (34.03, -6.84), "DZA": (36.76, 3.05), "TUN": (36.80, 10.18), "SEN": (14.72, -17.48),
        "MLI": (12.65, -8.00), "CIV": (6.82, -5.28), "GHA": (5.55, -0.22), "NGA": (9.08, 7.53), "CMR": (3.87, 11.51),
        "COD": (-4.33, 15.31), "ETH": (9.03, 38.70), "KEN": (-1.28, 36.82), "MDG": (-18.92, 47.52), "ZAF": (-25.71, 28.23)}),
    "asia": (equal_area(12, 100), [(26, 39), (178.5, -38), (168, -47), (90, 53), (146, 44)], {
        "JPN": (35.69, 139.75), "CHN": (39.90, 116.39), "KOR": (37.57, 127.00), "MNG": (47.92, 106.91), "IND": (28.61, 77.21),
        "NPL": (27.72, 85.32), "PAK": (33.69, 73.06), "IRN": (35.69, 51.42), "SAU": (24.64, 46.71), "TUR": (39.93, 32.86),
        "THA": (13.75, 100.50), "VNM": (21.03, 105.85), "PHL": (14.60, 120.98), "AUS": (-35.28, 149.13), "NZL": (-41.29, 174.78)}),
}


def load(cache, name):
    path = os.path.join(cache, name + ".geojson")
    if not os.path.exists(path):
        os.makedirs(cache, exist_ok=True)
        urllib.request.urlretrieve(URL % name, path)
    with open(path, encoding="utf-8") as f:
        return json.load(f)["features"]


def polygons(g):
    return [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]


def clip(ring, x0, y0, x1, y1):
    for axis, bound, sign in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
        out = []
        for i, b in enumerate(ring):
            a = ring[i - 1]
            ina, inb = sign * (a[axis] - bound) >= 0, sign * (b[axis] - bound) >= 0
            if ina != inb:
                t = (bound - a[axis]) / (b[axis] - a[axis])
                out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
            if inb:
                out.append(b)
        ring = out
        if not ring:
            break
    return ring


def simplify(p):
    if len(p) < 3:
        return p
    keep, stack = {0, len(p) - 1}, [(0, len(p) - 1)]
    while stack:
        i, j = stack.pop()
        (ax, ay), (bx, by) = p[i], p[j]
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        best, at = TOL, None
        for k in range(i + 1, j):
            t = max(0, min(1, ((p[k][0] - ax) * dx + (p[k][1] - ay) * dy) / L)) if L else 0
            d = hypot(p[k][0] - ax - t * dx, p[k][1] - ay - t * dy)
            if d > best:
                best, at = d, k
        if at:
            keep.add(at)
            stack += [(i, at), (at, j)]
    return [p[k] for k in sorted(keep)]


def area(r):
    return abs(sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))) / 2


def is_crimea(poly):
    lon, lat = [c[0] for c in poly[0]], [c[1] for c in poly[0]]
    return min(lon) > 32 and max(lon) < 37 and min(lat) > 44 and max(lat) < 46.5


def main():
    cache = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser("~/.cache/natural-earth")
    world, continent = {}, {}
    for f in load(cache, "ne_50m_admin_0_countries"):
        continent[f["properties"]["ADM0_A3"]] = f["properties"]["CONTINENT"]
        world.setdefault(f["properties"]["ADM0_A3"], []).extend(polygons(f["geometry"]))
    # Natural Earth draws Crimea with Russia; here it goes with Ukraine, as at the United Nations.
    crimea = [p for p in world["RUS"] if is_crimea(p)]
    assert len(crimea) == 1
    world["RUS"].remove(crimea[0])
    world["UKR"] += crimea
    canada = {f["properties"]["iso_3166_2"]: polygons(f["geometry"])
              for f in load(cache, "ne_50m_admin_1_states_provinces") if f["properties"]["adm0_a3"] == "CAN"}

    result = {}
    for name, (project, frame, capitals) in MAPS.items():
        pts = [project(*p) for p in frame] + [project(lon, lat) for lat, lon in capitals.values()]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        k = (W - 40) / (max(xs) - min(xs))
        ox, oy = 20 - k * min(xs), 20 - k * min(ys)
        H = round(k * (max(ys) - min(ys)) + 40)
        at = lambda lon, lat: (ox + k * project(lon, lat)[0], oy + k * project(lon, lat)[1])

        def path(polys):
            rings = []
            for poly in polys:
                for n, ring in enumerate(poly):
                    # far from the centre of the map the projection means nothing: leave those lands out
                    if name != "canada" and max(hypot(*project(*c[:2])) for c in ring) > 1.9:
                        continue
                    r = clip([at(*c[:2]) for c in ring[:-1]], -SIDE, -12, W + SIDE, H + 12)
                    if len(r) > 2:
                        rings.append((area(r), r))
            rings.sort(key=lambda a: -a[0])
            d = ""
            for i, (a, r) in enumerate(rings):
                if i and a < 5:
                    break
                r = simplify(r + [r[0]])[:-1]
                if len(r) > 2:
                    d += "M" + "L".join("%g %g" % (round(x, 1), round(y, 1)) for x, y in r) + "Z"
            return d

        shapes, other = {}, ""
        if name == "canada":
            shapes = {i: path(p) for i, p in canada.items()}
            other = "".join(path(p) for i, p in world.items() if i in ("USA", "GRL", "ISL", "SPM"))
        else:
            for i, p in world.items():
                if i in capitals:
                    shapes[i] = path(p)
                elif i != "ATA" and (name != "americas" or continent[i].endswith("America")):
                    other += path(p)
        missing = [i for i in capitals if not shapes.get(i) and i != "CAN"]
        assert not missing, missing
        result[name] = {"h": H, "other": other, "shapes": shapes,
                        "dots": {i: [round(v, 1) for v in at(lon, lat)] for i, (lat, lon) in capitals.items()}}
        print(name, H, len(json.dumps(result[name])) // 1000, "kB")
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(result, f, separators=(",", ":"))
        f.write("\n")


if __name__ == "__main__":
    main()
