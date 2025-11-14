// tutorial.js
/**
 * Displays the game tutorial using the customized confirmation modal in modalManager.js.
 */

const TUTORIAL_CONTENT = `
    <p>This is a simple idle game, town building simulation. No SQL database, no login, no Internet connection required. Game progress is automatically saved in browser's storage.</p>
    <p>Building and upgrading are instant. Drag the cards (building, facilitiy) to change their positions.</p>
    <ul>
        <li>Produce construction materials (wood, stone, gold).</li>
        <li>Produce food ingredients (chicken, pork, beef, etc.).</li>
        <li>Kitchen will cook them into food.</li>
        <li>Houses will increase population capacity.</li>
        <li>People come to town naturally when housing is available.</li>
        <li>People consume food. If there is not enough food, some people will leave.</li>
        <li>Collect tax from the population.</li>
        <li>Produce weapons. Build army.</li>
        <li>Battle rules: lowest-priority troops take damage first, victory considtion is that at least 1 unit must survive.</li>
    </ul>    
    <p>Update the database.js file to change resources, facilities, cost, production, troops, battle rewards, etc.</p>
`;


/**
 * Displays the game tutorial using the generic confirmation modal.
 */
function showTutorial() {
    // showConfirmationModal is now flexible enough to handle this info display
    showConfirmationModal({
        title: '🌟 Game Tutorial',
        body: TUTORIAL_CONTENT,
        headerClass: 'bg-info text-white', // Use a friendly color for tutorials
        confirmText: 'OK',
        confirmClass: 'btn-success',
        onConfirm: () => { 
            // This function runs when the user clicks 'OK'
            console.log('Tutorial acknowledged.');
        },
        showCancel: false, // Only show one button for closing (the 'confirm' button)
        focusElementId: 'helpBtn' // Focus the Help button after closing
    });
}