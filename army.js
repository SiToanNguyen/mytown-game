// army.js
/**
 * Army management: training troops, updating UI, and capacity checks.
 * Handles troop training modal interactions and army display updates.
 */

document.addEventListener('DOMContentLoaded', () => {
    const modalEl = document.getElementById('trainTroopsModal');
    const troopSelect = document.getElementById('troopSelect');
    const troopInfo = document.getElementById('troopInfo');
    const trainRange = document.getElementById('trainRange');
    const trainNumber = document.getElementById('trainNumber');
    const rangeHint = document.getElementById('trainRangeHint');
    const confirmBtn = document.getElementById('confirmTrainBtn');

    // Fill dropdown when modal opens
    modalEl.addEventListener('show.bs.modal', () => {
        troopSelect.innerHTML = '<option value="" disabled selected>-- Choose a troop --</option>';
        if (typeof TROOPS !== 'undefined') {
            for (const key in TROOPS) {
                const t = TROOPS[key];
                const opt = document.createElement('option');
                opt.value = t.id;
                opt.textContent = `${t.icon} ${t.name}`;
                troopSelect.appendChild(opt);
            }
        }
        document.getElementById('trainMessage').textContent = '';
        resetControls();
    });

    // Reset UI controls
    function resetControls() {
        troopInfo.textContent = '';
        trainRange.value = 0;
        trainNumber.value = 0;
        trainRange.max = 0;
        trainNumber.max = 0;
        rangeHint.textContent = 'Max: 0';
    }

    // Compute max trainable for selected troop
    function computeMaxForTroop(troopDef) {
        const cost = troopDef.cost || {};
        let possible = Infinity;
        const costKeys = Object.keys(cost);
        if (costKeys.length === 0) return 0;

        for (const res in cost) {
            const perUnit = cost[res] || 0;
            if (perUnit <= 0) continue;
            const available = getResourceAmount(res);
            const canMake = Math.floor(available / perUnit);
            possible = Math.min(possible, canMake);
        }

        if (!isFinite(possible)) return 0;

        return Math.max(0, possible);
    }

    troopSelect.addEventListener('change', () => {
        const selectedId = troopSelect.value;
        if (!selectedId || !TROOPS[selectedId]) {
            resetControls();
            return;
        }
        const troop = TROOPS[selectedId];
        const maxVal = computeMaxForTroop(troop);
        trainRange.max = maxVal;
        trainNumber.max = maxVal;
        rangeHint.textContent = `Max: ${maxVal}`;
        troopInfo.textContent = `Cost per unit: ${Object.entries(troop.cost || {}).map(([r,a]) => a + ' ' + r).join(', ')}`;
    });

    // Keep slider and number in sync
    trainRange.addEventListener('input', () => {
        trainNumber.value = trainRange.value;
    });
    trainNumber.addEventListener('input', () => {
        let v = parseInt(trainNumber.value || 0, 10);
        if (isNaN(v)) v = 0;
        if (v < 0) v = 0;
        if (v > parseInt(trainNumber.max)) v = parseInt(trainNumber.max);
        trainNumber.value = v;
        trainRange.value = v;
    });

    // Handle "Train" click
    confirmBtn.addEventListener('click', () => {
        const msgBox = document.getElementById('trainMessage');
        msgBox.textContent = ''; // clear previous messages

        const selectedId = troopSelect.value;
        if (!selectedId || !TROOPS[selectedId]) {
            msgBox.textContent = 'Please select a troop type.';
            return;
        }
        const qty = parseInt(trainNumber.value || 0, 10);
        if (qty <= 0) {
            msgBox.textContent = 'Quantity must be greater than 0.';
            return;
        }

        const troop = TROOPS[selectedId];
        const totalCost = {};
        for (const res in troop.cost) {
            totalCost[res] = (totalCost[res] || 0) + troop.cost[res] * qty;
        }

        // Capacity check
        const currentArmy = getArmyCount();
        const capacity = getArmyCapacity();
        if (currentArmy + qty > capacity) {
            msgBox.textContent = `Not enough army capacity! (${currentArmy}/${capacity})`;
            return;
        }

        // Resource check
        if (!canAfford(totalCost)) {
            const costText = Object.entries(totalCost)
                .map(([r,a]) => `${a} ${r}`)
                .join(', ');
            msgBox.textContent = `Cannot afford training. Required: ${costText}.`;
            return;
        }

        // Proceed with training
        deductCost(totalCost);
        gameState.army = gameState.army || {};
        gameState.army[selectedId] = (gameState.army[selectedId] || 0) + qty;

        addEvent(`🛡️ Trained ${qty} ${troop.name}(s).`, 'text-success');

        updateResourceUI();
        updateArmyUI();
        saveGame();

        // FIX: safeHideModal calls blur() before hiding, and the global listener restores focus.
        safeHideModal('trainTroopsModal', 'trainTroopsBtn');
    });

    // NOTE: Manual focus blur listener for the Cancel button is no longer needed here,
    // as the global 'hide.bs.modal' listener in modalManager.js now handles the necessary blur for all closing methods (Cancel, X, backdrop).
});

/** Returns total number of troops currently in army */
function getArmyCount() {
    if (!gameState.army) return 0;
    return Object.values(gameState.army).reduce((sum, n) => sum + (n || 0), 0);
}

/** Returns current max army capacity */
function getArmyCapacity() {
    return gameState.armyCapacity || BASE_ARMY_CAPACITY;
}

/** Check if the player can train N more troops */
function canTrainTroops(qty) {
    const current = getArmyCount();
    const capacity = getArmyCapacity();
    return current + qty <= capacity;
}

/** Updates the Army UI display */
function updateArmyUI() {
    const armyDisplay = document.getElementById('armyDisplay');
    const armyList = document.getElementById('armyList');
    if (!armyDisplay) return;

    const current = getArmyCount();
    const capacity = getArmyCapacity();
    armyDisplay.textContent = `${current} / ${capacity}`;

    // If the list container doesn’t exist, skip
    if (!armyList) return;

    armyList.innerHTML = '';

    // If there are no troops yet
    if (!gameState.army || Object.keys(gameState.army).length === 0) {
        const li = document.createElement('li');
        li.textContent = 'No troops trained.';
        li.classList.add('text-muted');
        armyList.appendChild(li);
        return;
    }

    // Loop through troop types
    for (const troopId in gameState.army) {
        const count = gameState.army[troopId];
        const troopDef = TROOPS[troopId];
        const li = document.createElement('li');
        li.textContent = `${troopDef?.icon || '❓'} ${troopDef?.name || troopId}: ${count}`;
        armyList.appendChild(li);
    }
}