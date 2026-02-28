/**
 * PREE AI - Scholarship Discovery Interface
 * Handles scholarship search, filtering, and display
 */

(function() {
    // State management
    let allScholarships = [];
    let filteredScholarships = [];
    let savedScholarships = new Set();
    let currentPage = 1;
    const itemsPerPage = 10;
    let currentSort = 'eligibility';

    // Initialize on page load
    initializeScholarshipPage();

    /**
     * Initialize scholarship discovery page
     */
    function initializeScholarshipPage() {
        // Generate mock scholarship data
        allScholarships = MockAPI.generateScholarships(50);
        filteredScholarships = [...allScholarships];

        // Load saved scholarships from localStorage
        loadSavedScholarships();

        // Render initial scholarships
        renderScholarships();

        // Setup event listeners
        setupEventListeners();

        // Setup sidebar toggle for mobile
        setupSidebarToggle();
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Search functionality
        const searchInput = document.getElementById('scholarshipSearch');
        const searchBtn = document.getElementById('searchBtn');

        searchInput.addEventListener('input', handleSearchInput);
        searchInput.addEventListener('focus', () => {
            if (searchInput.value.length > 0) {
                showSearchSuggestions(searchInput.value);
            }
        });
        searchInput.addEventListener('blur', () => {
            setTimeout(() => hideSuggestions(), 200);
        });

        searchBtn.addEventListener('click', () => {
            performSearch(searchInput.value);
        });

        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch(searchInput.value);
            }
        });

        // Filter buttons
        document.getElementById('applyFilters').addEventListener('click', applyFilters);
        document.getElementById('clearFilters').addEventListener('click', clearFilters);

        // Sort dropdown
        document.querySelectorAll('[data-sort]').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                currentSort = e.target.dataset.sort;
                sortScholarships();
                renderScholarships();
            });
        });
    }

    /**
     * Handle search input with debouncing
     */
    let searchTimeout;
    function handleSearchInput(e) {
        clearTimeout(searchTimeout);
        const query = e.target.value;

        if (query.length > 2) {
            searchTimeout = setTimeout(() => {
                showSearchSuggestions(query);
            }, 300);
        } else {
            hideSuggestions();
        }
    }

    /**
     * Show search suggestions
     */
    function showSearchSuggestions(query) {
        const suggestions = document.getElementById('searchSuggestions');
        const matches = allScholarships
            .filter(s => 
                s.name.toLowerCase().includes(query.toLowerCase()) ||
                s.organization.toLowerCase().includes(query.toLowerCase()) ||
                s.category.toLowerCase().includes(query.toLowerCase())
            )
            .slice(0, 5);

        if (matches.length > 0) {
            suggestions.innerHTML = matches.map(s => `
                <div class="suggestion-item" data-scholarship-id="${s.id}">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <div style="font-weight: 600; color: var(--text-primary);">${s.name}</div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">${s.organization}</div>
                        </div>
                        <span class="badge bg-primary">${s.eligibilityScore}%</span>
                    </div>
                </div>
            `).join('');

            suggestions.classList.add('show');

            // Add click handlers to suggestions
            suggestions.querySelectorAll('.suggestion-item').forEach(item => {
                item.addEventListener('click', () => {
                    const scholarshipId = item.dataset.scholarshipId;
                    const scholarship = allScholarships.find(s => s.id === scholarshipId);
                    if (scholarship) {
                        document.getElementById('scholarshipSearch').value = scholarship.name;
                        performSearch(scholarship.name);
                        hideSuggestions();
                    }
                });
            });
        } else {
            hideSuggestions();
        }
    }

    /**
     * Hide search suggestions
     */
    function hideSuggestions() {
        const suggestions = document.getElementById('searchSuggestions');
        suggestions.classList.remove('show');
    }

    /**
     * Perform search
     */
    function performSearch(query) {
        if (!query || query.trim() === '') {
            filteredScholarships = [...allScholarships];
        } else {
            const lowerQuery = query.toLowerCase();
            filteredScholarships = allScholarships.filter(s =>
                s.name.toLowerCase().includes(lowerQuery) ||
                s.organization.toLowerCase().includes(lowerQuery) ||
                s.description.toLowerCase().includes(lowerQuery) ||
                s.category.toLowerCase().includes(lowerQuery) ||
                s.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
            );
        }

        currentPage = 1;
        sortScholarships();
        renderScholarships();
        hideSuggestions();
    }

    /**
     * Apply filters
     */
    function applyFilters() {
        const filters = {
            amount: getCheckedValues('input[id^="amount"]:checked'),
            deadline: getCheckedValues('input[id^="deadline"]:checked'),
            eligibility: getCheckedValues('input[id^="eligibility"]:checked'),
            category: getCheckedValues('input[id^="cat"]:checked')
        };

        filteredScholarships = allScholarships.filter(scholarship => {
            // Amount filter
            if (filters.amount.length > 0) {
                const matchesAmount = filters.amount.some(range => {
                    if (range === '0-1000') return scholarship.amount < 1000;
                    if (range === '1000-5000') return scholarship.amount >= 1000 && scholarship.amount < 5000;
                    if (range === '5000-10000') return scholarship.amount >= 5000 && scholarship.amount < 10000;
                    if (range === '10000+') return scholarship.amount >= 10000;
                    return false;
                });
                if (!matchesAmount) return false;
            }

            // Deadline filter
            if (filters.deadline.length > 0) {
                const daysUntilDeadline = Math.ceil((new Date(scholarship.deadline) - new Date()) / (1000 * 60 * 60 * 24));
                const matchesDeadline = filters.deadline.some(days => {
                    return daysUntilDeadline <= parseInt(days);
                });
                if (!matchesDeadline) return false;
            }

            // Eligibility filter
            if (filters.eligibility.length > 0) {
                const matchesEligibility = filters.eligibility.some(range => {
                    if (range === '90-100') return scholarship.eligibilityScore >= 90;
                    if (range === '75-89') return scholarship.eligibilityScore >= 75 && scholarship.eligibilityScore < 90;
                    if (range === '60-74') return scholarship.eligibilityScore >= 60 && scholarship.eligibilityScore < 75;
                    return false;
                });
                if (!matchesEligibility) return false;
            }

            // Category filter
            if (filters.category.length > 0) {
                const matchesCategory = filters.category.some(cat => 
                    scholarship.category.toLowerCase() === cat.toLowerCase()
                );
                if (!matchesCategory) return false;
            }

            return true;
        });

        currentPage = 1;
        sortScholarships();
        renderScholarships();
    }

    /**
     * Get checked checkbox values
     */
    function getCheckedValues(selector) {
        return Array.from(document.querySelectorAll(selector)).map(cb => cb.value);
    }

    /**
     * Clear all filters
     */
    function clearFilters() {
        document.querySelectorAll('.scholarship-filters input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
        });
        document.getElementById('scholarshipSearch').value = '';
        filteredScholarships = [...allScholarships];
        currentPage = 1;
        sortScholarships();
        renderScholarships();
    }

    /**
     * Sort scholarships
     */
    function sortScholarships() {
        filteredScholarships.sort((a, b) => {
            switch (currentSort) {
                case 'eligibility':
                    return b.eligibilityScore - a.eligibilityScore;
                case 'amount':
                    return b.amount - a.amount;
                case 'deadline':
                    return new Date(a.deadline) - new Date(b.deadline);
                case 'name':
                    return a.name.localeCompare(b.name);
                default:
                    return 0;
            }
        });
    }

    /**
     * Render scholarships
     */
    function renderScholarships() {
        const container = document.getElementById('scholarshipCards');
        const resultsCount = document.getElementById('resultsCount');

        // Update results count
        resultsCount.textContent = `Showing ${filteredScholarships.length} scholarship${filteredScholarships.length !== 1 ? 's' : ''}`;

        // Calculate pagination
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        const pageScholarships = filteredScholarships.slice(startIndex, endIndex);

        if (pageScholarships.length === 0) {
            container.innerHTML = `
                <div class="glass-card p-5 text-center">
                    <i class="bi bi-search" style="font-size: 3rem; color: var(--text-secondary);"></i>
                    <h5 class="mt-3 mb-2">No scholarships found</h5>
                    <p class="text-muted">Try adjusting your filters or search terms</p>
                    <button class="btn btn-primary mt-3" onclick="document.getElementById('clearFilters').click()">
                        Clear Filters
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = pageScholarships.map(scholarship => createScholarshipCard(scholarship)).join('');

        // Add event listeners to action buttons
        container.querySelectorAll('.btn-save').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                toggleSaveScholarship(btn.dataset.scholarshipId, btn);
            });
        });

        container.querySelectorAll('.btn-apply').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                applyToScholarship(btn.dataset.scholarshipId);
            });
        });

        // Render pagination
        renderPagination();
    }

    /**
     * Create scholarship card HTML
     */
    function createScholarshipCard(scholarship) {
        const eligibilityClass = getEligibilityClass(scholarship.eligibilityScore);
        const isSaved = savedScholarships.has(scholarship.id);
        const daysUntilDeadline = Math.ceil((new Date(scholarship.deadline) - new Date()) / (1000 * 60 * 60 * 24));
        const isUrgent = daysUntilDeadline <= 14;

        return `
            <div class="scholarship-card" data-scholarship-id="${scholarship.id}">
                <div class="scholarship-header">
                    <div>
                        <h3 class="scholarship-title">${scholarship.name}</h3>
                        <div class="scholarship-organization">${scholarship.organization}</div>
                    </div>
                    <div class="eligibility-badge ${eligibilityClass}">
                        ${scholarship.eligibilityScore}% Match
                    </div>
                </div>

                <div class="scholarship-details">
                    <div class="scholarship-detail-item">
                        <i class="bi bi-cash-stack"></i>
                        <div>
                            <div class="scholarship-detail-label">Award Amount</div>
                            <div class="scholarship-detail-value">$${scholarship.amount.toLocaleString()}</div>
                        </div>
                    </div>
                    <div class="scholarship-detail-item">
                        <i class="bi bi-calendar-event"></i>
                        <div>
                            <div class="scholarship-detail-label">Deadline</div>
                            <div class="scholarship-detail-value">
                                ${formatDate(scholarship.deadline)}
                                ${isUrgent ? '<span class="deadline-warning"><i class="bi bi-exclamation-triangle-fill"></i>Urgent</span>' : ''}
                            </div>
                        </div>
                    </div>
                    <div class="scholarship-detail-item">
                        <i class="bi bi-tag"></i>
                        <div>
                            <div class="scholarship-detail-label">Category</div>
                            <div class="scholarship-detail-value">${scholarship.category}</div>
                        </div>
                    </div>
                </div>

                <p class="scholarship-description">${scholarship.description}</p>

                <div class="scholarship-tags">
                    ${scholarship.tags.map(tag => `<span class="scholarship-tag">${tag}</span>`).join('')}
                </div>

                <div class="scholarship-actions">
                    <button class="btn btn-save ${isSaved ? 'saved' : ''}" data-scholarship-id="${scholarship.id}">
                        <i class="bi ${isSaved ? 'bi-bookmark-fill' : 'bi-bookmark'} me-2"></i>
                        ${isSaved ? 'Saved' : 'Save'}
                    </button>
                    <button class="btn btn-apply flex-fill" data-scholarship-id="${scholarship.id}">
                        <i class="bi bi-box-arrow-up-right me-2"></i>Apply Now
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Get eligibility class based on score
     */
    function getEligibilityClass(score) {
        if (score >= 90) return 'excellent';
        if (score >= 75) return 'good';
        return 'fair';
    }

    /**
     * Format date
     */
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    /**
     * Toggle save scholarship
     */
    function toggleSaveScholarship(scholarshipId, button) {
        if (savedScholarships.has(scholarshipId)) {
            savedScholarships.delete(scholarshipId);
            button.classList.remove('saved');
            button.innerHTML = '<i class="bi bi-bookmark me-2"></i>Save';
            showNotification('Scholarship removed from saved list', 'info');
        } else {
            savedScholarships.add(scholarshipId);
            button.classList.add('saved');
            button.innerHTML = '<i class="bi bi-bookmark-fill me-2"></i>Saved';
            showNotification('Scholarship saved successfully!', 'success');
        }
        saveSavedScholarships();
    }

    /**
     * Apply to scholarship
     */
    function applyToScholarship(scholarshipId) {
        const scholarship = allScholarships.find(s => s.id === scholarshipId);
        if (scholarship) {
            showNotification(`Opening application for ${scholarship.name}...`, 'info');
            // In a real application, this would open the application form or external link
            setTimeout(() => {
                window.open(scholarship.applicationUrl || '#', '_blank');
            }, 500);
        }
    }

    /**
     * Render pagination
     */
    function renderPagination() {
        const pagination = document.getElementById('pagination');
        const totalPages = Math.ceil(filteredScholarships.length / itemsPerPage);

        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '<nav><ul class="pagination">';

        // Previous button
        paginationHTML += `
            <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${currentPage - 1}">
                    <i class="bi bi-chevron-left"></i>
                </a>
            </li>
        `;

        // Page numbers
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
                paginationHTML += `
                    <li class="page-item ${i === currentPage ? 'active' : ''}">
                        <a class="page-link" href="#" data-page="${i}">${i}</a>
                    </li>
                `;
            } else if (i === currentPage - 2 || i === currentPage + 2) {
                paginationHTML += '<li class="page-item disabled"><span class="page-link">...</span></li>';
            }
        }

        // Next button
        paginationHTML += `
            <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${currentPage + 1}">
                    <i class="bi bi-chevron-right"></i>
                </a>
            </li>
        `;

        paginationHTML += '</ul></nav>';
        pagination.innerHTML = paginationHTML;

        // Add click handlers
        pagination.querySelectorAll('.page-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = parseInt(e.currentTarget.dataset.page);
                if (page && page !== currentPage && page >= 1 && page <= totalPages) {
                    currentPage = page;
                    renderScholarships();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        });
    }

    /**
     * Load saved scholarships from localStorage
     */
    function loadSavedScholarships() {
        const saved = localStorage.getItem('savedScholarships');
        if (saved) {
            savedScholarships = new Set(JSON.parse(saved));
        }
    }

    /**
     * Save saved scholarships to localStorage
     */
    function saveSavedScholarships() {
        localStorage.setItem('savedScholarships', JSON.stringify([...savedScholarships]));
    }

    /**
     * Setup sidebar toggle for mobile
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');

        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('show');
            });
        }
    }

    /**
     * Show notification
     */
    function showNotification(message, type = 'info') {
        if (typeof toast !== 'undefined') {
            toast[type](message);
        } else if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }

})();