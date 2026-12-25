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
