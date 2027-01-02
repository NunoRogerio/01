# Lookout

One fire behind Mount Hamilton, California, told from every camera that could have seen it.

Lookout is not an app anyone opens. It is a feature inside the cameras of phones, cars, drones, planes and helicopters: it checks photos and video for smoke and shows nothing. What it finds goes to a data center, where detections are joined and checked. One alarm leaves for the CAL FIRE dispatch center, where a person approves it with what they need to decide in front of them: which stations, how many people, and two plans for the people nearby. The story follows that chain. The only time anyone sees Lookout is when they have to leave.

Open `index.html` through any web server. No build, no dependencies, no keys. English and Portuguese, light and dark.

- `copy.js`: every word, in both languages. Numbers come from `facts.js`, never typed in.
- `story.js`: scenes, camera, markers, controls. Scrolling is time.
- `world.js`: the ground, light, trees, buildings, fire and smoke (WebGL 2). Knows nothing about the story.
- `facts.js`, `ground.js`: made by `tools/run.sh`, from public data, in about three minutes.

## The scenes
1. Everyone is a lookout
2. There is no app to open: four cameras, each from a real place
3. A fire starts
4. What the mountain camera can see
5. What every camera can see
6. A car sees it: what leaves the car, and what stays
7. A second camera makes it a place
8. Data center: joins, rules out, measures. One alarm leaves
9. CAL FIRE approves the alarm, at the dispatch center. You decide
10. Which stations, how many people
11. Two plans: this wind, and if it turns
12. Smith Creek rolls
13. The direct way in looks good
14. A gust, far away
15. Nobody walks down (LCES)
16. The evacuation order: the only time you see it
17. The wind turns
18. What 20 minutes change
19. The whole chain, what is true today, imagined, assumed, and what to ask a firefighter

## What is real
Elevation at 10, 30 and 140 m (USGS, AWS Terrain Tiles). Vegetation at 10 m (ESA WorldCover 2021). Roads, buildings and fire stations (OpenStreetMap). The trees stand where the satellite sees trees; the shadows are the ones these hills cast.

## What is calculated
- **Who sees it, and when.** For each camera, the height smoke must reach before the ground stops hiding it. Time = (that height + 1% of the distance + 10 m) / 20 m a minute.
- **The fire.** Fastest-path spread on a 10 m grid with wind, slope and the real vegetation. Nobody fights it. An illustration, never a forecast.
- **Stations.** Shortest time by road, 40 km/h on the mountain, one minute to leave.
- **How many engines.** The perimeter an hour after the alarm, divided by what a crew of three closes in an hour (NWCG initial action rates, weighted by what burns here).
- **The homes.** When the fire reaches each building, and when it cuts Highway 130 on each side.

## Decisions
- Light is sight: gold land can be seen, blue land cannot.
- The camera sends the smoke, the direction, the place and the time. Never the video. So it fits in a satellite message where there is no signal.
- CAL FIRE approves the alarm, at its dispatch center, never the data center.
- Evacuation is ordered by the sheriff. Lookout prepares the zones, the ways out and the hour each one closes.
- Blue is a civil camera, dark is the official one, red is fire and those who go to it.
- The card at the top says what time it is and who has the information now.
- No snapping, no auto-scroll. Between words the land opens to the whole screen.
- LCES frames the crew's screen because every wildland crew already works by it.

All rights reserved.
