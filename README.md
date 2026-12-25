# SOLARA DRIVE

Original endless scenic driving game for the browser. No login, no build step.

Drive an endless winding route through Pinehaven Forest, Solmere Town, Lake Miren,
Kestrel Pass, Azure Coast and Skyreach Bridge, with checkpoints every kilometre.

## Run locally
Serve the folder with any static server (ES modules need http, not file://):

    python3 -m http.server 8000
    # open http://localhost:8000

## Controls
- W A S D / arrows — drive & steer
- SPACE — handbrake / drift
- C — camera (chase / hood / top)
- P — photo mode (drag orbit, scroll zoom, Save PNG)
- T — time of day (day / golden hour / night)
- R — weather (clear / rain / fog / snow)
- M — engine sound
- Esc — menu / customization
- Mobile: on-screen steering, gas, brake, drift

## Customization
5 original car bodies, paint colors + custom picker, liveries, finishes
(gloss/matte/metallic/pearl), wheel styles, quality presets
(Low / Medium / High / Ultra). Saved in localStorage.

## Graphics (High / Ultra only, mobile-safe caps)
Heavy effects switch on only at High/Ultra; Low/Medium render as before.
1. Detailed car body — panel gaps, projector lenses, mesh grille, plate,
   fin antenna, wipers, treaded tyres. This is a detailed **procedural
   placeholder**: no photoscanned model is bundled (a CC0/CC-BY scan with
   credits can replace the body later).
2. Clearcoat metallic-flake paint (flake normal + roughness maps).
3. Dynamic reflections — a cube camera at the car refreshes paint/glass/
   water/chrome env maps several times a second.
4. Parallax occlusion mapping on asphalt, rock and gravel.
5. Leaf translucency — backlit foliage glow + wrap light.
6. Cascaded shadows — tight near cascade around the car + wide far cascade.
7. Ripple water — animated layered ripple normals.
8. Volumetric smoke — soft growing billboard puffs (drift / exhaust / dust).
9. Heat haze — rising shimmer behind the car (post pass).
10. God rays — radial light shafts toward the sun (post pass).
11. Motion blur — radial speed blur, car centre stays sharp (post pass;
    screen-space approximation, not a per-object velocity buffer).

## Features
- Driving physics: speed-sensitive steering, drift model, suspension,
  body roll/pitch, wet-weather grip, traffic collisions
- Settings: steering sensitivity, volume, camera shake, FPS counter,
  reduce motion, high-contrast HUD, large text; adaptive resolution
- First-run tutorial, best-distance save, loading + error states

See [CHANGELOG.md](CHANGELOG.md) and [QA.md](QA.md).

Built with Three.js (vendored in `vendor/`, MIT license). All geometry,
textures, names and sounds are original/procedural. No login, no tracking;
settings and best distance are stored only in your browser (localStorage).
