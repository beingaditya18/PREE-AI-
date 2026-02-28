/**
 * PREE AI - Common JavaScript Utilities
 * Consolidated common patterns to reduce duplication and improve maintainability
 */

const Common = {
    /**
     * Initialize common functionality for all pages
     */
    init() {
        this.setupSidebarToggle();
        this.setupErrorHandling();
        this.setupEventDelegation();
    },

    /**
     * Setup sidebar toggle functionality (used across many pages)
     * Consolidates duplicate sidebar toggle code
     */
    setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.querySelector('.sidebar');
        const sidebarClose = document.getElementById('sidebarClose');

        if (sidebarToggle && sidebar) {
            // Remove any existing listeners by cloning
            const newToggle = sidebarToggle.cloneNode(true);
            sidebarToggle.parentNode.replaceChild(newToggle, sidebarToggle);

            newToggle.addEventListener('click', () => {
                sidebar.classList.toggle('show');
                sidebar.classList.toggle('mobile-open');
            });
        }

        if (sidebarClose && sidebar) {
            const newClose = sidebarClose.cloneNode(true);
            sidebarClose.parentNode.replaceChild(newClose, sidebarClose);

            newClose.addEventListener('click', () => {
                sidebar.classList.remove('show');
                sidebar.classList.remove('mobile-open');
            });
        }

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (sidebar && sidebar.classList.contains('show')) {
                if (!sidebar.contains(e.target) && !e.target.closest('#sidebarToggle')) {
                    sidebar.classList.remove('show');
                    sidebar.classList.remove('mobile-open');
                }
            }
        });
    },

    /**
     * Global error handling for async operations
     * Wraps async functions with try-catch and user-friendly error messages
     */
    async handleAsync(asyncFn, errorMessage = 'An error occurred') {
        try {
            return await asyncFn();
        } catch (error) {
            console.error(errorMessage, error);
            if (typeof Notifications !== 'undefined') {
                Notifications.error(errorMessage);
            }
            throw error;
        }
    },

    /**
     * Setup global error handling
     */
    setupErrorHandling() {
        // Handle unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            if (typeof Notifications !== 'undefined') {
                Notifications.error('An unexpected error occurred. Please try again.');
            }
            event.preventDefault();
        });

        // Handle global errors
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            // Don't show notification for every error, just log it
        });
    },

    /**
     * Setup event delegation for common patterns
     * Reduces memory usage by using fewer event listeners
     */
    setupEventDelegation() {
        // Delegate button clicks with data-action attribute
        document.addEventListener('click', (e) => {
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn) {
                const action = actionBtn.getAttribute('data-action');
                const target = actionBtn.getAttribute('data-target');
                this.handleAction(action, target, actionBtn);
            }
        });

        // Delegate form submissions
        document.addEventListener('submit', (e) => {
            const form = e.target.closest('form[data-ajax]');
            if (form) {
                e.preventDefault();
                this.handleAjaxForm(form);
            }
        });
    },

    /**
     * Handle common actions via data attributes
     */
    handleAction(action, target, element) {
        switch (action) {
            case 'toggle-class':
                const targetEl = document.querySelector(target);
                const className = element.getAttribute('data-class');
                if (targetEl && className) {
                    targetEl.classList.toggle(className);
                }
                break;
            case 'show-modal':
                if (typeof ModalManager !== 'undefined' && target) {
                    ModalManager.show(target);
                }
                break;
            case 'hide-modal':
                if (typeof ModalManager !== 'undefined' && target) {
                    ModalManager.hide(target);
                }
                break;
            case 'copy-text':
                const textToCopy = element.getAttribute('data-text') || element.textContent;
                this.copyToClipboard(textToCopy);
                break;
        }
    },

    /**
     * Handle AJAX form submissions
     */
    async handleAjaxForm(form) {
        const formData = new FormData(form);
        const url = form.getAttribute('action') || window.location.href;
        const method = form.getAttribute('method') || 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                body: formData
            });

            if (response.ok) {
                if (typeof Notifications !== 'undefined') {
                    Notifications.success('Form submitted successfully!');
                }
                form.reset();
            } else {
                throw new Error('Form submission failed');
            }
        } catch (error) {
            console.error('Form submission error:', error);
            if (typeof Notifications !== 'undefined') {
                Notifications.error('Failed to submit form. Please try again.');
            }
        }
    },

    /**
     * Copy text to clipboard with feedback
     */
    async copyToClipboard(text) {
        try {
            await navigator.clipboard.writeText(text);
            if (typeof Notifications !== 'undefined') {
                Notifications.success('Copied to clipboard!');
            }
        } catch (error) {
            console.error('Failed to copy:', error);
            if (typeof Notifications !== 'undefined') {
                Notifications.error('Failed to copy to clipboard');
            }
        }
    },

    /**
     * Debounced search handler (common pattern)
     */
    createDebouncedSearch(searchFn, delay = 300) {
        let timeout;
        return function(searchTerm) {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                searchFn(searchTerm);
            }, delay);
        };
    },

    /**
     * Setup active navigation highlighting
     * Consolidates duplicate active nav code
     */
    setupActiveNav(navSelector = '.nav-link') {
        const currentPath = window.location.hash || window.location.pathname;
        const navLinks = document.querySelectorAll(navSelector);

        navLinks.forEach(link => {
            const href = link.getAttribute('href') || link.getAttribute('data-navigate');
            if (href && currentPath.includes(href)) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    },

    /**
     * Format currency (common pattern)
     */
    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    },

    /**
     * Validate form with common patterns
     */
    validateForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return false;

        const inputs = form.querySelectorAll('input[required], textarea[required], select[required]');
        let isValid = true;

        inputs.forEach(input => {
            if (!input.value.trim()) {
                input.classList.add('is-invalid');
                isValid = false;
            } else {
                input.classList.remove('is-invalid');
            }
        });

        return isValid;
    },

    /**
     * Show loading state on button
     */
    setButtonLoading(button, loading = true) {
        if (loading) {
            button.disabled = true;
            button.dataset.originalText = button.innerHTML;
            button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Loading...';
        } else {
            button.disabled = false;
            button.innerHTML = button.dataset.originalText || button.innerHTML;
        }
    },

    /**
     * Animate number counting (common in dashboards)
     */
    animateNumber(element, start, end, duration = 1000) {
        const range = end - start;
        const increment = range / (duration / 16);
        let current = start;

        const timer = setInterval(() => {
            current += increment;
            if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
                current = end;
                clearInterval(timer);
            }
            element.textContent = Math.round(current);
        }, 16);
    },

    /**
     * Lazy load images
     */
    setupLazyLoading() {
        const images = document.querySelectorAll('img[data-src]');
        
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                    observer.unobserve(img);
                }
            });
        });

        images.forEach(img => imageObserver.observe(img));
    },

    /**
     * Setup tooltips (if Bootstrap is available)
     */
    setupTooltips() {
        if (typeof bootstrap !== 'undefined' && bootstrap.Tooltip) {
            const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl);
            });
        }
    },

    /**
     * Cleanup function to remove event listeners and prevent memory leaks
     */
    cleanup() {
        // Remove delegated event listeners
        // This should be called when navigating away from a page
        // Individual pages can extend this with their own cleanup
    }
};

// Auto-initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Common.init());
} else {
    Common.init();
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Common;
}
