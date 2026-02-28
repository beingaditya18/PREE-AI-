/**
 * Loading Overlay System
 * Provides loading animations for async operations
 */

class LoaderManager {
  constructor() {
    this.overlay = null;
    this.activeLoaders = 0;
    this.init();
  }

  init() {
    // Create loader overlay if it doesn't exist
    if (!document.getElementById('loader-overlay')) {
      this.overlay = document.createElement('div');
      this.overlay.id = 'loader-overlay';
      this.overlay.className = 'loader-overlay';
      this.overlay.innerHTML = `
        <div class="loader-content">
          <div class="loader-spinner"></div>
          <div class="loader-text">Loading...</div>
        </div>
      `;
      document.body.appendChild(this.overlay);
    } else {
      this.overlay = document.getElementById('loader-overlay');
    }
  }

  /**
   * Show the loading overlay
   * @param {string} message - Optional loading message
   */
  show(message = 'Loading...') {
    this.activeLoaders++;
    
    const textElement = this.overlay.querySelector('.loader-text');
    if (textElement) {
      textElement.textContent = message;
    }
    
    this.overlay.classList.add('loader-active');
    document.body.style.overflow = 'hidden';
  }

  /**
   * Hide the loading overlay
   */
  hide() {
    this.activeLoaders = Math.max(0, this.activeLoaders - 1);
    
    if (this.activeLoaders === 0) {
      this.overlay.classList.remove('loader-active');
      document.body.style.overflow = '';
    }
  }

  /**
   * Force hide all loaders
   */
  forceHide() {
    this.activeLoaders = 0;
    this.overlay.classList.remove('loader-active');
    document.body.style.overflow = '';
  }

  /**
   * Wrap an async function with loader
   * @param {Function} asyncFn - Async function to wrap
   * @param {string} message - Loading message
   */
  async wrap(asyncFn, message = 'Loading...') {
    this.show(message);
    try {
      const result = await asyncFn();
      return result;
    } finally {
      this.hide();
    }
  }

  /**
   * Show inline loader for a specific element
   * @param {HTMLElement} element - Element to show loader in
   * @param {string} size - Size: 'small', 'medium', 'large'
   */
  showInline(element, size = 'medium') {
    if (!element) return;

    const loader = document.createElement('div');
    loader.className = `loader-inline loader-inline-${size}`;
    loader.innerHTML = '<div class="loader-spinner-inline"></div>';
    loader.dataset.loaderInline = 'true';

    element.style.position = 'relative';
    element.appendChild(loader);

    return loader;
  }

  /**
   * Hide inline loader
   * @param {HTMLElement} element - Element containing the loader
   */
  hideInline(element) {
    if (!element) return;

    const loader = element.querySelector('[data-loader-inline="true"]');
    if (loader) {
      loader.remove();
    }
  }

  /**
   * Show button loader
   * @param {HTMLButtonElement} button - Button element
   */
  showButton(button) {
    if (!button) return;

    button.disabled = true;
    button.dataset.originalText = button.innerHTML;
    button.innerHTML = `
      <span class="loader-button-spinner"></span>
      <span>Processing...</span>
    `;
    button.classList.add('btn-loading');
  }

  /**
   * Hide button loader
   * @param {HTMLButtonElement} button - Button element
   */
  hideButton(button) {
    if (!button) return;

    button.disabled = false;
    if (button.dataset.originalText) {
      button.innerHTML = button.dataset.originalText;
      delete button.dataset.originalText;
    }
    button.classList.remove('btn-loading');
  }
}

// Create global instance
const loader = new LoaderManager();

// Global helper functions for easy access
function showLoader(message = 'Loading...') {
  loader.show(message);
}

function hideLoader() {
  loader.hide();
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LoaderManager, loader, showLoader, hideLoader };
}
