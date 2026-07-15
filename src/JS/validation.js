/**
 * Security and Form Validation Module
 * Gazole Block Digital Office Ecosystem
 */

const Validation = {
    /**
     * Sanitizes input to prevent XSS attacks.
     * Removes potentially dangerous tags and attributes.
     * @param {string} str - The string to sanitize.
     * @returns {string} The sanitized string.
     */
    sanitizeInput: function(str) {
        if (!str) return '';
        const temp = document.createElement('div');
        temp.textContent = str;
        return temp.innerHTML;
    },

    /**
     * Validates a form against HTML5 constraints and custom rules.
     * @param {HTMLFormElement} formElement - The form to validate.
     * @returns {Object} { isValid: boolean, data: Object }
     */
    validateForm: function(formElement) {
        let isValid = true;
        const data = {};

        // Basic HTML5 validation
        if (!formElement.checkValidity()) {
            formElement.reportValidity();
            return { isValid: false, data: null };
        }

        // Gather and sanitize data
        const formData = new FormData(formElement);
        for (let [key, value] of formData.entries()) {
            // Trim and sanitize strings
            if (typeof value === 'string') {
                value = this.sanitizeInput(value.trim());
            }
            data[key] = value;

            // Custom validations (e.g., specific regex) could be added here
            if (key === 'phone' && value && !/^[0-9]{10}$/.test(value)) {
                Utils.showToast("Invalid phone number format. Must be 10 digits.", "error");
                isValid = false;
            }
        }

        return { isValid, data };
    }
};
