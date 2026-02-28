// Teacher Dashboard JavaScript
// Handles teacher dashboard functionality including class management, analytics, and interventions

// Mock data for development
const mockClasses = [
    { id: 'class-1', name: 'Computer Science 101', students: 32, avgMastery: 78 },
    { id: 'class-2', name: 'Mathematics 201', students: 28, avgMastery: 72 },
    { id: 'class-3', name: 'Physics 301', students: 25, avgMastery: 85 }
];

// Generate 30 dummy students using MockAPI
let mockStudents = [];
if (typeof MockAPI !== 'undefined' && MockAPI.generateStudents) {
    mockStudents = MockAPI.generateStudents(30);
} else {
    // Fallback if MockAPI is not available
    mockStudents = [
        { id: 1, name: 'Alice Johnson', mastery: 85, riskScore: 15, engagement: 92, lastActive: '2 hours ago', avatar: 'AJ' },
        { id: 2, name: 'Bob Smith', mastery: 45, riskScore: 75, engagement: 45, lastActive: '1 day ago', avatar: 'BS' },
        { id: 3, name: 'Carol Williams', mastery: 92, riskScore: 10, engagement: 95, lastActive: '30 mins ago', avatar: 'CW' },
        { id: 4, name: 'David Brown', mastery: 38, riskScore: 82, engagement: 35, lastActive: '3 days ago', avatar: 'DB' },
        { id: 5, name: 'Emma Davis', mastery: 78, riskScore: 25, engagement: 88, lastActive: '1 hour ago', avatar: 'ED' }
    ];
}

// Mock Safe Rooms data
const mockSafeRooms = [
    { id: 'room-1', name: 'Calculus Study Group', topic: 'Derivatives & Integrals', participants: 8, active: true, lastActivity: '5 mins ago' },
    { id: 'room-2', name: 'Physics Problem Solving', topic: 'Mechanics & Motion', participants: 12, active: true, lastActivity: '15 mins ago' },
    { id: 'room-3', name: 'Chemistry Lab Help', topic: 'Chemical Reactions', participants: 6, active: false, lastActivity: '2 hours ago' },
    { id: 'room-4', name: 'Programming Basics', topic: 'Python Fundamentals', participants: 15, active: true, lastActivity: '1 min ago' },
    { id: 'room-5', name: 'Essay Writing Workshop', topic: 'Argumentative Essays', participants: 9, active: false, lastActivity: '1 day ago' }
];

// Mock Subjects data
const mockSubjects = [
    { id: 'subj-1', name: 'Mathematics', students: 28, avgScore: 78, assignments: 12, pendingGrading: 5 },
    { id: 'subj-2', name: 'Science', students: 32, avgScore: 82, assignments: 10, pendingGrading: 3 },
    { id: 'subj-3', name: 'English', students: 30, avgScore: 85, assignments: 15, pendingGrading: 8 },
    { id: 'subj-4', name: 'History', students: 25, avgScore: 76, assignments: 8, pendingGrading: 2 }
];

// Mock Doubts/Questions data
const mockDoubts = [
    { id: 'doubt-1', student: 'Emma Johnson', subject: 'Mathematics', topic: 'Quadratic Equations', question: 'How do I solve x² + 5x + 6 = 0?', time: '10 mins ago', status: 'pending' },
    { id: 'doubt-2', student: 'Liam Smith', subject: 'Science', topic: 'Photosynthesis', question: 'What is the role of chlorophyll?', time: '25 mins ago', status: 'answered' },
    { id: 'doubt-3', student: 'Olivia Brown', subject: 'English', topic: 'Grammar', question: 'When to use "who" vs "whom"?', time: '1 hour ago', status: 'pending' },
    { id: 'doubt-4', student: 'Noah Williams', subject: 'Mathematics', topic: 'Trigonometry', question: 'How to remember sin, cos, tan values?', time: '2 hours ago', status: 'answered' },
    { id: 'doubt-5', student: 'Ava Davis', subject: 'History', topic: 'World War II', question: 'What were the main causes?', time: '3 hours ago', status: 'pending' }
];

// Mock FAQ data
const mockFAQs = [
    { id: 'faq-1', question: 'How do I submit an assignment?', answer: 'Go to the Assignments page, select your assignment, and click the Submit button.', category: 'Assignments', views: 245 },
    { id: 'faq-2', question: 'When will I receive feedback on my work?', answer: 'Feedback is typically provided within 3-5 business days after submission.', category: 'Grading', views: 189 },
    { id: 'faq-3', question: 'How can I join a Safe Room?', answer: 'Navigate to Safe Rooms, browse available rooms, and click Join on any room that interests you.', category: 'Safe Rooms', views: 156 },
    { id: 'faq-4', question: 'What is MindShield™?', answer: 'MindShield™ is our wellbeing support system that monitors student mental health and provides resources.', category: 'Wellbeing', views: 312 },
    { id: 'faq-5', question: 'How do I track my progress?', answer: 'Your dashboard shows mastery levels, grades, and progress across all subjects.', category: 'Progress', views: 278 }
];

const mockAlerts = [
    { id: 1, type: 'integrity', student: 'Bob Smith', message: 'Low originality score (45%)', severity: 'high', time: '10 mins ago' },
    { id: 2, type: 'risk', student: 'David Brown', message: 'Dropout risk score: 82%', severity: 'critical', time: '1 hour ago' },
    { id: 3, type: 'mastery', student: 'Bob Smith', message: 'Mastery below 50%', severity: 'medium', time: '2 hours ago' }
];

const mockNotifications = [
    { id: 1, type: 'integrity', message: 'New integrity alert for Bob Smith', time: '10 mins ago', read: false },
    { id: 2, type: 'intervention', message: 'David Brown requires intervention', time: '1 hour ago', read: false },
    { id: 3, type: 'assignment', message: '5 new submissions for Assignment 3', time: '2 hours ago', read: true }
];

// State
let currentClass = null;
let masteryChart = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
    setupEventListeners();
    loadClasses();
});

function initializeDashboard() {
    // Initialize sidebar toggle for mobile
    const sidebarToggle = document.getElementById('teacherSidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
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
    // Quick action buttons
    document.getElementById('createAssignmentBtn')?.addEventListener('click', () => {
        window.location.href = 'assignment-management.html';
    });
    
    document.getElementById('viewAlertsBtn')?.addEventListener('click', () => {
        navigateToSection('integrity-alerts');
    });
    
    document.getElementById('approveSolutionsBtn')?.addEventListener('click', () => {
        showNotification('Approve Solutions feature coming soon!', 'info');
    });
    
    document.getElementById('interventionQueueBtn')?.addEventListener('click', () => {
        navigateToSection('interventions');
    });

    // Student search and filter
    document.getElementById('studentSearch')?.addEventListener('input', filterStudents);
    document.getElementById('studentFilter')?.addEventListener('change', filterStudents);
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

    // Update UI
    document.getElementById('selectedClassName').textContent = currentClass.name;
    
    // Load class data
    loadClassOverview();
    loadMasteryDistribution();
    loadRecentAlerts();
    loadStudentList();
}

function loadClassOverview() {
    if (!currentClass) return;

    // Update stats
    document.getElementById('totalStudents').textContent = currentClass.students;
    document.getElementById('avgMastery').textContent = `${currentClass.avgMastery}%`;
    
    // Calculate at-risk students (risk score > 70)
    const atRisk = mockStudents.filter(s => s.riskScore > 70).length;
    document.getElementById('atRiskStudents').textContent = atRisk;
    
    // Calculate integrity flags
    const integrityFlags = mockAlerts.filter(a => a.type === 'integrity').length;
    document.getElementById('integrityFlags').textContent = integrityFlags;
    
    // Update quick action counts
    document.getElementById('alertCount').textContent = `${mockAlerts.length} pending`;
    document.getElementById('approvalCount').textContent = '0 pending';
    document.getElementById('interventionCount').textContent = `${atRisk} students`;
}

function loadMasteryDistribution() {
    const ctx = document.getElementById('masteryDistributionChart');
    if (!ctx) return;

    // Destroy existing chart
    if (masteryChart) {
        masteryChart.destroy();
    }

    // Use PREEAICharts to create the class analytics chart
    masteryChart = PREEAICharts.createClassAnalyticsChart('masteryDistributionChart', mockStudents);
}

function loadRecentAlerts() {
    const alertsList = document.getElementById('recentAlertsList');
    if (!alertsList) return;

    if (mockAlerts.length === 0) {
        alertsList.innerHTML = '<p class="text-muted text-center py-3">No recent alerts</p>';
        return;
    }

    alertsList.innerHTML = mockAlerts.map(alert => `
        <div class="alert-item alert-${alert.severity}">
            <div class="alert-icon">
                <i class="bi bi-${getAlertIcon(alert.type)}"></i>
            </div>
            <div class="alert-content">
                <div class="alert-title">${alert.student}</div>
                <div class="alert-message">${alert.message}</div>
                <div class="alert-time">${alert.time}</div>
            </div>
        </div>
    `).join('');
}

function getAlertIcon(type) {
    const icons = {
        'integrity': 'shield-exclamation',
        'risk': 'exclamation-triangle',
        'mastery': 'graph-down'
    };
    return icons[type] || 'info-circle';
}

function loadStudentList() {
    const tbody = document.getElementById('studentTableBody');
    if (!tbody) return;

    tbody.innerHTML = mockStudents.map(student => {
        // Format last check-in time
        const lastActive = student.lastCheckIn ? Utils.formatDate(student.lastCheckIn) : 'N/A';
        const mastery = student.masteryLevel || 0;
        const engagement = student.engagement || 0;
        
        return `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${student.avatar}" 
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
                        <div class="progress-bar ${getMasteryColor(mastery)}" 
                             style="width: ${mastery}%"></div>
                    </div>
                    <span>${mastery}%</span>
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
                             style="width: ${engagement}%"></div>
                    </div>
                    <span>${engagement}%</span>
                </div>
            </td>
            <td>${lastActive}</td>
            <td>
                <button class="btn btn-sm btn-glass" onclick="viewStudentDetails('${student.id}')">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-glass" onclick="createIntervention('${student.id}')">
                    <i class="bi bi-heart-pulse"></i>
                </button>
            </td>
        </tr>
    `;
    }).join('');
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

function filterStudents() {
    const searchTerm = document.getElementById('studentSearch')?.value.toLowerCase() || '';
    const filterValue = document.getElementById('studentFilter')?.value || 'all';
    
    let filteredStudents = mockStudents;
    
    // Apply search filter
    if (searchTerm) {
        filteredStudents = filteredStudents.filter(s => 
            s.name.toLowerCase().includes(searchTerm) ||
            (s.email && s.email.toLowerCase().includes(searchTerm))
        );
    }
    
    // Apply category filter
    if (filterValue !== 'all') {
        filteredStudents = filteredStudents.filter(s => {
            const mastery = s.masteryLevel || 0;
            switch(filterValue) {
                case 'at-risk':
                    return s.riskScore > 70;
                case 'low-mastery':
                    return mastery < 60;
                case 'high-mastery':
                    return mastery >= 80;
                default:
                    return true;
            }
        });
    }
    
    // Update table with filtered students
    const tbody = document.getElementById('studentTableBody');
    if (!tbody) return;
    
    if (filteredStudents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No students found</td></tr>';
        return;
    }
    
    tbody.innerHTML = filteredStudents.map(student => {
        const lastActive = student.lastCheckIn ? Utils.formatDate(student.lastCheckIn) : 'N/A';
        const mastery = student.masteryLevel || 0;
        const engagement = student.engagement || 0;
        
        return `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${student.avatar}" 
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
                        <div class="progress-bar ${getMasteryColor(mastery)}" 
                             style="width: ${mastery}%"></div>
                    </div>
                    <span>${mastery}%</span>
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
                             style="width: ${engagement}%"></div>
                    </div>
                    <span>${engagement}%</span>
                </div>
            </td>
            <td>${lastActive}</td>
            <td>
                <button class="btn btn-sm btn-glass" onclick="viewStudentDetails('${student.id}')">
                    <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-glass" onclick="createIntervention('${student.id}')">
                    <i class="bi bi-heart-pulse"></i>
                </button>
            </td>
        </tr>
    `;
    }).join('');
}

function loadNotifications() {
    const notificationPanelBody = document.getElementById('notificationPanelBody');
    const notificationBadge = document.getElementById('notificationBadge');
    
    if (!notificationPanelBody) return;
    
    const unreadCount = mockNotifications.filter(n => !n.read).length;
    if (notificationBadge) {
        notificationBadge.textContent = unreadCount;
        notificationBadge.style.display = unreadCount > 0 ? 'block' : 'none';
    }
    
    if (mockNotifications.length === 0) {
        notificationPanelBody.innerHTML = '<p class="text-muted text-center py-3">No notifications</p>';
        return;
    }
    
    notificationPanelBody.innerHTML = mockNotifications.map(notif => `
        <div class="notification-item ${notif.read ? 'read' : 'unread'}">
            <div class="notification-icon ${notif.type}">
                <i class="bi bi-${getNotificationIcon(notif.type)}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-message">${notif.message}</div>
                <div class="notification-time">${notif.time}</div>
            </div>
        </div>
    `).join('');
}

function getNotificationIcon(type) {
    const icons = {
        'integrity': 'shield-exclamation',
        'intervention': 'heart-pulse',
        'assignment': 'file-earmark-text',
        'info': 'info-circle'
    };
    return icons[type] || 'bell';
}

// Global functions for button actions
window.viewStudentDetails = function(studentId) {
    const student = mockStudents.find(s => s.id === studentId);
    if (student) {
        // Navigate to student interaction history viewer
        window.location.href = `student-interaction-history.html?studentId=${studentId}`;
    }
};

window.createIntervention = function(studentId) {
    const student = mockStudents.find(s => s.id === studentId);
    if (student) {
        showNotification(`Creating intervention for ${student.name}`, 'info');
        // TODO: Open intervention creation modal
    }
};

function navigateToSection(section) {
    showNotification(`Navigating to ${section}...`, 'info');
    // TODO: Implement section navigation
}

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
