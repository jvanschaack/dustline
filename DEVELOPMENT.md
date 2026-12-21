# Dustline development log

Dustline stays a single HTML file with procedural Three.js graphics and Web Audio. Open it directly with WebGL and network access for Three.js 0.160.0. Run `node --test` from the repository root for regression checks. No build step or CI workflow existed at kickoff.

## Current priorities

1. Restore chest hit detection and weapon timing on `codex/combat-hit-zones`. Verify bot lethality in both modes.
2. Improve Mill Creek lighting and sky across all three weather settings (#1).
3. Address upstairs objectives (#2), through-wall interactions and the bridge mantle bypass (#3).

## 1 · Cyber Attack rounds and objectives

On `codex/cyber-rounds`, an unarmed squad wipe ends the round on the next tick. A mutual wipe draws. An armed EMP still requires a defuse if defenders survive, including in overtime. One contextual marker replaces three competing labels. The fuse takes over the scoreboard clock.

Compared with `16dc5c2`, all six baseline simulated rounds waited 30 seconds after a wipe. In six follow-up rounds, five wipes resolved on the next tick and one round ended by detonation. Seed 42, 60 Hz, default bots, idle human slot. Shorter rounds change subsequent random sequences. An independent full match reached 2–6. All 11 Node tests passed.

Automated Chromium input covered deploy, movement and firing. Rendered captures use fixed simulation frames (the FPS label has no sample yet). [Before](docs/cyber/base-take.jpg) · [After](docs/cyber/rounds-take.jpg) · [Armed](docs/cyber/rounds-defuse.jpg).

Baseline at 1280×720 in headless Chromium with SwiftShader measured 175 ms mean frame interval over 24 frames and 71.6 ms for 600 simulation ticks. Follow-up measured 170 ms and 79.7 ms respectively. These short software-rendered samples do not predict desktop GPU performance. No human playtest or controller coverage.
