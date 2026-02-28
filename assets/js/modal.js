/**
 * Modal and Confirmation Dialog System
 * Provides confirmation modals for destructive actions
 */

class ModalManager {
  constructor() {
    this.activeModals = [];
    this.init();
  }

  init() {
    // Handle ESC key to close modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeTop();
      }
    });

    // Handle backdrop clicks
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-backdrop')) {
        const modal = e.target.nextElementSibling;
        if (modal && modal.classList.contains('modal')) {
          this.close(modal);
        }
      }
    });
  }

  /**
   * Show a confirmation dialog
   * @param {Object} options - Configuration options
   * @returns {Promise<boolean>} - Resolves to true if confirmed, false if cancelled
   */
  confirm(options = {}) {
    const {
      title = 'Confirm Action',
      message = 'Are you sure you want to proceed?',
      confirmText = 'Confirm',
      cancelText = 'Cancel',
      type = 'warning', // 'warning', 'danger', 'info'
      confirmClass = 'btn-primary',
      cancelClass = 'btn-secondary'
    } = options;

    return new Promise((resolve) => {
      const modal = this.createModal({
        title,
        body: `<p class="modal-confirm-message">${message}</p>`,
        type,
        buttons: [
          {
            text: cancelText,
            class: cancelClass,
            onClick: () => {
              this.close(modal);
              resolve(false);
            }
          },
          {
            text: confirmText,
            class: confirmClass,
            onClick: () => {
              this.close(modal);
              resolve(true);
            }
          }
        ]
      });

      this.show(modal);
    });
  }

  /**
   * Show an alert dialog
   * @param {Object} options - Configuration options
   * @returns {Promise<void>}
   */
  alert(options = {}) {
    const {
      title = 'Alert',
      message = '',
      type = 'info',
      buttonText = 'OK'
    } = options;

    return new Promise((resolve) => {
      const modal = this.createModal({
        title,
        body: `<p class="modal-alert-message">${message}</p>`,
        type,
        buttons: [
          {
            text: buttonText,
            class: 'btn-primary',
            onClick: () => {
              this.close(modal);
              resolve();
            }
          }
        ]
      });

      this.show(modal);
    });
  }

  /**
   * Create a custom modal
   * @param {Object} options - Modal configuration
   * @returns {HTMLElement} - Modal element
   */
  createModal(options = {}) {
    const {
      title = 'Modal',
      body = '',
      type = 'default',
      size = 'medium', // 'small', 'medium', 'large'
      buttons = [],
      closeButton = true
    } = options;

    // Create backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    // Create modal
    const modal = document.createElement('div');
    modal.className = `modal modal-${type} modal-${size}`;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    // Modal content
    const content = document.createElement('div');
    content.className = 'modal-content';

    // Header
    const header = document.createElement('div');
    header.className = 'modal-header';
    header.innerHTML = `
      <h3 class="modal-title">${title}</h3>
      ${closeButton ? '<button class="modal-close" aria-label="Close">&times;</button>' : ''}
    `;

    // Body
    const bodyEl = document.createElement('div');
    bodyEl.className = 'modal-body';
    bodyEl.innerHTML = body;

    // Footer
    const footer = document.createElement('div');
    footer.className = 'modal-footer';

    buttons.forEach(btn => {
      const button = document.createElement('button');
      button.className = `btn ${btn.class || 'btn-secondary'}`;
      button.textContent = btn.text || 'Button';
      button.addEventListener('click', btn.onClick || (() => this.close(modal)));
      footer.appendChild(button);
    });

    // Assemble modal
    content.appendChild(header);
    content.appendChild(bodyEl);
    if (buttons.length > 0) {
      content.appendChild(footer);
    }
    modal.appendChild(content);

    // Close button handler
    if (closeButton) {
      const closeBtn = header.querySelector('.modal-close');
      closeBtn.addEventListener('click', () => this.close(modal));
    }

    // Store backdrop reference
    modal.dataset.backdropId = 'backdrop-' + Date.now();
    backdrop.dataset.backdropId = modal.dataset.backdropId;

    return modal;
  }

  /**
   * Show a modal
   * @param {HTMLElement} modal - Modal element
   */
  show(modal) {
    if (!modal) return;

    // Create and add backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.dataset.backdropId = modal.dataset.backdropId;
    document.body.appendChild(backdrop);

    // Add modal
    document.body.appendChild(modal);

    // Track active modal
    this.activeModals.push(modal);

    // Trigger animation
    setTimeout(() => {
      backdrop.classList.add('modal-backdrop-show');
      modal.classList.add('modal-show');
    }, 10);

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Focus first button or close button
    const firstButton = modal.querySelector('.modal-footer .btn, .modal-close');
    if (firstButton) {
      firstButton.focus();
    }
  }

  /**
   * Close a modal
   * @param {HTMLElement} modal - Modal element
   */
  close(modal) {
    if (!modal) return;

    // Find and remove backdrop
    const backdrop = document.querySelector(`[data-backdrop-id="${modal.dataset.backdropId}"]`);
    if (backdrop) {
      backdrop.classList.remove('modal-backdrop-show');
      setTimeout(() => backdrop.remove(), 300);
    }

    // Hide modal
    modal.classList.remove('modal-show');

    // Remove from active modals
    this.activeModals = this.activeModals.filter(m => m !== modal);

    // Remove modal after animation
    setTimeout(() => {
      modal.remove();
      
      // Restore body scroll if no more modals
      if (this.activeModals.length === 0) {
        document.body.style.overflow = '';
      }
    }, 300);
  }

  /**
   * Close the topmost modal
   */
  closeTop() {
    if (this.activeModals.length > 0) {
      const topModal = this.activeModals[this.activeModals.length - 1];
      this.close(topModal);
    }
  }

  /**
   * Close all modals
   */
  closeAll() {
    [...this.activeModals].forEach(modal => this.close(modal));
  }

  /**
   * Show a custom modal with HTML content
   * @param {string} title - Modal title
   * @param {string} content - HTML content
   * @param {Object} options - Additional options
   */
  showCustom(title, content, options = {}) {
    const modal = this.createModal({
      title,
      body: content,
      ...options
    });

    this.show(modal);
    return modal;
  }
}

// Create global instance
const modal = new ModalManager();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ModalManager, modal };
}
