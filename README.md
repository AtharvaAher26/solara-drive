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
(gloss/matte/metallic/pearl), wheel styles, quality presets. Saved in localStorage.

Built with Three.js (vendored in `vendor/`). All geometry, textures and names are
original/procedural.
