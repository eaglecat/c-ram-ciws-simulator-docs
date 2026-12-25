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
