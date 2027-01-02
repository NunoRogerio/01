#!/bin/sh
# Rebuilds facts.js, ground.js and earth.js from public data. Needs the packages listed in README.md
set -e
cd "$(dirname "$0")"
mkdir -p ../work/world
for s in dem cover road net cams fetch wide reach region year fire story light earth planet export; do echo "== $s"; python3 $s.py; done
