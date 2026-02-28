/**
 * Counselor Dashboard - Escalation Management
 * Handles escalation queue, student conversation history, and intervention planning
 */

class CounselorDashboard {
    constructor() {
        this.currentEscalation = null;
        this.currentRiskStudent = null;
        this.escalations = [];
        this.riskStudents = [];
        this.filters = {
            severity: '',
            type: '',
            status: 'OPEN'
        };
        this.currentView = 'escalations'; // 'escalations' or 'risk'
        this.init();
    }

    init() {
        this.loadEscalations();
        this.loadRiskStudents();
        this.attachEventListeners();
    }

    attachEventListeners() {
        // View switching
        document.getElementById('riskAlertsLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchView('risk');
        });

        document.querySelector('a[href="#escalations"]')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchView('escalations');
        });

        // Filter controls
        document.getElementById('applyFilters')?.addEventListener('click', () => {
            this.filters.severity = document.getElementById('severityFilter').value;
            this.filters.type = document.getElementById('typeFilter').value;
            this.filters.status = document.getElementById('statusFilter').value;
            this.loadEscalations();
        });

        // Risk report export
        document.getElementById('exportRiskReportBtn')?.addEventListener('click', () => {
            this.exportRiskReport();
        });

        // Modal action buttons
        document.getElementById('contactStudentBtn')?.addEventListener('click', () => {
            this.contactStudent();
        });

        document.getElementById('contactParentBtn')?.addEventListener('click', () => {
            this.contactParent();
        });

        document.getElementById('resolveBtn')?.addEventListener('click', () => {
            this.resolveEscalation();
        });

        // Risk assessment modal buttons
        document.getElementById('createInterventionBtn')?.addEventListener('click', () => {
            this.createInterventionFromRisk();
        });

        document.getElementById('exportStudentReportBtn')?.addEventListener('click', () => {
            this.exportStudentReport();
        });
    }

    switchView(view) {
        this.currentView = view;
        
        if (view === 'risk') {
            document.getElementById('escalationsSection').style.display = 'none';
            document.getElementById('riskAssessmentSection').style.display = 'block';
            
            // Update active nav link
            document.querySelector('a[href="#escalations"]')?.classList.remove('active');
            document.getElementById('riskAlertsLink')?.classList.add('active');
        } else {
            document.getElementById('escalationsSection').style.display = 'block';
            document.getElementById('riskAssessmentSection').style.display = 'none';
            
            // Update active nav link
            document.querySelector('a[href="#escalations"]')?.classList.add('active');
            document.getElementById('riskAlertsLink')?.classList.remove('active');
        }
    }

    loadEscalations() {
        // Generate mock escalations
        this.escalations = this.generateMockEscalations();
        
        // Apply filters
        let filtered = this.escalations.filter(esc => {
            if (this.filters.severity && esc.severity !== this.filters.severity) return false;
            if (this.filters.type && esc.type !== this.filters.type) return false;
            if (this.filters.status && esc.status !== this.filters.status) return false;
            return true;
        });

        // Sort by severity and timestamp (critical first, then by time)
        filtered.sort((a, b) => {
            const severityOrder = { 'CRITICAL': 0, 'HIGH': 1, 'MEDIUM': 2 };
            if (severityOrder[a.severity] !== severityOrder[b.severity]) {
                return severityOrder[a.severity] - severityOrder[b.severity];
            }
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        this.renderEscalationQueue(filtered);
    }

    generateMockEscalations() {
        const students = [
            { id: 'S001', name: 'Alex Martinez', grade: '10th' },
            { id: 'S002', name: 'Jordan Lee', grade: '11th' },
            { id: 'S003', name: 'Taylor Chen', grade: '9th' },
            { id: 'S004', name: 'Morgan Davis', grade: '12th' },
            { id: 'S005', name: 'Casey Wilson', grade: '10th' }
        ];

        const types = ['MINDSHIELD', 'DROPOUT', 'INTEGRITY'];
        const severities = ['CRITICAL', 'HIGH', 'MEDIUM'];
        
        return students.map((student, index) => {
            const type = types[index % types.length];
            const severity = severities[index % severities.length];
            
            return {
                escalationId: `ESC-${Date.now()}-${index}`,
                studentId: student.id,
                studentName: student.name,
                grade: student.grade,
                type: type,
                severity: severity,
                status: index < 3 ? 'OPEN' : (index === 3 ? 'IN_PROGRESS' : 'RESOLVED'),
                context: this.getContextForType(type),
                indicators: this.getIndicatorsForType(type, severity),
                createdAt: new Date(Date.now() - (index * 3600000)).toISOString(),
                consentObtained: severity === 'CRITICAL' ? true : Math.random() > 0.5,
                parentNotified: severity === 'CRITICAL' ? true : Math.random() > 0.5
            };
        });
    }

    getContextForType(type) {
        const contexts = {
            'MINDSHIELD': 'Student expressed feelings of being overwhelmed and unable to cope with academic pressure during recent interactions.',
            'DROPOUT': 'Student showing declining engagement patterns with mastery levels dropping below 50% across multiple subjects.',
            'INTEGRITY': 'Multiple submissions flagged for low originality scores and suspicious copy-paste patterns detected.'
        };
        return contexts[type] || 'No context available';
    }

    getIndicatorsForType(type, severity) {
        const indicators = {
            'MINDSHIELD': {
                'CRITICAL': ['Self-harm language detected', 'Severe distress indicators', 'Consecutive negative sentiment (5 interactions)'],
                'HIGH': ['Persistent anxiety indicators', 'Consecutive negative sentiment (3 interactions)', 'Explicit support request'],
                'MEDIUM': ['Stress indicators detected', 'Academic pressure concerns', 'Mild anxiety patterns']
            },
            'DROPOUT': {
                'CRITICAL': ['Dropout risk score: 92%', 'Zero engagement for 7 days', 'Failed to submit last 5 assignments'],
                'HIGH': ['Dropout risk score: 78%', 'Declining mastery trend', 'Attendance issues'],
                'MEDIUM': ['Dropout risk score: 65%', 'Inconsistent engagement', 'Mastery below 60% in 2 subjects']
            },
            'INTEGRITY': {
                'CRITICAL': ['Originality score: 35%', 'Direct plagiarism detected', 'Multiple violations'],
                'HIGH': ['Originality score: 55%', 'Suspicious patterns', 'Missing citations'],
                'MEDIUM': ['Originality score: 68%', 'Citation format errors', 'First-time flag']
            }
        };
        return indicators[type]?.[severity] || ['No indicators available'];
    }

    renderEscalationQueue(escalations) {
        const queue = document.getElementById('escalationQueue');
        if (!queue) return;

        if (escalations.length === 0) {
            queue.innerHTML = '<p class="text-muted text-center py-4">No escalations match the current filters.</p>';
            return;
        }

        queue.innerHTML = escalations.map(esc => `
            <div class="glass-card p-3 mb-3 escalation-item" data-escalation-id="${esc.escalationId}">
                <div class="row align-items-center">
                    <div class="col-md-1">
                        <div class="severity-badge severity-${esc.severity.toLowerCase()}">
                            ${this.getSeverityIcon(esc.severity)}
                        </div>
                    </div>
                    <div class="col-md-3">
                        <h6 class="mb-1">${esc.studentName}</h6>
                        <small class="text-muted">Grade ${esc.grade} • ID: ${esc.studentId}</small>
                    </div>
                    <div class="col-md-2">
                        <span class="badge bg-${this.getTypeBadgeColor(esc.type)}">${esc.type}</span>
                    </div>
                    <div class="col-md-3">
                        <small class="text-muted d-block">${this.formatTimestamp(esc.createdAt)}</small>
                        <small class="text-muted">${esc.indicators.length} indicators</small>
                    </div>
                    <div class="col-md-2">
                        <span class="badge bg-${this.getStatusBadgeColor(esc.status)}">${esc.status.replace('_', ' ')}</span>
                    </div>
                    <div class="col-md-1 text-end">
                        <button class="btn btn-sm btn-primary view-escalation-btn" data-escalation-id="${esc.escalationId}">
                            <i class="bi bi-eye"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Attach click handlers to view buttons
        document.querySelectorAll('.view-escalation-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const escalationId = e.currentTarget.getAttribute('data-escalation-id');
                this.viewEscalation(escalationId);
            });
        });
    }

    getSeverityIcon(severity) {
        const icons = {
            'CRITICAL': '<i class="bi bi-exclamation-circle-fill text-danger"></i>',
            'HIGH': '<i class="bi bi-exclamation-triangle-fill text-warning"></i>',
            'MEDIUM': '<i class="bi bi-info-circle-fill text-info"></i>'
        };
        return icons[severity] || '';
    }

    getTypeBadgeColor(type) {
        const colors = {
            'MINDSHIELD': 'danger',
            'DROPOUT': 'warning',
            'INTEGRITY': 'info'
        };
        return colors[type] || 'secondary';
    }

    getStatusBadgeColor(status) {
        const colors = {
            'OPEN': 'danger',
            'IN_PROGRESS': 'warning',
            'RESOLVED': 'success'
        };
        return colors[status] || 'secondary';
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 60) return `${diffMins} minutes ago`;
        if (diffHours < 24) return `${diffHours} hours ago`;
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString();
    }

    viewEscalation(escalationId) {
        this.currentEscalation = this.escalations.find(e => e.escalationId === escalationId);
        if (!this.currentEscalation) return;

        this.renderEscalationDetails();
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('escalationModal'));
        modal.show();
    }

    renderEscalationDetails() {
        const esc = this.currentEscalation;

        // Student Info
        document.getElementById('studentInfo').innerHTML = `
            <div class="glass-card p-3">
                <p class="mb-2"><strong>Name:</strong> ${esc.studentName}</p>
                <p class="mb-2"><strong>Student ID:</strong> ${esc.studentId}</p>
                <p class="mb-2"><strong>Grade:</strong> ${esc.grade}</p>
                <p class="mb-2"><strong>Escalation ID:</strong> ${esc.escalationId}</p>
                <p class="mb-0"><strong>Created:</strong> ${new Date(esc.createdAt).toLocaleString()}</p>
            </div>
        `;

        // Escalation Context
        document.getElementById('escalationContext').innerHTML = `
            <div class="glass-card p-3">
                <div class="mb-3">
                    <span class="badge bg-${this.getTypeBadgeColor(esc.type)} me-2">${esc.type}</span>
                    <span class="badge bg-${this.getSeverityBadgeColor(esc.severity)}">${esc.severity}</span>
                </div>
                <p class="mb-3">${esc.context}</p>
                <div class="row">
                    <div class="col-6">
                        <small class="text-muted">Consent Obtained:</small>
                        <p class="mb-0">${esc.consentObtained ? '<i class="bi bi-check-circle-fill text-success"></i> Yes' : '<i class="bi bi-x-circle-fill text-danger"></i> No'}</p>
                    </div>
                    <div class="col-6">
                        <small class="text-muted">Parent Notified:</small>
                        <p class="mb-0">${esc.parentNotified ? '<i class="bi bi-check-circle-fill text-success"></i> Yes' : '<i class="bi bi-x-circle-fill text-danger"></i> No'}</p>
                    </div>
                </div>
            </div>
        `;

        // Risk Indicators
        document.getElementById('riskIndicators').innerHTML = `
            <div class="glass-card p-3">
                <ul class="list-unstyled mb-0">
                    ${esc.indicators.map(indicator => `
                        <li class="mb-2">
                            <i class="bi bi-exclamation-triangle text-warning me-2"></i>
                            ${indicator}
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;

        // Conversation History
        this.renderConversationHistory(esc.studentId);
    }

    getSeverityBadgeColor(severity) {
        const colors = {
            'CRITICAL': 'danger',
            'HIGH': 'warning',
            'MEDIUM': 'info'
        };
        return colors[severity] || 'secondary';
    }

    renderConversationHistory(studentId) {
        // Generate mock conversation history
        const conversations = [
            {
                timestamp: new Date(Date.now() - 7200000).toISOString(),
                type: 'QUESTION',
                content: 'I don\'t understand this math problem at all. I feel like I\'m never going to get it.',
                sentiment: 'NEGATIVE'
            },
            {
                timestamp: new Date(Date.now() - 5400000).toISOString(),
                type: 'QUESTION',
                content: 'Can you help me with the essay? I\'m really stressed about the deadline.',
                sentiment: 'NEGATIVE'
            },
            {
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                type: 'SUPPORT',
                content: 'I\'m feeling really overwhelmed with everything. I don\'t think I can handle this.',
                sentiment: 'NEGATIVE'
            },
            {
                timestamp: new Date(Date.now() - 1800000).toISOString(),
                type: 'QUESTION',
                content: 'I just can\'t do this anymore. Everything is too hard.',
                sentiment: 'CRITICAL'
            }
        ];

        const historyContainer = document.getElementById('conversationHistory');
        historyContainer.innerHTML = conversations.map(conv => `
            <div class="glass-card p-3 mb-2">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-${this.getConversationTypeBadge(conv.type)}">${conv.type}</span>
                    <small class="text-muted">${this.formatTimestamp(conv.timestamp)}</small>
                </div>
                <p class="mb-2">${conv.content}</p>
                <div class="d-flex align-items-center">
                    <small class="text-muted me-2">Sentiment:</small>
                    ${this.getSentimentBadge(conv.sentiment)}
                </div>
            </div>
        `).join('');
    }

    getConversationTypeBadge(type) {
        const colors = {
            'QUESTION': 'primary',
            'SUBMISSION': 'info',
            'SUPPORT': 'warning',
            'ASSESSMENT': 'secondary'
        };
        return colors[type] || 'secondary';
    }

    getSentimentBadge(sentiment) {
        const badges = {
            'POSITIVE': '<span class="badge bg-success">Positive</span>',
            'NEUTRAL': '<span class="badge bg-secondary">Neutral</span>',
            'NEGATIVE': '<span class="badge bg-warning">Negative</span>',
            'CRITICAL': '<span class="badge bg-danger">Critical</span>'
        };
        return badges[sentiment] || '';
    }

    contactStudent() {
        if (!this.currentEscalation) return;

        showNotification('success', `Initiating contact with ${this.currentEscalation.studentName}...`);
        
        // In a real implementation, this would open a messaging interface
        setTimeout(() => {
            showNotification('info', 'Message sent to student. They will be notified via email and in-app notification.');
        }, 1000);
    }

    contactParent() {
        if (!this.currentEscalation) return;

        if (!this.currentEscalation.consentObtained && this.currentEscalation.severity !== 'CRITICAL') {
            showNotification('warning', 'Student consent required before contacting parent. Please obtain consent first.');
            return;
        }

        showNotification('success', `Initiating contact with parent of ${this.currentEscalation.studentName}...`);
        
        // In a real implementation, this would open a messaging interface or send notification
        setTimeout(() => {
            showNotification('info', 'Notification sent to parent via email and mobile app.');
            this.currentEscalation.parentNotified = true;
        }, 1000);
    }

    resolveEscalation() {
        if (!this.currentEscalation) return;

        // Validate intervention plan
        const interventionType = document.getElementById('interventionType').value;
        const actionPlan = document.getElementById('actionPlan').value;
        const followUpDate = document.getElementById('followUpDate').value;

        if (!interventionType || !actionPlan || !followUpDate) {
            showNotification('warning', 'Please complete the intervention plan before resolving.');
            return;
        }

        // Create intervention record
        const intervention = {
            escalationId: this.currentEscalation.escalationId,
            studentId: this.currentEscalation.studentId,
            type: interventionType,
            actionPlan: actionPlan,
            followUpDate: followUpDate,
            notes: document.getElementById('interventionNotes').value,
            createdAt: new Date().toISOString(),
            createdBy: 'Dr. Sarah Johnson'
        };

        // Update escalation status
        this.currentEscalation.status = 'RESOLVED';
        this.currentEscalation.resolution = actionPlan;
        this.currentEscalation.resolvedAt = new Date().toISOString();

        showNotification('success', `Escalation resolved. Intervention plan created for ${this.currentEscalation.studentName}.`);

        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('escalationModal'));
        modal.hide();

        // Reload escalations
        setTimeout(() => {
            this.loadEscalations();
        }, 500);

        // Clear form
        document.getElementById('interventionType').value = '';
        document.getElementById('actionPlan').value = '';
        document.getElementById('followUpDate').value = '';
        document.getElementById('interventionNotes').value = '';
    }

    // Risk Assessment Methods
    loadRiskStudents() {
        // Generate mock risk students
        this.riskStudents = this.generateMockRiskStudents();
        this.renderRiskStudentsList();
    }

    generateMockRiskStudents() {
        const students = [
            { id: 'S101', name: 'Emma Thompson', grade: '10th', riskScore: 92 },
            { id: 'S102', name: 'Michael Chen', grade: '11th', riskScore: 88 },
            { id: 'S103', name: 'Sarah Johnson', grade: '9th', riskScore: 85 },
            { id: 'S104', name: 'David Martinez', grade: '12th', riskScore: 78 },
            { id: 'S105', name: 'Lisa Anderson', grade: '10th', riskScore: 75 },
            { id: 'S106', name: 'James Wilson', grade: '11th', riskScore: 72 },
            { id: 'S107', name: 'Maria Garcia', grade: '9th', riskScore: 68 },
            { id: 'S108', name: 'Robert Brown', grade: '12th', riskScore: 65 }
        ];

        return students.map(student => {
            const riskLevel = this.getRiskLevel(student.riskScore);
            return {
                ...student,
                riskLevel: riskLevel,
                factors: this.generateRiskFactors(student.riskScore),
                trend: this.generateRiskTrend(),
                lastUpdate: new Date(Date.now() - Math.random() * 86400000).toISOString()
            };
        });
    }

    getRiskLevel(score) {
        if (score >= 85) return 'CRITICAL';
        if (score >= 70) return 'HIGH';
        if (score >= 50) return 'MEDIUM';
        return 'LOW';
    }

    generateRiskFactors(riskScore) {
        const allFactors = [
            { name: 'Engagement', score: Math.max(0, 100 - riskScore - Math.random() * 20), weight: 0.3 },
            { name: 'Mastery Level', score: Math.max(0, 100 - riskScore - Math.random() * 15), weight: 0.3 },
            { name: 'Attendance', score: Math.max(0, 100 - riskScore - Math.random() * 25), weight: 0.2 },
            { name: 'Assignment Completion', score: Math.max(0, 100 - riskScore - Math.random() * 30), weight: 0.2 }
        ];
        return allFactors;
    }

    generateRiskTrend() {
        // Generate 14 days of risk scores
        const trend = [];
        let baseScore = 50 + Math.random() * 30;
        
        for (let i = 13; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            baseScore += (Math.random() - 0.4) * 5; // Slight upward trend
            baseScore = Math.max(40, Math.min(95, baseScore));
            
            trend.push({
                date: date.toISOString().split('T')[0],
                score: Math.round(baseScore)
            });
        }
        
        return trend;
    }

    renderRiskStudentsList() {
        const container = document.getElementById('riskStudentsList');
        if (!container) return;

        container.innerHTML = this.riskStudents.map(student => `
            <div class="glass-card p-3 mb-3 risk-student-item" data-student-id="${student.id}">
                <div class="row align-items-center">
                    <div class="col-md-1">
                        <div class="risk-score-badge risk-${student.riskLevel.toLowerCase()}">
                            ${student.riskScore}%
                        </div>
                    </div>
                    <div class="col-md-3">
                        <h6 class="mb-1">${student.name}</h6>
                        <small class="text-muted">Grade ${student.grade} • ID: ${student.id}</small>
                    </div>
                    <div class="col-md-2">
                        <span class="badge bg-${this.getRiskBadgeColor(student.riskLevel)}">${student.riskLevel} RISK</span>
                    </div>
                    <div class="col-md-3">
                        <div class="risk-mini-chart">
                            ${this.renderMiniTrendChart(student.trend)}
                        </div>
                    </div>
                    <div class="col-md-2">
                        <small class="text-muted">Updated ${this.formatTimestamp(student.lastUpdate)}</small>
                    </div>
                    <div class="col-md-1 text-end">
                        <button class="btn btn-sm btn-primary view-risk-btn" data-student-id="${student.id}">
                            <i class="bi bi-eye"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        // Attach click handlers
        document.querySelectorAll('.view-risk-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const studentId = e.currentTarget.getAttribute('data-student-id');
                this.viewRiskAssessment(studentId);
            });
        });
    }

    getRiskBadgeColor(level) {
        const colors = {
            'CRITICAL': 'danger',
            'HIGH': 'warning',
            'MEDIUM': 'info',
            'LOW': 'success'
        };
        return colors[level] || 'secondary';
    }

    renderMiniTrendChart(trend) {
        const maxScore = Math.max(...trend.map(t => t.score));
        const minScore = Math.min(...trend.map(t => t.score));
        const range = maxScore - minScore || 1;
        
        const points = trend.map((t, i) => {
            const x = (i / (trend.length - 1)) * 100;
            const y = 100 - ((t.score - minScore) / range) * 100;
            return `${x},${y}`;
        }).join(' ');
        
        return `
            <svg width="100%" height="30" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline 
                    points="${points}" 
                    fill="none" 
                    stroke="${this.getTrendColor(trend)}" 
                    stroke-width="3"
                />
            </svg>
        `;
    }

    getTrendColor(trend) {
        const lastScore = trend[trend.length - 1].score;
        if (lastScore >= 85) return '#ef4444';
        if (lastScore >= 70) return '#f59e0b';
        return '#3b82f6';
    }

    viewRiskAssessment(studentId) {
        this.currentRiskStudent = this.riskStudents.find(s => s.id === studentId);
        if (!this.currentRiskStudent) return;

        this.renderRiskAssessmentDetails();
        
        const modal = new bootstrap.Modal(document.getElementById('riskAssessmentModal'));
        modal.show();
    }

    renderRiskAssessmentDetails() {
        const student = this.currentRiskStudent;

        // Student Info
        document.getElementById('riskStudentInfo').innerHTML = `
            <div class="glass-card p-3">
                <p class="mb-2"><strong>Name:</strong> ${student.name}</p>
                <p class="mb-2"><strong>Student ID:</strong> ${student.id}</p>
                <p class="mb-2"><strong>Grade:</strong> ${student.grade}</p>
                <p class="mb-0"><strong>Last Updated:</strong> ${new Date(student.lastUpdate).toLocaleString()}</p>
            </div>
        `;

        // Risk Score Gauge
        this.renderRiskScoreGauge(student.riskScore);

        // Risk Timeline
        this.renderRiskTimeline(student.trend);

        // Contributing Factors
        this.renderContributingFactors(student.factors);

        // Recommended Actions
        this.renderRecommendedActions(student.riskLevel);
    }

    renderRiskScoreGauge(score) {
        const container = document.getElementById('riskScoreGauge');
        const color = score >= 85 ? '#ef4444' : score >= 70 ? '#f59e0b' : '#3b82f6';
        const rotation = (score / 100) * 180 - 90;
        
        container.innerHTML = `
            <div class="glass-card p-4 text-center">
                <div class="risk-gauge-container" style="position: relative; width: 200px; height: 120px; margin: 0 auto;">
                    <svg width="200" height="120" viewBox="0 0 200 120">
                        <!-- Background arc -->
                        <path d="M 20 100 A 80 80 0 0 1 180 100" 
                              fill="none" 
                              stroke="rgba(255,255,255,0.1)" 
                              stroke-width="20"/>
                        
                        <!-- Low risk zone (green) -->
                        <path d="M 20 100 A 80 80 0 0 1 73.6 36.4" 
                              fill="none" 
                              stroke="#10b981" 
                              stroke-width="20" 
                              opacity="0.3"/>
                        
                        <!-- Medium risk zone (yellow) -->
                        <path d="M 73.6 36.4 A 80 80 0 0 1 126.4 36.4" 
                              fill="none" 
                              stroke="#f59e0b" 
                              stroke-width="20" 
                              opacity="0.3"/>
                        
                        <!-- High risk zone (red) -->
                        <path d="M 126.4 36.4 A 80 80 0 0 1 180 100" 
                              fill="none" 
                              stroke="#ef4444" 
                              stroke-width="20" 
                              opacity="0.3"/>
                        
                        <!-- Needle -->
                        <line x1="100" y1="100" x2="100" y2="30" 
                              stroke="${color}" 
                              stroke-width="3" 
                              transform="rotate(${rotation} 100 100)"/>
                        <circle cx="100" cy="100" r="8" fill="${color}"/>
                    </svg>
                    <div style="position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%);">
                        <h2 class="mb-0" style="color: ${color};">${score}%</h2>
                        <small class="text-muted">Dropout Risk Score</small>
                    </div>
                </div>
                <div class="mt-3 d-flex justify-content-around text-center">
                    <div>
                        <small class="text-success">0-50%</small><br>
                        <small class="text-muted">Low</small>
                    </div>
                    <div>
                        <small class="text-warning">50-70%</small><br>
                        <small class="text-muted">Medium</small>
                    </div>
                    <div>
                        <small class="text-danger">70-100%</small><br>
                        <small class="text-muted">High</small>
                    </div>
                </div>
            </div>
        `;
    }

    renderRiskTimeline(trend) {
        const container = document.getElementById('riskTimeline');
        const maxScore = Math.max(...trend.map(t => t.score));
        const minScore = Math.min(...trend.map(t => t.score));
        const range = maxScore - minScore || 1;
        
        const points = trend.map((t, i) => {
            const x = (i / (trend.length - 1)) * 100;
            const y = 100 - ((t.score - minScore) / range) * 100;
            return `${x},${y}`;
        }).join(' ');
        
        container.innerHTML = `
            <div class="glass-card p-3">
                <svg width="100%" height="150" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <!-- Grid lines -->
                    <line x1="0" y1="25" x2="100" y2="25" stroke="rgba(255,255,255,0.1)" stroke-width="0.5"/>
                    <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.1)" stroke-width="0.5"/>
                    <line x1="0" y1="75" x2="100" y2="75" stroke="rgba(255,255,255,0.1)" stroke-width="0.5"/>
                    
                    <!-- Trend line -->
                    <polyline 
                        points="${points}" 
                        fill="none" 
                        stroke="#6366f1" 
                        stroke-width="2"
                    />
                    
                    <!-- Area under curve -->
                    <polygon 
                        points="${points} 100,100 0,100" 
                        fill="url(#gradient)" 
                        opacity="0.3"
                    />
                    
                    <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" style="stop-color:#6366f1;stop-opacity:0.5" />
                            <stop offset="100%" style="stop-color:#6366f1;stop-opacity:0" />
                        </linearGradient>
                    </defs>
                </svg>
                <div class="d-flex justify-content-between mt-2">
                    <small class="text-muted">${trend[0].date}</small>
                    <small class="text-muted">${trend[trend.length - 1].date}</small>
                </div>
                <div class="mt-2 text-center">
                    <small class="text-muted">
                        Trend: ${trend[trend.length - 1].score > trend[0].score ? 
                            '<span class="text-danger">↑ Increasing</span>' : 
                            '<span class="text-success">↓ Decreasing</span>'}
                    </small>
                </div>
            </div>
        `;
    }

    renderContributingFactors(factors) {
        const container = document.getElementById('contributingFactors');
        
        container.innerHTML = `
            <div class="glass-card p-3">
                ${factors.map(factor => {
                    const barColor = factor.score < 50 ? '#ef4444' : factor.score < 70 ? '#f59e0b' : '#10b981';
                    return `
                        <div class="mb-3">
                            <div class="d-flex justify-content-between mb-1">
                                <small><strong>${factor.name}</strong></small>
                                <small class="text-muted">${Math.round(factor.score)}% (Weight: ${Math.round(factor.weight * 100)}%)</small>
                            </div>
                            <div class="progress" style="height: 8px;">
                                <div class="progress-bar" 
                                     style="width: ${factor.score}%; background-color: ${barColor};">
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderRecommendedActions(riskLevel) {
        const container = document.getElementById('recommendedActions');
        
        const actions = {
            'CRITICAL': [
                'Immediate one-on-one counseling session',
                'Contact parent/guardian within 24 hours',
                'Coordinate with teachers for academic support plan',
                'Schedule daily check-ins for next 2 weeks',
                'Consider external referral if needed'
            ],
            'HIGH': [
                'Schedule counseling session within 3 days',
                'Notify parent/guardian with consent',
                'Develop personalized intervention plan',
                'Weekly progress monitoring',
                'Connect with academic support resources'
            ],
            'MEDIUM': [
                'Monitor engagement patterns closely',
                'Offer study skills workshop',
                'Bi-weekly check-ins',
                'Encourage participation in peer support groups',
                'Provide additional learning resources'
            ]
        };
        
        const actionList = actions[riskLevel] || actions['MEDIUM'];
        
        container.innerHTML = `
            <div class="glass-card p-3">
                <ul class="list-unstyled mb-0">
                    ${actionList.map(action => `
                        <li class="mb-2">
                            <i class="bi bi-check-circle text-primary me-2"></i>
                            ${action}
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    createInterventionFromRisk() {
        if (!this.currentRiskStudent) return;
        
        showNotification('info', `Creating intervention plan for ${this.currentRiskStudent.name}...`);
        
        // Close risk modal and open escalation modal with pre-filled data
        const riskModal = bootstrap.Modal.getInstance(document.getElementById('riskAssessmentModal'));
        riskModal.hide();
        
        setTimeout(() => {
            showNotification('success', 'Intervention plan template created. Please complete the details.');
        }, 500);
    }

    exportStudentReport() {
        if (!this.currentRiskStudent) return;
        
        const student = this.currentRiskStudent;
        const reportData = {
            studentName: student.name,
            studentId: student.id,
            grade: student.grade,
            riskScore: student.riskScore,
            riskLevel: student.riskLevel,
            factors: student.factors,
            trend: student.trend,
            generatedAt: new Date().toISOString()
        };
        
        // Create downloadable JSON report
        const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `risk-assessment-${student.id}-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('success', `Risk assessment report exported for ${student.name}`);
    }

    exportRiskReport() {
        const reportData = {
            generatedAt: new Date().toISOString(),
            summary: {
                critical: this.riskStudents.filter(s => s.riskLevel === 'CRITICAL').length,
                high: this.riskStudents.filter(s => s.riskLevel === 'HIGH').length,
                medium: this.riskStudents.filter(s => s.riskLevel === 'MEDIUM').length,
                total: this.riskStudents.length
            },
            students: this.riskStudents.map(s => ({
                id: s.id,
                name: s.name,
                grade: s.grade,
                riskScore: s.riskScore,
                riskLevel: s.riskLevel,
                lastUpdate: s.lastUpdate
            }))
        };
        
        const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `risk-dashboard-report-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        showNotification('success', 'Risk dashboard report exported successfully');
    }
}

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new CounselorDashboard();
});
