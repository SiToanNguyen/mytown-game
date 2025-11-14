// eventLog.js
/**
 * Event log management: adding and displaying event messages.
 */

const eventLogEl = document.getElementById('eventLog');

/**
 * Adds a new event message to the log.
 * @param {string} message - The message to display.
 * @param {string} type - Bootstrap text color class (e.g., 'text-primary', 'text-success').
 */
function addEvent(message, type = 'text-secondary') {
    const li = document.createElement('li');
    // Prepend the time for better logging
    const time = new Date().toLocaleTimeString(); 
    li.className = `small ${type}`;
    li.innerHTML = `[${time}] ${message}`;
    
    // Add to the top of the list
    eventLogEl.prepend(li); 
    
    // Simple way to limit log size (optional)
    while (eventLogEl.children.length > 50) {
        eventLogEl.removeChild(eventLogEl.lastChild);
    }
}