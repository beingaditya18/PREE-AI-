// API Helper Library for PREE AI
// Provides utilities for URL parameters, UI feedback, and dynamic script loading

/**
 * URLParams - Utility for reading URL query parameters
 */
const URLParams = {
    /**
     * Get a single query parameter value
     * @param {string} paramName - The name of the parameter to retrieve
     * @returns {string|null} The decoded parameter value or null if not found
     */
    get: function(paramName) {
        const urlParams = new URLSearchParams(window.location.search);
        const value = urlParams.get(paramName);
        return value ? decodeURIComponent(value) : null;
    },
    
    /**
     * Get all query parameters as an object
     * @returns {Object} Object containing all query parameters
     */
    getAll: function() {
        const urlParams = new URLSearchParams(window.location.search);
        const params = {};
        for (const [key, value] of urlParams.entries()) {
            params[key] = decodeURIComponent(value);
        }
        return params;
    }
};

/**
 * UI - Utility for user interface feedback
 */
const UI = {
    /**
     * Display a toast notification
     * @param {string} message - The message to display
     * @param {string} type - The type of notification ('success', 'error', 'info')
     */
    showToast: function(message, type = 'info') {
        // Create toast container if it doesn't exist
        let toastContainer = document.getElementById('toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toast-container';
            toastContainer.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 10000;
                display: flex;
                flex-direction: column;
                gap: 10px;
            `;
            document.body.appendChild(toastContainer);
        }
        
        // Create toast element
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        // Set background color based on type
        let backgroundColor;
        switch(type) {
            case 'success':
                backgroundColor = '#10b981';
                break;
            case 'error':
                backgroundColor = '#ef4444';
                break;
            case 'info':
            default:
                backgroundColor = '#3b82f6';
                break;
        }
        
        toast.style.cssText = `
            background-color: ${backgroundColor};
            color: white;
            padding: 16px 24px;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            min-width: 250px;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
            cursor: pointer;
        `;
        
        toast.textContent = message;
        
        // Add animation keyframes if not already added
        if (!document.getElementById('toast-animations')) {
            const style = document.createElement('style');
            style.id = 'toast-animations';
            style.textContent = `
                @keyframes slideIn {
                    from {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes slideOut {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(400px);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add to container
        toastContainer.appendChild(toast);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 5000);
        
        // Remove on click
        toast.addEventListener('click', () => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        });
    }
};

/**
 * Load a JavaScript endpoint dynamically
 * @param {string} url - The URL of the JavaScript file to load
 * @returns {Promise} Promise that resolves when script loads, rejects on error
 */
function includeDataScript(url) {
    return new Promise((resolve, reject) => {
        // Check if script is already loaded
        const existingScript = document.querySelector(`script[src="${url}"]`);
        if (existingScript) {
            // Script already loaded, resolve immediately
            resolve();
            return;
        }
        
        // Create script element
        const script = document.createElement('script');
        script.src = url;
        script.type = 'text/javascript';
        
        // Set up event handlers
        script.onload = () => {
            resolve();
        };
        
        script.onerror = () => {
            reject(new Error(`Failed to load script: ${url}`));
        };
        
        // Append to document head
        document.head.appendChild(script);
    });
}

// Export for use in other modules (if using ES6 modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { URLParams, UI, includeDataScript };
}
