# Lookout

A phone story about one fire behind Mount Hamilton, California, in a world where every phone, car and plane watches for smoke. It shows what that network would do for the crew: tell them where not to walk.

Open `index.html` through any web server. No build, no dependencies, no keys. English and Portuguese.

- `copy.js`: every word, in both languages. Numbers come from the data, never typed in.
- `app.js`: terrain, smoke and fire (WebGL 2), the story's camera and the scroll.
- `data.js`: made by `tools/` (`dem.py`, `osm.py`, `road.py`, `fire.py`, `export.py`, in that order).

## What is calculated
Real elevation (30 m) and real roads. For each observer, the height smoke must reach before the ground stops hiding it. Detection time = (that height + 1% of the distance + 10 m) / 20 m a minute. Fire spread is a simple wind and slope model: an illustration, never a forecast.

## Decisions
- Light is sight: gold land can be seen, blue land cannot.
- Scrolling is time. No snapping, no auto-scroll.
- Blue is civil observers, dark is the official camera, red is fire and engine.
- LCES frames the crew's screen because every wildland crew already works by it.

All rights reserved.
