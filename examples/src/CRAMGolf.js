// MissionFormatVersion: 1
// MissionKind: script
// Name: C-RAM Golf
// Category: minigame
// ============================================
// C-RAM GOLF — golf, but the ball is launched from your gun position.
//
// Pure-JS custom game on the sandboxed mission API (Docs/MissionScripting.md),
// no engine access beyond it:
//   - world.create shapes for the greens, flags and the ball (body + world.setVelocity)
//   - hud.text / hud.panel for the score line and the power meter
//   - input.onKey for the stroke and game-time deadlines for the meter,
//     game.camera().forward for the aim
//   - mission.getPlayerGroundStartPosition() for the tee, mission.win() to end the round
// All positions are absolute map coordinates.
//
// 3 holes on Mostar terrain. Aim with the normal CIWS camera, press SPACE to
// start the power meter, SPACE again to fire. Ball is a mission physics sphere
// (bouncy). Ball stops within 10m of the flag = holed. Fewest total strokes;
// finishing always wins the round.
//
// Self-test hook: __gameTest.start() — one real launch, then teleports
// the ball onto each green to verify hole detection / progression / win.
// ============================================

const HOLE_COUNT = 3;
const HOLE_RADIUS = 10;
const MAX_POWER_MS = 110;    // launch speed at 100% power (m/s)
const LOFT = 0.5;            // upward bias added to aim direction
const STOP_SPEED = 0.8;
const STOP_TIME = 1.2;
const END_DELAY = 3.0;

async function Init() {
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setTime(15, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Mostar");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    setupGolf();
}

function setupGolf() {
    const state = {
        hole: 0,
        strokes: 0,
        totalStrokes: 0,
        finished: false,
        charging: false,
        power: 0,
        testMode: false
    };
    globalThis.__golf = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: startTest
    };
    globalThis.__gameTest = test;

    // ---------- colours (unlit) ----------
    const COLOR_GREEN = [0.2, 0.75, 0.25, 1];
    const COLOR_POLE = [0.9, 0.9, 0.9, 1];
    const COLOR_FLAG = [0.95, 0.15, 0.15, 1];
    const COLOR_BALL = [1, 1, 1, 1];

    // ---------- course ----------
    const sp = mission.getPlayerGroundStartPosition();
    const startYaw = mission.getPlayerGroundStartRotY() * Math.PI / 180;
    const fwd = [Math.sin(startYaw), 0, Math.cos(startYaw)];
    // Place the ball ahead of the player so a parked sphere cannot overturn the vehicle.
    const teeX = sp.x + 12 * fwd[0];
    const teeZ = sp.z + 12 * fwd[2];
    const tee = [teeX, Math.max(sp.y, mission.getTerrainHeight(teeX, teeZ)) + 2, teeZ];

    // hole layout: rotate direction a bit per hole, growing distance
    const holes = [];
    const angles = [-20, 15, -5];
    const dists = [280, 380, 500];
    for (let i = 0; i < HOLE_COUNT; i++) {
        const a = angles[i] * Math.PI / 180;
        const dx = fwd[0] * Math.cos(a) - fwd[2] * Math.sin(a);
        const dz = fwd[0] * Math.sin(a) + fwd[2] * Math.cos(a);
        const hx = sp.x + dx * dists[i];
        const hz = sp.z + dz * dists[i];
        const hy = mission.getTerrainHeight(hx, hz);
        holes.push([hx, hy, hz]);
    }

    function buildFlag(i) {
        const h = holes[i];
        const flagRoot = world.create("empty", { name: "Hole_" + i, x: h[0], y: h[1], z: h[2] });
        // children: positions local to the flag root, no colliders
        world.create("cylinder", {
            parent: flagRoot, name: "green", x: 0, y: 0.1, z: 0,
            sx: HOLE_RADIUS * 2, sy: 0.1, sz: HOLE_RADIUS * 2, color: COLOR_GREEN, collider: "none"
        });
        world.create("cylinder", {
            parent: flagRoot, name: "pole", x: 0, y: 5, z: 0,
            sx: 0.4, sy: 5, sz: 0.4, color: COLOR_POLE, collider: "none"
        });
        world.create("cube", {
            parent: flagRoot, name: "flag", x: 1.6, y: 9, z: 0,
            sx: 3, sy: 1.8, sz: 0.1, color: COLOR_FLAG, collider: "none"
        });
        return flagRoot;
    }
    const flagObjects = [];
    for (let i = 0; i < HOLE_COUNT; i++) flagObjects.push(buildFlag(i));

    // ---------- ball ----------
    const ball = world.create("sphere", {
        name: "GolfBall", x: tee[0], y: tee[1], z: tee[2], scale: 1.6, color: COLOR_BALL,
        bounce: 0.45, friction: 0.6, collider: "trigger",
        body: { mass: 1, kinematic: true }   // parked until first stroke
    });
    function ballPos() {
        return world.get(ball).position;
    }

    // ---------- HUD (1920x1080 reference pixels) ----------
    function makeText(anchor, x, y, w, h, size, str) {
        return hud.text({
            anchor: anchor, x: x, y: y, w: w, h: h, text: str, size: size, bold: true,
            align: "center", textColor: [1, 1, 1, 1], outline: [0, 0, 0, 0.9]
        });
    }
    const infoText = makeText("top", 0, -50, 900, 60, 34, "");
    const bigText = makeText("top", 0, -160, 900, 100, 48, "");
    makeText("bottom", 0, 90, 900, 40, 22, "aim with camera — SPACE: start meter, SPACE again: fire");

    // power bar: 500x30 background, fill grows from its left edge (2 px inset)
    hud.panel({ anchor: "bottom", x: 0, y: 40, w: 500, h: 30, color: [0, 0, 0, 0.6] });
    const FILL_LEFT = -248;
    const FILL_MAX = 496;
    const fill = hud.panel({ anchor: "bottom", x: FILL_LEFT, y: 43, w: 0, h: 24, color: [1, 0.8, 0.1, 1] });
    function setFill(w) {
        // HUD elements are placed by their centre, so the centre follows the width
        hud.set(fill, { x: FILL_LEFT + w / 2, w: w });
    }

    function updateHud() {
        const h = holes[state.hole];
        const bp = ballPos();
        const dx = bp.x - h[0];
        const dz = bp.z - h[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        hud.set(infoText, {
            text: "HOLE " + (state.hole + 1) + "/" + HOLE_COUNT
                + "   STROKES " + state.strokes
                + "   TOTAL " + state.totalStrokes
                + "   " + d.toFixed(0) + "m TO FLAG"
        });
    }

    // ---------- stroke logic ----------
    let slowSince = null;
    let inFlight = false;
    let ballTimer;
    let chargeStarted;
    let meterTimer;

    function fire(dir, power) {
        state.strokes++;
        state.totalStrokes++;
        world.set(ball, { collider: "solid", body: { kinematic: false } });
        const speed = power / 100 * MAX_POWER_MS;
        const up = LOFT;
        let vx = dir[0];
        let vz = dir[2];
        const l = Math.sqrt(vx * vx + vz * vz);
        if (l > 0.001) { vx /= l; vz /= l; }
        const norm = Math.sqrt(1 + up * up);
        world.setVelocity(ball, vx / norm * speed, up / norm * speed, vz / norm * speed);
        inFlight = true;
        slowSince = null;
        ballTimer = setInterval(trackBall, 150);
        hud.set(bigText, { text: "" });
        updateHud();
        console.log("[Golf] stroke " + state.strokes + " power " + power.toFixed(0));
    }

    function ballStopped() {
        clearInterval(ballTimer);
        inFlight = false;
        const h = holes[state.hole];
        const bp = ballPos();
        const dx = bp.x - h[0];
        const dz = bp.z - h[2];
        const d = Math.sqrt(dx * dx + dz * dz);
        if (d <= HOLE_RADIUS) {
            holed();
            return;
        }
        hud.set(bigText, { text: d.toFixed(0) + "m to flag — shoot again" });
        updateHud();
    }

    function holed() {
        console.log("[Golf] hole " + (state.hole + 1) + " done in " + state.strokes);
        world.set(flagObjects[state.hole], { visible: false });
        state.hole++;
        if (state.hole >= HOLE_COUNT) {
            state.finished = true;
            setTimeout(mission.win, END_DELAY * 1000);
            hud.set(bigText, { text: "FINISH!  " + state.totalStrokes + " STROKES" });
            test.done = true;
            test.passed = true;
            test.log = "finished in " + state.totalStrokes + " strokes";
            return;
        }
        state.strokes = 0;
        hud.set(bigText, { text: "HOLE " + (state.hole + 1) + "!" });
        // next tee = where the previous flag stood
        const prev = holes[state.hole - 1];
        world.set(ball, { collider: "trigger", body: { kinematic: true } });
        world.set(ball, { x: prev[0], y: prev[1] + 2, z: prev[2] });
        updateHud();
    }

    function trackBall() {
        const velocity = world.velocity(ball);
        const speedSq = velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z;
        if (speedSq < STOP_SPEED * STOP_SPEED) {
            if (slowSince === null) slowSince = game.time();
            if (game.time() - slowSince >= STOP_TIME) {
                ballStopped();
                return;
            }
        } else {
            slowSince = null;
        }
        if (ballPos().y < -50) {
            const h = holes[state.hole];
            world.setVelocity(ball, 0, 0, 0);
            world.set(ball, { x: h[0], y: h[1] + 3, z: h[2] });
        }
        updateHud();
    }

    function updateMeter() {
        state.power = Math.min(100, (game.time() - chargeStarted) * 90);
        setFill(state.power / 100 * FILL_MAX);
        if (state.power >= 100) clearInterval(meterTimer);
    }

    input.onKey("space", function (down) {
        if (!down || inFlight || state.finished || state.testMode) return;
        if (!state.charging) {
            state.charging = true;
            state.power = 0;
            chargeStarted = game.time();
            meterTimer = setInterval(updateMeter, 100);
            return;
        }
        updateMeter();
        clearInterval(meterTimer);
        state.charging = false;
        const cam = game.camera();
        let dir = fwd;
        if (cam) dir = [cam.forward.x, 0, cam.forward.z];
        fire(dir, state.power);
        setFill(0);
    });

    function startTest() {
        if (state.testMode) return;
        state.testMode = true;
        test.log = "test started";
        setTimeout(function () {
            const bp = ballPos();
            fire([holes[0][0] - bp.x, 0, holes[0][2] - bp.z], 60);
            setTimeout(checkLaunch, 4000);
        }, 1000);
    }

    function checkLaunch() {
        const bp = ballPos();
        const moved = Math.hypot(bp.x - tee[0], bp.z - tee[2]);
        if (moved < 20) {
            test.done = true;
            test.passed = false;
            test.log = "ball did not fly (moved " + moved.toFixed(1) + "m)";
            return;
        }
        clearInterval(ballTimer);
        world.setVelocity(ball, 0, 0, 0);
        world.set(ball, { collider: "trigger", body: { kinematic: true } });
        inFlight = false;
        test.log = "launch flew " + moved.toFixed(0) + "m";
        function putt() {
            const h = holes[state.hole];
            world.set(ball, { x: h[0], y: h[1] + 2, z: h[2] });
            ballStopped();
            if (!state.finished) setTimeout(putt, 1500);
        }
        setTimeout(putt, 1500);
    }

    updateHud();
    test.ready = true;
    console.log("[Golf] course ready — " + HOLE_COUNT + " holes from ("
        + tee[0].toFixed(0) + "," + tee[1].toFixed(0) + "," + tee[2].toFixed(0) + ")");
}
