// population.js
/**
 * Population management: growth, consumption, and UI updates.
 * Handles population growth, food consumption, and related UI updates.
 */

// --- UI RENDERING ---

/**
 * Updates the Population display panel.
 */
function updatePopulationUI() {
    const populationEl = document.getElementById('currentPopulationDisplay');
    const maxPopulationEl = document.getElementById('maxPopulationDisplay');

    if (populationEl) {
        populationEl.textContent = gameState.currentPopulation;
        
        // Highlight current population if it equals max population
        if (gameState.currentPopulation >= gameState.maxPopulation && gameState.maxPopulation > 0) {
            populationEl.classList.add('text-danger', 'fw-bolder');
        } else {
            populationEl.classList.remove('text-danger', 'fw-bolder');
        }
    }
    if (maxPopulationEl) {
        maxPopulationEl.textContent = gameState.maxPopulation;
    }
}

// --- CORE POPULATION MANAGEMENT ---

/**
 * Executes a single tick of population growth and resource consumption.
 */
function processPopulationGrowthAndConsumption() {
    // 1. Recalculate max population (in case any facilities were built/leveled up this tick)
    // NOTE: updateMaxPopulation is assumed to be defined externally (e.g., in townHall.js)
    if (typeof updateMaxPopulation === 'function') {
        updateMaxPopulation();
    }


    // --- 2. FOOD CONSUMPTION AND POPULATION LOSS ---
    gameState.foodConsumptionTimer -= 1;

    if (gameState.foodConsumptionTimer <= 0) {
        
        const foodNeeded = gameState.currentPopulation; // 1 Food per person
        const currentFood = getResourceAmount(RESOURCES.FOOD.name);
        
        const foodDeducted = Math.min(foodNeeded, currentFood);
        
        // Calculate the food shortfall
        const foodShortfall = foodNeeded - foodDeducted;
        
        // --- NEW POPULATION LOSS LOGIC ---
        // Population loss equals the food shortfall (if positive).
        const populationLoss = foodShortfall;
        
        // 2a. Apply Consumption: Deduct the food that was available
        if (foodDeducted > 0) {
            deductCost({ [RESOURCES.FOOD.name]: foodDeducted });
        }
        
        // 2b. Apply Population Loss (if any)
        if (populationLoss > 0) {
            // Apply loss and ensure population does not go below zero
            gameState.currentPopulation = Math.max(0, gameState.currentPopulation - populationLoss);
            
            if (foodDeducted > 0) {
                // Partially fed, but still lost people due to shortfall
                addEvent(`⚠️ <strong>STARVATION SHORTFALL</strong>! Needed: ${foodNeeded} Food. Available: ${foodDeducted}. <strong>Lost ${populationLoss} person(s)</strong>.`);
            } else {
                // Completely unfed (foodDeducted is 0)
                addEvent(`💀 <strong>CATASTROPHIC STARVATION</strong>! No Food available. <strong>Lost ${populationLoss} person(s)</strong>.`);
            }
            
        } else if (foodNeeded > 0) {
            // Fully fed (only log if there was a population to feed)
            addEvent(`🍽️ ${gameState.currentPopulation} people consumed ${foodNeeded} Food.`);
        }
        
        // Reset timer
        gameState.foodConsumptionTimer = FOOD_CONSUMPTION_RATE;
    }


    // --- 3. POPULATION GROWTH (Natural Influx: 1 person every X ticks) ---
    gameState.populationGrowthTimer -= 1;
    
    if (gameState.populationGrowthTimer <= 0) {
        const { currentPopulation, maxPopulation } = gameState;
        
        // Growth only happens if there is housing capacity and population is not already 0
        if (currentPopulation < maxPopulation) {
            
            const peopleToRecruit = 1; 
            
            // Increase population 
            gameState.currentPopulation = Math.min(maxPopulation, gameState.currentPopulation + peopleToRecruit);
            
            //addEvent(`🏠 <strong>IMMIGRATION</strong>! Gained ${peopleToRecruit} person, filling available housing space.`); // Disabled because it floods the event log
        } else if (currentPopulation >= maxPopulation) {
            // Log capacity message only if population is positive
            if (currentPopulation > 0) {
               //addEvent(`🏠 <strong>HOUSING NEEDED</strong>! Max population reached (${maxPopulation}).`); // Disabled because it floods the event log
            }
        }
        
        // Reset timer regardless of success
        gameState.populationGrowthTimer = POPULATION_GROWTH_RATE;
    }

    // Always update UI after changes
    updatePopulationUI();
}