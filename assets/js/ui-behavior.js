/**
 * UI Behavior System
 * Handles smooth scrolling, keyboard shortcuts, and other UI behaviors
 */

class UIBehavior {
  constructor() {
    this.shortcuts = new Map();
    this.init();
  }

  init() {
    this.initSmoothScroll();
    this.initKeyboardShortcuts();
    this.initFocusManagement();
    this.initAccessibility();
  }

  /**
   * Initialize smooth scroll behavior
   */
  initSmoothScroll() {
    // Enable smooth scrolling for the entire page
    document.documentElement.style.scrollBehavior = 'smooth';

    // Handle anchor links
    document.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[href^="#"]');
      if (anchor) {
        const href = anchor.getAttribute('href');
        if (href === '#') return;

        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          this.scrollToElement(target);
        }
      }
    });

    // Handle scroll-to-top buttons
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-scroll-top]')) {
        e.preventDefault();
        this.scrollToTop();
      }
    });
  }

  /**
   * Scroll to an element smoothly
   * @param {HTMLElement} element - Target element
   * @param {Object} options - Scroll options
   */
  scrollToElement(element, options = {}) {
    if (!element) return;

    const {
      offset = 80, // Offset for fixed headers
      behavior = 'smooth'
    } = options;

    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - offset;

    window.scrollTo({
      top: offsetPosition,
      behavior
    });
  }

  /**
   * Scroll to top of page
   */
  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  /**
   * Initialize keyboard shortcuts
   */
  initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // ESC key - handled by modal manager, but also for other closeable elements
      if (e.key === 'Escape') {
        this.handleEscape();
      }

      // Ctrl/Cmd + K - Search (if search exists)
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        this.triggerSearch();
      }

      // Ctrl/Cmd + / - Show keyboard shortcuts help
      if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        this.showShortcutsHelp();
      }

      // Check custom shortcuts
      const shortcutKey = this.getShortcutKey(e);
      if (this.shortcuts.has(shortcutKey)) {
        e.preventDefault();
        this.shortcuts.get(shortcutKey)();
      }
    });
  }

  /**
   * Handle ESC key press
   */
  handleEscape() {
    // Close dropdowns
    const openDropdowns = document.querySelectorAll('.dropdown.show');
    openDropdowns.forEach(dropdown => {
      dropdown.classList.remove('show');
    });

    // Close offcanvas/sidebars
    const openOffcanvas = document.querySelectorAll('.offcanvas.show');
    openOffcanvas.forEach(offcanvas => {
      offcanvas.classList.remove('show');
    });

    // Remove focus from search inputs
    const searchInputs = document.querySelectorAll('input[type="search"]:focus');
    searchInputs.forEach(input => input.blur());
  }

  /**
   * Trigger search functionality
   */
  triggerSearch() {
    const searchInput = document.querySelector('input[type="search"], input[data-search="true"]');
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
  }

  /**
   * Show keyboard shortcuts help
   */
  showShortcutsHelp() {
    const shortcuts = [
      { keys: 'ESC', description: 'Close modals and dropdowns' },
      { keys: 'Ctrl/Cmd + K', description: 'Focus search' },
      { keys: 'Ctrl/Cmd + /', description: 'Show this help' }
    ];

    let content = '<div class="shortcuts-help"><h4>Keyboard Shortcuts</h4><ul class="shortcuts-list">';
    
    shortcuts.forEach(shortcut => {
      content += `
        <li class="shortcut-item">
          <kbd class="shortcut-keys">${shortcut.keys}</kbd>
          <span class="shortcut-description">${shortcut.description}</span>
        </li>
      `;
    });

    content += '</ul></div>';

    if (typeof modal !== 'undefined') {
      modal.showCustom('Keyboard Shortcuts', content, {
        size: 'small',
        type: 'info'
      });
    }
  }

  /**
   * Register a custom keyboard shortcut
   * @param {string} keys - Key combination (e.g., 'ctrl+s', 'alt+n')
   * @param {Function} callback - Function to execute
   */
  registerShortcut(keys, callback) {
    this.shortcuts.set(keys.toLowerCase(), callback);
  }

  /**
   * Get shortcut key from event
   * @param {KeyboardEvent} e - Keyboard event
   * @returns {string} - Shortcut key string
   */
  getShortcutKey(e) {
    const parts = [];
    if (e.ctrlKey) parts.push('ctrl');
    if (e.altKey) parts.push('alt');
    if (e.shiftKey) parts.push('shift');
    if (e.metaKey) parts.push('meta');
    parts.push(e.key.toLowerCase());
    return parts.join('+');
  }

  /**
   * Initialize focus management
   */
  initFocusManagement() {
    // Trap focus in modals
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        const modal = document.querySelector('.modal-show');
        if (modal) {
          this.trapFocus(e, modal);
        }
      }
    });

    // Add focus visible class for keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        document.body.classList.add('keyboard-nav');
      }
    });

    document.addEventListener('mousedown', () => {
      document.body.classList.remove('keyboard-nav');
    });
  }

  /**
   * Trap focus within an element
   * @param {KeyboardEvent} e - Keyboard event
   * @param {HTMLElement} element - Container element
   */
  trapFocus(e, element) {
    const focusableElements = element.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === firstFocusable) {
        e.preventDefault();
        lastFocusable.focus();
      }
    } else {
      if (document.activeElement === lastFocusable) {
        e.preventDefault();
        firstFocusable.focus();
      }
    }
  }

  /**
   * Initialize accessibility features
   */
  initAccessibility() {
    // Add skip to main content link
    this.addSkipLink();

    // Announce dynamic content changes to screen readers
    this.createAriaLiveRegion();

    // Handle focus indicators
    this.enhanceFocusIndicators();
  }

  /**
   * Add skip to main content link
   */
  addSkipLink() {
    if (document.querySelector('.skip-link')) return;

    const skipLink = document.createElement('a');
    skipLink.href = '#main-content';
    skipLink.className = 'skip-link';
    skipLink.textContent = 'Skip to main content';
    
    skipLink.addEventListener('click', (e) => {
      e.preventDefault();
      const main = document.querySelector('#main-content, main, [role="main"]');
      if (main) {
        main.setAttribute('tabindex', '-1');
        main.focus();
        this.scrollToElement(main, { offset: 0 });
      }
    });

    document.body.insertBefore(skipLink, document.body.firstChild);
  }

  /**
   * Create ARIA live region for announcements
   */
  createAriaLiveRegion() {
    if (document.querySelector('#aria-live-region')) return;

    const liveRegion = document.createElement('div');
    liveRegion.id = 'aria-live-region';
    liveRegion.setAttribute('aria-live', 'polite');
    liveRegion.setAttribute('aria-atomic', 'true');
    liveRegion.className = 'sr-only';
    document.body.appendChild(liveRegion);
  }

  /**
   * Announce message to screen readers
   * @param {string} message - Message to announce
   */
  announce(message) {
    const liveRegion = document.querySelector('#aria-live-region');
    if (liveRegion) {
      liveRegion.textContent = message;
      setTimeout(() => {
        liveRegion.textContent = '';
      }, 1000);
    }
  }

  /**
   * Enhance focus indicators for keyboard navigation
   */
  enhanceFocusIndicators() {
    const style = document.createElement('style');
    style.textContent = `
      body:not(.keyboard-nav) *:focus {
        outline: none;
      }
      
      body.keyboard-nav *:focus {
        outline: 2px solid #8b5cf6;
        outline-offset: 2px;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Add loading state to button
   * @param {HTMLButtonElement} button - Button element
   * @param {boolean} loading - Loading state
   */
  setButtonLoading(button, loading) {
    if (!button) return;

    if (loading) {
      button.disabled = true;
      button.dataset.originalText = button.innerHTML;
      button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Loading...';
    } else {
      button.disabled = false;
      if (button.dataset.originalText) {
        button.innerHTML = button.dataset.originalText;
        delete button.dataset.originalText;
      }
    }
  }

  /**
   * Debounce function
   * @param {Function} func - Function to debounce
   * @param {number} wait - Wait time in milliseconds
   * @returns {Function} - Debounced function
   */
  debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }

  /**
   * Throttle function
   * @param {Function} func - Function to throttle
   * @param {number} limit - Time limit in milliseconds
   * @returns {Function} - Throttled function
   */
  throttle(func, limit = 300) {
    let inThrottle;
    return function executedFunction(...args) {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }
}

// Create global instance
const uiBehavior = new UIBehavior();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { UIBehavior, uiBehavior };
}
