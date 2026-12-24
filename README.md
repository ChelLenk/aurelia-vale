# aurelia-vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/ChelLenk/aurelia-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/ChelLenk/aurelia-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Aurelia Vale** is an open world courier game in one static page. You are
the vale's courier: cross a 3400 × 2500-pace valley on foot and by cart,
following the golden route over real roads between twelve named landmarks —
Lantern Harbor, Ember Market, Windmill Hill, Tidewatch Light, Vale Keep,
Starfall Observatory, Mistral Falls, Elder Grove, Cinder Forge, the Sun
Shrine, Willow Village and South Dock. A river cuts the east side in two,
crossed by two wooden bridges; snowcap mountains close the north, the sea
washes the west.

Eight parcels wait with eight givers. Collect each one, follow the route
the road graph computes (Dijkstra over the landmark roads, drawn gold on
the minimap and the full map), and deliver it before the day fades to
dusk — ending with the Dawn Bell at the Sun Shrine. Discovering landmarks
pays gold, villagers have something to say, and the cart boosts, brakes
and leaves a dust trail.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server. No build step, no network,
no libraries — plain ES modules on a canvas, with all sound synthesized
in WebAudio.

- **W A S D / arrows** — walk, or drive the cart
- **SHIFT** — run on foot, boost in the cart
- **SPACE** — brake · **E** — enter / leave the cart
- **M** — full world map with the golden route · **F** — talk

## Layout

- `game/index.html` — the page; `game/src/main.js` — game loop, input,
  quests, camera, and the deterministic `?shot=` scenes the screenshots
  were rendered from
- `game/src/world.js` — landmarks, road graph, route finding, river,
  quest chain, seeded scatter
- `game/src/render.js` — terrain, landmarks, courier and cart, HUD,
  minimap, world map, title and win screens
- `game/src/audio.js` — synthesized pickup/delivery/bell/wind/cart audio
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  the dossier with `vendor/makefun-game.ts`)
- `screenshots/` — four real renders of the game (cover, driving a
  delivery, the world map, dusk at the Sun Shrine)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
