// Interventions JavaScript
// Handles intervention queue, student risk cards, and intervention management

// Mock data for development
const mockStudents = [
    {
        id: 1,
        name: 'David Brown',
        avatar: 'DB',
        riskScore: 88,
        mastery: 38,
        engagement: 35,
        lastActive: '3 days ago',
        status: 'pending',
        indicators: [
            { type: 'attendance', severity: 'high', message: 'Missed 5 of last 7 classes' },
            { type: 'mastery', severity: 'high', message: 'Mastery below 40% across all topics' },
            { type: 'engagement', severity: 'critical', message: 'No submissions in 2 weeks' },
            { type: 'sentiment', severity: 'medium', message: 'Negative sentiment in recent interactions' }
        ],
        recommendations: [
            'Schedule one-on-one meeting to discuss challenges',
            'Connect with counselor for wellbeing check',
            'Provide additional tutoring resources',
            'Contact parent/guardian (with consent)'
        ],
        interventionHistory: [
            { date: '2024-02-10', type: 'Academic Support', status: 'completed', notes: 'Provided extra study materials' },
            { date: '2024-02-05', type: 'Wellbeing Check-in', status: 'completed', notes: 'Student expressed feeling overwhelmed' }
        ]
    },
    {
        id: 2,
        name: 'Bob Smith',
        avatar: 'BS',
        riskScore: 75,
        mastery: 45,
        engagement: 45,
        lastActive: '1 day ago',
        status: 'in-progress',
        indicators: [
            { type: 'mastery', severity: 'high', message: 'Struggling with advanced topics' },
            { type: 'integrity', severity: 'medium', message: 'Low originality score on recent submission' },
            { type: 'engagement', severity: 'medium', message: 'Declining participation in class' }
        ],
        recommendations: [
            'Review academic integrity policies',
            'Offer peer tutoring or study group',
            'Monitor upcoming assignments closely',
            'Provide feedback on study techniques'
        ],
        interventionHistory: [
            { date: '2024-02-12', type: 'Academic Support', status: 'in-progress', notes: 'Assigned peer tutor, follow-up scheduled' }
        ]
    },
    {
        id: 3,
        name: 'Henry Wilson',
        avatar: 'HW',
        riskScore: 68,
        mastery: 52,
        engagement: 55,
        lastActive: '2 days ago',
        status: 'pending',
        indicators: [
            { type: 'mastery', severity: 'medium', message: 'Inconsistent performance across topics' },
            { type: 'engagement', severity: 'medium', message: 'Sporadic attendance in online sessions' }
        ],
        recommendations: [
            'Identify specific topics causing difficulty',
            'Encourage consistent study schedule',
            'Provide time management resources'
        ],
        interventionHistory: []
    },
    {
        id: 4,
        name: 'Jack Anderson',
        avatar: 'JA',
        riskScore: 78,
        mastery: 42,
        engagement: 40,
        lastActive: '4 days ago',
        status: 'pending',
        indicators: [
            { type: 'attendance', severity: 'high', message: 'Frequent absences' },
            { type: 'mastery', severity: 'high', message: 'Falling behind in coursework' },
            { type: 'engagement', severity: 'high', message: 'Low interaction with learning materials' }
        ],
        recommendations: [
            'Immediate outreach to student',
            'Assess external factors affecting attendance',
            'Create catch-up plan for missed content',
            'Consider flexible learning options'
        ],
        interventionHistory: [
            { date: '2024-02-08', type: 'Attendance Follow-up', status: 'completed', notes: 'Student cited family issues' }
        ]
    },
    {
        id: 5,
        name: 'Emma Davis',
        avatar: 'ED',
        riskScore: 25,
        mastery: 78,
        engagement: 88,
        lastActive: '1 hour ago',
        status: 'resolved',
        indicators: [
            { type: 'mastery', severity: 'low', message: 'Slight dip in recent quiz scores' }
        ],
        recommendations: [
            'Monitor for continued improvement',
            'Encourage peer mentoring role'
        ],
        interventionHistory: [
            { date: '2024-02-01', type: 'Academic Support', status: 'resolved', notes: 'Issue resolved, student back on track' }
        ]
    }
];

// State
let currentStudents = [...mockStudents];
let selectedStudent = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeInterventions();
    setupEventListeners();
    loadData();
});

function initializeInterventions() {
    // Sidebar toggle for mobile
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });
    }

    // Set default follow-up date to 1 week from now
    const followUpDate = document.getElementById('interventionFollowUpDate');
    if (followUpDate) {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        followUpDate.value = nextWeek.toISOString().split('T')[0];
    }
}

function setupEventListeners() {
    // Filters
    document.getElementById('riskFilter')?.addEventListener('change', applyFilters);
    document.getElementById('statusFilter')?.addEventListener('change', applyFilters);
    
    // Create intervention button in detail modal
    document.getElementById('createInterventionBtn')?.addEventListener('click', () => {
        if (selectedStudent) {
            openCreateInterventionModal(selectedStudent);
        }
    });
    
    // Save intervention button
    document.getElementById('saveInterventionBtn')?.addEventListener('click', saveIntervention);
}

function loadData() {
    updateSummaryStats();
    renderInterventionQueue();
}

function updateSummaryStats() {
    const critical = currentStudents.filter(s => s.riskScore >= 85).length;
    const high = currentStudents.filter(s => s.riskScore >= 70 && s.riskScore < 85).length;
    const medium = currentStudents.filter(s => s.riskScore >= 40 && s.riskScore < 70).length;
    const active = currentStudents.filter(s => s.status === 'in-progress').length;
    
    document.getElementById('criticalRiskCount').textContent = critical;
    document.getElementById('highRiskCount').textContent = high;
    document.getElementById('mediumRiskCount').textContent = medium;
    document.getElementById('activeInterventionsCount').textContent = active;
}

function renderInterventionQueue() {
    const queue = document.getElementById('interventionQueue');
    if (!queue) return;
    
    // Sort by risk score (highest first)
    const sortedStudents = [...currentStudents].sort((a, b) => b.riskScore - a.riskScore);
    
    if (sortedStudents.length === 0) {
        queue.innerHTML = '<div class="col-12"><p class="text-muted text-center py-4">No students match the selected filters</p></div>';
        return;
    }
    
    queue.innerHTML = sortedStudents.map(student => `
        <div class="col-lg-6 col-xl-4">
            <div class="student-risk-card ${getRiskCardClass(student.riskScore)}" onclick="showStudentDetail(${student.id})">
                <div class="risk-card-header">
                    <div class="d-flex align-items-center">
                        <img src="https://ui-avatars.com/api/?name=${student.avatar}&background=random" 
                             class="rounded-circle me-3" 
                             width="48" 
                             height="48" 
                             alt="${student.name}">
                        <div class="flex-grow-1">
                            <div class="student-name">${student.name}</div>
                            <div class="student-meta">
                                <i class="bi bi-clock me-1"></i> ${student.lastActive}
                            </div>
                        </div>
                        <div class="risk-score-badge ${getRiskBadgeClass(student.riskScore)}">
                            ${student.riskScore}%
                        </div>
                    </div>
                </div>
                
                <div class="risk-card-body">
                    <div class="risk-indicators">
                        <div class="indicator-label">Risk Indicators:</div>
                        ${student.indicators.slice(0, 3).map(indicator => `
                            <div class="indicator-item ${indicator.severity}">
                                <i class="bi bi-${getIndicatorIcon(indicator.type)} me-1"></i>
                                ${indicator.message}
                            </div>
                        `).join('')}
                        ${student.indicators.length > 3 ? `
                            <div class="indicator-more">
                                +${student.indicators.length - 3} more indicators
                            </div>
                        ` : ''}
                    </div>
                    
                    <div class="risk-metrics mt-3">
                        <div class="metric-row">
                            <span class="metric-label">Mastery:</span>
                            <div class="metric-bar-container">
                                <div class="metric-bar ${getMasteryColor(student.mastery)}" style="width: ${student.mastery}%"></div>
                            </div>
                            <span class="metric-value">${student.mastery}%</span>
                        </div>
                        <div class="metric-row">
                            <span class="metric-label">Engagement:</span>
                            <div class="metric-bar-container">
                                <div class="metric-bar bg-info" style="width: ${student.engagement}%"></div>
                            </div>
                            <span class="metric-value">${student.engagement}%</span>
                        </div>
                    </div>
                </div>
                
                <div class="risk-card-footer">
                    <span class="status-badge status-${student.status}">
                        ${getStatusLabel(student.status)}
                    </span>
                    <div class="card-actions">
                        <button class="btn btn-sm btn-glass" onclick="event.stopPropagation(); showStudentDetail(${student.id})" title="View Details">
                            <i class="bi bi-eye"></i> Details
                        </button>
                        <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); openCreateInterventionModal(${JSON.stringify(student).replace(/"/g, '&quot;')})" title="Create Intervention">
                            <i class="bi bi-plus-circle"></i> Intervene
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function applyFilters() {
    const riskFilter = document.getElementById('riskFilter')?.value || 'all';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    
    currentStudents = mockStudents.filter(student => {
        // Risk filter
        if (riskFilter !== 'all') {
            if (riskFilter === 'critical' && student.riskScore < 85) return false;
            if (riskFilter === 'high' && (student.riskScore < 70 || student.riskScore >= 85)) return false;
            if (riskFilter === 'medium' && (student.riskScore < 40 || student.riskScore >= 70)) return false;
        }
        
        // Status filter
        if (statusFilter !== 'all' && student.status !== statusFilter) {
            return false;
        }
        
        return true;
    });
    
    updateSummaryStats();
    renderInterventionQueue();
}

function getRiskCardClass(riskScore) {
    if (riskScore >= 85) return 'risk-critical';
    if (riskScore >= 70) return 'risk-high';
    if (riskScore >= 40) return 'risk-medium';
    return 'risk-low';
}

function getRiskBadgeClass(riskScore) {
    if (riskScore >= 85) return 'badge-critical';
    if (riskScore >= 70) return 'badge-high';
    if (riskScore >= 40) return 'badge-medium';
    return 'badge-low';
}

function getMasteryColor(mastery) {
    if (mastery < 60) return 'bg-danger';
    if (mastery < 80) return 'bg-warning';
    return 'bg-success';
}

function getIndicatorIcon(type) {
    const icons = {
        'attendance': 'calendar-x',
        'mastery': 'graph-down',
        'engagement': 'activity',
        'sentiment': 'emoji-frown',
        'integrity': 'shield-exclamation'
    };
    return icons[type] || 'exclamation-circle';
}

function getStatusLabel(status) {
    const labels = {
        'pending': 'Pending',
        'in-progress': 'In Progress',
        'resolved': 'Resolved'
    };
    return labels[status] || status;
}

// Global function to show student detail
window.showStudentDetail = function(studentId) {
    const student = mockStudents.find(s => s.id === studentId);
    if (!student) return;
    
    selectedStudent = student;
    
    // Populate modal
    document.getElementById('modalStudentName').textContent = student.name;
    document.getElementById('modalRiskScore').textContent = `${student.riskScore}%`;
    document.getElementById('modalRiskBadge').textContent = getRiskLabel(student.riskScore);
    document.getElementById('modalRiskBadge').className = `badge ${getRiskBadgeClass(student.riskScore)}`;
    
    // Mastery
    document.getElementById('modalMasteryBar').style.width = `${student.mastery}%`;
    document.getElementById('modalMasteryBar').className = `progress-bar ${getMasteryColor(student.mastery)}`;
    document.getElementById('modalMasteryText').textContent = `${student.mastery}%`;
    
    // Engagement
    document.getElementById('modalEngagementBar').style.width = `${student.engagement}%`;
    document.getElementById('modalEngagementText').textContent = `${student.engagement}%`;
    
    // Last active
    document.getElementById('modalLastActive').textContent = student.lastActive;
    
    // Risk indicators
    const indicatorsContainer = document.getElementById('modalRiskIndicators');
    indicatorsContainer.innerHTML = student.indicators.map(indicator => `
        <div class="alert alert-${getSeverityClass(indicator.severity)} d-flex align-items-center mb-2">
            <i class="bi bi-${getIndicatorIcon(indicator.type)} me-2" style="font-size: 1.25rem;"></i>
            <div>
                <strong>${formatIndicatorType(indicator.type)}:</strong> ${indicator.message}
            </div>
        </div>
    `).join('');
    
    // Recommendations
    const recommendationsContainer = document.getElementById('modalRecommendations');
    recommendationsContainer.innerHTML = `
        <ul class="recommendation-list">
            ${student.recommendations.map(rec => `
                <li class="recommendation-item">
                    <i class="bi bi-lightbulb text-warning me-2"></i>
                    ${rec}
                </li>
            `).join('')}
        </ul>
    `;
    
    // Intervention history
    const historyContainer = document.getElementById('modalInterventionHistory');
    if (student.interventionHistory.length === 0) {
        historyContainer.innerHTML = '<p class="text-muted">No previous interventions</p>';
    } else {
        historyContainer.innerHTML = `
            <div class="intervention-timeline">
                ${student.interventionHistory.map(intervention => `
                    <div class="timeline-item">
                        <div class="timeline-marker ${intervention.status}"></div>
                        <div class="timeline-content">
                            <div class="timeline-header">
                                <strong>${intervention.type}</strong>
                                <span class="badge bg-${intervention.status === 'completed' ? 'success' : intervention.status === 'in-progress' ? 'primary' : 'secondary'}">
                                    ${intervention.status}
                                </span>
                            </div>
                            <div class="timeline-date">${formatDate(intervention.date)}</div>
                            <div class="timeline-notes">${intervention.notes}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('studentDetailModal'));
    modal.show();
};

function getRiskLabel(riskScore) {
    if (riskScore >= 85) return 'Critical Risk';
    if (riskScore >= 70) return 'High Risk';
    if (riskScore >= 40) return 'Medium Risk';
    return 'Low Risk';
}

function getSeverityClass(severity) {
    const classes = {
        'critical': 'danger',
        'high': 'danger',
        'medium': 'warning',
        'low': 'info'
    };
    return classes[severity] || 'info';
}

function formatIndicatorType(type) {
    return type.charAt(0).toUpperCase() + type.slice(1);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Global function to open create intervention modal
window.openCreateInterventionModal = function(student) {
    // Handle both object and JSON string
    if (typeof student === 'string') {
        student = JSON.parse(student.replace(/&quot;/g, '"'));
    }
    
    // Close detail modal if open
    const detailModal = bootstrap.Modal.getInstance(document.getElementById('studentDetailModal'));
    if (detailModal) {
        detailModal.hide();
    }
    
    // Populate form
    document.getElementById('interventionStudentId').value = student.id;
    document.getElementById('interventionStudentName').value = student.name;
    
    // Reset form
    document.getElementById('interventionForm').reset();
    document.getElementById('interventionStudentId').value = student.id;
    document.getElementById('interventionStudentName').value = student.name;
    
    // Set default priority based on risk score
    const prioritySelect = document.getElementById('interventionPriority');
    if (student.riskScore >= 70) {
        prioritySelect.value = 'high';
    } else if (student.riskScore >= 40) {
        prioritySelect.value = 'medium';
    } else {
        prioritySelect.value = 'low';
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('createInterventionModal'));
    modal.show();
};

function saveIntervention() {
    const form = document.getElementById('interventionForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const studentId = document.getElementById('interventionStudentId').value;
    const type = document.getElementById('interventionType').value;
    const priority = document.getElementById('interventionPriority').value;
    const description = document.getElementById('interventionDescription').value;
    const followUpDate = document.getElementById('interventionFollowUpDate').value;
    const notifyCounselor = document.getElementById('notifyCounselor').checked;
    const notifyParent = document.getElementById('notifyParent').checked;
    
    // In a real app, this would send data to backend
    console.log('Creating intervention:', {
        studentId,
        type,
        priority,
        description,
        followUpDate,
        notifyCounselor,
        notifyParent
    });
    
    // Update student status
    const student = mockStudents.find(s => s.id === parseInt(studentId));
    if (student) {
        student.status = 'in-progress';
        student.interventionHistory.unshift({
            date: new Date().toISOString().split('T')[0],
            type: document.getElementById('interventionType').selectedOptions[0].text,
            status: 'in-progress',
            notes: description
        });
    }
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('createInterventionModal'));
    modal.hide();
    
    // Refresh data
    loadData();
    
    // Show success message
    showToast('Intervention plan created successfully', 'success');
}

window.addActionItem = function() {
    const container = document.getElementById('actionItemsList');
    const newItem = document.createElement('div');
    newItem.className = 'input-group mb-2';
    newItem.innerHTML = `
        <input type="text" class="form-control" placeholder="Add action item...">
        <button class="btn btn-glass" type="button" onclick="this.parentElement.remove()">
            <i class="bi bi-x"></i>
        </button>
    `;
    container.appendChild(newItem);
};

function showToast(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
