/**
 * PREE AI - Integrity Alerts JavaScript
 * Handles integrity alert management, evidence viewing, and teacher actions
 */

// Mock data for integrity alerts
const mockIntegrityAlerts = [
    {
        id: 'alert_001',
        studentId: 'student_001',
        studentName: 'Bob Smith',
        assignmentId: 'assign_001',
        assignmentTitle: 'Essay: The Impact of Climate Change',
        submissionDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        originalityScore: 45,
        severity: 'critical',
        type: 'originality',
        status: 'pending',
        matchedSources: [
            {
                source: 'Wikipedia - Climate Change',
                url: 'https://en.wikipedia.org/wiki/Climate_change',
                similarity: 85,
                matchedText: 'Climate change refers to long-term shifts in temperatures and weather patterns. These shifts may be natural, but since the 1800s, human activities have been the main driver of climate change.'
            },
            {
                source: 'NASA Climate Change',
                url: 'https://climate.nasa.gov/',
                similarity: 72,
                matchedText: 'The current warming trend is of particular significance because it is unequivocally the result of human activity since the mid-20th century.'
            }
        ],
        citationErrors: [
            {
                type: 'missing',
                text: 'Climate change refers to long-term shifts in temperatures and weather patterns.',
                issue: 'Missing citation for quoted text'
            },
            {
                type: 'format',
                citation: 'Smith 2020',
                issue: 'Incorrect format - should be (Smith, 2020)',
                suggestion: '(Smith, J., 2020)'
            }
        ],
        studentSubmission: 'Climate change refers to long-term shifts in temperatures and weather patterns. These shifts may be natural, but since the 1800s, human activities have been the main driver of climate change. The current warming trend is of particular significance because it is unequivocally the result of human activity since the mid-20th century. According to Smith 2020, the effects are becoming more severe each year.',
        teacherNotes: ''
    },
    {
        id: 'alert_002',
        studentId: 'student_002',
        studentName: 'David Brown',
        assignmentId: 'assign_002',
        assignmentTitle: 'Programming Assignment: Binary Search Tree',
        submissionDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        originalityScore: 62,
        severity: 'high',
        type: 'pattern',
        status: 'pending',
        matchedSources: [
            {
                source: 'GeeksforGeeks - BST Implementation',
                url: 'https://www.geeksforgeeks.org/binary-search-tree/',
                similarity: 78,
                matchedText: 'class Node { constructor(data) { this.data = data; this.left = null; this.right = null; } }'
            }
        ],
        citationErrors: [],
        studentSubmission: 'class Node { constructor(data) { this.data = data; this.left = null; this.right = null; } } // Implementation of binary search tree',
        teacherNotes: ''
    },
    {
        id: 'alert_003',
        studentId: 'student_003',
        studentName: 'Emma Wilson',
        assignmentId: 'assign_003',
        assignmentTitle: 'Lab Report: Chemical Reactions',
        submissionDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        originalityScore: 68,
        severity: 'medium',
        type: 'citation',
        status: 'reviewing',
        matchedSources: [],
        citationErrors: [
            {
                type: 'format',
                citation: 'Johnson, M. 2019. Chemistry Basics',
                issue: 'Missing parentheses around year',
                suggestion: 'Johnson, M. (2019). Chemistry Basics.'
            },
            {
                type: 'format',
                citation: 'Williams and Brown 2021',
                issue: 'Missing ampersand and parentheses',
                suggestion: 'Williams, R., & Brown, T. (2021)'
            }
        ],
        studentSubmission: 'The chemical reaction proceeded as expected. According to Johnson, M. 2019. Chemistry Basics, the reaction rate depends on temperature. Williams and Brown 2021 confirmed these findings in their study.',
        teacherNotes: 'Student has good content but needs to work on citation formatting.'
    }
];

// State
let currentAlerts = [];
let currentAlert = null;
let filters = {
    search: '',
    severity: 'all',
    status: 'pending',
    type: 'all'
};

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeIntegrityAlerts();
    setupEventListeners();
    loadAlerts();
});

function initializeIntegrityAlerts() {
    // Initialize sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }
}

function setupEventListeners() {
    // Search and filters
    document.getElementById('alertSearch')?.addEventListener('input', handleFilterChange);
    document.getElementById('severityFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('statusFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('typeFilter')?.addEventListener('change', handleFilterChange);
    document.getElementById('refreshBtn')?.addEventListener('click', loadAlerts);

    // Modal action buttons
    document.getElementById('approveBtn')?.addEventListener('click', () => handleAlertAction('approve'));
    document.getElementById('flagForReviewBtn')?.addEventListener('click', () => handleAlertAction('review'));
    document.getElementById('rejectBtn')?.addEventListener('click', () => handleAlertAction('reject'));
}

function handleFilterChange() {
    filters.search = document.getElementById('alertSearch')?.value.toLowerCase() || '';
    filters.severity = document.getElementById('severityFilter')?.value || 'all';
    filters.status = document.getElementById('statusFilter')?.value || 'all';
    filters.type = document.getElementById('typeFilter')?.value || 'all';
    
    filterAndDisplayAlerts();
}

function loadAlerts() {
    currentAlerts = [...mockIntegrityAlerts];
    updateSummaryCards();
    filterAndDisplayAlerts();
}

function updateSummaryCards() {
    const pending = currentAlerts.filter(a => a.status === 'pending').length;
    const reviewing = currentAlerts.filter(a => a.status === 'reviewing').length;
    const resolvedToday = currentAlerts.filter(a => a.status === 'resolved').length;
    const avgOriginality = currentAlerts.length > 0 
        ? Math.round(currentAlerts.reduce((sum, a) => sum + a.originalityScore, 0) / currentAlerts.length)
        : 0;

    document.getElementById('pendingAlertsCount').textContent = pending;
    document.getElementById('reviewingAlertsCount').textContent = reviewing;
    document.getElementById('resolvedTodayCount').textContent = resolvedToday;
    document.getElementById('avgOriginalityScore').textContent = `${avgOriginality}%`;
}

function filterAndDisplayAlerts() {
    let filtered = currentAlerts.filter(alert => {
        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            if (!alert.studentName.toLowerCase().includes(searchLower) && 
                !alert.assignmentTitle.toLowerCase().includes(searchLower)) {
                return false;
            }
        }

        // Severity filter
        if (filters.severity !== 'all' && alert.severity !== filters.severity) {
            return false;
        }

        // Status filter
        if (filters.status !== 'all' && alert.status !== filters.status) {
            return false;
        }

        // Type filter
        if (filters.type !== 'all' && alert.type !== filters.type) {
            return false;
        }

        return true;
    });

    displayAlerts(filtered);
}

function displayAlerts(alerts) {
    const alertsList = document.getElementById('alertsList');
    if (!alertsList) return;

    if (alerts.length === 0) {
        alertsList.innerHTML = `
            <div class="text-center py-5">
                <i class="bi bi-shield-check" style="font-size: 3rem; color: var(--success);"></i>
                <p class="text-muted mt-3">No integrity alerts found</p>
            </div>
        `;
        return;
    }

    alertsList.innerHTML = alerts.map(alert => createAlertCard(alert)).join('');

    // Add click handlers
    alerts.forEach(alert => {
        const card = document.getElementById(`alert-${alert.id}`);
        if (card) {
            card.addEventListener('click', () => openEvidenceViewer(alert));
        }
    });
}

function createAlertCard(alert) {
    const severityClass = getSeverityClass(alert.severity);
    const severityIcon = getSeverityIcon(alert.severity);
    const typeLabel = getTypeLabel(alert.type);
    const statusBadge = getStatusBadge(alert.status);
    const timeAgo = getTimeAgo(alert.submissionDate);

    return `
        <div class="alert-card ${severityClass}" id="alert-${alert.id}" style="cursor: pointer;">
            <div class="alert-card-header">
                <div class="d-flex align-items-start justify-content-between">
                    <div class="d-flex align-items-start">
                        <div class="alert-severity-icon ${severityClass}">
                            <i class="bi bi-${severityIcon}"></i>
                        </div>
                        <div class="ms-3">
                            <h6 class="mb-1">${alert.studentName}</h6>
                            <p class="text-muted mb-1">${alert.assignmentTitle}</p>
                            <div class="d-flex gap-2 align-items-center">
                                <span class="badge bg-${severityClass}">${alert.severity.toUpperCase()}</span>
                                <span class="badge bg-secondary">${typeLabel}</span>
                                ${statusBadge}
                                <small class="text-muted">${timeAgo}</small>
                            </div>
                        </div>
                    </div>
                    <div class="text-end">
                        <div class="originality-badge ${getOriginalityClass(alert.originalityScore)}">
                            ${alert.originalityScore}%
                        </div>
                        <small class="text-muted d-block mt-1">Originality</small>
                    </div>
                </div>
            </div>
            <div class="alert-card-body">
                <div class="row g-3">
                    <div class="col-md-6">
                        <div class="alert-detail">
                            <i class="bi bi-file-earmark-text me-2"></i>
                            <strong>Matched Sources:</strong> ${alert.matchedSources.length}
                        </div>
                    </div>
                    <div class="col-md-6">
                        <div class="alert-detail">
                            <i class="bi bi-exclamation-triangle me-2"></i>
                            <strong>Citation Errors:</strong> ${alert.citationErrors.length}
                        </div>
                    </div>
                </div>
                ${alert.teacherNotes ? `
                    <div class="mt-3">
                        <div class="teacher-notes-preview">
                            <i class="bi bi-sticky me-2"></i>
                            <strong>Notes:</strong> ${alert.teacherNotes.substring(0, 100)}${alert.teacherNotes.length > 100 ? '...' : ''}
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="alert-card-footer">
                <button class="btn btn-sm btn-glass" onclick="event.stopPropagation(); openEvidenceViewer(${JSON.stringify(alert).replace(/"/g, '&quot;')})">
                    <i class="bi bi-eye me-1"></i> View Evidence
                </button>
            </div>
        </div>
    `;
}

function openEvidenceViewer(alert) {
    if (typeof alert === 'string') {
        alert = JSON.parse(alert);
    }
    
    currentAlert = alert;
    
    // Populate modal
    document.getElementById('modalStudentName').textContent = alert.studentName;
    document.getElementById('modalAssignmentTitle').textContent = alert.assignmentTitle;
    
    // Originality score
    const scoreElement = document.querySelector('#modalOriginalityScore .score-value');
    const scoreCircle = document.querySelector('#modalOriginalityScore .score-circle');
    if (scoreElement && scoreCircle) {
        scoreElement.textContent = `${alert.originalityScore}%`;
        scoreCircle.className = `score-circle ${getOriginalityClass(alert.originalityScore)}`;
    }
    
    // Matched sources
    displayMatchedSources(alert.matchedSources);
    
    // Side-by-side comparison
    if (alert.matchedSources.length > 0) {
        document.getElementById('comparisonSection').style.display = 'block';
        document.getElementById('studentSubmissionText').innerHTML = highlightMatchedText(
            alert.studentSubmission,
            alert.matchedSources[0].matchedText
        );
        document.getElementById('matchedSourceText').innerHTML = `
            <div class="mb-2">
                <strong>Source:</strong> <a href="${alert.matchedSources[0].url}" target="_blank">${alert.matchedSources[0].source}</a>
            </div>
            <div class="matched-text-highlight">${alert.matchedSources[0].matchedText}</div>
        `;
    } else {
        document.getElementById('comparisonSection').style.display = 'none';
    }
    
    // Citation errors
    displayCitationErrors(alert.citationErrors);
    
    // Teacher notes
    document.getElementById('teacherNotes').value = alert.teacherNotes || '';
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('evidenceModal'));
    modal.show();
}

function displayMatchedSources(sources) {
    const container = document.getElementById('modalMatchedSources');
    if (!container) return;
    
    if (sources.length === 0) {
        container.innerHTML = '<p class="text-muted">No matched sources found</p>';
        return;
    }
    
    container.innerHTML = `
        <h6 class="mb-3">Matched Sources (${sources.length})</h6>
        ${sources.map((source, index) => `
            <div class="matched-source-item mb-3">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <strong>${index + 1}. ${source.source}</strong>
                        <br>
                        <a href="${source.url}" target="_blank" class="text-primary small">
                            <i class="bi bi-link-45deg"></i> ${source.url}
                        </a>
                    </div>
                    <span class="badge ${source.similarity > 80 ? 'bg-danger' : source.similarity > 60 ? 'bg-warning' : 'bg-info'}">
                        ${source.similarity}% Match
                    </span>
                </div>
                <div class="matched-text-preview">
                    "${source.matchedText}"
                </div>
            </div>
        `).join('')}
    `;
}

function displayCitationErrors(errors) {
    const container = document.getElementById('modalCitationErrors');
    if (!container) return;
    
    if (errors.length === 0) {
        container.innerHTML = `
            <div class="text-center py-3">
                <i class="bi bi-check-circle text-success" style="font-size: 2rem;"></i>
                <p class="text-muted mt-2">No citation errors found</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <h6 class="mb-3">Citation Errors (${errors.length})</h6>
        ${errors.map((error, index) => `
            <div class="citation-error-item mb-3">
                <div class="d-flex align-items-start">
                    <div class="citation-error-icon ${error.type === 'missing' ? 'danger' : 'warning'}">
                        <i class="bi bi-${error.type === 'missing' ? 'exclamation-triangle' : 'info-circle'}"></i>
                    </div>
                    <div class="flex-grow-1 ms-3">
                        <div class="citation-error-type mb-1">
                            <span class="badge ${error.type === 'missing' ? 'bg-danger' : 'bg-warning'}">
                                ${error.type === 'missing' ? 'Missing Citation' : 'Format Error'}
                            </span>
                        </div>
                        ${error.text ? `
                            <div class="citation-error-text mb-2">
                                <strong>Text:</strong> "${error.text}"
                            </div>
                        ` : ''}
                        ${error.citation ? `
                            <div class="citation-error-citation mb-2">
                                <strong>Citation:</strong> <code>${error.citation}</code>
                            </div>
                        ` : ''}
                        <div class="citation-error-issue mb-2">
                            <strong>Issue:</strong> ${error.issue}
                        </div>
                        ${error.suggestion ? `
                            <div class="citation-error-suggestion">
                                <i class="bi bi-lightbulb text-warning me-1"></i>
                                <strong>Suggestion:</strong> <code>${error.suggestion}</code>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `).join('')}
    `;
}

function highlightMatchedText(fullText, matchedText) {
    const index = fullText.indexOf(matchedText);
    if (index === -1) return fullText;
    
    const before = fullText.substring(0, index);
    const match = fullText.substring(index, index + matchedText.length);
    const after = fullText.substring(index + matchedText.length);
    
    return `${before}<span class="matched-text-highlight">${match}</span>${after}`;
}

function handleAlertAction(action) {
    if (!currentAlert) return;
    
    const notes = document.getElementById('teacherNotes')?.value || '';
    
    // Update alert status
    const alertIndex = currentAlerts.findIndex(a => a.id === currentAlert.id);
    if (alertIndex !== -1) {
        currentAlerts[alertIndex].teacherNotes = notes;
        
        switch(action) {
            case 'approve':
                currentAlerts[alertIndex].status = 'resolved';
                showNotification(`Submission approved for ${currentAlert.studentName}`, 'success');
                break;
            case 'review':
                currentAlerts[alertIndex].status = 'reviewing';
                showNotification(`Submission flagged for review: ${currentAlert.studentName}`, 'warning');
                break;
            case 'reject':
                currentAlerts[alertIndex].status = 'resolved';
                showNotification(`Submission rejected for ${currentAlert.studentName}`, 'danger');
                break;
        }
    }
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('evidenceModal'));
    if (modal) modal.hide();
    
    // Refresh display
    updateSummaryCards();
    filterAndDisplayAlerts();
}

// Helper functions
function getSeverityClass(severity) {
    const classes = {
        'critical': 'danger',
        'high': 'warning',
        'medium': 'info'
    };
    return classes[severity] || 'secondary';
}

function getSeverityIcon(severity) {
    const icons = {
        'critical': 'exclamation-triangle-fill',
        'high': 'exclamation-triangle',
        'medium': 'info-circle'
    };
    return icons[severity] || 'info-circle';
}

function getTypeLabel(type) {
    const labels = {
        'originality': 'Low Originality',
        'citation': 'Citation Errors',
        'pattern': 'Suspicious Pattern'
    };
    return labels[type] || type;
}

function getStatusBadge(status) {
    const badges = {
        'pending': '<span class="badge bg-danger">Pending</span>',
        'reviewing': '<span class="badge bg-warning">Under Review</span>',
        'resolved': '<span class="badge bg-success">Resolved</span>'
    };
    return badges[status] || '';
}

function getOriginalityClass(score) {
    if (score < 60) return 'danger';
    if (score < 70) return 'warning';
    return 'success';
}

function getTimeAgo(date) {
    const now = new Date();
    const diff = now - new Date(date);
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
}

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}

// Make openEvidenceViewer globally accessible
window.openEvidenceViewer = openEvidenceViewer;
