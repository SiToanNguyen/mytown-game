// battle.js
/**
 * Battle System Module
 * This module handles battle generation, simulation, and results processing.
 * It creates random enemy armies, computes damage exchanges, and updates the game state accordingly.
 * Battle rules: lowest-priority troops take damage first, victory condition is that at least 1 unit must survived.
 */

document.addEventListener("DOMContentLoaded", () => {
    const battleModal = document.getElementById("battleModal");
    const battleOptions = document.getElementById("battleOptions");

    // When opening the modal → generate 3 battles
    battleModal.addEventListener("show.bs.modal", () => {
        battleOptions.innerHTML = "";
        createBattleOptions();
    });
});

const BATTLE_DIFFICULTY = [
    { id: 1, label: "Small Skirmish", min: 1, max: 9 },
    { id: 2, label: "Medium Encounter", min: 10, max: 99 },
    { id: 3, label: "Large Battle", min: 100, max: 999 }
];

// Create 3 random battles each opening
function createBattleOptions() {
    const container = document.getElementById("battleOptions");
    container.innerHTML = "";

    BATTLE_DIFFICULTY.forEach(diff => {
        const enemy = generateEnemyArmy(diff);

        const option = document.createElement("button");
        option.className = "list-group-item list-group-item-action";

        option.innerHTML = `
            <strong>${diff.label}</strong><br>
            <small>
              Enemy Forces: 
              ${formatEnemyTroops(enemy)}
            </small>
        `;

        option.onclick = () => {
            safeHideModal('battleModal', 'battleBtn');
            runBattle(enemy);
        };

        container.appendChild(option);
    });
}

// Creates random enemy troops using the TROOPS list
function generateEnemyArmy(diff) {
    const enemy = {};

    for (const troopId in TROOPS) {
        const min = diff.min;
        const max = diff.max;

        const amount = Math.floor(Math.random() * (max - min + 1)) + min;

        enemy[troopId] = amount;
    }

    return enemy;
}

function formatEnemyTroops(enemy) {
    return Object.entries(enemy)
        .map(([id, n]) => `${TROOPS[id].icon} ${n}`)
        .join(", ");
}

function runBattle(enemyArmy) {
    const originalEnemy = JSON.parse(JSON.stringify(enemyArmy));
    const playerArmy = JSON.parse(JSON.stringify(gameState.army || {}));

    const playerDamage = computeTotalDamage(playerArmy);
    const enemyDamage = computeTotalDamage(enemyArmy);

    // Apply damage to both sides
    const playerResult = applyDamage(playerArmy, enemyDamage);
    const enemyResult = applyDamage(enemyArmy, playerDamage);

    const playerSurvivors = totalTroops(playerResult);
    const enemySurvivors = totalTroops(enemyResult);

    // Save updated player army
    gameState.army = playerResult;
    updateArmyUI();
    saveGame();

    // Calculate gold reward
    const enemiesKilled = countDead(originalEnemy, enemyResult);
    const goldEarned = enemiesKilled * BATTLE_REWARDS.goldPerKill;

    gameState.money += goldEarned;
    updateResourceUI();

    // Log results
    if (playerSurvivors > 0) {
        addEvent(`🏆 Victory! Survivors: ${playerSurvivors}. Earned ${goldEarned} gold.`, "text-success");
    } else {
        addEvent(`💀 Defeat! Your army was wiped out. Earned ${goldEarned} gold from last stand.`, "text-danger");
    }
}



function computeTotalDamage(army) {
    let dmg = 0;
    for (const id in army) {
        const count = army[id];
        const troop = TROOPS[id];
        const part = count * (troop.DMG || 0);

        dmg += part;
    }
    return dmg;
}



function applyDamage(army, incomingDamage) {
    const result = JSON.parse(JSON.stringify(army));

    const sorted = Object.keys(result).sort((a, b) => {
        return (TROOPS[a].priority || 99) - (TROOPS[b].priority || 99);
    });

    let dmg = incomingDamage;

    for (const id of sorted) {
        if (dmg <= 0) break;

        const troop = TROOPS[id];
        const hp = troop.HP;
        const count = result[id];

        if (count <= 0) continue;

        const totalHP = count * hp;

        if (dmg >= totalHP) {
            result[id] = 0;
            dmg -= totalHP;
        } else {
            const killed = Math.floor(dmg / hp);
            const survivors = count - killed;
            const remainder = dmg % hp;

            result[id] = survivors;

            if (remainder >= hp && survivors > 0) {
                result[id] -= 1;
                dmg = remainder - hp;
            } else {
                dmg = 0;
            }
        }
    }
    return result;
}



function totalTroops(army) {
    return Object.values(army).reduce((s, n) => s + n, 0);
}

function countDead(before, after) {
    let dead = 0;
    for (const id in before) {
        const diff = before[id] - (after[id] || 0);
        dead += diff;
    }
    return dead;
}
