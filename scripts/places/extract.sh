#!/usr/bin/env bash
# Usage: extract.sh input.osm.pbf work_folder   (writes places.csv, areas.csv and counts.md there)
set -euo pipefail
input=$1 work=$2
here=$(cd "$(dirname "$0")" && pwd)

osmium tags-filter "$input" nwr/amenity=restaurant,cafe,fast_food,food_court -o "$work/food.osm.pbf" --overwrite
osmium tags-filter "$input" r/admin_level=2 -o "$work/borders.osm.pbf" --overwrite
for f in food borders; do
  osmium export "$work/$f.osm.pbf" -f geojsonseq --add-unique-id=type_id --geometry-types=point,polygon \
    -o "$work/$f.geojsonseq" --overwrite
done
# The system Python is the one that sees the apt-installed shapely.
"${PYTHON:-/usr/bin/python3}" "$here/prepare.py" "$work/food.geojsonseq" "$work/borders.geojsonseq" "$work" > "$work/counts.md"
