// MissionFormatVersion: 1
// Description: Donetsk team skirmishes, convoy crossings and junction control.
// Each mission card plays one scene (MISSION_STAGE 1..3), and each repetition with the player's weapon (MISSION_ROUND 1..5)
// changes where the player stands, where the enemy comes from, how many they are, the hour and the weather.
// All coordinates are absolute; the player is put on the ground found under its start when the round begins.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
const RESPAWN = 3;

// Stage 1. Small, even teams. The player occupies the first slot on the allied side.
const SKIRMISH = [
    { area: "orchard", reverse: false, tickets: 500,
        allies: ["t-72", "t-72"], enemies: ["t-72", "t-72", "t-72"] },
    { area: "bend", reverse: true, tickets: 500,
        allies: ["m1-abrams", "t-72"], enemies: ["t-90a", "t-72", "t-72"] },
    { area: "fork", reverse: false, tickets: 600,
        allies: ["m1-abrams", "t-72", "t-72"], enemies: ["t-90a", "t-90a", "t-72", "t-72"] },
    { area: "boulevard", reverse: false, tickets: 700,
        allies: ["m1-abrams", "m1-abrams", "t-72"], enemies: ["t-90a", "t-90a", "t-72", "t-72"] },
    { area: "orchard", reverse: true, tickets: 800,
        allies: ["m1-abrams", "m1-abrams", "t-72", "t-72"], enemies: ["t-90a", "t-90a", "t-90a", "t-72", "t-72"] }
];

// Stage 2. Truck crossing: [from x, to x, first z, second z, third z]. Each encounter has two waves on separate
// lanes [vehicle, x, start z]. The holding line is on the far side of the crossing.
const RIDGE = [
    // Follow the northern edge of the orchard.
    { player: { x: -3655, z: 3120 }, crossing: [-3780, -3490, 3066, 3076, 3086], stop: 3030, waves: [
        [["bmp-1", -3660, 2825]],
        [["t-72", -3696, 2790]]
    ] },
    // From the village to the fields.
    { player: { x: 2090, z: 7140 }, crossing: [1930, 2220, 7200, 7184, 7169], stop: 7270, waves: [
        [["t-72", 2080, 7380]],
        [["bmp-1", 2010, 7370], ["t-72", 2160, 7420]]
    ] },
    // The trucks turn back towards town. The player looks south across their path.
    { player: { x: 3608, z: 3608 }, crossing: [3705, 3415, 3517, 3552, 3589], stop: 3490, waves: [
        [["bmp-1", 3560, 3360], ["t-72", 3610, 3390]],
        [["t-72", 3530, 3340], ["bmp-1", 3580, 3350]]
    ] },
    // The convoy crosses the rise above the bend.
    { player: { x: 3620, z: 3850 }, crossing: [3480, 3770, 3772, 3798, 3818], stop: 3730, waves: [
        [["t-72", 3570, 3580], ["bmp-1", 3640, 3580]],
        [["t-72", 3590, 3550], ["t-90a", 3680, 3540]]
    ] },
    // Looking back across the fork from the opposite rise.
    { player: { x: 2050, z: 7430 }, crossing: [1950, 2240, 7323, 7339, 7361], stop: 7290, waves: [
        [["t-72", 2090, 7160], ["t-72", 2220, 7130]],
        [["bmp-1", 2160, 7140], ["t-72", 2040, 7100], ["t-90a", 2250, 7090]]
    ] }
];

// Stage 3. Short battles for a street junction. The ally
// follows a different lane. The reserve responds when the player or lead ally reaches
// the intersection or the first defenders are gone.
const BLOCKS = [
    // Enter from the south, with the two teams' support arriving along the boulevard.
    { x: 1048, z: 3830, point: [1062, 3980],
        allies: [["t-72", 780, 4044, 1044, 3994]],
        defenders: [["t-72", 1084, 4077, 1064, 3998]],
        reserve: [["t-72", 1297, 3926, 1074, 3977]] },
    // The orchard opens into a field between the houses.
    { x: -3662, z: 2992, point: [-3670, 2840],
        allies: [["t-72", -3696, 3010, -3680, 2845]],
        defenders: [["t-72", -3732, 2650, -3688, 2820]],
        reserve: [["t-90a", -3570, 2660, -3650, 2830]] },
    // The side road joins after the player leaves the last houses.
    { x: 3436, z: 3543, point: [3590, 3550], joinAfter: 57,
        allies: [["t-72", 3586, 3740, 3600, 3566]],
        defenders: [["t-72", 3760, 3595, 3603, 3553], ["bmp-1", 3740, 3548, 3612, 3541]],
        reserve: [["t-90a", 3610, 3406, 3592, 3534]] },
    // Two groups converge at the fork. The reserve arrives from the village.
    { x: 1980, z: 7250, point: [2160, 7310],
        allies: [["t-72", 2000, 7320, 2140, 7310]],
        defenders: [["t-72", 2360, 7440, 2170, 7320], ["t-90a", 2390, 7360, 2185, 7310]],
        reserve: [["bmp-1", 2160, 7100, 2160, 7280]] },
    // Enter the western junction from the north while the two side groups converge.
    { x: 895, z: 4179, point: [865, 4025],
        allies: [["t-72", 1182, 3938, 891, 4012], ["bmp-1", 1080, 3978, 887, 4024]],
        defenders: [["t-90a", 847, 3881, 865, 4009], ["t-72", 705, 4084, 846, 4041]],
        reserve: [["t-72", 654, 4084, 854, 4031], ["bmp-1", 692, 4047, 863, 4013]] }
];

// time and weather per repetition
const SKIES = [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 0, weather: "Cloudy 0" }, { hour: 16, minute: 0, weather: "Cloudy 3" },
    { hour: 5, minute: 45, weather: "Cloudy 1" }, { hour: 14, minute: 0, weather: "Clear Sky" }];

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 1), 3);
    }
    return 1;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

function bearingTo(from, to) {
    return Math.atan2(to.x - from.x, to.z - from.z) * 180 / Math.PI;
}

// The player's start: position and hull bearing.
function playerStart() {
    const r = missionRound() - 1;
    if (stageNumber() === 2) {
        const ridge = RIDGE[r];
        const lead = ridge.waves[0][0];
        return { x: ridge.player.x, z: ridge.player.z, bearing: bearingTo(ridge.player, { x: lead[1], z: lead[2] }) };
    }
    const block = BLOCKS[r];
    return { x: block.x, z: block.z, bearing: bearingTo(block, { x: block.point[0], z: block.point[1] }) };
}

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(stageNumber() === 2);
    const sky = SKIES[missionRound() - 1];
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    if (stageNumber() === 1) {
        const r = SKIRMISH[missionRound() - 1];
        setConquestStart(donetskConquest(r.area, r.reverse));
        return;
    }
    // Init runs before the terrain loads: a height above any ground here, SpawnUnits sets the vehicle down.
    const p = playerStart();
    mission.setPlayerStartPosition("Ground", p.x, 80, p.z, p.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 1) {
        const r = SKIRMISH[missionRound() - 1];
        spawnConquest(donetskConquest(r.area, r.reverse), r.allies, r.enemies, r.tickets, 300, RESPAWN);
        return;
    }
    const p = playerStart();
    mission.movePlayer(p.x, mission.getTerrainHeight(p.x, p.z) + 0.3, p.z, p.bearing);
    if (stageNumber() === 2) {
        mission.setPlayerRespawn(RESPAWN);
        spawnRidge();
    } else {
        spawnBlock();
    }
}

// The lists above are written for a player on the anti-Russian side; a player in a Russian-only tank meets the
// other side's tanks in their place (Common.js armourUnit).
function spawn(id, x, z, heading, team) {
    id = armourUnit(id);
    const u = mission.spawnUnit(id, x, mission.getTerrainHeight(x, z) + 0.3, z, heading, team, false, 1, 1);
    if (!u) {
        throw new Error("Unit did not spawn: " + id);
    }
    return u;
}

function pathPoint(x, z) {
    return x + "," + mission.getTerrainHeight(x, z) + "," + z;
}

function park(lane, team) {
    const [id, x, z, toX, toZ] = lane;
    const heading = bearingTo({ x, z }, { x: toX, z: toZ });
    const unit = spawn(id, x, z, heading, team);
    mission.setUnitHoldPosition(unit, true);
    return unit;
}

function drive(unit, lane) {
    if (!units.alive(unit)) {
        return;
    }
    mission.setUnitHoldPosition(unit, false);
    if (!mission.setUnitPath(unit, pathPoint(lane[3], lane[4]))) {
        throw new Error("Street route failed");
    }
}

// Three trucks cross the player's view on separate tracks. Two must survive. The
// first heads out now, the others move when the player breaks the first attack.
// Clearing the ridge also secures any survivors still on the road.
function spawnRidge() {
    const ridge = RIDGE[missionRound() - 1];
    const waves = ridge.waves;
    const show = missionObjective();
    const trucks = [];
    const safe = new Set();
    let done = false;
    const [from, to, ...tracks] = ridge.crossing;
    const heading = Math.sign(to - from) * 90;
    for (const z of tracks) {
        const truck = spawn("kamaz", from, z, heading, TEAM_ALLY);
        mission.setUnitHoldPosition(truck, true);
        trucks.push({ unit: truck, z: z });
    }
    const convoy = trucks.map(function (t) { return t.unit; });
    function resolve(clear) {
        if (done) {
            return;
        }
        const possible = new Set(safe);
        for (const u of units.living(convoy)) {
            possible.add(u.h);
        }
        let rescued = safe.size;
        if (clear) {
            rescued = Math.min(2, possible.size);
        }
        show("Save trucks", "   " + rescued + " / 2");
        if (possible.size < 2) {
            done = true;
            mission.fail();
        } else if (clear || safe.size >= 2) {
            done = true;
            mission.win();
        }
    }
    function cross(t) {
        if (done || !units.alive(t.unit)) {
            return;
        }
        const route = pathPoint(from, t.z) + ";" + pathPoint(to, t.z);
        mission.setUnitHoldPosition(t.unit, false);
        if (!mission.setUnitPath(t.unit, route)) {
            throw new Error("Truck cannot cross");
        }
        units.onPathDistance([t.unit], route, Math.abs(to - from) - 18, function () {
            if (!done && units.alive(t.unit)) {
                safe.add(t.unit.h);
                resolve(false);
            }
        });
    }
    units.onDeath(convoy, function () { resolve(false); });
    resolve(false);
    cross(trucks[0]);
    units.runWaves({ count: waves.length, first: 0, next: 0, settle: 0.5 }, function (index) {
        const enemies = [];
        if (done) {
            return enemies;
        }
        for (const e of waves[index]) {
            let yaw = 0;
            if (e[2] > ridge.stop) {
                yaw = 180;
            }
            const u = spawn(e[0], e[1], e[2], yaw, TEAM_ENEMY);
            if (!mission.setUnitPath(u, pathPoint(e[1], ridge.stop))) {
                throw new Error("Cannot cross the ridge: " + e[0]);
            }
            units.setDeliberateMiss(u, true);
            enemies.push(u);
        }
        // Give the player a first look as each group comes over the ridge.
        setTimeout(function () {
            if (!done) {
                for (const u of units.living(enemies)) {
                    units.setDeliberateMiss(u, false);
                }
            }
        }, 6500);
        return enemies;
    }, function (index) {
        if (index === 0) {
            cross(trucks[1]);
            setTimeout(function () { cross(trucks[2]); }, 6000);
        }
    }, function () {
        resolve(true);
    });
}

function spawnBlock() {
    const block = BLOCKS[missionRound() - 1];
    const [x, z] = block.point;
    mission.startSpotting(x, z, 2000);
    mission.startConquest(x, z, 54, 400, 180, RESPAWN);
    const allies = block.allies.map(function (lane) { return park(lane, TEAM_ALLY); });
    const defenders = block.defenders.map(function (lane) { return park(lane, TEAM_ENEMY); });
    const reserve = block.reserve.map(function (lane) { return park(lane, TEAM_ENEMY); });
    for (const unit of allies.concat(defenders, reserve)) {
        units.respawnOnDeath(unit, RESPAWN);
    }
    let sent = false;
    function reinforce() {
        if (sent) {
            return;
        }
        sent = true;
        reserve.forEach(function (unit, i) { drive(unit, block.reserve[i]); });
    }
    units.onAllDead(defenders, reinforce);
    const street = pathPoint(block.x, block.z) + ";" + pathPoint(x, z);
    const distance = Math.hypot(block.x - x, block.z - z);
    function join() {
        allies.forEach(function (unit, i) { drive(unit, block.allies[i]); });
    }
    if (block.joinAfter) {
        player.onPathDistance(street, block.joinAfter, join);
    }
    player.onPathDistance(street, distance - 65, reinforce);
    // The ally can get there first, including when the player takes a side road.
    const route = block.allies[0];
    units.onPathDistance([allies[0]], pathPoint(route[1], route[2]) + ";" + pathPoint(x, z),
        Math.hypot(route[1] - x, route[2] - z) - 54, reinforce);
    if (!block.joinAfter) {
        join();
    }
    defenders.forEach(function (unit, i) { drive(unit, block.defenders[i]); });
}
