// ============================================
// Drone Strike — FPV operator vs dug-in infantry
// Player: infantry with a rifle AND the FPV drone controller (change-weapon
// swaps). Hold fire with the controller to launch a kamikaze drone: control
// and camera jump to the drone (FPV view), dive it into a soldier — the
// warhead pops, the airframe dies with it, and you are back in your boots.
// 5s later the next drone is ready, so a missed run costs time, not the round.
// Enemies: 2-3 targets dug in far out, each one either a parked vehicle or a
// lone rifleman — one drone per target, the warhead is too small to clear a
// vehicle and its escort in one hit. Nobody moves: the vehicle's AI driver
// is off and the riflemen never advance — they do not know where the operator
// is and only engage what comes within rifle range (your drone). Rifles are
// the counter-FPV (no MANPADS: an IR seeker cannot lock a tiny electric quad).
// ============================================

const TEAM_PLAYER = 1;
const TEAM_ENEMY = 2;

// Target vehicles — unarmed transports
const vehiclePool = ["humvee", "apc-2", "apc", "toyota-pickup"];

async function Init() {
    mission.setRevealAllEnemies(true);
    mission.setPlayerType("Ground", TEAM_PLAYER);
    mission.setWinCondition("EliminateAllEnemies");
    // FPV games play only on the close-quarters urban maps.
    const maps = ["Mostar", "Donetsk"];
    await mission.loadMap(maps[Math.floor(Math.random() * maps.length)]);
    const t = weightedPick(timePool);
    mission.setSunTime(t.time[0], t.time[1]);
    const w = weightedPick(weatherPool);
    mission.setWeather(w.name);
}

// Same open-ground picker as the FPV_Drone mission, with a per-call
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
    // The map's global water level is the naval start's Y, which can sit far
    // from (and above) the land the player stands on — on Seoul the city is
    // 25 m below it, which used to reject every spot and spawn zero enemies.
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
    // near ring. A clumsy spot beats spawning nothing — with no enemies the
    // EliminateAllEnemies check ends the round as an instant win.
    const fa = Math.random() * Math.PI * 2;
    const fx = px + Math.cos(fa) * minDist;
    const fz = pz + Math.sin(fa) * minDist;
    const fallback = { x: fx, y: mission.getTerrainHeight(fx, fz), z: fz };
    usedSpots.push(fallback);
    return fallback;
}

// A target is one parked vehicle or one rifleman, facing a random direction.
// Targets sit apart so one warhead never takes two. Everything holds
// position: the vehicle's AI driver is switched off, and the rifleman never
// advances — he only engages what comes within his rifle's range.
function spawnTarget(px, pz, playerH, minDist, maxDist) {
    const spot = pickGroundSpot(px, pz, playerH, minDist, maxDist, 40);
    if (!spot) { return; }
    const rotY = randomRange(0, 360);
    let u;
    if (Math.random() < 0.5) {
        const vehicle = vehiclePool[Math.floor(Math.random() * vehiclePool.length)];
        u = mission.spawnUnit(vehicle, spot.x, spot.y, spot.z, rotY, TEAM_ENEMY, false, 1.0, 1.0);
    } else {
        u = mission.spawnUnit("soldier", spot.x, spot.y, spot.z, rotY, TEAM_ENEMY, false, 1.0, 1.0, "ak");
    }
    mission.setUnitHoldPosition(u, true);
}

function SpawnUnits() {
    const playerSp = mission.getPlayerGroundStartPosition();
    const px = playerSp.x;
    const pz = playerSp.z;
    const playerH = mission.getTerrainHeight(px, pz);

    // You: the operator on foot — drone controller in hand (primary), rifle as
    // the backup slot. Launching a drone hands you the stick; losing the
    // airframe puts you back here for the next sortie, so the attack can be
    // repeated until the targets are gone.
    mission.spawnUnit("soldier", px, playerH, pz, 0, TEAM_PLAYER, true, 1.0, 1.0, "fpv-drone,ak,stinger,phone");

    const plays = mission.playCount();

    // 2 targets on round 1, 3 from the 3rd round on. Targets spawn well
    // beyond AK fireRange (400) and hold position there — the operator is
    // never under ground fire, the fight is drone vs dug-in targets.
    let targetCount = 2;
    if (plays >= 2) {
        targetCount = 3;
    }
    for (let i = 0; i < targetCount; i++) {
        spawnTarget(px, pz, playerH, 800, 1100);
    }
}
