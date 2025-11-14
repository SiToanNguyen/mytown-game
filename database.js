// database.js

/**
 * Fine-tune and rebalance the game here:
 * Define resources, buildings, and troops.
 * Adjust cost and production.
 * Adjust population and storage limits.
 */

/**
 * Define all the resources.
 * 'name' is the resource name displayed on the UI.
 * 'icon' uses an appropriate emoji.
 * 'isStorageResource' indicates if the resource is capped by storage capacity.
 */
const RESOURCES = {
    // Currency (tracked as gameState.gold)
    GOLD: { name: "Gold", icon: "💰", isStorageResource: false }, 
    
    // Storage Resources (tracked in gameState.resources, capped by gameState.storageCapacity)
    WOOD: { name: "Wood", icon: "🪵", isStorageResource: true },
    STONE: { name: "Stone", icon: "🪨", isStorageResource: true },
    CHICKEN: { name: "Chicken", icon: "🐔", isStorageResource: true },
    EGG: { name: "Egg", icon: "🥚", isStorageResource: true },
    MILK: { name: "Milk", icon: "🥛", isStorageResource: true },
    BEEF: { name: "Beef", icon: "🥩", isStorageResource: true },
    WHEAT: { name: "Wheat", icon: "🌾", isStorageResource: true },
    BREAD: { name: "Bread", icon: "🥖", isStorageResource: true },
    PORK: { name: "Pork", icon: "🍖", isStorageResource: true }, 
    APPLE: { name: "Apple", icon: "🍎", isStorageResource: true },
    FOOD: { name: "Food", icon: "🍽️", isStorageResource: true },
    IRON: { name: "Iron", icon: "🪨", isStorageResource: true }, // There is no emoji for iron.
    BOW: { name: "Bow", icon: "🏹", isStorageResource: true },
    SWORD: { name: "Sword", icon: "⚔️", isStorageResource: true },
    // Add more resources as needed
    // Current problem: there are not enough emojis; if images are required, the game's size will become much larger.
};

const MAX_TOWN_HALL_LEVEL = 100; // max level for Town Hall

const BASE_TOWN_HALL_UPGRADE_TIER = { 
    // The cost to upgrade to the next level
    cost: { 
        [RESOURCES.WOOD.name]: 50, 
        [RESOURCES.STONE.name]: 50, 
        [RESOURCES.GOLD.name]: 5
    },
    maxFacilities: 5 // +X to maxFacilities for each Town Hall level
};

const BASE_STORAGE_CAPACITY = 200; // +X to storage capacity at game start and per Warehouse level

const BASE_POPULATION_CAPACITY = 10; // +X to population capacity at game start and per House level
const POPULATION_GROWTH_RATE = 2; // +1 new person every X seconds
const FOOD_CONSUMPTION_RATE = 30; // every X seconds, each person consumes 1 Food
// Population loss rate = current population - current food. If <= 0, no population is lost.
// For example: if you have 20 people and 15 food, you lose 5 people when they need to eat food.

const TAX_INTERVAL = 30; // +1 Gold for each person every X seconds

const BASE_ARMY_CAPACITY = 100; // +X to army capacity at game start and per Barracks level

/**
 * Defines all the buildings/facilities
 * 'id' is used for internal tracking.
 * 'name' is the display name on the UI.
 * 'icon' is an emoji for the card title.
 * 'cost' is the resource required to build or upgrade it.
 * 'production' defines how many seconds it takes to produce one unit of each resource. Facilities may produce no or multiple resources.
 * 'consumption' defines the resources required to produce (if any).
 * 'metadata' defines presentation details like card style.
 * 'effects' define any immediate effects upon facility construction.
 * 'description' provides a custom description for the facility, overriding default generation.
 */
const BUILDINGS = {
    TOWN_HALL: {
        id: "TOWN_HALL",
        name: "Town Hall",
        icon: "🏢",
        cost: { [RESOURCES.GOLD.name]: 0 }, // Base cost (only used for display consistency)
        production: {},
        consumption: {},
        metadata: { cardClass: 'bg-info text-white' },
    },
    LUMBERJACK: {
        id: "LUMBERJACK",
        name: "Lumberjack Hut",
        icon: "🌲",
        cost: { [RESOURCES.WOOD.name]: 10, [RESOURCES.STONE.name]: 5 },
        production: { 
            [RESOURCES.WOOD.name]: 2 // +1 Wood every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-success text-white' }, 
    },
    STONE_MASON: {
        id: "STONE_MASON",
        name: "Stone Mason",
        icon: "⛏️",
        cost: { [RESOURCES.WOOD.name]: 15, [RESOURCES.STONE.name]: 5 },
        production: { 
            [RESOURCES.STONE.name]: 3 // +1 Stone every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-secondary text-white' }, 
    },
    GOLD_MINE: {
        id: "GOLD_MINE",
        name: "Gold Mine",
        icon: "💰",
        cost: { [RESOURCES.WOOD.name]: 50, [RESOURCES.STONE.name]: 50 },
        production: { 
            [RESOURCES.GOLD.name]: 5 // +1 Gold every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-warning text-dark' }, 
    },
    WAREHOUSE: {
        id: "WAREHOUSE",
        name: "Warehouse",
        icon: "📦",
        cost: { [RESOURCES.WOOD.name]: 30, [RESOURCES.STONE.name]: 10 },
        production: {}, // Empty production object for non-producer facility
        consumption: {},
        metadata: { cardClass: 'bg-light text-dark border' },
        
        // Effects applied once upon building
        effects: {
            storageCapacity: BASE_STORAGE_CAPACITY // +X to storage capacity
        }
    },
    HOUSE: {
        id: "HOUSE",
        name: "House",
        icon: "🏠",
        cost: { [RESOURCES.WOOD.name]: 10, [RESOURCES.STONE.name]: 5 },
        production: {},
        consumption: {},
        metadata: { cardClass: 'bg-purple-200 text-dark border-purple-400' },

        // Effects applied once upon building
        effects: {
            maxPopulation: BASE_POPULATION_CAPACITY // +X to population capacity
        }
    },
    CHICKEN_COOP: {
        id: "CHICKEN_COOP",
        name: "Chicken Coop",
        icon: "🐓",
        cost: { [RESOURCES.WOOD.name]: 20, [RESOURCES.STONE.name]: 10 },
        
        // Produces two different resources simultaneously
        production: { 
            [RESOURCES.CHICKEN.name]: 10,   // +1 Chicken every X seconds
            [RESOURCES.EGG.name]: 4         // +1 Egg every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-danger text-white' }, 
    },
    CATTLE_RANCH: {
        id: "CATTLE_RANCH",
        name: "Cattle Ranch",
        icon: "🐄",
        cost: { [RESOURCES.WOOD.name]: 40, [RESOURCES.STONE.name]: 20, [RESOURCES.GOLD.name]: 5 },
        
        // Produces two different resources simultaneously
        production: { 
            [RESOURCES.MILK.name]: 6,   // +1 Milk every X seconds
            [RESOURCES.BEEF.name]: 15,  // +1 Beef every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-info-subtle text-dark' }, 
    },
    WHEAT_FARM: {
        id: "WHEAT_FARM",
        name: "Wheat Farm",
        icon: "🌾",
        cost: { [RESOURCES.WOOD.name]: 20, [RESOURCES.STONE.name]: 15 },
        production: { 
            [RESOURCES.WHEAT.name]: 5 // +1 Wheat every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-success-subtle text-dark' }, 
    },
    BAKERY: {
        id: "BAKERY",
        name: "Bakery",
        icon: "🥖",
        cost: { [RESOURCES.WOOD.name]: 30, [RESOURCES.STONE.name]: 25, [RESOURCES.GOLD.name]: 5 },
        production: { 
            [RESOURCES.BREAD.name]: 8 // +1 Bread every X seconds
        },
        consumption: {
            [RESOURCES.WHEAT.name]: 1 // -X Wheat to produce 1 Bread
        },
        metadata: { cardClass: 'bg-primary text-white' }, 
    },
    PIGGERY: {
        id: "PIGGERY",
        name: "Piggery",
        icon: "🐷",
        cost: { [RESOURCES.WOOD.name]: 60, [RESOURCES.STONE.name]: 30, [RESOURCES.GOLD.name]: 10 },
        production: { 
            [RESOURCES.PORK.name]: 12 // +1 Pork every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-pink-400 text-dark' },
    },
    ORCHARD: {
        id: "ORCHARD",
        name: "Orchard",
        icon: "🍏",
        cost: { [RESOURCES.WOOD.name]: 35, [RESOURCES.STONE.name]: 10 },
        production: { 
            [RESOURCES.APPLE.name]: 4 // +1 Apple every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-lime-300 text-dark' },
    },
    KITCHEN: {
        id: "KITCHEN",
        name: "Kitchen",
        icon: "🍳",
        cost: { [RESOURCES.WOOD.name]: 50, [RESOURCES.STONE.name]: 30, [RESOURCES.GOLD.name]: 20 },
        
        // Production keys are unique recipe IDs linked to consumption, all producing 'Food'
        production: {
            [RESOURCES.FOOD.name + '_BREAD']: 5,    // 5 seconds to produce Bread-based Food
            [RESOURCES.FOOD.name + '_BEEF']: 15,    // 15 seconds to produce Beef-based Food
            [RESOURCES.FOOD.name + '_PORK']: 10,    // 10 seconds to produce Pork-based Food
            [RESOURCES.FOOD.name + '_CHICKEN']: 10, // 10 seconds to produce Chicken-based Food
            [RESOURCES.FOOD.name + '_APPLE']: 8,    // 8 seconds to produce Apple-based Food
            [RESOURCES.FOOD.name + '_EGG']: 4,      // 4 seconds to produce Egg-based Food
            [RESOURCES.FOOD.name + '_MILK']: 6,     // 6 seconds to produce Milk-based Food
        },
        consumption: {
            // Recipe Definitions (1 Input -> X Food)
            [RESOURCES.FOOD.name + '_BREAD']: { consumed: RESOURCES.BREAD.name, amount: 1, produced: 3 },
            [RESOURCES.FOOD.name + '_BEEF']: { consumed: RESOURCES.BEEF.name, amount: 1, produced: 3 },
            [RESOURCES.FOOD.name + '_PORK']: { consumed: RESOURCES.PORK.name, amount: 1, produced: 2 },
            [RESOURCES.FOOD.name + '_CHICKEN']: { consumed: RESOURCES.CHICKEN.name, amount: 1, produced: 2 },
            [RESOURCES.FOOD.name + '_APPLE']: { consumed: RESOURCES.APPLE.name, amount: 1, produced: 1 },
            [RESOURCES.FOOD.name + '_EGG']: { consumed: RESOURCES.EGG.name, amount: 1, produced: 1 },
            [RESOURCES.FOOD.name + '_MILK']: { consumed: RESOURCES.MILK.name, amount: 1, produced: 1 },
        },
        metadata: { cardClass: 'bg-primary-subtle text-dark' },
        description: "Consumes various ingredients to produce Food.",
    },
    IRON_MINE: {
        id: "IRON_MINE",
        name: "Iron Mine",
        icon: "🪨",
        cost: { [RESOURCES.WOOD.name]: 70, [RESOURCES.STONE.name]: 70, [RESOURCES.GOLD.name]: 10 },
        production: { 
            [RESOURCES.IRON.name]: 6 // +1 Iron every X seconds
        },
        consumption: {},
        metadata: { cardClass: 'bg-gray-700 text-dark' },
    },
    BOWYER: {
        id: "BOWYER",
        name: "Bowyer's Workshop",
        icon: "🏹",
        cost: {
            [RESOURCES.WOOD.name]: 40,
            [RESOURCES.STONE.name]: 20,
            [RESOURCES.GOLD.name]: 5
        },
        production: {
            [RESOURCES.BOW.name]: 10 // +1 Bow every X seconds
        },
        consumption: {
            [RESOURCES.WOOD.name]: 2 // -X Wood to make 1 Bow
        },
        metadata: { cardClass: 'bg-green-600 text-dark' },
    },
    BLACKSMITH: {
        id: "BLACKSMITH",
        name: "Blacksmith",
        icon: "⚔️",
        cost: {
            [RESOURCES.WOOD.name]: 100,
            [RESOURCES.STONE.name]: 50,
            [RESOURCES.GOLD.name]: 20
        },
        production: {
            [RESOURCES.SWORD.name]: 15 // +1 Sword every X seconds
        },
        consumption: {
            [RESOURCES.IRON.name]: 1 // -X Iron to make 1 Sword
        },
        metadata: { cardClass: 'bg-indigo-700 text-dark' },
    },
    BARRACKS: {
        id: "BARRACKS",
        name: "Barracks",
        icon: "🛡️",
        cost: {
            [RESOURCES.WOOD.name]: 150,
            [RESOURCES.STONE.name]: 100,
            [RESOURCES.GOLD.name]: 30
        },
        production: {}, // No automatic production
        consumption: {}, // No automatic consumption
        metadata: { cardClass: 'bg-red-700 text-dark' },
        
        // Effects applied once upon building
        effects: {
            armyCapacity: BASE_ARMY_CAPACITY // +X to army capacity
        },
    },
    // Add more buildings as needed
};

/**
 * Define all the troops.
 * 'id' is used for internal tracking.
 * 'name' is the display name on the UI.
 * 'HP' is health, how much damage the unit can take.
 * 'DMG' is how much damage the unit can deal.
 * 'priority' determines who will get hit first. For example, when being attacked, damage will be distributed to all priority-1 units first, then to priority-2 units, and so on.
 * 'cost' is the resources required to train the troop in Barracks.
 */
const TROOPS = {
    SWORDMAN: {
        id: "SWORDMAN",
        name: "Swordman",
        icon: "⚔️",
        HP: 20, 
        DMG: 10, 
        priority: 1,
        cost: {
            [RESOURCES.SWORD.name]: 1,
            [RESOURCES.GOLD.name]: 10,
        }
    },
    BOWMAN: {
        id: "BOWMAN",
        name: "Bowman",
        icon: "🏹",
        HP: 10, 
        DMG: 20, 
        priority: 2,
        cost: {
            [RESOURCES.BOW.name]: 1,
            [RESOURCES.GOLD.name]: 10,
        }
    },
}

/**
 * Battle rewards configuration
 * There is only logic to reward gold for now.
 */
const BATTLE_REWARDS = {
    goldPerKill: 20,
};


// Exporting the constants
// Attempt to convert CommonJS to ES6 module. Work in progress.
if (typeof module !== 'undefined' && module.exports) {
    console.log("Exporting database.js constants using CommonJS module.exports");
    module.exports = { 
        RESOURCES, 
        BUILDINGS, 
        TROOPS,
        MAX_TOWN_HALL_LEVEL, 
        BASE_TOWN_HALL_UPGRADE_TIER, 
        BASE_STORAGE_CAPACITY,
        BASE_POPULATION_CAPACITY,
        POPULATION_GROWTH_RATE,
        FOOD_CONSUMPTION_RATE,
        TAX_INTERVAL,
        BASE_ARMY_CAPACITY,
        BATTLE_REWARDS,
    };
}