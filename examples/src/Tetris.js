// MissionFormatVersion: 1
// MissionKind: script
// Name: Tetris
// Category: minigame
// ============================================
// TETRIS — inside a combat flight game.
//
// Absurdity-proof for the pure-JS custom game stack: this mission ignores
// the entire war game and renders a playable Tetris on the mission HUD.
// Everything below is plain mission JS on the sandboxed mission API
// (Docs/MissionScripting.md), no engine access beyond it:
//   - hud.panel / hud.text / hud.button for the board (1920x1080 reference pixels)
//   - game-time deadlines for gravity and key repeats
//   - input.onKey for controls (+ on-screen buttons, hud.onClick)
//   - mission.win()/fail() to end the round
//
// Goal: clear 10 lines to WIN. Stack out = lose.
// Controls: arrows move/rotate, down = soft drop, space = hard drop.
// ============================================

const COLS = 10;
const ROWS = 20;
const CELL = 28;
const TARGET_LINES = 10;
const GRAVITY_SEC = 0.8;
const SOFT_SEC = 0.05;
const END_DELAY = 2.2;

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
    // Editor parse pass also calls this — only build in real gameplay.
    if (!mission.isGameplay) return;
    setupTetris();
}

function setupTetris() {
    // ---------- piece data ----------
    const PIECES = [
        { size: 4, blocks: [[0, 1], [1, 1], [2, 1], [3, 1]], color: [0.10, 0.85, 0.90] }, // I
        { size: 2, blocks: [[0, 0], [1, 0], [0, 1], [1, 1]], color: [0.95, 0.85, 0.10] }, // O
        { size: 3, blocks: [[1, 0], [0, 1], [1, 1], [2, 1]], color: [0.70, 0.30, 0.90] }, // T
        { size: 3, blocks: [[1, 0], [2, 0], [0, 1], [1, 1]], color: [0.30, 0.85, 0.30] }, // S
        { size: 3, blocks: [[0, 0], [1, 0], [1, 1], [2, 1]], color: [0.90, 0.25, 0.25] }, // Z
        { size: 3, blocks: [[0, 0], [0, 1], [1, 1], [2, 1]], color: [0.25, 0.45, 0.95] }, // J
        { size: 3, blocks: [[2, 0], [0, 1], [1, 1], [2, 1]], color: [0.95, 0.55, 0.15] }  // L
    ];
    // ROT[p][r] = array of [x,y] cells for rotation r
    const ROT = [];
    for (let p = 0; p < PIECES.length; p++) {
        const size = PIECES[p].size;
        const rots = [PIECES[p].blocks];
        for (let r = 1; r < 4; r++) {
            const prev = rots[r - 1];
            const cur = [];
            for (let b = 0; b < prev.length; b++) {
                cur.push([size - 1 - prev[b][1], prev[b][0]]);
            }
            rots.push(cur);
        }
        ROT.push(rots);
    }

    // ---------- game state ----------
    let board = [];
    for (let y = 0; y < ROWS; y++) board.push(new Array(COLS).fill(0));

    const state = {
        hudReady: false,
        score: 0,
        lines: 0,
        locked: 0,
        px: 0,
        py: 0,
        dead: false,
        won: false
    };
    globalThis.__tetris = state;

    let cur = null;             // { p, r, x, y }
    let nextP = Math.floor(Math.random() * PIECES.length);
    let gravityTimer;
    let soft = false;
    let lastDrop = game.time();

    // ---------- core rules ----------
    function collides(p, r, x, y) {
        const blocks = ROT[p][r];
        for (let b = 0; b < blocks.length; b++) {
            const bx = x + blocks[b][0];
            const by = y + blocks[b][1];
            if (bx < 0 || bx >= COLS || by >= ROWS) return true;
            if (by >= 0 && board[by][bx]) return true;
        }
        return false;
    }

    function spawnPiece() {
        cur = { p: nextP, r: 0, x: 3, y: -2 };
        nextP = Math.floor(Math.random() * PIECES.length);
        if (collides(cur.p, cur.r, cur.x, cur.y)) {
            gameOver();
            return;
        }
        syncState();
        paintPreview();
        repaint();
    }

    function move(dx) {
        if (!cur || state.dead || state.won) return;
        if (!collides(cur.p, cur.r, cur.x + dx, cur.y)) {
            cur.x += dx;
            syncState();
            repaint();
        }
    }

    function rotate() {
        if (!cur || state.dead || state.won) return;
        const nr = (cur.r + 1) % 4;
        const kicks = [0, -1, 1, -2, 2];
        for (let k = 0; k < kicks.length; k++) {
            if (!collides(cur.p, nr, cur.x + kicks[k], cur.y)) {
                cur.r = nr;
                cur.x += kicks[k];
                syncState();
                repaint();
                return;
            }
        }
    }

    function stepDown() {
        if (!cur || state.dead || state.won) return;
        if (!collides(cur.p, cur.r, cur.x, cur.y + 1)) {
            cur.y += 1;
            syncState();
            repaint();
        } else {
            lockPiece();
        }
    }

    function hardDrop() {
        if (!cur || state.dead || state.won) return;
        while (!collides(cur.p, cur.r, cur.x, cur.y + 1)) cur.y += 1;
        lockPiece();
    }

    function lockPiece() {
        const blocks = ROT[cur.p][cur.r];
        let above = false;
        for (let b = 0; b < blocks.length; b++) {
            const bx = cur.x + blocks[b][0];
            const by = cur.y + blocks[b][1];
            if (by < 0) { above = true; continue; }
            board[by][bx] = cur.p + 1;
        }
        state.locked++;
        if (above) {
            gameOver();
            return;
        }
        clearLines();
        spawnPiece();
    }

    function clearLines() {
        const kept = [];
        for (let y = 0; y < ROWS; y++) {
            let full = true;
            for (let x = 0; x < COLS; x++) {
                if (!board[y][x]) { full = false; break; }
            }
            if (!full) kept.push(board[y]);
        }
        const n = ROWS - kept.length;
        if (n > 0) {
            while (kept.length < ROWS) kept.unshift(new Array(COLS).fill(0));
            board = kept;
            state.lines += n;
            const scoreTable = [0, 100, 300, 500, 800];
            state.score += scoreTable[Math.min(n, 4)];
            paintScore();
            checkWin();
        }
    }

    function checkWin() {
        if (state.lines >= TARGET_LINES && !state.won && !state.dead) {
            state.won = true;
            finish(mission.win);
            hud.set(bigText, { text: "YOU WIN!" });
            console.log("[Tetris] WIN — " + state.lines + " lines, score " + state.score);
        }
    }

    function gameOver() {
        if (state.dead || state.won) return;
        state.dead = true;
        finish(mission.fail);
        hud.set(bigText, { text: "GAME OVER" });
        console.log("[Tetris] game over — score " + state.score);
    }

    function syncState() {
        if (!cur) return;
        state.px = cur.x;
        state.py = cur.y;
    }

    // ---------- UI (HUD, 1920x1080 reference pixels) ----------
    // Everything is placed from the screen centre, where the board panel sits,
    // so the offsets below are the old panel-local ones.
    function makeImage(x, y, w, h, color) {
        return hud.panel({ x: x, y: y, w: w, h: h, color: color });
    }

    function makeText(x, y, w, h, size, str) {
        return hud.text({
            x: x, y: y, w: w, h: h, text: str, size: size, bold: true,
            align: "center", textColor: [1, 1, 1, 1]
        });
    }

    makeImage(0, 0, 540, 720, [0, 0, 0, 0.78]);

    // board cells (top-left of board at (-250, 290) inside panel)
    const BOARD_LEFT = -250;
    const BOARD_TOP = 290;
    const EMPTY_COLOR = [1, 1, 1, 0.06];
    const pieceColors = [];
    for (let p = 0; p < PIECES.length; p++) {
        const c = PIECES[p].color;
        pieceColors.push([c[0], c[1], c[2], 1]);
    }

    const cellImages = [];
    for (let y = 0; y < ROWS; y++) {
        const row = [];
        for (let x = 0; x < COLS; x++) {
            const cx = BOARD_LEFT + x * CELL + CELL / 2;
            const cy = BOARD_TOP - y * CELL - CELL / 2;
            row.push(makeImage(cx, cy, CELL - 2, CELL - 2, EMPTY_COLOR));
        }
        cellImages.push(row);
    }

    // next-piece preview (4x4)
    makeText(150, 290, 160, 40, 28, "NEXT");
    const PRE = 22;
    const previewImages = [];
    for (let y = 0; y < 4; y++) {
        const row = [];
        for (let x = 0; x < 4; x++) {
            const cx = 110 + x * PRE + PRE / 2;
            const cy = 250 - y * PRE - PRE / 2;
            row.push(makeImage(cx, cy, PRE - 2, PRE - 2, EMPTY_COLOR));
        }
        previewImages.push(row);
    }

    const scoreText = makeText(150, 80, 220, 200, 26,
        "SCORE\n0\n\nLINES\n0/" + TARGET_LINES);
    const bigText = makeText(0, 0, 460, 120, 56, "");
    makeText(0, -345, 520, 30, 18,
        "arrows: move/rotate   down: soft   space: drop");

    function makeButton(label, x, cb) {
        const btn = hud.button({
            x: x, y: -290, w: 74, h: 74, color: [1, 1, 1, 0.14],
            text: label, size: 34, bold: true
        });
        hud.onClick(btn, cb);
    }
    makeButton("<", -195, function () { move(-1); });
    makeButton(">", -115, function () { move(1); });
    makeButton("@", -35, function () { rotate(); });
    makeButton("v", 45, function () { hardDrop(); });

    // ---------- rendering (diffed — only changed cells are sent to the HUD) ----------
    const lastPaint = new Array(ROWS * COLS).fill(-1);

    function repaint() {
        // desired = board + current piece overlay
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                let v = board[y][x];
                if (cur) {
                    const blocks = ROT[cur.p][cur.r];
                    for (let b = 0; b < blocks.length; b++) {
                        if (cur.x + blocks[b][0] === x && cur.y + blocks[b][1] === y) {
                            v = cur.p + 1;
                        }
                    }
                }
                const idx = y * COLS + x;
                if (lastPaint[idx] !== v) {
                    lastPaint[idx] = v;
                    if (v === 0) {
                        hud.set(cellImages[y][x], { color: EMPTY_COLOR });
                    } else {
                        hud.set(cellImages[y][x], { color: pieceColors[v - 1] });
                    }
                }
            }
        }
    }

    const lastPreview = new Array(16).fill(-1);

    function paintPreview() {
        const blocks = ROT[nextP][0];
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                let v = 0;
                for (let b = 0; b < blocks.length; b++) {
                    if (blocks[b][0] === x && blocks[b][1] === y) v = nextP + 1;
                }
                const idx = y * 4 + x;
                if (lastPreview[idx] !== v) {
                    lastPreview[idx] = v;
                    if (v === 0) {
                        hud.set(previewImages[y][x], { color: EMPTY_COLOR });
                    } else {
                        hud.set(previewImages[y][x], { color: pieceColors[v - 1] });
                    }
                }
            }
        }
    }

    function paintScore() {
        hud.set(scoreText, { text: "SCORE\n" + state.score + "\n\nLINES\n" + state.lines + "/" + TARGET_LINES });
    }

    // ---------- input ----------
    const repeats = {};
    function finish(result) {
        clearTimeout(gravityTimer);
        clearTimeout(repeats.leftArrow);
        clearTimeout(repeats.rightArrow);
        setTimeout(result, END_DELAY * 1000);
    }

    function gravity() {
        clearTimeout(gravityTimer);
        if (state.dead || state.won) return;
        let delay = GRAVITY_SEC;
        if (soft) delay = SOFT_SEC;
        gravityTimer = setTimeout(function () {
            lastDrop = game.time();
            stepDown();
            gravity();
        }, Math.max(0, lastDrop + delay - game.time()) * 1000);
    }

    function watchMove(name, dx) {
        input.onKey(name, function (down) {
            clearTimeout(repeats[name]);
            if (!down || state.dead || state.won) return;
            move(dx);
            function repeat() {
                move(dx);
                repeats[name] = setTimeout(repeat, 120);
            }
            repeats[name] = setTimeout(repeat, 370);
        });
    }
    watchMove("leftArrow", -1);
    watchMove("rightArrow", 1);
    input.onKey("upArrow", function (down) { if (down) rotate(); });
    input.onKey("z", function (down) { if (down) rotate(); });
    input.onKey("space", function (down) { if (down) hardDrop(); });
    input.onKey("downArrow", function (down) { soft = down; gravity(); });

    // ---------- debug hooks (used by the MET automated test) ----------
    globalThis.__tetrisDebug = {
        moveLeft: function () { move(-1); },
        moveRight: function () { move(1); },
        rotate: function () { rotate(); },
        hardDrop: function () { hardDrop(); },
        forceLines: function (n) { state.lines += n; paintScore(); checkWin(); }
    };

    gravity();
    spawnPiece();
    paintScore();
    state.hudReady = true;
    console.log("[Tetris] board ready — clear " + TARGET_LINES + " lines to win");
}
