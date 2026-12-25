# Mission scripting for C-RAM CIWS Simulator

Every game mode in C-RAM CIWS Simulator is a JavaScript file. The built-in
quick-play modes, the missions you build in the in-game Mission Editor, and the
missions shared on the community hub all run through the same pipeline. That
pipeline is open to you: a mission script can place units on any map, set the
rules for winning, build its own objects and triggers, read the keyboard and
the touchscreen, draw its own HUD and run cutscenes.

<!-- screenshot: home-gallery.jpg -->
![Mission gallery](assets/img/home-gallery.jpg)

*Scenario missions, wave defense, an air race, Tetris and a top-down shooter, all written as mission scripts.*

## Contents

**Start here**
- [What a mission script can do](#what-a-mission-script-can-do)
- [The sandbox](#the-sandbox)
- [A complete mission in 25 lines](#a-complete-mission-in-25-lines)
- [Your first mission](#your-first-mission)

**Examples**
- [Examples](#examples)
- [Built-in Ground vs Air](#built-in-ground-vs-air)
- [Common.js helpers](#commonjs-helpers)
- [Quick-play missions](#quick-play-missions)
- [Mission mode missions](#mission-mode-missions)
- [Christmas event missions](#christmas-event-missions)
- [Ace Combat (1 vs 4)](#ace-combat-1-vs-4)
- [Combined Arms](#combined-arms)
- [Ground battle](#ground-battle)
- [Long-Range Fires](#long-range-fires)
- [Cinematic intro](#cinematic-intro)
- [Drone Defense](#drone-defense)
- [Infantry 20 vs 20](#infantry-20-vs-20)
- [FPV Operator](#fpv-operator)
- [Air Race](#air-race)
- [Tetris](#tetris)
- [Flappy Jet](#flappy-jet)
- [C-RAM Golf](#c-ram-golf)
- [1942 Shooter](#1942-shooter)

**Cookbook**
- [Recipes](#recipes)

**API reference**
- [mission.* API](#mission-api)
- [game.* API](#game-api)
- [world.* API](#world-api)
- [Drawing UI](#drawing-ui)
- [input.* API](#input-api)
- [player.* API](#player-api)
- [units.* API](#units-api)
- [Cutscenes: cine.*](#cutscenes-cine)

**Data reference**
- [Maps and spawn points](#maps-and-spawn-points)
- [Time and weather](#time-and-weather)
- [Objects and spawners](#objects-and-spawners)
- [Enums and constants](#enums-and-constants)
- [Quick reference](#quick-reference)

**Under the hood**
- [How a mission runs](#how-a-mission-runs)
- [Loading, saving, sharing](#loading-saving-sharing)
- [Pitfalls and FAQ](#pitfalls-and-faq)

## What a mission script can do

| Object | What it gives you |
|--------|-------------------|
| `mission` | Map, time, weather, player type, win condition, spawning units and objects, routes, respawns and team battles, spawn points, terrain queries. See [mission.* API](#mission-api). |
| `game` | Game time, the camera's view, timers, logging, and two ready-made arcade controllers. See [game.* API](#game-api). |
| `world` | Shapes of your own (cubes, spheres, cylinders, ...) with colours, triggers, collisions and physics, plus an overlay camera. See [world.* API](#world-api). |
| `hud` | Screen text, panels and buttons. See [Drawing UI](#drawing-ui). |
| `input` | Keyboard keys, the mouse and the first touch. See [input.* API](#input-api). |
| `player` | The player's unit: position, heading, velocity, moving it, taking over its controls. See [player.* API](#player-api). |
| `units` | Every unit on the stage: team, type, HP, alive or dead; death events, waves, respawns, orders for fighters, strike requests. See [units.* API](#units-api). |
| `cine` | Cutscene camera, letterbox bars and subtitles. See [Cutscenes](#cutscenes-cine). |

With these you can build anything from a scripted dogfight to a game that has
nothing to do with air defense. The [examples](#examples) include an air race,
Tetris, Flappy Jet, C-RAM Golf and a 1942-style shooter, each written entirely
as a mission script.

Scripts are event-driven: the game calls your functions when a unit dies, a
wave is cleared, a trigger is entered, a key goes down or a timer runs out.
Nothing has to run every frame.

## The sandbox

Every mission runs in the same sandbox, whether it ships with the game, was
made in the Mission Editor or was downloaded from the community hub. A script
gets plain JavaScript (objects, arrays, `Math`, `JSON`, `Map`, `Set`,
`Promise`, `Date`, ...), the objects in the table above, `console`, and
`setTimeout` / `setInterval` / `clearTimeout` / `clearInterval`. Nothing else
is defined: there is no `require` or `import`, no network or file access, no
way to read the player's account or saves, and no direct access to the game's
engine objects. A mission you download can do exactly what one you write
yourself can do, and nothing more.

Everything that passes between a script and the game is a number, string,
boolean, `null`, array or plain object. Things in the scene (units, shapes,
HUD elements) come back as **handles**: small objects such as `{ h: 12 }` that
only mean something when you pass them back to these functions. Keep them in
variables and arrays like any other value.

Coordinates are **absolute map coordinates** in metres, Y up, everywhere in
the API. To keep precision far from the map centre the game moves its world
toward the camera from time to time; the numbers your script reads and
passes do not change when that happens. Angles are degrees.

A call used the wrong way (an unknown key name, a handle whose object was
destroyed, a shape created outside gameplay) throws an `Error` whose message
starts with the function's name, for example `world.set: handle 12 is gone`.

Missions written for earlier game versions that reached into the engine
directly stop with a `ReferenceError` at the first such line; port them to the
objects above. An unmodified copy of one of the older bundled examples is
recognised when it loads and the current version runs in its place; a copy
you edited keeps running your code. Every example on this page runs in the
sandbox.

## A complete mission in 25 lines

```js
// MissionFormatVersion: 1
// MissionKind: script
// Description: Dawn raid on Kuwait. Four jets and a gunship against your C-RAM.

const TEAM_GROUND = 1;   // you and your allies
const TEAM_AIR = 2;      // the raid

async function Init() {
    mission.setPlayerType("Ground", TEAM_GROUND);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(5, 40);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
}

function SpawnUnits() {
    const raid = ["mig-29", "mig-29", "su-25", "su-25"];
    const sp = mission.getAirSpawnPoint();
    const rotY = mission.getAirSpawnPointRotY();
    for (let i = 0; i < raid.length; i++) {
        const x = sp.x + i * 120;
        const z = sp.z + i * 800;
        const y = Math.max(sp.y, mission.getTerrainHeight(x, z) + 250);
        mission.spawnUnit(raid[i], x, y, z, rotY, TEAM_AIR);
    }
    const heli = mission.getHeliSpawnPoint();
    mission.spawnUnit("mi-24", heli.x, heli.y, heli.z, mission.getHeliSpawnPointRotY(), TEAM_AIR);
}
```

Copy that into the game and you have a playable mission. The
[Getting started](#your-first-mission) page walks through loading it.

## Where to go next

If you are new, read in this order:

- [Your first mission](#your-first-mission): write, load, play, iterate.
- [Examples](#examples): every script the game ships with and thirteen more missions, from scenarios to Tetris. Pick one close to what you want and change it.
- [Recipes](#recipes): timers, waves, death events, teleports, input, aiming.
- [mission.* API](#mission-api), then the [game](#game-api), [world](#world-api), [hud](#drawing-ui), [input](#input-api), [player](#player-api), [units](#units-api) and [cine](#cutscenes-cine) references: everything a script can call.
- [How a mission runs](#how-a-mission-runs) and [Pitfalls and FAQ](#pitfalls-and-faq): the parse pass, the gameplay pass, and the mistakes everyone makes once.

> [!NOTE]
> **Status of this documentation**
>
> The API described here is the sandboxed one every mission runs in, and is
> taken directly from the game source. Screenshots were captured in the
> editor at 1920x1080 on the Ultra preset (2026-09-17).
> Missions declare `// MissionFormatVersion: 1`; a newer game may bump that
> number when the format changes, and older game builds will mark such
> missions as requiring an update instead of loading them.


---

## Your first mission

### Write it

A mission is one JavaScript file with two functions: `Init()` picks the map
and the rules, `SpawnUnits()` places the units.

```js
// MissionFormatVersion: 1
// MissionKind: script
// Description: Three MiG-29s against your C-RAM on Mostar.

async function Init() {
    mission.setPlayerType("Ground", 1);          // you sit in a ground unit, team 1
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(14, 0);
    mission.setWeather("Cloudy 1");
    await mission.loadMap("Mostar");
}

function SpawnUnits() {
    const sp = mission.getAirSpawnPoint();
    const rotY = mission.getAirSpawnPointRotY();
    for (let i = 0; i < 3; i++) {
        mission.spawnUnit("mig-29", sp.x + i * 150, sp.y, sp.z + i * 900, rotY, 2);
    }
}
```

Keep the header comments: `MissionFormatVersion` first, `MissionKind: script`
so the editor opens the file as code, and `Description`, the blurb in the
mission list. Name a real map in `loadMap`, and write `setPlayerType` /
`setWinCondition` with literal arguments. Map names and unit IDs are in the
[data reference](#maps-and-spawn-points).

### Load it

Open the Mission Editor from the mode select screen and tap the code button
(`</>`) in its toolbar. The screen splits: on the left the **Scripts** list
with your own scripts and the bundled templates (Basic, Battle, Minigame), on
the right the code.

- Pick a template, or copy your file and choose **Paste** from the `⋮` menu.
- **Save** stores it under a name; it then appears under My Scripts and in the
  custom mission list.
- **Run** (`▶`) leaves the editor and starts the round.

Saving checks the script and marks problem lines by their number: syntax
errors and calls that do not exist (`mission.spawnUnitt`) in red, names you
never declared in yellow. A script with problems still saves.

The **Load** popup still loads a script from the clipboard as well. A file
with the `// MissionKind: script` header opens in the code panel; one without
it is treated as a placement file and shown as placed units.

<!-- screenshot: editor-load-paste.jpg -->
![Load popup with the paste button](assets/img/editor-load-paste.jpg)

*The Load popup. The marked button loads a script from the clipboard.*

### Next

- [Examples](#examples) are complete, working missions to copy from.
- [Recipes](#recipes) cover timers, waves, input and the other things every mission needs.
- [mission.* API](#mission-api) lists every call with its parameters.
- [How a mission runs](#how-a-mission-runs) and [Pitfalls and FAQ](#pitfalls-and-faq) when something behaves oddly.


---

## Examples

Complete missions, each a single file you can paste into the game. Most of
them are also in the code panel's template list, and they are the same
scripts the game's developers use to exercise the scripting system, so they
are kept working with every release. Every page has the full source; the raw
`.js` files are in [`src/`](examples/src/).

### Built-in

The scripts the game itself ships with, all of them. Start here to see what a real mode looks like.

- [Built-in Ground vs Air](#built-in-ground-vs-air) — the real quick-play script, explained
- [Common.js helpers](#commonjs-helpers) — the prelude every mission gets
- [Quick-play missions](#quick-play-missions) — the other eleven quick-play scripts: air, navy, boss rounds, tank battle, FPV and infantry
- [Mission mode missions](#mission-mode-missions) — the ten scripts behind the eighteen Mission mode cards
- [Christmas event missions](#christmas-event-missions) — the sleigh delivery and the dogfight

### Scenarios

Historical and fictional battles built from `spawnUnit` calls.

- [Ace Combat (1 vs 4)](#ace-combat-1-vs-4) — dogfight AI mode
- [Combined Arms](#combined-arms) — armour, SAMs, jets, gunships and warships on one island
- [Ground battle](#ground-battle) — tank column, weighted unit pools
- [Long-Range Fires](#long-range-fires) — rocket and missile batteries 55 km apart, reinforcements on timers
- [Cinematic intro](#cinematic-intro) — cutscene before combat

### Infantry and drones

- [Drone Defense](#drone-defense) — waves, hold position, death events
- [Infantry 20 vs 20](#infantry-20-vs-20) — play on foot, line formations, soldier weapons
- [FPV Operator](#fpv-operator) — fly kamikaze drones

### Mini-games

Proof that a mission does not have to be about air defence.

- [Air Race](#air-race) — ring checkpoints, time trial, world triggers + HUD
- [Tetris](#tetris) — a full game on a HUD board, keyboard and touch
- [Flappy Jet](#flappy-jet) — take over the player's jet
- [C-RAM Golf](#c-ram-golf) — physics ball, power meter, camera aiming
- [1942 Shooter](#1942-shooter) — overlay camera, pooled shapes


---

## Built-in Ground vs Air

The script behind the game's own Ground vs Air quick-play mode, unchanged.

<!-- screenshot: example-classic-ground2air.jpg -->
![Built-in Ground vs Air](assets/img/example-classic-ground2air.jpg)

- Random map, weighted time and weather from Common.js; the time is set by the sun's height with `setSunTime`.
- Two spawn modes (jets plus helicopters, or drones) chosen with `playCount()` and `wasLastDrone()`.
- The pools list both camps' units; `enemyPool` and `ownPool` from Common.js keep the raid on the other camp from the player's and the allies on the player's own.
- Enemies staggered in depth, allies placed near the player with `allyGroundSpots`, `LOADOUT.AIR_TO_GROUND` for the raid.

Everything the built-in modes do is available to your missions.

### Source

Raw file: [`src/Classic_Ground2Air_Easy.js`](examples/src/Classic_Ground2Air_Easy.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Ground2Air_Easy.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Drone    : shahed-136, fpv-drone
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Ground2Air Mission Script
// Player: Ground unit, Enemies: Air/Heli/Drone, Allies: Ground units

// ============================================
// Unit Pools
// ============================================
const airEnemyPool = ["f-4-phantom", "f-15", "mig-29", "a-10", "mirage-2000", "su-57", "su-25"];
const heliPool = ["ah-64", "ah-1", "mi-24", "ka-52"];
// No fpv-drone here: quadcopter FPV drones make a dull ground-to-air round
const dronePool = ["shahed-136"];
// 9k332-tor weight kept low — its long-range SAM dominates engagements.
// Both camps' units: SpawnUnits keeps the ones of the player's camp (Common.js ownPool), the enemy
// pools above the ones of the other camp (enemyPool).
const groundAllyPool = [
    { name: "9k332-tor", weight: 1 },
    { name: "shilka",    weight: 10 },
    { name: "gepard",    weight: 1 },
    { name: "m163-vads", weight: 10 },
];
const groundAllyEasyPool = ["apc-2", "humvee", "kamaz"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", 1);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Ground2Air
// Mode 1: Jets 3-4 + Heli 0-2
// Mode 2: Drones 5-7
// Both: Ground allies 2-3
// ============================================
function SpawnUnits() {
    // The raid flies the other camp's aircraft, the allies are the player's own camp's.
    const jets = enemyPool(airEnemyPool);
    const helis = enemyPool(heliPool);
    const drones = enemyPool(dronePool);
    const combatAllies = ownPool(groundAllyPool, "name");
    const easyAllies = ownPool(groundAllyEasyPool);
    // First 10 rounds: jets+heli only (no Shahed drones).
    // After that: 30% chance of drones, but never two drone rounds in a row.
    let droneMode = false;
    if (mission.playCount() >= 10 && !mission.wasLastDrone()) {
        droneMode = Math.random() < 0.3;
    }
    mission.setLastDrone(droneMode);
    const mode = droneMode ? 1 : 0;
    let droneCountForMode = 0;

    if (mode === 0) {
        // Mode 1: Jets + Heli
        const airCount = randomRange(3, 5);
        const heliCount = randomRange(0, 3);

        const airSp = mission.getAirSpawnPoint();
        const airRotY = mission.getAirSpawnPointRotY();
        for (let i = 0; i < airCount; i++) {
            const unit = randomPick(jets);
            const x = airSp.x + (i * 100) - (airCount * 50);
            const z = airSp.z + (i * 1000); // 1km staggered depth
            const terrainY = mission.getTerrainHeight(x, z);
            const y = Math.max(airSp.y, terrainY + 200);
            mission.spawnUnit(unit, x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
        }

        if (heliCount > 0) {
            const heliSp = mission.getHeliSpawnPoint();
            const heliRotY = mission.getHeliSpawnPointRotY();
            for (let i = 0; i < heliCount; i++) {
                const heli = randomPick(helis);
                const x = heliSp.x + (i * 100) - (heliCount * 50);
                const z = heliSp.z + (i * 500); // 500m staggered depth
                const terrainY = mission.getTerrainHeight(x, z);
                const y = Math.max(heliSp.y, terrainY + 100);
                mission.spawnUnit(heli, x, y, z, heliRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
            }
        }
    } else {
        // Mode 2: Drones
        const droneCount = randomRange(5, 8);
        droneCountForMode = droneCount;

        const airSp = mission.getAirSpawnPoint();
        const airRotY = mission.getAirSpawnPointRotY();
        for (let i = 0; i < droneCount; i++) {
            const unit = randomPick(drones);
            const x = airSp.x + randomRange(-50, 51);
            const z = airSp.z + (i * 500); // 500m staggered depth for sequential arrival
            // Clear terrain: use max(airSp.y, terrainHeight + 200) to avoid mountain collisions
            const terrainY = mission.getTerrainHeight(x, z);
            const y = Math.max(airSp.y, terrainY + 200);
            mission.spawnUnit(unit, x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
        }
    }

    // Combat ally (0-1) at a spawn point near the player (Common.js allyGroundSpots)
    const combatAllyCount = randomRange(0, 2);
    for (const sp of allyGroundSpots(combatAllyCount)) {
        const unit = weightedPick(combatAllies).name;
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, sp.rotY, TEAM_GROUND, false, 1.0);
    }

    // Non-combat allies near player, spread around within 20m.
    // In drone mode: always spawn more easy allies than drones so Shaheds have
    // plenty of soft targets to split up on.
    let easyAllyCount = randomRange(2, 4);
    if (droneCountForMode > 0) {
        easyAllyCount = droneCountForMode + randomRange(1, 3);
    }
    const playerSp = mission.getPlayerGroundStartPosition();
    const playerRotY = mission.getPlayerGroundStartRotY();
    const angleSlots = Math.max(8, easyAllyCount);
    const angles = shuffleIndices(angleSlots);
    for (let i = 0; i < easyAllyCount; i++) {
        const unit = randomPick(easyAllies);
        const angle = (angles[i] / angleSlots) * Math.PI * 2;
        const dist = 40 + randomRange(0, 21); // 40-60m
        const x = playerSp.x + Math.cos(angle) * dist;
        const z = playerSp.z + Math.sin(angle) * dist;
        const y = mission.getTerrainHeight(x, z);
        mission.spawnUnit(unit, x, y, z, playerRotY, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>


---

## Common.js helpers

The game prepends this file ([`src/Common.js`](examples/src/Common.js)) to every mission before it runs. Everything here
is a global in your script.

| Name | Description |
|------|-------------|
| `LOADOUT.AIR_TO_AIR`, `LOADOUT.AIR_TO_GROUND`, `LOADOUT.MULTIROLE` | Values for the `loadout` argument of `spawnUnit` |
| `randomRange(min, maxExclusive)` | Integer in `[min, maxExclusive)` |
| `randomPick(array)` | One element at random |
| `shuffleIndices(count)` | The numbers `0..count-1` in random order |
| `weightedPick(options)` | One of `[{ weight: n, ... }]`, weighted |
| `timePool` | Weighted times of day used by the built-in modes |
| `weatherPool` | Weighted weather presets used by the built-in modes |
| `playerCamp()`, `enemyCamp()` | `"blue"`, `"red"` or `"neutral"`: the camp the player fights for this round, and the other one. See [Camps](#camps). Call them from `SpawnUnits`, not at the top of the script. |
| `ownPool(pool, key)`, `enemyPool(pool, key)` | The entries of a pool of unit IDs that the player's camp, or the enemy's, fields, plus the neutral ones. `key` names the property holding the ID when the entries are objects (`"name"` for a weighted pool). A pool with nothing for the camp, or a neutral player, stays whole. |
| `campPick(camp, blue, red)` | One of two camp-specific values; a neutral camp gets `red` |
| `allyGroundSpots(count)` | Up to `count` places `{ x, y, z, rotY }` for a ground player's allies: the map's ground spawn points near the player's start, or a ring around the start on a map that has none nearby |
| `missionObjective()` | Makes the objective line under the top bar and returns a function that updates it. See [Objective line](#objective-line). |

The file also holds helpers written for the game's own tank missions
(`armourUnit`, `playerOnRussianSide`, `donetskConquest`, `spawnConquest` and
their tables). They are visible to your script, but they are tied to those
missions' surveyed positions and change with them.

<details>
<summary>Full source</summary>

<!-- source: examples/src/Common.js -->
```js
// ============================================
// Common Mission Utilities
// ============================================

// Weapon loadout slots for mission.spawnUnit's loadout argument
// (values mirror the C# LoadoutRole enum)
const LOADOUT = {
    AIR_TO_AIR: 1,
    AIR_TO_GROUND: 2,
    MULTIROLE: 3,
};

// ============================================
// Camps
// ============================================
// Every unit belongs to a camp (mission.unitSide(id): "blue" = the US, NATO and their partners, "red" =
// Russia, China and Iran, "neutral" = either). The player's own side fields the player's camp and the
// enemy the other one.
// A neutral player (on foot, flying a drone, in a multiplayer room) leaves every pool whole.
// Call these from SpawnUnits, not at the top of the script: the player's unit is not known before.
function playerCamp() {
    return mission.playerSide();
}

function enemyCamp() {
    const own = playerCamp();
    if (own === "blue") { return "red"; }
    if (own === "red") { return "blue"; }
    return "neutral";
}

// The entries of a pool a camp fields: its own units and the neutral ones. Entries are unit ids, or
// objects holding the id under `key` (weighted pools: "name"). A pool with nothing for the camp stays whole.
function campPool(camp, pool, key) {
    if (camp === "neutral") { return pool; }
    const fits = [];
    for (const entry of pool) {
        let id = entry;
        if (key) { id = entry[key]; }
        const side = mission.unitSide(id);
        if (side === camp || side === "neutral") { fits.push(entry); }
    }
    if (fits.length === 0) { return pool; }
    return fits;
}

function ownPool(pool, key) {
    return campPool(playerCamp(), pool, key);
}

function enemyPool(pool, key) {
    return campPool(enemyCamp(), pool, key);
}

// One of two camp-specific values: `blue` for the blue camp, `red` for the red camp and for a neutral
// player (the red lists are the ones the missions were first written with).
function campPick(camp, blue, red) {
    if (camp === "blue") { return blue; }
    return red;
}

// ============================================
// Armour missions: Russia against the anti-Russian side
// ============================================
// The tank missions are fought between Russia (with China) and the anti-Russian side, Ukraine with
// Western tanks; both field the T-72 and the BMP-1. Their unit lists are written for a
// player on the anti-Russian side: any tank but the ones below. A player in a tank only the Russian side has
// is on the Russian side: armourUnit then hands every tank that belongs to one side alone to the other, so
// the player's team becomes T-90A + T-72 + BMP-1 and the enemy M1 + T-72 + BMP-1. The anti-Russian side has
// no light tank: the ZTQ-15 becomes a T-72.
const RUSSIAN_ONLY_ARMOUR = { "t-90a": "m1-abrams", "type-99": "m1-abrams", "ztq-15": "t-72" };
const WESTERN_ARMOUR = { "m1-abrams": "t-90a", "challenger-2": "type-99", "leopard-2a6": "t-90a" };

function playerOnRussianSide() {
    return RUSSIAN_ONLY_ARMOUR[mission.playerVehicle()] !== undefined;
}

// The unit to spawn for a unit id written in an armour mission's list.
function armourUnit(id) {
    if (!playerOnRussianSide()) { return id; }
    if (RUSSIAN_ONLY_ARMOUR[id] !== undefined) { return RUSSIAN_ONLY_ARMOUR[id]; }
    if (WESTERN_ARMOUR[id] !== undefined) { return WESTERN_ARMOUR[id]; }
    return id;
}

// Donetsk team battles. Each side has its own surveyed slots.
// The player occupies the first friendly slot, including on a return visit.
function donetskConquest(area, reverse) {
    let field;
    switch (area) {
        case "fork":
            field = {
                x: 2170, z: 7325, radius: 75,
                allies: [[2030, 7196], [2155, 7110], [2060, 7150], [2100, 7125]],
                enemies: [[2240, 7525], [2185, 7540], [2280, 7500], [2320, 7480]]
            };
            break;
        case "orchard":
            field = {
                x: -3780, z: 2820, radius: 85,
                // The first slot looks down the opening between two rows of trees.
                allies: [[-3687, 2943], [-3663, 2982], [-3644, 2991], [-3657, 3011], [-3649, 3043], [-3614, 3005], [-3631, 3042], [-3639, 3059]],
                enemies: [[-3893, 2645], [-3911, 2640], [-3893, 2627], [-3910, 2619], [-3909, 2600], [-3929, 2608], [-3922, 2586], [-3942, 2582]]
            };
            if (reverse) {
                // Keep the returning team's opponents behind the tree line at the start.
                field.allies[0] = [-3643, 3026];
                field.allies[1] = [-3662, 2992];
            }
            break;
        case "boulevard":
            field = {
                x: 1000, z: 3994, radius: 75,
                allies: [[780, 4044], [705, 4084], [692, 4047], [682, 4020], [659, 4106], [654, 4084], [649, 4063], [641, 4047]],
                enemies: [[1297, 3926], [1292, 3905], [1301, 3948], [1306, 3969], [1336, 3883], [1341, 3905], [1346, 3926], [1351, 3948]]
            };
            break;
        case "bend":
            field = {
                x: 3656, z: 3552, radius: 95,
                allies: [[3436, 3543], [3435, 3575], [3438, 3514], [3439, 3479], [3392, 3589], [3393, 3557], [3394, 3525], [3396, 3493]],
                enemies: [[3812, 3669], [3825, 3643], [3793, 3695], [3774, 3720], [3900, 3653], [3856, 3684], [3840, 3710], [3821, 3736]]
            };
            // On the return trip start the player on the rise overlooking the road.
            if (reverse) {
                field.enemies[0] = [3705, 3723];
                // Split the approaching group between the road and the field beyond the farmhouse.
                field.allies[1] = [3504, 3541];
                field.allies[2] = [3524, 3422];
            }
            break;
        default:
            throw new Error("Unknown Donetsk area: " + area);
    }
    if (reverse) {
        const first = field.allies;
        field.allies = field.enemies;
        field.enemies = first;
    }
    return field;
}

function conquestHeading(field, x, z) {
    return Math.atan2(field.x - x, field.z - z) * 180 / Math.PI;
}

function setConquestStart(field) {
    const [x, z] = field.allies[0];
    // The streamed terrain is available only at SpawnUnits.
    mission.setPlayerStartPosition("Ground", x, 80, z, conquestHeading(field, x, z));
}

function spawnConquest(field, allies, enemies, tickets, limit, respawn) {
    mission.setRevealAllEnemies(false);
    mission.startSpotting(field.x, field.z, 2000);
    const [x, z] = field.allies[0];
    mission.movePlayer(x, mission.getTerrainHeight(x, z) + 0.3, z, conquestHeading(field, x, z));
    function team(ids, slots, offset, side) {
        for (let i = 0; i < ids.length; i++) {
            const [sx, sz] = slots[i + offset];
            const y = mission.getTerrainHeight(sx, sz) + 0.3;
            const unit = mission.spawnUnit(armourUnit(ids[i]), sx, y, sz, conquestHeading(field, sx, sz), side, false, 1, 1);
            if (!unit) {
                throw new Error("Unit did not spawn: " + ids[i]);
            }
            units.respawnOnDeath(unit, respawn);
        }
    }
    team(allies, field.allies, 1, 1);
    team(enemies, field.enemies, 0, 2);
    mission.startConquest(field.x, field.z, field.radius, tickets, limit, respawn);
}

function randomRange(min, maxExclusive) {
    return Math.floor(Math.random() * (maxExclusive - min)) + min;
}

function randomPick(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function shuffleIndices(count) {
    const indices = [];
    for (let i = 0; i < count; i++) { indices.push(i); }
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = indices[i];
        indices[i] = indices[j];
        indices[j] = temp;
    }
    return indices;
}

// Where a ground player's allies stand: up to `count` of the map's ground spawn points within ALLY_REACH of the
// player's ground start, in random order, each { x, y, z, rotY }. A map with no point that near (Donetsk lays
// its points out 17 km off, where the air player's targets stand) gives places on the ground ALLY_RING_MIN to
// ALLY_RING_MAX metres round the start instead (round Donetsk's start that band is open meadow; from 220 m
// out stand the factory halls and a house).
const ALLY_REACH = 1500;
const ALLY_RING_MIN = 120;
const ALLY_RING_MAX = 190;

function allyGroundSpots(count) {
    const start = mission.getPlayerGroundStartPosition();
    const near = [];
    for (const idx of shuffleIndices(mission.getGroundSpawnPointCount())) {
        const sp = mission.getGroundSpawnPoint(idx);
        if (Math.hypot(sp.x - start.x, sp.z - start.z) <= ALLY_REACH) {
            near.push({ x: sp.x, y: sp.y, z: sp.z, rotY: mission.getGroundSpawnPointRotY(idx) });
        }
    }
    if (near.length > 0) {
        return near.slice(0, count);
    }
    const rotY = mission.getPlayerGroundStartRotY();
    const slots = Math.max(8, count);
    const angles = shuffleIndices(slots);
    const ring = [];
    for (let i = 0; i < count; i++) {
        const angle = (angles[i] / slots) * Math.PI * 2;
        const dist = ALLY_RING_MIN + Math.random() * (ALLY_RING_MAX - ALLY_RING_MIN);
        const x = start.x + Math.cos(angle) * dist;
        const z = start.z + Math.sin(angle) * dist;
        ring.push({ x: x, y: mission.getTerrainHeight(x, z), z: z, rotY: rotY });
    }
    return ring;
}

function weightedPick(options) {
    let total = 0;
    for (const opt of options) { total += opt.weight; }
    let r = Math.random() * total;
    for (const opt of options) {
        r -= opt.weight;
        if (r <= 0) { return opt; }
    }
    return options[options.length - 1];
}

// No time strictly inside 05:45-10:00 or 16:00-18:20: the low sun whites out the sky and targets vanish.
// Sunrise and sunset rounds use 05:45 and 18:20.
const timePool = [
    { time: [5, 0],   weight: 2 },
    { time: [5, 45],  weight: 2 },
    { time: [10, 0],  weight: 15 },
    { time: [13, 0],  weight: 15 },
    { time: [16, 0],  weight: 15 },
    { time: [18, 20], weight: 2 },
    { time: [19, 0],  weight: 2 },
    { time: [21, 0],  weight: 2 },
    { time: [0, 0],   weight: 1 },
];

const weatherPool = [
    { name: "Clear Sky",  weight: 2 },
    { name: "Cloudy 0",   weight: 25 },
    { name: "Cloudy 1",   weight: 20 },
    { name: "Cloudy 2",   weight: 15 },
    { name: "Cloudy 3",   weight: 8 },
    { name: "Foggy",      weight: 2 },
    { name: "Rain",       weight: 2 },
    { name: "Storm",      weight: 2 },
    { name: "Snow",       weight: 2 },
];

// The objective row shares the team score corner. A wave counter needs no label.
function missionObjective() {
    const title = hud.text({ anchor: "objective", w: 900, h: 38, size: 30, bold: true,
        align: "right", textColor: [1, 1, 1, 1], outline: true });
    return function (labelKey, suffix) {
        const options = { text: suffix || "" };
        if (labelKey) {
            options.labelKey = labelKey;
        }
        hud.set(title, options);
    };
}
```
<!-- /source -->

</details>

---

## Quick-play missions

The scripts behind the game's other quick-play modes, unchanged. They share
one layout: an `Init` that sets the player's unit type and loads a random map,
and a `SpawnUnits` that draws enemies and allies from pools.
[Built-in Ground vs Air](#built-in-ground-vs-air) is the same kind of script,
explained at more length, and [Drone Defense](#drone-defense) is the last of
the quick-play modes.

Copy a file into the game the same way as any example (Mission Editor, code
button, then Paste in the `⋮` menu). It then runs as a custom mission: the
round plays the same, and like every custom mission it pays no gold or
experience.

### Ground vs Air: boss

- The player is a ground unit; one aircraft drawn from `airBossPool`, kept to the other camp with `enemyPool`, is the whole enemy side.
- Zero or one light ally, placed near the player with `allyGroundSpots`.
- The boss bar and the extra hit points come from the game mode, not from the script. In your own mission call [`units.setBoss`](#changing-units) on the handle.

Raw file: [`src/Classic_Ground2Air_1vs1.js`](examples/src/Classic_Ground2Air_1vs1.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Ground2Air_1vs1.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Ground2Air_Boss Mission Script
// Player: Ground unit, Enemies: Air units (BOSS MODE), Allies: Ground units (0-1)

// ============================================
// Unit Pools
// ============================================
const airBossPool = ["f-4-phantom", "f-14-tomcat", "f-15", "f-16", "mig-29", "mirage-2000", "su-25", "su-57", "a-10", "j-8"];
// const groundAllyPool = [
//     { name: "9k332-tor", weight: 1 },
//     { name: "shilka",    weight: 5 },
//     { name: "hemtt",     weight: 5 },
// ];
// Both camps' units: SpawnUnits keeps the allies of the player's camp and a boss of the other (Common.js).
const groundAllyEasyPool = ["apc-2", "humvee", "kamaz"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", 1);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Ground2Air_Boss
// Player is Ground, Enemy is ONE Boss aircraft with +70 HP, Allies are Ground (0-1)
// ============================================
function SpawnUnits() {
    const airSp = mission.getAirSpawnPoint();
    const airRotY = mission.getAirSpawnPointRotY();

    const allyCount = randomRange(1, 4);

    // Spawn ONE boss aircraft (C# automatically sets IsBoss=true and adds +70 HP)
    const boss = randomPick(enemyPool(airBossPool));
    const bossTerrainY = mission.getTerrainHeight(airSp.x, airSp.z);
    const bossY = Math.max(airSp.y, bossTerrainY + 200);
    mission.spawnUnit(boss, airSp.x, bossY, airSp.z, airRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);

    // Easy ground allies at spawn points near the player (Common.js allyGroundSpots)
    for (const sp of allyGroundSpots(allyCount)) {
        const unit = randomPick(ownPool(groundAllyEasyPool));
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, sp.rotY, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>

### Air vs Ground

- The player flies; five to eight ground enemies stand on the map's ground spawn points, each with the point's own heading (`getGroundSpawnPointRotY`).
- Two pools: a weighted one for the armed vehicles (`9k332-tor` kept rare) and an easy one for soft targets.
- Zero or one allied aircraft from the player's own camp (`ownPool`).

Raw file: [`src/Classic_Air2Ground.js`](examples/src/Classic_Air2Ground.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Air2Ground.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Air2Ground Mission Script
// Player: Air unit, Enemies: Ground units, Allies: Air units (0-1)

// ============================================
// Unit Pools
// ============================================
// 9k332-tor weight kept low — its long-range SAM dominates engagements.
// Both camps' units: SpawnUnits keeps the ground units of the enemy's camp (Common.js enemyPool) and the
// air allies of the player's own (ownPool).
const groundEnemyPool = [
    { name: "9k332-tor", weight: 1 },
    { name: "shilka",    weight: 10 },
    { name: "kamaz",     weight: 10 },
    { name: "gepard",    weight: 1 },
    { name: "m163-vads", weight: 10 },
    { name: "hemtt",     weight: 10 },
];
const groundEasyPool = ["apc-2", "humvee", "kamaz"];

const airAllyPool = ["f-4-phantom", "f-15", "mig-29", "a-10", "mirage-2000", "su-57", "su-25"];
const heliPool = ["ah-64", "ah-1", "mi-24", "ka-52"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Aircraft", 2);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Air2Ground
// Player is Air, Enemies are Ground (5-8 total), Allies are Air (0-1)
// ============================================
function SpawnUnits() {
    const groundCount = mission.getGroundSpawnPointCount();
    const airSp = mission.getAirSpawnPoint();
    const airRotY = mission.getAirSpawnPointRotY();

    const normalEnemyCount = randomRange(2, 4);
    const easyEnemyCount = randomRange(3, 6);
    const allyCount = randomRange(0, 2);
    const totalGround = normalEnemyCount + easyEnemyCount;
    const groundIndices = shuffleIndices(groundCount);
    let cursor = 0;
    const normalEnemies = enemyPool(groundEnemyPool, "name");
    const easyEnemies = enemyPool(groundEasyPool);
    const airAllies = ownPool(airAllyPool);

    // Normal ground enemies (stronger)
    for (let i = 0; i < normalEnemyCount && cursor < groundIndices.length; i++) {
        const unit = weightedPick(normalEnemies).name;
        const idx = groundIndices[cursor++];
        const sp = mission.getGroundSpawnPoint(idx);
        const spRotY = mission.getGroundSpawnPointRotY(idx);
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    }

    // Easy ground enemies (weaker)
    for (let i = 0; i < easyEnemyCount; i++) {
        const unit = randomPick(easyEnemies);
        const idx = groundIndices[cursor % groundIndices.length];
        cursor++;
        const sp = mission.getGroundSpawnPoint(idx);
        const spRotY = mission.getGroundSpawnPointRotY(idx);
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    }

    // Air allies
    for (let i = 0; i < allyCount; i++) {
        const unit = randomPick(airAllies);
        const x = airSp.x + 200 + (i * 100);
        const z = airSp.z + randomRange(-100, 101);
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(airSp.y, terrainY + 200);
        mission.spawnUnit(unit, x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
    }
}
```
<!-- /source -->

</details>

### Air vs Navy

- The player flies; three to five warships are spread over shuffled naval spawn points.
- Zero or one allied aircraft, armed with `LOADOUT.AIR_TO_GROUND`.

Raw file: [`src/Classic_Air2Navy.js`](examples/src/Classic_Air2Navy.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Air2Navy.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Air2Navy Mission Script
// Player: Air unit, Enemies: Navy units, Allies: Air units (0-1)

// ============================================
// Unit Pools
// ============================================
const navyEnemyPool = ["frigate", "destroyer-class"];
const airAllyPool = ["f-4-phantom", "f-15", "mig-29", "a-10", "mirage-2000", "su-57", "su-25"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;  // Navy units use Ground team
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Aircraft", 2);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Air2Navy
// Player is Air, Enemies are Navy (3-5), Allies are Air (0-1)
// ============================================
function SpawnUnits() {
    const navalCount = mission.getNavalSpawnPointCount();
    const airSp = mission.getAirSpawnPoint();
    const airRotY = mission.getAirSpawnPointRotY();

    const enemyCount = randomRange(3, 6);
    const allyCount = randomRange(0, 2);

    // Navy enemies (randomized spawn points)
    const navalIndices = shuffleIndices(navalCount);
    for (let i = 0; i < enemyCount && i < navalIndices.length; i++) {
        const unit = randomPick(navyEnemyPool);
        const idx = navalIndices[i];
        const sp = mission.getNavalSpawnPoint(idx);
        const spRotY = mission.getNavalSpawnPointRotY(idx);
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    }

    // Air allies
    for (let i = 0; i < allyCount; i++) {
        const unit = randomPick(ownPool(airAllyPool));
        const x = airSp.x + 200 + (i * 100);
        const z = airSp.z + randomRange(-100, 101);
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(airSp.y, terrainY + 200);
        mission.spawnUnit(unit, x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
    }
}
```
<!-- /source -->

</details>

### Air vs Navy: boss

- One destroyer on a naval spawn point and nothing else.
- As in the other boss round, the boss bar and the extra hit points come from the game mode.

Raw file: [`src/Classic_Air2Navy_1vs1.js`](examples/src/Classic_Air2Navy_1vs1.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Air2Navy_1vs1.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier)
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Air2Navy_Boss Mission Script
// Player: Air unit, Enemies: Navy units (BOSS MODE)

// ============================================
// Unit Pools
// ============================================
const navyBossPool = ["destroyer-class"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;  // Navy units use Ground team
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Aircraft", 2);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Air2Navy_Boss
// Player is Air, Enemy is ONE Boss navy unit, no allies
// ============================================
function SpawnUnits() {
    const navalCount = mission.getNavalSpawnPointCount();

    // Spawn ONE boss navy unit (C# automatically sets IsBoss=true and adds +70 HP)
    const boss = randomPick(navyBossPool);
    if (navalCount > 0) {
        const sp = mission.getNavalSpawnPoint(0);
        const spRotY = mission.getNavalSpawnPointRotY(0);
        mission.spawnUnit(boss, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    } else {
        mission.spawnUnit(boss, 0, 0, 500, 0, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>

### Navy vs Air

- The player is a ship (`setPlayerType("Ship", 1)`): ships are on the ground team.
- Three or four jets and up to two helicopters come in through the 180 degrees ahead of the ship, staggered in distance. Their positions are worked out from `getPlayerPosition()` and `getPlayerRotY()`, one shuffled slot of the arc for each, so that nothing appears astern or on top of the ship.
- Zero or one allied ship on a naval spawn point.

Raw file: [`src/Classic_Navy2Air_Easy.js`](examples/src/Classic_Navy2Air_Easy.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Navy2Air_Easy.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Navy2Air Mission Script
// Player: Navy unit, Enemies: Air units, Allies: Navy units (0-1)

// ============================================
// Unit Pools
// ============================================
const airEnemyPool = ["f-4-phantom", "f-15", "mig-29", "a-10", "mirage-2000", "su-57", "su-25"];
const heliPool = ["ah-64", "ah-1", "mi-24", "ka-52"];

// Navy uses Team.Ground (ships are ground-type units)
const navyAllyPool = ["destroyer-class"];  // Add more navy units as needed

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;  // Navy units use Ground team
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ship", 1);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Navy2Air
// Player is Navy, Enemies are Air (3-4 jets + 0-2 helicopters), Allies are Navy (0-1)
// ============================================
function SpawnUnits() {
    const airSp = mission.getAirSpawnPoint();
    const navalCount = mission.getNavalSpawnPointCount();
    const playerPos = mission.getPlayerPosition();
    const playerRotY = mission.getPlayerRotY();

    const allyCount = randomRange(0, 2);

    // The same raid as the ground arcade round (Classic_Ground2Air_Easy): 3-4 jets and 0-2
    // helicopters that arrive one after another, not a crowd spawned close in at once.
    const jetCount = randomRange(3, 5);
    const heliCount = randomRange(0, 3);
    const heliSp = mission.getHeliSpawnPoint();
    // The raid flies the other camp's aircraft (Common.js enemyPool).
    const jets = enemyPool(airEnemyPool);
    const helis = enemyPool(heliPool);
    const raid = [];
    for (let i = 0; i < jetCount; i++) {
        // 5 km out, each next jet 1 km behind
        raid.push({ pool: jets, dist: 5000 + i * 1000, altY: airSp.y, clearance: 200 });
    }
    for (let i = 0; i < heliCount; i++) {
        // 3 km out, each next helicopter 500 m behind
        raid.push({ pool: helis, dist: 3000 + i * 500, altY: heliSp.y, clearance: 100 });
    }

    // Enemies come in through the ship's frontal 180° arc, anchored on the player instead of
    // the map's authored air point (which ignores where the ship actually is — enemies could
    // pop up right on top of the ship or dead astern). One shuffled angular slot per enemy
    // spreads them across the arc.
    const enemyCount = raid.length;
    const slotWidth = 180 / enemyCount;
    const slots = shuffleIndices(enemyCount);

    for (let i = 0; i < enemyCount; i++) {
        const e = raid[i];
        const unit = randomPick(e.pool);
        const bearing = playerRotY - 90 + (slots[i] + 0.5) * slotWidth + (Math.random() - 0.5) * slotWidth * 0.5;
        const rad = bearing * Math.PI / 180;
        const x = playerPos.x + Math.sin(rad) * e.dist;
        const z = playerPos.z + Math.cos(rad) * e.dist;
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(e.altY, terrainY + e.clearance);
        const rotY = Math.atan2(playerPos.x - x, playerPos.z - z) * 180 / Math.PI;
        mission.spawnUnit(unit, x, y, z, rotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);
    }

    // Navy allies (randomized spawn points)
    const navalIndices = shuffleIndices(navalCount);
    for (let i = 0; i < allyCount && i < navalIndices.length; i++) {
        const unit = randomPick(navyAllyPool);
        const idx = navalIndices[i];
        const sp = mission.getNavalSpawnPoint(idx);
        const spRotY = mission.getNavalSpawnPointRotY(idx);
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>

### Navy vs Air: boss

- One boss aircraft placed inside the ship's frontal arc, zero or one allied ship.

Raw file: [`src/Classic_Navy2Air_1vs1.js`](examples/src/Classic_Navy2Air_1vs1.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Classic_Navy2Air_1vs1.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Classic_Navy2Air_Boss Mission Script
// Player: Navy unit, Enemies: Air units (BOSS MODE), Allies: Navy units (0-1)

// ============================================
// Unit Pools
// ============================================
const airBossPool = ["f-4-phantom", "f-14-tomcat", "f-15", "f-16", "mig-29", "mirage-2000", "su-25", "su-57", "a-10", "j-8"];

// Navy uses Team.Ground (ships are ground-type units)
const navyAllyPool = ["destroyer-class"];  // Add more navy units as needed

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;  // Navy units use Ground team
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ship", 1);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Classic_Navy2Air_Boss
// Player is Navy, Enemy is ONE Boss aircraft with +70 HP, Allies are Navy (0-1)
// ============================================
function SpawnUnits() {
    const airSp = mission.getAirSpawnPoint();
    const navalCount = mission.getNavalSpawnPointCount();
    const playerPos = mission.getPlayerPosition();
    const playerRotY = mission.getPlayerRotY();

    const allyCount = randomRange(0, 2);

    // Spawn ONE boss aircraft (C# automatically sets IsBoss=true and adds +70 HP).
    // Anchored on the player ship inside its frontal arc (the authored air point ignores
    // where the ship actually is — the boss could pop up dead astern or on top of it).
    const boss = randomPick(enemyPool(airBossPool));
    const bearing = playerRotY + (Math.random() - 0.5) * 120;
    const rad = bearing * Math.PI / 180;
    const dist = 3000;
    const bossX = playerPos.x + Math.sin(rad) * dist;
    const bossZ = playerPos.z + Math.cos(rad) * dist;
    const bossTerrainY = mission.getTerrainHeight(bossX, bossZ);
    const bossY = Math.max(airSp.y, bossTerrainY + 200);
    const bossRotY = Math.atan2(playerPos.x - bossX, playerPos.z - bossZ) * 180 / Math.PI;
    mission.spawnUnit(boss, bossX, bossY, bossZ, bossRotY, TEAM_AIR, false, 1.0, 1.0, "", LOADOUT.AIR_TO_GROUND);

    // Navy allies (randomized spawn points)
    const navalIndices = shuffleIndices(navalCount);
    for (let i = 0; i < allyCount && i < navalIndices.length; i++) {
        const unit = randomPick(navyAllyPool);
        const idx = navalIndices[i];
        const sp = mission.getNavalSpawnPoint(idx);
        const spRotY = mission.getNavalSpawnPointRotY(idx);
        mission.spawnUnit(unit, sp.x, sp.y, sp.z, spRotY, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>

### Air vs Air

- Jets only, red against blue, three to six in all. `setRevealAllEnemies(false)`: the enemy shows up only through the player's own radar.
- Both sides start at 6,000 m. The enemy uses `getMidAirSpawnPoint()`; the player is moved with `movePlayer` to the mirror of that point across the map's origin, nose already on the enemy.
- `isStealth()` and `playerIsStealth()` decide how far apart the two sides start when a stealth jet is on either.
- The enemy formation is spread line abreast, and every jet carries `LOADOUT.AIR_TO_AIR`.

Raw file: [`src/Air2AirBattle.js`](examples/src/Air2AirBattle.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Air2AirBattle.js -->
```js
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier, soldierWeapon, loadout)
// loadout = LOADOUT.AIR_TO_AIR / AIR_TO_GROUND / MULTIROLE (Common.js); omitted = MULTIROLE = factory armament
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Goal APIs ---
// mission.eliminateAll()      : Win by killing all enemies
// mission.survive(seconds)    : Win after surviving N seconds
// mission.manual()            : Manual control, then call win() or fail()
// mission.win() / mission.fail()
//
// --- Info APIs ---
// mission.getPlayerPosition() : {x, y, z} of the current player unit
// mission.enemyCount()        : Alive enemy count
// mission.allyCount()         : Alive ally count
// mission.listUnits()         : JSON array of unit IDs
// mission.listMaps()          : JSON array of map names
// mission.listWeather()       : JSON array of weather names
//
// --- Spawn Points ---
// mission.getAirSpawnPoint()           → {x, y, z}
// mission.getAirSpawnPointRotY()       → float
// mission.getMidAirSpawnPoint()        → {x, y, z} (6000 m, derived from air spawn; map must be loaded)
// mission.getGroundSpawnPoint(index)   → {x, y, z}
// mission.getGroundSpawnPointRotY(index) → float
// mission.getGroundSpawnPointCount()   → int
// mission.getHeliSpawnPoint()          → {x, y, z}
// mission.getHeliSpawnPointRotY()      → float
// mission.getNavalSpawnPoint(index)    → {x, y, z}
// mission.getNavalSpawnPointRotY(index) → float
// mission.getNavalSpawnPointCount()    → int
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
//
// --- Weather ---
// Clear Sky, Cloudy 0, Cloudy 1, Cloudy 2, Cloudy 3, Foggy, Rain, Storm, Snow
//
// --- Units ---
// Aircraft : f-4-phantom, f-14-tomcat, f-15, f-16, fa-18-hornet,
//            mig-29, mirage-2000, su-25, su-27, su-30mkk, su-57,
//            a-10, j-8, j-20-chengdu
// Heli     : ah-64, ah-1, mi-24, mi-28, ka-52
// Ground   : 9k332-tor, shilka, hemtt, apc-2, humvee
// Naval    : frigate, destroyer-class
// ============================================

// Air2AirBattle Mission Script
// Player: Air unit (Team Red), Enemies: Air units (Team Blue)

// ============================================
// Unit Pools
// ============================================
const airEnemyPool = ["f-14-tomcat", "f-15", "f-16", "mig-29", "mirage-2000", "su-27", "su-57"];
const heliPool = ["ah-64", "ah-1", "mi-24", "ka-52"];
// Metres between the two sides at the start when a stealth jet flies on either.
const STEALTH_SEPARATION = 40000;

// ============================================
// Team Constants
// ============================================
const TEAM_BLUE = 4;

// ============================================
// Init
// ============================================
async function Init() {
    // Enemy jets only through the player's own radar: a low-RCS jet shows up later (SensorMio aspect RCS).
    mission.setRevealAllEnemies(false);
    mission.setPlayerType("Aircraft", 3);
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Air2AirBattle
// Player is Air (Red team), Enemies are Air (Blue team), 3-6 total
// ============================================
function SpawnUnits() {
    // Air-to-air enemies start from the mid-altitude spawn (6000 m, derived from
    // the map's low air spawn) instead of the low authored point — altitude to
    // spare, so a jet that has to maneuver at spawn cannot stall into the ground.
    const airSp = mission.getMidAirSpawnPoint();

    // Player starts at the mirror of the enemy mid-air point across the map
    // origin, same 6000 m altitude, nose already on the merge. The map's
    // authored (low) player start stays untouched — the mission editor and
    // custom maps keep the low-altitude default; mid-air exists only here.
    const playerRotY = Math.atan2(airSp.x, airSp.z) * 180 / Math.PI;
    mission.movePlayer(-airSp.x, airSp.y, -airSp.z, playerRotY);
    const playerPos = mission.getPlayerPosition();

    // Air2Air = jet duel only. No helicopter enemies.
    const jetCount = randomRange(1, 3);  // 1 or 2 (randomRange upper is exclusive)

    // Spread the formation line-abreast (perpendicular to the player bearing).
    // A fixed-axis spread can line the jets up nose-to-tail once they all face
    // the player — the trailing jet then guns down its own leader at spawn.
    const toPlayerX = playerPos.x - airSp.x;
    const toPlayerZ = playerPos.z - airSp.z;
    const toPlayerLen = Math.max(1, Math.hypot(toPlayerX, toPlayerZ));
    const sideX = -toPlayerZ / toPlayerLen;
    const sideZ = toPlayerX / toPlayerLen;

    // The other camp's fighters (Common.js enemyPool).
    const jets = enemyPool(airEnemyPool);
    const enemies = [];
    for (let i = 0; i < jetCount; i++) {
        const unit = randomPick(jets);
        const side = (i - (jetCount - 1) / 2) * 300;
        const x = airSp.x + sideX * side;
        const z = airSp.z + sideZ * side;
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(airSp.y, terrainY + 200);
        // Head-on merge. The map's authored air spawn rotation can point anywhere
        // (aimed at the ground start, or at the world origin on randomized maps), and
        // a jet that boots tail-on to the player pulls a 180 at spawn energy and
        // stalls. Aim every jet at the player instead.
        const rotY = Math.atan2(playerPos.x - x, playerPos.z - z) * 180 / Math.PI;
        const u = mission.spawnUnit(unit, x, y, z, rotY, TEAM_BLUE, false, 1.0, 1.0, "", LOADOUT.AIR_TO_AIR);
        if (u) {
            enemies.push({ unit: u, x: x, y: y, z: z, rotY: rotY });
        }
    }

    // A low-observable jet on either side: both start STEALTH_SEPARATION apart, well outside
    // the range a radar picks a stealth airframe up at, so the round opens with who finds whom first.
    let stealth = mission.playerIsStealth();
    for (const e of enemies) {
        if (mission.isStealth(e.unit)) {
            stealth = true;
        }
    }
    const separation = 2 * Math.hypot(airSp.x, airSp.z);
    if (stealth && separation > 1 && separation < STEALTH_SEPARATION) {
        const k = STEALTH_SEPARATION / separation;
        mission.movePlayer(-airSp.x * k, airSp.y, -airSp.z * k, playerRotY);
        for (const e of enemies) {
            // the line-abreast offset is kept, only the distance from the map centre grows
            mission.moveUnit(e.unit, e.x + airSp.x * (k - 1), e.y, e.z + airSp.z * (k - 1), e.rotY);
        }
    }
}
```
<!-- /source -->

</details>

### Tank Battle

- Eight against eight on Donetsk for a control point, in 46 lines: the field comes from `donetskConquest("bend", false)` and the whole battle from `spawnConquest` (both in [Common.js](#commonjs-helpers)).
- 1,000 tickets, a 900 second limit and a 3 second return to the team's own slots while tickets remain; the win condition is `Manual` because the conquest rules end the round.
- The two line-ups name Western and Russian tanks; Common.js `armourUnit` swaps them when the player drives a tank of the other camp.

Raw file: [`src/TankBattle.js`](examples/src/TankBattle.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/TankBattle.js -->
```js
// MissionFormatVersion: 1
// Description: Donetsk 8 vs 8 conquest at the bend between the houses and the woods.
// The teams return to their own slots while tickets remain.
const FIELD = donetskConquest("bend", false);
// Stagger both lines behind the rises instead of exposing the spawn lanes.
FIELD.allies = [[3373,3615],[3314,3571],[3382,3471],[3357,3485],[3331,3620],[3326,3594],[3333,3481],[3345,3446]];
FIELD.enemies = [[3874,3639],[3891,3650],[3851,3687],[3837,3733],[3953,3613],[3919,3676],[3891,3682],[3872,3720]];
const TICKETS = 1000;
const RESPAWN = 3;
const TIME_LIMIT = 900;

// Written for a player on the anti-Russian side (Ukraine with M1s against Russia); a player in a Russian-only
// tank gets the two sides' own tanks swapped (Common.js armourUnit).
const allyVehicles = ["m1-abrams", "t-72", "t-72", "m1-abrams", "bmp-1", "t-72", "bmp-1"];
const enemyVehicles = ["t-90a", "t-72", "t-90a", "t-72", "bmp-1", "t-72", "t-90a", "bmp-1"];

const TEAM_GROUND = 1;

async function Init() {
    mission.setPlayerType("Ground", TEAM_GROUND);
    mission.setWinCondition("Manual");
    await mission.loadMap("Donetsk");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
    setConquestStart(FIELD);
}

function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = randomRange(0, i + 1);
        const tmp = a[i];
        a[i] = a[j];
        a[j] = tmp;
    }
    return a;
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    spawnConquest(FIELD, shuffled(allyVehicles), shuffled(enemyVehicles), TICKETS, TIME_LIMIT, RESPAWN);
}
```
<!-- /source -->

</details>

### FPV Drone

- The player flies a kamikaze drone: `setPlayerType("Helicopter", ...)` in `Init`, then `spawnUnit("fpv-drone-player", ..., true)` seats the player in the drone and replaces the helicopter.
- Targets are scattered round the start and checked with `getWaterHeight` and `getSurfaceHeight`, which keeps them out of the water and out from under buildings.
- Difficulty follows `playCount()`: five soft targets in the first round, up to eight later, and armed anti-air escorts from the fourth.

Raw file: [`src/FPV_Drone.js`](examples/src/FPV_Drone.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/FPV_Drone.js -->
```js
// ============================================
// FPV Drone Attack — fly the DroneSim FPV drone against a ground force
// Player: FPV kamikaze drone (heli UI: mode button = acro/angle,
// auto-height button = altitude hold). PG-9S warhead pops on proximity
// and auto-reloads after 3s — dive into a vehicle to kill it.
// Enemies: ground vehicles scattered around the start point.
// Difficulty ramps with play count: more targets, then armed AA escorts.
// ============================================

const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// Soft targets — no anti-air threat, pure hunting practice
const softTargetPool = [
    { name: "humvee", weight: 5 },
    { name: "apc-2",  weight: 4 },
    { name: "hemtt",  weight: 4 },
];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Helicopter", TEAM_AIR);
    mission.setWinCondition("EliminateAllEnemies");
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// A random ring position can land on water (river/sea), off the mapped
// terrain (height raycast misses → 0), or under a building (terrain raycast
// ignores structures — the vehicle materializes inside and dies ejected).
// Only accept open ground: above water level, within 30m of the player start
// height, and with no static surface sitting above the terrain point.
// Each try rolls a fresh angle — a coastal start can have half the ring in
// the sea, so retrying the same bearing goes nowhere. Late tries also pull
// the distance in toward the start point, which is known-good land.
const usedSpots = [];

function farFromUsedSpots(x, z) {
    // Two vehicles on the same spot interpenetrate and physics launches them
    // (a 12m HEMTT standing on its nose dies to the upside-down check).
    for (const s of usedSpots) {
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < 25 * 25) {
            return false;
        }
    }
    return true;
}

function pickGroundSpot(px, pz, playerH, minDist, maxDist) {
    // The map's global water level is the naval start's Y, which can sit far
    // from (and above) the land the player stands on — on Seoul the city is
    // 25 m below it, which used to reject every spot and spawn zero enemies.
    // The player's own start is proven dry land, so cap the waterline there.
    const waterH = Math.min(mission.getWaterHeight(), playerH - 1);
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
        const t = Math.min(1, tryIdx / 10);
        const lo = minDist * (1 - t) + 60 * t;
        const hi = maxDist * (1 - t) + 120 * t;
        const dist = lo + Math.random() * (hi - lo);
        const a = Math.random() * Math.PI * 2;
        const x = px + Math.cos(a) * dist;
        const z = pz + Math.sin(a) * dist;
        if (!farFromUsedSpots(x, z)) { continue; }
        const y = mission.getTerrainHeight(x, z);
        const open = mission.getSurfaceHeight(x, z) - y < 1;
        if (open && y > waterH + 0.5 && Math.abs(y - playerH) < 30) {
            const spot = { x: x, y: y, z: z };
            usedSpots.push(spot);
            return spot;
        }
    }
    // Every try rejected (rough terrain): fall back to bare terrain at the
    // near ring. A clumsy spot beats spawning nothing — with no enemies the
    // EliminateAllEnemies check ends the round as an instant win.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You. isPlayer = true seats you in the drone and replaces the
    // helicopter that setPlayerType spawned.
    mission.spawnUnit("fpv-drone-player", px, playerH + 3, pz, 0, TEAM_AIR, true, 1.0, 1.0);

    const plays = mission.playCount();

    // 5 soft targets on round 1, up to 8 later
    const softCount = 5 + Math.min(3, Math.floor(plays / 2));
    // From the 4th round on, 1-2 Shilkas guard the far side of the force
    let aaCount = 0;
    if (plays >= 3) {
        aaCount = randomRange(1, 3);
    }

    // Scatter soft targets 150-380m out. The quadcopter is slow, so everything
    // stays within a ~1 minute flight of the start point.
    for (let i = 0; i < softCount; i++) {
        const unit = weightedPick(softTargetPool).name;
        const spot = pickGroundSpot(px, pz, playerH, 150, 380);
        if (!spot) { continue; }
        const rotY = randomRange(0, 360);
        mission.spawnUnit(unit, spot.x, spot.y, spot.z, rotY, TEAM_GROUND, false, 1.0, 1.0);
    }

    // AA escorts sit farther out than the soft targets — clear the easy
    // vehicles first, then deal with the guns (or brave them head-on).
    for (let i = 0; i < aaCount; i++) {
        const spot = pickGroundSpot(px, pz, playerH, 400, 500);
        if (!spot) { continue; }
        const rotY = randomRange(0, 360);
        mission.spawnUnit("shilka", spot.x, spot.y, spot.z, rotY, TEAM_GROUND, false, 1.0, 1.0);
    }
}
```
<!-- /source -->

</details>

### Drone Strike

- The player is a soldier spawned with `spawnUnit("soldier", ..., true, 1.0, 1.0, "fpv-drone,ak,stinger,phone")`: a rifle, the drone controller, a Stinger and the phone.
- Two or three targets far out, each a parked vehicle or a lone rifleman. Nothing moves (`setUnitHoldPosition`), so a missed run costs time and not the round.
- Two targets in the first rounds, three from the third on (`playCount()`).

Raw file: [`src/FPV_Infantry.js`](examples/src/FPV_Infantry.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/FPV_Infantry.js -->
```js
// ============================================
// Drone Strike — FPV operator vs dug-in infantry
// Player: infantry with a rifle AND the FPV drone controller (change-weapon
// swaps). Hold fire with the controller to launch a kamikaze drone: control
// and camera jump to the drone (FPV view), dive it into a soldier — the
// warhead pops, the airframe dies with it, and you are back in your boots.
// 5s later the next drone is ready, so a missed run costs time, not the round.
// Enemies: 2-3 targets dug in far out, each one either a parked vehicle or a
// lone rifleman — one drone per target, the warhead is too small to clear a
// vehicle and its escort in one hit. Nobody moves: the vehicle's AI driver
// is off and the riflemen never advance — they do not know where the operator
// is and only engage what comes within rifle range (your drone). Rifles are
// the counter-FPV (no MANPADS: an IR seeker cannot lock a tiny electric quad).
// ============================================

const TEAM_PLAYER = 1;
const TEAM_ENEMY = 2;

// Target vehicles — unarmed transports
const vehiclePool = ["humvee", "apc-2", "apc", "toyota-pickup"];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    // FPV games play only on the close-quarters urban maps.
    const maps = ["Mostar", "Donetsk"];
    await mission.loadMap(maps[Math.floor(Math.random() * maps.length)]);
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// Same open-ground picker as the FPV_Drone mission, with a per-call
// exclusion radius.
const usedSpots = [];

function farFromUsedSpots(x, z, radius) {
    for (const s of usedSpots) {
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < radius * radius) {
            return false;
        }
    }
    return true;
}

function pickGroundSpot(px, pz, playerH, minDist, maxDist, separation) {
    // The map's global water level is the naval start's Y, which can sit far
    // from (and above) the land the player stands on — on Seoul the city is
    // 25 m below it, which used to reject every spot and spawn zero enemies.
    // The player's own start is proven dry land, so cap the waterline there.
    const waterH = Math.min(mission.getWaterHeight(), playerH - 1);
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
        const t = Math.min(1, tryIdx / 10);
        const lo = minDist * (1 - t) + 600 * t;
        const hi = maxDist * (1 - t) + 700 * t;
        const dist = lo + Math.random() * (hi - lo);
        const a = Math.random() * Math.PI * 2;
        const x = px + Math.cos(a) * dist;
        const z = pz + Math.sin(a) * dist;
        if (!farFromUsedSpots(x, z, separation)) { continue; }
        const y = mission.getTerrainHeight(x, z);
        const open = mission.getSurfaceHeight(x, z) - y < 1;
        if (open && y > waterH + 0.5 && Math.abs(y - playerH) < 30) {
            const spot = { x: x, y: y, z: z };
            usedSpots.push(spot);
            return spot;
        }
    }
    // Every try rejected (rough terrain): fall back to bare terrain at the
    // near ring. A clumsy spot beats spawning nothing — with no enemies the
    // EliminateAllEnemies check ends the round as an instant win.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

// A target is one parked vehicle or one rifleman, facing a random direction.
// Targets sit apart so one warhead never takes two. Everything holds
// position: the vehicle's AI driver is switched off, and the rifleman never
// advances — he only engages what comes within his rifle's range.
function spawnTarget(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const rotY = randomRange(0, 360);
    let u;
    if (Math.random() < 0.5) {
        const vehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];
        u = mission.spawnUnit(vehicle, spot.x, spot.y, spot.z, rotY, TEAM_ENEMY, false, 1.0, 1.0);
    } else {
        u = mission.spawnUnit("soldier", spot.x, spot.y, spot.z, rotY, TEAM_ENEMY, false, 1.0, 1.0, "ak");
    }
    mission.setUnitHoldPosition(u, true);
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You: the operator on foot — drone controller in hand (primary), rifle as
    // the backup slot. Launching a drone hands you the stick; losing the
    // airframe puts you back here for the next sortie, so the attack can be
    // repeated until the targets are gone.
    mission.spawnUnit("soldier", px, playerH, pz, 0, TEAM_PLAYER, true, 1.0, 1.0, "fpv-drone,ak,stinger,phone");

    const plays = mission.playCount();

    // 2 targets on round 1, 3 from the 3rd round on. Targets spawn well
    // beyond AK fireRange (400) and hold position there — the operator is
    // never under ground fire, the fight is drone vs dug-in targets.
    let targetCount = 2;
    if (plays >= 2) {
        targetCount = 3;
    }
    for (let i = 0; i < targetCount; i++) {
        spawnTarget(px, pz, playerH, 800, 1100);
    }
}
```
<!-- /source -->

</details>

### Infantry Sandbox

- A practice range for every soldier weapon: unarmed transports inside rifle range, riflemen dug in at the edge of it, and a helicopter circling at Stinger range.
- The player soldier carries `"ak,stinger,fpv-drone,phone"`; the round is won by clearing the range.

Raw file: [`src/InfantrySandbox.js`](examples/src/InfantrySandbox.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/InfantrySandbox.js -->
```js
// ============================================
// Infantry Sandbox — every soldier weapon, targets for each of them
// Player: infantry carrying the rifle, Stinger, FPV controller and phone. Enemies: unarmed transports parked
// inside rifle range for the guns, riflemen dug in at the edge of it, and a
// helicopter circling out at Stinger range. Nothing on the ground advances on
// you. Win by clearing them all; there is no reward (a practice range).
// Reached from the custom mission popup's "All Weapons" button.
// ============================================

const TEAM_PLAYER = 1;
const TEAM_ENEMY = 2;

// Target vehicles — unarmed transports
const vehiclePool = ["humvee", "apc-2", "apc", "toyota-pickup"];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    const maps = ["Mostar", "Donetsk"];
    await mission.loadMap(maps[Math.floor(Math.random() * maps.length)]);
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// Same open-ground picker as the Drone Strike mission, with a per-call
// exclusion radius.
const usedSpots = [];

function farFromUsedSpots(x, z, radius) {
    for (const s of usedSpots) {
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < radius * radius) {
            return false;
        }
    }
    return true;
}

function pickGroundSpot(px, pz, playerH, minDist, maxDist, separation) {
    // The player's own start is proven dry land, so cap the waterline there.
    const waterH = Math.min(mission.getWaterHeight(), playerH - 1);
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
        const t = Math.min(1, tryIdx / 10);
        const lo = minDist * (1 - t) + 600 * t;
        const hi = maxDist * (1 - t) + 700 * t;
        const dist = lo + Math.random() * (hi - lo);
        const a = Math.random() * Math.PI * 2;
        const x = px + Math.cos(a) * dist;
        const z = pz + Math.sin(a) * dist;
        if (!farFromUsedSpots(x, z, separation)) { continue; }
        const y = mission.getTerrainHeight(x, z);
        const open = mission.getSurfaceHeight(x, z) - y < 1;
        if (open && y > waterH + 0.5 && Math.abs(y - playerH) < 30) {
            const spot = { x: x, y: y, z: z };
            usedSpots.push(spot);
            return spot;
        }
    }
    // Every try rejected (rough terrain): fall back to bare terrain at the
    // near ring — a clumsy spot beats spawning nothing.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

// A parked, unarmed vehicle: something to shoot every gun at without being
// shot back.
function spawnVehicleTarget(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const vehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];
    const u = mission.spawnUnit(vehicle, spot.x, spot.y, spot.z, randomRange(0, 360), TEAM_ENEMY, false, 1.0, 1.0);
    mission.setUnitHoldPosition(u, true);
}

// A rifleman who holds his spot and only engages what comes into rifle range.
function spawnRifleman(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const u = mission.spawnUnit("soldier", spot.x, spot.y, spot.z, randomRange(0, 360), TEAM_ENEMY, false, 1.0, 1.0, "ak");
    mission.setUnitHoldPosition(u, true);
}

// A helicopter out at Stinger range, well above the ground fight.
function spawnHelicopter(px, pz, playerH, dist, height) {
    const a = Math.random() * Math.PI * 2;
    const x = px + Math.cos(a) * dist;
    const z = pz + Math.sin(a) * dist;
    const y = Math.max(mission.getTerrainHeight(x, z), playerH) + height;
    const rotY = (Math.atan2(px - x, pz - z) * 180 / Math.PI + 360) % 360;
    mission.spawnUnit("mi-24", x, y, z, rotY, TEAM_ENEMY, false, 1.0, 1.0);
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You, with the whole weapon list: rifle first, the rest in hotbar order.
    mission.spawnUnit("soldier", px, playerH, pz, 0, TEAM_PLAYER, true, 1.0, 1.0, "ak,stinger,fpv-drone,phone");

    for (let i = 0; i < 3; i++) {
        spawnVehicleTarget(px, pz, playerH, 120, 300);
    }
    for (let i = 0; i < 2; i++) {
        spawnRifleman(px, pz, playerH, 300, 380);
    }
    spawnHelicopter(px, pz, playerH, 1500, 150);
}
```
<!-- /source -->

</details>

---

## Mission mode missions

The scripts behind the cards of the game's Mission mode, unchanged. One script
often serves several cards. Before a round the game adds two constants to the
end of the script, and the script picks its scene, hour, weather and enemy
numbers from them:

- `MISSION_STAGE`: which card of the script is being played.
- `MISSION_ROUND`: which of the five repetitions with the chosen weapon, 1 to 5.

| Card | Script | `MISSION_STAGE` |
|------|--------|-----------------|
| vs Fighter Jet | `MissionMode_AntiAir_Duel` | 1 |
| vs Fighter Jet 2 | `MissionMode_AntiAir_Duel` | 2 |
| Drone Raid 1 | `MissionMode_AntiAir_DroneRaid` | 1 |
| Drone Crossing | `MissionMode_AntiAir_DroneRaid` | 2 |
| Convoy Escort | `MissionMode_AntiAir_DroneRaid` | 3 |
| 1v1 Dogfight | `MissionMode_Aircraft_Intercept` | 1 |
| 2v2 BVR | `MissionMode_Aircraft_Intercept` | 2 |
| Close Air Support | `MissionMode_Aircraft_CAS` | 2 |
| Convoy Strike | `MissionMode_Aircraft_CAS` | 3 |
| Troops in Contact | `MissionMode_Aircraft_TroopsInContact` | 2 |
| Urban Combat | `MissionMode_Aircraft_TroopsInContact` | 3 |
| Tank vs Tank | `MissionMode_Ground_Armor` | 1 |
| Ridge Defense | `MissionMode_Ground_Armor` | 2 |
| Main Battle Tanks | `MissionMode_Ground_Armor` | 3 |
| Conquest | `MissionMode_Ground_Conquest` | 1 |
| Firefight | `MissionMode_Infantry_Firefight` | 1 |
| FPV Drone Attack | `MissionMode_Infantry_FPV` | 1 |
| Shahed Strike | `MissionMode_Drone_ShahedStrike` | 1 |

Pasted into the Mission Editor, a script finds neither constant and plays its
first scene in round 1. To see another, add the two lines yourself:

```js
const MISSION_STAGE = 2;
const MISSION_ROUND = 3;
```

A pasted script runs as a custom mission. It pays no gold or experience, gives
no clear bonus and does not move Mission mode progress, and the player's unit
is their own instead of the one picked on the card.

### vs Fighter Jet

- Cards: vs Fighter Jet, vs Fighter Jet 2. Map: Island1.
- An air defence site against one attack aircraft: the player's gun truck, one more gun and two parked vehicles. `setUnitMount` puts a gun on a vehicle of the site.
- `units.attackInTurn(boss, [parked, guns])` sends the jet at the site's other vehicles first and at the player last, and `units.setBoss` gives it the boss bar.
- The site's other guns fire with `units.setDeliberateMiss`: they light the sky with tracers and leave the kill to the player.
- `setPlayerStartLook` turns the player towards the incoming jet; the blue and the red camp each have their own site and their own jets.

Raw file: [`src/MissionMode_AntiAir_Duel.js`](examples/src/MissionMode_AntiAir_Duel.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_AntiAir_Duel.js -->
```js
// MissionFormatVersion: 1
// Description: Island air defence site against one boss attack aircraft.
// The player's gun truck is one of an air defence site on the island's ground start: one more gun and two
// parked vehicles stand round it, and a single attack aircraft works the site over, pass after pass.
// The jet works through the site's vehicles and gun first; the truck is its target only once nothing else
// stands. Shooting it down wins, losing the truck loses. Not one against one: several guns on the ground
// against the one jet, the fight already on in
// the first second, its bombs falling round the gun more often than on it,
// and all of it at dusk or dawn so the tracers show. All coordinates are absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The map's ground start (Island1 `Player ground spawn point`), authored height.
const PLAYER = { x: -682.02, y: 340.34, z: 1618.79 };
// The site is the player's own camp's (Common.js playerCamp): a blue player's truck (Phalanx, M163, Gepard)
// stands among US and German hardware, a red player's (Pantsir, Shilka) among Soviet, and the jet is the other
// camp's (ROUNDS).
// guns = the site's other gun, metres east and north of the truck: a HEMTT carrying the Smash 30 mm (mount =
// the gun mount it takes in place of its own) or a ZU-23-2. It fires on the jet but lays
// every burst off it (units.setDeliberateMiss): its tracers show where the jet is, the kill is the player's.
// parked = what the jet comes for first: the site's two vehicles that are no air defence.
const SITES = {
    blue: {
        guns: [
            { id: "hemtt", mount: "smash-30mm", east: -60, north: 40 }
        ],
        parked: [
            { id: "humvee", east: 50, north: 75 },
            { id: "humvee", east: -85, north: -50 }
        ]
    },
    red: {
        guns: [
            { id: "zu-23-2-landed", east: -60, north: 40 }
        ],
        parked: [
            { id: "apc-2", east: 50, north: 75 },
            { id: "apc-2", east: -85, north: -50 }
        ]
    }
};
// The jet is in the middle of a pass when the round opens: this far out, already coming in.
const OPENING_DISTANCE = 1700;
// The boss per repetition (1..5): blue = the jet a blue player meets (a red one), red = the jet a red player
// meets (a blue one), axis = compass bearing from the truck to where it comes from, height m above the truck,
// hp = hit point multiplier (the attack jets have 5 of their own, the fighters 2; the truck has 60):
// 50, 100, 150, 200, 250, one more of the boss bar's 50 point segments each round. The jet flies every run straight at its target, and a Phalanx held on its lead (bot)
// shoots it down on its first pass in any round: 9 s into round 1, 13 s into round 5.
// The slow attack jet first, then fighters from the oldest to the newest. Dusk and dawn only.
const ROUNDS = [
    { blue: { id: "su-25", hp: 10 }, red: { id: "a-10", hp: 10 }, axis: 0, height: 300, hour: 13, minute: 0, weather: "Cloudy 1" },
    { blue: { id: "j-8", hp: 50 }, red: { id: "f-4-phantom", hp: 50 }, axis: 90, height: 350, hour: 10, minute: 0, weather: "Cloudy 0" },
    { blue: { id: "mig-29", hp: 75 }, red: { id: "f-16", hp: 75 }, axis: 200, height: 350, hour: 15, minute: 0, weather: "Cloudy 2" },
    { blue: { id: "su-30mkk", hp: 100 }, red: { id: "f-15", hp: 100 }, axis: 300, height: 350, hour: 18, minute: 20, weather: "Cloudy 1" },
    { blue: { id: "su-57", hp: 125 }, red: { id: "f-35a", hp: 125 }, axis: 45, height: 400, hour: 11, minute: 30, weather: "Clear Sky" }
];

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

// Where the round's boss appears.
function bossEntry(round) {
    const away = round.axis * Math.PI / 180;
    return { x: PLAYER.x + Math.sin(away) * OPENING_DISTANCE, y: PLAYER.y + round.height, z: PLAYER.z + Math.cos(away) * OPENING_DISTANCE };
}

async function Init() {
    const round = ROUNDS[missionRound() - 1];
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setRevealAllEnemies(true);
    // A fixed summer day: the hour gives the same light whatever the device's date (on Island1 the sun rises at 6 and sets at 18).
    mission.setDate(6, 21);
    mission.setSunTime(round.hour, round.minute);
    mission.setWeather(round.weather);
    await mission.loadMap("Island1");
    // The truck and its gunner's view start facing the boss.
    const entry = bossEntry(round);
    mission.setPlayerStartPosition("Ground", PLAYER.x, PLAYER.y, PLAYER.z, round.axis);
    mission.setPlayerStartLook(entry.x, entry.y, entry.z);
}

// A site vehicle on the ground at its offset from the truck.
function spawnAtSite(spot, heading) {
    const x = PLAYER.x + spot.east;
    const z = PLAYER.z + spot.north;
    const u = mission.spawnUnit(spot.id, x, mission.getTerrainHeight(x, z), z, heading, TEAM_ALLY, false, 1, 1);
    if (!u) {
        throw new Error("Site unit did not spawn: " + spot.id);
    }
    if (spot.mount && !mission.setUnitMount(u, spot.mount)) {
        throw new Error("Site unit did not take its mount: " + spot.id + " + " + spot.mount);
    }
    mission.setUnitHoldPosition(u, true);
    return u;
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const round = ROUNDS[missionRound() - 1];
    const camp = playerCamp();
    const site = campPick(camp, SITES.blue, SITES.red);
    const jet = campPick(camp, round.blue, round.red);
    const guns = [];
    for (const gun of site.guns) {
        const u = spawnAtSite(gun, round.axis);
        if (!units.setDeliberateMiss(u, true)) {
            throw new Error("Site gun has no gunner: " + gun.id);
        }
        guns.push(u);
    }
    const parked = [];
    for (const spot of site.parked) {
        parked.push(spawnAtSite(spot, round.axis + 90));
    }

    const entry = bossEntry(round);
    const boss = mission.spawnUnit(jet.id, entry.x, entry.y, entry.z, round.axis + 180, TEAM_ENEMY, false, jet.hp, 1, "", LOADOUT.AIR_TO_GROUND);
    if (!boss) {
        throw new Error("Boss did not spawn: " + jet.id);
    }
    // the boss bar: its hit points against the player's
    units.setBoss(boss);
    // the boss cycle: every pass laid out against the terrain, turning back tight
    let passScale = 1;
    if (typeof MISSION_STAGE !== "undefined" && MISSION_STAGE === 2) {
        passScale = 0.78;
    }
    units.setAggressive(boss, true, passScale);

    // Pass by pass the boss goes for the next standing unit of the site: the parked vehicles in turn, then the
    // site's gun, and the player's truck (the one enemy left to it) only once none of those stands. The passes
    // are the AI's own: it moves on each time it breaks off an attack.
    units.attackInTurn(boss, [parked, guns]);

    const test = { ready: true, done: false, passed: false, log: "",
        start: function () { units.kill(boss); },
        inspect: function () { return { round: missionRound(), boss: units.get(boss) }; }
    };
    globalThis.__gameTest = test;
}
```
<!-- /source -->

</details>

### Drone Raid, Drone Crossing, Convoy Escort

- Cards: Drone Raid 1 (stage 1), Drone Crossing (stage 2), Convoy Escort (stage 3). Map: Donetsk.
- Defend a factory, intercept a crossing, or escort a road convoy. `SITES` holds the three scenes with absolute coordinates.
- The raids are [`units.runWaves`](#waves-1) calls; kamikaze drones are aimed with `units.attackPosition` and `units.attackUnit`; the convoy drives a `setUnitPath` route and `units.onPathDistance` reports how far it has come.
- The win condition is `Manual`: the script calls `mission.win()` and `mission.fail()` itself and shows the state with `missionObjective`.
- At 30,000 characters this is the longest script in the game, so the code panel opens it read-only.

Raw file: [`src/MissionMode_AntiAir_DroneRaid.js`](examples/src/MissionMode_AntiAir_DroneRaid.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_AntiAir_DroneRaid.js -->
```js
// MissionFormatVersion: 1
// Description: Defend the factory, intercept a crossing or escort the road convoy.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The factory gun faces the open southern apron. The guard's tracers help players
// without radar find the column. The observation post is used by the picket test.
const SITES = {
    1: { name: "Drone Raid 1", px: 2428.5, py: 27.4, pz: 3987.8, cruiseY: 158.7,
        ax: 2452.8, ay: 29.5, az: 4098.5, x: 2435.3, y: 34.5, z: 4137.0, sx: 122.1, sy: 13.5, sz: 310.5, ry: 103.84,
        guard: [{ id: "shilka", ahead: 30, right: -20, gunner: true }, { id: "kamaz", ahead: 34, right: 16 },
            { id: "kamaz", ahead: 46, right: 24 }] },
    5: { name: "Observation post", px: 4714.6, py: 3.7, pz: 1068.8, cruiseY: 133.0,
        ax: 4804.8, ay: 12.9, az: 1113.9, x: 4783.26, y: 16.32, z: 1115.12, sx: 46.38, sy: 29, sz: 14.32, ry: 188 }
};
// Each approach has one column: the first `distance` m from the attacked point,
// every next one `gap` m further back (about 8 s apart at the Shahed's dive speed), with lateral offsets only at the observation post,
// so they arrive one at a time.
const RAID = { distance: 1200, gap: 370, side: 60 };
// Rifle pickets under an approach: this far out from the attacked point, this many riflemen each.
const PICKETS = { distances: [700, 1400], count: 3 };
// Daylight over the open fields of the first two stages keeps their opening silhouettes visible.
const FIELD_SKIES = [{ hour: 12, minute: 0, weather: "Clear Sky" }, { hour: 14, minute: 0, weather: "Cloudy 0" },
    { hour: 11, minute: 30, weather: "Cloudy 1" }, { hour: 15, minute: 0, weather: "Clear Sky" }, { hour: 13, minute: 0, weather: "Cloudy 0" }];
// Stage 2: every wave crosses the field ahead of the gun from its west edge to its east one, `gap` m between
// the drones of a wave (about 8 s at the Shahed's 40 m/s cruise). rounds = drones per wave, per repetition.
const CROSSING = { x: 6750, y: 18.82, z: 7450, courseZ: 7810, west: 6330, east: 7170, cruiseY: 145, gap: 330,
    rounds: [[2, 2], [2, 2], [2, 3], [3, 2], [3, 3]],
    guard: [{ id: "shilka", ahead: 40, right: 14, gunner: true }, { id: "kamaz", ahead: 34, right: -16 }] };
// The other stages' time and weather: stage N's repetition R uses entry (N + R - 1) mod 5, so no two
// repetitions of a stage and no two stages' first repetitions look alike.
const SKIES = [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 16, minute: 0, weather: "Cloudy 2" }, { hour: 18, minute: 20, weather: "Cloudy 1" },
    { hour: 10, minute: 0, weather: "Cloudy 0" }, { hour: 14, minute: 30, weather: "Clear Sky" }];
// Bearings from the defended building. Keep the first column off the gun's
// vertical axis. Introduce the second approach between waves before combining them.
const RAIDS = {
    1: [
        [[{ axis: 175, shahed: 3 }]],
        [[{ axis: 165, shahed: 4 }]],
        [[{ axis: 175, shahed: 3 }], [{ axis: 200, shahed: 2 }]],
        [[{ axis: 200, shahed: 3 }], [{ axis: 165, shahed: 3 }]],
        [[{ axis: 165, shahed: 3 }], [{ axis: 165, shahed: 2 }, { axis: 200, shahed: 2 }]]
    ],
    5: [
        [[{ axis: 274, shahed: 4 }], [{ axis: 274, shahed: 3, lancet: 2 }], [{ axis: 274, shahed: 5 }]],
        [[{ axis: 15, shahed: 4 }], [{ axis: 15, shahed: 3, lancet: 2 }], [{ axis: 274, shahed: 4 }], [{ axis: 15, lancet: 2 }]],
        [[{ axis: 274, shahed: 4 }], [{ axis: 315, shahed: 3 }, { axis: 274, lancet: 2 }], [{ axis: 274, shahed: 3 }, { axis: 15, shahed: 2 }], [{ axis: 315, lancet: 2 }]],
        [[{ axis: 315, shahed: 4 }], [{ axis: 15, shahed: 3, lancet: 2 }], [{ axis: 315, shahed: 3 }, { axis: 274, shahed: 2 }], [{ axis: 15, shahed: 2 }, { axis: 315, lancet: 1 }]],
        [[{ axis: 274, shahed: 4 }], [{ axis: 15, shahed: 3 }, { axis: 274, lancet: 2 }], [{ axis: 315, shahed: 3 }, { axis: 15, shahed: 2 }], [{ axis: 274, shahed: 3 }, { axis: 15, lancet: 2 }]]
    ]
};
// Stage 3: a convoy drives the road south-east from the player's spawn and Lancets chase it.
// ROUTE is the right-hand outer lane of the Highway 16 road (Road Constructor splines, lane centre
// 5.25 m right of the road's centre line), 3.2 km.
const PURSUIT = {
    name: "Road convoy", px: 1704.6, py: 50.7, pz: 7968.7, bearing: 139,
    lancetSpawn: { x: 1384.6, y: 168.7, z: 8340.3 },
    // a wave's column starts this high over the road (spawnDrones puts a Lancet 40 m under it: 78 m up)
    height: 118,
    // convoy vehicles ahead of the player, metres along the route
    convoy: [{ id: "kamaz", at: 30 }, { id: "kamaz", at: 55 }, { id: "kamaz", at: 80 }, { id: "kamaz", at: 105 }],
    // per repetition (1..5): a wave starts when the convoy has driven `at` m. Its Lancets chase from behind
    // (the first wave from the marker behind the start) unless `from` says a flank or ahead down the road
    rounds: [
        [{ at: 0, lancet: 2 }, { at: 350, lancet: 3 }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 3 }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 3, from: "right" }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 4, from: "left" }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 4, from: "ahead" }]
    ],
    // a flank wave starts this far off the road beside the convoy, a wave from ahead this far down the road
    flank: 900,
    ahead: 1200,
    // metres between the Lancets of a wave chasing the convoy (they close in on a moving target at about
    // 22 m/s: one every 21 s)
    gap: 470,
    losses: 2,
    // Time and weather per repetition (1..5): the sun stands behind or high above the gunner's view of
    // that repetition's waves (east in the morning for the chase from the north-west, south-west or
    // overhead once waves come from the left and ahead), so the drones and the convoy are lit, not
    // black shapes against a low sun.
    skies: [{ hour: 10, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 30, weather: "Cloudy 2" }, { hour: 18, minute: 20, weather: "Cloudy 2" },
        { hour: 15, minute: 0, weather: "Cloudy 1" }, { hour: 12, minute: 30, weather: "Cloudy 0" }]
};
const ROUTE = [[1700.3, 48.1, 7963.9], [1722.2, 47.5, 7943.7], [1739.4, 47.3, 7926.0], [1765.1, 46.3, 7895.4], [1790.8, 45.2, 7864.9], [1807.8, 44.9, 7845.9],
    [1835.6, 44.0, 7821.2], [1863.4, 42.5, 7796.5], [1891.1, 40.9, 7771.8], [1918.9, 40.1, 7747.0], [1946.6, 37.9, 7722.3], [1974.4, 36.1, 7697.6],
    [2002.1, 34.7, 7672.9], [2012.4, 34.1, 7662.6], [2021.8, 33.7, 7651.4], [2026.0, 33.3, 7644.1], [2026.5, 33.1, 7640.5], [2022.5, 32.8, 7620.9],
    [2015.5, 31.6, 7597.4], [2006.3, 30.0, 7571.5], [1997.0, 29.0, 7545.6], [1986.6, 28.4, 7513.9], [1976.1, 26.8, 7482.3], [1965.6, 26.0, 7450.6],
    [1953.7, 25.1, 7416.3], [1941.7, 24.7, 7382.1], [1929.8, 24.5, 7347.9], [1917.8, 24.6, 7313.6], [1906.7, 25.4, 7280.4], [1895.6, 25.9, 7247.2],
    [1884.5, 26.7, 7214.0], [1873.4, 28.3, 7180.8], [1862.3, 29.0, 7147.6], [1851.1, 29.8, 7114.4], [1840.0, 31.0, 7081.2], [1832.2, 31.3, 7055.6],
    [1824.4, 31.7, 7030.0], [1816.5, 32.3, 7004.4], [1809.7, 32.5, 6974.5], [1806.9, 32.8, 6949.7], [1804.1, 32.9, 6924.8], [1798.8, 33.0, 6890.1],
    [1793.5, 33.1, 6855.4], [1788.1, 33.2, 6820.7], [1787.1, 33.2, 6805.4], [1787.3, 33.1, 6794.5], [1790.4, 32.8, 6783.4], [1795.7, 32.4, 6773.4],
    [1805.8, 32.2, 6760.9], [1816.5, 31.5, 6749.9], [1835.0, 29.7, 6733.1], [1853.6, 28.6, 6716.3], [1881.6, 26.8, 6689.5], [1909.7, 25.1, 6662.8],
    [1937.7, 23.3, 6636.0], [1965.8, 21.9, 6609.2], [1994.4, 20.6, 6582.8], [2023.0, 18.9, 6556.4], [2051.6, 18.4, 6530.1], [2080.2, 17.6, 6503.7],
    [2108.8, 16.8, 6477.3], [2137.4, 16.6, 6450.9], [2166.0, 16.3, 6424.5], [2194.6, 16.1, 6398.2], [2223.2, 15.9, 6371.8], [2251.8, 15.5, 6345.4],
    [2280.4, 15.3, 6319.0], [2309.0, 14.6, 6292.6], [2337.6, 14.0, 6266.3], [2366.2, 13.6, 6239.9], [2394.8, 12.8, 6213.5], [2423.4, 12.2, 6187.1],
    [2452.0, 12.1, 6160.7], [2480.6, 11.9, 6134.3], [2508.4, 11.9, 6109.2], [2536.3, 12.0, 6084.1], [2564.2, 12.2, 6059.0], [2592.1, 12.3, 6033.9],
    [2620.0, 12.6, 6008.8], [2647.9, 12.7, 5983.7], [2671.8, 12.6, 5961.7], [2695.7, 12.4, 5939.6], [2720.9, 12.3, 5918.7], [2746.1, 11.6, 5897.8],
    [2763.4, 11.2, 5886.5], [2786.6, 10.5, 5875.2], [2801.9, 9.7, 5870.6], [2822.1, 8.9, 5867.5], [2837.6, 8.2, 5866.6], [2853.1, 7.9, 5867.2],
    [2880.5, 6.6, 5870.4], [2907.9, 5.0, 5873.7], [2927.5, 4.6, 5875.3], [2941.9, 3.9, 5875.0], [2961.1, 3.3, 5872.3], [2984.6, 2.4, 5865.7],
    [3007.8, 1.6, 5857.0], [3031.1, 0.3, 5848.4], [3053.1, -0.3, 5838.0], [3068.9, -1.1, 5827.0], [3079.7, -1.4, 5817.3], [3089.2, -1.9, 5806.6],
    [3094.7, -1.9, 5798.7], [3101.7, -2.3, 5786.1], [3110.3, -2.4, 5765.5], [3118.8, -2.6, 5744.9], [3131.1, -3.0, 5712.1], [3143.4, -3.2, 5679.4],
    [3155.8, -3.0, 5646.7]];

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        // Old Factory Yard launches use the merged Drone Raid 1.
        if (MISSION_STAGE === 4) {
            return 1;
        }
        return Math.min(Math.max(MISSION_STAGE, 1), 5);
    }
    return 1;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

function siteWaves() {
    return RAIDS[stageNumber()][missionRound() - 1];
}

// The point `distance` m out from the attacked point on a group's approach, at the cruise height.
function approachPoint(site, group, distance) {
    const away = group.axis * Math.PI / 180;
    return { x: site.ax + Math.sin(away) * distance, y: site.cruiseY, z: site.az + Math.cos(away) * distance };
}

// Where a site's first drone appears.
function raidEntry(site) {
    return approachPoint(site, siteWaves()[0][0], RAID.distance);
}

// Bearing from the player start to the raid entry: the player starts facing the first wave.
function raidBearing(site) {
    const entry = raidEntry(site);
    return Math.atan2(entry.x - site.px, entry.z - site.pz) * 180 / Math.PI;
}

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    // No enemy is shown that the player's own sensors don't see: without a radar the drones are
    // found by eye and by the allied pickets' tracers.
    mission.setRevealAllEnemies(false);
    let sky = SKIES[(stageNumber() + missionRound() - 1) % SKIES.length];
    if (stageNumber() <= 2) {
        sky = FIELD_SKIES[missionRound() - 1];
    }
    if (stageNumber() === 3) {
        sky = PURSUIT.skies[missionRound() - 1];
    }
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    // Init runs before the terrain loads; use the authored ground height here. The gunner's view
    // starts on where the drones come from (the convoy drives away from them).
    if (stageNumber() === 2) {
        mission.setPlayerStartPosition("Ground", CROSSING.x, CROSSING.y, CROSSING.z, crossingBearing());
        mission.setPlayerStartLook(crossingEntry(), CROSSING.cruiseY, CROSSING.courseZ);
    } else if (stageNumber() === 3) {
        mission.setPlayerStartPosition("Ground", PURSUIT.px, PURSUIT.py, PURSUIT.pz, PURSUIT.bearing);
        mission.setPlayerStartLook(PURSUIT.lancetSpawn.x, PURSUIT.lancetSpawn.y, PURSUIT.lancetSpawn.z);
    } else {
        const site = SITES[stageNumber()];
        const entry = raidEntry(site);
        mission.setPlayerStartPosition("Ground", site.px, site.py, site.pz, raidBearing(site));
        mission.setPlayerStartLook(entry.x, entry.y, entry.z);
    }
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 2) {
        spawnCrossing();
    } else if (stageNumber() === 3) {
        spawnPursuit();
    } else {
        spawnSiteDefence(SITES[stageNumber()], siteWaves());
    }
}

// Drones of one wave in a column on the line from `aim` towards `from`: the first `distance` m out at height `y`, every
// next one `gap` m further back (RAID). Shaheds and Lancets with an aim point dive at it; without one they hunt ground
// targets on their own.
function spawnDrones(from, y, distance, gap, aim, wave, waveIndex, straight) {
    const out = [];
    const away = Math.atan2(from.x - aim.x, from.z - aim.z);
    const dx = Math.sin(away), dz = Math.cos(away);
    // alternate waves come in a little to either side
    const shift = (waveIndex % 2) * 160 - 80;
    const drones = [];
    for (let i = 0; i < (wave.shahed || 0); i++) {
        drones.push({ id: "shahed-136", altitude: 0 });
    }
    for (let i = 0; i < (wave.lancet || 0); i++) {
        drones.push({ id: "lancet-3", altitude: -40 });
    }
    for (let i = 0; i < drones.length; i++) {
        const along = distance + i * gap;
        let lateral = shift - RAID.side;
        if (i % 2 === 1) {
            lateral = shift + RAID.side;
        }
        if (straight) {
            lateral = 0;
        }
        const x = aim.x + dx * along + dz * lateral;
        const z = aim.z + dz * along - dx * lateral;
        const h = Math.max(y + drones[i].altitude, mission.getTerrainHeight(x, z) + 60);
        const heading = Math.atan2(aim.x - x, aim.z - z) * 180 / Math.PI;
        const u = mission.spawnUnit(drones[i].id, x, h, z, heading, TEAM_ENEMY, false, 1, 1);
        if (!u) {
            throw new Error("Drone did not spawn: " + drones[i].id);
        }
        if (aim.y !== undefined && !units.attackPosition(u, aim.x, aim.y, aim.z)) {
            throw new Error("Drone cannot accept the objective: " + drones[i].id);
        }
        out.push(u);
    }
    return out;
}

function makeTest(inspect, onStart) {
    const test = { ready: true, done: false, passed: false, log: "", autoIntercept: false,
        start: function () {
            test.autoIntercept = true;
            onStart();
        },
        inspect: inspect
    };
    globalThis.__gameTest = test;
    return test;
}

function spawnSiteDefence(site, waves) {
    const state = { wave: -1, cleared: 0, drones: [], hits: 0, spawnedAt: 0, finished: false, credited: {} };
    if (site.guard) {
        spawnGuard(site.guard, site.px, site.pz, raidBearing(site));
    } else {
        spawnPickets(site, waves);
    }
    const factory = stageNumber() === 1;
    let hitLimit = 3;
    let firstDelay = 8;
    if (factory) {
        hitLimit = 2;
        firstDelay = 0;
    }
    let showWave;
    if (factory && waves.length > 1) {
        showWave = missionObjective();
    }

    // A sensor encloses the attacked building, 5 m out from every wall: a diving drone covers over a metre per
    // physics step and is counted only if a step starts with it inside the volume before it dies on the wall.
    // Only this wave's drones can damage it, once each; interceptions elsewhere cannot consume its health.
    const sensor = world.create("empty", { name: "Target impact volume", x: site.x, y: site.y, z: site.z, ry: site.ry,
        collider: "trigger", colliderSize: { x: site.sx + 10, y: site.sy + 10, z: site.sz + 10 } });
    world.onTrigger(sensor, function (e) {
        if (state.finished || !e.unit || state.credited[e.unit.h]) {
            return;
        }
        if (!state.drones.some(function (u) { return u && u.h === e.unit.h; })) {
            return;
        }
        state.credited[e.unit.h] = true;
        state.hits++;
        if (state.hits >= hitLimit) {
            finish(false);
        }
    });

    const test = makeTest(function () {
        return { site: site.name, wave: state.wave, cleared: state.cleared, hits: state.hits, finished: state.finished,
            drones: units.get(state.drones) };
    }, function () {
        if (state.wave >= 0) {
            units.killAll(state.drones, Math.max(0, state.spawnedAt + 3 - game.time()));
        }
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won && state.cleared === waves.length;
        test.log = site.name + " won=" + won + " hits=" + state.hits + " cleared=" + state.cleared;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    // Leave half a second for the last physics contacts before resolving the wave.
    units.runWaves({ count: waves.length, first: firstDelay, next: 8, settle: 0.5 }, function (index) {
        if (showWave) {
            showWave(null, (index + 1) + " / " + waves.length);
        }
        state.wave = index;
        state.spawnedAt = game.time();
        state.drones = [];
        for (const group of waves[index]) {
            state.drones = state.drones.concat(spawnDrones(approachPoint(site, group, RAID.distance), site.cruiseY, RAID.distance, RAID.gap,
                { x: site.ax, y: site.ay, z: site.az }, group, index, factory));
        }
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {
        state.cleared++;
        state.wave = -1;
    }, function () {
        finish(true);
    });
}

// Where a crossing wave's first drone appears: 280 m short of the field's west edge.
function crossingEntry() {
    return CROSSING.west - 280;
}

// Bearing from the crossing gun to there: the player starts facing it.
function crossingBearing() {
    return Math.atan2(crossingEntry() - CROSSING.x, CROSSING.courseZ - CROSSING.z) * 180 / Math.PI;
}

function spawnCrossing() {
    const groups = CROSSING.rounds[missionRound() - 1];
    const total = groups[0] + groups[1];
    const goal = total - 1;
    const state = { wave: -1, drones: [], scored: 0, missed: 0, resolved: {}, finished: false };
    // The wave now crossing out of this round's waves.
    const showWave = missionObjective();
    showWave(null, "1 / " + groups.length);
    const test = makeTest(function () {
        return { site: "Drone Crossing", wave: state.wave, scored: state.scored, goal: goal, missed: state.missed,
            drones: units.get(state.drones), finished: state.finished };
    }, function () {
        units.killAll(state.drones, 3);
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won;
        test.log = "Drone Crossing " + state.scored + "/" + goal + " missed=" + state.missed;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    function resolve(u, missed) {
        if (state.finished || !u || state.resolved[u.h]) {
            return;
        }
        state.resolved[u.h] = true;
        if (missed) {
            state.missed++;
            if (total - state.missed < goal) {
                finish(false);
            }
        } else {
            state.scored++;
            if (state.scored === goal) {
                finish(true);
            }
        }
    }
    // The gun vehicle's tracers point out the course to a player without a search sensor.
    spawnGuard(CROSSING.guard, CROSSING.x, CROSSING.z, crossingBearing());
    // A drone that reaches the field's east edge is a miss, even if it subsequently crashes.
    const gate = world.create("empty", { name: "Field exit", x: CROSSING.east, y: CROSSING.cruiseY, z: CROSSING.courseZ,
        collider: "trigger", colliderSize: { x: 100, y: 360, z: 450 } });
    world.onTrigger(gate, function (e) {
        if (e.unit && units.alive(e.unit) && state.drones.some(function (u) { return u.h === e.unit.h; })) {
            resolve(e.unit, true);
        }
    });
    units.runWaves({ count: groups.length, first: 0, next: 3, settle: 0.5 }, function (i) {
        if (state.finished) {
            return [];
        }
        state.wave = i;
        showWave(null, (i + 1) + " / " + groups.length);
        const entry = crossingEntry();
        const aimX = CROSSING.east + 150;
        state.drones = spawnDrones({ x: entry, z: CROSSING.courseZ }, CROSSING.cruiseY, aimX - entry, CROSSING.gap,
            { x: aimX, y: mission.getTerrainHeight(aimX, CROSSING.courseZ), z: CROSSING.courseZ }, { shahed: groups[i] }, i, true);
        units.onDeath(state.drones, function (u) { resolve(u, false); });
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {}, function () { finish(state.scored >= goal); });
}

// Allied vehicles (a `guard` list) on the ground around the player's gun at px, pz, facing `bearing` like the player.
function spawnGuard(guard, px, pz, bearing) {
    const rad = bearing * Math.PI / 180;
    for (const vehicle of guard) {
        const x = px + Math.sin(rad) * vehicle.ahead + Math.cos(rad) * vehicle.right;
        const z = pz + Math.cos(rad) * vehicle.ahead - Math.sin(rad) * vehicle.right;
        const u = mission.spawnUnit(vehicle.id, x, mission.getTerrainHeight(x, z), z, bearing, TEAM_ALLY, false, 1, 1);
        if (!u) {
            throw new Error("Guard vehicle did not spawn: " + vehicle.id);
        }
        if (vehicle.gunner && !units.setDeliberateMiss(u, true)) {
            throw new Error("Guard gun did not initialize: " + vehicle.id);
        }
        mission.setUnitHoldPosition(u, true);
    }
}

// Riflemen at each picket spot (PICKETS) under every approach this round uses, 3 m apart across the approach
// line, facing out. Held to their spot they open up on whatever comes inside rifle range, which is every drone
// passing overhead. They miss on purpose: a drone runs in 30-45 m over the near picket straight down the
// riflemen's sights, and their fire brought down half a wave before it reached the player's gun.
function spawnPickets(site, waves) {
    const done = {};
    for (const wave of waves) {
        for (const group of wave) {
            const facing = group.axis;
            if (done[facing]) {
                continue;
            }
            done[facing] = true;
            const rad = facing * Math.PI / 180;
            for (const distance of PICKETS.distances) {
                const p = approachPoint(site, group, distance);
                for (let i = 0; i < PICKETS.count; i++) {
                    const offset = (i - (PICKETS.count - 1) / 2) * 3;
                    const x = p.x + Math.cos(rad) * offset;
                    const z = p.z - Math.sin(rad) * offset;
                    const u = mission.spawnUnit("soldier", x, mission.getTerrainHeight(x, z), z, facing, TEAM_ALLY, false, 1, 1, "ak");
                    if (!u || !units.setDeliberateMiss(u, true)) {
                        throw new Error("Picket soldier did not spawn");
                    }
                    mission.setUnitHoldPosition(u, true);
                }
            }
        }
    }
}

// Cumulative route length at each ROUTE point.
function routeLengths() {
    const out = [0];
    for (let i = 1; i < ROUTE.length; i++) {
        out.push(out[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][2] - ROUTE[i - 1][2]));
    }
    return out;
}

function spawnPursuit() {
    const lengths = routeLengths();
    const routeEnd = lengths[lengths.length - 1];
    const routeText = ROUTE.map(function (p) { return p[0] + "," + p[1] + "," + p[2]; }).join(";");
    // Point `distance` metres along the route, with the road heading there. Before the start the first
    // stretch of road runs on straight back, at the start's height.
    function along(distance) {
        if (distance < 0) {
            const from = ROUTE[0], to = ROUTE[1];
            const back = distance / lengths[1];
            return { x: from[0] + (to[0] - from[0]) * back, y: from[1], z: from[2] + (to[2] - from[2]) * back,
                heading: Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI };
        }
        let i = 1;
        while (i < ROUTE.length - 1 && lengths[i] < distance) {
            i++;
        }
        const a = ROUTE[i - 1], b = ROUTE[i];
        const t = Math.min(Math.max((distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), 0), 1);
        return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t,
            heading: Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI };
    }
    // Route distance of a position: the nearest route point's.
    function progressOf(p) {
        let best = 0, bestD = Infinity;
        for (let i = 0; i < ROUTE.length; i++) {
            const d = Math.hypot(ROUTE[i][0] - p.x, ROUTE[i][2] - p.z);
            if (d < bestD) {
                bestD = d;
                best = i;
            }
        }
        return lengths[best];
    }

    const convoy = [];
    for (const v of PURSUIT.convoy) {
        const p = along(v.at);
        const u = mission.spawnUnit(v.id, p.x, p.y + 1, p.z, p.heading, TEAM_ALLY, false, 1, 1);
        if (!u || !mission.setUnitPath(u, routeText)) {
            throw new Error("Convoy vehicle cannot take the road: " + v.id);
        }
        convoy.push(u);
    }

    const waves = PURSUIT.rounds[missionRound() - 1];
    const state = { wave: -1, launched: 0, cleared: 0, drones: [], lost: 0, spawnedAt: 0, finished: false,
        lead: convoy[convoy.length - 1] };
    // The convoy's way along the road now: its front vehicle's.
    function progressNow() {
        let progress = 0;
        for (const info of units.get(convoy)) {
            if (info.alive) {
                progress = Math.max(progress, progressOf(info.position));
            }
        }
        return progress;
    }
    function sendAtLead() {
        if (state.lead === null) {
            return;
        }
        for (const u of units.living(state.drones)) {
            units.attackUnit(u, state.lead);
        }
    }

    const test = makeTest(function () {
        return { site: PURSUIT.name, wave: state.wave, cleared: state.cleared, lost: state.lost, progress: Math.round(progressNow()), finished: state.finished,
            convoy: units.get(convoy), drones: units.get(state.drones) };
    }, function () {
        if (state.wave >= 0) {
            units.killAll(state.drones, Math.max(0, state.spawnedAt + 3 - game.time()));
        }
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won && state.cleared === waves.length;
        test.log = PURSUIT.name + " won=" + won + " lost=" + state.lost + " cleared=" + state.cleared;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    // The player's vehicle rides the same road while the player mans the gun.
    player.onUnit(function () {
        mission.setUnitPath(player.unit(), routeText);
    });
    // A vehicle lost: every Lancet goes for the lead vehicle, then the next one (the convoy is listed back to
    // front, the last one alive is the lead), so the convoy is picked off from the front one at a time and the
    // player's own vehicle at the back comes last.
    units.onDeath(convoy, function () {
        if (state.finished) {
            return;
        }
        const alive = units.alive(convoy);
        let lost = 0;
        let lead = null;
        for (let i = 0; i < convoy.length; i++) {
            if (alive[i]) {
                lead = convoy[i];
            } else {
                lost++;
            }
        }
        state.lost = lost;
        if (lead !== state.lead) {
            state.lead = lead;
            sendAtLead();
        }
        if (state.lost >= PURSUIT.losses) {
            finish(false);
        }
    });
    // The round is won with the last wave down: the convoy drives on without the player.
    function checkWon() {
        if (state.cleared === waves.length) {
            finish(true);
        }
    }
    // Next wave once the convoy is far enough along the road, the previous wave is gone and the round is 8
    // seconds old. The first one comes from the marker behind the start; later ones close in from 450 m behind
    // the convoy, from beside it or from down the road ahead of it.
    const run = units.runWaves({ count: waves.length, first: 8, next: 0, gated: true }, function (index) {
        const progress = progressNow();
        let origin = PURSUIT.lancetSpawn;
        const from = waves[index].from;
        if (from === "ahead") {
            const p = along(Math.min(progress + PURSUIT.ahead, routeEnd));
            origin = { x: p.x, y: p.y + PURSUIT.height, z: p.z };
        } else if (from === "left" || from === "right") {
            const p = along(Math.min(progress + 300, routeEnd));
            let side = (p.heading + 90) * Math.PI / 180;
            if (from === "left") {
                side = (p.heading - 90) * Math.PI / 180;
            }
            origin = { x: p.x + Math.sin(side) * PURSUIT.flank, y: p.y + PURSUIT.height, z: p.z + Math.cos(side) * PURSUIT.flank };
        } else if (index > 0) {
            const p = along(progress - 150 - 450);
            origin = { x: p.x, y: p.y + PURSUIT.height, z: p.z };
        }
        const ahead = along(progress);
        state.wave = index;
        state.launched = index + 1;
        state.spawnedAt = game.time();
        const distance = Math.hypot(origin.x - ahead.x, origin.z - ahead.z);
        state.drones = spawnDrones(origin, origin.y, distance, PURSUIT.gap, { x: ahead.x, z: ahead.z }, { lancet: waves[index].lancet }, index);
        sendAtLead();
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {
        state.cleared++;
        state.wave = -1;
        checkWon();
    });
    for (let i = 1; i < waves.length; i++) {
        units.onPathDistance(convoy, routeText, waves[i].at, function () {
            run.release(i);
        });
    }
}
```
<!-- /source -->

</details>

### Tank vs Tank, Ridge Defense, Main Battle Tanks

- Cards: Tank vs Tank (stage 1), Ridge Defense (stage 2), Main Battle Tanks (stage 3). Map: Donetsk.
- Stages 1 and 3 are fights for a control point (`spawnConquest`, `mission.startConquest`); stage 2 is decided by whether a convoy gets through, followed with `units.onPathDistance` and `player.onPathDistance`.
- Each of the five rounds changes where the player starts (`setPlayerStartPosition`, `movePlayer`), where the enemy comes from, how many they are, the hour and the weather.
- `setPlayerRespawn` and `units.respawnOnDeath` bring losses back, and `mission.startSpotting` limits what the vehicles see to clear lines of sight.

Raw file: [`src/MissionMode_Ground_Armor.js`](examples/src/MissionMode_Ground_Armor.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Ground_Armor.js -->
```js
// MissionFormatVersion: 1
// Description: Donetsk team skirmishes, convoy crossings and junction control.
// Each mission card plays one scene (MISSION_STAGE 1..3), and each repetition with the player's weapon (MISSION_ROUND 1..5)
// changes where the player stands, where the enemy comes from, how many they are, the hour and the weather.
// All coordinates are absolute; the player is put on the ground found under its start when the round begins.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
const RESPAWN = 3;

// Stage 1. Small, even teams. The player occupies the first slot on the allied side.
const SKIRMISH = [
    { area: "orchard", reverse: false, tickets: 500,
        allies: ["t-72", "t-72"], enemies: ["t-72", "t-72", "t-72"] },
    { area: "bend", reverse: true, tickets: 500,
        allies: ["m1-abrams", "t-72"], enemies: ["t-90a", "t-72", "t-72"] },
    { area: "fork", reverse: false, tickets: 600,
        allies: ["m1-abrams", "t-72", "t-72"], enemies: ["t-90a", "t-90a", "t-72", "t-72"] },
    { area: "boulevard", reverse: false, tickets: 700,
        allies: ["m1-abrams", "m1-abrams", "t-72"], enemies: ["t-90a", "t-90a", "t-72", "t-72"] },
    { area: "orchard", reverse: true, tickets: 800,
        allies: ["m1-abrams", "m1-abrams", "t-72", "t-72"], enemies: ["t-90a", "t-90a", "t-90a", "t-72", "t-72"] }
];

// Stage 2. Truck crossing: [from x, to x, first z, second z, third z]. Each encounter has two waves on separate
// lanes [vehicle, x, start z]. The holding line is on the far side of the crossing.
const RIDGE = [
    // Follow the northern edge of the orchard.
    { player: { x: -3655, z: 3120 }, crossing: [-3780, -3490, 3066, 3076, 3086], stop: 3030, waves: [
        [["bmp-1", -3660, 2825]],
        [["t-72", -3696, 2790]]
    ] },
    // From the village to the fields.
    { player: { x: 2090, z: 7140 }, crossing: [1930, 2220, 7200, 7184, 7169], stop: 7270, waves: [
        [["t-72", 2080, 7380]],
        [["bmp-1", 2010, 7370], ["t-72", 2160, 7420]]
    ] },
    // The trucks turn back towards town. The player looks south across their path.
    { player: { x: 3608, z: 3608 }, crossing: [3705, 3415, 3517, 3552, 3589], stop: 3490, waves: [
        [["bmp-1", 3560, 3360], ["t-72", 3610, 3390]],
        [["t-72", 3530, 3340], ["bmp-1", 3580, 3350]]
    ] },
    // The convoy crosses the rise above the bend.
    { player: { x: 3620, z: 3850 }, crossing: [3480, 3770, 3772, 3798, 3818], stop: 3730, waves: [
        [["t-72", 3570, 3580], ["bmp-1", 3640, 3580]],
        [["t-72", 3590, 3550], ["t-90a", 3680, 3540]]
    ] },
    // Looking back across the fork from the opposite rise.
    { player: { x: 2050, z: 7430 }, crossing: [1950, 2240, 7323, 7339, 7361], stop: 7290, waves: [
        [["t-72", 2090, 7160], ["t-72", 2220, 7130]],
        [["bmp-1", 2160, 7140], ["t-72", 2040, 7100], ["t-90a", 2250, 7090]]
    ] }
];

// Stage 3. Short battles for a street junction. The ally
// follows a different lane. The reserve responds when the player or lead ally reaches
// the intersection or the first defenders are gone.
const BLOCKS = [
    // Enter from the south, with the two teams' support arriving along the boulevard.
    { x: 1048, z: 3830, point: [1062, 3980],
        allies: [["t-72", 780, 4044, 1044, 3994]],
        defenders: [["t-72", 1084, 4077, 1064, 3998]],
        reserve: [["t-72", 1297, 3926, 1074, 3977]] },
    // The orchard opens into a field between the houses.
    { x: -3662, z: 2992, point: [-3670, 2840],
        allies: [["t-72", -3696, 3010, -3680, 2845]],
        defenders: [["t-72", -3732, 2650, -3688, 2820]],
        reserve: [["t-90a", -3570, 2660, -3650, 2830]] },
    // The side road joins after the player leaves the last houses.
    { x: 3436, z: 3543, point: [3590, 3550], joinAfter: 57,
        allies: [["t-72", 3586, 3740, 3600, 3566]],
        defenders: [["t-72", 3760, 3595, 3603, 3553], ["bmp-1", 3740, 3548, 3612, 3541]],
        reserve: [["t-90a", 3610, 3406, 3592, 3534]] },
    // Two groups converge at the fork. The reserve arrives from the village.
    { x: 1980, z: 7250, point: [2160, 7310],
        allies: [["t-72", 2000, 7320, 2140, 7310]],
        defenders: [["t-72", 2360, 7440, 2170, 7320], ["t-90a", 2390, 7360, 2185, 7310]],
        reserve: [["bmp-1", 2160, 7100, 2160, 7280]] },
    // Enter the western junction from the north while the two side groups converge.
    { x: 895, z: 4179, point: [865, 4025],
        allies: [["t-72", 1182, 3938, 891, 4012], ["bmp-1", 1080, 3978, 887, 4024]],
        defenders: [["t-90a", 847, 3881, 865, 4009], ["t-72", 705, 4084, 846, 4041]],
        reserve: [["t-72", 654, 4084, 854, 4031], ["bmp-1", 692, 4047, 863, 4013]] }
];

// time and weather per repetition
const SKIES = [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 0, weather: "Cloudy 0" }, { hour: 16, minute: 0, weather: "Cloudy 3" },
    { hour: 5, minute: 45, weather: "Cloudy 1" }, { hour: 14, minute: 0, weather: "Clear Sky" }];

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 1), 3);
    }
    return 1;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

function bearingTo(from, to) {
    return Math.atan2(to.x - from.x, to.z - from.z) * 180 / Math.PI;
}

// The player's start: position and hull bearing.
function playerStart() {
    const r = missionRound() - 1;
    if (stageNumber() === 2) {
        const ridge = RIDGE[r];
        const lead = ridge.waves[0][0];
        return { x: ridge.player.x, z: ridge.player.z, bearing: bearingTo(ridge.player, { x: lead[1], z: lead[2] }) };
    }
    const block = BLOCKS[r];
    return { x: block.x, z: block.z, bearing: bearingTo(block, { x: block.point[0], z: block.point[1] }) };
}

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(stageNumber() === 2);
    const sky = SKIES[missionRound() - 1];
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    if (stageNumber() === 1) {
        const r = SKIRMISH[missionRound() - 1];
        setConquestStart(donetskConquest(r.area, r.reverse));
        return;
    }
    // Init runs before the terrain loads: a height above any ground here, SpawnUnits sets the vehicle down.
    const p = playerStart();
    mission.setPlayerStartPosition("Ground", p.x, 80, p.z, p.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 1) {
        const r = SKIRMISH[missionRound() - 1];
        spawnConquest(donetskConquest(r.area, r.reverse), r.allies, r.enemies, r.tickets, 300, RESPAWN);
        return;
    }
    const p = playerStart();
    mission.movePlayer(p.x, mission.getTerrainHeight(p.x, p.z) + 0.3, p.z, p.bearing);
    if (stageNumber() === 2) {
        mission.setPlayerRespawn(RESPAWN);
        spawnRidge();
    } else {
        spawnBlock();
    }
}

// The lists above are written for a player on the anti-Russian side; a player in a Russian-only tank meets the
// other side's tanks in their place (Common.js armourUnit).
function spawn(id, x, z, heading, team) {
    id = armourUnit(id);
    const u = mission.spawnUnit(id, x, mission.getTerrainHeight(x, z) + 0.3, z, heading, team, false, 1, 1);
    if (!u) {
        throw new Error("Unit did not spawn: " + id);
    }
    return u;
}

function pathPoint(x, z) {
    return x + "," + mission.getTerrainHeight(x, z) + "," + z;
}

function park(lane, team) {
    const [id, x, z, toX, toZ] = lane;
    const heading = bearingTo({ x, z }, { x: toX, z: toZ });
    const unit = spawn(id, x, z, heading, team);
    mission.setUnitHoldPosition(unit, true);
    return unit;
}

function drive(unit, lane) {
    if (!units.alive(unit)) {
        return;
    }
    mission.setUnitHoldPosition(unit, false);
    if (!mission.setUnitPath(unit, pathPoint(lane[3], lane[4]))) {
        throw new Error("Street route failed");
    }
}

// Three trucks cross the player's view on separate tracks. Two must survive. The
// first heads out now, the others move when the player breaks the first attack.
// Clearing the ridge also secures any survivors still on the road.
function spawnRidge() {
    const ridge = RIDGE[missionRound() - 1];
    const waves = ridge.waves;
    const show = missionObjective();
    const trucks = [];
    const safe = new Set();
    let done = false;
    const [from, to, ...tracks] = ridge.crossing;
    const heading = Math.sign(to - from) * 90;
    for (const z of tracks) {
        const truck = spawn("kamaz", from, z, heading, TEAM_ALLY);
        mission.setUnitHoldPosition(truck, true);
        trucks.push({ unit: truck, z: z });
    }
    const convoy = trucks.map(function (t) { return t.unit; });
    function resolve(clear) {
        if (done) {
            return;
        }
        const possible = new Set(safe);
        for (const u of units.living(convoy)) {
            possible.add(u.h);
        }
        let rescued = safe.size;
        if (clear) {
            rescued = Math.min(2, possible.size);
        }
        show("Save trucks", "   " + rescued + " / 2");
        if (possible.size < 2) {
            done = true;
            mission.fail();
        } else if (clear || safe.size >= 2) {
            done = true;
            mission.win();
        }
    }
    function cross(t) {
        if (done || !units.alive(t.unit)) {
            return;
        }
        const route = pathPoint(from, t.z) + ";" + pathPoint(to, t.z);
        mission.setUnitHoldPosition(t.unit, false);
        if (!mission.setUnitPath(t.unit, route)) {
            throw new Error("Truck cannot cross");
        }
        units.onPathDistance([t.unit], route, Math.abs(to - from) - 18, function () {
            if (!done && units.alive(t.unit)) {
                safe.add(t.unit.h);
                resolve(false);
            }
        });
    }
    units.onDeath(convoy, function () { resolve(false); });
    resolve(false);
    cross(trucks[0]);
    units.runWaves({ count: waves.length, first: 0, next: 0, settle: 0.5 }, function (index) {
        const enemies = [];
        if (done) {
            return enemies;
        }
        for (const e of waves[index]) {
            let yaw = 0;
            if (e[2] > ridge.stop) {
                yaw = 180;
            }
            const u = spawn(e[0], e[1], e[2], yaw, TEAM_ENEMY);
            if (!mission.setUnitPath(u, pathPoint(e[1], ridge.stop))) {
                throw new Error("Cannot cross the ridge: " + e[0]);
            }
            units.setDeliberateMiss(u, true);
            enemies.push(u);
        }
        // Give the player a first look as each group comes over the ridge.
        setTimeout(function () {
            if (!done) {
                for (const u of units.living(enemies)) {
                    units.setDeliberateMiss(u, false);
                }
            }
        }, 6500);
        return enemies;
    }, function (index) {
        if (index === 0) {
            cross(trucks[1]);
            setTimeout(function () { cross(trucks[2]); }, 6000);
        }
    }, function () {
        resolve(true);
    });
}

function spawnBlock() {
    const block = BLOCKS[missionRound() - 1];
    const [x, z] = block.point;
    mission.startSpotting(x, z, 2000);
    mission.startConquest(x, z, 54, 400, 180, RESPAWN);
    const allies = block.allies.map(function (lane) { return park(lane, TEAM_ALLY); });
    const defenders = block.defenders.map(function (lane) { return park(lane, TEAM_ENEMY); });
    const reserve = block.reserve.map(function (lane) { return park(lane, TEAM_ENEMY); });
    for (const unit of allies.concat(defenders, reserve)) {
        units.respawnOnDeath(unit, RESPAWN);
    }
    let sent = false;
    function reinforce() {
        if (sent) {
            return;
        }
        sent = true;
        reserve.forEach(function (unit, i) { drive(unit, block.reserve[i]); });
    }
    units.onAllDead(defenders, reinforce);
    const street = pathPoint(block.x, block.z) + ";" + pathPoint(x, z);
    const distance = Math.hypot(block.x - x, block.z - z);
    function join() {
        allies.forEach(function (unit, i) { drive(unit, block.allies[i]); });
    }
    if (block.joinAfter) {
        player.onPathDistance(street, block.joinAfter, join);
    }
    player.onPathDistance(street, distance - 65, reinforce);
    // The ally can get there first, including when the player takes a side road.
    const route = block.allies[0];
    units.onPathDistance([allies[0]], pathPoint(route[1], route[2]) + ";" + pathPoint(x, z),
        Math.hypot(route[1] - x, route[2] - z) - 54, reinforce);
    if (!block.joinAfter) {
        join();
    }
    defenders.forEach(function (unit, i) { drive(unit, block.defenders[i]); });
}
```
<!-- /source -->

</details>

### Conquest

- Card: Conquest. Map: Donetsk.
- A whole five-round mission in 55 lines: `ROUNDS` lists the field, the side the player starts on, both line-ups and the tickets, and Common.js `donetskConquest` and `spawnConquest` do the rest.
- The road bend and the boulevard come back in later rounds from the other side with larger teams.

Raw file: [`src/MissionMode_Ground_Conquest.js`](examples/src/MissionMode_Ground_Conquest.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Ground_Conquest.js -->
```js
// MissionFormatVersion: 1
// Description: Donetsk conquest across the road bend, apartment gardens and factory boulevard.
// Revisit the bend and boulevard from the other side with larger teams.
const TEAM_ALLY = 1;
const TIME_LIMIT = 600;
const RESPAWN = 3;
const ROUNDS = [
    { area: "bend", reverse: false,
        allies: ["t-72", "t-72", "bmp-1", "bmp-1"], enemies: ["t-72", "t-72", "t-72", "bmp-1", "bmp-1"], tickets: 1000,
        hour: 11, minute: 0, weather: "Cloudy 1" },
    { area: "orchard", reverse: true,
        allies: ["m1-abrams", "t-72", "t-72", "bmp-1"], enemies: ["t-90a", "t-72", "t-72", "t-72", "bmp-1", "bmp-1"], tickets: 1000,
        hour: 14, minute: 0, weather: "Cloudy 0" },
    { area: "boulevard", reverse: true,
        allies: ["m1-abrams", "t-72", "t-72", "bmp-1", "bmp-1"], enemies: ["t-90a", "t-90a", "t-72", "t-72", "t-72", "bmp-1", "bmp-1"],
        tickets: 1200, hour: 16, minute: 0, weather: "Cloudy 3" },
    { area: "bend", reverse: true,
        allies: ["m1-abrams", "m1-abrams", "t-72", "t-72", "bmp-1"], enemies: ["t-90a", "t-90a", "t-90a", "t-72", "t-72", "bmp-1", "bmp-1"],
        tickets: 1200, hour: 15, minute: 0, weather: "Cloudy 3" },
    { area: "boulevard", reverse: false,
        allies: ["m1-abrams", "m1-abrams", "t-72", "t-72", "bmp-1", "bmp-1"],
        enemies: ["t-90a", "t-90a", "t-90a", "t-72", "t-72", "t-72", "bmp-1", "bmp-1"], tickets: 1500, hour: 12, minute: 30, weather: "Cloudy 1" }
];

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

function round() {
    return ROUNDS[missionRound() - 1];
}

async function Init() {
    const r = round();
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(r.hour, r.minute);
    mission.setWeather(r.weather);
    await mission.loadMap("Donetsk");
    setConquestStart(donetskConquest(r.area, r.reverse));
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const r = round();
    spawnConquest(donetskConquest(r.area, r.reverse), r.allies, r.enemies, r.tickets, TIME_LIMIT, RESPAWN);
}
```
<!-- /source -->

</details>

### Close Air Support, Convoy Strike

- Cards: Close Air Support (stage 2, jets), Convoy Strike (stage 3, helicopters). There is no stage 1. Map: Donetsk.
- An enemy line between two windbreaks, a convoy driving up to it, and helicopters and attack jets coming in over it. Everything the enemy brought has to be destroyed; nothing on the ground loses the round.
- `setPlayerWeapons("su-25", ...)` and `setPlayerWeapons("a-10", ...)` fix what the player's aircraft carries.
- Friendly troops ask for help with [`units.callStrikes`](#strike-requests); `units.rideWhenReady` seats soldiers in their carriers and `units.attackInTurn` gives each enemy jet its own order of targets.

Raw file: [`src/MissionMode_Aircraft_CAS.js`](examples/src/MissionMode_Aircraft_CAS.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Aircraft_CAS.js -->
```js
// MissionFormatVersion: 1
// Description: Donetsk close air support: an enemy line that has ours pinned between two windbreaks, the convoy
// driving up to it, and the helicopters and attack jets coming in over it. Everything the enemy brought has to go;
// nothing on the ground loses the round (no convoy that gets through, no line that has to hold).
// Each mission card plays one scene: stage 2 is the jets' card, stage 3 the helicopters' (the convoy
// alone). The coordinates are owned by this script and absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The convoy drives a different stretch of Ramp 8 each round. ROUTE is the right-hand lane, 1.75 m right of the
// road centre, 3.5 km long; it ends 1.5 km north of the windbreaks. The helicopter card faces the lead vehicle
// from ahead of the column, which parks before it can pass the helicopter's starting position.
const COLUMN = {
    // Distance along ROUTE to the rear vehicle at the start of each round.
    start: [0, 480, 850, 1200, 1600],
    // 1.4-1.65 km from the lead and 143 m above ground
    helicopters: [{ x: -9000, y: 208, z: 5395, bearing: 307 }, { x: -8643, y: 206, z: 4902, bearing: 316 },
        { x: -8117, y: 200, z: 5110, bearing: 298 }, { x: -7930, y: 202, z: 4434, bearing: 314 }, { x: -7492, y: 201, z: 4552, bearing: 301 }],
    // the helicopter card per repetition (1..5), rear vehicle first (lead vehicle last). A mixed column, trucks
    // between the BTR-80 (apc-2), BMP-1 and MT-LB carriers; no tanks (a T-72 only drags the round out). The
    // repetitions differ by the mix, a vehicle longer at most.
    helicopterRounds: [
        ["kamaz", "mt-lb", "kamaz", "kamaz", "bmp-1", "apc-2"],
        ["apc-2", "kamaz", "mt-lb", "kamaz", "bmp-1"],
        ["mt-lb", "kamaz", "kamaz", "apc-2", "bmp-1", "kamaz"],
        ["apc-2", "kamaz", "mt-lb", "kamaz", "bmp-1", "kamaz"],
        ["mt-lb", "kamaz", "bmp-1", "kamaz", "apc-2", "kamaz", "mt-lb"]
    ],
    spacing: 25,
    // soldiers riding on the hull of the first BMP-1, a new count each round
    riders: { min: 3, max: 5 },
    // time and weather per repetition of the helicopter card
    helicopterSkies: [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 0, weather: "Cloudy 1" }, { hour: 18, minute: 20, weather: "Cloudy 1" },
        { hour: 11, minute: 30, weather: "Cloudy 2" }, { hour: 15, minute: 0, weather: "Cloudy 0" }]
};
const ROUTE = [[-10227.1, 77.8, 6298.3], [-10195.8, 77.4, 6281.0], [-10164.5, 76.8, 6263.8], [-10133.2, 75.9, 6246.5], [-10101.9, 75.6, 6229.3], [-10070.6, 75.3, 6212.0],
    [-10039.3, 74.8, 6194.8], [-10008.1, 74.6, 6177.5], [-9977.0, 74.4, 6160.2], [-9945.9, 74.0, 6142.9], [-9914.8, 73.9, 6125.6], [-9883.7, 73.7, 6108.3],
    [-9852.7, 73.4, 6091.0], [-9821.6, 73.3, 6073.7], [-9790.5, 73.0, 6056.4], [-9759.4, 72.6, 6039.1], [-9728.4, 72.5, 6021.7], [-9697.5, 72.2, 6005.2],
    [-9666.7, 71.8, 5988.6], [-9640.9, 71.6, 5973.4], [-9620.2, 71.5, 5959.5], [-9597.8, 71.1, 5942.3], [-9575.3, 70.7, 5925.0], [-9552.8, 70.6, 5907.7],
    [-9521.8, 70.2, 5884.4], [-9490.7, 69.6, 5861.1], [-9459.7, 69.4, 5837.7], [-9428.6, 68.8, 5814.4], [-9397.6, 68.2, 5791.1], [-9366.5, 68.0, 5767.7],
    [-9335.5, 67.3, 5744.4], [-9304.4, 67.0, 5721.0], [-9273.4, 66.7, 5697.7], [-9242.3, 66.3, 5674.4], [-9211.3, 66.2, 5651.0], [-9180.2, 66.2, 5627.7],
    [-9149.2, 66.2, 5604.3], [-9118.1, 66.3, 5581.0], [-9087.1, 66.4, 5557.7], [-9056.0, 66.6, 5534.3], [-9025.0, 66.7, 5511.0], [-8993.9, 66.9, 5487.7],
    [-8962.9, 67.0, 5464.3], [-8931.8, 67.1, 5441.0], [-8900.8, 67.2, 5417.6], [-8869.7, 67.3, 5394.3], [-8838.7, 67.3, 5371.0], [-8807.6, 67.4, 5347.6],
    [-8776.6, 67.4, 5324.3], [-8745.5, 67.4, 5300.9], [-8714.5, 67.3, 5277.6], [-8683.4, 67.2, 5254.3], [-8652.4, 67.0, 5230.9], [-8621.3, 66.7, 5207.6],
    [-8590.3, 66.3, 5184.3], [-8559.2, 66.1, 5160.9], [-8528.2, 65.5, 5137.6], [-8497.1, 65.0, 5114.2], [-8466.0, 64.7, 5090.9], [-8434.9, 63.8, 5067.6],
    [-8403.7, 63.2, 5044.3], [-8372.6, 62.9, 5020.9], [-8341.4, 62.3, 4997.6], [-8310.3, 62.0, 4974.3], [-8279.2, 61.6, 4951.0], [-8248.0, 61.1, 4927.6],
    [-8216.9, 60.8, 4904.3], [-8185.7, 60.1, 4881.0], [-8154.6, 59.5, 4857.7], [-8123.4, 59.3, 4834.3], [-8092.3, 59.2, 4811.0], [-8061.2, 59.0, 4787.7],
    [-8030.0, 58.9, 4764.4], [-7998.9, 58.8, 4741.0], [-7967.7, 58.8, 4717.7], [-7936.6, 58.8, 4694.4], [-7905.5, 58.9, 4671.1], [-7874.3, 59.0, 4647.7],
    [-7843.2, 59.2, 4624.4], [-7812.0, 59.4, 4601.1], [-7780.9, 59.6, 4577.8], [-7749.8, 60.0, 4554.4], [-7718.6, 60.1, 4531.1], [-7687.5, 60.1, 4507.8],
    [-7656.3, 60.2, 4484.5], [-7625.2, 60.1, 4461.1], [-7594.0, 60.0, 4437.8], [-7562.9, 59.9, 4414.5], [-7531.8, 59.8, 4391.2], [-7500.6, 59.7, 4367.8],
    [-7469.5, 59.6, 4344.5], [-7438.3, 59.5, 4321.2], [-7407.2, 59.2, 4297.9], [-7376.1, 59.0, 4274.5]];
// Stage 2: a standing fight. Two tree belts (windbreaks) run north-south 550 m apart across the fields; our
// vehicles hold the east belt, theirs the west belt, both inside the trees and neither moving. Nobody sees
// into the other belt (ground spotting counts the tree crowns), so each side fires at where the other's
// guns are heard: rounds land around the hulls, a new spot every burst, and now and then one hits. Their
// soft vehicles and their riflemen stand in the open behind their belt. The player comes in from 6.5 km and
// has to find the guns in the tree line by their muzzle flashes and tracers. Meanwhile their convoy drives
// up Ramp 8 to the north, and their helicopters and then their attack jets come in from the west for our line.
const FIELD = { x: -6950, z: 2800, radius: 900 };
// our spots inside the east belt, south to north
const OURS = [{ x: -6663, z: 2640 }, { x: -6660, z: 2735 }, { x: -6690, z: 2845 }, { x: -6712, z: 2940 }, { x: -6715, z: 2990 }];
// their spots inside the west belt, south to north
// (the belt is a single slanting row of trees: each spot sits 6 m behind the row at its z)
const THEIRS = [{ x: -7206, z: 2620 }, { x: -7196, z: 2680 }, { x: -7221, z: 2760 }, { x: -7228, z: 2840 }, { x: -7240, z: 2920 }, { x: -7231, z: 3000 }];
// behind their belt, in the open
const REAR = [{ x: -7400, z: 2650 }, { x: -7420, z: 2780 }, { x: -7400, z: 2900 }, { x: -7440, z: 2990 }];
// their riflemen, three groups south to north in the open between the belt and the vehicles behind it
const MEN = [
    [{ x: -7318, z: 2712 }, { x: -7326, z: 2720 }, { x: -7312, z: 2724 }],
    [{ x: -7330, z: 2838 }, { x: -7338, z: 2846 }, { x: -7324, z: 2850 }],
    [{ x: -7322, z: 2948 }, { x: -7330, z: 2956 }, { x: -7316, z: 2960 }]
];
const BATTLE = {
    // seconds before our line's first strike call, and between a target's end and the next call
    firstCall: 4,
    nextCall: 6,
    // metres the convoy drives before it parks
    travel: 1100,
    // Both come from behind their line, spaced by how far out they start: the helicopters are over the
    // windbreaks after a minute and a half, the jets as the player has made the first passes.
    helicopters: { x: -12500, y: 230, z: 2800, bearing: 90 },
    jets: { x: -22000, y: 900, z: 2800, bearing: 90 },
    // per repetition (1..5): where the player comes from, the sky, and who stands on which spot. `enemies` is
    // their line in the order ours calls it: a carrier in the belt (`spot`), a vehicle behind the belt
    // (`rear`) or riflemen (`men`: the group, `count` of its men), soft targets first and the BMP-1s last.
    // Two BMP-1s hold the belt (three in the last repetition): theirs are the guns that fire back across
    // the field, the machine guns of the MT-LB and the BTR-80 stay silent against our armour. `convoy` is
    // their column, rear vehicle first. `helicopters` and `jets` are pairs: the opponent of a blue player,
    // then of a red one. Every ground kill costs a jet a pass of its own, so the repetitions grow by a
    // vehicle or an aircraft at a time.
    rounds: [
        { player: { x: -450, y: 1500, z: 3200, bearing: 266 }, hour: 13, minute: 0, weather: "Cloudy 1",
            allies: [{ id: "bmp-1", spot: 1 }, { id: "zu-23-2-landed", spot: 2 }, { id: "bmp-1", spot: 3 }],
            enemies: [{ id: "mt-lb", spot: 3 }, { men: 1, count: 3 }, { id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 4 }],
            convoy: ["kamaz", "bmp-1", "kamaz"], helicopters: [["mi-24", "ah-1"]], jets: [["su-25", "a-10"]] },
        { player: { x: -6950, y: 1300, z: -3700, bearing: 0 }, hour: 10, minute: 0, weather: "Cloudy 0",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 2 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 2 }, { men: 0, count: 3 }, { id: "kamaz", rear: 2 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 5 }],
            convoy: ["kamaz", "bmp-1", "mt-lb"], helicopters: [["mi-28", "ah-1"]], jets: [["su-25", "a-10"]] },
        { player: { x: -6950, y: 1800, z: 9300, bearing: 180 }, hour: 15, minute: 0, weather: "Cloudy 2",
            allies: [{ id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "zu-23-2-landed", spot: 3 }],
            enemies: [{ id: "mt-lb", spot: 4 }, { men: 2, count: 3 }, { id: "kamaz", rear: 1 }, { id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 2 }],
            convoy: ["kamaz", "kamaz", "bmp-1", "apc-2"], helicopters: [["ka-52", "ah-64"]], jets: [["su-25", "a-10"]] },
        { player: { x: -500, y: 1200, z: 2300, bearing: 274 }, hour: 18, minute: 20, weather: "Cloudy 1",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 3 }, { men: 1, count: 3 }, { id: "kamaz", rear: 1 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 1 }],
            convoy: ["kamaz", "mt-lb", "bmp-1", "kamaz"], helicopters: [["mi-24", "ah-1"]], jets: [["su-25", "a-10"], ["su-25", "a-10"]] },
        { player: { x: -2350, y: 2000, z: 7300, bearing: 226 }, hour: 11, minute: 30, weather: "Cloudy 0",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "zu-23-2-landed", spot: 3 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 3 }, { men: 0, count: 3 }, { id: "kamaz", rear: 0 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 2 },
                { id: "bmp-1", spot: 5 }],
            convoy: ["kamaz", "kamaz", "bmp-1", "apc-2"], helicopters: [["mi-24", "ah-1"], ["ka-52", "ah-64"]], jets: [["su-25", "a-10"], ["su-25", "a-10"]] }
    ]
};

// Both jets carry two heat-seeking missiles for the aircraft beside their ground weapons: the presets
// are either all for the ground or all for the air. Station order is the loadout's own.
const SU25_WEAPONS = "drop_bomb KAB-500L holder,R-73,Rocket pod B-13L,Rocket pod B-13L,R-73,drop_bomb KAB-500L holder";
const A10_WEAPONS = "AGM-65 Maverick,AIM-9 Sidewinder,Rocket pod LAU-68,drop_bomb Mk-82 GBU-38 500lb holder," +
    "drop_bomb Mk-82 GBU-38 500lb holder,Rocket pod LAU-68,AIM-9 Sidewinder,AGM-65 Maverick";

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 2), 3);
    }
    return 2;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    let type = "Aircraft";
    if (stageNumber() === 3) {
        type = "Helicopter";
    }
    mission.setPlayerType(type, TEAM_ALLY);
    mission.setPlayerWeapons("su-25", SU25_WEAPONS);
    mission.setPlayerWeapons("a-10", A10_WEAPONS);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(true);
    let sky = BATTLE.rounds[missionRound() - 1];
    if (stageNumber() === 3) {
        sky = COLUMN.helicopterSkies[missionRound() - 1];
    }
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    let p = BATTLE.rounds[missionRound() - 1].player;
    if (stageNumber() === 3) {
        p = COLUMN.helicopters[missionRound() - 1];
    }
    mission.setPlayerStartPosition(type, p.x, p.y, p.z, p.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 2) {
        spawnBattle();
    } else {
        spawnColumnCard();
    }
}

function makeTest(inspect, onStart) {
    const test = { ready: true, done: false, passed: false, log: "", autoKill: false,
        start: function () {
            test.autoKill = true;
            onStart();
        },
        inspect: inspect
    };
    globalThis.__gameTest = test;
    return test;
}

// The convoy on Ramp 8: `ids` rear vehicle first, driving `travel` metres. A squad rides on the hull of its first
// BMP-1; they are passengers, not part of what has to be destroyed: whoever lives through the loss of the
// vehicle gets off and fights on foot. Losing the lead brings the column to a halt (`onHalt`).
function spawnConvoy(ids, travel, onHalt) {
    const lengths = [0];
    for (let i = 1; i < ROUTE.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][2] - ROUTE[i - 1][2]));
    }
    function along(distance) {
        let i = 1;
        while (i < ROUTE.length - 1 && lengths[i] < distance) {
            i++;
        }
        const a = ROUTE[i - 1], b = ROUTE[i];
        const t = Math.min(Math.max((distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), 0), 1);
        return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t,
            heading: Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI };
    }
    // The route up to `distance` m, ending on that point.
    function routeTo(distance) {
        const points = [];
        for (let i = 0; i < ROUTE.length && lengths[i] < distance; i++) {
            points.push(ROUTE[i][0] + "," + ROUTE[i][1] + "," + ROUTE[i][2]);
        }
        const end = along(distance);
        points.push(end.x + "," + end.y + "," + end.z);
        return points.join(";");
    }
    let at = COLUMN.start[missionRound() - 1];
    const column = [];
    const cargo = [];
    const riders = [];
    let carrier = null;
    for (const id of ids) {
        const p = along(at);
        const u = mission.spawnUnit(id, p.x, p.y + 1, p.z, p.heading, TEAM_ENEMY, false, 1, 1);
        if (u && id === "bmp-1" && !carrier) {
            carrier = u;
            const count = randomRange(COLUMN.riders.min, COLUMN.riders.max + 1);
            for (let i = 0; i < count; i++) {
                // over the hull, never on the road: a man standing there is an obstacle to the column
                const s = mission.spawnUnit("soldier", p.x, p.y + 3, p.z, p.heading, TEAM_ENEMY, false, 1, 1, "ak");
                if (s) {
                    riders.push(s);
                }
            }
        }
        // Everyone travels the same distance, preserving the spacing.
        if (!u || !mission.setUnitPath(u, routeTo(at + travel))) {
            throw new Error("Column vehicle cannot take the road: " + id);
        }
        column.push(u);
        if (id === "kamaz") {
            cargo.push(u);
        }
        at += COLUMN.spacing;
    }
    for (const s of riders) {
        units.rideWhenReady(s, carrier);
    }
    units.onDeath(column[column.length - 1], function () {
        const survivors = units.living(column);
        if (survivors.length) {
            for (const u of survivors) {
                mission.setUnitHoldPosition(u, true);
            }
            onHalt();
        }
    });
    return { column: column, cargo: cargo, riders: riders, carrier: carrier };
}

// The helicopter card: the convoy alone.
function spawnColumnCard() {
    const convoy = spawnConvoy(COLUMN.helicopterRounds[missionRound() - 1], 850, function () {
        if (!state.finished) {
            flash("Column halted");
        }
    });
    const cargo = convoy.cargo;
    // Only the supply trucks count.
    const show = missionObjective();
    const state = { finished: false, left: cargo.length };
    let message;
    let label = "Stop trucks";
    function objective() {
        if (!state.finished) {
            show(label, "   " + (cargo.length - state.left) + " / " + cargo.length);
        }
    }
    function flash(key) {
        clearTimeout(message);
        label = key;
        objective();
        message = setTimeout(function () {
            label = "Stop trucks";
            objective();
        }, 4000);
    }
    objective();
    message = setTimeout(function () { flash("Stop lead"); }, 4000);
    const startedAt = game.time();
    const test = makeTest(function () {
        return { left: state.left, finished: state.finished, column: units.get(convoy.column),
            carrier: convoy.carrier, riders: units.get(convoy.riders) };
    }, function () {
        units.killAll(convoy.column, Math.max(0, startedAt + 5 - game.time()));
    });
    units.onDeath(cargo, function () {
        state.left--;
        objective();
    });
    units.onAllDead(cargo, function () {
        state.finished = true;
        clearTimeout(message);
        test.done = true;
        test.passed = true;
        test.log = "supplies destroyed";
        mission.win();
    });
}

function spawnBattle() {
    const round = BATTLE.rounds[missionRound() - 1];
    mission.startSpotting(FIELD.x, FIELD.z, FIELD.radius);
    // Everybody stays where they stand, facing the other belt.
    function place(id, spot, heading, team, weapon) {
        const u = mission.spawnUnit(id, spot.x, mission.getTerrainHeight(spot.x, spot.z) + 0.3, spot.z, heading, team, false, 1, 1, weapon);
        if (!u) {
            throw new Error("Did not spawn: " + id);
        }
        // false for the emplaced gun, which has nowhere to go anyway
        mission.setUnitHoldPosition(u, true);
        return u;
    }
    const allies = [];
    for (const v of round.allies) {
        const u = place(v.id, OURS[v.spot], 270, TEAM_ALLY, "");
        // the fight is already on: each side has heard the other's guns
        units.markHeard(u);
        allies.push(u);
    }
    // Their side, one strike call each: a vehicle, or a group of riflemen.
    const calls = [];
    const kinds = [];
    const enemies = [];
    for (const e of round.enemies) {
        const targets = [];
        if (e.men !== undefined) {
            for (let i = 0; i < e.count; i++) {
                targets.push(place("soldier", MEN[e.men][i], 90, TEAM_ENEMY, "ak"));
            }
            kinds.push("infantry");
        } else {
            let spot = REAR[e.rear];
            if (e.spot !== undefined) {
                spot = THEIRS[e.spot];
            }
            const u = place(e.id, spot, 90, TEAM_ENEMY, "");
            units.markHeard(u);
            targets.push(u);
            kinds.push("vehicles");
        }
        calls.push(targets);
        for (const u of targets) {
            enemies.push(u);
        }
    }
    // The convoy is called last, once the line is broken (it is on the way until then).
    const convoy = spawnConvoy(round.convoy, BATTLE.travel, function () {});
    calls.push(convoy.column);
    kinds.push("vehicles");
    for (const u of convoy.column) {
        enemies.push(u);
    }
    // Their aircraft, side by side: the helicopters take on whatever of ours is nearest, the jets go
    // through our line vehicle by vehicle.
    const camp = playerCamp();
    function flight(pairs, entry, apart, loadout) {
        const flown = [];
        for (let i = 0; i < pairs.length; i++) {
            const id = campPick(camp, pairs[i][0], pairs[i][1]);
            const z = entry.z + (i - (pairs.length - 1) / 2) * apart;
            const u = mission.spawnUnit(id, entry.x, entry.y, z, entry.bearing, TEAM_ENEMY, false, 1, 1, "", loadout);
            if (!u) {
                throw new Error("Aircraft did not spawn: " + id);
            }
            flown.push(u);
            enemies.push(u);
        }
        return flown;
    }
    const helicopters = flight(round.helicopters, BATTLE.helicopters, 300, LOADOUT.MULTIROLE);
    const jets = flight(round.jets, BATTLE.jets, 600, LOADOUT.AIR_TO_GROUND);
    for (let i = 0; i < jets.length; i++) {
        units.attackInTurn(jets[i], [allies.slice(i).concat(allies.slice(0, i))]);
    }
    // Our line calls them one at a time (units.callStrikes: the target marked on the HUD): the first
    // BATTLE.firstCall seconds in, the next BATTLE.nextCall after the called one is dead.
    const state = { finished: false, allies: allies.length, enemies: enemies.length };
    const startedAt = game.time();
    const test = makeTest(function () {
        return { allies: state.allies, enemies: state.enemies, finished: state.finished, convoy: units.get(convoy.column),
            helicopters: units.get(helicopters), jets: units.get(jets) };
    }, function () {
        units.killAll(enemies, Math.max(0, startedAt + 5 - game.time()));
    });
    units.callStrikes(allies, calls, kinds, BATTLE.firstCall, BATTLE.nextCall);
    units.onDeath(allies, function () {
        state.allies--;
    });
    units.onDeath(enemies, function () {
        state.enemies--;
    });
    // Losing our line doesn't end the round: only the enemy's end does.
    units.onAllDead(enemies, function () {
        state.finished = true;
        test.done = true;
        test.passed = true;
        test.log = "battle won allies=" + state.allies;
        mission.win();
    });
}
```
<!-- /source -->

</details>

### 1v1 Dogfight, 2v2 BVR

- Cards: 1v1 Dogfight (stage 1), 2v2 BVR (stage 2). Map: OrlovackoMaglicHQ.
- Air combat by team lives: `mission.startAirMatch(lives, distance)` is called once the jets exist. A lost jet costs its team a life and comes back `distance` metres from the enemy; the team out of lives first has lost.
- In each pair of aircraft types the first is the one a blue player meets and the second a red player's; the rounds keep the numbers and raise the aircraft.

Raw file: [`src/MissionMode_Aircraft_Intercept.js`](examples/src/MissionMode_Aircraft_Intercept.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Aircraft_Intercept.js -->
```js
// MissionFormatVersion: 1
// Description: Air combat by team lives over the Bosnian mountains: a duel, or two against two from beyond visual
// range. A lost jet costs its team a life and comes back; the team out of lives first has lost (AirMatch).
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
const DUEL = 1;
const BVR = 2;

// In each pair of aircraft the first type is the one a blue player meets (or flies with), the second a red
// player's. The rounds keep the numbers and raise the aircraft. Both flights start nose to nose, 800 m or
// more above the highest peak (1,100 m on this map's heights, valley floors 700 m below zero).
const SCENES = {
    // one against one from 10 km, the merge north of the Maglić ridge
    [DUEL]: {
        lives: 5,
        // metres from the enemy a lost jet comes back at
        respawnDistance: 8000,
        player: { x: 8000, y: 1900, z: -4000, bearing: 270 },
        enemy: { x: -2000, y: 2000, z: -4000, bearing: 90 },
        enemies: [[["mig-29", "f-16"]], [["su-27", "f-15"]], [["mig-29", "mirage-2000"]], [["su-27", "f-14-tomcat"]], [["su-57", "f-35a"]]],
        wingmen: [[], [], [], [], []]
    },
    // two against two from 30 km and high
    [BVR]: {
        lives: 10,
        respawnDistance: 15000,
        player: { x: 15000, y: 6000, z: -2000, bearing: 270 },
        enemy: { x: -15000, y: 6500, z: -2000, bearing: 90 },
        enemies: [
            [["mig-29", "f-16"], ["mig-29", "f-16"]], [["su-27", "f-15"], ["mig-29", "f-16"]], [["su-27", "f-15"], ["su-27", "f-15"]],
            [["su-57", "f-35a"], ["mig-29", "f-16"]], [["su-57", "f-35a"], ["su-27", "f-15"]]
        ],
        wingmen: [[["f-16", "mig-29"]], [["f-16", "mig-29"]], [["f-15", "su-27"]], [["f-15", "su-27"]], [["f-15", "su-27"]]]
    }
};
const SKIES = [[13, 0, "Cloudy 1"], [10, 0, "Cloudy 0"], [18, 20, "Cloudy 1"],
    [15, 0, "Clear Sky"], [11, 30, "Cloudy 2"]];

function missionStage() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 1), 2);
    }
    return DUEL;
}

function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_ALLY);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(false);
    const sky = SKIES[missionRound() - 1];
    mission.setDate(6, 21);
    mission.setSunTime(sky[0], sky[1]);
    mission.setWeather(sky[2]);
    await mission.loadMap("OrlovackoMaglicHQ");
    const start = SCENES[missionStage()].player;
    mission.setPlayerStartPosition("Aircraft", start.x, start.y, start.z, start.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const scene = SCENES[missionStage()];
    const camp = playerCamp();
    function fly(pair, x, y, z, bearing, team) {
        const id = campPick(camp, pair[0], pair[1]);
        const unit = mission.spawnUnit(id, x, y, z, bearing, team, false, 1, 1, "", LOADOUT.AIR_TO_AIR);
        if (!unit) {
            throw new Error("Aircraft did not spawn: " + id);
        }
        units.dogfight(unit);
        return unit;
    }
    const enemies = [];
    const flight = scene.enemies[missionRound() - 1];
    for (let i = 0; i < flight.length; i++) {
        const z = scene.enemy.z + (i - (flight.length - 1) / 2) * 350;
        enemies.push(fly(flight[i], scene.enemy.x, scene.enemy.y, z, scene.enemy.bearing, TEAM_ENEMY));
    }
    // line abreast of the player, 400 m apart and a little behind
    const wingmen = scene.wingmen[missionRound() - 1].map(function (pair) {
        return fly(pair, scene.player.x + 300, scene.player.y, scene.player.z + 400, scene.player.bearing, TEAM_ALLY);
    });
    mission.startAirMatch(scene.lives, scene.respawnDistance);

    // AirMatch ends the round. A test takes the enemy's lives one wave after another.
    const test = { ready: true, done: false, passed: false, log: "", autoKill: false,
        start: function () {
            test.autoKill = true;
            setInterval(function () { units.killAll(units.living(enemies), 0); }, 7000);
        },
        inspect: function () {
            return { stage: missionStage(), round: missionRound(), enemies: units.get(enemies), wingmen: units.get(wingmen) };
        }
    };
    globalThis.__gameTest = test;
}
```
<!-- /source -->

</details>

### Troops in Contact, Urban Combat

- Cards: Troops in Contact (stage 2), Urban Combat (stage 3), both for helicopters. Stage 1 is a farm-field scene for jets that has no card. Map: Donetsk.
- A friendly squad is pinned and calls for fire on one enemy group after another: `units.callStrikes` starts the calls, and `units.strikePending`, `units.strikeOverdue` and `units.onStrikeOverdue` tell the script how each one stands.
- Every enemy group destroyed wins; the whole squad lost loses.
- `STAGED_MISSES` turns on `units.setDeliberateMiss` for both sides until a call has waited too long.

Raw file: [`src/MissionMode_Aircraft_TroopsInContact.js`](examples/src/MissionMode_Aircraft_TroopsInContact.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Aircraft_TroopsInContact.js -->
```js
// MissionFormatVersion: 1
// Description: Help the squad in the Donetsk farm fields from a jet, or over farms, trenches and apartments from a helicopter.
// Every enemy group destroyed wins; losing the whole friendly squad loses. All coordinates are absolute.
const TEAM_ALLY = 1;
// true: both sides' fire misses on purpose until a call has waited so long that units.strikeOverdue is set,
// then that call's targets start to hit the squad.
const STAGED_MISSES = false;
const TEAM_ENEMY = 2;
// Per repetition (1..5): the squad's size, the calls in order (group, how many of its men), the sky, and
// the starting position of the jet for the farm field.
// Heights are authored because the terrain is not ready when Init reads the mission.
const ROUNDS = [
    { squad: 6, calls: [["a", 2], ["c", 2]], hour: 13, minute: 0, weather: "Cloudy 1", jet: { x: -8550, y: 1500, z: 4200, bearing: 90 } },
    { squad: 6, calls: [["b", 2], ["d", 2], ["v1", 1]], hour: 10, minute: 0, weather: "Cloudy 1", jet: { x: -2550, y: 1200, z: 10200, bearing: 180 } },
    { squad: 7, calls: [["e", 2], ["a", 2], ["f", 2]], hour: 18, minute: 20, weather: "Clear Sky", jet: { x: -6750, y: 1800, z: 0, bearing: 45 } },
    { squad: 7, calls: [["c", 3], ["v2", 1], ["b", 2]], hour: 15, minute: 0, weather: "Cloudy 0", jet: { x: -8550, y: 1600, z: 7200, bearing: 117 } },
    { squad: 8, calls: [["a", 2], ["v1", 1], ["d", 2], ["f", 2]], hour: 11, minute: 30, weather: "Cloudy 2", jet: { x: -6750, y: 1400, z: 8400, bearing: 135 } }
];
// Aircraft stage 1 uses an open farm field on the Donetsk map.
const FIELD = {
    objective: { x: -2550, z: 4200 },
    squad: [[-2922, 4114], [-2916, 4130], [-2920, 4142], [-2912, 4153],
        [-2922, 4168], [-2914, 4181], [-2920, 4194], [-2913, 4203]],
    groups: {
        a: { men: [[-2566, 4150], [-2556, 4157], [-2549, 4146]] },
        b: { men: [[-2557, 4170], [-2545, 4166], [-2538, 4175]] },
        c: { men: [[-2573, 4237], [-2565, 4245], [-2559, 4236]] },
        d: { men: [[-2567, 4192], [-2551, 4186], [-2541, 4194]] },
        e: { men: [[-2539, 4294], [-2548, 4288], [-2531, 4286]] },
        f: { men: [[-2529, 4234], [-2518, 4236], [-2515, 4228]] },
        v1: { vehicle: [-2566, 4178], hidden: [-2532, 4178] },
        v2: { vehicle: [-2620, 4285], hidden: [-2630, 4263] },
        v3: { vehicle: [-2553, 4292], hidden: [-2522, 4289] }
    },
    rounds: ROUNDS
};
// Helicopter stage 2 is fought at a new place every repetition, none of them among the two-storey houses:
// trenches in the eastern fields, a warehouse yard, a factory by the rail yard, barns in the north-east and a
// farm in the north-west. Our squad stands in a line on open ground 355-395 m from every enemy spot: past where
// a standing man is made out exactly (350 m), so each side knows the other only as "about there" and lays
// searching fire, and inside a rifle's reach (400 m). The riflemen stand 1.6 m off a wall (or beside a trench's
// earthwork) on the squad's side, each seen from a crouch by six or more of the eight squad spots with no building between
// (some building colliders end above the ground: a low line passes under them). A BMP-1 waits
// behind a building where no squad spot sees it (hidden) and drives out to where they do (vehicle) when its call
// comes: from then on its gun is on the squad. All surveyed in play mode by raycast; a moved building needs the
// survey again. The helicopter starts 2.6 km out on the squad's side of the fight, 140 m above the ground there.
const HELI_ROUNDS = [
    { squad: 6, calls: [["a", 2], ["c", 2]], hour: 13, minute: 0, weather: "Cloudy 1", heli: { x: 12380, y: 167, z: 4752, bearing: 210 },
        objective: { x: 11100, z: 2610 },
        spots: [[11229.1, 2968.2], [11255.1, 2953.2], [11281.0, 2938.2], [11307.0, 2923.2], [11333.0, 2908.2], [11359.0, 2893.2], [11385.0, 2878.2], [11410.9, 2863.2]],
        groups: {
            a: { men: [[11054.9, 2640.8], [11063.9, 2640.8], [11072.9, 2640.8]] },
            c: { men: [[11142.5, 2577.6], [11151.2, 2575.3], [11159.9, 2572.9]] }
        } },
    { squad: 6, calls: [["b", 2], ["d", 2], ["v1", 1]], hour: 10, minute: 0, weather: "Cloudy 1", heli: { x: -4539, y: 146, z: 6925, bearing: 90 },
        objective: { x: -1990, z: 6800 },
        spots: [[-2302.2, 6594.1], [-2317.2, 6620.0], [-2332.2, 6646.0], [-2347.2, 6672.0], [-2362.2, 6698.0], [-2377.2, 6724.0], [-2392.2, 6750.0], [-2407.2, 6775.9]],
        groups: {
            b: { men: [[-1994.8, 6823.3], [-1993.6, 6832.2], [-1992.5, 6841.1]] },
            d: { men: [[-1986.5, 6765.6], [-1985.3, 6774.5], [-1984.2, 6783.5]] },
            v1: { vehicle: [-2012.6, 6779.4], hidden: [-1967.6, 6725.8] }
        } },
    { squad: 7, calls: [["e", 2], ["a", 2], ["f", 2]], hour: 18, minute: 20, weather: "Clear Sky", heli: { x: 2873, y: 168, z: 7249, bearing: 220 },
        objective: { x: 1180, z: 5230 },
        spots: [[1466.8, 5465.1], [1477.1, 5436.9], [1487.3, 5408.7], [1497.6, 5380.5], [1507.8, 5352.4], [1518.1, 5324.2], [1528.4, 5296.0], [1538.6, 5267.8]],
        groups: {
            e: { men: [[1110.6, 5472.6], [1103.0, 5467.9], [1095.3, 5463.1]] },
            a: { men: [[1178.1, 5151.3], [1182.8, 5143.7], [1187.5, 5136.0]] },
            f: { men: [[1229.4, 5067.3], [1234.0, 5059.6], [1238.7, 5051.9]] }
        } },
    { squad: 7, calls: [["c", 3], ["v2", 1], ["b", 2]], hour: 15, minute: 0, weather: "Cloudy 0", heli: { x: 11692, y: 164, z: 11371, bearing: 230 },
        objective: { x: 9690, z: 9500 },
        spots: [[9996.9, 9859.0], [10002.1, 9829.4], [10007.3, 9799.9], [10012.5, 9770.3], [10017.7, 9740.8], [10023.0, 9711.3], [10028.2, 9681.7], [10033.4, 9652.2]],
        groups: {
            c: { men: [[9666.6, 9513.0], [9674.4, 9508.5], [9682.2, 9503.9]] },
            b: { men: [[9703.1, 9491.8], [9710.8, 9487.3], [9718.6, 9482.7]] },
            v2: { vehicle: [9640.7, 9601.2], hidden: [9582.9, 9532.3] }
        } },
    { squad: 8, calls: [["a", 2], ["v1", 1], ["d", 2], ["f", 2]], hour: 11, minute: 30, weather: "Cloudy 2", heli: { x: -6193, y: 195, z: 9061, bearing: 70 },
        objective: { x: -3790, z: 9960 },
        spots: [[-4108.8, 9707.7], [-4119.0, 9735.9], [-4129.3, 9764.1], [-4139.5, 9792.3], [-4149.8, 9820.4], [-4160.1, 9848.6], [-4170.3, 9876.8], [-4180.6, 9905.0]],
        groups: {
            a: { men: [[-3761.7, 9827.2], [-3761.6, 9836.2], [-3761.5, 9845.2]] },
            d: { men: [[-3838.9, 10058.4], [-3838.7, 10067.4], [-3838.5, 10076.4]] },
            f: { men: [[-3757.0, 9874.0], [-3756.9, 9883.0], [-3756.9, 9892.0]] },
            v1: { vehicle: [-3849.7, 10104.3], hidden: [-3761.0, 10120.0] }
        } }
];
// Stage 3, the urban fight: the enemy holds the nine-storey apartment blocks of Block 5 (x 4700..4925,
// z 1340..1530), riflemen 2.5 m off the walls that look south-east and BMP-1s behind the buildings; our
// squad stands by the road 340-400 m to the south-east. Every spot is open ground and was checked from
// all eight squad spots in play mode (a, b, c, f: seen by 6-8 of them; the hidden spots by none).
const URBAN = {
    objective: { x: 4830, z: 1420 },
    squad: [[5130, 1170], [5130, 1180], [5130, 1190], [5130, 1200], [5140, 1180], [5140, 1190], [5150, 1180], [5150, 1190]],
    groups: {
        a: { men: [[4787.3, 1341.5], [4816.7, 1341.5]] },
        b: { men: [[4903, 1455], [4912, 1455], [4921, 1455]] },
        c: { men: [[4713, 1353.5], [4727.1, 1353.5], [4698.9, 1353.5]] },
        f: { men: [[4739, 1360], [4739, 1366]] },
        v1: { vehicle: [4850, 1325], hidden: [4850, 1385] },
        v2: { vehicle: [4760, 1338], hidden: [4760, 1395] },
        v3: { vehicle: [4940, 1380], hidden: [4860, 1440] }
    },
    // the helicopter 2.2 km from the blocks (at 3 km they are lost in the haze), hovering 143 m above the
    // ground there (authored heights: the terrain that far out is not loaded when Init asks), from a new side each time
    rounds: [
        { squad: 6, calls: [["a", 2], ["b", 2]], hour: 13, minute: 0, weather: "Cloudy 1", heli: { x: 6634, y: 166, z: 166, bearing: 305 } },
        { squad: 6, calls: [["b", 2], ["c", 2], ["v3", 1]], hour: 11, minute: 0, weather: "Cloudy 1", heli: { x: 7030, y: 157, z: 1420, bearing: 270 } },
        { squad: 7, calls: [["f", 2], ["a", 2], ["c", 2]], hour: 18, minute: 20, weather: "Clear Sky", heli: { x: 4830, y: 113, z: 3620, bearing: 180 } },
        { squad: 7, calls: [["c", 2], ["v1", 1], ["b", 3]], hour: 15, minute: 0, weather: "Cloudy 2", heli: { x: 4830, y: 135, z: -780, bearing: 0 } },
        { squad: 8, calls: [["a", 2], ["v3", 1], ["b", 2], ["c", 2]], hour: 10, minute: 0, weather: "Cloudy 0", heli: { x: 6386, y: 126, z: 2976, bearing: 225 } }
    ]
};
// Seconds after the start before the first call, between a target's end and the next call, and from the last
// target's end to the win (the leader's "good hits" is heard first).
const FIRST_CALL = 4;
const NEXT_CALL = 6;
const WIN_DELAY = 4;

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 1), 3);
    }
    return 1;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

// The scene of the stage: where everybody stands and the five repetitions.
function site() {
    if (stageNumber() === 1) {
        return FIELD;
    }
    if (stageNumber() === 3) {
        return URBAN;
    }
    const round = HELI_ROUNDS[missionRound() - 1];
    return { objective: round.objective, squad: round.spots, groups: round.groups, rounds: HELI_ROUNDS };
}

async function Init() {
    const round = site().rounds[missionRound() - 1];
    let type = "Aircraft";
    let p = round.jet;
    if (stageNumber() !== 1) {
        type = "Helicopter";
        p = round.heli;
    }
    mission.setPlayerType(type, TEAM_ALLY);
    mission.setWinCondition("Manual");
    // Each call marks its group on the HUD.
    mission.setRevealAllEnemies(false);
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(round.hour, round.minute);
    mission.setWeather(round.weather);
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition(type, p.x, p.y, p.z, p.bearing);
}

function makeTest(inspect, onStart) {
    const test = { ready: true, done: false, passed: false, log: "", autoKill: false,
        start: function () {
            test.autoKill = true;
            onStart();
        },
        inspect: inspect
    };
    globalThis.__gameTest = test;
    return test;
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const scene = site();
    const SQUAD_SPOTS = scene.squad;
    const round = scene.rounds[missionRound() - 1];
    const objective = scene.objective;
    const squad = [];
    for (let i = 0; i < round.squad; i++) {
        const s = SQUAD_SPOTS[Math.round(i * (SQUAD_SPOTS.length - 1) / Math.max(round.squad - 1, 1))];
        const facing = Math.atan2(objective.x - s[0], objective.z - s[1]) * 180 / Math.PI;
        const u = mission.spawnUnit("soldier", s[0], mission.getTerrainHeight(s[0], s[1]) + 0.3, s[1], facing, TEAM_ALLY, false, 1, 1, "ak");
        if (!u) {
            throw new Error("Squad soldier did not spawn");
        }
        mission.setUnitHoldPosition(u, true);
        units.setDeliberateMiss(u, STAGED_MISSES);
        squad.push(u);
    }
    // Every call's target: its men (or vehicle), facing the squad.
    const calls = [];
    for (const c of round.calls) {
        const group = scene.groups[c[0]];
        const targets = [];
        let what = "infantry";
        if (group.vehicle) {
            what = "vehicles";
            const v = group.hidden;
            const facing = Math.atan2(group.vehicle[0] - v[0], group.vehicle[1] - v[1]) * 180 / Math.PI;
            const u = mission.spawnUnit("bmp-1", v[0], mission.getTerrainHeight(v[0], v[1]) + 0.3, v[1], facing, TEAM_ENEMY, false, 1, 1);
            if (!u) {
                throw new Error("BMP-1 did not spawn");
            }
            mission.setUnitHoldPosition(u, true);
            units.setDeliberateMiss(u, STAGED_MISSES);
            targets.push(u);
        } else {
            for (let i = 0; i < c[1]; i++) {
                const m = group.men[i];
                const facing = Math.atan2(SQUAD_SPOTS[3][0] - m[0], SQUAD_SPOTS[3][1] - m[1]) * 180 / Math.PI;
                const u = mission.spawnUnit("soldier", m[0], mission.getTerrainHeight(m[0], m[1]) + 0.3, m[1], facing, TEAM_ENEMY, false, 1, 1, "ak");
                if (!u) {
                    throw new Error("Enemy soldier did not spawn");
                }
                mission.setUnitHoldPosition(u, true);
                units.setDeliberateMiss(u, STAGED_MISSES);
                targets.push(u);
            }
        }
        calls.push({ targets: targets, what: what, lethal: false, driveTo: group.vehicle });
    }

    const state = { next: 0, current: null, finished: false };
    const test = makeTest(function () {
        return { call: state.next, calls: calls.length, pending: units.strikePending(), overdue: units.strikeOverdue(),
            squad: units.living(squad).length, enemies: calls.reduce(function (n, c) { return n + units.living(c.targets).length; }, 0),
            finished: state.finished };
    }, function () {
        if (state.current) {
            units.killAll(state.current.targets, 0);
        }
    });
    function finish(won, log) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won;
        test.log = log;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    units.onAllDead(squad, function () {
        finish(false, "squad lost");
    });
    // The squad calls the targets in turn, skipping one the player hit before it was called: the first
    // FIRST_CALL seconds in, the next NEXT_CALL after the called one is gone; with none left the objective is
    // clear WIN_DELAY seconds on.
    units.callStrikes(squad, calls.map(function (c) { return c.targets; }), calls.map(function (c) { return c.what; }),
        FIRST_CALL, NEXT_CALL, function (index) {
            const call = calls[index];
            state.current = call;
            state.next = index + 1;
            // The called vehicle moves from its waiting spot to the group.
            if (call.driveTo) {
                const to = call.driveTo;
                mission.setUnitHoldPosition(call.targets[0], false);
                if (!mission.setUnitPath(call.targets[0], to[0] + "," + mission.getTerrainHeight(to[0], to[1]) + "," + to[1])) {
                    throw new Error("BMP-1 cannot drive to its firing spot");
                }
            }
            // The call has waited too long: its target's fire starts to tell.
            if (STAGED_MISSES) {
                units.onStrikeOverdue(function () {
                    if (state.current !== call || call.lethal) {
                        return;
                    }
                    call.lethal = true;
                    for (const u of units.living(call.targets)) {
                        units.setDeliberateMiss(u, false);
                    }
                });
            }
            if (test.autoKill) {
                units.killAll(call.targets, 0);
            }
        }, function () {
            state.current = null;
            state.next = calls.length;
            setTimeout(function () {
                finish(true, "objective cleared squad=" + units.living(squad).length);
            }, WIN_DELAY * 1000);
        });
}
```
<!-- /source -->

</details>

### Firefight

- Card: Firefight. Map: Donetsk.
- Five a side on foot, first team to 20, in a trench and four neighbourhoods: `setPlayerType("Infantry", 1, "ak,phone")` and one absolute start for each round.
- The teams and the score are `mission.startCourtyardMatch`, which only acts inside this mission of the game. Pasted into the editor the script gives you the map, the start and the weather, and no match.

Raw file: [`src/MissionMode_Infantry_Firefight.js`](examples/src/MissionMode_Infantry_Firefight.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Infantry_Firefight.js -->
```js
// MissionFormatVersion: 1
// Description: Five a side at the Donetsk trenches and in four neighbourhoods. First team to 20.
// Absolute player starts for the matching CourtyardMatch routes.
const YARDS = [
    [5651.40, 31.65, 7604.94, 338], // Crossroads: inside the long trench
    [4781, -3.45, 1243, 0], // Garden fork
    [5911, 6.43, 1276, 90], // Terraced houses
    [5262, -3.78, 1310, 356], // Diagonal courtyards
    [5882, -2.9, 1015, 0] // South lane
];

function yardRound() {
    if (typeof MISSION_ROUND === "undefined") {
        return 1;
    }
    return Math.max(1, Math.min(YARDS.length, MISSION_ROUND));
}

async function Init() {
    mission.setPlayerType("Infantry", 1, "ak,phone");
    mission.setWinCondition("Manual");
    mission.setDate(6, 21);
    if (yardRound() === 1) {
        mission.setSunTime(9, 30);
        mission.setWeather("Clear Sky");
    } else {
        mission.setSunTime(13, 0);
        mission.setWeather("Cloudy 1");
    }
    await mission.loadMap("Donetsk");
    const [x, y, z, yaw] = YARDS[yardRound() - 1];
    mission.setPlayerStartPosition("Ground", x, y, z, yaw);
}

function SpawnUnits() {
    if (mission.isGameplay) {
        mission.startCourtyardMatch(yardRound());
    }
}
```
<!-- /source -->

</details>

### FPV Drone Attack

- Card: FPV Drone Attack. Map: Donetsk.
- The player is on foot with `"fpv-drone,ak,phone"` and flies kamikaze drones into posts, vehicles and patrols about 500 m away.
- The patrols walk `setUnitPath` loops. `player.onUnit` waits for the soldier, then `units.provideRecon` gives him a recon camera and `units.callStrikes` starts the calls for his drones.

Raw file: [`src/MissionMode_Infantry_FPV.js`](examples/src/MissionMode_Infantry_FPV.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Infantry_FPV.js -->
```js
// MissionFormatVersion: 1
// Description: Donetsk crossroads drone strike: fly FPV kamikaze drones into enemy posts, vehicles and patrols about 500 m away.
// The operator holds the FPV drone controller (hold fire to launch, the next drone is ready 5 s after one is lost) and a rifle,
// like the Drone Strike mode. All coordinates are absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// Keep each target and patrol on its authored ground. Use terrain cover and stay outside patrol loops.
const STARTS = [[6380, 8990], [6112, 9540], [6445, 9426], [5649, 9358], [6370, 9450]];
const PLAYER = { x: 0, z: 0 };
// One drone per target: they stand apart so one warhead never takes two. Per repetition (1..5) the targets are
// somewhere else and harder: a post at the far windbreak, vehicles tucked into the near windbreak's edge, a patrol
// driving a loop round the field (`path`, absolute points), the farm buildings, then a patrol with an anti-aircraft
// gun watching from the windbreak. Targets without a path stay where they are.
const PATROL = [[6600, 8950], [6050, 8950], [6050, 8650], [5700, 8650], [5700, 8450], [6500, 8450]];
const PATROL_LAPS = 3;
const PATROL_GAP = 50;
const ROUNDS = [
    [{ id: "humvee", x: 6391, z: 9486 }, { id: "soldier", x: 6346, z: 9511 }, { id: "toyota-pickup", x: 6441, z: 9456 }, { id: "soldier", x: 6411, z: 9541 }],
    [{ id: "bmp-1", x: 6112, z: 9040 }, { id: "soldier", x: 6160, z: 9035 }, { id: "kamaz", x: 6260, z: 9042 }, { id: "soldier", x: 6320, z: 9030 },
        { id: "soldier", x: 6000, z: 9040 }],
    [{ id: "toyota-pickup", x: 6600, z: 8950, path: true }, { id: "humvee", x: 6640, z: 8950, path: true }, { id: "kamaz", x: 6680, z: 8950, path: true },
        { id: "soldier", x: 5900, z: 8870 }, { id: "soldier", x: 5960, z: 8990 }],
    [{ id: "mt-lb", x: 5830, z: 8860 }, { id: "toyota-pickup", x: 5990, z: 8950 }, { id: "soldier", x: 5850, z: 8760 }, { id: "soldier", x: 5960, z: 8900 },
        { id: "soldier", x: 5890, z: 8990 }, { id: "soldier", x: 5800, z: 8800 }],
    [{ id: "humvee", x: 6600, z: 8950, path: true }, { id: "toyota-pickup", x: 6640, z: 8950, path: true }, { id: "shilka", x: 6050, z: 9042 },
        { id: "bmp-1", x: 6200, z: 9042 }, { id: "soldier", x: 5850, z: 8760 }, { id: "soldier", x: 5960, z: 8900 }]
];
// The targets are called to the operator one at a time, in the order they are listed: the first FIRST_CALL
// seconds in, the next NEXT_CALL seconds after the called one is gone.
const FIRST_CALL = 4;
const NEXT_CALL = 6;
const SKIES = [{ hour: 11, minute: 0, weather: "Cloudy 1" }, { hour: 14, minute: 30, weather: "Cloudy 0" }, { hour: 10, minute: 0, weather: "Cloudy 2" },
    { hour: 13, minute: 0, weather: "Cloudy 0" }, { hour: 18, minute: 20, weather: "Clear Sky" }];

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    mission.setPlayerType("Infantry", TEAM_ALLY, "fpv-drone,ak,phone");
    mission.setWinCondition("EliminateAllEnemies");
    mission.setRevealAllEnemies(true);
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    const sky = SKIES[missionRound() - 1];
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    const start = STARTS[missionRound() - 1];
    PLAYER.x = start[0];
    PLAYER.z = start[1];
    const first = ROUNDS[missionRound() - 1][0];
    const heading = Math.atan2(first.x - PLAYER.x, first.z - PLAYER.z) * 180 / Math.PI;
    mission.setPlayerStartPosition("Ground", PLAYER.x, 80, PLAYER.z, heading);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    // The patrol's loop from its first corner on, driven PATROL_LAPS times; each vehicle then parks PATROL_GAP m
    // short of the one ahead on the last leg, so one warhead still takes one.
    function patrolPath(order) {
        const points = [];
        for (let lap = 0; lap < PATROL_LAPS; lap++) {
            let first = 0;
            if (lap === 0) {
                first = 1;
            }
            for (let i = first; i < PATROL.length; i++) {
                let x = PATROL[i][0];
                if (lap === PATROL_LAPS - 1 && i === PATROL.length - 1) {
                    x -= order * PATROL_GAP;
                }
                points.push(x + "," + mission.getTerrainHeight(x, PATROL[i][1]) + "," + PATROL[i][1]);
            }
        }
        return points.join(";");
    }
    let patrolOrder = 0;
    const calls = [];
    const kinds = [];
    for (const t of ROUNDS[missionRound() - 1]) {
        const x = t.x;
        const z = t.z;
        let facing = Math.atan2(PLAYER.x - x, PLAYER.z - z) * 180 / Math.PI;
        if (t.path) {
            facing = Math.atan2(PATROL[1][0] - PATROL[0][0], PATROL[1][1] - PATROL[0][1]) * 180 / Math.PI;
        }
        let u;
        if (t.id === "soldier") {
            u = mission.spawnUnit("soldier", x, mission.getTerrainHeight(x, z), z, facing, TEAM_ENEMY, false, 1, 1, "ak");
        } else {
            u = mission.spawnUnit(t.id, x, mission.getTerrainHeight(x, z), z, facing, TEAM_ENEMY, false, 1, 1);
        }
        if (!u) {
            throw new Error("Target did not spawn: " + t.id);
        }
        calls.push([u]);
        if (t.id === "soldier") {
            kinds.push("infantry");
        } else {
            kinds.push("vehicles");
        }
        if (t.path) {
            if (!mission.setUnitPath(u, patrolPath(patrolOrder))) {
                throw new Error("Patrol vehicle cannot take its loop: " + t.id);
            }
            patrolOrder++;
        } else {
            mission.setUnitHoldPosition(u, true);
        }
    }
    // Rough calls (units.callStrikes, roughly): the mark on the HUD and on the phone's map lies off the target
    // and stays where it was put, so a patrol drives away from its mark. The operator's own unit stands for the
    // caller (there is no squad in this scene); it exists once the round runs.
    player.onUnit(function () {
        units.provideRecon(player.unit());
        units.callStrikes([player.unit()], calls, kinds, FIRST_CALL, NEXT_CALL, undefined, undefined, true);
    });
}
```
<!-- /source -->

</details>

### Shahed Strike

- Card: Shahed Strike. Map: Donetsk.
- A points match over the sections of one factory hall. Each `ROUNDS` row holds the hour, the weather, the points of every section and the score to reach.
- The match is `mission.startFactoryYard`, which only acts inside this mission of the game. Pasted into the editor the script gives you the map and the start, and no match.

Raw file: [`src/MissionMode_Drone_ShahedStrike.js`](examples/src/MissionMode_Drone_ShahedStrike.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/MissionMode_Drone_ShahedStrike.js -->
```js
// MissionFormatVersion: 1
// Description: Factory Yard. Score different sections of the same hall, in any order.
// Use the long roof mesh of the Factory Yard, not the former compound bounds.
const YARD = { x: 2394.91, y: 32.77, z: 4282.61, sx: 86.0, sy: 17.0, sz: 274.0, ry: 103.9 };
const PLAYER = { x: 3608, z: 3608 };
const ROUNDS = [
    { hour: 13, minute: 0, weather: "Cloudy 1", points: "111", goal: 2 },
    { hour: 10, minute: 0, weather: "Cloudy 0", points: "121", goal: 3 },
    { hour: 18, minute: 20, weather: "Cloudy 2", points: "2112", goal: 4 },
    { hour: 15, minute: 0, weather: "Cloudy 1", points: "1231", goal: 5 },
    { hour: 11, minute: 30, weather: "Clear Sky", points: "2122", goal: 6 }
];

function yardRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return ROUNDS[Math.min(Math.max(MISSION_ROUND, 1), ROUNDS.length) - 1];
    }
    return ROUNDS[0];
}

const yaw = Math.atan2(YARD.x - PLAYER.x, YARD.z - PLAYER.z) * 180 / Math.PI;
async function Init() {
    const round = yardRound();
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setDate(6, 21);
    mission.setSunTime(round.hour, round.minute);
    mission.setWeather(round.weather);
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition("Ground", PLAYER.x, 80, PLAYER.z, yaw);
    mission.setPlayerStartLook(YARD.x, YARD.y, YARD.z);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const round = yardRound();
    mission.movePlayer(PLAYER.x, mission.getTerrainHeight(PLAYER.x, PLAYER.z) + 0.3, PLAYER.z, yaw);
    mission.startFactoryYard(YARD.x, YARD.y, YARD.z, YARD.sx, YARD.sy, YARD.sz, YARD.ry, round.points, round.goal);
}
```
<!-- /source -->

</details>

---

## Christmas event missions

Two scripts of the Christmas event, unchanged. They spawn the event's own units
by name (`Santa Delivery`, `Gift Home`, `Santa Fighter`), which are not in the
unit list of this document, and they fix the date with `setDate(12, 24)`. The event's
prizes are handed out by the game for rounds started from the event screen,
not by the scripts.

### Gift Delivery

- The player's aircraft is replaced by the sleigh: `spawnUnit(SLEIGH, ..., true)` seats the player in it.
- Fifteen apartment blocks each carry a lockable target on the roof. A gift that lands on or by the building counts (`world.onTrigger`), the target is retired with `units.retire`, and `hud.markTarget` and `hud.feed` show what is left.
- Five deliveries call `mission.win()`. `setPlayerRespawn(3)` returns a lost sleigh to the start without resetting the homes.

Raw file: [`src/Christmas_GiftDelivery.js`](examples/src/Christmas_GiftDelivery.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Christmas_GiftDelivery.js -->
```js
// MissionFormatVersion: 1
// Description: Christmas event. Fly the sleigh over Donetsk and deliver gifts to any five homes.
// The player's aircraft is replaced by the sleigh (six reindeer; gifts for bombs, plain and
// GPS-guided: they hurt nothing). Fifteen apartment blocks of the town are the homes: each carries a
// lockable target on its roof, so the sleigh locks the building and drops. A gift that lands on or
// by the building counts and the building is a target no longer. Five deliveries win; a lost sleigh
// returns to the start without resetting the homes. All coordinates are absolute.
const TEAM_SANTA = 2;
const TEAM_HOMES = 1;
const SLEIGH = "Santa Delivery";
const HOME = "Gift Home";
const DELIVERY_GOAL = 5;
// Where the round opens: over the fields west of the first home, flying east towards it.
const START = { x: 2300, y: 230, z: 1450, bearing: 90 };
// The homes: roof centre x, roof top y, z of the apartment blocks, including three in the lit
// courtyards of District C. Survey again from their colliders if buildings move.
const HOMES = [
    [3533.1, -17.7, 814.2],
    [4587.4, 37.5, 923.0],
    [5013.7, 35.6, 753.6],
    [5402.5, 25.9, 528.1],
    [5682.8, 12.1, 806.1],
    [5928.3, 36.4, 504.8],
    [6075.1, 12.0, 966.6],
    [6539.0, 30.3, 911.7],
    [6815.3, 41.4, 517.5],
    [4779.5, -6.9, 1954.5],
    [3501.9, 32.7, 3710.3],
    [3142.4, 24.0, 4359.0],
    [829.2, 42.1, 3329.2],
    [495.4, 28.1, 3094.3],
    [587.8, 38.5, 2881.2]
];
// A gift counts when it comes down this close to the roof centre (the gift's own reach, 21 m, on
// top): the whole roof of a 40 m block and the pavement around it.
const HOME_RADIUS = 24;

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_SANTA);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(true);
    // Christmas Eve after dark, with snow falling.
    mission.setDate(12, 24);
    mission.setTime(19 + Math.floor(Math.random() * 3), 0);
    mission.setWeather("Snow");
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition("Aircraft", START.x, START.y, START.z, START.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    // isPlayer = true seats the player in the sleigh and replaces the aircraft setPlayerType spawned.
    mission.spawnUnit(SLEIGH, START.x, START.y, START.z, START.bearing, TEAM_SANTA, true, 1.0, 1.0);

    mission.setPlayerRespawn(3);
    const objective = missionObjective();
    let delivered = 0;
    function show() {
        objective("Gifts delivered", " " + delivered + " / " + DELIVERY_GOAL);
    }
    show();

    HOMES.forEach(function (home) {
        const target = mission.spawnUnit(HOME, home[0], home[1], home[2], 0, TEAM_HOMES, false, 1.0, 1.0);
        hud.markTarget(target);
        // A gift's landing reaches the sensor as a contact from the gift itself (a unit named "gift").
        const sensor = world.create("empty", { name: "Gift sensor", x: home[0], y: home[1], z: home[2],
            collider: "trigger", colliderRadius: HOME_RADIUS });
        let done = false;
        world.onTrigger(sensor, function (e) {
            if (done || delivered >= DELIVERY_GOAL || !e.unit || e.player) {
                return;
            }
            if (units.get(e.unit).name !== "gift") {
                return;
            }
            done = true;
            delivered++;
            units.retire(target);
            hud.feed("Gifts delivered");
            world.destroy(sensor);
            show();
            if (delivered >= DELIVERY_GOAL) {
                mission.win();
            }
        });
    });
}
```
<!-- /source -->

</details>

### Santa Dogfight

- A duel in 28 lines: the player gets a MiG-29 with `LOADOUT.AIR_TO_AIR` whatever they own, and the sleigh is told to fight with `units.dogfight`.
- `setDate(12, 24)` and `setTime(19, 0)` make it the evening of Christmas Eve.

Raw file: [`src/Christmas_SantaDogfight.js`](examples/src/Christmas_SantaDogfight.js).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Christmas_SantaDogfight.js -->
```js
// MissionFormatVersion: 1
// Description: Fly a MiG-29 in a duel over Donetsk on Christmas Eve.
const TEAM_PLAYER = 3;
const TEAM_SANTA = 4;
const START = { x: 1500, y: 3400, z: 3600, bearing: 90 };

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setRevealAllEnemies(true);
    mission.setDate(12, 24);
    mission.setTime(19, 0);
    mission.setWeather("Cloudy 0");
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition("Aircraft", START.x, START.y, START.z, START.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    mission.spawnUnit("mig-29", START.x, START.y, START.z, START.bearing, TEAM_PLAYER, true, 1, 1, "", LOADOUT.AIR_TO_AIR);

    // Start about 1.5 km apart on offset, opposing courses.
    // Santa can engage or evade missiles before the first crossing.
    const santa = mission.spawnUnit("Santa Fighter", START.x + 1414, START.y + 30, START.z + 500, 270, TEAM_SANTA, false);
    units.dogfight(santa);
}
```
<!-- /source -->

</details>

---

## Ace Combat (1 vs 4)

A head-on merge over Mostar: you against four F-15s forced into dogfight mode.

<!-- screenshot: example-ace-combat.jpg -->
![Ace Combat (1 vs 4)](assets/img/example-ace-combat.jpg)

- Explicit enemy coordinates chosen so both sides start pointed at each other.
- Keeps the four `spawnUnit` handles and calls `units.dogfight` on each, so the F-15s hunt air targets instead of their default ground attack.
- The handles are `null` in the editor's parse pass, so the dogfight switch sits behind the `isGameplay` guard.

Aircraft player on Blue, enemies on Red, `EliminateAllEnemies`.

### Source

Raw file: [`src/AceCombat.js`](examples/src/AceCombat.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/AceCombat.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Ace Combat 1v4
// Category: battle
// Description: 1 vs 4 dogfight over Mostar — shoot down all four F-15 Eagles.
// ============================================
// ACE COMBAT — 1 vs 4 dogfight over Mostar
// Player: your equipped jet (Blue team).
// Enemy: 4x F-15 Eagle (Red team), forced into Dogfight (units.dogfight)
//        so they pursue the player instead of the default ground-attack AI.
// Win: shoot down all four F-15s.
// Sandboxed mission API only (Docs/MissionScripting.md).
// ============================================

const TEAM_BLUE = 4; // player
const TEAM_RED = 3;  // enemies

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_BLUE);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(14, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Mostar");
}

function SpawnUnits() {
    // Explicit enemy placement — head-on merge with the player.
    // The player spawns at ~(123, 1365, 6516) facing -Z. The default air spawn
    // point faces -Z too, so the enemy flight would start with its back to the
    // player and stall trying to whip around 180deg. Instead we hand-place the
    // four F-15s ahead of the player (lower Z) facing +Z (rotY 0), so both
    // sides begin pointed at each other. Altitude is held at 1350m — above the
    // ~1235m ridge line in this corridor, just under the player for a slight
    // height advantage.
    const enemies = [
        { x: -600, y: 1350, z: 4000, rotY: 0 },
        { x: -200, y: 1350, z: 4150, rotY: 0 },
        { x:  200, y: 1350, z: 4150, rotY: 0 },
        { x:  600, y: 1350, z: 4000, rotY: 0 },
    ];
    const spawned = [];
    for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        spawned.push(mission.spawnUnit("f-15", e.x, e.y, e.z, e.rotY, TEAM_RED, false, 1.0, 1.0));
    }

    // The rest only makes sense during real gameplay.
    if (!mission.isGameplay) return;

    // Enemy air units default to SmartCAS (ground attack) and would ignore the
    // player's jet. Force every AI fighter into Dogfight so they engage the
    // player. Target acquisition is automatic by opposing team (Red vs Blue).
    for (let i = 0; i < spawned.length; i++) {
        if (spawned[i]) {
            units.dogfight(spawned[i]);
        }
    }
}
```
<!-- /source -->

</details>


---

## Combined Arms

Armour, SAMs, jets, gunships and warships on both sides of Island1, with explicit coordinates from a terrain scan.

<!-- screenshot: example-combined-arms.jpg -->
![Combined Arms](assets/img/example-combined-arms.jpg)

- `setPlayerStartPosition` in `Init` anchors the player's group.
- `setSpectateOnDeath(true)` so the battle continues after the player dies.
- An observer logs every unit from `units.list()` every 10 s on a `setInterval`, and a line for each death through `units.onDeath`, a handy debugging pattern.
- Shows realistic engagement distances per unit class on a small island.

Blue (4) versus Red (3), `EliminateAllEnemies`.

### Source

Raw file: [`src/CombinedArms_Island1.js`](examples/src/CombinedArms_Island1.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/CombinedArms_Island1.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Combined Arms
// Category: battle
// Description: Unified battlefield prototype — armour, SAM, jets, gunships and warships clash on Island1.
// ============================================
// COMBINED ARMS — unified battlefield prototype v2
// BLUE (team 4, player): tank + Patriot + M1 Abrams + frigate + F-16 + AH-64
// RED  (team 3, enemy): 2x T-90A + Tunguska + destroyer + 2x MiG-29 + Mi-24
//
// v2 (2026-08-01): direct-coordinate spawn layout designed from a 50m terrain
// scan of Island1 (land spans x -1250..-350, z 1050..1850; water Y 310.33).
// Engagement distances per class (playtest round 2 findings):
//   ground vs ground  ~0.9 km  (island's physical maximum, SW tip vs E lobe)
//   fleet vs fleet    ~1.9 km  (just inside the 2 km surface gun gate)
//   each fleet to the enemy beach ~1.3-1.4 km (shore bombardment works)
//   jets ~5 km out, helis ~2.2-2.7 km behind their own fleets
// Player death no longer ends the round while allies fight on
// (mission.setSpectateOnDeath) — the camera follows the survivors.
// Embedded [UBF] observer logs the whole battle state every 10s and every
// unit death, from units.list() (sandboxed mission API only,
// Docs/MissionScripting.md; log lines carry the "[Mission] " prefix).
// ============================================

const BLUE = 4; // player side
const RED = 3;  // enemy side

async function Init() {
    mission.setPlayerType("Ground", BLUE);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(11, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Island1"); // only map with both ground and sea
    // Player anchors the BLUE ground group on the southwest tip, facing the
    // RED ground group on the east lobe.
    mission.setPlayerStartPosition("Ground", -1150, mission.getTerrainHeight(-1150, 1150), 1150, 47);
}

function SpawnUnits() {
    mission.setSpectateOnDeath(true);

    // --- BLUE ground group: southwest tip around the player ---
    mission.spawnUnit("m1-abrams", -1080, mission.getTerrainHeight(-1080, 1120), 1120, 47, BLUE, false, 1.0, 1.0);
    mission.spawnUnit("patriot", -1220, mission.getTerrainHeight(-1220, 1210), 1210, 47, BLUE, false, 1.0, 1.0);

    // --- RED ground group: east lobe, ~0.9 km from the BLUE tip ---
    mission.spawnUnit("t-90a", -550, mission.getTerrainHeight(-550, 1600), 1600, 227, RED, false, 1.0, 1.0);
    mission.spawnUnit("t-90a", -500, mission.getTerrainHeight(-500, 1500), 1500, 227, RED, false, 1.0, 1.0);
    mission.spawnUnit("2k22-tunguska", -650, mission.getTerrainHeight(-650, 1700), 1700, 227, RED, false, 1.0, 1.0);

    // --- NAVY: BLUE fleet southwest offshore, RED fleet east offshore.
    //     ~1.9 km apart so the ships can actually duel (2 km surface gun gate),
    //     and each fleet reaches the enemy beach for shore bombardment. ---
    const waterY = 310.33;
    mission.spawnUnit("frigate", -1700, waterY, 800, 90, BLUE, false, 1.0, 1.0);
    mission.spawnUnit("destroyer-class", 100, waterY, 1450, 270, RED, false, 1.0, 1.0);

    // --- RED air group: air spawn corridor ~5 km south, staggered in depth ---
    const air = mission.getAirSpawnPoint();
    const airRot = mission.getAirSpawnPointRotY();
    for (let i = 0; i < 2; i++) {
        mission.spawnUnit("mig-29", air.x + i * 200 - 100, Math.max(air.y, 600), air.z + i * 600, airRot, RED, false, 1.0, 1.0);
    }

    // --- Gunships: spawned behind their own fleets, outside immediate SAM reach ---
    mission.spawnUnit("mi-24", 1200, 350, 2400, 227, RED, false, 1.0, 1.0);
    mission.spawnUnit("ah-64", -2400, 350, 300, 47, BLUE, false, 1.0, 1.0);

    // --- BLUE air cover over the friendly fleet, facing the RED air corridor ---
    const toAirRot = Math.atan2(air.x - (-2200), air.z - 300) * 180 / Math.PI;
    mission.spawnUnit("f-16", -2200, 1250, 300, toAirRot, BLUE, false, 1.0, 1.0);

    // Everything below only makes sense during real gameplay.
    if (!mission.isGameplay) return;
    SetupObserver();
}

// ---------- [UBF] battle observer ----------
// Full state snapshot every 10s, and a DEAD line for every unit that dies
// (deaths are signalled immediately; a despawn is noticed at the next snapshot).
function SetupObserver() {
    const startedAt = game.time();
    const living = new Map(); // unit handle number -> last seen alive entry

    function logDead(u) {
        console.log("[UBF] DEAD t=" + Math.round(game.time()) + "s " + u.name + " team=" + u.team);
    }

    function observe(all) {
        const seen = new Set();
        for (let i = 0; i < all.length; i++) {
            const u = all[i];
            seen.add(u.h);
            if (u.alive && !living.has(u.h)) {
                living.set(u.h, u);
                units.onDeath(u, function () {
                    if (living.delete(u.h)) logDead(u);
                });
            } else if (!u.alive && living.has(u.h)) {
                living.delete(u.h);
                logDead(u);
            }
        }
        for (const [h, u] of living) {
            if (!seen.has(h)) {
                living.delete(h);
                logDead(u);
            }
        }
    }

    observe(units.list());
    player.onUnit(function () { observe(units.list()); });
    function sample() {
        const all = units.list();
        observe(all);
        const fps = Math.round(1 / Math.max(game.frameDelta(), 0.0001));
        let lines = "[UBF] ===== t=" + Math.round(game.time() - startedAt) + "s units=" + all.length + " fps=" + fps + " =====";
        for (let i = 0; i < all.length; i++) {
            const u = all[i];
            const p = u.position;
            // hp and the AI's current target are not exposed by the mission API.
            const line = "[UBF] " + u.name + " team=" + u.team + " type=" + u.type
                + " alive=" + u.alive
                + " pos=(" + Math.round(p.x) + "," + Math.round(p.y) + "," + Math.round(p.z) + ")";
            lines += "\n" + line;
        }
        console.log(lines);
    }
    setTimeout(function () { sample(); setInterval(sample, 10000); }, 5000);
}
```
<!-- /source -->

</details>


---

## Ground battle

A tank column advances on your position. Weighted unit pools pick the enemy armour and your allies.

<!-- screenshot: example-ground-battle.jpg -->
![Ground battle](assets/img/example-ground-battle.jpg)

- `weightedPick` and `randomPick` from Common.js for variety between rounds.
- A `columnSlot` helper arranges units in a column behind a spawn point.
- The file starts with the reference comment the Mission Editor writes into saved missions.

Ground player, `EliminateAllEnemies`.

### Source

Raw file: [`src/Ground2GroundBattle.js`](examples/src/Ground2GroundBattle.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Ground2GroundBattle.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Ground Battle
// Category: battle
// ============================================
// Mission Script v0.1
// ============================================
//
// --- Callbacks ---
// async function Init()      : Setup map, time, weather, playerType (required)
// function SpawnUnits()       : Spawn enemies and allies (required)
// function SpawnBoss()        : Boss variant spawn (optional)
// function OnUnitDead(unit)   : Called when any unit dies (optional)
// function OnGameEnd(won)     : Called on game end (optional)
//
// --- Init APIs ---
// await mission.loadMap("mapName")             : "random" for random map
// mission.setTime(hour, minute)                : hour 0-23, minute 0-59
// mission.setWeather("weatherName")
// mission.setPlayerType("type", team)          : Ground, Aircraft, Helicopter, Ship | team: 1=Ground 2=Air 3=Red 4=Blue
// mission.setWinCondition("type")              : EliminateAllEnemies, SurviveForTime, KillTargets, ReachDestination
// mission.setPlayerStartPosition("type", x, y, z, rotY)
//
// --- Spawn APIs ---
// mission.spawnUnit(unitId, x, y, z, rotY, team, isPlayer, hpMultiplier, speedMultiplier)
// mission.spawnObject(objectId, x, y, z, rotY, jsonParams?)
//
// --- Teams ---
// 0=None, 1=Ground(+Navy), 2=Air(+Heli), 3=Red, 4=Blue
// ============================================

// Ground2GroundBattle Mission Script
// Player: Ground unit, Enemies: Ground armor column, Allies: Ground units
// Enemy tanks advance on the player using the driver AI and hold at
// engagement range, so the fight comes to you.

// ============================================
// Unit Pools
// ============================================
const enemyArmorPool = [
    { name: "t-72",      weight: 5 },
    { name: "t-90a",     weight: 3 },
    { name: "type-99",   weight: 3 },
    { name: "m1-abrams", weight: 2 },
];
const enemyLightPool = ["apc", "apc-2", "humvee", "toyota-pickup"];

const allyArmorPool = [
    { name: "m1-abrams", weight: 4 },
    { name: "t-90a",     weight: 3 },
    { name: "type-99",   weight: 3 },
];
const allyLightPool = ["apc-2", "humvee"];

// ============================================
// Team Constants
// ============================================
const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// ============================================
// Init
// ============================================
async function Init() {
    mission.setPlayerType("Ground", TEAM_GROUND);
    // Open desert: the driving AI has no pathfinding and the LOS check reads
    // buildings as terrain, so city maps stall the whole battle.
    await mission.loadMap("Kuwait");
    const t = weightedPick(timePool);
    mission.setTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// ============================================
// SpawnUnits - Ground2GroundBattle
// Enemies: MBTs 3-4 + light vehicles 2-3 at ground spawn points,
//          they close in on the player with the driving AI.
// Allies: tanks 1-2 at spawn points + light escorts 1-2 near player.
//
// Units spawn in a tight column behind each spawn point instead of a wide
// random scatter: a 30-60m scatter kept landing vehicles on buildings and
// riverbeds (city maps), where they flip on spawn and die instantly.
// Spawn points sit on drivable ground, so the column stays on it.
// ============================================

// Column slot i behind a spawn point facing rotY (degrees):
// 18m spacing straight back, +-3m lateral jitter.
// Y is the surface height; the spawner rests each vehicle's collider bottom
// on the surface, so no manual lift is needed here.
function columnSlot(sp, rotY, i) {
    const rad = rotY * Math.PI / 180;
    const fwdX = Math.sin(rad);
    const fwdZ = Math.cos(rad);
    const back = i * 18;
    const side = randomRange(-3, 4);
    const x = sp.x - fwdX * back + fwdZ * side;
    const z = sp.z - fwdZ * back - fwdX * side;
    return { x: x, y: mission.getTerrainHeight(x, z), z: z };
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const playerRotY = mission.getPlayerGroundStartRotY();

    // Sort spawn points by distance from the player: enemies take the far ones
    // (so the armor column has to advance on you), allies take the near ones.
    const groundCount = mission.getGroundSpawnPointCount();
    const byDistance = [];
    for (let i = 0; i < groundCount; i++) {
        const sp = mission.getGroundSpawnPoint(i);
        const dx = sp.x - playerSp.x;
        const dz = sp.z - playerSp.z;
        byDistance.push({ idx: i, d2: dx * dx + dz * dz });
    }
    byDistance.sort((a, b) => b.d2 - a.d2); // farthest first

    // Enemy armor column at the farthest spawn point, light vehicles trailing.
    // The column is pulled back extra distance behind the spawn point so the
    // battle opens with an approach march instead of an instant 2km gun duel
    // (the halt-fire doctrine stops them once they see a target inside 2km).
    const enemyIdx = byDistance[0].idx;
    const enemySp = mission.getGroundSpawnPoint(enemyIdx);
    const enemyRotY = mission.getGroundSpawnPointRotY(enemyIdx);
    const rad = enemyRotY * Math.PI / 180;
    let pullback = 900;
    while (pullback > 0) {
        const bx = enemySp.x - Math.sin(rad) * pullback;
        const bz = enemySp.z - Math.cos(rad) * pullback;
        if (mission.getTerrainHeight(bx, bz) != 0) {
            break;
        }
        pullback -= 100; // off the map: creep back toward the spawn point
    }
    const pulledSp = {
        x: enemySp.x - Math.sin(rad) * pullback,
        y: enemySp.y,
        z: enemySp.z - Math.cos(rad) * pullback,
    };
    const armorCount = randomRange(3, 5);
    const lightCount = randomRange(2, 4);
    for (let i = 0; i < armorCount; i++) {
        const unit = weightedPick(enemyArmorPool).name;
        const p = columnSlot(pulledSp, enemyRotY, i);
        mission.spawnUnit(unit, p.x, p.y, p.z, enemyRotY, TEAM_AIR, false, 1.0);
    }
    for (let i = 0; i < lightCount; i++) {
        const unit = randomPick(enemyLightPool);
        const p = columnSlot(pulledSp, enemyRotY, armorCount + i);
        mission.spawnUnit(unit, p.x, p.y, p.z, enemyRotY, TEAM_AIR, false, 1.0);
    }

    // Ally tank column at the spawn point closest to the player
    const allyIdx = byDistance[byDistance.length - 1].idx;
    const allySp = mission.getGroundSpawnPoint(allyIdx);
    const allyRotY = mission.getGroundSpawnPointRotY(allyIdx);
    const allyTankCount = randomRange(1, 3);
    for (let i = 0; i < allyTankCount; i++) {
        const unit = weightedPick(allyArmorPool).name;
        const p = columnSlot(allySp, allyRotY, i);
        mission.spawnUnit(unit, p.x, p.y, p.z, allyRotY, TEAM_GROUND, false, 1.0);
    }

    // Light escorts in column behind the player start
    const escortCount = randomRange(1, 3);
    for (let i = 0; i < escortCount; i++) {
        const unit = randomPick(allyLightPool);
        const p = columnSlot(playerSp, playerRotY, i + 1);
        mission.spawnUnit(unit, p.x, p.y, p.z, playerRotY, TEAM_GROUND, false, 1.0);
    }
}
```
<!-- /source -->

</details>


---

## Long-Range Fires

Two fire groups 55 km apart on Kuwait. Nobody sees the other side: every shot is a coordinate fire mission.

- You start in your own equipped ground vehicle behind a Smerch battery and its air defence; what you can do depends on what you brought.
- Every unit holds its position with `mission.setUnitHoldPosition`; the AI launchers pick their own fire missions.
- Reinforcements for both sides arrive on `setTimeout` deadlines.
- A `hud.text` status line counts the launchers left on each side with `units.living`, and the round is decided by them (`Manual` win condition, `setSpectateOnDeath(true)`).

Ground player on Blue (4) against Red (3).

### Source

Raw file: [`src/LongRangeFires_Kuwait.js`](examples/src/LongRangeFires_Kuwait.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/LongRangeFires_Kuwait.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Long-Range Fires
// Category: battle
// Description: Long-range fires on Kuwait — your ground vehicle with a Smerch battery and its air defence against a Russian Iskander and Smerch group 55 km east.
// ============================================
// Long-Range Fires (Kuwait, 55 km)
//
// Two fire groups face each other across 55 km of desert. Nobody sees the other
// side; every shot is a coordinate fire mission.
//
//   BLUE (you, west)   your own ground vehicle (whatever you have equipped)
//                      behind the battery, 3x BM-30 Smerch, Patriot, Buk-M1,
//                      Tor, M163, supply trucks
//   RED  (east)        2x BM-30 Smerch, Iskander-M, Tor, Buk-M1, Tunguska,
//                      Shilka, Krasukha-4, supply trucks
//   WAVES              at 2:30 a second Red battery (Iskander-M + Smerch) sets
//                      up 62 km north-east; at 2:00 one more Blue Smerch arrives
//
// Enemy positions are revealed (setRevealAllEnemies stays on), so both sides'
// AI launchers lay fire missions on enemy launchers first, then on anything
// else in range. 9M542 rockets reach 40-120 km (CEP 10 m), the 9M723
// Iskander 50-500 km (CEP 7 m). Each side's air defence engages what comes in.
//
// You start in your equipped ground vehicle behind the battery; the whole
// battery stays with the AI. In a Smerch or an Iskander you join the fire
// missions (and count as one of the Blue launchers); in an air defence vehicle
// you help shield the battery; anything else watches the duel up close.
//
// SMERCH: open the fire map (tactical display) in the gunner seat, pick a point
// on an enemy launcher 55 km east, wait for READY, FIRE ONE or SALVO. The
// launcher only traverses 30 degrees each side, so the battery faces east.
// A launcher that has fired is a target: drive off a few hundred metres and the
// incoming fire mission lands on the empty spot.
//
// Win: every Red launcher of both batteries destroyed, or at the 6:00 time
// limit fewer Red launchers left than Blue ones (no resupply: a Smerch reload
// takes 20 min, an Iskander-M reload 16 min).
// Lose: every Blue launcher destroyed (yours included if you drive one), or
// the time limit runs out without the edge. You keep spectating your battery
// after your own vehicle dies.
// ============================================

const BLUE = 4;
const RED = 3;

// Battery centres, absolute map coordinates. Kuwait is 125 km square around
// (0, 0); the Blue battery sits on the detailed centre tile, Red 55 km east.
const BLUE_X = -1500;
const BLUE_Z = 0;
const RED_X = 53500;
const RED_Z = 0;
const RED2_X = 52000;
const RED2_Z = 33000;
const FACE_EAST = 90;
const FACE_WEST = 270;

// Offsets from a battery centre: x = towards the enemy, z = across the front.
// Launchers sit a few hundred metres apart (one salvo can't take out the whole
// battery), air defence screens them from the enemy side.
const BLUE_UNITS = [
    { id: "bm-30-smerch",  x:  200, z:  450 },
    { id: "bm-30-smerch",  x:  150, z: -500 },
    { id: "bm-30-smerch",  x: -1300, z:   0 },
    { id: "patriot",       x: -600, z:  300 },
    { id: "buk-m1",        x:  900, z: -400 },
    { id: "9k332-tor",     x:  600, z:  200 },
    { id: "m163-vads",     x:  350, z:  -50 },
    { id: "hemtt",         x: -1800, z:  600 },
    { id: "hemtt",         x: -1850, z:  450 },
];

const BLUE_WAVE = [
    { id: "bm-30-smerch",  x:  -400, z: 1200 },
];

const RED_UNITS = [
    { id: "bm-30-smerch",  x:    0, z:  400 },
    { id: "bm-30-smerch",  x: -150, z: -500 },
    { id: "iskander",      x: -1600, z:  900 },
    { id: "9k332-tor",     x:  500, z:    0 },
    { id: "buk-m1",        x:  300, z:  900 },
    { id: "2k22-tunguska", x:  350, z: -700 },
    { id: "shilka",        x: -800, z:   50 },
    { id: "krasukha-4",    x: -2400, z:    0 },
    { id: "hemtt",         x: -2000, z:  500 },
    { id: "hemtt",         x: -2100, z: -400 },
];

const RED_WAVE = [
    { id: "iskander",      x: -900, z:  300 },
    { id: "bm-30-smerch",  x:    0, z: -350 },
    { id: "9k332-tor",     x:  400, z:    0 },
];

const LAUNCHERS = ["bm-30-smerch", "iskander"];
const BLUE_WAVE_TIME = 120;
const RED_WAVE_TIME = 150;
const TIME_LIMIT = 360;

async function Init() {
    mission.setPlayerType("Ground", BLUE);
    // The player's own vehicle starts behind the battery, beside the reserve
    // launcher: (BLUE_X - 1100, -700), ground 7.4 m, facing east. Literal
    // numbers before the await (Init runs synchronously only up to the first
    // await): a getTerrainHeight call right after loadMap still read 0 here (no
    // ground collider yet), which put the vehicle 7 m under the ground and it
    // fell through the map.
    mission.setPlayerStartPosition("Ground", -2600, 7.4, -700, 90);
    mission.manual();
    mission.setTime(7, 40);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
}

// Battery-local offset -> absolute point. Blue's "towards the enemy" is +x,
// Red's is -x; "across" is mirrored with it so both layouts read the same.
function place(centreX, centreZ, forward, u) {
    const x = centreX + u.x * forward;
    const z = centreZ + u.z * forward;
    return { x: x, y: mission.getTerrainHeight(x, z), z: z };
}

// Facing from a battery centre towards the other side's centre, in degrees.
function facing(fromX, fromZ, toX, toZ) {
    return Math.atan2(toX - fromX, toZ - fromZ) * 180 / Math.PI;
}

function spawnSide(list, centreX, centreZ, forward, rotY, team, launchers) {
    for (let i = 0; i < list.length; i++) {
        const u = list[i];
        const p = place(centreX, centreZ, forward, u);
        const h = mission.spawnUnit(u.id, p.x, p.y, p.z, rotY, team, false, 1.0, 1.0);
        if (h) {
            mission.setUnitHoldPosition(h, true);
        }
        if (h && LAUNCHERS.indexOf(u.id) >= 0) {
            launchers.push(h);
        }
    }
}

const blueLaunchers = [];
const redLaunchers = [];

function SpawnUnits() {
    mission.setSpectateOnDeath(true);
    spawnSide(BLUE_UNITS, BLUE_X, BLUE_Z, 1, FACE_EAST, BLUE, blueLaunchers);
    spawnSide(RED_UNITS, RED_X, RED_Z, -1, FACE_WEST, RED, redLaunchers);
    if (!mission.isGameplay) return;
    RunBattle();
}

function RunBattle() {
    // A player who brought a Smerch or an Iskander counts with the battery.
    const me = player.unit();
    if (me) {
        const vehicles = units.get([me].concat(blueLaunchers, redLaunchers));
        if (vehicles.slice(1).some(function (u) { return u.name === vehicles[0].name; })) {
            blueLaunchers.push(me);
        }
    }
    const status = hud.text({
        anchor: "top", x: 0, y: -70, w: 900, h: 60,
        text: "", size: 40, bold: true, outline: true, textColor: [1, 1, 1, 1],
    });
    const banner = hud.text({
        anchor: "top", x: 0, y: -140, w: 1400, h: 60,
        text: "", size: 44, bold: true, outline: true, textColor: [1, 0.85, 0.3, 1],
    });
    function announce(text) {
        hud.set(banner, { text: text });
        setTimeout(function () { hud.set(banner, { text: "" }); }, 5000);
    }

    let blueWaveDone = false;
    let redWaveDone = false;
    let ended = false;
    const startedAt = game.time();
    function check() {
        if (ended) return;
        const t = game.time() - startedAt;
        if (!blueWaveDone && t >= BLUE_WAVE_TIME) {
            blueWaveDone = true;
            spawnSide(BLUE_WAVE, BLUE_X, BLUE_Z, 1, FACE_EAST, BLUE, blueLaunchers);
            announce("SMERCH REINFORCEMENT IN POSITION");
        }
        if (!redWaveDone && t >= RED_WAVE_TIME) {
            redWaveDone = true;
            spawnSide(RED_WAVE, RED2_X, RED2_Z, -1, facing(RED2_X, RED2_Z, BLUE_X, BLUE_Z), RED, redLaunchers);
            announce("NEW ENEMY BATTERY 62 KM NORTH-EAST");
        }
        const blue = units.living(blueLaunchers).length;
        const red = units.living(redLaunchers).length;
        const left = Math.max(0, Math.ceil(TIME_LIMIT - t));
        const clock = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
        hud.set(status, { text: "ENEMY LAUNCHERS " + red + "   OURS " + blue + "   " + clock });
        if (red === 0 && redWaveDone) {
            ended = true;
            setTimeout(function () { mission.win(); }, 4000);
        } else if (blue === 0) {
            ended = true;
            setTimeout(function () { mission.fail(); }, 4000);
        } else if (left === 0) {
            ended = true;
            if (red < blue) {
                mission.win();
            } else {
                mission.fail();
            }
        }
    }
    check();
    setInterval(check, 500);
}
```
<!-- /source -->

</details>


---

## Cinematic intro

An intro cutscene: the camera tracks the lead enemy jet, then sweeps back to your C-RAM before combat starts.

<!-- screenshot: example-cinematic-intro.jpg -->
![Cinematic intro](assets/img/example-cinematic-intro.jpg)

- `cine.begin()` / `cine.end()` around a small timeline of `setTimeout` deadlines.
- `cine.followUnit` on the first live enemy from `units.list()` for the tracking shot, `cine.moveCamera` to `player.position()` for the sweep, `cine.showSubtitle` for dialogue.
- Everything after the spawns is behind the `isGameplay` guard.

See [Cutscenes](#cutscenes-cine) for the API.

### Source

Raw file: [`src/CinematicIntro_Demo.js`](examples/src/CinematicIntro_Demo.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/CinematicIntro_Demo.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Cutscene Demo
// Category: basic
// ============================================
// CINEMATIC INTRO DEMO — cutscene API example
//
// Shows how mission JS drives an in-game cutscene with the sandboxed
// cine.* API (Docs/MissionScripting.md):
//   cine.begin()  → blocks player input, hides gameplay UI/HUD,
//                   slides in letterbox bars, takes over the camera
//   cine.followUnit / setCamera / moveCamera / setFov → shot control
//   cine.showSubtitle / hideSubtitle                  → dialogue
//   cine.end()    → restores everything, camera blends back
// Game-time deadlines cue the shots; positions are absolute map coordinates.
//
// Scenario: enemy raid inbound. Intro cutscene shows the lead
// jet, then sweeps back to the player's C-RAM before combat.
// ============================================

const TEAM_GROUND = 1;
const TEAM_AIR = 2;

async function Init() {
    mission.setPlayerType("Ground", TEAM_GROUND);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(6, 10);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
}

function SpawnUnits() {
    const raid = ["mig-29", "mig-29", "su-25"];
    const airSp = mission.getAirSpawnPoint();
    const airRotY = mission.getAirSpawnPointRotY();
    for (let i = 0; i < raid.length; i++) {
        const x = airSp.x + (i * 150) - 150;
        const z = airSp.z + (i * 600);
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(airSp.y, terrainY + 250);
        mission.spawnUnit(raid[i], x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0);
    }

    // Cutscenes only exist in real gameplay (the editor parse pass also calls SpawnUnits)
    if (!mission.isGameplay) return;
    runIntroCinematic();
}

function runIntroCinematic() {
    setTimeout(function () {
        const enemy = units.list().find(function (unit) { return unit.alive && unit.team === TEAM_AIR; });
        cine.begin();
        if (enemy) {
            cine.followUnit(enemy, -35, 12, 45);
        }
        cine.showSubtitle("Intel: Enemy raid package inbound from the north.", 4.5);
    }, 1000);
    setTimeout(function () {
        const p = player.position();
        cine.moveCamera(p.x + 30, p.y + 18, p.z - 40, p.x, p.y + 2, p.z, 3.0);
        cine.showSubtitle("HQ: Man the C-RAM. Weapons free!", 4.0);
    }, 5500);
    setTimeout(cine.end, 10000);
}
```
<!-- /source -->

</details>


---

## Drone Defense

You are a rifleman guarding a parked vehicle and three squadmates. Kamikaze FPV quadcopters come in waves; shoot them all down.

<!-- screenshot: example-drone-defense.jpg -->
![Drone Defense](assets/img/example-drone-defense.jpg)

- Infantry player via `spawnUnit("soldier", ..., isPlayer = true, ..., "ak")`.
- `mission.setUnitHoldPosition` keeps the squad in place.
- `units.runWaves` runs the waves: the script only spawns each one on its bearings and counts the ones cleared, then calls `mission.win()` after the last.
- `units.onDeath` on the squad and `units.living` to count who is left.
- Test mode kills waves from script with `units.killAll(handles, seconds)`.

Ground player, `Manual` win condition. The round keeps running after the squad dies as long as you live.

### Source

Raw file: [`src/DroneDefense.js`](examples/src/DroneDefense.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/DroneDefense.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Drone Defense
// Category: battle
// Description: Kamikaze quadcopter defense as infantry — stop FPV drone waves from wiping out your squad.
// ============================================
// DRONE DEFENSE — 카미카제 드론 방어전 (보병)
//
// You are a soldier guarding your squad: one parked vehicle with three
// riflemen taking cover at its flanks (same cluster shape as the Drone
// Strike mode) — everyone holds position, nobody chases anything.
// Kamikaze FPV quadcopters come in low waves and dive on them (the AI
// targets your squadmates before you — you are the last resort target).
// Shoot every drone down before the squad is wiped out.
//
// Player:  soldier, "ak" (press EQUIP / Z first — weapon starts holstered).
//          No MANPADS: an IR seeker cannot lock a tiny electric quad — rifles only, like real counter-FPV.
// Enemies: fpv-drone kamikaze quadcopters closing from 500-700 m, low.
// Win:     clear all 2 waves.
// Lose:    you die. Losing the squad no longer ends the round — you are the
//          drones' last-resort target, so with the squad gone they come for
//          you and you fight on alone.
//
// Self-test (MET autoRun "jsgames"): __gameTest.start() enables test mode.
// TEST_LOSE = false → win path: each wave's drones are killed from JS
//   (units.kill) shortly after spawning; verifies wave progression and the win.
// TEST_LOSE = true → squad-wipe path: nobody defends; the drones wipe the
//   squad and the round must KEEP running (the player is still alive).
//
// The game signals squad deaths and wave completion.
// ============================================

const TEST_LOSE = false;

const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;

const WAVE_DELAY = 6;        // seconds between wave clear and next spawn

// Fixed bearings (compass degrees from the base) so rounds are comparable.
// Each entry is one wave: groups of quadcopters per bearing.
const WAVES = [
    { groups: [{ bearing: 20, count: 3, dist: 500 }] },
    { groups: [{ bearing: 300, count: 2, dist: 550 }, { bearing: 80, count: 2, dist: 650 }] }
];

const DRONE_ALT = 50;

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    mission.setTime(8, 0);
    mission.setWeather("Cloudy 1");
    // FPV games play only on the close-quarters urban maps.
    const maps = ["Mostar", "Donetsk"];
    await mission.loadMap(maps[Math.floor(Math.random() * maps.length)]);
}

function SpawnUnits() {
    const sp = mission.getPlayerGroundStartPosition();
    const bx = sp.x;
    const bz = sp.z;
    const rotY = mission.getPlayerGroundStartRotY();

    // You — AK for the close quads, Stinger as the long-range option.
    const py = mission.getTerrainHeight(bx, bz);
    mission.spawnUnit("soldier", bx, py, bz, rotY, TEAM_ALLY, true, 1.0, 1.0, "ak");

    // The squad you are defending: one parked vehicle with three riflemen
    // hugging its flanks like cover (same cluster shape as the Drone Strike
    // mode), 60m from the player so a drone hit on them doesn't also kill
    // you. Everyone holds position — the squad defends the spot.
    const vehiclePool = ["humvee", "apc-2", "apc", "toyota-pickup"];
    const ax = bx + 55;
    const az = bz + 35;
    const ay = mission.getTerrainHeight(ax, az);
    const vehRotY = 100;
    const allies = [];
    const vehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];
    const v = mission.spawnUnit(vehicle, ax, ay, az, vehRotY, TEAM_ALLY, false, 1.0, 1.0);
    mission.setUnitHoldPosition(v, true);
    allies.push(v);
    const vrad = vehRotY * Math.PI / 180;
    const fwdX = Math.sin(vrad), fwdZ = Math.cos(vrad);
    const rightX = Math.cos(vrad), rightZ = -Math.sin(vrad);
    for (let i = 0; i < 3; i++) {
        let side = 1;
        if (i % 2 === 1) { side = -1; }
        const lat = (2.6 + Math.random() * 1.0) * side;
        const lon = (Math.random() * 2 - 1) * 2.5;
        const x = ax + rightX * lat + fwdX * lon;
        const z = az + rightZ * lat + fwdZ * lon;
        const y = mission.getTerrainHeight(x, z);
        const u = mission.spawnUnit("soldier", x, y, z, randomRange(0, 360), TEAM_ALLY, false, 1.0, 1.0, "ak");
        mission.setUnitHoldPosition(u, true);
        allies.push(u);
    }

    // Everything below is the live wave game — skip in editor preview.
    if (!mission.isGameplay) return;
    SetupWaveGame(bx, bz, allies);
}

function SetupWaveGame(bx, bz, allies) {
    const state = {
        waveUnits: [],
        wavesCleared: 0,
        alliesAlive: units.living(allies).length,
        finished: false,
        testMode: false
    };

    const test = {
        ready: true,
        done: false,
        passed: false,
        log: "",
        start: function () {
            state.testMode = true;
            if (TEST_LOSE) {
                // Lose path: defend nothing, the drones must wipe the squad.
                test.log = "lose-test mode on";
                return;
            }
            // A wave may already be in the air before the harness calls start()
            // (wave 1 spawns 4s in) — arm the kill timer for it too.
            units.killAll(state.waveUnits, 2);
            test.log = "test mode on";
        }
    };
    globalThis.__gameTest = test;

    function spawnPoint(bearing, dist, alt, jitterIndex) {
        // Spread multiple drones of one group along the bearing arc and in depth.
        const spreadDeg = (jitterIndex - 1) * 12;
        const rad = (bearing + spreadDeg) * Math.PI / 180;
        const d = dist + jitterIndex * 120;
        const x = bx + Math.sin(rad) * d;
        const z = bz + Math.cos(rad) * d;
        const groundY = mission.getTerrainHeight(x, z);
        const baseY = mission.getTerrainHeight(bx, bz);
        const y = Math.max(groundY, baseY) + alt;
        const rotToBase = Math.atan2(bx - x, bz - z) * 180 / Math.PI;
        return { x: x, y: y, z: z, rotY: rotToBase };
    }

    function spawnWave(index) {
        const wave = WAVES[index];
        state.waveUnits = [];

        for (let g = 0; g < wave.groups.length; g++) {
            const grp = wave.groups[g];
            for (let i = 0; i < grp.count; i++) {
                const p = spawnPoint(grp.bearing, grp.dist, DRONE_ALT, i);
                state.waveUnits.push(mission.spawnUnit("fpv-drone", p.x, p.y, p.z, p.rotY, TEAM_ENEMY, false, 1.0, 1.0));
            }
        }

        if (state.testMode) {
            if (!TEST_LOSE) {
                units.killAll(state.waveUnits, 2);
            }
            test.log += " | wave" + (index + 1) + " spawned " + state.waveUnits.length;
        }
        return state.waveUnits;
    }

    function finish(won) {
        state.finished = true;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
        if (state.testMode) {
            test.done = true;
            test.passed = won && state.wavesCleared === WAVES.length;
            test.log += " | finished won=" + won + " waves=" + state.wavesCleared + " allies=" + state.alliesAlive;
        }
    }

    units.onDeath(allies, function () {
        state.alliesAlive = units.living(allies).length;
        if (state.alliesAlive === 0 && state.testMode && TEST_LOSE) {
            setTimeout(function () {
                test.passed = !state.finished;
                test.done = true;
                test.log += " | squad wiped, round still running=" + !state.finished;
            }, 3000);
        }
    });
    units.runWaves({ count: WAVES.length, first: 4, next: WAVE_DELAY }, spawnWave,
        function () { state.wavesCleared++; }, function () { finish(true); });
}
```
<!-- /source -->

</details>


---

## Infantry 20 vs 20

Pure infantry firefight, two staggered lines per side. You are one of the twenty.

<!-- screenshot: example-infantry.jpg -->
![Infantry 20 vs 20](assets/img/example-infantry.jpg)

- You go on foot by spawning a `soldier` with `isPlayer = true`; it replaces the vehicle `setPlayerType("Ground")` gave you. (`setPlayerType("Infantry", team)` is the other way: it puts every player on foot without a spawn call.)
- A `spawnLine` helper puts a row of soldiers at a set distance from the player's start; each back row is offset half a step so it shoots through the gaps.
- AI soldiers get a 4x HP multiplier so the fight lasts. The player soldier keeps 1 HP whatever the multiplier.
- The header lists the soldier weapon IDs (`"ak"`, `"stinger"`, `"fpv-drone"`, comma separated for a kit). Set `ENEMY_WEAPON` to `"stinger"` for a practice round: Stinger soldiers are anti-air and never fire at a man on foot.

Ground player, `EliminateAllEnemies`.

### Source

Raw file: [`src/Infantry20v20.js`](examples/src/Infantry20v20.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Infantry20v20.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Infantry 20v20
// Category: battle
// Description: Infantry 20 vs 20 on Mostar — you are one rifleman in two staggered lines per side.
// ============================================
// Infantry Battle 20 vs 20
//
// Pure infantry firefight: you + 19 allied riflemen against 20 enemy riflemen,
// two staggered lines per side, ~280m apart. No vehicles, no aircraft.
//
// HOW YOU END UP ON FOOT
//   mission.spawnUnit("soldier", x, y, z, rotY, team, true, 1.0, 1.0, "ak")
//                                                     ^^^^ isPlayer
// spawnUnit's isPlayer flag seats you in whatever it spawns, so no infantry
// player type is needed: setPlayerType stays "Ground" and the vehicle it
// spawns is replaced the moment this soldier takes over.
// Press EQUIP (Z on keyboard) first: a soldier starts with the weapon
// holstered, and ADS and fire do nothing until it is out.
//
// HP
// All AI soldiers spawn with a 4x HP multiplier — at stock single-digit HP a
// 20-rifle exchange at this range wipes a side in ~10 seconds, which is not a
// game. You stay at 1 HP whatever the multiplier: the soldier prefab has
// PlayerMaxHp = 1 and Unit.Start resets the player's HP to it. One rifle round
// kills you, so use your squad as cover and engage from behind the back line.
//
// SOLDIER WEAPONS
// The last spawnUnit argument is the soldier's kit, by weapon id:
//   "ak"           rifle
//   "stinger"      MANPADS: holds its ground and launches at aircraft only,
//                  it never fires at a man on foot
//   "fpv-drone"    FPV drone controller (see the FPV Operator example)
// Several ids, comma separated ("ak,fpv-drone"), give a kit the change-weapon
// button cycles through. Leave the argument off and the soldier keeps its
// prefab's default weapon.
// Set ENEMY_WEAPON to "stinger" for a practice round: the enemy lines track
// you but never shoot, so you can learn the infantry controls first.
//
// Layout, relative to your ground start position:
//   YOU               1 soldier "ak" at +10m, 15m behind your back line
//   YOUR FRONT LINE   10 allied soldiers at +40m
//   YOUR BACK LINE    9 allied soldiers at +25m
//   ENEMY FRONT LINE  10 soldiers at +320m, facing you
//   ENEMY BACK LINE   10 soldiers at +335m
// Kill all 20 to win.
// ============================================

const TEAM_ALLY = 1;   // Ground
const TEAM_ENEMY = 2;  // Air — any team number other than yours is hostile

const ENEMY_WEAPON = "ak";
const SQUAD_SPACING = 9;
const ALLY_FRONT = 40;
const ALLY_BACK = 25;
const ENEMY_FRONT = 320;
const ENEMY_BACK = 335;

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(9, 30);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Mostar");
}

// A line of soldiers centred on (centerX, centerZ), spread along X.
function spawnLine(count, centerX, centerZ, rotY, team, weaponId) {
    const startX = centerX - ((count - 1) * SQUAD_SPACING) / 2;
    for (let i = 0; i < count; i++) {
        const x = startX + i * SQUAD_SPACING;
        const z = centerZ;
        const y = mission.getTerrainHeight(x, z);
        mission.spawnUnit("soldier", x, y, z, rotY, team, false, 4.0, 1.0, weaponId);
    }
}

function SpawnUnits() {
    const sp = mission.getPlayerGroundStartPosition();
    const rotY = mission.getPlayerGroundStartRotY();

    // You, behind your own lines. isPlayer = true hands this soldier to the
    // player and removes the ground vehicle setPlayerType spawned.
    const py = mission.getTerrainHeight(sp.x, sp.z + 10);
    mission.spawnUnit("soldier", sp.x, py, sp.z + 10, rotY, TEAM_ALLY, true, 1.0, 1.0, "ak");

    // Back lines sit half a step sideways so the rear rank shoots through the gaps
    // instead of into its own front rank's backs.
    const stagger = SQUAD_SPACING / 2;

    // Your side: 10 + 9 = 19 riflemen.
    spawnLine(10, sp.x, sp.z + ALLY_FRONT, rotY, TEAM_ALLY, "ak");
    spawnLine(9, sp.x + stagger, sp.z + ALLY_BACK, rotY, TEAM_ALLY, "ak");

    // Enemy side: 10 + 10 soldiers, facing you.
    spawnLine(10, sp.x, sp.z + ENEMY_FRONT, rotY + 180, TEAM_ENEMY, ENEMY_WEAPON);
    spawnLine(10, sp.x + stagger, sp.z + ENEMY_BACK, rotY + 180, TEAM_ENEMY, ENEMY_WEAPON);
}
```
<!-- /source -->

</details>


---

## FPV Operator

Play the soldier who flies kamikaze drones. Stop an unarmed convoy that is driving straight at you.

<!-- screenshot: example-fpv-operator.jpg -->
![FPV Operator](assets/img/example-fpv-operator.jpg)

- Soldier kit `"ak,fpv-drone"`: hold fire to launch a drone, control jumps to it, dive it into a vehicle.
- A ring of convoy vehicles at three distances, all driven by the normal ground AI toward the player.

Ground player, `EliminateAllEnemies`.

### Source

Raw file: [`src/FPVOperator.js`](examples/src/FPVOperator.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/FPVOperator.js -->
```js
// ============================================
// FPV Operator — play the soldier who flies the kamikaze drone
// Player: infantry with the FPV drone controller (soldierWeapon "fpv-drone").
// Hold the fire button to launch a drone: control and camera jump to it,
// dive it into a vehicle — the warhead pops, the airframe dies with it, and
// you are back in the soldier's boots. 5s later the next drone is ready.
// Targets: an unarmed convoy 450-700m out — they drive straight at you and
// WILL run you over, so stop them with drone strikes before they arrive.
// ============================================

const TEAM_PLAYER = 1;
const TEAM_ENEMY = 2;

async function Init() {
    mission.setPlayerType("Ground", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(12, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Seoul");
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const py = mission.getTerrainHeight(px, pz);

    // You: a soldier carrying a rifle AND the FPV drone controller — the
    // change-weapon button swaps between them.
    mission.spawnUnit("soldier", px, py, pz, 0, TEAM_PLAYER, true, 1.0, 1.0, "ak,fpv-drone");

    // Unarmed convoy in a ring, 450-700m out. Ground AI drives them straight
    // at the soldier — the mission is a race to break the convoy with drone
    // strikes before it rolls over you.
    const targets = ["humvee", "apc-2", "hemtt", "humvee", "apc-2", "hemtt"];
    for (let i = 0; i < targets.length; i++) {
        const angle = (i / targets.length) * Math.PI * 2;
        const dist = 450 + (i % 3) * 125; // 450 / 575 / 700m
        const x = px + Math.cos(angle) * dist;
        const z = pz + Math.sin(angle) * dist;
        const y = mission.getTerrainHeight(x, z);
        const rotY = Math.random() * 360;
        mission.spawnUnit(targets[i], x, y, z, rotY, TEAM_ENEMY, false, 1.0, 1.0);
    }
}
```
<!-- /source -->

</details>


---

## Air Race

A six-ring checkpoint time trial over Kuwait. Fly your equipped jet through every ring; the HUD shows progress and time.

<!-- screenshot: example-air-race.jpg -->
![Air Race](assets/img/example-air-race.jpg)

- `player.onUnit` builds the course as soon as the player's jet exists.
- Each ring is an `"empty"` world object with a circle of sphere children (`collider: "none"`) and an invisible spherical trigger watched with `world.onTrigger`, which accepts `e.player`.
- Trigger detection is backed by a distance check on a 100 ms `setInterval`, so a fast pass cannot be missed. The same timer keeps the clock.
- One `hud.text` for progress and time, only updated when the string changes.
- The course is laid out from `player.position()` and `player.forward()`, with terrain clearance from `mission.getTerrainHeight`.

Aircraft player, `Manual` win condition, `mission.win()` after the last ring.

### Source

Raw file: [`src/AirRace_Kuwait.js`](examples/src/AirRace_Kuwait.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/AirRace_Kuwait.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Air Race
// Category: minigame
// ============================================
// AIR RACE — Checkpoint Time Trial (pure-JS custom game prototype)
//
// Roblox-style demo: every game rule lives in this script, written against
// the sandboxed mission API only (Docs/MissionScripting.md):
//   - mission.*  map/player/win plumbing
//   - world.*    the rings (sphere shapes) and their trigger sensors
//                (world.onTrigger, events arrive one frame later)
//   - hud.*      the race timer text
//   - player.*   the player's aircraft pose
//   - a 10 Hz clock for the HUD and a distance fallback for filtered triggers
// All coordinates are absolute map coordinates.
//
// Player: your equipped aircraft. Fly through all rings, fastest time wins.
// ============================================

const RING_COUNT = 6;
const RING_RADIUS = 60;        // trigger + visual radius (m)
const RING_SEGMENTS = 14;      // spheres forming each ring visual
const SEGMENT_SCALE = 10;      // diameter of each ring sphere (m)
const FIRST_CP_DIST = 600;     // distance from start to first ring (m)
const CP_SPACING = 700;        // distance between rings (m)
const MIN_CLEARANCE = 120;     // min height above terrain (m)
const FINISH_WIN_DELAY = 2.5;  // seconds after finish before mission.win()

const COLOR_ACTIVE = [1, 0.85, 0.1, 1];
const COLOR_PENDING = [0.45, 0.55, 0.75, 1];

async function Init() {
    mission.setPlayerType("Aircraft", 4);
    mission.setWinCondition("Manual");
    mission.setTime(10, 30);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // No floating-origin shifts this round. The script itself doesn't need this
    // any more (the API speaks absolute map coordinates), but the MET "race" test
    // teleports the aircraft to __race.positions as Unity coordinates, which only
    // match map coordinates while the origin stays at zero.
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    // The editor parse pass also calls SpawnUnits (data collection mode).
    // The race only exists in real gameplay.
    if (!mission.isGameplay) return;
    player.onUnit(setupRace);
}

// ---------- small vector helpers (plain arrays) ----------
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vLen(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function vNorm(a) {
    const l = vLen(a);
    if (l < 0.0001) return [0, 0, 1];
    return vScale(a, 1 / l);
}
function vCross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

function setupRace() {
    // ---------- shared state (read by the MET "race" test as JSON) ----------
    const state = {
        current: 0,
        total: RING_COUNT,
        finished: false,
        time: 0,
        winSent: false,
        positions: [],
        lastPassVia: "",
        hudReady: false
    };
    globalThis.__race = state;

    // ---------- course layout from the aircraft start pose ----------
    const spv = player.position();
    const sp = [spv.x, spv.y, spv.z];
    const fwv = player.forward();
    let fwd = vNorm([fwv.x, 0, fwv.z]);
    const right = vNorm(vCross([0, 1, 0], fwd));

    const lateral = [0, 150, -200, 250, -250, 0];
    const climb = [0, 60, -40, 100, -60, 20];

    const centers = [];
    for (let i = 0; i < RING_COUNT; i++) {
        const dist = FIRST_CP_DIST + i * CP_SPACING;
        let p = vAdd(sp, vScale(fwd, dist));
        p = vAdd(p, vScale(right, lateral[i % lateral.length]));
        p[1] = sp[1] + climb[i % climb.length];
        const groundY = mission.getTerrainHeight(p[0], p[2]);
        if (p[1] < groundY + MIN_CLEARANCE) {
            p[1] = groundY + MIN_CLEARANCE;
        }
        centers.push(p);
        state.positions.push({ x: p[0], y: p[1], z: p[2] });
    }

    // ---------- build rings (mission objects live under the stage: cleaned up with the round) ----------
    const rings = [];       // ring root handles
    const segments = [];    // per ring: sphere handles of the visual
    for (let i = 0; i < RING_COUNT; i++) {
        let prev = sp;
        if (i > 0) prev = centers[i - 1];
        const dir = vNorm(vSub(centers[i], prev));
        const u = vNorm(vCross(dir, [0, 1, 0]));
        const v = vCross(u, dir);

        const ring = world.create("empty", {
            name: "RaceRing_" + i,
            x: centers[i][0], y: centers[i][1], z: centers[i][2]
        });

        // visual: spheres arranged in a circle (no collider — it would physically block the aircraft)
        let color = COLOR_PENDING;
        if (i === 0) {
            color = COLOR_ACTIVE;
        }
        const segs = [];
        for (let s = 0; s < RING_SEGMENTS; s++) {
            const ang = (s / RING_SEGMENTS) * Math.PI * 2;
            const off = vAdd(vScale(u, Math.cos(ang) * RING_RADIUS), vScale(v, Math.sin(ang) * RING_RADIUS));
            segs.push(world.create("sphere", {
                name: "seg",
                parent: ring,
                x: off[0], y: off[1], z: off[2],
                scale: SEGMENT_SCALE,
                color: color,
                collider: "none"
            }));
        }
        segments.push(segs);

        // trigger volume: a sphere of RING_RADIUS around the ring centre
        const sensor = world.create("empty", {
            name: "RaceSensor_" + i,
            parent: ring,
            x: 0, y: 0, z: 0,
            collider: "trigger",
            colliderRadius: RING_RADIUS
        });
        const ringIndex = i;
        world.onTrigger(sensor, function (e) {
            if (e.player) {
                passCheckpoint(ringIndex, "trigger");
            }
        });

        rings.push(ring);
    }

    // ---------- HUD (1920x1080 reference pixels, top centre) ----------
    const hudText = hud.text({
        anchor: "top",
        x: 0, y: -60, w: 1100, h: 130,
        text: "",
        size: 40,
        bold: true,
        align: "top",
        textColor: [1, 0.9, 0.2, 1],
        outline: [0, 0, 0, 0.9]
    });
    state.hudReady = true;

    let shownText = null;
    function updateHud() {
        let text = "AIR RACE  " + state.current + "/" + RING_COUNT
            + "   TIME " + state.time.toFixed(1) + "s";
        if (state.finished) {
            text = "FINISH!  " + state.time.toFixed(1) + "s";
        }
        if (text === shownText) {
            return;
        }
        shownText = text;
        hud.set(hudText, { text: text });
    }

    const startedAt = game.time();

    // ---------- race rules ----------
    function passCheckpoint(index, via) {
        if (state.finished) return;
        if (index !== state.current) return;

        state.lastPassVia = via;
        world.set(rings[index], { visible: false });
        state.current++;
        console.log("[AirRace] checkpoint " + state.current + "/" + RING_COUNT + " via " + via);

        if (state.current >= RING_COUNT) {
            state.time = game.time() - startedAt;
            state.finished = true;
            clearInterval(clock);
            setTimeout(function () {
                state.winSent = true;
                mission.win();
            }, FINISH_WIN_DELAY * 1000);
            updateHud();
            return;
        }

        // highlight new active ring
        const segs = segments[state.current];
        for (let s = 0; s < segs.length; s++) {
            world.set(segs[s], { color: COLOR_ACTIVE });
        }
        updateHud();
    }

    const clock = setInterval(function () {
        state.time = game.time() - startedAt;

        // distance check alongside the trigger (also catches a pass the trigger
        // misses, e.g. physics layers filtering the contact)
        if (player.unit()) {
            const pos = player.position();
            const c = state.positions[state.current];
            const dx = pos.x - c.x;
            const dy = pos.y - c.y;
            const dz = pos.z - c.z;
            if (dx * dx + dy * dy + dz * dz < RING_RADIUS * RING_RADIUS) {
                passCheckpoint(state.current, "distance");
            }
        }

        updateHud();
    }, 100);

    updateHud();
    console.log("[AirRace] course ready: " + RING_COUNT + " rings from ("
        + sp[0].toFixed(0) + "," + sp[1].toFixed(0) + "," + sp[2].toFixed(0) + ")");
}
```
<!-- /source -->

</details>


---

## Tetris

A complete Tetris on a HUD board. Clear ten lines to win the round; stack out to lose.

<!-- screenshot: example-tetris.jpg -->
![Tetris](assets/img/example-tetris.jpg)

- The whole game state lives in JS arrays; the board is a grid of `hud.panel` cells and only changed cells are sent to the HUD.
- Gravity is a `setTimeout` that re-arms itself; there is no per-frame loop.
- Keyboard input through `input.onKey`, with hold-to-repeat built from timers, plus four `hud.button`s for touch.
- A big centre `hud.text` for `YOU WIN!` / `GAME OVER`, then a delayed `mission.win()` / `mission.fail()`.
- Debug hooks on `globalThis` let an automated test drive the game.

The map and the player's vehicle are loaded but irrelevant: the panel covers the screen.

### Source

Raw file: [`src/Tetris.js`](examples/src/Tetris.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Tetris.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Tetris
// Category: minigame
// ============================================
// TETRIS — inside a combat flight game.
//
// Absurdity-proof for the pure-JS custom game stack: this mission ignores
// the entire war game and renders a playable Tetris on the mission HUD.
// Everything below is plain mission JS on the sandboxed mission API
// (Docs/MissionScripting.md), no engine access beyond it:
//   - hud.panel / hud.text / hud.button for the board (1920x1080 reference pixels)
//   - game-time deadlines for gravity and key repeats
//   - input.onKey for controls (+ on-screen buttons, hud.onClick)
//   - mission.win()/fail() to end the round
//
// Goal: clear 10 lines to WIN. Stack out = lose.
// Controls: arrows move/rotate, down = soft drop, space = hard drop.
// ============================================

const COLS = 10;
const ROWS = 20;
const CELL = 28;
const TARGET_LINES = 10;
const GRAVITY_SEC = 0.8;
const SOFT_SEC = 0.05;
const END_DELAY = 2.2;

async function Init() {
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setTime(12, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    // Editor parse pass also calls this — only build in real gameplay.
    if (!mission.isGameplay) return;
    setupTetris();
}

function setupTetris() {
    // ---------- piece data ----------
    const PIECES = [
        { size: 4, blocks: [[0, 1], [1, 1], [2, 1], [3, 1]], color: [0.10, 0.85, 0.90] }, // I
        { size: 2, blocks: [[0, 0], [1, 0], [0, 1], [1, 1]], color: [0.95, 0.85, 0.10] }, // O
        { size: 3, blocks: [[1, 0], [0, 1], [1, 1], [2, 1]], color: [0.70, 0.30, 0.90] }, // T
        { size: 3, blocks: [[1, 0], [2, 0], [0, 1], [1, 1]], color: [0.30, 0.85, 0.30] }, // S
        { size: 3, blocks: [[0, 0], [1, 0], [1, 1], [2, 1]], color: [0.90, 0.25, 0.25] }, // Z
        { size: 3, blocks: [[0, 0], [0, 1], [1, 1], [2, 1]], color: [0.25, 0.45, 0.95] }, // J
        { size: 3, blocks: [[2, 0], [0, 1], [1, 1], [2, 1]], color: [0.95, 0.55, 0.15] }  // L
    ];
    // ROT[p][r] = array of [x,y] cells for rotation r
    const ROT = [];
    for (let p = 0; p < PIECES.length; p++) {
        const size = PIECES[p].size;
        const rots = [PIECES[p].blocks];
        for (let r = 1; r < 4; r++) {
            const prev = rots[r - 1];
            const cur = [];
            for (let b = 0; b < prev.length; b++) {
                cur.push([size - 1 - prev[b][1], prev[b][0]]);
            }
            rots.push(cur);
        }
        ROT.push(rots);
    }

    // ---------- game state ----------
    let board = [];
    for (let y = 0; y < ROWS; y++) board.push(new Array(COLS).fill(0));

    const state = {
        hudReady: false,
        score: 0,
        lines: 0,
        locked: 0,
        px: 0,
        py: 0,
        dead: false,
        won: false
    };
    globalThis.__tetris = state;

    let cur = null;             // { p, r, x, y }
    let nextP = Math.floor(Math.random() * PIECES.length);
    let gravityTimer;
    let soft = false;
    let lastDrop = game.time();

    // ---------- core rules ----------
    function collides(p, r, x, y) {
        const blocks = ROT[p][r];
        for (let b = 0; b < blocks.length; b++) {
            const bx = x + blocks[b][0];
            const by = y + blocks[b][1];
            if (bx < 0 || bx >= COLS || by >= ROWS) return true;
            if (by >= 0 && board[by][bx]) return true;
        }
        return false;
    }

    function spawnPiece() {
        cur = { p: nextP, r: 0, x: 3, y: -2 };
        nextP = Math.floor(Math.random() * PIECES.length);
        if (collides(cur.p, cur.r, cur.x, cur.y)) {
            gameOver();
            return;
        }
        syncState();
        paintPreview();
        repaint();
    }

    function move(dx) {
        if (!cur || state.dead || state.won) return;
        if (!collides(cur.p, cur.r, cur.x + dx, cur.y)) {
            cur.x += dx;
            syncState();
            repaint();
        }
    }

    function rotate() {
        if (!cur || state.dead || state.won) return;
        const nr = (cur.r + 1) % 4;
        const kicks = [0, -1, 1, -2, 2];
        for (let k = 0; k < kicks.length; k++) {
            if (!collides(cur.p, nr, cur.x + kicks[k], cur.y)) {
                cur.r = nr;
                cur.x += kicks[k];
                syncState();
                repaint();
                return;
            }
        }
    }

    function stepDown() {
        if (!cur || state.dead || state.won) return;
        if (!collides(cur.p, cur.r, cur.x, cur.y + 1)) {
            cur.y += 1;
            syncState();
            repaint();
        } else {
            lockPiece();
        }
    }

    function hardDrop() {
        if (!cur || state.dead || state.won) return;
        while (!collides(cur.p, cur.r, cur.x, cur.y + 1)) cur.y += 1;
        lockPiece();
    }

    function lockPiece() {
        const blocks = ROT[cur.p][cur.r];
        let above = false;
        for (let b = 0; b < blocks.length; b++) {
            const bx = cur.x + blocks[b][0];
            const by = cur.y + blocks[b][1];
            if (by < 0) { above = true; continue; }
            board[by][bx] = cur.p + 1;
        }
        state.locked++;
        if (above) {
            gameOver();
            return;
        }
        clearLines();
        spawnPiece();
    }

    function clearLines() {
        const kept = [];
        for (let y = 0; y < ROWS; y++) {
            let full = true;
            for (let x = 0; x < COLS; x++) {
                if (!board[y][x]) { full = false; break; }
            }
            if (!full) kept.push(board[y]);
        }
        const n = ROWS - kept.length;
        if (n > 0) {
            while (kept.length < ROWS) kept.unshift(new Array(COLS).fill(0));
            board = kept;
            state.lines += n;
            const scoreTable = [0, 100, 300, 500, 800];
            state.score += scoreTable[Math.min(n, 4)];
            paintScore();
            checkWin();
        }
    }

    function checkWin() {
        if (state.lines >= TARGET_LINES && !state.won && !state.dead) {
            state.won = true;
            finish(mission.win);
            hud.set(bigText, { text: "YOU WIN!" });
            console.log("[Tetris] WIN — " + state.lines + " lines, score " + state.score);
        }
    }

    function gameOver() {
        if (state.dead || state.won) return;
        state.dead = true;
        finish(mission.fail);
        hud.set(bigText, { text: "GAME OVER" });
        console.log("[Tetris] game over — score " + state.score);
    }

    function syncState() {
        if (!cur) return;
        state.px = cur.x;
        state.py = cur.y;
    }

    // ---------- UI (HUD, 1920x1080 reference pixels) ----------
    // Everything is placed from the screen centre, where the board panel sits,
    // so the offsets below are the old panel-local ones.
    function makeImage(x, y, w, h, color) {
        return hud.panel({ x: x, y: y, w: w, h: h, color: color });
    }

    function makeText(x, y, w, h, size, str) {
        return hud.text({
            x: x, y: y, w: w, h: h, text: str, size: size, bold: true,
            align: "center", textColor: [1, 1, 1, 1]
        });
    }

    makeImage(0, 0, 540, 720, [0, 0, 0, 0.78]);

    // board cells (top-left of board at (-250, 290) inside panel)
    const BOARD_LEFT = -250;
    const BOARD_TOP = 290;
    const EMPTY_COLOR = [1, 1, 1, 0.06];
    const pieceColors = [];
    for (let p = 0; p < PIECES.length; p++) {
        const c = PIECES[p].color;
        pieceColors.push([c[0], c[1], c[2], 1]);
    }

    const cellImages = [];
    for (let y = 0; y < ROWS; y++) {
        const row = [];
        for (let x = 0; x < COLS; x++) {
            const cx = BOARD_LEFT + x * CELL + CELL / 2;
            const cy = BOARD_TOP - y * CELL - CELL / 2;
            row.push(makeImage(cx, cy, CELL - 2, CELL - 2, EMPTY_COLOR));
        }
        cellImages.push(row);
    }

    // next-piece preview (4x4)
    makeText(150, 290, 160, 40, 28, "NEXT");
    const PRE = 22;
    const previewImages = [];
    for (let y = 0; y < 4; y++) {
        const row = [];
        for (let x = 0; x < 4; x++) {
            const cx = 110 + x * PRE + PRE / 2;
            const cy = 250 - y * PRE - PRE / 2;
            row.push(makeImage(cx, cy, PRE - 2, PRE - 2, EMPTY_COLOR));
        }
        previewImages.push(row);
    }

    const scoreText = makeText(150, 80, 220, 200, 26,
        "SCORE\n0\n\nLINES\n0/" + TARGET_LINES);
    const bigText = makeText(0, 0, 460, 120, 56, "");
    makeText(0, -345, 520, 30, 18,
        "arrows: move/rotate   down: soft   space: drop");

    function makeButton(label, x, cb) {
        const btn = hud.button({
            x: x, y: -290, w: 74, h: 74, color: [1, 1, 1, 0.14],
            text: label, size: 34, bold: true
        });
        hud.onClick(btn, cb);
    }
    makeButton("<", -195, function () { move(-1); });
    makeButton(">", -115, function () { move(1); });
    makeButton("@", -35, function () { rotate(); });
    makeButton("v", 45, function () { hardDrop(); });

    // ---------- rendering (diffed — only changed cells are sent to the HUD) ----------
    const lastPaint = new Array(ROWS * COLS).fill(-1);

    function repaint() {
        // desired = board + current piece overlay
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                let v = board[y][x];
                if (cur) {
                    const blocks = ROT[cur.p][cur.r];
                    for (let b = 0; b < blocks.length; b++) {
                        if (cur.x + blocks[b][0] === x && cur.y + blocks[b][1] === y) {
                            v = cur.p + 1;
                        }
                    }
                }
                const idx = y * COLS + x;
                if (lastPaint[idx] !== v) {
                    lastPaint[idx] = v;
                    if (v === 0) {
                        hud.set(cellImages[y][x], { color: EMPTY_COLOR });
                    } else {
                        hud.set(cellImages[y][x], { color: pieceColors[v - 1] });
                    }
                }
            }
        }
    }

    const lastPreview = new Array(16).fill(-1);

    function paintPreview() {
        const blocks = ROT[nextP][0];
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                let v = 0;
                for (let b = 0; b < blocks.length; b++) {
                    if (blocks[b][0] === x && blocks[b][1] === y) v = nextP + 1;
                }
                const idx = y * 4 + x;
                if (lastPreview[idx] !== v) {
                    lastPreview[idx] = v;
                    if (v === 0) {
                        hud.set(previewImages[y][x], { color: EMPTY_COLOR });
                    } else {
                        hud.set(previewImages[y][x], { color: pieceColors[v - 1] });
                    }
                }
            }
        }
    }

    function paintScore() {
        hud.set(scoreText, { text: "SCORE\n" + state.score + "\n\nLINES\n" + state.lines + "/" + TARGET_LINES });
    }

    // ---------- input ----------
    const repeats = {};
    function finish(result) {
        clearTimeout(gravityTimer);
        clearTimeout(repeats.leftArrow);
        clearTimeout(repeats.rightArrow);
        setTimeout(result, END_DELAY * 1000);
    }

    function gravity() {
        clearTimeout(gravityTimer);
        if (state.dead || state.won) return;
        let delay = GRAVITY_SEC;
        if (soft) delay = SOFT_SEC;
        gravityTimer = setTimeout(function () {
            lastDrop = game.time();
            stepDown();
            gravity();
        }, Math.max(0, lastDrop + delay - game.time()) * 1000);
    }

    function watchMove(name, dx) {
        input.onKey(name, function (down) {
            clearTimeout(repeats[name]);
            if (!down || state.dead || state.won) return;
            move(dx);
            function repeat() {
                move(dx);
                repeats[name] = setTimeout(repeat, 120);
            }
            repeats[name] = setTimeout(repeat, 370);
        });
    }
    watchMove("leftArrow", -1);
    watchMove("rightArrow", 1);
    input.onKey("upArrow", function (down) { if (down) rotate(); });
    input.onKey("z", function (down) { if (down) rotate(); });
    input.onKey("space", function (down) { if (down) hardDrop(); });
    input.onKey("downArrow", function (down) { soft = down; gravity(); });

    // ---------- debug hooks (used by the MET automated test) ----------
    globalThis.__tetrisDebug = {
        moveLeft: function () { move(-1); },
        moveRight: function () { move(1); },
        rotate: function () { rotate(); },
        hardDrop: function () { hardDrop(); },
        forceLines: function (n) { state.lines += n; paintScore(); checkWin(); }
    };

    gravity();
    spawnPiece();
    paintScore();
    state.hudReady = true;
    console.log("[Tetris] board ready — clear " + TARGET_LINES + " lines to win");
}
```
<!-- /source -->

</details>


---

## Flappy Jet

Flappy Bird with your fighter. Tap or press space to pitch up and fly through ten gates.

<!-- screenshot: example-flappy-jet.jpg -->
![Flappy Jet](assets/img/example-flappy-jet.jpg)

- Takes over the player's aircraft with `player.puppet(true)` (flight model off, body kinematic).
- `game.flapCourse` flies it: the game moves the jet, reads the tap or the space bar and checks each gate, and calls the script's `started`, `gate(index)` and `crash` handlers.
- Gate bars are trigger cubes from `world.create`; touching one is a crash.
- The controller's `autoplay()` drives the automated test (`__gameTest.start()`).

Aircraft player on Kuwait with a `Manual` win condition.

### Source

Raw file: [`src/FlappyJet.js`](examples/src/FlappyJet.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/FlappyJet.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Flappy Jet
// Category: minigame
// ============================================
// FLAPPY JET — flappy bird with a fighter jet.
//
// The script builds the gate visuals and handles contact, scoring and results.
// The engine moves the aircraft, samples taps and checks crossed gate planes.
// All positions are absolute map coordinates.
//
// Self-test: globalThis.__gameTest.start() enables an autopilot that
// steers through every gap — used by MET autoRun="jsgames".
// ============================================

const GATE_COUNT = 10;
const GATE_SPACING = 260;
const FIRST_GATE_DIST = 500;
const GAP_HEIGHT = 110;
const BAR_WIDTH = 160;
const BAR_THICK = 8;
const BAR_TALL = 400;
const SPEED = 55;
const GRAVITY = 60;
const JUMP_VY = 28;
const END_DELAY = 2.2;

async function Init() {
    mission.setPlayerType("Aircraft", 4);
    mission.setWinCondition("Manual");
    mission.setTime(9, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    player.onUnit(setupFlappy);
}

function setupFlappy() {
    const state = {
        score: 0,
        crashed: false,
        won: false,
        testMode: false,
        barEvents: 0,
        gapEvents: 0,
        otherHits: 0
    };
    globalThis.__flappy = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: function () { flight.autoplay(); state.testMode = true; test.log = "autopilot on"; }
    };
    globalThis.__gameTest = test;

    // ---------- take over the player aircraft ----------
    // the script flies the jet itself: the real flight physics stops, the body turns kinematic
    player.puppet(true);

    // corridor starts where the jet was placed, heading along its flattened nose direction
    const spv = player.position();
    const sp = [spv.x, spv.y, spv.z];
    const fwv = player.forward();
    let fl = Math.sqrt(fwv.x * fwv.x + fwv.z * fwv.z);
    let fwd = [0, 0, 1];
    if (fl > 0.001) fwd = [fwv.x / fl, 0, fwv.z / fl];
    const faceDir = { x: fwd[0], y: 0, z: fwd[2] };

    // ---------- gates ----------
    const BAR_COLOR = [0.9, 0.25, 0.2, 1];

    const gaps = [];    // gap center Y per gate
    let gapY = sp[1];

    function onBarTrigger(e) {
        state.barEvents++;
        if (e.player) crash();
        else state.otherHits++;
    }

    function makeBar(cx, cy, cz, sy) {
        // face the corridor: wide across, tall, thin along path
        const bar = world.create("cube", {
            name: "bar",
            x: cx, y: cy, z: cz,
            dir: faceDir,
            sx: BAR_WIDTH, sy: sy, sz: BAR_THICK,
            color: BAR_COLOR,
            collider: "trigger"
        });
        world.onTrigger(bar, onBarTrigger);
        return bar;
    }

    for (let i = 0; i < GATE_COUNT; i++) {
        const d = FIRST_GATE_DIST + i * GATE_SPACING;
        gapY += (Math.random() - 0.5) * 90;
        const minY = sp[1] - 160;
        const maxY = sp[1] + 160;
        if (gapY < minY) gapY = minY;
        if (gapY > maxY) gapY = maxY;
        gaps.push(gapY);

        const cx = sp[0] + fwd[0] * d;
        const cz = sp[2] + fwd[2] * d;

        makeBar(cx, gapY + GAP_HEIGHT / 2 + BAR_TALL / 2, cz, BAR_TALL);
        makeBar(cx, gapY - GAP_HEIGHT / 2 - BAR_TALL / 2, cz, BAR_TALL);

        // invisible gap sensor
        const sensor = world.create("empty", {
            name: "gap",
            x: cx, y: gapY, z: cz,
            dir: faceDir,
            collider: "trigger",
            colliderSize: { x: BAR_WIDTH, y: GAP_HEIGHT, z: 6 }
        });
        const gateIndex = i;
        let counted = false;
        world.onTrigger(sensor, function (e) {
            state.gapEvents++;
            if (counted) return;
            if (!e.player) { state.otherHits++; return; }
            counted = true;
            pass(gateIndex);
        });

    }

    // ---------- HUD ----------
    function makeText(x, y, w, h, size, text) {
        return hud.text({
            anchor: "top",
            x: x, y: y, w: w, h: h,
            size: size,
            bold: true,
            align: "center",
            textColor: [1, 0.9, 0.2, 1],
            outline: true,
            text: text
        });
    }
    // hud elements can't be read back: the big message is mirrored here
    let bigMessage = "TAP / SPACE TO FLAP";
    const scoreText = makeText(0, -50, 700, 90, 64, "0 / " + GATE_COUNT);
    const bigText = makeText(0, -220, 900, 120, 52, bigMessage);

    function setBig(text) {
        bigMessage = text;
        hud.set(bigText, { text: text });
    }

    // ---------- helpers ----------
    function pass(i) {
        if (state.crashed || state.won || i !== state.score) return;
        state.score++;
        hud.set(scoreText, { text: state.score + " / " + GATE_COUNT });
        if (state.score >= GATE_COUNT) {
            state.won = true;
            flight.stop();
            setTimeout(mission.win, END_DELAY * 1000);
            setBig("CLEAR!");
            console.log("[Flappy] clear!");
            test.done = true;
            test.passed = true;
            test.log = "cleared " + state.score + " gates";
        }
    }

    function crash() {
        if (state.crashed || state.won) return;
        state.crashed = true;
        flight.stop();
        setTimeout(mission.fail, END_DELAY * 1000);
        setBig("CRASH!  " + state.score + " / " + GATE_COUNT);
        console.log("[Flappy] crash at score " + state.score);
        test.done = true;
        test.passed = false;
        test.log = "crashed at " + state.score;
    }

    const flight = game.flapCourse({
        speed: SPEED, gravity: GRAVITY, jump: JUMP_VY, firstGate: FIRST_GATE_DIST,
        spacing: GATE_SPACING, gap: GAP_HEIGHT, heightLimit: 260, heights: gaps
    }, { started: function () { setBig(""); }, gate: pass, crash: crash });

    test.ready = true;
    console.log("[Flappy] ready — " + GATE_COUNT + " gates");
}
```
<!-- /source -->

</details>


---

## C-RAM Golf

Three holes on Mostar. Aim with the normal turret camera, hold a power meter, and launch a bouncy physics ball at the flag.

<!-- screenshot: example-cram-golf.jpg -->
![C-RAM Golf](assets/img/example-cram-golf.jpg)

- A real physics ball: a `world.create("sphere")` with a `body`, `bounce` and `friction`, launched with `world.setVelocity`.
- The stroke is `input.onKey("space", ...)`: the first press starts the meter, the second fires. Aiming reads `game.camera().forward`.
- A `hud.panel` power bar whose fill width is updated on a 100 ms `setInterval` while charging.
- Hole detection is 'ball stopped within 10 m of the flag' (`world.velocity`, `world.get`, checked on a timer) rather than a trigger.

Ground player, `Manual` win condition; finishing all holes wins.

### Source

Raw file: [`src/CRAMGolf.js`](examples/src/CRAMGolf.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/CRAMGolf.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: C-RAM Golf
// Category: minigame
// ============================================
// C-RAM GOLF — golf, but the ball is launched from your gun position.
//
// Pure-JS custom game on the sandboxed mission API (Docs/MissionScripting.md),
// no engine access beyond it:
//   - world.create shapes for the greens, flags and the ball (body + world.setVelocity)
//   - hud.text / hud.panel for the score line and the power meter
//   - input.onKey for the stroke and game-time deadlines for the meter,
//     game.camera().forward for the aim
//   - mission.getPlayerGroundStartPosition() for the tee, mission.win() to end the round
// All positions are absolute map coordinates.
//
// 3 holes on Mostar terrain. Aim with the normal CIWS camera, press SPACE to
// start the power meter, SPACE again to fire. Ball is a mission physics sphere
// (bouncy). Ball stops within 10m of the flag = holed. Fewest total strokes;
// finishing always wins the round.
//
// Self-test hook: __gameTest.start() — one real launch, then teleports
// the ball onto each green to verify hole detection / progression / win.
// ============================================

const HOLE_COUNT = 3;
const HOLE_RADIUS = 10;
const MAX_POWER_MS = 110;    // launch speed at 100% power (m/s)
const LOFT = 0.5;            // upward bias added to aim direction
const STOP_SPEED = 0.8;
const STOP_TIME = 1.2;
const END_DELAY = 3.0;

async function Init() {
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setTime(15, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Mostar");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    setupGolf();
}

function setupGolf() {
    const state = {
        hole: 0,
        strokes: 0,
        totalStrokes: 0,
        finished: false,
        charging: false,
        power: 0,
        testMode: false
    };
    globalThis.__golf = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: startTest
    };
    globalThis.__gameTest = test;

    // ---------- colours (unlit) ----------
    const COLOR_GREEN = [0.2, 0.75, 0.25, 1];
    const COLOR_POLE = [0.9, 0.9, 0.9, 1];
    const COLOR_FLAG = [0.95, 0.15, 0.15, 1];
    const COLOR_BALL = [1, 1, 1, 1];

    // ---------- course ----------
    const sp = mission.getPlayerGroundStartPosition();
    const startYaw = mission.getPlayerGroundStartRotY() * Math.PI / 180;
    const fwd = [Math.sin(startYaw), 0, Math.cos(startYaw)];
    // Place the ball ahead of the player so a parked sphere cannot overturn the vehicle.
    const teeX = sp.x + 12 * fwd[0];
    const teeZ = sp.z + 12 * fwd[2];
    const tee = [teeX, Math.max(sp.y, mission.getTerrainHeight(teeX, teeZ)) + 2, teeZ];

    // hole layout: rotate direction a bit per hole, growing distance
    const holes = [];
    const angles = [-20, 15, -5];
    const dists = [280, 380, 500];
    for (let i = 0; i < HOLE_COUNT; i++) {
        const a = angles[i] * Math.PI / 180;
        const dx = fwd[0] * Math.cos(a) - fwd[2] * Math.sin(a);
        const dz = fwd[0] * Math.sin(a) + fwd[2] * Math.cos(a);
        const hx = sp.x + dx * dists[i];
        const hz = sp.z + dz * dists[i];
        const hy = mission.getTerrainHeight(hx, hz);
        holes.push([hx, hy, hz]);
    }

    function buildFlag(i) {
        const h = holes[i];
        const flagRoot = world.create("empty", { name: "Hole_" + i, x: h[0], y: h[1], z: h[2] });
        // children: positions local to the flag root, no colliders
        world.create("cylinder", {
            parent: flagRoot, name: "green", x: 0, y: 0.1, z: 0,
            sx: HOLE_RADIUS * 2, sy: 0.1, sz: HOLE_RADIUS * 2, color: COLOR_GREEN, collider: "none"
        });
        world.create("cylinder", {
            parent: flagRoot, name: "pole", x: 0, y: 5, z: 0,
            sx: 0.4, sy: 5, sz: 0.4, color: COLOR_POLE, collider: "none"
        });
        world.create("cube", {
            parent: flagRoot, name: "flag", x: 1.6, y: 9, z: 0,
            sx: 3, sy: 1.8, sz: 0.1, color: COLOR_FLAG, collider: "none"
        });
        return flagRoot;
    }
    const flagObjects = [];
    for (let i = 0; i < HOLE_COUNT; i++) flagObjects.push(buildFlag(i));

    // ---------- ball ----------
    const ball = world.create("sphere", {
        name: "GolfBall", x: tee[0], y: tee[1], z: tee[2], scale: 1.6, color: COLOR_BALL,
        bounce: 0.45, friction: 0.6, collider: "trigger",
        body: { mass: 1, kinematic: true }   // parked until first stroke
    });
    function ballPos() {
        return world.get(ball).position;
    }

    // ---------- HUD (1920x1080 reference pixels) ----------
    function makeText(anchor, x, y, w, h, size, str) {
        return hud.text({
            anchor: anchor, x: x, y: y, w: w, h: h, text: str, size: size, bold: true,
            align: "center", textColor: [1, 1, 1, 1], outline: [0, 0, 0, 0.9]
        });
    }
    const infoText = makeText("top", 0, -50, 900, 60, 34, "");
    const bigText = makeText("top", 0, -160, 900, 100, 48, "");
    makeText("bottom", 0, 90, 900, 40, 22, "aim with camera — SPACE: start meter, SPACE again: fire");

    // power bar: 500x30 background, fill grows from its left edge (2 px inset)
    hud.panel({ anchor: "bottom", x: 0, y: 40, w: 500, h: 30, color: [0, 0, 0, 0.6] });
    const FILL_LEFT = -248;
    const FILL_MAX = 496;
    const fill = hud.panel({ anchor: "bottom", x: FILL_LEFT, y: 43, w: 0, h: 24, color: [1, 0.8, 0.1, 1] });
    function setFill(w) {
        // HUD elements are placed by their centre, so the centre follows the width
        hud.set(fill, { x: FILL_LEFT + w / 2, w: w });
    }

    function updateHud() {
        const h = holes[state.hole];
        const bp = ballPos();
        const dx = bp.x - h[0];
        const dz = bp.z - h[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        hud.set(infoText, {
            text: "HOLE " + (state.hole + 1) + "/" + HOLE_COUNT
                + "   STROKES " + state.strokes
                + "   TOTAL " + state.totalStrokes
                + "   " + d.toFixed(0) + "m TO FLAG"
        });
    }

    // ---------- stroke logic ----------
    let slowSince = null;
    let inFlight = false;
    let ballTimer;
    let chargeStarted;
    let meterTimer;

    function fire(dir, power) {
        state.strokes++;
        state.totalStrokes++;
        world.set(ball, { collider: "solid", body: { kinematic: false } });
        const speed = power / 100 * MAX_POWER_MS;
        const up = LOFT;
        let vx = dir[0];
        let vz = dir[2];
        const l = Math.sqrt(vx * vx + vz * vz);
        if (l > 0.001) { vx /= l; vz /= l; }
        const norm = Math.sqrt(1 + up * up);
        world.setVelocity(ball, vx / norm * speed, up / norm * speed, vz / norm * speed);
        inFlight = true;
        slowSince = null;
        ballTimer = setInterval(trackBall, 150);
        hud.set(bigText, { text: "" });
        updateHud();
        console.log("[Golf] stroke " + state.strokes + " power " + power.toFixed(0));
    }

    function ballStopped() {
        clearInterval(ballTimer);
        inFlight = false;
        const h = holes[state.hole];
        const bp = ballPos();
        const dx = bp.x - h[0];
        const dz = bp.z - h[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d <= HOLE_RADIUS) {
            holed();
            return;
        }
        hud.set(bigText, { text: d.toFixed(0) + "m to flag — shoot again" });
        updateHud();
    }

    function holed() {
        console.log("[Golf] hole " + (state.hole + 1) + " done in " + state.strokes);
        world.set(flagObjects[state.hole], { visible: false });
        state.hole++;
        if (state.hole >= HOLE_COUNT) {
            state.finished = true;
            setTimeout(mission.win, END_DELAY * 1000);
            hud.set(bigText, { text: "FINISH!  " + state.totalStrokes + " STROKES" });
            test.done = true;
            test.passed = true;
            test.log = "finished in " + state.totalStrokes + " strokes";
            return;
        }
        state.strokes = 0;
        hud.set(bigText, { text: "HOLE " + (state.hole + 1) + "!" });
        // next tee = where the previous flag stood
        const prev = holes[state.hole - 1];
        world.set(ball, { collider: "trigger", body: { kinematic: true } });
        world.set(ball, { x: prev[0], y: prev[1] + 2, z: prev[2] });
        updateHud();
    }

    function trackBall() {
        const velocity = world.velocity(ball);
        const speedSq = velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z;
        if (speedSq < STOP_SPEED * STOP_SPEED) {
            if (slowSince === null) slowSince = game.time();
            if (game.time() - slowSince >= STOP_TIME) {
                ballStopped();
                return;
            }
        } else {
            slowSince = null;
        }
        if (ballPos().y < -50) {
            const h = holes[state.hole];
            world.setVelocity(ball, 0, 0, 0);
            world.set(ball, { x: h[0], y: h[1] + 3, z: h[2] });
        }
        updateHud();
    }

    function updateMeter() {
        state.power = Math.min(100, (game.time() - chargeStarted) * 90);
        setFill(state.power / 100 * FILL_MAX);
        if (state.power >= 100) clearInterval(meterTimer);
    }

    input.onKey("space", function (down) {
        if (!down || inFlight || state.finished || state.testMode) return;
        if (!state.charging) {
            state.charging = true;
            state.power = 0;
            chargeStarted = game.time();
            meterTimer = setInterval(updateMeter, 100);
            return;
        }
        updateMeter();
        clearInterval(meterTimer);
        state.charging = false;
        const cam = game.camera();
        let dir = fwd;
        if (cam) dir = [cam.forward.x, 0, cam.forward.z];
        fire(dir, state.power);
        setFill(0);
    });

    function startTest() {
        if (state.testMode) return;
        state.testMode = true;
        test.log = "test started";
        setTimeout(function () {
            const bp = ballPos();
            fire([holes[0][0] - bp.x, 0, holes[0][2] - bp.z], 60);
            setTimeout(checkLaunch, 4000);
        }, 1000);
    }

    function checkLaunch() {
        const bp = ballPos();
        const moved = Math.hypot(bp.x - tee[0], bp.z - tee[2]);
        if (moved < 20) {
            test.done = true;
            test.passed = false;
            test.log = "ball did not fly (moved " + moved.toFixed(1) + "m)";
            return;
        }
        clearInterval(ballTimer);
        world.setVelocity(ball, 0, 0, 0);
        world.set(ball, { collider: "trigger", body: { kinematic: true } });
        inFlight = false;
        test.log = "launch flew " + moved.toFixed(0) + "m";
        function putt() {
            const h = holes[state.hole];
            world.set(ball, { x: h[0], y: h[1] + 2, z: h[2] });
            ballStopped();
            if (!state.finished) setTimeout(putt, 1500);
        }
        setTimeout(putt, 1500);
    }

    updateHud();
    test.ready = true;
    console.log("[Golf] course ready — " + HOLE_COUNT + " holes from ("
        + tee[0].toFixed(0) + "," + tee[1].toFixed(0) + "," + tee[2].toFixed(0) + ")");
}
```
<!-- /source -->

</details>


---

## 1942 Shooter

A top-down arcade shooter rendered by an overlay camera 3 km above the map. Twenty kills win; three lives.

<!-- screenshot: example-shooter-1942.jpg -->
![1942 Shooter](assets/img/example-shooter-1942.jpg)

- Builds its own orthographic camera with `world.create("camera")`, drawn over the game camera.
- Player ship, enemies and bullets are `world.create` shapes made once, as pools.
- `game.scrollShooter` runs the field: the game moves the ship, the shots and the enemies and tests the hits, and calls the script's `score` and `hit` handlers.
- The script keeps the score and the lives and decides the result.

The world underneath keeps running but is never seen.

### Source

Raw file: [`src/Shooter1942.js`](examples/src/Shooter1942.js). Copy the whole file into the game (Mission Editor, code button, then Paste in the `⋮` menu).

<details>
<summary>Full source</summary>

<!-- source: examples/src/Shooter1942.js -->
```js
// MissionFormatVersion: 1
// MissionKind: script
// Name: Shooter 1942
// Category: minigame
// ============================================
// 1942 — top-down arcade shooter inside the flight game.
//
// The script creates the playfield, scores hits and calls the result. The engine
// moves the sprite pools, reads controls and checks overlaps between callbacks.
//
// Controls: arrow keys to move, auto-fire. 20 kills to win, 3 lives.
// Self-test: __gameTest.start() → fast spawns + aim-assist autopilot.
// ============================================

const FIELD_Y = 3000;
const HALF_W = 52;          // playfield half width (x)
const TOP_Z = 65;
const BOT_Z = -65;
const SHIP_SPEED = 45;
const BULLET_SPEED = 90;
const FIRE_INTERVAL = 0.18;
const SPAWN_INTERVAL = 1.1;
const KILL_TARGET = 20;
const START_LIVES = 3;
const END_DELAY = 2.5;

// camera: orthographic, VIEW_HALF metres from the centre to the top edge
const CAM_HEIGHT = 100;
const VIEW_HALF = 70;
// HUD rows (1080p reference px from the top)
const SCORE_Y = -40;
const BIG_Y = -240;

async function Init() {
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setTime(12, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    setup1942();
}

function setup1942() {
    const state = {
        score: 0,
        kills: 0,
        lives: START_LIVES,
        won: false,
        dead: false,
        testMode: false
    };
    globalThis.__s1942 = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: function () { field.autoplay(); state.testMode = true; test.log = "autopilot on"; }
    };
    globalThis.__gameTest = test;

    // ---------- camera ----------
    // straight down on the field (screen up = +z), drawn over the game camera
    world.create("camera", {
        name: "ArcadeCam",
        x: 0, y: FIELD_Y + CAM_HEIGHT, z: 0, rx: 90,
        camera: { ortho: VIEW_HALF, near: 1, far: 300, background: [0.03, 0.05, 0.12, 1] }
    });

    // ---------- colours ----------
    const COLOR_SHIP = [0.85, 0.95, 1, 1];
    const COLOR_ENEMY = [0.95, 0.25, 0.2, 1];
    const COLOR_BULLET = [1, 0.9, 0.2, 1];

    function makePlane(color, big, rotY, visible) {
        const p = world.create("empty", { name: "plane", x: 0, y: FIELD_Y, z: 0, ry: rotY, visible: visible });

        world.create("capsule", {
            parent: p,
            rx: 90,
            sx: 2.4, sy: 3.2, sz: 2.4,
            color: color,
            collider: "none"
        });

        let wingZ = -0.8;
        if (big) wingZ = 0.8;
        world.create("cube", {
            parent: p,
            x: 0, y: 0, z: wingZ,
            sx: 9, sy: 0.7, sz: 2.2,
            color: color,
            collider: "none"
        });

        return p;
    }

    const ship = makePlane(COLOR_SHIP, false, 0, true);
    world.set(ship, { x: 0, y: FIELD_Y, z: -48 });

    // ---------- pools ----------
    const bullets = [];
    for (let i = 0; i < 24; i++) {
        const b = world.create("sphere", {
            name: "bullet",
            x: 0, y: FIELD_Y, z: 0,
            scale: 1.1,
            color: COLOR_BULLET,
            collider: "none",
            visible: false
        });
        bullets.push(b);
    }

    const enemies = [];
    for (let i = 0; i < 16; i++) {
        const e = makePlane(COLOR_ENEMY, true, 180, false);
        enemies.push(e);
    }

    // ---------- HUD ----------
    function makeText(x, y, w, h, size) {
        return hud.text({
            anchor: "top",
            x: x, y: y, w: w, h: h,
            size: size,
            bold: true,
            align: "center",
            textColor: [1, 1, 1, 1],
            outline: true,
            text: ""
        });
    }
    const scoreText = makeText(0, SCORE_Y, 800, 60, 36);
    const bigText = makeText(0, BIG_Y, 900, 120, 56);

    function updateHud() {
        let hearts = "";
        for (let i = 0; i < state.lives; i++) hearts += "O";
        hud.set(scoreText, {
            text: "SCORE " + state.score + "   KILLS " + state.kills + "/" + KILL_TARGET
                + "   LIVES " + hearts
        });
    }

    function setBig(text) {
        hud.set(bigText, { text: text });
    }

    function score() {
        state.kills++;
        state.score += 100;
        updateHud();
        if (state.kills >= KILL_TARGET && !state.won && !state.dead) {
            state.won = true;
            field.stop();
            setTimeout(mission.win, END_DELAY * 1000);
            setBig("STAGE CLEAR!");
            test.done = true;
            test.passed = true;
            test.log = "cleared with score " + state.score;
            console.log("[1942] clear — score " + state.score);
        }
    }

    function hitPlayer() {
        state.lives--;
        updateHud();
        if (state.lives <= 0 && !state.dead && !state.won) {
            state.dead = true;
            field.stop();
            setTimeout(mission.fail, END_DELAY * 1000);
            setBig("GAME OVER");
            test.done = true;
            test.passed = false;
            test.log = "died at " + state.kills + " kills";
            console.log("[1942] game over");
        }
    }

    const field = game.scrollShooter({
        ship: ship, shots: bullets, enemies: enemies, halfWidth: HALF_W, top: TOP_Z, bottom: BOT_Z,
        shipSpeed: SHIP_SPEED, shotSpeed: BULLET_SPEED, fireInterval: FIRE_INTERVAL, spawnInterval: SPAWN_INTERVAL
    }, { score: score, hit: hitPlayer });

    updateHud();
    setBig("");
    test.ready = true;
    console.log("[1942] arcade ready — " + KILL_TARGET + " kills to win");
}
```
<!-- /source -->

</details>


---

## Recipes

Short, copy-ready pieces that the examples use. Unless a recipe says
otherwise, the code goes in a setup function that only runs in the gameplay
pass:

```js
function SpawnUnits() {
    // spawnUnit calls here run in both passes
    if (!mission.isGameplay) return;
    setupGame();                      // the recipes below go in here
}
```

### Delays and timers

`setTimeout` and `setInterval` work as in a browser, on game time:

```js
setTimeout(function () {
    hud.set(banner, { visible: false });
}, 3000);                             // once, 3 s from now

const id = setInterval(spawnScout, 10000);   // every 10 s
// later: clearInterval(id);
```

The game wakes the script for the earliest timer that is due, so the shortest
delay is one frame. Inside an `async` function a promise-based pause reads
naturally:

```js
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function intro() {
    cine.begin();
    cine.showSubtitle("Raid inbound.", 3);
    await sleep(3000);
    cine.end();
}
```

For a clock, take differences of `game.time()`:

```js
const startedAt = game.time();
setInterval(function () {
    hud.set(clock, { text: (game.time() - startedAt).toFixed(1) + " s" });
}, 100);
```

### Waves

`units.runWaves` spawns a wave, waits until it is dead and spawns the next
one. Your part is to build each wave and return its units. Drone Defense is
the full version.

```js
const WAVES = [["fpv-drone", "fpv-drone", "fpv-drone"], ["shahed-136", "shahed-136"]];

function spawnWave(index) {
    const list = [];
    const p = mission.getPlayerPosition();
    for (let i = 0; i < WAVES[index].length; i++) {
        const a = (i / WAVES[index].length) * Math.PI * 2;
        const x = p.x + Math.cos(a) * 600;
        const z = p.z + Math.sin(a) * 600;
        const y = mission.getTerrainHeight(x, z) + 120;
        const rotY = Math.atan2(p.x - x, p.z - z) * 180 / Math.PI;
        const u = mission.spawnUnit(WAVES[index][i], x, y, z, rotY, 2);
        if (u) list.push(u);
    }
    return list;
}

units.runWaves({ count: WAVES.length, first: 4, next: 6 }, spawnWave,
    function (index) { console.log("wave " + (index + 1) + " cleared"); },
    function () { mission.win(); });
```

The first wave comes `first` seconds in, each following one `next` seconds
after the wave before it is cleared. Use `mission.manual()` in `Init` for wave
games; otherwise the round ends the moment the first wave dies.

### Counting enemies and allies

For units you spawned, keep the handles and ask which still stand:

```js
const left = units.living(enemies).length;
```

For everything on the stage, filter `units.list()`:

```js
function countTeam(team) {
    const all = units.list();
    let n = 0;
    for (let i = 0; i < all.length; i++) {
        if (all[i].team === team && all[i].alive) n++;
    }
    return n;
}
```

Filter on `type` the same way (`all[i].type === "Air"`). `units.list()` builds
a fresh array of every unit each call: call it when something happened (a
death, a timer), not in a tight loop.

### Detecting a death

`units.onDeath` calls your function once when a unit dies. Give it one handle
or an array:

```js
units.onDeath(convoy, function (unit) {
    lost++;
    if (lost >= 3) mission.fail();
});
```

`units.onAllDead` is the usual end of a round: one call once none of the list
stands.

```js
units.onAllDead(enemies, function () { mission.win(); });
```

For a unit you did not spawn, take its entry from `units.list()`; an entry
works as a handle. The [Combined Arms](#combined-arms) observer logs every
death this way.

### Killing a unit from script

```js
units.kill(u);                        // credited to the player, with the normal effects
units.retire(u);                      // out of the round: no credit, no kill feed line
units.killAll(wave, 2);               // every one of the list still standing, 2 s from now
```

`units.kill` and `units.retire` do nothing to a unit that is already dead and
throw only when the game has removed it (`handle 12 is gone`).

### Respawning

```js
const tank = mission.spawnUnit("t-72", x, y, z, rotY, 2);
units.respawnOnDeath(tank, 20);       // back 20 s after each loss, same place, same handle

mission.setPlayerRespawn(10, 3);      // the player returns after 10 s, three lives
```

### Teleporting

```js
mission.movePlayer(x, y, z, rotY);    // keeps the speed, along the new heading
mission.moveUnit(unit, x, y, z, rotY);   // the same for a unit you spawned
```

`player.setPosition(x, y, z)` and `player.setRotation(rx, ry, rz)` move the
player's unit without touching its velocity; they are meant for a unit the
script drives itself ([below](#taking-over-the-players-aircraft)).

### Is this the player?

Trigger and collision events say who touched the object:

```js
world.onTrigger(sensor, function (e) {
    if (e.player) passCheckpoint();
});
```

`e.player` is `true` when the player's unit touched it, whichever of its
colliders did. `e.unit` is the handle of the unit (any unit), `e.object` the
handle of another mission object; each is `null` when it does not apply.

### Trigger with a distance fallback

```js
const C = { x: 1200, y: 450, z: -300 };
const R = 60;
const sensor = world.create("empty", { x: C.x, y: C.y, z: C.z, collider: "trigger", colliderRadius: R });
world.onTrigger(sensor, function (e) { if (e.player) pass("trigger"); });
setInterval(function () {
    if (!player.unit()) return;
    const p = player.position();
    const dx = p.x - C.x, dy = p.y - C.y, dz = p.z - C.z;
    if (dx * dx + dy * dy + dz * dz < R * R) pass("distance");
}, 100);
```

Make `pass` ignore a second call. Physics layers can filter a trigger contact,
and a fast aircraft can step through a thin trigger between two physics
frames; the Air Race accepts whichever fires first.

### Making enemy jets dogfight

```js
const jet = mission.spawnUnit("f-15", x, y, z, 0, 3);
if (jet) units.dogfight(jet);         // false for units without a fighter AI
```

To switch every enemy fighter already on the stage, walk `units.list()`; an
entry works as a handle:

```js
const all = units.list();
for (let i = 0; i < all.length; i++) {
    const u = all[i];
    if (u.alive && !u.player && u.type === "Air" && u.team !== MY_TEAM) units.dogfight(u);
}
```

`units.attackUnit(jet, target)` sends a fighter at one unit, and
`units.attackInTurn(jet, [groupA, groupB])` has it work through groups of
targets, one per attack pass.

### Sending units along a route

```js
const ROUTE = "1200,8,-300;1500,8,-120;1900,9,60";
const truck = mission.spawnUnit("kamaz", 1200, 8, -300, 60, 2);
mission.setUnitPath(truck, ROUTE);    // drives the points, parks at the last

units.onPathDistance([truck], ROUTE, 500, function () {
    console.log("the convoy is 500 m down the road");
});
```

A ground vehicle drives the route at convoy speed, an FPV drone flies it and
then hunts, a fixed-wing AI flies the points as a closed lap.
`player.onPathDistance(route, metres, fn)` is the same trigger for the
player.

### Parking ground units and soldiers

```js
const v = mission.spawnUnit("humvee", x, y, z, 100, 1);
mission.setUnitHoldPosition(v, true);
```

This one also works above the gameplay guard: in the parse pass `v` is `null`
and the call just returns `false`.

### Waiting for the player's unit

`player.*` needs the player's unit. `player.onUnit` runs your setup as soon as
there is one, at once if it already exists:

```js
function SpawnUnits() {
    if (!mission.isGameplay) return;
    player.onUnit(setupRace);
}
```

### Taking over the player's aircraft

Flappy Jet turns the jet into a puppet and lets the game's flap controller
fly it:

```js
player.puppet(true);                  // flight model off, body kinematic
const flight = game.flapCourse({
    speed: 55, gravity: 60, jump: 28, firstGate: 500,
    spacing: 260, gap: 110, heightLimit: 260, heights: gateHeights
}, {
    started: function () { hud.set(big, { text: "" }); },
    gate: function (index) { score = index + 1; },
    crash: function () { mission.fail(); }
});
// player.puppet(false) hands it back to the game
```

For motion of your own, move the puppet with `player.setPosition` and
`player.setRotation` from a timer or a `game.onUpdate` handler.

### Keyboard, mouse and touch

```js
input.onKey("space", function (down) {
    if (down) jump();                 // true on the press, false on the release
});
```

For repeat-while-held, start a timer on the press and clear it on the
release, as Tetris does. On phones, on-screen [buttons](#buttons) are the
reliable control.

### Aiming with the player camera

```js
const cam = game.camera();            // null when there is no camera
if (cam) {
    let dir = [cam.forward.x, 0, cam.forward.z];   // flatten, then normalise in JS
}
```

### Ending the round

```js
function finish(won) {
    let text = "GAME OVER";
    if (won) text = "YOU WIN!";
    hud.set(big, { text: text });
    setTimeout(function () {          // let the player read the result
        if (won) mission.win(); else mission.fail();
    }, 2200);
}
```

### Self-test hook

The bundled mini-games expose `globalThis.__gameTest = { ready, done,
passed, log, start() }` so an automated harness can drive them. It is
optional and harmless; `start()` usually enables an autopilot. Copy the
pattern if you want your mission to be testable without a human.


---

## mission.* API

`mission` is the object the game hands to your script. Most calls behave
differently in the two passes (see [How a mission runs](#how-a-mission-runs)):
in the **parse pass** they record values, in the **gameplay pass** they act.

Coordinates are absolute map coordinates in metres, Y up (see
[The sandbox](#the-sandbox)). `rotY` is a heading in degrees around the
vertical axis: `0` faces +Z, `90` faces +X. Vector results are plain objects
`{ x, y, z }`.

### Setup (call in `Init`)

| Call | Description |
|------|-------------|
| `await loadMap(name)` | Loads the map scene. `name` is a map ID from [Maps](#maps-and-spawn-points). `"random"` picks one at random but cannot be opened in the Mission Editor. |
| `setTime(hours, minutes)` | Time of day, 24-hour clock. Recorded in the parse pass and applied when the round starts. Applies immediately when called in gameplay. |
| `setSunTime(hours, minutes)` | Time of day by the sun's height instead of the clock: sunrise is 06:00 and sunset 18:00 on every map and date, so the same numbers give the same light everywhere. Same timing as `setTime`. |
| `setDate(month, day)` | The date the sun follows (otherwise the device's date). The time of day is kept. |
| `setWeather(name)` | Weather preset by name; see [Time and weather](#time-and-weather). Same timing as `setTime`. |
| `setPlayerType(type, team = 4, loadout = "")` | The player's vehicle class: `"Ground"`, `"Aircraft"`, `"Helicopter"`, `"Ship"` or `"Infantry"`. `team` is a [Team](#team) number. `"Infantry"` puts every player on foot whatever they have equipped, with the soldier weapons in `loadout` (`"ak,stinger"`), at the ground start. Write the first two arguments as literals. |
| `setPlayerStartPosition(type, x, y, z, rotY, slot = 0)` | Overrides the map's start position for that player type. `slot` is for multiplayer (below). |
| `setPlayerStartLook(x, y, z)` | A ground gunner's view and turret start on that point. Without it the view starts along the vehicle. |
| `setPlayerStartCrouched(crouched)` | An `"Infantry"` player starts the round crouched. |
| `setPlayerGunsOnly()` | The player's aircraft takes off with every weapon station empty: the gun is all it has. |
| `setPlayerWeapons(vehicleId, "weapon,weapon,...")` | Mounts the listed weapons, in the order of the vehicle's stations, when the player takes that vehicle into the round; other vehicles are untouched. It takes the game's internal weapon names, which this page does not list. |
| `setRevealAllEnemies(enabled)` | Whether every enemy is visible on the HUD and slewable by the targeting pod. Default **on**; call with `false` for hide-and-seek scenarios. |
| `setFloatingOrigin(enabled)` | The game moves its world toward the camera now and then to keep precision far from the map centre; scripts never see it, because the API speaks absolute coordinates. `false` stops those moves for this round (call it after `loadMap`; the next round turns them back on). Ordinary missions do not need it. The fixed-playfield mini-games (Air Race, Tetris, Flappy Jet, C-RAM Golf, 1942 Shooter) use it so the world stays put while they play. |

The player type decides which of your vehicles you fly. The actual vehicle
is whatever the player has equipped for that class in the garage, unless you
spawn one with `isPlayer = true`.

### Win condition

| Call | Description |
|------|-------------|
| `setWinCondition(name)` | `"EliminateAllEnemies"`, `"SurviveForTime"` or `"Manual"`. Write the argument as a literal. |
| `eliminateAll()` | Same as `setWinCondition("EliminateAllEnemies")`. Win when no enemy unit is alive. |
| `survive(seconds)` | Win after surviving `seconds`. This is the only way to set the timer. |
| `manual()` | Same as `setWinCondition("Manual")`: the round only ends when you call `win()` or `fail()`. |
| `win()` | End the round as a victory. Gameplay pass only. |
| `fail()` | End the round as a defeat. Gameplay pass only. |
| `setSpectateOnDeath(enabled)` | Keep the round running after the player dies while teammates are alive; the camera spectates them and the match is decided by team elimination. Call in `SpawnUnits`; gameplay pass only. |

Losing is always possible regardless of the win condition: the player's unit
being destroyed ends the round unless `setSpectateOnDeath(true)` is active
and allies remain, or the player has a respawn left
([Battle rules](#battle-rules-gameplay-pass)).

### Spawning

#### `spawnUnit(unitId, x, y, z, rotY = 0, team = 3, isPlayer = false, hpMultiplier = 1, speedMultiplier = 1, soldierWeapon = "", loadout = 0)`

Spawns a unit. Returns a unit handle (`{ h: n }`, see
[units.* API](#units-api)) in the gameplay pass, and `null` in the parse
pass, on non-host multiplayer clients and when the spawn fails.

| Parameter | Description |
|-----------|-------------|
| `unitId` | An ID from [Quick reference](#quick-reference). Unknown IDs log a warning and return `null`. IDs starting with `"Player "` are editor placeholders and are skipped. |
| `x, y, z` | Map position. For ground units use `getTerrainHeight(x, z)` for `y`. Air units treat `y` as their patrol altitude (450 m minimum). |
| `rotY` | Heading in degrees. |
| `team` | [Team](#team) number. Default `3` (Red). |
| `isPlayer` | `true` seats the player in this unit, replacing the vehicle spawned for the player type. |
| `hpMultiplier` | Scales max and current HP. Has no effect on the player's own unit. |
| `speedMultiplier` | Aircraft only: scales top speed. |
| `soldierWeapon` | Infantry only: weapon IDs, comma separated (`"ak"`, `"stinger"`, `"fpv-drone"`, `"phone"`, `"ak,fpv-drone"`). |
| `loadout` | Aircraft with hardpoints: `LOADOUT.AIR_TO_AIR`, `LOADOUT.AIR_TO_GROUND` or `LOADOUT.MULTIROLE` from Common.js. `0` (omitted) keeps the factory armament; for the player it also lets the game auto-pick a loadout from the enemy composition. |

```js
const jet = mission.spawnUnit("f-15", 200, 1350, 4150, 0, 3, false, 1.0, 1.0, "", LOADOUT.AIR_TO_AIR);
const me = mission.spawnUnit("soldier", px, py, pz, 0, 1, true, 1.0, 1.0, "ak,fpv-drone");
```

#### `spawnObject(objectId, x, y, z, rotY = 0, jsonParams = "")`

Places a building or a missile spawner. See
[Objects and spawners](#objects-and-spawners) for IDs and the JSON
parameter formats.

### Unit control (gameplay pass)

| Call | Description |
|------|-------------|
| `setUnitPath(unit, "x,y,z;x,y,z;...")` | A route for a spawned unit. An FPV drone flies it, then hunts. A ground vehicle drives it at convoy speed (11 m/s) without stopping to shoot, from the point nearest to it, and parks at the last; this also drives the player's own vehicle while the player is off the driver's seat. A fixed-wing AI flies the points as a closed lap at their heights and looks for no targets. Returns `true` on success. |
| `setUnitHoldPosition(unit, hold)` | Pins a unit to its spawn spot. Soldiers stop advancing and only acquire targets within weapon range; ground vehicles keep their AI driver parked while the gunner still fights. Returns `true` on success. |
| `setUnitMount(unit, mountId)` | Puts a gun mount (see [Quick reference](#quick-reference)) on a spawned truck or ship in place of the one it came with: `setUnitMount(truck, "smash-30mm")`. Returns `false` for a unit without a mount slot. |
| `moveUnit(unit, x, y, z, rotY)` | Teleports a spawned unit, as `movePlayer` does for the player. |
| `isStealth(unit)` | `true` for a low-observable airframe (by its radar signature). |

`setUnitPath`, `setUnitMount` and `setUnitHoldPosition` accept the `null` that
`spawnUnit` returns in the parse pass or after a failed spawn: they return
`false` instead of throwing. For the rest use the [units.* API](#units-api):
state, death events, waves, orders for fighters.

### Battle rules (gameplay pass)

Call these from `SpawnUnits`, after the units exist.

| Call | Description |
|------|-------------|
| `startConquest(x, z, radius, tickets, timeLimitSeconds = 900, respawnSeconds = 0)` | One capture point at `(x, z)`. The team holding it drains the other team's tickets, each lost vehicle costs 100, zero tickets loses, and at the time limit the team with more tickets wins. The AI ground vehicles of both teams drive to the point. With `respawnSeconds > 0` the player's knocked-out vehicle returns at its start after that delay while the team has tickets. |
| `startSpotting(x, z, radius)` | Ground vehicles only see enemies they have a clear line to; the map's trees within `radius` of `(x, z)` block sight lines. Pair it with `setRevealAllEnemies(false)` so the HUD follows what is actually seen. |
| `startAirMatch(lives, distance)` | Air combat by team lives. Every jet in the air joins its team; each loss (a crash too) costs the team one of its `lives`, and the lost jet comes back after 5 s about `distance` metres from the enemy. A team out of lives has lost; the match lasts 10 minutes at most. Handles stay valid across respawns. It ends the round itself: do not call `win()`. |
| `setPlayerRespawn(seconds, lives = 0)` | The player's destroyed unit comes back after `seconds`, `lives` times (`0` = no fixed limit). For ground vehicles and aircraft in scripted missions. |

### Player queries

Valid in the gameplay pass, once `SpawnUnits` runs the player already exists.

| Call | Returns |
|------|---------|
| `getPlayerUnitType()` | `"ground"`, `"air"`, `"heli"`, `"navy"`, `"drone"`, `"infantry"` or `"none"` |
| `isPlayerGroundTeam()` | `true` for ground and naval players |
| `getPlayerPosition()` | `{ x, y, z }` of the player's unit (all zero when there is none) |
| `getPlayerRotY()` | Heading of the player's unit in degrees |
| `movePlayer(x, y, z, rotY)` | Teleports the player's unit, keeping its speed along the new heading |
| `playerIsStealth()` | `true` when the player flies a low-observable airframe |

The [player.* API](#player-api) has the rest: rotation, forward vector,
velocity, and taking over the controls.

### Camps

Every unit belongs to a camp: `"blue"` (the US, NATO and their partners),
`"red"` (Russia, China, Iran) or `"neutral"`. The built-in modes use it to
field the player's own camp beside the player and the other one against them.

| Call | Returns |
|------|---------|
| `unitSide(unitId)` | The camp of a unit ID |
| `playerSide()` | The camp of what the player fights with this round. A truck or a ship counts as the gun mounted on it. `"neutral"` on foot, for a drone the script spawns itself, and in a multiplayer room. |
| `playerVehicle()` | The ID of the vehicle the player takes into the round (`"t-90a"`), or `""` where `playerSide()` is neutral for want of one |

Call them from `SpawnUnits`, not at the top of the script: the player's
vehicle is not known before. [Common.js](#commonjs-helpers) builds
`playerCamp()`, `enemyCamp()`, `ownPool()`, `enemyPool()` and `campPick()` on
top of them.

### Spawn points and terrain

These read the loaded map's authored spawn points.

| Call | Returns |
|------|---------|
| `getPlayerGroundStartPosition()` / `getPlayerGroundStartRotY()` | Where a ground player starts |
| `getGroundSpawnPointCount()` | Number of authored ground spawn points |
| `getGroundSpawnPoint(i)` / `getGroundSpawnPointRotY(i)` | Ground spawn point `i` (zero-based; out of range returns the zero vector) |
| `getAirSpawnPoint()` / `getAirSpawnPointRotY()` | The map's air entry point, typically a few kilometres out facing the base |
| `getMidAirSpawnPoint()` | A point at 6,000 m altitude on the same bearing as the air spawn point, pushed further out, for aircraft that should start high. Only valid once the map is loaded (gameplay pass). |
| `getHeliSpawnPoint()` / `getHeliSpawnPointRotY()` | Helicopter entry point; derived from the air point at low altitude when the map has none |
| `getNavalSpawnPointCount()` | Number of naval spawn points (0 on maps without water starts) |
| `getNavalSpawnPoint(i)` / `getNavalSpawnPointRotY(i)` | Naval spawn point `i` |
| `getTerrainHeight(x, z)` | Ground height at `(x, z)` from a downward raycast against terrain layers. `0` when nothing is hit. |
| `getSurfaceHeight(x, z)` | Height of the topmost static surface including buildings and props. Compare with `getTerrainHeight` to detect a spot that is under a building. |
| `getWaterHeight()` | Water surface height of the loaded map. Ground units spawned below it are in the sea or a river. |

### Round information

| Call | Description |
|------|-------------|
| `isGameplay` | Read-only property. `false` in the parse pass, `true` in gameplay. |
| `playCount()` | How many rounds this player has played (all modes). The built-in modes use it to ramp difficulty. |
| `wasLastDrone()` / `setLastDrone(v)` | A boolean that survives between rounds in the same session. The built-in Ground vs Air mode uses it to avoid two drone rounds in a row. Free for your own use. |

### Multiplayer

These only matter in multiplayer rooms and are no-ops otherwise.

| Call | Description |
|------|-------------|
| `setPlayerTeams(team, team, ...)` | Which teams players may join in the lobby. Default: every team number used in the script. |
| `setTeamStartPosition(team, type, x, y, z, rotY)` | One start per team and vehicle type; players of that team and type are spread around it automatically. |
| `setPlayerStartPosition(type, x, y, z, rotY, slot)` | With `slot > 0`, a start for the n-th player of that type. |

On non-host clients the script runs in a presentation mode: `spawnUnit`
returns `null`, `win()`, `fail()`, `setSpectateOnDeath()` and the battle
rules are ignored, and there is no mission world, so `world.*` and `hud.*`
throw and handlers and timers do not run. `setPlayerType("Infantry", team)`
does apply to every participant.

### Not available

The reference comment the Mission Editor writes at the top of a saved
placement file mentions a few names that are **not** part of `mission.*` in
the current build: `enemyCount()`, `allyCount()`, `listUnits()`,
`listSoldierWeapons()`, `listMaps()`, `listWeather()`, and the optional
callbacks `SpawnBoss()`, `OnUnitDead(unit)` and `OnGameEnd(won)`. Count units
with [`units.list()`](#units-api), react to deaths with
[`units.onDeath`](#detecting-a-death), and use the lists on this page for
IDs.

`startFactoryYard()` and `startCourtyardMatch()` exist on `mission` but only
act inside the game's own missions of those names.


---

## game.* API

Time, the camera's view, timers, logging and the arcade controllers.

| Call | Description |
|------|-------------|
| `game.time()` | Game time in seconds. It counts from game launch, not from the round start, so work with differences. Timers follow the same clock. |
| `game.frameDelta()` | Duration of the current frame in seconds, for diagnostics such as an FPS readout. |
| `game.camera()` | `{ position: { x, y, z }, forward: { x, y, z } }` of the game camera (where the player looks from), or `null` when there is none. `forward` is a unit vector. |
| `setTimeout(fn, ms, ...args)`, `setInterval(fn, ms, ...args)` | Timers on game time. Return an id. |
| `clearTimeout(id)`, `clearInterval(id)` | Cancel a timer. A timer cleared from another callback in the same frame stays cancelled. |
| `game.onUpdate(fn)` | Calls `fn(dt)` every frame, `dt` being the seconds since the last frame. Returns an id. See below. |
| `game.off(id)` | Removes an update handler. |
| `game.flapCourse(config, events)`, `game.scrollShooter(config, events)` | [Arcade controllers](#arcade-controllers). |
| `game.log(text)` | Writes one line to the game log. |
| `console.log(...)`, `console.info(...)` | Same, with the arguments joined by spaces (objects and arrays as JSON). |
| `console.warn(...)`, `console.error(...)` | Same, marked `[warn]` / `[error]`. |

Every log line starts with `[Mission] `. Where the log lives is under
[Pitfalls and FAQ](#where-do-my-consolelog-lines-go).

### How a script runs during the round

A script sleeps until something it asked for happens: an event (a death, a
cleared wave, a trigger, a click, a key) or a timer that is due. Then it runs,
in this order: the queued events, the due timers, then any update handlers.
Promise continuations (`await`) run right after.

Write rules as reactions (`units.onDeath`, `units.onAllDead`,
`units.runWaves`, `world.onTrigger`, `input.onKey`, `hud.onClick`) and timing
as `setTimeout` / `setInterval`. `game.onUpdate` still works and is the tool
when you truly need every frame, such as moving a puppet yourself, but a
script with an update handler is woken every frame for as long as the handler
is registered; remove it with `game.off` when it is done.

Handlers and timers run while the round is being played, from the gameplay
pass of `SpawnUnits` until the round ends; they stop with it. An error thrown
inside one is written to the log with its stack (`[Mission] [error] ...`),
shown at the top of the screen for 8 seconds, and only that call is
skipped; the other handlers keep running.

### Arcade controllers

Two ready-made controllers move things every frame inside the game and call
your script only when something happens. One controller runs per mission.
Both return an object with `stop()` and `autoplay()` (the game plays by
itself, for a self-test).

**`game.flapCourse(config, events)`** flies a puppeted player
(`player.puppet(true)` first) forward from its current pose: gravity pulls it
down, a tap, a click or the space bar kicks it up.

| `config` | Meaning |
|----------|---------|
| `speed` | Forward speed, m/s |
| `gravity`, `jump` | Downward acceleration (m/s²) and the upward speed a tap gives (m/s) |
| `firstGate`, `spacing` | Distance to the first gate and between gates, metres |
| `gap` | Height of the opening in a gate, metres |
| `heights` | Array of gate-centre altitudes (absolute), one per gate |
| `heightLimit` | How far above or below its start the player may stray before it counts as a crash |

| `events` | Called |
|----------|--------|
| `started()` | on the first tap |
| `gate(index)` | when the player passes through gate `index` |
| `crash()` | when it misses an opening or leaves the height limit |

**`game.scrollShooter(config, events)`** runs a top-down shooting field: the
arrow keys move the ship, it fires by itself, enemies come down the field.

| `config` | Meaning |
|----------|---------|
| `ship` | Handle of the ship's `world` object |
| `shots`, `enemies` | Arrays of `world` handles used as pools |
| `halfWidth`, `top`, `bottom` | The field: half its width, and its far and near edges |
| `shipSpeed`, `shotSpeed` | Metres per second |
| `fireInterval`, `spawnInterval` | Seconds between shots and between enemies |

| `events` | Called |
|----------|--------|
| `score()` | when a shot destroys an enemy |
| `hit()` | when an enemy reaches the ship |

[Flappy Jet](#flappy-jet) and the [1942 Shooter](#1942-shooter) are the
complete calls.


---

## world.* API

Missions build their own scene objects from basic shapes: race rings, golf
balls, gates, a top-down playfield. Objects live under the round's stage, move
with the map and are removed with the round, so you never clean up after
yourself.

`world.*` works only in the gameplay pass (`mission.isGameplay === true`); in
the parse pass it throws.

| Call | Description |
|------|-------------|
| `world.create(shape, options)` | Creates an object and returns its handle. `shape` is `"cube"`, `"sphere"`, `"cylinder"`, `"capsule"`, `"plane"`, `"quad"`, `"empty"` or `"camera"` ([Overlay camera](#overlay-camera)). |
| `world.set(handle, options)` | Changes any of the [options](#options). |
| `world.get(handle)` | `{ position, rotation, scale, visible }`: absolute position, rotation as Euler degrees, the object's own scale. |
| `world.destroy(handle)` | Removes the object and its children. Its handle is dead afterwards. |
| `world.setVelocity(handle, vx, vy, vz)` | Velocity of an object with a `body`, in m/s. |
| `world.velocity(handle)` | `{ x, y, z }` velocity of an object with a `body`. |
| `world.same(a, b)` | `true` when two handles name the same object. |
| `world.onTrigger`, `world.onTriggerExit`, `world.onCollision` | Event handlers; see [Events](#events). |

The shapes are the engine's built-in ones: cube, sphere and quad are 1 m
across at scale 1, cylinder and capsule 1 m wide and 2 m tall, plane 10 m
square. `"empty"` is an invisible object, useful as a parent or a sensor.

### Options

Every option is optional, in `create` and `set` alike.

| Option | Meaning |
|--------|---------|
| `x`, `y`, `z` | Position. Absolute map coordinates, or local to the parent when the object has one. |
| `rx`, `ry`, `rz` | Rotation in degrees (pitch, heading, roll). Missing ones keep their current value. |
| `dir: { x, y, z }` | Face this direction instead (the object's +Z points along it). Wins over `rx`/`ry`/`rz`. |
| `scale` | Uniform scale. |
| `sx`, `sy`, `sz` | Scale per axis, applied after `scale`. |
| `color: [r, g, b, a]` | Flat, unlit colour, components 0 to 1, alpha optional. Shapes cast and receive no shadows. |
| `visible` | Hides or shows the object together with its children. A hidden object does not collide. |
| `collider` | `"solid"`, `"trigger"` or `"none"`. Shapes start with a solid collider of their own form (a cylinder gets a capsule); `"empty"` has none until you ask for one. |
| `colliderSize: { x, y, z }` | Size of a box collider. |
| `colliderRadius` | Radius of a sphere or capsule collider. On an `"empty"`, a radius without a size makes a sphere. |
| `bounce`, `friction` | Surface of the collider, 0 to 1. |
| `body: { mass, gravity, kinematic, drag }` | Adds a physics body, or changes it. `gravity` and `kinematic` are booleans, `drag` slows the body down. A kinematic body ignores forces and only moves where you put it. |
| `parent: handle` | Puts the object under another mission object: it moves, turns and hides with it. `create` only. |
| `name` | A name, for your own debugging. |

```js
// a ring centre with a sphere segment and an invisible spherical sensor
const ring = world.create("empty", { x: cx, y: cy, z: cz });
world.create("sphere", { parent: ring, x: 60, y: 0, z: 0, scale: 10, color: [1, 0.85, 0.1, 1], collider: "none" });
const sensor = world.create("empty", { parent: ring, collider: "trigger", colliderRadius: 60 });
world.set(ring, { visible: false });   // hides the whole ring
```

### Events

```js
world.onTrigger(sensor, function (e) {
    if (e.player) passCheckpoint();
});
```

| Call | `fn(e)` runs when |
|------|-------------------|
| `world.onTrigger(handle, fn)` | something enters the object's trigger collider |
| `world.onTriggerExit(handle, fn)` | something leaves it |
| `world.onCollision(handle, fn)` | something hits the object's solid collider |

| Field of `e` | Meaning |
|--------------|---------|
| `e.object` | Handle of the other mission object, or `null` |
| `e.unit` | Handle of the unit that touched, or `null` |
| `e.player` | `true` when that unit is the player's |

Events are delivered at the start of the next frame. Each object has one
handler per kind: setting it again replaces it, `null` silences it.

The physics engine only reports a contact when at least one of the two has a
physics body. Every unit has one; a mission shape has one only with `body`.
Two body-less shapes never trigger each other, so test those with distances
in JS.

> [!TIP]
> **Add a distance fallback**
>
> Physics layers can filter a trigger contact, and a fast aircraft can step
> through a thin trigger between two physics frames. The Air Race example
> checks the distance to the active ring ten times a second as well and
> accepts whichever fires first ([recipe](#trigger-with-a-distance-fallback)).

### Physics

C-RAM Golf's ball is an ordinary physics sphere:

```js
const ball = world.create("sphere", {
    x: tee.x, y: tee.y, z: tee.z, scale: 1.6, color: [1, 1, 1, 1],
    bounce: 0.45, friction: 0.6,
    body: { mass: 1, kinematic: true }       // parked until launched
});
// launch:
world.set(ball, { body: { kinematic: false } });
world.setVelocity(ball, dx * speed, dy * speed, dz * speed);
// later, to see whether it stopped:
const v = world.velocity(ball);
```

Bodies use continuous collision, so a fast ball does not pass through thin
ground. `world.setVelocity` and `world.velocity` throw on an object without a
body. Setting `x, y, z` on a body teleports it.

### Overlay camera

`world.create("camera", options)` makes a view of the mission's own, drawn
full screen over the game camera:

```js
const cam = world.create("camera", {
    x: 0, y: 3100, z: 0, rx: 90,             // looking straight down
    camera: { ortho: 70, near: 1, far: 300, background: [0.03, 0.05, 0.12, 1] }
});
// world.set(cam, { visible: false }) or world.destroy(cam) brings the game view back
```

| `camera` option | Meaning |
|-----------------|---------|
| `ortho` | Orthographic, with this half-height of the view in metres |
| `fov` | Perspective, with this vertical field of view in degrees |
| `near`, `far` | Clip distances in metres |
| `background: [r, g, b, a]` | Clear colour (default black) |

The game keeps running underneath, unseen. The mission HUD (`hud.*`) still
draws on top. The 1942 Shooter is built this way.

### Cost

Each call crosses from the script into the game as JSON. Keep state in plain
JS numbers and arrays, do the maths there, and only call `world.set` for
objects that changed. For many objects that move every frame, let the game
move them: give them a `body` and a velocity, or use an
[arcade controller](#arcade-controllers) as the 1942 Shooter does with its
pools of shots and enemies.


---

## Drawing UI

Missions draw their own HUD with `hud.*`: text, flat-coloured panels and
buttons, laid out on a 1920x1080 reference screen that is scaled to the
device. Every example HUD on this page is made this way. Mission HUD elements
are drawn above the game's own HUD and are removed with the round.

<!-- screenshot: ui-overview.jpg -->
![HUD elements built from a mission script](assets/img/ui-overview.jpg)

*Title text with outline, a progress bar, a grid of cells and on-screen buttons, all created from JavaScript.*

| Call | Description |
|------|-------------|
| `hud.text(options)` | A text label. Returns its handle. |
| `hud.panel(options)` | A filled rectangle. Returns its handle. |
| `hud.button(options)` | A panel with a label that can be clicked or tapped. Returns its handle. |
| `hud.onClick(handle, fn)` | Calls `fn()` when the button is clicked or tapped. |
| `hud.set(handle, options)` | Changes any option. |
| `hud.destroy(handle)` | Removes the element. |
| `hud.markTarget(unit)` | Keeps a unit marked on the aircraft HUD as a mission target, without the player having to track it by radar. |

Like `world.*`, these work only in the gameplay pass.

### Layout

Every element takes the same layout options:

| Option | Meaning |
|--------|---------|
| `anchor` | The screen point the element sticks to: `"center"` (default), `"top"`, `"bottom"`, `"left"`, `"right"`, `"top-left"`, `"top-right"`, `"bottom-left"`, `"bottom-right"`, or `"objective"` for the [objective line](#objective-line) |
| `x`, `y` | Offset from the anchor in reference pixels; `y` grows upward |
| `w`, `h` | Size in reference pixels |
| `visible` | Shows or hides the element |

The element's own matching point sits on the anchor: with `"top"` its top
centre, with `"bottom-left"` its bottom-left corner, with `"center"` its
centre.

| Anchor | Sticks to | Typical offset |
|--------|-----------|----------------|
| `"top"` | top centre | `y: -60` (down from the top) |
| `"center"` | screen centre | `x: 0, y: 0` |
| `"bottom"` | bottom centre | `y: 40` (up from the bottom) |
| `"top-left"` | top left | `x: 20, y: -20` |
| `"top-right"` | top right | `x: -20, y: -20` |

Anchoring to edges keeps the layout sane on phones and ultrawide monitors.
Give every element a `w` and `h`.

### Text

<!-- screenshot: ui-text.jpg -->
![Outlined HUD text](assets/img/ui-text.jpg)

```js
const title = hud.text({
    anchor: "top", x: 0, y: -60, w: 1100, h: 130,
    text: "AIR RACE  0/6",
    size: 40, bold: true, align: "top",
    textColor: [1, 0.9, 0.2, 1],
    outline: [0, 0, 0, 0.9]                  // readable over any background
});
hud.set(title, { text: "AIR RACE  1/6   TIME 12.3s" });   // update any time
```

| Option | Meaning |
|--------|---------|
| `text` | The string. `\n` starts a new line. |
| `size` | Font size in reference pixels (default 32) |
| `bold` | `true` or `false` |
| `align` | Where the text sits in its box: `"center"` (default), `"left"`, `"right"`, `"top"`, `"top-left"` |
| `textColor: [r, g, b, a]` | Text colour, components 0 to 1 |
| `outline` | `true` for a dark outline, or `[r, g, b, a]` for a coloured one |

Text uses the game's built-in font and does not wrap: a long line runs past
its box. Text never catches clicks or touches.

### Panels

<!-- screenshot: ui-panel-bar.jpg -->
![Panel and progress bar](assets/img/ui-panel-bar.jpg)

A panel is a flat coloured rectangle (`color: [r, g, b, a]`), which covers
backgrounds, bars and cells. Panels catch clicks and touches, so the game's
own on-screen controls under a panel do not react to them.

```js
// translucent board in the centre
hud.panel({ x: 0, y: 0, w: 540, h: 720, color: [0, 0, 0, 0.78] });

// progress bar: a background plus a fill whose width you change
hud.panel({ anchor: "bottom", x: 0, y: 40, w: 500, h: 30, color: [0, 0, 0, 0.6] });
const FILL_LEFT = -248;
const fill = hud.panel({ anchor: "bottom", x: FILL_LEFT, y: 43, w: 0, h: 24, color: [1, 0.8, 0.1, 1] });
// on each update: the element is placed by its centre, so move the centre with the width
const w = power / 100 * 496;
hud.set(fill, { x: FILL_LEFT + w / 2, w: w });
```

### Grids of cells

<!-- screenshot: ui-grid.jpg -->
![Tetris board made of panel cells](assets/img/ui-grid.jpg)

Tetris draws its board as a grid of small panels and only recolours cells
that changed since the last repaint. Every `hud.set` crosses from the script
into the game, so diffing pays off for anything with many elements:

```js
const cells = [];
for (let y = 0; y < ROWS; y++) {
    const row = [];
    for (let x = 0; x < COLS; x++) {
        row.push(hud.panel({
            x: LEFT + x * CELL + CELL / 2, y: TOP - y * CELL - CELL / 2,
            w: CELL - 2, h: CELL - 2, color: EMPTY
        }));
    }
    cells.push(row);
}
const last = new Array(ROWS * COLS).fill(-1);
function repaint(board) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const v = board[y][x];
        const i = y * COLS + x;
        if (last[i] !== v) { last[i] = v; hud.set(cells[y][x], { color: colors[v] }); }
    }
}
```

### Buttons

<!-- screenshot: ui-buttons.jpg -->
![On-screen buttons](assets/img/ui-buttons.jpg)

A button is a panel with a centred label: `text`, `size`, `bold`, `align`,
`textColor` and `outline` work as for text (the label is white by default),
and `color` is the background (half-transparent black by default). This is how
mini-games get touch controls on mobile:

```js
function makeButton(label, x, cb) {
    const btn = hud.button({
        x: x, y: -290, w: 74, h: 74, color: [1, 1, 1, 0.14],
        text: label, size: 34, bold: true
    });
    hud.onClick(btn, cb);
    return btn;
}
makeButton("<", -195, function () { move(-1); });
makeButton(">", -115, function () { move(1); });
```

The click handler runs at the start of the next frame.

### Showing and hiding

`hud.set(h, { visible: false })` hides an element. Setting `text: ""` is fine
for labels. For a "big centre message" keep one text element and set it to
`""` when idle, as Tetris and Flappy Jet do.

### Objective line

The game's own missions show their objective under the top bar, in the team
score corner. `missionObjective()` from [Common.js](#commonjs-helpers) makes
that line and returns a function that updates it:

```js
const show = missionObjective();
show(null, "WAVE 1 / 3");             // the text to show
```

It is one `hud.text` with `anchor: "objective"`: the game places it clear of
its own controls and above the kill feed, follows HUD scale changes and hides
it while the game is paused. The first argument is a key into the game's own
translation table, used by the bundled missions; pass `null` and give your
text as the second.

### What is not covered

There are no images, custom fonts or layout groups, and there is no way to
ship image files with a mission script, so HUDs are built from coloured
rectangles and the built-in font. Elements cannot be read back: keep what you
showed in a JS variable if you need it later.

`hud.feed(key)` and the `labelKey` option of text and buttons look their text
up in the game's own translation table. The bundled missions use them; a
script of your own has no keys there, so use `text`.


---

## input.* API

| Call | Description |
|------|-------------|
| `input.onKey(name, fn)` | Calls `fn(true)` when the key goes down and `fn(false)` when it comes up. A short tap is delivered even if the script was asleep for it. |
| `input.key(name)` | `true` while the key is held |
| `input.keyDown(name)` | `true` in the frame the key went down |
| `input.keyUp(name)` | `true` in the frame the key came up |
| `input.pointer()` | `{ x, y, down, pressed, released }` of the first touch, or else the mouse with its left button |

Key names are the key names of Unity's Input System, in any letter case:
`"space"`, `"enter"`, `"escape"`, `"tab"`, `"backspace"`, `"leftArrow"`,
`"rightArrow"`, `"upArrow"`, `"downArrow"`, `"a"` to `"z"`, `"digit0"` to
`"digit9"`, `"leftShift"`, `"leftCtrl"`, `"f1"` to `"f12"` and so on. An
unknown name throws. On a device without a keyboard every key reads `false`
and no key event comes.

```js
input.onKey("upArrow", function (down) { if (down) rotate(); });
input.onKey("downArrow", function (down) { softDrop = down; });
```

`keyDown`, `keyUp`, `pressed` and `released` are true for one frame only. A
script that is woken by timers and events does not see every frame, so use
`input.onKey` for keys and [`hud.button`](#buttons) for taps; read the
one-frame values only from a `game.onUpdate` handler.

`input.pointer()`: `x` and `y` are screen pixels from the bottom-left corner
(device pixels, not the HUD's 1920x1080 reference). `down` is `true` while
pressed. The pointer is read straight from the device, so a tap on your own
HUD button also shows up as `pointer().pressed`.

The player's normal vehicle controls keep working during a mission. A
mini-game that flies the aircraft itself takes it over with
[`player.puppet`](#player-api), as Flappy Jet does.


---

## player.* API

The player's own unit. Every call except `player.unit()`, `player.onUnit()`
and `player.onPathDistance()` throws when the player has no unit.

| Call | Description |
|------|-------------|
| `player.unit()` | The player's unit handle, or `null` |
| `player.onUnit(fn)` | Calls `fn()` once the player has a unit: at once if there is one already |
| `player.position()` | `{ x, y, z }` |
| `player.rotation()` | Euler angles `{ x, y, z }` in degrees, 0 to 360: pitch (positive is nose down), heading, roll |
| `player.forward()` | Unit vector along the nose (or the front of a vehicle) |
| `player.velocity()` | `{ x, y, z }` in m/s |
| `player.setPosition(x, y, z)` | Moves the unit there; its velocity is unchanged |
| `player.setRotation(rx, ry, rz)` | Turns it, same angles as `rotation()` |
| `player.setVelocity(vx, vy, vz)` | Sets its velocity (no effect while it is a puppet) |
| `player.puppet(true)` | The script drives the unit: an aircraft's flight model stops and the unit's body turns kinematic. Move it with `setPosition` / `setRotation`, or hand it to [`game.flapCourse`](#arcade-controllers). |
| `player.puppet(false)` | Gives the unit back to the game |
| `player.onPathDistance(route, metres, fn)` | Calls `fn()` once when the player's unit has come `metres` along a route (the text format of `mission.setUnitPath`), measured from the route's start. It waits through a death and follows the unit the player comes back in. |

For a one-off teleport that keeps the speed along the new heading, use
[`mission.movePlayer`](#player-queries). Flappy Jet is the full puppet example;
the [recipe](#taking-over-the-players-aircraft) is the short version.


---

## units.* API

Every unit on the stage: the player, allies, enemies, whatever spawned them.

### State

| Call | Description |
|------|-------------|
| `units.list()` | An array of unit entries, the player's unit included |
| `units.get(handle)` | The entry for one unit. A unit the game has removed since gives `{ h, alive: false, gone: true }` instead of an error. Pass an array of handles to read them all in one call, in the same order; a `null` handle gives a `null` entry. |
| `units.alive(handle)` | `true` while the unit lives. Pass an array to get an array of booleans. Destroyed, removed and `null` handles are `false`. |
| `units.living(handles)` | The handles of the array that are still alive, in their order |

A unit entry:

| Field | Meaning |
|-------|---------|
| `h` | The handle number. An entry works as a handle itself: `units.kill(entry)`. |
| `name` | Display name of the unit type, for example `"F-15"` or `"2K22 Tunguska"` (not the `spawnUnit` ID) |
| `team` | [Team](#team) number |
| `type` | [Unit type](#unittype-unitslist-type) as a string: `"Ground"`, `"Navy"`, `"Air"`, `"Heli"`, `"FPVDrone"`, `"Character"` (infantry), ... |
| `alive` | `false` once destroyed |
| `player` | `true` for the player's unit |
| `hp`, `maxHp` | Current and maximum hit points |
| `position` | `{ x, y, z }` |

Handles come from `mission.spawnUnit`, `units.list()`, `player.unit()` and the
`e.unit` of [world events](#events); the same unit always has the same handle.
A destroyed unit may stay in `units.list()` with `alive: false` for a while or
leave it, so check `alive` rather than presence.

Most `units.*` calls need a real handle: `null` throws (`expected a handle`),
so guard the result of `spawnUnit` with `if (u)`. The calls that take a list
(`alive`, `living`, `get` with an array, `onDeath`) skip `null` entries.

### Events

| Call | Description |
|------|-------------|
| `units.onDeath(handles, fn)` | Calls `fn(unit)` once when that unit dies. One handle or an array. |
| `units.onAllDead(handles, fn)` | Calls `fn()` once none of the list stands; on the next frame if none does already. |
| `units.onPathDistance(handles, route, metres, fn)` | Calls `fn()` once one of the units has come `metres` along the route (the text given to `mission.setUnitPath`). |

### Waves

`units.runWaves(options, spawn, cleared, done)` runs waves one after another.

| Argument | Meaning |
|----------|---------|
| `options.count` | Number of waves |
| `options.first` | Seconds before the first wave |
| `options.next` | Seconds between a cleared wave and the next |
| `options.settle` | Seconds a wave must stay dead before it counts as cleared (default 0) |
| `options.gated` | `true`: each wave after the first also waits for `release(index)` on the returned object |
| `spawn(index)` | Your function: spawn wave `index` (zero-based) and return its unit handles |
| `cleared(index)` | Called when none of the wave's units stands |
| `done()` | Called after the last wave is cleared |

```js
const waves = units.runWaves({ count: 3, first: 4, next: 8, gated: true }, spawnWave,
    function (index) { showBanner("WAVE " + (index + 1) + " CLEARED"); },
    function () { mission.win(); });
// with gated: true, let wave 2 come when the player is ready:
waves.release(1);
```

### Changing units

| Call | Description |
|------|-------------|
| `units.kill(handle)` | Destroys the unit as if the player had shot it (kill credit, normal effects). |
| `units.retire(handle)` | Takes it out of the round without a kill: no credit, no kill feed line. It stays where it stands and is no longer a target. |
| `units.killAll(handles, seconds)` | Every unit of the list still standing is destroyed that many seconds on, as by the player. Made for test hooks. |
| `units.respawnOnDeath(handle, seconds)` | Knocked out, the unit comes back that many seconds later where and as it was spawned, under the same handle, every time. |
| `units.setBoss(handle)` | Marks the unit as the round's boss: the HUD shows a boss bar with its hit points against the player's, ticked every 50 points. |
| `units.ride(soldier, vehicle)` | A foot soldier takes the nearest free seat on the vehicle's hull (the BMP-1 has 14). `false` while he cannot: in the frame he was spawned, with no free seat, or on a vehicle without hull seats. Riders get off by themselves when the vehicle is destroyed. |
| `units.rideWhenReady(soldier, vehicle)` | The same, but it waits until the soldier can sit. Use this one right after `spawnUnit`. |
| `units.provideRecon(handle)` | Gives an infantry FPV operator a recon camera for the round; it follows his drone to the impact. |

### Orders for AI

AI aircraft start in ground-attack mode. Each call returns `false` for a unit
it does not apply to.

| Call | Description |
|------|-------------|
| `units.dogfight(handle)` | A fighter goes for air targets instead of its default ground attack. |
| `units.attackUnit(handle, target)` | A fighter goes for that unit while it lives, then back to the nearest enemy. A kamikaze drone leads a moving target and dives on it. |
| `units.attackPosition(handle, x, y, z)` | An AI aircraft flies into a fixed map position as a kamikaze, avoiding terrain until its final approach. |
| `units.attackInTurn(handle, [groupA, groupB, ...])` | A fighter takes one target per attack pass: the next standing unit of each group in turn, round and round, then the nearest enemy once none stands. |
| `units.setAggressive(handle, enabled, passScale = 1)` | A fighter's boss attack cycle: every pass is planned against the terrain, it turns back tighter and dives in faster, breaks off to the side with flares, and only strafes the player's own vehicle. `passScale` (0.75 to 1) shortens the approach. |
| `units.dropBomb(handle)` | A fixed-wing AI releases one bomb where it is. `true` only if a bomb left the rack. |
| `units.setDeliberateMiss(handle, enabled)` | A ground gunner or a rifleman shoots to miss: every burst lands beside the target. For demonstrations and escorts that must not win the fight for the player. |
| `units.markHeard(handle)` | With spotting running (`mission.startSpotting`), the unit counts as heard firing: the enemy team knows roughly where it is and lays searching fire there. `false` without spotting. |

### Strike requests

A unit on the ground asks the player for an air strike: the HUD marks the
middle of the targets still alive with the range to them (an arrow at the
screen edge while it is off screen), and the mark goes once they are dead.
While the call stands, a targeting pod can lock the targets.

| Call | Description |
|------|-------------|
| `units.requestStrike(caller, [targets], what, roughly)` | One request. `what` is `"infantry"` or `"vehicles"`. `roughly = true` makes it a rough call: the mark is put once, some way off the targets, and stays there wherever they go. One request stands at a time; a new one replaces it. `false` when the caller is dead or no target is alive. |
| `units.strikePending()` | `true` while the last request still has a target alive |
| `units.strikeOverdue()` | `true` once that request has waited 40 s |
| `units.onStrikeOverdue(fn)` | Calls `fn()` once when the running request becomes overdue |
| `units.callStrikes(callers, groups, what, first, next, called, done, roughly)` | Requests one after another: the first standing caller calls the groups of targets in order, skipping a group that is gone, the first `first` seconds in and each next one `next` seconds after the called group is dead. `what` is one word or an array with one per group. `called(index)` runs as a call goes out, `done()` once no group stands. |


---

## Cutscenes: cine.*

`cine.*` runs in-game cutscenes: it blocks player input, hides the gameplay UI
and HUD, slides in letterbox bars, takes over the camera, and shows subtitles.

<!-- screenshot: cinematic-letterbox.jpg -->
![Cutscene with letterbox and subtitle](assets/img/cinematic-letterbox.jpg)

*A cutscene shot: letterbox bars, subtitle, custom camera.*

| Call | Description |
|------|-------------|
| `cine.begin()` | Start the cutscene, blending from the current camera pose. |
| `cine.end()` | Stop it. The camera blends back to gameplay; input and UI return. |
| `cine.setCamera(px, py, pz, lx, ly, lz)` | Cut to a camera at `p` looking at `l`. |
| `cine.moveCamera(px, py, pz, lx, ly, lz, seconds)` | Glide from the current pose to the new one over `seconds` (smooth-stepped). |
| `cine.followUnit(unit, ox, oy, oz)` | Track a unit: the camera sits at the unit's position plus the world offset and looks at it. |
| `cine.setFov(fov)` | Lens field of view in degrees. |
| `cine.showSubtitle(text, seconds)` | Show a subtitle. `seconds <= 0` keeps it until `cine.hideSubtitle()`. |
| `cine.hideSubtitle()` | |

Positions are absolute map coordinates, like everywhere else. The cutscene
camera and subtitles run on real time, so they keep moving even when game
time is slowed down.

### Driving a timeline

`cine` gives you shots; sequencing is your script's job. The usual pattern is
a few `setTimeout` deadlines:

```js
function runIntroCinematic() {
    setTimeout(function () {
        const lead = units.list().find(function (u) { return u.alive && u.type === "Air" && !u.player; });
        cine.begin();
        if (lead) cine.followUnit(lead, -40, 12, -80);
        cine.showSubtitle("Raid inbound. Four contacts, low and fast.", 4);
    }, 1000);
    setTimeout(function () {
        const p = player.position();
        cine.moveCamera(p.x + 60, p.y + 25, p.z - 60, p.x, p.y + 3, p.z, 3);
        cine.showSubtitle("Guns hot. Good luck.", 3);
    }, 5000);
    setTimeout(cine.end, 8500);
}
```

`await` with a timer-based `sleep` ([recipe](#delays-and-timers)) works just
as well for a straight sequence. The complete version is the
[Cinematic intro](#cinematic-intro) example.

> [!NOTE]
> Cutscenes are not recorded in replays. The replay plays back unit
> state only.


---

## Maps and spawn points

Pass the map ID to `mission.loadMap`: `Donetsk`, `Island1`, `Kuwait`, `Mostar`,
`OpenSea`, `OrlovackoMaglicHQ`, `Seoul`. `OpenSea` is water only (no ground
player start); `Island1` and `OpenSea` have naval spawn points. `"random"`
picks one at round start but cannot be opened in the Mission Editor, which
needs a concrete map to display.

Earlier game versions also had `Bakhmut`, `Gaza`, `Mariupol`, `Meadow`,
`OrlovackoMaglic` and `Syria`. Those maps are gone; a script that names one
has to move to a map from the list above.

### Spawn points

Each map has authored spawn points that the `mission.get*` queries return:

| Query | Meaning |
|-------|---------|
| Player start positions | One per player type: ground, aircraft, helicopter, ship, infantry. Override with `setPlayerStartPosition`. |
| Ground spawn points | A set of positions around the base for ground allies and enemies. `getGroundSpawnPointCount()` tells you how many. |
| Air spawn point | Where enemy aircraft enter, typically several kilometres from the base at 450 m or more, facing the base. |
| Heli spawn point | A closer, lower entry point for helicopters. Derived from the air point when the map has none. |
| Naval spawn points | Positions on the water. Zero on maps without naval starts. |

The built-in modes stagger enemies along the air spawn heading (`z + i * 1000`
in map-local terms) so they arrive one after another, and clamp altitude with
`Math.max(sp.y, mission.getTerrainHeight(x, z) + 200)` so nothing spawns
inside a mountain.

Ground spawn points are not always near the player: on `Donetsk` they lie
17 km from the ground start, where an air player's targets stand. For allies
beside a ground player use `allyGroundSpots(count)` from
[Common.js](#commonjs-helpers), which falls back to a ring around the start.

### Placing things safely

- **Ground units**: `y = mission.getTerrainHeight(x, z)`. Also compare with
  `getSurfaceHeight(x, z)`: if the surface is higher than the terrain there
  is a building at that spot.
- **Ships**: `y = mission.getWaterHeight()`, over water.
- **Aircraft**: at least 150 to 250 m above `getTerrainHeight`; the AI treats
  the spawn altitude as its patrol altitude.
- **Player relative**: `mission.getPlayerPosition()` and `getPlayerRotY()`
  let you build the scene around wherever the player actually is.

### Directions

`rotY` is degrees around the vertical axis, `0` toward +Z, `90` toward +X. To
face a unit at `(x, z)` toward a point `(tx, tz)`:

```js
const rotY = Math.atan2(tx - x, tz - z) * 180 / Math.PI;
```

To spawn something `dist` metres ahead of a heading `rotY`:

```js
const rad = rotY * Math.PI / 180;
const x = origin.x + Math.sin(rad) * dist;
const z = origin.z + Math.cos(rad) * dist;
```


---

## Time and weather

### Time of day

`mission.setTime(hours, minutes)` uses a 24-hour clock. How high the sun
stands at a given clock time depends on the map and the date, so the built-in
modes use `mission.setSunTime(hours, minutes)` instead: the same call with the
sun's height as the clock, sunrise at 06:00 and sunset at 18:00 everywhere.
`mission.setDate(month, day)` fixes the date for a mission that should look
the same all year.

Dawn and dusk change the visuals a lot; the built-in modes pick from a
weighted pool that favours daytime and avoids the hours when a low sun whites
out the sky:

```js
const timePool = [
    { time: [5, 0],   weight: 2 },
    { time: [5, 45],  weight: 2 },
    { time: [10, 0],  weight: 15 },
    { time: [13, 0],  weight: 15 },
    { time: [16, 0],  weight: 15 },
    { time: [18, 20], weight: 2 },
    { time: [19, 0],  weight: 2 },
    { time: [21, 0],  weight: 2 },
    { time: [0, 0],   weight: 1 },
];
const t = weightedPick(timePool);
mission.setSunTime(t.time[0], t.time[1]);
```

`timePool` and `weightedPick` come from [Common.js](#commonjs-helpers)
and are always available.

### Weather presets

`mission.setWeather(name)` takes one of these names exactly: `Clear Sky`,
`Cloudy 0`, `Cloudy 1`, `Cloudy 2`, `Cloudy 3`, `Foggy`, `Rain`, `Storm`,
`Light Snow`, `Snow`, `Heavy Snow`.

The built-in `weatherPool` favours the cloudy presets:

```js
const w = weightedPick(weatherPool);
mission.setWeather(w.name);
```

An unknown name is ignored. Time and weather set in `Init` are applied when
the round starts; calling them from `SpawnUnits` during gameplay changes them
on the spot, which is how a mission can turn a clear day into a storm halfway
through.


---

## Objects and spawners

`mission.spawnObject(objectId, x, y, z, rotY = 0, jsonParams = "")` places
non-unit objects. Two families exist.

### Buildings

Static buildings for cover and scenery. `y` should be
`mission.getTerrainHeight(x, z)`.

| Object IDs |
|------------|
| `building_4`, `building_9`, `building_12`, `building_17`, `building_22`, `building_51`, `building_54`, `building_57`, `building_59`, `building_62`, `building_63`, `building_65` |
| `skyscraper_13`, `skyscraper_19`, `skyscraper_28`, `skyscraper_43`, `skyscraper_44`, `skyscraper_46` |

```js
mission.spawnObject("building_51", 120, mission.getTerrainHeight(120, 80), 80, 90);
```

The Mission Editor's object browser shows what each one looks like; placing
one there and saving gives you the exact `spawnObject` line.

### Missile spawners

Two objects turn a spot into a missile-defence exercise. Both are configured
through a JSON string in `jsonParams`; the presence of `missileDirection`
selects the spawner family and `totalWaves` selects the wave variant.

#### Missile Defense Effect

Pairs of an incoming missile and a counter-missile launched from the object's
position. The incoming missiles come from `missileDistance` metres away in
the `missileDirection` heading at `missileHeight` metres.

```js
mission.spawnObject("Missile Defense Effect", 75, 0, 75, 0,
    '{"missileDirection":180,"missileDistance":1500,"missileHeight":400,' +
    '"spawnRadius":10,"spawnCount":5,"spawnInterval":3,"pairPerSpawn":3}');
```

| Field | Meaning |
|-------|---------|
| `missileDirection` | Heading (degrees) from the object to where missiles come from |
| `missileDistance` | Metres to the missile origin |
| `missileHeight` | Altitude offset of the missile origin |
| `spawnRadius` | Scatter radius around the origin |
| `spawnCount` | How many times to spawn |
| `spawnInterval` | Seconds between spawns |
| `pairPerSpawn` | Missile and counter-missile pairs per spawn |

#### Missile Wave Spawner

Waves of missiles aimed at a target circle around the object.

```js
mission.spawnObject("Missile Wave Spawner", 75, 0, 75, 0,
    '{"missileDirection":180,"missileDistance":2000,"missileHeight":600,' +
    '"spawnRadius":150,"targetRadius":60,"totalWaves":5,"minMissilesPerWave":2,"maxMissilesPerWave":5}');
```

| Field | Meaning |
|-------|---------|
| `missileDirection`, `missileDistance`, `missileHeight` | Origin of the missiles, as above |
| `spawnRadius` | Scatter radius at the origin |
| `targetRadius` | Radius of the target area around the object |
| `totalWaves` | Number of waves |
| `minMissilesPerWave`, `maxMissilesPerWave` | Wave size range |

Both spawners are placed as children of the stage and are cleaned up with it.


---

## Enums and constants

`mission.*` calls take these as plain numbers or strings, and `units.*`
reports them the same way.

### Team

| Value | Name | Convention |
|------:|------|------------|
| 0 | None | |
| 1 | Ground | Ground and naval side in the built-in modes; allies of a ground player |
| 2 | Air | Air side in the built-in modes; enemies of a ground player |
| 3 | Red | Default for `spawnUnit` |
| 4 | Blue | Default for `setPlayerType` |

Units fight anyone on a different team. The names are only conventions:
a mission can put jets on team 1 and tanks on team 2. The built-in
Ground vs Air modes use 1 for the player's side and 2 for the raid; the
Ace Combat example uses Blue (4) for the player and Red (3) for the enemy
flight.

### PlayerUnitType (`setPlayerType`)

| String | Value | Player sits in |
|--------|------:|----------------|
| `"Ground"` | 0 | The equipped ground unit (C-RAM, SAM, tank, ...) |
| `"Aircraft"` | 1 | The equipped jet |
| `"Helicopter"` | 2 | The equipped helicopter |
| `"Ship"` | 3 | The equipped ship |
| `"Infantry"` | 4 | A soldier on foot, whatever is equipped; starts at the ground start. Not a slot in the Mission Editor's placement view. |

`spawnUnit(..., isPlayer = true)` overrides this with a specific unit,
including a `soldier` or `fpv-drone-player`.

### WinConditionType (`setWinCondition`)

| String | Behaviour |
|--------|-----------|
| `"EliminateAllEnemies"` | Win when no enemy is alive (default) |
| `"SurviveForTime"` | Win when the timer from `survive(seconds)` elapses |
| `"Manual"` | Only `win()` / `fail()` end the round |

`KillTargets`, `ReachDestination`, `EscortTarget`, `CapturePoint` and
`Custom` exist in the engine but have no script-side setup; build those rules
with `Manual` and your own logic.

### LoadoutRole (`spawnUnit` loadout)

| Constant (Common.js) | Value |
|----------------------|------:|
| omitted / `0` | factory armament (player: auto-pick) |
| `LOADOUT.AIR_TO_AIR` | 1 |
| `LOADOUT.AIR_TO_GROUND` | 2 |
| `LOADOUT.MULTIROLE` | 3 |

### UnitType (`units.list()` `type`)

`"Ground"`, `"Navy"`, `"Air"`, `"Heli"`, `"FPVDrone"`, `"Character"`
(infantry), plus `"MultiPlatformWeapon"`, `"MissileProjectile"` and
`"Undefined"` for the game's internal kinds.

### Fighter AI

AI aircraft start in ground-attack mode. `units.dogfight(handle)` switches a
fighter to dogfighting air targets and there is no switch back; the other
orders (`attackUnit`, `attackInTurn`, `attackPosition`, `setAggressive`) are
under [Orders for AI](#orders-for-ai).

### Camp (`mission.unitSide`, `mission.playerSide`)

`"blue"` (the US, NATO and their partners), `"red"` (Russia, China, Iran),
`"neutral"`. See [Camps](#camps).


---

## Quick reference

Everything you need to fill in `Init()` and `spawnUnit()`, on one screen.

| | Values |
|---|---|
| Maps (`loadMap`) | `Donetsk`, `Island1`, `Kuwait`, `Mostar`, `OpenSea`, `OrlovackoMaglicHQ`, `Seoul`. `OpenSea` has no ground start; `Island1` and `OpenSea` have naval starts. |
| Weather (`setWeather`) | `Clear Sky`, `Cloudy 0`, `Cloudy 1`, `Cloudy 2`, `Cloudy 3`, `Foggy`, `Rain`, `Storm`, `Light Snow`, `Snow`, `Heavy Snow` |
| Time | `setTime(hours, minutes)`, 24-hour clock; `setSunTime(hours, minutes)` by the sun's height (06:00 sunrise, 18:00 sunset) |
| Player type (`setPlayerType`) | `"Ground"`, `"Aircraft"`, `"Helicopter"`, `"Ship"`, `"Infantry"` |
| Teams | `1` Ground, `2` Air, `3` Red, `4` Blue. Any two different numbers fight each other. |
| Win condition | `"EliminateAllEnemies"` (default), `"SurviveForTime"` via `survive(seconds)`, `"Manual"` then `win()` / `fail()` |
| Aircraft | `a-10`, `ac-130`, `b-2`, `eurofighter-typhoon`, `f-4-phantom`, `f-14-tomcat`, `f-15`, `f-16`, `f-35a`, `fa-18-hornet`, `j-8`, `j-10ce`, `j-20-chengdu`, `mig-29`, `mirage-2000`, `rafale-c`, `su-25`, `su-27`, `su-30mkk`, `su-57` |
| Helicopters | `ah-1`, `ah-64`, `ka-52`, `mi-24`, `mi-28` |
| Drones | `shahed-136`, `lancet-3`, `fpv-drone`, `fpv-drone-player`, `mavic-3` |
| Air defence | `2k22-tunguska`, `9k332-tor`, `buk-m1`, `patriot`, `gepard`, `shilka`, `m42-duster`, `m163-vads`, `type-87`, `type-625`, `zu-23-2-landed` |
| Armour | `m1-abrams`, `t-72`, `t-90a`, `type-99`, `ztq-15`, `bmp-1`, `mt-lb` |
| Rocket and missile launchers | `bm-30-smerch`, `iskander` |
| Electronic warfare | `krasukha-4` |
| Soft vehicles | `apc`, `apc-2`, `hemtt`, `humvee`, `kamaz`, `toyota-pickup` |
| Infantry | `soldier` with `soldierWeapon` = `ak`, `stinger`, `fpv-drone`, `phone` (comma-separated for several) |
| Naval | `frigate`, `destroyer-class`, `neustrashimyy` |
| Gun mounts (`setUnitMount`) | `phalanx`, `sea-ram`, `goalkeeper`, `kashtan`, `ak630m2-duet`, `type1130`, `ciws-ii`, `millennium-gun`, `oto-melara-76mm`, `pantsir-s1`, `strela-10`, `smash-30mm`, `flak38-20mm`, `zu-23-2-mounted`, `shahed-launcher` |
| Loadout (`spawnUnit`) | `LOADOUT.AIR_TO_AIR`, `LOADOUT.AIR_TO_GROUND`, `LOADOUT.MULTIROLE` |
| Buildings (`spawnObject`) | `building_4`, `building_9`, `building_12`, `building_17`, `building_22`, `building_51`, `building_54`, `building_57`, `building_59`, `building_62`, `building_63`, `building_65`, `skyscraper_13`, `skyscraper_19`, `skyscraper_28`, `skyscraper_43`, `skyscraper_44`, `skyscraper_46` |

Spawn points, safe placement and the spawner objects are covered under [Maps and spawn points](#maps-and-spawn-points) and [Objects and spawners](#objects-and-spawners).


---

## How a mission runs

Understanding the two passes saves more debugging time than anything else on
this site.

### The file

```js
// MissionFormatVersion: 1          <- first line, machine-read
// MissionKind: script              <- hand-written code: the editor opens it in the code panel
// Description: one line for the mission list
// Author: name (#tag)              <- added automatically when uploaded to the hub

async function Init() { ... }      // declarations: map, time, weather, player, win condition
function SpawnUnits() { ... }      // units, objects, and your game logic
```

The bundled templates also carry `// Name:` and `// Category:` lines, which
give them their name and group in the code panel's template list; a script of
your own does not need them.

Before your code runs, the game prepends `Common.js` (helper functions such as
`randomRange`, `weightedPick`, and the `LOADOUT` constants; see
[Common.js](#commonjs-helpers)) and wraps everything in a function, so your
top-level declarations stay private to the mission. Each round evaluates the
file in a fresh [sandbox](#the-sandbox).

### Pass 1: parse

When a mission is opened in the editor, listed, or started, the game first
evaluates it with `mission.isGameplay === false`:

1. `Init()` is called. `loadMap`, `setTime`, `setWeather`, `setPlayerType`,
   `setWinCondition` and the start-position calls only **record** their values.
2. `SpawnUnits()` is called. `spawnUnit` and `spawnObject` only **collect**
   placement data (the editor uses it to show your units). Both return `null`.
3. As a safety net the loader also scans the source text for
   `mission.setPlayerType("...", n)` and `mission.setWinCondition("...")`, in
   case an `await` inside `Init` kept them from running synchronously. Write
   those two calls with literal arguments.

Nothing is spawned, no map is loaded by your script, and `win()` / `fail()`
do nothing in this pass.

### Map load

The recorded map name selects the map scene. The player's vehicle is spawned
at the map's start position for the declared player type, or at the position
you set with `setPlayerStartPosition`.

### Pass 2: gameplay

Once the map is up, the same sandbox is switched to
`mission.isGameplay === true`:

1. The recorded time and weather are applied.
2. `SpawnUnits()` is called again. Now `spawnUnit` really spawns and returns
   a unit handle; `spawnObject` really places objects; `win()`, `fail()`,
   `setSpectateOnDeath()` and the unit-control calls work; `world.*` and
   `hud.*` can create things.
3. Whatever you set up here, such as event handlers, timers, world objects,
   HUD elements and overlay cameras, keeps running until the round ends.

`Init()` is **not** called again in the gameplay pass. Everything it declared
was journaled in pass 1. If you need a call to run in gameplay, put it in
`SpawnUnits()`; `setTime` and `setWeather` apply immediately when called there.

```js
function SpawnUnits() {
    mission.spawnUnit("f-15", 0, 1200, 4000, 0, 3);   // fine in both passes
    if (!mission.isGameplay) return;                  // everything below: gameplay only
    setupMyGame();
}
```

> [!WARNING]
> **SpawnUnits runs twice**
>
> Any code that calls `world.*`, `hud.*` or `player.*`, or expects
> `spawnUnit` to return a handle, must sit behind the `isGameplay` guard. In
> the parse pass `world.*` and `hud.*` throw, `player.*` throws when there is
> no player unit, and `spawnUnit` returns `null`.

### The player is already there

When `SpawnUnits()` runs in gameplay the player's unit has been spawned and
placed. `mission.getPlayerPosition()` and `mission.getPlayerRotY()` are valid,
`player.unit()` returns its handle, and `mission.movePlayer()` can relocate
it.

A `spawnUnit(..., isPlayer = true)` call replaces that unit: the player is
seated in whatever you spawned (an F-16, a soldier, a frigate).
`setPlayerType("Infantry", team)` is the direct way to put the player on
foot.

When a script only needs the player's unit, `player.onUnit(fn)` is the safe
place for it: it also covers a round where the unit appears a moment later.

### Round end and cleanup

The round ends when the win condition triggers (all enemies dead, the survive
timer elapsed, your `mission.win()` / `mission.fail()` call, or a battle rule
such as `startConquest` or `startAirMatch` deciding it). The script stops
there: no more events, timers or handlers. Everything it created with
`world.*` and `hud.*` belongs to the round and goes with it, so you never
have to clean up.

JavaScript state does not carry over either: every round starts a fresh
sandbox and runs the file from the top, `globalThis` included. Within one
round the parse pass and the gameplay pass share the sandbox. The only value
that survives between rounds of a session is the
`mission.wasLastDrone()` / `mission.setLastDrone(v)` flag.

### Replays

The replay system records what happened to units and plays it back. It does
**not** re-run your script: HUDs, extra cameras, cutscenes and JS-driven
objects are absent from replays.

### Multiplayer note

In a multiplayer room the host runs the mission; other clients run the same
script in a presentation mode where `spawnUnit` returns `null`,
`win()` / `fail()` / `setSpectateOnDeath()` are ignored, `world.*` and
`hud.*` throw, and handlers and timers do not run. Keep authoritative
logic on the host. The multiplayer-only calls (`setPlayerTeams`,
`setTeamStartPosition`, the `slot` argument of `setPlayerStartPosition`) are
listed in the [mission.* API](#multiplayer).


---

## Loading, saving, sharing

### Where missions live

| Source | How it gets there | Shown as |
|--------|-------------------|----------|
| Saved on the device | **Save** in the Mission Editor or its code panel | **My Missions** (in the code panel: **My Scripts**) |
| Community hub | **Get** in the in-game hub | **Community** (with the creator's name) |
| Clipboard | **Paste** in the code panel's `⋮` menu, or **Paste from clipboard** in the editor's Load popup | loaded into the editor, save to keep |
| Templates | The Basic, Battle and Minigame lists in the code panel | opened as a new script, save to keep |

Saved missions are stored per device. Copy the script out (**Copy** in the
code panel's `⋮` menu) if you want to move it to another machine or keep it in
version control.

<!-- screenshot: mission-list.jpg -->
![Custom mission list](assets/img/mission-list.jpg)

*The custom mission list from the mode select screen. The detail pane shows the Description header, the map and the unit count.*

### Two kinds of mission file

The Mission Editor works on two kinds of file, told apart by the
`// MissionKind: script` header.

- **Placement files** (no header) are what the editor's placement view saves:
  it shows every `spawnUnit` / `spawnObject` as a placed object, and **Save**
  regenerates the file from what is placed, with a long reference comment at
  the top and one `spawnUnit` line per object. Hand-written logic does not
  survive that save.
- **Script files** (with the header) open in the code panel and are saved as
  written. Loading or pasting a file with the header always goes to the code
  panel.

Put the header on anything you write by hand.

### The code panel

The code button (`</>`) in the editor's toolbar opens a split view: the
Scripts list on the left (your own scripts, then the templates), the code on
the right, with **Run**, **Save** and a `⋮` menu (Paste, Copy, Upload) above
it and a status line below.

- **Save** checks the script first. Syntax errors and members that do not
  exist on the API objects (`mission.spawnUnitt`) are marked in red on their
  line numbers, names used but never declared in yellow; the status line
  gives the count and the first problem. The script is saved either way.
- **Run** parses the script, leaves the editor and starts the round. If the
  parse fails, the status line says why.
- An error thrown during the round is shown at the top of the screen for a few
  seconds, as well as written to the log.
- A script longer than 15,000 characters is shown read-only in the panel; edit
  it outside the game and paste it in. Run, Save and Upload still use the
  whole text.

### Sharing on the community hub

The in-game community hub lists missions other players have shared. Browsing
and getting missions need no sign-in. A mission you get is stored on the
device and appears under **Community** in both the mission list and the
editor's Load popup; it does not update by itself when its creator uploads a
new version.

Uploading and liking need a cloud account signed up with an email address. An
uploaded mission is public right away; there is no approval queue. Mission
files are limited to 512 KB. The game stamps a `// Author: name (#tag)` line
under the format-version line; the tag comes from the uploader's account, so
two players with the same name can be told apart. A file that already has an
`// Author:` line keeps it, so a remix still credits the original creator.

The upload dialog has a **Lock code** switch, on by default. A locked mission
can be played by everyone but not opened in the editor or copied; the hub
marks it `locked`. Turn the switch off to share an open mission that others
can load into the editor, read and remix; saving stores their copy under My
Missions.

Every mission from the hub runs in the same [sandbox](#the-sandbox) as your
own.

### Format version

`// MissionFormatVersion: 1` on the first line is how the game decides whether
it can run a script. A mission with a higher number than the game understands
is shown dimmed with "(requires game update)" instead of being hidden, so
players know an update will unlock it. Always keep the line; the current value
is `1`.

### The Description header

`// Description: ...` is a single line. It is shown in the mission list detail
pane for local saves. For community missions the hub description is used
instead. The detail pane also shows the map (parsed from `loadMap`) and the
number of `spawnUnit` calls in the file.


---

## Pitfalls and FAQ

### Where do my `console.log` lines go?

To the game's log file. On macOS that is
`~/Library/Logs/Hot dog dog games/C-RAM CIWS Simulator/Player.log`; on Windows
`%USERPROFILE%\AppData\LocalLow\Hot dog dog games\C-RAM CIWS Simulator\Player.log`.
Every line from a script starts with `[Mission] `; add your own prefix
(`console.log("[MyMission] ...")`) so your lines are easy to filter. A script
error while loading shows an alert in the editor; an error during gameplay
goes to the log and the rest of `SpawnUnits` does not run, so wrap
experimental code in `try { } catch (e) { console.log("" + e); }` while
developing. An error inside an event handler, timer or update handler is
logged with its stack, shown at the top of the screen for a few seconds, and
only skips that one call.

### `SpawnUnits` ran but nothing happened

The Mission Editor (and the mission list) run `SpawnUnits()` in the parse
pass, where `spawnUnit` returns `null`, `world.*` and `hud.*` throw, and
nothing you create is wanted. Gate live logic:

```js
function SpawnUnits() {
    mission.spawnUnit(...);
    if (!mission.isGameplay) return;
    setupGame();
}
```

### The editor says "No map info found"

`loadMap` must be called with a literal map name from
[Maps](#maps-and-spawn-points). `"random"` and computed names cannot be shown
in the editor.

### My mission names a map that no longer exists

`Bakhmut`, `Gaza`, `Mariupol`, `Meadow`, `OrlovackoMaglic` and `Syria` were
removed. Change the `loadMap` line to a map from the
[current list](#maps-and-spawn-points) and check your coordinates: they
belonged to the old map.

### My code vanished after saving in the editor

The placement view's **Save** rebuilds the file from what is placed. Put
`// MissionKind: script` in the header so the file opens in the code panel
and is saved as written ([Two kinds of mission file](#two-kinds-of-mission-file)).

### My player type or win condition is ignored

Write `mission.setPlayerType("Aircraft", 4)` and
`mission.setWinCondition("Manual")` with literal arguments. The loader's
text scan is the fallback when an `await` inside `Init` delays the real call.

### The round ends immediately

The default win condition is *eliminate all enemies*. A mission with no
enemies (a race, a mini-game) wins the instant it starts. Use
`mission.manual()` or `mission.setWinCondition("Manual")` and end the round
yourself.

### `Init` code did not run in gameplay

`Init()` runs once, in the parse pass. Its settings are journaled and applied
at round start. Put gameplay-time calls in `SpawnUnits()`.

### `setPlayerStartPosition` put me under the terrain

`getTerrainHeight` inside `Init()` samples whatever map is loaded at parse
time, which is the previous round's map, not the one `loadMap` names. Pass a
literal `y` to `setPlayerStartPosition` (read it once from the editor or from
`getTerrainHeight` during a gameplay pass). Inside `SpawnUnits()` the map is
up and `getTerrainHeight` is correct.

### `OnUnitDead` is never called

That callback is not part of the mission API. Use
`units.onDeath(handles, fn)` ([recipe](#detecting-a-death)).

### My timer or handler never runs

Timers and handlers only run while a round is being played: never in the
editor, and not on non-host multiplayer clients. A delay shorter than a frame
fires on the next frame.

### `input.keyDown` misses my key presses

`keyDown`, `keyUp` and the pointer's `pressed` / `released` are true for one
frame, and a script woken by timers does not see every frame. Use
`input.onKey(name, fn)` for keys and a `hud.button` for taps.

### A shape blocks the player

`world.create` gives shapes a solid collider. Pass `collider: "none"` for
decorations, or `collider: "trigger"` for volumes.

### `handle 12 is gone`

The object behind the handle was destroyed (`world.destroy`, or a unit the
game removed). `units.get` reports `gone: true` and `units.alive` reports
`false` instead of throwing, so check with those before giving an old handle
to another call.

### HP multiplier does nothing on the player

The player's unit resets to its own maximum HP at start. `hpMultiplier` is
for AI units.

### Jets ignore my aircraft

AI aircraft default to ground attack. Switch them with `units.dogfight`
([recipe](#making-enemy-jets-dogfight)), or run the whole fight as a team
match with `mission.startAirMatch`.

### My variables reset between rounds

Every round runs the file in a fresh sandbox, so nothing in JavaScript,
`globalThis` included, carries over. Mission objects and HUD elements go with
the round as well. The `mission.wasLastDrone()` / `setLastDrone(v)` flag is
the one value that survives between rounds.

### A tap on my button also counts as a pointer press

`input.pointer()` reads the device directly, so it reports every tap,
including taps on your own HUD buttons: a mini-game that reacts to
`pointer().pressed` also reacts to its buttons. Use one or the other for an
action. (Panels and buttons do keep a tap away from the game's own on-screen
controls; text does not.)

### Replays do not show my mini-game

Replays play back recorded unit state and do not re-run scripts. HUDs,
cutscenes and mission objects are not part of a replay.

### The first round of a session behaved strangely

Very rarely the first custom-mission round after launching the game spawns
the player unit in a bad state. Restart the round; if it recurs, please report
it with your script.

### The allies I spawned at the ground spawn points are nowhere near me

On some maps (`Donetsk`) the ground spawn points are far from the ground
player's start. Use `allyGroundSpots(count)` from
[Common.js](#commonjs-helpers), or place allies relative to
`mission.getPlayerGroundStartPosition()`.

### Can a mission load images, sounds or models?

No. Scripts can only use what the game ships: the built-in shapes in flat
colours, the built-in font, existing units and the map. There is no sound
API.

### Is the script sandboxed?

Yes. Every mission, built-in, made in the editor or downloaded from the hub,
runs in the same sandbox: plain JavaScript and the mission API, no files, no
network, no account data. See [The sandbox](#the-sandbox).


---

## About this repository

This is documentation only; it is not the game. Everything lives on this one
page so it can be read and searched in place (use your browser's find, or
the table of contents above). Example scripts are also available as raw files
under [`examples/src/`](examples/src/), copied from the game's own test
missions and templates; `sync_examples.py` refreshes both the files and the
inlined listings above. [`SHOTLIST.md`](SHOTLIST.md) records how each screenshot
was captured and which ones are stand-ins.

Found a mistake or an API that behaves differently? Open an issue or a pull
request.
