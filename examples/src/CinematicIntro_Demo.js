// MissionFormatVersion: 1
// MissionKind: script
// Name: Cutscene Demo
// Category: basic
// ============================================
// CINEMATIC INTRO DEMO — cutscene API example
//
// Shows how mission JS drives an in-game cutscene with the sandboxed
// cine.* API (Docs/MissionScripting.md):
//   cine.begin()  → blocks player input, hides gameplay UI/HUD,
//                   slides in letterbox bars, takes over the camera
//   cine.followUnit / setCamera / moveCamera / setFov → shot control
//   cine.showSubtitle / hideSubtitle                  → dialogue
//   cine.end()    → restores everything, camera blends back
// Game-time deadlines cue the shots; positions are absolute map coordinates.
//
// Scenario: enemy raid inbound. Intro cutscene shows the lead
// jet, then sweeps back to the player's C-RAM before combat.
// ============================================

const TEAM_GROUND = 1;
const TEAM_AIR = 2;

async function Init() {
    mission.setPlayerType("Ground", TEAM_GROUND);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(6, 10);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Kuwait");
}

function SpawnUnits() {
    const raid = ["mig-29", "mig-29", "su-25"];
    const airSp = mission.getAirSpawnPoint();
    const airRotY = mission.getAirSpawnPointRotY();
    for (let i = 0; i < raid.length; i++) {
        const x = airSp.x + (i * 150) - 150;
        const z = airSp.z + (i * 600);
        const terrainY = mission.getTerrainHeight(x, z);
        const y = Math.max(airSp.y, terrainY + 250);
        mission.spawnUnit(raid[i], x, y, z, airRotY, TEAM_AIR, false, 1.0, 1.0);
    }

    // Cutscenes only exist in real gameplay (the editor parse pass also calls SpawnUnits)
    if (!mission.isGameplay) return;
    runIntroCinematic();
}

function runIntroCinematic() {
    setTimeout(function () {
        const enemy = units.list().find(function (unit) { return unit.alive && unit.team === TEAM_AIR; });
        cine.begin();
        if (enemy) {
            cine.followUnit(enemy, -35, 12, 45);
        }
        cine.showSubtitle("Intel: Enemy raid package inbound from the north.", 4.5);
    }, 1000);
    setTimeout(function () {
        const p = player.position();
        cine.moveCamera(p.x + 30, p.y + 18, p.z - 40, p.x, p.y + 2, p.z, 3.0);
        cine.showSubtitle("HQ: Man the C-RAM. Weapons free!", 4.0);
    }, 5500);
    setTimeout(cine.end, 10000);
}
