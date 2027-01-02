# Lookout

One fire behind Mount Hamilton, California, told from every camera that could have seen it, and the network that links them.

Lookout is a feature any brand can put in its cameras: phones, cars, drones, planes, helicopters, satellites, and leisure cameras such as helmets, glasses and trail cameras. It checks photos and video for smoke. Every camera sends the same message, whatever its brand: the smoke cut out, a direction, a place and a time. It goes to a data center, where detections are joined and checked. One alarm leaves for the CAL FIRE dispatch center, where a person approves it and assigns the stations. Nobody has to open it, but whoever has it can see what they helped find. The cameras already exist; what it adds is the data network between them and firefighters.

The story speaks to CAL FIRE.

Open `index.html` from any web server. No build step, no dependencies, no keys.

## The story, scene by scene

1. Everyone is a lookout
2. You never have to open it: nine ordinary cameras, from orbit down to a trail
3. **It warns before there is a fire**: the risk of a real day, 3 August 2026, and what each level sends to people
4. A fire starts
5. What the official cameras could see within three minutes
6. What every camera could see
7. A car sees it first: the car, where its camera sits, what it sees and what leaves it
8. A second camera, on a rider's helmet, makes it a place and an alarm
9. Any brand, the same message: seven objects, each with its camera, and only the values change
10. Data center: joins, rules out, measures. One alarm leaves
11. CAL FIRE approves the alarm, at the dispatch center. You decide
12. Which stations, how many people
13. Two evacuation plans, approved in advance
14. The engine rolls, a satellite sizes the fire on the way
15. The direct way in
16. The gust, eight minutes away
17. Nobody walks down
18. The evacuation order
19. The wind turns
20. The driver finds out: one notification that evening
21. The driver's app: minutes given to firefighters, what his detection set in motion, his cameras, the land he watched
22. **The minutes nobody knows about**: a typical fire from the first flame to the first engine. Lookout only changes the first part
23. The same fire, twice: response time today and with Lookout
24. **The first minutes decide the size**: this fire minute by minute, then 11,433 fires in California by their size when found, 148,697 in Portugal by how long the first crew took, and the state's own goal
25. One network: today's cameras against everyone's, candidates running to the data center, the alarm to CAL FIRE, stations assigned and sent
26. No ignition unknown: every real fire of 2026 in California, and how many of each 100 would be known within five minutes: 26 today, 60 if one brand joins, 93 if all do
27. **2026, month by month**: fires, land burned, first engine, buildings, lives and cost, today and with Lookout
28. The planet: a year of real fires, who lives near them, and the satellites for where nobody does. It turns under a finger
29. **Beyond people**, a concept: the same camera under every airliner, with the 83,527 real flights of 3 August 2026
30. Rules of the network, what is true, imagined and assumed, and what to ask a firefighter

One swipe is one step, 54 in all. The line at the top has one part for each chapter. The corner opens a list of places to go. "Summary" on the first screen goes straight to 22.

## What is real

The ground (10, 30 and 140 m around the fire, 250 m for California), what grows on it, roads, buildings, stations, the official cameras at their real sites, traffic on each road, where people live, and the fires of 2026. What each camera sees, every driving time, every walking time and every moment the fire reaches a house or the road is worked out on that ground by the scripts in `tools/`. Nothing is typed in by hand.

The fire, the driver, his week and the people out in these hills that afternoon are imagined. There is one car every 2 km, the pace counted west of the observatory; to the east nobody counts. CAL FIRE took no part. The spread model is a simple one, with nobody fighting the fire. It is an illustration, never a forecast. What is assumed is listed on the last screen.

## Files

- `copy.js` every word, in English and Portuguese
- `story.js` scenes, camera moves, labels, the driver's app
- `world.js` the ground, light, fire and smoke (WebGL 2)
- `wide.js` California and the globe, in the same space and unit as `world.js`: one camera goes from a hillside to the planet
- `app.css` one page colour, one ink, one glass
- `things.js` the objects that carry a camera, as pictures, with the place of the lens in each, made by `tools/objects.py` and `tools/things.py`
- `year.js` the months of 2026, the first minutes and the risk map, made by `tools/months.py`
- `air.js` one real day of airliners and the fires far from people that they would have passed, made by `tools/planes.py`
- `facts.js` numbers the story says, made by `tools/story.py`, `tools/region.py`, `tools/year.py` and `tools/planet.py`
- `ground.js` elevation, light, land cover, lines of sight and the fire, made by `tools/export.py`
- `earth.js` the region, California and the globe, made by `tools/planet.py`

## Rebuilding the data

    pip install numpy scipy pillow scikit-image mapbox-vector-tile numba shapely tifffile imagecodecs h5py orjson
    sh tools/run.sh

Downloads public data into `work/` (not in git). About 40 minutes the first time. The objects need Blender (`pip install bpy`, in an environment of its own): `python tools/objects.py`, then `python3 tools/things.py`.

## The estimates of 2026

Each real fire of 2026 is run again with the alarm it would have had.

- **Today's alarm** is the first official camera that could see smoke, or a call seven minutes after anybody could. Seven is the value at which cameras win as often as the state says they do, a little over half the time.
- **Lookout's alarm** is two cameras of anybody, or one official camera.
- **The drive** is the distance to the nearest station, 35% longer by road, at 45 and then 60 km/h, after three minutes to roll out.
- **The size** follows from how often fires outgrow 4, 40 and 400 ha as minutes pass, measured in Portugal's register, which writes down both the alert and the first crew. California writes down the alert only.
- **+ crews** are crews already halfway there on days of severe or extreme risk, by the state's own table of wind, heat and dry air (Cal OES, 2025).
- Cost follows size. Buildings follow size. Lives get no estimate.

What comes out is less than one would hope, and it stays that way: 12% less land burned (6 to 20%), 24% with crews near. The gain is largest in the fires that get away: 22% fewer.

## Airliners, a concept

`python3 tools/planes.py fetch`, then `count` and `pack`. It reads one day of flights from adsb.lol (Open Database License), 3.9 GB, straight through, and keeps only the airliners: 24,887 of them, 83,527 flights, about 7,100 in the air at once. A gap with no receiver is filled by a straight flight when the speed and the height at both ends fit.

"Near" is within 50 km, or five times the plane's height. For every fire of the planet more than 5 km from people, it asks how likely an airliner is to come near in the hour after it starts. Canada 55 in 100, Australia 39, the Brazilian Amazon 36, southern Africa 6, Siberia 4. With 30 km instead: 45, 31, 26, 4, 3. Few people listen for planes in Siberia and in parts of Africa, so the real figures there are higher.

## Decisions

- Lookout works without being opened. Whoever installs it can see a page with what they helped find (2 January 2027; before, it only ever showed the evacuation order).
- The story speaks to CAL FIRE, and any brand of camera can adopt the system (2 January 2027).
- CAL FIRE approves the alarm, at its dispatch center, never the data center.
- Two cameras make an alarm. An official camera counts alone, because somebody can turn it and look. In California this costs almost nothing when every brand is in (94 to 93 of each 100 fires within five minutes) and a lot when only one is (67 to 60). That is the case for being open to all.
- The data center belongs to no brand. Otherwise the others would stay out.
- Alarms reach CAL FIRE on the screens its dispatch center already uses.
- Video never leaves the device. Only the smoke, cut out, with a direction, a place and a time.
- No points and no rankings in the app. Some arsonists want the recognition of having found the fire.
- "Today" means every official camera on the public list, not one. This moved the first sight without Lookout from 14:27 to 14:18, and the gain from 20 minutes to 11.
- A 911 call, or somebody at a station, could be sooner than any camera. There is no public data on when and where people call, so it is not counted, and the last screen says so. Example: the Mines Fire of 26 July 2026 began 800 m from the Sweetwater fire station. By the same count no official camera sees it for 28 minutes, and the station yard does within four.
- Gold is land where somebody would see smoke. Blue is land where nobody would. The same on a hillside, in California and on the globe.
- Civil cameras are blue. The fire and those who go to it are red.
- One gesture, one step (2 January 2027; before, scrolling was time and nothing snapped). He liked the scroll and sometimes felt lost in it. Inside a step, time goes by itself.
- The months move by themselves, round and round, until they are paused or a finger takes them. The same piece in California and on the planet.
- Each camera is shown in the object that carries it, before the story looks through it. The objects have no brand.
- The point to insist on is the time between the first flame and the alert. An engine gets there within an hour in 99 of each 100 fires already, so "an hour" is no promise. "No ignition unknown" is.
- Airliners are shown as a concept and wear the word. No airliner we found looks for smoke. They already send weather readings (WMO, AMDAR), and in Japan they measure gases through a cabin window (ANA and JAXA, GOBLEU).
- Every number with Lookout is an estimate and says so. A study that disagrees about cost is linked on the last screen.
- Risk levels follow CAL FIRE's own words and the state's own table, never one of ours.
