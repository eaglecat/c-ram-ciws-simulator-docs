// MissionFormatVersion: 1
// MissionKind: script
// Name: Flappy Jet
// Category: minigame
// ============================================
// FLAPPY JET — flappy bird with a fighter jet.
//
// The script builds the gate visuals and handles contact, scoring and results.
// The engine moves the aircraft, samples taps and checks crossed gate planes.
// All positions are absolute map coordinates.
//
// Self-test: globalThis.__gameTest.start() enables an autopilot that
// steers through every gap — used by MET autoRun="jsgames".
// ============================================

const GATE_COUNT = 10;
const GATE_SPACING = 260;
const FIRST_GATE_DIST = 500;
const GAP_HEIGHT = 110;
const BAR_WIDTH = 160;
const BAR_THICK = 8;
const BAR_TALL = 400;
const SPEED = 55;
const GRAVITY = 60;
const JUMP_VY = 28;
const END_DELAY = 2.2;

async function Init() {
    mission.setPlayerType("Aircraft", 4);
    mission.setWinCondition("Manual");
    mission.setTime(9, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    player.onUnit(setupFlappy);
}

function setupFlappy() {
    const state = {
        score: 0,
        crashed: false,
        won: false,
        testMode: false,
        barEvents: 0,
        gapEvents: 0,
        otherHits: 0
    };
    globalThis.__flappy = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: function () { flight.autoplay(); state.testMode = true; test.log = "autopilot on"; }
    };
    globalThis.__gameTest = test;

    // ---------- take over the player aircraft ----------
    // the script flies the jet itself: the real flight physics stops, the body turns kinematic
    player.puppet(true);

    // corridor starts where the jet was placed, heading along its flattened nose direction
    const spv = player.position();
    const sp = [spv.x, spv.y, spv.z];
    const fwv = player.forward();
    let fl = Math.sqrt(fwv.x * fwv.x + fwv.z * fwv.z);
    let fwd = [0, 0, 1];
    if (fl > 0.001) fwd = [fwv.x / fl, 0, fwv.z / fl];
    const faceDir = { x: fwd[0], y: 0, z: fwd[2] };

    // ---------- gates ----------
    const BAR_COLOR = [0.9, 0.25, 0.2, 1];

    const gaps = [];    // gap center Y per gate
    let gapY = sp[1];

    function onBarTrigger(e) {
        state.barEvents++;
        if (e.player) crash();
        else state.otherHits++;
    }

    function makeBar(cx, cy, cz, sy) {
        // face the corridor: wide across, tall, thin along path
        const bar = world.create("cube", {
            name: "bar",
            x: cx, y: cy, z: cz,
            dir: faceDir,
            sx: BAR_WIDTH, sy: sy, sz: BAR_THICK,
            color: BAR_COLOR,
            collider: "trigger"
        });
        world.onTrigger(bar, onBarTrigger);
        return bar;
    }

    for (let i = 0; i < GATE_COUNT; i++) {
        const d = FIRST_GATE_DIST + i * GATE_SPACING;
        gapY += (Math.random() - 0.5) * 90;
        const minY = sp[1] - 160;
        const maxY = sp[1] + 160;
        if (gapY < minY) gapY = minY;
        if (gapY > maxY) gapY = maxY;
        gaps.push(gapY);

        const cx = sp[0] + fwd[0] * d;
        const cz = sp[2] + fwd[2] * d;

        makeBar(cx, gapY + GAP_HEIGHT / 2 + BAR_TALL / 2, cz, BAR_TALL);
        makeBar(cx, gapY - GAP_HEIGHT / 2 - BAR_TALL / 2, cz, BAR_TALL);

        // invisible gap sensor
        const sensor = world.create("empty", {
            name: "gap",
            x: cx, y: gapY, z: cz,
            dir: faceDir,
            collider: "trigger",
            colliderSize: { x: BAR_WIDTH, y: GAP_HEIGHT, z: 6 }
        });
        const gateIndex = i;
        let counted = false;
        world.onTrigger(sensor, function (e) {
            state.gapEvents++;
            if (counted) return;
            if (!e.player) { state.otherHits++; return; }
            counted = true;
            pass(gateIndex);
        });

    }

    // ---------- HUD ----------
    function makeText(x, y, w, h, size, text) {
        return hud.text({
            anchor: "top",
            x: x, y: y, w: w, h: h,
            size: size,
            bold: true,
            align: "center",
            textColor: [1, 0.9, 0.2, 1],
            outline: true,
            text: text
        });
    }
    // hud elements can't be read back: the big message is mirrored here
    let bigMessage = "TAP / SPACE TO FLAP";
    const scoreText = makeText(0, -50, 700, 90, 64, "0 / " + GATE_COUNT);
    const bigText = makeText(0, -220, 900, 120, 52, bigMessage);

    function setBig(text) {
        bigMessage = text;
        hud.set(bigText, { text: text });
    }

    // ---------- helpers ----------
    function pass(i) {
        if (state.crashed || state.won || i !== state.score) return;
        state.score++;
        hud.set(scoreText, { text: state.score + " / " + GATE_COUNT });
        if (state.score >= GATE_COUNT) {
            state.won = true;
            flight.stop();
            setTimeout(mission.win, END_DELAY * 1000);
            setBig("CLEAR!");
            console.log("[Flappy] clear!");
            test.done = true;
            test.passed = true;
            test.log = "cleared " + state.score + " gates";
        }
    }

    function crash() {
        if (state.crashed || state.won) return;
        state.crashed = true;
        flight.stop();
        setTimeout(mission.fail, END_DELAY * 1000);
        setBig("CRASH!  " + state.score + " / " + GATE_COUNT);
        console.log("[Flappy] crash at score " + state.score);
        test.done = true;
        test.passed = false;
        test.log = "crashed at " + state.score;
    }

    const flight = game.flapCourse({
        speed: SPEED, gravity: GRAVITY, jump: JUMP_VY, firstGate: FIRST_GATE_DIST,
        spacing: GATE_SPACING, gap: GAP_HEIGHT, heightLimit: 260, heights: gaps
    }, { started: function () { setBig(""); }, gate: pass, crash: crash });

    test.ready = true;
    console.log("[Flappy] ready — " + GATE_COUNT + " gates");
}
