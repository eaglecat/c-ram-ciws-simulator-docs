// ============================================
// FPV Drone Attack — fly the DroneSim FPV drone against a ground force
// Player: FPV kamikaze drone (heli UI: mode button = acro/angle,
// auto-height button = altitude hold). PG-9S warhead pops on proximity
// and auto-reloads after 3s — dive into a vehicle to kill it.
// Enemies: ground vehicles scattered around the start point.
// Difficulty ramps with play count: more targets, then armed AA escorts.
// ============================================

const TEAM_GROUND = 1;
const TEAM_AIR = 2;

// Soft targets — no anti-air threat, pure hunting practice
const softTargetPool = [
    { name: "humvee", weight: 5 },
    { name: "apc-2",  weight: 4 },
    { name: "hemtt",  weight: 4 },
];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Helicopter", TEAM_AIR);
    mission.setWinCondition("EliminateAllEnemies");
    await mission.loadMap("random");
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// A random ring position can land on water (river/sea), off the mapped
// terrain (height raycast misses → 0), or under a building (terrain raycast
// ignores structures — the vehicle materializes inside and dies ejected).
// Only accept open ground: above water level, within 30m of the player start
// height, and with no static surface sitting above the terrain point.
// Each try rolls a fresh angle — a coastal start can have half the ring in
// the sea, so retrying the same bearing goes nowhere. Late tries also pull
// the distance in toward the start point, which is known-good land.
const usedSpots = [];

function farFromUsedSpots(x, z) {
    // Two vehicles on the same spot interpenetrate and physics launches them
    // (a 12m HEMTT standing on its nose dies to the upside-down check).
    for (const s of usedSpots) {
        const dx = s.x - x;
        const dz = s.z - z;
        if (dx * dx + dz * dz < 25 * 25) {
            return false;
        }
    }
    return true;
}

function pickGroundSpot(px, pz, playerH, minDist, maxDist) {
    // The map's global water level is the naval start's Y, which can sit far
    // from (and above) the land the player stands on — on Seoul the city is
    // 25 m below it, which used to reject every spot and spawn zero enemies.
    // The player's own start is proven dry land, so cap the waterline there.
    const waterH = Math.min(mission.getWaterHeight(), playerH - 1);
    for (let tryIdx = 0; tryIdx < 20; tryIdx++) {
        const t = Math.min(1, tryIdx / 10);
        const lo = minDist * (1 - t) + 60 * t;
        const hi = maxDist * (1 - t) + 120 * t;
        const dist = lo + Math.random() * (hi - lo);
        const a = Math.random() * Math.PI * 2;
        const x = px + Math.cos(a) * dist;
        const z = pz + Math.sin(a) * dist;
        if (!farFromUsedSpots(x, z)) { continue; }
        const y = mission.getTerrainHeight(x, z);
        const open = mission.getSurfaceHeight(x, z) - y < 1;
        if (open && y > waterH + 0.5 && Math.abs(y - playerH) < 30) {
            const spot = { x: x, y: y, z: z };
            usedSpots.push(spot);
            return spot;
        }
    }
    // Every try rejected (rough terrain): fall back to bare terrain at the
    // near ring. A clumsy spot beats spawning nothing — with no enemies the
    // EliminateAllEnemies check ends the round as an instant win.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You. isPlayer = true seats you in the drone and replaces the
    // helicopter that setPlayerType spawned.
    mission.spawnUnit("fpv-drone-player", px, playerH + 3, pz, 0, TEAM_AIR, true, 1.0, 1.0);

    const plays = mission.playCount();

    // 5 soft targets on round 1, up to 8 later
    const softCount = 5 + Math.min(3, Math.floor(plays / 2));
    // From the 4th round on, 1-2 Shilkas guard the far side of the force
    let aaCount = 0;
    if (plays >= 3) {
        aaCount = randomRange(1, 3);
    }

    // Scatter soft targets 150-380m out. The quadcopter is slow, so everything
    // stays within a ~1 minute flight of the start point.
    for (let i = 0; i < softCount; i++) {
        const unit = weightedPick(softTargetPool).name;
        const spot = pickGroundSpot(px, pz, playerH, 150, 380);
        if (!spot) { continue; }
        const rotY = randomRange(0, 360);
        mission.spawnUnit(unit, spot.x, spot.y, spot.z, rotY, TEAM_GROUND, false, 1.0, 1.0);
    }

    // AA escorts sit farther out than the soft targets — clear the easy
    // vehicles first, then deal with the guns (or brave them head-on).
    for (let i = 0; i < aaCount; i++) {
        const spot = pickGroundSpot(px, pz, playerH, 400, 500);
        if (!spot) { continue; }
        const rotY = randomRange(0, 360);
        mission.spawnUnit("shilka", spot.x, spot.y, spot.z, rotY, TEAM_GROUND, false, 1.0, 1.0);
    }
}
