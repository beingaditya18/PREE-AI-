// Student Interaction History Viewer
// Handles display of student interaction timeline, audit trail, and conversation history

// State
let currentStudent = null;
let allInteractions = [];
let filteredInteractions = [];
let sentimentChart = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeHistoryViewer();
    setupEventListeners();
    loadStudentData();
});

function initializeHistoryViewer() {
    // Initialize sidebar toggle for mobile
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('teacherSidebar');
    
    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function() {
            sidebar.classList.toggle('show');
        });
    }

    // Get student ID from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const studentId = urlParams.get('studentId') || 'student-1';
    
    // Store for later use
    window.currentStudentId = studentId;
}

function setupEventListeners() {
    // Search and filters
    document.getElementById('searchInput')?.addEventListener('input', Utils.debounce(applyFilters, 300));
    document.getElementById('applyFiltersBtn')?.addEventListener('click', applyFilters);
    
    // View mode toggle
    document.getElementById('timelineView')?.addEventListener('change', function() {
        if (this.checked) renderTimeline();
    });
    document.getElementById('conversationView')?.addEventListener('change', function() {
        if (this.checked) renderConversationView();
    });
    
    // Export functionality
    document.getElementById('exportBtn')?.addEventListener('click', showExportModal);
    document.getElementById('confirmExportBtn')?.addEventListener('click', exportReport);
    document.getElementById('printBtn')?.addEventListener('click', printReport);
    document.getElementById('shareBtn')?.addEventListener('click', shareReport);
}

async function loadStudentData() {
    try {
        // Simulate API call
        await MockAPI.delay(500);
        
        // Generate mock student data
        currentStudent = generateMockStudent();
        allInteractions = generateMockInteractions(50);
        filteredInteractions = [...allInteractions];
        
        // Render UI
        renderStudentProfile();
        renderSummaryStats();
        renderSentimentChart();
        renderTimeline();
        renderAuditEvents();
        
    } catch (error) {
        console.error('Error loading student data:', error);
        showNotification('Failed to load student data', 'error');
    }
}

function generateMockStudent() {
    return {
        id: window.currentStudentId,
        name: 'Alice Johnson',
        email: 'alice.johnson@school.edu',
        avatar: 'https://ui-avatars.com/api/?name=Alice+Johnson&background=random',
        role: 'Student',
        enrolledDate: new Date('2024-09-01'),
        lastActive: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        totalInteractions: 0
    };
}

function generateMockInteractions(count) {
    const interactions = [];
    const types = ['QUESTION', 'SUBMISSION', 'ASSESSMENT', 'SUPPORT'];
    const sentiments = ['POSITIVE', 'NEUTRAL', 'NEGATIVE', 'MIXED'];
    const topics = ['Mathematics', 'Physics', 'Chemistry', 'English', 'History'];
    
    const questions = [
        'How do I solve quadratic equations?',
        'Can you explain Newton\'s laws of motion?',
        'What is the difference between mitosis and meiosis?',
        'How do I write a strong thesis statement?',
        'What caused World War I?'
    ];
    
    const responses = [
        'Let\'s break this down step by step. First, consider...',
        'Great question! The key concept here is...',
        'To understand this, we need to look at...',
        'Here\'s a hint to guide you: Think about...',
        'Let me help you explore this concept...'
    ];
    
    for (let i = 0; i < count; i++) {
        const type = types[Math.floor(Math.random() * types.length)];
        const sentiment = sentiments[Math.floor(Math.random() * sentiments.length)];
        const topic = topics[Math.floor(Math.random() * topics.length)];
        const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000);
        
        const interaction = {
            id: `interaction-${i}`,
            type: type,
            timestamp: timestamp,
            topic: topic,
            sentiment: sentiment,
            sentimentScore: Math.random(),
            masteryDelta: (Math.random() - 0.5) * 10,
            integrityMode: Math.random() > 0.5,
            content: questions[Math.floor(Math.random() * questions.length)],
            response: responses[Math.floor(Math.random() * responses.length)],
            auditTrailId: `audit-${i}`
        };
        
        // Add type-specific data
        if (type === 'SUBMISSION') {
            interaction.assignmentTitle = 'Assignment ' + (i % 5 + 1);
            interaction.grade = 70 + Math.floor(Math.random() * 30);
            interaction.originalityScore = 70 + Math.floor(Math.random() * 30);
        } else if (type === 'ASSESSMENT') {
            interaction.assessmentTitle = 'Quiz ' + (i % 3 + 1);
            interaction.score = 70 + Math.floor(Math.random() * 30);
        } else if (type === 'SUPPORT') {
            interaction.supportType = 'Wellbeing';
            interaction.escalated = Math.random() > 0.8;
        }
        
        interactions.push(interaction);
    }
    
    // Sort by timestamp (newest first)
    interactions.sort((a, b) => b.timestamp - a.timestamp);
    
    return interactions;
}

function renderStudentProfile() {
    if (!currentStudent) return;
    
    document.getElementById('studentAvatar').src = currentStudent.avatar;
    document.getElementById('studentName').textContent = currentStudent.name;
    document.getElementById('studentEmail').textContent = currentStudent.email;
    document.getElementById('studentRole').textContent = currentStudent.role;
    document.getElementById('enrolledDate').textContent = Utils.formatDate(currentStudent.enrolledDate);
    document.getElementById('lastActive').textContent = Utils.formatRelativeTime(currentStudent.lastActive);
    document.getElementById('totalInteractions').textContent = allInteractions.length;
}

function renderSummaryStats() {
    const questions = allInteractions.filter(i => i.type === 'QUESTION').length;
    const submissions = allInteractions.filter(i => i.type === 'SUBMISSION').length;
    const assessments = allInteractions.filter(i => i.type === 'ASSESSMENT').length;
    const support = allInteractions.filter(i => i.type === 'SUPPORT').length;
    const total = allInteractions.length;
    
    document.getElementById('questionsCount').textContent = questions;
    document.getElementById('submissionsCount').textContent = submissions;
    document.getElementById('assessmentsCount').textContent = assessments;
    document.getElementById('supportCount').textContent = support;
    
    document.getElementById('questionsProgress').style.width = `${(questions / total) * 100}%`;
    document.getElementById('submissionsProgress').style.width = `${(submissions / total) * 100}%`;
    document.getElementById('assessmentsProgress').style.width = `${(assessments / total) * 100}%`;
    document.getElementById('supportProgress').style.width = `${(support / total) * 100}%`;
}

function renderSentimentChart() {
    const ctx = document.getElementById('sentimentChart');
    if (!ctx) return;
    
    // Destroy existing chart
    if (sentimentChart) {
        sentimentChart.destroy();
    }
    
    // Calculate sentiment distribution
    const sentimentCounts = {
        'POSITIVE': allInteractions.filter(i => i.sentiment === 'POSITIVE').length,
        'NEUTRAL': allInteractions.filter(i => i.sentiment === 'NEUTRAL').length,
        'NEGATIVE': allInteractions.filter(i => i.sentiment === 'NEGATIVE').length,
        'MIXED': allInteractions.filter(i => i.sentiment === 'MIXED').length
    };
    
    sentimentChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Positive', 'Neutral', 'Negative', 'Mixed'],
            datasets: [{
                data: Object.values(sentimentCounts),
                backgroundColor: [
                    'rgba(25, 135, 84, 0.8)',
                    'rgba(13, 110, 253, 0.8)',
                    'rgba(220, 53, 69, 0.8)',
                    'rgba(255, 193, 7, 0.8)'
                ],
                borderColor: [
                    'rgba(25, 135, 84, 1)',
                    'rgba(13, 110, 253, 1)',
                    'rgba(220, 53, 69, 1)',
                    'rgba(255, 193, 7, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: 'rgba(255, 255, 255, 0.8)',
                        padding: 10
                    }
                }
            }
        }
    });
}

function renderTimeline() {
    const container = document.getElementById('timelineContainer');
    if (!container) return;
    
    if (filteredInteractions.length === 0) {
        container.innerHTML = '<p class="text-muted text-center py-5">No interactions found</p>';
        return;
    }
    
    container.innerHTML = filteredInteractions.map(interaction => `
        <div class="timeline-item" data-interaction-id="${interaction.id}">
            <div class="timeline-marker ${getTypeColor(interaction.type)}">
                <i class="bi bi-${getTypeIcon(interaction.type)}"></i>
            </div>
            <div class="timeline-content">
                <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                        <h6 class="mb-1">
                            ${getTypeLabel(interaction.type)}
                            ${interaction.integrityMode ? '<span class="badge bg-warning ms-2">Integrity Mode</span>' : ''}
                        </h6>
                        <small class="text-muted">
                            <i class="bi bi-clock me-1"></i>${Utils.formatRelativeTime(interaction.timestamp)}
                            <span class="mx-2">•</span>
                            <i class="bi bi-tag me-1"></i>${interaction.topic}
                        </small>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        ${getSentimentBadge(interaction.sentiment)}
                        <button class="btn btn-sm btn-glass" onclick="viewInteractionDetails('${interaction.id}')">
                            <i class="bi bi-eye"></i>
                        </button>
                    </div>
                </div>
                <div class="interaction-preview">
                    <p class="mb-2"><strong>Content:</strong> ${Utils.truncateText(interaction.content, 100)}</p>
                    ${interaction.response ? `<p class="mb-2"><strong>Response:</strong> ${Utils.truncateText(interaction.response, 100)}</p>` : ''}
                    ${renderInteractionMetadata(interaction)}
                </div>
            </div>
        </div>
    `).join('');
}

function renderConversationView() {
    const container = document.getElementById('timelineContainer');
    if (!container) return;
    
    if (filteredInteractions.length === 0) {
        container.innerHTML = '<p class="text-muted text-center py-5">No conversations found</p>';
        return;
    }
    
    container.innerHTML = `
        <div class="conversation-view">
            ${filteredInteractions.map(interaction => `
                <div class="conversation-message ${interaction.type === 'QUESTION' ? 'student' : 'system'}">
                    <div class="message-header">
                        <span class="message-sender">${interaction.type === 'QUESTION' ? currentStudent.name : 'PREE AI'}</span>
                        <span class="message-time">${Utils.formatRelativeTime(interaction.timestamp)}</span>
                        ${getSentimentBadge(interaction.sentiment)}
                    </div>
                    <div class="message-content">
                        ${interaction.content}
                    </div>
                    ${interaction.response ? `
                        <div class="message-response">
                            <div class="response-label">Response:</div>
                            ${interaction.response}
                        </div>
                    ` : ''}
                </div>
            `).join('')}
        </div>
    `;
}

function renderInteractionMetadata(interaction) {
    let metadata = '';
    
    if (interaction.type === 'SUBMISSION') {
        metadata = `
            <div class="d-flex gap-3 mt-2">
                <span><i class="bi bi-file-earmark-text me-1"></i>${interaction.assignmentTitle}</span>
                <span><i class="bi bi-star me-1"></i>Grade: ${interaction.grade}%</span>
                <span><i class="bi bi-shield-check me-1"></i>Originality: ${interaction.originalityScore}%</span>
            </div>
        `;
    } else if (interaction.type === 'ASSESSMENT') {
        metadata = `
            <div class="d-flex gap-3 mt-2">
                <span><i class="bi bi-clipboard-check me-1"></i>${interaction.assessmentTitle}</span>
                <span><i class="bi bi-star me-1"></i>Score: ${interaction.score}%</span>
            </div>
        `;
    } else if (interaction.type === 'SUPPORT') {
        metadata = `
            <div class="d-flex gap-3 mt-2">
                <span><i class="bi bi-heart-pulse me-1"></i>${interaction.supportType}</span>
                ${interaction.escalated ? '<span class="badge bg-danger">Escalated</span>' : ''}
            </div>
        `;
    }
    
    if (interaction.masteryDelta !== 0) {
        const deltaClass = interaction.masteryDelta > 0 ? 'text-success' : 'text-danger';
        const deltaIcon = interaction.masteryDelta > 0 ? 'arrow-up' : 'arrow-down';
        metadata += `
            <div class="mt-2">
                <span class="${deltaClass}">
                    <i class="bi bi-${deltaIcon} me-1"></i>
                    Mastery ${interaction.masteryDelta > 0 ? '+' : ''}${interaction.masteryDelta.toFixed(1)}%
                </span>
            </div>
        `;
    }
    
    return metadata;
}

function renderAuditEvents() {
    const container = document.getElementById('auditEventsList');
    if (!container) return;
    
    // Generate mock audit events
    const auditEvents = allInteractions.slice(0, 10).map(interaction => ({
        id: interaction.auditTrailId,
        action: getAuditAction(interaction.type),
        timestamp: interaction.timestamp,
        outcome: 'SUCCESS',
        details: `${interaction.type} interaction for ${interaction.topic}`
    }));
    
    if (auditEvents.length === 0) {
        container.innerHTML = '<p class="text-muted text-center py-3">No audit events</p>';
        return;
    }
    
    container.innerHTML = auditEvents.map(event => `
        <div class="audit-event-item">
            <div class="audit-event-icon ${event.outcome === 'SUCCESS' ? 'success' : 'danger'}">
                <i class="bi bi-${event.outcome === 'SUCCESS' ? 'check-circle' : 'x-circle'}"></i>
            </div>
            <div class="audit-event-content">
                <div class="audit-event-action">${event.action}</div>
                <div class="audit-event-time">${Utils.formatRelativeTime(event.timestamp)}</div>
            </div>
        </div>
    `).join('');
}

function getAuditAction(type) {
    const actions = {
        'QUESTION': 'Question Asked',
        'SUBMISSION': 'Assignment Submitted',
        'ASSESSMENT': 'Assessment Completed',
        'SUPPORT': 'Support Requested'
    };
    return actions[type] || 'Interaction';
}

function applyFilters() {
    const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const typeFilter = document.getElementById('typeFilter')?.value || 'all';
    const sentimentFilter = document.getElementById('sentimentFilter')?.value || 'all';
    const dateFilter = document.getElementById('dateFilter')?.value || 'all';
    
    filteredInteractions = allInteractions.filter(interaction => {
        // Search filter
        if (searchTerm && !interaction.content.toLowerCase().includes(searchTerm) && 
            !interaction.response?.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        // Type filter
        if (typeFilter !== 'all' && interaction.type !== typeFilter) {
            return false;
        }
        
        // Sentiment filter
        if (sentimentFilter !== 'all' && interaction.sentiment !== sentimentFilter) {
            return false;
        }
        
        // Date filter
        if (dateFilter !== 'all') {
            const now = new Date();
            const interactionDate = new Date(interaction.timestamp);
            
            switch(dateFilter) {
                case 'today':
                    if (interactionDate.toDateString() !== now.toDateString()) return false;
                    break;
                case 'week':
                    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    if (interactionDate < weekAgo) return false;
                    break;
                case 'month':
                    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    if (interactionDate < monthAgo) return false;
                    break;
            }
        }
        
        return true;
    });
    
    // Re-render timeline
    if (document.getElementById('timelineView')?.checked) {
        renderTimeline();
    } else {
        renderConversationView();
    }
}

function getTypeColor(type) {
    const colors = {
        'QUESTION': 'primary',
        'SUBMISSION': 'success',
        'ASSESSMENT': 'info',
        'SUPPORT': 'warning'
    };
    return colors[type] || 'secondary';
}

function getTypeIcon(type) {
    const icons = {
        'QUESTION': 'question-circle',
        'SUBMISSION': 'file-earmark-text',
        'ASSESSMENT': 'clipboard-check',
        'SUPPORT': 'heart-pulse'
    };
    return icons[type] || 'circle';
}

function getTypeLabel(type) {
    const labels = {
        'QUESTION': 'Question',
        'SUBMISSION': 'Submission',
        'ASSESSMENT': 'Assessment',
        'SUPPORT': 'Support Request'
    };
    return labels[type] || type;
}

function getSentimentBadge(sentiment) {
    const badges = {
        'POSITIVE': '<span class="badge bg-success"><i class="bi bi-emoji-smile me-1"></i>Positive</span>',
        'NEUTRAL': '<span class="badge bg-secondary"><i class="bi bi-emoji-neutral me-1"></i>Neutral</span>',
        'NEGATIVE': '<span class="badge bg-danger"><i class="bi bi-emoji-frown me-1"></i>Negative</span>',
        'MIXED': '<span class="badge bg-warning"><i class="bi bi-emoji-expressionless me-1"></i>Mixed</span>'
    };
    return badges[sentiment] || '';
}

// View interaction details
window.viewInteractionDetails = function(interactionId) {
    const interaction = allInteractions.find(i => i.id === interactionId);
    if (!interaction) return;
    
    const modalBody = document.getElementById('interactionDetailBody');
    if (!modalBody) return;
    
    modalBody.innerHTML = `
        <div class="interaction-detail">
            <div class="row mb-3">
                <div class="col-md-6">
                    <strong>Type:</strong> ${getTypeLabel(interaction.type)}
                </div>
                <div class="col-md-6">
                    <strong>Timestamp:</strong> ${Utils.formatDateTime(interaction.timestamp)}
                </div>
            </div>
            <div class="row mb-3">
                <div class="col-md-6">
                    <strong>Topic:</strong> ${interaction.topic}
                </div>
                <div class="col-md-6">
                    <strong>Sentiment:</strong> ${getSentimentBadge(interaction.sentiment)}
                </div>
            </div>
            <div class="row mb-3">
                <div class="col-md-6">
                    <strong>Integrity Mode:</strong> ${interaction.integrityMode ? 'Yes' : 'No'}
                </div>
                <div class="col-md-6">
                    <strong>Audit Trail ID:</strong> <code>${interaction.auditTrailId}</code>
                </div>
            </div>
            <hr>
            <div class="mb-3">
                <strong>Content:</strong>
                <div class="p-3 bg-dark rounded mt-2">${interaction.content}</div>
            </div>
            ${interaction.response ? `
                <div class="mb-3">
                    <strong>Response:</strong>
                    <div class="p-3 bg-dark rounded mt-2">${interaction.response}</div>
                </div>
            ` : ''}
            ${renderInteractionMetadata(interaction)}
        </div>
    `;
    
    const modal = new bootstrap.Modal(document.getElementById('interactionDetailModal'));
    modal.show();
};

function showExportModal() {
    const modal = new bootstrap.Modal(document.getElementById('exportModal'));
    modal.show();
}

function exportReport() {
    const format = document.getElementById('exportFormat')?.value || 'pdf';
    const includeProfile = document.getElementById('includeProfile')?.checked;
    const includeInteractions = document.getElementById('includeInteractions')?.checked;
    const includeAudit = document.getElementById('includeAudit')?.checked;
    const includeSentiment = document.getElementById('includeSentiment')?.checked;
    
    // Prepare export data
    const exportData = {
        student: includeProfile ? currentStudent : null,
        interactions: includeInteractions ? filteredInteractions : null,
        auditTrail: includeAudit ? allInteractions.map(i => i.auditTrailId) : null,
        sentiment: includeSentiment ? calculateSentimentStats() : null,
        exportDate: new Date().toISOString(),
        format: format
    };
    
    // Simulate export
    if (format === 'json') {
        downloadJSON(exportData, `student-history-${currentStudent.id}.json`);
    } else if (format === 'csv') {
        downloadCSV(exportData);
    } else {
        showNotification('PDF export would be generated here', 'info');
    }
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('exportModal'));
    modal.hide();
    
    showNotification(`Report exported as ${format.toUpperCase()}`, 'success');
}

function calculateSentimentStats() {
    return {
        positive: allInteractions.filter(i => i.sentiment === 'POSITIVE').length,
        neutral: allInteractions.filter(i => i.sentiment === 'NEUTRAL').length,
        negative: allInteractions.filter(i => i.sentiment === 'NEGATIVE').length,
        mixed: allInteractions.filter(i => i.sentiment === 'MIXED').length,
        total: allInteractions.length
    };
}

function downloadJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

function downloadCSV(data) {
    if (!data.interactions) {
        showNotification('No interactions to export', 'warning');
        return;
    }
    
    const headers = ['ID', 'Type', 'Timestamp', 'Topic', 'Sentiment', 'Content', 'Response'];
    const rows = data.interactions.map(i => [
        i.id,
        i.type,
        i.timestamp.toISOString(),
        i.topic,
        i.sentiment,
        `"${i.content.replace(/"/g, '""')}"`,
        `"${(i.response || '').replace(/"/g, '""')}"`
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-history-${currentStudent.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

function printReport() {
    window.print();
}

function shareReport() {
    showNotification('Share functionality would be implemented here', 'info');
}

function showNotification(message, type = 'info') {
    if (typeof window.showToast === 'function') {
        window.showToast(message, type);
    } else {
        alert(message);
    }
}
