// townHall.js
/**
 * Town Hall management: upgrading levels, updating UI, and resource display.
 * Handles Town Hall upgrade interactions and resource display updates.
 */

/** 
 * Updates the display for the Gold, Population, and Storage in the Town Hall card.
 * This function is called whenever resources or population changed.
 * Very frequently.
*/
function updateResourceUI() {
    
    // Display current Gold amount
    moneyDisplay.textContent = gameState.gold;

    // Display Population
    const populationEl = document.getElementById('populationDisplay');
    if (populationEl) {
        const populationText = `${gameState.currentPopulation} / ${gameState.maxPopulation}`;
        populationEl.textContent = populationText;
        
        // Highlight if population is at capacity
        if (gameState.currentPopulation >= gameState.maxPopulation) {
             populationEl.classList.add('text-danger');
        } else {
             populationEl.classList.remove('text-danger');
        }
    }

    // Display Storage Capacity
    const capacityEl = document.getElementById('storageCapacityDisplay');
    if (capacityEl) {
        capacityEl.textContent = gameState.storageCapacity;
    }

    resourcesListEl.innerHTML = '';
    
    // Iterate over the master resource list
    for (const resourceKey in RESOURCES) {
        const resourceDef = RESOURCES[resourceKey];
        const resourceName = resourceDef.name;
        
        let amount;
        let displayHtml;

        if (resourceDef.isStorageResource) {
            // Read amount from the capped resources object
            amount = gameState.resources[resourceName] || 0;
            
            // Display Wood/Stone with storage capacity
            displayHtml = `${resourceDef.icon} ${resourceName}: 
                           <span class="fw-bold">${amount}</span> / ${gameState.storageCapacity}`;
        
        } else { // It's GOLD
            // Read amount from the dedicated gold property
            amount = gameState.gold;
            
            // Gold is already in the moneyDisplay, so we only need it here if we want a duplicate list item.
            // If we skip it here, we only display Wood/Stone in the 'resourcesListEl'.
            // For cleaner UI, let's list ONLY the storage resources here.
            continue; 
        }

        // Only add to list if it's a storage resource (Wood/Stone)
        if (resourceDef.isStorageResource) {
            const li = document.createElement('li');
            li.innerHTML = displayHtml;
            resourcesListEl.appendChild(li);
        }
    }
}

/**
 * Gets the upgrade cost and effect for the NEXT Town Hall level using a linear scaling formula.
 * @returns {object|null} The upgrade details or null if max level is reached.
 */
function getTownHallUpgradeDetails() {
    const currentLevel = gameState.townHallLevel;
    const nextLevel = currentLevel + 1;
    
    // 1. Check if the next level exceeds the defined maximum level
    if (nextLevel > MAX_TOWN_HALL_LEVEL) {
        return null;
    }
    
    // 2. Define the base tier and the multiplier (which is the next level)
    const baseTier = BASE_TOWN_HALL_UPGRADE_TIER;

    // 3. Calculate the scaled cost
    const calculatedCost = {};
    for (const resource in baseTier.cost) {
        // The upgrade cost is determined by the current Town Hall level
        calculatedCost[resource] = baseTier.cost[resource] * currentLevel;
    }

    // 4. Calculate the scaled effect (maxFacilities)
    // The new Max Facilities is determined by the next level multiplied by the base tier value
    const calculatedMaxFacilities = baseTier.maxFacilities * nextLevel;

    // 5. Return the full details object
    return {
        cost: calculatedCost,
        maxFacilities: calculatedMaxFacilities
    };
}

/**
 * Handles the Town Hall upgrade process.
 */
function upgradeTownHall() {
    const nextLevelDetails = getTownHallUpgradeDetails();
    
    if (!nextLevelDetails) {
        addEvent("Town Hall is already at maximum level.", "text-primary");
        return;
    }
    
    const cost = nextLevelDetails.cost;
    const newLevel = gameState.townHallLevel + 1;
    const newMaxFacilities = nextLevelDetails.maxFacilities;

    // 1. Check affordability
    if (!canAfford(cost)) {
        addEvent(`Cannot afford to upgrade Town Hall to Level ${newLevel}. Required: ${Object.entries(cost).map(([r, a]) => `${a} ${r}`).join(', ')}.`, "text-warning");
        return;
    }

    // 2. Deduct cost, update level, and apply effect
    deductCost(cost);
    
    // 2.1. Update the dedicated global level tracker
    gameState.townHallLevel = newLevel;
    
    // 2.2. Update the max facilities property
    gameState.maxFacilities = newMaxFacilities;

    // 2.3. FIX: Now directly use gameState.townHall object.
    const townHallFacility = gameState.townHall;
    if (townHallFacility) {
        townHallFacility.level = newLevel;
    } else {
        // Fallback for safety, though Town Hall should always exist
        console.error("Town Hall facility object not found in gameState.facilities!");
    }
    // --------------------------------------------------------------------------

    // 3. Inform user and refresh UI
    addEvent(`🎉 Town Hall upgraded to Level ${newLevel}! Max facilities increased to ${newMaxFacilities}.`, "text-success");

    // 4. Call renderFacilities() to redraw all facilities, enabling upgrade buttons.
    updateTownHallUI(); // Updates the TH panel
    renderFacilities(); // Re-renders ALL facility cards to check the new max level
    updateResourceUI();
    saveGame();
}

/**
 * Updates the Town Hall panel in the UI.
 * This function is called when the Town Hall level changes.
 * Less frequently than the function updateResourceUI().
 */
function updateTownHallUI() {
    const nextLevelDetails = getTownHallUpgradeDetails();
    const townHallLevelEl = document.getElementById('townHallLevel');
    const upgradeButtonEl = document.getElementById('townHallUpgradeBtn');
    
    townHallLevelEl.textContent = gameState.townHallLevel;

    if (nextLevelDetails) {
        // Show the upgrade button with the next level cost
        const costText = Object.entries(nextLevelDetails.cost)
            .map(([r, a]) => `${a} ${r}`)
            .join(', ');
            
        upgradeButtonEl.textContent = `Upgrade to Lvl ${gameState.townHallLevel + 1} (${costText})`;
        upgradeButtonEl.classList.remove('d-none', 'btn-secondary');
        upgradeButtonEl.classList.add('btn-info');
    } else {
        // Hide/Disable the upgrade button if max level is reached
        upgradeButtonEl.textContent = `Max Level Reached!`;
        upgradeButtonEl.classList.add('btn-secondary');
        upgradeButtonEl.classList.add('d-none'); // Hide the button when maxed
        upgradeButtonEl.disabled = true;
    }
    updateArmyUI();
}