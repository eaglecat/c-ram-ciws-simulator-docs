// MissionFormatVersion: 1
// Description: Donetsk close air support: an enemy line that has ours pinned between two windbreaks, the convoy
// driving up to it, and the helicopters and attack jets coming in over it. Everything the enemy brought has to go;
// nothing on the ground loses the round (no convoy that gets through, no line that has to hold).
// Each mission card plays one scene: stage 2 is the jets' card, stage 3 the helicopters' (the convoy
// alone). The coordinates are owned by this script and absolute.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The convoy drives a different stretch of Ramp 8 each round. ROUTE is the right-hand lane, 1.75 m right of the
// road centre, 3.5 km long; it ends 1.5 km north of the windbreaks. The helicopter card faces the lead vehicle
// from ahead of the column, which parks before it can pass the helicopter's starting position.
const COLUMN = {
    // Distance along ROUTE to the rear vehicle at the start of each round.
    start: [0, 480, 850, 1200, 1600],
    // 1.4-1.65 km from the lead and 143 m above ground
    helicopters: [{ x: -9000, y: 208, z: 5395, bearing: 307 }, { x: -8643, y: 206, z: 4902, bearing: 316 },
        { x: -8117, y: 200, z: 5110, bearing: 298 }, { x: -7930, y: 202, z: 4434, bearing: 314 }, { x: -7492, y: 201, z: 4552, bearing: 301 }],
    // the helicopter card per repetition (1..5), rear vehicle first (lead vehicle last). A mixed column, trucks
    // between the BTR-80 (apc-2), BMP-1 and MT-LB carriers; no tanks (a T-72 only drags the round out). The
    // repetitions differ by the mix, a vehicle longer at most.
    helicopterRounds: [
        ["kamaz", "mt-lb", "kamaz", "kamaz", "bmp-1", "apc-2"],
        ["apc-2", "kamaz", "mt-lb", "kamaz", "bmp-1"],
        ["mt-lb", "kamaz", "kamaz", "apc-2", "bmp-1", "kamaz"],
        ["apc-2", "kamaz", "mt-lb", "kamaz", "bmp-1", "kamaz"],
        ["mt-lb", "kamaz", "bmp-1", "kamaz", "apc-2", "kamaz", "mt-lb"]
    ],
    spacing: 25,
    // soldiers riding on the hull of the first BMP-1, a new count each round
    riders: { min: 3, max: 5 },
    // time and weather per repetition of the helicopter card
    helicopterSkies: [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 0, weather: "Cloudy 1" }, { hour: 18, minute: 20, weather: "Cloudy 1" },
        { hour: 11, minute: 30, weather: "Cloudy 2" }, { hour: 15, minute: 0, weather: "Cloudy 0" }]
};
const ROUTE = [[-10227.1, 77.8, 6298.3], [-10195.8, 77.4, 6281.0], [-10164.5, 76.8, 6263.8], [-10133.2, 75.9, 6246.5], [-10101.9, 75.6, 6229.3], [-10070.6, 75.3, 6212.0],
    [-10039.3, 74.8, 6194.8], [-10008.1, 74.6, 6177.5], [-9977.0, 74.4, 6160.2], [-9945.9, 74.0, 6142.9], [-9914.8, 73.9, 6125.6], [-9883.7, 73.7, 6108.3],
    [-9852.7, 73.4, 6091.0], [-9821.6, 73.3, 6073.7], [-9790.5, 73.0, 6056.4], [-9759.4, 72.6, 6039.1], [-9728.4, 72.5, 6021.7], [-9697.5, 72.2, 6005.2],
    [-9666.7, 71.8, 5988.6], [-9640.9, 71.6, 5973.4], [-9620.2, 71.5, 5959.5], [-9597.8, 71.1, 5942.3], [-9575.3, 70.7, 5925.0], [-9552.8, 70.6, 5907.7],
    [-9521.8, 70.2, 5884.4], [-9490.7, 69.6, 5861.1], [-9459.7, 69.4, 5837.7], [-9428.6, 68.8, 5814.4], [-9397.6, 68.2, 5791.1], [-9366.5, 68.0, 5767.7],
    [-9335.5, 67.3, 5744.4], [-9304.4, 67.0, 5721.0], [-9273.4, 66.7, 5697.7], [-9242.3, 66.3, 5674.4], [-9211.3, 66.2, 5651.0], [-9180.2, 66.2, 5627.7],
    [-9149.2, 66.2, 5604.3], [-9118.1, 66.3, 5581.0], [-9087.1, 66.4, 5557.7], [-9056.0, 66.6, 5534.3], [-9025.0, 66.7, 5511.0], [-8993.9, 66.9, 5487.7],
    [-8962.9, 67.0, 5464.3], [-8931.8, 67.1, 5441.0], [-8900.8, 67.2, 5417.6], [-8869.7, 67.3, 5394.3], [-8838.7, 67.3, 5371.0], [-8807.6, 67.4, 5347.6],
    [-8776.6, 67.4, 5324.3], [-8745.5, 67.4, 5300.9], [-8714.5, 67.3, 5277.6], [-8683.4, 67.2, 5254.3], [-8652.4, 67.0, 5230.9], [-8621.3, 66.7, 5207.6],
    [-8590.3, 66.3, 5184.3], [-8559.2, 66.1, 5160.9], [-8528.2, 65.5, 5137.6], [-8497.1, 65.0, 5114.2], [-8466.0, 64.7, 5090.9], [-8434.9, 63.8, 5067.6],
    [-8403.7, 63.2, 5044.3], [-8372.6, 62.9, 5020.9], [-8341.4, 62.3, 4997.6], [-8310.3, 62.0, 4974.3], [-8279.2, 61.6, 4951.0], [-8248.0, 61.1, 4927.6],
    [-8216.9, 60.8, 4904.3], [-8185.7, 60.1, 4881.0], [-8154.6, 59.5, 4857.7], [-8123.4, 59.3, 4834.3], [-8092.3, 59.2, 4811.0], [-8061.2, 59.0, 4787.7],
    [-8030.0, 58.9, 4764.4], [-7998.9, 58.8, 4741.0], [-7967.7, 58.8, 4717.7], [-7936.6, 58.8, 4694.4], [-7905.5, 58.9, 4671.1], [-7874.3, 59.0, 4647.7],
    [-7843.2, 59.2, 4624.4], [-7812.0, 59.4, 4601.1], [-7780.9, 59.6, 4577.8], [-7749.8, 60.0, 4554.4], [-7718.6, 60.1, 4531.1], [-7687.5, 60.1, 4507.8],
    [-7656.3, 60.2, 4484.5], [-7625.2, 60.1, 4461.1], [-7594.0, 60.0, 4437.8], [-7562.9, 59.9, 4414.5], [-7531.8, 59.8, 4391.2], [-7500.6, 59.7, 4367.8],
    [-7469.5, 59.6, 4344.5], [-7438.3, 59.5, 4321.2], [-7407.2, 59.2, 4297.9], [-7376.1, 59.0, 4274.5]];
// Stage 2: a standing fight. Two tree belts (windbreaks) run north-south 550 m apart across the fields; our
// vehicles hold the east belt, theirs the west belt, both inside the trees and neither moving. Nobody sees
// into the other belt (ground spotting counts the tree crowns), so each side fires at where the other's
// guns are heard: rounds land around the hulls, a new spot every burst, and now and then one hits. Their
// soft vehicles and their riflemen stand in the open behind their belt. The player comes in from 6.5 km and
// has to find the guns in the tree line by their muzzle flashes and tracers. Meanwhile their convoy drives
// up Ramp 8 to the north, and their helicopters and then their attack jets come in from the west for our line.
const FIELD = { x: -6950, z: 2800, radius: 900 };
// our spots inside the east belt, south to north
const OURS = [{ x: -6663, z: 2640 }, { x: -6660, z: 2735 }, { x: -6690, z: 2845 }, { x: -6712, z: 2940 }, { x: -6715, z: 2990 }];
// their spots inside the west belt, south to north
// (the belt is a single slanting row of trees: each spot sits 6 m behind the row at its z)
const THEIRS = [{ x: -7206, z: 2620 }, { x: -7196, z: 2680 }, { x: -7221, z: 2760 }, { x: -7228, z: 2840 }, { x: -7240, z: 2920 }, { x: -7231, z: 3000 }];
// behind their belt, in the open
const REAR = [{ x: -7400, z: 2650 }, { x: -7420, z: 2780 }, { x: -7400, z: 2900 }, { x: -7440, z: 2990 }];
// their riflemen, three groups south to north in the open between the belt and the vehicles behind it
const MEN = [
    [{ x: -7318, z: 2712 }, { x: -7326, z: 2720 }, { x: -7312, z: 2724 }],
    [{ x: -7330, z: 2838 }, { x: -7338, z: 2846 }, { x: -7324, z: 2850 }],
    [{ x: -7322, z: 2948 }, { x: -7330, z: 2956 }, { x: -7316, z: 2960 }]
];
const BATTLE = {
    // seconds before our line's first strike call, and between a target's end and the next call
    firstCall: 4,
    nextCall: 6,
    // metres the convoy drives before it parks
    travel: 1100,
    // Both come from behind their line, spaced by how far out they start: the helicopters are over the
    // windbreaks after a minute and a half, the jets as the player has made the first passes.
    helicopters: { x: -12500, y: 230, z: 2800, bearing: 90 },
    jets: { x: -22000, y: 900, z: 2800, bearing: 90 },
    // per repetition (1..5): where the player comes from, the sky, and who stands on which spot. `enemies` is
    // their line in the order ours calls it: a carrier in the belt (`spot`), a vehicle behind the belt
    // (`rear`) or riflemen (`men`: the group, `count` of its men), soft targets first and the BMP-1s last.
    // Two BMP-1s hold the belt (three in the last repetition): theirs are the guns that fire back across
    // the field, the machine guns of the MT-LB and the BTR-80 stay silent against our armour. `convoy` is
    // their column, rear vehicle first. `helicopters` and `jets` are pairs: the opponent of a blue player,
    // then of a red one. Every ground kill costs a jet a pass of its own, so the repetitions grow by a
    // vehicle or an aircraft at a time.
    rounds: [
        { player: { x: -450, y: 1500, z: 3200, bearing: 266 }, hour: 13, minute: 0, weather: "Cloudy 1",
            allies: [{ id: "bmp-1", spot: 1 }, { id: "zu-23-2-landed", spot: 2 }, { id: "bmp-1", spot: 3 }],
            enemies: [{ id: "mt-lb", spot: 3 }, { men: 1, count: 3 }, { id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 4 }],
            convoy: ["kamaz", "bmp-1", "kamaz"], helicopters: [["mi-24", "ah-1"]], jets: [["su-25", "a-10"]] },
        { player: { x: -6950, y: 1300, z: -3700, bearing: 0 }, hour: 10, minute: 0, weather: "Cloudy 0",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 2 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 2 }, { men: 0, count: 3 }, { id: "kamaz", rear: 2 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 5 }],
            convoy: ["kamaz", "bmp-1", "mt-lb"], helicopters: [["mi-28", "ah-1"]], jets: [["su-25", "a-10"]] },
        { player: { x: -6950, y: 1800, z: 9300, bearing: 180 }, hour: 15, minute: 0, weather: "Cloudy 2",
            allies: [{ id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "zu-23-2-landed", spot: 3 }],
            enemies: [{ id: "mt-lb", spot: 4 }, { men: 2, count: 3 }, { id: "kamaz", rear: 1 }, { id: "bmp-1", spot: 1 }, { id: "bmp-1", spot: 2 }],
            convoy: ["kamaz", "kamaz", "bmp-1", "apc-2"], helicopters: [["ka-52", "ah-64"]], jets: [["su-25", "a-10"]] },
        { player: { x: -500, y: 1200, z: 2300, bearing: 274 }, hour: 18, minute: 20, weather: "Cloudy 1",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 3 }, { men: 1, count: 3 }, { id: "kamaz", rear: 1 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 1 }],
            convoy: ["kamaz", "mt-lb", "bmp-1", "kamaz"], helicopters: [["mi-24", "ah-1"]], jets: [["su-25", "a-10"], ["su-25", "a-10"]] },
        { player: { x: -2350, y: 2000, z: 7300, bearing: 226 }, hour: 11, minute: 30, weather: "Cloudy 0",
            allies: [{ id: "bmp-1", spot: 0 }, { id: "zu-23-2-landed", spot: 1 }, { id: "bmp-1", spot: 2 }, { id: "zu-23-2-landed", spot: 3 }, { id: "bmp-1", spot: 4 }],
            enemies: [{ id: "apc-2", spot: 3 }, { men: 0, count: 3 }, { id: "kamaz", rear: 0 }, { id: "bmp-1", spot: 0 }, { id: "bmp-1", spot: 2 },
                { id: "bmp-1", spot: 5 }],
            convoy: ["kamaz", "kamaz", "bmp-1", "apc-2"], helicopters: [["mi-24", "ah-1"], ["ka-52", "ah-64"]], jets: [["su-25", "a-10"], ["su-25", "a-10"]] }
    ]
};

// Both jets carry two heat-seeking missiles for the aircraft beside their ground weapons: the presets
// are either all for the ground or all for the air. Station order is the loadout's own.
const SU25_WEAPONS = "drop_bomb KAB-500L holder,R-73,Rocket pod B-13L,Rocket pod B-13L,R-73,drop_bomb KAB-500L holder";
const A10_WEAPONS = "AGM-65 Maverick,AIM-9 Sidewinder,Rocket pod LAU-68,drop_bomb Mk-82 GBU-38 500lb holder," +
    "drop_bomb Mk-82 GBU-38 500lb holder,Rocket pod LAU-68,AIM-9 Sidewinder,AGM-65 Maverick";

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 2), 3);
    }
    return 2;
}

// Repetition of the stage with the player's weapon (1..5)
function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    let type = "Aircraft";
    if (stageNumber() === 3) {
        type = "Helicopter";
    }
    mission.setPlayerType(type, TEAM_ALLY);
    mission.setPlayerWeapons("su-25", SU25_WEAPONS);
    mission.setPlayerWeapons("a-10", A10_WEAPONS);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(true);
    let sky = BATTLE.rounds[missionRound() - 1];
    if (stageNumber() === 3) {
        sky = COLUMN.helicopterSkies[missionRound() - 1];
    }
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    let p = BATTLE.rounds[missionRound() - 1].player;
    if (stageNumber() === 3) {
        p = COLUMN.helicopters[missionRound() - 1];
    }
    mission.setPlayerStartPosition(type, p.x, p.y, p.z, p.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 2) {
        spawnBattle();
    } else {
        spawnColumnCard();
    }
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

// The convoy on Ramp 8: `ids` rear vehicle first, driving `travel` metres. A squad rides on the hull of its first
// BMP-1; they are passengers, not part of what has to be destroyed: whoever lives through the loss of the
// vehicle gets off and fights on foot. Losing the lead brings the column to a halt (`onHalt`).
function spawnConvoy(ids, travel, onHalt) {
    const lengths = [0];
    for (let i = 1; i < ROUTE.length; i++) {
        lengths.push(lengths[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][2] - ROUTE[i - 1][2]));
    }
    function along(distance) {
        let i = 1;
        while (i < ROUTE.length - 1 && lengths[i] < distance) {
            i++;
        }
        const a = ROUTE[i - 1], b = ROUTE[i];
        const t = Math.min(Math.max((distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), 0), 1);
        return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t,
            heading: Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI };
    }
    // The route up to `distance` m, ending on that point.
    function routeTo(distance) {
        const points = [];
        for (let i = 0; i < ROUTE.length && lengths[i] < distance; i++) {
            points.push(ROUTE[i][0] + "," + ROUTE[i][1] + "," + ROUTE[i][2]);
        }
        const end = along(distance);
        points.push(end.x + "," + end.y + "," + end.z);
        return points.join(";");
    }
    let at = COLUMN.start[missionRound() - 1];
    const column = [];
    const cargo = [];
    const riders = [];
    let carrier = null;
    for (const id of ids) {
        const p = along(at);
        const u = mission.spawnUnit(id, p.x, p.y + 1, p.z, p.heading, TEAM_ENEMY, false, 1, 1);
        if (u && id === "bmp-1" && !carrier) {
            carrier = u;
            const count = randomRange(COLUMN.riders.min, COLUMN.riders.max + 1);
            for (let i = 0; i < count; i++) {
                // over the hull, never on the road: a man standing there is an obstacle to the column
                const s = mission.spawnUnit("soldier", p.x, p.y + 3, p.z, p.heading, TEAM_ENEMY, false, 1, 1, "ak");
                if (s) {
                    riders.push(s);
                }
            }
        }
        // Everyone travels the same distance, preserving the spacing.
        if (!u || !mission.setUnitPath(u, routeTo(at + travel))) {
            throw new Error("Column vehicle cannot take the road: " + id);
        }
        column.push(u);
        if (id === "kamaz") {
            cargo.push(u);
        }
        at += COLUMN.spacing;
    }
    for (const s of riders) {
        units.rideWhenReady(s, carrier);
    }
    units.onDeath(column[column.length - 1], function () {
        const survivors = units.living(column);
        if (survivors.length) {
            for (const u of survivors) {
                mission.setUnitHoldPosition(u, true);
            }
            onHalt();
        }
    });
    return { column: column, cargo: cargo, riders: riders, carrier: carrier };
}

// The helicopter card: the convoy alone.
function spawnColumnCard() {
    const convoy = spawnConvoy(COLUMN.helicopterRounds[missionRound() - 1], 850, function () {
        if (!state.finished) {
            flash("Column halted");
        }
    });
    const cargo = convoy.cargo;
    // Only the supply trucks count.
    const show = missionObjective();
    const state = { finished: false, left: cargo.length };
    let message;
    let label = "Stop trucks";
    function objective() {
        if (!state.finished) {
            show(label, "   " + (cargo.length - state.left) + " / " + cargo.length);
        }
    }
    function flash(key) {
        clearTimeout(message);
        label = key;
        objective();
        message = setTimeout(function () {
            label = "Stop trucks";
            objective();
        }, 4000);
    }
    objective();
    message = setTimeout(function () { flash("Stop lead"); }, 4000);
    const startedAt = game.time();
    const test = makeTest(function () {
        return { left: state.left, finished: state.finished, column: units.get(convoy.column),
            carrier: convoy.carrier, riders: units.get(convoy.riders) };
    }, function () {
        units.killAll(convoy.column, Math.max(0, startedAt + 5 - game.time()));
    });
    units.onDeath(cargo, function () {
        state.left--;
        objective();
    });
    units.onAllDead(cargo, function () {
        state.finished = true;
        clearTimeout(message);
        test.done = true;
        test.passed = true;
        test.log = "supplies destroyed";
        mission.win();
    });
}

function spawnBattle() {
    const round = BATTLE.rounds[missionRound() - 1];
    mission.startSpotting(FIELD.x, FIELD.z, FIELD.radius);
    // Everybody stays where they stand, facing the other belt.
    function place(id, spot, heading, team, weapon) {
        const u = mission.spawnUnit(id, spot.x, mission.getTerrainHeight(spot.x, spot.z) + 0.3, spot.z, heading, team, false, 1, 1, weapon);
        if (!u) {
            throw new Error("Did not spawn: " + id);
        }
        // false for the emplaced gun, which has nowhere to go anyway
        mission.setUnitHoldPosition(u, true);
        return u;
    }
    const allies = [];
    for (const v of round.allies) {
        const u = place(v.id, OURS[v.spot], 270, TEAM_ALLY, "");
        // the fight is already on: each side has heard the other's guns
        units.markHeard(u);
        allies.push(u);
    }
    // Their side, one strike call each: a vehicle, or a group of riflemen.
    const calls = [];
    const kinds = [];
    const enemies = [];
    for (const e of round.enemies) {
        const targets = [];
        if (e.men !== undefined) {
            for (let i = 0; i < e.count; i++) {
                targets.push(place("soldier", MEN[e.men][i], 90, TEAM_ENEMY, "ak"));
            }
            kinds.push("infantry");
        } else {
            let spot = REAR[e.rear];
            if (e.spot !== undefined) {
                spot = THEIRS[e.spot];
            }
            const u = place(e.id, spot, 90, TEAM_ENEMY, "");
            units.markHeard(u);
            targets.push(u);
            kinds.push("vehicles");
        }
        calls.push(targets);
        for (const u of targets) {
            enemies.push(u);
        }
    }
    // The convoy is called last, once the line is broken (it is on the way until then).
    const convoy = spawnConvoy(round.convoy, BATTLE.travel, function () {});
    calls.push(convoy.column);
    kinds.push("vehicles");
    for (const u of convoy.column) {
        enemies.push(u);
    }
    // Their aircraft, side by side: the helicopters take on whatever of ours is nearest, the jets go
    // through our line vehicle by vehicle.
    const camp = playerCamp();
    function flight(pairs, entry, apart, loadout) {
        const flown = [];
        for (let i = 0; i < pairs.length; i++) {
            const id = campPick(camp, pairs[i][0], pairs[i][1]);
            const z = entry.z + (i - (pairs.length - 1) / 2) * apart;
            const u = mission.spawnUnit(id, entry.x, entry.y, z, entry.bearing, TEAM_ENEMY, false, 1, 1, "", loadout);
            if (!u) {
                throw new Error("Aircraft did not spawn: " + id);
            }
            flown.push(u);
            enemies.push(u);
        }
        return flown;
    }
    const helicopters = flight(round.helicopters, BATTLE.helicopters, 300, LOADOUT.MULTIROLE);
    const jets = flight(round.jets, BATTLE.jets, 600, LOADOUT.AIR_TO_GROUND);
    for (let i = 0; i < jets.length; i++) {
        units.attackInTurn(jets[i], [allies.slice(i).concat(allies.slice(0, i))]);
    }
    // Our line calls them one at a time (units.callStrikes: the target marked on the HUD): the first
    // BATTLE.firstCall seconds in, the next BATTLE.nextCall after the called one is dead.
    const state = { finished: false, allies: allies.length, enemies: enemies.length };
    const startedAt = game.time();
    const test = makeTest(function () {
        return { allies: state.allies, enemies: state.enemies, finished: state.finished, convoy: units.get(convoy.column),
            helicopters: units.get(helicopters), jets: units.get(jets) };
    }, function () {
        units.killAll(enemies, Math.max(0, startedAt + 5 - game.time()));
    });
    units.callStrikes(allies, calls, kinds, BATTLE.firstCall, BATTLE.nextCall);
    units.onDeath(allies, function () {
        state.allies--;
    });
    units.onDeath(enemies, function () {
        state.enemies--;
    });
    // Losing our line doesn't end the round: only the enemy's end does.
    units.onAllDead(enemies, function () {
        state.finished = true;
        test.done = true;
        test.passed = true;
        test.log = "battle won allies=" + state.allies;
        mission.win();
    });
}
