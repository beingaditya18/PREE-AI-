/**
 * No Data Fallback UI
 * Displays user-friendly messages when no data is available
 * 
 * Requirements: 10.7, 12.4
 */

const NoDataFallback = {
    /**
     * Show a "No Data" message in a container
     * @param {HTMLElement|string} container - Container element or selector
     * @param {object} options - Configuration options
     * @param {string} options.message - Custom message (default: "No data available")
     * @param {string} options.icon - Icon to display (default: "📊")
     * @param {string} options.description - Additional description text
     * @param {string} options.actionText - Text for action button
     * @param {Function} options.onAction - Callback for action button click
     */
    show(container, options = {}) {
        const {
            message = 'No data available',
            icon = '📊',
            description = 'There is no data to display at this time.',
            actionText = null,
            onAction = null
        } = options;

        // Get container element
        const containerEl = typeof container === 'string' 
            ? document.querySelector(container) 
            : container;

        if (!containerEl) {
            console.warn('No data fallback: Container not found');
            return;
        }

        // Create no data HTML
        const noDataHTML = `
            <div class="no-data-fallback">
                <div class="no-data-icon">${icon}</div>
                <div class="no-data-message">${message}</div>
                <div class="no-data-description">${description}</div>
                ${actionText && onAction ? `
                    <button class="btn btn-primary-glass no-data-action">
                        ${actionText}
                    </button>
                ` : ''}
            </div>
        `;

        // Set container content
        containerEl.innerHTML = noDataHTML;

        // Attach action button handler if provided
        if (actionText && onAction) {
            const actionBtn = containerEl.querySelector('.no-data-action');
            if (actionBtn) {
                actionBtn.addEventListener('click', onAction);
            }
        }
    },

    /**
     * Show "No Data" message for empty dashboard
     * @param {HTMLElement|string} container - Container element or selector
     */
    showEmptyDashboard(container) {
        this.show(container, {
            message: 'No Dashboard Data',
            icon: '📈',
            description: 'Your dashboard data will appear here once you start using PREE AI.'
        });
    },

    /**
     * Show "No Data" message for empty list
     * @param {HTMLElement|string} container - Container element or selector
     * @param {string} itemType - Type of items (e.g., "assignments", "students")
     */
    showEmptyList(container, itemType = 'items') {
        this.show(container, {
            message: `No ${itemType} found`,
            icon: '📋',
            description: `There are no ${itemType} to display.`
        });
    },

    /**
     * Show "No Data" message for empty chart
     * @param {HTMLElement|string} container - Container element or selector
     */
    showEmptyChart(container) {
        this.show(container, {
            message: 'No Chart Data',
            icon: '📊',
            description: 'Chart data will be displayed here once available.'
        });
    },

    /**
     * Show "No Results" message for search/filter
     * @param {HTMLElement|string} container - Container element or selector
     * @param {Function} onClear - Callback to clear filters
     */
    showNoResults(container, onClear = null) {
        this.show(container, {
            message: 'No Results Found',
            icon: '🔍',
            description: 'Try adjusting your search or filter criteria.',
            actionText: onClear ? 'Clear Filters' : null,
            onAction: onClear
        });
    },

    /**
     * Show "No Data" message for empty table
     * @param {HTMLElement|string} tableBody - Table body element or selector
     * @param {number} colspan - Number of columns to span
     */
    showEmptyTable(tableBody, colspan = 1) {
        const tbodyEl = typeof tableBody === 'string' 
            ? document.querySelector(tableBody) 
            : tableBody;

        if (!tbodyEl) {
            console.warn('No data fallback: Table body not found');
            return;
        }

        const noDataHTML = `
            <tr class="no-data-row">
                <td colspan="${colspan}" class="text-center py-5">
                    <div class="no-data-fallback-inline">
                        <div class="no-data-icon-small">📋</div>
                        <div class="no-data-message-small">No data available</div>
                    </div>
                </td>
            </tr>
        `;

        tbodyEl.innerHTML = noDataHTML;
    },

    /**
     * Clear no data message from container
     * @param {HTMLElement|string} container - Container element or selector
     */
    clear(container) {
        const containerEl = typeof container === 'string' 
            ? document.querySelector(container) 
            : container;

        if (!containerEl) {
            return;
        }

        const noDataEl = containerEl.querySelector('.no-data-fallback');
        if (noDataEl) {
            noDataEl.remove();
        }
    }
};

// Global helper function
function showNoDataMessage(container, options) {
    NoDataFallback.show(container, options);
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { NoDataFallback, showNoDataMessage };
}
