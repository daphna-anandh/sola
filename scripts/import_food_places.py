#!/usr/bin/env python3
"""
Loads every named restaurant, cafe, fast-food place, pub and bar from OpenStreetMap region files into SOLA's own
database, so food searches in those regions never need the public map servers.

Run it on your own computer (see scripts/FOOD_IMPORT.md). It signs in as you with the app's public key, so no secret
or database password is involved.

  pip install osmium
  python scripts/import_food_places.py thailand-latest.osm.pbf vietnam-latest.osm.pbf ...
  python scripts/import_food_places.py --dry-run --out places.jsonl some.osm.pbf     # extract only, no upload
"""
import argparse, getpass, json, math, os, sys, tempfile, time, urllib.error, urllib.request

AMENITIES = {"restaurant", "cafe", "fast_food", "food_court", "bar", "pub"}
KEEP = {
    "amenity", "name", "cuisine", "addr:housenumber", "addr:street", "addr:suburb", "addr:city", "website", "contact:website",
    "website:menu", "contact:menu", "menu:url", "phone", "contact:phone", "opening_hours", "highchair", "kids_area",
    "changing_table", "outdoor_seating", "wheelchair", "takeaway", "delivery", "internet_access", "smoking",
    "payment:cards", "payment:credit_cards",
}
BATCH = 400  # places per upload (the database accepts at most 500)


def keep_tags(tags):
    out = {}
    for t in tags:
        if t.k in KEEP or t.k.startswith("diet:"):
            out[t.k] = t.v[:300]
    return out


def extract(path, with_ways):
    """Yields {type, id, lat, lon, tags} for every named food place in one .osm.pbf file."""
    import osmium
    kinds = osmium.osm.NODE | osmium.osm.WAY if with_ways else osmium.osm.NODE
    fp = osmium.FileProcessor(path, kinds).with_filter(
        osmium.filter.TagFilter(*[("amenity", a) for a in sorted(AMENITIES)])
    )
    index = None
    if with_ways:
        index = os.path.join(tempfile.gettempdir(), "sola_node_index.bin")
        if os.path.exists(index):
            os.remove(index)
        fp = fp.with_locations(f"sparse_file_array,{index}")
    seen = 0
    for o in fp:
        if "name" not in o.tags or o.tags.get("amenity") not in AMENITIES:
            continue
        if o.is_node():
            if not o.location.valid():
                continue
            lat, lon, typ = o.location.lat, o.location.lon, "node"
        else:
            pts = [(n.lat, n.lon) for n in o.nodes if n.location.valid()]
            if not pts:
                continue
            lat = sum(p[0] for p in pts) / len(pts)
            lon = sum(p[1] for p in pts) / len(pts)
            typ = "way"
        seen += 1
        if seen % 50000 == 0:
            print(f"  ...{seen} places read", flush=True)
        yield {"type": typ, "id": o.id, "lat": round(lat, 6), "lon": round(lon, 6), "tags": keep_tags(o.tags)}
    if index and os.path.exists(index):
        os.remove(index)


def cell(lat, lon):
    return (math.floor(lat / 0.25), math.floor(lon / 0.25))


class Api:
    def __init__(self, url, key, email, password):
        self.url, self.key = url.rstrip("/"), key
        self.token = self.refresh_token = None
        self.expires = 0
        self._auth({"grant_type": "password"}, {"email": email, "password": password})

    def _call(self, path, body, headers):
        req = urllib.request.Request(self.url + path, data=json.dumps(body).encode(), method="POST", headers=headers)
        with urllib.request.urlopen(req, timeout=120) as res:
            raw = res.read()
            return json.loads(raw) if raw else None

    def _auth(self, query, body):
        q = "&".join(f"{k}={v}" for k, v in query.items())
        data = self._call(f"/auth/v1/token?{q}", body, {"apikey": self.key, "Content-Type": "application/json"})
        self.token, self.refresh_token = data["access_token"], data["refresh_token"]
        self.expires = time.time() + data.get("expires_in", 3600) - 120

    def rpc(self, name, body):
        for attempt in range(6):
            try:
                if time.time() > self.expires:
                    self._auth({"grant_type": "refresh_token"}, {"refresh_token": self.refresh_token})
                return self._call(f"/rest/v1/rpc/{name}", body, {
                    "apikey": self.key, "Authorization": f"Bearer {self.token}", "Content-Type": "application/json"})
            except urllib.error.HTTPError as e:
                detail = e.read().decode(errors="replace")[:300]
                if e.code in (400, 401, 403, 404) and attempt >= 1 and "JWT" not in detail:
                    raise SystemExit(f"Upload refused ({e.code}): {detail}")
                print(f"  retrying after HTTP {e.code}: {detail}", flush=True)
            except Exception as e:  # network hiccup
                print(f"  retrying after {e}", flush=True)
            time.sleep(2 ** attempt)
        raise SystemExit("Giving up after repeated failures. Run the same command again to resume.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+", help=".osm.pbf files from Geofabrik")
    ap.add_argument("--no-ways", action="store_true", help="skip restaurants mapped as building outlines (faster, uses no disk)")
    ap.add_argument("--dry-run", action="store_true", help="only extract; write --out and upload nothing")
    ap.add_argument("--out", help="with --dry-run: write places to this .jsonl file")
    args = ap.parse_args()

    api = None
    if not args.dry_run:
        url = os.environ.get("SOLA_SUPABASE_URL") or input("Supabase project URL: ").strip()
        key = os.environ.get("SOLA_SUPABASE_PUBLISHABLE_KEY") or input("Supabase publishable key: ").strip()
        email = os.environ.get("SOLA_EMAIL") or input("Your SOLA email: ").strip()
        password = os.environ.get("SOLA_PASSWORD") or getpass.getpass("Your SOLA password: ")
        api = Api(url, key, email, password)
        print("Signed in.")

    progress_file = ".food_import_progress.json"
    progress = json.load(open(progress_file)) if os.path.exists(progress_file) and not args.dry_run else {}
    out = open(args.out, "w", encoding="utf-8") if args.dry_run and args.out else None
    total = 0
    for path in args.files:
        name = os.path.basename(path)
        done = progress.get(name, 0)
        print(f"{name}: reading" + (f" (resuming after {done} batches)" if done else ""), flush=True)
        batch, cells, sent, n_batch = [], set(), 0, 0
        seen_ids = set()

        def flush():
            nonlocal batch, n_batch
            if not batch:
                return
            n_batch += 1
            if api and n_batch > done:
                api.rpc("food_store", {"p_lat": batch[0]["lat"], "p_lng": batch[0]["lon"], "p_radius": 1000,
                                       "p_elements": batch, "p_covers": False})
                progress[name] = n_batch
                json.dump(progress, open(progress_file, "w"))
                if n_batch % 20 == 0:
                    print(f"  uploaded {n_batch * BATCH} places", flush=True)
            batch = []

        for p in extract(path, not args.no_ways):
            key = (p["type"], p["id"])
            if key in seen_ids:
                continue
            seen_ids.add(key)
            total += 1
            cells.add(cell(p["lat"], p["lon"]))
            if out:
                out.write(json.dumps(p, ensure_ascii=False) + "\n")
            batch.append(p)
            if len(batch) >= BATCH:
                flush()
        flush()
        if api:
            cl = sorted(cells)
            for i in range(0, len(cl), 4000):
                api.rpc("food_mark_cells", [list(c) for c in cl[i:i + 4000]])
            progress[name] = n_batch
            json.dump(progress, open(progress_file, "w"))
        print(f"{name}: {len(seen_ids)} places in {len(cells)} map squares" + ("" if args.dry_run else " loaded."), flush=True)
    print(f"Done. {total} places in total.")


if __name__ == "__main__":
    sys.exit(main())
