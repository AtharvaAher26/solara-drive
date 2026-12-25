# Contributing to SOLARA DRIVE

SOLARA DRIVE is an original endless scenic driving game for the browser. There
is no login and no build step — the game is plain ES modules with Three.js
vendored in `vendor/`.

## Run it

Serve the folder with any static server (ES modules need http, not file://):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

There is no automated test suite; check your change by driving it. `QA.md`
lists the current checks and known limits — work through the parts your change
touches, and try at least one Low/Medium quality preset as well as High/Ultra.

## Ground rules

- All geometry, textures, names and sounds are original or procedural. Only add
  assets that are original or CC0/CC-BY with credits; never commit licensed or
  ripped game assets. The detailed car body is a procedural placeholder — label
  it that way until a credited scan replaces it.
- Heavy graphics effects switch on only at High/Ultra, with mobile-safe caps.
  Keep Low/Medium rendering as before when you add an effect.
- No login, no tracking; settings, customization and best distance stay in
  `localStorage`.
- Keep the no-build-step setup: no bundler, no package install needed to run
  the game.
- One change per pull request, noting the biome, time of day, weather, quality
  preset and device (desktop or mobile touch) you tested on.
