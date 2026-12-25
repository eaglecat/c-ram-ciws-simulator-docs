// MissionFormatVersion: 1
// Description: Donetsk crossroads drone strike: fly FPV kamikaze drones into enemy posts, vehicles and patrols about 500 m away.
// The operator holds the FPV drone controller (hold fire to launch, the next drone is ready 5 s after one is lost) and a rifle,
// like the Drone Strike mode. All coordinates are absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// Keep each target and patrol on its authored ground. Use terrain cover and stay outside patrol loops.
const STARTS = [[6380, 8990], [6112, 9540], [6445, 9426], [5649, 9358], [6370, 9450]];
const PLAYER = { x: 0, z: 0 };
// One drone per target: they stand apart so one warhead never takes two. Per repetition (1..5) the targets are
// somewhere else and harder: a post at the far windbreak, vehicles tucked into the near windbreak's edge, a patrol
// driving a loop round the field (`path`, absolute points), the farm buildings, then a patrol with an anti-aircraft
// gun watching from the windbreak. Targets without a path stay where they are.
const PATROL = [[6600, 8950], [6050, 8950], [6050, 8650], [5700, 8650], [5700, 8450], [6500, 8450]];
const PATROL_LAPS = 3;
const PATROL_GAP = 50;
const ROUNDS = [
    [{ id: "humvee", x: 6391, z: 9486 }, { id: "soldier", x: 6346, z: 9511 }, { id: "toyota-pickup", x: 6441, z: 9456 }, { id: "soldier", x: 6411, z: 9541 }],
    [{ id: "bmp-1", x: 6112, z: 9040 }, { id: "soldier", x: 6160, z: 9035 }, { id: "kamaz", x: 6260, z: 9042 }, { id: "soldier", x: 6320, z: 9030 },
        { id: "soldier", x: 6000, z: 9040 }],
    [{ id: "toyota-pickup", x: 6600, z: 8950, path: true }, { id: "humvee", x: 6640, z: 8950, path: true }, { id: "kamaz", x: 6680, z: 8950, path: true },
        { id: "soldier", x: 5900, z: 8870 }, { id: "soldier", x: 5960, z: 8990 }],
    [{ id: "mt-lb", x: 5830, z: 8860 }, { id: "toyota-pickup", x: 5990, z: 8950 }, { id: "soldier", x: 5850, z: 8760 }, { id: "soldier", x: 5960, z: 8900 },
        { id: "soldier", x: 5890, z: 8990 }, { id: "soldier", x: 5800, z: 8800 }],
    [{ id: "humvee", x: 6600, z: 8950, path: true }, { id: "toyota-pickup", x: 6640, z: 8950, path: true }, { id: "shilka", x: 6050, z: 9042 },
        { id: "bmp-1", x: 6200, z: 9042 }, { id: "soldier", x: 5850, z: 8760 }, { id: "soldier", x: 5960, z: 8900 }]
];
// The targets are called to the operator one at a time, in the order they are listed: the first FIRST_CALL
// seconds in, the next NEXT_CALL seconds after the called one is gone.
const FIRST_CALL = 4;
const NEXT_CALL = 6;
const SKIES = [{ hour: 11, minute: 0, weather: "Cloudy 1" }, { hour: 14, minute: 30, weather: "Cloudy 0" }, { hour: 10, minute: 0, weather: "Cloudy 2" },
    { hour: 13, minute: 0, weather: "Cloudy 0" }, { hour: 18, minute: 20, weather: "Clear Sky" }];

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    mission.setPlayerType("Infantry", TEAM_ALLY, "fpv-drone,ak,phone");
    mission.setWinCondition("EliminateAllEnemies");
    mission.setRevealAllEnemies(true);
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    const sky = SKIES[missionRound() - 1];
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    const start = STARTS[missionRound() - 1];
    PLAYER.x = start[0];
    PLAYER.z = start[1];
    const first = ROUNDS[missionRound() - 1][0];
    const heading = Math.atan2(first.x - PLAYER.x, first.z - PLAYER.z) * 180 / Math.PI;
    mission.setPlayerStartPosition("Ground", PLAYER.x, 80, PLAYER.z, heading);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    // The patrol's loop from its first corner on, driven PATROL_LAPS times; each vehicle then parks PATROL_GAP m
    // short of the one ahead on the last leg, so one warhead still takes one.
    function patrolPath(order) {
        const points = [];
        for (let lap = 0; lap < PATROL_LAPS; lap++) {
            let first = 0;
            if (lap === 0) {
                first = 1;
            }
            for (let i = first; i < PATROL.length; i++) {
                let x = PATROL[i][0];
                if (lap === PATROL_LAPS - 1 && i === PATROL.length - 1) {
                    x -= order * PATROL_GAP;
                }
                points.push(x + "," + mission.getTerrainHeight(x, PATROL[i][1]) + "," + PATROL[i][1]);
            }
        }
        return points.join(";");
    }
    let patrolOrder = 0;
    const calls = [];
    const kinds = [];
    for (const t of ROUNDS[missionRound() - 1]) {
        const x = t.x;
        const z = t.z;
        let facing = Math.atan2(PLAYER.x - x, PLAYER.z - z) * 180 / Math.PI;
        if (t.path) {
            facing = Math.atan2(PATROL[1][0] - PATROL[0][0], PATROL[1][1] - PATROL[0][1]) * 180 / Math.PI;
        }
        let u;
        if (t.id === "soldier") {
            u = mission.spawnUnit("soldier", x, mission.getTerrainHeight(x, z), z, facing, TEAM_ENEMY, false, 1, 1, "ak");
        } else {
            u = mission.spawnUnit(t.id, x, mission.getTerrainHeight(x, z), z, facing, TEAM_ENEMY, false, 1, 1);
        }
        if (!u) {
            throw new Error("Target did not spawn: " + t.id);
        }
        calls.push([u]);
        if (t.id === "soldier") {
            kinds.push("infantry");
        } else {
            kinds.push("vehicles");
        }
        if (t.path) {
            if (!mission.setUnitPath(u, patrolPath(patrolOrder))) {
                throw new Error("Patrol vehicle cannot take its loop: " + t.id);
            }
            patrolOrder++;
        } else {
            mission.setUnitHoldPosition(u, true);
        }
    }
    // Rough calls (units.callStrikes, roughly): the mark on the HUD and on the phone's map lies off the target
    // and stays where it was put, so a patrol drives away from its mark. The operator's own unit stands for the
    // caller (there is no squad in this scene); it exists once the round runs.
    player.onUnit(function () {
        units.provideRecon(player.unit());
        units.callStrikes([player.unit()], calls, kinds, FIRST_CALL, NEXT_CALL, undefined, undefined, true);
    });
}
