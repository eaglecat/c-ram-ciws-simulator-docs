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
