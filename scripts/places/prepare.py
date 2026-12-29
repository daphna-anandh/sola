"""Turns osmium's GeoJSON output into places.csv and areas.csv, assigning each place a country.

Usage: prepare.py food.geojsonseq borders.geojsonseq output_folder
"""
import collections, csv, json, sys
from shapely.geometry import MultiPolygon, shape
from shapely.strtree import STRtree

KINDS = {"restaurant", "cafe", "fast_food", "food_court"}
KEEP = ["name", "amenity", "cuisine", "diet:vegetarian", "diet:vegan", "diet:pescetarian", "diet:halal",
        "diet:kosher", "diet:gluten_free", "addr:housenumber", "addr:street", "addr:suburb", "addr:city",
        "website", "contact:website", "opening_hours"]


def features(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip().lstrip("\x1e")
            if line:
                yield json.loads(line)


def osm_id(uid):
    """osmium ids: n1 is a node, w1 a way, a2 the area of way 1, a3 the area of relation 1."""
    letter, n = uid[0], int(uid[1:])
    if letter == "a":
        return f"relation/{n // 2}" if n % 2 else f"way/{n // 2}"
    return f"{ {'n': 'node', 'w': 'way', 'r': 'relation'}[letter] }/{n}"


def main(food_path, borders_path, out):
    codes, names, shapes = [], [], []
    for f in features(borders_path):
        p = f["properties"]
        code = p.get("ISO3166-1:alpha2") or p.get("ISO3166-1")
        if p.get("boundary") != "administrative" or p.get("admin_level") != "2" or not code:
            continue
        geom = shape(f["geometry"])
        if geom.geom_type == "Polygon":
            geom = MultiPolygon([geom])
        if geom.geom_type != "MultiPolygon":
            continue
        codes.append(code)
        names.append(p.get("name:en") or p.get("name") or code)
        shapes.append(geom)
    tree = STRtree(shapes)

    counts, seen, outside = collections.Counter(), set(), 0
    with open(f"{out}/places.csv", "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        for f in features(food_path):
            p = f["properties"]
            name = (p.get("name") or "").strip()[:120]
            pid = osm_id(f["id"])
            if not name or p.get("amenity") not in KINDS or pid in seen:
                continue
            seen.add(pid)
            point = shape(f["geometry"]).representative_point()
            hits = tree.query(point, predicate="intersects")
            if len(hits) == 0:
                outside += 1
                continue
            i = int(min(hits))
            tags = {k: str(p[k]).strip()[:500] for k in KEEP if p.get(k)}
            writer.writerow([pid, codes[i], name, (p.get("name:en") or "").strip()[:120], p["amenity"],
                             round(point.x, 6), round(point.y, 6), json.dumps(tags, ensure_ascii=False)])
            counts[i] += 1

    with open(f"{out}/areas.csv", "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        for i, n in counts.items():
            area = shapes[i].simplify(0.01)
            if area.geom_type == "Polygon":
                area = MultiPolygon([area])
            writer.writerow([codes[i], names[i], area.wkt, n])

    print("| Country | Named food places |\n|---|---|")
    for i, n in counts.most_common():
        print(f"| {names[i]} ({codes[i]}) | {n} |")
    print(f"| **Total** | **{sum(counts.values())}** |")
    print(f"\nLeft out because no complete country border contains them: {outside}")


if __name__ == "__main__":
    main(*sys.argv[1:])
