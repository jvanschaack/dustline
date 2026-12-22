# Dustline development log

Dustline stays a single HTML file with procedural Three.js graphics and Web Audio. Open it directly in a WebGL browser. Three.js 0.160.0 and its license are embedded for offline use. Run `node --test` from the repository root for regression checks. No build step or CI workflow existed at kickoff.

## Run summary

Since `16dc5c2`, Dustline has grown into a portable offline shooter with four match modes, three timed drills and a Free roam map for practicing routes and bank shots. Take enemy radios in Salvage or save the ones your squad drops. Players can race across Mill Creek, follow the next Relay scout on the field map or send a pair upstairs or beneath either bridge from the map. Calling out a flanker can earn an assist. Cyber squads divide rescue and EMP duties and can smoke an exposed approach. Start on the center bridge or in the dry wash. The case can be picked up at a sprint. Downed players see help coming and can spend an unused smoke grenade to screen a rescue. Crates can resupply a group. Technician opens them faster and Medic shortens Cyber revives. Players can return frags, shove a charge off a teammate, use the lower bridge routes and change classes between lives. The optional Creek Relay route runs through two ground floors and the dry wash. The depot and flour mill signs help orient a crossing and dawn fog makes the creek a shorter-range fight. Choose between a fallen weapon and a refill in Deathmatch or Relay. Creek run retries compare each ring against the last finish and track shots on the move. Personal reports and portable profiles carry progress across sessions.

Rain, bridge markings and distinct stairwells help players read the terrain. Rematches can start from either end. A soldier’s weapon, reload and muzzle flash are visible across the lane. First-person hands work the magazine and EMP controls. The Skiff slide locks open on the last shot. The semi-automatic trigger can retain a click just before the next shot is ready. Squadmates can watch different approaches to a rally. Walls muffle footsteps, gunshots, grenade bounces and passing jets. Optional captions indicate the direction of nearby sounds. Chrome mouse fixes address vertical jumps and unintended edge turns. Home levels the view. Vertical mouse sensitivity can be adjusted independently. Hit arrows separate crossfire, and Steel and Swing show where the sight pointed before spread.

The first hundred cycles also reduced scenery and weapon draw calls and cut combined route search time from 411 to 202 ms in six paired simulations with identical routes. Automated results cover scripted play. Human feedback is still needed on mouse feel, squad balance and match pacing.

## Current priorities

1. Test prone fire with the Rampart, review the sight picture and check difficult creek crossings. Retest physical mouse feel in Chrome.
2. Check small-team Relay travel and shutouts in human play. See [#30](https://github.com/jvanschaack/dustline/issues/30).
3. Check Salvage pickups around the side switch with human players. See [#146](https://github.com/jvanschaack/dustline/issues/146).
4. Check depot pressure with human players before tuning lethality. See [#19](https://github.com/jvanschaack/dustline/issues/19).

Optional browser checks use Chromium and `playwright-core` (tested with 1.66.1). Install separately, set `NODE_PATH` to that node_modules directory and run each `tests/*.playwright.cjs` with Node. These tools are only used for development.

## 1 · Cyber Attack rounds and objectives

In [PR #4](https://github.com/jvanschaack/dustline/pull/4), an unarmed squad wipe ends the round on the next tick. A mutual wipe draws. An armed EMP still requires a defuse if defenders survive, including in overtime. One contextual marker replaces three competing labels. The fuse takes over the scoreboard clock.

Compared with `16dc5c2`, all six baseline simulated rounds waited 30 seconds after a wipe. In six follow-up rounds, five wipes resolved on the next tick and one round ended by detonation. Seed 42, 60 Hz, default bots, idle human slot. Shorter rounds change subsequent random sequences. An independent full match reached 2–6. All 11 Node tests passed.

Automated Chromium input covered deploy, movement and firing. Rendered captures use fixed simulation frames (the FPS label has no sample yet). [Before](docs/cyber/base-take.jpg) · [After](docs/cyber/rounds-take.jpg) · [Armed](docs/cyber/rounds-defuse.jpg).

Baseline at 1280×720 in headless Chromium with SwiftShader measured 175 ms mean frame interval over 24 frames and 71.6 ms for 600 simulation ticks. Follow-up measured 170 ms and 79.7 ms respectively. These short software-rendered samples do not predict desktop GPU performance. No human playtest or controller coverage.

## 2 · Hit zones and weapon recovery

In [PR #5](https://github.com/jvanschaack/dustline/pull/5), chest hits now use torso damage. The larger arm volume previously covered almost the entire chest. Bolt and pump recovery survive swapping, and melee recovery remains shared. Sustained automatic fire carries fractional ticks without banking shots while idle.

All 19 Node tests passed. At eight steady tick rates from 45 to 240 Hz, a minute of continuous test fire without reloads yielded 750 Rift, 900 Flicker and 650 Rampart shots. At 60 Hz the previous counts were 720, 850 and 600. Automated Chromium movement and firing passed. Eight 90-second TDM simulations per build with default bots and an idle human slot saw 319 total kills before and 332 after. Eight hardcore Cyber rounds each saw four plants before and five after. These small, divergent samples warrant follow-up with human input.

## 3 · Mill Creek light

In [PR #6](https://github.com/jvanschaack/dustline/pull/6), the sky and gun follow the world light. Dusk casts long amber shadows and team markings stay visible against the barn. A repeated frame timestamp no longer corrupts movement and blacks out the scene. The procedural shader adds no passes or external assets.

Compared staged bridge scenes at 1280×720 in Chromium. Mean frame times with synchronous pixel readback over four warmed frames per condition were 139/135/133 ms before and 137/139/136 ms after (day/dusk/overcast, SwiftShader). Too short to infer a speed change. [Before dusk](docs/light/prelight-1play.jpg) · [Day](docs/light/lit-0play.jpg) · [Dusk](docs/light/lit-1play.jpg) · [Overcast](docs/light/lit-2play.jpg).

## 4 · Upstairs objectives and interaction reach

In [PR #7](https://github.com/jvanschaack/dustline/pull/7), bots travel via the staircases in the barn, mill, depot and farmhouse. Solid cover blocks interaction and smoke still permits it. In integrated Chromium tests, all four isolated bots revived a teammate upstairs and then planted. All 144 sampled EMP drops were recovered. Attic ledges above the main upper floor remain outside the navigation grid. All 19 Node tests and 18 lighting cases passed.

### Design review after four cycles

Rounds now resolve sooner, center-mass hits count, and the light and objective marker make the battlefield easier to read. The squad can reach more rescues, but the player still has little influence over where allies go. Try a short rally command with existing navigation, preserving urgent defense, revives and combat. Test solo play, unreachable points and command spam. Reconsider after observing bots in motion. Keep the single-file distribution and avoid adding a command menu.

## 5 · Squad rally

In [PR #8](https://github.com/jvanschaack/dustline/pull/8), press T on open ground to send up to two allies to separate positions near you. The order lasts 14 seconds or until cancelled. Friends still fight and revive, carriers disengage and planting clears the order. The minimap rings, arrival count and blue timeout bar show progress.

An independent check saw both allies arrive on 15 spawn calls across both sides and modes. Fixed a window sill case discovered during review. Node and browser checks cover input spam, arrivals, cancellation, expiry, solo play, caller death and EMP priorities. [Before](docs/rally/rally000.jpg) · [After](docs/rally/rally045.jpg) · [Four-second bridge maneuver](docs/rally/rally.webm). This is an automated staged encounter rendered at 15 simulation frames per second, without audio.

## 6 · Mantle clearance

In [PR #9](https://github.com/jvanschaack/dustline/pull/9), the player lifts first and then moves over a ledge. The full body must clear the route, including any ceiling. Tested all stances, both bridges, spawn crates and low beams. A seeded Chromium sweep of 178,140 jumps sampled 40 points per accepted climb. The baseline found 1,142 clips in 8,297 climbs. The new path had none in 8,130 climbs. All 16 targeted scenarios, 19 Node tests and the lighting, access and rally suites passed.

Automated W and Space from the same position on the west bank previously took the player through the wall onto the road. Now the player stays on the bank. [Before](docs/mantle/before-bridge.jpg) · [After](docs/mantle/after-bridge.jpg).

## 7 · Loadout recovery

In [PR #10](https://github.com/jvanschaack/dustline/pull/10), damaged settings and kits no longer strand players at the loading screen. The browser preserves the last damaged save before writing repairs. A warning identifies session-only play if storage is blocked. The format and key remain unchanged.

Reproduced four startup failures and verified all four recovered. In automated Chromium input, Custom 02 retained its Lodestar and suppressor across a reload, corruption of another class and deployment. [Repaired lobby](docs/recovery.jpg). All 25 Node tests and four optional browser suites passed.

## 8 · Field guide and keyboard navigation

In [PR #11](https://github.com/jvanschaack/dustline/pull/11), the lobby, class editor, settings and first-match guide fit the tested desktop sizes from 640×480 to 1366×768. Mode and option controls have accessible names, toggle states and retained keyboard focus. The dialog restores focus after clicking empty space and pressing Tab. All 25 Node tests and the Chromium menu suite passed. [Before](docs/guide/before854-3.jpg) · [After](docs/guide/after854-3.jpg) · [Compact loadout](docs/guide/after640-4.jpg).

### Design review after eight cycles

Rally made the squad useful during a player-led maneuver without introducing a separate command menu. Retain its short timeout and priorities. Next focus on surviving combat. A small, fast grenade can land behind a player without clear warning, and the full-screen white flash is difficult to tolerate. Test directional feedback that respects cover and lets players decide when to run. Keep hardcore sparse. No human balance evidence yet.

Temporary worktrees for the merged combat, access and mantle branches have been removed. No owner decisions pending.

## 9 · Explosive threats and dark flashbangs

In [PR #12](https://github.com/jvanschaack/dustline/pull/12), live frags and sticky charges trigger a panned sound once. In standard play, a direction pointer and fuse ring warn of the soonest exposed explosive. Friendly fire rules, protection, cover and outgoing throws matter. Solid walls now block point-blank grenade and airstrike damage. The optional dark flashbang uses the same duration and fade as white.

All 25 Node tests and six Chromium suites passed. Regression tests include protection expiring exactly at detonation, audio cues under overlays, blocked blasts, a returning frag and flash pixel opacity. Sound event calls were checked programmatically. [Before](docs/grenades/before.jpg) · [After](docs/grenades/after.jpg).

## 10 · Prairie grass and idle rendering

In [PR #13](https://github.com/jvanschaack/dustline/pull/13), grounded tufts replace floating rectangular stalks. The same 6,650 instances now use 19,950 triangles instead of 79,800. The idle lobby skipped 21 redundant draws over five simulated seconds. Menu changes and resizes refresh on demand. On WebGL restoration, refreshing cached shadows recovered a pixel-identical lobby in Chromium.

Fixed camera tests in SwiftShader at 960×540 measured 125/94/101 ms before and 124/94/101 ms after at spawn, farmhouse and bridge (mean of 12 warmed frames each with synchronous readback). No material frame-time gain. The HUD frame counter reflects scripted timestamps. [Before](docs/grass/before.jpg) · [After](docs/grass/after.jpg). All 25 Node tests and six browser suites passed.

## 11 · Scoreboard and rematches

In [PR #14](https://github.com/jvanschaack/dustline/pull/14), mode-specific team tables replace simulated ping and irrelevant objective columns. A personal summary tracks best streak and headshot kills. Players can rematch with the same setup. Tab updates at most four times per second and keeps its scroll position. Scrolling no longer swaps weapons over the board.

All 25 Node tests and seven browser suites passed, including resets in both modes and 20-player layouts. The [before](docs/results/before.jpg) and [after](docs/results/after.jpg) frames show the same 75–69 Deathmatch result. This was a scripted simulation with assisted aiming and the player moved to the bridge on spawn to exercise combat, not a difficulty test.

## 12 · Steady aim and scope controls

In [PR #15](https://github.com/jvanschaack/dustline/pull/15), either Shift key steadies an optic. The new gauge shows breath remaining and recovery. After four seconds of steady aim, half the reserve must recover before it can engage again. Toggle aim is opt-in and saved. Melee, reload, weapon changes and death clear it.

In the baseline at 60 Hz, holding Shift through exhaustion rapidly toggled steady aim. The new browser regression verifies no reactivation during the first 210 recovery ticks. All 25 Node tests and eight Chromium suites passed. [Original scope](docs/aim/before.jpg) · [Steady](docs/aim/steady.jpg) · [Recovering](docs/aim/recovering.jpg).

### Design review after twelve cycles

Player feedback and round pacing have improved. Avoid adding more persistent HUD elements. A short practice drill could let players try weapons, scopes and recoil without being shot on spawn. Prototype it in an isolated branch. Validate sight lines, reset behavior, score integrity and normal match rules before shipping. Human difficulty testing and attic routing remain open. All current tests use automated input or simulation.

### Continuity

Work from a clean `main` after merging each focused branch. Check GitHub for open work and verify `git worktree list`. Browser tooling for this run was installed outside the game under the system temporary directory in `dustline-qa/node_modules`. No required CI checks or unresolved owner decisions at this checkpoint.

## 13 · Steel drill

In [PR #16](https://github.com/jvanschaack/dustline/pull/16), the lobby offers a 30-second challenge on the Mill Creek bridge. Try the active class against seven plates with real recoil, reloads, unlimited reserves and a saved personal best. Each hit changes the active plate. The timer waits for the first shot. Changing class while paused takes effect on retry.

All 25 Node tests and nine Chromium suites passed. Independent simulation checked 1,120 sample rays, all six weapons and transitions back to Cyber Attack. Fixed mistaken horizontal cues for targets above or below the scope. [Start](docs/drill/start.jpg) · [Hit](docs/drill/hit.jpg) · [Results](docs/drill/results.jpg) · [Four seconds of scripted aim](docs/drill/run.webm). The scripted player fired five shots, then let the timer run out. Human scoring difficulty remains unmeasured.

## 14 · Firing effects and sight alignment

In [PR #17](https://github.com/jvanschaack/dustline/pull/17), spent cases tumble away from the aiming point. A shared procedural flash follows the muzzle and stays off for suppressed first-person shots. The iron and reflex sights stay on the camera ray through automatic fire. Swapping weapons no longer carries a flash to the new gun.

[Hip fire before](docs/firing/oldhip.jpg) · [After](docs/firing/newhip.jpg) · [Reflex before](docs/firing/oldsight.jpg) · [After](docs/firing/newsight.jpg). These are scripted Chromium frames at 17 ms after firing. Removing duplicate effects changes the sequence of random samples, including individual shot spread, while preserving the distribution and fire rates. All 25 Node tests and nine Chromium suites passed. The casing pool capped at 56 and cleared on expiry. Independent testing observed stable renderer resource counts over 600 swaps.

## 15 · Weapon switching

In [PR #18](https://github.com/jvanschaack/dustline/pull/18), each vertical wheel gesture switches once. Horizontal swipes, pinch zoom and trailing scoreboard scroll leave the weapon alone. Shift still allows vertical swaps while sprinting. Grenade throws, targeting and non-live phases ignore weapon scrolling. Number keys remain immediate.

The browser regression reproduced repeated draw delays before the fix. It now passes a 51-event burst, a mixed-axis swipe from independent review, simulated line and pixel scrolling, modifier keys and scoreboard handoff. All 25 Node tests and nine Chromium suites passed. Hardware trackpad sensitivity has not been evaluated.

## 16 · Deathmatch window guards

In [PR #20](https://github.com/jvanschaack/dustline/pull/20), each team with three or more living players can send one rifle, LMG or sniper bot to a creek-facing window. Guards hold up to ten seconds, then head for the stairs. Damage, close contact and rally orders interrupt the watch. Cyber and Steel drill skip assignments. Counting the human toward squad size fixed uneven 3v3 eligibility.

Across 48 automated 90-second rounds per build (seed 42, regular, 5+6 bots, idle player, sampled at 10 Hz), upper floor visits rose from 0 to 203, longest 19.7s including travel. Total team kills fell from 1,998 to 1,942 and the idle player died 48 times versus 33. The depot was strongest in a separate neutral simulation. Follow up in [#19](https://github.com/jvanschaack/dustline/issues/19). All 25 Node tests and ten Chromium suites passed. [Before](docs/windows/emptyfacade.jpg) · [After](docs/windows/facade.jpg) · [Inside the mill](docs/windows/mill.jpg). These use staged cameras during simulated matches.

### Design review after sixteen cycles

The drill helped reveal sight obstructions and the window guards make existing buildings useful beyond Cyber. Continue with environmental feedback. Shots currently pass through intact panes without a sound or mark. Keep the single-file format and reuse the existing effect pool. Avoid adding more HUD prompts. The current branch has no other worktrees or dependencies. After merge, resume from synchronized main and check open GitHub work.

## 17 · Breakable windows

In [PR #21](https://github.com/jvanschaack/dustline/pull/21), the two sides of a window break separately. Shots, knives, grenade impacts, nearby blasts and player vaults produce falling glass and directional audio. Broken panes last until the next round or lobby. Existing visibility, projectile paths and damage stay intact.

All 25 Node tests and eleven browser suites passed. Tests covered all 192 panes, shot damage, gunship fire, sound event counts, grenade previews, a 56-shard cap and exact matrix resets. Independent review verified crouched and prone mantles. Isolating renderer randomness yielded identical scores and final game random states across six paired 90-second simulations. These took 1.38s before and 1.47s after on one run without drawing. [Intact](docs/glass/glass002.jpg) · [Impact](docs/glass/glass006.jpg) · [Cleared](docs/glass/glass017.jpg) · [Scripted clip](docs/glass/pane.webm).

## 18 · Armory preview

In [PR #22](https://github.com/jvanschaack/dustline/pull/22), Create-a-Class shows the equipped primary, attachment effects, base damage, fire rate, capacity, falloff, aim time and reload. The existing renderer draws the game model once on menu refresh. Below 760px, a compact strip keeps all six stats. Inspecting the model revealed distorted scopes and suppressors and a floating sight, now corrected. Magazine text reports the actual extra rounds.

All 25 Node tests and twelve Chromium suites passed. Evidence includes all 25 combinations, paused reload continuity, idle rendering and eight display sizes. A Lodestar always uses the built-in scope, so its two optic choices produce the same image. [Before](docs/armory/prearm1366.jpg) · [After](docs/armory/arm1366.jpg) · [854×480](docs/armory/arm854.jpg) · [640×480](docs/armory/arm640.jpg).

## 19 · Field uniforms

In [PR #23](https://github.com/jvanschaack/dustline/pull/23), new silhouettes use shaped helmets, tape on three sides, armor, articulated sleeves and boots. Rigid parts share geometry and the renderer skips offscreen characters. [Close before](docs/uniforms/baseuniformclose.jpg) · [After](docs/uniforms/kitclose.jpg) · [Dusk](docs/uniforms/kitdusk.jpg) · [Distance before](docs/uniforms/baseuniformfar.jpg) · [After](docs/uniforms/kitfar.jpg). Staged Chromium views.

20 players, 1080×608 SwiftShader, 18 warmed draws with readback. Spawn, crossing and crowd means changed from 149.2/129.4/128.1 to 146.4/124.0/129.7 ms. CPU pose and batching time fell from 0.049/0.052/0.054 to 0.024/0.021/0.039 ms. With 19 visible characters, character triangles rose from 4,332 to 24,624 and batches from 9 to 10. No hardware FPS conclusion. All 25 Node tests and twelve browser suites passed. The overwatch test now isolates gameplay randomness from Three.js object creation across four simulations.

## 20 · Killcam playback

In [PR #24](https://github.com/jvanschaack/dustline/pull/24), the replay captures the fatal shot between regular samples, interpolates movement and reconstructs historical recoil, stride, grounding and glint. Space skips to spectating while redeploy and bleed-out timers keep running. Indirect kills show the cause without an unrelated shooter view. Flash effects no longer cover the skip prompt. The replay covers player poses and shooter traces. It does not rewind the environment or record explosives.

All 25 Node tests and thirteen Chromium suites passed. Checks include a yaw crossing ±π, lethal pellet, one recorded shot cue, skip, revive, exact respawn timing and a sniper switching to the pistol. [Before](docs/replay/before.jpg) · [After](docs/replay/impact.jpg) · [Staged three-second replay](docs/replay/killcam.webm). The scene uses scripted unit positions and a real simulated hit on a one-health player.

### Design review after twenty cycles

The bridge and upper floors now provide more readable crossfire. New art still fits the procedural game and avoids extra dependencies. Current priorities shift back to inputs and movement. Keep player timing changes separate from difficulty tuning. The only open issue is [#19](https://github.com/jvanschaack/dustline/issues/19) for human evaluation of depot pressure. No owner decision is blocking work. Resume from synchronized main after merging the replay branch.

## 21 · Sprint recovery and slides

In [PR #25](https://github.com/jvanschaack/dustline/pull/25), pulling the trigger during a sprint raises the weapon and preserves a quick tap until recovery. The weapon stays up for recoil. Sliding requires forward movement and follows actual momentum. Z queues a prone exit, shown on the HUD. Low ceilings block standing. Releasing controls on pause clears the tactical sprint double tap.

Before the fix, W and S together allowed a stationary slide of 5.6 m. Pistol taps disappeared at 45, 60, 120 and 240 Hz. Review also reproduced stray shots after warmup and revival. All 25 Node tests and fourteen Chromium suites passed, including cancellation and low cover. [Slide HUD](docs/sprint/slide.jpg) · [Scripted bridge run](docs/sprint/bridge.webm) at 15 simulated frames per second.

## 22 · Spectating and rescue

In [PR #26](https://github.com/jvanschaack/dustline/pull/26), arrows switch between living allies. A rescue in progress gets initial camera priority and a named progress bar that clears on interruption. Ally markers show bleed time and a smaller feed keeps the score visible at 640×400. A valid hold stays on the original casualty when another squadmate falls. New holds need four seconds left to succeed.

All 25 Node checks and fifteen browser suites passed. Independent simulation sampled 1,729 spectator frames. New checks cover interrupted holds, death of the watched ally, last-second rescue, solo play and overlapping EMP and rescue captions. Squadmates can still duplicate a rescue effort, with one reward. [Before](docs/rescue/before1080.jpg) · [After](docs/rescue/after1080.jpg) · [Compact](docs/rescue/after640.jpg) · [Teammate view](docs/rescue/live640.jpg).

## 23 · Reloads and ammunition

In [PR #27](https://github.com/jvanschaack/dustline/pull/27), R queues a reload during the Bracken or Lodestar cycle. A tap in the last 100 ms of the first shell can interrupt loading to fire it. The Bracken has a tube, red shells and a moving support hand. The HUD shows reload progress, suggests a usable weapon when reserves run dry, and keeps a cooked frag timer ahead of interaction prompts. Swaps silence the previous weapon’s action.

All 25 Node checks and sixteen browser suites passed. A 60 Hz run started reloads at 933 and 517 ms after a shot, both within a tick of the existing limits. Independent simulation found no ammo or cooldown errors in 36,000 ticks with 480 swaps. [Missed input](docs/reload/shellold.jpg) · [New animation](docs/reload/loading016.jpg) · [Scripted sequence](docs/reload/bracken.webm) · [Obscured fuse](docs/reload/fragold.jpg) · [Visible fuse](docs/reload/fragnew.jpg).

## 24 · Squad rescues

In [PR #28](https://github.com/jvanschaack/dustline/pull/28), one bot approaches each casualty. A spare ally covers the hold while the closest free runner or carrier pursues the EMP. The rescuer faces the casualty and crouches when sightlines permit. Enemy plants, threats and the round clock can interrupt or prevent a rescue. [Bridge before](docs/squad/before.jpg) · [After](docs/squad/after.jpg).

All 25 Node tests and seventeen browser suites passed. Twelve seeded 20-player rounds started with four casualties on the bridge and 4.2 seconds without perception. Peak simultaneous bot holds fell from 15 to four, with duplicate work dropping from 278 ticks per round to zero. All four revives finished in each trial. Mean simulation time measured 0.037 ms before and 0.043 ms after, excluding rendering. Combat and round lengths diverged after perception resumed. Independent review caught late plant and loose device failures, both now covered.

### Design review after twenty-four cycles

Movement and weapon timing now give players more control in close fights. Rescue teamwork and spectating make Cyber downtime easier to follow. These are scripted tests, so human evaluation of pressure remains open in [#19](https://github.com/jvanschaack/dustline/issues/19). The next opportunities are directional sound and a rotating fight around Mill Creek landmarks. Keep any prototype separate until bots, match flow and feedback work together. Single-file testing is still viable, though interactions between shared HUD prompts and input handlers need regression coverage. No pending owner decision. Resume from main after merging the squad branch.

## 25 · Field audio

In [PR #29](https://github.com/jvanschaack/dustline/pull/29), gunfire uses cached synthesized sounds, three-dimensional distance, stereo direction and a muffled tone behind solid cover. Close misses have a brief directional cue. No pellets or shots stopped short trigger it. Killcams suppress live positional effects. Sound synthesis has an independent noise source and overlapping peaks are limited.

Chromium rendered the same rifle through a doorway and a solid wall at 2 m. Energy behind the wall fell 86% relative to the doorway. Nineteen simultaneous shots at full volume peaked at 0.99, previously 5.20 before output clipping. A single offline render took 5.5 ms vs 13.8 ms, with first-use setup rising from 2.7 to 6.1 ms. This is a synthetic stress case. All 25 Node checks and eighteen Chromium suites passed. An independent reviewer verified actual shots, stance, cover and replay timing.

[Before](docs/audio/old.mp3) · [After](docs/audio/new.mp3) · [Left and right passes, alone then with gunfire](docs/audio/pass.mp3). The first two clips play a rifle locally, through a doorway, through a wall, suppressed, then the other five weapons. Recorded from the game’s Web Audio graph. No external samples.

## 26 · Relay

In [PR #31](https://github.com/jvanschaack/dustline/pull/31), the third match mode rotates every 40 seconds through Bridge, Mill Yard, Windmill, Silos and Station. Only uncontested time scores. A ten-second preview gives direction and distance. Bots spread inside the boundary, fight on approach and can send an early runner. Each player gets a zone-time column. Existing mode numbers stay intact, with Relay added at index 2.

All 25 Node checks and nineteen browser suites passed. An independent reviewer checked 3,096 isolated routes from 36 spawns to 86 destinations and caught a boundary rendering error and a one-second display error. Both are fixed. In 48 seeded Regular matches at 50 Hz, with equal bot counts of 2, 4, 6 or 9 per side plus an idle player at the edge, the first scorer won 29, 26 had lead changes and four were shutouts. See [#30](https://github.com/jvanschaack/dustline/issues/30) for human playtesting.

[Lobby](docs/relay/relaylobby.jpg) · [Contest](docs/relay/zone013.jpg) · [Holding](docs/relay/zone025.jpg) · [Windmill](docs/relay/relay2.jpg) · [Bridge to Mill Yard](docs/relay/rotation.webm). Staged positions and a scripted input sequence with bots reacting after the opening second.

## 27 · Farm pickups

In [PR #32](https://github.com/jvanschaack/dustline/pull/32), eight work trucks share two original procedural models with tapered cabs, grilles, hubs and contact shadows. Existing collision sizes remain intact. Two vehicles had intersected shed walls, so their centers moved from ±41 to ±37 on the x axis. [Before](docs/trucks/oldteal.jpg) · [After](docs/trucks/newteal.jpg) · [Dusk](docs/trucks/newdusk.jpg) · [Shed before](docs/trucks/preside.jpg) · [After](docs/trucks/postside.jpg).

All 25 Node checks and nineteen Chromium suites passed. Browser checks cover all four approaches to every pickup and cab impacts. Independent review verified the new positions. At 1080×608 in SwiftShader, two isolated 12-draw runs per version with 20 players averaged 149.9→150.4 ms at spawn, 125.2→125.4 ms at the crossing and 124.8→126.2 ms near a truck. Draw calls stayed level or fell by two. Close-view triangles rose from 99,720 to 109,692.

## 28 · Wind at Mill Creek

In [PR #33](https://github.com/jvanschaack/dustline/pull/33), two working windmills share a procedural rotor. The grass shader bends blade tips in waves, strongest on overcast days. Pausing freezes both effects. The static shadow map omits the wheels to avoid stale shadows. [Before](docs/wind/windoldclose.jpg) · [After](docs/wind/windnewclose.jpg) · [Dusk](docs/wind/windnewbarn.jpg) · [Scripted 20 Hz clip](docs/wind/mill.webm).

25 Node checks and 19 Chromium suites passed. Independent review checked the live uniforms and caught a spoke gap, fixed before the final lighting rerun. Two 12-draw samples per version at 1080×608 with 20 players in SwiftShader averaged 150.3→147.9 ms at spawn, 128.8→124.0 at the crossing and 117.8→121.8 near the mill. Draw calls changed by +4, −1 and zero respectively. This small sample shows variability and cannot establish a speedup.

### Design review after cycle 28

Relay gives the farm landmarks tactical value and makes rotation a team decision. The new sounds and landmarks support that loop without more HUD prompts. Hold off on more modes until we have player feedback on travel and early leads. Prioritize control over camera motion and check whether long lives strand players without ammo. Keep progression focused on earned match rewards and improving drill times for now. The lighting suite is growing, so give the next settings work its own focused scenarios.

## 29 · Reduce camera motion

In [PR #34](https://github.com/jvanschaack/dustline/pull/34), Settings can turn off blast and damage shake, head bob, weapon bob and cosmetic weapon lag. The first default follows the system motion preference. A saved choice overrides it. Shot recoil, breathing, zoom and weapon actions stay intact. [Before](docs/motion/before.jpg) · [After](docs/motion/after.jpg) · [Scripted comparison](docs/motion/steady.webm) with the standard view on the left and reduced motion on the right.

25 Node checks and 20 Chromium suites passed. The new browser check verifies keyboard selection, persistence, 60 poses with artificial shake, ray alignment and zoom. Human comfort still needs evaluation.

## 30 · Field resupply

In [PR #35](https://github.com/jvanschaack/dustline/pull/35), enemy eliminations leave a pouch for the opposing squad for 30 seconds. It adds up to one primary magazine in reserve on contact. Revived soldiers cannot drop a second pouch in the same life. Capturing a supply crate refills both reserves alongside its streak reward. Bots break off captures under fire. The drill stays separate.

The old default loadout ran dry in 28 seconds of sustained scripted fire and a captured crate gave no ammunition. In the new clip, walking over a pouch takes the Rift from 0/0 to 0/30, then R loads 30/0. Independent review caught a scope obstruction and a bot picking free pistol ammo over recovered shells. Both now have regressions. Bots still have an emergency magazine when completely out. All 25 Node checks and 21 Chromium suites passed. Three 20-player simulations of the initial implementation completed without reserve overflow.

[Before](docs/ammo/ammooldfind.jpg) · [After](docs/ammo/ammonewfind.jpg) · [Pouch](docs/ammo/ammonewnear.jpg) · [Recovery](docs/ammo/ammonewpickup.jpg) · [Scripted movement and reload](docs/ammo/recovery.webm).

## 31 · Readable compact HUD

In [PR #36](https://github.com/jvanschaack/dustline/pull/36), stacked magazine and reserve counts leave room for a full Rampart. Radio calls sit under the minimap, recent kills fit above streaks and a grenade warning can briefly replace a conflicting route preview. The drill now shows target distance in the opening hint on short displays. README covers the new ammo markers and camera setting.

[640×360 before](docs/hud/hudold640x360.jpg) · [After](docs/hud/hudnew640x360.jpg) · [Grenade](docs/hud/huddanger640x360.jpg) · [Cyber](docs/hud/hudcyber.jpg) · [Drill](docs/hud/huddrill.jpg). These are staged Chromium scenes. The regression records text bounds across 56 combinations of live resize, heading and preview state, plus a head-on grenade at each size. Independent review identified overlapping compass headings, side markers and a grenade icon. All 25 Node checks and 22 Chromium suites passed after corrections.

### HUD follow-up

In [PR #37](https://github.com/jvanschaack/dustline/pull/37), a full-suite rerun caught a name tag underneath headshot feedback at 960×540. The test now places the ally on that sightline and requires both labels to remain visible. Score notices move to clear names. All 25 Node checks and 22 browser suites passed. [Before](docs/hud/scoreold.jpg) · [After](docs/hud/scorenew.jpg).

## 32 · Swinging steel

In [PR #38](https://github.com/jvanschaack/dustline/pull/38), press M before shooting to switch between fixed and swinging targets. Seven hinged stands have independent periods and travel limits. The first shot locks the selection. The result screen offers a retry or the other drill. Each drill saves a separate personal best.

25 Node checks and 22 Chromium suites passed. The moving-target test probes 22,680 rays at center and near the rim, checks alignment, pause, retries and both records. Independent review verified 1,064 controlled taps across frame intervals of 16.67–90 ms with spread isolated. An opening prompt obscured the target arrow at narrow FOV. It now clears when aiming. [Fixed before](docs/swing/oldplatesfixed.jpg) · [Swing](docs/swing/steel022.jpg) · [Sight](docs/swing/steel065.jpg) · [Staged results](docs/swing/smallplatesend.jpg) · [Scripted tracking and shooting](docs/swing/tracking.webm).

### Design review after cycle 32

The drill adds a precision challenge with a personal record while keeping the original one-click practice route. Extra HUD labels already competed for space in matches. Favor animations showing combat intent over additional markers. Finish the ammunition rules for both teams, then revisit objective play and test long-session cost before adding more systems. Human feedback on comfort and pressure remains outstanding.

## 33 · The last round

In [PR #39](https://github.com/jvanschaack/dustline/pull/39), bots no longer generate emergency pistol magazines. They remember nearby pouches for up to five seconds around obstacles, protect important orders and can switch to a knife for close combat. New jointed arm poses show the stance and strike, including in historical frames. Independent review found a dry bot waiting indefinitely at a crate while an enemy was visible. It now completes the capture unless threatened at close range. [Before](docs/field/lastbase000.jpg) · [Knife stance](docs/field/lastfinal000.jpg) · [Strike](docs/field/lastfinal012.jpg) · [Staged encounter](docs/field/recover.webm).

25 Node checks and 23 Chromium suites passed. The initial AI trial reached all 1,389 eligible visible pouches in six seconds per route. No bot knife kills occurred in 14 normal seeded matches. Starting both squads empty in 90-second trials produced 6, 7 and 9 knife kills in TDM, Cyber and Relay, with 7, 5 and 7 recoveries respectively. These stress cases exercise behavior that rarely occurs naturally.

## 34 · Cyber field equipment

In [PR #40](https://github.com/jvanschaack/dustline/pull/40), the EMP is an original hard case with a beacon that pulses with the fuse tone. The case appears on the carrier's pack, including in replays. A segmented floor marking follows the 2.65 m interaction radius. Team terminals sit against existing solid walls, clearing a freestanding visual obstruction that provided no cover. The same reach and obstruction checks apply.

Independent review found that a drop on a cab could strand the case above bots and a drop 3.51 m from a bridge center could send bots into the creek. Elevated props now shed the case onto nearby walkable ground. Deck and rail drops stay on the bridge. 25 Node checks and 23 Chromium suites passed, including 144 indoor recovery routes, 20 outdoor recoveries, side changes, replay visibility, defuse and range boundaries.

[Old block](docs/cyber-gear/empoldtake.jpg) · [Case](docs/cyber-gear/empnewtake.jpg) · [Carrier](docs/cyber-gear/empnewescort.jpg) · [Site before](docs/cyber-gear/empoldplant.jpg) · [After](docs/cyber-gear/empnewplant.jpg) · [Armed](docs/cyber-gear/plant044.jpg) · [Scripted plant at dusk](docs/cyber-gear/plant.webm).

## 35 · Supply parachutes

In [PR #41](https://github.com/jvanschaack/dustline/pull/41), friendly drops signal the landing, descend on a procedural twelve-panel canopy and fold on impact. Calls from buildings go to outdoor ground. The landing search prefers the caller's side of cover, checks tree crowns and separates concurrent drops. Captured crates leave the active list. [Before](docs/supply/supplyolddrop.jpg) · [Descent](docs/supply/supplynewdrop.jpg) · [Landing](docs/supply/supplynewlanding.jpg) · [Crate](docs/supply/supplynewcrate.jpg) · [Scripted tracking](docs/supply/descent.webm).

25 Node tests and 23 browser suites passed. Independent review found that bots forgot crates during detours, drops crossed bridge rails and a pine could hide a crate. Ten indoor bot routes passed after the fix. Ammo and last-round tests passed again after the cover and foliage refinements. A sweep of 1,380 open player positions found clear landing columns for all of them. A separate 305-start audit found stable renderer resource counts with 116 geometries, 21 textures and 23 programs after warm-up. No accumulating leak was observed in that sample.

## 36 · Grass distance

In [PR #42](https://github.com/jvanschaack/dustline/pull/42), distant tufts shrink into the field before leaving the instance buffers. Zoom restores detail and replays follow the recorded camera. At one default spawn, 3,154 of 6,650 tufts remained. The source transforms cost 416 KiB. [Road before](docs/grass/grassoldlane.jpg) · [After](docs/grass/grassnewlane.jpg) · [Scope](docs/grass/grassnewscope.jpg).

At 960×540 in 20-player Chromium SwiftShader, median render plus readback over seven warmed samples fell from 132.9 to 120.8 ms at spawn, 109.6 to 98.6 on the road, 139.6 to 123.2 north and 136.5 to 119.4 west. Scope was effectively unchanged. Native GPU results are unknown. At maximum FOV, scoped movement can still recopy the full field (~0.073 ms CPU per refresh). Independent five-view comparisons against uncropped buffers with the same fade matched exactly. The integrated 1080×608 scope capture matched main. All 25 Node and 24 browser suites passed.

### Design review after cycle 36

Low-ammo decisions, supply retrieval and readable EMP stations support the same fight for ground without extra controls. The biggest threat to that loop is a gunship renewing itself while its owner is idle. Fix reward attribution before expanding support. Keep the improved visibility and avoid adding more markers until testing shows a specific need. Human balance questions remain open.

## 37 · Air support and kill credit

In [PR #43](https://github.com/jvanschaack/dustline/pull/43), gunships and strikes still give points, assists and team kills without earning more support. Grenades cannot advance a later life’s streak. Attacking with a knife or throwing equipment ends protection. Duplicate UAVs wait until coverage ends, and bots can use other awards in the meantime. [Armory before](docs/support/armold.jpg) · [Rule in the armory](docs/support/armnew.jpg).

A ship follows exposed targets, skips protected opponents and rotates away from recent targets. A destroyed ship cannot fire again. In five 61 s scripted runs with one forced hostile gunship and an idle human slot, shortening patrols from 60 to 20 s and waiting 1.65 s after a kill reduced ship kills from 31/41/50/34/77 to 7/5/10/7/11, respectively (TDM 6v6, TDM 10v10, HC TDM 6v6, Relay 6v6, HC Relay 10v10). Deaths to that ship in the idle slot fell from 40 to 8 total. This is a provisional balance choice pending human play. A separate ten-match bot sample had no wasted UAV overlap after the guard. 25 Node and 25 Chromium suites passed. Independent probes included real strike flights and simultaneous self-kills in both roster orders.

## 38 · Aircraft silhouettes

In [PR #44](https://github.com/jvanschaack/dustline/pull/44), original procedural hulls distinguish ochre supplies, a green gunship and swept-wing strike jets. Rigid parts share geometry. A jet takes one draw instead of five, each helicopter three instead of five. Banking moves gunship hit areas with the cockpit, pods and tail. Rotors are cosmetic. Bomb release now uses the selected north–south coordinate even on a late tick.

[Gunship before](docs/air/airoldpatrol.jpg) · [After](docs/air/airnewpatrol.jpg) · [Transport before](docs/air/airoldcargo.jpg) · [After](docs/air/airnewcargo.jpg) · [Jet before](docs/air/airoldstrike.jpg) · [After](docs/air/airnewstrike.jpg) · [Formation before](docs/air/airoldtrail.jpg) · [After](docs/air/airnewtrail.jpg) · [Scripted flyover and tracking](docs/air/patrol.webm).

25 Node tests and 26 browser suites passed. Review caught a reversed quarter-turn in an early prototype. The final model retains the original yaw. Checked flight tangents, bank direction, live scoped fire and three impacts at 30, 48, 60 and 144 simulation Hz. Independent probes matched eight angled ground shots to the hull and verified click coordinates at two viewport sizes.

## 39 · Mark and rotate an airstrike

In [PR #45](https://github.com/jvanschaack/dustline/pull/45), R rotates three impact zones before committing the call. Warnings flag nearby self damage, Hardcore teammates or an off-map impact. Rings show maximum blast radius. Roofs, walls and movement can change actual damage. Tab and the map are mutually exclusive. Off-map and middle clicks leave the call pending. Right-click cancels. A restored cursor that has not moved needs one click to reveal the preview. Death and round transitions dismiss targeting without pausing. Press P to return to mouse lock if a transition interrupts targeting.

25 Node checks and 27 Chromium suites passed. Actual pointer lock, deferred unlock, stationary clicks and the free cursor fallback were tested independently. Verified map coordinates against live impacts at 1280×720, 640×360 and 390×650. [Before](docs/strike/mapoldaim.jpg) · [Across](docs/strike/mapnewaim.jpg) · [Rotated](docs/strike/mapnewrotate.jpg) · [Danger close](docs/strike/mapnewdanger.jpg) · [Edge](docs/strike/mapnewedge.jpg) · [Scripted preview](docs/strike/rotate.webm).

## 40 · Mouse recovery in Chrome

In [PR #46](https://github.com/jvanschaack/dustline/pull/46), a player report of sudden sky and ground flips prompted a Chrome reproduction. In a 1280×720 free-cursor test, moving from the center to y=2, waiting one second, then returning left pitch at +77.35°. Pitch now stays at +41.02° during the wait and returns to 0°. Vertical edge scrolling and suppressed return strokes are gone. Tab, dragging off the canvas and resizing no longer feed stale positions into aim. Locked input rejects isolated jumps per axis and caps a single vertical update at about 19°. Home levels the view without turning sideways.

25 Node and 28 browser suites passed. Chrome 159 verified pointer lock and a simulated 1080-pixel spike in the offline copy. The same physical mouse has not been tested by the developer. Extremely fast single-event swipes can be limited. [Before](docs/mouse/mouseold047.jpg) · [After](docs/mouse/mousenew047.jpg) · [Same scripted path, original left](docs/mouse/return.webm).

### Design review after cycle 40

Shorter gunship patrols and previewing strikes give more control over the outcome of fights. The mouse report shows that aiming failures can overshadow those improvements. Keep responsive controls, fair sight lines and objective timing ahead of more equipment. Validate the new aim behavior on physical hardware and revisit the small-screen free-cursor experience.

## 41 · Smoke screens

In [PR #47](https://github.com/jvanschaack/dustline/pull/47), a procedural noise tile and a single animated shell replace 19 solid shapes per grenade. The core follows the same center, radius and lifetime as bot sight checks. Foreground objects stay visible, even on entry, and inside views keep the weapon in sight on hardware with fragment depth. WebGL 1 without that extension uses a simpler opaque interior overlay.

Four active clouds added 4 draws instead of 76. Geometry increased from 684 to 1,088 triangles per grenade. Timings varied with machine load so there is no hardware FPS claim. Independent tests found one-way visibility at the boundary. Rendered regressions now check targets behind, in front, inside, prone, looking away and grazing the core. 25 Node and 29 browser suites passed. The smoke checks also passed in WebGL 1 with and without fragment depth.

[Original](docs/smoke/smokeoldfront.jpg) · [Day](docs/smoke/smokenewfront.jpg) · [Dusk](docs/smoke/smokenewsunset.jpg) · [Inside before](docs/smoke/smokeoldinside.jpg) · [After](docs/smoke/smokenewinside.jpg) · [Scripted entry](docs/smoke/screen.webm).

## 42 · Defuse under pressure

In [#48](https://github.com/jvanschaack/dustline/pull/48), one defender advances under fire while the others protect the EMP. A viable hold keeps priority. Teammates take over from zero after death or cancellation. Bots crouch toward the device. The player sees the defuser, progress and a cover prompt or a warning that a fresh hold is too late.

In a five-metre approach with 1.2 s spare and a visible idle attacker, defuses rose from 0/60 to 60/60 across Hardcore, regular, Technician and standard setups. Hidden-attacker controls remained 60/60. This measures a specific deadline problem, not general match balance. An independent review caught a wall detour and a same-tick race. A viable defender already in reach now has priority. Earlier holds win at 30, 60 and 144 Hz. Exact ties, letting go of F, moving away and death lose. Unusual routes can still delay arrival.

25 Node and 30 browser suites passed, with six focused suites rerun after pose and HUD changes. [Before](docs/defuse/defuseoldguard.jpg) · [Cover](docs/defuse/defusenewguard.jpg) · [Compact](docs/defuse/defusenewsmall.jpg) · [Too late](docs/defuse/defusenewlate.jpg) · [Scripted defuse](docs/defuse/handoff.webm).

### Public player guide

[PR #49](https://github.com/jvanschaack/dustline/pull/49) added a [README](README.md) with six scripted Chrome captures of Mill Creek from `dfb3b34`, setup steps, match rules, kit and support tips, mouse recovery, save troubleshooting and optional test commands. The [opening view](docs/readme/dusk.jpg) hides the HUD. Captures used software WebGL. All six images and headings were checked in GitHub's Markdown output, and the 25 Node tests passed. Verified all six images byte-for-byte on public main.

## 43 · Dust storm

In [#50](https://github.com/jvanschaack/dustline/pull/50), select Dust storm under Conditions. Gusts shorten AI sight from 45 to about 25 m as distant figures fade. A lower gunship orbit lets it find exposed targets between gusts. Stereo wind drops indoors and fades on pause. Reduce camera motion slows the dust. The storm adds one particle draw call.

Independent rendering checks found distant targets showing through the edges of wide views and nearby long walls disappearing. Per-pixel radial fog corrected both. A regression samples a 122 m wall and compares the same target at 33 m straight ahead and 54° off axis. The gunship engaged in all ten timing probes. Offline wind RMS was 0.00385 in a lull, 0.01118 at peak and 0.00329 indoors. 25 Node and 32 Chromium suites passed. The extra pixel assertions passed in a focused rerun. Real hardware and player readability remain unmeasured.

[Day](docs/dust/dustday.jpg) · [Lull](docs/dust/dustlull.jpg) · [Gust](docs/dust/dustgust.jpg) · [Barn](docs/dust/dustbarn.jpg) · [Lobby](docs/dust/dustmenu.jpg) · [Scripted gust with synthesized wind](docs/dust/gust.webm).

## 44 · Flanking and patrols

In [#51](https://github.com/jvanschaack/dustline/pull/51), Deathmatch bots search the creek approaches and back roads without sampling unseen enemies. Strikes require a recent sighting, sound, direct enemy hit or UAV report. An independent review caught friendly fire overwriting a valid report and blasts revealing remote operators. Damage still counts. [Silent flank comparison](docs/patrol/flank.jpg) · [Half-speed recording](docs/patrol/flank.webm), previous behavior on the left, scripted with HUD hidden.

In the two-second rear-flank setup, detection fell from 40/40 to 0/40. UAVs still found 40/40 ordinary players. All 1,470 sampled patrol legs had routes. Across eight seeded 100 s Regular Deathmatch runs at 60 Hz, 6v6 total kills averaged 43.625 before and 43.5 after. Mean first contact held at 5.375 s. A hidden idle player in 1v1 saw fewer deaths, 4.5 to 1.25. The active bridge route still had first sight at 6.75 s. Automated scenarios cannot establish player satisfaction. All 25 Node tests and 33 Chromium suites passed.

### Design review after cycle 44

Cover, wind and squad behavior now support a deliberate flank. Keep rewards tied to the match and avoid adding more buttons to combat. The largest remaining interruptions are twenty seconds between Cyber rounds and unclear magazine changes. Make setup productive, fix overlapping EMP guard posts and try local bests that recognize the mode's objective. Keep human balance questions open. Active branches are `compact-menu`, `field-review`, `guard-posts`, `weapon-feel` and `match-records` under `codex/`.

## 45 · Compact menus

In [#52](https://github.com/jvanschaack/dustline/pull/52), Play, Create-a-Class, Settings and the guide fit short desktop windows. The focused action scrolls into view after resizing. At 640×360, Deploy went from 6.6 px behind the footer to 21.2 px clear of it. At 854×360, the armory button went from 93 px below the limit to 18 px inside. At 480×320 the armory and guide can still scroll.

The initial Chromium sweep covered 286 viewport pairs. After integration, verified eight keyboard layouts, resize with a custom class, the storm menu, all 25 Node tests and eight browser suites. [Before](docs/compact/before.jpg) · [Play](docs/compact/play.jpg) · [Armory](docs/compact/class.jpg) · [Settings](docs/compact/settings.jpg) · [Field guide](docs/compact/guide.jpg).

## 46 · Cyber round breaks

In [#53](https://github.com/jvanschaack/dustline/pull/53), later rounds have five seconds for the recap and five for setup. The first setup stays at 15 s. Review personal stats, side changes and match point, then use the bracket keys or the armory to equip a class immediately. A sixth win now leads to the match report.

A 60 Hz scripted match measured 10.00–10.033 s breaks, previously 20.00–20.033 s. A free cursor left at the right edge rotated the camera 1,067° during the recap and 1,049° into setup. Both measured 0° after clearing the turn. Home also levels the view in setup. All 25 Node tests and eleven focused browser suites passed after integration, including death replay, input, scoreboard, rounds, drills and custom equipment.

[Previous result](docs/intermission/before-result.jpg) · [Recap](docs/intermission/recap.jpg) · [Previous setup](docs/intermission/before-setup.jpg) · [Setup](docs/intermission/setup.jpg) · [Compact final](docs/intermission/compact.jpg).

## 47 · Guarding the planted EMP

In [#54](https://github.com/jvanschaack/dustline/pull/54), guards take distinct posts and watch the device. Blocked guards can settle nearby with sight of the EMP. They leave extra space for three seconds to avoid blocking entrances. Assignments reset on replant.

The old four posts produced 910 jumps over twelve controlled nine-guard scenarios in the final ten seconds. Review caught the tenth enemy missing an assignment in the first fix. Tests now cover 36 full-roster arrivals, both sites, both sides, three formations and 30/60/120 Hz. In 216 simulations with six seeds all 2,052 guards arrived. The three-second spacing rule reduced guards within a metre of a teammate from 935 to 321 against the initial fix. A single late jump was still possible. Unopposed tests isolate positioning and do not measure defense balance.

25 Node tests and ten focused browser suites passed, including four rerun with the spacing rule. [Before](docs/guard/before.jpg) · [After](docs/guard/posts.jpg) · [Scripted overhead comparison, previous on left](docs/guard/compare.webm).

## 48 · Personal match records

In [#55](https://github.com/jvanschaack/dustline/pull/55), completed matches compare personal contributions against a best for each mode. Deathmatch counts kills. Cyber combines plants, defuses and revives. Relay counts whole seconds personally holding the zone. Records share a browser across team sizes and difficulty. Exiting early, finishing twice, a tie and a zero debut cannot set a new best.

26 Node tests and eight targeted browser suites passed after integration, including old and damaged saves, blocked storage, 20 players and a 320×300 board. Scripted matches used seeded previous bests. [Deathmatch](docs/records/deathmatch.jpg) · [Cyber](docs/records/cyber.jpg) · [Relay](docs/records/relay.jpg).

## 49 · Magazine changes

In [#56](https://github.com/jvanschaack/dustline/pull/56), the support hand removes and replaces the magazine on five guns. A visible round distinguishes a fresh magazine from an empty one. Partial magazines and Quick Hands use the existing clock. Reduced motion softens the roll. The Bracken still loads individual shells.

26 Node and 37 Chromium suites passed. The new test covered 20 combinations of weapon, perk and ammo, verified resets on interruption and measured the visible cartridge with both motion settings. Rift 30 has two extra idle draws for the glove and trim. [Before](docs/magazine/previous.jpg) · [After](docs/magazine/reload.jpg) · [All five](docs/magazine/weapons.jpg) · [Reduced motion](docs/magazine/reduced.jpg) · [Scripted comparison with HUD hidden, original on left](docs/magazine/compare.webm).

### Design review after cycle 49

Match results now reward objectives and round setup is useful. Prioritize smooth combat over another menu or unlock system. First-person weapons alone currently consume 22–50 draws. Investigate batching fixed parts, check map rendering costs and give different surfaces recognizable hit feedback. Keep the existing human playtest questions open. Current parallel branches cover rendering (`shadow-budget`) and hit feedback (`impact-audio`).

## 50 · First-person rendering

In [#57](https://github.com/jvanschaack/dustline/pull/57), cache one fixed assembly per gun and keep the sight, bolt and reload parts separate. The armory retains its original bounds. Default first-person draw calls fell from 49/48/49/50/49/22 to 22/21/22/24/23/19 for the Rift, Flicker, Rampart, Lodestar, Bracken and Skiff. Combining parts can submit 36 more triangles for an offscreen edge. No hardware frame-rate claim.

Across 52 paired 720×405 weapon passes, the largest individual color change was 3/255. Independent inspection measured 227,808 bytes for all six assemblies and stable geometry counts over repeated swaps. All 26 Node tests and ten browser suites passed. A draw-budget regression checks attachment changes and geometry reuse.

## 51 · Visibility and map rendering

In [#58](https://github.com/jvanschaack/dustline/pull/58), group opaque scenery by geometry and material and submit instances in view. Preserve original transforms for shadow refresh. Glass order, broken pane indices and animated grass stay separate. First-turn tests caught a stale matrix upload immediately after shadow refresh. Retaining casters through the cached frame fixed it.

Paired 960×540 dusk views with 20 players, against `6c1ace1` before both rendering changes and magazine detail. Calls include the first-person weapon when visible. The scripted comparison hides the HUD.

| View | Draws before / after | Triangles before / after |
|---|---|---|
| Spawn | 334 / 110 | 132,044 / 115,644 |
| Bridge | 271 / 107 | 116,267 / 91,563 |
| Scoped | 132 / 68 | 91,786 / 56,854 |
| Creek | 233 / 89 | 89,138 / 64,458 |
| Station | 149 / 64 | 36,408 / 24,696 |

Measured 0.098 ms median per turn across 25 batches of 50 camera turns in Chromium for the visibility loop alone. It holds bounds for 4,662 objects and 317,016 bytes of source and index arrays. A shadow refresh can submit more triangles once. GPU timings on real hardware remain open. All 26 Node tests and twelve browser suites passed. [Bridge before](docs/render/combinedbeforebridge.jpg) · [After](docs/render/combinedafterbridge.jpg) · [Magnified](docs/render/combinedafterscope.jpg).

## 52 · Surface feedback

In [#59](https://github.com/jvanschaack/dustline/pull/59), impacts sound different on wood, soil, masonry and metal. The first pierced panel can supply the sound. Soldier hits and scored plates keep their existing cues. A trigger plays at most one surface sound. World and player limits keep the mix clear. Refine the final terrain step for particles and tracers without changing damage or penetration. The previous ground mark could disappear 0.27 m below the road in the paired shot.

26 Node tests and sixteen browser suites passed. Six browser suites reran after the terrain correction. The [synthesized sample](docs/audio/impacts.mp3) plays wood, soil, masonry and steel at 3 m, then 28 m, then close with the rifle, followed by a burst. At 3 m the impact energy is 17–18 dB below the player's rifle. At 28 m it is about 10 dB quieter again. Checked automatic fire, cutoff, mute, pause and replay. [Before](docs/audio/buried.jpg) · [After](docs/audio/dust.jpg) · [Wood](docs/audio/wood.jpg) · [Metal](docs/audio/steel.jpg).

## 53 · Crowded approaches

In [#60](https://github.com/jvanschaack/dustline/pull/60), Relay squads plan around teammates already holding the ring. A blocked bot can hold inside until the next order. In 90 unopposed rotations at 30, 60 and 120 Hz across three team sizes, late jumps fell from 796 to zero. All 495 arrivals made it inside. Mean first entry changed from 7.74 to 7.77 seconds. At Windmill seven of ten arrived [before](docs/rotation/before.jpg) and ten [after](docs/rotation/after.jpg). Human small-team balance remains open in [#30](https://github.com/jvanschaack/dustline/issues/30).

The guard test also caught a Cyber squad blocking the truck approach on main. Keep the entrance clear during the first wave and allow late arrivals to cover from there with a clear sight line. All 36 formations passed the original ten-second check. Twelve seeds in a separate 432-scenario sweep produced no stranded guards in 4,104 arrivals, with 2.37 cumulative guard-seconds of late movement. 26 Node tests and five focused browser suites passed on the final logic.

## 54 · Drawing through the optic

In [#61](https://github.com/jvanschaack/dustline/pull/61), limit the live magnified world draw to the box behind the opaque scope, leaving two pixels for the rim. Keep the full frame for shadows, menus, replay and Cyber breaks. [Player view](docs/scope/scope.jpg) · [Underlying render](docs/scope/raw.jpg).

The box covers 44% of a 960×540 frame. Scoped composites matched the full draw across six sizes on AMD D3D11 and SwiftShader. With a fixed camera and a center pixel readback, median redraw took 1.4 ms instead of 1.6 ms on AMD at 2400×1350 over 40 pairs, and 66 ms instead of 104 ms on SwiftShader at 960×540 over ten pairs. These isolated measurements exclude game simulation. All 26 Node tests and 14 browser suites passed after integrating #60.

### Design review

Team arrivals and shorter Cyber breaks reduce time spent waiting. The records give players a reason to return, but live testers still need to judge pressure and shutouts. Improve the landmarks that Relay already uses and make grenade cover and rescues predictable before adding more modes. Review how new visual objects affect seeded simulations, since even a cosmetic change can alter bot movement through the random stream.

## 55 · Mill Creek service station

In [#62](https://github.com/jvanschaack/dustline/pull/62), look for the winged sun on the canopy when Relay moves to Station. Four numbered pumps have mechanical meters, hoses and nozzles. An original canvas texture supplies all 20 sign faces in one draw. New lamp strips and crossbeams mark the aisle. Pump hits sound metallic. Collision dimensions and thin cover are unchanged.

Across eight fixed cameras the station cost one or two additional draws and 460–1,732 additional triangles. 26 Node tests and all 40 browser suites passed, including each pump's collision face, clear aisle, instancing, lighting and Relay arrivals. [Before](docs/station/before.jpg) · [Dusk](docs/station/dusk.jpg) · [Day](docs/station/pump.jpg) · [Storm](docs/station/storm.jpg).

## 56 · Retry a drill at the firing line

In [#63](https://github.com/jvanschaack/dustline/pull/63), hold T for 0.7 seconds during either drill to start fresh. Release early to keep the run. Tap T on the report to retry. Resetting clears pending shots, reloads and wheel gestures. A tie with the deadline still saves the completed run. The best score appears before the first shot.

All 26 Node tests and ten integrated browser suites passed. Six suites passed after cross-review identified residual wheel movement switching the fresh loadout. Chromium kept mouse lock during the retry and reacquired it from the report in a separate capture test. [Before](docs/retry/before.jpg) · [Hold](docs/retry/hold.jpg) · [360×320 report](docs/retry/results.jpg).

## 57 · Indoor surface cues

In [#64](https://github.com/jvanschaack/dustline/pull/64), the six buildings now have floors instead of grass and soil. The farmhouse runner, barn planks and marked loading lanes show the path between the crates. Baseboards, light fixtures and original canvas textures keep the existing doors, steps and cover. Ground-level footsteps, bullet sounds and fragments use the floor under the contact point.

26 Node tests and 11 integrated browser suites passed. Checked entry and exit footstep changes and fired live rounds at all six floors. All 8,156 successful mantles in 178,044 seeded attempts cleared the obstacles. Reviewed twelve rendered views. [Before](docs/rooms/before.jpg) · [Farmhouse](docs/rooms/farm.jpg) · [Mill](docs/rooms/mill.jpg) · [Barn](docs/rooms/barn.jpg).

## 58 · Share revives

In [#65](https://github.com/jvanschaack/dustline/pull/65), F selects the nearest reachable ally without a helper. An active defuse still comes first. Named countdowns let the player and squad rescue different people at once. Blocked holds and successful revives now have explicit feedback.

26 Node tests and 12 Chromium suites passed. Independent review caught a displaced caption under the player's revive bar at 800×450. Retesting 5,250 camera and viewport combinations reduced overlaps from 67 to zero. [Before](docs/rescue/duplicate.jpg) · [Selecting Echo](docs/rescue/choice.jpg) · [Two holds](docs/rescue/hold.jpg) · [Both revived](docs/rescue/revived.jpg).

## 59 · Grenade contact and timing

In [#66](https://github.com/jvanschaack/dustline/pull/66), live throws and previews sweep a grenade body along the same arc. The guide stops at contact or fuse expiry, up to 36 dots. Sticky charges sit on the surface and angled bounces retain sideways travel. Hide the departing grenade until it clears the camera. Standard allies and protected opponents resist flashes. Self-flashes and Hardcore friendly flashes remain.

All 26 Node tests and 13 Chromium suites passed. At 45, 60, 144 and 240 Hz the farmhouse sticky reached z = 13.2795 m. Independent tests found a 5.29 m guide miss and a 5.97 m refresh-rate difference on the creek lip. Checking the height at the terrain breakpoints held preview error to 0.03 mm across 24 reruns. Also checked the bridge underside, ceiling, jamb, open door, windows, blast cover and two short fuses. [Release before](docs/throws/early.jpg) · [After](docs/throws/release.jpg) · [Cook before](docs/throws/before.jpg) · [After](docs/throws/cooked.jpg) · [Sticky](docs/throws/wall.jpg).

### Design review

Fast retries improve practice, and the shared rescue timer makes a two-person recovery possible under pressure. Distinct indoor surfaces and the roadside sign help players describe routes. The next gap is finding those routes without committing an airstrike. Add a readable field map, verify what gunfire really reveals behind cover and check the melee hit against the reticle. Preserve Hardcore limits and existing bindings. Do not adjust balance from scripted tests alone.

## 60 · Break contact after a shot

In [#67](https://github.com/jvanschaack/dustline/pull/67), shots and footsteps retain their own positions. Bots and radar used to follow the shooter's hidden movement for up to 1.6 seconds. Bots now remember newer sightings or audible steps. Only UAV coverage can track a concealed enemy on radar, and Ghost still evades it.

In 64 silent movements behind smoke, tracking fell from 64/64 to zero. In these rendered strike maps the shooter fired from the bridge, then moved seven metres east in 1.21 seconds. [Before](docs/reports/before.jpg) the red dot moved with them. [After](docs/reports/after.jpg) it stays at the muzzle report. 26 Node tests and 14 Chromium suites passed.

## 61 · Mill Creek field map

In [#68](https://github.com/jvanschaack/dustline/pull/68), hold M in live matches or Cyber setup to check routes, sites, score and rotation timing. The clock and movement continue. Clicking closes the map without firing and mouse movements on the map cannot turn the camera. Hardcore hides player contacts. Corrected the phantom east bridge on all maps. The drill keeps its existing M binding.

26 Node tests and 15 browser suites passed across integration and reruns. A browser reload timeout cleared on rerun. Fixed an 854×480 guide overflow and added a check for objective rings hidden behind the player marker at 320×300. The maps use controlled match states. [Approach](docs/field-map/approach.jpg) · [Relay](docs/field-map/bridge.jpg) · [Hardcore](docs/field-map/cyber.jpg) · [Small display](docs/field-map/small.jpg).

## 62 · Foothills beyond Mill Creek

In [#69](https://github.com/jvanschaack/dustline/pull/69), two procedural ridges and pine stands share a single unshadowed mesh. The new clouds leave a gap over the setting sun. All terrain lies beyond the playable square. Compared [roof before](docs/skyline/before-south.png) and [after](docs/skyline/after-south.png), [dusk before](docs/skyline/before-sunset.png) and [after](docs/skyline/after-sunset.png).

26 Node tests and eleven browser suites passed. Checked 128 directions for open seams and compared day, dusk, shadows and scope. Across twelve directions with seven bots at 640×360, mean outdoor draws changed from 81.6 to 80.7 and triangles from 50,237 to 49,409. Scoped triangles rose from 21,768 to 22,120 because both ridges share one draw. Software Chrome median frame samples changed from 51.25 to 49.85 ms outdoors and 29.2 to 28.4 ms scoped. Timing differences are too small to claim a speedup.

## 63 · Melee targeting and animation

In [#70](https://github.com/jvanschaack/dustline/pull/70), V prioritizes the nearest visible body under the crosshair. A secondary glancing swing favors aim instead of roster order. A prone player can now hit a standing target 68 cm away. Friendly bodies block direct swings for both players and bots. Hardcore damage remains. Melee and priming cannot overlap. The glove, wrist and tapered blade follow a 0.4-second swing with a reduced-motion alternative. Reach stays at 2.15 m and recovery at 0.55 seconds.

26 Node tests and 16 browser suites passed. Checked cover, glass, smoke, equipment, aim, reload, stance and an unarmed bot retrying after a teammate steps aside. [Before](docs/melee/before.jpg) · [After](docs/melee/after.jpg) · [36 frames at 30 fps](docs/melee/compare.webm). The comparison stages a target in the doorway and sends V through Chromium, with the old swing on the left.

## 64 · One offline file

In [#71](https://github.com/jvanschaack/dustline/pull/71), a player can save Dustline.html and play with no connection or adjacent folders. This increases the HTML from 241,369 to 912,374 bytes. The same Three.js 0.160.0 build previously fetched from jsDelivr now ships inline with its MIT notice. Verified the npm archive against its registry integrity value and checked both embedded files byte for byte. Keep the vendor block separate from game edits.

All 26 Node tests and 45 browser suites passed before packaging. After packaging 27 Node tests and eight browser suites passed, including an isolated HTML file that reloaded settings, deployed the drill and fired without any subrequests. Chrome 159 with networking disabled showed [the dependency error before](docs/offline/error.jpg) and [the playable lobby after](docs/offline/ready.jpg).

### Design review

Clearer maps and contact rules make movement and flanking easier to reason about. Offline packaging removes an actual startup failure. Concentrate next on late Relay decisions, context loss and reload feedback. Measure render cost in the full-screen map. Keep the current modes and the two open human balance questions.

## 65 · Reload and chamber sounds

In [#72](https://github.com/jvanschaack/dustline/pull/72), first-person magazine release, insertion, seating and readiness have distinct cues timed to the action. The Bracken loads each shell separately. The pump, bolt and sidearm swap have their own sounds. With no reserve, a trigger press gives one dry click. Bots keep their existing positional cues.

27 Node tests and 16 Chromium suites passed, including cancellations, mute, reload timing, combat transitions and playback cleanup. Compare the six-second stereo mix [before](docs/audio/handling-before.mp3) and [after](docs/audio/handling-after.mp3). At 80% volume, release, seat and dry peaks were 0.20, 0.23 and 0.18 against 0.58 for the shot. Offline Web Audio render only. Physical speaker balance is unverified.

## 66 · Last-second Relay contests

In [#73](https://github.com/jvanschaack/dustline/pull/73), both teams keep their runners on the current fight if either could win before rotation. A winning hold shows the seconds left to contest it on the HUD and field map. The final zone no longer announces a rotation. [Before](docs/relay-close/before.jpg) · [After](docs/relay-close/after.jpg)

In five seeded 60 Hz Regular simulations with an idle player, scores and durations were unchanged. In the 6v6 match with seed 111, blue scout time leaving a decisive enemy hold dropped from 9.78 seconds to zero. An eight-second hold on the rotation boundary wins, while a hold 0.01 seconds short rotates. 27 Node tests and eight Chromium suites passed after integration. Human small-team balance remains open in #30.

## 67 · Graphics recovery

In [#74](https://github.com/jvanschaack/dustline/pull/74), losing the WebGL context pauses the round, clears held controls and [shows a recovery notice](docs/recovery/paused.png). Players choose when to resume once the browser restores graphics. During a simulated 900 ms outage with fire held, the old build spent 12 rounds and advanced 1.02 seconds. The new one spent zero and preserved the clock.

Renderer allocations stabilized after warm-up over 80 class previews, 48 match starts or rematches and 64 drill retries. 27 Node tests and 11 Chromium suites passed, including a queued frame during loss, resize to 640×360, retry and results. Recovery depends on the browser restoring WebGL.

## 68 · Live field map cost

In [#75](https://github.com/jvanschaack/dustline/pull/75), holding M skips world and weapon draws behind the opaque map. Movement, clock, weather, sound and weapon motion stay live. Damage, flash and lethal grenade threats reveal the scene immediately.

A frozen 20-player Relay frame at 960×540 dropped from 95 WebGL draws and 66,068 triangles to zero. Median redraw plus readback fell from 82.8 ms to 1.1 ms across 17 warmed Chromium SwiftShader samples. This measures redraw cost only. Map and release-frame JPEGs matched byte for byte. 27 Node tests and all 48 browser suites passed, including live movement and immediate hazard interrupts.

### Design review

The map and late Relay cue help players decide when to leave cover. The next gap is control over the view itself. A Chrome test at 1080p and sensitivity 2 overshot the horizon by 37° on return from the top edge. Address that first. Improve the feel of equipment already in the game, make steel practice more useful and measure whether bots actually reach cover before adding any new mode.

## 69 · Recovering from vertical mouse overshoot

In [#76](https://github.com/jvanschaack/dustline/pull/76), a free cursor keeps precise movement near the starting position and scales long vertical strokes to fit the available angle. This prevents the camera from reaching its stop too early and counting excess travel on the way back. Reentry at the stop responds immediately. Captured input and horizontal turning are unchanged.

Chrome 159 offline, from the middle to two pixels below the top and back at fixed zoom. At 1080p and sensitivity 2 the return changed from −36.78° to 0°. At 2160p and sensitivity 2 or 3 it changed from −86.52° to 0°. 27 Node tests, 11 focused Chromium suites, the Chrome mouse suite and 36 independently scripted top-edge returns passed. No physical mouse retest yet. [Comparison, old left](docs/pitch/compare.webm) · [Before](docs/pitch/before.jpg) · [After](docs/pitch/after.jpg)

## 70 · Equipment in hand

In [#77](https://github.com/jvanschaack/dustline/pull/77), check the frag, sticky, flash or smoke model in your gloved hand as you line up a throw. The fingers open and the wrist follows through for 230 ms. A new combat action takes priority. Reduced motion shows the item immediately and omits the follow-through. The geometry is procedural. Launch, fuse, collision and damage rules are unchanged.

[Before](docs/equipment/before.jpg) · [Held](docs/equipment/frag.jpg) · [Release](docs/equipment/release.jpg) · [Comparison clip](docs/equipment/compare.webm). 27 Node tests and 13 Chromium suites passed. Compared all four models, dusk, portrait, 640×360, interrupted actions and reduced motion. Ready and recovered captures matched the earlier build.

## 71 · Steel practice by range

In [#78](https://github.com/jvanschaack/dustline/pull/78), Steel and Swing show the active plate’s distance during a run and break down hits, centers, misses and accuracy by range afterward. A single tip responds to inactive plates, hip-fire misses or the range with the most misses. Each trigger counts once, even with the Bracken. Only personal bests persist.

[Before](docs/practice/before.jpg) · [After at 640×360](docs/practice/after.jpg) · [Swing](docs/practice/swing.jpg). Matched 29-shot comparisons kept the original scores. 27 Node tests and ten Chromium suites passed, including storage, early retry, inactive plates, compact layout and shotgun pellets.

## 72 · Hardcore fire discipline

In [#79](https://github.com/jvanschaack/dustline/pull/79), bots check their barrel direction before firing through a teammate. The clearance accounts for stance, elevation and shotgun spread. They keep moving and resume fire as soon as the lane clears. The player still controls every shot. Friendly damage remains enabled.

In a controlled [crossing](docs/fire-lanes/compare.webm) the ally previously [shot the player](docs/fire-lanes/before.jpg). Now he waits for the sidestep, then [engages the opponent](docs/fire-lanes/after.jpg). Friendly kills fell from 47 to 1 across six 90-second seeded simulations. On 12 more seeds (734–745, all three modes alternating 6v6 and 10v10), friendly kills fell from 140 to 22 and enemy kills changed from 556 to 626. Regular, Hardcore, 60 Hz, idle player. Trajectories diverge and balance still needs human play. 27 Node and 15 browser suites passed.

## 73 · Black terrain at level aim

In [#80](https://github.com/jvanschaack/dustline/pull/80), instanced scenery vertices on the eye plane receive a 1 mm rendering offset. This fixes a software rasterization artifact when a level camera lines up with the edge of a terrain triangle. In Chrome 159 at sensitivity 1.25, enter Steel drill, turn 58 mouse units left and press Home. [Before](docs/bridge/before.png) · [After](docs/bridge/after.png)

The software-rendered Chrome reproduction dropped from 41,099 black pixels to zero. The artifact also appeared in Chromium 161 with SwiftShader. AMD hardware captures differed by at most one color level. The regression reads four actual framebuffers. 27 Node tests and 12 browser suites passed.

### Design review

The free-cursor and terrain fixes make looking down a lane more reliable. The grenade silhouettes and drill report show players what they have equipped and where to practice. Fewer friendly kills give Hardcore teams a better chance to reach their objectives. Verify bots can share cover and follow map orders without obstructing combat. Keep watching how often the depot controls approaches in human matches. The new behavior changes pressure without changing weapon damage.

## 74 · Reload behind cover

In [#81](https://github.com/jvanschaack/dustline/pull/81), wounded and reloading Deathmatch bots can crouch behind low cover or take a short clear route away from a visible shooter. They avoid teammates’ reserved spots and reconsider blocked approaches. An independent review caught two bots jumping into the same gap at the depot. The regression now checks both arrival orders and an ally moving into a planned route. This preserves objective behavior in Relay and Cyber.

[Depot setup](docs/cover/start.jpg) · [Before](docs/cover/before.jpg) · [After](docs/cover/after.jpg) · [Comparison](docs/cover/compare.webm). In five seeded 95-second simulations at 60 Hz, 293 of 319 retreats broke eye contact with the original shooting position for at least 12 ticks total, up from 98 of 216. Reloading time exposed to a living enemy within 54 m fell from 70.7% to 64.7%. A shoulder can still be visible. Idle player, three difficulties and two team sizes. 27 Node tests and 14 browser suites passed after integration.

## 75 · Forward rallies

In [#82](https://github.com/jvanschaack/dustline/pull/82), point on the live field map and press T to send up to two available allies to reachable ground within 50 m. The order respects route length, cover, casualties, the EMP carrier and the 14-second limit. It works with mouse capture and a free cursor. Plain T still calls allies to your position. A hazard interrupt cannot turn a map order into a local rally.

[Mark](docs/orders/mark.jpg) · [Send](docs/orders/sent.jpg) · [Arrival](docs/orders/arrived.jpg) · [Scripted crossing](docs/orders/bridge.webm). In 160 controlled attempts, 43 marks were too far and 11 were blocked. Both assigned allies arrived at all 106 valid marks without combat. Chrome and Chromium pointer lock passed. After merging the cover changes, 27 Node tests and 14 Chromium suites passed. Combat can still interrupt a route.

## 76 · Dusk work lights

In [#83](https://github.com/jvanschaack/dustline/pull/83), a procedural 512×512 light map lights entrances, interiors and the station apron at dusk. Three color channels distinguish ceiling strips, door lights and elevated canopy lights. Door fixtures have housings. No additional light passes or random layout changes.

| View | Before | After |
| --- | --- | --- |
| Depot | [Unlit](docs/dusk/depot-before.jpg) | [Entrance](docs/dusk/depot.jpg) |
| Farm | [Unlit](docs/dusk/farm-before.jpg) | [Ceiling strips](docs/dusk/farm.jpg) |
| Station | [Unlit](docs/dusk/canopy-before.jpg) | [Canopy](docs/dusk/canopy.jpg) |

At 960×540 with 20 players, Chrome on AMD D3D11 kept 101, 64 and 95 draws at depot, station and bridge. Median frozen redraws with readback across 35 warm samples changed from 2.0/1.4/1.6 ms to 1.8/1.3/1.7 ms. Small timing differences include noise. 27 Node tests and 15 browser suites passed. Framebuffer checks isolate the lights using a blank map, check the depot upper story, switch to day and back, and check for shader errors.

## 77 · Hit direction

In [#84](https://github.com/jvanschaack/dustline/pull/84), blast damage points back to the explosion, gunship rounds to the aircraft, and falls or directly overhead impacts have no false bearing. The fall animation uses the physical source as well. Credit and enemy reports remain separate. Skipped or unavailable replays no longer briefly listen from a hidden attacker’s position.

[Before](docs/bearing/before.jpg) · [After](docs/bearing/after.jpg) · [Gunship](docs/bearing/gunship.jpg) · [Fall](docs/bearing/fall.jpg). In the staged frag impact the arc moved from the thrower at +99° to the blast at −42°. The gunship arc moved from −90° to +61°. A front gunshot matched byte for byte. 27 Node tests and 15 Chromium suites passed.

## 78 · Stance clearance

In [#85](https://github.com/jvanschaack/dustline/pull/85), moving, jumping and mantling reserve enough headroom for the taller of the current and requested stances. In Chrome a player rising from prone could sprint at 8.68 m/s under the barn stairs with a 0.86 m hitbox. Now the player must crawl through that opening. Crouched window mantles still work.

[Before](docs/clearance/before.jpg) · [After](docs/clearance/after.jpg). Across 516,340 seeded movement steps, stance clearance mismatches fell from 1,257 to zero. 36 targeted traversal cases and 178,044 seeded mantle attempts passed, along with 27 Node tests and 15 Chromium suites after integration.

## 79 · Respawn class selection

In [#86](https://github.com/jvanschaack/dustline/pull/86), use the bracket keys in a Deathmatch or Relay killcam or spectator view to select the next class. The countdown keeps running and equipment changes once at spawn. The choice persists. Cyber setup still supports switching and revives retain the current kit.

[Before](docs/redeploy/before.jpg) · [After](docs/redeploy/after.jpg) · [Spectating](docs/redeploy/spectate.jpg) · [480×320](docs/redeploy/compact.jpg). All 27 Node tests and 53 Chromium suites passed. Tested wraparound, Tab, modifier keys, custom attachments, saved choice and the four-second deadline. In an offline Chrome run through the actual menu, a captured player sprinted, issued a two-person map rally without changing aim, fired, reloaded and threw a flashbang. Automated browser input only.

## 80 · Teammates in the sight

In [#87](https://github.com/jvanschaack/dustline/pull/87), a hostile could stand under two blue names. Living teammates now need a clear view past intervening bodies. The nearest visible tags get space first, clear of the reticle and inside the lens. A visible torso still qualifies if its head is above the lens. The check uses hit volumes, so a sliver of uniform may go unmarked. Downed allies keep their rescue markers.

Across 572 staged views of eight allies and two enemies at 1280×720, labels outside the lens fell from 864 to zero, reticle intrusions from 226 to zero and overlaps from 1,430 to zero. Fewer labels fit (1,436 vs 4,140). The 640×360 sweep also finished with zero conflicts. Passed 27 Node checks and 14 focused browser tests. [Before](docs/sights/before.jpg) · [After](docs/sights/after.jpg) · [Close ally](docs/sights/close.jpg) · [Group](docs/sights/stack.jpg)

### Design review

Sending allies to a crossing gives their movement a purpose. Losing sight of the enemy behind friendly tags undermined that decision. Keep the cleaner sight and the short class switch during downtime. The next route improvement should be visible in the world so players can spend less time holding the map. Portable saves would make the existing records more useful across builds. Keep human balance questions open until players can report how these changes feel.

## 81 · Dust and debris

In [#88](https://github.com/jvanschaack/dustline/pull/88), a short burst of sparks and hot fragments kicks up ground dust. Soot fades within 1.38 seconds. Reduced motion roughly halves the spread and dark flashbangs leave 38% of the glow. Bot muzzle smoke shares the translucent material. Damage and visibility rules stay the same.

Six matched blasts kept the same random sequence. Four draws hold up to 56 instances each. In a 500-blast stress run beside the farmhouse wall, CPU time per burst including effect updates rose from about 0.03 to 0.13 ms on this machine. Passed 27 Node checks and 14 focused Chromium tests, including hit direction. [Before and after at 30 fps](docs/blasts/compare.webm) · [First 100 ms](docs/blasts/after.jpg) · [400 ms](docs/blasts/dust.jpg) · [Both comfort settings](docs/blasts/comfort.jpg) · [Dusk airstrike](docs/blasts/air.jpg)

## 82 · Portable profiles

In [#89](https://github.com/jvanschaack/dustline/pull/89), players can move their kits, streak choices, match setup, preferences and five records between standalone files. The lobby previews the incoming class and counts improvements. Cancel has focus. Applying retains the better score in each category. The version 1 JSON file is limited to 16 KiB. Older slider values round to the nearest visible step. Preset weapons stay fixed. Both copies need an export or import button.

Two isolated Chromium contexts exchanged a real download without network requests. Cancel, stale reads, malformed files, blocked storage, menu focus and small windows passed along with 27 Node checks and eight browser tests. [Settings](docs/profile/settings.jpg) · [640×360 confirmation](docs/profile/preview.jpg) · [Result](docs/profile/success.jpg)

## 83 · Crossing the creek

In [#90](https://github.com/jvanschaack/dustline/pull/90), worn lines run onto the two concrete decks. The west road bends a metre toward the bridge. Diagonal bars warn of the drop near the station. A 512×2048 canvas adds one texture, reusing the asphalt grain and original concrete. Six views kept their original draw counts (70–86), map seed and all 902 colliders. Review from below caught lane paint on the underside. The shader now applies paint to top faces only.

27 Node checks and all 56 browser tests passed before the underside correction. Rechecked 27 Node and ten browser tests including both undersides, all six approaches, scope and lighting. The README opens with a new scripted Chrome capture. [Before](docs/roads/before.jpg) · [West](docs/roads/west.jpg) · [Center](docs/roads/center.jpg) · [East](docs/roads/east.jpg) · [Dusk](docs/roads/dusk.jpg) · [Underneath](docs/roads/under.jpg)

## 84 · Respawning under pressure

In [#91](https://github.com/jvanschaack/dustline/pull/91), opponents inside a team's rear lane could force several players into the same slot. In Deathmatch and Relay, returning players now prefer clear ground and try the opposite ends of the same cover walls if all regular exits are threatened. The timer, protection, first deployment and Cyber formations stay unchanged. Attacks covering the entire spawn can still expose a returning player.

In 6,400 staged returns across both teams and modes, overlaps fell from 400 to zero. Hostile sight lines within 54 m fell from 4,720 to 4,360 and opponents within 10 m from 1,498 to 240. Six ordinary seeded simulations replayed the same 752 returns, scores and durations. Passed 27 Node and ten focused browser tests. [Inside a teammate's helmet](docs/returns/before.jpg) · [Alternate exit](docs/returns/after.jpg)

## 85 · Footsteps through the farmhouse

In [#92](https://github.com/jvanschaack/dustline/pull/92), a sprint fades by 20 m in the open or 10 m behind cover. A wall at 2 m now reduces footsteps by 9.4 dB versus an open doorway, previously identical. Soft step remains about 8 dB quieter. A standing jump has distinct takeoff and landing sounds. Stair edges use the full support radius. Asphalt now sounds hard underfoot and on bullet strikes.

Four cached materials and eight voices share the existing mixer. A direct trace checks nearby cover without modelling diffraction. Bot hearing, movement and random draws stay unchanged. Passed 27 Node checks and 12 browser tests. Stereo Web Audio clips [before](docs/steps/before.mp3) and [after](docs/steps/after.mp3) both use +20 dB for comparison. Sprint starts at 0 s, Soft step at 2.1, the wall and doorway at 4.2 and a jump at 6.3.

### Design review

Mill Creek now gives players more information about their route through lane paint, surface sounds and nearby movement. The same information should be useful when defending a doorway. Returning an enemy grenade could give a trapped player a choice between risking the remaining fuse and leaving cover. Test that tradeoff, keep the warning compact and check for conflicts with revives and the field map. Avoid adding more permanent HUD elements.

## 86 · Check the lob

In [#93](https://github.com/jvanschaack/dustline/pull/93), bots check where a lethal grenade would first strike. If the throw threatens the thrower or a visible teammate in Hardcore, the bot keeps the grenade and can try again a second later. The check runs only on eligible throws. It uses the existing trajectory and cover rules. Movement and ricochets can still cause friendly fire.

Across 18 seeded Regular simulations at 60 Hz with an idle player, each ending by 155 s, lethal throws fell from 493 to 416. Self hits fell from 39 to 9, suicides from 16 to 3 and friendly kills from 8 to 1. Enemy grenade kills fell from 129 to 123. These are simulation results, with no human balance verdict. Passed 27 Node checks and 11 focused Chromium tests. [Sticky on the ceiling](docs/lob/ceiling.jpg) · [Before](docs/lob/before.jpg) · [After](docs/lob/after.jpg)

## 87 · Return a frag

In [#94](https://github.com/jvanschaack/dustline/pull/94), press E within 1.65 m of a bounced enemy frag, aim and release. The original fuse keeps ticking. The live object follows the player, drops on death and transfers credit at release. An occupied hand cannot revive, use a weapon or consume another grenade. A competing earlier blast keeps its warning. The grab breaks intervening glass and respects hard cover. Hardcore omits the pickup prompt.

27 Node checks and 60 browser tests passed. Review caught a map dismissal swallowing E, overlapping prompts at 640×360, a blocked return during multiple threats and intact glass. Verified the portable copy in offline Chrome with mouse, profile and Relay checks. [Staged 30 fps return against a stationary opponent](docs/throw-back/return.webm) · [Warning](docs/throw-back/warning.jpg) · [Remaining fuse](docs/throw-back/held.jpg) · [Result](docs/throw-back/result.jpg) · [Compact](docs/throw-back/compact.jpg)

## 88 · Keep the sight on the shot

In [#95](https://github.com/jvanschaack/dustline/pull/95), iron and reflex sights meet the reticle as hip fire gives way to aiming. The Bracken cycles without dropping the sight. During camera shake the weapon pivots about the eye to stay on the center of the shot pattern. Aiming reduces camera bob by 90%. Shot spread, recoil, mouse input and the 4× view are unchanged.

The Bracken reflex dot was 43 pixels low at 117 ms on a 960×540 display. The maximum error across 1,741 poses measured at eight metres was 0.111 pixels after the change. Passed 27 Node checks and nine browser tests including nine rendered alignment samples. [Bracken before](docs/sights/pump-before.jpg) · [After](docs/sights/pump.jpg) · [Rift before](docs/sights/rifle-before.jpg) · [After](docs/sights/rifle.jpg)

## 89 · Safe footing after a rescue

In [#96](https://github.com/jvanschaack/dustline/pull/96), a first shot after revival could hit the rescuer in the head regardless of aim. Recovery now looks for open ground within 0.8 m on the same level, clears old movement and makes a bot reacquire its target. Valid holds resolve before bleeding out even if one update spans both deadlines. Health, protection and inventory stay unchanged.

Across 96 seeded Cyber rounds, overlaps fell from 25 of 259 revives to 1 of 299. None of the new overlaps involved the rescuer. When a wall and allies boxed one bot in, it stayed put and separated a tick later. Shots within 50 ms of revival fell from seven to zero. Average round length including setup and recap rose from 45.4 to 47.7 seconds. Passed 27 Node and ten focused browser tests. [First shot before](docs/rescue/inside.jpg) · [After](docs/rescue/clear.jpg)

## 90 · Under the bridges

In [#97](https://github.com/jvanschaack/dustline/pull/97), both visible openings blocked movement. Walkers now use the true bank and stand on the deck only within step height. The slopes behind the abutments are closed to prevent trapped objectives. Both teams can route through striped entrances under either bridge. A 12 m crossing previously sent bots 30.8 m around the bank. Local rallies, dropped cases and revives stay on the chosen floor. Map orders on the bridge still target the road.

Passed 27 Node and 17 browser tests, including 36 traversals, 246 path endpoints, four EMP pickups and four rescues. Review found a prone jump could contest Relay from below. Bridge scoring now requires deck height and repeated jumps at 30, 45, 60 and 144 Hz earned zero time. A crate beside the west entrance also made the nearest grid point fall on the deck. A lower approach now keeps the case reachable. Rechecked 12 browser tests, recovered all 14 difficult drops and 387 of 387 additional seeded placements. [Matched run before and after](docs/passage/compare.webm) · [Old entrance](docs/passage/before.jpg) · [New entrance](docs/passage/entry.jpg) · [Relay](docs/passage/relay.jpg) · [Cyber](docs/passage/emp.jpg)

### Design review

The dry creek gives players a second route through the same fight. Keeping the objective on top preserves the choice between holding the exposed deck and taking a covered flank. Keep the striped entrances and floor-specific instructions. The next pass should check how the added routes affect full-team performance. Monitor the timing of bot arrivals and leave team balance to player feedback.

## 91 · Soldier movement

In [#98](https://github.com/jvanschaack/dustline/pull/98), boots plant during a step and knees flex as the body moves over them. Stride follows travel direction, even while aiming sideways. Gear rides with the torso, and killcams interpolate recorded movement. [Compare the old and new gait](docs/stride/compare.webm) or inspect the [walk](docs/stride/walk.jpg), [run](docs/stride/run.jpg) and [crouch](docs/stride/crouch.jpg).

All 27 Node and 12 focused Chromium suites passed, including replays, lighting, melee, optics and bridge travel. On a flat track, the maximum measured slide over 1,031 consecutive planted contacts was 0.083 mm or less. Both feet still use one floor height on slopes. With 19 soldiers visible, the rig uses 12 batches instead of 10 for the same 24,624 triangles.

## 92 · Full-team route planning

In [#99](https://github.com/jvanschaack/dustline/pull/99), bots reuse their search arrays and remember which adjacent cells have a clear path between them. The cache uses 56,644 bytes across street and upper floors. Each search still checks temporary blockers and both sides of every diagonal. The lower creek retains separate links.

In six paired Chromium runs against #98, every waypoint matched across 11,760 route calls. Each run started in a fresh page at seed 42 with ten players a side and ran 3,600 simulation ticks each of Relay, Hardcore Cyber and Deathmatch. Median combined time in the route search fell from 411.4 to 201.7 ms per run. Timings varied under concurrent load and exclude rendering. The regression check compares 95,356 directed edges to collision geometry, forbids warm queries from repeating those checks, and changes occupancy 80 times. All 27 Node checks and 64 Chromium suites passed.

## 93 · Keep the target in the scope

In [#100](https://github.com/jvanschaack/dustline/pull/100), the 4× eyepiece is hollow and the rear glass is transparent during the raise. At full magnification, a hit tilts the view by up to 1.5° around the shot line. Reduce camera motion removes the tilt. Movement no longer leaves a frozen head bob in the scope. Recoil, breath, sensitivity and spread are unchanged.

At 960×540 a staged hit put the center dot 23.91 pixels off the aim point and a blast put it 45.72 pixels off. The largest error after the fix was below 0.001 pixels over 2,160 projections. Five pixel checks saw the bull through the lens. Seeded draws through the first shot still matched. [Slow motion comparison](docs/scope/compare.webm) · [Raise before](docs/scope/raise-before.jpg) · [After](docs/scope/raise.jpg) · [Damage before](docs/scope/damage-before.jpg) · [After](docs/scope/damage.jpg)

Passed 27 Node checks and 11 Chromium suites on top of #99.

## 94 · Stop unrequested edge turns

In [#101](https://github.com/jvanschaack/dustline/pull/101), a free cursor near either side could start spinning after Home, re-entry or a map reset. A vertical move alone turned the view sideways by 220.27° in one second in installed Chrome at 1080×608. Now that test gives 0° of yaw on both sides and still pitches up by 0.06 radians. A 4 px inward motion now turns only 0.46° in the intended direction instead of starting a 191° spin the other way. Outward pushes still give unlimited turns. [Same upward move at half speed](docs/edge/compare.webm)

Passed 27 Node checks and nine integrated browser tests. The same file passed the mouse suite offline in installed Chrome 159. Physical mouse feel remains unconfirmed.

### Design review

Movement and scope work help players follow one another through a fight. The navigation measurements support keeping the lower routes. Keep the current bindings and use the new terrain markings and post-match advice to teach them. The next gameplay priority is helping squads respond when a rescue would expose them to fire. Check how often an interruption costs a life before changing the four-second hold. Human feedback is still needed for the two team-balance issues and physical mouse feel.

## 95 · Follow the pale wash

In [#102](https://github.com/jvanschaack/dustline/pull/102), a winding band of fine sediment leads under the bridges. Exposed banks, broken layers and clusters of gravel mark the climb back to road level. The field tile and the new wash share a procedurally painted 2048×512 texture. [Before](docs/creek/before.jpg) · [From the bridge](docs/creek/deck.jpg) · [Beneath it](docs/creek/bed.jpg) · [Dust storm](docs/creek/storm.jpg)

Eight matched views kept the same draw, triangle and texture counts. The larger texture adds about 5 MiB with mipmaps and took 7.6 ms to paint in one startup measurement. Soldier contrast in the deck sample changed from 113 to 111 on a 255-point scale. The art has its own random sequence. Passed 27 Node checks and 11 Chromium suites including context recovery, lighting and navigation.

## 96 · Feedback on the last match

In [#103](https://github.com/jvanschaack/dustline/pull/103), one line in the final report pairs a personal stat with a next step. Deathmatch counts shots that hit an enemy, with each shell counted once. Cyber highlights interrupted or completed holds. Relay gives contested time or progress reaching rotations. These counters last through respawns, then reset on rematch and stay out of exported profiles.

Passed 27 Node checks and 12 focused Chromium suites. Two sets of three complete scripted matches before and after had matching scores and durations. The captures below use the final camera and soldier poses. Default rosters fit at 640×360. A full 20-player list can scroll. [Before](docs/report/before.jpg) · [Deathmatch](docs/report/shots.jpg) · [Cyber](docs/report/cyber.jpg) · [Rotations](docs/report/zones.jpg) · [Staged contest](docs/report/relay.jpg)

## 97 · Bring downed soldiers to the ground

In [#104](https://github.com/jvanschaack/dustline/pull/104), casualties keep falling until they reach a surface. The fall uses live movement gravity without another damage event. A hit during a climb cancels the mantle. Independent review found that a bot could also resume a queued jump upon revival. The new regression reproduced the jump before it was cleared.

One ally used to stay 0.992 m above a bridge until revived. Across 24 seeded 20-player simulations there were three casualties more than 5 cm in the air among 1,420 deaths. All three stayed suspended after one second before the fix and all three landed after. Passed 27 Node checks and 13 integrated Chromium suites including 36 landings, 15 interrupted climbs with subsequent revives, a queued jump and a round-ending hit. [Comparison](docs/landing/compare.webm) · [Before](docs/landing/before.jpg) · [After](docs/landing/after.jpg)

## 98 · Plant and defuse by hand

In [#105](https://github.com/jvanschaack/dustline/pull/105), a gloved hand raises a remote during an uninterrupted plant or defuse. Five segments fill with amber or blue following the actual hold, including the Technician benefit. Aiming, shooting and reloading take the hand back immediately. Reduced motion removes the lift and thumb movement. The EMP pickup message now reads “You have the EMP” for the player.

Matched firing frames were byte-identical. The reusable model adds Three.js object identifiers at startup but no random calls during the animation. Passed 27 Node checks and 13 integrated browser suites, including interruption, countdown and compact views. [Simultaneous plant and defuse examples](docs/controller/compare.webm) · [Before](docs/controller/before.jpg) · [Plant](docs/controller/plant.jpg) · [Defuse](docs/controller/defuse.jpg) · [Small screen](docs/controller/compact.jpg)

## 99 · Cover an exposed rescue

In [#106](https://github.com/jvanschaack/dustline/pull/106), an assigned bot with smoke can toss it on the approach from 8–17 m. It needs a recent personal report, an exposed casualty, a clear throw and enough time. Nearby helpers keep moving immediately. No extra grenades, faster holds or hidden enemy information. [Same approach with flash and smoke loadouts](docs/screen/compare.webm) · [Exposed](docs/screen/plain.jpg) · [Screened](docs/screen/smoke.jpg)

In 49 matched first opportunities, recoveries within 8.5 s rose from 12 to 29 and rescuer deaths fell from 28 to 24. Separate full-round simulations on the implementation branch recorded 158/312 and 193/373 holds completed across 48 rounds each. Average duration rose from 50.5 to 54.9 seconds. Deaths during holds rose from 2 to 11. Independent replay traced nine of the 11 to times without active screens and the other two to stray shots aimed at visible soldiers. Later rounds diverge, so these aggregate differences cannot isolate the effect of smoke. Monitor duration in human play. Passed 27 Node checks and 11 integrated Chromium suites.

## 100 · Sprint between firing rings

In [#107](https://github.com/jvanschaack/dustline/pull/107), Creek run starts on the first shot and gives you 30 seconds to clear eight plates from four positions. Sprint, slide or take your time lining up center hits. The report separates time at each ring from the finish bonus. A run record upgrades the exported profile to version 2. The game accepts older profiles. Versions without Creek run cannot import version 2.

Checked 14,960 standing sightlines and direct runs between rings at 30, 60 and 144 Hz. A scripted route with movement and firing inputs covered 38 m, hit eight centers and scored 1,410 in 8.65 seconds. Independent review caught a leftover ring in a new session and ambiguous directions beneath the bridge. Both have regression checks. Passed 27 Node tests and all 68 Chromium suites. The portable file passed course, profile and mouse checks in offline Chrome 159. [Opening ring](docs/course/start.jpg) · [Crossing](docs/course/move.jpg) · [Bridge](docs/course/bridge.jpg) · [Split times](docs/course/report.jpg) · [Scripted run](docs/course/run.webm)

### Design review

Players can now practice the same sprint, brake and fire sequence they need to cross Mill Creek under pressure. Three short drills cover stationary aim, tracking and movement. Leave the lobby at that until players have tried them. More important in matches is learning how to survive a gunship. Check whether players can locate one, tell when a shot connects and see why returning fire is worth the risk. Keep watching rescue duration and small-team Relay travel before adjusting match balance.

## 101 · Return fire at a gunship

In [#108](https://github.com/jvanschaack/dustline/pull/108), hitting a gunship briefly shows its remaining hull if it stays in sight outside Hardcore. Finishing it earns 100 personal points once. Team score, kills, streaks, patrol duration and durability stay unchanged. A shot 1 ms after a patrol ended used to take a one-point hull to −85 before cleanup. It now leaves the hull intact. The exact deadline still permits a hit.

Independent review reproduced an old hull percentage returning when a second aircraft crossed the sight and went down. The latest hit now replaces the first, including on destruction. Passed 27 Node checks and nine Chromium suites.

A scripted burst tracked a gunship with return fire held for the test. The Rampart needed 19 direct hits, about 1.7 seconds at full cadence. A gunship can kill an exposed soldier sooner. Try breaking cover while it engages another target. [Before](docs/counter/before.jpg) · [Scoped hit](docs/counter/hull.jpg) · [Compact](docs/counter/compact.jpg) · [Burst](docs/counter/burst.jpg) · [Destroyed](docs/counter/down.jpg)

## 102 · Locate a gunship by sound

In [#109](https://github.com/jvanschaack/dustline/pull/109), the helicopter's four blades drive a procedural beat beneath the turbine whine. The two nearest gunships follow the player or spectated soldier in stereo. Passing under a roof muffles them. Killcam, pause, mute, menu and the end of the flight stop the loops. Supply flights stay distinct and quiet.

Passed 27 Node tests and ten integrated Chromium suites. In an offline Web Audio render, cover reduced rotor RMS from 0.01162 to 0.00405 (9.2 dB). Pause and replay reached silence. At quarter volume the measured signal was 25.5% of full. [Listen to a seven-second flyby with gunfire and pause](docs/rotor/flyby.mp3)

## 103 · Read damage in the sky

In [#110](https://github.com/jvanschaack/dustline/pull/110), a hit leaves a short trail from the enemy gunship's engine. As the hull wears down, the trail gets darker and longer. Below 42% a few cinders fly off. Reduced motion shortens the trail and removes cinders. The dark flashbang setting also suppresses them. Engine smoke has no effect on visibility checks.

Passed 27 Node checks and 11 integrated browser suites. The damaged fixture added one draw call and 36 triangles. The intact fixture added none. In a 640 × 360 comparison, 353 pixels changed and none were in the center of the sight. Integration exposed an intermittent volume test failure. A 100 ms delay after a volume change reproduced it. The offline renderer now waits until the source and gain are queued, and the game applies the gain before resuming. With the delay at two volume changes, quarter volume measured 25.5% of full RMS with the original tolerances.

[Before](docs/exhaust/before.jpg) · [After](docs/exhaust/after.jpg) · [4× view](docs/exhaust/scope.jpg) · [Reduced motion](docs/exhaust/still.jpg) · [Scripted Rampart takedown](docs/exhaust/burst.webm)

## 104 · Show what an attachment changes

In [#111](https://github.com/jvanschaack/dustline/pull/111), the Lodestar's two optic entries now share one built-in 4× choice. Both old optic IDs still load. A saved reflex sight remains selected if you return to another primary. The sheet shows how many metres of range a suppressor costs, how many rounds or shells fit with an extended magazine and which way the foregrip reduces kick.

The Lodestar loses 19.5 m of full damage range when suppressed. Its magazine goes from five to eight rounds with the extended magazine. Passed 27 Node checks and ten integrated browser suites. Neither the weapons nor the profile format changed. [Before](docs/kits/before.jpg) · [Built-in optic](docs/kits/after.jpg) · [Suppressor](docs/kits/suppressed.jpg)

## 105 · Warn a teammate about a flanker

In [#112](https://github.com/jvanschaack/dustline/pull/112), line up a visible enemy while aiming down sights and press B or middle mouse. Nearby squadmates within 30 m can turn toward the last reported position. The call expires after three seconds. It gives no target lock, strike coordinates or points. Outside Hardcore the radar and field map show the fixed position with a hollow diamond.

In matched 30, 60 and 144 Hz encounters, an ally holding a rally facing away from a silent flanker kept watching the original lane without a call. After a call the ally turned, spotted the flanker and waited its normal reaction time before firing. Review caught a possible overlap with the Cyber map footer at 768 × 432. The legend now reserves a row when the report is active. The control guide fits eight window sizes down to 640 × 360. Passed 27 Node checks and 19 Chromium suites. [Comparison with the call on the right](docs/contact/compare.webm) · [Callout](docs/contact/notice.jpg) · [Map](docs/contact/map.jpg) · [Cyber legend](docs/contact/cyber.jpg) · [Compact guide](docs/contact/guide.jpg)

### Design review

Return fire now has a clear payoff, and a player who catches a flank can help the squad without moving its rally. Both interactions reuse existing sights and positioning. Let players try them before adding more commands. Recheck the control guide and early-match pacing as the list of actions grows. A 20-second gunship can still down an exposed player before an accurate solo burst stops it. Keep an eye on this and the cost of repeated air support in longer matches.

## 106 · Brief players before the first deployment

In [#113](https://github.com/jvanschaack/dustline/pull/113), the first deployment explains the selected mode, highlights Hardcore friendly fire and shows the controls needed to get started. A north-up sketch uses Mill Creek's actual roads, crossing positions, tree crowns and building footprints. Blue starts in the south. Cyber marks the EMP and the opening attack and defense sites. Relay starts on the center bridge. All controls are still available with H. Short windows retain the start button and narrow windows omit the map.

Rendered review caught a map covering the guide because it inherited the fullscreen canvas style. The new test checks that the map is square and fits beside the text. Passed 27 Node checks and ten Chromium suites. Verified all three modes at ten sizes, then keyboard navigation, controls, cancel, first launch and resume. [Previous guide](docs/brief/before.jpg) · [Deathmatch](docs/brief/team.jpg) · [Cyber](docs/brief/cyber.jpg) · [Small Relay view](docs/brief/relay.jpg)

## 107 · Rain on Mill Creek

In [#114](https://github.com/jvanschaack/dustline/pull/114), the fifth weather option adds slanted drops, wet asphalt and small ripples. Cover cuts off falling rain and changes its stereo sound, including in replay. Reduced motion halves the streak count and stops the ripples. Sight ranges and gunship altitude follow Overcast. Rain uses profile version 3 only when selected. Switching to another condition before export keeps the previous format.

In a fixed 20-player view at 960 × 540 without shadows, the rain pass cost one draw and 6,400 triangles. Across 28 warmed Chrome redraws per condition on an RX 7900 XTX, medians including pixel readback were 1.60 ms in Overcast and 1.65 ms in Rain. These timings exclude simulation. Passed 27 Node checks and 15 Chromium suites covering shelter, audio, visibility, cleanup, transfers, drills and scope rendering. An offline Chrome session deployed into Relay in Rain, sprinted, opened the map, fired, reloaded and threw a flashbang with no external requests. The map left aim unchanged. Physical mouse feel still needs player feedback.

[Overcast](docs/rain/overcast.jpg) · [Rain](docs/rain/bridge.jpg) · [Wet road](docs/rain/puddles.jpg) · [Scripted walk](docs/rain/door.webm) · [Stereo sample](docs/rain/cover.mp3)

## 108 · Read the last part of a scoped shot

In [#115](https://github.com/jvanschaack/dustline/pull/115), four amber arcs clear when the 4× finishes settling. They stay in place with reduced motion and are absent in Hardcore matches. Simultaneously pressing aim and fire used to grant the full 20% recoil reduction. Both axes now follow the fraction raised. Hipfire, fully aimed recoil, dispersion and timing stay the same.

In 10,000 simulated Lodestar attempts per condition at 50 m, a shot immediately after the first scoped frame at 144 Hz hit a centered head 44.49% of the time. Waiting until 380 ms hit 100%. At 30 Hz that first response already landed after 380 ms. The cue explains the timing difference. The fully raised view matched the previous capture. Passed 27 Node tests and 12 Chromium suites, including 20–240 Hz and 2,160 sight projections. [Before](docs/settle/before.jpg) · [Settling](docs/settle/after.jpg) · [640 × 360](docs/settle/small.jpg)

## 109 · Let a squad take cover below the bridge

In [#116](https://github.com/jvanschaack/dustline/pull/116), Deathmatch bots can sprint behind a support when wounded or reloading. Previously their cover search used the road height even when standing on gravel underneath. The search now checks the creek bed below road level. It still rejects a dash off the deck.

In 100 staged reload trials per bridge, sight breaks rose from 0 to 96 on each. Checked 88 deck dashes. In ten paired, unrendered 45 Hz matches with 6–10 per side, mixed difficulties and one idle human slot, every match reached 75 kills. The change produced five new center-bridge escapes across three matches. All five bots reached the destination and four broke sight within 1.3 seconds. No natural west underpass visits in this sample. Mean match length moved from 213 to 211 seconds. The sample cannot establish team balance. Passed 27 Node checks and 14 Chromium suites. [Exposed](docs/creek-cover/before.jpg) · [Behind the support](docs/creek-cover/after.jpg)

## 110 · Read a reload from across the lane

In [#117](https://github.com/jvanschaack/dustline/pull/117), a reloading soldier lifts the barrel, pulls the magazine and seats it again. The support arm follows the magazine through crouches and turns. Bracken users feed individual shells. A sniper can no longer show a scope glint while reloading. Replays use recorded reload times and keep the weapon raised between consecutive shells, including deadlines between history samples. The underlying combat timing is unchanged.

Passed 27 Node checks and 16 Chromium suites. Checked 10,800 poses on both teams, including grip contact, all weapon slots, weapon changes, knife recovery and one shared magazine batch for 19 bots. [Before](docs/field-reload/before.jpg) · [Mid-reload](docs/field-reload/after.jpg) · [Seating](docs/field-reload/seat.jpg) · [Paired scripted clip](docs/field-reload/compare.webm)

### Design review

The new briefing and visible combat cues reward observation without adding keys. Recent tests still show two gaps. The west crossing sees little natural traffic below its deck, and every third-person gun uses the same rifle shape. Keep the existing west route. Across ten simulations, none of 44 planned west deck crossings had a tunnel route within seven extra metres. Give players a way to distinguish the sniper, shotgun and sidearm at a glance. In 36 scripted matches at standard health, none of 165 redeployments observed for three seconds took damage in that window. Keep current protection pending human feedback.

## 111 · Recognize an opponent's weapon

In [#118](https://github.com/jvanschaack/dustline/pull/118), the six weapons have distinct outlines on both teams. Look for the Flicker's extended magazine, Rampart belt box, long Lodestar barrel, wooden Bracken pump or a short Skiff. Reloads and replays follow the equipped weapon. The flash, smoke and tracer begin at the firing pose, with a wall check. Hit detection still starts at the eye.

In a frozen 960 × 540 view of all 19 other soldiers cycling through six weapon types, the ready view rose from 113 to 123 draws and added 2,780 triangles. Chrome medians across 28 warmed redraws per case on an RX 7900 XTX changed from 1.95 to 2.20 ms ready and 1.90 to 2.00 ms with six reloading. Shared-machine timing varied. These exclude simulation. Repeated swaps reused the same batches. Passed 27 Node checks and 16 Chromium suites, including 288 muzzle alignments, a near-wall test and 10,800 reload poses.

[Former Skiff](docs/silhouettes/before.jpg) · [Sidearm](docs/silhouettes/skiff.jpg) · [Sniper shot](docs/silhouettes/fire.jpg) · [Scripted comparison](docs/silhouettes/compare.webm)

## 112 · Enter beside the stairs

In [#119](https://github.com/jvanschaack/dustline/pull/119), the farmhouse, barn, depot and mill have a west entrance beside the first step. The old doorway led into the side of the stairs. The shifted entrance has a fitted baseboard and lamp, replacing four lower windows and eight breakable panes. Sheds and upper windows keep their layout.

From three metres outside, routes to the foot of the stairs went from 20–23 grid steps to 5–6. Passed 27 Node checks and all 81 browser suites using isolated pages in shared Chromium processes. An offline Chrome Relay run included a two-ally rally, stable aim after closing the map, firing, reloading and throwing. All 24 standing crossings and four upper-floor rallies passed. In eight seeded 90-second Deathmatch openings, combined scores changed from 163–156 to 156–161. That sample cannot establish balance. [Before](docs/west-door/before.jpg) · [After](docs/west-door/after.jpg) · [Steps](docs/west-door/steps.jpg) · [Scripted walk upstairs](docs/west-door/walk.webm)

## 113 · See where the shot came from

In [#120](https://github.com/jvanschaack/dustline/pull/120), all visible third-person muzzle flashes share the first-person falloff texture in a single batch. The light follows a moving barrel for 54 ms, leaving the tracer and smoke at the original shot. Suppressors remove the flash. The Dark flashbangs setting dims gunfire in both views. Replay continues to hide live effects.

Review caught a random sequence change on suppressed shots and a flash trailing the barrel during a strafe. Fixed both. The same seeded shot kept its ray and random draws. The dim option cut the measured increase in pixel brightness to about 45% of normal in a fixed view. Passed 27 Node checks and 13 Chromium suites, then repeated the four most relevant suites for strafe tracking and swaps. [Before](docs/field-flash/before.jpg) · [After](docs/field-flash/after.jpg) · [Dimmed](docs/field-flash/dim.jpg) · [Suppressed](docs/field-flash/quiet.jpg) · [Slow motion](docs/field-flash/compare.webm)

## 114 · Find the upper floor

In [#121](https://github.com/jvanschaack/dustline/pull/121), timber posts support the farmhouse and barn rails. Painted risers distinguish the farmhouse from exposed barn wood. Yellow handrails and steel edges pick out the industrial stairs. All trim is decorative. Collision shapes, window counts and the map seed matched the baseline.

At 32 fixed day and dusk viewpoints draw counts stayed flat and triangle counts rose 1.8% on average. A scripted walk through the west farmhouse entrance reached the 3.30 m floor without jumping. Passed 27 Node checks and 13 Chromium suites including route, glass, mantle and lighting coverage. [Before](docs/treads/before.jpg) · [Farmhouse](docs/treads/farm.jpg) · [Dusk](docs/treads/dusk.jpg) · [Climb comparison](docs/treads/compare.webm)

## 115 · Play the other end

In [#122](https://github.com/jvanschaack/dustline/pull/122), Start north and Start south let Blue change its opening side on the report. Rematch repeats that side. Lobby starts and drills still open in the south. Cyber rotates every two rounds with the data centers in the right places. This choice stays out of saved profiles.

Independent simulation caught north-start Deathmatch sentries heading to the far buildings. With window assignments keyed to the current end, all 31 assignments targeted home windows and 12 sentries reached them, up from zero. All 1,305 spawns faced the right way across nine scripted matches. Passed 27 Node checks and 83 Chromium suites, including five menu sizes, all 20 players and keyboard operation. In an offline Chrome run, switching ends opened Relay at z = −56. Closing the map after a two-ally order preserved yaw and pitch exactly. Firing, reloading and throwing produced no JavaScript or WebGL errors. [Before](docs/rematch/before.jpg) · [Compact report](docs/rematch/small.jpg) · [Scripted 6v6 result](docs/rematch/result.jpg) · [Northern defense](docs/rematch/map.jpg)

### Design review

West doors, recognizable weapons and a choice of opening end make it easier to try different approaches with the same kit. The next question is how often the opposing squad can meet you at a site. In 24 scripted Relay matches, both teams entered only 35 of 61 complete rotations after the opening Bridge. At Windmill, many runners died on the far bank. Test another route and a second chance to send a scout before changing scores or weapon damage. Look for ways to reward helping a teammate without adding more controls.

## 116 · Keep steep aim after closing the map

In [#123](https://github.com/jvanschaack/dustline/pull/123), the free cursor uses the same reversible vertical curve when looking sharply up or down. Repositioning with X, the map, the scoreboard or a window exit could previously discard the stroke origin above 69°. The first move after a change of zoom or keyboard aim now starts from the new angle. Within one pixel of the hard limit, an outward push lets the next inward motion take effect immediately. A full pullback after that push can reach level without swinging to the opposite limit. Captured mouse input keeps its existing gain.

In an offline scripted Chrome run at 1280 × 720 and sensitivity 3, the same cursor return went from +73.94° to −77.19° before and returned to +73.94° after. At default sensitivity in a 1080-pixel-high window, a 109° error also fell to zero. Passed 27 Node checks, 10 Chromium suites and an offline Chrome mouse suite on the portable copy. Added both signs, exact edges, the final pixel, 48 return strokes, keyboard aim and the Lodestar. An independent sweep covered 900 simulated input sequences. Physical mouse feel still needs a player retest. [Before](docs/steep/before.jpg) · [After](docs/steep/after.jpg) · [Same inputs, corrected view on the right](docs/steep/compare.webm)

## 117 · Hear nearby reloads

In [#124](https://github.com/jvanschaack/dustline/pull/124), soldiers use the same mechanical sounds as the player for magazine changes, individual shells, pumps and bolts. Distance, walls and the listener’s direction shape each sound. Six remote voices favor louder sources and leave room for the player. Switching guns or dying cancels that soldier’s cues. Replay suppresses live reloads.

The [old tones](docs/field-cues/before.mp3) and [new sounds](docs/field-cues/after.mp3) were rendered three metres left and right at the south spawn. The clip isolates pump and bolt cycles from gunfire. In a separate 48 kHz offline render, the click of a magazine seating at four metres peaked at 0.065 versus 0.277 for the player. A wall reduced it by 14.9 dB. Nineteen simultaneous remote starts peaked near 0.35 and left the local cue playing. Passed 27 Node checks and 14 Chromium suites.

## 118 · Credit a useful callout

In [#125](https://github.com/jvanschaack/dustline/pull/125), a nearby teammate who turns toward an out-of-view report and directly eliminates the reported enemy within three seconds earns the caller 25 points and one assist. Spotting and damaging the same enemy count once. No tracking, extra kills or streaks. Review found an ally already facing the enemy could trigger an assist with a delayed vision check. Requiring a turn from outside the usual field of view fixed that case.

A staged bridge fight with live bot aim produced the same lethal shot 1.1 seconds after the call, with the caller’s score changing from zero to 25. Passed 27 Node checks and 15 Chromium suites, including both immediate and delayed vision checks, indirect attacks, expiration, non-listeners, Hardcore, damage overlap and all three modes. [Before](docs/spot/before.jpg) · [Spot assist](docs/spot/after.jpg)

## 119 · Show who is heading to the next Relay site

In [#126](https://github.com/jvanschaack/dustline/pull/126), a squad with no scout at the rotation warning gets one more chance at 7.5 seconds. This still needs at least three living bots and leaves defenders on a potentially deciding site. Hold M to see the runner’s name and a pair of chevrons pointing toward the next ring. The marker disappears on a rally, death or rotation and stays hidden in Hardcore.

In 72 paired 45 Hz simulations with 5 or 9 bots per team and an idle Blue player, 21 of 52 late runners led their side into the next site. Both sides entered 105 of 181 complete rotations after Bridge before and 122 of 187 after. Simultaneous contests rose from 43 to 56. Sites were empty about 0.4 seconds longer on average. Three forced western routes failed to get any designated large-team runners to Windmill. Dropped those variants and kept human pacing open in [#30](https://github.com/jvanschaack/dustline/issues/30). Passed 27 Node checks and 12 browser suites. The Relay test passed standalone after an initial page-load timeout. [Before](docs/scout/before.jpg) · [Flint heading to Station](docs/scout/station.jpg) · [Compact map](docs/scout/small.jpg)

## 120 · Break the view across the creek

In [#127](https://github.com/jvanschaack/dustline/pull/127), three bales screen part of Windmill from the mill bank. Rifles can still penetrate the hay. A direct sprint from Windmill to Silos took 10.17 seconds instead of 9.75, so that crossing gets a 13-second preview. Other sites keep ten. All 19 Windmill posts fit. Sixteen of 779 distant initial route searches exhausted their budget. All 16 recovered on the approach and reached the point without jumping.

In 48 matched simulations with five or nine bots per side and an idle Blue player, simultaneous Windmill contests rose from 2 to 15. On 14 full Silos visits shared by three builds, south arrival averaged 10.8 seconds before, 29.2 with hay and 17.3 with hay plus warning. Misses counted as 40. In 24 paired 2v2s, a scripted medium pilot reached 100/118 sites before and 92/114 after. A faster pilot won all 24 on each version. These results depend on play style. Passed 27 Node checks and 84 Chromium suites. [Before](docs/windmill-bank/before.jpg) · [From the bridge](docs/windmill-bank/crossing.jpg) · [Early warning](docs/windmill-bank/holding.jpg)

### Design review

The callout reward, reloads and scout marker help players coordinate without another command. The new bank offers a closer fight at Windmill but the next crossing still favors the north in some simulations. Keep [#30](https://github.com/jvanschaack/dustline/issues/30) open for human 2v2 and 6v6 results before further balance changes. Prioritize readable landmarks and better information while awaiting a revive. Protect the free-cursor return tests when adding shortcuts or overlays.

## 121 · Find Silos from either end of the road

In [#128](https://github.com/jvanschaack/dustline/pull/128), red bands and white numerals face both approaches. Silo 1 sits on the barn side and 2 faces the east road. Fill pipes replace ladders that suggested a climb. Distant trees still obscure some views. No changes to collision or paths. At six standing views across day, dusk and rain, draw calls stayed at 110–113 with 1,072 fewer triangles per frame including shadows. Passed 27 Node checks and 14 Chromium suites. [Before](docs/silos/before.jpg) · [Road](docs/silos/road.jpg) · [Dusk](docs/silos/dusk.jpg)

## 122 · Let the rifle fall with its owner

In [#129](https://github.com/jvanschaack/dustline/pull/129), the arms and weapon fold toward the road during a fall. A revived soldier can switch to a sidearm while the replay still shows the original rifle. In 1,656 sampled poses across six weapons, three stances and two directions, settled muzzle centers ranged from 40 to 57 mm off flat ground. Nineteen casualties used the same 28 batches as reloads. Slopes, stairs and walls can still intersect a body. Passed 27 Node checks and 14 Chromium suites. [Before](docs/fall/before.jpg) · [After](docs/fall/after.jpg) · [Two falls in slow motion](docs/fall/compare.webm)

## 123 · See help coming

In [#130](https://github.com/jvanschaack/dustline/pull/130), a downed Cyber player can see the assigned rescuer’s name and distance before the four-second revive begins. The first spectator view favors that teammate, even after an indirect kill. Arrow keys still switch freely. Combat, retreat, an enemy plant and short deadlines suppress the notice. Travel time is a straight-line estimate. Detours can still spoil the rescue.

Passed 27 Node checks and 13 Chromium suites. In a staged grenade death with live AI, the view opened on Echo instead of Flint, showed 12 m on approach and switched to the revive timer. [Before](docs/inbound/before.jpg) · [Approach](docs/inbound/after.jpg) · [Revive](docs/inbound/arrived.jpg) · [Comparison](docs/inbound/compare.webm)

## 124 · Share the drop

In [#131](https://github.com/jvanschaack/dustline/pull/131), the crate prompt counts teammates who can use a refill. Opening it gives each living ally within six metres and clear reach up to one spare magazine per weapon. The opener keeps full reserves and the bonus streak. In a staged drop, Flint supplied the player with 30 Rift rounds while the seven in the gun stayed put. The player supplied two allies on the reverse run. A 640×360 test caught a pickup hiding the frag return prompt. The frag now takes priority.

Passed 27 Node checks, 85 Chromium suites and six offline Chrome suites. Scripted Chrome play from the northern opening sent two allies across the map with no change in aim on release. No external requests or console errors. [Before](docs/team-supply/before.jpg) · [Preview](docs/team-supply/hold.jpg) · [Two recipients](docs/team-supply/after.jpg) · [Flint shares](docs/team-supply/receive.jpg)

### Design review

A rally can bring teammates within range of a crate. Warnings at the crate and during a rescue give the player a reason to wait or move. Keep those prompts short and contextual. Next, prioritize reliable cover on the creek banks, a quick way to try equipment and more control over who carries the EMP. Measure sight and damage from both sides of the slope before changing bot accuracy.

## 125 · Keep rifle fire out of the creek bank

In [#132](https://github.com/jvanschaack/dustline/pull/132), a trace now checks every change in creek slope and finds the first crossing between them. Sampling every 78 cm sometimes let a shooter on the road see through the crest while a prone player could not see back. In 34,686 staged probes, hidden detections fell from 661 to zero and one-way detections from 212 to zero. In 96 moving bot trials, 52 through-ground damage events fell to zero. The bot can still advance and fire over the lip.

A batch of 14,336 mixed rays took a median 14.2 ms before and 14.5 ms after. Route batches kept all 3,039 waypoints. Passed 27 Node checks and 17 browser suites including 1,080 two-way sight tests and 72 shots. [Before, 48 HP](docs/bank-sight/before.jpg) · [After, 100 HP](docs/bank-sight/after.jpg)

## 126 · Try a kit before equipping it

In [#133](https://github.com/jvanschaack/dustline/pull/133), use Try in Steel drill from the lobby armory, then return to the selected slot from pause or the report. Custom edits still save immediately. Equip class selects the slot used on deployment. A trial keeps the equipped slot intact through retries, moving targets and profile saves. A completed trial still counts toward the drill record. Paused matches keep their existing class controls.

Passed 27 Node checks and 15 Chromium suites including keyboard navigation, stored records, profile validation and layouts down to 640×360. [Before](docs/try-kit/before.jpg) · [Armory](docs/try-kit/edit.jpg) · [Small screen](docs/try-kit/small.jpg) · [Report](docs/try-kit/result.jpg)

## 127 · Take over the EMP run

In [#134](https://github.com/jvanschaack/dustline/pull/134), face the allied carrier within 2.65 m and hold F for 0.35 seconds. Keep pace until the backpack changes hands. The former runner switches to escort. Rescues, crates, a busy carrier and the plant area take priority. Solid cover and glass block the handoff. A teammate passing during another hold cannot transfer the case. Review caught that risk, so the player must press F while eligible and start over after interruption.

Passed 27 Node checks and 18 Chromium suites. Tested moving handoffs at 30, 60 and 144 Hz, a pickup race, a revive, cover, fresh key presses, death and replay state. [Before](docs/handoff/before.jpg) · [Take from Flint](docs/handoff/hold.jpg) · [Carrying](docs/handoff/after.jpg) · [Slow motion](docs/handoff/compare.webm)

## 128 · Spent cases

In [#135](https://github.com/jvanschaack/dustline/pull/135), the Rift ejects brass on the shot. The Bracken throws a red hull when the pump slides back. The six weapons now use camera-relative launch points and action timing. Up to four spinning cases share one draw. The effect has no collision or persistence and may pass behind the HUD. A swap, replay, 4× view or reduced motion clears the effect.

Passed 27 Node checks and 19 Chromium suites. Render comparisons measured 371–1,213 changed pixels per gun. Verified gravity, action timing, pending pump ejection under pool pressure and cleanup. [Before](docs/brass/before.jpg) · [Pump](docs/brass/after.jpg) · [Rift](docs/brass/rift.jpg) · [Half speed, new on right](docs/brass/compare.webm)

## 129 · Salvage

In [#136](https://github.com/jvanschaack/dustline/pull/136), step over red radios to score and blue radios to deny a point. A take can refill one primary magazine. Both sides can recover a drop even with full reserves. The nearest eligible player wins a race. Both squads switch ends when either reaches 14 or five minutes elapse. The field clears and survivors keep their streaks. First to 25 wins. The HUD distinguishes floors, M shows loose radios, Tab shows takes and saves, and profile v4 preserves a new personal record. Older profiles still import. Original radio models share two batches for up to 24 drops.

Three previously stalled runners collected in 1.4–2.5 seconds after routing to a reachable cell. Independent checks covered 52,382 sampled placements, 164 routes and 80 profile combinations on the prototype. With halftime at 12, all 72 scripted matches reached 25 and team totals matched 3,027 takes. All 90 Chromium suites and eight offline Chrome suites passed at that threshold. After the change to 14, 27 Node checks, eight focused Chromium suites, three offline Chrome suites and a scripted deployment passed. [Briefing](docs/salvage/brief.jpg) · [Bridge](docs/salvage/bridge.jpg) · [Map](docs/salvage/map.jpg) · [Two pickups](docs/salvage/run.webm) · [Halftime](docs/salvage/halftime.jpg) · [Report](docs/salvage/report.jpg)

### Design review

Salvage makes open ground worth crossing after a kill. A static starting end gave South 27 of 32 bot matches. Across 128 paired games per rule, teams starting south won 44 with a change at 12, 50 after 20 combined takes and 60 at 14. Finishes within four points rose from 33 at 12 to 47 at 14. In 80 further games, teams starting south won 25/40 at 6v6 and 12/40 at 10v10. Keep checking squad size and human routes. Nine cover experiments displaced pressure without a consistent gain across modes. Leave terrain intact. Prioritize bots blocking each other, characters shooting over cover and reading crossfire.

## 130 · Pass a blocked teammate

In [#137](https://github.com/jvanschaack/dustline/pull/137), bots steer around the teammate blocking their path. When the starting cell is blocked, a nearby clear approach keeps the route on the correct side of the barn wall. Salvage simulations exposed three stalls lasting 9–26 seconds. Replaying them with the fix freed both pairs at the truck and recovered the barn radio within a second.

Passed 27 Node checks, 18 Chromium suites and 676/676 controlled encounters, up from 379. No jumps or overlapping pairs in that sample. Five measured batches of 500 ordinary routes showed no slowdown under variable load. In 128 Salvage games the south starters won 26/64 at 6v6 and 27/64 at 10v10. Keep checking both starts. [Reconstructed routes before](docs/passing/before.jpg) · [After](docs/passing/after.jpg)

## 131 · Read crossfire

In [#138](https://github.com/jvanschaack/dustline/pull/138), a pointed arc marks the most recent hit. Two thinner arcs keep other bearings for up to 1.5 seconds. They rotate with the view and stay tied to the original hit directions. Multiple pellets from one direction share the indicator. Hits without a horizontal bearing clear it. Review caught overlaps with grenade prompts and the Relay countdown. The compact layout now leaves space beside the pointer for an objective.

Passed 27 Node checks and 14 Chromium suites. Tested turning, damage immunity, respawns, expiration, repeated hits across the angle boundary and pixels at 640×320. [Before](docs/crossfire/before.jpg) · [After](docs/crossfire/after.jpg) · [Turning](docs/crossfire/turn.jpg) · [Relay](docs/crossfire/small.jpg) · [Frag](docs/crossfire/frag.jpg) · [Comparison](docs/crossfire/compare.webm)

## 132 · See a rifle over the rail

In [#139](https://github.com/jvanschaack/dustline/pull/139), crouching soldiers raise the stock, lean toward the sight and stagger their feet. From across the rail a player can see the rifle that fired. A muzzle flash previously fell 59 cm short of the barrel. The bore now clears the 1.03 m rail in 24 tested bridge, side and weapon combinations. Reloads and falls use the same pose. Prone limbs stay tucked near the existing hit volume. Other close walls can still clip the gun.

Passed 27 Node checks and 14 Chromium suites, including 10,800 reload poses, replay, squad batching and fallen silhouettes. Hit volumes and firing rules are unchanged. [Before](docs/field-pose/before.jpg) · [Firing](docs/field-pose/after.jpg) · [Far side before](docs/field-pose/helmet.jpg) · [Far side after](docs/field-pose/opposite.jpg)

## 133 · Where the sight was when you fired

In [#140](https://github.com/jvanschaack/dustline/pull/140), Steel and Swing plot one mark per trigger pull against the gold plate at firing time. Cycle through distances to check whether a correction holds at longer ranges. A consistent direction across at least three misses can prompt a tip. The report lasts for this round only. Scores and hit rules are unchanged. Two identical Swing sequences scored 2,550 points with 20 hits in 25 shots. The report now shows that four misses started to the right.

Passed 27 Node checks and 93 Chromium suites. Verified keyboard focus, a single mark for a shotgun shell, facing away, ten layouts and a nine-hit scripted offline Chrome round with mouse input. [Before](docs/shot-group/before.jpg) · [After](docs/shot-group/after.jpg) · [One distance](docs/shot-group/filter.jpg) · [Compact](docs/shot-group/compact.jpg)

### Design review

A visible rifle over a rail, a second hit bearing and the drill plot give the player a chance to learn from an exchange. The next gap is squad trust. A defender can still spend a short fuse behind a wall, and the map cannot express a flanking order below the deck. Address both before adding more commands. Give Station a silhouette and sign players can recognize from the road. Keep watching actual match feedback before tuning the side switch.

## 134 · Reach the device before the fuse runs out

In [#141](https://github.com/jvanschaack/dustline/pull/141), defenders with six seconds left account for a short detour around the terminal wall. A clear approach can beat a Technician behind cover. A viable hold keeps priority. Blocked ground routes share an estimate by starting cell for the current plant.

With 3.43 seconds remaining, a pair just outside the ring went from 0 to 56 successful defuses across 56 staged cases at both sites, 45 and 60 Hz. The open teammate began at 0.183 s and finished at 3.183 s in a 60 Hz example. An open lane still favored the Technician. Passed 27 Node checks and 14 Chromium suites including 120 previous defuse attempts. These are simulations of short approaches. [Before](docs/site-run/before.jpg) · [After](docs/site-run/after.jpg)

## 135 · Recognize Station from the creek

In [#142](https://github.com/jvanschaack/dustline/pull/142), a larger FUEL sign and red and cream bands wrap the existing canopy. From the southeast the stripes are visible before the pumps. The original Mill Creek sun and pump meters share the same procedural texture.

Compared six seeded views in daylight and dusk. The canopy added 16 triangles per frame with the same draw counts, geometry and texture counts, collision layout, navigation grid and game randomness. Passed 27 Node checks and 12 Chromium suites. [Before](docs/station/sign-before.jpg) · [Day](docs/station/after.jpg) · [Dusk](docs/station/sign-dusk.jpg)

## 136 · Pick a floor for the squad

In [#143](https://github.com/jvanschaack/dustline/pull/143), hold M and scroll up over a two-story building or down over a bridge. Check the destination next to the cursor and press T. Plain orders still go to the street or deck. A timed order checks the stairs as well as the street, and a bot halfway up keeps climbing. A squadmate below a bridge now blocks the lower route instead of the road above.

Review found two rejected landings and a blocked approach under the west bridge. After corrections both landings, 24 off-center underpass runs and 192 paired approaches at 30, 45, 60 and 120 Hz passed in simulation. Also passed 27 Node checks and 18 Chromium suites covering pointer lock, wheel drift, Hardcore, Relay and the 14-second limit. Combat can still interrupt an order. [Before](docs/level-orders/before.jpg) · [Upstairs](docs/level-orders/after.jpg) · [Compact](docs/level-orders/compact.jpg) · [Underpass](docs/level-orders/underpass.jpg) · [Scripted climb](docs/level-orders/upstairs.webm) · [Arrival](docs/level-orders/arrival.jpg)

## 137 · Recover a steep view on a small screen

In [#144](https://github.com/jvanschaack/dustline/pull/144), the free-cursor strip keeps lock status, Home and X visible. A steep view highlights Home. Holding X highlights cursor movement. P appears only if capture can be requested. The guide disappears when capture succeeds. Aim sensitivity and input math are unchanged.

Chrome 159 and Chromium refused real lock requests inside a restricted test page. Retried with P, checked X, leveled both pitch extremes and tested 320–1280 px widths and a simulated missing API. Chrome also captured successfully on an unrestricted page. Passed 27 Node checks and 16 Chromium suites. Physical mouse feedback is still pending. [Before](docs/mouse-help/before.jpg) · [Steep view](docs/mouse-help/steep.jpg) · [Hold X](docs/mouse-help/move.jpg) · [Locked](docs/mouse-help/locked.jpg)

### Design review

The route choices now help players plan a flank without memorizing another key. The filmed climb also exposes the next weakness. Once upstairs both allies turn the same way, leaving the other approaches unguarded. Check their lines of sight before adding more orders. Station is visible from farther out but the barn loft lacks a similar landmark. Make the controls easier to use on entry and explore a way to follow nearby action with the sound off.

## 138 · Start from the keyboard

In [#145](https://github.com/jvanschaack/dustline/pull/145), Deploy receives focus on initial load and return from play. Enter opens the first briefing, a separate press starts the match, and two Tabs reach Steel. Previously the first deployment took 15 Tabs and Steel took 17. Forward Tab now reaches Settings in seven presses instead of three. A held Enter or Space cannot activate the next screen. Mouse navigation and manual focus within the lobby are preserved.

Passed 27 Node checks and 18 Chromium suites. In Chrome 159 an offline local copy passed six browser suites, launched Steel and a 12-player match from the keyboard and returned from both pitch limits with Home. [Before](docs/entry/before.jpg) · [After](docs/entry/after.jpg)

## 139 · Guard both ways

In [#147](https://github.com/jvanschaack/dustline/pull/147), two settled allies divide the approaches to a rally. Each checks 24 directions once against terrain and solid cover. The first favors the front and the second favors open ground outside the first guard's view. A remembered contact or a callout takes precedence.

After real bot arrivals in 18 staged situations, the pair could see 2,660 of 3,310 quiet, unobstructed test positions in one perception check, up from 1,249. Coverage directly ahead dipped from 1,120 to 1,115 of 1,213. This measures detection opportunities, not wins. Passed 27 Node checks and 15 Chromium suites. [Before](docs/rally-watch/before.jpg) · [Under the bridge](docs/rally-watch/after.jpg) · [Barn](docs/rally-watch/barn.jpg)

## 140 · Read the barn loft

In [#148](https://github.com/jvanschaack/dustline/pull/148), plank flooring runs around the stair opening, knee braces sit between the windows and a red and cream patchwork star marks the creek end. The posts, gambrel rafters and boards are procedural. The upper windows and both hay doors stay clear.

Twelve daylight and dusk views averaged 478 more triangles with unchanged draw, geometry and texture counts. Collision, navigation and random state matched. Isolating the scenery change, all 92 scripted samples matched for health, positions and arrivals. Passed 27 Node checks and 16 Chromium suites after integrating guard behavior. [Before](docs/loft/before.jpg) · [After](docs/loft/after.jpg) · [Dusk](docs/loft/dusk.jpg) · [Paired guards](docs/loft/arrive.jpg) · [Climb from #143 to this build](docs/loft/compare.webm)

## 141 · Follow nearby action with the sound off

In [#149](https://github.com/jvanschaack/dustline/pull/149), Settings offers Combat captions. Up to two labels mark nearby steps, reloads and gunfire, with a chevron for sounds panned to either side. The label records the stereo side when the sound occurs. It never tracks a soldier or names their team. Cover, suppressors and quieter steps reduce the signal. With audio enabled, crowded sounds rejected from the mix are skipped. Muted play still works. Captions avoid the Relay timer and move above health when markers need space. Other urgent prompts can take precedence. The option defaults off and uses profile v5 when enabled. Earlier profiles still import.

In a 30-second scripted 12-player Relay run, 60 samples of positions, kills, health and scores matched with the option on and off, as did the final random state. Passed 27 Node checks and 97 Chromium suites, including voice limits, muted play, direction, old saves, doorway attenuation and short displays down to 320×300. [Before](docs/captions/before.jpg) · [Captions](docs/captions/after.jpg) · [Rotation](docs/captions/compact.jpg) · [Settings](docs/captions/options.jpg)

## 142 · Leave a crate for the winning radio

In [#150](https://github.com/jvanschaack/dustline/pull/150), a Salvage runner can give up a crate hold for an assigned radio that could settle the match sooner, or to score before the radio expires, sides switch or time runs out. The estimate uses straight-line distance and can miss detours. Combat, deliberate rallies and manual F captures retain priority. With no primary ammo, guidance now distinguishes scoring radios, supplies, inbound flights, available drop keys and melee. A blue save does not replenish a gun.

Staged 24–24 finishes varied approach, final shot versus spare ammo, distance and time left. With a landed crate the bot went from 0/16 wins to 16/16, reaching the radio in 1.05–1.43 seconds. Without a crate both versions won 16/16. These are scripted cases with one seed. Passed 27 Node checks and 16 Chromium suites. [Before](docs/radio-first/before.jpg) · [After](docs/radio-first/after.jpg) · [Empty weapon](docs/radio-first/ready.jpg)

### Design review

A keyboard start, split sightlines and a runner who can finish a close game make a squad easier to direct. The loft now has a clear landmark. Optional captions help players follow a fight with the sound down, but every added label competes with the shot. Keep the next equipment interaction on E and test it muted and prone before changing the loadouts. Check scoped rendering in crowded lanes and the usefulness of the end screen after an objective win. Human matches still need to settle pacing and balance.

## 143 · Skip hidden scenery and soldiers while scoped

In [#151](https://github.com/jvanschaack/dustline/pull/151), the scope's padded screen rectangle also bounds which scenery and soldiers go to the GPU. Aim and projection stay unchanged. Shadow refreshes, sights without a mask, menu views and replays retain the full view.

In Chrome at 960×540 on a Radeon RX 7900 XTX, three frozen 10v10 firefights submitted 79,525 → 64,983 triangles in rain, 70,392 → 55,548 facing the barn and 84,965 → 73,437 from farther down the road. Saved 1–6 draws. World RGB matched pixel for pixel. Median times with a one-pixel readback varied by up to 0.2 ms either way across repeated runs of nine alternating pairs per scene. There is no clear FPS change. Passed 27 Node checks and 19 Chromium suites including portrait, high DPI, shadow refresh, injury and zoom transitions. [Staged flank view](docs/scope-cull/flank.jpg)

## 144 · Stick a charge and rip it off

In [#152](https://github.com/jvanschaack/dustline/pull/152), a live charge can stick to an opponent who crosses its path. It follows their stance and facing or falls where they go down. Teammates and protected spawns are skipped. The striped casing reuses the hand model. Tap E facing open ground to shove one off before handling a nearby frag. The original fuse and thrower remain. Hardcore shows contact even when muted, without direction or countdown. Bots can throw these charges but do not remove them.

In one staged crossing the charge used to pass through the target, leaving 59 HP. It now followed them until a lethal hit at 2.2 seconds. A 14 m bot lob left 0.8 seconds at contact. A quarter-second response on level ground worked standing, crouched and prone in standard and Hardcore play at 45, 60 and 144 Hz. Review caught a lethal prone release and a sprint turn that cancelled the shove. Both are fixed. Running into the blast, throwing at a wall or reacting late can still be fatal. Passed 27 Node checks and 22 browser suites including cover, two live explosives, death and respawn. Human reaction times remain untested.

[Before](docs/moving-charge/before.jpg) · [Direct hit](docs/moving-charge/after.jpg) · [Contact](docs/moving-charge/contact.jpg) · [Muted Hardcore](docs/moving-charge/hardcore.jpg) · [Scripted escape](docs/moving-charge/escape.webm)

## 145 · Race the last finish

In [#153](https://github.com/jvanschaack/dustline/pull/153), Creek run measures cumulative time to the second hit in each ring. Finish all eight and retry to see your lead or deficit between rings. The report also identifies a slower leg after eight center hits. Timeouts and early retries keep the last complete comparison until you leave the course. No profile fields or scoring changes. A short-screen layout keeps the result and actions visible together.

A scripted pair of runs finished in 9.20 and 8.88 seconds for 1,400 and 1,410 points, unchanged from the baseline. The second was 0.15 ahead at Road and 0.25 behind at Truck. The tip correctly found a 0.40-second loss on that leg. Passed 27 Node checks and 14 browser suites including first-shot misses, ties, eight layouts and repeated restarts. [Before](docs/pace/before.jpg) · [Live gap](docs/pace/moving.jpg) · [Report](docs/pace/after.jpg) · [320×300](docs/pace/compact.jpg)

## 146 · Recognize the Mill from upstairs

In [#154](https://github.com/jvanschaack/dustline/pull/154), steel supports and an overhead shaft connect two static belt drives at the Mill. The plank deck fits around the stairwell. All details use existing materials and geometry. The Depot stays distinct.

Twelve matched daylight and dusk views averaged 0.33 more draws and 411 more triangles. Scenery batches stayed at 43, with no new textures. Matched exterior, Depot and overwatch images were identical. All 889 colliders, 14,161 navigation cells and 184 panes matched. The climb and turn kept the same positions and health at 94 samples. Passed 27 Node checks and 15 Chromium suites. [Before](docs/mill-interior/before.jpg) · [After](docs/mill-interior/after.jpg) · [Dusk](docs/mill-interior/drive.jpg) · [Matched climb](docs/mill-interior/compare.webm)

## 147 · See your best before deploying

In [#155](https://github.com/jvanschaack/dustline/pull/155), Play shows your best kills, Cyber objectives, time held or radios taken above the selected mode after the first positive result. The arrows and Deploy describe the record to screen readers. A blocked-storage notice stays in the header. A shorter panel keeps the title and controls visible together at 320×300. No changes to scoring or the save format.

The previous lobby hid a saved result until another match ended. Scripted scores, returns to Play, profile import, reload, keyboard focus and blocked storage now pass. The standalone round test also caught the placement of the shared record lookup. Moved it beside scoring. Passed 27 Node checks and 16 Chromium suites. [Before](docs/lobby-best/before.jpg) · [Relay](docs/lobby-best/after.jpg) · [Salvage](docs/lobby-best/salvage.jpg) · [Short screen before](docs/lobby-best/clipped.jpg) and [after](docs/lobby-best/small.jpg)

### Design review

Creek run now gives players a reason to retry besides the points total. Keep these comparisons quick and local. A glance in Play is enough for a returning player. Industrial details make the Mill easy to distinguish from the Depot. The next priority is what a player can get defenders to do with a grenade or a breaking window. Preserve opportunities to surprise a distracted squad. Collect more human match feedback before changing timers or scoring.

A separate offline Chrome check at `ddda96c` ran 20 cycles with 80 match starts, 40 round changes, 60 drills and 60 retries. Over the last eight cycles the WebGL counts stayed at 421 buffers, 341 vertex arrays and 67 programs. Post-collection heap changed from 9.28 to 9.44 MiB. No lost contexts or failed resets. Short stepped sessions excluded audio and pointer capture.

## 148 · Move away from a live frag

In [#156](https://github.com/jvanschaack/dustline/pull/156), a stationary bot can react to a recent bounce once a frag stops nearby. A clear blast path and serious danger are required. After the usual reaction delay, the bot looks for one short level escape, leaving room for teammates and preferring the Relay zone. Defuses, rescues, firefights, scouts and radio runs take priority. No fuse prediction.

Ten staged flanking and smoke throws against six Relay defenders caused 21 deaths before and none after. Of 60 exposures, 28 prompted movement and all defenders stayed in the zone, averaging 38 HP afterward. Five short cooks still caused ten deaths. The bridge deck protected all 30 underpass cases. In eight matched pairs of full 6v6 games at 45 Hz, only three evasions started in 197 throws on the new side. Five pairs ended identically. The other three diverged, too few to infer balance. Passed 27 Node checks and 23 Chromium suites. [Before](docs/frag-escape/before.jpg) · [After](docs/frag-escape/after.jpg) · [Blast](docs/frag-escape/blast.jpg) · [Scripted comparison](docs/frag-escape/compare.webm)

## 149 · Hear a window break

In [#157](https://github.com/jvanschaack/dustline/pull/157), idle window guards and rallied teammates can look at a breaking pane within 13 m along a clear path. After their normal reaction delay they glance for up to 1.1 seconds. They keep their post and need sight to engage. The optional Glass caption uses the same proximity and cover checks even with the sound muted.

In 20 staged upstairs Mill encounters, a posted guard initially facing away spotted an exposed player within 1.8 seconds in 0 before and 20 after. Suppressed shots into the wall stayed at 0. Review found that a separate shot could make a posted guard turn without any glass. Limited the change to the pane response and retested unseen gunfire, floors, short orders and a player leaving cover. Passed 27 Node checks and all 103 browser suites. [Before](docs/window-turn/before.jpg) · [After](docs/window-turn/after.jpg) · [Glass](docs/window-turn/glass.jpg) · [Scripted comparison](docs/window-turn/compare.webm)

## 150 · Compare attachments from any angle

In [#158](https://github.com/jvanschaack/dustline/pull/158), drag the Create-a-Class preview, or focus it and turn in 15° increments with the arrows. Double-click or Home restores the original angle. Switching attachments keeps the angle, leaving the armory resets it. Added preview-only muzzle caps and recessed lenses on the Lodestar. The existing WebGL renderer reuses the model for rotations and stays idle between inputs.

Review reproduced a zero-width drag when shrinking the window below 760 pixels with the mouse held. A layout change now ends that drag. The first integrated run sampled pixels before the native resize handler updated WebGL. Waiting for the resize restored exact image equality in five consecutive runs. Tested shrink and restore, input outside the panel, both pitch limits on all five primaries, attachment changes, saved state, idle rendering, viewport restoration and a paused match. Passed 27 Node checks and 16 Chromium suites. [Old still](docs/try-kit/edit.jpg) · [Turned](docs/inspect/turned.jpg) · [Eyepiece](docs/inspect/rear.jpg) · [Chrome drag](docs/inspect/rotate.webm)

## 151 · Read a throw across the lane

In [#159](https://github.com/jvanschaack/dustline/pull/159), the supporting arm follows the grenade as the rifle dips, then returns to the handguard over the existing 460 ms recovery. Rescue smoke takes a lower path. Replay uses the original time and heading. Review found a release hidden by a reload already underway. The most recent action now controls the hand in either order.

Matched releases preserved projectile positions, velocities, fuses and readiness times. A visible throw cost three draws and 92 triangles over the former pose in a staged view. First use of four existing batches consumed 16 random values for Three.js identifiers, so later seeded matches can diverge. Passed 27 Node checks and 20 Chromium suites including 9,936 poses, refilling during a throw, cancelling a later reload, death and replay. [Before](docs/field-throw/before.jpg) · [After](docs/field-throw/after.jpg) · [Smoke](docs/field-throw/low.jpg) · [Scripted comparison at one third speed](docs/field-throw/compare.webm)

### Design review after 151 cycles

An idle guard can react to a nearby frag or glass, and a player can see a throw from across the lane. Those cues make the same fight easier to read for both sides. The comparison also showed that a smoke canister and frag look identical in flight. Two classes with the same rifle are similarly hard to tell apart between lives. Fix both before adding more equipment. Then test whether dawn mist makes the creek a worthwhile flanking route without hiding threats on the deck. Preserve current rewards and timers pending human match feedback.

## 152 · Recognize a class before spawning

In [#160](https://github.com/jvanschaack/dustline/pull/160), two custom slots with the same primary used to differ by one digit. The next-life and Cyber setup previews now show attachment, grenade count and types, and three perks. Class changes still wait for respawn or apply during Cyber setup. Under 560 pixels the latest elimination sits above the timer. The replay marker can shift clear of the preview or hide if there is no room.

Passed 27 Node checks and 16 Chromium suites. Tested real bracket inputs, identical primaries with different gear, the built-in scope, long names, a replay and ten sizes from 320 × 300 through 1920 × 1080. No text overlaps in 13 measured scenes. [Suppressed](docs/kit-recall/quiet.jpg) · [Supply](docs/kit-recall/supply.jpg) · [Countdown](docs/kit-recall/respawn.jpg) · [Narrow before](docs/kit-recall/before.jpg) · [Narrow after](docs/kit-recall/replay.jpg)

## 153 · Tell a smoke canister from a frag

In [#161](https://github.com/jvanschaack/dustline/pull/161), the flashbang and smoke canister keep their blue and orange bands after release. The frag keeps a rounded body and collar. Three original shared meshes tumble in flight and tip onto the ground. The striped charge keeps its own model.

Flight, bounce, fuse and final positions matched the earlier shapes. One draw per projectile, 144–160 triangles each instead of 36. For 18 mixed throws that meant 2,784 triangles instead of 648, no additional textures. Startup geometry IDs used 12 extra random values. Per-launch random counts matched. Passed 27 Node checks and 18 Chromium suites. [Before](docs/field-equipment/before.jpg) · [After](docs/field-equipment/after.jpg) · [Dusk](docs/field-equipment/dusk.jpg) · [Staged comparison](docs/field-equipment/compare.webm)

## 154 · Take the creek at dawn

In [#162](https://github.com/jvanschaack/dustline/pull/162), a sixth condition puts a cold fog layer below warm morning light. Drop from the bank and the fog thickens along the line of sight. At creek level the fog cuts bot sight to 17.8 m between standing soldiers or 10.8 m when both are prone. It can also stop the flash from a low grenade. Bridge-level shots keep longer sight lines. Weather selection persists. Only exporting Creek fog requires profile version 6. Older formats remain readable.

A staged descent ended with three visible opponents by day and one within bot sight in fog. Five rendered depth samples matched expected brightness within one gray level. Underpasses, diagonal sight in both directions, a 13 m floor flash, close contact, the bridge, weather cycling, invalid profiles and older conditions passed. Updated Rain and Dust storm navigation for the new step. Passed 27 Node checks and 108 Chromium suites.

On Chrome with a Radeon RX 7900 XTX, Dusk and Creek fog each took a median 2.2 ms for a frozen 1024 × 576 scene with 20 players. Four blocks of 18 timed frames per condition, each with pixel readback. Both used 125 draws, 103,434 triangles, 28 textures and 53 geometries. Compiled programs grew from 28 to 44 on the first switch, then stayed at 44. This excludes gameplay and shader warmup. [Bank](docs/creek-fog/bank.jpg) · [Day](docs/creek-fog/day.jpg) · [Creek](docs/creek-fog/creek.jpg) · [Staged descent](docs/creek-fog/compare.webm)

## 155 · Swap a rifle or restock

In [#163](https://github.com/jvanschaack/dustline/pull/163), aim at a gold pouch within 3 m in Deathmatch or Relay and tap Y to replace your primary. The prompt shows the attachment and remaining rounds. Walking over it still grants ammo. Either choice consumes the same pouch. The replacement has no spare rounds, and the original class returns at respawn. Cyber revives keep their equipment and Salvage keeps its radios.

Review caught scope edge offers, hidden reload timing, a clue about unseen grenades in Hardcore and overlapping text at 320 × 300. Tightened scoped aim, kept the reload visible, protected explosive prompts and made space on compact screens. Pausing distinguishes a changed primary from the next class. Added Y to the controls guide and grouped stance keys to fit 854 × 480.

Passed 27 Node checks and 24 Chromium suites. Tested both pickup orders with an ally, reuse, expiry, walls, empty kits, identical scopes, changed magazines, mouse and keyboard priorities, saved data and respawn. A staged shot spent one of four rounds with zero reserve. [Offer](docs/take-primary/offer.jpg) · [Equipped](docs/take-primary/equipped.jpg) · [Scope](docs/take-primary/scope.jpg) · [Scripted clip](docs/take-primary/swap.webm)

## 156 · A landmark across the creek

In [#164](https://github.com/jvanschaack/dustline/pull/164), the two approaches to each mill have a weathered wheat sign, corner drainpipes and brackets. Brick courses align across door and window sections. All art is procedural. The original openings, collision and firing lanes are intact.

Passed 27 Node checks and 19 Chromium suites. A split wall and a solid wall matched at both tested orientations within four red channel levels. In four frozen 1152 × 648 Chrome views the full scene gained one draw call and 332–428 triangles. The lane went from 80 draws and 37,861 triangles to 81 and 38,289. [Before](docs/mill-front/before.jpg) · [After](docs/mill-front/after.jpg) · [Paired pan](docs/mill-front/compare.webm) · [Dusk](docs/mill-front/dusk.jpg) · [Yard](docs/mill-front/yard.jpg)

### Design review after 156

The same shapes now connect a class preview, a visible throw and a grenade in flight. The pouch makes a player weigh a few loaded shots against a refill. Another pickup key would crowd that choice. Keep progression focused on personal records. Weather and recognizable buildings give players a reason to choose their approach, but a low pine can hide an opponent who can still see through it. Fix visibility and cramped HUD warnings before adding visual detail. Try a shorter optional Relay circuit using the creek and interiors. Measure actual bot travel and retain the full crossing for players who like long rotations. Human feedback on pacing and mouse feel remains open.

## 157 · Keep the sight clear in small windows

In [#165](https://github.com/jvanschaack/dustline/pull/165), the live HUD moves the score beside the radar below 600 pixels wide. In very short windows the weapon, grenades and health share a row. When space runs out, a grenade warning takes priority over a streak label, compass or elimination.

Independent review found a reload hiding the Relay marker above a pouch, rear grenades covering the reload and Hardcore notices across the score. Moved those elements apart and added overlapping-event cases. Verified all four modes at eight sizes including 320 × 300 and 390 × 844. Passed 27 Node checks and 28 Chromium suites. [Before](docs/small-field/before.jpg) · [After](docs/small-field/after.jpg) · [Stacked timers](docs/small-field/stack.jpg) · [Rear grenade](docs/small-field/rear.jpg) · [Hardcore](docs/small-field/hardcore.jpg) · [Tall](docs/small-field/tall.jpg)

## 158 · Clear the lanes under the trees

In [#166](https://github.com/jvanschaack/dustline/pull/166), an enemy behind the depot pine was completely hidden from the player even though both soldiers had a clear shot. Raised and reshaped all 26 playable crowns and moved decorative rocks and trees behind the perimeter wall. Ground footprints, five foliage batches, 130 crown pieces and supply exclusion radii stay the same.

Tested transformed triangles against sightlines the simulation considered clear. Foliage crossed 441 of 1,011 standing lines and 727 of 1,005 with one endpoint raised 1.2 m before the change. Both dropped to zero. From upper-floor edges to outdoor targets, 800 of 5,399 were obstructed. Eight still crossed a short tree after the first pass. Giving short trunks more height and matching the wood collider to the full visible trunk removed the last overlaps in that sample. Four lines now hit actual wood. None of the 5,395 clear lines crossed foliage. This is sampled coverage.

Passed 27 Node checks and 22 Chromium suites. [Pine before](docs/low-branches/before.jpg) · [After](docs/low-branches/after.jpg) · [Staged sidestep during the first pass](docs/low-branches/compare.webm) · [Wall before](docs/low-branches/rock.jpg) · [After](docs/low-branches/edge.jpg) · [Loft before](docs/low-branches/barn.jpg) · [After](docs/low-branches/loft.jpg)

## 159 · Hold the ground floors

In [#167](https://github.com/jvanschaack/dustline/pull/167), choose Creek on the Relay screen for Bridge → Mill Floor → Dry Wash → Farm Floor. This session choice survives a rematch or side swap. Classic remains the default on a fresh load. The two routes share record, scoring and team settings. The briefing numbers the new sites. Bots, previews and rings follow the creek down 2.4 m. Upstairs players can overlook a fight without scoring from a different floor.

Surveyed routes before choosing the four-site loop. The longest center-to-center path measured 40.9 m against 86.8 m from Windmill to Silos. All 152 isolated bot approaches worked, with one northeast spawn taking 19.1 seconds to reach the farmhouse. Both full squads settled independently and all 19 bot posts are distinct at each site.

Pilot comparison on the prototype, before the canopy update, used Regular in daylight, 45 Hz, both starts. In 24 paired 2v2s, empty time per complete rotation after the opener averaged 6.90 s on Classic and 5.69 s on Creek. Pilot wins fell from 10 to 5. In ten paired 6v6s a team missed the zone in 5/24 and 12/23 such rotations respectively. Shorter paths can still favor the home side indoors. Rejected a spawn preference in a separate 48-pair run. It reduced distance but widened the north advantage at the mill. Three control scores varied when replay order changed. These are directional results. [#30](https://github.com/jvanschaack/dustline/issues/30) still needs human play.

Passed 27 Node checks and 29 Chromium suites. [Selector](docs/creek-relay/choice.jpg) · [Briefing](docs/creek-relay/brief.jpg) · [Scripted crossing](docs/creek-relay/rotation.webm) · [Upper floor](docs/creek-relay/above.jpg) · [Farm](docs/creek-relay/farm.jpg)

## 160 · Separate the red dot from red paint

In [#168](https://github.com/jvanschaack/dustline/pull/168), a round emitter and dark rim stand out against the barn and sky. A lighter lens tint preserves detail in the lane. The chamfered hood, fasteners and amber marks share one mesh across weapons and the armory. No changes to aim, recoil, zoom, iron sights or scopes.

The rim disappeared on a pale backdrop at 480 × 300 in an early version. The final dot scales up on small render buffers. It covers more of a distant target there. Checked red, cream and dark backgrounds at four sizes down to 192 × 180 rendered pixels across all four reflex primaries. In a staged 1152 × 648 Rift view the hands pass went from 23 draws and 936 triangles to 22 and 1,336 while aiming. Worst sight error was below 0.12 pixel in 1,741 poses at 960 × 540.

Passed 27 Node checks and 27 Chromium suites. [Before](docs/reflex/before.jpg) · [After](docs/reflex/after.jpg) · [Barn paint](docs/reflex/red.jpg) · [Dusk](docs/reflex/dusk.jpg) · [Hip](docs/reflex/hip.jpg)

## 161 · Hear a strike pass overhead

In [#169](https://github.com/jvanschaack/dustline/pull/169), a synthesized flyby follows the middle jet. Pitch drops as the formation passes. Walls reduce the sound. A single optional Jets caption gives its bearing even when muted. The sound uses the moving plane and gives no team or target location. Only the nearest two formations play at once.

In a staged seven-second offline mix, RMS went from 0.0407 to 0.0423 and peak from 0.780 to 0.768. One shared 96 kB buffer took about 4 ms to synthesize in a local sample. Subsequent updates took about 2.4 ms total over 208 frames. Heard a downmix and checked stereo channels numerically. Live headphone balance remains unverified. Passed 27 Node checks and 20 Chromium suites including overlap, caption side, listener changes, replay, pause and cleanup. [Before](docs/strike-audio/before.mp3) · [With jets](docs/strike-audio/mix.mp3) · [Isolated pass](docs/strike-audio/solo.mp3) · [Caption](docs/strike-audio/caption.jpg)

### Design review

Creek gives the mill and farmhouse a reason to fight indoors and makes the approach shorter, but one side can miss a whole rotation. Keep Classic as the default and show players where each match turned before tuning spawns. Keep a shared record while we compare the routes. The compact score strip, clearer tree cover and brighter sight picture help in the same crossing without another control. The M map still prints building names directly under indoor rings, obscuring marks at small sizes. Clear those while giving players a way to react to visible flashbangs using their existing aim controls. Watch short startup costs as more procedural sounds arrive.

## 162 · Review a Relay match by rotation

In [#170](https://github.com/jvanschaack/dustline/pull/170), Zone report switches the final roster to hold times for Blue, Red and you. It shows who scored first and how long it took both teams to occupy the ring together. A dash can mean the sides scored in separate visits. Repeated sites get separate rows. A shortened last rotation shows its duration. Rematch clears the report and no history is saved.

Two scripted 6v6 matches at 45 Hz with the player idle ended 21–90 on Classic and 0–90 on Creek. Per-zone time, team and player totals agreed with each match clock and the existing counters. Neither match had simultaneous occupation, even in Mill Yard where each team scored over 16 seconds. For [#30](https://github.com/jvanschaack/dustline/issues/30), check both teams' time as well as the first contest before drawing conclusions about access. These samples cannot establish balance.

Passed 27 Node checks and 26 Chromium suites including keyboard, narrow windows, timeout, split ticks and repeated rotations. [Roster](docs/zone-report/before.jpg) · [Report](docs/zone-report/after.jpg) · [Compact](docs/zone-report/short.jpg) · [Creek](docs/zone-report/creek.jpg)

## 163 · Turn away from the burst

In [#171](https://github.com/jvanschaack/dustline/pull/171), flash exposure depends on where each soldier looks at detonation. A direct view at 7 m lasted 2.34 s in a staged test, a sideways view 1.55 s and a turn away 0.51 s. A weaker second burst cannot shorten an existing one. A blue FLASH cue appears on a visible threat in the last 0.85 s outside Hardcore. Lethal warnings take priority. A projectile crossing a scope can be visible for only a few frames.

Five bridge lobs from 10–24 m crossed the sight and burst behind a stationary player. Turning immediately would have increased exposure from 0.72–0.76 s to 3.25–3.46 s. Dropped directional advice. Rejected a shorter lob after 92 paired scripted throws with flash availability forced. It raised self-flashes from 14 to 31 and Hardcore friendly incidents from 4 to 14.

Passed 27 Node checks and the full set of 116 Chromium suites. [Warning](docs/turn-flash/warning.jpg) · [Compact](docs/turn-flash/compact.jpg) · [Scripted dark flash comparison](docs/turn-flash/compare.webm) · [Recovery](docs/turn-flash/recovery.jpg)

## 164 · Find the next zone on a small map

In [#172](https://github.com/jvanschaack/dustline/pull/172), the M map moves landmark names clear of active and upcoming rings. Squad dots used to cover the letters of FARM and MILL on Creek. A dashed key now matches the next zone on large maps. Without space for the side panel, the map puts the next name beside the active timer during rotation warnings.

Checked the painted name boxes against both objectives in 126 route, warning and size combinations. A separate geometry sweep found no overlap between landmark labels with rotation warnings from 220 to 790 map pixels. Passed 27 Node checks and 24 Chromium suites. [Before](docs/relay-map/before.jpg) · [After](docs/relay-map/after.jpg) · [Small before](docs/relay-map/old.jpg) · [Small after](docs/relay-map/small.jpg)

## 165 · Find the farmhouse from the creek

In [#173](https://github.com/jvanschaack/dustline/pull/173), horizontal whitewashed boards wrap the farmhouse walls and gables. Dark green shutters distinguish it from the depot even at dusk. The barn already has crossed doors and a distinct roof. Kept its silhouette. The shutters use one original procedural 128 × 192 texture with louvers, panels and weathered edges.

Ten matched Chrome views at 1088 × 612 added at most one draw, 76 triangles and one texture. Reused existing planes. The world seed and checksums for 889 solids and 184 glass panes matched. Tested all 38 shutter leaves for orientation, spacing and clear glass, and checked rendered boards across split wall sections. Passed 27 Node checks and 22 Chromium suites. [Before](docs/farm-front/before.jpg) · [After](docs/farm-front/after.jpg) · [Dusk](docs/farm-front/dusk.jpg) · [Detail](docs/farm-front/near.jpg)

## 166 · Keep the view still after a quick X release

In [#174](https://github.com/jvanschaack/dustline/pull/174), releasing X resets the free cursor even when the whole reposition happens between simulation ticks. In the [slowed Chrome comparison](docs/vertical-aim/release.webm) the first pointer report after release tilted the old view by 27.5° at 3× sensitivity. The same report moved the new view by 0°. The right side shows the fix. Both sides receive Home afterward.

Settings now lets you adjust vertical mouse movement from 25 to 150% and invert it. Normal direction at 100% is the default. Map, menu, weapon preview and arrow keys retain their inputs. Older profiles import with the defaults. Export only needs version 7 for changed vertical controls. [Before](docs/vertical-aim/before.jpg) · [After](docs/vertical-aim/after.jpg) · [70%](docs/vertical-aim/controls.jpg) · [Compact](docs/vertical-aim/small.jpg)

An early build clipped an otherwise valid 50 px downward movement at 3× and 150%. Two 25 px upward reports left a 6.88° error. Filtering before scaling restored the original cutoff and zero error in Chrome with capture. The cap still limits extreme single reports. Higher vertical settings increase the permitted angle per report. The free-cursor sweep covered 51,840 out-and-back paths with no reversals or residual error above tolerance.

Passed 27 Node checks, 22 Chromium suites and 3 offline Chrome mouse suites. A separate Chrome run checked capture, both pitch extremes, Home, a sensitivity change during Steel and deployment into Creek Relay. Scripted input cannot confirm the feel of the original physical mouse.

### Design review

The Relay report and map now distinguish the next location from the current fight. The farmhouse can be identified without opening the map. A flash crossing a scope may be visible very briefly, so avoid adding more text to that warning. The new controls leave existing aim alone by default. Keep profile upgrades conditional and prefer current keys for the next combat work. Next, test the risk of removing a teammate’s charge and give returning Creek runners a movement goal without adding another score to chase. Continue to hold off on spawn changes until we have human comparisons.

## 167 · Get a charge off a teammate

In [#175](https://github.com/jvanschaack/dustline/pull/175), aim at a live charge on a squadmate within 1.65 m and tap E. The shove starts at the charge. The original thrower keeps credit and the clock keeps running. Helping gives up spawn protection, interrupts a reload and delays the next shot by 0.22 s. A charge on your own gear or a returnable frag takes priority. Hardcore omits the timer and bearing.

A scripted 14 m bot lob attached with 0.80 s left at 60 Hz. Both soldiers survived 18 open-lane cases with an approximately quarter-second reaction across three stances, three update rates and both rulesets. In Hardcore, shoving into the bridge rail or leaving it too late killed both. These captures isolate the interaction with a stationary teammate. Checked moving out of reach, walls, intact glass, smoke, blocked angles, completed lives and competing actions.

Passed 27 Node checks and 25 Chromium suites. [Before](docs/charge-rescue/before.jpg) · [After](docs/charge-rescue/after.jpg) · [Relay](docs/charge-rescue/compact.jpg) · [Blast](docs/charge-rescue/blast.jpg) · [Half-speed sequence](docs/charge-rescue/shove.webm)

## 168 · Take the second shot on the move

In [#176](https://github.com/jvanschaack/dustline/pull/176), a Creek run retry offers four optional strafe hits. Stay in each ring and step sideways while hitting its second plate. The report underlines successful ring names. An early speed-only rule counted a single fast tap but rejected sustained prone movement. The final check requires at least 80 ms of actual lateral travel with directional input. Standing, crouching and prone all worked with five primaries. Shots outside, misses and first plates earn nothing. The challenge has no effect on score, time bonus or saves.

Steel and Swing hold the player still. At 60 Hz a staged aimed sidestep in Creek and Deathmatch traveled 1.20 m in 0.4 s with equal spread. Across 75 paired runs with five kits the same inputs gave the same shots, timing and scores before and after. In 25 aimed runs the driver earned 95 of 100 strafe hits. Stationary controls earned zero. The slower rifle missed a step during a reload. Human skill transfer remains untested.

A compact ammo count keeps the scope and reload prompts clear on narrow drill screens. Passed 27 Node checks and 28 Chromium suites. [Prompt](docs/creek-strafe/prompt.jpg) · [Hit](docs/creek-strafe/hit.jpg) · [Report](docs/creek-strafe/report.jpg) · [Scripted run against preset times](docs/creek-strafe/run.webm) · [Scope before](docs/creek-strafe/before.jpg) · [After](docs/creek-strafe/after.jpg)

## 169 · Keep the last attacker near an armed EMP

In [#177](https://github.com/jvanschaack/dustline/pull/177), the last attacking bot skips new rescue assignments more than eight metres from an armed EMP. A nearby teammate can still get help, a revive already under way can finish, and a human player can choose any reachable rescue. A second surviving attacker frees the first to leave again.

In 24 staged late plants, a downed ally 16 m away drew the guard as far as 14.86 m from the site. The scripted defender defused 18 times, turning those rounds into draws. Within the same setup, the new guard stayed within 3.36 m and stopped all 24 attempts, matching the no-casualty control. Tested both ends and both approaches with two defender kits over three seeds. In a separate sample of 36 automated rounds only three reached a plant. The staged results say little about typical round outcomes.

Passed 27 Node checks and 21 Chromium suites. [Before](docs/hold-emp/before.jpg) · [After](docs/hold-emp/after.jpg)

### Field guide refresh

In [#178](https://github.com/jvanschaack/dustline/pull/178), the public [README](README.md) shows five new scripted Chrome views from `9501450`. [Dusk](docs/mill-creek-guide/dusk.jpg) has the HUD hidden. [Lobby](docs/mill-creek-guide/lobby.jpg), [Cyber](docs/mill-creek-guide/cyber.jpg), [Relay](docs/mill-creek-guide/relay.jpg) and [Swing](docs/mill-creek-guide/swing.jpg) show the current controls and map. These replace [earlier captures](docs/readme/dusk.jpg) in the guide. The single-file download, mouse recovery and profile transfer are up front. Checked all 222 media references and 13 section links. No game code changed.

## 170 · Read the Skiff slide

In [#179](https://github.com/jvanschaack/dustline/pull/179), the sidearm has a separate slide, recessed rear plate and three aligned sight marks. The slide cycles on each shot and stays back when empty, including through a weapon swap. A fresh magazine seats before the slide closes. Reduced motion shortens the stroke. In the first pass the two rear dots sat below the front tip and the new cartridge floated off the angled magazine. Both now have geometry checks.

The hip model used 10 draw calls and 1,092 triangles, previously 19 and 564. That took the matched scene from 76 calls to 67 and 54,343 triangles to 54,871. No frame-rate gain inferred. In an isolated Chrome profile a synthetic save from the local #46 build retained all 18 fields, including all ten kits and both drill scores, across the upgrade and reload. All 27 Node tests and 123 Chromium suites passed, including interrupted, partial and fast reloads, projected aim, optics and weapon lighting. [Before](docs/pistol-slide/before.jpg) · [After](docs/pistol-slide/after.jpg) · [Aim](docs/pistol-slide/sights.jpg) · [Empty](docs/pistol-slide/empty.jpg) · [Reload](docs/pistol-slide/reload.jpg) · [Scripted comparison at half speed](docs/pistol-slide/compare.webm)

### Design review

Reusing E for a teammate and adding a goal to existing retries kept both changes optional. The sidearm now signals an empty magazine even without the HUD. A paused drill still describes match controls and an EMP pickup can reset mid-sprint. Fix both before adding more controls. Personal records and retries already give returning players a target. Keep them comparable.

Only three of 36 simulated Cyber rounds reached a plant. In a separate comparison of 80 openings per location, nobody carrying the case on the west bridge route got within ten metres of the site. The dry wash produced five plants, three from one seed, against two at center. Test it for variety, leave the center bridge as default and avoid balance claims. Preserve the simple save format and fit the location choice into the existing lobby.

## 171 · Pick up the EMP at a sprint

In [#180](https://github.com/jvanschaack/dustline/pull/180), the 0.18 s pickup keeps its two-metre reach and clear path checks but no longer cancels after moving 1.5 m. A sprinting Vanguard could cover 1.56 m in the required hold. The carrier can now keep moving while taking the case, as with a teammate handoff. Planting, defusing, reviving and capturing a crate keep the displacement limit.

Across eight frame rates and two directions, Vanguard improved from 0 to 16 successful pickups and Raider from 14 to 16. All 32 walking controls passed both times. These were open-deck crossings without opposition. Getting a case to the other site under fire is still difficult.

Passed 27 Node checks and 24 Chromium suites. Tested releasing F between ticks, leaving reach, blocking the path and keeping longer holds stationary. [Before](docs/running-pickup/before.jpg) · [After](docs/running-pickup/after.jpg) · [Half-speed crossing](docs/running-pickup/compare.webm)

## 172 · Learn controls for the current drill

In [#181](https://github.com/jvanschaack/dustline/pull/181), pause and press H to see what works in the current drill. The old screen promised squad commands, movement in a stationary drill and a field map. Following its rally instruction during a timed attempt could instead restart the drill. The new guide explains hold-to-retry, pre-shot plate switching, and when a sidestep can count. It follows the selected aim mode and weapon. Gameplay and scores are unchanged.

Passed 27 Node checks and 23 Chromium suites. An additional 19 Chrome input checks included reloads, wheel swaps, sprint, slide and mantle. Those input checks stubbed pointer capture. The screenshots used Chrome capture. [Old controls](docs/drill-controls/before.jpg) · [Steel](docs/drill-controls/steel.jpg) · [Creek retry](docs/drill-controls/retry.jpg) · [Portrait](docs/drill-controls/portrait.jpg)

## 173 · Meet in the dry wash

In [#182](https://github.com/jvanschaack/dustline/pull/182), switch the EMP from Bridge to Dry Wash in the lobby. The case starts beside the striped barrier between the farmhouse and the flour mill. The case sits at terrain height in either location. The choice survives side switches and rematches in the same page. A fresh page keeps the familiar bridge opening. No new profile keys or separate records.

First passes clipped Deploy at 320 × 300 and put the EMP caption over the wrong crossing. A shorter lobby description, two columns of keys on a short briefing and an EMP tag on the setup map kept the location legible. The mark clears when the round starts. Checked 5,672 legal positions for drops around the wash in Chrome, including 192 positions in pickup range. None buried the case or blocked a valid pickup.

Eight full bot matches with the new starting location completed in 75 rounds, with a pickup in 50 rounds and a plant in four. Tested both ends at 3v3, 6v6 and 9v9, with and without Hardcore. The observer took no part. This checks round transitions and reachability. Human balance remains open.

Passed 27 Node checks and 24 Chromium suites. [Lobby](docs/wash-case/lobby.jpg) · [Briefing](docs/wash-case/brief.jpg) · [Short screen](docs/wash-case/small.jpg) · [Portrait map](docs/wash-case/setup.jpg) · [Staged sprint at 80% speed](docs/wash-case/run.webm) · [Facing the mill](docs/wash-case/mill.jpg) · [Facing the farmhouse](docs/wash-case/farm.jpg)

## 174 · Keep lamp light off the truck grille

In [#183](https://github.com/jvanschaack/dustline/pull/183), the dusk, rain and fog shaders keep a valid lamp texture when the renderer switches between ordinary and instanced scenery. Reusing a material could leave the lamp sampler pointed at the shadow map on subsequent frames. It painted stripes on truck cabs, bumpers and other surfaces. The first fix missed a return to dusk after a daylight frame. The regression now exercises the cached variants.

Across six views Chrome had 59 incorrect bindings in 459 checks before the fix. Chrome and Edge 159 each had zero in 459 afterward and zero in 115 after graphics recovery. Draw calls, triangle counts, texture counts and geometry counts stayed equal in each comparison. The shadows-off capture was byte-identical. Passed 27 Node checks and 25 Chromium suites. [Rain before](docs/lamp-shadows/before.jpg) · [Rain after](docs/lamp-shadows/rain.jpg) · [Dusk before](docs/lamp-shadows/previous.jpg) · [Dusk after](docs/lamp-shadows/dusk.jpg) · [Updated cover](docs/lamp-shadows/bridge.jpg)

## 175 · Catch a near-ready Skiff press

In [#184](https://github.com/jvanschaack/dustline/pull/184), one press within 25 ms of the pistol's next legal shot can wait until the first eligible tick. Carry at most one tick of fractional time so rounding cannot keep pushing the next shot back. The trigger remains semi-automatic. Scope changes do not create shots. Switching weapons, starting other actions, pausing or dying clears the pending press.

With 12 Chrome clicks at 160 ms intervals on a simulated 60 Hz timeline, seven shots became twelve. At 156.25 ms across six rates, accepted presses rose from 527 of 720 to 720 of 720. With ±8 ms click variation and ±9% frame variation the result was 515 to 716. The simulated 95th percentile from press to drawn frame rose from 16 ms for accepted clicks to 23 ms for all clicks at 60 Hz and 160 ms spacing. These timings exclude hardware latency. An earlier unrestricted click loop did not confirm each click reached a tick. The comparison below verifies every input.

Passed 27 Node checks and all 128 Chromium suites including 80 and 140 ms over-speed taps, held and dry triggers, interruptions and shot deadlines. [Before](docs/skiff-timing/before.jpg) · [After](docs/skiff-timing/after.jpg) · [Half-speed comparison](docs/skiff-timing/compare.webm). The test holds aim fixed. Compare shots and remaining rounds. Hit counts vary with spread.

### Design review

The new opening changes where squads converge without another mode or save format. The dry wash completed all eight bot matches, but plants remained rare. Keep that route optional while looking for human feedback. The most useful recent fixes came from playing across systems, including sprinting for the case, pausing in practice and firing the pistol near its rate limit. The lighting defect also took multiple frames to appear. Preserve those combinations in tests.

The next priority is class choice. Medic only accelerates regeneration, which Hardcore disables. Technician's main benefit is limited to Cyber. Try quicker revives and supply holds, check the deadlines in the HUD and avoid changing Hardcore health or introducing new keys.

## 176 · Rescue a squadmate a second sooner

In [#185](https://github.com/jvanschaack/dustline/pull/185), Medic cuts a Cyber revive from four seconds to three. The helper's current kit sets the time. Squad assignments, smoke decisions, the incoming helper indicator and debrief use the new timing. The class editor explains which benefit applies. Hardcore still disables regeneration. The editor and respawn preview mark Medic inactive in the other three Hardcore modes.

One second into the hold, [Flint's timer](docs/medic-revive/after.jpg) shows two seconds left, down from [three](docs/medic-revive/before.jpg). [Echo helping the player](docs/medic-revive/spectator.jpg) uses the same clock. Passed 27 Node checks and 25 Chromium suites. Checked a finish exactly at bleed-out, an impossible late start, switching helpers, class edits during a hold, [640 × 360 class selection](docs/medic-revive/class.jpg), health, rewards and squad cover. The shots use staged rescues. The effect on match balance remains unmeasured.

A separate review found that releasing and pressing F between simulation ticks can preserve progress at a crate. Test that input sequence across all holds with the upcoming Technician update.

## 177 · Open a supply crate under fire

In [#186](https://github.com/jvanschaack/dustline/pull/186), Technician opens a crate in 1.92 seconds instead of three. Its existing plant and defuse modifier also drives the countdown, Salvage hints and bot choices between supplies and a radio. Crates still give one bonus streak, full reserves to the opener and up to a magazine per weapon to nearby teammates. The class menu names the benefits for the selected mode.

An independent review found that F up and down between ticks let a player keep progress. Reproduced at a crate. Key release now ends any hold immediately. Dispatching both events between ticks resets capture, revive, plant, defuse and pickup with either perk. The isolated round suite initially missed the new timing helper. Keeping it alongside the defuse function lets the harness exercise the same code. A two-second window works for Technician. A tie with the fuse loses.

Passed 28 Node checks and 45 Chromium suites, including 16 combinations of mode, kit and human or bot opener. Reviewed [the class menu](docs/technician-drops/class.jpg) and staged [before](docs/technician-drops/before.jpg) and [after](docs/technician-drops/after.jpg) holds 1.02 seconds in. [Replay both holds](docs/technician-drops/compare.webm) with the new timing on the right.

### Medic follow-up

Compared the builds from #184 and #185 in 128 complete 6v6 bot matches, 32 pairs per ruleset at 45 Hz on Regular with alternating starting ends. All 1,181 rounds finished. In normal Cyber the average successful revives per round rose from 1.64 to 1.92 and average active round length rose from 24.27 to 24.54 seconds. In Hardcore the corresponding changes were 2.19 to 2.20 and 19.42 to 19.46 seconds. No player was revived more than three times in a round. Removing the player from a six-allies setup for the simulation left blue with one Medic and red with two. This differs from the default five allies and six opponents, which have one Medic bot each. Avoid drawing conclusions about side balance.

## 178 · Identify the depot from either road

In [#187](https://github.com/jvanschaack/dustline/pull/187), a faded yellow freight stripe sits between the entrance lamps and upper windows. All four faces share a 1024 × 64 canvas texture. Hand-built glyphs, a packing crate stencil and a separate deterministic wear pattern leave the simulation seed unchanged. The paint has no collision, sight or shadow geometry.

[Doorway before](docs/depot-sign/before.jpg) · [After](docs/depot-sign/after.jpg) · [From the creek](docs/depot-sign/creek.jpg) · [At dusk](docs/depot-sign/dusk.jpg). Matched scripted views including a 6v6 firefight used a positioned, invulnerable player. The band adds one draw and up to eight triangles when visible, zero when culled. Passed 28 Node checks and 17 Chromium suites, including rays across all four facades, clear doorways and windows, scenery budgets, weather and offline play. This leaves the depot pressure question in [#19](https://github.com/jvanschaack/dustline/issues/19) open for human players.

## 179 · See the dressing pouch during a rescue

In [#188](https://github.com/jvanschaack/dustline/pull/188), an idle support hand lifts a dressing pouch as you hold F. The motion follows the active revive. Aiming, firing, reloading and switching to EMP work take over immediately. Reduced motion keeps the pouch still. The cue reuses the throwing arm, adds one rigid pouch mesh and leaves health, combat and hold rules alone.

[Before](docs/rescue-hand/before.jpg) · [After](docs/rescue-hand/after.jpg) · [480 × 320](docs/rescue-hand/short.jpg) · [Three-second Medic revive](docs/rescue-hand/medic.webm). Inspected a [Medic at work](docs/rescue-hand/medic.jpg) in the integrated game in Chrome. The staged rescue uses a stationary player and a downed teammate. Passed 28 Node checks and 25 Chromium suites including hold timing at both lengths, scope, combat, interruption, fresh holds, changing to the EMP, narrow screens and round reset.

### Design review

The perks now affect decisions under fire. Choosing a quicker revive can save a teammate near bleed-out and a shorter supply hold leaves more time to reach a radio. Both reuse F. The class menu needs to make it clear when a perk has no benefit. In Hardcore outside Cyber, Medic still has none. Avoid adding passive bonuses until players report how often they run into that choice.

The four large buildings are easier to tell apart. The depot stripe helps when the compass is crowded, though it does not answer the sight-line question in #19. Shift attention to what players see after they go down. Smoke currently vanishes from the killcam, making it harder to judge when a lane opened. Try a chance to use a remaining smoke grenade while waiting for a rescue. It must cost a real charge and preserve the risk of obstructing your own team.

## 180 · Keep smoke in the killcam

In [#189](https://github.com/jvanschaack/dustline/pull/189), a cloud that disperses before the fatal shot still appears in the replay. History samples retain membership while clouds exist. The replay uses the original position and expiry to reconstruct growth, movement in the shader and dissipation. Only the playback meshes are temporarily added to the scene, with shared geometry and material. An opaque screen also hides the YOU marker. The last frame holds at the time of the shot.

In a staged encounter the attacker had no sight line across the bridge. [The old replay](docs/replay-smoke/before.jpg) showed an exposed player. [The new one](docs/replay-smoke/after.jpg) shows the screen clearing before [the hit](docs/replay-smoke/shot.jpg). [Watch both views](docs/replay-smoke/compare.webm). This comparison uses a scripted shot on a one-health player after the cloud expires. Live projectiles are still excluded.

Passed 28 Node checks and all 133 Chromium suites. After independent review the test counts live smoke submissions during playback and on return to spectator view. It also exercises the fallback overlay, overlapping screens, a late bloom, skip, a fresh round and the separate clock for smoke. A later test from inside an active cloud showed distant panes of glass. Check transparent draw order with both live and recorded smoke.

## 181 · Stop shadows giving away a rescue

In [#190](https://github.com/jvanschaack/dustline/pull/190), smoke surrounding the camera draws after glass and shadows. A contact shadow centered inside a cloud draws before it. The renderer checks the cloud positions in the active view, including killcams. A nearer window outside the smoke still uses the usual ordering.

[Back on your feet before](docs/smoke-depth/before.jpg) · [After](docs/smoke-depth/after.jpg). Hiding the distant windows used to change 12,564 pixels in this 1080 × 608 frame. The truck and soldier shadows changed 1,518 and 167 pixels respectively. All three differences fell to zero. The outside view preserved all 4,367 measured glass pixels. [Watching a rescue](docs/smoke-depth/exposed.jpg), the soldier shadows changed 183 pixels in the cloud. [The corrected view](docs/smoke-depth/cover.jpg) showed zero. These counts compare the same frame with each kind of scenery hidden in turn. Draw calls and triangle counts stayed the same in all five paired views.

Passed 28 Node checks and 25 Chromium suites. The change affects draw order only. Smoke continues to block sight without stopping a shot.

## 182 · Spend smoke while waiting for a rescue

In [#191](https://github.com/jvanschaack/dustline/pull/191), a grounded Cyber casualty with a living teammate can drop an unused smoke at their own feet. Use [Space to skip the killcam](docs/downed-smoke/skip.jpg), then press Q. The grenade comes from the downed player even when watching someone else. A [separate fuse countdown](docs/downed-smoke/fuse.jpg) leaves the rescue bar visible. Smoke can also obscure a defuse. The [controls](docs/downed-smoke/controls.jpg) show the shortcuts for the selected mode. This uses the same inventory and fuse as a standing throw.

[Approach](docs/downed-smoke/offer.jpg) · [Under cover](docs/downed-smoke/cover.jpg) · [Back up](docs/downed-smoke/revived.jpg) · [Chrome clip](docs/downed-smoke/hold.webm). The player is downed by scripted damage. A stationary teammate provides the camera while the Medic bot approaches and holds. Passed 28 Node checks and 44 Chromium suites. Checked repeated keys, death while priming, killcam and skip, a live defuse, another knockdown after revival, both health rules, four screen sizes and a new round.

### Bridge timing experiment

Each cell counts successful revives in 48 staged encounters without smoke and with Q pressed 0.25 seconds after an indirect knockdown. The simulation used 16 paired seeds, one active Regular bot on each side at 60 Hz, and a helper starting 1.5, 6 or 11 metres from the player. The final version adds a replay hint. The paired trials used the earlier prototype without the hint.

| Enemy approach | Hardcore, without → with | Classic, without → with |
| --- | --- | --- |
| Open road | 0 → 0 | 0 → 0 |
| Early peek | 0 → 1 | 0 → 31 |
| Far road | 2 → 32 | 4 → 46 |
| Delayed flank | 0 → 48 | 0 → 48 |

The normal 1.75-second fuse left the helper exposed to immediate fire. On the delayed flank, waiting three seconds to press Q cut successful rescues to zero in Hardcore and three in Classic. Keep the fuse and show the option during replay. In the far-road scenario, frags downed 20 of the 32 rescued Hardcore players and 12 of the 46 rescued Classic players again within six seconds. They stood still after getting up. Human reactions and full matches may differ.

## 183 · Read the first bounce

In [#192](https://github.com/jvanschaack/dustline/pull/192), cyan diamonds mark the start of the first rebound after the gold aiming arc. The preview uses the same reflection as a live throw, stops before another bounce and respects the remaining fuse. A sticky still stops at the first surface. It never reveals a soldier behind smoke or breaks a window. [Bridge before](docs/bank-guide/before.jpg) · [After](docs/bank-guide/bridge.jpg) · [Dusk](docs/bank-guide/dusk.jpg) · [Compact](docs/bank-guide/compact.jpg).

Passed 28 Node checks and 30 Chromium suites. The largest position difference across 56 rebound samples from live frags, flashbangs and smoke at 45, 60, 144 and 240 Hz was 2.36 mm. Across 21 paired frames with visible guides, instancing cut guide draws from 128 to 41 while the extra diamonds raised geometry from 4,608 to 5,432 triangles. The short ceiling example went from one draw to two, the long throw went from 24 to two. These are guide counts, not frame times.

### Design review

Smoke now has a cost before and after a knockdown. Saving it can buy the Medic time, but the enemy can still send a frag into the cloud. The replay helps explain which views were blocked. The first bounce lets a player plan the counter without adding a new key. The missing piece is a quiet place to try it. Prototype free practice on the match map with a movable target and a record of the actual throw. Keep it separate from scores and profile records. Test guards against the same throws and check low routes for scenery that stops at road height.

## 184 · Ground the creek poles

In [#193](https://github.com/jvanschaack/dustline/pull/193), the posts between [Silos](docs/creek-poles/silos.jpg) and the station and just west of [the mill bridge](docs/creek-poles/mill.jpg) extend 2.4 m to the creek bed. [Before](docs/creek-poles/before.jpg), you could walk underneath. The wood collision and sight checks now reach the bed. The tops stay at 8 m without extra geometry.

All 3,040 sampled spawn-to-post routes had the same length and success status on both builds. Seven first attempts toward Windmill failed on both. In isolated baseline trials, all seven bots recovered within 2.07 seconds and entered the zone within 17 seconds. No routing change.

The previous fog test looked directly through the new post. It now checks that the post blocks daylight and repeats the weather and flash assertions at the same distances four metres north, clear of the nearby crates. Passed 28 Node checks and 34 Chromium suites, including 342 route checks, penetration, ground clearance, visibility, fog and the two underpasses.

## 185 · Free roam

In [#194](https://github.com/jvanschaack/dustline/pull/194), walk the match map without bots, damage or a clock. [Start near the bridge](docs/free-roam/start.jpg), hold M and [press T to mark a target](docs/free-roam/pin.jpg). Choose either floor at a crossing or in a building. G and Q borrow the active loadout and refill after each burst. The map traces the actual throw. Closest distance is local to that pin and measures straight through cover. Firing, leaving and swapping kits do not post scores.

[Watch the throw](docs/free-roam/bank.webm). In this staged Chrome run the player stands outside the farmhouse, [aims at the shutter](docs/free-roam/aim.jpg) and holds G for 0.6 seconds. The [frag bounces into the wash](docs/free-roam/burst.jpg) and bursts [0.5 m from the target](docs/free-roam/map.jpg). The clip samples the live simulation at 20 frames per second. The starting pose, map pointer and turn are scripted.

Independent review caught a class change that failed to apply and an incoming frag closing the practice map. Free roam now applies a new equipped kit on resume and cancels a held throw on pause. A grenade in flight finishes normally. Opening from the class editor borrows its selected slot and returns there without equipping it. The map stays available during a live throw. New pins wait for the burst.

Passed 28 Node checks and 137 Chromium suites. Tested all four items, cooked self-blasts, blocked and alternate levels, keyboard entry, a paused class change, crossing the match deadline, records and a fresh Cyber deployment. An independent prototype check found standing room at all 12,713 selectable map positions including 901 alternate levels. After warmup, three passes through class changes, weapon swaps and drills added zero renderer geometries, GL buffers or vertex arrays. That probe covered transitions with audio disabled.

## 186 · Get clear of a frag on low health

In [#195](https://github.com/jvanschaack/dustline/pull/195), guards at 50 HP or below check a longer escape. They prefer to stay on the point and in smoke. A recent impact can interrupt a crate capture unless 0.7 seconds or less remains. The bot uses its own hold progress and a normal reaction delay. It cannot read a fuse. Fighting, reviving and EMP duties retain priority.

[Before](docs/frag-cover/before.jpg) · [After](docs/frag-cover/after.jpg) · [Paired Chrome clip](docs/frag-cover/dash.webm). In this staged Hardcore Relay example, the thrower moves out of sight after release. The camera shows the same guard going an extra 0.82 m, surviving with about one HP and returning to its post. No smoke or follow-up shots in the clip.

The separate smoke comparison used a passive thrower, six offsets and 45, 60, 90 and 144 Hz on the bridge. Hardcore guards without a crate survived 20/24 attacks, up from 4/24. None left the ring during the dash. Three briefly exposed themselves. An early version saved all 24 but exposed 20 and let 12 leave the ring. Classic guards starting a crate capture 0.7 seconds after release survived 24/24, up from 8/24. Technicians starting on release took all 24 crates under each health rule. All 12 winning defuses completed. These trials measure timing and blast exposure without gunfire.

Passed 28 Node checks and 34 Chromium suites including early and nearly complete holds, blocked paths, cooked frags and defuse timing.

## 187 · Stop a slide from starting after sprint release

In [#196](https://github.com/jvanschaack/dustline/pull/196), a forward slide requires the previous movement step to be a sprint and the player still holding W and Shift. Tapping C or left Ctrl after letting go, braking or starting to aim will crouch. The Rift’s 160 ms sprint-to-fire delay used to outlast the Flicker’s 85 ms delay and wrongly count as sprinting. Firing delays remain unchanged.

[At the rail](docs/slide-entry/start.jpg) · [Before](docs/slide-entry/before.jpg) · [After](docs/slide-entry/after.jpg) · [Paired Chrome clip at half speed](docs/slide-entry/brake.webm). After 0.6 seconds sprinting and 0.1 seconds walking, tap crouch and hold S for 0.55 seconds. From that tap at 60 Hz, the Rift previously carried the player 4.63 m forward. Now they retreat 1.27 m, matching the Flicker. These are scripted inputs without active enemies.

Passed 28 Node checks and 29 Chromium suites. Checked both crouch keys at 30, 45, 60 and 120 Hz, including stopping between updates, genuine tactical slides, queued prone exits, tap firing, pause, death and new spawns.

## 188 · Hear where a grenade landed

On `codex/grenade-audio`, shell impacts carry across an open lane and fade behind walls. Surface, speed and bearing shape a short procedural rattle. Multiple impacts share the existing six remote weapon voices. With Combat captions on, a nearby bounce can show [Clink at dusk](docs/grenade-audio/dusk.jpg) or [in Hardcore](docs/grenade-audio/hc.jpg). No team, fuse, position or grenade type is disclosed. Gameplay physics stay the same.

[Before](docs/grenade-audio/before.mp3) · [After](docs/grenade-audio/after.mp3). Seven staged Web Audio contacts, same playback gain. Hard left and right, wood, dirt, slow hard contact, open doorway and behind the wall. At 44.1 kHz the wall reduced the last impact by 18.2 dB. Previously the doorway and wall sounded alike. The 48 kHz six-impact test peaked at 0.438. Reviewed the recordings and rendered captions. Passed 28 Node checks and 34 Chromium suites covering live contacts, muted audio, small windows, pause, replays and grenade interactions.

### Design review

Free roam gives the player a place to see a bank shot, hear the bounce and try it again. Frag escapes make a second throw less predictable. Leave the existing score system alone until we have player feedback on the three balance questions. Next test a reason to hold a firing lane with the Rampart, check sight readability and look for creek routes that trap a player. Keep new controls to a minimum. The single HTML file still runs offline, but simultaneous edits to movement and input need combined tests before merging.
