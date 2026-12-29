-- Run with psql from the folder holding places.csv and areas.csv. Replaces both tables in one transaction.
\set ON_ERROR_STOP on
begin;
create temp table staging_places (id text, country text, name text, name_en text, kind text, lng float8, lat float8, tags jsonb) on commit drop;
create temp table staging_areas (code text, name text, wkt text, row_count integer) on commit drop;
\copy staging_places from 'places.csv' with (format csv, force_not_null (name_en))
\copy staging_areas from 'areas.csv' with (format csv)
truncate public.places, public.place_areas;
insert into public.places (id, country, name, name_en, kind, geog, tags)
  select id, country, name, name_en, kind, extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography, tags
  from staging_places;
insert into public.place_areas (code, name, area, row_count)
  select code, name, extensions.st_setsrid(extensions.st_geomfromtext(wkt), 4326), row_count from staging_areas;
commit;
