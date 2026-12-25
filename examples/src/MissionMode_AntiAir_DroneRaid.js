// MissionFormatVersion: 1
// Description: Defend the factory, intercept a crossing or escort the road convoy.
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
// The factory gun faces the open southern apron. The guard's tracers help players
// without radar find the column. The observation post is used by the picket test.
const SITES = {
    1: { name: "Drone Raid 1", px: 2428.5, py: 27.4, pz: 3987.8, cruiseY: 158.7,
        ax: 2452.8, ay: 29.5, az: 4098.5, x: 2435.3, y: 34.5, z: 4137.0, sx: 122.1, sy: 13.5, sz: 310.5, ry: 103.84,
        guard: [{ id: "shilka", ahead: 30, right: -20, gunner: true }, { id: "kamaz", ahead: 34, right: 16 },
            { id: "kamaz", ahead: 46, right: 24 }] },
    5: { name: "Observation post", px: 4714.6, py: 3.7, pz: 1068.8, cruiseY: 133.0,
        ax: 4804.8, ay: 12.9, az: 1113.9, x: 4783.26, y: 16.32, z: 1115.12, sx: 46.38, sy: 29, sz: 14.32, ry: 188 }
};
// Each approach has one column: the first `distance` m from the attacked point,
// every next one `gap` m further back (about 8 s apart at the Shahed's dive speed), with lateral offsets only at the observation post,
// so they arrive one at a time.
const RAID = { distance: 1200, gap: 370, side: 60 };
// Rifle pickets under an approach: this far out from the attacked point, this many riflemen each.
const PICKETS = { distances: [700, 1400], count: 3 };
// Daylight over the open fields of the first two stages keeps their opening silhouettes visible.
const FIELD_SKIES = [{ hour: 12, minute: 0, weather: "Clear Sky" }, { hour: 14, minute: 0, weather: "Cloudy 0" },
    { hour: 11, minute: 30, weather: "Cloudy 1" }, { hour: 15, minute: 0, weather: "Clear Sky" }, { hour: 13, minute: 0, weather: "Cloudy 0" }];
// Stage 2: every wave crosses the field ahead of the gun from its west edge to its east one, `gap` m between
// the drones of a wave (about 8 s at the Shahed's 40 m/s cruise). rounds = drones per wave, per repetition.
const CROSSING = { x: 6750, y: 18.82, z: 7450, courseZ: 7810, west: 6330, east: 7170, cruiseY: 145, gap: 330,
    rounds: [[2, 2], [2, 2], [2, 3], [3, 2], [3, 3]],
    guard: [{ id: "shilka", ahead: 40, right: 14, gunner: true }, { id: "kamaz", ahead: 34, right: -16 }] };
// The other stages' time and weather: stage N's repetition R uses entry (N + R - 1) mod 5, so no two
// repetitions of a stage and no two stages' first repetitions look alike.
const SKIES = [{ hour: 13, minute: 0, weather: "Cloudy 1" }, { hour: 16, minute: 0, weather: "Cloudy 2" }, { hour: 18, minute: 20, weather: "Cloudy 1" },
    { hour: 10, minute: 0, weather: "Cloudy 0" }, { hour: 14, minute: 30, weather: "Clear Sky" }];
// Bearings from the defended building. Keep the first column off the gun's
// vertical axis. Introduce the second approach between waves before combining them.
const RAIDS = {
    1: [
        [[{ axis: 175, shahed: 3 }]],
        [[{ axis: 165, shahed: 4 }]],
        [[{ axis: 175, shahed: 3 }], [{ axis: 200, shahed: 2 }]],
        [[{ axis: 200, shahed: 3 }], [{ axis: 165, shahed: 3 }]],
        [[{ axis: 165, shahed: 3 }], [{ axis: 165, shahed: 2 }, { axis: 200, shahed: 2 }]]
    ],
    5: [
        [[{ axis: 274, shahed: 4 }], [{ axis: 274, shahed: 3, lancet: 2 }], [{ axis: 274, shahed: 5 }]],
        [[{ axis: 15, shahed: 4 }], [{ axis: 15, shahed: 3, lancet: 2 }], [{ axis: 274, shahed: 4 }], [{ axis: 15, lancet: 2 }]],
        [[{ axis: 274, shahed: 4 }], [{ axis: 315, shahed: 3 }, { axis: 274, lancet: 2 }], [{ axis: 274, shahed: 3 }, { axis: 15, shahed: 2 }], [{ axis: 315, lancet: 2 }]],
        [[{ axis: 315, shahed: 4 }], [{ axis: 15, shahed: 3, lancet: 2 }], [{ axis: 315, shahed: 3 }, { axis: 274, shahed: 2 }], [{ axis: 15, shahed: 2 }, { axis: 315, lancet: 1 }]],
        [[{ axis: 274, shahed: 4 }], [{ axis: 15, shahed: 3 }, { axis: 274, lancet: 2 }], [{ axis: 315, shahed: 3 }, { axis: 15, shahed: 2 }], [{ axis: 274, shahed: 3 }, { axis: 15, lancet: 2 }]]
    ]
};
// Stage 3: a convoy drives the road south-east from the player's spawn and Lancets chase it.
// ROUTE is the right-hand outer lane of the Highway 16 road (Road Constructor splines, lane centre
// 5.25 m right of the road's centre line), 3.2 km.
const PURSUIT = {
    name: "Road convoy", px: 1704.6, py: 50.7, pz: 7968.7, bearing: 139,
    lancetSpawn: { x: 1384.6, y: 168.7, z: 8340.3 },
    // a wave's column starts this high over the road (spawnDrones puts a Lancet 40 m under it: 78 m up)
    height: 118,
    // convoy vehicles ahead of the player, metres along the route
    convoy: [{ id: "kamaz", at: 30 }, { id: "kamaz", at: 55 }, { id: "kamaz", at: 80 }, { id: "kamaz", at: 105 }],
    // per repetition (1..5): a wave starts when the convoy has driven `at` m. Its Lancets chase from behind
    // (the first wave from the marker behind the start) unless `from` says a flank or ahead down the road
    rounds: [
        [{ at: 0, lancet: 2 }, { at: 350, lancet: 3 }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 3 }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 3, from: "right" }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 4, from: "left" }],
        [{ at: 0, lancet: 3 }, { at: 350, lancet: 4, from: "ahead" }]
    ],
    // a flank wave starts this far off the road beside the convoy, a wave from ahead this far down the road
    flank: 900,
    ahead: 1200,
    // metres between the Lancets of a wave chasing the convoy (they close in on a moving target at about
    // 22 m/s: one every 21 s)
    gap: 470,
    losses: 2,
    // Time and weather per repetition (1..5): the sun stands behind or high above the gunner's view of
    // that repetition's waves (east in the morning for the chase from the north-west, south-west or
    // overhead once waves come from the left and ahead), so the drones and the convoy are lit, not
    // black shapes against a low sun.
    skies: [{ hour: 10, minute: 0, weather: "Cloudy 1" }, { hour: 10, minute: 30, weather: "Cloudy 2" }, { hour: 18, minute: 20, weather: "Cloudy 2" },
        { hour: 15, minute: 0, weather: "Cloudy 1" }, { hour: 12, minute: 30, weather: "Cloudy 0" }]
};
const ROUTE = [[1700.3, 48.1, 7963.9], [1722.2, 47.5, 7943.7], [1739.4, 47.3, 7926.0], [1765.1, 46.3, 7895.4], [1790.8, 45.2, 7864.9], [1807.8, 44.9, 7845.9],
    [1835.6, 44.0, 7821.2], [1863.4, 42.5, 7796.5], [1891.1, 40.9, 7771.8], [1918.9, 40.1, 7747.0], [1946.6, 37.9, 7722.3], [1974.4, 36.1, 7697.6],
    [2002.1, 34.7, 7672.9], [2012.4, 34.1, 7662.6], [2021.8, 33.7, 7651.4], [2026.0, 33.3, 7644.1], [2026.5, 33.1, 7640.5], [2022.5, 32.8, 7620.9],
    [2015.5, 31.6, 7597.4], [2006.3, 30.0, 7571.5], [1997.0, 29.0, 7545.6], [1986.6, 28.4, 7513.9], [1976.1, 26.8, 7482.3], [1965.6, 26.0, 7450.6],
    [1953.7, 25.1, 7416.3], [1941.7, 24.7, 7382.1], [1929.8, 24.5, 7347.9], [1917.8, 24.6, 7313.6], [1906.7, 25.4, 7280.4], [1895.6, 25.9, 7247.2],
    [1884.5, 26.7, 7214.0], [1873.4, 28.3, 7180.8], [1862.3, 29.0, 7147.6], [1851.1, 29.8, 7114.4], [1840.0, 31.0, 7081.2], [1832.2, 31.3, 7055.6],
    [1824.4, 31.7, 7030.0], [1816.5, 32.3, 7004.4], [1809.7, 32.5, 6974.5], [1806.9, 32.8, 6949.7], [1804.1, 32.9, 6924.8], [1798.8, 33.0, 6890.1],
    [1793.5, 33.1, 6855.4], [1788.1, 33.2, 6820.7], [1787.1, 33.2, 6805.4], [1787.3, 33.1, 6794.5], [1790.4, 32.8, 6783.4], [1795.7, 32.4, 6773.4],
    [1805.8, 32.2, 6760.9], [1816.5, 31.5, 6749.9], [1835.0, 29.7, 6733.1], [1853.6, 28.6, 6716.3], [1881.6, 26.8, 6689.5], [1909.7, 25.1, 6662.8],
    [1937.7, 23.3, 6636.0], [1965.8, 21.9, 6609.2], [1994.4, 20.6, 6582.8], [2023.0, 18.9, 6556.4], [2051.6, 18.4, 6530.1], [2080.2, 17.6, 6503.7],
    [2108.8, 16.8, 6477.3], [2137.4, 16.6, 6450.9], [2166.0, 16.3, 6424.5], [2194.6, 16.1, 6398.2], [2223.2, 15.9, 6371.8], [2251.8, 15.5, 6345.4],
    [2280.4, 15.3, 6319.0], [2309.0, 14.6, 6292.6], [2337.6, 14.0, 6266.3], [2366.2, 13.6, 6239.9], [2394.8, 12.8, 6213.5], [2423.4, 12.2, 6187.1],
    [2452.0, 12.1, 6160.7], [2480.6, 11.9, 6134.3], [2508.4, 11.9, 6109.2], [2536.3, 12.0, 6084.1], [2564.2, 12.2, 6059.0], [2592.1, 12.3, 6033.9],
    [2620.0, 12.6, 6008.8], [2647.9, 12.7, 5983.7], [2671.8, 12.6, 5961.7], [2695.7, 12.4, 5939.6], [2720.9, 12.3, 5918.7], [2746.1, 11.6, 5897.8],
    [2763.4, 11.2, 5886.5], [2786.6, 10.5, 5875.2], [2801.9, 9.7, 5870.6], [2822.1, 8.9, 5867.5], [2837.6, 8.2, 5866.6], [2853.1, 7.9, 5867.2],
    [2880.5, 6.6, 5870.4], [2907.9, 5.0, 5873.7], [2927.5, 4.6, 5875.3], [2941.9, 3.9, 5875.0], [2961.1, 3.3, 5872.3], [2984.6, 2.4, 5865.7],
    [3007.8, 1.6, 5857.0], [3031.1, 0.3, 5848.4], [3053.1, -0.3, 5838.0], [3068.9, -1.1, 5827.0], [3079.7, -1.4, 5817.3], [3089.2, -1.9, 5806.6],
    [3094.7, -1.9, 5798.7], [3101.7, -2.3, 5786.1], [3110.3, -2.4, 5765.5], [3118.8, -2.6, 5744.9], [3131.1, -3.0, 5712.1], [3143.4, -3.2, 5679.4],
    [3155.8, -3.0, 5646.7]];

function stageNumber() {
    if (typeof MISSION_STAGE !== "undefined") {
        // Old Factory Yard launches use the merged Drone Raid 1.
        if (MISSION_STAGE === 4) {
            return 1;
        }
        return Math.min(Math.max(MISSION_STAGE, 1), 5);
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

function siteWaves() {
    return RAIDS[stageNumber()][missionRound() - 1];
}

// The point `distance` m out from the attacked point on a group's approach, at the cruise height.
function approachPoint(site, group, distance) {
    const away = group.axis * Math.PI / 180;
    return { x: site.ax + Math.sin(away) * distance, y: site.cruiseY, z: site.az + Math.cos(away) * distance };
}

// Where a site's first drone appears.
function raidEntry(site) {
    return approachPoint(site, siteWaves()[0][0], RAID.distance);
}

// Bearing from the player start to the raid entry: the player starts facing the first wave.
function raidBearing(site) {
    const entry = raidEntry(site);
    return Math.atan2(entry.x - site.px, entry.z - site.pz) * 180 / Math.PI;
}

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("Manual");
    // No enemy is shown that the player's own sensors don't see: without a radar the drones are
    // found by eye and by the allied pickets' tracers.
    mission.setRevealAllEnemies(false);
    let sky = SKIES[(stageNumber() + missionRound() - 1) % SKIES.length];
    if (stageNumber() <= 2) {
        sky = FIELD_SKIES[missionRound() - 1];
    }
    if (stageNumber() === 3) {
        sky = PURSUIT.skies[missionRound() - 1];
    }
    // A fixed summer day; the hours are sun times (mission.setSunTime: sunrise 06:00, sunset 18:00 on any map and date).
    mission.setDate(6, 21);
    mission.setSunTime(sky.hour, sky.minute);
    mission.setWeather(sky.weather);
    await mission.loadMap("Donetsk");
    // Init runs before the terrain loads; use the authored ground height here. The gunner's view
    // starts on where the drones come from (the convoy drives away from them).
    if (stageNumber() === 2) {
        mission.setPlayerStartPosition("Ground", CROSSING.x, CROSSING.y, CROSSING.z, crossingBearing());
        mission.setPlayerStartLook(crossingEntry(), CROSSING.cruiseY, CROSSING.courseZ);
    } else if (stageNumber() === 3) {
        mission.setPlayerStartPosition("Ground", PURSUIT.px, PURSUIT.py, PURSUIT.pz, PURSUIT.bearing);
        mission.setPlayerStartLook(PURSUIT.lancetSpawn.x, PURSUIT.lancetSpawn.y, PURSUIT.lancetSpawn.z);
    } else {
        const site = SITES[stageNumber()];
        const entry = raidEntry(site);
        mission.setPlayerStartPosition("Ground", site.px, site.py, site.pz, raidBearing(site));
        mission.setPlayerStartLook(entry.x, entry.y, entry.z);
    }
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    if (stageNumber() === 2) {
        spawnCrossing();
    } else if (stageNumber() === 3) {
        spawnPursuit();
    } else {
        spawnSiteDefence(SITES[stageNumber()], siteWaves());
    }
}

// Drones of one wave in a column on the line from `aim` towards `from`: the first `distance` m out at height `y`, every
// next one `gap` m further back (RAID). Shaheds and Lancets with an aim point dive at it; without one they hunt ground
// targets on their own.
function spawnDrones(from, y, distance, gap, aim, wave, waveIndex, straight) {
    const out = [];
    const away = Math.atan2(from.x - aim.x, from.z - aim.z);
    const dx = Math.sin(away), dz = Math.cos(away);
    // alternate waves come in a little to either side
    const shift = (waveIndex % 2) * 160 - 80;
    const drones = [];
    for (let i = 0; i < (wave.shahed || 0); i++) {
        drones.push({ id: "shahed-136", altitude: 0 });
    }
    for (let i = 0; i < (wave.lancet || 0); i++) {
        drones.push({ id: "lancet-3", altitude: -40 });
    }
    for (let i = 0; i < drones.length; i++) {
        const along = distance + i * gap;
        let lateral = shift - RAID.side;
        if (i % 2 === 1) {
            lateral = shift + RAID.side;
        }
        if (straight) {
            lateral = 0;
        }
        const x = aim.x + dx * along + dz * lateral;
        const z = aim.z + dz * along - dx * lateral;
        const h = Math.max(y + drones[i].altitude, mission.getTerrainHeight(x, z) + 60);
        const heading = Math.atan2(aim.x - x, aim.z - z) * 180 / Math.PI;
        const u = mission.spawnUnit(drones[i].id, x, h, z, heading, TEAM_ENEMY, false, 1, 1);
        if (!u) {
            throw new Error("Drone did not spawn: " + drones[i].id);
        }
        if (aim.y !== undefined && !units.attackPosition(u, aim.x, aim.y, aim.z)) {
            throw new Error("Drone cannot accept the objective: " + drones[i].id);
        }
        out.push(u);
    }
    return out;
}

function makeTest(inspect, onStart) {
    const test = { ready: true, done: false, passed: false, log: "", autoIntercept: false,
        start: function () {
            test.autoIntercept = true;
            onStart();
        },
        inspect: inspect
    };
    globalThis.__gameTest = test;
    return test;
}

function spawnSiteDefence(site, waves) {
    const state = { wave: -1, cleared: 0, drones: [], hits: 0, spawnedAt: 0, finished: false, credited: {} };
    if (site.guard) {
        spawnGuard(site.guard, site.px, site.pz, raidBearing(site));
    } else {
        spawnPickets(site, waves);
    }
    const factory = stageNumber() === 1;
    let hitLimit = 3;
    let firstDelay = 8;
    if (factory) {
        hitLimit = 2;
        firstDelay = 0;
    }
    let showWave;
    if (factory && waves.length > 1) {
        showWave = missionObjective();
    }

    // A sensor encloses the attacked building, 5 m out from every wall: a diving drone covers over a metre per
    // physics step and is counted only if a step starts with it inside the volume before it dies on the wall.
    // Only this wave's drones can damage it, once each; interceptions elsewhere cannot consume its health.
    const sensor = world.create("empty", { name: "Target impact volume", x: site.x, y: site.y, z: site.z, ry: site.ry,
        collider: "trigger", colliderSize: { x: site.sx + 10, y: site.sy + 10, z: site.sz + 10 } });
    world.onTrigger(sensor, function (e) {
        if (state.finished || !e.unit || state.credited[e.unit.h]) {
            return;
        }
        if (!state.drones.some(function (u) { return u && u.h === e.unit.h; })) {
            return;
        }
        state.credited[e.unit.h] = true;
        state.hits++;
        if (state.hits >= hitLimit) {
            finish(false);
        }
    });

    const test = makeTest(function () {
        return { site: site.name, wave: state.wave, cleared: state.cleared, hits: state.hits, finished: state.finished,
            drones: units.get(state.drones) };
    }, function () {
        if (state.wave >= 0) {
            units.killAll(state.drones, Math.max(0, state.spawnedAt + 3 - game.time()));
        }
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won && state.cleared === waves.length;
        test.log = site.name + " won=" + won + " hits=" + state.hits + " cleared=" + state.cleared;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    // Leave half a second for the last physics contacts before resolving the wave.
    units.runWaves({ count: waves.length, first: firstDelay, next: 8, settle: 0.5 }, function (index) {
        if (showWave) {
            showWave(null, (index + 1) + " / " + waves.length);
        }
        state.wave = index;
        state.spawnedAt = game.time();
        state.drones = [];
        for (const group of waves[index]) {
            state.drones = state.drones.concat(spawnDrones(approachPoint(site, group, RAID.distance), site.cruiseY, RAID.distance, RAID.gap,
                { x: site.ax, y: site.ay, z: site.az }, group, index, factory));
        }
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {
        state.cleared++;
        state.wave = -1;
    }, function () {
        finish(true);
    });
}

// Where a crossing wave's first drone appears: 280 m short of the field's west edge.
function crossingEntry() {
    return CROSSING.west - 280;
}

// Bearing from the crossing gun to there: the player starts facing it.
function crossingBearing() {
    return Math.atan2(crossingEntry() - CROSSING.x, CROSSING.courseZ - CROSSING.z) * 180 / Math.PI;
}

function spawnCrossing() {
    const groups = CROSSING.rounds[missionRound() - 1];
    const total = groups[0] + groups[1];
    const goal = total - 1;
    const state = { wave: -1, drones: [], scored: 0, missed: 0, resolved: {}, finished: false };
    // The wave now crossing out of this round's waves.
    const showWave = missionObjective();
    showWave(null, "1 / " + groups.length);
    const test = makeTest(function () {
        return { site: "Drone Crossing", wave: state.wave, scored: state.scored, goal: goal, missed: state.missed,
            drones: units.get(state.drones), finished: state.finished };
    }, function () {
        units.killAll(state.drones, 3);
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won;
        test.log = "Drone Crossing " + state.scored + "/" + goal + " missed=" + state.missed;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    function resolve(u, missed) {
        if (state.finished || !u || state.resolved[u.h]) {
            return;
        }
        state.resolved[u.h] = true;
        if (missed) {
            state.missed++;
            if (total - state.missed < goal) {
                finish(false);
            }
        } else {
            state.scored++;
            if (state.scored === goal) {
                finish(true);
            }
        }
    }
    // The gun vehicle's tracers point out the course to a player without a search sensor.
    spawnGuard(CROSSING.guard, CROSSING.x, CROSSING.z, crossingBearing());
    // A drone that reaches the field's east edge is a miss, even if it subsequently crashes.
    const gate = world.create("empty", { name: "Field exit", x: CROSSING.east, y: CROSSING.cruiseY, z: CROSSING.courseZ,
        collider: "trigger", colliderSize: { x: 100, y: 360, z: 450 } });
    world.onTrigger(gate, function (e) {
        if (e.unit && units.alive(e.unit) && state.drones.some(function (u) { return u.h === e.unit.h; })) {
            resolve(e.unit, true);
        }
    });
    units.runWaves({ count: groups.length, first: 0, next: 3, settle: 0.5 }, function (i) {
        if (state.finished) {
            return [];
        }
        state.wave = i;
        showWave(null, (i + 1) + " / " + groups.length);
        const entry = crossingEntry();
        const aimX = CROSSING.east + 150;
        state.drones = spawnDrones({ x: entry, z: CROSSING.courseZ }, CROSSING.cruiseY, aimX - entry, CROSSING.gap,
            { x: aimX, y: mission.getTerrainHeight(aimX, CROSSING.courseZ), z: CROSSING.courseZ }, { shahed: groups[i] }, i, true);
        units.onDeath(state.drones, function (u) { resolve(u, false); });
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {}, function () { finish(state.scored >= goal); });
}

// Allied vehicles (a `guard` list) on the ground around the player's gun at px, pz, facing `bearing` like the player.
function spawnGuard(guard, px, pz, bearing) {
    const rad = bearing * Math.PI / 180;
    for (const vehicle of guard) {
        const x = px + Math.sin(rad) * vehicle.ahead + Math.cos(rad) * vehicle.right;
        const z = pz + Math.cos(rad) * vehicle.ahead - Math.sin(rad) * vehicle.right;
        const u = mission.spawnUnit(vehicle.id, x, mission.getTerrainHeight(x, z), z, bearing, TEAM_ALLY, false, 1, 1);
        if (!u) {
            throw new Error("Guard vehicle did not spawn: " + vehicle.id);
        }
        if (vehicle.gunner && !units.setDeliberateMiss(u, true)) {
            throw new Error("Guard gun did not initialize: " + vehicle.id);
        }
        mission.setUnitHoldPosition(u, true);
    }
}

// Riflemen at each picket spot (PICKETS) under every approach this round uses, 3 m apart across the approach
// line, facing out. Held to their spot they open up on whatever comes inside rifle range, which is every drone
// passing overhead. They miss on purpose: a drone runs in 30-45 m over the near picket straight down the
// riflemen's sights, and their fire brought down half a wave before it reached the player's gun.
function spawnPickets(site, waves) {
    const done = {};
    for (const wave of waves) {
        for (const group of wave) {
            const facing = group.axis;
            if (done[facing]) {
                continue;
            }
            done[facing] = true;
            const rad = facing * Math.PI / 180;
            for (const distance of PICKETS.distances) {
                const p = approachPoint(site, group, distance);
                for (let i = 0; i < PICKETS.count; i++) {
                    const offset = (i - (PICKETS.count - 1) / 2) * 3;
                    const x = p.x + Math.cos(rad) * offset;
                    const z = p.z - Math.sin(rad) * offset;
                    const u = mission.spawnUnit("soldier", x, mission.getTerrainHeight(x, z), z, facing, TEAM_ALLY, false, 1, 1, "ak");
                    if (!u || !units.setDeliberateMiss(u, true)) {
                        throw new Error("Picket soldier did not spawn");
                    }
                    mission.setUnitHoldPosition(u, true);
                }
            }
        }
    }
}

// Cumulative route length at each ROUTE point.
function routeLengths() {
    const out = [0];
    for (let i = 1; i < ROUTE.length; i++) {
        out.push(out[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][2] - ROUTE[i - 1][2]));
    }
    return out;
}

function spawnPursuit() {
    const lengths = routeLengths();
    const routeEnd = lengths[lengths.length - 1];
    const routeText = ROUTE.map(function (p) { return p[0] + "," + p[1] + "," + p[2]; }).join(";");
    // Point `distance` metres along the route, with the road heading there. Before the start the first
    // stretch of road runs on straight back, at the start's height.
    function along(distance) {
        if (distance < 0) {
            const from = ROUTE[0], to = ROUTE[1];
            const back = distance / lengths[1];
            return { x: from[0] + (to[0] - from[0]) * back, y: from[1], z: from[2] + (to[2] - from[2]) * back,
                heading: Math.atan2(to[0] - from[0], to[2] - from[2]) * 180 / Math.PI };
        }
        let i = 1;
        while (i < ROUTE.length - 1 && lengths[i] < distance) {
            i++;
        }
        const a = ROUTE[i - 1], b = ROUTE[i];
        const t = Math.min(Math.max((distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), 0), 1);
        return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t,
            heading: Math.atan2(b[0] - a[0], b[2] - a[2]) * 180 / Math.PI };
    }
    // Route distance of a position: the nearest route point's.
    function progressOf(p) {
        let best = 0, bestD = Infinity;
        for (let i = 0; i < ROUTE.length; i++) {
            const d = Math.hypot(ROUTE[i][0] - p.x, ROUTE[i][2] - p.z);
            if (d < bestD) {
                bestD = d;
                best = i;
            }
        }
        return lengths[best];
    }

    const convoy = [];
    for (const v of PURSUIT.convoy) {
        const p = along(v.at);
        const u = mission.spawnUnit(v.id, p.x, p.y + 1, p.z, p.heading, TEAM_ALLY, false, 1, 1);
        if (!u || !mission.setUnitPath(u, routeText)) {
            throw new Error("Convoy vehicle cannot take the road: " + v.id);
        }
        convoy.push(u);
    }

    const waves = PURSUIT.rounds[missionRound() - 1];
    const state = { wave: -1, launched: 0, cleared: 0, drones: [], lost: 0, spawnedAt: 0, finished: false,
        lead: convoy[convoy.length - 1] };
    // The convoy's way along the road now: its front vehicle's.
    function progressNow() {
        let progress = 0;
        for (const info of units.get(convoy)) {
            if (info.alive) {
                progress = Math.max(progress, progressOf(info.position));
            }
        }
        return progress;
    }
    function sendAtLead() {
        if (state.lead === null) {
            return;
        }
        for (const u of units.living(state.drones)) {
            units.attackUnit(u, state.lead);
        }
    }

    const test = makeTest(function () {
        return { site: PURSUIT.name, wave: state.wave, cleared: state.cleared, lost: state.lost, progress: Math.round(progressNow()), finished: state.finished,
            convoy: units.get(convoy), drones: units.get(state.drones) };
    }, function () {
        if (state.wave >= 0) {
            units.killAll(state.drones, Math.max(0, state.spawnedAt + 3 - game.time()));
        }
    });
    function finish(won) {
        if (state.finished) {
            return;
        }
        state.finished = true;
        test.done = true;
        test.passed = won && state.cleared === waves.length;
        test.log = PURSUIT.name + " won=" + won + " lost=" + state.lost + " cleared=" + state.cleared;
        if (won) {
            mission.win();
        } else {
            mission.fail();
        }
    }
    // The player's vehicle rides the same road while the player mans the gun.
    player.onUnit(function () {
        mission.setUnitPath(player.unit(), routeText);
    });
    // A vehicle lost: every Lancet goes for the lead vehicle, then the next one (the convoy is listed back to
    // front, the last one alive is the lead), so the convoy is picked off from the front one at a time and the
    // player's own vehicle at the back comes last.
    units.onDeath(convoy, function () {
        if (state.finished) {
            return;
        }
        const alive = units.alive(convoy);
        let lost = 0;
        let lead = null;
        for (let i = 0; i < convoy.length; i++) {
            if (alive[i]) {
                lead = convoy[i];
            } else {
                lost++;
            }
        }
        state.lost = lost;
        if (lead !== state.lead) {
            state.lead = lead;
            sendAtLead();
        }
        if (state.lost >= PURSUIT.losses) {
            finish(false);
        }
    });
    // The round is won with the last wave down: the convoy drives on without the player.
    function checkWon() {
        if (state.cleared === waves.length) {
            finish(true);
        }
    }
    // Next wave once the convoy is far enough along the road, the previous wave is gone and the round is 8
    // seconds old. The first one comes from the marker behind the start; later ones close in from 450 m behind
    // the convoy, from beside it or from down the road ahead of it.
    const run = units.runWaves({ count: waves.length, first: 8, next: 0, gated: true }, function (index) {
        const progress = progressNow();
        let origin = PURSUIT.lancetSpawn;
        const from = waves[index].from;
        if (from === "ahead") {
            const p = along(Math.min(progress + PURSUIT.ahead, routeEnd));
            origin = { x: p.x, y: p.y + PURSUIT.height, z: p.z };
        } else if (from === "left" || from === "right") {
            const p = along(Math.min(progress + 300, routeEnd));
            let side = (p.heading + 90) * Math.PI / 180;
            if (from === "left") {
                side = (p.heading - 90) * Math.PI / 180;
            }
            origin = { x: p.x + Math.sin(side) * PURSUIT.flank, y: p.y + PURSUIT.height, z: p.z + Math.cos(side) * PURSUIT.flank };
        } else if (index > 0) {
            const p = along(progress - 150 - 450);
            origin = { x: p.x, y: p.y + PURSUIT.height, z: p.z };
        }
        const ahead = along(progress);
        state.wave = index;
        state.launched = index + 1;
        state.spawnedAt = game.time();
        const distance = Math.hypot(origin.x - ahead.x, origin.z - ahead.z);
        state.drones = spawnDrones(origin, origin.y, distance, PURSUIT.gap, { x: ahead.x, z: ahead.z }, { lancet: waves[index].lancet }, index);
        sendAtLead();
        if (test.autoIntercept) {
            units.killAll(state.drones, 3);
        }
        return state.drones;
    }, function () {
        state.cleared++;
        state.wave = -1;
        checkWon();
    });
    for (let i = 1; i < waves.length; i++) {
        units.onPathDistance(convoy, routeText, waves[i].at, function () {
            run.release(i);
        });
    }
}
