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
