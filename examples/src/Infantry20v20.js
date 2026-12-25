// MissionFormatVersion: 1
// MissionKind: script
// Name: Infantry 20v20
// Category: battle
// Description: Infantry 20 vs 20 on Mostar — you are one rifleman in two staggered lines per side.
// ============================================
// Infantry Battle 20 vs 20
//
// Pure infantry firefight: you + 19 allied riflemen against 20 enemy riflemen,
// two staggered lines per side, ~280m apart. No vehicles, no aircraft.
//
// HOW YOU END UP ON FOOT
//   mission.spawnUnit("soldier", x, y, z, rotY, team, true, 1.0, 1.0, "ak")
//                                                     ^^^^ isPlayer
// spawnUnit's isPlayer flag seats you in whatever it spawns, so no infantry
// player type is needed: setPlayerType stays "Ground" and the vehicle it
// spawns is replaced the moment this soldier takes over.
// Press EQUIP (Z on keyboard) first: a soldier starts with the weapon
// holstered, and ADS and fire do nothing until it is out.
//
// HP
// All AI soldiers spawn with a 4x HP multiplier — at stock single-digit HP a
// 20-rifle exchange at this range wipes a side in ~10 seconds, which is not a
// game. You stay at 1 HP whatever the multiplier: the soldier prefab has
// PlayerMaxHp = 1 and Unit.Start resets the player's HP to it. One rifle round
// kills you, so use your squad as cover and engage from behind the back line.
//
// SOLDIER WEAPONS
// The last spawnUnit argument is the soldier's kit, by weapon id:
//   "ak"           rifle
//   "stinger"      MANPADS: holds its ground and launches at aircraft only,
//                  it never fires at a man on foot
//   "fpv-drone"    FPV drone controller (see the FPV Operator example)
// Several ids, comma separated ("ak,fpv-drone"), give a kit the change-weapon
// button cycles through. Leave the argument off and the soldier keeps its
// prefab's default weapon.
// Set ENEMY_WEAPON to "stinger" for a practice round: the enemy lines track
// you but never shoot, so you can learn the infantry controls first.
//
// Layout, relative to your ground start position:
//   YOU               1 soldier "ak" at +10m, 15m behind your back line
//   YOUR FRONT LINE   10 allied soldiers at +40m
//   YOUR BACK LINE    9 allied soldiers at +25m
//   ENEMY FRONT LINE  10 soldiers at +320m, facing you
//   ENEMY BACK LINE   10 soldiers at +335m
// Kill all 20 to win.
// ============================================

const TEAM_ALLY = 1;   // Ground
const TEAM_ENEMY = 2;  // Air — any team number other than yours is hostile

const ENEMY_WEAPON = "ak";
const SQUAD_SPACING = 9;
const ALLY_FRONT = 40;
const ALLY_BACK = 25;
const ENEMY_FRONT = 320;
const ENEMY_BACK = 335;

async function Init() {
    mission.setPlayerType("Ground", TEAM_ALLY);
    mission.setWinCondition("EliminateAllEnemies");
    mission.setTime(9, 30);
    mission.setWeather("Clear Sky");
    await mission.loadMap("Mostar");
}

// A line of soldiers centred on (centerX, centerZ), spread along X.
function spawnLine(count, centerX, centerZ, rotY, team, weaponId) {
    const startX = centerX - ((count - 1) * SQUAD_SPACING) / 2;
    for (let i = 0; i < count; i++) {
        const x = startX + i * SQUAD_SPACING;
        const z = centerZ;
        const y = mission.getTerrainHeight(x, z);
        mission.spawnUnit("soldier", x, y, z, rotY, team, false, 4.0, 1.0, weaponId);
    }
}

function SpawnUnits() {
    const sp = mission.getPlayerGroundStartPosition();
    const rotY = mission.getPlayerGroundStartRotY();

    // You, behind your own lines. isPlayer = true hands this soldier to the
    // player and removes the ground vehicle setPlayerType spawned.
    const py = mission.getTerrainHeight(sp.x, sp.z + 10);
    mission.spawnUnit("soldier", sp.x, py, sp.z + 10, rotY, TEAM_ALLY, true, 1.0, 1.0, "ak");

    // Back lines sit half a step sideways so the rear rank shoots through the gaps
    // instead of into its own front rank's backs.
    const stagger = SQUAD_SPACING / 2;

    // Your side: 10 + 9 = 19 riflemen.
    spawnLine(10, sp.x, sp.z + ALLY_FRONT, rotY, TEAM_ALLY, "ak");
    spawnLine(9, sp.x + stagger, sp.z + ALLY_BACK, rotY, TEAM_ALLY, "ak");

    // Enemy side: 10 + 10 soldiers, facing you.
    spawnLine(10, sp.x, sp.z + ENEMY_FRONT, rotY + 180, TEAM_ENEMY, ENEMY_WEAPON);
    spawnLine(10, sp.x + stagger, sp.z + ENEMY_BACK, rotY + 180, TEAM_ENEMY, ENEMY_WEAPON);
}
