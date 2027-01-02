# Lookout

One fire behind Mount Hamilton, California, told from every camera that could have seen it, and the network that links them.

Lookout is a feature inside the cameras of phones, cars, drones, planes, helicopters and satellites. It checks photos and video for smoke. What it finds goes to a data center, where detections are joined and checked. One alarm leaves for the CAL FIRE dispatch center, where a person approves it and assigns the stations. Nobody has to open it, but whoever has it can see what they helped find. The cameras already exist; what it adds is the data network between them.

Open `index.html` from any web server. No build step, no dependencies, no keys.

## The story, scene by scene

1. Everyone is a lookout
2. You never have to open it: six ordinary cameras
3. A fire starts
4. What the official cameras could see within three minutes
5. What every camera could see
6. A car sees it first. What leaves the car
7. A second camera makes it a place
8. Data center: joins, rules out, measures. One alarm leaves
9. CAL FIRE approves the alarm, at the dispatch center. You decide
10. Which stations, how many people
11. Two evacuation plans, approved in advance
12. The engine rolls, a satellite sizes the fire on the way
13. The direct way in
14. The gust, eight minutes away
15. Nobody walks down
16. The evacuation order
17. The wind turns
18. **The same fire, twice**: response time today and with Lookout
19. **The driver finds out**: one notification that evening
20. **The driver's app**: minutes given to firefighters, what his detection set in motion, his cameras, the land he watched and the real fires that began on it
21. **One network**: the real land, today's cameras against everyone's, data running to the data center, the alarm to CAL FIRE, stations assigned and sent
22. **California**: every real fire of 2026, and how many of each 100 would be in sight within five minutes: 26 today, 67 with Lookout in one car and phone of every 100, 94 with everyone
23. **The planet**: a year of real fires, who lives near them, and the satellites for where nobody does
24. Rules of the network, what is true, imagined and assumed, and what to ask a firefighter

The corner opens a list of places to go. "Summary" on the first screen goes straight to 21.

## What is real

The ground (10, 30 and 140 m around the fire, 250 m for California), what grows on it, roads, buildings, stations, the official cameras at their real sites, traffic on each road, where people live, and the fires of 2026. What each camera sees, every driving time, every walking time and every moment the fire reaches a house or the road is worked out on that ground by the scripts in `tools/`. Nothing is typed in by hand.

The fire, the driver, his week and the people out in these hills that afternoon are imagined. There is one car every 2 km, the pace counted west of the observatory; to the east nobody counts. CAL FIRE took no part. The spread model is a simple one, with nobody fighting the fire. It is an illustration, never a forecast. What is assumed is listed on the last screen.

## Files

- `copy.js` every word, in English and Portuguese
- `story.js` scenes, camera moves, labels, the driver's app
- `world.js` the ground, light, fire and smoke (WebGL 2)
- `wide.js` California and the globe, in the same space and unit as `world.js`: one camera goes from a hillside to the planet
- `app.css` one page colour, one ink, one glass
- `facts.js` numbers the story says, made by `tools/story.py`, `tools/region.py` and `tools/planet.py`
- `ground.js` elevation, light, land cover, lines of sight and the fire, made by `tools/export.py`
- `earth.js` the region, California and the globe, made by `tools/planet.py`

## Rebuilding the data

    pip install numpy scipy pillow scikit-image mapbox-vector-tile numba shapely tifffile imagecodecs h5py
    sh tools/run.sh

Downloads public data into `work/` (not in git). About 15 minutes the first time.

## Decisions

- Lookout works without being opened. Whoever installs it can see a page with what they helped find (2 January 2027; before, it only ever showed the evacuation order).
- CAL FIRE approves the alarm, at its dispatch center, never the data center.
- Video never leaves the device. Only the smoke, cut out, with a direction, a place and a time.
- No points and no rankings in the app. Some arsonists want the recognition of having found the fire.
- "Today" means every official camera on the public list, not one. This moved the first sight without Lookout from 14:27 to 14:18, and the gain from 20 minutes to 11.
- It does not take everyone. One in 100 already does most of the work, because most fires begin near busy roads.
- A 911 call could come sooner than any camera. There is no public data on when and where people call, so it is not counted, and the last screen says so.
- Gold is land where somebody would see smoke. Blue is land where nobody would. The same on a hillside, in California and on the globe.
- Civil cameras are blue. The fire and those who go to it are red.
- Motion belongs to the reader: scrolling is time. Nothing snaps and nothing plays by itself except smoke, wind and traffic.
