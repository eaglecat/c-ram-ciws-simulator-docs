// MissionFormatVersion: 1
// Description: Island air defence site against one boss attack aircraft.
// The player's gun truck is one of an air defence site on the island's ground start: one more gun and two
// parked vehicles stand round it, and a single attack aircraft works the site over, pass after pass.
// The jet works through the site's vehicles and gun first; the truck is its target only once nothing else
// stands. Shooting it down wins, losing the truck loses. Not one against one: several guns on the ground
// against the one jet, the fight already on in
// the first second, its bombs falling round the gun more often than on it,
// and all of it at dusk or dawn so the tracers show. All coordinates are absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The map's ground start (Island1 `Player ground spawn point`), authored height.
const PLAYER = { x: -682.02, y: 340.34, z: 1618.79 };
// The site is the player's own camp's (Common.js playerCamp): a blue player's truck (Phalanx, M163, Gepard)
// stands among US and German hardware, a red player's (Pantsir, Shilka) among Soviet, and the jet is the other
// camp's (ROUNDS).
// guns = the site's other gun, metres east and north of the truck: a HEMTT carrying the Smash 30 mm (mount =
// the gun mount it takes in place of its own) or a ZU-23-2. It fires on the jet but lays
// every burst off it (units.setDeliberateMiss): its tracers show where the jet is, the kill is the player's.
// parked = what the jet comes for first: the site's two vehicles that are no air defence.
const SITES = {
    blue: {
        guns: [
            { id: "hemtt", mount: "smash-30mm", east: -60, north: 40 }
        ],
        parked: [
            { id: "humvee", east: 50, north: 75 },
            { id: "humvee", east: -85, north: -50 }
        ]
    },
    red: {
        guns: [
            { id: "zu-23-2-landed", east: -60, north: 40 }
        ],
        parked: [
            { id: "apc-2", east: 50, north: 75 },
            { id: "apc-2", east: -85, north: -50 }
        ]
    }
};
// The jet is in the middle of a pass when the round opens: this far out, already coming in.
const OPENING_DISTANCE = 1700;
// The boss per repetition (1..5): blue = the jet a blue player meets (a red one), red = the jet a red player
// meets (a blue one), axis = compass bearing from the truck to where it comes from, height m above the truck,
// hp = hit point multiplier (the attack jets have 5 of their own, the fighters 2; the truck has 60):
// 50, 100, 150, 200, 250, one more of the boss bar's 50 point segments each round. The jet flies every run straight at its target, and a Phalanx held on its lead (bot)
// shoots it down on its first pass in any round: 9 s into round 1, 13 s into round 5.
// The slow attack jet first, then fighters from the oldest to the newest. Dusk and dawn only.
const ROUNDS = [
    { blue: { id: "su-25", hp: 10 }, red: { id: "a-10", hp: 10 }, axis: 0, height: 300, hour: 13, minute: 0, weather: "Cloudy 1" },
    { blue: { id: "j-8", hp: 50 }, red: { id: "f-4-phantom", hp: 50 }, axis: 90, height: 350, hour: 10, minute: 0, weather: "Cloudy 0" },
    { blue: { id: "mig-29", hp: 75 }, red: { id: "f-16", hp: 75 }, axis: 200, height: 350, hour: 15, minute: 0, weather: "Cloudy 2" },
    { blue: { id: "su-30mkk", hp: 100 }, red: { id: "f-15", hp: 100 }, axis: 300, height: 350, hour: 18, minute: 20, weather: "Cloudy 1" },
    { blue: { id: "su-57", hp: 125 }, red: { id: "f-35a", hp: 125 }, axis: 45, height: 400, hour: 11, minute: 30, weather: "Clear Sky" }
];

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

// Where the round's boss appears.
function bossEntry(round) {
    const away = round.axis * Math.PI / 180;
    return { x: PLAYER.x + Math.sin(away) * OPENING_DISTANCE, y: PLAYER.y + round.height, z: PLAYER.z + Math.cos(away) * OPENING_DISTANCE };
}

async function Init() {
    const round = ROUNDS[missionRound() - 1];
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setRevealAllEnemies(true);
    // A fixed summer day: the hour gives the same light whatever the device's date (on Island1 the sun rises at 6 and sets at 18).
    mission.setDate(6, 21);
    mission.setSunTime(round.hour, round.minute);
    mission.setWeather(round.weather);
    await mission.loadMap("Island1");
    // The truck and its gunner's view start facing the boss.
    const entry = bossEntry(round);
    mission.setPlayerStartPosition("Ground", PLAYER.x, PLAYER.y, PLAYER.z, round.axis);
    mission.setPlayerStartLook(entry.x, entry.y, entry.z);
}

// A site vehicle on the ground at its offset from the truck.
function spawnAtSite(spot, heading) {
    const x = PLAYER.x + spot.east;
    const z = PLAYER.z + spot.north;
    const u = mission.spawnUnit(spot.id, x, mission.getTerrainHeight(x, z), z, heading, TEAM_ALLY, false, 1, 1);
    if (!u) {
        throw new Error("Site unit did not spawn: " + spot.id);
    }
    if (spot.mount && !mission.setUnitMount(u, spot.mount)) {
        throw new Error("Site unit did not take its mount: " + spot.id + " + " + spot.mount);
    }
    mission.setUnitHoldPosition(u, true);
    return u;
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const round = ROUNDS[missionRound() - 1];
    const camp = playerCamp();
    const site = campPick(camp, SITES.blue, SITES.red);
    const jet = campPick(camp, round.blue, round.red);
    const guns = [];
    for (const gun of site.guns) {
        const u = spawnAtSite(gun, round.axis);
        if (!units.setDeliberateMiss(u, true)) {
            throw new Error("Site gun has no gunner: " + gun.id);
        }
        guns.push(u);
    }
    const parked = [];
    for (const spot of site.parked) {
        parked.push(spawnAtSite(spot, round.axis + 90));
    }

    const entry = bossEntry(round);
    const boss = mission.spawnUnit(jet.id, entry.x, entry.y, entry.z, round.axis + 180, TEAM_ENEMY, false, jet.hp, 1, "", LOADOUT.AIR_TO_GROUND);
    if (!boss) {
        throw new Error("Boss did not spawn: " + jet.id);
    }
    // the boss bar: its hit points against the player's
    units.setBoss(boss);
    // the boss cycle: every pass laid out against the terrain, turning back tight
    let passScale = 1;
    if (typeof MISSION_STAGE !== "undefined" && MISSION_STAGE === 2) {
        passScale = 0.78;
    }
    units.setAggressive(boss, true, passScale);

    // Pass by pass the boss goes for the next standing unit of the site: the parked vehicles in turn, then the
    // site's gun, and the player's truck (the one enemy left to it) only once none of those stands. The passes
    // are the AI's own: it moves on each time it breaks off an attack.
    units.attackInTurn(boss, [parked, guns]);

    const test = { ready: true, done: false, passed: false, log: "",
        start: function () { units.kill(boss); },
        inspect: function () { return { round: missionRound(), boss: units.get(boss) }; }
    };
    globalThis.__gameTest = test;
}
