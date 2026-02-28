/**
 * Dashboard Loader Library
 * 
 * Loads and renders student dashboard data from server-provided JavaScript endpoints.
 * Uses Chart.js for visualizations.
 * 
 * Requirements: 3.16, 3.17, 3.18, 3.19, 3.20, 3.21, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.11, 11.12
 */

const DashboardLoader = {
    /**
     * Load and render student dashboard from window.__STUDENT_DASHBOARD_DATA
     * 
     * Requirements: 11.1, 11.2, 11.3, 11.4
     */
    loadStudentDashboard: function() {
        // Show loader
        if (typeof showLoader === 'function') {
            showLoader('Loading dashboard...');
        }

        // Requirement 11.4: Check if window.__STUDENT_DASHBOARD_DATA exists
        if (!window.__STUDENT_DASHBOARD_DATA) {
            console.error('Student dashboard data not loaded');
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Failed to load dashboard data');
            return;
        }

        const data = window.__STUDENT_DASHBOARD_DATA;

        // Check for error in data
        if (data.error) {
            console.error('Error in dashboard data:', data.error);
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Failed to load dashboard data');
            return;
        }

        try {
            // Requirement 11.8: Populate dashboard cards with values
            this.populateCards(data.cards);

            // Requirement 11.5: Render mastery trend chart using Chart.js
            if (data.mastery_series && data.mastery_series.length > 0) {
                this.renderMasteryTrendChart('masteryTrendChart', data.mastery_series);
            }

            // Requirement 11.6: Render attendance trend chart using Chart.js
            if (data.attendance_series && data.attendance_series.length > 0) {
                this.renderAttendanceChart('attendancePerformanceGraph', data.attendance_series);
            }

            // Requirement 11.7: Render topic mastery bar chart using Chart.js
            if (data.topic_mastery && data.topic_mastery.length > 0) {
                this.renderTopicMasteryChart('masteryProgressGraph', data.topic_mastery);
            }

            // Render exam readiness if available
            if (data.exam_readiness) {
                this.renderExamReadiness('examReadinessChart', data.exam_readiness);
            }

            // Update assignment counts
            if (data.assignments) {
                this.updateAssignmentCounts(data.assignments);
            }

            // Hide loader and show success
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast('Dashboard loaded successfully', 'success');
            }

        } catch (error) {
            console.error('Error rendering dashboard:', error);
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Error rendering dashboard visualizations');
        }
    },

    /**
     * Render mastery trend line chart using Chart.js
     * 
     * Requirements: 3.18, 11.5
     */
    renderMasteryTrendChart: function(canvasId, masteryData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if it exists
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        // Extract labels and data
        const labels = masteryData.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        const scores = masteryData.map(item => item.score);

        // Create line chart
        canvas.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Mastery Score',
                    data: scores,
                    borderColor: 'rgb(99, 102, 241)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)'
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.6)',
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
                            color: 'rgba(255, 255, 255, 0.6)'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });
    },

    /**
     * Render attendance trend line chart using Chart.js
     * 
     * Requirements: 3.19, 11.6
     */
    renderAttendanceChart: function(canvasId, attendanceData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if it exists
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        // Extract labels and data
        const labels = attendanceData.map(item => item.date);
        const percentages = attendanceData.map(item => item.percentage);

        // Create line chart
        canvas.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Attendance %',
                    data: percentages,
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.4,
                    fill: true,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)'
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return 'Attendance: ' + context.parsed.y.toFixed(1) + '%';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.6)',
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
                            color: 'rgba(255, 255, 255, 0.6)'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });
    },

    /**
     * Render topic mastery bar chart using Chart.js
     * 
     * Requirements: 3.20, 11.7
     */
    renderTopicMasteryChart: function(canvasId, topicData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if it exists
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        // Extract labels and data
        const labels = topicData.map(item => item.topic);
        const scores = topicData.map(item => item.score);

        // Generate colors based on score
        const backgroundColors = scores.map(score => {
            if (score >= 80) return 'rgba(34, 197, 94, 0.6)';  // Green
            if (score >= 60) return 'rgba(251, 191, 36, 0.6)';  // Yellow
            return 'rgba(239, 68, 68, 0.6)';  // Red
        });

        const borderColors = scores.map(score => {
            if (score >= 80) return 'rgb(34, 197, 94)';
            if (score >= 60) return 'rgb(251, 191, 36)';
            return 'rgb(239, 68, 68)';
        });

        // Create bar chart
        canvas.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Mastery Score',
                    data: scores,
                    backgroundColor: backgroundColors,
                    borderColor: borderColors,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Score: ' + context.parsed.y.toFixed(1) + '%';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            color: 'rgba(255, 255, 255, 0.6)',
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
                            color: 'rgba(255, 255, 255, 0.6)'
                        },
                        grid: {
                            color: 'rgba(255, 255, 255, 0.1)'
                        }
                    }
                }
            }
        });
    },

    /**
     * Render exam readiness radial chart
     */
    renderExamReadiness: function(canvasId, examData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if it exists
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        const percentage = examData.percentage;
        const remaining = 100 - percentage;

        // Determine color based on percentage
        let color;
        if (percentage >= 80) {
            color = 'rgb(34, 197, 94)';  // Green
        } else if (percentage >= 60) {
            color = 'rgb(251, 191, 36)';  // Yellow
        } else {
            color = 'rgb(239, 68, 68)';  // Red
        }

        // Create doughnut chart
        canvas.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Readiness', 'Remaining'],
                datasets: [{
                    data: [percentage, remaining],
                    backgroundColor: [color, 'rgba(255, 255, 255, 0.1)'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '75%',
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        enabled: false
                    }
                }
            },
            plugins: [{
                id: 'centerText',
                beforeDraw: function(chart) {
                    const width = chart.width;
                    const height = chart.height;
                    const ctx = chart.ctx;
                    ctx.restore();

                    const fontSize = (height / 114).toFixed(2);
                    ctx.font = fontSize + "em sans-serif";
                    ctx.textBaseline = "middle";
                    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";

                    const text = percentage.toFixed(0) + "%";
                    const textX = Math.round((width - ctx.measureText(text).width) / 2);
                    const textY = height / 2;

                    ctx.fillText(text, textX, textY);
                    ctx.save();
                }
            }]
        });
    },

    /**
     * Populate dashboard cards with values
     * 
     * Requirements: 3.21, 11.8
     */
    populateCards: function(cardsData) {
        // Update overall mastery (if element exists)
        const overallMasteryEl = document.getElementById('overallMastery');
        if (overallMasteryEl && cardsData.average_score !== undefined) {
            overallMasteryEl.textContent = cardsData.average_score.toFixed(0) + '%';
        }

        // Update total classes
        const totalClassesEl = document.querySelector('[data-card="total-classes"]');
        if (totalClassesEl && cardsData.total_classes !== undefined) {
            totalClassesEl.textContent = cardsData.total_classes;
        }

        // Update average score
        const avgScoreEl = document.querySelector('[data-card="average-score"]');
        if (avgScoreEl && cardsData.average_score !== undefined) {
            avgScoreEl.textContent = cardsData.average_score.toFixed(1) + '%';
        }

        // Update rank
        const rankEl = document.querySelector('[data-card="rank"]');
        if (rankEl && cardsData.rank !== undefined) {
            rankEl.textContent = '#' + cardsData.rank;
        }
    },

    /**
     * Update assignment counts in the UI
     */
    updateAssignmentCounts: function(assignmentsData) {
        // Update pending assignments count
        const pendingElements = document.querySelectorAll('[data-assignment-count="pending"]');
        pendingElements.forEach(el => {
            el.textContent = assignmentsData.pending + ' pending';
        });

        // Update completed assignments
        const completedElements = document.querySelectorAll('[data-assignment-count="completed"]');
        completedElements.forEach(el => {
            el.textContent = assignmentsData.completed + ' completed';
        });

        // Update overdue assignments
        const overdueElements = document.querySelectorAll('[data-assignment-count="overdue"]');
        overdueElements.forEach(el => {
            if (assignmentsData.overdue > 0) {
                el.textContent = assignmentsData.overdue + ' overdue';
                el.classList.add('text-danger');
            }
        });
    },

    /**
     * Show error message to user
     */
    showError: function(message) {
        console.error(message);
        
        // Show toast notification if available
        if (typeof UI !== 'undefined' && UI.showToast) {
            UI.showToast(message, 'error');
        }
        
        // Show no data fallback in main content area
        const mainContent = document.querySelector('.dashboard-content') || 
                           document.querySelector('.main-content') ||
                           document.querySelector('#app');
        
        if (mainContent && typeof NoDataFallback !== 'undefined') {
            NoDataFallback.show(mainContent, {
                message: 'Unable to Load Data',
                icon: '⚠️',
                description: message,
                actionText: 'Reload Page',
                onAction: () => window.location.reload()
            });
        }
    },

    /**
     * Load teacher dashboard from window.__TEACHER_DASHBOARD_DATA
     * 
     * Requirements: 11.9, 11.10
     */
    loadTeacherDashboard: function() {
        // Show loader
        if (typeof showLoader === 'function') {
            showLoader('Loading teacher dashboard...');
        }

        // Requirement 11.10: Check if window.__TEACHER_DASHBOARD_DATA exists
        if (!window.__TEACHER_DASHBOARD_DATA) {
            console.error('Teacher dashboard data not loaded');
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Failed to load teacher dashboard data');
            return;
        }

        const data = window.__TEACHER_DASHBOARD_DATA;

        if (data.error) {
            console.error('Error in teacher dashboard data:', data.error);
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Failed to load teacher dashboard data');
            return;
        }

        try {
            // Render teacher-specific charts
            if (data.risk_distribution) {
                this.renderRiskDistributionChart('riskDistributionChart', data.risk_distribution);
            }

            if (data.student_count !== undefined) {
                this.updateTeacherStats(data);
            }

            if (data.interventions) {
                this.renderInterventionsList(data.interventions);
            }

            // Hide loader and show success
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            if (typeof UI !== 'undefined' && UI.showToast) {
                UI.showToast('Teacher dashboard loaded successfully', 'success');
            }

        } catch (error) {
            console.error('Error rendering teacher dashboard:', error);
            if (typeof hideLoader === 'function') {
                hideLoader();
            }
            this.showError('Error rendering teacher dashboard visualizations');
        }
    },

    /**
     * Render risk distribution pie chart
     */
    renderRiskDistributionChart: function(canvasId, riskData) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        if (canvas.chart) {
            canvas.chart.destroy();
        }

        const labels = riskData.map(item => item.level);
        const counts = riskData.map(item => item.count);

        canvas.chart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1) + ' Risk'),
                datasets: [{
                    data: counts,
                    backgroundColor: [
                        'rgba(34, 197, 94, 0.6)',   // Low - Green
                        'rgba(251, 191, 36, 0.6)',  // Medium - Yellow
                        'rgba(239, 68, 68, 0.6)'    // High - Red
                    ],
                    borderColor: [
                        'rgb(34, 197, 94)',
                        'rgb(251, 191, 36)',
                        'rgb(239, 68, 68)'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)'
                        }
                    }
                }
            }
        });
    },

    /**
     * Update teacher statistics
     */
    updateTeacherStats: function(data) {
        const studentCountEl = document.querySelector('[data-teacher-stat="student-count"]');
        if (studentCountEl) {
            studentCountEl.textContent = data.student_count;
        }

        const classAvgEl = document.querySelector('[data-teacher-stat="class-average"]');
        if (classAvgEl) {
            classAvgEl.textContent = data.class_average.toFixed(1) + '%';
        }

        const atRiskEl = document.querySelector('[data-teacher-stat="at-risk-count"]');
        if (atRiskEl) {
            atRiskEl.textContent = data.at_risk_count;
        }
    },

    /**
     * Render interventions list
     */
    renderInterventionsList: function(interventions) {
        const container = document.getElementById('interventionsList');
        if (!container) return;

        if (interventions.length === 0) {
            container.innerHTML = '<p class="text-muted">No pending interventions</p>';
            return;
        }

        const html = interventions.map(intervention => `
            <div class="intervention-item">
                <div class="intervention-student">${intervention.student_name}</div>
                <div class="intervention-risk">Risk Score: ${intervention.risk_score}</div>
                <div class="intervention-status">${intervention.status}</div>
            </div>
        `).join('');

        container.innerHTML = html;
    },

    /**
     * Load Beacon teacher dashboard from window.__BEACON_TEACHER_DASHBOARD
     * 
     * Requirements: 9.11, 9.12
     */
    loadBeaconTeacherDashboard: function() {
        // Check if window.__BEACON_TEACHER_DASHBOARD exists
        if (!window.__BEACON_TEACHER_DASHBOARD) {
            console.error('Beacon teacher dashboard data not loaded');
            return;
        }

        const data = window.__BEACON_TEACHER_DASHBOARD;

        if (data.error) {
            console.error('Error in Beacon teacher dashboard data:', data.error);
            this.showError('Failed to load Beacon teacher dashboard data');
            return;
        }

        try {
            // Requirement 9.11: Render risk distribution pie chart using Chart.js
            if (data.risk_distribution) {
                this.renderBeaconRiskDistributionChart('beaconRiskDistributionChart', data.risk_distribution);
            }

            // Requirement 9.12: Render student list sorted by risk score
            if (data.students) {
                this.renderBeaconStudentList(data.students);
            }

            // Render interventions if available
            if (data.interventions) {
                this.renderBeaconInterventionsList(data.interventions);
            }

        } catch (error) {
            console.error('Error rendering Beacon teacher dashboard:', error);
            this.showError('Error rendering Beacon teacher dashboard visualizations');
        }
    },

    /**
     * Render Beacon risk distribution pie chart
     * 
     * Requirement 9.11: Render risk distribution pie chart using Chart.js
     */
    renderBeaconRiskDistributionChart: function(canvasId, riskDistribution) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.warn(`Canvas element ${canvasId} not found`);
            return;
        }

        const ctx = canvas.getContext('2d');

        // Destroy existing chart if it exists
        if (canvas.chart) {
            canvas.chart.destroy();
        }

        // Extract data from risk_distribution object
        const labels = ['Low Risk', 'Medium Risk', 'High Risk'];
        const counts = [
            riskDistribution.low || 0,
            riskDistribution.medium || 0,
            riskDistribution.high || 0
        ];

        // Create pie chart
        canvas.chart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: counts,
                    backgroundColor: [
                        'rgba(34, 197, 94, 0.7)',   // Low - Green
                        'rgba(251, 191, 36, 0.7)',  // Medium - Yellow
                        'rgba(239, 68, 68, 0.7)'    // High - Red
                    ],
                    borderColor: [
                        'rgb(34, 197, 94)',
                        'rgb(251, 191, 36)',
                        'rgb(239, 68, 68)'
                    ],
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: 'rgba(255, 255, 255, 0.8)',
                            padding: 15,
                            font: {
                                size: 12
                            }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                                return `${label}: ${value} students (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    },

    /**
     * Render Beacon student list sorted by risk score
     * 
     * Requirement 9.12: Render student list sorted by risk score
     */
    renderBeaconStudentList: function(students) {
        const container = document.getElementById('beaconStudentList');
        if (!container) {
            console.warn('Beacon student list container not found');
            return;
        }

        if (students.length === 0) {
            container.innerHTML = '<p class="text-muted">No students found</p>';
            return;
        }

        // Students are already sorted by risk score (highest first) from backend
        const html = students.map(student => {
            // Determine risk level color
            let riskColor = 'success';  // Green for low
            if (student.risk_level === 'medium') {
                riskColor = 'warning';  // Yellow for medium
            } else if (student.risk_level === 'high') {
                riskColor = 'danger';  // Red for high
            }

            return `
                <div class="student-risk-item" data-student-id="${student.id}">
                    <div class="student-info">
                        <div class="student-name">${student.name}</div>
                        <div class="student-id">ID: ${student.id}</div>
                    </div>
                    <div class="student-risk">
                        <div class="risk-score">
                            <span class="risk-value">${student.risk_score.toFixed(1)}</span>
                            <span class="risk-label">/100</span>
                        </div>
                        <div class="risk-level">
                            <span class="badge badge-${riskColor}">${student.risk_level.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    },

    /**
     * Render Beacon interventions list
     */
    renderBeaconInterventionsList: function(interventions) {
        const container = document.getElementById('beaconInterventionsList');
        if (!container) {
            console.warn('Beacon interventions list container not found');
            return;
        }

        if (interventions.length === 0) {
            container.innerHTML = '<p class="text-muted">No pending interventions</p>';
            return;
        }

        const html = interventions.map(intervention => {
            return `
                <div class="intervention-item">
                    <div class="intervention-header">
                        <div class="intervention-student">${intervention.student_name}</div>
                        <div class="intervention-date">${intervention.created_at}</div>
                    </div>
                    <div class="intervention-details">
                        <div class="intervention-risk">Risk Score: ${intervention.risk_score.toFixed(1)}</div>
                        <div class="intervention-type">${intervention.type.replace('_', ' ')}</div>
                        <div class="intervention-status">
                            <span class="badge badge-warning">${intervention.status.toUpperCase()}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html;
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DashboardLoader;
}
