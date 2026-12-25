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
