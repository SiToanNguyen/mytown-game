// builder.js
/**
 * Builder management: constructing and upgrading facilities, updating UI, and drag-and-drop reordering.
 * Handles facility construction, upgrades, demolitions, and drag-and-drop reordering.
 */

/**
 * Utility function to find the current level of the Town Hall.
 * @returns {number} The current level, defaults to 1 if not found.
 */
function getTownHallLevel() {
    return gameState.townHallLevel || 1;
}

/**
 * Attempts to build a facility of the given type.
 */
function buildFacility(buildingId) {
    const buildingDef = BUILDINGS[buildingId];
    
    // 1. Check for available spots
    const facilityCountEl = document.getElementById('facilityCount');
    if (gameState.facilities.length >= gameState.maxFacilities) {
        addEvent("Cannot build. Maximum facility limit reached.", "text-danger");
        facilityCountEl.classList.add('text-danger', 'fw-bold');
        return;
    }
    facilityCountEl.classList.remove('text-danger', 'fw-bold');

    // 2. Check affordability
    if (!canAfford(buildingDef.cost)) {
        addEvent(`Cannot afford ${buildingDef.name}. Required: ${Object.entries(buildingDef.cost).map(([r, a]) => `${a} ${r}`).join(', ')}.`, "text-warning");
        return;
    }

    // 3. Deduct cost and prepare new facility object
    deductCost(buildingDef.cost);

    const newFacility = {
        id: Date.now(), 
        type: buildingId,
        slot: gameState.facilities.length,
        builtAt: Date.now(),
        level: 1,
        extraData: {}
    };
    
    // 4. Apply building effects (if any)
    applyBuildingEffects(buildingDef, newFacility.level, true); // apply = true

    // 5. Add to game state and update UI
    gameState.facilities.push(newFacility);
    
    addEvent(`🏗️ Built a new ${buildingDef.name}.`, "text-success");
    
    renderFacilities();
    updateResourceUI();
    saveGame();
}

/**
 * Handles the demolition of a facility.
 * UPDATED to remove effects on demolition.
 */
function demolishFacility(facilityId) {
    facilityId = Number(facilityId); 
    const index = gameState.facilities.findIndex(f => f.id === facilityId);
    if (index === -1) return;

    const facility = gameState.facilities[index];
    const buildingDef = BUILDINGS[facility.type];
    
    // 1. Define the core, irreversible demolition logic (runs AFTER confirmation)
    const performDemolition = () => {
        // 1. REMOVE BUILDING EFFECTS BEFORE REMOVING FACILITY
        applyBuildingEffects(buildingDef, facility.level, false); // apply = false
        
        // 2. The core removal logic:
        gameState.facilities.splice(index, 1); 
        
        // 3. Reassign slot numbers 
        gameState.facilities.forEach((f, i) => f.slot = i);

        addEvent(`🧨 ${buildingDef.name} demolished.`, "text-danger");
        
        renderFacilities(); 
        updateResourceUI(); // IMPORTANT: Update UI after storage capacity change
        saveGame();
    };
    
    // 2. Show confirmation modal instead of native confirm()
    if (typeof showConfirmationModal === 'function') {
        showConfirmationModal({
            title: `Demolish ${buildingDef.name}?`,
            body: `<p class="lead">Are you sure you want to demolish the <strong>${buildingDef.name} (Lvl ${facility.level})</strong>?</p>` + 
                  `<p>You will lose all effects and production from this facility. Demolition is immediate and yields no refund.</p>`,
            confirmText: `Demolish Facility`,
            confirmClass: "btn-danger",
            onConfirm: performDemolition, // Pass the function to be executed
            // No focusElementId needed as the element being interacted with is about to be destroyed.
        });
    } else {
        // Fallback (should not happen if scripts are loaded correctly)
        console.error("showConfirmationModal function not found. Executing demolition immediately.");
        performDemolition();
    }
}

// Ensure the dropdown links use the new buildFacility function
function populateBuildDropdown() {
    facilityDropdownEl.innerHTML = '';
    
    for (const key in BUILDINGS) {
        const building = BUILDINGS[key];
        if (building.id !== BUILDINGS.TOWN_HALL.id) {
            const li = document.createElement('li');
            const costText = Object.entries(building.cost)
                .map(([resource, amount]) => `${amount} ${resource}`)
                .join(', ');

            li.innerHTML = `<a class="dropdown-item" href="#" data-building-id="${building.id}">
                                ${building.icon} ${building.name} 
                                <span class="small text-muted">(${costText})</span>
                            </a>`;
            
            li.querySelector('a').addEventListener('click', (e) => {
                e.preventDefault();
                buildFacility(building.id); // Call the new build function
            });
            facilityDropdownEl.appendChild(li);
        }
    }
}

/**
 * Calculates the cost to upgrade a facility to the next level (Level N -> Level N+1).
 * COST CLARIFICATION: The upgrade cost is always equal to the base build cost for simplicity.
 * @param {string} buildingId - The ID of the building type (e.g., 'LUMBERJACK').
 * @param {number} currentLevel - The facility's current level (currently unused for cost).
 * @returns {object} The cost object, e.g., { "Wood": 10, "Stone": 5 }.
 */
function getUpgradeCost(buildingId, currentLevel) {
    const buildingDef = BUILDINGS[buildingId];
    const cost = {};
    
    // The cost is always the base cost defined in the database, regardless of level.
    for (const resourceName in buildingDef.cost) {
        cost[resourceName] = buildingDef.cost[resourceName];
    }
    
    return cost;
}

/**
 * Handles the facility upgrade process.
 */
function upgradeFacility(facilityId) {
    facilityId = Number(facilityId);
    const facility = gameState.facilities.find(f => f.id === facilityId);
    
    if (!facility) return;

    const buildingDef = BUILDINGS[facility.type];
    const oldLevel = facility.level;
    const newLevel = facility.level + 1;
    
    // --- NEW LOGIC: Check against Town Hall Max Level ---
    const maxLevel = getTownHallLevel();
    if (oldLevel >= maxLevel) {
        addEvent(`🛑 Max level reached for ${buildingDef.name}. Upgrade your Town Hall (Lvl ${maxLevel + 1}) to proceed!`, "text-danger");
        return;
    }
    // ----------------------------------------------------
    
    const cost = getUpgradeCost(facility.type, facility.level); // Now uses the simplified cost

    // 1. Check affordability
    if (!canAfford(cost)) {
        addEvent(`Cannot afford to upgrade ${buildingDef.name} to Level ${newLevel}. Required: ${Object.entries(cost).map(([r, a]) => `${a} ${r}`).join(', ')}.`, "text-warning");
        return;
    }

    // 2. Deduct cost, update level
    deductCost(cost);
    
    // 3. REMOVE old level effects and APPLY new level effects
    applyBuildingEffects(buildingDef, oldLevel, false); // Remove old Lvl N effect
    facility.level = newLevel; // Update level
    applyBuildingEffects(buildingDef, newLevel, true); // Apply new Lvl N+1 effect

    // 4. Inform user and refresh UI
    addEvent(`⬆️ ${buildingDef.name} upgraded to Level ${newLevel}!`, "text-primary");

    renderFacilities();
    updateResourceUI();
    updateArmyUI();
    saveGame();
}

// Global variable to hold the ID of the facility being dragged
let draggedFacilityId = null; 

// --- DRAG AND DROP HANDLERS ---

function handleDragStart(e) {
    // Set the data being dragged (the facility ID)
    draggedFacilityId = e.currentTarget.dataset.facilityId;
    e.dataTransfer.setData('text/plain', draggedFacilityId);

    // Optional: Add a class to the dragged item for visual feedback
    e.currentTarget.classList.add('dragging');
}

function handleDragEnd(e) {
    // Optional: Remove the dragging class
    e.currentTarget.classList.remove('dragging');
}

function handleDragOver(e) {
    // Required: Prevents the default browser drop behavior to allow dropping
    e.preventDefault(); 
    
    // Optional: Add a class to the drop target for visual feedback
    e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
    // Optional: Remove the drag-over class
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');

    // Get the ID of the facility that was dropped on (the target)
    // The target ID could be a built facility's ID or an empty slot's index (slot-X)
    const targetId = e.currentTarget.dataset.facilityId || e.currentTarget.dataset.slotIndex;
    const draggedId = e.dataTransfer.getData('text/plain');

    if (draggedId && targetId) {
        // Core logic to swap the positions in the array
        reorderFacilities(Number(draggedId), targetId);
    }
}

/**
 * Core function to reorder the facilities array based on drag and drop IDs.
 * @param {number} draggedId - The unique ID of the facility being moved.
 * @param {number|string} targetId - The unique ID of the facility being dropped on, or the slot index of an empty slot.
 */
function reorderFacilities(draggedId, targetId) {
    
    const draggedIndex = gameState.facilities.findIndex(f => f.id === draggedId);
    let targetIndex;
    
    // Determine the target index
    if (typeof targetId === 'string' && targetId.startsWith('slot-')) {
        // Dropped on an empty slot: targetIndex is the slot number
        targetIndex = Number(targetId.replace('slot-', ''));
    } else {
        // Dropped on another built facility: find its index
        targetIndex = gameState.facilities.findIndex(f => f.id === Number(targetId));
    }

    if (draggedIndex === -1 || targetIndex === -1) return;

    // 1. Get the facility object
    const facilityToMove = gameState.facilities[draggedIndex];

    // 2. Remove the facility from its current position
    gameState.facilities.splice(draggedIndex, 1);

    // 3. Insert the facility into the new position
    gameState.facilities.splice(targetIndex, 0, facilityToMove);

    // 4. Update the slot property for ALL facilities to match their new array index
    gameState.facilities.forEach((f, i) => f.slot = i);
    
    // 5. Re-render the UI and Save
    renderFacilities();
    saveGame();
}

/** * Creates the HTML card for a facility.
 * UPDATED to include draggable attributes and event listeners.
 * Logic is now centralized using the 'buildingDef' and its 'metadata'.
 */
function createFacilityCard(facility) {
    const buildingDef = BUILDINGS[facility.type];
    
    // Check Max Level
    const maxLevel = getTownHallLevel();
    const isMaxLevel = facility.level >= maxLevel;

    // 1. Determine Card Styling from metadata (Consistency via data definition!)
    const cardClass = buildingDef.metadata?.cardClass || 'bg-primary text-white';

    // 2. Calculate Upgrade Cost (Only needed if NOT max level)
    let upgradeButton;
    
    if (isMaxLevel) {
        // Option 1: Max level reached, prompt Town Hall upgrade
        upgradeButton = `<button class="btn btn-sm btn-secondary w-100 mt-2 disabled" title="Upgrade Town Hall to unlock further levels.">
                             MAX LEVEL (🏢 Lvl ${maxLevel})
                         </button>`;
    } else {
        // Option 2: Upgrade is possible
        const upgradeCost = getUpgradeCost(facility.type, facility.level);
        const costText = Object.entries(upgradeCost)
            .map(([resource, amount]) => `${amount} ${resource}`)
            .join(', ');

        upgradeButton = `<button class="btn btn-sm btn-info w-100 mt-2" 
                                onclick="upgradeFacility(${facility.id})">
                                Upgrade to Lvl ${facility.level + 1} (${costText})
                            </button>`;
    }

    // 3. Determine Status Text (Production OR Effects)
    let statusText = ''; 
    const isProducer = Object.keys(buildingDef.production).length > 0;
    const hasEffects = Object.keys(buildingDef.effects || {}).length > 0;
    
    // ** PRIORITY CHECK: Use custom 'description' field if present **
    if (buildingDef.description) {
        statusText = `<p class="card-text mb-1">${buildingDef.description}</p>`;
        
    } else if (isProducer) {
        for (const resourceName in buildingDef.production) {
            const requiredTime = buildingDef.production[resourceName];
            statusText += `<p class="card-text mb-1">
                                Produces <strong>${facility.level} ${resourceName}</strong> every <strong>${requiredTime}s</strong>.
                            </p>`;
        }
    } else if (hasEffects) {
        for (const effectName in buildingDef.effects) {
            const baseValue = buildingDef.effects[effectName];
            const totalValue = baseValue * facility.level;

            if (effectName === 'storageCapacity') {
                statusText += `<p class="card-text mb-1">
                                    Storage capacity: <strong>+${totalValue}</strong>
                                </p>`;
            } else if (effectName === 'maxPopulation') {
                statusText += `<p class="card-text mb-1">
                                    Population capacity: <strong>+${totalValue}</strong>
                                </p>`;
            } else if (effectName === 'armyCapacity') {
                statusText += `<p class="card-text mb-1">
                                    Army capacity: <strong>+${totalValue}</strong>
                                </p>`;
            } else {
                statusText += `<p class="card-text mb-1">
                                    Effect: <strong>+${totalValue}</strong> ${effectName}.
                                </p>`;
            }
        }
    } else {
        statusText = `<p class="card-text mb-1 text-muted">A humble facility with no immediate output.</p>`;
    }


    // 4. Generate Buttons (USING the dynamically created upgradeButton)
    const demolishButton = `<button class="btn btn-sm btn-danger w-100 mt-2" onclick="demolishFacility(${facility.id})">Demolish</button>`;
    
    const buttonsHtml = upgradeButton + demolishButton;


    // 5. Return Final Card HTML
    return `
        <div class="card h-100 shadow ${cardClass}">
            <div class="card-body p-3">
                <h5 class="card-title">${buildingDef.icon} ${buildingDef.name} - Lvl ${facility.level}</h5>
                ${statusText}
                ${buttonsHtml}
            </div>
        </div>
    `;
}

/**
 * Renders all facilities and available empty slots in the facilityArea.
 * UPDATED to assign event listeners and drag attributes to all slots.
 */
function renderFacilities() {
    facilityAreaEl.innerHTML = ''; // Clear the current area

    // 1. Render currently built facilities
    gameState.facilities.forEach(facility => {
        const facilityCardHtml = createFacilityCard(facility);
        const colDiv = document.createElement('div');
        colDiv.className = 'col-6 col-md-4 mb-3 droppable-container';
        
        // --- DRAG ATTRIBUTES ---
        colDiv.setAttribute('draggable', 'true'); // Make the container draggable
        colDiv.setAttribute('data-facility-id', facility.id); // Store facility ID
        
        colDiv.innerHTML = facilityCardHtml;
        
        // --- DRAG LISTENERS ---
        colDiv.addEventListener('dragstart', handleDragStart);
        colDiv.addEventListener('dragend', handleDragEnd);
        colDiv.addEventListener('dragover', handleDragOver); // Allow dropping on built cards
        colDiv.addEventListener('dragleave', handleDragLeave);
        colDiv.addEventListener('drop', handleDrop);
        
        facilityAreaEl.appendChild(colDiv);
    });

    // 2. Render empty slots up to the maximum capacity
    const currentCount = gameState.facilities.length; 
    const maxSpots = gameState.maxFacilities;
    
    for (let i = currentCount; i < maxSpots; i++) {
        const colDiv = document.createElement('div');
        colDiv.className = 'col-6 col-md-4 mb-3 droppable-container';
        
        // --- DROP ATTRIBUTES for EMPTY SLOTS ---
        colDiv.setAttribute('data-slot-index', i); // Store the slot index
        
        colDiv.innerHTML = `
            <div class="card h-100 border-dashed text-center p-3 text-muted">
                Empty Slot ${i + 1}
            </div>
        `;
        
        // --- DROP LISTENERS for EMPTY SLOTS ---
        colDiv.addEventListener('dragover', handleDragOver); // Allow dragging over empty slots
        colDiv.addEventListener('dragleave', handleDragLeave);
        colDiv.addEventListener('drop', handleDrop); // Handle drop on empty slots
        
        facilityAreaEl.appendChild(colDiv);
    }
    
    document.getElementById('facilityCount').textContent = `${currentCount} / ${maxSpots}`;
}

/**
 * Applies the effects of a newly built or leveled facility to the gameState.
 * @param {object} buildingDef - The facility's definition from BUILDINGS.
 * @param {number} level - The level of the facility.
 * @param {boolean} apply - True to add effects, False to remove effects.
 */
function applyBuildingEffects(buildingDef, level, apply) {
    if (!buildingDef.effects) return;

    for (const effectName in buildingDef.effects) {
        // Effects scale with level. Current implementation adds base amount per level.
        const baseValue = buildingDef.effects[effectName];
        const totalValue = baseValue * level; 
        
        if (effectName === 'storageCapacity') {
            // Increase Storage Capacity when a Warehouse is built or upgraded (apply = true).
            // Or decrease Storage Capacity when a Warehouse is demolished (apply = false).
            const adjustment = apply ? totalValue : -totalValue; // Determines whether to add the totalValue or subtract it.
            gameState.storageCapacity += adjustment;
            
            // Ensure capacity doesn't go below the initial base value defined in database.js
            if (gameState.storageCapacity < BASE_STORAGE_CAPACITY) {
                gameState.storageCapacity = BASE_STORAGE_CAPACITY; 
            }
        } else if (effectName === 'maxPopulation') {
            // Increase Population Capacity when a House is built or upgraded (apply = true).
            // Or decrease Population Capacity when a House is demolished (apply = false).
            const adjustment = apply ? totalValue : -totalValue; // Determines whether to add the totalValue or subtract it.
            gameState.maxPopulation += adjustment;
            
            // Ensure capacity doesn't go below the initial base value defined in database.js
            if (gameState.maxPopulation < BASE_POPULATION_CAPACITY) {
                gameState.maxPopulation = BASE_POPULATION_CAPACITY;
            }
        } else if (effectName === 'armyCapacity') {
            // Increase Army Capacity when a Barracks is built or upgraded (apply = true).
            // Or decrease Army Capacity when a Barracks is demolished (apply = false).
            const adjustment = apply ? totalValue : -totalValue; // Determines whether to add the totalValue or subtract it.
            gameState.armyCapacity += adjustment;
            
            // Ensure capacity doesn't go below the initial base value defined in database.js
            if (gameState.armyCapacity < BASE_ARMY_CAPACITY) {
                gameState.armyCapacity = BASE_ARMY_CAPACITY;
            }
        }
    }
}