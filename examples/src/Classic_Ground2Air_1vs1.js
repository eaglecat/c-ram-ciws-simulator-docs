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
