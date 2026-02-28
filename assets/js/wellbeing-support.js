// Wellbeing Support Module
class WellbeingSupportManager {
    constructor() {
        this.currentSection = 'mood-tracker';
        this.moodHistory = this.loadMoodHistory();
        this.supportHistory = this.loadSupportHistory();
        this.copingStrategies = this.loadCopingStrategies();
        this.breathingInterval = null;
        this.moodChart = null;
        this.crisisKeywords = this.loadCrisisKeywords();
        this.crisisModal = null;
        this.pendingSupportRequest = null;
        
        this.init();
    }

    init() {
        this.setupNavigation();
        this.setupMoodTracker();
        this.setupSupportRequest();
        this.setupCopingStrategies();
        this.setupStressTools();
        this.setupEscalationDemo();
        this.setupCrisisModal();
        this.loadSupportHistoryTimeline();
        this.renderMoodChart();
    }

    // Crisis Keywords
    loadCrisisKeywords() {
        return {
            critical: [
                'suicide', 'kill myself', 'end my life', 'want to die', 'better off dead',
                'self harm', 'hurt myself', 'cut myself', 'overdose', 'end it all'
            ],
            high: [
                'hopeless', 'no point', 'give up', 'can\'t go on', 'worthless',
                'no reason to live', 'everyone would be better', 'can\'t handle', 'too much'
            ],
            medium: [
                'overwhelmed', 'can\'t cope', 'breaking down', 'falling apart',
                'can\'t take it', 'too hard', 'impossible', 'drowning'
            ]
        };
    }

    detectCrisisLevel(text) {
        const lowerText = text.toLowerCase();
        const detected = {
            level: 'none',
            keywords: [],
            severity: 0
        };

        // Check critical keywords
        for (const keyword of this.crisisKeywords.critical) {
            if (lowerText.includes(keyword.toLowerCase())) {
                detected.keywords.push(keyword);
                detected.level = 'critical';
                detected.severity = 3;
            }
        }

        // Check high keywords if not critical
        if (detected.level === 'none') {
            for (const keyword of this.crisisKeywords.high) {
                if (lowerText.includes(keyword.toLowerCase())) {
                    detected.keywords.push(keyword);
                    detected.level = 'high';
                    detected.severity = 2;
                }
            }
        }

        // Check medium keywords if not high or critical
        if (detected.level === 'none') {
            for (const keyword of this.crisisKeywords.medium) {
                if (lowerText.includes(keyword.toLowerCase())) {
                    detected.keywords.push(keyword);
                    detected.level = 'medium';
                    detected.severity = 1;
                }
            }
        }

        return detected;
    }

    // Navigation
    setupNavigation() {
        const navLinks = document.querySelectorAll('.sidebar .nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = link.dataset.section;
                if (section) {
                    this.showSection(section);
                    
                    // Update active state
                    navLinks.forEach(l => l.classList.remove('active'));
                    link.classList.add('active');
                }
            });
        });
    }

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.add('d-none');
        });
        
        // Show selected section
        const section = document.getElementById(`${sectionName}-section`);
        if (section) {
            section.classList.remove('d-none');
            this.currentSection = sectionName;
        }
    }

    // Mood Tracker
    setupMoodTracker() {
        const moodButtons = document.querySelectorAll('.mood-btn');
        const moodNoteContainer = document.getElementById('mood-note-container');
        const saveMoodBtn = document.getElementById('save-mood-btn');
        
        let selectedMood = null;
        
        moodButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active state from all buttons
                moodButtons.forEach(b => b.classList.remove('active'));
                
                // Add active state to clicked button
                btn.classList.add('active');
                selectedMood = btn.dataset.mood;
                
                // Show note container
                moodNoteContainer.classList.remove('d-none');
            });
        });
        
        saveMoodBtn.addEventListener('click', () => {
            if (selectedMood) {
                const note = document.getElementById('mood-note').value;
                this.saveMoodEntry(selectedMood, note);
                
                // Reset
                moodButtons.forEach(b => b.classList.remove('active'));
                document.getElementById('mood-note').value = '';
                moodNoteContainer.classList.add('d-none');
                selectedMood = null;
                
                // Update chart
                this.renderMoodChart();
                
                // Show success message
                this.showNotification('Mood entry saved', 'success');
            }
        });
    }

    saveMoodEntry(mood, note) {
        const entry = {
            mood: mood,
            note: note,
            timestamp: new Date().toISOString()
        };
        
        this.moodHistory.push(entry);
        localStorage.setItem('moodHistory', JSON.stringify(this.moodHistory));
    }

    loadMoodHistory() {
        const stored = localStorage.getItem('moodHistory');
        return stored ? JSON.parse(stored) : [];
    }

    renderMoodChart() {
        const ctx = document.getElementById('mood-chart');
        if (!ctx) return;
        
        // Get last 7 days of mood data
        const last7Days = this.getLast7DaysMood();
        
        // Destroy existing chart
        if (this.moodChart) {
            this.moodChart.destroy();
        }
        
        // Create new chart
        this.moodChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: last7Days.map(d => d.date),
                datasets: [{
                    label: 'Mood Score',
                    data: last7Days.map(d => d.score),
                    borderColor: 'rgba(99, 102, 241, 1)',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 5,
                        ticks: {
                            stepSize: 1,
                            callback: function(value) {
                                const moods = ['', 'Overwhelmed', 'Stressed', 'Okay', 'Good', 'Great'];
                                return moods[value] || '';
                            }
                        }
                    }
                }
            }
        });
    }

    getLast7DaysMood() {
        const moodScores = {
            'overwhelmed': 1,
            'stressed': 2,
            'okay': 3,
            'good': 4,
            'great': 5
        };
        
        const last7Days = [];
        const today = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            
            // Find mood entries for this day
            const dayEntries = this.moodHistory.filter(entry => {
                const entryDate = new Date(entry.timestamp);
                return entryDate.toDateString() === date.toDateString();
            });
            
            // Calculate average mood for the day
            let avgScore = 3; // Default to "okay"
            if (dayEntries.length > 0) {
                const sum = dayEntries.reduce((acc, entry) => acc + moodScores[entry.mood], 0);
                avgScore = sum / dayEntries.length;
            }
            
            last7Days.push({
                date: dateStr,
                score: avgScore
            });
        }
        
        return last7Days;
    }

    // Support Request
    setupSupportRequest() {
        const submitBtn = document.getElementById('submit-support-btn');
        const messageInput = document.getElementById('support-message');
        
        // Real-time crisis detection as user types
        messageInput.addEventListener('input', () => {
            const text = messageInput.value;
            const crisis = this.detectCrisisLevel(text);
            
            if (crisis.level !== 'none') {
                messageInput.classList.add('border-warning');
            } else {
                messageInput.classList.remove('border-warning');
            }
        });
        
        submitBtn.addEventListener('click', () => {
            const category = document.getElementById('support-category').value;
            const message = document.getElementById('support-message').value;
            const urgent = document.getElementById('urgent-support').checked;
            
            if (!category || !message.trim()) {
                this.showNotification('Please fill in all required fields', 'warning');
                return;
            }
            
            // Check for crisis keywords
            const crisis = this.detectCrisisLevel(message);
            
            if (crisis.level === 'critical' || crisis.level === 'high') {
                // Show crisis warning modal
                this.pendingSupportRequest = { category, message, urgent, crisis };
                this.showCrisisWarning();
            } else {
                // Submit normally
                this.submitSupportRequest(category, message, urgent, crisis);
            }
        });
    }

    setupCrisisModal() {
        this.crisisModal = new bootstrap.Modal(document.getElementById('crisisWarningModal'));
        
        const consentCheck = document.getElementById('crisis-consent-check');
        const proceedBtn = document.getElementById('crisis-proceed-btn');
        const cancelBtn = document.getElementById('crisis-cancel-btn');
        
        consentCheck.addEventListener('change', () => {
            proceedBtn.disabled = !consentCheck.checked;
        });
        
        proceedBtn.addEventListener('click', () => {
            if (this.pendingSupportRequest) {
                const { category, message, urgent, crisis } = this.pendingSupportRequest;
                this.submitSupportRequest(category, message, urgent, crisis);
                this.crisisModal.hide();
                this.pendingSupportRequest = null;
                consentCheck.checked = false;
                proceedBtn.disabled = true;
            }
        });
        
        cancelBtn.addEventListener('click', () => {
            this.crisisModal.hide();
            this.pendingSupportRequest = null;
            consentCheck.checked = false;
            proceedBtn.disabled = true;
        });
    }

    showCrisisWarning() {
        this.crisisModal.show();
    }

    submitSupportRequest(category, message, urgent, crisis = null) {
        const request = {
            id: this.generateId(),
            category: category,
            message: message,
            urgent: urgent,
            crisis: crisis,
            status: crisis && crisis.level !== 'none' ? 'escalated' : 'pending',
            timestamp: new Date().toISOString()
        };
        
        this.supportHistory.push(request);
        localStorage.setItem('supportHistory', JSON.stringify(this.supportHistory));
        
        // Clear form
        document.getElementById('support-category').value = '';
        document.getElementById('support-message').value = '';
        document.getElementById('urgent-support').checked = false;
        
        // Show appropriate message
        let notificationMessage = 'Support request submitted. We\'ll respond within 24 hours.';
        if (crisis && crisis.level === 'critical') {
            notificationMessage = 'URGENT: Crisis support request submitted. A counselor will contact you immediately. Please call 988 if you need immediate help.';
        } else if (crisis && crisis.level === 'high') {
            notificationMessage = 'High-priority support request submitted. A counselor will contact you within 2 hours.';
        } else if (urgent) {
            notificationMessage = 'Urgent support request submitted. A counselor will contact you soon.';
        }
        
        this.showNotification(notificationMessage, crisis && crisis.level !== 'none' ? 'danger' : 'success');
        
        // Reload history
        this.loadSupportHistoryTimeline();
    }

    loadSupportHistory() {
        const stored = localStorage.getItem('supportHistory');
        return stored ? JSON.parse(stored) : [];
    }

    loadSupportHistoryTimeline() {
        const container = document.getElementById('support-history-timeline');
        if (!container) return;
        
        if (this.supportHistory.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="bi bi-inbox" style="font-size: 3rem;"></i>
                    <p class="mt-3">No support requests yet</p>
                </div>
            `;
            return;
        }
        
        // Sort by timestamp (newest first)
        const sorted = [...this.supportHistory].sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );
        
        container.innerHTML = sorted.map(request => `
            <div class="timeline-item glass-card p-3 mb-3">
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h5 class="mb-1">
                            ${this.getCategoryIcon(request.category)} ${this.formatCategory(request.category)}
                            ${request.urgent ? '<span class="badge bg-danger ms-2">Urgent</span>' : ''}
                            ${request.crisis && request.crisis.level !== 'none' ? 
                                `<span class="badge bg-danger ms-2">Crisis: ${request.crisis.level}</span>` : ''}
                        </h5>
                        <p class="text-muted small mb-2">
                            <i class="bi bi-clock"></i> ${this.formatTimestamp(request.timestamp)}
                        </p>
                        <p class="mb-2">${this.escapeHtml(request.message)}</p>
                    </div>
                    <span class="badge ${this.getStatusBadgeClass(request.status)}">
                        ${request.status}
                    </span>
                </div>
            </div>
        `).join('');
    }

    // Coping Strategies
    setupCopingStrategies() {
        const container = document.getElementById('strategies-container');
        if (!container) return;
        
        container.innerHTML = this.copingStrategies.map(strategy => `
            <div class="col-md-6 col-lg-4">
                <div class="glass-card p-3 h-100 strategy-card" data-strategy-id="${strategy.id}">
                    <div class="strategy-icon mb-2">
                        <i class="bi ${strategy.icon}" style="font-size: 2rem; color: var(--primary-color);"></i>
                    </div>
                    <h5 class="mb-2">${strategy.title}</h5>
                    <p class="text-muted small mb-3">${strategy.description}</p>
                    <button class="btn btn-sm btn-outline-primary view-strategy-btn" data-strategy-id="${strategy.id}">
                        <i class="bi bi-arrow-right"></i> Learn More
                    </button>
                </div>
            </div>
        `).join('');
        
        // Add click handlers
        document.querySelectorAll('.view-strategy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const strategyId = btn.dataset.strategyId;
                this.showStrategyDetail(strategyId);
            });
        });
    }

    loadCopingStrategies() {
        return [
            {
                id: 'grounding',
                icon: 'bi-tree',
                title: 'Grounding Techniques',
                description: 'Stay present and calm with 5-4-3-2-1 sensory awareness',
                content: `
                    <h6>5-4-3-2-1 Grounding Exercise</h6>
                    <p>When feeling overwhelmed, use your senses to ground yourself:</p>
                    <ul>
                        <li><strong>5 things you can see</strong> - Look around and name them</li>
                        <li><strong>4 things you can touch</strong> - Feel different textures</li>
                        <li><strong>3 things you can hear</strong> - Listen carefully</li>
                        <li><strong>2 things you can smell</strong> - Notice scents around you</li>
                        <li><strong>1 thing you can taste</strong> - Focus on taste in your mouth</li>
                    </ul>
                    <p class="text-muted">This technique helps bring you back to the present moment.</p>
                `
            },
            {
                id: 'positive-self-talk',
                icon: 'bi-chat-heart',
                title: 'Positive Self-Talk',
                description: 'Replace negative thoughts with supportive inner dialogue',
                content: `
                    <h6>Reframe Your Thoughts</h6>
                    <p>Replace unhelpful thoughts with more balanced ones:</p>
                    <table class="table table-sm">
                        <tr>
                            <td><strong>Instead of:</strong> "I can't do this"</td>
                            <td><strong>Try:</strong> "This is challenging, but I can learn"</td>
                        </tr>
                        <tr>
                            <td><strong>Instead of:</strong> "I'm going to fail"</td>
                            <td><strong>Try:</strong> "I'll do my best and learn from the experience"</td>
                        </tr>
                        <tr>
                            <td><strong>Instead of:</strong> "Everyone else is better"</td>
                            <td><strong>Try:</strong> "I'm on my own journey and making progress"</td>
                        </tr>
                    </table>
                `
            },
            {
                id: 'time-management',
                icon: 'bi-clock',
                title: 'Time Management',
                description: 'Break tasks into manageable chunks to reduce overwhelm',
                content: `
                    <h6>Effective Time Management Strategies</h6>
                    <ul>
                        <li><strong>Pomodoro Technique:</strong> Study for 25 minutes, break for 5</li>
                        <li><strong>Prioritize:</strong> Use urgent/important matrix</li>
                        <li><strong>Break it down:</strong> Divide large tasks into smaller steps</li>
                        <li><strong>Set realistic goals:</strong> Don't overcommit</li>
                        <li><strong>Schedule breaks:</strong> Rest is productive</li>
                    </ul>
                `
            },
            {
                id: 'physical-activity',
                icon: 'bi-person-walking',
                title: 'Physical Activity',
                description: 'Movement helps reduce stress and improve focus',
                content: `
                    <h6>Move Your Body</h6>
                    <p>Physical activity is a powerful stress reliever:</p>
                    <ul>
                        <li>Take a 10-minute walk between study sessions</li>
                        <li>Do simple stretches at your desk</li>
                        <li>Try yoga or tai chi for mind-body connection</li>
                        <li>Dance to your favorite music</li>
                        <li>Join a sports team or fitness class</li>
                    </ul>
                    <p class="text-muted">Even 5 minutes of movement can boost your mood.</p>
                `
            },
            {
                id: 'social-connection',
                icon: 'bi-people',
                title: 'Social Connection',
                description: 'Reach out to friends, family, or support networks',
                content: `
                    <h6>Connect with Others</h6>
                    <p>Social support is crucial for wellbeing:</p>
                    <ul>
                        <li>Talk to a trusted friend or family member</li>
                        <li>Join a study group or club</li>
                        <li>Reach out to a counselor or mentor</li>
                        <li>Participate in Safe Rooms for peer support</li>
                        <li>Remember: asking for help is a sign of strength</li>
                    </ul>
                `
            },
            {
                id: 'mindfulness',
                icon: 'bi-flower1',
                title: 'Mindfulness Practice',
                description: 'Stay present and reduce anxiety about the future',
                content: `
                    <h6>Simple Mindfulness Exercises</h6>
                    <p>Practice being present in the moment:</p>
                    <ul>
                        <li><strong>Mindful breathing:</strong> Focus on your breath for 2 minutes</li>
                        <li><strong>Body scan:</strong> Notice sensations from head to toe</li>
                        <li><strong>Mindful eating:</strong> Savor each bite of a meal</li>
                        <li><strong>Walking meditation:</strong> Pay attention to each step</li>
                        <li><strong>Gratitude practice:</strong> List 3 things you're grateful for</li>
                    </ul>
                `
            }
        ];
    }

    showStrategyDetail(strategyId) {
        const strategy = this.copingStrategies.find(s => s.id === strategyId);
        if (!strategy) return;
        
        document.getElementById('strategyModalTitle').textContent = strategy.title;
        document.getElementById('strategyModalBody').innerHTML = strategy.content;
        
        const modal = new bootstrap.Modal(document.getElementById('strategyModal'));
        modal.show();
    }

    // Stress Management Tools
    setupStressTools() {
        const startBtn = document.getElementById('start-breathing-btn');
        const stopBtn = document.getElementById('stop-breathing-btn');
        
        startBtn.addEventListener('click', () => {
            this.startBreathingExercise();
            startBtn.classList.add('d-none');
            stopBtn.classList.remove('d-none');
        });
        
        stopBtn.addEventListener('click', () => {
            this.stopBreathingExercise();
            stopBtn.classList.add('d-none');
            startBtn.classList.remove('d-none');
        });
    }

    // Escalation Demo
    setupEscalationDemo() {
        const testBtn = document.getElementById('test-escalation-btn');
        const demoInput = document.getElementById('escalation-demo-input');
        const resultDiv = document.getElementById('escalation-result');
        
        testBtn.addEventListener('click', () => {
            const text = demoInput.value.trim();
            
            if (!text) {
                this.showNotification('Please enter a message to test', 'warning');
                return;
            }
            
            const crisis = this.detectCrisisLevel(text);
            
            resultDiv.classList.remove('d-none');
            
            if (crisis.level === 'none') {
                resultDiv.innerHTML = `
                    <div class="alert alert-success no-crisis-detected">
                        <h5><i class="bi bi-check-circle"></i> No Crisis Detected</h5>
                        <p class="mb-0">This message does not contain crisis indicators. It would be processed as a normal support request.</p>
                    </div>
                `;
            } else {
                const severityColor = crisis.level === 'critical' ? 'danger' : 
                                     crisis.level === 'high' ? 'warning' : 'info';
                const severityIcon = crisis.level === 'critical' ? 'exclamation-triangle-fill' : 
                                    crisis.level === 'high' ? 'exclamation-triangle' : 'info-circle';
                
                resultDiv.innerHTML = `
                    <div class="alert alert-${severityColor} crisis-detected">
                        <h5><i class="bi bi-${severityIcon}"></i> Crisis Detected: ${crisis.level.toUpperCase()}</h5>
                        <p><strong>Severity Level:</strong> ${crisis.severity}/3</p>
                        <p><strong>Detected Keywords:</strong></p>
                        <div class="crisis-keywords-list">
                            ${crisis.keywords.map(kw => `<span class="crisis-keyword-badge">${kw}</span>`).join('')}
                        </div>
                        <hr>
                        <p class="mb-2"><strong>Escalation Actions:</strong></p>
                        <ul class="mb-0">
                            <li>✓ Counselor notified immediately</li>
                            <li>✓ Crisis resources displayed to student</li>
                            ${crisis.level === 'critical' ? 
                                '<li>✓ Parent notified (emergency override)</li>' : 
                                '<li>✓ Student consent requested for parent notification</li>'}
                            <li>✓ Conversation logged in audit trail</li>
                            <li>✓ Follow-up scheduled within ${crisis.level === 'critical' ? '1 hour' : 
                                                                crisis.level === 'high' ? '2 hours' : '24 hours'}</li>
                        </ul>
                    </div>
                `;
            }
        });
        
        // Clear result when input changes
        demoInput.addEventListener('input', () => {
            resultDiv.classList.add('d-none');
        });
    }

    startBreathingExercise() {
        const circle = document.getElementById('breathing-circle');
        const text = circle.querySelector('.breathing-text');
        
        let phase = 0; // 0: inhale, 1: hold, 2: exhale, 3: hold
        const phases = ['Breathe In', 'Hold', 'Breathe Out', 'Hold'];
        const durations = [4000, 2000, 4000, 2000]; // milliseconds
        
        const runPhase = () => {
            text.textContent = phases[phase];
            circle.className = 'breathing-circle';
            
            if (phase === 0) {
                circle.classList.add('inhale');
            } else if (phase === 2) {
                circle.classList.add('exhale');
            }
            
            setTimeout(() => {
                phase = (phase + 1) % 4;
                if (this.breathingInterval) {
                    runPhase();
                }
            }, durations[phase]);
        };
        
        this.breathingInterval = true;
        runPhase();
    }

    stopBreathingExercise() {
        this.breathingInterval = null;
        const circle = document.getElementById('breathing-circle');
        const text = circle.querySelector('.breathing-text');
        circle.className = 'breathing-circle';
        text.textContent = 'Breathe';
    }

    // Utility Functions
    generateId() {
        return 'req_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
        
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
        });
    }

    formatCategory(category) {
        return category.split('-').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
    }

    getCategoryIcon(category) {
        const icons = {
            'study-stress': 'bi-book',
            'exam-anxiety': 'bi-clipboard-check',
            'time-management': 'bi-clock',
            'motivation': 'bi-lightning',
            'academic-pressure': 'bi-graph-up',
            'other': 'bi-chat-dots'
        };
        return `<i class="bi ${icons[category] || 'bi-chat-dots'}"></i>`;
    }

    getStatusBadgeClass(status) {
        const classes = {
            'pending': 'bg-warning',
            'in-progress': 'bg-info',
            'resolved': 'bg-success',
            'closed': 'bg-secondary'
        };
        return classes[status] || 'bg-secondary';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showNotification(message, type = 'info') {
        // Create toast notification
        const toast = document.createElement('div');
        toast.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        toast.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    new WellbeingSupportManager();
});
