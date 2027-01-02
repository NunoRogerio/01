#!/bin/sh
# Rebuilds facts.js and ground.js from public data. Needs: pip install numpy scipy pillow scikit-image mapbox-vector-tile
set -e
cd "$(dirname "$0")"
for s in dem cover road net fire story light export; do echo "== $s"; python3 $s.py; done
