/**
 * Beacon Module - Dropout Predictor
 * Provides risk scoring, intervention management, and trend visualization
 */

const Beacon = (function() {
    'use strict';

    // ============================================================================
    // Utility Functions
    // ============================================================================

    /**
     * Generate unique ID
     */
    function generateId(prefix = 'beacon') {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    /**
     * Simulate delay for async operations
     */
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Format date to readable string
     */
    function formatDate(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    /**
     * Format time ago
     */
    function timeAgo(timestamp) {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
        if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
        return formatDate(timestamp);
    }

    /**
     * Calculate risk level from score
     */
    function getRiskLevel(score) {
        if (score < 25) return 'Low';
        if (score < 50) return 'Medium';
        if (score < 75) return 'High';
        return 'Critical';
    }

    /**
     * Get risk level color class
     */
    function getRiskColorClass(level) {
        const colorMap = {
            'Low': 'risk-low',
            'Medium': 'risk-medium',
            'High': 'risk-high',
            'Critical': 'risk-critical'
        };
        return colorMap[level] || 'risk-medium';
    }

    /**
     * Get risk level numeric value for sorting
     */
    function getRiskValue(level) {
        const values = {
            'Low': 1,
            'Medium': 2,
            'High': 3,
            'Critical': 4
        };
        return values[level] || 0;
    }

    /**
     * Normalize driver percentages to sum to 100%
     */
    function normalizeDrivers(drivers) {
        const total = Object.values(drivers).reduce((sum, val) => sum + val, 0);
        if (total === 0) return drivers;
        
        const normalized = {};
        for (const [key, value] of Object.entries(drivers)) {
            normalized[key] = Math.round((value / total) * 100);
        }
        
        // Adjust for rounding errors
        const sum = Object.values(normalized).reduce((a, b) => a + b, 0);
        if (sum !== 100) {
            const maxKey = Object.keys(normalized).reduce((a, b) => 
                normalized[a] > normalized[b] ? a : b
            );
            normalized[maxKey] += (100 - sum);
        }
        
        return normalized;
    }

    /**
     * Calculate confidence score
     */
    function calculateConfidence(dataPoints) {
        // Simple confidence calculation based on data completeness
        const maxPoints = 7; // 7 risk drivers
        const completeness = Math.min(dataPoints / maxPoints, 1);
        return Math.round(completeness * 100);
    }

    /**
     * Get Chart.js glassmorphism options
     */
    function getGlassmorphismChartOptions(options = {}) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#ffffff',
                        font: { 
                            family: 'Inter, sans-serif',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#ffffff',
                    bodyColor: '#ffffff',
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    ticks: { color: '#ffffff' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                y: {
                    ticks: { color: '#ffffff' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            },
            ...options
        };
    }

    // ============================================================================
    // RiskScoreCalculator Component
    // ============================================================================

    class RiskScoreCalculator {
        constructor() {
            this.driverWeights = {
                attendanceDrop: 1.0,
                lowMastery: 1.0,
                assignmentGaps: 1.0,
                integrityViolations: 0.8,
                mindshieldDistress: 1.2,
                lowSafeRoomEngagement: 0.6,
                lowExamReadiness: 1.0
            };
        }

        /**
         * Calculate risk score for a student
         */
        calculateRiskScore(studentData) {
            const drivers = {
                attendanceDrop: this.calculateAttendanceRisk(studentData.attendance),
                lowMastery: this.calculateMasteryRisk(studentData.mastery),
                assignmentGaps: this.calculateAssignmentRisk(studentData.assignments),
                integrityViolations: this.calculateIntegrityRisk(studentData.integrity),
                mindshieldDistress: this.calculateMindShieldRisk(studentData.mindshield),
                lowSafeRoomEngagement: this.calculateSafeRoomRisk(studentData.safeRooms),
                lowExamReadiness: this.calculateExamRisk(studentData.examReadiness)
            };

            // Calculate weighted total
            let totalRisk = 0;
            let totalWeight = 0;
            for (const [key, value] of Object.entries(drivers)) {
                totalRisk += value * this.driverWeights[key];
                totalWeight += this.driverWeights[key];
            }
            const score = Math.round((totalRisk / totalWeight) * 100);

            const level = getRiskLevel(score);
            const confidence = calculateConfidence(Object.keys(drivers).length);

            return {
                level: level,
                score: Math.min(score, 100),
                confidence: confidence / 100,
                drivers: normalizeDrivers(drivers)
            };
        }

        calculateAttendanceRisk(attendance) {
            if (!attendance) return 0;
            return Math.max(0, 100 - attendance);
        }

        calculateMasteryRisk(mastery) {
            if (!mastery) return 0;
            return Math.max(0, 100 - mastery);
        }

        calculateAssignmentRisk(assignments) {
            if (!assignments || !assignments.total) return 0;
            const completionRate = (assignments.completed / assignments.total) * 100;
            return Math.max(0, 100 - completionRate);
        }

        calculateIntegrityRisk(integrity) {
            if (!integrity) return 0;
            return Math.min(integrity.violations * 20, 100);
        }

        calculateMindShieldRisk(mindshield) {
            if (!mindshield) return 0;
            const riskMap = { 'Safe': 0, 'Monitor': 50, 'Alert': 100 };
            return riskMap[mindshield.status] || 0;
        }

        calculateSafeRoomRisk(safeRooms) {
            if (!safeRooms) return 0;
            return Math.max(0, 100 - safeRooms.engagementScore);
        }

        calculateExamRisk(examReadiness) {
            if (!examReadiness) return 0;
            return Math.max(0, 100 - examReadiness.score);
        }
    }

    // ============================================================================
    // InterventionQueue Component
    // ============================================================================

    class InterventionQueue {
        constructor(teacherId) {
            this.teacherId = teacherId;
            this.students = [];
            this.filters = {
                severity: 'all',
                status: 'all',
                search: ''
            };
        }

        async loadStudents() {
            try {
                const response = await fetch(`/api/beacon/teachers/${this.teacherId}/students`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                this.students = await response.json();
            } catch (error) {
                console.error('Failed to load students:', error);
                
                // Show error toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Failed to load students', 'error');
                }
                
                this.students = [];
            }
            
            // Sort by risk severity
            this.students.sort((a, b) => 
                getRiskValue(b.riskLevel) - getRiskValue(a.riskLevel)
            );
        }

        filterBySeverity(severity) {
            this.filters.severity = severity;
            return this.getFilteredStudents();
        }

        filterByStatus(status) {
            this.filters.status = status;
            return this.getFilteredStudents();
        }

        search(query) {
            this.filters.search = query.toLowerCase();
            return this.getFilteredStudents();
        }

        getFilteredStudents() {
            return this.students.filter(student => {
                // Severity filter
                if (this.filters.severity !== 'all' && 
                    student.riskLevel !== this.filters.severity) {
                    return false;
                }

                // Status filter
                if (this.filters.status !== 'all') {
                    const hasIntervention = student.interventionStatus || 'none';
                    if (hasIntervention !== this.filters.status) {
                        return false;
                    }
                }

                // Search filter
                if (this.filters.search && 
                    !student.name.toLowerCase().includes(this.filters.search)) {
                    return false;
                }

                return true;
            });
        }

        render(containerElement) {
            const filtered = this.getFilteredStudents();
            
            if (filtered.length === 0) {
                containerElement.innerHTML = `
                    <div class="text-center py-5">
                        <i class="bi bi-inbox" style="font-size: 3rem; color: var(--text-secondary);"></i>
                        <p class="text-muted mt-3">No students match the current filters</p>
                    </div>
                `;
                return;
            }

            containerElement.innerHTML = filtered.map(student => `
                <div class="queue-item" data-student-id="${student.id}">
                    <div class="queue-item-header">
                        <div class="queue-student-info">
                            <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}" 
                                 class="queue-student-avatar" 
                                 alt="${student.name}">
                            <div class="queue-student-details">
                                <h6>${student.name}</h6>
                                <p>Grade ${student.grade} • ID: ${student.id}</p>
                            </div>
                        </div>
                        <div class="queue-item-actions">
                            <span class="risk-badge ${getRiskColorClass(student.riskLevel)}">
                                ${student.riskLevel}
                            </span>
                            <button class="btn btn-sm btn-outline-primary view-profile-btn" 
                                    data-student-id="${student.id}">
                                <i class="bi bi-eye me-1"></i> View Profile
                            </button>
                        </div>
                    </div>
                    <div class="queue-item-body">
                        <div class="queue-metric">
                            <span class="queue-metric-label">Risk Score</span>
                            <span class="queue-metric-value">${student.riskScore || 0}/100</span>
                        </div>
                        <div class="queue-metric">
                            <span class="queue-metric-label">Attendance</span>
                            <span class="queue-metric-value">${student.attendance || 0}%</span>
                        </div>
                        <div class="queue-metric">
                            <span class="queue-metric-label">Mastery</span>
                            <span class="queue-metric-value">${student.mastery || 0}%</span>
                        </div>
                        <div class="queue-metric">
                            <span class="queue-metric-label">Intervention</span>
                            <span class="intervention-status-badge status-${student.interventionStatus || 'none'}">
                                ${student.interventionStatus || 'None'}
                            </span>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }

    // ============================================================================
    // InterventionPlanBuilder Component
    // ============================================================================

    class InterventionPlanBuilder {
        constructor(studentId) {
            this.studentId = studentId;
        }

        async createPlan(planData) {
            const plan = {
                id: generateId('intervention'),
                studentId: this.studentId,
                notes: planData.notes,
                actionSteps: planData.actionSteps,
                assignedTo: planData.assignedTo,
                assignedStaffId: planData.assignedStaffId,
                status: 'planned',
                createdAt: Date.now(),
                updatedAt: Date.now()
            };

            try {
                const response = await fetch('/api/beacon/interventions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(plan)
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                
                // Show success toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Intervention plan created successfully', 'success');
                }
            } catch (error) {
                console.error('Failed to create intervention plan:', error);
                
                // Show error toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Failed to create intervention plan', 'error');
                }
                
                throw error;
            }

            return plan;
        }

        async updateStatus(planId, newStatus) {
            const update = {
                status: newStatus,
                updatedAt: Date.now()
            };

            if (newStatus === 'resolved') {
                update.resolvedAt = Date.now();
            }

            try {
                const response = await fetch(`/api/beacon/interventions/${planId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(update)
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                
                // Show success toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Intervention status updated', 'success');
                }
            } catch (error) {
                console.error('Failed to update intervention status:', error);
                
                // Show error toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Failed to update intervention status', 'error');
                }
                
                throw error;
            }
        }

        async loadPlans() {
            try {
                const response = await fetch(`/api/beacon/interventions/${this.studentId}`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return await response.json();
            } catch (error) {
                console.error('Failed to load intervention plans:', error);
                
                // Show error toast
                if (typeof UI !== 'undefined' && UI.showToast) {
                    UI.showToast('Failed to load intervention plans', 'error');
                }
                
                return [];
            }
        }

        render(containerElement, plans) {
            if (!plans || plans.length === 0) {
                containerElement.innerHTML = `
                    <div class="text-center py-4">
                        <i class="bi bi-clipboard" style="font-size: 2rem; color: var(--text-secondary);"></i>
                        <p class="text-muted mt-2">No intervention plans yet</p>
                    </div>
                `;
                return;
            }

            containerElement.innerHTML = plans.map(plan => `
                <div class="intervention-plan-item">
                    <div class="intervention-plan-header">
                        <div>
                            <div class="intervention-plan-title">
                                Intervention Plan
                            </div>
                            <div class="intervention-plan-meta">
                                Created ${formatDate(plan.createdAt)} • 
                                Assigned to ${plan.assignedTo}
                            </div>
                        </div>
                        <span class="intervention-status-badge status-${plan.status}">
                            ${plan.status}
                        </span>
                    </div>
                    <div class="intervention-plan-body">
                        <div class="intervention-plan-notes">
                            ${plan.notes}
                        </div>
                        <div class="intervention-plan-actions">
                            ${plan.status === 'planned' ? `
                                <button class="btn btn-sm btn-primary update-status-btn" 
                                        data-plan-id="${plan.id}" 
                                        data-status="active">
                                    <i class="bi bi-play-circle me-1"></i> Start
                                </button>
                            ` : ''}
                            ${plan.status === 'active' ? `
                                <button class="btn btn-sm btn-success update-status-btn" 
                                        data-plan-id="${plan.id}" 
                                        data-status="resolved">
                                    <i class="bi bi-check-circle me-1"></i> Resolve
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            `).join('');
        }
    }

    // ============================================================================
    // RiskTrendVisualizer Component
    // ============================================================================

    class RiskTrendVisualizer {
        constructor(studentId) {
            this.studentId = studentId;
        }

        async loadTrendData() {
            try {
                const response = await fetch(`/api/beacon/students/${this.studentId}/trends`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return await response.json();
            } catch (error) {
                console.error('Failed to load trend data:', error);
                return null;
            }
        }

        renderWeeklyRiskGraph(canvasElement, data) {
            if (!data || typeof Chart === 'undefined') return;

            new Chart(canvasElement, {
                type: 'line',
                data: {
                    labels: data.weeks,
                    datasets: [{
                        label: 'Risk Score',
                        data: data.scores,
                        borderColor: 'rgba(239, 68, 68, 1)',
                        backgroundColor: 'rgba(239, 68, 68, 0.2)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: getGlassmorphismChartOptions()
            });
        }

        renderAttendanceChart(canvasElement, data) {
            if (!data || typeof Chart === 'undefined') return;

            new Chart(canvasElement, {
                type: 'bar',
                data: {
                    labels: data.weeks,
                    datasets: [{
                        label: 'Attendance %',
                        data: data.attendance,
                        backgroundColor: 'rgba(59, 130, 246, 0.6)',
                        borderColor: 'rgba(59, 130, 246, 1)',
                        borderWidth: 1
                    }]
                },
                options: getGlassmorphismChartOptions()
            });
        }

        renderMasteryChart(canvasElement, data) {
            if (!data || typeof Chart === 'undefined') return;

            new Chart(canvasElement, {
                type: 'line',
                data: {
                    labels: data.weeks,
                    datasets: [{
                        label: 'Mastery Score',
                        data: data.mastery,
                        borderColor: 'rgba(34, 197, 94, 1)',
                        backgroundColor: 'rgba(34, 197, 94, 0.2)',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: getGlassmorphismChartOptions()
            });
        }
    }

    // ============================================================================
    // ParentAlertSystem Component
    // ============================================================================

    class ParentAlertSystem {
        constructor(studentId) {
            this.studentId = studentId;
        }

        async getConsentStatus() {
            try {
                const response = await fetch(`/api/beacon/students/${this.studentId}`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                const student = await response.json();
                return student.parentConsentEnabled || false;
            } catch (error) {
                console.error('Failed to get consent status:', error);
                return false;
            }
        }

        async toggleConsent(enabled) {
            try {
                const response = await fetch(`/api/beacon/students/${this.studentId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ parentConsentEnabled: enabled })
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
            } catch (error) {
                console.error('Failed to toggle consent:', error);
                throw error;
            }
        }

        async sendAlert(message, riskLevel) {
            const consentEnabled = await this.getConsentStatus();
            if (!consentEnabled) {
                throw new Error('Parent consent not enabled');
            }

            try {
                const response = await fetch('/api/beacon/parent-alerts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        studentId: this.studentId,
                        message: message,
                        riskLevel: riskLevel,
                        sentAt: Date.now()
                    })
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
            } catch (error) {
                console.error('Failed to send parent alert:', error);
                throw error;
            }
        }

        getAlertPreview(riskData) {
            return `Your child ${riskData.studentName} has been identified as ${riskData.riskLevel} risk for dropout. Key concerns: ${riskData.topDrivers.join(', ')}.`;
        }
    }

    // ============================================================================
    // CounselorEscalation Component
    // ============================================================================

    class CounselorEscalation {
        async escalateStudent(studentId, teacherId, reason) {
            try {
                const response = await fetch('/api/beacon/escalations', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        id: generateId('escalation'),
                        studentId: studentId,
                        teacherId: teacherId,
                        reason: reason,
                        escalatedAt: Date.now(),
                        status: 'pending'
                    })
                });
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
            } catch (error) {
                console.error('Failed to escalate student:', error);
                throw error;
            }
        }

        async loadEscalationQueue(counselorId) {
            try {
                const response = await fetch(`/api/beacon/counselors/${counselorId}/escalations`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                return await response.json();
            } catch (error) {
                console.error('Failed to load escalation queue:', error);
                return [];
            }
        }

        render(containerElement, escalations) {
            if (!escalations || escalations.length === 0) {
                containerElement.innerHTML = `
                    <div class="text-center py-4">
                        <i class="bi bi-inbox" style="font-size: 2rem; color: var(--text-secondary);"></i>
                        <p class="text-muted mt-2">No escalations pending</p>
                    </div>
                `;
                return;
            }

            containerElement.innerHTML = escalations.map(esc => `
                <div class="escalation-item" data-escalation-id="${esc.id}">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6>${esc.studentName}</h6>
                            <p class="text-muted mb-2">${esc.reason}</p>
                            <small class="text-muted">Escalated ${timeAgo(esc.escalatedAt)}</small>
                        </div>
                        <span class="risk-badge ${getRiskColorClass(esc.riskLevel)}">
                            ${esc.riskLevel}
                        </span>
                    </div>
                </div>
            `).join('');
        }
    }

    // ============================================================================
    // BeaconHeatmap Component
    // ============================================================================

    class BeaconHeatmap {
        constructor(teacherId) {
            this.teacherId = teacherId;
        }

        async loadHeatmapData() {
            try {
                const response = await fetch(`/api/beacon/teachers/${this.teacherId}/students`);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }
                const students = await response.json();
                return this.aggregateByRisk(students);
            } catch (error) {
                console.error('Failed to load heatmap data:', error);
                return { Low: [], Medium: [], High: [], Critical: [] };
            }
        }

        aggregateByRisk(students) {
            const distribution = {
                Low: [],
                Medium: [],
                High: [],
                Critical: []
            };

            students.forEach(student => {
                const level = student.riskLevel || 'Low';
                if (distribution[level]) {
                    distribution[level].push(student);
                }
            });

            return distribution;
        }

        render(containerElement, distribution) {
            const levels = ['Critical', 'High', 'Medium', 'Low'];
            
            containerElement.innerHTML = levels.map(level => `
                <div class="heatmap-cell ${getRiskColorClass(level)}" 
                     data-risk-level="${level}">
                    <div class="heatmap-cell-count">
                        ${distribution[level]?.length || 0}
                    </div>
                    <div class="heatmap-cell-label">
                        ${level} Risk
                    </div>
                </div>
            `).join('');
        }
    }

    // ============================================================================
    // Public API
    // ============================================================================

    return {
        // Components
        RiskScoreCalculator,
        InterventionQueue,
        InterventionPlanBuilder,
        RiskTrendVisualizer,
        ParentAlertSystem,
        CounselorEscalation,
        BeaconHeatmap,

        // Utility Functions
        generateId,
        delay,
        formatDate,
        timeAgo,
        getRiskLevel,
        getRiskColorClass,
        getRiskValue,
        normalizeDrivers,
        calculateConfidence,
        getGlassmorphismChartOptions
    };
})();

// Make Beacon available globally
if (typeof window !== 'undefined') {
    window.Beacon = Beacon;
}
