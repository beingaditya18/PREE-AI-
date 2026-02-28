/**
 * PREE AI - Study Planner and Spaced Repetition
 * Implements study calendar, review scheduling, and exam readiness tracking
 */

(function() {
    'use strict';

    // State
    let currentDate = new Date();
    let studyPlans = [];
    let examDate = null;
    let studyStreak = 7;

    /**
     * Initialize study planner
     */
    function init() {
        // Generate mock data
        generateMockData();
        
        // Render all components
        renderStudyStreak();
        renderExamCountdown();
        renderReadinessScore();
        renderCalendar();
        renderTodayReviews();
        renderStudyPlans();
        
        // Setup event listeners
        setupEventListeners();
        
        // Setup sidebar toggle
        setupSidebarToggle();
        
        // Start countdown timer
        startCountdownTimer();
    }

    /**
     * Generate mock data
     */
    function generateMockData() {
        // Set exam date (5 days from now)
        examDate = new Date();
        examDate.setDate(examDate.getDate() + 5);
        
        // Generate study plans
        const topics = [
            { name: 'Algebra', subject: 'Mathematics', icon: 'bi-calculator' },
            { name: 'Calculus', subject: 'Mathematics', icon: 'bi-graph-up' },
            { name: 'Mechanics', subject: 'Physics', icon: 'bi-lightning' },
            { name: 'Thermodynamics', subject: 'Physics', icon: 'bi-thermometer' },
            { name: 'Organic Chemistry', subject: 'Chemistry', icon: 'bi-droplet' },
            { name: 'Cell Biology', subject: 'Biology', icon: 'bi-heart-pulse' }
        ];
        
        studyPlans = topics.map((topic, index) => {
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + (index % 3 === 0 ? 0 : index % 3 === 1 ? 2 : 5));
            
            const priority = index % 3 === 0 ? 'high' : index % 3 === 1 ? 'medium' : 'low';
            const status = index % 3 === 0 ? 'due' : index % 3 === 1 ? 'upcoming' : 'upcoming';
            const completed = index > 5;
            
            return {
                id: `plan_${index}`,
                topic: topic.name,
                subject: topic.subject,
                icon: topic.icon,
                dueDate: dueDate,
                priority: priority,
                status: completed ? 'completed' : status,
                completed: completed,
                lastReviewed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
                reviewCount: Math.floor(Math.random() * 5) + 1,
                masteryLevel: Math.floor(Math.random() * 40) + 60
            };
        });
    }

    /**
     * Render study streak
     */
    function renderStudyStreak() {
        const streakElement = document.getElementById('studyStreak');
        const badgesElement = document.getElementById('streakBadges');
        
        if (streakElement) {
            streakElement.textContent = `${studyStreak} days`;
        }
        
        if (badgesElement) {
            const badges = [];
            
            if (studyStreak >= 7) {
                badges.push('<span class="streak-badge"><i class="bi bi-trophy-fill"></i> Week Warrior</span>');
            }
            if (studyStreak >= 14) {
                badges.push('<span class="streak-badge"><i class="bi bi-star-fill"></i> Fortnight Focus</span>');
            }
            if (studyStreak >= 30) {
                badges.push('<span class="streak-badge"><i class="bi bi-gem"></i> Month Master</span>');
            }
            
            badgesElement.innerHTML = badges.join('');
        }
    }

    /**
     * Render exam countdown
     */
    function renderExamCountdown() {
        const container = document.getElementById('examCountdown');
        if (!container) return;
        
        const timeUntilExam = examDate - new Date();
        const days = Math.floor(timeUntilExam / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeUntilExam % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeUntilExam % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeUntilExam % (1000 * 60)) / 1000);
        
        container.innerHTML = `
            <div class="exam-title">Mathematics Final Exam</div>
            <div class="countdown-timer">
                <div class="countdown-unit">
                    <span class="countdown-value" id="countdownDays">${days}</span>
                    <span class="countdown-label">Days</span>
                </div>
                <div class="countdown-unit">
                    <span class="countdown-value" id="countdownHours">${String(hours).padStart(2, '0')}</span>
                    <span class="countdown-label">Hours</span>
                </div>
                <div class="countdown-unit">
                    <span class="countdown-value" id="countdownMinutes">${String(minutes).padStart(2, '0')}</span>
                    <span class="countdown-label">Minutes</span>
                </div>
                <div class="countdown-unit">
                    <span class="countdown-value" id="countdownSeconds">${String(seconds).padStart(2, '0')}</span>
                    <span class="countdown-label">Seconds</span>
                </div>
            </div>
            <div class="text-center text-muted">
                <i class="bi bi-calendar-event me-2"></i>${Utils.formatDate(examDate)}
            </div>
        `;
    }

    /**
     * Start countdown timer
     */
    function startCountdownTimer() {
        setInterval(() => {
            const timeUntilExam = examDate - new Date();
            
            if (timeUntilExam <= 0) return;
            
            const days = Math.floor(timeUntilExam / (1000 * 60 * 60 * 24));
            const hours = Math.floor((timeUntilExam % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((timeUntilExam % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((timeUntilExam % (1000 * 60)) / 1000);
            
            const daysEl = document.getElementById('countdownDays');
            const hoursEl = document.getElementById('countdownHours');
            const minutesEl = document.getElementById('countdownMinutes');
            const secondsEl = document.getElementById('countdownSeconds');
            
            if (daysEl) daysEl.textContent = days;
            if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
            if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
            if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
            
            // Update header
            const nextExamEl = document.getElementById('nextExam');
            if (nextExamEl) {
                nextExamEl.textContent = `${days} days`;
            }
        }, 1000);
    }

    /**
     * Render readiness score
     */
    function renderReadinessScore() {
        const container = document.getElementById('readinessScore');
        if (!container) return;
        
        // Calculate readiness based on study plans
        const totalTopics = studyPlans.length;
        const reviewedTopics = studyPlans.filter(p => p.reviewCount > 0).length;
        const avgMastery = studyPlans.reduce((sum, p) => sum + p.masteryLevel, 0) / totalTopics;
        const readinessScore = Math.round((reviewedTopics / totalTopics * 0.4 + avgMastery / 100 * 0.6) * 100);
        
        // Update header
        const readinessEl = document.getElementById('examReadiness');
        if (readinessEl) {
            readinessEl.textContent = `${readinessScore}%`;
        }
        
        container.innerHTML = `
            <div class="readiness-progress">
                <div class="readiness-bar">
                    <div class="readiness-fill" style="width: ${readinessScore}%">
                        ${readinessScore}%
                    </div>
                </div>
            </div>
            <div class="readiness-breakdown">
                <div class="readiness-item">
                    <div class="readiness-item-label">Topics Reviewed</div>
                    <div class="readiness-item-value">${reviewedTopics}/${totalTopics}</div>
                </div>
                <div class="readiness-item">
                    <div class="readiness-item-label">Avg Mastery</div>
                    <div class="readiness-item-value">${Math.round(avgMastery)}%</div>
                </div>
                <div class="readiness-item">
                    <div class="readiness-item-label">Study Streak</div>
                    <div class="readiness-item-value">${studyStreak} days</div>
                </div>
                <div class="readiness-item">
                    <div class="readiness-item-label">Reviews Due</div>
                    <div class="readiness-item-value">${studyPlans.filter(p => p.status === 'due').length}</div>
                </div>
            </div>
        `;
    }

    /**
     * Render calendar
     */
    function renderCalendar() {
        const container = document.getElementById('studyCalendar');
        if (!container) return;
        
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        
        // Update month display
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                           'July', 'August', 'September', 'October', 'November', 'December'];
        const currentMonthEl = document.getElementById('currentMonth');
        if (currentMonthEl) {
            currentMonthEl.textContent = `${monthNames[month]} ${year}`;
        }
        
        // Get first day of month and number of days
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        // Build calendar grid
        let html = '<div class="calendar-grid">';
        
        // Day headers
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        dayNames.forEach(day => {
            html += `<div class="calendar-header">${day}</div>`;
        });
        
        // Empty cells before first day
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="calendar-day" style="opacity: 0.3;"></div>';
        }
        
        // Days of month
        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const isToday = date.toDateString() === today.toDateString();
            
            // Check if day has reviews or exams
            const hasReview = studyPlans.some(p => 
                p.dueDate.toDateString() === date.toDateString() && !p.completed
            );
            const hasExam = examDate && examDate.toDateString() === date.toDateString();
            
            let classes = 'calendar-day';
            if (isToday) classes += ' today';
            if (hasExam) classes += ' has-exam';
            else if (hasReview) classes += ' has-review';
            
            html += `
                <div class="${classes}" data-date="${date.toISOString()}">
                    <span class="calendar-day-number">${day}</span>
                    ${hasExam ? '<div class="calendar-day-indicator exam"></div>' : ''}
                    ${hasReview && !hasExam ? '<div class="calendar-day-indicator review"></div>' : ''}
                </div>
            `;
        }
        
        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * Render today's reviews
     */
    function renderTodayReviews() {
        const container = document.getElementById('todayReviews');
        if (!container) return;
        
        const today = new Date();
        const todayPlans = studyPlans.filter(p => 
            p.dueDate.toDateString() === today.toDateString() && !p.completed
        );
        
        // Update header count
        const reviewsDueEl = document.getElementById('reviewsDue');
        if (reviewsDueEl) {
            reviewsDueEl.textContent = `${todayPlans.length} topics`;
        }
        
        if (todayPlans.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted py-4">
                    <i class="bi bi-check-circle" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p class="mt-2">No reviews due today!</p>
                    <p class="small">Great job staying on track!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = todayPlans.map(plan => `
            <div class="review-item">
                <div class="review-item-header">
                    <div class="review-item-title">${plan.topic}</div>
                    <span class="review-item-priority ${plan.priority}">${plan.priority.toUpperCase()}</span>
                </div>
                <div class="review-item-meta">
                    <i class="bi bi-book me-1"></i>${plan.subject} • 
                    <i class="bi bi-graph-up me-1"></i>${plan.masteryLevel}% mastery
                </div>
                <div class="review-item-actions">
                    <button class="btn btn-sm btn-primary" onclick="startReview('${plan.id}')">
                        <i class="bi bi-play-fill me-1"></i>Start Review
                    </button>
                    <button class="btn btn-sm btn-glass" onclick="rescheduleReview('${plan.id}')">
                        <i class="bi bi-calendar-plus"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Render study plans
     */
    function renderStudyPlans(filter = 'all') {
        const container = document.getElementById('studyPlans');
        if (!container) return;
        
        let filteredPlans = studyPlans;
        if (filter !== 'all') {
            filteredPlans = studyPlans.filter(p => p.status === filter);
        }
        
        if (filteredPlans.length === 0) {
            container.innerHTML = `
                <div class="text-center text-muted py-4" style="grid-column: 1 / -1;">
                    <i class="bi bi-inbox" style="font-size: 3rem; opacity: 0.3;"></i>
                    <p class="mt-2">No study plans found</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = filteredPlans.map(plan => {
            const daysUntil = Math.ceil((plan.dueDate - new Date()) / (1000 * 60 * 60 * 24));
            const dueText = daysUntil === 0 ? 'Due today' : 
                           daysUntil === 1 ? 'Due tomorrow' : 
                           daysUntil < 0 ? 'Overdue' : 
                           `Due in ${daysUntil} days`;
            
            return `
                <div class="study-plan-card ${plan.completed ? 'completed' : ''}" data-status="${plan.status}">
                    <div class="study-plan-header">
                        <div class="study-plan-icon ${plan.priority}">
                            <i class="${plan.icon}"></i>
                        </div>
                        <span class="study-plan-status ${plan.status}">${plan.status.toUpperCase()}</span>
                    </div>
                    <div class="study-plan-title">${plan.topic}</div>
                    <div class="study-plan-topic">${plan.subject}</div>
                    <div class="study-plan-meta">
                        <span><i class="bi bi-calendar-event me-1"></i>${dueText}</span>
                        <span><i class="bi bi-graph-up me-1"></i>${plan.masteryLevel}%</span>
                    </div>
                    <div class="study-plan-meta">
                        <span><i class="bi bi-arrow-repeat me-1"></i>${plan.reviewCount} reviews</span>
                        <span><i class="bi bi-clock me-1"></i>${Utils.formatDate(plan.lastReviewed)}</span>
                    </div>
                    <div class="study-plan-actions">
                        ${!plan.completed ? `
                            <button class="btn btn-sm btn-primary flex-grow-1" onclick="startReview('${plan.id}')">
                                <i class="bi bi-play-fill me-1"></i>Start Review
                            </button>
                            <button class="btn btn-sm btn-glass" onclick="markComplete('${plan.id}')">
                                <i class="bi bi-check-lg"></i>
                            </button>
                        ` : `
                            <button class="btn btn-sm btn-success flex-grow-1" disabled>
                                <i class="bi bi-check-circle me-1"></i>Completed
                            </button>
                        `}
                    </div>
                </div>
            `;
        }).join('');
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        // Calendar navigation
        const prevMonthBtn = document.getElementById('prevMonth');
        const nextMonthBtn = document.getElementById('nextMonth');
        
        if (prevMonthBtn) {
            prevMonthBtn.addEventListener('click', () => {
                currentDate.setMonth(currentDate.getMonth() - 1);
                renderCalendar();
            });
        }
        
        if (nextMonthBtn) {
            nextMonthBtn.addEventListener('click', () => {
                currentDate.setMonth(currentDate.getMonth() + 1);
                renderCalendar();
            });
        }
        
        // Filter buttons
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.addEventListener('click', function() {
                // Update active state
                document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                
                // Filter study plans
                const filter = this.getAttribute('data-filter');
                renderStudyPlans(filter);
            });
        });
    }

    /**
     * Setup sidebar toggle
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('mobile-open');
            });
        }
    }

    /**
     * Start review (global function)
     */
    window.startReview = function(planId) {
        const plan = studyPlans.find(p => p.id === planId);
        if (!plan) return;
        
        Notifications.show(`Starting review session for ${plan.topic}`, 'info');
        
        // Simulate starting review
        setTimeout(() => {
            Notifications.show(`Review session started! Focus on ${plan.topic}`, 'success');
            // In real app, navigate to review interface
        }, 500);
    };

    /**
     * Mark complete (global function)
     */
    window.markComplete = function(planId) {
        const plan = studyPlans.find(p => p.id === planId);
        if (!plan) return;
        
        plan.completed = true;
        plan.status = 'completed';
        plan.reviewCount++;
        plan.lastReviewed = new Date();
        
        Notifications.show(`${plan.topic} marked as complete!`, 'success');
        
        // Re-render
        renderStudyPlans();
        renderTodayReviews();
        renderReadinessScore();
    };

    /**
     * Reschedule review (global function)
     */
    window.rescheduleReview = function(planId) {
        const plan = studyPlans.find(p => p.id === planId);
        if (!plan) return;
        
        // Move due date forward by 1 day
        plan.dueDate.setDate(plan.dueDate.getDate() + 1);
        plan.status = 'upcoming';
        
        Notifications.show(`${plan.topic} rescheduled to ${Utils.formatDate(plan.dueDate)}`, 'info');
        
        // Re-render
        renderCalendar();
        renderTodayReviews();
        renderStudyPlans();
    };

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
