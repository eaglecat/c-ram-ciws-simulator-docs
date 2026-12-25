// MissionFormatVersion: 1
// MissionKind: script
// Name: Long-Range Fires
// Category: battle
// Description: Long-range fires on Kuwait — your ground vehicle with a Smerch battery and its air defence against a Russian Iskander and Smerch group 55 km east.
// ============================================
// Long-Range Fires (Kuwait, 55 km)
//
// Two fire groups face each other across 55 km of desert. Nobody sees the other
// side; every shot is a coordinate fire mission.
//
//   BLUE (you, west)   your own ground vehicle (whatever you have equipped)
//                      behind the battery, 3x BM-30 Smerch, Patriot, Buk-M1,
//                      Tor, M163, supply trucks
//   RED  (east)        2x BM-30 Smerch, Iskander-M, Tor, Buk-M1, Tunguska,
//                      Shilka, Krasukha-4, supply trucks
//   WAVES              at 2:30 a second Red battery (Iskander-M + Smerch) sets
//                      up 62 km north-east; at 2:00 one more Blue Smerch arrives
//
// Enemy positions are revealed (setRevealAllEnemies stays on), so both sides'
// AI launchers lay fire missions on enemy launchers first, then on anything
// else in range. 9M542 rockets reach 40-120 km (CEP 10 m), the 9M723
// Iskander 50-500 km (CEP 7 m). Each side's air defence engages what comes in.
//
// You start in your equipped ground vehicle behind the battery; the whole
// battery stays with the AI. In a Smerch or an Iskander you join the fire
// missions (and count as one of the Blue launchers); in an air defence vehicle
// you help shield the battery; anything else watches the duel up close.
//
// SMERCH: open the fire map (tactical display) in the gunner seat, pick a point
// on an enemy launcher 55 km east, wait for READY, FIRE ONE or SALVO. The
// launcher only traverses 30 degrees each side, so the battery faces east.
// A launcher that has fired is a target: drive off a few hundred metres and the
// incoming fire mission lands on the empty spot.
//
// Win: every Red launcher of both batteries destroyed, or at the 6:00 time
// limit fewer Red launchers left than Blue ones (no resupply: a Smerch reload
// takes 20 min, an Iskander-M reload 16 min).
// Lose: every Blue launcher destroyed (yours included if you drive one), or
// the time limit runs out without the edge. You keep spectating your battery
// after your own vehicle dies.
// ============================================

const BLUE = 4;
const RED = 3;

// Battery centres, absolute map coordinates. Kuwait is 125 km square around
// (0, 0); the Blue battery sits on the detailed centre tile, Red 55 km east.
const BLUE_X = -1500;
const BLUE_Z = 0;
const RED_X = 53500;
const RED_Z = 0;
const RED2_X = 52000;
const RED2_Z = 33000;
const FACE_EAST = 90;
const FACE_WEST = 270;

// Offsets from a battery centre: x = towards the enemy, z = across the front.
// Launchers sit a few hundred metres apart (one salvo can't take out the whole
// battery), air defence screens them from the enemy side.
const BLUE_UNITS = [
    { id: "bm-30-smerch",  x:  200, z:  450 },
    { id: "bm-30-smerch",  x:  150, z: -500 },
    { id: "bm-30-smerch",  x: -1300, z:   0 },
    { id: "patriot",       x: -600, z:  300 },
    { id: "buk-m1",        x:  900, z: -400 },
    { id: "9k332-tor",     x:  600, z:  200 },
    { id: "m163-vads",     x:  350, z:  -50 },
    { id: "hemtt",         x: -1800, z:  600 },
    { id: "hemtt",         x: -1850, z:  450 },
];

const BLUE_WAVE = [
    { id: "bm-30-smerch",  x:  -400, z: 1200 },
];

const RED_UNITS = [
    { id: "bm-30-smerch",  x:    0, z:  400 },
    { id: "bm-30-smerch",  x: -150, z: -500 },
    { id: "iskander",      x: -1600, z:  900 },
    { id: "9k332-tor",     x:  500, z:    0 },
    { id: "buk-m1",        x:  300, z:  900 },
    { id: "2k22-tunguska", x:  350, z: -700 },
    { id: "shilka",        x: -800, z:   50 },
    { id: "krasukha-4",    x: -2400, z:    0 },
    { id: "hemtt",         x: -2000, z:  500 },
    { id: "hemtt",         x: -2100, z: -400 },
];

const RED_WAVE = [
    { id: "iskander",      x: -900, z:  300 },
    { id: "bm-30-smerch",  x:    0, z: -350 },
    { id: "9k332-tor",     x:  400, z:    0 },
];

const LAUNCHERS = ["bm-30-smerch", "iskander"];
const BLUE_WAVE_TIME = 120;
const RED_WAVE_TIME = 150;
const TIME_LIMIT = 360;

async function Init() {
    mission.setPlayerType("Ground", BLUE);
    // The player's own vehicle starts behind the battery, beside the reserve
    // launcher: (BLUE_X - 1100, -700), ground 7.4 m, facing east. Literal
    // numbers before the await (Init runs synchronously only up to the first
    // await): a getTerrainHeight call right after loadMap still read 0 here (no
    // ground collider yet), which put the vehicle 7 m under the ground and it
    // fell through the map.
    mission.setPlayerStartPosition("Ground", -2600, 7.4, -700, 90);
    mission.manual();
    mission.setTime(7, 40);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
}

// Battery-local offset -> absolute point. Blue's "towards the enemy" is +x,
// Red's is -x; "across" is mirrored with it so both layouts read the same.
function place(centreX, centreZ, forward, u) {
    const x = centreX + u.x * forward;
    const z = centreZ + u.z * forward;
    return { x: x, y: mission.getTerrainHeight(x, z), z: z };
}

// Facing from a battery centre towards the other side's centre, in degrees.
function facing(fromX, fromZ, toX, toZ) {
    return Math.atan2(toX - fromX, toZ - fromZ) * 180 / Math.PI;
}

function spawnSide(list, centreX, centreZ, forward, rotY, team, launchers) {
    for (let i = 0; i < list.length; i++) {
        const u = list[i];
        const p = place(centreX, centreZ, forward, u);
        const h = mission.spawnUnit(u.id, p.x, p.y, p.z, rotY, team, false, 1.0, 1.0);
        if (h) {
            mission.setUnitHoldPosition(h, true);
        }
        if (h && LAUNCHERS.indexOf(u.id) >= 0) {
            launchers.push(h);
        }
    }
}

const blueLaunchers = [];
const redLaunchers = [];

function SpawnUnits() {
    mission.setSpectateOnDeath(true);
    spawnSide(BLUE_UNITS, BLUE_X, BLUE_Z, 1, FACE_EAST, BLUE, blueLaunchers);
    spawnSide(RED_UNITS, RED_X, RED_Z, -1, FACE_WEST, RED, redLaunchers);
    if (!mission.isGameplay) return;
    RunBattle();
}

function RunBattle() {
    // A player who brought a Smerch or an Iskander counts with the battery.
    const me = player.unit();
    if (me) {
        const vehicles = units.get([me].concat(blueLaunchers, redLaunchers));
        if (vehicles.slice(1).some(function (u) { return u.name === vehicles[0].name; })) {
            blueLaunchers.push(me);
        }
    }
    const status = hud.text({
        anchor: "top", x: 0, y: -70, w: 900, h: 60,
        text: "", size: 40, bold: true, outline: true, textColor: [1, 1, 1, 1],
    });
    const banner = hud.text({
        anchor: "top", x: 0, y: -140, w: 1400, h: 60,
        text: "", size: 44, bold: true, outline: true, textColor: [1, 0.85, 0.3, 1],
    });
    function announce(text) {
        hud.set(banner, { text: text });
        setTimeout(function () { hud.set(banner, { text: "" }); }, 5000);
    }

    let blueWaveDone = false;
    let redWaveDone = false;
    let ended = false;
    const startedAt = game.time();
    function check() {
        if (ended) return;
        const t = game.time() - startedAt;
        if (!blueWaveDone && t >= BLUE_WAVE_TIME) {
            blueWaveDone = true;
            spawnSide(BLUE_WAVE, BLUE_X, BLUE_Z, 1, FACE_EAST, BLUE, blueLaunchers);
            announce("SMERCH REINFORCEMENT IN POSITION");
        }
        if (!redWaveDone && t >= RED_WAVE_TIME) {
            redWaveDone = true;
            spawnSide(RED_WAVE, RED2_X, RED2_Z, -1, facing(RED2_X, RED2_Z, BLUE_X, BLUE_Z), RED, redLaunchers);
            announce("NEW ENEMY BATTERY 62 KM NORTH-EAST");
        }
        const blue = units.living(blueLaunchers).length;
        const red = units.living(redLaunchers).length;
        const left = Math.max(0, Math.ceil(TIME_LIMIT - t));
        const clock = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
        hud.set(status, { text: "ENEMY LAUNCHERS " + red + "   OURS " + blue + "   " + clock });
        if (red === 0 && redWaveDone) {
            ended = true;
            setTimeout(function () { mission.win(); }, 4000);
        } else if (blue === 0) {
            ended = true;
            setTimeout(function () { mission.fail(); }, 4000);
        } else if (left === 0) {
            ended = true;
            if (red < blue) {
                mission.win();
            } else {
                mission.fail();
            }
        }
    }
    check();
    setInterval(check, 500);
}
