/**
 * PREE AI - Main Application Entry Point
 * Consolidated initialization with proper error handling and loading order
 */

(function() {
    'use strict';

    // Application state
    const App = {
        initialized: false,
        modules: [],

        /**
         * Initialize application
         */
        async init() {
            if (this.initialized) {
                console.warn('App already initialized');
                return;
            }

            try {
                console.log('PREE AI - Initializing...');

                // Initialize core modules in correct order
                await this.initializeModules();

                // Setup global error handling
                this.setupErrorHandling();

                // Show welcome message
                this.showWelcome();

                this.initialized = true;
                console.log('PREE AI - Ready');

            } catch (error) {
                console.error('Failed to initialize application:', error);
                this.showError('Failed to initialize application. Please refresh the page.');
            }
        },

        /**
         * Initialize modules in correct order
         */
        async initializeModules() {
            const modules = [
                { name: 'Notifications', instance: typeof Notifications !== 'undefined' ? Notifications : null },
                { name: 'Common', instance: typeof Common !== 'undefined' ? Common : null },
                { name: 'Animations', instance: typeof Animations !== 'undefined' ? Animations : null },
                { name: 'Navigation', instance: typeof Navigation !== 'undefined' ? Navigation : null }
            ];

            for (const module of modules) {
                try {
                    if (module.instance && typeof module.instance.init === 'function') {
                        await module.instance.init();
                        this.modules.push(module.name);
                        console.log(`✓ ${module.name} initialized`);
                    } else if (module.name === 'Common') {
                        // Common is optional, skip silently
                        console.log(`⊘ ${module.name} not available (optional)`);
                    }
                } catch (error) {
                    console.error(`Failed to initialize ${module.name}:`, error);
                }
            }
        },



        /**
         * Setup global error handling
         */
        setupErrorHandling() {
            // Handle uncaught errors
            window.addEventListener('error', (event) => {
                console.error('Global error:', event.error);
                
                // Don't show notification for every error, just critical ones
                if (event.error && event.error.message && !event.error.message.includes('Script error')) {
                    this.showError('An unexpected error occurred.');
                }
                
                // Prevent default browser error handling
                event.preventDefault();
            });

            // Handle unhandled promise rejections
            window.addEventListener('unhandledrejection', (event) => {
                console.error('Unhandled promise rejection:', event.reason);
                this.showError('An operation failed. Please try again.');
                event.preventDefault();
            });

            // Handle network errors
            window.addEventListener('offline', () => {
                this.showError('You are offline. Some features may not work.');
            });

            window.addEventListener('online', () => {
                if (typeof Notifications !== 'undefined') {
                    Notifications.success('You are back online!');
                }
            });
        },

        /**
         * Show welcome message
         */
        showWelcome() {
            setTimeout(() => {
                if (typeof Notifications !== 'undefined') {
                    Notifications.info('Welcome to PREE AI - Governance-First Learning Platform', 3000);
                }
            }, 500);
        },

        /**
         * Show error message
         */
        showError(message) {
            if (typeof Notifications !== 'undefined') {
                Notifications.error(message);
            } else {
                alert(message);
            }
        },

        /**
         * Cleanup on page unload
         */
        cleanup() {
            console.log('Cleaning up application...');
            
            // Call cleanup on modules that support it
            if (typeof Common !== 'undefined' && typeof Common.cleanup === 'function') {
                Common.cleanup();
            }
        }
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => App.init());
    } else {
        App.init();
    }

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => App.cleanup());

    // Expose App globally for debugging
    window.PREEAIApp = App;

})();


/**
 * Show Quick Start Guide on first visit
 */
function showQuickStartGuideOnFirstVisit() {
    const hasSeenGuide = Utils.getStorage('hasSeenQuickStartGuide');
    
    if (!hasSeenGuide && window.location.hash === '' || window.location.hash === '#landing') {
        // Wait for page to load, then show modal after a short delay
        setTimeout(() => {
            const quickStartModal = document.getElementById('quickStartModal');
            if (quickStartModal) {
                const modal = new bootstrap.Modal(quickStartModal);
                modal.show();
                
                // Mark as seen
                Utils.setStorage('hasSeenQuickStartGuide', true);
            }
        }, 1500);
    }
}

// Call on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showQuickStartGuideOnFirstVisit);
} else {
    showQuickStartGuideOnFirstVisit();
}
window.hydrateStudentDashboard = async function () {
    try {
        // session-based endpoint (no id)
        const res = await fetch('/student/api/dashboard');
        if (!res.ok) {
            console.warn('Dashboard API failed:', res.status);
            return;
        }

        const data = await res.json();
        console.log('Student dashboard API data:', data);

        // --------------------------
        // NEXT: DOM mapping
        // --------------------------
        // We will fill the exact cards once you paste
        // the top metrics-card HTML from pages/student-dashboard.html
        //
        // Example mapping (placeholder):
        // document.querySelector('#masteryOverall').textContent = data.mastery.overall + '%';
        // document.querySelector('#streakDays').textContent = data.engagement.streak_days;

    } catch (e) {
        console.warn('hydrateStudentDashboard error:', e);
    }
};