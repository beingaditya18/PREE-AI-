/**
 * PREE AI - Authentication Form Validation
 * Client-side validation for login and signup forms
 * 
 * Requirements: 5.7, 17.1, 17.2, 17.3
 */

const AuthValidation = {
    /**
     * Validate email format
     * @param {string} email - Email to validate
     * @returns {object} - { valid: boolean, message: string }
     */
    validateEmail(email) {
        if (!email || email.trim() === '') {
            return { valid: false, message: 'Email is required' };
        }
        
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return { valid: false, message: 'Please enter a valid email address' };
        }
        
        return { valid: true, message: '' };
    },

    /**
     * Validate password strength
     * Requirements: 17.2 - Password strength validation
     * @param {string} password - Password to validate
     * @returns {object} - { valid: boolean, strength: number, message: string }
     */
    validatePassword(password) {
        if (!password || password.trim() === '') {
            return { valid: false, strength: 0, message: 'Password is required' };
        }
        
        const minLength = 8;
        if (password.length < minLength) {
            return { 
                valid: false, 
                strength: 0, 
                message: `Password must be at least ${minLength} characters` 
            };
        }

        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        let strength = 0;
        if (hasUpperCase) strength++;
        if (hasLowerCase) strength++;
        if (hasNumbers) strength++;
        if (hasSpecialChar) strength++;

        let message = '';
        if (strength === 4) {
            message = 'Strong password';
        } else if (strength >= 3) {
            message = 'Good password';
        } else if (strength >= 2) {
            message = 'Weak password - add uppercase, numbers, and special characters';
        } else {
            message = 'Very weak password - add uppercase, lowercase, numbers, and special characters';
        }

        return { 
            valid: strength >= 3, 
            strength, 
            message 
        };
    },

    /**
     * Validate required field
     * Requirements: 17.3 - Required field validation
     * @param {string} value - Value to validate
     * @param {string} fieldName - Name of the field for error message
     * @returns {object} - { valid: boolean, message: string }
     */
    validateRequired(value, fieldName = 'This field') {
        if (!value || value.trim() === '') {
            return { valid: false, message: `${fieldName} is required` };
        }
        return { valid: true, message: '' };
    },

    /**
     * Validate name field
     * @param {string} name - Name to validate
     * @returns {object} - { valid: boolean, message: string }
     */
    validateName(name) {
        if (!name || name.trim() === '') {
            return { valid: false, message: 'Name is required' };
        }
        
        if (name.trim().length < 2) {
            return { valid: false, message: 'Name must be at least 2 characters' };
        }
        
        if (name.trim().length > 100) {
            return { valid: false, message: 'Name must be less than 100 characters' };
        }
        
        return { valid: true, message: '' };
    },

    /**
     * Show inline error message for a field
     * Requirements: 5.7 - Display inline error messages
     * @param {HTMLElement} field - Input field element
     * @param {string} message - Error message to display
     */
    showFieldError(field, message) {
        if (!field) return;
        
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        
        // Find or create feedback element
        let feedback = field.parentElement.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = field.nextElementSibling;
            while (feedback && !feedback.classList.contains('invalid-feedback')) {
                feedback = feedback.nextElementSibling;
            }
        }
        
        if (feedback && feedback.classList.contains('invalid-feedback')) {
            feedback.textContent = message;
            feedback.style.display = 'block';
        }
    },

    /**
     * Clear error message for a field
     * @param {HTMLElement} field - Input field element
     */
    clearFieldError(field) {
        if (!field) return;
        
        field.classList.remove('is-invalid');
        field.classList.remove('is-valid');
        
        // Find feedback element
        let feedback = field.parentElement.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = field.nextElementSibling;
            while (feedback && !feedback.classList.contains('invalid-feedback')) {
                feedback = feedback.nextElementSibling;
            }
        }
        
        if (feedback && feedback.classList.contains('invalid-feedback')) {
            feedback.style.display = 'none';
        }
    },

    /**
     * Mark field as valid
     * @param {HTMLElement} field - Input field element
     */
    markFieldValid(field) {
        if (!field) return;
        
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        
        // Hide feedback
        let feedback = field.parentElement.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = field.nextElementSibling;
            while (feedback && !feedback.classList.contains('invalid-feedback')) {
                feedback = feedback.nextElementSibling;
            }
        }
        
        if (feedback && feedback.classList.contains('invalid-feedback')) {
            feedback.style.display = 'none';
        }
    },

    /**
     * Validate login form
     * @param {object} formData - { email, password }
     * @returns {object} - { valid: boolean, errors: object }
     */
    validateLoginForm(formData) {
        const errors = {};
        let valid = true;

        // Validate email
        const emailValidation = this.validateEmail(formData.email);
        if (!emailValidation.valid) {
            errors.email = emailValidation.message;
            valid = false;
        }

        // Validate password
        const passwordValidation = this.validateRequired(formData.password, 'Password');
        if (!passwordValidation.valid) {
            errors.password = passwordValidation.message;
            valid = false;
        }

        return { valid, errors };
    },

    /**
     * Validate signup form
     * @param {object} formData - { name, email, password, role, agreeTerms }
     * @returns {object} - { valid: boolean, errors: object }
     */
    validateSignupForm(formData) {
        const errors = {};
        let valid = true;

        // Validate name
        const nameValidation = this.validateName(formData.name);
        if (!nameValidation.valid) {
            errors.name = nameValidation.message;
            valid = false;
        }

        // Validate email
        const emailValidation = this.validateEmail(formData.email);
        if (!emailValidation.valid) {
            errors.email = emailValidation.message;
            valid = false;
        }

        // Validate password
        const passwordValidation = this.validatePassword(formData.password);
        if (!passwordValidation.valid) {
            errors.password = passwordValidation.message;
            valid = false;
        }

        // Validate role
        const roleValidation = this.validateRequired(formData.role, 'Role');
        if (!roleValidation.valid) {
            errors.role = roleValidation.message;
            valid = false;
        }

        // Validate terms agreement
        if (!formData.agreeTerms) {
            errors.agreeTerms = 'You must agree to the Terms of Service';
            valid = false;
        }

        return { valid, errors };
    },

    /**
     * Setup real-time validation for a field
     * @param {HTMLElement} field - Input field element
     * @param {Function} validator - Validation function
     */
    setupRealtimeValidation(field, validator) {
        if (!field) return;

        // Validate on blur
        field.addEventListener('blur', () => {
            const result = validator(field.value);
            if (!result.valid) {
                this.showFieldError(field, result.message);
            } else {
                this.markFieldValid(field);
            }
        });

        // Clear error on input
        field.addEventListener('input', () => {
            if (field.classList.contains('is-invalid')) {
                this.clearFieldError(field);
            }
        });
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthValidation;
}
