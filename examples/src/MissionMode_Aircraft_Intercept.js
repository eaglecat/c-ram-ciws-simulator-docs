// MissionFormatVersion: 1
// Description: Air combat by team lives over the Bosnian mountains: a duel, or two against two from beyond visual
// range. A lost jet costs its team a life and comes back; the team out of lives first has lost (AirMatch).
const TEAM_ALLY = 1;
const TEAM_ENEMY = 2;
const DUEL = 1;
const BVR = 2;

// In each pair of aircraft the first type is the one a blue player meets (or flies with), the second a red
// player's. The rounds keep the numbers and raise the aircraft. Both flights start nose to nose, 800 m or
// more above the highest peak (1,100 m on this map's heights, valley floors 700 m below zero).
const SCENES = {
    // one against one from 10 km, the merge north of the Maglić ridge
    [DUEL]: {
        lives: 5,
        // metres from the enemy a lost jet comes back at
        respawnDistance: 8000,
        player: { x: 8000, y: 1900, z: -4000, bearing: 270 },
        enemy: { x: -2000, y: 2000, z: -4000, bearing: 90 },
        enemies: [[["mig-29", "f-16"]], [["su-27", "f-15"]], [["mig-29", "mirage-2000"]], [["su-27", "f-14-tomcat"]], [["su-57", "f-35a"]]],
        wingmen: [[], [], [], [], []]
    },
    // two against two from 30 km and high
    [BVR]: {
        lives: 10,
        respawnDistance: 15000,
        player: { x: 15000, y: 6000, z: -2000, bearing: 270 },
        enemy: { x: -15000, y: 6500, z: -2000, bearing: 90 },
        enemies: [
            [["mig-29", "f-16"], ["mig-29", "f-16"]], [["su-27", "f-15"], ["mig-29", "f-16"]], [["su-27", "f-15"], ["su-27", "f-15"]],
            [["su-57", "f-35a"], ["mig-29", "f-16"]], [["su-57", "f-35a"], ["su-27", "f-15"]]
        ],
        wingmen: [[["f-16", "mig-29"]], [["f-16", "mig-29"]], [["f-15", "su-27"]], [["f-15", "su-27"]], [["f-15", "su-27"]]]
    }
};
const SKIES = [[13, 0, "Cloudy 1"], [10, 0, "Cloudy 0"], [18, 20, "Cloudy 1"],
    [15, 0, "Clear Sky"], [11, 30, "Cloudy 2"]];

function missionStage() {
    if (typeof MISSION_STAGE !== "undefined") {
        return Math.min(Math.max(MISSION_STAGE, 1), 2);
    }
    return DUEL;
}

function missionRound() {
    if (typeof MISSION_ROUND !== "undefined") {
        return Math.min(Math.max(MISSION_ROUND, 1), 5);
    }
    return 1;
}

async function Init() {
    mission.setPlayerType("Aircraft", TEAM_ALLY);
    mission.setWinCondition("Manual");
    mission.setRevealAllEnemies(false);
    const sky = SKIES[missionRound() - 1];
    mission.setDate(6, 21);
    mission.setSunTime(sky[0], sky[1]);
    mission.setWeather(sky[2]);
    await mission.loadMap("OrlovackoMaglicHQ");
    const start = SCENES[missionStage()].player;
    mission.setPlayerStartPosition("Aircraft", start.x, start.y, start.z, start.bearing);
}

function SpawnUnits() {
    if (!mission.isGameplay) {
        return;
    }
    const scene = SCENES[missionStage()];
    const camp = playerCamp();
    function fly(pair, x, y, z, bearing, team) {
        const id = campPick(camp, pair[0], pair[1]);
        const unit = mission.spawnUnit(id, x, y, z, bearing, team, false, 1, 1, "", LOADOUT.AIR_TO_AIR);
        if (!unit) {
            throw new Error("Aircraft did not spawn: " + id);
        }
        units.dogfight(unit);
        return unit;
    }
    const enemies = [];
    const flight = scene.enemies[missionRound() - 1];
    for (let i = 0; i < flight.length; i++) {
        const z = scene.enemy.z + (i - (flight.length - 1) / 2) * 350;
        enemies.push(fly(flight[i], scene.enemy.x, scene.enemy.y, z, scene.enemy.bearing, TEAM_ENEMY));
    }
    // line abreast of the player, 400 m apart and a little behind
    const wingmen = scene.wingmen[missionRound() - 1].map(function (pair) {
        return fly(pair, scene.player.x + 300, scene.player.y, scene.player.z + 400, scene.player.bearing, TEAM_ALLY);
    });
    mission.startAirMatch(scene.lives, scene.respawnDistance);

    // AirMatch ends the round. A test takes the enemy's lives one wave after another.
    const test = { ready: true, done: false, passed: false, log: "", autoKill: false,
        start: function () {
            test.autoKill = true;
            setInterval(function () { units.killAll(units.living(enemies), 0); }, 7000);
        },
        inspect: function () {
            return { stage: missionStage(), round: missionRound(), enemies: units.get(enemies), wingmen: units.get(wingmen) };
        }
    };
    globalThis.__gameTest = test;
}
