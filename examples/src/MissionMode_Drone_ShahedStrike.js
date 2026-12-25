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
