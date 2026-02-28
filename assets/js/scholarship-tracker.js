/**
 * PREE AI - Scholarship Application Tracker
 * Handles application tracking, deadlines, and progress management
 */

(function() {
    // State management
    let applications = [];
    let currentView = 'pipeline';
    let currentMonth = new Date();
    let reminderSettings = {
        days: [14, 7, 3, 1],
        email: true,
        push: true
    };

    // Application statuses
    const STATUS = {
        NOT_STARTED: 'not_started',
        IN_PROGRESS: 'in_progress',
        SUBMITTED: 'submitted',
        COMPLETED: 'completed'
    };

    // Initialize on page load
    initializeTrackerPage();

    /**
     * Initialize tracker page
     */
    function initializeTrackerPage() {
        // Load applications from localStorage
        loadApplications();

        // Load reminder settings
        loadReminderSettings();

        // Render initial view
        renderPipelineView();
        updateStats();

        // Setup event listeners
        setupEventListeners();

        // Setup sidebar toggle for mobile
        setupSidebarToggle();

        // Check for deadline reminders
        checkDeadlineReminders();
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // View toggle buttons
        document.getElementById('pipelineViewBtn').addEventListener('click', () => switchView('pipeline'));
        document.getElementById('calendarViewBtn').addEventListener('click', () => switchView('calendar'));
        document.getElementById('listViewBtn').addEventListener('click', () => switchView('list'));

        // Add application button
        document.getElementById('addApplicationBtn').addEventListener('click', addNewApplication);

        // Reminder settings
        document.getElementById('reminderSettingsBtn').addEventListener('click', openReminderSettings);
        document.getElementById('saveReminderSettings').addEventListener('click', saveReminderSettings);

        // Calendar navigation
        document.getElementById('prevMonth').addEventListener('click', () => navigateMonth(-1));
        document.getElementById('nextMonth').addEventListener('click', () => navigateMonth(1));
    }

    /**
     * Switch view
     */
    function switchView(view) {
        currentView = view;

        // Update button states
        document.querySelectorAll('.btn-group button').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`${view}ViewBtn`).classList.add('active');

        // Hide all views
        document.querySelectorAll('.view-container').forEach(v => v.style.display = 'none');

        // Show selected view
        document.getElementById(`${view}View`).style.display = 'block';

        // Render view
        switch(view) {
            case 'pipeline':
                renderPipelineView();
                break;
            case 'calendar':
                renderCalendarView();
                break;
            case 'list':
                renderListView();
                break;
        }
    }

    /**
     * Render pipeline view
     */
    function renderPipelineView() {
        const columns = {
            not_started: document.getElementById('notStartedCards'),
            in_progress: document.getElementById('inProgressCards'),
            submitted: document.getElementById('submittedCards'),
            completed: document.getElementById('completedCards')
        };

        // Clear columns
        Object.values(columns).forEach(col => col.innerHTML = '');

        // Group applications by status
        const grouped = applications.reduce((acc, app) => {
            if (!acc[app.status]) acc[app.status] = [];
            acc[app.status].push(app);
            return acc;
        }, {});

        // Render cards in each column
        Object.entries(grouped).forEach(([status, apps]) => {
            const column = columns[status];
            if (column) {
                column.innerHTML = apps.map(app => createPipelineCard(app)).join('');
            }
        });

        // Update counts
        document.getElementById('notStartedCount').textContent = (grouped.not_started || []).length;
        document.getElementById('inProgressCount').textContent = (grouped.in_progress || []).length;
        document.getElementById('submittedCount').textContent = (grouped.submitted || []).length;
        document.getElementById('completedCount').textContent = (grouped.completed || []).length;

        // Add event listeners
        document.querySelectorAll('.pipeline-card').forEach(card => {
            card.addEventListener('click', () => {
                const appId = card.dataset.appId;
                showApplicationDetail(appId);
            });
        });
    }

    /**
     * Create pipeline card
     */
    function createPipelineCard(app) {
        const daysUntilDeadline = Math.ceil((new Date(app.deadline) - new Date()) / (1000 * 60 * 60 * 24));
        const isUrgent = daysUntilDeadline <= 7 && daysUntilDeadline >= 0;
        const isOverdue = daysUntilDeadline < 0;
        const progress = calculateProgress(app);

        return `
            <div class="pipeline-card ${isUrgent ? 'urgent' : ''} ${isOverdue ? 'overdue' : ''}" data-app-id="${app.id}">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <h6 class="pipeline-card-title">${app.scholarshipName}</h6>
                    ${isUrgent ? '<span class="badge bg-danger">Urgent</span>' : ''}
                    ${isOverdue ? '<span class="badge bg-dark">Overdue</span>' : ''}
                </div>
                <div class="pipeline-card-org">${app.organization}</div>
                <div class="pipeline-card-deadline">
                    <i class="bi bi-calendar-event me-1"></i>
                    ${formatDate(app.deadline)}
                    ${daysUntilDeadline >= 0 ? `(${daysUntilDeadline}d)` : ''}
                </div>
                <div class="pipeline-card-progress">
                    <div class="progress" style="height: 6px;">
                        <div class="progress-bar ${getProgressColor(progress)}" 
                             style="width: ${progress}%"></div>
                    </div>
                    <small class="text-muted">${progress}% complete</small>
                </div>
            </div>
        `;
    }

    /**
     * Calculate application progress
     */
    function calculateProgress(app) {
        if (!app.checklist || app.checklist.length === 0) return 0;
        const completed = app.checklist.filter(item => item.completed).length;
        return Math.round((completed / app.checklist.length) * 100);
    }

    /**
     * Get progress bar color
     */
    function getProgressColor(progress) {
        if (progress >= 75) return 'bg-success';
        if (progress >= 50) return 'bg-info';
        if (progress >= 25) return 'bg-warning';
        return 'bg-danger';
    }

    /**
     * Render calendar view
     */
    function renderCalendarView() {
        const monthName = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        document.getElementById('currentMonth').textContent = monthName;

        const calendar = document.getElementById('calendar');
        calendar.innerHTML = generateCalendar();

        renderUpcomingDeadlines();
    }

    /**
     * Generate calendar HTML
     */
    function generateCalendar() {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        let html = '<div class="calendar-grid">';
        
        // Day headers
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        days.forEach(day => {
            html += `<div class="calendar-day-header">${day}</div>`;
        });

        // Empty cells for days before month starts
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="calendar-day empty"></div>';
        }

        // Days of month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateStr = date.toISOString().split('T')[0];
            const deadlines = applications.filter(app => 
                app.deadline.split('T')[0] === dateStr
            );
            const isToday = dateStr === new Date().toISOString().split('T')[0];

            html += `
                <div class="calendar-day ${isToday ? 'today' : ''} ${deadlines.length > 0 ? 'has-deadline' : ''}">
                    <div class="calendar-day-number">${day}</div>
                    ${deadlines.length > 0 ? `
                        <div class="calendar-deadlines">
                            ${deadlines.map(app => `
                                <div class="calendar-deadline-dot" title="${app.scholarshipName}"></div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }

        html += '</div>';
        return html;
    }

    /**
     * Navigate month
     */
    function navigateMonth(direction) {
        currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + direction, 1);
        renderCalendarView();
    }

    /**
     * Render upcoming deadlines
     */
    function renderUpcomingDeadlines() {
        const container = document.getElementById('upcomingDeadlines');
        const upcoming = applications
            .filter(app => new Date(app.deadline) >= new Date())
            .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
            .slice(0, 5);

        if (upcoming.length === 0) {
            container.innerHTML = '<p class="text-muted">No upcoming deadlines</p>';
            return;
        }

        container.innerHTML = upcoming.map(app => {
            const daysUntil = Math.ceil((new Date(app.deadline) - new Date()) / (1000 * 60 * 60 * 24));
            return `
                <div class="deadline-item">
                    <div class="d-flex justify-content-between align-items-center">
                        <div>
                            <div class="deadline-scholarship">${app.scholarshipName}</div>
                            <div class="deadline-date">
                                <i class="bi bi-calendar-event me-1"></i>
                                ${formatDate(app.deadline)}
                            </div>
                        </div>
                        <div class="deadline-countdown ${daysUntil <= 7 ? 'urgent' : ''}">
                            ${daysUntil} day${daysUntil !== 1 ? 's' : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Render list view
     */
    function renderListView() {
        const tbody = document.getElementById('applicationListTable');
        
        if (applications.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-muted py-4">
                        No applications yet. Click "Add Application" to get started.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = applications.map(app => {
            const progress = calculateProgress(app);
            const daysUntil = Math.ceil((new Date(app.deadline) - new Date()) / (1000 * 60 * 60 * 24));
            
            return `
                <tr>
                    <td>
                        <div class="fw-bold">${app.scholarshipName}</div>
                        <small class="text-muted">${app.organization}</small>
                    </td>
                    <td>${getStatusBadge(app.status)}</td>
                    <td>
                        ${formatDate(app.deadline)}
                        ${daysUntil <= 7 && daysUntil >= 0 ? '<span class="badge bg-danger ms-2">Urgent</span>' : ''}
                    </td>
                    <td>
                        <div class="progress" style="height: 8px; width: 100px;">
                            <div class="progress-bar ${getProgressColor(progress)}" 
                                 style="width: ${progress}%"></div>
                        </div>
                        <small class="text-muted">${progress}%</small>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary" onclick="window.scholarshipTracker.showApplicationDetail('${app.id}')">
                            View
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    /**
     * Get status badge HTML
     */
    function getStatusBadge(status) {
        const badges = {
            not_started: '<span class="badge bg-secondary">Not Started</span>',
            in_progress: '<span class="badge bg-warning">In Progress</span>',
            submitted: '<span class="badge bg-info">Submitted</span>',
            completed: '<span class="badge bg-success">Completed</span>'
        };
        return badges[status] || '';
    }

    /**
     * Show application detail
     */
    function showApplicationDetail(appId) {
        const app = applications.find(a => a.id === appId);
        if (!app) return;

        const modal = new bootstrap.Modal(document.getElementById('applicationDetailModal'));
        document.getElementById('applicationModalTitle').textContent = app.scholarshipName;
        
        const content = document.getElementById('applicationDetailContent');
        content.innerHTML = `
            <div class="mb-4">
                <h6>Application Details</h6>
                <div class="row g-3">
                    <div class="col-md-6">
                        <label class="form-label">Organization</label>
                        <input type="text" class="form-control" value="${app.organization}" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Deadline</label>
                        <input type="text" class="form-control" value="${formatDate(app.deadline)}" readonly>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Status</label>
                        <select class="form-select" id="appStatus">
                            <option value="not_started" ${app.status === 'not_started' ? 'selected' : ''}>Not Started</option>
                            <option value="in_progress" ${app.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                            <option value="submitted" ${app.status === 'submitted' ? 'selected' : ''}>Submitted</option>
                            <option value="completed" ${app.status === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label class="form-label">Amount</label>
                        <input type="text" class="form-control" value="$${app.amount.toLocaleString()}" readonly>
                    </div>
                </div>
            </div>

            <div class="mb-4">
                <h6>Application Checklist</h6>
                <div id="checklistItems">
                    ${app.checklist.map((item, index) => `
                        <div class="form-check mb-2">
                            <input class="form-check-input" type="checkbox" 
                                   id="check${index}" 
                                   ${item.completed ? 'checked' : ''}
                                   onchange="window.scholarshipTracker.toggleChecklistItem('${app.id}', ${index})">
                            <label class="form-check-label" for="check${index}">
                                ${item.task}
                            </label>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="mb-4">
                <h6>Application History</h6>
                <div class="timeline">
                    ${app.history.map(event => `
                        <div class="timeline-item">
                            <div class="timeline-marker"></div>
                            <div class="timeline-content">
                                <div class="timeline-title">${event.action}</div>
                                <div class="timeline-date">${formatDateTime(event.timestamp)}</div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="d-flex gap-2">
                <button class="btn btn-primary" onclick="window.scholarshipTracker.updateApplication('${app.id}')">
                    Save Changes
                </button>
                <button class="btn btn-danger" onclick="window.scholarshipTracker.deleteApplication('${app.id}')">
                    Delete Application
                </button>
                <button class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            </div>
        `;

        modal.show();
    }

    /**
     * Toggle checklist item
     */
    function toggleChecklistItem(appId, itemIndex) {
        const app = applications.find(a => a.id === appId);
        if (!app) return;

        app.checklist[itemIndex].completed = !app.checklist[itemIndex].completed;
        
        // Add to history
        const action = app.checklist[itemIndex].completed ? 'Completed' : 'Uncompleted';
        app.history.unshift({
            action: `${action}: ${app.checklist[itemIndex].task}`,
            timestamp: new Date().toISOString()
        });

        saveApplications();
        updateStats();
    }

    /**
     * Update application
     */
    function updateApplication(appId) {
        const app = applications.find(a => a.id === appId);
        if (!app) return;

        const newStatus = document.getElementById('appStatus').value;
        if (newStatus !== app.status) {
            app.status = newStatus;
            app.history.unshift({
                action: `Status changed to ${newStatus.replace('_', ' ')}`,
                timestamp: new Date().toISOString()
            });
        }

        saveApplications();
        updateStats();
        renderCurrentView();
        
        bootstrap.Modal.getInstance(document.getElementById('applicationDetailModal')).hide();
        showNotification('Application updated successfully', 'success');
    }

    /**
     * Delete application
     */
    function deleteApplication(appId) {
        if (!confirm('Are you sure you want to delete this application?')) return;

        applications = applications.filter(a => a.id !== appId);
        saveApplications();
        updateStats();
        renderCurrentView();
        
        bootstrap.Modal.getInstance(document.getElementById('applicationDetailModal')).hide();
        showNotification('Application deleted', 'info');
    }

    /**
     * Add new application
     */
    function addNewApplication() {
        // In a real app, this would open a form to add a new application
        // For now, we'll add a sample application
        const newApp = {
            id: generateId(),
            scholarshipName: 'New Scholarship Application',
            organization: 'Organization Name',
            amount: 5000,
            deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
            status: STATUS.NOT_STARTED,
            checklist: [
                { task: 'Complete application form', completed: false },
                { task: 'Write essay', completed: false },
                { task: 'Get recommendation letters', completed: false },
                { task: 'Submit transcripts', completed: false },
                { task: 'Submit application', completed: false }
            ],
            history: [
                { action: 'Application created', timestamp: new Date().toISOString() }
            ]
        };

        applications.push(newApp);
        saveApplications();
        updateStats();
        renderCurrentView();
        showNotification('New application added', 'success');
        showApplicationDetail(newApp.id);
    }

    /**
     * Update stats
     */
    function updateStats() {
        document.getElementById('totalApplications').textContent = applications.length;
        document.getElementById('inProgressApplications').textContent = 
            applications.filter(a => a.status === STATUS.IN_PROGRESS).length;
        document.getElementById('submittedApplications').textContent = 
            applications.filter(a => a.status === STATUS.SUBMITTED).length;
        
        const urgentCount = applications.filter(app => {
            const daysUntil = Math.ceil((new Date(app.deadline) - new Date()) / (1000 * 60 * 60 * 24));
            return daysUntil <= 7 && daysUntil >= 0;
        }).length;
        document.getElementById('urgentDeadlines').textContent = urgentCount;
    }

    /**
     * Render current view
     */
    function renderCurrentView() {
        switch(currentView) {
            case 'pipeline':
                renderPipelineView();
                break;
            case 'calendar':
                renderCalendarView();
                break;
            case 'list':
                renderListView();
                break;
        }
    }

    /**
     * Open reminder settings
     */
    function openReminderSettings() {
        const modal = new bootstrap.Modal(document.getElementById('reminderSettingsModal'));
        
        // Set current settings
        document.getElementById('reminder14days').checked = reminderSettings.days.includes(14);
        document.getElementById('reminder7days').checked = reminderSettings.days.includes(7);
        document.getElementById('reminder3days').checked = reminderSettings.days.includes(3);
        document.getElementById('reminder1day').checked = reminderSettings.days.includes(1);
        document.getElementById('notifyEmail').checked = reminderSettings.email;
        document.getElementById('notifyPush').checked = reminderSettings.push;
        
        modal.show();
    }

    /**
     * Save reminder settings
     */
    function saveReminderSettings() {
        reminderSettings.days = [];
        if (document.getElementById('reminder14days').checked) reminderSettings.days.push(14);
        if (document.getElementById('reminder7days').checked) reminderSettings.days.push(7);
        if (document.getElementById('reminder3days').checked) reminderSettings.days.push(3);
        if (document.getElementById('reminder1day').checked) reminderSettings.days.push(1);
        
        reminderSettings.email = document.getElementById('notifyEmail').checked;
        reminderSettings.push = document.getElementById('notifyPush').checked;
        
        localStorage.setItem('reminderSettings', JSON.stringify(reminderSettings));
        
        bootstrap.Modal.getInstance(document.getElementById('reminderSettingsModal')).hide();
        showNotification('Reminder settings saved', 'success');
    }

    /**
     * Check deadline reminders
     */
    function checkDeadlineReminders() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        applications.forEach(app => {
            const deadline = new Date(app.deadline);
            deadline.setHours(0, 0, 0, 0);
            const daysUntil = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

            if (reminderSettings.days.includes(daysUntil)) {
                showNotification(
                    `Reminder: ${app.scholarshipName} deadline in ${daysUntil} day${daysUntil !== 1 ? 's' : ''}`,
                    'warning'
                );
            }
        });
    }

    /**
     * Load applications from localStorage
     */
    function loadApplications() {
        const saved = localStorage.getItem('scholarshipApplications');
        if (saved) {
            applications = JSON.parse(saved);
        } else {
            // Generate sample applications for demo
            applications = generateSampleApplications();
            saveApplications();
        }
    }

    /**
     * Save applications to localStorage
     */
    function saveApplications() {
        localStorage.setItem('scholarshipApplications', JSON.stringify(applications));
    }

    /**
     * Load reminder settings
     */
    function loadReminderSettings() {
        const saved = localStorage.getItem('reminderSettings');
        if (saved) {
            reminderSettings = JSON.parse(saved);
        }
    }

    /**
     * Generate sample applications
     */
    function generateSampleApplications() {
        return [
            {
                id: generateId(),
                scholarshipName: 'STEM Excellence Scholarship',
                organization: 'National Science Foundation',
                amount: 10000,
                deadline: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
                status: STATUS.IN_PROGRESS,
                checklist: [
                    { task: 'Complete application form', completed: true },
                    { task: 'Write essay (500 words)', completed: true },
                    { task: 'Get 2 recommendation letters', completed: false },
                    { task: 'Submit transcripts', completed: false },
                    { task: 'Submit application', completed: false }
                ],
                history: [
                    { action: 'Completed essay', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
                    { action: 'Completed application form', timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
                    { action: 'Application created', timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() }
                ]
            },
            {
                id: generateId(),
                scholarshipName: 'Community Service Award',
                organization: 'Local Community Foundation',
                amount: 2500,
                deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
                status: STATUS.IN_PROGRESS,
                checklist: [
                    { task: 'Complete application form', completed: true },
                    { task: 'Document community service hours', completed: true },
                    { task: 'Write personal statement', completed: true },
                    { task: 'Get supervisor recommendation', completed: false },
                    { task: 'Submit application', completed: false }
                ],
                history: [
                    { action: 'Completed personal statement', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
                    { action: 'Application created', timestamp: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() }
                ]
            }
        ];
    }

    /**
     * Generate unique ID
     */
    function generateId() {
        return 'app_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Format date
     */
    function formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    /**
     * Format date and time
     */
    function formatDateTime(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Setup sidebar toggle for mobile
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');

        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('show');
            });
        }
    }

    /**
     * Show notification
     */
    function showNotification(message, type = 'info') {
        if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            console.log(`[${type.toUpperCase()}] ${message}`);
        }
    }

    // Expose functions to global scope for onclick handlers
    window.scholarshipTracker = {
        showApplicationDetail,
        toggleChecklistItem,
        updateApplication,
        deleteApplication
    };

})();
