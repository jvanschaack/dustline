# Dustline

A single-player 3D arena shooter built with vanilla JavaScript and Three.js. Fight alongside five AI teammates against six opponents on Mill Creek, a rural map with a farmhouse, barn, and dry riverbed. Both teams’ bot counts are adjustable.

## Play

Download [Dustline.html](Dustline.html) and open it in a desktop browser with WebGL enabled. An internet connection is required to load Three.js from jsDelivr. All other game code, graphics, and sounds are generated in the file. No install or build step is needed.

Choose **Deploy** and then **Start Match**. For mouse capture, open the file directly in Chrome or Firefox. If the browser denies capture, move the cursor to either edge to keep turning. Move it back toward the center to stop. Hold **X** to reposition the cursor without aiming, or press **P** to retry capture.

## Modes

- **Team Deathmatch** — Reach 75 kills or lead when the ten-minute timer expires.
- **Cyber Attack** — Follow the objective marker to secure the EMP and plant it at the opposing data center. Hold **F** to interact or revive. Before a plant, losing your last standing teammate ends the round. Once armed, the EMP stays live for 35 seconds even if all attackers fall. Defuse it to take possession or win against a wiped squad. Win six rounds to take the match.
- **Relay** — Hold the marked ground for a total of 90 seconds or lead when ten minutes expire. Control moves every 40 seconds through the Bridge, Mill Yard, Windmill, Silos and Station. Watch for the next location and direction with ten seconds left. You respawn after four seconds.

In Relay, the ring is gold when empty, blue when your team holds it, red for the enemy and white when contested. Both teams in the zone stop the clock for scoring. Extra teammates protect the point without speeding it up. Each second you spend holding it earns 15 personal points. Kills still count toward streaks. Hold **Tab** to compare zone time.

Hardcore is on by default in Cyber Attack and can be toggled for any mode. Custom classes and settings are saved in the browser.

In **Create-a-Class**, choose a custom slot to edit a loadout. The weapon stats reflect your attachment and perks. Falloff is the distance where damage starts to decrease. Reload time assumes an empty magazine, except for the Bracken, which loads one shell at a time. Changes during a match take effect on the next spawn.

Choose **Steel drill** from the lobby to practice with your active class at a fixed firing line. The first shot starts a 30-second timer. Hit the gold plate for 100 points or its red center for 150. Each hit lights another target. A shotgun blast scores once. You have unlimited reserves and still need to reload. **Try again** starts a fresh run and your best score stays in this browser.

Press **M** before the first shot to switch between fixed and swinging plates. Each swinging target follows its own arc and speed. Your browser keeps separate records for the two drills. **Try again** repeats the same drill. The middle button on the results screen switches drills.

If **Save repaired** appears, Dustline kept the valid settings and reset damaged fields. The browser keeps the latest damaged save under `dustline2.recovery`. **Session only** means storage is unavailable and changes may be lost when you close or reload the page.

## Controls

| Input | Action |
| --- | --- |
| WASD / Mouse | Move / look |
| Left / right mouse | Fire / aim down sights |
| Shift / double-tap Shift | Sprint / tactical sprint |
| Shift while scoped | Steady aim |
| Space | Jump or mantle |
| C or left Ctrl | Crouch or slide while sprinting forward |
| Z | Go prone, including at the end of a slide |
| R / V | Reload / melee |
| 1, 2 or mouse wheel | Swap weapons |
| G / Q | Lethal / tactical grenade |
| Hold F | Pick up, plant, defuse, revive, or capture |
| T | Rally up to two allies at your current position / cancel |
| 3, 4, 5 | Activate equipped streaks |
| 6 | Use a bonus streak from a supply drop |
| Arrow keys | Aim when mouse capture is unavailable |
| Tab / Esc | Scoreboard / pause |
| Space during a killcam | Skip to spectating without changing respawn or bleed-out time |
| Left / right arrow while spectating | Follow the previous or next living teammate |

In Cyber Attack, a revive takes four seconds. The marker above a downed ally counts down to bleed-out. Start while at least four seconds remain. When you're downed, the blue bar names your rescuer and shows how long until you're back in play. An interruption clears the bar.

Squads send one bot per casualty. A spare teammate nearby can cover the rescue while another pursues the EMP. An enemy plant takes priority over rescues, so defenders can reach the device in time.

**Sprinting** ends when you fire. A quick tap fires once as soon as the weapon comes back up. During a slide, press **Z** to finish prone or press it again to cancel.

Press **R** during the Lodestar or Bracken firing cycle to queue a reload. The Bracken loads one shell at a time. Each filled segment represents a loaded shell. Fire to interrupt loading. With both magazine and reserves empty, the HUD suggests your other weapon if it still has ammo.

**Rally** lasts 14 seconds. Call from open ground or an upper floor, then move to cover a different angle. The blue bar shows time left and the counter shows arrivals. Allies still fight, revive and handle the EMP. Planting or losing the caller ends the order.

**Grenades** trigger a directional sound when you're exposed to a blast. In standard play, the pointer shows the threat's direction and the ring shows fuse time. Red means one second or less. Solid cover blocks blast damage. In Settings, **Dark flashbangs** replaces the white screen with a dark one for the same duration.

**Combat audio** uses stereo direction, distance and cover. Gunshots sound muffled through walls. A short passing sound marks an enemy bullet that just missed your head. Shotgun pellets skip this cue.

**Ammo pouches** have gold straps and appear beside enemies your team eliminates. With less than one spare magazine, look for an **AMMO** marker while your sights are lowered. Walk over a pouch within 30 seconds to add up to one primary magazine to your reserves. Hold **F** at a supply crate to refill both reserves and earn a streak. Press **R** to load an empty weapon.

Hold **Tab** to compare teams. The wheel scrolls long rosters while the board is open. After a match, review your best streak and headshot kills, then choose **Rematch** to play again with the same setup.

**Toggle aim** in Settings lets you click the right mouse button once to aim and again to lower the weapon. Hold either Shift key to steady the scope for up to four seconds. Release early to conserve breath. After exhaustion, half the gauge must refill before you can steady again.

**Reduce camera motion** in Settings removes blast shake, walking bob and weapon lag while turning. Recoil and scope breathing still affect aim. Dustline starts with your system preference and saves your choice in this browser.
