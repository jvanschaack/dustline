# Dustline

**A single-player first-person shooter that runs offline in your browser.** Cross the bridge under cover of smoke, take an upstairs window or follow the dry creek bed behind enemy lines. Explore Mill Creek at your own pace, play four match modes against bots or try three 30-second drills.

[**Get the game**](#quick-start) · [Modes](#match-modes) · [Controls](#controls) · [Field map](#reading-the-field-map) · [Classes](#build-a-class) · [Practice](#free-roam) · [Mouse help](#mouse-and-performance) · [Development log](DEVELOPMENT.md)

![Two blue teammates approach an enemy-held bridge between the flour mill and the red barn at sunset](docs/lamp-shadows/bridge.jpg)

*Relay at dusk, staged in-game with the HUD hidden. Red means the enemy is scoring. Get inside the ring to stop their clock.*

## Quick start

1. Right-click [**Dustline.html**](https://raw.githubusercontent.com/jvanschaack/dustline/main/Dustline.html), choose **Save link as** and open the saved file in Chrome or another desktop browser with WebGL. The game runs offline from this one file (about 1.1 MB). If your browser displays the source, [download the project ZIP](https://github.com/jvanschaack/dustline/archive/refs/heads/main.zip), extract it and open **Dustline.html**.
2. Leave **Team Deathmatch** selected for a 6v6 match. For a quieter start, choose **Recruit**, two allied bots and three enemy bots.
3. Click [**Deploy**](docs/free-roam/deploy.jpg) or press **Enter**. In the briefing, choose **Start match**. Move with **WASD**, look with the mouse, hold the right button to aim and fire with the left.
4. Press **Esc** to pause. If you lose the horizon, press **Home** during play. If the free mouse bar is visible, press **P** to try mouse capture or hold **X** while moving the pointer back to the center.

**Practice first.** Choose [Free roam](#free-roam) to learn the map and practice throws without a timer. In [Steel and Swing](#steel-drill), shoot fixed or moving plates from one spot. In [Creek run](#creek-run), sprint between firing rings. From Deploy, press **Tab** twice and **Enter** to start Steel. You can also press **H** in the lobby for controls.

**Updating an older copy?** [Export your profile](#move-your-profile-between-copies) before switching files or browsers. Your settings, classes and best scores can travel with you.

### Match setup

Use the arrows on **Play** to change modes. Set 0–9 allied bots and 1–10 enemies, from **Recruit** through **Regular** to **Veteran**. You need a keyboard and mouse. No account, install or match server is required.

On [narrow windows](docs/small-field/tall.jpg), the radar sits beside the score. In a [short window](docs/small-field/after.jpg), health and ammo share a row so you can see [grenade warnings](docs/small-field/frag.jpg) and [pickup prompts](docs/small-field/swap.jpg) around the sight.

![Team Deathmatch lobby with Dust storm selected and amber haze over Mill Creek](docs/free-roam/lobby.jpg)

Under **Conditions**, choose Day, Dusk, Overcast, Dust storm, Rain or Creek fog. At dusk, look for [truck headlights](docs/lamp-shadows/dusk.jpg), the lit [depot entrance](docs/dusk/depot.jpg) and the [station canopy](docs/dusk/canopy.jpg). During a [gust](docs/dust/gust.webm), distant silhouettes fade and bots lose sight of targets sooner. Listen for the wind to ease before attempting a long shot. Stepping indoors muffles the wind.

![Rain on the center road with the squad approaching the bridge](docs/rain/bridge.jpg)

In **Rain**, the roads darken and raindrops ripple across [puddles](docs/rain/puddles.jpg). [Step outside the farmhouse](docs/rain/door.webm) or [listen to the rain change under cover](docs/rain/cover.mp3). The audio moves indoors, returns outside and ends with a landing and gunfire. Visibility works as it does in Overcast. **Reduce camera motion** thins the rain and stops the ripples.

In **Creek fog**, take the [low route at dawn](docs/creek-fog/creek.jpg) to break a long sight line. Two standing soldiers in the creek can spot each other at about 18 m. If both go prone, that falls to about 11 m. Even a flashbang on the creek floor loses reach. Watch the [high bank](docs/creek-fog/bank.jpg) and bridge decks where the air is clearer. [Compare the same descent in daylight and fog](docs/creek-fog/compare.webm).

## Match modes

![Cyber Attack briefing with the EMP at the center crossing, Blue defending the south site and the red site to the north](docs/brief/cyber.jpg)

A fresh deployment starts Blue in the south. On the briefing map, find [both bridges](docs/brief/team.jpg) in Team Deathmatch or the [first ring](docs/brief/relay.jpg) in Relay. The map hides in narrow windows. Press **H** to see all controls before starting.

| Mode | Win condition | What to watch |
| --- | --- | --- |
| Team Deathmatch | 75 kills or the lead after 10 minutes | Four-second respawns. Check upstairs windows before crossing open ground. |
| [Cyber Attack](#cyber-attack) | Win six rounds | Carry the EMP to the opposing data center, defend a plant or revive teammates. |
| [Relay](#relay) | 90 seconds of control or the lead after 10 minutes | Fight over one moving objective. Respawns take four seconds. |
| [Salvage](#salvage) | 25 enemy radios or the lead after 10 minutes | Race to recover radios from fallen soldiers. Respawns take four seconds. |

**Hardcore** starts on in Cyber Attack and is available in every match mode. It drops health from 100 to 30, disables health regeneration, enables friendly fire and hides much of the HUD.

A final multi-kill can take a Deathmatch score past 75 because all kills on the last simulation step count.

In Hardcore, bots on both teams [hold their fire](docs/fire-lanes/compare.webm) when a teammate crosses their sights. Give them a clear lane. Stray shots and explosives can still hurt allies.

### Cyber Attack

![Flint and Echo covering a yellow and black EMP case five metres ahead on the bridge with Hardcore off](docs/mill-creek-guide/cyber.jpg)

**Choose where to meet.** In Cyber Attack, switch [EMP](docs/wash-case/lobby.jpg) from **Bridge** to **Dry Wash**. Follow the [gold square](docs/wash-case/brief.jpg) west of the center bridge, down between the [farmhouse](docs/wash-case/farm.jpg) and [flour mill](docs/wash-case/mill.jpg). [Run down the bank](docs/wash-case/run.webm) toward the striped barrier on the creek floor. Hold **M** during setup to [check its position](docs/wash-case/setup.jpg). The choice lasts through side switches and rematches. A new browser session starts on Bridge.

When you hold **F** at a site, the [handheld remote](docs/controller/compare.webm) fills with [amber bars while planting](docs/controller/plant.jpg) or [blue bars while defusing](docs/controller/defuse.jpg). Aiming and firing put it away. Keep holding **F** and stay within reach to finish.

- **Secure the case.** Follow the gold marker. Hold **F** as you approach the EMP. You can [sprint through the pickup](docs/running-pickup/compare.webm) if you stay within two metres and in reach for 0.18 seconds. Look for [PLANT](docs/running-pickup/after.jpg) and take the case to the opposing data center. A normal plant takes two seconds. Before a plant, a squad loses if its last standing member falls.
- **Take over the run.** Approach a teammate carrying the EMP. Face them within 2.65 m, then press and hold **F** for 0.35 seconds when you see [Take EMP](docs/handoff/hold.jpg). Keep moving with them. Release and press again if interrupted. Walls, intact glass, other interactions and the carrier entering the plant area prevent a handoff. [Watch the switch on the bridge](docs/handoff/compare.webm).
- **Defend or defuse.** An armed EMP stays live for 35 seconds, even if all attackers fall. Hold **F** for three seconds to defuse it before the deadline. Technician cuts planting from 2 seconds to 1.28 and defusing from 3 seconds to 1.92. If a teammate is already defusing, cover them. An interruption resets progress. In the last six seconds your squad checks for walls on the way to the EMP. A teammate with a clear run can [take the defuse](docs/site-run/after.jpg) while a Technician circles around.
- **Turn the round around.** A successful defuse gives your side the EMP, or wins the round against a wiped squad. Hold **F** for four seconds, or [three with Medic](docs/rescue-hand/medic.webm). When you stand still, your free hand lifts a [dressing pouch](docs/rescue-hand/after.jpg). If you aim or reload, follow the blue timer to check progress. Watch the bleed-out marker before committing. When you're down, [look for the approaching teammate](docs/inbound/after.jpg) and their distance. They may break off to fight. A [blue progress bar](docs/inbound/arrived.jpg) appears when they start the revive. The spectator camera favors a rescuer when it first picks a teammate. You can still switch with the arrow keys. [Compare the two views](docs/inbound/compare.webm).
- **Split rescues.** When another teammate is already helping, hold **F** near an unattended ally. [Both timers](docs/rescue/hold.jpg) show who is helping whom. Move around cover if you see **Blocked**. Defusing takes priority. If the last attacker is a bot, it will [guard the armed EMP](docs/hold-emp/after.jpg) instead of starting a revive more than 8 m from it. A revive already underway can still finish.
- **Watch for smoke.** A bot with a smoke grenade can [screen an exposed rescue](docs/screen/compare.webm) when it has a recent enemy report. Watch the timer over the cloud. Stray shots can still pass through.
- **Cover your own rescue.** Bring smoke with Raider or a custom class. If you go down with it unused, press **Space** to [skip the killcam](docs/downed-smoke/skip.jpg), then **Q** to [drop it at your body](docs/downed-smoke/offer.jpg). The [1.75-second fuse](docs/downed-smoke/fuse.jpg) runs while your teammate helps. [Watch Echo complete a rescue](docs/downed-smoke/hold.webm). Move to cover once you’re back up. A frag can still hit you inside the cloud. Smoke also blocks your view and the grenade stays spent.

The first setup lasts 15 seconds. Between rounds, a [five-second recap](docs/intermission/recap.jpg) shows your contributions and any side change, followed by five seconds to get ready. During setup, press **[** or **]** to change class, or pause and edit your kit. You'll start that round with the new equipment.

### Relay

![Rift 30 firing toward the open Bridge zone with 34 seconds left on the rotation and free mouse controls along the bottom](docs/mill-creek-guide/relay.jpg)

Walk into the ring to claim it. Gold is open, blue is friendly, red is hostile and white is contested. Both teams inside stop scoring. One teammate holds the zone just as fast as a full squad. Each second you spend holding it earns 15 personal points. Kills count toward streaks.

On **Play → Relay**, choose [**Route**](docs/creek-relay/choice.jpg) before deploying. Both routes start on the center bridge and rotate every 40 seconds. A rematch keeps the route even if you switch ends. Reopening the file starts on Classic. The two routes share one personal best.

**Creek** follows [four rings on the briefing map](docs/creek-relay/brief.jpg). Go from **Bridge → Mill Floor → Dry Wash → Farm Floor**, then back to the bridge. Stay downstairs in the [mill](docs/creek-relay/mill.jpg) and [farmhouse](docs/creek-relay/farm.jpg). An upstairs guard can cover the doors, but only teammates in the ring score. When Dry Wash is next, [leave by the south mill door](docs/creek-relay/rotation.webm) and take cover at the striped barrier in the creek.

![The Dry Wash ring between the mill and farmhouse, with a striped concrete barrier inside the zone](docs/creek-relay/wash.jpg)

**Classic** follows **Bridge → Mill Yard → Windmill → Silos → Station**. Watch for the next location and direction with ten seconds left. At Windmill you get [13 seconds to head for Silos](docs/windmill-bank/holding.jpg), the longest crossing. The [hay beside the farmhouse](docs/windmill-bank/crossing.jpg) blocks a view across the creek, but rifle rounds can pass through. Look for the [Mill Creek sign](docs/station/sign-dusk.jpg) on the last approach. The [fuel pumps](docs/station/pump.jpg) can be shot through. Hold **Tab** to compare time on the point. From the [south bank](docs/mill-front/bank.jpg), look for the wheat on the [Flour Mill sign](docs/mill-front/dusk.jpg). [Mill Yard](docs/mill-front/yard.jpg) sits just west of that building.

**Watch the scout.** Hold **M** during a rotation warning. [Two blue chevrons](docs/scout/station.jpg) point from your scout toward the next zone. If everyone is busy at the warning, the squad checks once more with 7.5 seconds left. A rally takes priority and Hardcore hides the scout marker. The [solid ring](docs/relay-map/after.jpg) marks the current zone. The dashed one shows where to go next. On a [small map](docs/relay-map/small.jpg), look for the next name beside the timer.

If the current holder is within ten seconds of winning here, look for **HOLD TO WIN** or [**ENEMY WINS IN**](docs/relay-close/after.jpg). Contest the zone to stop that countdown. **FINAL** means the match clock will run out before another rotation.

### Salvage

![Two radios on the center bridge, with a red TAKE marker four meters away and a blue SAVE marker seven meters away](docs/salvage/bridge.jpg)

*One bridge, two decisions. [Watch both pickups in four seconds](docs/salvage/run.webm) or open the [deployment briefing](docs/salvage/brief.jpg).*

A kill earns personal points and builds your streak. To put a point on the team scoreboard, someone has to reach the radio. Walk within **1.45 m** with a clear path. If two players reach it together, the closer one collects it. Full ammo reserves won't stop a pickup.

| Marker | What you get |
| --- | --- |
| **TAKE** · red, two stripes | One team point, 100 personal points and up to one spare primary magazine |
| **SAVE** · blue, one stripe | 25 personal points. The other team loses the chance to score from that radio. |

Radios replace ammo pouches. Up to 24 stay in play for 30 seconds each. Lower your sights for the nearest marker of each kind within 30 m. **Above** or **Below** means you may need stairs or a ramp. Hold **M** for the [field map](docs/salvage/map.jpg). The squares show loose radios. If a squadmate is already running for one, cover the approach. A bot can [leave a crate](docs/radio-first/after.jpg) to reach the deciding radio. With an empty weapon and no red radio in sight, check the hint for a [supply drop](docs/radio-first/ready.jpg), a nearby crate or a melee attack.

Both teams [switch ends](docs/salvage/halftime.jpg) when either reaches 14 points or five minutes have elapsed, whichever comes first. The match clock stops for five seconds. The field clears and both squads rearm. Living players keep their current kit, streak and unused rewards. Hold **Tab** to compare takes and saves, or see the [final report](docs/salvage/report.jpg).

### Switch ends

From the [match report](docs/rematch/result.jpg), **Start north** puts Blue near the mill and barn. Choose **Rematch** to keep that opening position or **Start south** to return to the farmhouse and depot. A fresh match from the lobby always starts in the south. Bot counts, colors, kits and difficulty stay the same.

In Cyber Attack, [defend the north site](docs/rematch/map.jpg) on the first two rounds of a northern start. The teams still change ends every two rounds.

### Personal records

Finish a match to set a personal best. Team Deathmatch counts your kills, Cyber Attack adds up your plants, defuses and revives, and Relay counts whole seconds you spent holding the zone. Salvage counts enemy radios you took yourself. Each mode has one record across all difficulties and team sizes. A tie keeps the previous best. Leaving early doesn't count. Back in **Play**, cycle the modes to see your best [time held](docs/lobby-best/after.jpg), [radios taken](docs/lobby-best/salvage.jpg), kills or objectives. The label appears after your first positive score in that mode.

![Team Deathmatch report showing 15 kills, 89 hits from 376 shots, a practice tip and both team rosters](docs/report/shots.jpg)

The final report gives you a tip for the next match. In Deathmatch, a shell counts as one shot even when several pellets hit an enemy. In Cyber, look for [interrupted revives](docs/report/cyber.jpg), plants or defuses. Relay shows [time spent contesting](docs/report/relay.jpg) or [zones reached](docs/report/zones.jpg). These details reset on rematch. Your [personal best](docs/records/deathmatch.jpg) stays on this device. Select [**Zone report**](docs/zone-report/after.jpg) for a breakdown of each rotation. **First contest** measures the time before both teams stood in the ring together. A dash means they never overlapped. The [Creek example](docs/zone-report/creek.jpg) shows a second visit to the bridge. Choose **Roster** to return.

### Move your profile between copies

1. In the lobby, open **Settings → [Offline profile](docs/profile/settings.jpg) → Export file**. Save `Dustline-profile.json`. Both copies need the Offline profile option.
2. Open the other copy or browser. Choose **Settings → Offline profile → Import file** and select the JSON file.
3. Check the class, primary weapon and number of improved records in the preview. **Replace** applies the settings, match setup, custom classes and streak selections. **Cancel** leaves everything as it was.

![Profile confirmation showing Custom 04 with the Lodestar and three improved records](docs/profile/preview.jpg)

You keep the higher score for each match mode and each drill. Profiles stay on your device. If you see **Session only**, export before closing the tab to keep your changes.

The latest copy accepts profile versions 1–7. The game exports the lowest version that can carry your settings and records. If the destination is older, update the game there first.

<details>
<summary>Which settings need a newer copy?</summary>

| Minimum profile version | What the file carries |
| --- | --- |
| 1 | Original settings, classes, streaks and records |
| 2 | A Creek run record |
| 3 | Rain selected |
| 4 | Salvage selected or a radio record |
| 5 | Combat captions enabled |
| 6 | Creek fog selected |
| 7 | Vertical mouse other than 100% or Invert mouse Y enabled |

To export for an older copy, change unsupported settings first. A record still needs a copy that supports the mode or drill.

</details>

## Controls

| Input | Action |
| --- | --- |
| WASD / mouse | Move / look |
| Left / right mouse | Fire / aim down sights |
| Shift / double-tap Shift | Sprint / tactical sprint |
| Shift while scoped | Steady aim for up to four seconds |
| Space | Jump or mantle |
| C or left Ctrl | Crouch. To slide, keep W and Shift held while sprinting forward. [Release Shift first](docs/slide-entry/brake.webm) to crouch without sliding. |
| Z | Go prone, or queue a prone exit during a slide |
| R / V | Reload / melee |
| 1, 2 or mouse wheel | Select primary, select pistol or switch weapons |
| G / Q | Lethal / tactical grenade. Hold to aim and release to throw. Holding a frag cooks it. |
| Q while downed in Cyber | After the replay, drop your unused smoke where you fell. |
| E | Tap to remove a charge on you or aim at a teammate’s charge and tap to shove it away. For a bounced enemy frag, hold to aim and release to throw it back. |
| Y | Swap your primary at a gold-strapped pouch in Team Deathmatch or Relay. |
| Hold F | Take the EMP, plant, defuse, revive or capture a supply crate |
| T | Rally up to two allies to your position or cancel the order |
| B or middle mouse while aiming | Call out the enemy in your sights to allies within 30 m |
| Hold M in a match | Check the field map. Point, scroll to choose a floor and tap T to send allies. Release M to return to your view. |
| 3, 4, 5 / 6 | Use an equipped streak / use the bonus streak from a crate |
| Hold Tab / Esc | Show the scoreboard / pause. Scroll long rosters with the wheel. |
| Space during a killcam | Skip the replay. Respawn and bleed-out timers keep running. |
| [ / ] | Choose the previous or next class during a respawn countdown or Cyber setup. |
| Left / right arrow while spectating | Follow the previous / next living teammate |
| P / Home | Request mouse capture / level the view |
| Hold X / arrow keys | Reposition a free cursor without aiming / aim with the keyboard |

### Reading the field map

Hold **M** while alive or during Cyber setup. North stays at the top. The white arrow points where you're facing. Follow the yellow line across the [center](docs/roads/center.jpg) or [west bridge](docs/roads/west.jpg). On the east road, [diagonal stripes](docs/roads/east.jpg) warn of a drop into the creek bed. Climbing out to the north, look for the [two numbered silos](docs/silos/road.jpg). Silo 1 stands beside the barn. Silo 2 is closer to the east road. South of the creek on the east road, look for [red and cream stripes](docs/station/after.jpg) along the pump canopy. The [FUEL sign](docs/station/sign-dusk.jpg) marks Station. Beside the pumps, a [yellow DEPOT stripe](docs/depot-sign/creek.jpg) runs between the two rows of windows. Look for the [black crate stencils](docs/depot-sign/dusk.jpg) at sunset. Farther west on the south bank, [green shutters](docs/farm-front/after.jpg) mark the farmhouse. At [dusk](docs/farm-front/dusk.jpg), look for the white siding above the creek.

If you spot someone behind a teammate, aim down sights and press **B** or click the mouse wheel. A [callout](docs/contact/notice.jpg) warns nearby allies without changing their orders. They turn when free and must see the enemy before firing. Outside Hardcore, a hollow red diamond shows the [last position you reported](docs/contact/map.jpg). It stays there for three seconds even if the enemy moves. Then you can call again.

[Compare two scripted encounters](docs/contact/compare.webm). Watch the blue soldier on the bridge. On the right, the player calls out the flanker.

**Spot assist.** Call out a flanker outside a teammate’s field of view. If that teammate turns in response and takes down the same enemy with a direct hit within three seconds of the call, you earn [25 points](docs/spot/after.jpg). Damaging the same enemy still gives you one assist. Your kill streak stays unchanged.

![Two soldiers on the winding gravel bed between the striped banks of Mill Creek, seen from the bridge](docs/creek/deck.jpg)

The pale wash runs east to west along the [creek floor](docs/creek/bed.jpg). Follow it in a [dust storm](docs/creek/storm.jpg) when you lose sight of the buildings.

**Flank through the creek.** Look for black and yellow stripes at the [underpass entrances](docs/passage/entry.jpg). Sprint beneath either bridge and press **T** inside to rally allies on the creek floor. A map order on a bridge goes to the deck unless you scroll down. Only players on the deck can hold or contest the Bridge zone. Check [ZONE ABOVE](docs/passage/relay.jpg) or [TAKE EMP BELOW](docs/passage/emp.jpg) before committing to a route. In Deathmatch a wounded or reloading bot can [duck behind a bridge support](docs/creek-cover/after.jpg). Go [prone below the bank](docs/bank-sight/after.jpg) to break a distant shooter's line of sight. They can see over the crest as they approach.

**Get upstairs.** The [west entrance](docs/west-door/entrance.jpg) of the farmhouse, barn, mill and depot opens at the foot of the stairs. Turn left inside and [follow the steps](docs/treads/compare.webm) to the upper windows. The [painted risers](docs/treads/farm.jpg) mark the farmhouse. Look for [yellow rails](docs/treads/dusk.jpg) at the mill and depot. The [barn loft](docs/loft/after.jpg) has an open stairwell and timber braces. The [patchwork star](docs/loft/dusk.jpg) marks the creek end. In the [mill](docs/mill-interior/compare.webm), black steel beams frame the upper floor. Follow the overhead shaft to a [belt drive](docs/mill-interior/drive.jpg) between the windows.

![A blue rally flag at the north end of the bridge and two circled allies south of it](docs/orders/sent.jpg)

**Send allies ahead.** During live play, keep **M** held and point within 50 m. A [gold cursor](docs/orders/mark.jpg) marks a possible destination. Tap **T** to send up to two available allies. The blue flag marks the order. Release **M** to watch the approach or tap **T** again to cancel. [Watch two allies cross the bridge](docs/orders/bridge.webm).

**Choose a floor.** Point at the barn, farm, mill or depot and scroll up for [Upstairs](docs/level-orders/after.jpg). At either bridge, scroll down for the [Underpass](docs/level-orders/underpass.jpg). Check the label beside the cursor before pressing **T**. Scroll the other way or move off the building or bridge to reset. [Watch Flint and Echo climb the barn stairs](docs/level-orders/upstairs.webm).

Squadmates need a route they can complete before the 14-second order expires. Combat and rescues can interrupt them. The EMP carrier stays on task, and planting ends the order. With the map closed, **T** calls allies to your own position and floor.

The clock keeps running and **WASD** still moves you. Incoming damage closes the map. A dashed ring marks the [next Relay zone](docs/field-map/bridge.jpg). In [Hardcore](docs/field-map/cyber.jpg), objectives remain visible but player contacts stay hidden. You can check the map without earning or spending an airstrike.

## Build a class

![A custom Lodestar turned in Create-a-Class, with its extended magazine, scope, perks and weapon statistics](docs/inspect/turned.jpg)

Open **Create-a-Class**. Try one of five presets or select **Custom 01–05** to edit a kit. Pick a primary, one attachment, lethal and tactical equipment, three perks and three streaks. Every kit includes the Skiff pistol. Select **Equip class**. Mid-match changes apply on your next spawn.

**Medic** starts health regeneration after 2.6 seconds without damage instead of four. In Cyber, [Medic shortens revives](docs/technician-drops/class.jpg) for you and for bots with that perk. If a Medic comes to your aid, [watch the timer](docs/medic-revive/spectator.jpg) while you wait. Hardcore disables regeneration, so Medic is inactive in Hardcore outside Cyber.

**Try a class first.** From the lobby, pick a kit and select [Try in Steel drill](docs/try-kit/small.jpg). Pause and choose **Back to class**, or finish and choose [Edit class](docs/try-kit/result.jpg) to return to the same kit. Custom edits save automatically and completed drills count toward records. Your equipped slot stays the same until you select **Equip class**.

In Team Deathmatch, Relay and Salvage, use **[** and **]** during the [four-second countdown](docs/redeploy/after.jpg) to choose your next class. This works during the replay and while [watching a teammate](docs/redeploy/spectate.jpg). In Cyber Attack, a revive keeps your current equipment. Change classes during setup instead. The [class preview](docs/kit-recall/respawn.jpg) shows your attachment, grenades and perks. For example, you can tell a [suppressed Rift with smoke](docs/kit-recall/quiet.jpg) from a [Rift with an extended magazine and two frags](docs/kit-recall/supply.jpg) before spawning.

| Primary | Role | Field tip |
| --- | --- | --- |
| Rift 30 | Assault rifle | Start with the reflex sight for the bridge and yard. |
| Flicker | SMG | Use the farmhouse doors and close the distance. |
| Rampart | LMG | Cover a crossing with a 100-round belt. Reload behind cover. |
| Lodestar | Sniper rifle | Hold Shift to steady the scope. After exhaustion the meter must refill halfway. |
| Bracken | Shotgun | Fire between shells to interrupt a reload. Each filled segment represents a loaded shell. |

[Compare all six weapons in action](docs/silhouettes/compare.webm). Look for the belt box on a Rampart and the long barrel on a Lodestar. A Skiff means the soldier has switched to a sidearm.

**Switch to the Skiff** with **2**. Click once per shot. The pistol [keeps one click](docs/skiff-timing/compare.webm) made in the last 25 milliseconds of its firing cycle. Holding the trigger fires once. Line up the [gold front sight](docs/pistol-slide/sights.jpg) with your target. When the magazine runs dry, the [slide stays back](docs/pistol-slide/empty.jpg) until you seat a new magazine. [Watch the last two shots and the reload](docs/pistol-slide/compare.webm) at half speed, with the new pistol on the right.

| Rampart | Lodestar | Skiff |
| --- | --- | --- |
| ![Rampart with a belt box](docs/silhouettes/rampart.jpg) | ![Lodestar with long barrel and scope](docs/silhouettes/lodestar.jpg) | ![Skiff pistol held in both hands](docs/silhouettes/skiff.jpg) |

[Watch the 4× scope come up](docs/scope/compare.webm). The right side shows the current view in slow motion. The center dot stays on the shot line when you take damage. Recoil and breathing still affect aim. Turn on **Reduce camera motion** to remove the brief tilt on impact.

For close fights, the [reflex sight](docs/reflex/after.jpg) leaves the area around the dot clear. The dark rim helps you follow it across [red paint](docs/reflex/red.jpg) and [bright sky](docs/reflex/sky.jpg). Right-click to bring it to the center of the screen.

For a long shot, wait for the [four amber marks](docs/settle/after.jpg) around the dot to disappear. The scope opens just before the weapon finishes coming up. The marks stay still with reduced motion and are hidden in Hardcore matches. Recoil eases as the weapon rises.

The preview reflects attachments and perks. **Falloff** marks where damage starts decreasing. The Lodestar keeps its [built-in 4× scope](docs/kits/after.jpg) with every attachment. Adding a [suppressor](docs/kits/suppressed.jpg) makes shots quieter and moves falloff from 75 m to 55.5 m. Reload time assumes an empty magazine, except for the Bracken's per-shell time. Press **R** during the Lodestar or Bracken firing cycle to queue a reload.

Drag the weapon preview to [inspect it from any side](docs/inspect/rotate.webm). Change attachments to compare them from the same angle. You can also focus the preview with **Tab** and rotate with the **arrow keys**. Double-click or press **Home** to return to the starting angle. The preview panel fits windows at least 760 pixels wide.

[Listen to the weapon sounds](docs/audio/handling-after.mp3). The clip starts with a Rift magazine change and a swap to the Skiff. Two dry clicks mean there's no reserve ammo. The Bracken loads two shells, fires and cycles the pump.

[Watch the ejection timing](docs/brass/compare.webm) in slow motion. The right side shows brass leaving the [Rift](docs/brass/rift.jpg) with each shot. The [red Bracken hull](docs/brass/after.jpg) comes out as the pump moves. **Reduce camera motion** hides these first-person effects.

### Grenades

![A round frag, a blue-banded flashbang and an orange-banded smoke canister in flight over the road](docs/field-equipment/after.jpg)

*From left to right in this staged view, a frag, a flashbang and smoke. [Watch them bounce](docs/field-equipment/compare.webm) or check the [markings at dusk](docs/field-equipment/dusk.jpg).*

Hold **G** for lethal equipment or **Q** for tactical equipment. Check the item in your left hand and the gold arc before releasing. A [frag](docs/equipment/frag.jpg) starts ticking while held. A [sticky charge](docs/equipment/sticky.jpg) has a striped face. The [flashbang](docs/equipment/flash.jpg) has a blue band and the [smoke canister](docs/equipment/smoke.jpg) has orange bands. A [dense cloud](docs/smoke-depth/cover.jpg) conceals the shadows under soldiers. It also [blocks your view from inside](docs/smoke-depth/after.jpg).

Watch the other soldiers. They lower their weapon for an [overhand throw](docs/field-throw/after.jpg) and use a [lower throw](docs/field-throw/low.jpg) to screen a rescue with smoke. The grenade is already in flight when you see the arm swing. [Compare both throws in slow motion](docs/field-throw/compare.webm).

![A gloved hand holding a frag at the farmhouse door with 2.9 seconds on its fuse and an arc through the passage](docs/equipment/frag.jpg)

**Check the bounce.** Gold dots trace the throw to the first impact. Cyan diamonds show where a frag, [flashbang](docs/bank-guide/dusk.jpg) or [smoke canister](docs/bank-guide/compact.jpg) will head next. Both parts shorten as the [fuse runs down](docs/bank-guide/short.jpg). A [sticky](docs/bank-guide/sticky.jpg) stops at the wall.

![A frag aimed at a concrete bridge rail with cyan diamonds showing it bouncing back to the left](docs/bank-guide/bridge.jpg)

A throw can break a window. Flashbangs affect you and exposed enemies. In Hardcore they can also blind allies. **Reduce camera motion** skips the [throw animation](docs/equipment/compare.webm) and shortens the spray of debris. The **Dark flashbangs** setting also dims [explosions](docs/blasts/compare.webm) and [muzzle flashes](docs/field-flash/dim.jpg). [Compare three bursts](docs/field-flash/compare.webm) in slow motion. The right side shows normal fire, dimmed fire and a suppressed rifle. Suppressors hide the flash, but smoke and tracers can still give you away.

**Watch where the flash lands.** A [blue FLASH cue](docs/turn-flash/warning.jpg) means a live flashbang is in view and close to going off. It may still fly past you. Face away from the burst to shorten the glare and ringing. [Compare the same flash](docs/turn-flash/compare.webm) with **Dark flashbangs** on. The player on the right turns before the burst. Cover and smoke can block the effect entirely. Hardcore hides the warning.

**Throw it back.** Once an enemy frag has bounced, get within 1.65 m with a clear path to it. Tap **E** to send it where you're looking, or hold **E** to aim and release to throw. **The fuse keeps running.** The [warning](docs/throw-back/warning.jpg) and [remaining time](docs/throw-back/held.jpg) help you decide whether to risk it. In Hardcore the pickup prompt is hidden. You can return a frag even with an empty grenade slot. Friendly frags and charges stuck to scenery stay put. [Watch a return on the bridge](docs/throw-back/return.webm).

**Dislodge defenders.** A stationary bot can hear a frag settle and [step away from the blast](docs/frag-escape/compare.webm). On Relay they try to [stay inside the ring](docs/frag-cover/edge.jpg). A wounded guard can [dash farther](docs/frag-cover/dash.webm) and may abandon a supply crate. A nearly finished capture still takes priority. An opponent in a firefight or defusing the EMP stays focused on that task. A cooked frag gives defenders less time to react.

**Stuck?** A direct hit with a striped charge [sticks to an opponent](docs/moving-charge/after.jpg) until they fall or the 2.2-second fuse runs out. If one [sticks to you](docs/moving-charge/escape.jpg), turn toward open ground and **tap E** immediately to shove it ahead. This interrupts a reload. The charge keeps its fuse and original owner and cannot stick to a second soldier. Move away from the blast. [Hardcore](docs/moving-charge/hardcore.jpg) shows contact without a countdown. [Watch an escape](docs/moving-charge/escape.webm).

**Help a teammate.** Get within 1.65 m, aim at the [charge on their gear](docs/charge-rescue/after.jpg) and tap **E**. You shove it straight ahead. Look for open space beyond them. A wall or bridge rail can keep the blast close. [Watch a scripted rescue at half speed](docs/charge-rescue/shove.webm).

### Squad tactics and resupply

[Watch a soldier walk, run and crouch](docs/stride/compare.webm). Look for the shorter steps and lower pack when a squadmate moves under cover. The killcam shows the same movement. It also [replays smoke as it clears](docs/replay-smoke/compare.webm). On the right, the **YOU** marker returns when the shooter has a clear line through the smoke. In [these two slow-motion falls](docs/fall/compare.webm), watch the rifle settle alongside the soldier on the right. A crouching soldier now [raises the rifle above the concrete](docs/field-pose/after.jpg). From the [far side of the rail](docs/field-pose/opposite.jpg), look for the barrel beside the helmet.

[Watch for a reload](docs/field-reload/compare.webm). The soldier on the right lifts the barrel and reaches for a magazine. A sniper’s scope stops glinting during the reload. A Bracken user can fire as soon as one shell is in.

**Play with the sound off.** In [Settings](docs/captions/options.jpg), turn on **Combat captions**. A [short label](docs/captions/after.jpg) marks nearby gunfire, footsteps, reloads, grenade bounces and breaking glass, even at zero volume. A chevron shows which side the sound came from. A centered sound has no arrow. Labels stay for just under a second. Walls and quieter equipment can make a sound too faint to show. Look [above your health](docs/captions/compact.jpg) when an objective needs the space under the timer.

**Listen for a bounce.** A [Clink on your right](docs/grenade-audio/dusk.jpg) can give you time to move. [In Hardcore](docs/grenade-audio/hc.jpg), the caption still works with the grenade warning hidden. It tells you which side you heard, without identifying the thrower or the fuse. Compare the [old sound](docs/grenade-audio/before.mp3) with the [new one](docs/grenade-audio/after.mp3) in headphones. Listen for hard ground on the left and right, then wood, dirt, a softer bounce, an open doorway and the same impact behind a wall.

[Listen for a nearby reload](docs/field-cues/after.mp3). A rifle reloads on the left and a Bracken loads two shells on the right. The clip ends with the pump on the right and a bolt on the left, isolated from the gunshots. Walls muffle these sounds.

![The farmhouse firing lane between two crates, with stairs on the left and a patterned runner pointing toward the exit](docs/rooms/farm.jpg)

[Listen to footsteps in stereo](docs/steps/after.mp3). The clip starts with a sprint, repeats it with Soft step, then moves from behind a wall into a doorway before a jump and landing. Listen for the change from soft ground to wood in the farmhouse and [barn](docs/rooms/barn.jpg). The [mill](docs/rooms/mill.jpg) and depot have concrete floors with a yellow lane between the crates.

- **Rally** lasts 14 seconds. Call from the ground or an upper floor, then cover a different angle. The counter shows arrivals. Allies still fight, revive and handle the EMP. A plant or the caller's death ends the order. Once both allies settle, they can [watch opposite approaches](docs/rally-watch/after.jpg). A recent contact still draws their attention.
- **Fire and move.** An unsuppressed shot marks its origin on enemy radar for 1.6 seconds. You can slip away under smoke. A suppressor hides your primary's report, but the pistol still gives you away. **Soft step** helps you move quietly and **Ghost** hides you from UAV sweeps. Even a suppressed shot can [break a window](docs/window-turn/glass.jpg). Window guards and teammates holding a rally can [turn toward the noise](docs/window-turn/compare.webm). They need a clear path within 13 m, just like the Glass caption. Stay out of sight while they look. Check the [lane under the pine](docs/low-branches/compare.webm) before crossing behind the depot. The trunk blocks sight and shots. Look up at the [barn windows](docs/low-branches/loft.jpg) on the far bank.
- **At close range**, aim at the nearest opponent and press **V** for a [knife strike](docs/melee/after.jpg). A teammate in the way can block the swing. In Hardcore that teammate can also take damage. You need 0.55 seconds to recover.
- **Read incoming fire.** The [pointed red arc](docs/crossfire/after.jpg) shows where the latest hit came from. Two thinner arcs can remain for up to 1.5 seconds after other hits. The bearings [turn with your view](docs/crossfire/compare.webm) and stay tied to the impact direction, even if the shooter moves.
- **Listen for danger.** Gunfire sounds muffled through walls. A passing sound warns of a near miss from an enemy bullet. A metallic ping or a wooden crack tells you where a shot landed. [Compare the surface sounds](docs/audio/impacts.mp3). For grenades, follow the directional warning and get behind solid cover. In standard play the fuse ring turns red with one second left.
- **Track the rotors.** Listen for the beat moving from one ear to the other as a [gunship flies past](docs/rotor/flyby.mp3). Buildings muffle the sound. Supply helicopters stay quiet.
- **Watch your reserves.** Outside Salvage, eliminated enemies leave gold-strapped pouches for 30 seconds. Walk over one for up to a spare primary magazine. When low, lower your sights to see the **AMMO** marker. Hold **F** at a supply crate to refill both reserves and earn a bonus streak. [Technician opens it in 1.92 seconds](docs/technician-drops/compare.webm) instead of three in every match mode. The clip shows Technician on the right. Releasing **F** resets the timer. Reload an empty gun with **R**.
- **Take a different primary.** In Team Deathmatch or Relay, stop within 3 m and point at the pouch before walking over it. If the fallen enemy had a different weapon or attachment with rounds left, press **Y** at the [swap prompt](docs/take-primary/offer.jpg). You give up your current primary and its reserve. The [replacement](docs/take-primary/equipped.jpg) comes with its attachment and loaded rounds only. The pouch is spent either way. Other pouches and crates can resupply it. Your pistol, perks and saved classes stay intact. You get your selected class back on respawn. [Watch a scripted pickup and shot](docs/take-primary/swap.webm).
- **Share a crate.** Call a rally before opening the crate. The **+2 allies** count updates as teammates approach. When the hold finishes, living teammates within six metres of the crate with a clear path get up to [one spare magazine per weapon](docs/team-supply/receive.jpg). Only the player who opens it gets [full reserves and a streak](docs/team-supply/after.jpg). You still need to reload.

![Flint and Echo beside a supply crate with 0.9 seconds left to resupply both allies](docs/technician-drops/after.jpg)

- **Use your streaks.** Recon UAV costs 3 kills, Supply drop 5, Airstrike 7 and Gunship 11. On the strike map, move the pointer to preview the pass, press **R** to rotate, then left-click to commit or right-click to cancel. Air support kills do not extend your streak. When you hear [jets passing overhead](docs/strike-audio/mix.mp3), move under cover before the bombs land. The [Jets caption](docs/strike-audio/caption.jpg) follows the sound of the formation. It doesn’t mark the impact point.
- **Shoot down a gunship.** Fire from cover while it engages a teammate. Aim at the cabin or tail. Bullets pass between the spinning blades. Look for [dark engine smoke](docs/exhaust/after.jpg) as damage builds. Outside Hardcore, a hit briefly shows [remaining hull](docs/counter/hull.jpg) while you keep it in sight. The [finishing shot](docs/counter/down.jpg) earns 100 personal points and leaves team kills and streaks unchanged. [Watch a scripted Rampart burst](docs/exhaust/burst.webm).

## Free roam

Choose **Free roam** at the bottom of the lobby. Press **Esc**, then **H** to see the [controls](docs/free-roam/controls.jpg). You start [23 metres from the bridge target](docs/free-roam/start.jpg). Take a walk, practice a slide or line up a throw. You have unlimited reserves, no bots, no timer and no damage. Flashbangs still blind you and smoke still blocks the view.

1. Hold **M** and point at a place you want to hit. Use the wheel to pick an upper floor or the space under a bridge. Tap **T** to [set the target](docs/free-roam/pin.jpg). Release **M**.
2. Hold **G** or **Q**, [check the bounce](docs/free-roam/aim.jpg) and release. Wait for the grenade to go off before throwing another or moving the target.
3. Open the map again. Blue marks the path and burst. The gold ring marks your target. The distance includes height and ignores walls, so a close throw can still land behind cover. Beat your closest throw or set a different target to start over.

![Free roam map showing a frag burst half a metre from a target just west of the main bridge](docs/free-roam/map.jpg)

[Watch a bank off the farmhouse shutter](docs/free-roam/bank.webm) · [See the landing spot from the bank](docs/free-roam/burst.jpg).

To try another loadout on the same stretch of road, pause and equip it in **Create-a-Class**. Resume to get the new kit. You can also start Free roam directly from the lobby class editor. That tests the class on screen and returns you to the editor without changing the equipped slot. Free roam keeps no permanent records.

## Creek run

![The first gold plate in front of a parked truck, with the firing circle on the road](docs/course/start.jpg)

Choose **Creek run** at the bottom of the lobby. Your first shot starts a 30-second clock. Hit two gold plates from each of four rings, crossing the bridge from south to north. You can use any class.

1. Shoot the gold plate, then turn to the second one. A hit earns 100 points and a center hit earns 150.
2. Follow the arrow to the [next ring](docs/course/move.jpg). Use **W** and **Shift** to sprint. The next target lights when you enter. Shots from outside count as misses.
3. Stay on the [bridge deck](docs/course/bridge.jpg) for ring three. Finish all eight plates for 10 extra points per whole second left.

[Watch a scripted run](docs/course/run.webm) or [see a report by ring](docs/course/report.jpg). Hold **T** during a timed attempt to restart. Tap **T** after the report to run again.

**Race your last finish.** After all eight plates, choose **Try again**. The [next ring arrow](docs/pace/moving.jpg) shows whether you're ahead or behind. **Time** counts from your first shot through the second hit at each ring. Under **Vs last**, a minus sign means faster. A timeout or an early retry keeps the same comparison. Leaving Creek run clears the times and keeps your best score.

**Try four strafe hits.** On a [retry](docs/creek-strafe/prompt.jpg), stay in each ring and hold **A** or **D** as you hit the second plate. Start the step just before firing. If you need to reload, wait for it to finish before stepping. The [hit notice](docs/creek-strafe/hit.jpg) counts successful rings and the [report](docs/creek-strafe/report.jpg) underlines their names. This optional goal leaves your points and time bonus alone. [Watch a scripted four-hit retry](docs/creek-strafe/run.webm) against preset split times.

![Creek run retry report showing a quarter-second deficit at Truck and a finish 0.32 seconds faster](docs/pace/after.jpg)

## Steel drill

![Lodestar at the firing line with the active swinging plate highlighted in gold at 23 metres](docs/mill-creek-guide/swing.jpg)

Choose **Steel drill** in the lobby to practice with your active kit. Press **M** before firing to switch between fixed and swinging plates. The first shot starts a 30-second run.

Press **Esc**, then **H** for [controls for the current drill](docs/drill-controls/steel.jpg). In all three drills, holding **T** restarts a timed attempt. In [Creek run](docs/drill-controls/retry.jpg), the guide adds movement keys and shows the optional sidestep on eligible retries.

Hit gold for **100 points** or the red center for **150**. Each hit lights the next plate. A shotgun blast scores once. Reserves are unlimited, but reloads still cost time.

After the first shot, the clock panel shows the [active plate’s distance](docs/practice/range.jpg). The report groups shots by the distance to the gold plate. Hitting a different plate counts as a miss. Check **Next run** for a practice tip based on your shots.

**Check your aim.** On the report, choose **All ranges** to cycle through the [distances you fired at](docs/shot-group/filter.jpg). The diagram centers the gold plate at the moment you fired. White dots show aim on the plate, amber dots show aim outside it, and arrows point toward shots beyond the diagram. A shot facing away has no mark. The plot shows your aim before weapon spread, so the hit total can differ. Each shotgun shell adds just one mark.

![Swing drill with 20 hits from 25 shots, four misses to the right and the target diagram beside the range scores](docs/shot-group/after.jpg)

To abandon a run and [retry at the firing line](docs/retry/hold.jpg), hold **T** for 0.7 seconds. Release early to cancel. Only completed runs count toward your personal best for each drill. On the results screen, tap **T** or choose **Try again** to repeat the drill. The middle button switches drills.

## Mouse and performance

| If you notice… | Try this |
| --- | --- |
| Turning left and right feels right but looking up and down feels too fast | Pause and lower [**Settings → Vertical mouse**](docs/vertical-aim/controls.jpg). Try 70% in Steel drill. The default is 100%. **Invert mouse Y** reverses up and down. Both settings work with a free cursor or mouse capture. The map, arrow keys and class preview keep their usual controls. |
| The view points straight up or down | Press **Home** during live play or Cyber setup to level it. With a free cursor, [Home lights up](docs/mouse-help/steep.jpg) near either limit. A free cursor now [returns from the edge](docs/pitch/compare.webm) even at high sensitivity. If you reposition the cursor with **X**, use the map or leave the window while looking up, [compare the return stroke](docs/steep/compare.webm). The corrected view is on the right. Lower **Settings → Mouse sensitivity** if small movements still turn too far. |
| A visible cursor or a turn that keeps going | If the bottom bar offers **P**, press it to retry mouse capture. The bar [disappears on success](docs/mouse-help/locked.jpg). With a free cursor, push toward the left or right edge to keep turning. Pull back to stop. [A vertical move alone](docs/edge/compare.webm) won't start a turn. Hold **X** to [reposition the pointer](docs/mouse-help/move.jpg) without aiming. [Watch a quick X release](docs/vertical-aim/release.webm) with the corrected view on the right. The first free movement after release sets the new pointer position. Arrow keys also aim. |
| Slow frames | Lower **Render scale** or turn off **Sun shadows** in Settings. Try fewer bots. |
| Camera movement or bright flashes feel uncomfortable | Enable **Reduce camera motion** and **Dark flashbangs**. The first removes camera shake, walking bob and weapon lag. Recoil and scope breathing remain. The second keeps the flash effect's duration. |
| Holding aim is uncomfortable | Enable **Toggle aim** to alternate between aiming and lowering the weapon with a right-click. |
| The game does not load | Check that the saved filename ends in `.html`. Open it directly in a desktop browser with WebGL and hardware acceleration enabled. If you see source text, download and extract the ZIP instead. |
| [Waiting for graphics to recover](docs/recovery/paused.png) | The browser interrupted 3D rendering. The match is paused. Wait until the message clears, then select **Resume**. Reloading the page ends the current match. |

Settings, custom classes, match records and drill records use browser storage. **Session only** means changes may disappear on reload. **Save repaired** means valid settings were kept and damaged fields reset. The last damaged save is backed up under `dustline2.recovery`.

## Inside the project

[**Dustline.html**](Dustline.html) contains the menu, match simulation, AI, procedural map and models, WebGL rendering, canvas HUD and synthesized Web Audio. The game uses vanilla JavaScript and [Three.js](https://github.com/mrdoob/three.js/tree/r160). The images above are scripted browser captures of the game. The opening shot hides the HUD. The Deathmatch and Salvage reports show full simulated matches. The Salvage pickup clip uses two staged casualties and scripted movement. The Creek rotation starts from a staged mill hold and uses simulated movement keys. The linked previous-record example uses a preset best. Frame counters in these software-rendered captures are not performance benchmarks.

The HTML includes the unmodified `build/three.min.js` from [three 0.160.0](https://www.npmjs.com/package/three/v/0.160.0) and its MIT license. The game code follows the script marked `data-vendor`. The [vendor test](tests/vendor.test.cjs) checks the embedded build and license against the original package.

Run `node --test` from the repository root for the Node regressions. For the optional [browser tests](tests/), install Playwright Core and Chromium separately. For example, in PowerShell with Node.js and npm installed, run the following from the repository root.

```powershell
$qa = Join-Path $env:TEMP 'dustline-tests'
npm install --prefix $qa --no-save --package-lock=false playwright-core@1.66.1
$env:NODE_PATH = Join-Path $qa 'node_modules'
node "$env:NODE_PATH/playwright-core/cli.js" install chromium
foreach ($test in Get-ChildItem tests/*.playwright.cjs) {
    node $test.FullName
    if ($LASTEXITCODE) { throw $test.Name }
}
```

To compare starting ends, run `node tests/salvage-balance.cjs 4` with the same browser dependencies. Each seed runs from both ends in 6v6 and 10v10 with bots in every slot. The CSV shows halftime and final scores by starting end. Use larger samples to investigate balance.

See the [development log](DEVELOPMENT.md) for gameplay changes, measurements and recordings. To [report a bug](https://github.com/jvanschaack/dustline/issues/new), include your browser, mode, bot counts, steps to reproduce and what you saw. For aiming issues, mention whether the cursor was visible.
