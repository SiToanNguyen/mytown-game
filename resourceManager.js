// resourceManager.js
/**
 * Resource management: adding, deducting, and checking resources.
 * Handles resource addition with storage cap enforcement, cost deduction, and affordability checks.
 */

/**
 * Gets the current amount of a resource.
 */
function getResourceAmount(resourceName) {
    if (resourceName === RESOURCES.GOLD.name) {
        return gameState.gold;
    }
    return gameState.resources[resourceName] || 0;
}

/**
 * Checks if the player can afford a given cost object.
 * @param {object} cost - e.g., { "Gold": 50, "Wood": 10 }
 * @returns {boolean}
 */
function canAfford(cost) {
    for (const resourceName in cost) {
        const requiredAmount = cost[resourceName];
        if (requiredAmount > getResourceAmount(resourceName)) {
            return false;
        }
    }
    return true;
}

/**
 * Deducts the cost from the gameState.
 * @param {object} cost
 */
function deductCost(cost) {
    for (const resourceName in cost) {
        const deduction = cost[resourceName];
        if (resourceName === RESOURCES.GOLD.name) {
            gameState.gold -= deduction;
        } else {
            gameState.resources[resourceName] -= deduction;
        }
    }
}

/**
 * Adds a resource, enforcing the storage cap for capped resources.
 * This is the function that the game tick loop will primarily use.
 * @param {string} resourceName 
 * @param {number} amount 
 * @returns {boolean} True if any resources were lost due to storage being full.
 */
function addResource(resourceName, amount) {
    // Check the static resource definition
    const resourceDef = Object.values(RESOURCES).find(r => r.name === resourceName);
    
    // Safety check for unknown resources, though production should be valid
    if (!resourceDef) return false; 
    
    if (!resourceDef.isStorageResource) {
        // 1. GOLD (or any non-storage resource) - Unlimited
        gameState.gold += amount;
        return false; // Nothing lost
    } else {
        // 2. Capped Resource (WOOD, STONE, CHICKEN, EGG, etc.)
        const currentAmount = gameState.resources[resourceName] || 0;
        const potentialNewAmount = currentAmount + amount;
        
        // Calculate the actual amount that fits
        const actualAmountAdded = Math.min(
            amount, 
            gameState.storageCapacity - currentAmount // How much space is left
        );
        
        // Update the resource amount (will be capped by storageCapacity)
        // If currentAmount + amount > storageCapacity, the amount will be capped.
        const newAmount = Math.min(potentialNewAmount, gameState.storageCapacity);
        gameState.resources[resourceName] = newAmount;

        // Determine if any resource was lost
        const lostAmount = potentialNewAmount - newAmount;
        
        if (lostAmount > 0) {
            // Optional: Log the loss for player feedback
            // addEvent(`⚠️ Storage full! Lost ${lostAmount.toFixed(0)} ${resourceName}.`, "text-danger"); // Disabled because it floods the event log
            return true; // Resources were lost
        }
        
        return false; // No resources lost
    }
}