// gameState.js
/**
 * Game state management: loading, saving, and resetting the game state.
 * Handles persistent storage, versioning, and game reset functionality.
 * Uses a fresh copy of the initial state to prevent unintended mutations.
 * Uses localStorage for persistence.
 * Tracks game version for save compatibility.
 * Includes functions to load, save, and reset the game state.
 * Ensures that the game state is always in a valid state after load or reset operations.
 */

const STORAGE_KEY = 'baseBuilderGameSave';
const CURRENT_GAME_VERSION = '1.0.2';

// 1. DEFINE THE INITIAL STATE CONSTANT
// Use a function to return a fresh copy to prevent unintended changes to the template
function getInitialGameState() {
    return {
        version: CURRENT_GAME_VERSION, // Track the game version for save compatibility

        gold: 1000, // Starts with 1000 Gold

        resources: {
            [RESOURCES.WOOD.name]: BASE_STORAGE_CAPACITY,   // Start with full Wood
            [RESOURCES.STONE.name]: BASE_STORAGE_CAPACITY,  // Start with full Stone
        },
        storageCapacity: BASE_STORAGE_CAPACITY,

        currentPopulation: 0,
        maxPopulation: BASE_POPULATION_CAPACITY,

        // The town has 2 main areas, one for the Town Hall, 
        // and another is a facility area for all other facilities.
        townHall: { 
            type: BUILDINGS.TOWN_HALL.id,
            level: 1, // Keep this line for consistency with facility objects
            id: 1
        },

        townHallLevel: 1,
        maxFacilities: BASE_TOWN_HALL_UPGRADE_TIER.maxFacilities,
        
        // The facility area, which excludes the Town Hall, starts empty.
        facilities: [],

        // Add the production pool timer to the game state
        productionPool: {},

        armyCapacity: 0,
        army: {}, // No troops at the start
    };
}

// 2. Initialize gameState using a fresh copy of the initial state
let gameState = getInitialGameState();

function loadGame() {
    const savedState = localStorage.getItem(STORAGE_KEY);
    
    // Default to the current initial state (in case loading fails)
    gameState = getInitialGameState(); 
    
    if (savedState) {
        try {
            const loadedState = JSON.parse(savedState);
            
            // A. Check if the saved state matches the current version
            if (loadedState.version === CURRENT_GAME_VERSION) {
                gameState = loadedState;
                addEvent("Game loaded successfully from local storage!", "text-primary");
            } else {
                // B. Version mismatch: Discard and start new game
                localStorage.removeItem(STORAGE_KEY);
                addEvent(`Old save detected (v${loadedState.version || 'unknown'}). Starting fresh game.`, "text-warning");
            }

        } catch (error) {
            // C. Corrupt JSON: Discard and start new game
            console.error("Error loading saved game state. Data was corrupt:", error);
            localStorage.removeItem(STORAGE_KEY);
            addEvent("Saved game data was corrupt and has been cleared. Starting new game.", "text-danger");
        }
    } else {
        addEvent("Starting new game.", "text-info");
    }
}

function saveGame() {
    // Add the current version to the saved state before saving
    gameState.version = CURRENT_GAME_VERSION;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
}

// 3. Reset Functions

/**
 * Executes the destructive game reset action. This is the core logic 
 * and should only be called after user confirmation and modal dismissal.
 */
function executeGameReset() { 
    // This function performs the actual, irreversible reset action.
    
    // A. Clear the saved state from local storage immediately
    localStorage.removeItem(STORAGE_KEY);

    // B. Reset the in-memory state to the default
    gameState = getInitialGameState(); 
    
    // C. Update the UI to reflect the new state immediately
    updateResourceUI();
    renderFacilities();
    updateTownHallUI();
    addEvent("Game successfully reset!", "text-danger");
}

/**
 * Function called when the user clicks the main "Reset" button.
 * It now uses the reusable modal function.
 */
window.resetGame = function() {
    showConfirmationModal({
        title: "🛑 Confirm Game Reset",
        body: '<p class="lead">Are you absolutely sure you want to reset the entire game?</p>' +
              '<p>This action <strong>cannot be undone</strong> and all your town\'s progress will be permanently lost.</p>',
        confirmText: "Yes, Reset Game",
        confirmClass: "btn-danger",
        onConfirm: executeGameReset, // Pass the function to be executed
        focusElementId: 'resetBtn'
    });
}