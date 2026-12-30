# Loading South-East Asia (or any region) into SOLA's places database

This copies every named restaurant, cafe, fast-food place, pub and bar from OpenStreetMap into SOLA's own database,
so searches there are instant and never depend on the public map servers. Run it on your own computer.

1. Install Python 3.10+, then `pip install osmium`.
2. Download the region files from Geofabrik (https://download.geofabrik.de/asia/sea.html lists South-East Asia; the
   countries are listed there too). Files end in `.osm.pbf`. Download each country you want, for example
   Indonesia, Thailand, Vietnam, the Philippines, Malaysia/Singapore/Brunei, Cambodia, Laos, Myanmar, Timor-Leste.
3. From the project folder run (one or many files at once):

   `python scripts/import_food_places.py indonesia-latest.osm.pbf thailand-latest.osm.pbf`

   It asks for the project URL, the publishable key, and your SOLA email and password. These are the same public
   values as in `.env.local`. It never needs the secret key or the database password.
4. It can stop and be re-run: it remembers finished batches in `.food_import_progress.json`.

Options: `--no-ways` skips restaurants drawn as building outlines (faster, no disk use, but misses some places).
`--dry-run --out places.jsonl` only extracts, so you can check the numbers before uploading.

Good to know
- Only accounts listed in the `food_importers` table can mark areas as loaded. Yours has been added.
- The database grows by roughly 150 to 300 MB for all of South-East Asia. Check your Supabase plan's database size.
- Ways need a temporary file of about 1.5 GB for the biggest countries (Indonesia).
- Re-run it every few months to refresh. Searches also refresh any area they touch after 30 days.
- Squares along the edge of the loaded countries may be only partly loaded if the neighbouring country isn't. Those
  places are still found by the normal live search when a square is empty.
