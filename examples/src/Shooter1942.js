// MissionFormatVersion: 1
// MissionKind: script
// Name: Shooter 1942
// Category: minigame
// ============================================
// 1942 — top-down arcade shooter inside the flight game.
//
// The script creates the playfield, scores hits and calls the result. The engine
// moves the sprite pools, reads controls and checks overlaps between callbacks.
//
// Controls: arrow keys to move, auto-fire. 20 kills to win, 3 lives.
// Self-test: __gameTest.start() → fast spawns + aim-assist autopilot.
// ============================================

const FIELD_Y = 3000;
const HALF_W = 52;          // playfield half width (x)
const TOP_Z = 65;
const BOT_Z = -65;
const SHIP_SPEED = 45;
const BULLET_SPEED = 90;
const FIRE_INTERVAL = 0.18;
const SPAWN_INTERVAL = 1.1;
const KILL_TARGET = 20;
const START_LIVES = 3;
const END_DELAY = 2.5;

// camera: orthographic, VIEW_HALF metres from the centre to the top edge
const CAM_HEIGHT = 100;
const VIEW_HALF = 70;
// HUD rows (1080p reference px from the top)
const SCORE_Y = -40;
const BIG_Y = -240;

async function Init() {
    mission.setPlayerType("Ground", 1);
    mission.setWinCondition("Manual");
    mission.setTime(12, 0);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
    // A fixed playfield: no floating-origin shifts this round (as before the sandbox).
    mission.setFloatingOrigin(false);
}

function SpawnUnits() {
    if (!mission.isGameplay) return;
    setup1942();
}

function setup1942() {
    const state = {
        score: 0,
        kills: 0,
        lives: START_LIVES,
        won: false,
        dead: false,
        testMode: false
    };
    globalThis.__s1942 = state;

    const test = {
        ready: false,
        done: false,
        passed: false,
        log: "",
        start: function () { field.autoplay(); state.testMode = true; test.log = "autopilot on"; }
    };
    globalThis.__gameTest = test;

    // ---------- camera ----------
    // straight down on the field (screen up = +z), drawn over the game camera
    world.create("camera", {
        name: "ArcadeCam",
        x: 0, y: FIELD_Y + CAM_HEIGHT, z: 0, rx: 90,
        camera: { ortho: VIEW_HALF, near: 1, far: 300, background: [0.03, 0.05, 0.12, 1] }
    });

    // ---------- colours ----------
    const COLOR_SHIP = [0.85, 0.95, 1, 1];
    const COLOR_ENEMY = [0.95, 0.25, 0.2, 1];
    const COLOR_BULLET = [1, 0.9, 0.2, 1];

    function makePlane(color, big, rotY, visible) {
        const p = world.create("empty", { name: "plane", x: 0, y: FIELD_Y, z: 0, ry: rotY, visible: visible });

        world.create("capsule", {
            parent: p,
            rx: 90,
            sx: 2.4, sy: 3.2, sz: 2.4,
            color: color,
            collider: "none"
        });

        let wingZ = -0.8;
        if (big) wingZ = 0.8;
        world.create("cube", {
            parent: p,
            x: 0, y: 0, z: wingZ,
            sx: 9, sy: 0.7, sz: 2.2,
            color: color,
            collider: "none"
        });

        return p;
    }

    const ship = makePlane(COLOR_SHIP, false, 0, true);
    world.set(ship, { x: 0, y: FIELD_Y, z: -48 });

    // ---------- pools ----------
    const bullets = [];
    for (let i = 0; i < 24; i++) {
        const b = world.create("sphere", {
            name: "bullet",
            x: 0, y: FIELD_Y, z: 0,
            scale: 1.1,
            color: COLOR_BULLET,
            collider: "none",
            visible: false
        });
        bullets.push(b);
    }

    const enemies = [];
    for (let i = 0; i < 16; i++) {
        const e = makePlane(COLOR_ENEMY, true, 180, false);
        enemies.push(e);
    }

    // ---------- HUD ----------
    function makeText(x, y, w, h, size) {
        return hud.text({
            anchor: "top",
            x: x, y: y, w: w, h: h,
            size: size,
            bold: true,
            align: "center",
            textColor: [1, 1, 1, 1],
            outline: true,
            text: ""
        });
    }
    const scoreText = makeText(0, SCORE_Y, 800, 60, 36);
    const bigText = makeText(0, BIG_Y, 900, 120, 56);

    function updateHud() {
        let hearts = "";
        for (let i = 0; i < state.lives; i++) hearts += "O";
        hud.set(scoreText, {
            text: "SCORE " + state.score + "   KILLS " + state.kills + "/" + KILL_TARGET
                + "   LIVES " + hearts
        });
    }

    function setBig(text) {
        hud.set(bigText, { text: text });
    }

    function score() {
        state.kills++;
        state.score += 100;
        updateHud();
        if (state.kills >= KILL_TARGET && !state.won && !state.dead) {
            state.won = true;
            field.stop();
            setTimeout(mission.win, END_DELAY * 1000);
            setBig("STAGE CLEAR!");
            test.done = true;
            test.passed = true;
            test.log = "cleared with score " + state.score;
            console.log("[1942] clear — score " + state.score);
        }
    }

    function hitPlayer() {
        state.lives--;
        updateHud();
        if (state.lives <= 0 && !state.dead && !state.won) {
            state.dead = true;
            field.stop();
            setTimeout(mission.fail, END_DELAY * 1000);
            setBig("GAME OVER");
            test.done = true;
            test.passed = false;
            test.log = "died at " + state.kills + " kills";
            console.log("[1942] game over");
        }
    }

    const field = game.scrollShooter({
        ship: ship, shots: bullets, enemies: enemies, halfWidth: HALF_W, top: TOP_Z, bottom: BOT_Z,
        shipSpeed: SHIP_SPEED, shotSpeed: BULLET_SPEED, fireInterval: FIRE_INTERVAL, spawnInterval: SPAWN_INTERVAL
    }, { score: score, hit: hitPlayer });

    updateHud();
    setBig("");
    test.ready = true;
    console.log("[1942] arcade ready — " + KILL_TARGET + " kills to win");
}
