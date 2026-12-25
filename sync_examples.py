#!/usr/bin/env python3
"""Refresh the example scripts from the game repo.

Copies Docs/CustomMissions/*.js (and the game's built-in scripts) from the
Ground_vs_Air2 repo checked out next to this one into examples/src/, then
replaces every inlined listing in README.md that sits between
<!-- source: examples/src/X.js --> and <!-- /source --> markers.
"""
import os, re, shutil

GAME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'Ground_vs_Air2')
SRC = os.path.join(GAME, 'Docs', 'CustomMissions')
BUILTIN = os.path.join(GAME, 'Assets', 'a6GameData', 'Missions')
DST = 'examples/src'
NAMES = ["AirRace_Kuwait", "Tetris", "FlappyJet", "CRAMGolf", "Shooter1942", "AceCombat",
         "CinematicIntro_Demo", "DroneDefense",
         "CombinedArms_Island1", "Infantry20v20", "FPVOperator", "Ground2GroundBattle",
         "LongRangeFires_Kuwait"]
BUILTIN_NAMES = ["Common", "Classic_Ground2Air_Easy", "Classic_Ground2Air_1vs1",
                 "Classic_Air2Ground", "Classic_Air2Navy", "Classic_Air2Navy_1vs1",
                 "Classic_Navy2Air_Easy", "Classic_Navy2Air_1vs1", "Air2AirBattle", "TankBattle",
                 "FPV_Drone", "FPV_Infantry", "InfantrySandbox",
                 "MissionMode_AntiAir_Duel", "MissionMode_AntiAir_DroneRaid",
                 "MissionMode_Ground_Armor", "MissionMode_Ground_Conquest",
                 "MissionMode_Aircraft_CAS", "MissionMode_Aircraft_Intercept",
                 "MissionMode_Aircraft_TroopsInContact", "MissionMode_Infantry_Firefight",
                 "MissionMode_Infantry_FPV", "MissionMode_Drone_ShahedStrike",
                 "Christmas_GiftDelivery", "Christmas_SantaDogfight"]

os.makedirs(DST, exist_ok=True)
for n in NAMES:
    shutil.copy(os.path.join(SRC, n + '.js'), os.path.join(DST, n + '.js'))
for n in BUILTIN_NAMES:
    shutil.copy(os.path.join(BUILTIN, n + '.js.txt'), os.path.join(DST, n + '.js'))

readme = open('README.md').read()
def refresh(m):
    path = m.group(1)
    code = open(path).read().rstrip('\n')
    return f'<!-- source: {path} -->\n```js\n{code}\n```\n<!-- /source -->'
readme, n = re.subn(r'<!-- source: ([^ ]+) -->\n```js\n.*?\n```\n<!-- /source -->', refresh, readme, flags=re.S)
open('README.md', 'w').write(readme)
print(f'copied {len(NAMES) + len(BUILTIN_NAMES)} files, refreshed {n} listings in README.md')
