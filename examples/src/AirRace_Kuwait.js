// MissionFormatVersion: 1
// MissionKind: script
// Name: Air Race
// Category: minigame
// ============================================
// AIR RACE — Checkpoint Time Trial (pure-JS custom game prototype)
//
// Roblox-style demo: every game rule lives in this script, written against
// the sandboxed mission API only (Docs/MissionScripting.md):
//   - mission.*  map/player/win plumbing
//   - world.*    the rings (sphere shapes) and their trigger sensors
//                (world.onTrigger, events arrive one frame later)
//   - hud.*      the race timer text
//   - player.*   the player's aircraft pose
//   - a 10 Hz clock for the HUD and a distance fallback for filtered triggers
// All coordinates are absolute map coordinates.
//
// Player: your equipped aircraft. Fly through all rings, fastest time wins.
// ============================================

const RING_COUNT = 6;
const RING_RADIUS = 60;        // trigger + visual radius (m)
const RING_SEGMENTS = 14;      // spheres forming each ring visual
const SEGMENT_SCALE = 10;      // diameter of each ring sphere (m)
const FIRST_CP_DIST = 600;     // distance from start to first ring (m)
const CP_SPACING = 700;        // distance between rings (m)
const MIN_CLEARANCE = 120;     // min height above terrain (m)
const FINISH_WIN_DELAY = 2.5;  // seconds after finish before mission.win()

const COLOR_ACTIVE = [1, 0.85, 0.1, 1];
const COLOR_PENDING = [0.45, 0.55, 0.75, 1];

async function Init() {
    mission.setPlayerType("Aircraft", 4);
    mission.setWinCondition("Manual");
    mission.setTime(10, 30);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // No floating-origin shifts this round. The script itself doesn't need this
    // any more (the API speaks absolute map coordinates), but the MET "race" test
    // teleports the aircraft to __race.positions as Unity coordinates, which only
    // match map coordinates while the origin stays at zero.
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    // The editor parse pass also calls SpawnUnits (data collection mode).
    // The race only exists in real gameplay.
    if (!mission.isGameplay) return;
    player.onUnit(setupRace);
}

// ---------- small vector helpers (plain arrays) ----------
function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function vLen(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
function vNorm(a) {
    const l = vLen(a);
    if (l < 0.0001) return [0, 0, 1];
    return vScale(a, 1 / l);
}
function vCross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

function setupRace() {
    // ---------- shared state (read by the MET "race" test as JSON) ----------
    const state = {
        current: 0,
        total: RING_COUNT,
        finished: false,
        time: 0,
        winSent: false,
        positions: [],
        lastPassVia: "",
        hudReady: false
    };
    globalThis.__race = state;

    // ---------- course layout from the aircraft start pose ----------
    const spv = player.position();
    const sp = [spv.x, spv.y, spv.z];
    const fwv = player.forward();
    let fwd = vNorm([fwv.x, 0, fwv.z]);
    const right = vNorm(vCross([0, 1, 0], fwd));

    const lateral = [0, 150, -200, 250, -250, 0];
    const climb = [0, 60, -40, 100, -60, 20];

    const centers = [];
    for (let i = 0; i < RING_COUNT; i++) {
        const dist = FIRST_CP_DIST + i * CP_SPACING;
        let p = vAdd(sp, vScale(fwd, dist));
        p = vAdd(p, vScale(right, lateral[i % lateral.length]));
        p[1] = sp[1] + climb[i % climb.length];
        const groundY = mission.getTerrainHeight(p[0], p[2]);
        if (p[1] < groundY + MIN_CLEARANCE) {
            p[1] = groundY + MIN_CLEARANCE;
        }
        centers.push(p);
        state.positions.push({ x: p[0], y: p[1], z: p[2] });
    }

    // ---------- build rings (mission objects live under the stage: cleaned up with the round) ----------
    const rings = [];       // ring root handles
    const segments = [];    // per ring: sphere handles of the visual
    for (let i = 0; i < RING_COUNT; i++) {
        let prev = sp;
        if (i > 0) prev = centers[i - 1];
        const dir = vNorm(vSub(centers[i], prev));
        const u = vNorm(vCross(dir, [0, 1, 0]));
        const v = vCross(u, dir);

        const ring = world.create("empty", {
            name: "RaceRing_" + i,
            x: centers[i][0], y: centers[i][1], z: centers[i][2]
        });

        // visual: spheres arranged in a circle (no collider — it would physically block the aircraft)
        let color = COLOR_PENDING;
        if (i === 0) {
            color = COLOR_ACTIVE;
        }
        const segs = [];
        for (let s = 0; s < RING_SEGMENTS; s++) {
            const ang = (s / RING_SEGMENTS) * Math.PI * 2;
            const off = vAdd(vScale(u, Math.cos(ang) * RING_RADIUS), vScale(v, Math.sin(ang) * RING_RADIUS));
            segs.push(world.create("sphere", {
                name: "seg",
                parent: ring,
                x: off[0], y: off[1], z: off[2],
                scale: SEGMENT_SCALE,
                color: color,
                collider: "none"
            }));
        }
        segments.push(segs);

        // trigger volume: a sphere of RING_RADIUS around the ring centre
        const sensor = world.create("empty", {
            name: "RaceSensor_" + i,
            parent: ring,
            x: 0, y: 0, z: 0,
            collider: "trigger",
            colliderRadius: RING_RADIUS
        });
        const ringIndex = i;
        world.onTrigger(sensor, function (e) {
            if (e.player) {
                passCheckpoint(ringIndex, "trigger");
            }
        });

        rings.push(ring);
    }

    // ---------- HUD (1920x1080 reference pixels, top centre) ----------
    const hudText = hud.text({
        anchor: "top",
        x: 0, y: -60, w: 1100, h: 130,
        text: "",
        size: 40,
        bold: true,
        align: "top",
        textColor: [1, 0.9, 0.2, 1],
        outline: [0, 0, 0, 0.9]
    });
    state.hudReady = true;

    let shownText = null;
    function updateHud() {
        let text = "AIR RACE  " + state.current + "/" + RING_COUNT
            + "   TIME " + state.time.toFixed(1) + "s";
        if (state.finished) {
            text = "FINISH!  " + state.time.toFixed(1) + "s";
        }
        if (text === shownText) {
            return;
        }
        shownText = text;
        hud.set(hudText, { text: text });
    }

    const startedAt = game.time();

    // ---------- race rules ----------
    function passCheckpoint(index, via) {
        if (state.finished) return;
        if (index !== state.current) return;

        state.lastPassVia = via;
        world.set(rings[index], { visible: false });
        state.current++;
        console.log("[AirRace] checkpoint " + state.current + "/" + RING_COUNT + " via " + via);

        if (state.current >= RING_COUNT) {
            state.time = game.time() - startedAt;
            state.finished = true;
            clearInterval(clock);
            setTimeout(function () {
                state.winSent = true;
                mission.win();
            }, FINISH_WIN_DELAY * 1000);
            updateHud();
            return;
        }

        // highlight new active ring
        const segs = segments[state.current];
        for (let s = 0; s < segs.length; s++) {
            world.set(segs[s], { color: COLOR_ACTIVE });
        }
        updateHud();
    }

    const clock = setInterval(function () {
        state.time = game.time() - startedAt;

        // distance check alongside the trigger (also catches a pass the trigger
        // misses, e.g. physics layers filtering the contact)
        if (player.unit()) {
            const pos = player.position();
            const c = state.positions[state.current];
            const dx = pos.x - c.x;
            const dy = pos.y - c.y;
            const dz = pos.z - c.z;
            if (dx * dx + dy * dy + dz * dz < RING_RADIUS * RING_RADIUS) {
                passCheckpoint(state.current, "distance");
            }
        }

        updateHud();
    }, 100);

    updateHud();
    console.log("[AirRace] course ready: " + RING_COUNT + " rings from ("
        + sp[0].toFixed(0) + "," + sp[1].toFixed(0) + "," + sp[2].toFixed(0) + ")");
}
