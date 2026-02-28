/**
 * Form Validation System
 * Provides inline error messages and validation rules
 */

class FormValidator {
  constructor() {
    this.rules = {
      required: (value) => value.trim() !== '',
      email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
      minLength: (value, min) => value.length >= min,
      maxLength: (value, max) => value.length <= max,
      pattern: (value, pattern) => new RegExp(pattern).test(value),
      number: (value) => !isNaN(value) && value.trim() !== '',
      url: (value) => {
        try {
          new URL(value);
          return true;
        } catch {
          return false;
        }
      },
      phone: (value) => /^[\d\s\-\+\(\)]+$/.test(value) && value.replace(/\D/g, '').length >= 10,
      match: (value, matchValue) => value === matchValue,
      min: (value, min) => parseFloat(value) >= min,
      max: (value, max) => parseFloat(value) <= max
    };

    this.messages = {
      required: 'This field is required',
      email: 'Please enter a valid email address',
      minLength: 'Must be at least {min} characters',
      maxLength: 'Must be no more than {max} characters',
      pattern: 'Invalid format',
      number: 'Please enter a valid number',
      url: 'Please enter a valid URL',
      phone: 'Please enter a valid phone number',
      match: 'Fields do not match',
      min: 'Value must be at least {min}',
      max: 'Value must be no more than {max}'
    };
  }

  /**
   * Validate a single field
   * @param {HTMLElement} field - Input field to validate
   * @returns {boolean} - True if valid
   */
  validateField(field) {
    if (!field) return true;

    const value = field.value;
    const validations = this.getValidations(field);
    let isValid = true;
    let errorMessage = '';

    for (const validation of validations) {
      const { rule, param, message } = validation;
      
      if (!this.rules[rule]) continue;

      const valid = param !== undefined 
        ? this.rules[rule](value, param)
        : this.rules[rule](value);

      if (!valid) {
        isValid = false;
        errorMessage = message || this.formatMessage(rule, param);
        break;
      }
    }

    if (isValid) {
      this.clearError(field);
    } else {
      this.showError(field, errorMessage);
    }

    return isValid;
  }

  /**
   * Get validation rules from field attributes
   * @param {HTMLElement} field - Input field
   * @returns {Array} - Array of validation objects
   */
  getValidations(field) {
    const validations = [];

    // Required
    if (field.hasAttribute('required') || field.dataset.required === 'true') {
      validations.push({
        rule: 'required',
        message: field.dataset.requiredMessage
      });
    }

    // Email
    if (field.type === 'email' || field.dataset.validate === 'email') {
      validations.push({
        rule: 'email',
        message: field.dataset.emailMessage
      });
    }

    // Number
    if (field.type === 'number' || field.dataset.validate === 'number') {
      validations.push({
        rule: 'number',
        message: field.dataset.numberMessage
      });
    }

    // URL
    if (field.type === 'url' || field.dataset.validate === 'url') {
      validations.push({
        rule: 'url',
        message: field.dataset.urlMessage
      });
    }

    // Phone
    if (field.type === 'tel' || field.dataset.validate === 'phone') {
      validations.push({
        rule: 'phone',
        message: field.dataset.phoneMessage
      });
    }

    // Min Length
    if (field.minLength > 0) {
      validations.push({
        rule: 'minLength',
        param: field.minLength,
        message: field.dataset.minlengthMessage
      });
    }

    // Max Length
    if (field.maxLength > 0 && field.maxLength < 524288) {
      validations.push({
        rule: 'maxLength',
        param: field.maxLength,
        message: field.dataset.maxlengthMessage
      });
    }

    // Min Value
    if (field.min !== '') {
      validations.push({
        rule: 'min',
        param: parseFloat(field.min),
        message: field.dataset.minMessage
      });
    }

    // Max Value
    if (field.max !== '') {
      validations.push({
        rule: 'max',
        param: parseFloat(field.max),
        message: field.dataset.maxMessage
      });
    }

    // Pattern
    if (field.pattern) {
      validations.push({
        rule: 'pattern',
        param: field.pattern,
        message: field.dataset.patternMessage
      });
    }

    // Match (for password confirmation, etc.)
    if (field.dataset.match) {
      const matchField = document.querySelector(field.dataset.match);
      if (matchField) {
        validations.push({
          rule: 'match',
          param: matchField.value,
          message: field.dataset.matchMessage
        });
      }
    }

    return validations;
  }

  /**
   * Format error message with parameters
   * @param {string} rule - Validation rule name
   * @param {*} param - Rule parameter
   * @returns {string} - Formatted message
   */
  formatMessage(rule, param) {
    let message = this.messages[rule] || 'Invalid input';
    
    if (param !== undefined) {
      message = message.replace('{min}', param).replace('{max}', param);
    }
    
    return message;
  }

  /**
   * Show error message for a field
   * @param {HTMLElement} field - Input field
   * @param {string} message - Error message
   */
  showError(field, message) {
    field.classList.add('is-invalid');
    field.classList.remove('is-valid');

    // Remove existing error
    this.clearError(field, false);

    // Create error element
    const error = document.createElement('div');
    error.className = 'invalid-feedback';
    error.textContent = message;
    error.dataset.errorFor = field.id || field.name;

    // Insert after field or after parent form-group
    const formGroup = field.closest('.form-group') || field.closest('.mb-3');
    if (formGroup) {
      formGroup.appendChild(error);
    } else {
      field.parentNode.insertBefore(error, field.nextSibling);
    }
  }

  /**
   * Clear error message for a field
   * @param {HTMLElement} field - Input field
   * @param {boolean} markValid - Whether to mark as valid
   */
  clearError(field, markValid = true) {
    field.classList.remove('is-invalid');
    
    if (markValid && field.value.trim() !== '') {
      field.classList.add('is-valid');
    } else {
      field.classList.remove('is-valid');
    }

    // Remove error message
    const formGroup = field.closest('.form-group') || field.closest('.mb-3');
    const errorElement = formGroup 
      ? formGroup.querySelector('.invalid-feedback')
      : field.parentNode.querySelector('.invalid-feedback');
    
    if (errorElement) {
      errorElement.remove();
    }
  }

  /**
   * Validate entire form
   * @param {HTMLFormElement} form - Form to validate
   * @returns {boolean} - True if all fields are valid
   */
  validateForm(form) {
    if (!form) return false;

    const fields = form.querySelectorAll('input, textarea, select');
    let isValid = true;

    fields.forEach(field => {
      if (!this.validateField(field)) {
        isValid = false;
      }
    });

    return isValid;
  }

  /**
   * Initialize validation for a form
   * @param {HTMLFormElement} form - Form to initialize
   */
  initForm(form) {
    if (!form) return;

    const fields = form.querySelectorAll('input, textarea, select');

    fields.forEach(field => {
      // Validate on blur
      field.addEventListener('blur', () => {
        this.validateField(field);
      });

      // Clear error on input
      field.addEventListener('input', () => {
        if (field.classList.contains('is-invalid')) {
          this.validateField(field);
        }
      });
    });

    // Validate on submit
    form.addEventListener('submit', (e) => {
      if (!this.validateForm(form)) {
        e.preventDefault();
        
        // Focus first invalid field
        const firstInvalid = form.querySelector('.is-invalid');
        if (firstInvalid) {
          firstInvalid.focus();
        }
      }
    });
  }

  /**
   * Initialize all forms on the page
   */
  initAll() {
    const forms = document.querySelectorAll('form[data-validate="true"]');
    forms.forEach(form => this.initForm(form));
  }
}

// Create global instance
const formValidator = new FormValidator();

// Auto-initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => formValidator.initAll());
} else {
  formValidator.initAll();
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { FormValidator, formValidator };
}
