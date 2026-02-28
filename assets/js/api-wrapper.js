/**
 * API Wrapper with Loading States and Error Handling
 * Provides a consistent way to make API calls with automatic loading indicators and error handling
 * 
 * Requirements: 12.1, 12.3, 12.5, 12.6, 12.7
 */

const APIWrapper = {
    /**
     * Make an API call with automatic loading and error handling
     * @param {string} url - API endpoint URL
     * @param {object} options - Fetch options (method, headers, body, etc.)
     * @param {object} config - Additional configuration
     * @param {boolean} config.showLoader - Show global loader (default: true)
     * @param {boolean} config.showToast - Show success/error toasts (default: true)
     * @param {string} config.loadingMessage - Custom loading message
     * @param {string} config.successMessage - Custom success message
     * @param {HTMLButtonElement} config.button - Button to disable during loading
     * @returns {Promise} - Promise resolving to response data
     */
    async fetch(url, options = {}, config = {}) {
        const {
            showLoader: shouldShowLoader = true,
            showToast: shouldShowToast = true,
            loadingMessage = 'Loading...',
            successMessage = null,
            button = null
        } = config;

        try {
            // Show loader
            if (shouldShowLoader && typeof window.showLoader === 'function') {
                window.showLoader(loadingMessage);
            }

            // Disable button if provided
            if (button) {
                if (typeof window.loader !== 'undefined' && window.loader.showButton) {
                    window.loader.showButton(button);
                } else {
                    button.disabled = true;
                    button.dataset.originalText = button.innerHTML;
                    button.innerHTML = '<span>Processing...</span>';
                }
            }

            // Make API call
            const response = await fetch(url, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            // Hide loader
            if (shouldShowLoader && typeof window.hideLoader === 'function') {
                window.hideLoader();
            }

            // Re-enable button
            if (button) {
                if (typeof window.loader !== 'undefined' && window.loader.hideButton) {
                    window.loader.hideButton(button);
                } else {
                    button.disabled = false;
                    if (button.dataset.originalText) {
                        button.innerHTML = button.dataset.originalText;
                        delete button.dataset.originalText;
                    }
                }
            }

            // Check response status
            if (!response.ok) {
                // Handle 401 Unauthorized - session expired or not authenticated
                // Requirements: 16.6, 16.7
                if (response.status === 401) {
                    // Hide loader first
                    if (shouldShowLoader && typeof window.hideLoader === 'function') {
                        window.hideLoader();
                    }
                    
                    // Show session expired message
                    if (typeof UI !== 'undefined' && UI.showToast) {
                        UI.showToast('Your session has expired. Please log in again.', 'warning');
                    }
                    
                    // Redirect to login page after a short delay
                    setTimeout(() => {
                        window.location.href = '/pages/login.html?status=warning&message=Your session has expired. Please log in again.';
                    }, 1500);
                    
                    // Throw error to stop further processing
                    throw new Error('Session expired');
                }
                
                const errorData = await response.json().catch(() => ({}));
                const errorMessage = errorData.error || errorData.message || `HTTP ${response.status}`;
                throw new Error(errorMessage);
            }

            // Parse response
            const contentType = response.headers.get('content-type');
            let data;
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = await response.text();
            }

            // Show success toast
            if (shouldShowToast && successMessage && typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast(successMessage, 'success');
            }

            return data;

        } catch (error) {
            // Hide loader
            if (shouldShowLoader && typeof window.hideLoader === 'function') {
                window.hideLoader();
            }

            // Re-enable button
            if (button) {
                if (typeof window.loader !== 'undefined' && window.loader.hideButton) {
                    window.loader.hideButton(button);
                } else {
                    button.disabled = false;
                    if (button.dataset.originalText) {
                        button.innerHTML = button.dataset.originalText;
                        delete button.dataset.originalText;
                    }
                }
            }

            // Log error
            console.error('API Error:', error);

            // Show error toast
            if (shouldShowToast && typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast(error.message || 'An error occurred', 'error');
            }

            // Re-throw error for caller to handle if needed
            throw error;
        }
    },

    /**
     * Make a GET request
     * @param {string} url - API endpoint URL
     * @param {object} config - Configuration options
     * @returns {Promise} - Promise resolving to response data
     */
    async get(url, config = {}) {
        return this.fetch(url, { method: 'GET' }, config);
    },

    /**
     * Make a POST request
     * @param {string} url - API endpoint URL
     * @param {object} data - Request body data
     * @param {object} config - Configuration options
     * @returns {Promise} - Promise resolving to response data
     */
    async post(url, data, config = {}) {
        return this.fetch(url, {
            method: 'POST',
            body: JSON.stringify(data)
        }, config);
    },

    /**
     * Make a PUT request
     * @param {string} url - API endpoint URL
     * @param {object} data - Request body data
     * @param {object} config - Configuration options
     * @returns {Promise} - Promise resolving to response data
     */
    async put(url, data, config = {}) {
        return this.fetch(url, {
            method: 'PUT',
            body: JSON.stringify(data)
        }, config);
    },

    /**
     * Make a PATCH request
     * @param {string} url - API endpoint URL
     * @param {object} data - Request body data
     * @param {object} config - Configuration options
     * @returns {Promise} - Promise resolving to response data
     */
    async patch(url, data, config = {}) {
        return this.fetch(url, {
            method: 'PATCH',
            body: JSON.stringify(data)
        }, config);
    },

    /**
     * Make a DELETE request
     * @param {string} url - API endpoint URL
     * @param {object} config - Configuration options
     * @returns {Promise} - Promise resolving to response data
     */
    async delete(url, config = {}) {
        return this.fetch(url, { method: 'DELETE' }, config);
    }
};

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIWrapper;
}
