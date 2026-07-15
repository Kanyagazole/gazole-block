/**
 * Global Utilities
 * Gazole Block Digital Office Ecosystem
 */

const Utils = {
    /**
     * Shows a Bootstrap Toast notification.
     * @param {string} message - The message to display.
     * @param {string} type - 'success', 'error', 'warning', 'info'.
     */
    showToast: function(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        let bgClass = 'bg-primary';
        let icon = 'info';

        switch(type) {
            case 'success': bgClass = 'bg-success'; icon = 'check_circle'; break;
            case 'error': bgClass = 'bg-danger'; icon = 'error'; break;
            case 'warning': bgClass = 'bg-warning text-dark'; icon = 'warning'; break;
        }

        const toastId = 'toast-' + Date.now();
        const toastHTML = `
            <div id="${toastId}" class="toast align-items-center text-white ${bgClass} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body d-flex align-items-center">
                        <span class="material-icons me-2">${icon}</span>
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', toastHTML);
        const toastEl = document.getElementById(toastId);
        const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
        toast.show();

        // Cleanup DOM after hiding
        toastEl.addEventListener('hidden.bs.toast', () => {
            toastEl.remove();
        });
    },

    /**
     * Toggles a loading state on a button.
     * @param {HTMLButtonElement} button - The button element.
     * @param {boolean} isLoading - True to show spinner, false to restore.
     * @param {string} originalText - The original text to restore.
     */
    setButtonLoading: function(button, isLoading, originalText) {
        if (isLoading) {
            button.disabled = true;
            button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Loading...`;
        } else {
            button.disabled = false;
            button.innerHTML = originalText;
        }
    }
};
