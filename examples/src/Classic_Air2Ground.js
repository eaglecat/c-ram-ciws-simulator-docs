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
