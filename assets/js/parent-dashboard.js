// Parent Dashboard JavaScript
// Handles parent dashboard functionality including child progress monitoring, milestones, and notifications

// Mock data for development
const mockChildren = [
    { 
        id: 'child-1', 
        name: 'Emma Johnson', 
        grade: '10th Grade',
        overallMastery: 85,
        studyStreak: 7,
        avatar: 'EJ'
    },
    { 
        id: 'child-2', 
        name: 'Liam Johnson', 
        grade: '8th Grade',
        overallMastery: 72,
        studyStreak: 3,
        avatar: 'LJ'
    }
];

const mockMilestones = [
    { 
        id: 1, 
        type: 'MASTERY', 
        title: 'Algebra Mastery Achieved', 
        description: 'Reached 85% mastery in Algebra',
        subject: 'Mathematics',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        icon: 'trophy',
        color: 'success'
    },
    { 
        id: 2, 
        type: 'STREAK', 
        title: '7-Day Study Streak', 
        description: 'Maintained consistent study habits for a week',
        subject: 'General',
        timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        icon: 'fire',
        color: 'warning'
    },
    { 
        id: 3, 
        type: 'ACHIEVEMENT', 
        title: 'Perfect Assignment Score', 
        description: 'Scored 100% on Physics Lab Report',
        subject: 'Physics',
        timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        icon: 'star',
        color: 'primary'
    }
];

const mockSubjects = [
    { name: 'Mathematics', mastery: 85, trend: 'up', change: 5 },
    { name: 'Physics', mastery: 78, trend: 'up', change: 3 },
    { name: 'Chemistry', mastery: 72, trend: 'stable', change: 0 },
    { name: 'Biology', mastery: 88, trend: 'up', change: 7 },
    { name: 'English', mastery: 65, trend: 'down', change: -2 }
];

const mockAssessments = [
    { 
        id: 1, 
        title: 'Calculus Final Exam', 
        subject: 'Mathematics',
        date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
        readiness: 85,
        type: 'exam'
    },
    { 
        id: 2, 
        title: 'Physics Lab Report', 
        subject: 'Physics',
        date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        readiness: 70,
        type: 'assignment'
    },
    { 
        id: 3, 
        title: 'Chemistry Quiz', 
        subject: 'Chemistry',
        date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        readiness: 60,
        type: 'quiz'
    }
];

const mockGrades = [
    {
        id: 1,
        assignment: 'Algebra Test Chapter 5',
        subject: 'Mathematics',
        grade: 92,
        maxGrade: 100,
        date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        feedback: 'Excellent work on quadratic equations!'
    },
    {
        id: 2,
        assignment: 'Physics Lab Report',
        subject: 'Physics',
        grade: 88,
        maxGrade: 100,
        date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        feedback: 'Good analysis, improve conclusion section'
    },
    {
        id: 3,
        assignment: 'Chemistry Quiz',
        subject: 'Chemistry',
        grade: 75,
        maxGrade: 100,
        date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        feedback: 'Review chemical bonding concepts'
    },
    {
        id: 4,
        assignment: 'Biology Essay',
        subject: 'Biology',
        grade: 95,
        maxGrade: 100,
        date: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        feedback: 'Outstanding research and writing!'
    }
];

const mockMasteryHistory = {
    week: {
        labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        datasets: [
            { label: 'Mathematics', data: [80, 81, 82, 83, 84, 85, 85], color: '#4CAF50' },
            { label: 'Physics', data: [75, 75, 76, 77, 77, 78, 78], color: '#2196F3' },
            { label: 'Chemistry', data: [70, 71, 71, 72, 72, 72, 72], color: '#FF9800' },
            { label: 'Biology', data: [85, 86, 86, 87, 88, 88, 88], color: '#9C27B0' }
        ]
    },
    month: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
        datasets: [
            { label: 'Mathematics', data: [78, 81, 83, 85], color: '#4CAF50' },
            { label: 'Physics', data: [72, 74, 76, 78], color: '#2196F3' },
            { label: 'Chemistry', data: [68, 70, 71, 72], color: '#FF9800' },
            { label: 'Biology', data: [82, 85, 87, 88], color: '#9C27B0' }
        ]
    },
    semester: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May'],
        datasets: [
            { label: 'Mathematics', data: [70, 75, 78, 82, 85], color: '#4CAF50' },
            { label: 'Physics', data: [65, 68, 72, 75, 78], color: '#2196F3' },
            { label: 'Chemistry', data: [60, 64, 68, 70, 72], color: '#FF9800' },
            { label: 'Biology', data: [75, 78, 82, 85, 88], color: '#9C27B0' }
        ]
    }
};

const mockActivities = [
    { 
        id: 1, 
        type: 'question', 
        description: 'Asked 3 questions in Algebra', 
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        icon: 'question-circle'
    },
    { 
        id: 2, 
        type: 'submission', 
        description: 'Submitted Physics Lab Report', 
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
        icon: 'file-earmark-check'
    },
    { 
        id: 3, 
        type: 'study', 
        description: 'Completed review session for Chemistry', 
        timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
        icon: 'book'
    },
    { 
        id: 4, 
        type: 'collaboration', 
        description: 'Participated in Safe Room discussion', 
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
        icon: 'chat-dots'
    }
];

const mockNotifications = [
    { 
        id: 1, 
        type: 'milestone', 
        message: 'Emma achieved 85% mastery in Algebra!', 
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
        read: false,
        priority: 'high'
    },
    { 
        id: 2, 
        type: 'assessment', 
        message: 'Calculus Final Exam in 2 days', 
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
        read: false,
        priority: 'medium'
    },
    { 
        id: 3, 
        type: 'activity', 
        message: 'Emma submitted Physics Lab Report', 
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
        read: true,
        priority: 'low'
    }
];

// State
let currentChild = null;
let masteryChart = null;
let currentPeriod = 'week';
let currentAssessmentView = 'list';

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    setupEventListeners();
    loadChildren();
});

function initializeDashboard() {
    // Initialize sidebar toggle for mobile
    const sidebarToggle = document.getElementById('parentSidebarToggle');
    const sidebar = document.getElementById('parentSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }

    // Initialize notification panel
    const notificationBtn = document.getElementById('notificationBtn');
    const notificationPanel = document.getElementById('notificationPanel');
    const closeNotificationPanel = document.getElementById('closeNotificationPanel');
    
    if (notificationBtn && notificationPanel) {
        notificationBtn.addEventListener('click', function() {
            notificationPanel.classList.toggle('show');
            loadNotifications();
        });
    }
    
    if (closeNotificationPanel && notificationPanel) {
        closeNotificationPanel.addEventListener('click', function() {
            notificationPanel.classList.remove('show');
        });
    }
}

function setupEventListeners() {
    // View all milestones button
    document.getElementById('viewAllMilestonesBtn')?.addEventListener('click', () => {
        navigateToSection('milestones');
    });

    // Navigation links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            // Remove active class from all links
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            // Add active class to clicked link
            this.classList.add('active');
        });
    });

    // Period selector for mastery trend chart
    document.querySelectorAll('[data-period]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('[data-period]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentPeriod = this.dataset.period;
            updateMasteryTrendChart();
        });
    });

    // Assessment view toggle
    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentAssessmentView = this.dataset.view;
            toggleAssessmentView();
        });
    });
}

function loadChildren() {
    const childDropdown = document.getElementById('childDropdown');
    if (!childDropdown) return;

    childDropdown.innerHTML = mockChildren.map(child => `
        <li>
            <a class="dropdown-item-glass" href="#" data-child-id="${child.id}">
                <div class="d-flex align-items-center">
                    <img src="https://ui-avatars.com/api/?name=${child.avatar}&background=random" 
                         class="rounded-circle me-2" 
                         width="24" 
                         height="24" 
                         alt="${child.name}">
                    <div>
                        <div>${child.name}</div>
                        <small class="text-muted">${child.grade}</small>
                    </div>
                </div>
            </a>
        </li>
    `).join('');

    // Add click handlers
    childDropdown.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const childId = this.dataset.childId;
            selectChild(childId);
        });
    });

    // Select first child by default
    if (mockChildren.length > 0) {
        selectChild(mockChildren[0].id);
    }
}

function selectChild(childId) {
    currentChild = mockChildren.find(c => c.id === childId);
    if (!currentChild) return;

    // Update UI
    document.getElementById('selectedChildName').textContent = currentChild.name;
    
    // Load child data
    loadProgressSummary();
    loadMasteryTrendChart();
    loadSubjectProgress();
    loadGradeSummary();
    loadMilestoneTimeline();
    loadAssessmentCalendar();
    loadRecentActivity();
    loadBeaconParentSummary();
    updateNotificationBadge();
}

function loadProgressSummary() {
    if (!currentChild) return;

    // Update summary stats
    document.getElementById('overallMastery').textContent = `${currentChild.overallMastery}%`;
    document.getElementById('milestoneCount').textContent = mockMilestones.length;
    document.getElementById('upcomingAssessments').textContent = mockAssessments.length;
    document.getElementById('studyStreak').textContent = `${currentChild.studyStreak} days`;
}

function loadMasteryTrendChart() {
    const canvas = document.getElementById('masteryTrendChart');
    if (!canvas) return;

    // Destroy existing chart if it exists
    if (masteryChart) {
        masteryChart.destroy();
    }

    // Generate mock mastery data for the chart
    const masteryData = mockSubjects.slice(0, 4).map(subject => ({
        topicName: subject.name,
        score: subject.mastery
    }));

    // Use PREEAICharts to create the mastery progress chart
    masteryChart = PREEAICharts.createMasteryProgressChart('masteryTrendChart', masteryData);
}

function updateMasteryTrendChart() {
    loadMasteryTrendChart();
}

function loadGradeSummary() {
    const gradeSummaryList = document.getElementById('gradeSummaryList');
    if (!gradeSummaryList) return;

    if (mockGrades.length === 0) {
        gradeSummaryList.innerHTML = '<p class="text-muted text-center py-3">No grades yet</p>';
        return;
    }

    gradeSummaryList.innerHTML = mockGrades.slice(0, 4).map(grade => {
        const percentage = (grade.grade / grade.maxGrade) * 100;
        const gradeLevel = percentage >= 90 ? 'excellent' : percentage >= 80 ? 'good' : percentage >= 70 ? 'average' : 'needs-improvement';
        const gradeColor = percentage >= 90 ? 'success' : percentage >= 80 ? 'primary' : percentage >= 70 ? 'warning' : 'danger';
        
        return `
            <div class="grade-card ${gradeLevel}">
                <div class="grade-header">
                    <div class="grade-subject">${grade.subject}</div>
                    <div class="grade-score ${gradeColor}">
                        ${grade.grade}/${grade.maxGrade}
                    </div>
                </div>
                <div class="grade-assignment">${grade.assignment}</div>
                <div class="grade-meta">
                    <span class="grade-date">${formatDate(grade.date)}</span>
                    <span class="grade-percentage">${percentage.toFixed(0)}%</span>
                </div>
                ${grade.feedback ? `<div class="grade-feedback"><i class="bi bi-chat-quote me-1"></i>${grade.feedback}</div>` : ''}
            </div>
        `;
    }).join('');
}

function loadMilestoneTimeline() {
    const milestoneTimeline = document.getElementById('milestoneTimeline');
    if (!milestoneTimeline) return;

    if (mockMilestones.length === 0) {
        milestoneTimeline.innerHTML = '<p class="text-muted text-center py-3">No milestones yet</p>';
        return;
    }

    milestoneTimeline.innerHTML = mockMilestones.map((milestone, index) => `
        <div class="timeline-item">
            <div class="timeline-marker ${milestone.color}">
                <i class="bi bi-${milestone.icon}"></i>
            </div>
            <div class="timeline-content">
                <div class="timeline-header">
                    <div class="timeline-title">${milestone.title}</div>
                    <div class="timeline-date">${formatDate(milestone.timestamp)}</div>
                </div>
                <div class="timeline-description">${milestone.description}</div>
                <div class="timeline-meta">
                    <span class="timeline-subject">${milestone.subject}</span>
                    <span class="timeline-type">${milestone.type}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function loadAssessmentCalendar() {
    loadAssessmentListView();
    loadAssessmentCalendarView();
    toggleAssessmentView();
}

function loadAssessmentListView() {
    const assessmentListView = document.getElementById('assessmentListView');
    if (!assessmentListView) return;

    if (mockAssessments.length === 0) {
        assessmentListView.innerHTML = '<p class="text-muted text-center py-3">No upcoming assessments</p>';
        return;
    }

    assessmentListView.innerHTML = mockAssessments.map(assessment => {
        const daysUntil = Math.ceil((assessment.date - new Date()) / (1000 * 60 * 60 * 24));
        const urgency = daysUntil <= 2 ? 'high' : daysUntil <= 5 ? 'medium' : 'low';
        const readinessLevel = assessment.readiness >= 80 ? 'high' : assessment.readiness >= 60 ? 'medium' : 'low';
        
        return `
            <div class="assessment-item">
                <div class="assessment-icon ${urgency}">
                    <i class="bi bi-${getAssessmentIcon(assessment.type)}"></i>
                </div>
                <div class="assessment-content">
                    <div class="assessment-title">${assessment.title}</div>
                    <div class="assessment-meta">
                        <span class="assessment-subject">${assessment.subject}</span>
                        <span class="assessment-date">${formatDate(assessment.date)}</span>
                    </div>
                    <div class="assessment-readiness">
                        <span class="readiness-label">Readiness:</span>
                        <div class="progress flex-grow-1 mx-2" style="height: 6px;">
                            <div class="progress-bar ${getMasteryColor(assessment.readiness)}" 
                                 style="width: ${assessment.readiness}%"></div>
                        </div>
                        <span class="readiness-value ${readinessLevel}">${assessment.readiness}%</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function loadAssessmentCalendarView() {
    const assessmentCalendarView = document.getElementById('assessmentCalendarView');
    if (!assessmentCalendarView) return;

    // Create a simple calendar view for the next 30 days
    const today = new Date();
    const calendarDays = [];
    
    for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        
        const assessmentsOnDay = mockAssessments.filter(a => 
            a.date.toDateString() === date.toDateString()
        );
        
        calendarDays.push({
            date: date,
            assessments: assessmentsOnDay,
            isToday: date.toDateString() === today.toDateString()
        });
    }

    assessmentCalendarView.innerHTML = `
        <div class="calendar-grid">
            ${calendarDays.map(day => `
                <div class="calendar-day ${day.isToday ? 'today' : ''} ${day.assessments.length > 0 ? 'has-assessment' : ''}">
                    <div class="calendar-day-number">${day.date.getDate()}</div>
                    <div class="calendar-day-name">${day.date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    ${day.assessments.length > 0 ? `
                        <div class="calendar-day-assessments">
                            ${day.assessments.map(a => `
                                <div class="calendar-assessment" title="${a.title}">
                                    <i class="bi bi-${getAssessmentIcon(a.type)}"></i>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

function toggleAssessmentView() {
    const listView = document.getElementById('assessmentListView');
    const calendarView = document.getElementById('assessmentCalendarView');
    
    if (currentAssessmentView === 'list') {
        listView.style.display = 'block';
        calendarView.style.display = 'none';
    } else {
        listView.style.display = 'none';
        calendarView.style.display = 'block';
    }
}

function loadSubjectProgress() {
    const progressList = document.getElementById('subjectProgressList');
    if (!progressList) return;

    progressList.innerHTML = mockSubjects.map(subject => {
        const level = subject.mastery >= 80 ? 'high' : subject.mastery >= 60 ? 'medium' : 'low';
        const trendIcon = subject.trend === 'up' ? 'arrow-up' : subject.trend === 'down' ? 'arrow-down' : 'dash';
        const trendColor = subject.trend === 'up' ? 'success' : subject.trend === 'down' ? 'danger' : 'secondary';
        
        return `
            <div class="subject-progress-item">
                <div class="subject-progress-header">
                    <span class="subject-name">${subject.name}</span>
                    <div class="d-flex align-items-center gap-2">
                        <span class="subject-trend text-${trendColor}">
                            <i class="bi bi-${trendIcon}"></i>
                            ${subject.change !== 0 ? Math.abs(subject.change) + '%' : ''}
                        </span>
                        <span class="subject-mastery ${level}">${subject.mastery}%</span>
                    </div>
                </div>
                <div class="progress" style="height: 8px;">
                    <div class="progress-bar ${getMasteryColor(subject.mastery)}" 
                         style="width: ${subject.mastery}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

function loadRecentActivity() {
    const activityList = document.getElementById('recentActivityList');
    if (!activityList) return;

    if (mockActivities.length === 0) {
        activityList.innerHTML = '<p class="text-muted text-center py-3">No recent activity</p>';
        return;
    }

    activityList.innerHTML = mockActivities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="bi bi-${activity.icon}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-description">${activity.description}</div>
                <div class="activity-time">${formatTimeAgo(activity.timestamp)}</div>
            </div>
        </div>
    `).join('');
}

function loadNotifications() {
    const notificationPanelBody = document.getElementById('notificationPanelBody');
    
    if (!notificationPanelBody) return;
    
    if (mockNotifications.length === 0) {
        notificationPanelBody.innerHTML = '<p class="text-muted text-center py-3">No notifications</p>';
        return;
    }
    
    notificationPanelBody.innerHTML = mockNotifications.map(notif => `
        <div class="notification-item ${notif.read ? 'read' : 'unread'} priority-${notif.priority}">
            <div class="notification-icon ${notif.type}">
                <i class="bi bi-${getNotificationIcon(notif.type)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-message">${notif.message}</div>
                <div class="notification-time">${formatTimeAgo(notif.timestamp)}</div>
            </div>
        </div>
    `).join('');
}

function updateNotificationBadge() {
    const notificationBadge = document.getElementById('notificationBadge');
    if (!notificationBadge) return;
    
    const unreadCount = mockNotifications.filter(n => !n.read).length;
    notificationBadge.textContent = unreadCount;
    notificationBadge.style.display = unreadCount > 0 ? 'block' : 'none';
}

// Load Beacon Parent Summary
async function loadBeaconParentSummary() {
    const container = document.getElementById('beaconParentSummary');
    if (!container) return;
    
    try {
        // Get child's risk data from Mock API (limited parent view)
        let riskData;
        if (typeof MockAPI !== 'undefined') {
            riskData = await MockAPI.get('/beacon/parent/child-risk-summary');
        } else {
            // Fallback mock data
            riskData = {
                studentName: 'Emma Johnson',
                riskFactors: [
                    { factor: 'Attendance', status: 'Good', icon: 'check-circle', color: 'success' },
                    { factor: 'Assignment Completion', status: 'Needs Attention', icon: 'exclamation-triangle', color: 'warning' },
                    { factor: 'Mastery Progress', status: 'Good', icon: 'check-circle', color: 'success' },
                    { factor: 'Wellbeing', status: 'Good', icon: 'check-circle', color: 'success' }
                ],
                interventions: [
                    {
                        title: 'Study Skills Workshop',
                        description: 'Recommended to improve assignment completion',
                        status: 'Planned',
                        date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
                    }
                ],
                supportMessage: 'Your child is doing well overall. We\'re providing additional support in assignment completion to help them succeed.'
            };
        }
        
        // Render risk factors
        let html = `
            <div class="alert alert-info-glass mb-4">
                <i class="bi bi-info-circle me-2"></i>
                ${riskData.supportMessage}
            </div>
            
            <h6 class="mb-3">Support Factors</h6>
            <div class="row g-3 mb-4">
        `;
        
        riskData.riskFactors.forEach(factor => {
            html += `
                <div class="col-md-6 col-lg-3">
                    <div class="glass-card p-3">
                        <div class="d-flex align-items-center">
                            <i class="bi bi-${factor.icon} text-${factor.color} me-2" style="font-size: 1.5rem;"></i>
                            <div>
                                <div class="small text-secondary">${factor.factor}</div>
                                <div class="fw-bold">${factor.status}</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
            </div>
            
            <h6 class="mb-3">Active Support Plans</h6>
        `;
        
        if (riskData.interventions && riskData.interventions.length > 0) {
            html += '<div class="row g-3">';
            riskData.interventions.forEach(intervention => {
                html += `
                    <div class="col-md-6">
                        <div class="glass-card p-3">
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h6 class="mb-0">${intervention.title}</h6>
                                <span class="badge bg-primary">${intervention.status}</span>
                            </div>
                            <p class="text-secondary small mb-2">${intervention.description}</p>
                            <div class="small text-muted">
                                <i class="bi bi-calendar me-1"></i>
                                ${formatDate(intervention.date)}
                            </div>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
        } else {
            html += `
                <div class="text-center text-secondary py-3">
                    <i class="bi bi-check-circle" style="font-size: 2rem; opacity: 0.3;"></i>
                    <p class="mt-2 mb-0">No active support plans needed at this time</p>
                </div>
            `;
        }
        
        container.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading Beacon parent summary:', error);
        container.innerHTML = `
            <div class="alert alert-warning-glass">
                <i class="bi bi-exclamation-triangle me-2"></i>
                Unable to load support summary. Please try again later.
            </div>
        `;
    }
}

// Utility functions
function getMasteryColor(mastery) {
    if (mastery < 60) return 'bg-danger';
    if (mastery < 80) return 'bg-warning';
    return 'bg-success';
}

function getAssessmentIcon(type) {
    const icons = {
        'exam': 'file-earmark-text',
        'assignment': 'file-earmark-check',
        'quiz': 'question-circle',
        'project': 'folder'
    };
    return icons[type] || 'file-earmark';
}

function getNotificationIcon(type) {
    const icons = {
        'milestone': 'trophy',
        'assessment': 'calendar-event',
        'activity': 'activity',
        'alert': 'exclamation-triangle',
        'message': 'chat-dots'
    };
    return icons[type] || 'bell';
}

function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} mins ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    
    return date.toLocaleDateString();
}

function formatDate(date) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    
    const daysUntil = Math.ceil((date - today) / (1000 * 60 * 60 * 24));
    if (daysUntil <= 7) return `In ${daysUntil} days`;
    
    return date.toLocaleDateString();
}

function navigateToSection(section) {
    showNotification(`Navigating to ${section}...`, 'info');
    // TODO: Implement section navigation
}

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        console.log(`[${type}] ${message}`);
    }
}
