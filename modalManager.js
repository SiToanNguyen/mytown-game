// modalManager.js
/**
 * Modal management: generic confirmation modals and focus handling.
 * Global object to hold the action to execute after the modal is confirmed and hidden.
 * This is critical for passing the callback function from the 'confirm' button
 * to the modal's 'hidden.bs.modal' event listener.
 */

const modalAction = {
    onConfirm: null, // Function to execute on confirm
    focusElementId: null // Element ID to focus after closing
};

/**
 * Helper function to safely hide the modal using Bootstrap's JS API.
 */
function hideConfirmationModal() {
    const modalElement = document.getElementById('confirmationModal'); 
    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
          const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
          if (modal) {
              modal.hide();
              return true;
          }
    }
    console.error("Bootstrap modal instance or library not found.");
    return false;
}

/**
 * Displays a generic confirmation modal and attaches temporary handlers.
 * * @param {object} options - Configuration object for the modal.
 * @param {string} options.title - The title text for the modal header.
 * @param {string} options.body - The HTML content for the modal body.
 * @param {string} options.confirmText - The text for the confirmation button.
 * @param {string} options.confirmClass - The class for the confirmation button (e.g., 'btn-danger').
 * @param {function} options.onConfirm - The callback function to execute if confirmed.
 * @param {string} options.focusElementId - The ID of the element to focus after the modal closes.
 */
function showConfirmationModal({ title, body, confirmText, confirmClass, onConfirm, focusElementId, showCancel = true }) {
    // 1. Get Elements
    const modalElement = document.getElementById('confirmationModal');
    if (!modalElement) {
        console.error("Confirmation modal HTML element is missing.");
        return;
    }

    const titleEl = modalElement.querySelector('.modal-title');
    const bodyEl = modalElement.querySelector('.modal-body');
    const btnConfirm = document.getElementById('modalConfirmBtn');
    const btnCancel = document.getElementById('modalCancelBtn');

    if (!titleEl || !bodyEl || !btnConfirm || !btnCancel) {
        console.error("Confirmation modal structure missing. Cannot show modal.");
        return;
    }
    
    // 2. Set Content
    titleEl.textContent = title;
    bodyEl.innerHTML = body;
    btnConfirm.textContent = confirmText;
    
    // Reset confirmation button class (removes old class, adds new one)
    btnConfirm.className = 'btn';
    btnConfirm.classList.add(confirmClass || 'btn-primary');

    // 3. Set new handler for CONFIRM
    btnConfirm.onclick = function() {
        // FIX: Explicit blur to prevent accessibility issues when closing
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
        
        // Store the action and focus element globally
        modalAction.onConfirm = onConfirm; 
        modalAction.focusElementId = focusElementId;
        
        hideConfirmationModal();
    };
    
    // 4. Handle CANCEL button:
    btnCancel.style.display = showCancel ? 'inline-block' : 'none'; // Hide the CANCEL button when the modal needs only 1 button
    btnCancel.onclick = function() {
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
        // The data-bs-dismiss="modal" attribute handles closing the modal.
    };
    
    // 5. Show Modal
    const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
    modal.show();
}

/**
 * Safely hides a modal and optionally restores focus to an element.
 * Use this helper for programmatic closure from inside a modal (e.g., confirmation button).
 * @param {string} modalId - The ID of the modal to hide.
 * @param {string} [focusElementId] - The ID of the element to focus after the modal closes (the button that opened it).
 */
function safeHideModal(modalId, focusElementId) {
    // Crucial step: Blur the currently focused element (the button) immediately to prevent the ARIA warning
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }

    const modalElement = document.getElementById(modalId);
    if (!modalElement) return;

    // Use Bootstrap's API to hide the modal. The global event listeners handle the rest of the focus management.
    const modal = bootstrap.Modal.getInstance(modalElement) || new bootstrap.Modal(modalElement);
    if (modal) modal.hide();
}


/**
 * Bootstrap Modal Event Listener Setup
 * This section attaches listeners to both modals to handle ARIA/Focus fixes for all closing methods (X, backdrop, or code).
 */
document.addEventListener('DOMContentLoaded', () => {
    // --- 1. Generic Confirmation Modal (#confirmationModal) Setup ---
    const confirmModalEl = document.getElementById('confirmationModal');
    if (confirmModalEl) {
        
        // This event fires *before* the modal is hidden (by 'X', backdrop, or code).
        confirmModalEl.addEventListener('hide.bs.modal', function () {
            // FIX: Blurring any active element prevents the ARIA-hidden accessibility warning.
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }
        });

        confirmModalEl.addEventListener('hidden.bs.modal', function () {
            // FIX 1: Manually ensure any lingering modal backdrop is removed.
            const backdrop = document.querySelector('.modal-backdrop');
            if (backdrop) {
                backdrop.remove();
            }
            
            // Check the global action. If present, execute it. (Only used for confirmationModal)
            if (modalAction.onConfirm) {
                modalAction.onConfirm();
                modalAction.onConfirm = null; // Clear the action immediately
            }
            
            // FIX 2: Restore focus after cleanup is fully complete.
            setTimeout(() => {
                if (modalAction.focusElementId) {
                    const elementToFocus = document.getElementById(modalAction.focusElementId);
                    if (elementToFocus) {
                        elementToFocus.focus();
                    }
                }
                modalAction.focusElementId = null; // Clear focus ID regardless
            }, 0);
        });
    }

    // --- 2. Train Troops Modal (#trainTroopsModal) Setup ---
    const trainModalEl = document.getElementById('trainTroopsModal');
    if (trainModalEl) {
        // Find the button that opens the modal, so we can restore focus to it after X/backdrop close
        const trainBtnEl = document.getElementById('trainTroopsBtn'); 

        // Listener for the hide event (X, Cancel, backdrop, or programmatic hide)
        trainModalEl.addEventListener('hide.bs.modal', function () {
            // FIX: Blurs active element before hiding, resolving the ARIA warning.
            if (document.activeElement && typeof document.activeElement.blur === 'function') {
                document.activeElement.blur();
            }
        });
        
        // Listener for the hidden event (after full hide)
        trainModalEl.addEventListener('hidden.bs.modal', function (e) {
            // Restore focus to the button that opened the modal for better UX.
            if (trainBtnEl) {
                setTimeout(() => {
                    trainBtnEl.focus();
                }, 0);
            }
        });
    }
});

// The previous definition of safeHideModal was fragmented and is now replaced by the robust definition above.