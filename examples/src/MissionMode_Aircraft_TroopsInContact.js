// MissionFormatVersion: 1
// Description: Help the squad in the Donetsk farm fields from a jet, or over farms, trenches and apartments from a helicopter.
// Every enemy group destroyed wins; losing the whole friendly squad loses. All coordinates are absolute.
const TEAM_ALLY = 1;
// true: both sides' fire misses on purpose until a call has waited so long that units.strikeOverdue is set,
// then that call's targets start to hit the squad.
const STAGED_MISSES = false;
const TEAM_ENEMY = 2;
// Per repetition (1..5): the squad's size, the calls in order (group, how many of its men), the sky, and
// the starting position of the jet for the farm field.
// Heights are authored because the terrain is not ready when Init reads the mission.
const ROUNDS = [
    { squad: 6, calls: [["a", 2], ["c", 2]], hour: 13, minute: 0, weather: "Cloudy 1", jet: { x: -8550, y: 1500, z: 4200, bearing: 90 } },
    { squad: 6, calls: [["b", 2], ["d", 2], ["v1", 1]], hour: 10, minute: 0, weather: "Cloudy 1", jet: { x: -2550, y: 1200, z: 10200, bearing: 180 } },
    { squad: 7, calls: [["e", 2], ["a", 2], ["f", 2]], hour: 18, minute: 20, weather: "Clear Sky", jet: { x: -6750, y: 1800, z: 0, bearing: 45 } },
    { squad: 7, calls: [["c", 3], ["v2", 1], ["b", 2]], hour: 15, minute: 0, weather: "Cloudy 0", jet: { x: -8550, y: 1600, z: 7200, bearing: 117 } },
    { squad: 8, calls: [["a", 2], ["v1", 1], ["d", 2], ["f", 2]], hour: 11, minute: 30, weather: "Cloudy 2", jet: { x: -6750, y: 1400, z: 8400, bearing: 135 } }
];
// Aircraft stage 1 uses an open farm field on the Donetsk map.
const FIELD = {
    objective: { x: -2550, z: 4200 },
    squad: [[-2922, 4114], [-2916, 4130], [-2920, 4142], [-2912, 4153],
        [-2922, 4168], [-2914, 4181], [-2920, 4194], [-2913, 4203]],
    groups: {
        a: { men: [[-2566, 4150], [-2556, 4157], [-2549, 4146]] },
        b: { men: [[-2557, 4170], [-2545, 4166], [-2538, 4175]] },
        c: { men: [[-2573, 4237], [-2565, 4245], [-2559, 4236]] },
        d: { men: [[-2567, 4192], [-2551, 4186], [-2541, 4194]] },
        e: { men: [[-2539, 4294], [-2548, 4288], [-2531, 4286]] },
        f: { men: [[-2529, 4234], [-2518, 4236], [-2515, 4228]] },
        v1: { vehicle: [-2566, 4178], hidden: [-2532, 4178] },
        v2: { vehicle: [-2620, 4285], hidden: [-2630, 4263] },
        v3: { vehicle: [-2553, 4292], hidden: [-2522, 4289] }
    },
    rounds: ROUNDS
};
// Helicopter stage 2 is fought at a new place every repetition, none of them among the two-storey houses:
// trenches in the eastern fields, a warehouse yard, a factory by the rail yard, barns in the north-east and a
// farm in the north-west. Our squad stands in a line on open ground 355-395 m from every enemy spot: past where
// a standing man is made out exactly (350 m), so each side knows the other only as "about there" and lays
// searching fire, and inside a rifle's reach (400 m). The riflemen stand 1.6 m off a wall (or beside a trench's
// earthwork) on the squad's side, each seen from a crouch by six or more of the eight squad spots with no building between
// (some building colliders end above the ground: a low line passes under them). A BMP-1 waits
// behind a building where no squad spot sees it (hidden) and drives out to where they do (vehicle) when its call
// comes: from then on its gun is on the squad. All surveyed in play mode by raycast; a moved building needs the
// survey again. The helicopter starts 2.6 km out on the squad's side of the fight, 140 m above the ground there.
const HELI_ROUNDS = [
    { squad: 6, calls: [["a", 2], ["c", 2]], hour: 13, minute: 0, weather: "Cloudy 1", heli: { x: 12380, y: 167, z: 4752, bearing: 210 },
        objective: { x: 11100, z: 2610 },
        spots: [[11229.1, 2968.2], [11255.1, 2953.2], [11281.0, 2938.2], [11307.0, 2923.2], [11333.0, 2908.2], [11359.0, 2893.2], [11385.0, 2878.2], [11410.9, 2863.2]],
        groups: {
            a: { men: [[11054.9, 2640.8], [11063.9, 2640.8], [11072.9, 2640.8]] },
            c: { men: [[11142.5, 2577.6], [11151.2, 2575.3], [11159.9, 2572.9]] }
        } },
    { squad: 6, calls: [["b", 2], ["d", 2], ["v1", 1]], hour: 10, minute: 0, weather: "Cloudy 1", heli: { x: -4539, y: 146, z: 6925, bearing: 90 },
        objective: { x: -1990, z: 6800 },
        spots: [[-2302.2, 6594.1], [-2317.2, 6620.0], [-2332.2, 6646.0], [-2347.2, 6672.0], [-2362.2, 6698.0], [-2377.2, 6724.0], [-2392.2, 6750.0], [-2407.2, 6775.9]],
        groups: {
            b: { men: [[-1994.8, 6823.3], [-1993.6, 6832.2], [-1992.5, 6841.1]] },
            d: { men: [[-1986.5, 6765.6], [-1985.3, 6774.5], [-1984.2, 6783.5]] },
            v1: { vehicle: [-2012.6, 6779.4], hidden: [-1967.6, 6725.8] }
        } },
    { squad: 7, calls: [["e", 2], ["a", 2], ["f", 2]], hour: 18, minute: 20, weather: "Clear Sky", heli: { x: 2873, y: 168, z: 7249, bearing: 220 },
        objective: { x: 1180, z: 5230 },
        spots: [[1466.8, 5465.1], [1477.1, 5436.9], [1487.3, 5408.7], [1497.6, 5380.5], [1507.8, 5352.4], [1518.1, 5324.2], [1528.4, 5296.0], [1538.6, 5267.8]],
        groups: {
            e: { men: [[1110.6, 5472.6], [1103.0, 5467.9], [1095.3, 5463.1]] },
            a: { men: [[1178.1, 5151.3], [1182.8, 5143.7], [1187.5, 5136.0]] },
            f: { men: [[1229.4, 5067.3], [1234.0, 5059.6], [1238.7, 5051.9]] }
        } },
    { squad: 7, calls: [["c", 3], ["v2", 1], ["b", 2]], hour: 15, minute: 0, weather: "Cloudy 0", heli: { x: 11692, y: 164, z: 11371, bearing: 230 },
        objective: { x: 9690, z: 9500 },
        spots: [[9996.9, 9859.0], [10002.1, 9829.4], [10007.3, 9799.9], [10012.5, 9770.3], [10017.7, 9740.8], [10023.0, 9711.3], [10028.2, 9681.7], [10033.4, 9652.2]],
        groups: {
            c: { men: [[9666.6, 9513.0], [9674.4, 9508.5], [9682.2, 9503.9]] },
            b: { men: [[9703.1, 9491.8], [9710.8, 9487.3], [9718.6, 9482.7]] },
            v2: { vehicle: [9640.7, 9601.2], hidden: [9582.9, 9532.3] }
        } },
    { squad: 8, calls: [["a", 2], ["v1", 1], ["d", 2], ["f", 2]], hour: 11, minute: 30, weather: "Cloudy 2", heli: { x: -6193, y: 195, z: 9061, bearing: 70 },
        objective: { x: -3790, z: 9960 },
        spots: [[-4108.8, 9707.7], [-4119.0, 9735.9], [-4129.3, 9764.1], [-4139.5, 9792.3], [-4149.8, 9820.4], [-4160.1, 9848.6], [-4170.3, 9876.8], [-4180.6, 9905.0]],
        groups: {
            a: { men: [[-3761.7, 9827.2], [-3761.6, 9836.2], [-3761.5, 9845.2]] },
            d: { men: [[-3838.9, 10058.4], [-3838.7, 10067.4], [-3838.5, 10076.4]] },
            f: { men: [[-3757.0, 9874.0], [-3756.9, 9883.0], [-3756.9, 9892.0]] },
            v1: { vehicle: [-3849.7, 10104.3], hidden: [-3761.0, 10120.0] }
        } }
];
// Stage 3, the urban fight: the enemy holds the nine-storey apartment blocks of Block 5 (x 4700..4925,
// z 1340..1530), riflemen 2.5 m off the walls that look south-east and BMP-1s behind the buildings; our
// squad stands by the road 340-400 m to the south-east. Every spot is open ground and was checked from
// all eight squad spots in play mode (a, b, c, f: seen by 6-8 of them; the hidden spots by none).
const URBAN = {
    objective: { x: 4830, z: 1420 },
    squad: [[5130, 1170], [5130, 1180], [5130, 1190], [5130, 1200], [5140, 1180], [5140, 1190], [5150, 1180], [5150, 1190]],
    groups: {
        a: { men: [[4787.3, 1341.5], [4816.7, 1341.5]] },
        b: { men: [[4903, 1455], [4912, 1455], [4921, 1455]] },
        c: { men: [[4713, 1353.5], [4727.1, 1353.5], [4698.9, 1353.5]] },
        f: { men: [[4739, 1360], [4739, 1366]] },
        v1: { vehicle: [4850, 1325], hidden: [4850, 1385] },
        v2: { vehicle: [4760, 1338], hidden: [4760, 1395] },
        v3: { vehicle: [4940, 1380], hidden: [4860, 1440] }
    },
    // the helicopter 2.2 km from the blocks (at 3 km they are lost in the haze), hovering 143 m above the
    // ground there (authored heights: the terrain that far out is not loaded when Init asks), from a new side each time
    rounds: [
        { squad: 6, calls: [["a", 2], ["b", 2]], hour: 13, minute: 0, weather: "Cloudy 1", heli: { x: 6634, y: 166, z: 166, bearing: 305 } },
        { squad: 6, calls: [["b", 2], ["c", 2], ["v3", 1]], hour: 11, minute: 0, weather: "Cloudy 1", heli: { x: 7030, y: 157, z: 1420, bearing: 270 } },
        { squad: 7, calls: [["f", 2], ["a", 2], ["c", 2]], hour: 18, minute: 20, weather: "Clear Sky", heli: { x: 4830, y: 113, z: 3620, bearing: 180 } },
        { squad: 7, calls: [["c", 2], ["v1", 1], ["b", 3]], hour: 15, minute: 0, weather: "Cloudy 2", heli: { x: 4830, y: 135, z: -780, bearing: 0 } },
        { squad: 8, calls: [["a", 2], ["v3", 1], ["b", 2], ["c", 2]], hour: 10, minute: 0, weather: "Cloudy 0", heli: { x: 6386, y: 126, z: 2976, bearing: 225 } }
    ]
};
// Seconds after the start before the first call, between a target's end and the next call, and from the last
// target's end to the win (the leader's "good hits" is heard first).
const FIRST_CALL = 4;
const NEXT_CALL = 6;
const WIN_DELAY = 4;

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

// The scene of the stage: where everybody stands and the five repetitions.
function site() {
    if (stageNumber() === 1) {
        return FIELD;
    }
    if (stageNumber() === 3) {
        return URBAN;
    }
    const round = HELI_ROUNDS[missionRound() - 1];
    return { objective: round.objective, squad: round.spots, groups: round.groups, rounds: HELI_ROUNDS };
}

async function Init() {
    const round = site().rounds[missionRound() - 1];
    let type = "Aircraft";
    let p = round.jet;
    if (stageNumber() !== 1) {
        type = "Helicopter";
        p = round.heli;
    }
    mission.setPlayerType(type, TEAM_ALLY);
    mission.setWinCondition("Manual");
    // Each call marks its group on the HUD.
    mission.setRevealAllEnemies(false);
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(round.hour, round.minute);
    mission.setWeather(round.weather);
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition(type, p.x, p.y, p.z, p.bearing);
}

function makeTest(inspect, onStart) {
    const test = { ready: true, done: false, passed: false, log: "", autoKill: false,
        start: function () {
            test.autoKill = true;
            onStart();
        },
        inspect: inspect
    };
    globalThis.__gameTest = test;
    return test;
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const scene = site();
    const SQUAD_SPOTS = scene.squad;
    const round = scene.rounds[missionRound() - 1];
    const objective = scene.objective;
    const squad = [];
    for (let i = 0; i < round.squad; i++) {
        const s = SQUAD_SPOTS[Math.round(i * (SQUAD_SPOTS.length - 1) / Math.max(round.squad - 1, 1))];
        const facing = Math.atan2(objective.x - s[0], objective.z - s[1]) * 180 / Math.PI;
        const u = mission.spawnUnit("soldier", s[0], mission.getTerrainHeight(s[0], s[1]) + 0.3, s[1], facing, TEAM_ALLY, false, 1, 1, "ak");
        if (!u) {
            throw new Error("Squad soldier did not spawn");
        }
        mission.setUnitHoldPosition(u, true);
        units.setDeliberateMiss(u, STAGED_MISSES);
        squad.push(u);
    }
    // Every call's target: its men (or vehicle), facing the squad.
    const calls = [];
    for (const c of round.calls) {
        const group = scene.groups[c[0]];
        const targets = [];
        let what = "infantry";
        if (group.vehicle) {
            what = "vehicles";
            const v = group.hidden;
            const facing = Math.atan2(group.vehicle[0] - v[0], group.vehicle[1] - v[1]) * 180 / Math.PI;
            const u = mission.spawnUnit("bmp-1", v[0], mission.getTerrainHeight(v[0], v[1]) + 0.3, v[1], facing, TEAM_ENEMY, false, 1, 1);
            if (!u) {
                throw new Error("BMP-1 did not spawn");
            }
            mission.setUnitHoldPosition(u, true);
            units.setDeliberateMiss(u, STAGED_MISSES);
            targets.push(u);
        } else {
            for (let i = 0; i < c[1]; i++) {
                const m = group.men[i];
                const facing = Math.atan2(SQUAD_SPOTS[3][0] - m[0], SQUAD_SPOTS[3][1] - m[1]) * 180 / Math.PI;
                const u = mission.spawnUnit("soldier", m[0], mission.getTerrainHeight(m[0], m[1]) + 0.3, m[1], facing, TEAM_ENEMY, false, 1, 1, "ak");
                if (!u) {
                    throw new Error("Enemy soldier did not spawn");
                }
                mission.setUnitHoldPosition(u, true);
                units.setDeliberateMiss(u, STAGED_MISSES);
                targets.push(u);
            }
        }
        calls.push({ targets: targets, what: what, lethal: false, driveTo: group.vehicle });
    }

    const state = { next: 0, current: null, finished: false };
    const test = makeTest(function () {
        return { call: state.next, calls: calls.length, pending: units.strikePending(), overdue: units.strikeOverdue(),
            squad: units.living(squad).length, enemies: calls.reduce(function (n, c) { return n + units.living(c.targets).length; }, 0),
            finished: state.finished };
    }, function () {
        if (state.current) {
            units.killAll(state.current.targets, 0);
        }
    });
    function finish(won, log) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won;
        test.log = log;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    units.onAllDead(squad, function () {
        finish(false, "squad lost");
    });
    // The squad calls the targets in turn, skipping one the player hit before it was called: the first
    // FIRST_CALL seconds in, the next NEXT_CALL after the called one is gone; with none left the objective is
    // clear WIN_DELAY seconds on.
    units.callStrikes(squad, calls.map(function (c) { return c.targets; }), calls.map(function (c) { return c.what; }),
        FIRST_CALL, NEXT_CALL, function (index) {
            const call = calls[index];
            state.current = call;
            state.next = index + 1;
            // The called vehicle moves from its waiting spot to the group.
            if (call.driveTo) {
                const to = call.driveTo;
                mission.setUnitHoldPosition(call.targets[0], false);
                if (!mission.setUnitPath(call.targets[0], to[0] + "," + mission.getTerrainHeight(to[0], to[1]) + "," + to[1])) {
                    throw new Error("BMP-1 cannot drive to its firing spot");
                }
            }
            // The call has waited too long: its target's fire starts to tell.
            if (STAGED_MISSES) {
                units.onStrikeOverdue(function () {
                    if (state.current !== call || call.lethal) {
                        return;
                    }
                    call.lethal = true;
                    for (const u of units.living(call.targets)) {
                        units.setDeliberateMiss(u, false);
                    }
                });
            }
            if (test.autoKill) {
                units.killAll(call.targets, 0);
            }
        }, function () {
            state.current = null;
            state.next = calls.length;
            setTimeout(function () {
                finish(true, "objective cleared squad=" + units.living(squad).length);
            }, WIN_DELAY * 1000);
        });
}
