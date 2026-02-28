// Assignment Management JavaScript
// Handles assignment creation, management, rubric building, and analytics

// Mock data for development
const mockClasses = [
    { id: 'class-1', name: 'Computer Science 101', students: 32 },
    { id: 'class-2', name: 'Mathematics 201', students: 28 },
    { id: 'class-3', name: 'Physics 301', students: 25 }
];

const mockAssignments = [
    {
        id: 1,
        title: 'Essay: Impact of AI on Society',
        type: 'essay',
        dueDate: '2024-03-15T23:59',
        submissions: 28,
        totalStudents: 32,
        avgScore: 85,
        integrityMode: true,
        approvalGate: true,
        approvalStatus: 'pending',
        status: 'active',
        rubric: [
            { criterion: 'Thesis Statement', points: 20 },
            { criterion: 'Supporting Evidence', points: 30 },
            { criterion: 'Organization', points: 20 },
            { criterion: 'Grammar & Style', points: 15 },
            { criterion: 'Citations', points: 15 }
        ],
        analytics: {
            submissionRate: 87.5,
            avgOriginality: 82,
            integrityFlags: 2,
            scoreDistribution: [2, 5, 8, 12, 5],
            submissionTimeline: [3, 5, 8, 7, 5]
        }
    },
    {
        id: 2,
        title: 'Code: Binary Search Tree Implementation',
        type: 'code',
        dueDate: '2024-03-20T23:59',
        submissions: 25,
        totalStudents: 32,
        avgScore: 78,
        integrityMode: true,
        approvalGate: false,
        approvalStatus: 'approved',
        status: 'active',
        rubric: [
            { criterion: 'Correctness', points: 40 },
            { criterion: 'Code Quality', points: 30 },
            { criterion: 'Efficiency', points: 20 },
            { criterion: 'Documentation', points: 10 }
        ],
        analytics: {
            submissionRate: 78.1,
            avgOriginality: 75,
            integrityFlags: 4,
            scoreDistribution: [3, 7, 10, 4, 1],
            submissionTimeline: [2, 4, 6, 8, 5]
        }
    },
    {
        id: 3,
        title: 'Presentation: Climate Change Solutions',
        type: 'presentation',
        dueDate: '2024-03-25T23:59',
        submissions: 0,
        totalStudents: 32,
        avgScore: 0,
        integrityMode: false,
        approvalGate: false,
        approvalStatus: 'not_required',
        status: 'draft',
        rubric: [
            { criterion: 'Content', points: 40 },
            { criterion: 'Visual Design', points: 25 },
            { criterion: 'Delivery', points: 25 },
            { criterion: 'Q&A', points: 10 }
        ],
        analytics: {
            submissionRate: 0,
            avgOriginality: 0,
            integrityFlags: 0,
            scoreDistribution: [0, 0, 0, 0, 0],
            submissionTimeline: [0, 0, 0, 0, 0]
        }
    }
];

// State
let currentClass = null;
let currentAssignment = null;
let rubricCriteriaCount = 0;
let scoreChart = null;
let timelineChart = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeAssignmentManagement();
    setupEventListeners();
    loadClasses();
    updateStatistics();
});

function initializeAssignmentManagement() {
    // Initialize sidebar toggle for mobile
    const sidebarToggle = document.getElementById('assignmentSidebarToggle');
    const sidebar = document.getElementById('assignmentSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }

    // Initialize originality threshold slider
    const originalitySlider = document.getElementById('originalityThreshold');
    const originalityValue = document.getElementById('originalityThresholdValue');
    
    if (originalitySlider && originalityValue) {
        originalitySlider.addEventListener('input', function() {
            originalityValue.textContent = this.value + '%';
        });
    }
}

function setupEventListeners() {
    // Create assignment button
    document.getElementById('createAssignmentBtn')?.addEventListener('click', openCreateAssignmentModal);
    
    // Bulk create button
    document.getElementById('bulkCreateBtn')?.addEventListener('click', openBulkCreateModal);
    
    // Approval gate button
    document.getElementById('approvalGateBtn')?.addEventListener('click', openApprovalGateModal);
    
    // Add criterion button
    document.getElementById('addCriterionBtn')?.addEventListener('click', addRubricCriterion);
    
    // Save draft button
    document.getElementById('saveDraftBtn')?.addEventListener('click', () => saveAssignment('draft'));
    
    // Publish assignment button
    document.getElementById('publishAssignmentBtn')?.addEventListener('click', () => saveAssignment('active'));
    
    // Bulk create confirm button
    document.getElementById('bulkCreateConfirmBtn')?.addEventListener('click', confirmBulkCreate);
    
    // Search and filter
    document.getElementById('assignmentSearch')?.addEventListener('input', filterAssignments);
    document.getElementById('assignmentFilter')?.addEventListener('change', filterAssignments);
}

function loadClasses() {
    const classDropdown = document.getElementById('classDropdown');
    if (!classDropdown) return;

    classDropdown.innerHTML = mockClasses.map(cls => `
        <li>
            <a class="dropdown-item-glass" href="#" data-class-id="${cls.id}">
                ${cls.name}
                <small class="text-muted d-block">${cls.students} students</small>
            </a>
        </li>
    `).join('');

    // Add click handlers
    classDropdown.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const classId = this.dataset.classId;
            selectClass(classId);
        });
    });

    // Select first class by default
    if (mockClasses.length > 0) {
        selectClass(mockClasses[0].id);
    }
}

function selectClass(classId) {
    currentClass = mockClasses.find(c => c.id === classId);
    if (!currentClass) return;

    document.getElementById('selectedClassName').textContent = currentClass.name;
    loadAssignmentList();
    updateStatistics();
}

function updateStatistics() {
    const total = mockAssignments.length;
    const completed = mockAssignments.filter(a => a.status === 'completed').length;
    const pending = mockAssignments.filter(a => a.status === 'active').length;
    
    // Calculate average submission rate
    const avgSubmissionRate = mockAssignments.length > 0
        ? mockAssignments.reduce((sum, a) => sum + (a.submissions / a.totalStudents * 100), 0) / mockAssignments.length
        : 0;

    document.getElementById('totalAssignments').textContent = total;
    document.getElementById('completedAssignments').textContent = completed;
    document.getElementById('pendingAssignments').textContent = pending;
    document.getElementById('avgSubmissionRate').textContent = Math.round(avgSubmissionRate) + '%';
}

function loadAssignmentList() {
    const tbody = document.getElementById('assignmentTableBody');
    if (!tbody) return;

    if (mockAssignments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No assignments found</td></tr>';
        return;
    }

    tbody.innerHTML = mockAssignments.map(assignment => `
        <tr>
            <td>
                <div>
                    <strong>${assignment.title}</strong>
                    <small class="d-block text-muted">${getAssignmentTypeLabel(assignment.type)}</small>
                </div>
            </td>
            <td>${formatDate(assignment.dueDate)}</td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="progress flex-grow-1 me-2" style="height: 8px; width: 80px;">
                        <div class="progress-bar bg-info" 
                             style="width: ${(assignment.submissions / assignment.totalStudents * 100)}%"></div>
                    </div>
                    <span>${assignment.submissions}/${assignment.totalStudents}</span>
                </div>
            </td>
            <td>${assignment.avgScore > 0 ? assignment.avgScore : '-'}</td>
            <td>
                <span class="badge ${assignment.integrityMode ? 'bg-success' : 'bg-secondary'}">
                    ${assignment.integrityMode ? 'Enabled' : 'Disabled'}
                </span>
            </td>
            <td>
                <span class="badge ${getApprovalBadgeClass(assignment.approvalStatus)}">
                    ${getApprovalStatusLabel(assignment.approvalStatus)}
                </span>
            </td>
            <td>
                <span class="badge ${getStatusBadgeClass(assignment.status)}">
                    ${assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                </span>
            </td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-glass" onclick="viewAssignmentAnalytics(${assignment.id})" title="View Analytics">
                        <i class="bi bi-graph-up"></i>
                    </button>
                    <button class="btn btn-glass" onclick="editAssignment(${assignment.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-glass" onclick="duplicateAssignment(${assignment.id})" title="Duplicate">
                        <i class="bi bi-files"></i>
                    </button>
                    ${assignment.approvalGate && assignment.approvalStatus === 'pending' ? `
                        <button class="btn btn-glass text-success" onclick="approveAssignment(${assignment.id})" title="Approve">
                            <i class="bi bi-check-circle"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

function getAssignmentTypeLabel(type) {
    const labels = {
        'essay': 'Essay',
        'code': 'Code',
        'presentation': 'Presentation',
        'lab': 'Lab Report',
        'quiz': 'Quiz'
    };
    return labels[type] || type;
}

function getApprovalBadgeClass(status) {
    const classes = {
        'pending': 'bg-warning',
        'approved': 'bg-success',
        'not_required': 'bg-secondary'
    };
    return classes[status] || 'bg-secondary';
}

function getApprovalStatusLabel(status) {
    const labels = {
        'pending': 'Pending',
        'approved': 'Approved',
        'not_required': 'Not Required'
    };
    return labels[status] || status;
}

function getStatusBadgeClass(status) {
    const classes = {
        'active': 'bg-success',
        'completed': 'bg-info',
        'draft': 'bg-secondary'
    };
    return classes[status] || 'bg-secondary';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function filterAssignments() {
    const searchTerm = document.getElementById('assignmentSearch')?.value.toLowerCase() || '';
    const filterValue = document.getElementById('assignmentFilter')?.value || 'all';
    
    let filteredAssignments = mockAssignments;
    
    // Apply search filter
    if (searchTerm) {
        filteredAssignments = filteredAssignments.filter(a => 
            a.title.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply status filter
    if (filterValue !== 'all') {
        filteredAssignments = filteredAssignments.filter(a => a.status === filterValue);
    }
    
    // Update table
    const tbody = document.getElementById('assignmentTableBody');
    if (!tbody) return;
    
    if (filteredAssignments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No assignments found</td></tr>';
        return;
    }
    
    tbody.innerHTML = filteredAssignments.map(assignment => `
        <tr>
            <td>
                <div>
                    <strong>${assignment.title}</strong>
                    <small class="d-block text-muted">${getAssignmentTypeLabel(assignment.type)}</small>
                </div>
            </td>
            <td>${formatDate(assignment.dueDate)}</td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="progress flex-grow-1 me-2" style="height: 8px; width: 80px;">
                        <div class="progress-bar bg-info" 
                             style="width: ${(assignment.submissions / assignment.totalStudents * 100)}%"></div>
                    </div>
                    <span>${assignment.submissions}/${assignment.totalStudents}</span>
                </div>
            </td>
            <td>${assignment.avgScore > 0 ? assignment.avgScore : '-'}</td>
            <td>
                <span class="badge ${assignment.integrityMode ? 'bg-success' : 'bg-secondary'}">
                    ${assignment.integrityMode ? 'Enabled' : 'Disabled'}
                </span>
            </td>
            <td>
                <span class="badge ${getApprovalBadgeClass(assignment.approvalStatus)}">
                    ${getApprovalStatusLabel(assignment.approvalStatus)}
                </span>
            </td>
            <td>
                <span class="badge ${getStatusBadgeClass(assignment.status)}">
                    ${assignment.status.charAt(0).toUpperCase() + assignment.status.slice(1)}
                </span>
            </td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-glass" onclick="viewAssignmentAnalytics(${assignment.id})" title="View Analytics">
                        <i class="bi bi-graph-up"></i>
                    </button>
                    <button class="btn btn-glass" onclick="editAssignment(${assignment.id})" title="Edit">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-glass" onclick="duplicateAssignment(${assignment.id})" title="Duplicate">
                        <i class="bi bi-files"></i>
                    </button>
                    ${assignment.approvalGate && assignment.approvalStatus === 'pending' ? `
                        <button class="btn btn-glass text-success" onclick="approveAssignment(${assignment.id})" title="Approve">
                            <i class="bi bi-check-circle"></i>
                        </button>
                    ` : ''}
                </div>
            </td>
        </tr>
    `).join('');
}

// Modal Functions
function openCreateAssignmentModal() {
    const modal = new bootstrap.Modal(document.getElementById('createAssignmentModal'));
    
    // Reset form
    document.getElementById('createAssignmentForm').reset();
    document.getElementById('rubricCriteria').innerHTML = '';
    rubricCriteriaCount = 0;
    
    // Add default rubric criteria
    addRubricCriterion();
    
    modal.show();
}

function addRubricCriterion() {
    rubricCriteriaCount++;
    const container = document.getElementById('rubricCriteria');
    
    const criterionHtml = `
        <div class="rubric-criterion mb-3" data-criterion-id="${rubricCriteriaCount}">
            <div class="row g-2">
                <div class="col-md-7">
                    <input type="text" class="form-control" placeholder="Criterion name" required>
                </div>
                <div class="col-md-3">
                    <input type="number" class="form-control" placeholder="Points" min="0" required>
                </div>
                <div class="col-md-2">
                    <button type="button" class="btn btn-glass w-100" onclick="removeCriterion(${rubricCriteriaCount})">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', criterionHtml);
}

window.removeCriterion = function(criterionId) {
    const criterion = document.querySelector(`[data-criterion-id="${criterionId}"]`);
    if (criterion) {
        criterion.remove();
    }
};

function saveAssignment(status) {
    const form = document.getElementById('createAssignmentForm');
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    // Collect form data
    const assignmentData = {
        title: document.getElementById('assignmentTitle').value,
        description: document.getElementById('assignmentDescription').value,
        dueDate: document.getElementById('assignmentDueDate').value,
        type: document.getElementById('assignmentType').value,
        integrityMode: document.getElementById('integrityModeToggle').checked,
        approvalGate: document.getElementById('approvalGateToggle').checked,
        originalityThreshold: document.getElementById('originalityThreshold').value,
        totalPoints: document.getElementById('totalPoints').value,
        status: status,
        rubric: collectRubricData()
    };
    
    console.log('Saving assignment:', assignmentData);
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('createAssignmentModal'));
    modal.hide();
    
    // Show success message
    showNotification(`Assignment ${status === 'draft' ? 'saved as draft' : 'published'} successfully!`, 'success');
    
    // Reload assignment list
    setTimeout(() => {
        loadAssignmentList();
        updateStatistics();
    }, 500);
}

function collectRubricData() {
    const criteria = [];
    const criterionElements = document.querySelectorAll('.rubric-criterion');
    
    criterionElements.forEach(element => {
        const nameInput = element.querySelector('input[type="text"]');
        const pointsInput = element.querySelector('input[type="number"]');
        
        if (nameInput && pointsInput && nameInput.value && pointsInput.value) {
            criteria.push({
                criterion: nameInput.value,
                points: parseInt(pointsInput.value)
            });
        }
    });
    
    return criteria;
}

function openBulkCreateModal() {
    const modal = new bootstrap.Modal(document.getElementById('bulkCreateModal'));
    
    // Populate template select
    const templateSelect = document.getElementById('bulkTemplateSelect');
    templateSelect.innerHTML = '<option value="">Choose existing assignment...</option>' +
        mockAssignments.map(a => `<option value="${a.id}">${a.title}</option>`).join('');
    
    // Populate class selection
    const classSelection = document.getElementById('bulkClassSelection');
    classSelection.innerHTML = mockClasses.map(cls => `
        <div class="form-check">
            <input class="form-check-input" type="checkbox" value="${cls.id}" id="bulk-class-${cls.id}">
            <label class="form-check-label" for="bulk-class-${cls.id}">
                ${cls.name} (${cls.students} students)
            </label>
        </div>
    `).join('');
    
    modal.show();
}

function confirmBulkCreate() {
    const templateId = document.getElementById('bulkTemplateSelect').value;
    const selectedClasses = Array.from(document.querySelectorAll('#bulkClassSelection input:checked'))
        .map(cb => cb.value);
    const dueDate = document.getElementById('bulkDueDate').value;
    
    if (!templateId) {
        showNotification('Please select an assignment template', 'warning');
        return;
    }
    
    if (selectedClasses.length === 0) {
        showNotification('Please select at least one class', 'warning');
        return;
    }
    
    console.log('Bulk creating assignment:', { templateId, selectedClasses, dueDate });
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('bulkCreateModal'));
    modal.hide();
    
    // Show success message
    showNotification(`Assignment created for ${selectedClasses.length} classes!`, 'success');
}

function openApprovalGateModal() {
    const modal = new bootstrap.Modal(document.getElementById('approvalGateModal'));
    
    // Populate approval gates
    const tbody = document.getElementById('approvalGateTableBody');
    const pendingApprovals = mockAssignments.filter(a => a.approvalGate);
    
    if (pendingApprovals.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">No assignments with approval gates</td></tr>';
    } else {
        tbody.innerHTML = pendingApprovals.map(assignment => `
            <tr>
                <td>${assignment.title}</td>
                <td>
                    <span class="badge ${getApprovalBadgeClass(assignment.approvalStatus)}">
                        ${getApprovalStatusLabel(assignment.approvalStatus)}
                    </span>
                </td>
                <td>${assignment.approvalStatus === 'pending' ? assignment.submissions : 0}</td>
                <td>
                    ${assignment.approvalStatus === 'pending' ? `
                        <button class="btn btn-sm btn-success" onclick="approveAssignment(${assignment.id})">
                            <i class="bi bi-check-circle me-1"></i>
                            Approve
                        </button>
                    ` : `
                        <button class="btn btn-sm btn-glass" onclick="revokeApproval(${assignment.id})">
                            <i class="bi bi-x-circle me-1"></i>
                            Revoke
                        </button>
                    `}
                </td>
            </tr>
        `).join('');
    }
    
    modal.show();
}

// Global functions for assignment actions
window.viewAssignmentAnalytics = function(assignmentId) {
    const assignment = mockAssignments.find(a => a.id === assignmentId);
    if (!assignment) return;
    
    currentAssignment = assignment;
    
    // Update modal title and stats
    document.getElementById('analyticsAssignmentTitle').textContent = assignment.title + ' - Analytics';
    document.getElementById('analyticsSubmissionRate').textContent = Math.round(assignment.analytics.submissionRate) + '%';
    document.getElementById('analyticsAvgScore').textContent = assignment.avgScore;
    document.getElementById('analyticsAvgOriginality').textContent = assignment.analytics.avgOriginality + '%';
    document.getElementById('analyticsIntegrityFlags').textContent = assignment.analytics.integrityFlags;
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('assignmentAnalyticsModal'));
    modal.show();
    
    // Render charts after modal is shown
    setTimeout(() => {
        renderScoreDistributionChart(assignment.analytics.scoreDistribution);
        renderSubmissionTimelineChart(assignment.analytics.submissionTimeline);
    }, 300);
};

function renderScoreDistributionChart(distribution) {
    const ctx = document.getElementById('scoreDistributionChart');
    if (!ctx) return;
    
    if (scoreChart) {
        scoreChart.destroy();
    }
    
    scoreChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['0-20', '21-40', '41-60', '61-80', '81-100'],
            datasets: [{
                label: 'Number of Students',
                data: distribution,
                backgroundColor: 'rgba(99, 102, 241, 0.8)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

function renderSubmissionTimelineChart(timeline) {
    const ctx = document.getElementById('submissionTimelineChart');
    if (!ctx) return;
    
    if (timelineChart) {
        timelineChart.destroy();
    }
    
    timelineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5'],
            datasets: [{
                label: 'Submissions',
                data: timeline,
                borderColor: 'rgba(34, 197, 94, 1)',
                backgroundColor: 'rgba(34, 197, 94, 0.2)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1,
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

window.editAssignment = function(assignmentId) {
    const assignment = mockAssignments.find(a => a.id === assignmentId);
    if (assignment) {
        showNotification(`Editing assignment: ${assignment.title}`, 'info');
        // TODO: Populate form with assignment data and open modal
    }
};

window.duplicateAssignment = function(assignmentId) {
    const assignment = mockAssignments.find(a => a.id === assignmentId);
    if (assignment) {
        showNotification(`Duplicating assignment: ${assignment.title}`, 'info');
        // TODO: Create duplicate with modified title
    }
};

window.approveAssignment = function(assignmentId) {
    const assignment = mockAssignments.find(a => a.id === assignmentId);
    if (assignment) {
        assignment.approvalStatus = 'approved';
        showNotification(`Solutions approved for: ${assignment.title}`, 'success');
        loadAssignmentList();
        
        // Update approval gate modal if open
        const modal = document.getElementById('approvalGateModal');
        if (modal && modal.classList.contains('show')) {
            openApprovalGateModal();
        }
    }
};

window.revokeApproval = function(assignmentId) {
    const assignment = mockAssignments.find(a => a.id === assignmentId);
    if (assignment) {
        assignment.approvalStatus = 'pending';
        showNotification(`Approval revoked for: ${assignment.title}`, 'info');
        loadAssignmentList();
        
        // Update approval gate modal if open
        const modal = document.getElementById('approvalGateModal');
        if (modal && modal.classList.contains('show')) {
            openApprovalGateModal();
        }
    }
};

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
