/**
 * Session Handler - Global 401 Error Handling
 * Intercepts all fetch requests and handles 401 responses by redirecting to login
 * 
 * Requirements: 16.6, 16.7
 */

(function() {
    'use strict';

    // Store the original fetch function
    const originalFetch = window.fetch;

    // Override the global fetch function
    window.fetch = function(...args) {
        return originalFetch.apply(this, args)
            .then(response => {
                // Check for 401 Unauthorized
                if (response.status === 401) {
                    // Clone the response so we can read it
                    const clonedResponse = response.clone();
                    
                    // Try to get error details from response
                    clonedResponse.json()
                        .then(data => {
                            const message = data.error || data.message || 'Your session has expired. Please log in again.';
                            
                            // Show toast notification if available
                            if (typeof UI !== 'undefined' && UI.showToast) {
                                UI.showToast(message, 'warning');
                            }
                        })
                        .catch(() => {
                            // If JSON parsing fails, show default message
                            if (typeof UI !== 'undefined' && UI.showToast) {
                                UI.showToast('Your session has expired. Please log in again.', 'warning');
                            }
                        });
                    
                    // Redirect to login page after a short delay
                    setTimeout(() => {
                        // Only redirect if not already on login page
                        if (!window.location.pathname.includes('login.html')) {
                            window.location.href = '/pages/login.html?status=warning&message=Your session has expired. Please log in again.';
                        }
                    }, 1500);
                }
                
                return response;
            })
            .catch(error => {
                // Log the error
                console.error('Fetch error:', error);
                
                // Re-throw the error so calling code can handle it
                throw error;
            });
    };

    // Add a helper function to check authentication status
    window.checkAuthStatus = async function() {
        try {
            const response = await originalFetch('/api/auth/me', {
                method: 'GET',
                credentials: 'include'
            });
            
            if (response.status === 401) {
                return false;
            }
            
            const data = await response.json();
            return data.authenticated === true;
        } catch (error) {
            console.error('Auth check failed:', error);
            return false;
        }
    };

    // Periodically check session status (every 5 minutes)
    // This helps catch session expiration even when user is idle
    setInterval(async () => {
        const isAuthenticated = await window.checkAuthStatus();
        if (!isAuthenticated && !window.location.pathname.includes('login.html') && !window.location.pathname.includes('signup.html') && !window.location.pathname.includes('landing.html')) {
            // Session expired, redirect to login
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast('Your session has expired. Please log in again.', 'warning');
            }
            setTimeout(() => {
                window.location.href = '/pages/login.html?status=warning&message=Your session has expired. Please log in again.';
            }, 1500);
        }
    }, 5 * 60 * 1000); // Check every 5 minutes

    console.log('Session handler initialized - 401 errors will redirect to login');
})();
