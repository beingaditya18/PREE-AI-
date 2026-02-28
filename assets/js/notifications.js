/**
 * PREE AI - Notification System
 */

const Notifications = {
    container: null,
    
    /**
     * Initialize notification system
     */
    init() {
        this.createContainer();
    },

    /**
     * Create notification container
     */
    createContainer() {
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notification-container';
            this.container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
                max-width: 400px;
            `;
            document.body.appendChild(this.container);
        }
    },

    /**
     * Show notification
     */
    show(message, type = 'info', duration = 5000) {
        // Ensure container exists
        if (!this.container) {
            this.createContainer();
        }
        
        const notification = this.createNotification(message, type);
        this.container.appendChild(notification);

        // Add progress bar if duration is set
        if (duration > 0) {
            const progressBar = document.createElement('div');
            progressBar.className = 'toast-progress';
            progressBar.style.animationDuration = `${duration}ms`;
            notification.appendChild(progressBar);

            // Auto remove
            setTimeout(() => {
                this.remove(notification);
            }, duration);
        }

        return notification;
    },

    /**
     * Create notification element
     */
    createNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `toast-glass ${type} mb-3 toast-enter`;
        notification.style.cssText = `
            padding: 1rem 1.5rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
            min-width: 300px;
            position: relative;
            overflow: hidden;
        `;

        const icon = this.getIcon(type);
        const iconColor = this.getIconColor(type);
        const content = `
            <div class="d-flex align-items-center flex-grow-1">
                <i class="bi ${icon} me-3 icon-pulse" style="font-size: 1.5rem; color: ${iconColor};"></i>
                <span>${message}</span>
            </div>
            <button class="btn-close btn-close-white ms-3 hover-scale" style="opacity: 0.7;"></button>
        `;

        notification.innerHTML = content;

        // Close button handler
        const closeBtn = notification.querySelector('.btn-close');
        closeBtn.addEventListener('click', () => {
            this.remove(notification);
        });

        return notification;
    },

    /**
     * Get icon for notification type
     */
    getIcon(type) {
        const icons = {
            success: 'bi-check-circle-fill',
            warning: 'bi-exclamation-triangle-fill',
            danger: 'bi-x-circle-fill',
            info: 'bi-info-circle-fill'
        };
        return icons[type] || icons.info;
    },

    /**
     * Get icon color for notification type
     */
    getIconColor(type) {
        const colors = {
            success: '#10b981',
            warning: '#f59e0b',
            danger: '#ef4444',
            info: '#3b82f6'
        };
        return colors[type] || colors.info;
    },

    /**
     * Remove notification
     */
    remove(notification) {
        notification.classList.remove('toast-enter');
        notification.classList.add('toast-exit');
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    },

    /**
     * Show success notification
     */
    success(message, duration = 5000) {
        return this.show(message, 'success', duration);
    },

    /**
     * Show warning notification
     */
    warning(message, duration = 5000) {
        return this.show(message, 'warning', duration);
    },

    /**
     * Show error notification
     */
    error(message, duration = 5000) {
        return this.show(message, 'danger', duration);
    },

    /**
     * Show info notification
     */
    info(message, duration = 5000) {
        return this.show(message, 'info', duration);
    },

    /**
     * Clear all notifications
     */
    clearAll() {
        if (this.container) {
            this.container.innerHTML = '';
        }
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Notifications;
}
