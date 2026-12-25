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
