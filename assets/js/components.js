/**
 * Component Loader
 * Dynamically loads reusable HTML components (sidebar, header, footer)
 */

const ComponentLoader = {
    /**
     * Navigation configurations for different roles
     */
    navigationConfig: {
        student: [
            { icon: 'bi-speedometer2', label: 'Dashboard', page: 'student-dashboard' },
            { icon: 'bi-question-circle', label: 'Ask Questions', page: 'ask-questions' },
            { icon: 'bi-file-earmark-text', label: 'Assignments', page: 'submit-assignment' },
            { icon: 'bi-clipboard-check', label: 'Feedback & Grades', page: 'feedback-grades' },
            { icon: 'bi-calendar-check', label: 'Study Planner', page: 'study-planner' },
            { icon: 'bi-chat-dots', label: 'Safe Rooms', page: 'safe-rooms-lobby' },
            { icon: 'bi-trophy', label: 'Scholarships', page: 'scholarships' },
            { icon: 'bi-heart-pulse', label: 'MindShield', page: 'wellbeing-support' }
        ],
        teacher: [
            { icon: 'bi-speedometer2', label: 'Dashboard', page: 'teacher-dashboard' },
            { icon: 'bi-graph-up', label: 'Class Analytics', page: 'class-analytics' },
            { icon: 'bi-file-earmark-plus', label: 'Assignment Management', page: 'assignment-management' },
            { icon: 'bi-shield-exclamation', label: 'Integrity Alerts', page: 'integrity-alerts' },
            { icon: 'bi-people', label: 'Interventions', page: 'interventions' },
            { icon: 'bi-chat-square-dots', label: 'Safe Rooms Monitor', page: 'safe-rooms-monitor' },
            { icon: 'bi-clock-history', label: 'Student History', page: 'student-interaction-history' },
            { icon: 'bi-heart-pulse', label: 'MindShield', page: 'wellbeing-support' }
        ],
        parent: [
            { icon: 'bi-speedometer2', label: 'Dashboard', page: 'parent-dashboard' },
            { icon: 'bi-award', label: 'Milestones', page: 'parent-milestones' },
            { icon: 'bi-shield-check', label: 'Risk & Consent', page: 'parent-risk-consent' },
            { icon: 'bi-chat-left-text', label: 'Teacher Messaging', page: 'parent-teacher-messaging' },
            { icon: 'bi-heart-pulse', label: 'MindShield', page: 'wellbeing-support' }
        ],
        counselor: [
            { icon: 'bi-speedometer2', label: 'Dashboard', page: 'counselor-dashboard' },
            { icon: 'bi-exclamation-triangle', label: 'Escalations', page: 'counselor-dashboard' },
            { icon: 'bi-heart-pulse', label: 'MindShield', page: 'wellbeing-support' }
        ],
        admin: [
            { icon: 'bi-speedometer2', label: 'Dashboard', page: 'admin-dashboard' },
            { icon: 'bi-journal-text', label: 'Audit Trail', page: 'audit-trail' },
            { icon: 'bi-people', label: 'User Management', page: 'user-management' },
            { icon: 'bi-shield-lock', label: 'Security Monitoring', page: 'security-monitoring' },
            { icon: 'bi-file-lock', label: 'Data Privacy', page: 'data-privacy' },
            { icon: 'bi-heart-pulse', label: 'MindShield', page: 'wellbeing-support' }
        ]
    },

    /**
     * Load all components
     */
    async loadAll(role = 'student', currentPage = '') {
        try {
            await Promise.all([
                this.loadSidebar(role, currentPage),
                this.loadHeader(role),
                this.loadFooter()
            ]);
            
            this.initializeComponents();
            console.log('✓ All components loaded successfully');
        } catch (error) {
            console.error('Error loading components:', error);
        }
    },

    /**
     * Load sidebar component
     */
    async loadSidebar(role, currentPage) {
        const container = document.getElementById('sidebar-container');
        if (!container) return;

        try {
            const response = await fetch('../components/sidebar.html');
            const html = await response.text();
            container.innerHTML = html;

            // Populate navigation based on role
            this.populateNavigation(role, currentPage);
        } catch (error) {
            console.error('Error loading sidebar:', error);
        }
    },

    /**
     * Load header component
     */
    async loadHeader(role) {
        const container = document.getElementById('header-container');
        if (!container) return;

        try {
            const response = await fetch('../components/header.html');
            const html = await response.text();
            container.innerHTML = html;

            // Set user name based on role
            this.setUserInfo(role);
        } catch (error) {
            console.error('Error loading header:', error);
        }
    },

    /**
     * Load footer component
     */
    async loadFooter() {
        const container = document.getElementById('footer-container');
        if (!container) return;

        try {
            const response = await fetch('../components/footer.html');
            const html = await response.text();
            container.innerHTML = html;
        } catch (error) {
            console.error('Error loading footer:', error);
        }
    },

    /**
     * Populate navigation links based on role
     */
    populateNavigation(role, currentPage) {
        const navContainer = document.getElementById('sidebarNav');
        if (!navContainer) return;

        const navItems = this.navigationConfig[role] || this.navigationConfig.student;
        
        navContainer.innerHTML = navItems.map(item => {
            const isActive = currentPage === item.page ? 'active' : '';
            return `
                <a class="nav-link ${isActive}" 
                   href="../pages/${item.page}.html" 
                   data-page="${item.page}">
                    <i class="bi ${item.icon}"></i>
                    ${item.label}
                </a>
            `;
        }).join('');
    },

    /**
     * Set user information in header
     */
    setUserInfo(role) {
        const userName = document.getElementById('userName');
        const userAvatar = document.getElementById('userAvatar');
        
        const roleNames = {
            student: 'Alex Demo',
            teacher: 'Prof. Demo',
            parent: 'Parent Demo',
            counselor: 'Counselor Demo',
            admin: 'Admin Demo'
        };

        const name = roleNames[role] || 'Demo User';
        
        if (userName) userName.textContent = name;
        if (userAvatar) userAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`;
    },

    /**
     * Initialize component interactions
     */
    initializeComponents() {
        // Sidebar toggle for mobile
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('mobile-open');
            });

            // Close sidebar when clicking outside on mobile
            document.addEventListener('click', (e) => {
                if (window.innerWidth < 992) {
                    if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
                        sidebar.classList.remove('mobile-open');
                    }
                }
            });
        }

        // Active menu highlighting
        this.highlightActiveMenu();

        // Language selector
        this.initializeLanguageSelector();

        // Notification badge
        this.updateNotificationBadge();
    },

    /**
     * Highlight active menu item based on current page
     */
    highlightActiveMenu() {
        const currentPath = window.location.pathname;
        const navLinks = document.querySelectorAll('.nav-link');
        
        navLinks.forEach(link => {
            const linkPath = link.getAttribute('href');
            if (currentPath.includes(linkPath)) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    },

    /**
     * Initialize language selector
     */
    initializeLanguageSelector() {
        const langItems = document.querySelectorAll('[data-lang]');
        
        langItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const lang = item.getAttribute('data-lang');
                this.changeLanguage(lang);
            });
        });
    },

    /**
     * Change language (mock implementation)
     */
    changeLanguage(lang) {
        localStorage.setItem('preferredLanguage', lang);
        
        const langNames = {
            en: 'English',
            hi: 'Hindi',
            ta: 'Tamil',
            te: 'Telugu',
            kn: 'Kannada',
            bn: 'Bengali',
            mr: 'Marathi',
            gu: 'Gujarati'
        };
        
        // Show toast notification
        if (window.showToast) {
            window.showToast(`Language changed to ${langNames[lang]}`, 'success');
        }
    },

    /**
     * Update notification badge
     */
    async updateNotificationBadge() {
        const badge = document.getElementById('notificationBadge');
        if (!badge) return;

        try {
            const response = await fetch('/api/notifications/count');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const count = data.count || 0;
            badge.textContent = count;
            badge.style.display = count > 0 ? 'inline-block' : 'none';
        } catch (error) {
            console.error('Failed to load notification count:', error);
            badge.style.display = 'none';
        }
    },

    /**
     * Set page title
     */
    setPageTitle(title) {
        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = title;
        }
        document.title = `${title} - PREE AI`;
    }
};

// Auto-load components when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        // Get role from localStorage or URL parameter
        const urlParams = new URLSearchParams(window.location.search);
        const role = urlParams.get('role') || localStorage.getItem('demoRole') || 'student';
        
        // Get current page from URL
        const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
        
        // Load components
        ComponentLoader.loadAll(role, currentPage);
    });
} else {
    // DOM already loaded
    const urlParams = new URLSearchParams(window.location.search);
    const role = urlParams.get('role') || localStorage.getItem('demoRole') || 'student';
    const currentPage = window.location.pathname.split('/').pop().replace('.html', '');
    ComponentLoader.loadAll(role, currentPage);
}

// Export for use in other scripts
window.ComponentLoader = ComponentLoader;


/**
 * MindShield Quick Action Component
 * Displays a card with "Open MindShield" button for quick access
 */
class MindShieldQuickAction {
    /**
     * Render the MindShield quick action card
     * @param {HTMLElement} containerElement - Container to render the component
     */
    render(containerElement) {
        if (!containerElement) {
            console.error('MindShieldQuickAction: Container element not found');
            return;
        }

        const card = document.createElement('div');
        card.className = 'col-md-6 col-lg-4 mb-4';
        card.innerHTML = `
            <div class="glass-card h-100 p-4 text-center hover-lift">
                <div class="mb-3">
                    <i class="bi bi-heart-pulse text-danger" style="font-size: 3rem;"></i>
                </div>
                <h5 class="mb-3">MindShield</h5>
                <p class="text-secondary mb-4">
                    Check in on your mental wellbeing and access support resources
                </p>
                <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass w-100">
                    <i class="bi bi-heart-pulse me-2"></i>
                    Open MindShield
                </a>
            </div>
        `;

        containerElement.appendChild(card);
    }
}

/**
 * MindShield Widget Component
 * Displays role-specific MindShield information on dashboards
 */
class MindShieldWidget {
    /**
     * @param {string} role - User role (student, teacher, counselor, admin)
     */
    constructor(role) {
        this.role = role;
        this.data = null;
    }

    /**
     * Load MindShield data from API
     * @returns {Promise<Object>} MindShield data for the role
     */
    async loadData() {
        try {
            const response = await fetch('/api/mindshield');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const mockData = await response.json();
            
            switch (this.role) {
                case 'student':
                    // Get current student's data
                    const studentId = 'student_1'; // Demo student
                    this.data = mockData.students[studentId];
                    break;
                case 'teacher':
                    // Get teacher alerts
                    const teacherId = 'teacher_1'; // Demo teacher
                    this.data = mockData.teacherAlerts[teacherId];
                    break;
                case 'counselor':
                    // Get counselor escalation queue
                    const counselorId = 'counselor_1'; // Demo counselor
                    this.data = mockData.counselorQueue[counselorId];
                    break;
                case 'admin':
                    // Get system-wide overview
                    this.data = mockData.systemOverview;
                    break;
                default:
                    this.data = null;
            }

            return this.data;
        } catch (error) {
            console.error('Error loading MindShield data:', error);
            return null;
        }
    }

    /**
     * Render the MindShield widget
     * @param {HTMLElement} containerElement - Container to render the widget
     */
    async render(containerElement) {
        if (!containerElement) {
            console.error('MindShieldWidget: Container element not found');
            return;
        }

        // Load data first
        await this.loadData();

        let widgetHTML = '';

        switch (this.role) {
            case 'student':
                widgetHTML = this.renderStudentView();
                break;
            case 'teacher':
                widgetHTML = this.renderTeacherView();
                break;
            case 'counselor':
                widgetHTML = this.renderCounselorView();
                break;
            case 'admin':
                widgetHTML = this.renderAdminView();
                break;
            default:
                widgetHTML = '<p class="text-secondary">No MindShield data available</p>';
        }

        const widget = document.createElement('div');
        widget.className = 'col-md-6 col-lg-4 mb-4';
        widget.innerHTML = widgetHTML;

        containerElement.appendChild(widget);
    }

    /**
     * Render student view: Mood Check-In + Safety Status
     */
    renderStudentView() {
        if (!this.data) {
            return `
                <div class="glass-card h-100 p-4">
                    <h5 class="mb-3">
                        <i class="bi bi-heart-pulse text-danger me-2"></i>
                        MindShield
                    </h5>
                    <p class="text-secondary">No data available</p>
                </div>
            `;
        }

        const moodIcon = this.getMoodIcon(this.data.moodCheckIn.mood);
        const safetyBadge = this.getSafetyBadge(this.data.safetyStatus);
        const lastCheckIn = new Date(this.data.moodCheckIn.lastCheckIn).toLocaleDateString();

        return `
            <div class="glass-card h-100 p-4">
                <h5 class="mb-3">
                    <i class="bi bi-heart-pulse text-danger me-2"></i>
                    MindShield
                </h5>
                
                <div class="mb-3">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="text-secondary">Mood Check-In</span>
                        <span class="badge bg-secondary">${lastCheckIn}</span>
                    </div>
                    <div class="d-flex align-items-center">
                        <i class="bi ${moodIcon} me-2" style="font-size: 1.5rem;"></i>
                        <span class="text-capitalize">${this.data.moodCheckIn.mood}</span>
                    </div>
                    ${this.data.moodCheckIn.notes ? `
                        <p class="text-secondary small mt-2 mb-0">"${this.data.moodCheckIn.notes}"</p>
                    ` : ''}
                </div>

                <div class="mb-3">
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="text-secondary">Safety Status</span>
                        ${safetyBadge}
                    </div>
                </div>

                <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100">
                    <i class="bi bi-heart-pulse me-2"></i>
                    Open MindShield
                </a>
            </div>
        `;
    }

    /**
     * Render teacher view: Alerts Summary
     */
    renderTeacherView() {
        if (!this.data || this.data.length === 0) {
            return `
                <div class="glass-card h-100 p-4">
                    <h5 class="mb-3">
                        <i class="bi bi-heart-pulse text-danger me-2"></i>
                        MindShield Alerts
                    </h5>
                    <p class="text-secondary">No active alerts</p>
                    <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100 mt-3">
                        View MindShield
                    </a>
                </div>
            `;
        }

        const alertsList = this.data.map(alert => `
            <div class="d-flex justify-content-between align-items-center mb-2 p-2 glass-card-inner">
                <div>
                    <strong>${alert.studentName}</strong>
                    <br>
                    <small class="text-secondary">${alert.message}</small>
                </div>
                <span class="badge ${this.getSeverityBadgeClass(alert.severity)}">${alert.severity}</span>
            </div>
        `).join('');

        return `
            <div class="glass-card h-100 p-4">
                <h5 class="mb-3">
                    <i class="bi bi-heart-pulse text-danger me-2"></i>
                    MindShield Alerts
                    <span class="badge bg-danger ms-2">${this.data.length}</span>
                </h5>
                
                <div class="mb-3" style="max-height: 200px; overflow-y: auto;">
                    ${alertsList}
                </div>

                <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100">
                    View All Alerts
                </a>
            </div>
        `;
    }

    /**
     * Render counselor view: Escalation Queue
     */
    renderCounselorView() {
        if (!this.data || this.data.length === 0) {
            return `
                <div class="glass-card h-100 p-4">
                    <h5 class="mb-3">
                        <i class="bi bi-heart-pulse text-danger me-2"></i>
                        MindShield Escalations
                    </h5>
                    <p class="text-secondary">No pending escalations</p>
                    <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100 mt-3">
                        View MindShield
                    </a>
                </div>
            `;
        }

        const escalationsList = this.data.map(esc => `
            <div class="d-flex justify-content-between align-items-center mb-2 p-2 glass-card-inner">
                <div>
                    <strong>${esc.studentName}</strong>
                    <br>
                    <small class="text-secondary">${esc.reason}</small>
                </div>
                <span class="badge ${this.getSeverityBadgeClass(esc.severity)}">${esc.severity}</span>
            </div>
        `).join('');

        return `
            <div class="glass-card h-100 p-4">
                <h5 class="mb-3">
                    <i class="bi bi-heart-pulse text-danger me-2"></i>
                    MindShield Escalations
                    <span class="badge bg-warning ms-2">${this.data.length}</span>
                </h5>
                
                <div class="mb-3" style="max-height: 200px; overflow-y: auto;">
                    ${escalationsList}
                </div>

                <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100">
                    View Escalation Queue
                </a>
            </div>
        `;
    }

    /**
     * Render admin view: System-wide Overview
     */
    renderAdminView() {
        if (!this.data) {
            return `
                <div class="glass-card h-100 p-4">
                    <h5 class="mb-3">
                        <i class="bi bi-heart-pulse text-danger me-2"></i>
                        MindShield Overview
                    </h5>
                    <p class="text-secondary">No data available</p>
                </div>
            `;
        }

        return `
            <div class="glass-card h-100 p-4">
                <h5 class="mb-3">
                    <i class="bi bi-heart-pulse text-danger me-2"></i>
                    MindShield Overview
                </h5>
                
                <div class="row g-2 mb-3">
                    <div class="col-6">
                        <div class="glass-card-inner p-2 text-center">
                            <div class="text-success" style="font-size: 1.5rem; font-weight: bold;">
                                ${this.data.safeCount}
                            </div>
                            <small class="text-secondary">Safe</small>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="glass-card-inner p-2 text-center">
                            <div class="text-warning" style="font-size: 1.5rem; font-weight: bold;">
                                ${this.data.monitorCount}
                            </div>
                            <small class="text-secondary">Monitor</small>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="glass-card-inner p-2 text-center">
                            <div class="text-danger" style="font-size: 1.5rem; font-weight: bold;">
                                ${this.data.alertCount}
                            </div>
                            <small class="text-secondary">Alert</small>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="glass-card-inner p-2 text-center">
                            <div class="text-info" style="font-size: 1.5rem; font-weight: bold;">
                                ${this.data.escalationsToday}
                            </div>
                            <small class="text-secondary">Today</small>
                        </div>
                    </div>
                </div>

                <div class="alert alert-info-glass mb-3">
                    <i class="bi bi-info-circle me-2"></i>
                    ${this.data.recentAlerts} recent alerts
                </div>

                <a href="../pages/wellbeing-support.html" class="btn btn-primary-glass btn-sm w-100">
                    View Full Dashboard
                </a>
            </div>
        `;
    }

    /**
     * Get mood icon based on mood value
     */
    getMoodIcon(mood) {
        const icons = {
            positive: 'bi-emoji-smile-fill text-success',
            neutral: 'bi-emoji-neutral-fill text-warning',
            negative: 'bi-emoji-frown-fill text-danger'
        };
        return icons[mood] || 'bi-emoji-neutral-fill';
    }

    /**
     * Get safety status badge
     */
    getSafetyBadge(status) {
        const badges = {
            Safe: '<span class="badge bg-success">Safe</span>',
            Monitor: '<span class="badge bg-warning">Monitor</span>',
            Alert: '<span class="badge bg-danger">Alert</span>'
        };
        return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
    }

    /**
     * Get severity badge class
     */
    getSeverityBadgeClass(severity) {
        const classes = {
            low: 'bg-info',
            medium: 'bg-warning',
            high: 'bg-danger'
        };
        return classes[severity] || 'bg-secondary';
    }
}

// Export components for use in other scripts
window.MindShieldQuickAction = MindShieldQuickAction;
window.MindShieldWidget = MindShieldWidget;
