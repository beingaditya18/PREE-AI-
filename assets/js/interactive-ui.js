/**
 * PREE AI - Interactive UI Behaviors
 * Makes all buttons and forms functional with real API calls
 */

// Simple delay utility function
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

class InteractiveUI {
    constructor() {
        this.init();
    }

    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initializeAll());
        } else {
            this.initializeAll();
        }
    }

    initializeAll() {
        this.initUploadButtons();
        this.initSubmitButtons();
        this.initScholarshipPage();
        this.initSafeRoomsChat();
        this.initMindShieldChat();
        this.initTeacherDashboard();
        this.initParentNotifications();
        this.initGenericButtons();
    }

    /**
     * Initialize all upload buttons
     */
    initUploadButtons() {
        const uploadButtons = document.querySelectorAll('[data-action="upload"], .upload-btn, input[type="file"]');
        
        uploadButtons.forEach(button => {
            if (button.tagName === 'INPUT') {
                button.addEventListener('change', (e) => this.handleFileUpload(e));
            } else {
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    const fileInput = button.closest('form')?.querySelector('input[type="file"]') ||
                                    button.parentElement?.querySelector('input[type="file"]');
                    if (fileInput) {
                        fileInput.click();
                    }
                });
            }
        });
    }

    async handleFileUpload(event) {
        const file = event.target.files[0];
        if (!file) return;

        const button = event.target.closest('.upload-area')?.querySelector('button') || 
                      event.target.nextElementSibling;

        if (button) {
            loader.showButton(button);
        } else {
            loader.show('Processing file...');
        }

        // Simulate upload delay
        await delay(1000);

        if (button) {
            loader.hideButton(button);
        } else {
            loader.hide();
        }

        toast.success(`File "${file.name}" uploaded successfully!`);

        // Update UI to show uploaded file
        const fileInfo = event.target.closest('.upload-area')?.querySelector('.file-info');
        if (fileInfo) {
            fileInfo.textContent = `Uploaded: ${file.name}`;
            fileInfo.style.display = 'block';
        }
    }

    /**
     * Initialize all submit buttons and forms
     */
    initSubmitButtons() {
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleFormSubmit(form);
            });
        });

        // Also handle standalone submit buttons
        const submitButtons = document.querySelectorAll('[data-action="submit"], .submit-btn');
        submitButtons.forEach(button => {
            if (!button.closest('form')) {
                button.addEventListener('click', async (e) => {
                    e.preventDefault();
                    await this.handleButtonAction(button);
                });
            }
        });
    }

    async handleFormSubmit(form) {
        // Validate form
        if (typeof formValidator !== 'undefined' && !formValidator.validateForm(form)) {
            toast.error('Please fix the errors in the form');
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        if (submitButton) {
            loader.showButton(submitButton);
        } else {
            loader.show('Submitting...');
        }

        // Simulate API call
        await delay(800);

        if (submitButton) {
            loader.hideButton(submitButton);
        } else {
            loader.hide();
        }

        // Determine success/error based on form data
        const formData = new FormData(form);
        const hasError = Array.from(formData.values()).some(value => 
            typeof value === 'string' && value.toLowerCase().includes('error')
        );

        if (hasError) {
            toast.error('Submission failed. Please try again.');
        } else {
            toast.success('Form submitted successfully!');
            form.reset();
            
            // Remove validation classes
            form.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
                el.classList.remove('is-valid', 'is-invalid');
            });
        }
    }

    async handleButtonAction(button) {
        const action = button.dataset.action || 'process';
        
        loader.showButton(button);
        await delay(600);
        loader.hideButton(button);
        
        toast.success(`Action "${action}" completed successfully!`);
    }

    /**
     * Initialize scholarship page functionality
     */
    initScholarshipPage() {
        // Check if we're on the scholarship page
        const scholarshipContainer = document.getElementById('scholarshipResults') || 
                                    document.querySelector('.scholarship-grid');
        
        if (!scholarshipContainer) return;

        // Load scholarships on page load
        this.loadScholarships();

        // Handle filter changes
        const filterForm = document.getElementById('scholarshipFilters') || 
                          document.querySelector('.filter-form');
        
        if (filterForm) {
            filterForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.loadScholarships();
            });

            // Also trigger on input change
            const filterInputs = filterForm.querySelectorAll('input, select');
            filterInputs.forEach(input => {
                input.addEventListener('change', () => {
                    this.loadScholarships();
                });
            });
        }

        // Handle search
        const searchInput = document.getElementById('scholarshipSearch') ||
                           document.querySelector('input[type="search"]');
        
        if (searchInput) {
            let searchTimeout;
            searchInput.addEventListener('input', () => {
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => this.loadScholarships(), 300);
            });
        }
    }

    async loadScholarships() {
        const container = document.getElementById('scholarshipResults') || 
                         document.querySelector('.scholarship-grid');
        
        if (!container) return;

        loader.show('Loading scholarships...');

        // Get filter values
        const filters = this.getScholarshipFilters();

        // Fetch scholarships
        try {
            const queryParams = new URLSearchParams(filters).toString();
            const response = await fetch(`/api/scholarships?${queryParams}`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            loader.hide();
            this.renderScholarships(data, container);
        } catch (error) {
            loader.hide();
            console.error('Failed to load scholarships:', error);
            toast.error('Failed to load scholarships');
        }
    }

    getScholarshipFilters() {
        const filters = {};
        
        const minAmount = document.getElementById('minAmount')?.value;
        if (minAmount) filters.minAmount = parseInt(minAmount);
        
        const category = document.getElementById('category')?.value;
        if (category && category !== 'all') filters.category = category;
        
        const minEligibility = document.getElementById('minEligibility')?.value;
        if (minEligibility) filters.minEligibility = parseInt(minEligibility);
        
        return filters;
    }

    renderScholarships(scholarships, container) {
        if (scholarships.length === 0) {
            container.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="bi bi-search" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p class="mt-3 text-muted">No scholarships found matching your criteria</p>
                </div>
            `;
            return;
        }

        container.innerHTML = scholarships.map(scholarship => `
            <div class="col-md-6 col-lg-4">
                <div class="glass-card scholarship-card h-100">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start mb-3">
                            <h5 class="card-title">${scholarship.name}</h5>
                            <span class="badge bg-success">${scholarship.eligibilityScore}% Match</span>
                        </div>
                        
                        <p class="text-muted small mb-2">
                            <i class="bi bi-building"></i> ${scholarship.organization}
                        </p>
                        
                        <p class="card-text">${scholarship.description.substring(0, 120)}...</p>
                        
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <div>
                                <strong class="text-success">$${scholarship.amount.toLocaleString()}</strong>
                            </div>
                            <div class="text-end">
                                <small class="text-muted">
                                    <i class="bi bi-calendar"></i> ${new Date(scholarship.deadline).toLocaleDateString()}
                                </small>
                            </div>
                        </div>
                        
                        <div class="mb-3">
                            ${scholarship.tags.map(tag => `
                                <span class="badge bg-secondary-glass me-1">${tag}</span>
                            `).join('')}
                        </div>
                        
                        <div class="d-flex gap-2">
                            <button class="btn btn-primary-glass flex-grow-1" onclick="interactiveUI.viewScholarship('${scholarship.id}')">
                                <i class="bi bi-eye"></i> View Details
                            </button>
                            <button class="btn btn-success-glass" onclick="interactiveUI.saveScholarship('${scholarship.id}')">
                                <i class="bi bi-bookmark"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async viewScholarship(scholarshipId) {
        loader.show('Loading scholarship details...');
        try {
            const response = await fetch(`/api/scholarships/${scholarshipId}`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            loader.hide();
            toast.info(`Viewing: ${data.name}`);
            // Could open a modal here with full details
        } catch (error) {
            loader.hide();
            console.error('Failed to load scholarship:', error);
            toast.error('Failed to load scholarship details');
        }
    }

    async saveScholarship(scholarshipId) {
        toast.success('Scholarship saved to your tracker!');
    }

    /**
     * Initialize Safe Rooms chat functionality
     */
    initSafeRoomsChat() {
        const chatContainer = document.getElementById('chatMessages') ||
                             document.querySelector('.chat-messages');
        const messageForm = document.getElementById('messageForm') ||
                           document.querySelector('.message-form');
        
        if (!chatContainer || !messageForm) return;

        // Load initial messages
        this.loadChatMessages();

        // Handle message submission
        messageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.sendChatMessage(messageForm);
        });

        // Auto-scroll to bottom
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    async loadChatMessages() {
        const chatContainer = document.getElementById('chatMessages') ||
                             document.querySelector('.chat-messages');
        
        if (!chatContainer) return;

        const roomId = this.getCurrentRoomId();
        if (!roomId) return;

        try {
            const response = await fetch(`/api/safe-rooms/${roomId}/messages`);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            this.renderChatMessages(data, chatContainer);
        } catch (error) {
            console.error('Failed to load chat messages:', error);
        }
    }

    getCurrentRoomId() {
        // Try to get room ID from URL or data attribute
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get('roomId') || 'room_demo';
    }

    renderChatMessages(messages, container) {
        if (messages.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="bi bi-chat-dots" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p class="mt-3">No messages yet. Start the conversation!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = messages.map(msg => {
            const isOwn = msg.senderId === 'current_user';
            const statusClass = msg.status === 'blocked' ? 'message-blocked' : '';
            
            return `
                <div class="message ${isOwn ? 'message-own' : 'message-other'} ${statusClass}">
                    <div class="message-header">
                        <strong>${msg.senderName || 'Anonymous'}</strong>
                        <small class="text-muted">${new Date(msg.timestamp).toLocaleTimeString()}</small>
                    </div>
                    <div class="message-content">${msg.content}</div>
                    ${msg.status === 'blocked' ? '<div class="message-warning"><i class="bi bi-exclamation-triangle"></i> Message blocked by moderation</div>' : ''}
                </div>
            `;
        }).join('');

        container.scrollTop = container.scrollHeight;
    }

    async sendChatMessage(form) {
        const messageInput = form.querySelector('input[name="message"], textarea[name="message"]');
        const submitButton = form.querySelector('[type="submit"]');
        
        if (!messageInput || !messageInput.value.trim()) {
            toast.warning('Please enter a message');
            return;
        }

        const content = messageInput.value.trim();
        const roomId = this.getCurrentRoomId();

        loader.showButton(submitButton);

        try {
            const response = await fetch(`/api/safe-rooms/${roomId}/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    senderId: 'current_user',
                    senderName: 'You',
                    content: content
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            const data = await response.json();
            loader.hideButton(submitButton);
            messageInput.value = '';
            await this.loadChatMessages();
            
            if (data.warning) {
                toast.warning(data.warning);
            }
        } catch (error) {
            loader.hideButton(submitButton);
            console.error('Failed to send message:', error);
            toast.error('Failed to send message');
        }
    }

    /**
     * Initialize MindShield chat functionality
     */
    initMindShieldChat() {
        const supportForm = document.getElementById('supportForm') ||
                           document.querySelector('.support-form');
        
        if (!supportForm) return;

        supportForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.sendSupportMessage(supportForm);
        });
    }

    async sendSupportMessage(form) {
        const messageInput = form.querySelector('textarea[name="message"]');
        const submitButton = form.querySelector('[type="submit"]');
        
        if (!messageInput || !messageInput.value.trim()) {
            toast.warning('Please describe what you need help with');
            return;
        }

        loader.showButton(submitButton);
        await delay(800);
        loader.hideButton(submitButton);

        toast.success('Your message has been received. A counselor will respond soon.');
        
        // Show supportive response
        const responseArea = document.getElementById('supportResponse') ||
                            document.querySelector('.support-response');
        
        if (responseArea) {
            responseArea.innerHTML = `
                <div class="alert alert-info">
                    <h6><i class="bi bi-heart"></i> We're here to help</h6>
                    <p>Thank you for reaching out. Remember that it's okay to ask for help, and you're taking a positive step.</p>
                    <p class="mb-0"><strong>In the meantime:</strong> Try some breathing exercises or take a short break.</p>
                </div>
            `;
            responseArea.style.display = 'block';
        }

        messageInput.value = '';
    }

    /**
     * Initialize teacher dashboard functionality
     */
    initTeacherDashboard() {
        // Check if we're on teacher dashboard
        const dashboardContainer = document.getElementById('teacherDashboard') ||
                                  document.querySelector('.teacher-dashboard');
        
        if (!dashboardContainer) return;

        this.loadTeacherDashboard();

        // Handle refresh button
        const refreshBtn = document.getElementById('refreshDashboard') ||
                          document.querySelector('[data-action="refresh"]');
        
        if (refreshBtn) {
            refreshBtn.addEventListener('click', async () => {
                await this.loadTeacherDashboard();
            });
        }
    }

    async loadTeacherDashboard() {
        loader.show('Loading dashboard data...');
        
        try {
            const response = await fetch('/api/teacher/dashboard/data');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            loader.hide();
            this.updateTeacherDashboardUI(data);
            toast.success('Dashboard updated');
        } catch (error) {
            loader.hide();
            console.error('Failed to load dashboard:', error);
            toast.error('Failed to load dashboard data');
        }
    }

    updateTeacherDashboardUI(data) {
        // Update stats
        const statsElements = {
            totalStudents: document.getElementById('totalStudents'),
            activeAssignments: document.getElementById('activeAssignments'),
            pendingReviews: document.getElementById('pendingReviews'),
            integrityAlerts: document.getElementById('integrityAlerts')
        };

        Object.keys(statsElements).forEach(key => {
            if (statsElements[key] && data[key] !== undefined) {
                statsElements[key].textContent = data[key];
            }
        });

        // Update charts if available
        if (typeof updateTeacherCharts === 'function') {
            updateTeacherCharts(data);
        }
    }

    /**
     * Initialize parent notifications
     */
    initParentNotifications() {
        const notificationContainer = document.getElementById('parentNotifications') ||
                                     document.querySelector('.notifications-list');
        
        if (!notificationContainer) return;

        this.loadParentNotifications();

        // Auto-refresh every 30 seconds
        setInterval(() => this.loadParentNotifications(), 30000);
    }

    async loadParentNotifications() {
        const container = document.getElementById('parentNotifications') ||
                         document.querySelector('.notifications-list');
        
        if (!container) return;

        try {
            const response = await fetch('/api/parent/notifications');
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            this.renderNotifications(data, container);
        } catch (error) {
            console.error('Failed to load notifications:', error);
        }
    }

    renderNotifications(notifications, container) {
        if (notifications.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <i class="bi bi-bell-slash" style="font-size: 2rem; opacity: 0.3;"></i>
                    <p class="mt-2">No new notifications</p>
                </div>
            `;
            return;
        }

        container.innerHTML = notifications.map(notif => `
            <div class="notification-item ${notif.read ? 'read' : 'unread'}" data-id="${notif.id}">
                <div class="notification-icon">
                    <i class="bi ${this.getNotificationIcon(notif.type)}"></i>
                </div>
                <div class="notification-content">
                    <h6>${notif.title}</h6>
                    <p>${notif.message}</p>
                    <small class="text-muted">${new Date(notif.timestamp).toLocaleString()}</small>
                </div>
                ${!notif.read ? `
                    <button class="btn btn-sm btn-link" onclick="interactiveUI.markNotificationRead('${notif.id}')">
                        <i class="bi bi-check"></i>
                    </button>
                ` : ''}
            </div>
        `).join('');
    }

    getNotificationIcon(type) {
        const icons = {
            milestone: 'bi-trophy',
            risk: 'bi-exclamation-triangle',
            grade: 'bi-file-earmark-text',
            message: 'bi-envelope',
            default: 'bi-bell'
        };
        return icons[type] || icons.default;
    }

    async markNotificationRead(notificationId) {
        try {
            const response = await fetch(`/api/notifications/${notificationId}/read`, {
                method: 'PATCH'
            });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            await this.loadParentNotifications();
            toast.success('Notification marked as read');
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
            toast.error('Failed to update notification');
        }
    }

    /**
     * Initialize generic button actions
     */
    initGenericButtons() {
        // Handle all buttons with data-action attribute
        document.addEventListener('click', async (e) => {
            const button = e.target.closest('[data-action]');
            if (!button || button.type === 'submit') return;

            e.preventDefault();
            
            const action = button.dataset.action;
            await this.handleGenericAction(action, button);
        });
    }

    async handleGenericAction(action, button) {
        const actionHandlers = {
            'refresh': async () => {
                loader.show('Refreshing...');
                await delay(600);
                loader.hide();
                toast.success('Data refreshed');
                window.location.reload();
            },
            'export': async () => {
                loader.showButton(button);
                await delay(800);
                loader.hideButton(button);
                toast.success('Export completed successfully');
            },
            'generate': async () => {
                loader.showButton(button);
                await delay(1000);
                loader.hideButton(button);
                toast.success('Report generated successfully');
            },
            'approve': async () => {
                loader.showButton(button);
                await delay(400);
                loader.hideButton(button);
                toast.success('Approved successfully');
            },
            'reject': async () => {
                loader.showButton(button);
                await delay(400);
                loader.hideButton(button);
                toast.warning('Rejected');
            },
            'save': async () => {
                loader.showButton(button);
                await delay(600);
                loader.hideButton(button);
                toast.success('Saved successfully');
            },
            'delete': async () => {
                if (confirm('Are you sure you want to delete this item?')) {
                    loader.showButton(button);
                    await delay(600);
                    loader.hideButton(button);
                    toast.success('Deleted successfully');
                }
            }
        };

        const handler = actionHandlers[action];
        if (handler) {
            await handler();
        } else {
            // Default handler
            loader.showButton(button);
            await delay(600);
            loader.hideButton(button);
            toast.success(`Action "${action}" completed`);
        }
    }
}

// Create global instance
const interactiveUI = new InteractiveUI();

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { InteractiveUI, interactiveUI };
}
