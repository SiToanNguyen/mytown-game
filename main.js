// main.js
/**
 * Main game loop and initialization.
 * Handles the core game tick, UI updates, and initialization logic.
 * Sets up the game loop to run every second.
 */

// --- DOM ELEMENTS ---
const moneyDisplay = document.getElementById('moneyDisplay'); 
const resourcesListEl = document.getElementById('resourcesList');
const facilityDropdownEl = document.getElementById('facilityDropdown');
const facilityAreaEl = document.getElementById('facilityArea');

/**
 * Processes production for a single facility instance for one tick.
 * Handles the level-scaled consumption and the full-cost-or-skip rule.
 * * NOTE: This function RELIES on the presence of:
 * - getResourceAmount(resourceName)
 * - canAfford(cost)
 * - deductCost(cost)
 * - addResource(resourceName, amount)
 * All of which should be loaded from resourceManager.js
 * * @param {object} facility The facility instance (from gameState.facilities).
 */
function processFacilityProduction(facility) {
    const facilityDefinition = BUILDINGS[facility.type];
    
    // 1. Skip if not a producer or Town Hall
    if (!facilityDefinition.production || Object.keys(facilityDefinition.production).length === 0) {
        return;
    }
    
    const level = facility.level || 1; 
    const amountToProcess = level; // Base amount scales directly with level

    // Initialize production pool for this specific facility if needed
    if (!facility.productionPool) {
        facility.productionPool = {};
    }

    // 2. Iterate over all production cycles this single facility manages
    // producedResourceKey might be "Wood" (simple) or "Food_BEEF" (recipe)
    for (const producedResourceKey in facilityDefinition.production) {
        const timeToProduce = facilityDefinition.production[producedResourceKey];

        // Ensure pool timer is initialized
        if (typeof facility.productionPool[producedResourceKey] === 'undefined') {
            facility.productionPool[producedResourceKey] = timeToProduce;
        }

        // 3. Timer Logic: Advance the timer by 1
        facility.productionPool[producedResourceKey] -= 1;
        
        // Check if production is complete
        if (facility.productionPool[producedResourceKey] <= 0) {
            
            let shouldProduce = true;
            let requiredCost = {}; 
            let finalProducedResourceName = producedResourceKey;
            let finalProducedAmount = amountToProcess; // Defaults to level (e.g., Lvl 3 Woodcutter -> 3 Wood)
            
            const consumptionDefinition = facilityDefinition.consumption;

            // --- 4a. CALCULATE PRODUCTION & CONSUMPTION AMOUNTS (Handles simple and complex consumption) ---
            if (consumptionDefinition && Object.keys(consumptionDefinition).length > 0) {
                
                // --- SPECIAL CASE: KITCHEN (or any facility using a recipe object) ---
                const recipeDetails = consumptionDefinition[producedResourceKey];
                
                if (recipeDetails && typeof recipeDetails === 'object' && recipeDetails.consumed) {
                    // SCENARIO A: COMPLEX RECIPE STRUCTURE (Kitchen)
                    finalProducedAmount = recipeDetails.produced * amountToProcess;
                    
                    // The actual produced resource is the base name (e.g., "Food", not "Food_BEEF")
                    if (finalProducedResourceName.includes('_')) {
                        finalProducedResourceName = finalProducedResourceName.split('_')[0]; 
                    }
                    
                    // Calculate the required consumption for the recipe
                    requiredCost[recipeDetails.consumed] = recipeDetails.amount * amountToProcess;
                    
                } else {
                    // SCENARIO B: SIMPLE CONSUMPTION (e.g., Bakery: { "Wheat": 1 })
                    // This handles the new simplified Bakery structure and other 1:1 facilities.
                    for (const ingredient in consumptionDefinition) {
                        // The ingredient is the key (e.g., "Wheat"), and the value is the base amount (e.g., 1)
                        requiredCost[ingredient] = consumptionDefinition[ingredient] * amountToProcess;
                        
                        // Production amount remains the default (amountToProcess, which is level),
                        // and the output resource name is the production key (e.g., "Bread").
                    }
                }
            }
            
            // --- 4b. CAPACITY CHECK (Primary gate: Check ALL storage resource producers) ---
            // Convert finalProducedResourceName to UPPERCASE for correct lookup in RESOURCES object.
            const resourceKey = finalProducedResourceName.toUpperCase();
            const resourceDef = RESOURCES[resourceKey];
            
            // Only proceed with the capacity check if a definition is found AND it's a storage resource
            if (resourceDef && resourceDef.isStorageResource) {
                const currentAmount = getResourceAmount(finalProducedResourceName); 
                const capacity = gameState.storageCapacity;
                
                if (currentAmount + finalProducedAmount > capacity) {
                    // If storage is full, we must stop production AND consumption
                    shouldProduce = false;
                }
            }
            
            // --- 4c. AFFORDABILITY CHECK & DEDUCTION (Secondary gate: ONLY if capacity is OK) ---
            // The logic relies on shouldProduce being true from the capacity check to proceed.
            if (shouldProduce && Object.keys(requiredCost).length > 0) {
                if (canAfford(requiredCost)) {
                    // AFFORDED: Deduct the required cost
                    deductCost(requiredCost);

                    // *** LOGGING: DEDUCTION ***
                    const costString = Object.entries(requiredCost).map(([name, amount]) => `${amount} ${name}`).join(' and ');
                } else {
                    // SKIPPED: Cannot afford the full cost.
                    shouldProduce = false;
                }
            }
            
            // --- 5. PRODUCTION STEP (Only runs if all previous checks passed, i.e., shouldProduce is still true) ---
            if (shouldProduce) {
                // Add the resource using the calculated name and amount 
                addResource(finalProducedResourceName, finalProducedAmount);

            }
            
            // 6. Reset the facility's pool timer to the full time
            // This is essential to prevent the facility from constantly trying to produce next tick.
            facility.productionPool[producedResourceKey] += timeToProduce;
        }
    }
}

// --- MAIN GAME LOOP ---
function gameTick() {
    let shouldUpdateUI = false;

    // Iterate over all facilities and process their individual production and consumption
    gameState.facilities.forEach(facility => {
        // We assume processFacilityProduction handles resource changes and updates necessary flags/events
        processFacilityProduction(facility); 
        shouldUpdateUI = true; // Since the production pools/timers change every tick, we should always update the UI minimally
    });

    // Process population growth and food consumption
    // This function handles internal timers for POPULATION_GROWTH_RATE and FOOD_CONSUMPTION_RATE.
    processPopulationGrowthAndConsumption();
    // Population processing may consume food, so we need to update the resource UI.
    shouldUpdateUI = true; 
    
    // --- NEW: Tax Collection Timer ---
    taxTimer -= 1;
    if (taxTimer <= 0) {
        collectTaxes();
        // Since collectTaxes changes Gold, we must update the UI.
        shouldUpdateUI = true; 
    }
    
    // UI Update and Save
    if (shouldUpdateUI) {
        updateResourceUI();
    }
    
    saveGame(); 
}

// --- GAME INITIALIZATION ---

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial UI setup
    loadGame(); 
    updateTownHallUI(); // Update Town Hall panel
    updateResourceUI();
    updatePopulationUI(); // Ensure population UI is updated at start
    
    // Calls the function now defined in builder.js
    populateBuildDropdown(); 
    
    // Calls the function now defined in builder.js
    renderFacilities(); 
    
    // 2. Add button event listeners
    document.getElementById('saveBtn').addEventListener('click', saveGame);
    document.getElementById('resetBtn').addEventListener('click', resetGame);
    
    // 3. Start the game loop (later)
    setInterval(gameTick, 1000); 
});
