// tax.js
/**
 * Tax management: periodic tax collection based on population.
 */

// --- GAME TIMERS ---
// Initialize the tax timer using the constant from database.js
let taxTimer = TAX_INTERVAL;

/**
 * Calculates and adds tax (Gold) based on current population.
 */
function collectTaxes() {
    // Collects 1 Gold per person. This amount is simple and can be changed here.
    const taxPerPerson = 1; 
    const currentPop = gameState.currentPopulation;
    const totalTax = currentPop * taxPerPerson;

    if (totalTax > 0) {
        // Use addResource (from resourceManager.js) to add the collected gold
        addResource(RESOURCES.GOLD.name, totalTax); 
        addEvent(`💰 Tax collected! ${currentPop} people paid ${totalTax} Gold.`);
    }
    
    // Reset the timer to the full interval
    taxTimer = TAX_INTERVAL;
}
