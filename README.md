# aurelia-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ChelLenk/aurelia-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ChelLenk/aurelia-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Aurelia Vale** is an open world courier game in one static page. You are
the vale's courier: cross a 3400 × 2500-pace hand-painted valley — snowcap
north, pine forest, elder grove, patchwork wheat fields, golden meadows,
ash-rock forge country and a sandy western shore — on foot, by horse
cart (chestnut horse in harness, striped canopy, ribboned parcels,
lanterns) and by sailboat on the western sea and the river,
following the golden route over real roads between eighteen named landmarks —
Lantern Harbor, Ember Market, Windmill Hill, Tidewatch Light, Vale Keep,
Starfall Observatory, Mistral Falls, Elder Grove, Cinder Forge, the Sun
Shrine, Willow Village, South Dock, Saltmarsh Ferry, Pinewatch Camp,
Snowgate Pass, Gullspire Roost, Honeywick and Emberwick. A river cuts the east side in two,
crossed by two wooden bridges; snowcap mountains close the north, the sea
washes the west.

Eight parcels wait with eight givers, and twenty townsfolk offer sixteen
side errands (talk with F, arrive to complete) beside eighteen glowing
waystones that pay gold to couriers who detour to light them. Collect each one, follow the route
the road graph computes (Dijkstra over the landmark roads, drawn gold on
the minimap and the full map), and deliver it before the day fades to
dusk — ending with the Dawn Bell at the Sun Shrine. Discovering landmarks
pays gold, villagers have something to say, and the cart boosts, brakes
and leaves a dust trail. Every landmark is dressed for its trade: striped
market stalls under bunting, sailboats and gulls at the harbor, a
bannered keep, a domed observatory with a brass telescope, a rainbow in
the falls mist, sparks and chimney smoke at the forge, candles and the
hanging Dawn Bell at the shrine. Birds cross the vale, butterflies work
the flower meadows, clouds drift their shadows over the fields, and as
dusk falls the lamps light, fireflies rise and the first stars come out.
The full map (M) paints the same biomes with a glyph and nameplate for
every place, a compass rose, the golden route and a legend.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. No build step, no network,
no libraries — plain ES modules on a canvas, with all sound synthesized
in WebAudio.

- **W A S D / arrows** — walk, or drive the cart
- **SHIFT** — run on foot, boost in the cart
- **SPACE** — brake · **E** — enter / leave the cart or sailboat
- **M** — full world map with the golden route · **F** — talk / side errands

## Layout

- `game/index.html` — the page; `game/src/main.js` — game loop, input,
  quests, camera, and the deterministic `?shot=` scenes the screenshots
  were rendered from
- `game/src/world.js` — landmarks, road graph, route finding, river,
  quest chain, seeded scatter
- `game/src/render.js` — biome terrain, sea and river, dressed landmarks,
  courier and horse cart, HUD with day-to-dusk meter, minimap, glyph
  world map, title and win screens
- `game/src/audio.js` — synthesized pickup/delivery/bell/wind/cart audio
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  the dossier with `vendor/makefun-game.ts`)
- `screenshots/` — four real renders of the game (cover, driving a
  delivery, the world map, dusk at the Sun Shrine)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
