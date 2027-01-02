#!/bin/sh
# Rebuilds facts.js, ground.js, earth.js and year.js from public data. Needs the packages listed in README.md
set -e
cd "$(dirname "$0")"
mkdir -p ../work/world
for s in dem cover road net cams fetch wide reach region year fire story light earth planet export; do echo "== $s"; python3 $s.py; done

# the months, the first minutes and the risk of the day
[ -f ../work/world/st_us.json ] || git show main:data/stations-us.json > ../work/world/st_us.json
for s in attack weather records portugal; do echo "== $s"; python3 $s.py; done
python3 reach.py first
for s in minutes alert months; do echo "== $s"; python3 $s.py; done

# one real day of airliners, 3.9 GB read straight through
mkdir -p ../work/world/air
for s in fetch count pack; do echo "== planes $s"; python3 planes.py $s; done
