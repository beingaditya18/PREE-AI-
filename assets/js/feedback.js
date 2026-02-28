/**
 * PREE AI - Feedback and Grades Module
 */

(function() {
    'use strict';

    // State
    let feedbackData = null;

    // Initialize when DOM is ready
    document.addEventListener('DOMContentLoaded', init);

    function init() {
        loadFeedbackData();
        setupSidebarToggle();
        setupClarificationModal();
    }

    /**
     * Load feedback data (mock)
     */
    function loadFeedbackData() {
        feedbackData = MockAPI.generateFeedback();
        
        // Update assignment info
        document.getElementById('assignmentTitle').textContent = feedbackData.assignmentTitle;
        document.getElementById('assignmentDescription').textContent = feedbackData.assignmentDescription;
        document.getElementById('submittedDate').textContent = Utils.formatDate(feedbackData.submittedDate);
        document.getElementById('gradedDate').textContent = Utils.formatDate(feedbackData.gradedDate);
        
        // Update grade badge
        const gradeValue = document.getElementById('gradeValue');
        gradeValue.textContent = feedbackData.grade + '%';
        updateGradeBadgeColor(feedbackData.grade);
        
        // Render components
        renderRubricScores();
        renderStrengths();
        renderImprovements();
        renderDetailedFeedback();
        renderOriginalityScore();
        renderCitationSummary();
        renderGradeHistory();
        populateClarificationCriteria();
    }

    /**
     * Update grade badge color based on score
     */
    function updateGradeBadgeColor(grade) {
        const badge = document.getElementById('gradeBadge');
        badge.style.background = getGradeGradient(grade);
        badge.style.borderColor = getGradeColor(grade);
        badge.style.boxShadow = `0 0 20px ${getGradeColor(grade)}80`;
    }

    function getGradeGradient(grade) {
        if (grade >= 90) return 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(52, 211, 153, 0.2))';
        if (grade >= 80) return 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(139, 92, 246, 0.2))';
        if (grade >= 70) return 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(251, 191, 36, 0.2))';
        return 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(248, 113, 113, 0.2))';
    }

    function getGradeColor(grade) {
        if (grade >= 90) return '#10b981';
        if (grade >= 80) return '#6366f1';
        if (grade >= 70) return '#f59e0b';
        return '#ef4444';
    }

    /**
     * Render rubric scores breakdown
     */
    function renderRubricScores() {
        const container = document.getElementById('rubricScoresDisplay');
        
        container.innerHTML = feedbackData.rubricScores.map(score => {
            const percentage = (score.earned / score.total) * 100;
            
            return `
                <div class="rubric-score-item">
                    <div class="rubric-score-header">
                        <div class="rubric-score-name">${score.criterion}</div>
                        <div class="rubric-score-points">
                            <span class="rubric-score-earned">${score.earned}</span>
                            <span class="rubric-score-total">/ ${score.total} pts</span>
                        </div>
                    </div>
                    <div class="rubric-score-bar">
                        <div class="rubric-score-fill" style="width: ${percentage}%"></div>
                    </div>
                    <div class="rubric-score-comment">${score.comment}</div>
                </div>
            `;
        }).join('');
    }

    /**
     * Render strengths
     */
    function renderStrengths() {
        const container = document.getElementById('strengthsDisplay');
        
        container.innerHTML = feedbackData.strengths.map(strength => `
            <div class="feedback-item strength">
                <div class="feedback-item-icon">
                    <i class="bi bi-check-circle-fill"></i>
                </div>
                <div class="feedback-item-content">
                    <div class="feedback-item-title">${strength.title}</div>
                    <div class="feedback-item-text">${strength.description}</div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Render improvements
     */
    function renderImprovements() {
        const container = document.getElementById('improvementsDisplay');
        
        container.innerHTML = feedbackData.improvements.map(improvement => `
            <div class="feedback-item improvement">
                <div class="feedback-item-icon">
                    <i class="bi bi-arrow-up-circle-fill"></i>
                </div>
                <div class="feedback-item-content">
                    <div class="feedback-item-title">${improvement.title}</div>
                    <div class="feedback-item-text">${improvement.description}</div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Render detailed feedback
     */
    function renderDetailedFeedback() {
        const container = document.getElementById('detailedFeedbackDisplay');
        container.innerHTML = feedbackData.detailedFeedback;
    }

    /**
     * Render originality score
     */
    function renderOriginalityScore() {
        const score = feedbackData.originalityScore;
        const level = score >= 80 ? 'high' : score >= 60 ? 'medium' : 'low';
        
        // Update score value
        document.getElementById('originalityScoreValue').textContent = score + '%';
        
        // Update circle progress
        const circle = document.getElementById('originalityProgressCircle');
        const radius = 50;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (score / 100) * circumference;
        
        circle.classList.add(level);
        circle.style.strokeDasharray = circumference;
        circle.style.strokeDashoffset = offset;
        
        // Update status
        const statusEl = document.getElementById('originalityStatus');
        statusEl.className = 'originality-status ' + level;
        
        let statusText = '';
        if (level === 'high') {
            statusText = '<i class="bi bi-check-circle-fill me-2"></i>Excellent originality. No issues detected.';
        } else if (level === 'medium') {
            statusText = '<i class="bi bi-exclamation-triangle-fill me-2"></i>Some similarities found. Review recommended.';
        } else {
            statusText = '<i class="bi bi-x-circle-fill me-2"></i>Significant similarities detected. Action required.';
        }
        statusEl.innerHTML = statusText;
    }

    /**
     * Render citation summary
     */
    function renderCitationSummary() {
        const container = document.getElementById('citationSummary');
        const citation = feedbackData.citationReport;
        
        container.innerHTML = `
            <div class="citation-stat">
                <span class="citation-stat-label">Total Citations</span>
                <span class="citation-stat-value">${citation.total}</span>
            </div>
            <div class="citation-stat">
                <span class="citation-stat-label">Properly Formatted</span>
                <span class="citation-stat-value success">${citation.correct}</span>
            </div>
            <div class="citation-stat">
                <span class="citation-stat-label">Format Errors</span>
                <span class="citation-stat-value ${citation.errors > 0 ? 'warning' : 'success'}">${citation.errors}</span>
            </div>
            <div class="citation-stat">
                <span class="citation-stat-label">Missing Citations</span>
                <span class="citation-stat-value ${citation.missing > 0 ? 'danger' : 'success'}">${citation.missing}</span>
            </div>
        `;
    }

    /**
     * Render grade history timeline
     */
    function renderGradeHistory() {
        const container = document.getElementById('gradeHistoryDisplay');
        
        container.innerHTML = feedbackData.gradeHistory.map(item => `
            <div class="grade-history-item">
                <div class="grade-history-dot"></div>
                <div class="grade-history-content">
                    <div class="grade-history-title">${item.assignment}</div>
                    <div class="grade-history-grade">${item.grade}%</div>
                    <div class="grade-history-date">${Utils.formatDate(item.date)}</div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Toggle section expansion
     */
    window.toggleSection = function(sectionId) {
        const section = document.getElementById(sectionId);
        const header = section.previousElementSibling;
        const icon = header.querySelector('.section-toggle-icon');
        
        section.classList.toggle('expanded');
        icon.style.transform = section.classList.contains('expanded') ? 'rotate(180deg)' : 'rotate(0deg)';
    };

    /**
     * View citation details
     */
    window.viewCitationDetails = function() {
        const modal = new bootstrap.Modal(document.getElementById('citationModal'));
        renderCitationDetails();
        modal.show();
    };

    /**
     * Render citation details in modal
     */
    function renderCitationDetails() {
        const container = document.getElementById('citationDetailsDisplay');
        const details = feedbackData.citationDetails;
        
        let html = '';
        
        // Format errors
        if (details.formatErrors.length > 0) {
            html += `
                <div class="citation-detail-section">
                    <div class="citation-detail-title">
                        <i class="bi bi-exclamation-triangle text-warning"></i>
                        Format Errors (${details.formatErrors.length})
                    </div>
                    ${details.formatErrors.map(error => `
                        <div class="citation-error-item">
                            <div class="citation-error-text">${error.citation}</div>
                            <div class="citation-error-issue">Issue: ${error.issue}</div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
        
        // Missing citations
        if (details.missingCitations.length > 0) {
            html += `
                <div class="citation-detail-section">
                    <div class="citation-detail-title">
                        <i class="bi bi-x-circle text-danger"></i>
                        Missing Citations (${details.missingCitations.length})
                    </div>
                    ${details.missingCitations.map(missing => `
                        <div class="citation-error-item">
                            <div class="citation-error-text">"${missing.quote}"</div>
                            <div class="citation-error-issue">This quote requires a citation</div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
        
        // Correct citations
        if (details.correctCitations.length > 0) {
            html += `
                <div class="citation-detail-section">
                    <div class="citation-detail-title">
                        <i class="bi bi-check-circle text-success"></i>
                        Correct Citations (${details.correctCitations.length})
                    </div>
                    ${details.correctCitations.map(citation => `
                        <div class="citation-correct-item">${citation}</div>
                    `).join('')}
                </div>
            `;
        }
        
        if (html === '') {
            html = '<p class="text-muted text-center">No citation data available.</p>';
        }
        
        container.innerHTML = html;
    }

    /**
     * Setup clarification modal
     */
    function setupClarificationModal() {
        const requestBtn = document.getElementById('requestClarificationBtn');
        const sendBtn = document.getElementById('sendClarificationBtn');
        
        requestBtn.addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('clarificationModal'));
            modal.show();
        });
        
        sendBtn.addEventListener('click', sendClarificationRequest);
    }

    /**
     * Populate clarification criteria dropdown
     */
    function populateClarificationCriteria() {
        const select = document.getElementById('clarificationCriterion');
        
        feedbackData.rubricScores.forEach(score => {
            const option = document.createElement('option');
            option.value = score.criterion;
            option.textContent = score.criterion;
            select.appendChild(option);
        });
    }

    /**
     * Send clarification request
     */
    function sendClarificationRequest() {
        const criterion = document.getElementById('clarificationCriterion').value;
        const question = document.getElementById('clarificationQuestion').value.trim();
        
        if (!question) {
            Notifications.error('Please enter your question.');
            return;
        }
        
        // Simulate sending request
        console.log('Clarification request:', { criterion, question });
        
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('clarificationModal')).hide();
        
        // Show success notification
        Notifications.success('Your clarification request has been sent to your teacher.');
        
        // Clear form
        document.getElementById('clarificationCriterion').value = '';
        document.getElementById('clarificationQuestion').value = '';
    }

    /**
     * Setup sidebar toggle for mobile
     */
    function setupSidebarToggle() {
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('dashboardSidebar');
        
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('mobile-open');
            });
        }
    }

})();
