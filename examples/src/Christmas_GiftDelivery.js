// MissionFormatVersion: 1
// Description: Christmas event. Fly the sleigh over Donetsk and deliver gifts to any five homes.
// The player's aircraft is replaced by the sleigh (six reindeer; gifts for bombs, plain and
// GPS-guided: they hurt nothing). Fifteen apartment blocks of the town are the homes: each carries a
// lockable target on its roof, so the sleigh locks the building and drops. A gift that lands on or
// by the building counts and the building is a target no longer. Five deliveries win; a lost sleigh
// returns to the start without resetting the homes. All coordinates are absolute.
const TEAM_SANTA = 2;
const TEAM_HOMES = 1;
const SLEIGH = "Santa Delivery";
const HOME = "Gift Home";
const DELIVERY_GOAL = 5;
// Where the round opens: over the fields west of the first home, flying east towards it.
const START = { x: 2300, y: 230, z: 1450, bearing: 90 };
// The homes: roof centre x, roof top y, z of the apartment blocks, including three in the lit
// courtyards of District C. Survey again from their colliders if buildings move.
const HOMES = [
    [3533.1, -17.7, 814.2],
    [4587.4, 37.5, 923.0],
    [5013.7, 35.6, 753.6],
    [5402.5, 25.9, 528.1],
    [5682.8, 12.1, 806.1],
    [5928.3, 36.4, 504.8],
    [6075.1, 12.0, 966.6],
    [6539.0, 30.3, 911.7],
    [6815.3, 41.4, 517.5],
    [4779.5, -6.9, 1954.5],
    [3501.9, 32.7, 3710.3],
    [3142.4, 24.0, 4359.0],
    [829.2, 42.1, 3329.2],
    [495.4, 28.1, 3094.3],
    [587.8, 38.5, 2881.2]
];
// A gift counts when it comes down this close to the roof centre (the gift's own reach, 21 m, on
// top): the whole roof of a 40 m block and the pavement around it.
const HOME_RADIUS = 24;

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_SANTA);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(true);
    // Christmas Eve after dark, with snow falling.
    mission.setDate(12, 24);
    mission.setTime(19 + Math.floor(Math.random() * 3), 0);
    mission.setWeather("Snow");
    await mission.loadMap("Donetsk");
    mission.setPlayerStartPosition("Aircraft", START.x, START.y, START.z, START.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    // isPlayer = true seats the player in the sleigh and replaces the aircraft setPlayerType spawned.
    mission.spawnUnit(SLEIGH, START.x, START.y, START.z, START.bearing, TEAM_SANTA, true, 1.0, 1.0);

    mission.setPlayerRespawn(3);
    const objective = missionObjective();
    let delivered = 0;
    function show() {
        objective("Gifts delivered", " " + delivered + " / " + DELIVERY_GOAL);
    }
    show();

    HOMES.forEach(function (home) {
        const target = mission.spawnUnit(HOME, home[0], home[1], home[2], 0, TEAM_HOMES, false, 1.0, 1.0);
        hud.markTarget(target);
        // A gift's landing reaches the sensor as a contact from the gift itself (a unit named "gift").
        const sensor = world.create("empty", { name: "Gift sensor", x: home[0], y: home[1], z: home[2],
            collider: "trigger", colliderRadius: HOME_RADIUS });
        let done = false;
        world.onTrigger(sensor, function (e) {
            if (done || delivered >= DELIVERY_GOAL || !e.unit || e.player) {
                return;
            }
            if (units.get(e.unit).name !== "gift") {
                return;
            }
            done = true;
            delivered++;
            units.retire(target);
            hud.feed("Gifts delivered");
            world.destroy(sensor);
            show();
            if (delivered >= DELIVERY_GOAL) {
                mission.win();
            }
        });
    });
}
