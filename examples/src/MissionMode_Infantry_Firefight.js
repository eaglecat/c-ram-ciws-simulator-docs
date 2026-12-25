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
