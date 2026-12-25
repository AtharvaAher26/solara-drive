# SOLARA DRIVE — QA checklist

## Automated / verified in build
- [x] `node --check js/game.js` passes
- [x] Headless Chromium screenshots: forest day, town day, mountain golden
- [x] No console page errors in headless run (only Three.js Clock deprecation)
- [x] GitHub Pages returns HTTP 200 after deploy
- [x] v2.1.0 headless Chromium (Ultra, golden lake + day forest): post pass,
  cube reflections, cascaded shadows render, no page errors

## Manual playtest (real GPU / phone)
- [ ] Launch feel: 0–100 km/h brisk, top speed ~230 km/h
- [ ] Steering at speed does not twitch; low-speed turns tight
- [ ] Handbrake + steer at 80 km/h produces controllable slide + smoke
- [ ] Brake from 150 km/h stops firmly; S again reverses
- [ ] Rain (R) noticeably reduces grip; snow more
- [ ] Guardrail scrape bounces/slides, no sticking or tunneling
- [ ] Traffic contact pushes out, no overlap lock
- [ ] Offroad slows + rumbles; bridge rails keep car on deck
- [ ] All 5 bodies, paints, liveries, finishes, wheels render correctly
- [ ] Day/golden/night (T), weather (R), cameras (C), photo (P) save PNG
- [ ] Mobile touch pedals/steering; HUD readable; FPS acceptable
- [ ] Settings persist after reload; best distance updates
- [ ] Tab switch auto-pauses; Esc menu resumes cleanly
