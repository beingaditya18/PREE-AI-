/**
 * PREE AI - Navigation and Routing
 */

const Navigation = {
    currentPage: 'landing',
    demoUser: null,

    /**
     * Initialize navigation
     */
    init() {
        this.setupEventListeners();
        this.loadDemoUser();
        this.loadPage(this.getCurrentRoute());
    },

    /**
     * Load demo user from storage or create default
     */
    loadDemoUser() {
        const stored = Utils.getStorage('demoUser');
        if (stored) {
            this.demoUser = stored;
        }
    },

    /**
     * Get current demo user
     */
    getDemoUser() {
        return this.demoUser || Utils.getStorage('demoUser');
    },

    /**
     * Show role selector modal
     */
    showRoleSelector() {
        // Navigate back to landing page to show role selector
        this.navigateTo('landing');
        setTimeout(() => {
            const roleSection = document.getElementById('demo-roles');
            if (roleSection) {
                roleSection.scrollIntoView({ behavior: 'smooth' });
            }
        }, 500);
    },

    /**
     * Setup navigation event listeners
     */
    setupEventListeners() {
        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            if (e.state && e.state.page) {
                this.loadPage(e.state.page, false);
            }
        });

        // Handle navigation links
        document.addEventListener('click', (e) => {
            const link = e.target.closest('[data-navigate]');
            if (link) {
                e.preventDefault();
                const page = link.getAttribute('data-navigate');
                this.navigateTo(page);
            }
        });
    },

    /**
     * Get current route from URL
     */
    getCurrentRoute() {
        const hash = window.location.hash.slice(1);
        return hash || 'landing';
    },

    /**
     * Navigate to a page
     */
    navigateTo(page, pushState = true) {
        if (pushState) {
            history.pushState({ page }, '', `#${page}`);
        }
        this.loadPage(page);
    },

    // ------------------------------------------------------------------
    // Step 2: Demo entry now creates a REAL backend session first
    // ------------------------------------------------------------------
    async enterDemo(role) {
        const routes = {
            student: 'student-dashboard',
            teacher: 'teacher-dashboard',
            parent: 'parent-dashboard',
            counselor: 'counselor-dashboard',
            admin: 'admin-dashboard'
        };

        const profiles = {
            student:   { name: 'Alex Demo',      email: 'alex.demo@pree_ai.local' },
            teacher:   { name: 'Prof. Demo',     email: 'prof.demo@pree_ai.local' },
            parent:    { name: 'Parent Demo',    email: 'parent.demo@pree_ai.local' },
            counselor: { name: 'Counselor Demo', email: 'counselor.demo@pree_ai.local' },
            admin:     { name: 'Admin Demo',     email: 'admin.demo@pree_ai.local' }
        };

        const uiUser = profiles[role] || profiles.student;

        try {
            // 1) Create real backend session
            const data = await Utils.apiFetch('/auth/demo-login', {
                method: 'POST',
                body: { role }
            });

            // 2) Store role for component loader (it uses demoRole)
            localStorage.setItem('demoRole', role);

            // 3) Store richer demo user (for UI display)
            this.demoUser = {
                id: data?.user?.id || String(Date.now()),
                role,
                name: uiUser.name,
                email: uiUser.email,
                isDemo: true,
                createdAt: new Date().toISOString()
            };

            if (typeof Utils !== 'undefined' && Utils.setStorage) {
                Utils.setStorage('demoUser', this.demoUser);
            } else {
                localStorage.setItem('demoUser', JSON.stringify(this.demoUser));
            }

            if (typeof Notifications !== 'undefined') {
                Notifications.success(`Entered demo as ${uiUser.name}`, 2000);
            }

            // 4) Navigate exactly like before
            this.navigateTo(routes[role] || 'student-dashboard');

        } catch (err) {
            console.error('enterDemo backend session failed, using fallback demo:', err);

            // Fallback: old behavior (still allows demo navigation if backend call fails)
            localStorage.setItem('demoRole', role);

            this.demoUser = {
                id: (typeof Utils !== 'undefined' && Utils.generateId) ? Utils.generateId() : String(Date.now()),
                role,
                name: uiUser.name,
                email: uiUser.email,
                isDemo: true,
                createdAt: new Date().toISOString()
            };

            if (typeof Utils !== 'undefined' && Utils.setStorage) {
                Utils.setStorage('demoUser', this.demoUser);
            } else {
                localStorage.setItem('demoUser', JSON.stringify(this.demoUser));
            }

            if (typeof Notifications !== 'undefined') {
                Notifications.warning('Backend demo session failed. Running in UI-only demo mode.', 2500);
            }

            this.navigateTo(routes[role] || 'student-dashboard');
        }
    },

    /**
     * Load a page
     */
    async loadPage(page, addToHistory = true) {
        this.currentPage = page;

        // Show loading state
        this.showLoading();

        try {
            // Simulate page load delay
            // MockAPI is optional; use fallback delay if not present
            if (typeof MockAPI !== 'undefined' && typeof MockAPI.delay === 'function') {
                await MockAPI.delay(300);
            } else {
                await new Promise(resolve => setTimeout(resolve, 300));
            }

            // Load page content based on route
            switch (page) {
                case 'landing':
                    await this.loadLandingPage();
                    break;
                case 'student-dashboard':
                    await this.loadStudentDashboard();
                    break;
                case 'ask-questions':
                    await this.loadAskQuestionsPage();
                    break;
                case 'submit-assignment':
                    await this.loadSubmitAssignmentPage();
                    break;
                case 'feedback-grades':
                    await this.loadFeedbackGradesPage();
                    break;
                case 'study-planner':
                    await this.loadStudyPlannerPage();
                    break;
                case 'scholarships':
                    await this.loadScholarshipsPage();
                    break;
                case 'scholarship-tracker':
                    await this.loadScholarshipTrackerPage();
                    break;
                case 'scholarship-guidance':
                    await this.loadScholarshipGuidancePage();
                    break;
                case 'safe-rooms-lobby':
                    await this.loadSafeRoomsLobbyPage();
                    break;
                case 'safe-rooms-chat':
                    await this.loadSafeRoomsChatPage();
                    break;
                case 'wellbeing-support':
                    await this.loadWellbeingSupportPage();
                    break;
                case 'lumina-main':
                    await this.loadLuminaMain();
                    break;
                case 'lumina-dashboard':
                    await this.loadLuminaDashboard();
                    break;
                case 'lumina-notebook':
                    await this.loadLuminaNotebook();
                    break;
                case 'lumina-upload':
                    await this.loadLuminaUpload();
                    break;
                case 'lumina-chat':
                    await this.loadLuminaChat();
                    break;
                case 'lumina-tools':
                    await this.loadLuminaTools();
                    break;
                case 'teacher-dashboard':
                    await this.loadTeacherDashboard();
                    break;
                case 'class-analytics':
                    await this.loadClassAnalyticsPage();
                    break;
                case 'interventions':
                    await this.loadInterventionsPage();
                    break;
                case 'integrity-alerts':
                    await this.loadIntegrityAlertsPage();
                    break;
                case 'assignment-management':
                    await this.loadAssignmentManagementPage();
                    break;
                case 'safe-rooms-monitor':
                    await this.loadSafeRoomsMonitorPage();
                    break;
                case 'student-interaction-history':
                    await this.loadStudentInteractionHistoryPage();
                    break;
                case 'beacon-dashboard':
                    await this.loadBeaconDashboard();
                    break;
                case 'beacon-risk-analytics':
                    await this.loadBeaconRiskAnalytics();
                    break;
                case 'beacon-intervention-queue':
                    await this.loadBeaconInterventionQueue();
                    break;
                case 'beacon-student-profile':
                    await this.loadBeaconStudentProfile();
                    break;
                case 'parent-dashboard':
                    await this.loadParentDashboard();
                    break;
                case 'parent-milestones':
                    await this.loadParentMilestonesPage();
                    break;
                case 'parent-risk-consent':
                    await this.loadParentRiskConsentPage();
                    break;
                case 'parent-teacher-messaging':
                    await this.loadParentTeacherMessagingPage();
                    break;
                case 'counselor-dashboard':
                    await this.loadCounselorDashboard();
                    break;
                case 'admin-dashboard':
                    await this.loadAdminDashboard();
                    break;
                case 'audit-trail':
                    await this.loadAuditTrailPage();
                    break;
                case 'user-management':
                    await this.loadUserManagementPage();
                    break;
                case 'security-monitoring':
                    await this.loadSecurityMonitoringPage();
                    break;
                case 'data-privacy':
                    await this.loadDataPrivacyPage();
                    break;
                case 'exam-intelligence':
                    await this.loadPageFromFile('pages/exam-intelligence.html', 'Exam Intelligence Engine');
                    break;
                case 'adaptive-test':
                    await this.loadPageFromFile('pages/adaptive-test.html', 'Adaptive Smart Test Generator');
                    break;
                case 'video-learning':
                    await this.loadPageFromFile('pages/video-learning.html', 'Interactive Video Learning');
                    break;
                case 'hybrid-doubt':
                    await this.loadPageFromFile('pages/hybrid-doubt.html', 'Hybrid Doubt Engine');
                    break;
                case 'revision-intelligence':
                    await this.loadPageFromFile('pages/revision-intelligence.html', 'Revision Intelligence');
                    break;
                case 'performance-heatmap':
                    await this.loadPageFromFile('pages/performance-heatmap.html', 'Performance Heatmap');
                    break;
                case 'rank-prediction':
                    await this.loadPageFromFile('pages/rank-prediction.html', 'Predictive Rank Engine');
                    break;
                case 'college-predictor':
                    await this.loadPageFromFile('pages/college-predictor.html', 'College Admission Predictor');
                    break;
                case 'career-mapping':
                    await this.loadPageFromFile('pages/career-mapping.html', 'AI-Driven Career Mapping');
                    break;
                case 'voice-tutor':
                    await this.loadPageFromFile('pages/voice-tutor.html', 'Multilingual Voice Tutor');
                    break;
                case 'offline-learning':
                    await this.loadPageFromFile('pages/offline-learning.html', 'Offline Learning');
                    break;
                default:
                    this.load404Page();
            }

            // Apply page transition animation
            this.applyPageTransition();

            // Scroll to top with smooth behavior
            window.scrollTo({ top: 0, behavior: 'smooth' });

        } catch (error) {
            console.error('Error loading page:', error);
            this.loadErrorPage();
        }
    },

    /**
     * Apply page transition animation
     */
    applyPageTransition() {
        const app = document.getElementById('app');
        if (app) {
            app.classList.add('page-transition-up');

            // Remove animation class after completion
            setTimeout(() => {
                app.classList.remove('page-transition-up');
            }, 400);
        }
    },

    /**
     * Show loading state
     */
    showLoading() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="d-flex flex-column justify-content-center align-items-center" style="min-height: 100vh;">
                <div class="spinner-glass spinner-glass-lg mb-4"></div>
                <div class="dots-loader">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
                <p class="text-secondary mt-3">Loading...</p>
            </div>
        `;
    },

    /**
     * Load landing page
     */
    async loadLandingPage() {
        const app = document.getElementById('app');
        try {
            const response = await fetch('pages/landing.html');
            if (!response.ok) throw new Error('Failed to load');
            const html = await response.text();
            app.innerHTML = html;
        } catch (error) {
            console.error('Error loading landing page:', error);
            // Show server setup instructions
            app.innerHTML = `
                <div class="container py-5">
                    <div class="row justify-content-center">
                        <div class="col-lg-8">
                            <div class="glass-card p-5 text-center">
                                <div class="mb-4">
                                    <i class="bi bi-exclamation-triangle-fill text-warning" style="font-size: 4rem;"></i>
                                </div>
                                <h1 class="mb-4">Server Required</h1>
                                <p class="text-secondary mb-4">
                                    PREE AI needs to run on a local web server to work properly.
                                    Opening the HTML file directly won't work due to browser security restrictions.
                                </p>

                                <div class="glass-card p-4 text-start mb-4">
                                    <h5 class="mb-3">
                                        <i class="bi bi-windows text-primary me-2"></i>
                                        Quick Start (Windows)
                                    </h5>
                                    <ol class="text-secondary">
                                        <li class="mb-2">Open Command Prompt in this folder</li>
                                        <li class="mb-2">Run: <code class="bg-dark px-2 py-1 rounded">start-server.bat</code></li>
                                        <li class="mb-2">Open browser to: <code class="bg-dark px-2 py-1 rounded">http://localhost:8000</code></li>
                                    </ol>
                                </div>

                                <div class="glass-card p-4 text-start mb-4">
                                    <h5 class="mb-3">
                                        <i class="bi bi-terminal text-success me-2"></i>
                                        Alternative Methods
                                    </h5>
                                    <div class="mb-3">
                                        <strong>Python (if installed):</strong>
                                        <br>
                                        <code class="bg-dark px-2 py-1 rounded d-inline-block mt-1">python -m http.server 8000</code>
                                    </div>
                                    <div class="mb-3">
                                        <strong>VS Code Live Server:</strong>
                                        <br>
                                        <span class="text-secondary small">Install "Live Server" extension, right-click index.html → "Open with Live Server"</span>
                                    </div>
                                    <div>
                                        <strong>Node.js:</strong>
                                        <br>
                                        <code class="bg-dark px-2 py-1 rounded d-inline-block mt-1">npx http-server -p 8000</code>
                                    </div>
                                </div>

                                <div class="alert alert-info-glass">
                                    <i class="bi bi-info-circle-fill me-2"></i>
                                    <strong>Need Help?</strong> Check <code>LOCALHOST_SETUP.md</code> for detailed instructions.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    },

    /**
     * Load student dashboard
     */
    async loadStudentDashboard() {
        await this.loadPageFromFile('pages/student-dashboard.html', 'Student Dashboard');

        // Hydrate (fill) dashboard with real API data once HTML is loaded
        if (typeof window.hydrateStudentDashboard === 'function') {
            window.hydrateStudentDashboard();
        }
    },

    /**
     * Load ask questions page
     */
    async loadAskQuestionsPage() {
        await this.loadPageFromFile('pages/ask-questions.html', 'Ask Questions');
    },

    /**
     * Load submit assignment page
     */
    async loadSubmitAssignmentPage() {
        await this.loadPageFromFile('pages/submit-assignment.html', 'Submit Assignment');
    },

    /**
     * Load feedback and grades page
     */
    async loadFeedbackGradesPage() {
        await this.loadPageFromFile('pages/feedback-grades.html', 'Feedback & Grades');
    },

    /**
     * Load study planner page
     */
    async loadStudyPlannerPage() {
        await this.loadPageFromFile('pages/study-planner.html', 'Study Planner');
    },

    /**
     * Load scholarships page
     */
    async loadScholarshipsPage() {
        await this.loadPageFromFile('pages/scholarships.html', 'Scholarships');
    },

    /**
     * Load scholarship tracker page
     */
    async loadScholarshipTrackerPage() {
        await this.loadPageFromFile('pages/scholarship-tracker.html', 'Scholarship Tracker');
    },

    /**
     * Load scholarship guidance page
     */
    async loadScholarshipGuidancePage() {
        await this.loadPageFromFile('pages/scholarship-guidance.html', 'Scholarship Guidance');
    },

    /**
     * Load safe rooms lobby page
     */
    async loadSafeRoomsLobbyPage() {
        await this.loadPageFromFile('pages/safe-rooms-lobby.html', 'Safe Rooms');
    },

    /**
     * Load safe rooms chat page
     */
    async loadSafeRoomsChatPage() {
        await this.loadPageFromFile('pages/safe-rooms-chat.html', 'Safe Room Chat');
    },

    /**
     * Load wellbeing support page
     */
    async loadWellbeingSupportPage() {
        await this.loadPageFromFile('pages/wellbeing-support.html', 'Wellbeing Support');
    },

    /**
     * Load Lumina main (unified page)
     */
    async loadLuminaMain() {
        await this.loadPageFromFile('pages/lumina-main.html', 'Lumina');

        // Execute the Lumina initialization script after page loads
        if (typeof window.initializeLuminaPage === 'function') {
            console.log('🚀 Navigation: Calling initializeLuminaPage()');
            window.initializeLuminaPage();
        } else {
            console.error('❌ Navigation: initializeLuminaPage() not found!');
        }
    },

    /**
     * Load Lumina dashboard
     */
    async loadLuminaDashboard() {
        await this.loadPageFromFile('pages/lumina-dashboard.html', 'Lumina Dashboard');
    },

    /**
     * Load Lumina notebook page
     */
    async loadLuminaNotebook() {
        await this.loadPageFromFile('pages/lumina-notebook.html', 'Lumina Notebook');
    },

    /**
     * Load Lumina upload page
     */
    async loadLuminaUpload() {
        await this.loadPageFromFile('pages/lumina-upload.html', 'Lumina Upload');
    },

    /**
     * Load Lumina chat page
     */
    async loadLuminaChat() {
        await this.loadPageFromFile('pages/lumina-chat.html', 'Lumina Chat');
    },

    /**
     * Load Lumina tools page
     */
    async loadLuminaTools() {
        await this.loadPageFromFile('pages/lumina-tools.html', 'Lumina Tools');
    },

    /**
     * Load teacher dashboard
     */
    async loadTeacherDashboard() {
        await this.loadPageFromFile('pages/teacher-dashboard.html', 'Teacher Dashboard');
    },

    /**
     * Load class analytics page
     */
    async loadClassAnalyticsPage() {
        await this.loadPageFromFile('pages/class-analytics.html', 'Class Analytics');
    },

    /**
     * Load interventions page
     */
    async loadInterventionsPage() {
        await this.loadPageFromFile('pages/interventions.html', 'Interventions');
    },

    /**
     * Load integrity alerts page
     */
    async loadIntegrityAlertsPage() {
        await this.loadPageFromFile('pages/integrity-alerts.html', 'Integrity Alerts');
    },

    /**
     * Load assignment management page
     */
    async loadAssignmentManagementPage() {
        await this.loadPageFromFile('pages/assignment-management.html', 'Assignment Management');
    },

    /**
     * Load safe rooms monitor page
     */
    async loadSafeRoomsMonitorPage() {
        await this.loadPageFromFile('pages/safe-rooms-monitor.html', 'Safe Rooms Monitor');
    },

    /**
     * Load student interaction history page
     */
    async loadStudentInteractionHistoryPage() {
        await this.loadPageFromFile('pages/student-interaction-history.html', 'Student Interaction History');
    },

    /**
     * Load Beacon dashboard
     */
    async loadBeaconDashboard() {
        await this.loadPageFromFile('pages/beacon-dashboard.html', 'Beacon Dashboard');
    },

    /**
     * Load Beacon risk analytics page
     */
    async loadBeaconRiskAnalytics() {
        await this.loadPageFromFile('pages/beacon-risk-analytics.html', 'Beacon Risk Analytics');
    },

    /**
     * Load Beacon intervention queue page
     */
    async loadBeaconInterventionQueue() {
        await this.loadPageFromFile('pages/beacon-intervention-queue.html', 'Beacon Intervention Queue');
    },

    /**
     * Load Beacon student profile page
     */
    async loadBeaconStudentProfile() {
        await this.loadPageFromFile('pages/beacon-student-profile.html', 'Beacon Student Profile');
    },

    /**
     * Load parent dashboard
     */
    async loadParentDashboard() {
        await this.loadPageFromFile('pages/parent-dashboard.html', 'Parent Dashboard');
    },

    /**
     * Load parent milestones page
     */
    async loadParentMilestonesPage() {
        await this.loadPageFromFile('pages/parent-milestones.html', 'Milestones');
    },

    /**
     * Load parent risk consent page
     */
    async loadParentRiskConsentPage() {
        await this.loadPageFromFile('pages/parent-risk-consent.html', 'Risk & Consent');
    },

    /**
     * Load parent teacher messaging page
     */
    async loadParentTeacherMessagingPage() {
        await this.loadPageFromFile('pages/parent-teacher-messaging.html', 'Teacher Messaging');
    },

    /**
     * Load counselor dashboard
     */
    async loadCounselorDashboard() {
        await this.loadPageFromFile('pages/counselor-dashboard.html', 'Counselor Dashboard');
    },

    /**
     * Load admin dashboard
     */
    async loadAdminDashboard() {
        await this.loadPageFromFile('pages/admin-dashboard.html', 'Admin Dashboard');
    },

    /**
     * Load audit trail page
     */
    async loadAuditTrailPage() {
        await this.loadPageFromFile('pages/audit-trail.html', 'Audit Trail');
    },

    /**
     * Load user management page
     */
    async loadUserManagementPage() {
        await this.loadPageFromFile('pages/user-management.html', 'User Management');
    },

    /**
     * Load security monitoring page
     */
    async loadSecurityMonitoringPage() {
        await this.loadPageFromFile('pages/security-monitoring.html', 'Security Monitoring');
    },

    /**
     * Load data privacy page
     */
    async loadDataPrivacyPage() {
        await this.loadPageFromFile('pages/data-privacy.html', 'Data Privacy');
    },

    /**
     * Generic page loader from file
     */
    async loadPageFromFile(filePath, fallbackTitle) {
        const app = document.getElementById('app');
        try {
            const response = await fetch(filePath);
            if (!response.ok) throw new Error('Failed to load');
            const html = await response.text();
            app.innerHTML = html;
        } catch (error) {
            console.error(`Error loading ${filePath}:`, error);
            app.innerHTML = `
                <div class="container mt-5">
                    <div class="glass-card p-5 text-center">
                        <i class="bi bi-exclamation-circle text-warning mb-3" style="font-size: 3rem;"></i>
                        <h1 class="mb-3">${fallbackTitle}</h1>
                        <p class="text-secondary mb-4">
                            Unable to load this page. Make sure you're running PREE AI on a local web server.
                        </p>
                        <div class="alert alert-warning-glass mb-4">
                            <i class="bi bi-info-circle me-2"></i>
                            Run <code>start-server.bat</code> and open <code>http://localhost:8000</code>
                        </div>
                        <button class="btn btn-primary-glass" data-navigate="landing">
                            <i class="bi bi-house me-2"></i>
                            Go Home
                        </button>
                    </div>
                </div>
            `;
        }
    },

    /**
     * Load 404 page
     */
    load404Page() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container mt-5 text-center">
                <h1>404 - Page Not Found</h1>
                <p class="text-secondary">The page you're looking for doesn't exist.</p>
                <button class="btn btn-primary-glass" data-navigate="landing">Go Home</button>
            </div>
        `;
    },

    /**
     * Load error page
     */
    loadErrorPage() {
        const app = document.getElementById('app');
        app.innerHTML = `
            <div class="container mt-5 text-center">
                <h1>Error</h1>
                <p class="text-secondary">Something went wrong. Please try again.</p>
                <button class="btn btn-primary-glass" onclick="location.reload()">Reload</button>
            </div>
        `;
    }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Navigation;
}