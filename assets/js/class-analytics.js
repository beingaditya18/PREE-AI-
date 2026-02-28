// Class Analytics JavaScript
// Handles mastery distribution visualizations, student cards, and detailed analytics

// Mock data for development
const mockStudents = [
    { id: 1, name: 'Alice Johnson', mastery: 85, riskScore: 15, engagement: 92, lastActive: '2 hours ago', avatar: 'AJ', topics: { math: 90, science: 85, english: 80 } },
    { id: 2, name: 'Bob Smith', mastery: 45, riskScore: 75, engagement: 45, lastActive: '1 day ago', avatar: 'BS', topics: { math: 50, science: 45, english: 40 } },
    { id: 3, name: 'Carol Williams', mastery: 92, riskScore: 10, engagement: 95, lastActive: '30 mins ago', avatar: 'CW', topics: { math: 95, science: 92, english: 90 } },
    { id: 4, name: 'David Brown', mastery: 38, riskScore: 82, engagement: 35, lastActive: '3 days ago', avatar: 'DB', topics: { math: 40, science: 35, english: 40 } },
    { id: 5, name: 'Emma Davis', mastery: 78, riskScore: 25, engagement: 88, lastActive: '1 hour ago', avatar: 'ED', topics: { math: 80, science: 78, english: 76 } },
    { id: 6, name: 'Frank Miller', mastery: 65, riskScore: 45, engagement: 70, lastActive: '5 hours ago', avatar: 'FM', topics: { math: 68, science: 65, english: 62 } },
    { id: 7, name: 'Grace Lee', mastery: 88, riskScore: 12, engagement: 90, lastActive: '1 hour ago', avatar: 'GL', topics: { math: 90, science: 88, english: 86 } },
    { id: 8, name: 'Henry Wilson', mastery: 52, riskScore: 68, engagement: 55, lastActive: '2 days ago', avatar: 'HW', topics: { math: 55, science: 50, english: 52 } },
    { id: 9, name: 'Iris Taylor', mastery: 95, riskScore: 8, engagement: 98, lastActive: '15 mins ago', avatar: 'IT', topics: { math: 98, science: 95, english: 92 } },
    { id: 10, name: 'Jack Anderson', mastery: 42, riskScore: 78, engagement: 40, lastActive: '4 days ago', avatar: 'JA', topics: { math: 45, science: 40, english: 42 } }
];

// State
let currentStudents = [...mockStudents];
let masteryChart = null;
let sortColumn = 'name';
let sortDirection = 'asc';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeAnalytics();
    setupEventListeners();
    loadData();
});

function initializeAnalytics() {
    // Sidebar toggle for mobile
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
        });
    }
}

function setupEventListeners() {
    // Filters
    document.getElementById('masteryFilter')?.addEventListener('change', applyFilters);
    document.getElementById('riskFilter')?.addEventListener('change', applyFilters);
    document.getElementById('engagementFilter')?.addEventListener('change', applyFilters);
    document.getElementById('studentSearch')?.addEventListener('input', applyFilters);
    
    // Chart view toggle
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            const view = this.dataset.view;
            if (view === 'histogram') {
                renderHistogram();
            } else if (view === 'line') {
                renderTrendChart();
            }
        });
    });
    
    // Table sorting
    document.querySelectorAll('.sortable').forEach(th => {
        th.addEventListener('click', function() {
            const column = this.dataset.sort;
            sortTable(column);
        });
    });
    
    // Export button
    document.getElementById('exportBtn')?.addEventListener('click', exportData);
}

function loadData() {
    updateSummaryStats();
    renderHistogram();
    renderStudentCards();
    renderStudentTable();
}

function updateSummaryStats() {
    const total = currentStudents.length;
    const high = currentStudents.filter(s => s.mastery >= 80).length;
    const medium = currentStudents.filter(s => s.mastery >= 60 && s.mastery < 80).length;
    const low = currentStudents.filter(s => s.mastery < 60).length;
    
    document.getElementById('totalStudents').textContent = total;
    document.getElementById('highMasteryCount').textContent = high;
    document.getElementById('mediumMasteryCount').textContent = medium;
    document.getElementById('lowMasteryCount').textContent = low;
}

function renderHistogram() {
    const ctx = document.getElementById('masteryHistogram');
    if (!ctx) return;
    
    // Destroy existing chart
    if (masteryChart) {
        masteryChart.destroy();
    }
    
    // Create bins for histogram
    const bins = [
        { range: '0-10%', min: 0, max: 10, count: 0, color: 'rgba(220, 53, 69, 0.8)' },
        { range: '10-20%', min: 10, max: 20, count: 0, color: 'rgba(220, 53, 69, 0.7)' },
        { range: '20-30%', min: 20, max: 30, count: 0, color: 'rgba(220, 53, 69, 0.6)' },
        { range: '30-40%', min: 30, max: 40, count: 0, color: 'rgba(220, 53, 69, 0.5)' },
        { range: '40-50%', min: 40, max: 50, count: 0, color: 'rgba(255, 193, 7, 0.8)' },
        { range: '50-60%', min: 50, max: 60, count: 0, color: 'rgba(255, 193, 7, 0.7)' },
        { range: '60-70%', min: 60, max: 70, count: 0, color: 'rgba(255, 193, 7, 0.6)' },
        { range: '70-80%', min: 70, max: 80, count: 0, color: 'rgba(255, 193, 7, 0.5)' },
        { range: '80-90%', min: 80, max: 90, count: 0, color: 'rgba(25, 135, 84, 0.8)' },
        { range: '90-100%', min: 90, max: 100, count: 0, color: 'rgba(25, 135, 84, 0.9)' }
    ];
    
    // Count students in each bin
    currentStudents.forEach(student => {
        const bin = bins.find(b => student.mastery >= b.min && student.mastery < b.max) || bins[bins.length - 1];
        bin.count++;
    });
    
    masteryChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: bins.map(b => b.range),
            datasets: [{
                label: 'Number of Students',
                data: bins.map(b => b.count),
                backgroundColor: bins.map(b => b.color),
                borderColor: bins.map(b => b.color.replace('0.', '1.')),
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.parsed.y} student${context.parsed.y !== 1 ? 's' : ''}`;
                        }
                    }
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
                    },
                    title: {
                        display: true,
                        text: 'Number of Students',
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                },
                x: {
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    title: {
                        display: true,
                        text: 'Mastery Level Range',
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                }
            }
        }
    });
}

function renderTrendChart() {
    const ctx = document.getElementById('masteryHistogram');
    if (!ctx) return;
    
    // Destroy existing chart
    if (masteryChart) {
        masteryChart.destroy();
    }
    
    // Mock trend data (would come from backend)
    const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];
    const avgMastery = [65, 68, 70, 72, 75, 78];
    
    masteryChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: weeks,
            datasets: [{
                label: 'Average Class Mastery',
                data: avgMastery,
                borderColor: 'rgba(13, 110, 253, 1)',
                backgroundColor: 'rgba(13, 110, 253, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: 'rgba(255, 255, 255, 0.7)'
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: {
                        color: 'rgba(255, 255, 255, 0.7)',
                        callback: function(value) {
                            return value + '%';
                        }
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

function renderStudentCards() {
    const grid = document.getElementById('studentCardsGrid');
    if (!grid) return;
    
    if (currentStudents.length === 0) {
        grid.innerHTML = '<div class="col-12"><p class="text-muted text-center py-4">No students match the selected filters</p></div>';
        return;
    }
    
    grid.innerHTML = currentStudents.map(student => `
        <div class="col-lg-3 col-md-4 col-sm-6">
            <div class="student-card ${getMasteryClass(student.mastery)}" onclick="showStudentDetail(${student.id})">
                <div class="student-card-header">
                    <img src="https://ui-avatars.com/api/?name=${student.avatar}&background=random" 
                         class="student-avatar" 
                         alt="${student.name}">
                    <div class="student-info">
                        <div class="student-name">${student.name}</div>
                        <div class="student-status">
                            <span class="badge ${getRiskBadgeClass(student.riskScore)}">
                                Risk: ${student.riskScore}%
                            </span>
                        </div>
                    </div>
                </div>
                <div class="student-card-body">
                    <div class="metric">
                        <div class="metric-label">Mastery</div>
                        <div class="metric-value">${student.mastery}%</div>
                        <div class="progress mt-1" style="height: 4px;">
                            <div class="progress-bar ${getMasteryColor(student.mastery)}" 
                                 style="width: ${student.mastery}%"></div>
                        </div>
                    </div>
                    <div class="metric">
                        <div class="metric-label">Engagement</div>
                        <div class="metric-value">${student.engagement}%</div>
                        <div class="progress mt-1" style="height: 4px;">
                            <div class="progress-bar bg-info" 
                                 style="width: ${student.engagement}%"></div>
                        </div>
                    </div>
                    <div class="student-last-active">
                        <i class="bi bi-clock me-1"></i> ${student.lastActive}
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function renderStudentTable() {
    const tbody = document.getElementById('studentTableBody');
    if (!tbody) return;
    
    if (currentStudents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No students found</td></tr>';
        return;
    }
    
    tbody.innerHTML = currentStudents.map(student => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="https://ui-avatars.com/api/?name=${student.avatar}&background=random" 
                         class="rounded-circle me-2" 
                         width="32" 
                         height="32" 
                         alt="${student.name}">
                    <span>${student.name}</span>
                </div>
            </td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="progress flex-grow-1 me-2" style="height: 8px; width: 100px;">
                        <div class="progress-bar ${getMasteryColor(student.mastery)}" 
                             style="width: ${student.mastery}%"></div>
                    </div>
                    <span>${student.mastery}%</span>
                </div>
            </td>
            <td>
                <span class="badge ${getRiskBadgeClass(student.riskScore)}">
                    ${student.riskScore}%
                </span>
            </td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="progress flex-grow-1 me-2" style="height: 8px; width: 80px;">
                        <div class="progress-bar bg-info" 
                             style="width: ${student.engagement}%"></div>
                    </div>
                    <span>${student.engagement}%</span>
                </div>
            </td>
            <td>
                <div class="topic-pills">
                    ${Object.entries(student.topics).map(([topic, score]) => `
                        <span class="badge ${getMasteryColor(score)}" style="font-size: 0.7rem;">
                            ${topic}: ${score}%
                        </span>
                    `).join(' ')}
                </div>
            </td>
            <td>${student.lastActive}</td>
            <td>
                <button class="btn btn-sm btn-glass" onclick="showStudentDetail(${student.id})" title="View Details">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-glass" onclick="createIntervention(${student.id})" title="Create Intervention">
                    <i class="bi bi-heart-pulse"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function applyFilters() {
    const masteryFilter = document.getElementById('masteryFilter')?.value || 'all';
    const riskFilter = document.getElementById('riskFilter')?.value || 'all';
    const engagementFilter = document.getElementById('engagementFilter')?.value || 'all';
    const searchTerm = document.getElementById('studentSearch')?.value.toLowerCase() || '';
    
    currentStudents = mockStudents.filter(student => {
        // Search filter
        if (searchTerm && !student.name.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        // Mastery filter
        if (masteryFilter !== 'all') {
            if (masteryFilter === 'high' && student.mastery < 80) return false;
            if (masteryFilter === 'medium' && (student.mastery < 60 || student.mastery >= 80)) return false;
            if (masteryFilter === 'low' && student.mastery >= 60) return false;
        }
        
        // Risk filter
        if (riskFilter !== 'all') {
            if (riskFilter === 'high' && student.riskScore < 70) return false;
            if (riskFilter === 'medium' && (student.riskScore < 40 || student.riskScore >= 70)) return false;
            if (riskFilter === 'low' && student.riskScore >= 40) return false;
        }
        
        // Engagement filter
        if (engagementFilter !== 'all') {
            if (engagementFilter === 'high' && student.engagement < 80) return false;
            if (engagementFilter === 'medium' && (student.engagement < 50 || student.engagement >= 80)) return false;
            if (engagementFilter === 'low' && student.engagement >= 50) return false;
        }
        
        return true;
    });
    
    updateSummaryStats();
    renderHistogram();
    renderStudentCards();
    renderStudentTable();
}

function sortTable(column) {
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }
    
    currentStudents.sort((a, b) => {
        let aVal = a[column];
        let bVal = b[column];
        
        if (column === 'name') {
            aVal = aVal.toLowerCase();
            bVal = bVal.toLowerCase();
        }
        
        if (sortDirection === 'asc') {
            return aVal > bVal ? 1 : -1;
        } else {
            return aVal < bVal ? 1 : -1;
        }
    });
    
    renderStudentTable();
    
    // Update sort indicators
    document.querySelectorAll('.sortable i').forEach(icon => {
        icon.className = 'bi bi-chevron-expand';
    });
    const activeHeader = document.querySelector(`[data-sort="${column}"] i`);
    if (activeHeader) {
        activeHeader.className = sortDirection === 'asc' ? 'bi bi-chevron-up' : 'bi bi-chevron-down';
    }
}

function getMasteryClass(mastery) {
    if (mastery >= 80) return 'mastery-high';
    if (mastery >= 60) return 'mastery-medium';
    return 'mastery-low';
}

function getMasteryColor(mastery) {
    if (mastery < 60) return 'bg-danger';
    if (mastery < 80) return 'bg-warning';
    return 'bg-success';
}

function getRiskBadgeClass(riskScore) {
    if (riskScore > 70) return 'bg-danger';
    if (riskScore > 40) return 'bg-warning';
    return 'bg-success';
}

// Global functions
window.showStudentDetail = function(studentId) {
    const student = mockStudents.find(s => s.id === studentId);
    if (!student) return;
    
    // Populate modal
    document.getElementById('studentDetailName').textContent = student.name;
    document.getElementById('detailMastery').textContent = `${student.mastery}%`;
    document.getElementById('detailMasteryBar').style.width = `${student.mastery}%`;
    document.getElementById('detailMasteryBar').className = `progress-bar ${getMasteryColor(student.mastery)}`;
    document.getElementById('detailRisk').textContent = `${student.riskScore}%`;
    document.getElementById('detailRiskBadge').textContent = student.riskScore > 70 ? 'High Risk' : student.riskScore > 40 ? 'Medium Risk' : 'Low Risk';
    document.getElementById('detailRiskBadge').className = `badge ${getRiskBadgeClass(student.riskScore)}`;
    document.getElementById('detailEngagement').textContent = `${student.engagement}%`;
    document.getElementById('detailLastActive').textContent = student.lastActive;
    
    // Topic breakdown
    const topicBreakdown = document.getElementById('topicBreakdown');
    topicBreakdown.innerHTML = Object.entries(student.topics).map(([topic, score]) => `
        <div class="mb-3">
            <div class="d-flex justify-content-between mb-1">
                <span class="text-capitalize">${topic}</span>
                <span>${score}%</span>
            </div>
            <div class="progress" style="height: 8px;">
                <div class="progress-bar ${getMasteryColor(score)}" style="width: ${score}%"></div>
            </div>
        </div>
    `).join('');
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('studentDetailModal'));
    modal.show();
};

window.createIntervention = function(studentId) {
    const student = mockStudents.find(s => s.id === studentId);
    if (student) {
        showToast(`Creating intervention for ${student.name}`, 'info');
    }
};

function exportData() {
    // Create CSV content
    const headers = ['Name', 'Mastery', 'Risk Score', 'Engagement', 'Last Active'];
    const rows = currentStudents.map(s => [
        s.name,
        `${s.mastery}%`,
        `${s.riskScore}%`,
        `${s.engagement}%`,
        s.lastActive
    ]);
    
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');
    
    // Download
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'class-analytics.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    
    showToast('Data exported successfully', 'success');
}

function showToast(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
