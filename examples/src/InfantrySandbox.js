// ============================================
// Infantry Sandbox — every soldier weapon, targets for each of them
// Player: infantry carrying the rifle, Stinger, FPV controller and phone. Enemies: unarmed transports parked
// inside rifle range for the guns, riflemen dug in at the edge of it, and a
// helicopter circling out at Stinger range. Nothing on the ground advances on
// you. Win by clearing them all; there is no reward (a practice range).
// Reached from the custom mission popup's "All Weapons" button.
// ============================================

const TEAM_PLAYER = 1;
const TEAM_ENEMY = 2;

// Target vehicles — unarmed transports
const vehiclePool = ["humvee", "apc-2", "apc", "toyota-pickup"];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    const maps = ["Mostar", "Donetsk"];
    await mission.loadMap(maps[Math.floor(Math.random() * maps.length)]);
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// Same open-ground picker as the Drone Strike mission, with a per-call
// exclusion radius.
const usedSpots = [];

function farFromUsedSpots(x, z, radius) {
    for (const s of usedSpots) {
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < radius * radius) {
            return false;
        }
    }
    return true;
}

function pickGroundSpot(px, pz, playerH, minDist, maxDist, separation) {
    // The player's own start is proven dry land, so cap the waterline there.
    const waterH = Math.min(mission.getWaterHeight(), playerH - 1);
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
        const t = Math.min(1, tryIdx / 10);
        const lo = minDist * (1 - t) + 600 * t;
        const hi = maxDist * (1 - t) + 700 * t;
        const dist = lo + Math.random() * (hi - lo);
        const a = Math.random() * Math.PI * 2;
        const x = px + Math.cos(a) * dist;
        const z = pz + Math.sin(a) * dist;
        if (!farFromUsedSpots(x, z, separation)) { continue; }
        const y = mission.getTerrainHeight(x, z);
        const open = mission.getSurfaceHeight(x, z) - y < 1;
        if (open && y > waterH + 0.5 && Math.abs(y - playerH) < 30) {
            const spot = { x: x, y: y, z: z };
            usedSpots.push(spot);
            return spot;
        }
    }
    // Every try rejected (rough terrain): fall back to bare terrain at the
    // near ring — a clumsy spot beats spawning nothing.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

// A parked, unarmed vehicle: something to shoot every gun at without being
// shot back.
function spawnVehicleTarget(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const vehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];
    const u = mission.spawnUnit(vehicle, spot.x, spot.y, spot.z, randomRange(0, 360), TEAM_ENEMY, false, 1.0, 1.0);
    mission.setUnitHoldPosition(u, true);
}

// A rifleman who holds his spot and only engages what comes into rifle range.
function spawnRifleman(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const u = mission.spawnUnit("soldier", spot.x, spot.y, spot.z, randomRange(0, 360), TEAM_ENEMY, false, 1.0, 1.0, "ak");
    mission.setUnitHoldPosition(u, true);
}

// A helicopter out at Stinger range, well above the ground fight.
function spawnHelicopter(px, pz, playerH, dist, height) {
    const a = Math.random() * Math.PI * 2;
    const x = px + Math.cos(a) * dist;
    const z = pz + Math.sin(a) * dist;
    const y = Math.max(mission.getTerrainHeight(x, z), playerH) + height;
    const rotY = (Math.atan2(px - x, pz - z) * 180 / Math.PI + 360) % 360;
    mission.spawnUnit("mi-24", x, y, z, rotY, TEAM_ENEMY, false, 1.0, 1.0);
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You, with the whole weapon list: rifle first, the rest in hotbar order.
    mission.spawnUnit("soldier", px, playerH, pz, 0, TEAM_PLAYER, true, 1.0, 1.0, "ak,stinger,fpv-drone,phone");

    for (let i = 0; i < 3; i++) {
        spawnVehicleTarget(px, pz, playerH, 120, 300);
    }
    for (let i = 0; i < 2; i++) {
        spawnRifleman(px, pz, playerH, 300, 380);
    }
    spawnHelicopter(px, pz, playerH, 1500, 150);
}
