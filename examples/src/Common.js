// ============================================
// Common Mission Utilities
// ============================================

// Weapon loadout slots for mission.spawnUnit's loadout argument
// (values mirror the C# LoadoutRole enum)
const LOADOUT = {
    AIR_TO_AIR: 1,
    AIR_TO_GROUND: 2,
    MULTIROLE: 3,
};

// ============================================
// Camps
// ============================================
// Every unit belongs to a camp (mission.unitSide(id): "blue" = the US, NATO and their partners, "red" =
// Russia, China and Iran, "neutral" = either). The player's own side fields the player's camp and the
// enemy the other one.
// A neutral player (on foot, flying a drone, in a multiplayer room) leaves every pool whole.
// Call these from SpawnUnits, not at the top of the script: the player's unit is not known before.
function playerCamp() {
    return mission.playerSide();
}

function enemyCamp() {
    const own = playerCamp();
    if (own === "blue") { return "red"; }
    if (own === "red") { return "blue"; }
    return "neutral";
}

// The entries of a pool a camp fields: its own units and the neutral ones. Entries are unit ids, or
// objects holding the id under `key` (weighted pools: "name"). A pool with nothing for the camp stays whole.
function campPool(camp, pool, key) {
    if (camp === "neutral") { return pool; }
    const fits = [];
    for (const entry of pool) {
        let id = entry;
        if (key) { id = entry[key]; }
        const side = mission.unitSide(id);
        if (side === camp || side === "neutral") { fits.push(entry); }
    }
    if (fits.length === 0) { return pool; }
    return fits;
}

function ownPool(pool, key) {
    return campPool(playerCamp(), pool, key);
}

function enemyPool(pool, key) {
    return campPool(enemyCamp(), pool, key);
}

// One of two camp-specific values: `blue` for the blue camp, `red` for the red camp and for a neutral
// player (the red lists are the ones the missions were first written with).
function campPick(camp, blue, red) {
    if (camp === "blue") { return blue; }
    return red;
}

// ============================================
// Armour missions: Russia against the anti-Russian side
// ============================================
// The tank missions are fought between Russia (with China) and the anti-Russian side, Ukraine with
// Western tanks; both field the T-72 and the BMP-1. Their unit lists are written for a
// player on the anti-Russian side: any tank but the ones below. A player in a tank only the Russian side has
// is on the Russian side: armourUnit then hands every tank that belongs to one side alone to the other, so
// the player's team becomes T-90A + T-72 + BMP-1 and the enemy M1 + T-72 + BMP-1. The anti-Russian side has
// no light tank: the ZTQ-15 becomes a T-72.
const RUSSIAN_ONLY_ARMOUR = { "t-90a": "m1-abrams", "type-99": "m1-abrams", "ztq-15": "t-72" };
const WESTERN_ARMOUR = { "m1-abrams": "t-90a", "challenger-2": "type-99", "leopard-2a6": "t-90a" };

function playerOnRussianSide() {
    return RUSSIAN_ONLY_ARMOUR[mission.playerVehicle()] !== undefined;
}

// The unit to spawn for a unit id written in an armour mission's list.
function armourUnit(id) {
    if (!playerOnRussianSide()) { return id; }
    if (RUSSIAN_ONLY_ARMOUR[id] !== undefined) { return RUSSIAN_ONLY_ARMOUR[id]; }
    if (WESTERN_ARMOUR[id] !== undefined) { return WESTERN_ARMOUR[id]; }
    return id;
}

// Donetsk team battles. Each side has its own surveyed slots.
// The player occupies the first friendly slot, including on a return visit.
function donetskConquest(area, reverse) {
    let field;
    switch (area) {
        case "fork":
            field = {
                x: 2170, z: 7325, radius: 75,
                allies: [[2030, 7196], [2155, 7110], [2060, 7150], [2100, 7125]],
                enemies: [[2240, 7525], [2185, 7540], [2280, 7500], [2320, 7480]]
            };
            break;
        case "orchard":
            field = {
                x: -3780, z: 2820, radius: 85,
                // The first slot looks down the opening between two rows of trees.
                allies: [[-3687, 2943], [-3663, 2982], [-3644, 2991], [-3657, 3011], [-3649, 3043], [-3614, 3005], [-3631, 3042], [-3639, 3059]],
                enemies: [[-3893, 2645], [-3911, 2640], [-3893, 2627], [-3910, 2619], [-3909, 2600], [-3929, 2608], [-3922, 2586], [-3942, 2582]]
            };
            if (reverse) {
                // Keep the returning team's opponents behind the tree line at the start.
                field.allies[0] = [-3643, 3026];
                field.allies[1] = [-3662, 2992];
            }
            break;
        case "boulevard":
            field = {
                x: 1000, z: 3994, radius: 75,
                allies: [[780, 4044], [705, 4084], [692, 4047], [682, 4020], [659, 4106], [654, 4084], [649, 4063], [641, 4047]],
                enemies: [[1297, 3926], [1292, 3905], [1301, 3948], [1306, 3969], [1336, 3883], [1341, 3905], [1346, 3926], [1351, 3948]]
            };
            break;
        case "bend":
            field = {
                x: 3656, z: 3552, radius: 95,
                allies: [[3436, 3543], [3435, 3575], [3438, 3514], [3439, 3479], [3392, 3589], [3393, 3557], [3394, 3525], [3396, 3493]],
                enemies: [[3812, 3669], [3825, 3643], [3793, 3695], [3774, 3720], [3900, 3653], [3856, 3684], [3840, 3710], [3821, 3736]]
            };
            // On the return trip start the player on the rise overlooking the road.
            if (reverse) {
                field.enemies[0] = [3705, 3723];
                // Split the approaching group between the road and the field beyond the farmhouse.
                field.allies[1] = [3504, 3541];
                field.allies[2] = [3524, 3422];
            }
            break;
        default:
            throw new Error("Unknown Donetsk area: " + area);
    }
    if (reverse) {
        const first = field.allies;
        field.allies = field.enemies;
        field.enemies = first;
    }
    return field;
}

function conquestHeading(field, x, z) {
    return Math.atan2(field.x - x, field.z - z) * 180 / Math.PI;
}

function setConquestStart(field) {
    const [x, z] = field.allies[0];
    // The streamed terrain is available only at SpawnUnits.
    mission.setPlayerStartPosition("Ground", x, 80, z, conquestHeading(field, x, z));
}

function spawnConquest(field, allies, enemies, tickets, limit, respawn) {
    mission.setRevealAllEnemies(false);
    mission.startSpotting(field.x, field.z, 2000);
    const [x, z] = field.allies[0];
    mission.movePlayer(x, mission.getTerrainHeight(x, z) + 0.3, z, conquestHeading(field, x, z));
    function team(ids, slots, offset, side) {
        for (let i = 0; i < ids.length; i++) {
            const [sx, sz] = slots[i + offset];
            const y = mission.getTerrainHeight(sx, sz) + 0.3;
            const unit = mission.spawnUnit(armourUnit(ids[i]), sx, y, sz, conquestHeading(field, sx, sz), side, false, 1, 1);
            if (!unit) {
                throw new Error("Unit did not spawn: " + ids[i]);
            }
            units.respawnOnDeath(unit, respawn);
        }
    }
    team(allies, field.allies, 1, 1);
    team(enemies, field.enemies, 0, 2);
    mission.startConquest(field.x, field.z, field.radius, tickets, limit, respawn);
}

function randomRange(min, maxExclusive) {
    return Math.floor(Math.random() * (maxExclusive - min)) + min;
}

function randomPick(array) {
    return array[Math.floor(Math.random() * array.length)];
}

function shuffleIndices(count) {
    const indices = [];
    for (let i = 0; i < count; i++) { indices.push(i); }
    for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = indices[i];
        indices[i] = indices[j];
        indices[j] = temp;
    }
    return indices;
}

// Where a ground player's allies stand: up to `count` of the map's ground spawn points within ALLY_REACH of the
// player's ground start, in random order, each { x, y, z, rotY }. A map with no point that near (Donetsk lays
// its points out 17 km off, where the air player's targets stand) gives places on the ground ALLY_RING_MIN to
// ALLY_RING_MAX metres round the start instead (round Donetsk's start that band is open meadow; from 220 m
// out stand the factory halls and a house).
const ALLY_REACH = 1500;
const ALLY_RING_MIN = 120;
const ALLY_RING_MAX = 190;

function allyGroundSpots(count) {
    const start = mission.getPlayerGroundStartPosition();
    const near = [];
    for (const idx of shuffleIndices(mission.getGroundSpawnPointCount())) {
        const sp = mission.getGroundSpawnPoint(idx);
        if (Math.hypot(sp.x - start.x, sp.z - start.z) <= ALLY_REACH) {
            near.push({ x: sp.x, y: sp.y, z: sp.z, rotY: mission.getGroundSpawnPointRotY(idx) });
        }
    }
    if (near.length > 0) {
        return near.slice(0, count);
    }
    const rotY = mission.getPlayerGroundStartRotY();
    const slots = Math.max(8, count);
    const angles = shuffleIndices(slots);
    const ring = [];
    for (let i = 0; i < count; i++) {
        const angle = (angles[i] / slots) * Math.PI * 2;
        const dist = ALLY_RING_MIN + Math.random() * (ALLY_RING_MAX - ALLY_RING_MIN);
        const x = start.x + Math.cos(angle) * dist;
        const z = start.z + Math.sin(angle) * dist;
        ring.push({ x: x, y: mission.getTerrainHeight(x, z), z: z, rotY: rotY });
    }
    return ring;
}

function weightedPick(options) {
    let total = 0;
    for (const opt of options) { total += opt.weight; }
    let r = Math.random() * total;
    for (const opt of options) {
        r -= opt.weight;
        if (r <= 0) { return opt; }
    }
    return options[options.length - 1];
}

// No time strictly inside 05:45-10:00 or 16:00-18:20: the low sun whites out the sky and targets vanish.
// Sunrise and sunset rounds use 05:45 and 18:20.
const timePool = [
    { time: [5, 0],   weight: 2 },
    { time: [5, 45],  weight: 2 },
    { time: [10, 0],  weight: 15 },
    { time: [13, 0],  weight: 15 },
    { time: [16, 0],  weight: 15 },
    { time: [18, 20], weight: 2 },
    { time: [19, 0],  weight: 2 },
    { time: [21, 0],  weight: 2 },
    { time: [0, 0],   weight: 1 },
];

const weatherPool = [
    { name: "Clear Sky",  weight: 2 },
    { name: "Cloudy 0",   weight: 25 },
    { name: "Cloudy 1",   weight: 20 },
    { name: "Cloudy 2",   weight: 15 },
    { name: "Cloudy 3",   weight: 8 },
    { name: "Foggy",      weight: 2 },
    { name: "Rain",       weight: 2 },
    { name: "Storm",      weight: 2 },
    { name: "Snow",       weight: 2 },
];

// The objective row shares the team score corner. A wave counter needs no label.
function missionObjective() {
    const title = hud.text({ anchor: "objective", w: 900, h: 38, size: 30, bold: true,
        align: "right", textColor: [1, 1, 1, 1], outline: true });
    return function (labelKey, suffix) {
        const options = { text: suffix || "" };
        if (labelKey) {
            options.labelKey = labelKey;
        }
        hud.set(title, options);
    };
}
